import type { ColorPaletteEntry, PhotoConversionSettings, RasterRegion } from '../types/coloring';

export interface WorkerProcessRequest {
  rgbaBuffer: ArrayBuffer;
  width: number;
  height: number;
  settings: PhotoConversionSettings;
}

export type PipelineStageName = 'enhancing' | 'smoothing' | 'quantizing' | 'segmenting' | 'outlining' | 'labeling';

export interface WorkerProgressMessage {
  type: 'progress';
  stage: PipelineStageName;
  percent: number;
  previewRgbaBuffer?: ArrayBuffer;
  previewWidth?: number;
  previewHeight?: number;
}

export interface WorkerCompleteMessage {
  type: 'complete';
  width: number;
  height: number;
  regionMapBuffer: ArrayBuffer;
  outlineMaskBuffer: ArrayBuffer;
  palette: ColorPaletteEntry[];
  regions: RasterRegion[];
  unsuitableWarning: boolean;
}

export interface WorkerErrorMessage {
  type: 'error';
  message: string;
}

const NAMED_SWATCHES: Array<{ name: string; r: number; g: number; b: number }> = [
  { name: 'Crimson Red', r: 220, g: 38, b: 38 },
  { name: 'Coral Red', r: 244, g: 63, b: 94 },
  { name: 'Sunset Orange', r: 249, g: 115, b: 22 },
  { name: 'Warm Peach', r: 253, g: 186, b: 116 },
  { name: 'Sunny Yellow', r: 250, g: 204, b: 21 },
  { name: 'Cream Yellow', r: 254, g: 240, b: 138 },
  { name: 'Meadow Green', r: 34, g: 197, b: 94 },
  { name: 'Forest Green', r: 22, g: 101, b: 52 },
  { name: 'Mint Green', r: 134, g: 239, b: 172 },
  { name: 'Ocean Teal', r: 20, g: 184, b: 166 },
  { name: 'Sky Blue', r: 56, g: 189, b: 248 },
  { name: 'Royal Blue', r: 37, g: 99, b: 235 },
  { name: 'Navy Blue', r: 30, g: 58, b: 138 },
  { name: 'Lavender', r: 167, g: 139, b: 250 },
  { name: 'Plum Purple', r: 147, g: 51, b: 234 },
  { name: 'Blossom Pink', r: 244, g: 114, b: 182 },
  { name: 'Warm Brown', r: 146, g: 64, b: 14 },
  { name: 'Soft Tan', r: 214, g: 173, b: 135 },
  { name: 'Snow White', r: 248, g: 250, b: 252 },
  { name: 'Silver Gray', r: 148, g: 163, b: 184 },
  { name: 'Charcoal', r: 51, g: 65, b: 85 },
];

