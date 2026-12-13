import type {
  ColorPaletteEntry,
  DetailLevel,
  DifficultyLevel,
  PhotoConversionSettings,
  RasterRegion,
} from '@/src/types/coloring';
import type {
  PipelineStageName,
  WorkerCompleteMessage,
  WorkerErrorMessage,
  WorkerProgressMessage,
} from '@/src/workers/photoProcessor.worker';

export type { PipelineStageName };

export interface PhotoProcessResult {
  width: number;
  height: number;
  regionMapBuffer: ArrayBuffer;
  outlineMaskBuffer: ArrayBuffer;
  palette: ColorPaletteEntry[];
  regions: RasterRegion[];
  unsuitableWarning: boolean;
  originalDataUrl: string;
  highResOriginalUrl?: string;
  animatedDataUrl?: string;
  stagePreviews: {
    original: string;
    enhanced?: string;
    segmented?: string;
    sketch?: string;
  };
}

export function getDefaultSettingsForDifficulty(
  difficulty: DifficultyLevel = 'medium',
  detail: DetailLevel = 'normal',
): PhotoConversionSettings {
  const colorCount = difficulty === 'easy' ? 12 : difficulty === 'medium' ? 16 : 20;
  const minRegionSize = detail === 'simple' ? 140 : detail === 'normal' ? 76 : 48;
  return {
    difficulty,
    colorCount,
    detailLevel: detail,
    outlineThickness: 1,
    minRegionSize,
    noiseReduction: 2,
    contrast: 12,
    showNumbers: true,
  };
}

function rgbaBufferToDataUrl(buffer: ArrayBuffer, width: number, height: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const clamped = new Uint8ClampedArray(buffer);
  const imgData = new ImageData(clamped, width, height);
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

export async function loadAndResizeImageFile(
  fileOrDataUrl: File | string,
  detailLevel: DetailLevel,
): Promise<{
  rgbaBuffer: ArrayBuffer;
  width: number;
  height: number;
  originalDataUrl: string;
  highResOriginalUrl: string;
}> {
  const maxDim = detailLevel === 'simple' ? 500 : detailLevel === 'normal' ? 620 : 760;

  let srcUrl = '';
  let revoke = false;

  if (typeof fileOrDataUrl === 'string') {
    srcUrl = fileOrDataUrl;
  } else {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (fileOrDataUrl.type && !allowed.includes(fileOrDataUrl.type.toLowerCase())) {
      throw new Error('Unsupported image format. Please choose JPG, JPEG, PNG, or WEBP.');
    }
    srcUrl = URL.createObjectURL(fileOrDataUrl);
    revoke = true;
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image file.'));
      el.src = srcUrl;
    });

    if (img.naturalWidth < 20 || img.naturalHeight < 20) {
      throw new Error('The image is too small. Please choose a clearer photo.');
    }

    // Preserve high-resolution Stage 1 artwork (up to 4K / native asset)
    let highResOriginalUrl = typeof fileOrDataUrl === 'string' ? fileOrDataUrl : '';
    if (!highResOriginalUrl) {
      const hiScale = Math.min(1, 2048 / Math.max(img.naturalWidth, img.naturalHeight));
      const hiW = Math.max(64, Math.round(img.naturalWidth * hiScale));
      const hiH = Math.max(64, Math.round(img.naturalHeight * hiScale));
      const hiCanvas = document.createElement('canvas');
      hiCanvas.width = hiW;
      hiCanvas.height = hiH;
      const hiCtx = hiCanvas.getContext('2d');
      if (hiCtx) {
        hiCtx.drawImage(img, 0, 0, hiW, hiH);
        highResOriginalUrl = hiCanvas.toDataURL('image/jpeg', 0.92);
      }
    }

    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(64, Math.round(img.naturalWidth * scale));
    const height = Math.max(64, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const imageData = ctx.getImageData(0, 0, width, height);
    const originalDataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const copy = new Uint8ClampedArray(imageData.data);
    return {
      rgbaBuffer: copy.buffer,
      width,
      height,
      originalDataUrl,
      highResOriginalUrl: highResOriginalUrl || originalDataUrl,
    };
  } finally {
    if (revoke) URL.revokeObjectURL(srcUrl);
  }
}

export function processPhotoInWorker(
  prepared: {
    rgbaBuffer: ArrayBuffer;
    width: number;
    height: number;
    originalDataUrl: string;
    highResOriginalUrl?: string;
  },
  settings: PhotoConversionSettings,
  onProgress: (info: {
    stage: PipelineStageName;
    percent: number;
    previewUrl?: string;
  }) => void,
): { promise: Promise<PhotoProcessResult>; cancel: () => void } {
  const worker = new Worker(new URL('../workers/photoProcessor.worker.ts', import.meta.url), {
    type: 'module',
  });

  const stagePreviews: PhotoProcessResult['stagePreviews'] = {
    original: prepared.originalDataUrl,
  };

  let cancelled = false;

  const promise = new Promise<PhotoProcessResult>((resolve, reject) => {
    worker.onmessage = (
      e: MessageEvent<WorkerProgressMessage | WorkerCompleteMessage | WorkerErrorMessage>,
    ) => {
      if (cancelled) return;
      const msg = e.data;
      if (msg.type === 'progress') {
        let previewUrl: string | undefined;
        if (msg.previewRgbaBuffer && msg.previewWidth && msg.previewHeight) {
          previewUrl = rgbaBufferToDataUrl(msg.previewRgbaBuffer, msg.previewWidth, msg.previewHeight);
          if (msg.stage === 'enhancing') stagePreviews.enhanced = previewUrl;
          if (msg.stage === 'quantizing') stagePreviews.segmented = previewUrl;
          if (msg.stage === 'outlining') stagePreviews.sketch = previewUrl;
        }
        onProgress({ stage: msg.stage, percent: msg.percent, previewUrl });
      } else if (msg.type === 'complete') {
        worker.terminate();
        resolve({
          width: msg.width,
          height: msg.height,
          regionMapBuffer: msg.regionMapBuffer,
          outlineMaskBuffer: msg.outlineMaskBuffer,
          palette: msg.palette,
          regions: msg.regions,
          unsuitableWarning: msg.unsuitableWarning,
          originalDataUrl: prepared.originalDataUrl,
          highResOriginalUrl: prepared.highResOriginalUrl || prepared.originalDataUrl,
          animatedDataUrl: stagePreviews.enhanced,
          stagePreviews,
        });
      } else if (msg.type === 'error') {
        worker.terminate();
        reject(new Error(msg.message));
      }
    };

    worker.onerror = (err) => {
      worker.terminate();
      reject(new Error(err.message || 'Photo processing failed'));
    };

    const bufferCopy = prepared.rgbaBuffer.slice(0);
    worker.postMessage(
      {
        rgbaBuffer: bufferCopy,
        width: prepared.width,
        height: prepared.height,
        settings,
      },
      [bufferCopy],
    );
  });

  return {
    promise,
    cancel: () => {
      cancelled = true;
      worker.terminate();
    },
  };
}
