import * as THREE from 'three';
import type { CgiSceneSpec } from './scenes3dCatalog';
import {
  addBokehGlows,
  createBumpTexture,
  createCloudCluster,
  createFlowerCluster,
  createPixarHead,
  createRichAlbedoTexture,
  makePbrMat,
} from './threeMaterialsAndHelpers';

function addRoyalFigure(
  scene: THREE.Scene,
  spec: CgiSceneSpec,
  opts: {
    posX?: number;
    posY?: number;
    posZ?: number;
    rotY?: number;
    hasWings?: boolean;
    hasScepter?: boolean;
    hasCrownLarge?: boolean;
    hairColor?: string;
    irisColor?: string;
  },
): void {
  const princess = new THREE.Group();
  const embroiderMap = createRichAlbedoTexture('embroidery', spec.primaryColor, spec.secondaryColor);
  const gownMat = makePbrMat('#FFFFFF', {
    roughness: 0.28,
    sheen: 0.95,
    sheenColor: spec.secondaryColor,
    clearcoat: 0.34,
    map: embroiderMap,
  });
  const bodiceMat = makePbrMat(spec.primaryColor, { roughness: 0.24, sheen: 0.85, clearcoat: 0.35 });
  const goldMat = makePbrMat(spec.secondaryColor, { roughness: 0.18, metalness: 0.82, clearcoat: 0.7 });
  const accentMat = makePbrMat(spec.accentColor, { roughness: 0.25, sheen: 0.85 });
  const skinMat = makePbrMat('#FDE2C8', { roughness: 0.42, sheen: 0.42, sheenColor: '#FECDD3' });

  // Multi-tiered royal ballgown silhouette with train
  const pts = [
    new THREE.Vector2(1.58, 0),
    new THREE.Vector2(1.44, 0.44),
    new THREE.Vector2(1.12, 0.98),
    new THREE.Vector2(0.7, 1.54),
    new THREE.Vector2(0.32, 1.98),
    new THREE.Vector2(0.35, 2.38),
  ];
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(pts, 44), gownMat);
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  princess.add(skirt);

  // Scalloped royal overskirt petals & embroidered train fold
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const swag = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 14), accentMat);
    swag.scale.set(1.18, 0.72, 0.72);
    swag.position.set(Math.cos(a) * 0.82, 0.9, Math.sin(a) * 0.82);
    swag.rotation.y = -a;
    princess.add(swag);
  }

  // Gold jeweled belt + bodice necklace
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 14, 32), goldMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 1.96;
  princess.add(belt);
  const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 10, 24), goldMat);
  necklace.rotation.x = Math.PI / 2.2;
  necklace.position.set(0, 2.36, 0.1);
  princess.add(necklace);

  const gemMat = makePbrMat(spec.accentColor, {
    roughness: 0.08,
    clearcoat: 1.0,
    emissive: spec.accentColor,
    emissiveIntensity: 0.35,
  });
  const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), gemMat);
  pendant.position.set(0, 2.28, 0.28);
  princess.add(pendant);

  if (opts.hasWings) {
    const wingMat = makePbrMat(spec.accentColor, {
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.56,
      emissive: spec.accentColor,
      emissiveIntensity: 0.28,
    });
    for (const side of [-1, 1]) {
      const upper = new THREE.Mesh(new THREE.SphereGeometry(0.84, 22, 16), wingMat);
      upper.scale.set(1.3, 0.76, 0.07);
      upper.position.set(side * 0.95, 2.58, -0.35);
      upper.rotation.set(0.15, side * -0.25, side * 0.38);
      princess.add(upper);

      const lower = new THREE.Mesh(new THREE.SphereGeometry(0.58, 18, 14), wingMat);
      lower.scale.set(1.08, 0.65, 0.07);
      lower.position.set(side * 0.72, 2.0, -0.32);
      lower.rotation.set(0.15, side * -0.25, side * -0.35);
      princess.add(lower);
    }
  }

  for (const side of [-1, 1]) {
    const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 14), bodiceMat);
    sleeve.position.set(side * 0.45, 2.28, 0.02);
    princess.add(sleeve);

    const armCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(side * 0.45, 2.22, 0.04),
      new THREE.Vector3(side * 0.68, 1.94, 0.18),
      new THREE.Vector3(side * 0.54, 1.72, 0.4),
    );
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.07, 12, false), skinMat);
    arm.castShadow = true;
    princess.add(arm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 10), skinMat);
    hand.position.set(side * 0.54, 1.72, 0.4);
    princess.add(hand);
  }

  if (opts.hasScepter) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.92, 10), goldMat);
    rod.position.set(0.68, 2.08, 0.52);
    rod.rotation.set(0.32, 0, -0.28);
    princess.add(rod);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14),
      makePbrMat('#FEF08A', { emissive: '#FACC15', emissiveIntensity: 1.05, clearcoat: 1 }),
    );
    orb.position.set(0.81, 2.5, 0.66);
    princess.add(orb);
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.25, 16), skinMat);
  neck.position.y = 2.45;
  princess.add(neck);

  const head = createPixarHead({
    skinColor: '#FDE2C8',
    irisColor: opts.irisColor || '#2563EB',
    noseColor: '#FBC2A8',
    blushColor: '#FB7185',
    eyeScale: 1.08,
  });
  head.scale.setScalar(0.68);
  head.position.set(0, 2.94, 0.06);
  princess.add(head);

  const hairMat = makePbrMat(opts.hairColor || '#451A03', { roughness: 0.34, sheen: 0.78, sheenColor: '#FEF9C3' });
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.52, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.7), hairMat);
  hairCap.position.set(0, 3.02, -0.02);
  hairCap.rotation.x = -0.24;
  princess.add(hairCap);

  for (const side of [-1, 1]) {
    for (let b = 0; b < 6; b++) {
      const curl = new THREE.Mesh(new THREE.SphereGeometry(0.13 - b * 0.01, 14, 10), hairMat);
      curl.position.set(side * (0.34 + Math.sin(b * 0.5) * 0.06), 2.75 - b * 0.16, 0.08 + b * 0.03);
      princess.add(curl);
    }
  }

  // Ornate Royal Crown / Tiara
  const tiara = new THREE.Mesh(
    new THREE.TorusGeometry(opts.hasCrownLarge ? 0.32 : 0.28, 0.038, 12, 28, Math.PI * 1.25),
    goldMat,
  );
  tiara.position.set(0, 3.39, 0.16);
  tiara.rotation.set(0.32, 0, Math.PI * -0.12);
  princess.add(tiara);
  const spireCount = opts.hasCrownLarge ? 5 : 3;
  for (let c = 0; c < spireCount; c++) {
    const off = (c - (spireCount - 1) / 2) * 0.12;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.065), gemMat);
    gem.position.set(off, 3.5 - Math.abs(off) * 0.4, 0.34);
    princess.add(gem);
  }

  princess.position.set(opts.posX ?? 0, opts.posY ?? 0, opts.posZ ?? 0);
  princess.rotation.y = opts.rotY ?? 0;
  scene.add(princess);
}

