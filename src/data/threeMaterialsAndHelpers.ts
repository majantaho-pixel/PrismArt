import * as THREE from 'three';
import type { CgiSceneSpec } from './scenes3dCatalog';

export function makePbrMat(
  color: string,
  opts: {
    roughness?: number;
    metalness?: number;
    clearcoat?: number;
    sheen?: number;
    sheenColor?: string;
    emissive?: string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    map?: THREE.Texture;
    bumpMap?: THREE.Texture;
    bumpScale?: number;
    side?: THREE.Side;
  } = {},
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: opts.roughness ?? 0.38,
    metalness: opts.metalness ?? 0.06,
    clearcoat: opts.clearcoat ?? 0.16,
    clearcoatRoughness: 0.16,
    sheen: opts.sheen ?? 0,
    sheenColor: opts.sheenColor ? new THREE.Color(opts.sheenColor) : new THREE.Color('#FFFFFF'),
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color('#000000'),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    map: opts.map ?? null,
    bumpMap: opts.bumpMap ?? null,
    bumpScale: opts.bumpScale ?? 0.035,
    side: opts.side ?? THREE.FrontSide,
  });
}

export function createSoftGlowTexture(hex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, hex);
  grad.addColorStop(0.35, hex + 'AA');
  grad.addColorStop(1, hex + '00');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createIrisTexture(irisColor: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 60);
  grad.addColorStop(0, '#0F172A');
  grad.addColorStop(0.35, '#0F172A');
  grad.addColorStop(0.38, irisColor);
  grad.addColorStop(0.84, irisColor);
  grad.addColorStop(1, '#0F172A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 24, 64 + Math.sin(a) * 24);
    ctx.lineTo(64 + Math.cos(a) * 53, 64 + Math.sin(a) * 53);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRichAlbedoTexture(
  kind: 'brocade' | 'meadow' | 'cobble' | 'oceanSand' | 'plumage' | 'embroidery' | 'woodgrain',
  baseHex: string,
  accentHex: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  if (kind === 'brocade') {
    ctx.strokeStyle = accentHex + '88';
    ctx.lineWidth = 2;
    for (let y = 16; y < 256; y += 32) {
      for (let x = 16; x < 256; x += 32) {
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = accentHex + '55';
        ctx.beginPath();
        ctx.arc(x + 16, y + 16, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (kind === 'embroidery') {
    ctx.strokeStyle = accentHex + 'CC';
    ctx.lineWidth = 2.2;
    for (let y = 24; y < 256; y += 48) {
      for (let x = 24; x < 256; x += 48) {
        for (let p = 0; p < 6; p++) {
          const a = (p / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 6, 3, a, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Delicate gold hem lace stripe
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 236);
    ctx.lineTo(256, 236);
    ctx.stroke();
  } else if (kind === 'woodgrain') {
    ctx.strokeStyle = accentHex + '66';
    ctx.lineWidth = 2;
    for (let y = 12; y < 256; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.04 + y) * 3);
      }
      ctx.stroke();
    }
  } else if (kind === 'meadow') {
    for (let i = 0; i < 260; i++) {
      const x = (i * 43) % 256;
      const y = (i * 97) % 256;
      ctx.fillStyle = i % 7 === 0 ? accentHex : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(x, y, i % 7 === 0 ? 3.2 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'cobble') {
    ctx.strokeStyle = 'rgba(15,23,42,0.18)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      const off = (row % 2) * 24;
      for (let col = -1; col < 6; col++) {
        const x = col * 48 + off;
        ctx.fillStyle = (row + col) % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.06)';
        ctx.fillRect(x + 2, y + 2, 44, 28);
        ctx.strokeRect(x + 2, y + 2, 44, 28);
      }
    }
  } else if (kind === 'oceanSand') {
    for (let y = 0; y < 256; y += 16) {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) {
        const wy = y + Math.sin(x * 0.08 + y * 0.1) * 5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  } else if (kind === 'plumage') {
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 12; col++) {
        const x = col * 22 + (row % 2) * 11;
        const y = row * 22;
        ctx.fillStyle = accentHex + '44';
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBumpTexture(mode: 'stone' | 'scales' | 'fur' | 'caustics'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  if (mode === 'stone') {
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      const off = (row % 2) * 32;
      for (let col = -1; col < 5; col++) {
        const x = col * 64 + off;
        const shade = 110 + ((row * 19 + col * 31) & 39);
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fillRect(x + 2, y + 2, 60, 28);
      }
    }
  } else if (mode === 'scales') {
    for (let r = 0; r < 14; r++) {
      for (let col = 0; col < 14; col++) {
        const x = col * 20 + (r % 2) * 10;
        const y = r * 20;
        const g = ctx.createRadialGradient(x, y, 2, x, y, 11);
        g.addColorStop(0, '#E2E2E2');
        g.addColorStop(1, '#505050');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (mode === 'caustics') {
    ctx.fillStyle = '#404040';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 20; i++) {
      const cx = (i * 53) % 256;
      const cy = (i * 89) % 256;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 34, 22, (i * 0.7) % Math.PI, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = '#B0B0B0';
    ctx.lineWidth = 2;
    for (let i = 0; i < 240; i++) {
      const x = (i * 37) % 256;
      const y = (i * 71) % 256;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 4, y + 9);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function createSkyDome(spec: CgiSceneSpec): THREE.Mesh {
  const geo = new THREE.SphereGeometry(52, 40, 28);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(spec.skyTop) },
      midColor: { value: new THREE.Color(spec.skyMid) },
      botColor: { value: new THREE.Color(spec.skyHorizon) },
      sunColor: { value: new THREE.Color(spec.isNight ? '#E0F2FE' : '#FEF08A') },
      isNight: { value: spec.isNight ? 1.0 : 0.0 },
      isUnderwater: { value: spec.isUnderwater ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 botColor;
      uniform vec3 sunColor;
      uniform float isNight;
      uniform float isUnderwater;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = dir.y;
        float t1 = smoothstep(-0.08, 0.25, h);
        float t2 = smoothstep(0.22, 0.80, h);
        vec3 col = mix(botColor, midColor, t1);
        col = mix(col, topColor, t2);

        // Soft glowing sun / moon disc & corona
        vec3 sunDir = normalize(vec3(0.42, 0.36, -0.82));
        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += sunColor * pow(sunAmt, 24.0) * 0.55;
        col += sunColor * pow(sunAmt, 3.5) * 0.18;

        // Atmospheric layered clouds or underwater light shafts
        if (isUnderwater > 0.5) {
          float shaft = sin(dir.x * 16.0 + dir.z * 6.0) * 0.5 + 0.5;
          col += vec3(0.35, 0.78, 0.95) * pow(shaft, 3.0) * smoothstep(-0.1, 0.7, h) * 0.24;
        } else if (isNight < 0.5 && h > 0.02) {
          vec2 uv = dir.xz / (h + 0.22);
          float cl = noise2(uv * 2.4) * 0.65 + noise2(uv * 5.2) * 0.35;
          float cloudMask = smoothstep(0.55, 0.86, cl) * smoothstep(0.02, 0.25, h);
          col = mix(col, mix(vec3(1.0), sunColor, 0.25), cloudMask * 0.45);
        } else if (isNight > 0.5 && h > 0.0) {
          vec2 stUv = floor(dir.xy * 180.0 + dir.z * 90.0);
          float st = step(0.992, hash21(stUv));
          col += vec3(0.9, 0.96, 1.0) * st * 0.85;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

export function addStudioLights(scene: THREE.Scene, spec: CgiSceneSpec): void {
  const hemi = new THREE.HemisphereLight(
    new THREE.Color(spec.ambientTint),
    new THREE.Color(spec.groundColor).multiplyScalar(0.55),
    spec.isNight ? 1.05 : 1.25,
  );
  scene.add(hemi);

  const key = new THREE.DirectionalLight('#FFF7ED', spec.isNight ? 2.0 : 2.55);
  key.position.set(5.5, 8.5, 6.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 30;
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -8;
  key.shadow.bias = -0.0008;
  scene.add(key);

  const rim = new THREE.DirectionalLight(spec.accentColor, 1.55);
  rim.position.set(-5.5, 4.8, -5.5);
  scene.add(rim);

  const fill = new THREE.PointLight(spec.secondaryColor, 1.35, 22);
  fill.position.set(-4.2, 2.8, 4.5);
  scene.add(fill);
}

export function addBokehGlows(
  scene: THREE.Scene,
  colorHex: string,
  count: number,
  spreadX = 9,
  spreadY = 5.5,
  zDepth = -4.5,
): void {
  const tex = createSoftGlowTexture(colorHex);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0.45 + (i % 3) * 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    const px = Math.sin(i * 2.31) * spreadX * 0.58;
    const py = 0.8 + ((i * 1.67) % spreadY);
    const pz = zDepth + Math.cos(i * 1.9) * 2.5;
    sprite.position.set(px, py, pz);
    const s = 0.5 + (i % 4) * 0.36;
    sprite.scale.set(s, s, 1);
    scene.add(sprite);
  }
}

export interface PixarHeadOptions {
  skinColor: string;
  irisColor: string;
  noseColor?: string;
  blushColor?: string;
  eyeScale?: number;
  snout?: boolean;
  browColor?: string;
}

export function createPixarHead(opts: PixarHeadOptions): THREE.Group {
  const head = new THREE.Group();
  const skinMat = makePbrMat(opts.skinColor, {
    roughness: 0.44,
    sheen: 0.52,
    sheenColor: '#FFE4E6',
    clearcoat: 0.16,
  });

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.68, 36, 28), skinMat);
  cranium.scale.set(1.03, 0.98, 0.96);
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  head.add(cranium);

  const cheekGeo = new THREE.SphereGeometry(0.32, 22, 18);
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, skinMat);
    cheek.position.set(side * 0.28, -0.15, 0.36);
    cheek.scale.set(1, 0.88, 0.85);
    head.add(cheek);
  }

  if (opts.blushColor !== 'none') {
    const blushMat = makePbrMat(opts.blushColor || '#FB7185', {
      roughness: 0.62,
      transparent: true,
      opacity: 0.44,
    });
    const blushGeo = new THREE.SphereGeometry(0.14, 16, 12);
    for (const side of [-1, 1]) {
      const blush = new THREE.Mesh(blushGeo, blushMat);
      blush.position.set(side * 0.38, -0.12, 0.52);
      blush.scale.set(1.2, 0.72, 0.35);
      head.add(blush);
    }
  }

  if (opts.snout) {
    const snoutMesh = new THREE.Mesh(new THREE.SphereGeometry(0.31, 24, 18), skinMat);
    snoutMesh.position.set(0, -0.15, 0.56);
    snoutMesh.scale.set(1.1, 0.82, 0.95);
    head.add(snoutMesh);
  }

  const eyeScale = opts.eyeScale ?? 1;
  const scleraMat = makePbrMat('#FFFFFF', { roughness: 0.05, clearcoat: 1.0 });
  const irisTex = createIrisTexture(opts.irisColor);
  const irisMat = makePbrMat('#FFFFFF', { roughness: 0.1, clearcoat: 1.0, map: irisTex });
  const catchMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const browMat = makePbrMat(opts.browColor || '#1E293B', { roughness: 0.45 });

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.24, 0.06, 0.56);
    eyeGroup.scale.setScalar(eyeScale);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 18), scleraMat);
    sclera.scale.set(0.95, 1.08, 0.72);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.098, 22, 16), irisMat);
    iris.position.set(-side * 0.012, 0.0, 0.068);
    iris.scale.set(1, 1.08, 0.52);
    eyeGroup.add(iris);

    const catch1 = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), catchMat);
    catch1.position.set(-0.034, 0.044, 0.12);
    eyeGroup.add(catch1);

    const catch2 = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), catchMat);
    catch2.position.set(0.03, -0.028, 0.12);
    eyeGroup.add(catch2);

    const browCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.12, 0.15, 0.03),
      new THREE.Vector3(0, 0.21, 0.06),
      new THREE.Vector3(0.12, 0.14, 0.03),
    );
    const brow = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 12, 0.022, 8, false), browMat);
    eyeGroup.add(brow);

    head.add(eyeGroup);
  }

  const noseMat = makePbrMat(opts.noseColor || opts.skinColor, { roughness: 0.24, clearcoat: 0.65 });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), noseMat);
  nose.position.set(0, -0.08, opts.snout ? 0.84 : 0.67);
  nose.scale.set(1.15, 0.85, 0.9);
  head.add(nose);

  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.15, -0.22, opts.snout ? 0.72 : 0.59),
    new THREE.Vector3(0, -0.29, opts.snout ? 0.81 : 0.65),
    new THREE.Vector3(0.15, -0.22, opts.snout ? 0.72 : 0.59),
  );
  const smileMat = makePbrMat('#9F1239', { roughness: 0.32 });
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 14, 0.018, 8, false), smileMat);
  head.add(smile);

  return head;
}