function nearestColorName(r: number, g: number, b: number): string {
  let best = 'Shade';
  let bestDist = Infinity;
  for (const s of NAMED_SWATCHES) {
    const dr = r - s.r;
    const dg = g - s.g;
    const db = b - s.b;
    const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
    if (d < bestDist) {
      bestDist = d;
      best = s.name;
    }
  }
  return best;
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

function perceptualDistSq(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return 2 * dr * dr + 4 * dg * dg + 3 * db * db;
}

const postToMain = (message: unknown, transfer?: Transferable[]) => {
  const workerGlobal = self as unknown as {
    postMessage: (msg: unknown, transfer?: Transferable[]) => void;
  };
  if (transfer) {
    workerGlobal.postMessage(message, transfer);
  } else {
    workerGlobal.postMessage(message);
  }
};

function postProgress(
  stage: PipelineStageName,
  percent: number,
  previewData?: Uint8ClampedArray,
  width?: number,
  height?: number,
) {
  if (previewData && width && height) {
    const copy = new Uint8ClampedArray(previewData);
    const msg: WorkerProgressMessage = {
      type: 'progress',
      stage,
      percent,
      previewRgbaBuffer: copy.buffer,
      previewWidth: width,
      previewHeight: height,
    };
    postToMain(msg, [copy.buffer]);
  } else {
    const msg: WorkerProgressMessage = { type: 'progress', stage, percent };
    postToMain(msg);
  }
}

self.onmessage = (e: MessageEvent<WorkerProcessRequest>) => {
  try {
    const { rgbaBuffer, width, height, settings } = e.data;
    const pixelCount = width * height;
    const src = new Uint8ClampedArray(rgbaBuffer);

    // STEP 1: Vivid 3D-Animation Tone & Contrast Lift
    postProgress('enhancing', 12);
    const enhanced = new Uint8ClampedArray(pixelCount * 4);
    const contrastVal = settings.contrast * 1.6;
    const factor = (259 * (contrastVal + 255)) / (255 * (259 - contrastVal));
    for (let i = 0; i < pixelCount; i++) {
      const p = i * 4;
      let r = factor * (src[p] - 128) + 128;
      let g = factor * (src[p + 1] - 128) + 128;
      let b = factor * (src[p + 2] - 128) + 128;
      // Vibrant 3D-animation color grading (+26% saturation & soft highlight lift)
      const avg = (r + g + b) / 3;
      r = avg + (r - avg) * 1.26 + 4;
      g = avg + (g - avg) * 1.26 + 4;
      b = avg + (b - avg) * 1.26 + 4;
      enhanced[p] = Math.max(0, Math.min(255, r));
      enhanced[p + 1] = Math.max(0, Math.min(255, g));
      enhanced[p + 2] = Math.max(0, Math.min(255, b));
      enhanced[p + 3] = 255;
    }

    // STEP 2: Edge-Preserving Bilateral Smoothing + 3D Cel-Tone Stylization
    postProgress('smoothing', 26);
    let curr = new Uint8ClampedArray(enhanced);
    let next = new Uint8ClampedArray(pixelCount * 4);
    const passes = Math.max(2, settings.noiseReduction);
    const colorSigmaSq = 2 * Math.pow(28 + settings.noiseReduction * 10, 2);

    for (let pass = 0; pass < passes; pass++) {
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const idx = (y * width + x) * 4;
          const cr = curr[idx];
          const cg = curr[idx + 1];
          const cb = curr[idx + 2];

          let sumR = 0;
          let sumG = 0;
          let sumB = 0;
          let sumW = 0;

          const y0 = Math.max(0, y - 2);
          const y1 = Math.min(height - 1, y + 2);
          const x0 = Math.max(0, x - 2);
          const x1 = Math.min(width - 1, x + 2);

          for (let ny = y0; ny <= y1; ny++) {
            const dy = ny - y;
            for (let nx = x0; nx <= x1; nx++) {
              const dx = nx - x;
              const nIdx = (ny * width + nx) * 4;
              const nr = curr[nIdx];
              const ng = curr[nIdx + 1];
              const nb = curr[nIdx + 2];
              const colorDiffSq = (nr - cr) * (nr - cr) + (ng - cg) * (ng - cg) + (nb - cb) * (nb - cb);
              const spatialW = dx === 0 && dy === 0 ? 1 : 1 / (1 + dx * dx + dy * dy);
              const rangeW = Math.exp(-colorDiffSq / colorSigmaSq);
              const w = spatialW * rangeW;
              sumR += nr * w;
              sumG += ng * w;
              sumB += nb * w;
              sumW += w;
            }
          }

          next[idx] = sumR / sumW;
          next[idx + 1] = sumG / sumW;
          next[idx + 2] = sumB / sumW;
          next[idx + 3] = 255;
        }
      }
      const tmp = curr;
      curr = next;
      next = tmp;
    }

    // Create 3D Animated Stylized Snapshot (smooth cel-lit surface + crisp fine dark edge accents)
    const animatedPreview = new Uint8ClampedArray(pixelCount * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const p = i * 4;
        // Soft 3D stepped tone quantization (10 levels) blended 55% with bilateral smooth image
        const qr = Math.round(curr[p] / 24) * 24;
        const qg = Math.round(curr[p + 1] / 24) * 24;
        const qb = Math.round(curr[p + 2] / 24) * 24;
        let ar = curr[p] * 0.45 + qr * 0.55;
        let ag = curr[p + 1] * 0.45 + qg * 0.55;
        let ab = curr[p + 2] * 0.45 + qb * 0.55;

        // Subtle fine contour accent for animated definition
        if (x < width - 1 && y < height - 1) {
          const pr = (i + 1) * 4;
          const pb = (i + width) * 4;
          const edge =
            Math.abs(curr[p] - curr[pr]) +
            Math.abs(curr[p + 1] - curr[pr + 1]) +
            Math.abs(curr[p + 2] - curr[pr + 2]) +
            Math.abs(curr[p] - curr[pb]) +
            Math.abs(curr[p + 1] - curr[pb + 1]) +
            Math.abs(curr[p + 2] - curr[pb + 2]);
          if (edge > 140) {
            ar *= 0.72;
            ag *= 0.72;
            ab *= 0.72;
          }
        }
        animatedPreview[p] = Math.max(0, Math.min(255, ar));
        animatedPreview[p + 1] = Math.max(0, Math.min(255, ag));
        animatedPreview[p + 2] = Math.max(0, Math.min(255, ab));
        animatedPreview[p + 3] = 255;
      }
    }
    postProgress('enhancing', 44, animatedPreview, width, height);

    // STEP 3: K-means++ Color Quantization on the Animated Image
    postProgress('quantizing', 54);
    const kTarget = Math.max(8, Math.min(24, settings.colorCount));
    const maxSamples = 5500;
    const stride = Math.max(1, Math.floor(pixelCount / maxSamples));
    const samplesR: number[] = [];
    const samplesG: number[] = [];
    const samplesB: number[] = [];
    for (let i = 0; i < pixelCount; i += stride) {
      const p = i * 4;
      samplesR.push(curr[p]);
      samplesG.push(curr[p + 1]);
      samplesB.push(curr[p + 2]);
    }

    const centroids: Array<[number, number, number]> = [];
    const midIdx = Math.floor(samplesR.length / 2);
    centroids.push([samplesR[midIdx], samplesG[midIdx], samplesB[midIdx]]);

    const dists = new Float64Array(samplesR.length);
    for (let c = 1; c < kTarget; c++) {
      let totalDist = 0;
      for (let i = 0; i < samplesR.length; i++) {
        let minD = Infinity;
        for (let j = 0; j < centroids.length; j++) {
          const d = perceptualDistSq(
            samplesR[i],
            samplesG[i],
            samplesB[i],
            centroids[j][0],
            centroids[j][1],
            centroids[j][2],
          );
          if (d < minD) minD = d;
        }
        dists[i] = minD;
        totalDist += minD;
      }
      if (totalDist <= 0) break;
      let target = totalDist * 0.72;
      let chosen = 0;
      for (let i = 0; i < dists.length; i++) {
        target -= dists[i];
        if (target <= 0) {
          chosen = i;
          break;
        }
      }
      centroids.push([samplesR[chosen], samplesG[chosen], samplesB[chosen]]);
    }

    const kCount = centroids.length;
    for (let iter = 0; iter < 12; iter++) {
      const sumR = new Float64Array(kCount);
      const sumG = new Float64Array(kCount);
      const sumB = new Float64Array(kCount);
      const counts = new Int32Array(kCount);

      for (let i = 0; i < samplesR.length; i++) {
        let bestK = 0;
        let bestD = Infinity;
        for (let k = 0; k < kCount; k++) {
          const d = perceptualDistSq(
            samplesR[i],
            samplesG[i],
            samplesB[i],
            centroids[k][0],
            centroids[k][1],
            centroids[k][2],
          );
          if (d < bestD) {
            bestD = d;
            bestK = k;
          }
        }
        sumR[bestK] += samplesR[i];
        sumG[bestK] += samplesG[i];
        sumB[bestK] += samplesB[i];
        counts[bestK]++;
      }

      for (let k = 0; k < kCount; k++) {
        if (counts[k] > 0) {
          centroids[k] = [sumR[k] / counts[k], sumG[k] / counts[k], sumB[k] / counts[k]];
        }
      }
    }

    const mergedCentroids: Array<[number, number, number]> = [];
    const mergeThresholdSq = 720;
    for (const c of centroids) {
      const tooClose = mergedCentroids.some(
        (m) => perceptualDistSq(c[0], c[1], c[2], m[0], m[1], m[2]) < mergeThresholdSq,
      );
      if (!tooClose) mergedCentroids.push(c);
    }
    const finalK = mergedCentroids.length;

    const quantLabels = new Uint8Array(pixelCount);
    const segPreview = new Uint8ClampedArray(pixelCount * 4);
    for (let i = 0; i < pixelCount; i++) {
      const p = i * 4;
      const r = curr[p];
      const g = curr[p + 1];
      const b = curr[p + 2];
      let bestK = 0;
      let bestD = Infinity;
      for (let k = 0; k < finalK; k++) {
        const d = perceptualDistSq(r, g, b, mergedCentroids[k][0], mergedCentroids[k][1], mergedCentroids[k][2]);
        if (d < bestD) {
          bestD = d;
          bestK = k;
        }
      }
      quantLabels[i] = bestK;
      segPreview[p] = mergedCentroids[bestK][0];
      segPreview[p + 1] = mergedCentroids[bestK][1];
      segPreview[p + 2] = mergedCentroids[bestK][2];
      segPreview[p + 3] = 255;
    }
    postProgress('quantizing', 68, segPreview, width, height);

    // STEP 4: Connected-Component Segmentation
    postProgress('segmenting', 76);
    const compMap = new Int32Array(pixelCount);
    const compColor: number[] = [0];
    const compArea: number[] = [0];
    const bfsQueue = new Int32Array(pixelCount);
    let compId = 0;

    for (let i = 0; i < pixelCount; i++) {
      if (compMap[i] !== 0) continue;
      compId++;
      const targetColor = quantLabels[i];
      compColor.push(targetColor);
      let head = 0;
      let tail = 0;
      bfsQueue[tail++] = i;
      compMap[i] = compId;

      while (head < tail) {
        const cur = bfsQueue[head++];
        const cx = cur % width;
        const cy = (cur / width) | 0;
        if (cx > 0) {
          const n = cur - 1;
          if (compMap[n] === 0 && quantLabels[n] === targetColor) {
            compMap[n] = compId;
            bfsQueue[tail++] = n;
          }
        }
        if (cx < width - 1) {
          const n = cur + 1;
          if (compMap[n] === 0 && quantLabels[n] === targetColor) {
            compMap[n] = compId;
            bfsQueue[tail++] = n;
          }
        }
        if (cy > 0) {
          const n = cur - width;
          if (compMap[n] === 0 && quantLabels[n] === targetColor) {
            compMap[n] = compId;
            bfsQueue[tail++] = n;
          }
        }
        if (cy < height - 1) {
          const n = cur + width;
          if (compMap[n] === 0 && quantLabels[n] === targetColor) {
            compMap[n] = compId;
            bfsQueue[tail++] = n;
          }
        }
      }
      compArea.push(tail);
    }

    // STEP 5: Merge Small Regions Completely (ensuring zero orphan/unfillable regions)
    const minArea = Math.max(48, settings.minRegionSize);
    const parent = new Int32Array(compId + 1);
    for (let i = 0; i <= compId; i++) parent[i] = i;

    const findRoot = (x: number): number => {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    };

    for (let pass = 0; pass < 4; pass++) {
      const bestNeighbor = new Int32Array(compId + 1);
      const bestScore = new Float64Array(compId + 1);
      bestScore.fill(Infinity);

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const idx = y * width + x;
          const rA = findRoot(compMap[idx]);
          if (compArea[rA] >= minArea) continue;

          const cA = mergedCentroids[compColor[rA]];
          const checkNeighbor = (nIdx: number) => {
            const rB = findRoot(compMap[nIdx]);
            if (rA === rB) return;
            const cB = mergedCentroids[compColor[rB]];
            const dist = perceptualDistSq(cA[0], cA[1], cA[2], cB[0], cB[1], cB[2]);
            const score = dist - Math.min(250, compArea[rB] * 0.25);
            if (score < bestScore[rA]) {
              bestScore[rA] = score;
              bestNeighbor[rA] = rB;
            }
          };

          if (x < width - 1) checkNeighbor(idx + 1);
          if (y < height - 1) checkNeighbor(idx + width);
          if (x > 0) checkNeighbor(idx - 1);
          if (y > 0) checkNeighbor(idx - width);
        }
      }

      let mergedAny = false;
      for (let r = 1; r <= compId; r++) {
        if (parent[r] !== r || compArea[r] >= minArea) continue;
        const nb = findRoot(bestNeighbor[r]);
        if (nb > 0 && nb !== r) {
          parent[r] = nb;
          compArea[nb] += compArea[r];
          compArea[r] = 0;
          mergedAny = true;
        }
      }
      if (!mergedAny) break;
    }

    const rootToCompact = new Int32Array(compId + 1);
    const compactColors: number[] = [0];
    let compactCount = 0;
    const regionMap = new Uint16Array(pixelCount);

    for (let i = 0; i < pixelCount; i++) {
      const root = findRoot(compMap[i]);
      let cid = rootToCompact[root];
      if (cid === 0) {
        if (compactCount < 65000) {
          compactCount++;
          cid = compactCount;
          rootToCompact[root] = cid;
          compactColors.push(compColor[root]);
        } else {
          cid = 1;
        }
      }
      regionMap[i] = cid;
    }

    // STEP 6: Razor-Thin 1px Clean Dividing Lines
    postProgress('outlining', 86);
    const outlineMask = new Uint8Array(pixelCount);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        const r = regionMap[idx];
        if ((x < width - 1 && regionMap[idx + 1] !== r) || (y < height - 1 && regionMap[idx + width] !== r)) {
          outlineMask[idx] = 1;
        }
      }
    }

    // Thin 1px outer frame
    for (let x = 0; x < width; x++) {
      outlineMask[x] = 1;
      outlineMask[(height - 1) * width + x] = 1;
    }
    for (let y = 0; y < height; y++) {
      outlineMask[y * width] = 1;
      outlineMask[y * width + (width - 1)] = 1;
    }

    const sketchPreview = new Uint8ClampedArray(pixelCount * 4);
    for (let i = 0; i < pixelCount; i++) {
      const p = i * 4;
      if (outlineMask[i]) {
        sketchPreview[p] = 71;
        sketchPreview[p + 1] = 85;
        sketchPreview[p + 2] = 105;
      } else {
        sketchPreview[p] = 255;
        sketchPreview[p + 1] = 255;
        sketchPreview[p + 2] = 255;
      }
      sketchPreview[p + 3] = 255;
    }
    postProgress('outlining', 92, sketchPreview, width, height);

    // STEP 7: Guarantee every pixel in regionMap belongs to a valid fillable region
    postProgress('labeling', 96);
    const minXs = new Int32Array(compactCount + 1).fill(width);
    const minYs = new Int32Array(compactCount + 1).fill(height);
    const maxXs = new Int32Array(compactCount + 1).fill(0);
    const maxYs = new Int32Array(compactCount + 1).fill(0);
    const interiorAreas = new Int32Array(compactCount + 1);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        if (outlineMask[idx] !== 0) continue;
        const r = regionMap[idx];
        interiorAreas[r]++;
        if (x < minXs[r]) minXs[r] = x;
        if (y < minYs[r]) minYs[r] = y;
        if (x > maxXs[r]) maxXs[r] = x;
        if (y > maxYs[r]) maxYs[r] = y;
      }
    }

    // Reassign any tiny <12px sliver into an adjacent valid region so NO unfillable orphan pixels exist
    const validLookup = new Uint8Array(compactCount + 1);
    for (let r = 1; r <= compactCount; r++) {
      if (interiorAreas[r] >= 12) validLookup[r] = 1;
    }

    for (let i = 0; i < pixelCount; i++) {
      const r = regionMap[i];
      if (validLookup[r]) continue;
      // Scan nearby pixels for a valid region
      const x = i % width;
      const y = (i / width) | 0;
      let replacement = 1;
      outer: for (let rad = 1; rad <= 6; rad++) {
        for (let dy = -rad; dy <= rad; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= height) continue;
          for (let dx = -rad; dx <= rad; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= width) continue;
            const nr = regionMap[ny * width + nx];
            if (validLookup[nr]) {
              replacement = nr;
              break outer;
            }
          }
        }
      }
      regionMap[i] = replacement;
      if (outlineMask[i] === 0) {
        interiorAreas[replacement]++;
        if (x < minXs[replacement]) minXs[replacement] = x;
        if (y < minYs[replacement]) minYs[replacement] = y;
        if (x > maxXs[replacement]) maxXs[replacement] = x;
        if (y > maxYs[replacement]) maxYs[replacement] = y;
      }
    }

    const usedColorIdxSet = new Set<number>();
    const survivingIds: number[] = [];
    for (let r = 1; r <= compactCount; r++) {
      if (validLookup[r]) {
        survivingIds.push(r);
        usedColorIdxSet.add(compactColors[r]);
      }
    }

    const sortedColorIdxs = Array.from(usedColorIdxSet).sort((a, b) => a - b);
    const colorIdxToNumber = new Map<number, number>();
    const palette: ColorPaletteEntry[] = sortedColorIdxs.map((cIdx, idx) => {
      const num = idx + 1;
      colorIdxToNumber.set(cIdx, num);
      const [cr, cg, cb] = mergedCentroids[cIdx];
      return {
        number: num,
        color: rgbToHex(cr, cg, cb),
        name: nearestColorName(cr, cg, cb),
      };
    });

    const regions: RasterRegion[] = [];
    for (const r of survivingIds) {
      const minX = minXs[r];
      const minY = minYs[r];
      const maxX = maxXs[r];
      const maxY = maxYs[r];
      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const distBuf = new Int16Array(bw * bh);

      for (let ly = 0; ly < bh; ly++) {
        const gy = minY + ly;
        for (let lx = 0; lx < bw; lx++) {
          const gx = minX + lx;
          const gIdx = gy * width + gx;
          if (regionMap[gIdx] !== r || outlineMask[gIdx] !== 0) {
            distBuf[ly * bw + lx] = 0;
          } else {
            const top = ly > 0 ? distBuf[(ly - 1) * bw + lx] : 0;
            const left = lx > 0 ? distBuf[ly * bw + (lx - 1)] : 0;
            distBuf[ly * bw + lx] = Math.min(top, left) + 1;
          }
        }
      }

      let bestDist = 0;
      let bestX = Math.round((minX + maxX) / 2);
      let bestY = Math.round((minY + maxY) / 2);

      for (let ly = bh - 1; ly >= 0; ly--) {
        const gy = minY + ly;
        for (let lx = bw - 1; lx >= 0; lx--) {
          const li = ly * bw + lx;
          if (distBuf[li] === 0) continue;
          const bot = ly < bh - 1 ? distBuf[(ly + 1) * bw + lx] : 0;
          const right = lx < bw - 1 ? distBuf[ly * bw + (lx + 1)] : 0;
          const val = Math.min(distBuf[li], Math.min(bot, right) + 1);
          distBuf[li] = val;
          if (val > bestDist) {
            bestDist = val;
            bestX = minX + lx;
            bestY = gy;
          }
        }
      }

      regions.push({
        id: r,
        colorNumber: colorIdxToNumber.get(compactColors[r]) ?? 1,
        labelX: bestX,
        labelY: bestY,
        inscribedRadius: bestDist,
        area: interiorAreas[r],
        minX,
        minY,
        maxX,
        maxY,
      });
    }

    const unsuitableWarning = regions.length < 3 || palette.length < 2;

    const doneMsg: WorkerCompleteMessage = {
      type: 'complete',
      width,
      height,
      regionMapBuffer: regionMap.buffer,
      outlineMaskBuffer: outlineMask.buffer,
      palette,
      regions,
      unsuitableWarning,
    };
    postToMain(doneMsg, [regionMap.buffer, outlineMask.buffer]);
  } catch (err) {
    const errMsg: WorkerErrorMessage = {
      type: 'error',
      message: err instanceof Error ? err.message : 'Failed to process image',
    };
    postToMain(errMsg);
  }
};