export function buildRoyalFantasyScene(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  spec: CgiSceneSpec,
): void {
  const stoneBump = createBumpTexture('stone');
  const marbleMap = createRichAlbedoTexture('cobble', '#F8FAFC', spec.secondaryColor);
  const marbleMat = makePbrMat('#FFFFFF', { roughness: 0.22, clearcoat: 0.55, map: marbleMap, bumpMap: stoneBump, bumpScale: 0.015 });
  const goldMat = makePbrMat(spec.secondaryColor, { roughness: 0.2, metalness: 0.82 });
  const carpetMat = makePbrMat(spec.accentColor, { roughness: 0.45, sheen: 0.9 });

  const v = spec.variant;

  if (v === 'staircase' || v === 'ballroom') {
    camera.position.set(0.6, 2.75, 6.2);
    camera.lookAt(0, 2.0, -1.2);

    const floor = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 0.4, 48), marbleMat);
    floor.position.y = -0.2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Sweeping Grand Staircase Tiers + Velvet Carpet Runner
    for (let step = 0; step < 7; step++) {
      const w = 6.2 - step * 0.32;
      const stair = new THREE.Mesh(new THREE.BoxGeometry(w, 0.26, 0.72), marbleMat);
      stair.position.set(0, 0.13 + step * 0.26, -1.1 - step * 0.56);
      stair.receiveShadow = true;
      scene.add(stair);

      const runner = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 0.74), carpetMat);
      runner.position.set(0, 0.14 + step * 0.26, -1.1 - step * 0.56);
      scene.add(runner);
    }

    // Tall Arched Stained-Glass Palace Windows + Gold Columns
    const stainedMat = makePbrMat('#60A5FA', { emissive: spec.primaryColor, emissiveIntensity: 0.45, roughness: 0.15 });
    for (const wx of [-2.4, 0, 2.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 5.4, 20), marbleMat);
      col.position.set(wx - 1.2, 2.7, -5.0);
      scene.add(col);
      const win = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 2.2, 10, 16), stainedMat);
      win.position.set(wx, 3.6, -5.2);
      scene.add(win);
    }

    // Glowing Crystal Chandelier Overhead
    const chand = new THREE.Group();
    chand.position.set(0, 4.75, -1.2);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 10, 28), goldMat);
    ring.rotation.x = Math.PI / 2;
    chand.add(ring);
    const orbMat = makePbrMat('#FEF08A', { emissive: '#FACC15', emissiveIntensity: 1.3 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), orbMat);
      bulb.position.set(Math.cos(a) * 0.95, 0.14, Math.sin(a) * 0.95);
      chand.add(bulb);
    }
    scene.add(chand);

    addRoyalFigure(scene, spec, {
      posX: 0,
      posY: 0.78,
      posZ: -1.8,
      rotY: 0.12,
      hasCrownLarge: true,
      hasScepter: v === 'ballroom',
      hairColor: v === 'ballroom' ? '#FBBF24' : '#3B0764',
    });
  } else if (v === 'palace' || v === 'kingdom') {
    camera.position.set(0.7, 3.3, 8.9);
    camera.lookAt(0, 2.3, -1);

    const meadowMap = createRichAlbedoTexture('meadow', spec.groundColor, '#FBCFE8');
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(14, 42, 24, 0, Math.PI * 2, 0, Math.PI * 0.4),
      makePbrMat('#FFFFFF', { roughness: 0.65, map: meadowMap }),
    );
    hill.position.y = -11.4;
    hill.receiveShadow = true;
    scene.add(hill);

    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 6.8, 0.14, 48),
      makePbrMat('#38BDF8', { roughness: 0.06, clearcoat: 1, metalness: 0.15 }),
    );
    pool.position.set(0, -0.04, 1.5);
    scene.add(pool);

    const roofMat = makePbrMat(spec.primaryColor, { roughness: 0.22, clearcoat: 0.65 });
    const winGlow = makePbrMat('#FEF08A', { emissive: '#FACC15', emissiveIntensity: 1.0 });

    const keep = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.8, 2.6), marbleMat);
    keep.position.set(0, 1.4, -1.5);
    keep.castShadow = true;
    scene.add(keep);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.35, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), goldMat);
    dome.position.set(0, 3.1, -1.5);
    scene.add(dome);

    for (const [tx, tz, tr, th] of [
      [-1.95, -0.4, 0.58, 3.8],
      [1.95, -0.4, 0.58, 3.8],
      [-2.8, -2.1, 0.52, 4.4],
      [2.8, -2.1, 0.52, 4.4],
      [0, -2.4, 0.85, 5.2],
    ]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(tr * 0.92, tr, th, 24), marbleMat);
      tower.position.set(tx, th / 2, tz);
      tower.castShadow = true;
      scene.add(tower);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(tr * 1.24, th * 0.45, 24), roofMat);
      roof.position.set(tx, th + th * 0.22, tz);
      scene.add(roof);
      const win = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 8, 12), winGlow);
      win.position.set(tx, th * 0.68, tz + tr * 0.9);
      scene.add(win);
    }

    for (const [fx, fz] of [[-2.4, 2.8], [2.4, 2.8], [-1.5, 3.6], [1.5, 3.6]]) {
      const fl = createFlowerCluster(spec.accentColor, '#FDE047', 1.3);
      fl.position.set(fx, 0.14, fz);
      scene.add(fl);
    }
    for (const [cx, cy, cz, cs] of [[-4.4, 5.0, -6.5, 1.5], [4.4, 5.2, -7.0, 1.6]]) {
      const cl = createCloudCluster(cs, '#FFFFFF');
      cl.position.set(cx, cy, cz);
      scene.add(cl);
    }
  } else if (v === 'garden' || v === 'fairy') {
    camera.position.set(0.3, 2.25, 5.4);
    camera.lookAt(0, 1.7, 0);

    const meadowMap = createRichAlbedoTexture('meadow', spec.groundColor, spec.accentColor);
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 8.5, 0.45, 48),
      makePbrMat('#FFFFFF', { roughness: 0.65, map: meadowMap }),
    );
    ground.position.y = -0.22;
    ground.receiveShadow = true;
    scene.add(ground);

    // Royal Marble Fountain & Rose Archway
    const fountain = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.55, 28), marbleMat);
    fountain.position.set(-2.2, 0.28, -2.1);
    scene.add(fountain);
    const spout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.35, 1.3, 18),
      makePbrMat('#7DD3FC', { roughness: 0.08, clearcoat: 1, emissive: '#38BDF8', emissiveIntensity: 0.3 }),
    );
    spout.position.set(-2.2, 1.0, -2.1);
    scene.add(spout);

    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.15, 14, 36, Math.PI), marbleMat);
    arch.position.set(0, 1.9, -2.4);
    scene.add(arch);
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      const fl = createFlowerCluster(spec.accentColor, '#FDE047', 1.0);
      fl.position.set(Math.cos(a) * 2.6, 1.9 + Math.sin(a) * 2.6, -2.25);
      fl.rotation.x = Math.PI / 2;
      scene.add(fl);
    }

    addRoyalFigure(scene, spec, {
      posX: 0.35,
      posY: 0,
      posZ: 0.25,
      rotY: -0.18,
      hasWings: v === 'fairy',
      hasScepter: true,
      hairColor: v === 'fairy' ? '#FBBF24' : '#7C2D12',
      irisColor: '#10B981',
    });

    for (const [fx, fz] of [[-1.7, 1.2], [1.9, 1.3], [-1.1, 1.8], [2.4, 0.7]]) {
      const fl = createFlowerCluster(spec.accentColor, '#FACC15', 1.25);
      fl.position.set(fx, 0.15, fz);
      scene.add(fl);
    }
  } else {
    // 'gown' | 'queen' | 'portrait' — Full-length luxury royal fashion showcase in velvet colonnade
    camera.position.set(0.25, 2.25, 5.1);
    camera.lookAt(0, 1.85, 0);

    const floor = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 7.8, 0.4, 48), marbleMat);
    floor.position.y = -0.2;
    floor.receiveShadow = true;
    scene.add(floor);

    for (const cx of [-2.8, 2.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 4.8, 24), marbleMat);
      col.position.set(cx, 2.4, -2.0);
      scene.add(col);
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 4.4, 16), carpetMat);
      drape.position.set(cx * 0.85, 2.2, -2.1);
      scene.add(drape);
    }

    const throne = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.8, 0.35), goldMat);
    throne.position.set(0, 1.4, -2.2);
    scene.add(throne);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.3, 0.38), carpetMat);
    cushion.position.set(0, 1.4, -2.08);
    scene.add(cushion);

    addRoyalFigure(scene, spec, {
      posX: 0,
      posY: 0,
      posZ: 0.25,
      rotY: 0.1,
      hasCrownLarge: v === 'queen',
      hasScepter: v === 'queen',
      hairColor: v === 'portrait' ? '#1E1B4B' : '#92400E',
      irisColor: '#7C3AED',
    });

    for (const [fx, fz] of [[-1.9, 1.2], [1.9, 1.2]]) {
      const fl = createFlowerCluster(spec.accentColor, '#FDE047', 1.2);
      fl.position.set(fx, 0.14, fz);
      scene.add(fl);
    }
  }

  addBokehGlows(scene, spec.secondaryColor, 20, 9.5, 5.2, -2.5);
}