export function createCloudCluster(scale = 1, tint = '#FFFFFF'): THREE.Group {
  const g = new THREE.Group();
  const mat = makePbrMat(tint, { roughness: 0.85, sheen: 0.55, sheenColor: '#FEF3C7' });
  const blobs: Array<[number, number, number, number]> = [
    [0, 0.1, 0, 0.55],
    [-0.45, 0, 0.05, 0.42],
    [0.45, 0.02, -0.04, 0.44],
    [0.15, 0.32, 0.05, 0.38],
    [-0.22, 0.26, -0.05, 0.34],
  ];
  for (const [x, y, z, r] of blobs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat);
    m.position.set(x, y, z);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createFlowerCluster(petalColor: string, centerColor = '#FACC15', scale = 1): THREE.Group {
  const g = new THREE.Group();
  const petalMat = makePbrMat(petalColor, { roughness: 0.32, sheen: 0.65 });
  const centerMat = makePbrMat(centerColor, { roughness: 0.28, emissive: centerColor, emissiveIntensity: 0.18 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), petalMat);
    p.scale.set(1.2, 0.45, 0.9);
    p.position.set(Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18);
    p.rotation.y = -a;
    g.add(p);
  }
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), centerMat);
  c.position.y = 0.04;
  g.add(c);
  g.scale.setScalar(scale);
  return g;
}

export function disposeSceneResources(scene: THREE.Scene): void {
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshPhysicalMaterial;
        std.map?.dispose();
        std.bumpMap?.dispose();
        const spr = m as THREE.SpriteMaterial;
        spr.map?.dispose();
        m.dispose();
      }
    }
  });
}
