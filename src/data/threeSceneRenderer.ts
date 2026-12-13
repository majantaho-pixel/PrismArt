import * as THREE from 'three';
import { getCachedThumb, setCachedThumb } from '@/src/db/storage';
import { EXPANDED_CGI3D_SCENES } from './expandedScenesCatalog';
import { CGI_BY_ID, CgiSceneSpec } from './scenes3dCatalog';
import { addStudioLights, createSkyDome, disposeSceneResources } from './threeMaterialsAndHelpers';
import {
  buildAnimalScene,
  buildBirdScene,
  buildCastleScene,
  buildPrincessScene,
  buildSupercarScene,
} from './threeSceneBuilders';
import { buildCartoon3dScene } from './threeSceneBuildersCartoon3d';
import {
  buildCharacterScene,
  buildDinoScene,
  buildNatureScene,
  buildSpaceScene,
  buildUnderwaterScene,
} from './threeSceneBuildersExtra';
import { buildRoyalFantasyScene } from './threeSceneBuildersRoyal';
import { buildStorybookScene } from './threeSceneBuildersStorybook';

const ALL_CGI_BY_ID: Record<string, CgiSceneSpec> = {
  ...CGI_BY_ID,
  ...Object.fromEntries(EXPANDED_CGI3D_SCENES.map((s) => [s.id, s])),
};

const memoryThumbCache = new Map<string, string>();
let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedMaxSize = 2048;
let webglUnavailable = false;
let renderQueue: Promise<void> = Promise.resolve();

function getRenderer(): THREE.WebGLRenderer | null {
  if (webglUnavailable) return null;
  if (sharedRenderer) return sharedRenderer;
  try {
    const canvas = document.createElement('canvas');
    sharedRenderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    sharedRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    sharedRenderer.toneMappingExposure = 1.2;
    sharedRenderer.shadowMap.enabled = true;
    sharedRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    sharedRenderer.outputColorSpace = THREE.SRGBColorSpace;
    const gl = sharedRenderer.getContext();
    const maxRb = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number;
    sharedMaxSize = Math.min(3840, Math.max(1024, maxRb || 2048));
    return sharedRenderer;
  } catch {
    webglUnavailable = true;
    return null;
  }
}

/**
 * Adds cinematic sunlit bloom, warm rim glow, and gentle vignette
 * and scales cleanly up to full 4K (3840 × 2880) when requested.
 */
function applyCinematicPolish(
  sourceCanvas: HTMLCanvasElement,
  spec: CgiSceneSpec,
  outWidth: number,
  outHeight: number,
): string {
  const comp = document.createElement('canvas');
  comp.width = outWidth;
  comp.height = outHeight;
  const ctx = comp.getContext('2d');
  if (!ctx) return sourceCanvas.toDataURL('image/jpeg', 0.92);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sourceCanvas, 0, 0, outWidth, outHeight);

  // Soft volumetric sunlight/moonlight bloom in upper sky
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const gx = outWidth * 0.72;
  const gy = outHeight * 0.22;
  const rad = Math.max(outWidth, outHeight) * 0.58;
  const bloom = ctx.createRadialGradient(gx, gy, rad * 0.04, gx, gy, rad);
  bloom.addColorStop(0, spec.isNight ? 'rgba(186, 230, 253, 0.28)' : 'rgba(254, 240, 138, 0.32)');
  bloom.addColorStop(0.45, spec.isNight ? 'rgba(139, 92, 246, 0.10)' : 'rgba(253, 224, 71, 0.12)');
  bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, outWidth, outHeight);
  ctx.restore();

  // Gentle studio film vignette
  ctx.save();
  const vig = ctx.createRadialGradient(
    outWidth * 0.5,
    outHeight * 0.48,
    Math.min(outWidth, outHeight) * 0.36,
    outWidth * 0.5,
    outHeight * 0.5,
    Math.max(outWidth, outHeight) * 0.76,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(15, 23, 42, 0.24)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, outWidth, outHeight);
  ctx.restore();

  return comp.toDataURL('image/jpeg', 0.93);
}

