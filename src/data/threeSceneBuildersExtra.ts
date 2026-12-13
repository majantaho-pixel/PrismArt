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

export function buildDinoScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera, spec: CgiSceneSpec): void {
  camera.position.set(0.75, 2.25, 5.5);
  camera.lookAt(0, 1.35, 0);

  const scaleBump = createBumpTexture('scales');
  const meadowMap = createRichAlbedoTexture('meadow', spec.groundColor, '#FDE047');
  const groundMat = makePbrMat('#FFFFFF', { roughness: 0.72, map: meadowMap });
  const terrain = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 0.6, 48), groundMat);
  terrain.position.y = -0.3;
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Prehistoric Volcano / Canyon Mesas in Background
  const mtnMat = makePbrMat(spec.isNight ? '#312E81' : '#78716C', { roughness: 0.78 });
  const lavaMat = makePbrMat('#F97316', { emissive: '#EF4444', emissiveIntensity: 0.9 });
  const volcano = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 2.8, 4.4, 24), mtnMat);
  volcano.position.set(3.2, 2.1, -6.8);
  scene.add(volcano);
  if (!spec.isNight) {
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), lavaMat);
    glow.position.set(3.2, 4.25, -6.8);
    scene.add(glow);
  }

  const dino = new THREE.Group();
  const skinMat = makePbrMat(spec.primaryColor, { roughness: 0.42, bumpMap: scaleBump, bumpScale: 0.032, clearcoat: 0.25 });
  const bellyMat = makePbrMat(spec.secondaryColor, { roughness: 0.46, sheen: 0.5 });
  const crestMat = makePbrMat(spec.accentColor, { roughness: 0.28, clearcoat: 0.5 });

  // Sculpted Torso, Belly & Sweeping Tail
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.94, 30, 22), skinMat);
  body.scale.set(0.96, 0.94, 1.34);
  body.position.set(0, 1.05, 0);
  body.castShadow = true;
  dino.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.7, 22, 16), bellyMat);
  belly.scale.set(0.82, 0.84, 1.12);
  belly.position.set(0, 0.9, 0.26);
  dino.add(belly);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.92, -0.9),
    new THREE.Vector3(-0.38, 0.86, -1.68),
    new THREE.Vector3(-0.92, 1.18, -2.25),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 20, 0.28, 12, false), skinMat);
  tail.castShadow = true;
  dino.add(tail);

  // Sturdy Legs + Little Arms
  for (const [lx, lz] of [[-0.5, 0.46], [0.5, 0.46], [-0.54, -0.46], [0.54, -0.46]]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.48, 10, 14), skinMat);
    leg.position.set(lx, 0.42, lz);
    leg.castShadow = true;
    dino.add(leg);
  }

  // Neck + Pixar Dino Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.49, 0.96, 18), skinMat);
  neck.position.set(0, 1.82, 0.84);
  neck.rotation.x = 0.35;
  dino.add(neck);

  const head = createPixarHead({
    skinColor: spec.primaryColor,
    irisColor: '#F59E0B',
    noseColor: spec.secondaryColor,
    blushColor: '#FB7185',
    eyeScale: 1.14,
    snout: true,
  });
  head.position.set(0, 2.4, 1.2);
  head.scale.setScalar(0.86);
  dino.add(head);

  if (spec.variant === 'stego' || spec.variant === 'ankylo') {
    for (let i = 0; i < 7; i++) {
      const plate = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.52, 6), crestMat);
      plate.position.set(0, 2.08 - Math.abs(i - 3) * 0.14, 0.65 - i * 0.36);
      plate.scale.set(0.36, 1, 1.15);
      dino.add(plate);
    }
  } else if (spec.variant === 'ptero') {
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.88, 2.4, 4), crestMat);
      wing.rotation.z = side * 1.35;
      wing.scale.set(0.18, 1, 0.92);
      wing.position.set(side * 1.38, 1.58, 0.1);
      dino.add(wing);
    }
  } else {
    // Cute baby T-Rex arms + egg nest
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.25, 8, 10), skinMat);
      arm.position.set(side * 0.62, 1.25, 0.72);
      arm.rotation.x = 0.65;
      dino.add(arm);
    }
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), makePbrMat('#FEF9C3', { roughness: 0.35 }));
    egg.scale.set(0.85, 1.18, 0.85);
    egg.position.set(1.3, 0.42, 0.9);
    scene.add(egg);
  }

  dino.rotation.y = -0.36;
  scene.add(dino);

  // Prehistoric Palm Ferns & Foreground Flowers
  const leafMat = makePbrMat('#15803D', { roughness: 0.45, sheen: 0.55 });
  const trunkMat = makePbrMat('#78350F', { roughness: 0.78 });
  for (const [px, pz] of [[-2.7, -1.4], [2.8, -1.9]]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 3.3, 12), trunkMat);
    tr.position.set(px, 1.65, pz);
    scene.add(tr);
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), leafMat);
      frond.scale.set(1.85, 0.22, 0.56);
      frond.position.set(px + Math.cos(a) * 0.92, 3.3, pz + Math.sin(a) * 0.92);
      frond.rotation.y = -a;
      scene.add(frond);
    }
  }
  for (const [fx, fz] of [[-1.6, 1.4], [1.9, 1.2]]) {
    const fl = createFlowerCluster(spec.accentColor, '#FDE047', 1.15);
    fl.position.set(fx, 0.14, fz);
    scene.add(fl);
  }
  addBokehGlows(scene, '#FDE047', 16, 9, 5, -3);
}

