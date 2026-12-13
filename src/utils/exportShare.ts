import { BuiltInPicture, PhotoProjectData, ProjectRecord } from '@/src/types/coloring';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { BUILT_IN_BY_ID } from '@/src/data/pictures';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function renderSvgPictureToDataUrl(
  picture: BuiltInPicture,
  filledRegions: Record<string, string>,
  size = 600,
): Promise<string> {
  return new Promise((resolve) => {
    if (picture.kind === 'hd3d' && picture.imageUrl) {
      resolve(picture.imageUrl);
      return;
    }
    if (picture.kind === 'cgi3d' || picture.regions.length === 0) {
      resolve('');
      return;
    }
    const regionsMarkup = picture.regions
      .map((r) => {
        const fill = filledRegions[r.id] || '#FFFFFF';
        return `<path d="${r.path}" fill="${fill}" stroke="#334155" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"/>`;
      })
      .join('');
    const detailsMarkup = (picture.detailPaths || [])
      .map((d) => `<path d="${d}" fill="none" stroke="#334155" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`)
      .join('');
    const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${picture.viewBox}" width="${size}" height="${size}"><rect width="600" height="600" fill="#FFFFFF"/>${regionsMarkup}${detailsMarkup}</svg>`;
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);
      }
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve('');
    };
    img.src = url;
  });
}

export function renderPhotoProjectToDataUrl(
  photoData: PhotoProjectData,
  filledRegions: Record<string, string>,
  scale = 1,
): string {
  const { width, height, regionMapBuffer, outlineMaskBuffer } = photoData;
  const regionMap = new Uint16Array(regionMapBuffer);
  const outlineMask = new Uint8Array(outlineMaskBuffer);

  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  const rgbCache = new Map<number, [number, number, number]>();
  for (const reg of photoData.regions) {
    const hex = filledRegions[String(reg.id)];
    if (hex) rgbCache.set(reg.id, hexToRgb(hex));
  }

  for (let i = 0; i < width * height; i++) {
    const p = i * 4;
    if (outlineMask[i] > 0) {
      data[p] = 51;
      data[p + 1] = 65;
      data[p + 2] = 85;
      data[p + 3] = 255;
    } else {
      const regId = regionMap[i];
      const rgb = rgbCache.get(regId);
      if (rgb) {
        data[p] = rgb[0];
        data[p + 1] = rgb[1];
        data[p + 2] = rgb[2];
        data[p + 3] = 255;
      } else {
        data[p] = 255;
        data[p + 1] = 255;
        data[p + 2] = 255;
        data[p + 3] = 255;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);

  if (scale === 1) {
    return offscreen.toDataURL('image/png');
  }

  const scaled = document.createElement('canvas');
  scaled.width = Math.round(width * scale);
  scaled.height = Math.round(height * scale);
  const sCtx = scaled.getContext('2d');
  if (!sCtx) return offscreen.toDataURL('image/png');
  sCtx.imageSmoothingEnabled = scale > 1;
  sCtx.drawImage(offscreen, 0, 0, scaled.width, scaled.height);
  return scaled.toDataURL('image/png');
}

export async function exportProjectPngDataUrl(project: ProjectRecord, highRes = true): Promise<string> {
  if (project.photoData) {
    const exportScale = highRes ? Math.min(5.2, Math.max(2, 3840 / project.photoData.width)) : 0.45;
    return renderPhotoProjectToDataUrl(project.photoData, project.filledRegions, exportScale);
  }
  if (project.sourceType === 'builtin' && project.builtInId && BUILT_IN_BY_ID[project.builtInId]) {
    return renderSvgPictureToDataUrl(BUILT_IN_BY_ID[project.builtInId], project.filledRegions, highRes ? 1200 : 320);
  }
  return project.thumbnailDataUrl || '';
}

export async function downloadOrSharePng(dataUrl: string, filename: string, shareMode = false): Promise<void> {
  const safeName = filename.replace(/[^a-z0-9_-]/gi, '_').toLowerCase() + '.png';
  const base64Data = dataUrl.split(',')[1] || '';

  try {
    if (shareMode) {
      const saved = await Filesystem.writeFile({
        path: safeName,
        data: base64Data,
        directory: Directory.Cache,
      });
      await Share.share({
        title: filename,
        text: 'Created with PrismArt',
        url: saved.uri,
      });
      return;
    }
  } catch {
    // Fallback to Web Share / Browser download
  }

  if (shareMode && navigator.share) {
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], safeName, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: filename,
          text: 'Created with PrismArt',
          files: [file],
        });
        return;
      }
    } catch {
      // Fallback
    }
  }

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