function renderCanvas2d3dFallback(spec: CgiSceneSpec, width: number, height: number): string {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, spec.skyTop);
  sky.addColorStop(0.55, spec.skyMid);
  sky.addColorStop(1, spec.skyHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = spec.ambientTint + '55';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.68);
  ctx.quadraticCurveTo(width * 0.28, height * 0.42, width * 0.56, height * 0.66);
  ctx.quadraticCurveTo(width * 0.82, height * 0.46, width, height * 0.68);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  const ground = ctx.createLinearGradient(0, height * 0.62, 0, height);
  ground.addColorStop(0, spec.groundColor);
  ground.addColorStop(1, '#0F172A');
  ctx.fillStyle = ground;
  ctx.fillRect(0, height * 0.68, width, height * 0.32);

  const cx = width * 0.5;
  const cy = height * 0.52;
  const rad = Math.min(width, height) * 0.22;
  const orb = ctx.createRadialGradient(cx - rad * 0.35, cy - rad * 0.35, rad * 0.08, cx, cy, rad);
  orb.addColorStop(0, '#FFFFFF');
  orb.addColorStop(0.32, spec.primaryColor);
  orb.addColorStop(0.85, spec.secondaryColor);
  orb.addColorStop(1, '#0F172A');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.fill();

  const accentOrb = ctx.createRadialGradient(cx + rad * 0.6, cy - rad * 0.6, 2, cx + rad * 0.6, cy - rad * 0.6, rad * 0.38);
  accentOrb.addColorStop(0, '#FFFFFF');
  accentOrb.addColorStop(0.4, spec.accentColor);
  accentOrb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = accentOrb;
  ctx.beginPath();
  ctx.arc(cx + rad * 0.6, cy - rad * 0.6, rad * 0.38, 0, Math.PI * 2);
  ctx.fill();

  return c.toDataURL('image/jpeg', 0.9);
}

function renderSpecNow(spec: CgiSceneSpec, reqWidth: number, reqHeight: number): string {
  const renderer = getRenderer();
  if (!renderer) {
    return renderCanvas2d3dFallback(spec, reqWidth, reqHeight);
  }

  const scale = Math.min(1, sharedMaxSize / Math.max(reqWidth, reqHeight));
  const w = Math.max(64, Math.round(reqWidth * scale));
  const h = Math.max(64, Math.round(reqHeight * scale));

  renderer.setSize(w, h, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);

  scene.add(createSkyDome(spec));
  addStudioLights(scene, spec);

  switch (spec.category) {
    case 'princesses':
      buildPrincessScene(scene, camera, spec);
      break;
    case 'castles':
      buildCastleScene(scene, camera, spec);
      break;
    case 'animals':
      buildAnimalScene(scene, camera, spec);
      break;
    case 'birds':
      buildBirdScene(scene, camera, spec);
      break;
    case 'supercars':
      buildSupercarScene(scene, camera, spec);
      break;
    case 'dinosaurs':
      buildDinoScene(scene, camera, spec);
      break;
    case 'underwater':
      buildUnderwaterScene(scene, camera, spec);
      break;
    case 'space':
      buildSpaceScene(scene, camera, spec);
      break;
    case 'characters':
      buildCharacterScene(scene, camera, spec);
      break;
    case 'nature':
      buildNatureScene(scene, camera, spec);
      break;
    case 'royal_fantasy':
      buildRoyalFantasyScene(scene, camera, spec);
      break;
    case 'storybook_adventures':
      buildStorybookScene(scene, camera, spec);
      break;
    case 'cartoon_3d_world':
      buildCartoon3dScene(scene, camera, spec);
      break;
  }

  renderer.render(scene, camera);
  const url = applyCinematicPolish(renderer.domElement, spec, reqWidth, reqHeight);
  disposeSceneResources(scene);
  return url;
}

export function renderCgiSceneDataUrl(
  sceneId: string,
  width = 3840,
  height = 2880,
): Promise<string> {
  const spec = ALL_CGI_BY_ID[sceneId];
  if (!spec) return Promise.resolve('');

  const task = renderQueue.then(
    () =>
      new Promise<string>((resolve) => {
        requestAnimationFrame(() => {
          resolve(renderSpecNow(spec, width, height));
        });
      }),
  );
  renderQueue = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}

export function getCgiSpecById(sceneId: string): CgiSceneSpec | undefined {
  return ALL_CGI_BY_ID[sceneId];
}

export async function getCgiSceneThumbnail(sceneId: string): Promise<string> {
  const mem = memoryThumbCache.get(sceneId);
  if (mem) return mem;

  const cacheKey = `v4_thumb_${sceneId}`;
  const disk = await getCachedThumb(cacheKey);
  if (disk) {
    memoryThumbCache.set(sceneId, disk);
    return disk;
  }

  const dataUrl = await renderCgiSceneDataUrl(sceneId, 520, 390);
  if (dataUrl) {
    memoryThumbCache.set(sceneId, dataUrl);
    setCachedThumb(cacheKey, dataUrl);
  }
  return dataUrl;
}