export function buildUnderwaterScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera, spec: CgiSceneSpec): void {
  camera.position.set(0, 1.85, 5.35);
  camera.lookAt(0, 1.38, 0);

  const causticBump = createBumpTexture('caustics');
  const sandMap = createRichAlbedoTexture('oceanSand', spec.groundColor, '#FEF9C3');
  const sandMat = makePbrMat('#FFFFFF', { roughness: 0.58, map: sandMap, bumpMap: causticBump, bumpScale: 0.045 });
  const seabed = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 0.5, 48), sandMat);
  seabed.position.y = -0.25;
  seabed.receiveShadow = true;
  scene.add(seabed);

  const bodyMat = makePbrMat(spec.primaryColor, { roughness: 0.2, clearcoat: 0.88, sheen: 0.45 });
  const secMat = makePbrMat(spec.secondaryColor, { roughness: 0.22, clearcoat: 0.72 });
  const accMat = makePbrMat(spec.accentColor, { roughness: 0.22, emissive: spec.accentColor, emissiveIntensity: 0.25 });

  // Coral Archway or Sunken Treasure Chest on Seafloor
  if (spec.variant === 'arch' || spec.variant === 'dolphin') {
    const archMat = makePbrMat('#7C3AED', { roughness: 0.48, bumpMap: causticBump, bumpScale: 0.03 });
    const coralArch = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.36, 14, 34, Math.PI), archMat);
    coralArch.position.set(0, 0.3, -2.3);
    scene.add(coralArch);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.65, 0.75), makePbrMat('#92400E', { roughness: 0.55 }));
    chest.position.set(-1.7, 0.35, 0.6);
    chest.rotation.y = 0.4;
    scene.add(chest);
    const pearl = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 18, 14),
      makePbrMat('#FEF9C3', { roughness: 0.08, clearcoat: 1, emissive: '#FEF08A', emissiveIntensity: 0.6 }),
    );
    pearl.position.set(-1.7, 0.82, 0.6);
    scene.add(pearl);
  }

  if (spec.variant === 'jellyfish') {
    for (const [jx, jy, jz, sc] of [[0, 2.2, 0, 1.18], [-1.75, 1.65, -1.0, 0.78], [1.85, 2.55, -1.2, 0.84]] as const) {
      const j = new THREE.Group();
      const bell = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
        makePbrMat(spec.primaryColor, { roughness: 0.1, clearcoat: 1.0, transparent: true, opacity: 0.9, emissive: spec.accentColor, emissiveIntensity: 0.4 }),
      );
      j.add(bell);
      for (let t = 0; t < 7; t++) {
        const a = (t / 7) * Math.PI * 2;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35),
          new THREE.Vector3(Math.cos(a) * 0.46, -0.72, Math.sin(a) * 0.46),
          new THREE.Vector3(Math.cos(a) * 0.22, -1.48, Math.sin(a) * 0.22),
        ]);
        j.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.042, 8, false), secMat));
      }
      j.position.set(jx, jy, jz);
      j.scale.setScalar(sc);
      scene.add(j);
    }
  } else {
    const creature = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.9, 30, 22), bodyMat);
    torso.scale.set(spec.variant === 'dolphin' ? 1.58 : 1.26, spec.variant === 'turtle' ? 0.66 : 0.96, 0.9);
    torso.position.y = 1.65;
    torso.castShadow = true;
    creature.add(torso);

    if (spec.variant === 'clownfish') {
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.34, 24), secMat);
      stripe.rotation.z = Math.PI / 2;
      stripe.position.set(-0.08, 1.65, 0);
      creature.add(stripe);
    }

    const head = createPixarHead({
      skinColor: spec.primaryColor,
      irisColor: '#0284C7',
      noseColor: spec.secondaryColor,
      blushColor: '#FB7185',
      eyeScale: 1.08,
    });
    head.position.set(0.68, 1.72, 0.14);
    head.scale.setScalar(0.76);
    head.rotation.y = 0.42;
    creature.add(head);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.88, 14), secMat);
    tail.rotation.z = -Math.PI / 2;
    tail.scale.set(0.45, 1, 1);
    tail.position.set(-1.34, 1.65, 0);
    creature.add(tail);

    for (const sz of [-0.66, 0.66]) {
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), accMat);
      fin.scale.set(1.2, 0.25, 0.72);
      fin.position.set(0.15, 1.38, sz);
      fin.rotation.y = sz > 0 ? -0.4 : 0.4;
      creature.add(fin);
    }
    scene.add(creature);

    // Friendly School of Mini Reef Fish
    const miniMat = makePbrMat('#FACC15', { roughness: 0.2, clearcoat: 0.8 });
    for (const [fx, fy, fz] of [[-2.1, 2.7, -1.6], [-1.7, 2.95, -1.9], [2.2, 2.6, -1.5]]) {
      const fish = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), miniMat);
      fish.scale.set(1.4, 0.85, 0.6);
      fish.position.set(fx, fy, fz);
      scene.add(fish);
    }
  }

  // Swaying Kelp Ribbons & Multi-Hue Coral Reef
  const kelpMat = makePbrMat('#10B981', { roughness: 0.4, sheen: 0.5 });
  for (const [kx, kz] of [[-2.7, -0.7], [2.6, -0.8], [2.9, 0.4]]) {
    const kCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(kx, 0, kz),
      new THREE.Vector3(kx + 0.18, 1.1, kz),
      new THREE.Vector3(kx - 0.12, 2.2, kz),
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(kCurve, 12, 0.08, 8, false), kelpMat));
  }

  const coralColors = ['#FB7185', '#FACC15', '#A855F7', '#22D3EE'];
  for (let c = 0; c < 8; c++) {
    const cx = -3.1 + c * 0.9;
    const cz = -1.3 - (c % 2) * 1.1;
    const cMat = makePbrMat(coralColors[c % coralColors.length], { roughness: 0.38, sheen: 0.55 });
    const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.0 + (c % 3) * 0.32, 8, 12), cMat);
    stem.position.set(cx, 0.52, cz);
    stem.rotation.z = (c % 2 === 0 ? 1 : -1) * 0.18;
    scene.add(stem);
  }

  // Translucent Rising Specular Bubbles
  const bubbleMat = makePbrMat('#E0F2FE', { roughness: 0.04, clearcoat: 1.0, transparent: true, opacity: 0.56 });
  for (let b = 0; b < 16; b++) {
    const bub = new THREE.Mesh(new THREE.SphereGeometry(0.08 + (b % 3) * 0.055, 16, 12), bubbleMat);
    bub.position.set(Math.sin(b * 1.9) * 2.9, 0.55 + b * 0.25, -0.5 + Math.cos(b) * 1.2);
    scene.add(bub);
  }
  addBokehGlows(scene, '#67E8F9', 16, 9, 5, -3);
}

export function buildSpaceScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera, spec: CgiSceneSpec): void {
  camera.position.set(0.4, 2.05, 5.5);
  camera.lookAt(0, 1.48, 0);

  const starMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  for (let i = 0; i < 65; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.03 + (i % 3) * 0.015, 8, 6), starMat);
    s.position.set(Math.sin(i * 4.1) * 14, Math.cos(i * 2.7) * 8 + 2, -10 - (i % 6) * 2);
    scene.add(s);
  }

  // Banded Gas Giant + Rings + Crescent Blue Earth in Distance
  const planetMat = makePbrMat(spec.accentColor, { roughness: 0.4, sheen: 0.45, emissive: spec.accentColor, emissiveIntensity: 0.18 });
  const planet = new THREE.Mesh(new THREE.SphereGeometry(1.8, 36, 28), planetMat);
  planet.position.set(-2.35, 2.95, -5.2);
  scene.add(planet);

  const ringMat = makePbrMat(spec.secondaryColor, { roughness: 0.28, clearcoat: 0.65, side: THREE.DoubleSide, transparent: true, opacity: 0.86 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.15, 3.15, 48), ringMat);
  ring.position.copy(planet.position);
  ring.rotation.set(1.18, 0.35, -0.2);
  scene.add(ring);

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 28, 22),
    makePbrMat('#0EA5E9', { roughness: 0.3, clearcoat: 0.6, emissive: '#0284C7', emissiveIntensity: 0.2 }),
  );
  earth.position.set(3.2, 3.3, -6.4);
  scene.add(earth);

  const metalMat = makePbrMat(spec.primaryColor, { roughness: 0.18, metalness: 0.74, clearcoat: 0.85 });
  const trimMat = makePbrMat(spec.secondaryColor, { roughness: 0.24, metalness: 0.55 });

  if (spec.variant === 'ufo') {
    const ufo = new THREE.Group();
    const saucer = new THREE.Mesh(new THREE.SphereGeometry(1.78, 36, 22), trimMat);
    saucer.scale.set(1, 0.24, 1);
    saucer.position.y = 1.65;
    ufo.add(saucer);

    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(1.4, 2.5, 24, 1, true),
      makePbrMat('#22D3EE', { transparent: true, opacity: 0.22, emissive: '#22D3EE', emissiveIntensity: 0.7, side: THREE.DoubleSide }),
    );
    beam.position.y = 0.55;
    ufo.add(beam);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.88, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
      makePbrMat('#67E8F9', { roughness: 0.05, clearcoat: 1.0, transparent: true, opacity: 0.45 }),
    );
    dome.position.y = 1.82;
    ufo.add(dome);

    const alien = createPixarHead({ skinColor: '#22C55E', irisColor: '#FACC15', noseColor: '#16A34A', blushColor: '#4ADE80', eyeScale: 1.25 });
    alien.position.set(0, 2.02, 0.1);
    alien.scale.setScalar(0.68);
    ufo.add(alien);
    scene.add(ufo);
  } else if (spec.variant === 'rover') {
    const stoneBump = createBumpTexture('stone');
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(12, 42, 24, 0, Math.PI * 2, 0, Math.PI * 0.4),
      makePbrMat(spec.groundColor, { roughness: 0.82, bumpMap: stoneBump, bumpScale: 0.03 }),
    );
    moon.position.y = -11.5;
    moon.receiveShadow = true;
    scene.add(moon);

    const rover = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 1.32), metalMat);
    chassis.position.y = 0.86;
    chassis.castShadow = true;
    rover.add(chassis);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.75, 10), trimMat);
    mast.position.set(0.45, 1.48, 0.35);
    rover.add(mast);
    const camHead = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.24), metalMat);
    camHead.position.set(0.45, 1.88, 0.38);
    rover.add(camHead);
    const solar = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.08, 0.92), makePbrMat('#0284C7', { metalness: 0.6, roughness: 0.14 }));
    solar.position.set(0, 1.45, -0.25);
    rover.add(solar);
    for (const [wx, wz] of [[-0.85, -0.78], [0.85, -0.78], [-0.85, 0.78], [0.85, 0.78]]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.26, 20), trimMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.35, wz);
      rover.add(wheel);
    }
    rover.rotation.y = 0.35;
    scene.add(rover);
  } else {
    const rocket = new THREE.Group();
    const hullPts = [
      new THREE.Vector2(0.01, 2.45),
      new THREE.Vector2(0.34, 1.78),
      new THREE.Vector2(0.7, 0.85),
      new THREE.Vector2(0.74, -0.35),
      new THREE.Vector2(0.46, -1.1),
      new THREE.Vector2(0.01, -1.1),
    ];
    const hull = new THREE.Mesh(new THREE.LatheGeometry(hullPts, 36), metalMat);
    hull.castShadow = true;
    rocket.add(hull);

    const win = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 20, 16),
      makePbrMat('#38BDF8', { roughness: 0.05, clearcoat: 1.0, emissive: '#0284C7', emissiveIntensity: 0.45 }),
    );
    win.position.set(0, 0.75, 0.56);
    rocket.add(win);

    for (let f = 0; f < 3; f++) {
      const a = (f / 3) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.98, 4), trimMat);
      fin.position.set(Math.sin(a) * 0.7, -0.72, Math.cos(a) * 0.7);
      fin.rotation.y = a;
      rocket.add(fin);
    }

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.44, 1.4, 20),
      makePbrMat('#FACC15', { emissive: '#F97316', emissiveIntensity: 1.45, transparent: true, opacity: 0.92 }),
    );
    flame.rotation.x = Math.PI;
    flame.position.y = -1.78;
    rocket.add(flame);

    rocket.position.set(0.72, 1.65, 0);
    rocket.rotation.z = -0.35;
    scene.add(rocket);
  }

  addBokehGlows(scene, spec.accentColor, 18, 11, 6, -4);
}

export function buildCharacterScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera, spec: CgiSceneSpec): void {
  camera.position.set(0.25, 2.0, 4.9);
  camera.lookAt(0, 1.38, 0);

  const cobbleMap = createRichAlbedoTexture(spec.variant === 'chef' ? 'cobble' : 'meadow', spec.groundColor, '#FEF9C3');
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 0.5, 44), makePbrMat('#FFFFFF', { roughness: 0.62, map: cobbleMap }));
  floor.position.y = -0.25;
  floor.receiveShadow = true;
  scene.add(floor);

  const char = new THREE.Group();
  const suitMat = makePbrMat(spec.primaryColor, {
    roughness: 0.32,
    sheen: 0.75,
    clearcoat: spec.variant === 'robot' ? 0.88 : 0.18,
    metalness: spec.variant === 'robot' ? 0.55 : 0.05,
  });
  const secMat = makePbrMat(spec.secondaryColor, { roughness: 0.36, sheen: 0.55 });
  const accMat = makePbrMat(spec.accentColor, { roughness: 0.25, clearcoat: 0.65 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.64, 14, 20), suitMat);
  body.position.y = 0.92;
  body.castShadow = true;
  char.add(body);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.38, 10, 12), secMat);
    leg.position.set(side * 0.24, 0.32, 0);
    char.add(leg);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.42, 10, 12), suitMat);
    arm.position.set(side * 0.58, 1.05, 0.12);
    arm.rotation.z = side * 0.48;
    char.add(arm);
  }

  const head = createPixarHead({
    skinColor: spec.variant === 'robot' ? spec.primaryColor : '#FDE2C8',
    irisColor: spec.variant === 'robot' ? '#22D3EE' : '#2563EB',
    noseColor: spec.variant === 'robot' ? spec.accentColor : '#FBC2A8',
    blushColor: '#FB7185',
    eyeScale: 1.12,
  });
  head.position.set(0, 1.98, 0.08);
  head.scale.setScalar(0.84);
  char.add(head);

  if (spec.variant === 'chef') {
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.54, 24, 18), makePbrMat('#FFFFFF', { roughness: 0.42, sheen: 0.65 }));
    hat.position.set(0, 2.68, 0.05);
    char.add(hat);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.25, 0.4, 20), accMat);
    cup.position.set(0.88, 1.05, 0.45);
    char.add(cup);
    const frost = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 16), secMat);
    frost.position.set(0.88, 1.34, 0.45);
    char.add(frost);
    const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), makePbrMat('#EF4444', { clearcoat: 1 }));
    cherry.position.set(0.88, 1.72, 0.45);
    char.add(cherry);
  } else if (spec.variant === 'robot') {
    const heart = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), makePbrMat('#22D3EE', { emissive: '#38BDF8', emissiveIntensity: 1.0 }));
    heart.position.set(0, 1.02, 0.44);
    char.add(heart);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.46, 10), accMat);
    antenna.position.set(0, 2.75, 0.05);
    char.add(antenna);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), makePbrMat(spec.accentColor, { emissive: spec.accentColor, emissiveIntensity: 0.95 }));
    bulb.position.set(0, 3.0, 0.05);
    char.add(bulb);
  } else if (spec.variant === 'aviator') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.59, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), suitMat);
    cap.position.set(0, 2.08, 0.06);
    char.add(cap);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.09, 12, 24), secMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 1.44, 0.06);
    char.add(scarf);
    // Toy Biplane Prop Held Alongside
    const planeBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.65, 10, 12), secMat);
    planeBody.rotation.z = Math.PI / 2;
    planeBody.position.set(-1.15, 0.95, 0.35);
    char.add(planeBody);
    const pWing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.95), accMat);
    pWing.position.set(-1.15, 1.15, 0.35);
    char.add(pWing);
  }

  scene.add(char);
  for (const [fx, fz] of [[-1.6, 1.2], [1.7, 1.0], [-1.1, 1.8]]) {
    const fl = createFlowerCluster(spec.secondaryColor, '#FACC15', 1.15);
    fl.position.set(fx, 0.14, fz);
    scene.add(fl);
  }
  addBokehGlows(scene, spec.accentColor, 16, 8.5, 4.8, -3);
}

export function buildNatureScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera, spec: CgiSceneSpec): void {
  camera.position.set(0.4, 2.55, 6.25);
  camera.lookAt(0, 1.45, -1);

  const meadowMap = createRichAlbedoTexture('meadow', spec.groundColor, '#FEF08A');
  const groundMat = makePbrMat(spec.variant === 'aurora' ? spec.groundColor : '#FFFFFF', {
    roughness: 0.7,
    map: spec.variant === 'aurora' ? undefined : meadowMap,
  });
  const valley = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 0.6, 48), groundMat);
  valley.position.y = -0.3;
  valley.receiveShadow = true;
  scene.add(valley);

  const mtnMat = makePbrMat('#64748B', { roughness: 0.68 });
  const snowMat = makePbrMat('#F8FAFC', { roughness: 0.32, sheen: 0.45 });
  for (const [mx, mz, mr, mh] of [[-3.4, -6.5, 2.6, 4.8], [3.2, -6.2, 2.4, 4.4], [0, -7.2, 3.3, 5.7]]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 18), mtnMat);
    m.position.set(mx, mh / 2 - 0.1, mz);
    scene.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.38, mh * 0.38, 18), snowMat);
    cap.position.set(mx, mh - mh * 0.2, mz);
    scene.add(cap);
  }

  const waterMat = makePbrMat('#0EA5E9', { roughness: 0.06, metalness: 0.18, clearcoat: 1.0 });
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.45, 0.12, 42), waterMat);
  pond.position.set(0, 0.02, 1.2);
  scene.add(pond);

  if (spec.variant === 'aurora') {
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.38, 1.85), makePbrMat('#92400E', { roughness: 0.62 }));
    cabin.position.set(-0.2, 0.72, -0.5);
    cabin.castShadow = true;
    scene.add(cabin);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.18, 4), snowMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(-0.2, 1.96, -0.5);
    scene.add(roof);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.1), makePbrMat('#FDE047', { emissive: '#F59E0B', emissiveIntensity: 1.25 }));
    win.position.set(-0.2, 0.76, 0.44);
    scene.add(win);
    // Glowing Emerald Aurora Ribbon in Sky
    const auroraMat = makePbrMat('#10B981', { emissive: '#22D3EE', emissiveIntensity: 0.9, transparent: true, opacity: 0.55 });
    const aurora = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.24, 12, 48, Math.PI * 0.85), auroraMat);
    aurora.position.set(0, 2.2, -5.2);
    aurora.rotation.z = 0.2;
    scene.add(aurora);
  } else if (spec.variant === 'cherry' || spec.variant === 'treehouse') {
    const trunkMat = makePbrMat('#78350F', { roughness: 0.76 });
    const foliageMat = makePbrMat(spec.primaryColor, { roughness: 0.42, sheen: 0.75 });
    for (const [tx, tz, sc] of [[-2.4, -0.6, 1.22], [2.5, -0.9, 1.14]] as const) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 2.45, 14), trunkMat);
      tr.position.set(tx, 1.22, tz);
      tr.castShadow = true;
      scene.add(tr);
      for (const [ox, oy, oz] of [[0, 2.65, 0], [-0.62, 2.32, 0.32], [0.62, 2.22, -0.2]]) {
        const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.88 * sc, 20, 16), foliageMat);
        canopy.position.set(tx + ox, oy, tz + oz);
        canopy.castShadow = true;
        scene.add(canopy);
      }
    }
    if (spec.variant === 'treehouse') {
      const house = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.02, 1.22), makePbrMat('#D97706', { roughness: 0.52 }));
      house.position.set(-2.4, 2.68, 0.2);
      scene.add(house);
      const hRoof = new THREE.Mesh(new THREE.ConeGeometry(1.12, 0.72, 4), makePbrMat('#EA580C', { roughness: 0.38 }));
      hRoof.rotation.y = Math.PI / 4;
      hRoof.position.set(-2.4, 3.54, 0.2);
      scene.add(hRoof);
      const tWin = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), makePbrMat('#FEF08A', { emissive: '#FACC15', emissiveIntensity: 1.0 }));
      tWin.position.set(-2.4, 2.68, 0.82);
      scene.add(tWin);
    }
    for (const [fx, fz] of [[-1.7, 1.5], [1.9, 1.4], [-2.5, 1.9]]) {
      const fl = createFlowerCluster(spec.accentColor, '#FACC15', 1.15);
      fl.position.set(fx, 0.14, fz);
      scene.add(fl);
    }
  }

  for (const [cx, cy, cz, cs] of [[-3.5, 4.7, -5.5, 1.35], [3.6, 5.0, -5.8, 1.45]]) {
    const cl = createCloudCluster(cs, '#FFFFFF');
    cl.position.set(cx, cy, cz);
    scene.add(cl);
  }
  addBokehGlows(scene, spec.accentColor, 16, 10, 5, -2.5);
}
