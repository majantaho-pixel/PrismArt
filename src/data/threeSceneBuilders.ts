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

export function buildPrincessScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera, spec: CgiSceneSpec): void {
  camera.position.set(0.35, 2.35, 5.5);
  camera.lookAt(0, 1.75, 0);

  const stoneBump = createBumpTexture('stone');
  const cobbleMap = createRichAlbedoTexture('cobble', spec.groundColor, spec.secondaryColor);
  const floorMat = makePbrMat('#FFFFFF', {
    roughness: 0.34,
    clearcoat: 0.32,
    map: cobbleMap,
    bumpMap: stoneBump,
    bumpScale: 0.02,
  });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 7.8, 0.4, 48), floorMat);
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Marble Balcony Balustrade, Columns & Floral Pergola Arch
  const marbleMat = makePbrMat('#F8FAFC', { roughness: 0.22, clearcoat: 0.55 });
  const goldMat = makePbrMat(spec.secondaryColor, { roughness: 0.2, metalness: 0.78, clearcoat: 0.65 });

  const rail = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.16, 0.28), marbleMat);
  rail.position.set(0, 1.15, -2.25);
  scene.add(rail);
  for (let x = -4.2; x <= 4.2; x += 0.68) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.15, 14), marbleMat);
    post.position.set(x, 0.58, -2.25);
    post.castShadow = true;
    scene.add(post);
  }
  for (const cx of [-3.1, 3.1]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.31, 4.4, 24), marbleMat);
    col.position.set(cx, 2.2, -2.25);
    col.castShadow = true;
    scene.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.22, 0.74), goldMat);
    cap.position.set(cx, 4.4, -2.25);
    scene.add(cap);
  }

  // Sculpted Marble Pergola Arch & Glowing Lanterns
  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.14, 14, 40, Math.PI), marbleMat);
  arch.position.set(0, 3.9, -2.25);
  scene.add(arch);
  const vineMat = makePbrMat('#16A34A', { roughness: 0.48, sheen: 0.5 });
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    const vx = Math.cos(a) * 3.1;
    const vy = 3.9 + Math.sin(a) * 3.1;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), vineMat);
    leaf.position.set(vx, vy, -2.15);
    scene.add(leaf);
    if (i % 2 === 0) {
      const fl = createFlowerCluster(spec.accentColor, '#FDE047', 0.85);
      fl.position.set(vx, vy, -2.0);
      fl.rotation.x = Math.PI / 2;
      scene.add(fl);
    }
  }
  const glowLanternMat = makePbrMat('#FEF08A', { emissive: '#FACC15', emissiveIntensity: 1.15 });
  for (const lx of [-2.4, 2.4]) {
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), glowLanternMat);
    lantern.position.set(lx, 3.55, -2.05);
    scene.add(lantern);
  }

  // Distant Storybook Castle & Rolling Cypress Hills
  const castleMat = makePbrMat(spec.ambientTint, { roughness: 0.45, sheen: 0.35 });
  const roofMat = makePbrMat(spec.primaryColor, { roughness: 0.28, clearcoat: 0.45 });
  for (const [tx, ty, tr, th] of [
    [-2.4, 1.6, 0.46, 2.9],
    [2.5, 1.85, 0.52, 3.3],
    [0.05, 2.15, 0.68, 4.0],
    [-4.3, 1.3, 0.4, 2.5],
    [4.4, 1.4, 0.42, 2.6],
  ] as const) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(tr * 0.9, tr, th, 20), castleMat);
    t.position.set(tx, ty, -8.8);
    scene.add(t);
    const r = new THREE.Mesh(new THREE.ConeGeometry(tr * 1.2, th * 0.46, 20), roofMat);
    r.position.set(tx, ty + th * 0.71, -8.8);
    scene.add(r);
  }

  // Princess Figure with Rich Brocade Gown Texture
  const princess = new THREE.Group();
  const brocadeMap = createRichAlbedoTexture('brocade', spec.primaryColor, spec.secondaryColor);
  const gownMat = makePbrMat('#FFFFFF', {
    roughness: 0.3,
    sheen: 0.95,
    sheenColor: spec.secondaryColor,
    clearcoat: 0.28,
    map: brocadeMap,
  });
  const bodiceMat = makePbrMat(spec.primaryColor, { roughness: 0.26, sheen: 0.85, clearcoat: 0.32 });
  const skinMat = makePbrMat('#FDE2C8', { roughness: 0.42, sheen: 0.42, sheenColor: '#FECDD3' });

  // Flowing Lathe Ballgown Skirt + Sculpted Pleat Ribs
  const pts = [
    new THREE.Vector2(1.52, 0),
    new THREE.Vector2(1.38, 0.42),
    new THREE.Vector2(1.06, 0.98),
    new THREE.Vector2(0.68, 1.54),
    new THREE.Vector2(0.32, 1.98),
    new THREE.Vector2(0.34, 2.38),
  ];
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(pts, 44), gownMat);
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  princess.add(skirt);

  // Scalloped Satin Overskirt Petals & Gold Belt
  const petalMat = makePbrMat(spec.accentColor, { roughness: 0.32, sheen: 0.85 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const swag = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), petalMat);
    swag.scale.set(1.15, 0.68, 0.72);
    swag.position.set(Math.cos(a) * 0.8, 0.88, Math.sin(a) * 0.8);
    swag.rotation.y = -a;
    princess.add(swag);
  }
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.055, 14, 32), goldMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 1.96;
  princess.add(belt);
  const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.085), makePbrMat(spec.accentColor, { emissive: spec.accentColor, emissiveIntensity: 0.35, clearcoat: 1 }));
  brooch.position.set(0, 1.96, 0.37);
  princess.add(brooch);

  // Iridescent Fairy Wings on Starlight & Winter Variants
  if (spec.variant === 'starlight' || spec.variant === 'winter') {
    const wingMat = makePbrMat(spec.accentColor, {
      roughness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.58,
      emissive: spec.accentColor,
      emissiveIntensity: 0.25,
    });
    for (const side of [-1, 1]) {
      const upper = new THREE.Mesh(new THREE.SphereGeometry(0.78, 22, 16), wingMat);
      upper.scale.set(1.25, 0.75, 0.08);
      upper.position.set(side * 0.92, 2.55, -0.35);
      upper.rotation.set(0.15, side * -0.25, side * 0.38);
      princess.add(upper);

      const lower = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 14), wingMat);
      lower.scale.set(1.05, 0.65, 0.08);
      lower.position.set(side * 0.7, 1.98, -0.32);
      lower.rotation.set(0.15, side * -0.25, side * -0.35);
      princess.add(lower);
    }
  }

  // Puffed Sleeves & Graceful Arms + Magic Wand
  for (const side of [-1, 1]) {
    const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), bodiceMat);
    sleeve.position.set(side * 0.44, 2.28, 0.02);
    princess.add(sleeve);

    const armCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(side * 0.44, 2.22, 0.04),
      new THREE.Vector3(side * 0.66, 1.95, 0.16),
      new THREE.Vector3(side * 0.56, 1.72, 0.38),
    );
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.072, 12, false), skinMat);
    arm.castShadow = true;
    princess.add(arm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), skinMat);
    hand.position.set(side * 0.56, 1.72, 0.38);
    princess.add(hand);
  }

  // Glowing Star Scepter in Right Hand
  const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.85, 10), goldMat);
  wand.position.set(0.68, 2.04, 0.52);
  wand.rotation.set(0.35, 0, -0.32);
  princess.add(wand);
  const starOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13),
    makePbrMat('#FEF08A', { emissive: '#FACC15', emissiveIntensity: 1.0, clearcoat: 1 }),
  );
  starOrb.position.set(0.82, 2.42, 0.66);
  princess.add(starOrb);

  // Neck + Expressive Pixar Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.25, 16), skinMat);
  neck.position.y = 2.45;
  princess.add(neck);

  const head = createPixarHead({
    skinColor: '#FDE2C8',
    irisColor: spec.variant === 'rose' ? '#10B981' : spec.variant === 'starlight' ? '#7C3AED' : '#2563EB',
    noseColor: '#FBC2A8',
    blushColor: '#FB7185',
    eyeScale: 1.1,
  });
  head.scale.setScalar(0.68);
  head.position.set(0, 2.94, 0.06);
  princess.add(head);

  // Sculpted Hair Cap + Side Curls & Flowing Braid
  const hairHex =
    spec.variant === 'rose'
      ? '#7C2D12'
      : spec.variant === 'starlight'
      ? '#1E1B4B'
      : spec.variant === 'winter'
      ? '#F8FAFC'
      : '#FBBF24';
  const hairMat = makePbrMat(hairHex, { roughness: 0.34, sheen: 0.78, sheenColor: '#FEF9C3' });
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.52, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.68), hairMat);
  hairCap.position.set(0, 3.02, -0.02);
  hairCap.rotation.x = -0.24;
  princess.add(hairCap);

  for (const side of [-1, 1]) {
    const bang = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), hairMat);
    bang.scale.set(1.2, 0.72, 0.85);
    bang.position.set(side * 0.24, 3.25, 0.28);
    princess.add(bang);
  }
  for (let b = 0; b < 7; b++) {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.14 - b * 0.01, 14, 10), hairMat);
    seg.position.set(0.32 + Math.sin(b * 0.6) * 0.06, 2.75 - b * 0.16, 0.12 + b * 0.04);
    princess.add(seg);
  }

  // Jeweled Royal Tiara
  const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 12, 28, Math.PI * 1.15), goldMat);
  tiara.position.set(0, 3.38, 0.18);
  tiara.rotation.set(0.35, 0, Math.PI * -0.08);
  princess.add(tiara);
  for (const [gx, gy] of [[0, 3.49], [-0.14, 3.43], [0.14, 3.43]]) {
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.068),
      makePbrMat(spec.accentColor, { roughness: 0.08, clearcoat: 1.0, emissive: spec.accentColor, emissiveIntensity: 0.3 }),
    );
    gem.position.set(gx, gy, 0.34);
    princess.add(gem);
  }

  scene.add(princess);

  // Foreground Garden Bushes & Flower Clusters
  for (const [fx, fz, col] of [
    [-2.05, 1.3, spec.accentColor],
    [-1.4, 1.75, spec.secondaryColor],
    [1.85, 1.4, spec.accentColor],
    [2.35, 1.0, '#F472B6'],
    [-2.75, 0.3, '#A855F7'],
    [2.75, 0.35, '#FACC15'],
  ] as const) {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), vineMat);
    bush.scale.set(1.2, 0.65, 1.1);
    bush.position.set(fx, 0.08, fz);
    scene.add(bush);
    const fl = createFlowerCluster(col, '#FDE047', 1.25);
    fl.position.set(fx, 0.25, fz + 0.08);
    scene.add(fl);
  }

  for (const [cx, cy, cz, cs] of [[-4.0, 4.9, -7.2, 1.3], [4.2, 5.1, -7.5, 1.4]]) {
    const cl = createCloudCluster(cs, '#FFFFFF');
    cl.position.set(cx, cy, cz);
    scene.add(cl);
  }
  addBokehGlows(scene, spec.secondaryColor, 18, 8.5, 4.8, -2.5);
}

export function buildCastleScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera, spec: CgiSceneSpec): void {
  camera.position.set(0.8, 3.25, 8.8);
  camera.lookAt(0, 2.25, -1);

  const stoneBump = createBumpTexture('stone');
  const meadowMap = createRichAlbedoTexture('meadow', spec.groundColor, '#FEF08A');
  const groundMat = makePbrMat('#FFFFFF', { roughness: 0.68, map: meadowMap, bumpMap: stoneBump, bumpScale: 0.02 });
  const hill = new THREE.Mesh(new THREE.SphereGeometry(14, 42, 24, 0, Math.PI * 2, 0, Math.PI * 0.4), groundMat);
  hill.position.y = -11.4;
  hill.receiveShadow = true;
  scene.add(hill);

  // Reflective Moat Water Ring & Floating Lily Pads
  const moatMat = makePbrMat('#0EA5E9', { roughness: 0.06, metalness: 0.18, clearcoat: 1.0 });
  const moat = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 7.3, 0.15, 48), moatMat);
  moat.position.set(0, -0.05, 1.4);
  scene.add(moat);

  const padMat = makePbrMat('#16A34A', { roughness: 0.45, sheen: 0.5 });
  for (const [lx, lz] of [[-2.1, 2.8], [2.4, 2.5], [-1.5, 3.8], [1.8, 3.6]]) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 16), padMat);
    pad.position.set(lx, 0.04, lz);
    scene.add(pad);
    const lotus = createFlowerCluster('#F472B6', '#FDE047', 0.65);
    lotus.position.set(lx, 0.08, lz);
    scene.add(lotus);
  }

  // Cobble Stone Bridge + Glowing Bridge Lanterns
  const cobbleMap = createRichAlbedoTexture('cobble', spec.primaryColor, '#FFFFFF');
  const stoneMat = makePbrMat('#FFFFFF', { roughness: 0.48, map: cobbleMap, bumpMap: stoneBump, bumpScale: 0.04 });
  const roofMat = makePbrMat(spec.secondaryColor, { roughness: 0.24, clearcoat: 0.6 });
  const goldMat = makePbrMat(spec.accentColor, { roughness: 0.18, metalness: 0.82 });

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.36, 4.0), stoneMat);
  bridge.position.set(0, 0.18, 2.2);
  bridge.castShadow = true;
  scene.add(bridge);

  const lanternGlow = makePbrMat('#FEF08A', { emissive: '#FACC15', emissiveIntensity: 1.3 });
  for (const [bx, bz] of [[-0.78, 1.4], [0.78, 1.4], [-0.78, 3.4], [0.78, 3.4]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.72, 10), goldMat);
    post.position.set(bx, 0.62, bz);
    scene.add(post);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), lanternGlow);
    bulb.position.set(bx, 1.02, bz);
    scene.add(bulb);
  }

  // Main Keep, Battlements & Grand Towers
  const keep = new THREE.Mesh(new THREE.BoxGeometry(3.3, 2.65, 2.5), stoneMat);
  keep.position.set(0, 1.32, -1.2);
  keep.castShadow = true;
  keep.receiveShadow = true;
  scene.add(keep);

  for (let x = -1.4; x <= 1.4; x += 0.56) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), stoneMat);
    merlon.position.set(x, 2.8, 0.02);
    scene.add(merlon);
  }

  // Carved Wooden Gate with Gold Trim
  const gate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 0.32, 20, 1, false, 0, Math.PI),
    makePbrMat('#78350F', { roughness: 0.58 }),
  );
  gate.rotation.z = Math.PI / 2;
  gate.rotation.y = Math.PI / 2;
  gate.position.set(0, 0.56, 0.06);
  scene.add(gate);

  const towers: Array<[number, number, number, number]> = [
    [0, -1.2, 0.85, 4.7],
    [-1.75, -0.3, 0.58, 3.45],
    [1.75, -0.3, 0.58, 3.45],
    [-2.55, -2.0, 0.5, 3.95],
    [2.55, -2.0, 0.5, 3.95],
  ];
  const glowWinMat = makePbrMat('#FEF08A', { emissive: '#FACC15', emissiveIntensity: 0.95, roughness: 0.2 });

  for (const [tx, tz, tr, th] of towers) {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(tr * 0.92, tr, th, 28), stoneMat);
    body.position.set(tx, th / 2, tz);
    body.castShadow = true;
    body.receiveShadow = true;
    scene.add(body);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(tr * 1.06, tr * 0.98, 0.28, 28), goldMat);
    collar.position.set(tx, th - 0.1, tz);
    scene.add(collar);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(tr * 1.25, th * 0.48, 28), roofMat);
    roof.position.set(tx, th + th * 0.22, tz);
    roof.castShadow = true;
    scene.add(roof);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.72, 10), goldMat);
    spire.position.set(tx, th + th * 0.46 + 0.26, tz);
    scene.add(spire);

    // Fluttering Banner Flag
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.04), makePbrMat(spec.accentColor, { sheen: 0.7 }));
    flag.position.set(tx + 0.24, th + th * 0.46 + 0.52, tz);
    scene.add(flag);

    const win = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 8, 12), glowWinMat);
    win.position.set(tx, th * 0.68, tz + tr * 0.9);
    scene.add(win);
  }

  // Variant Magic Orbs / Ice Crystals / Cloud Cushions
  if (spec.variant === 'cloud') {
    for (const [cx, cy, cz, sc] of [[-2.6, 0.5, 0.8, 1.4], [2.7, 0.4, 0.9, 1.5], [0, -0.3, -2.5, 2.2]]) {
      const cl = createCloudCluster(sc, '#FFFFFF');
      cl.position.set(cx, cy, cz);
      scene.add(cl);
    }
  } else if (spec.variant === 'wizard') {
    const ringMat = makePbrMat(spec.accentColor, { emissive: spec.accentColor, emissiveIntensity: 0.9 });
    const magicRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.045, 12, 48), ringMat);
    magicRing.position.set(0, 5.2, -1.2);
    magicRing.rotation.x = 1.2;
    scene.add(magicRing);
  }

  // Stylized Fluffy Trees & Clouds
  const leafMat = makePbrMat(spec.variant === 'ice' ? '#67E8F9' : '#16A34A', { roughness: 0.48, sheen: 0.5 });
  const trunkMat = makePbrMat('#78350F', { roughness: 0.7 });
  for (const [px, pz, sc] of [
    [-3.6, 0.9, 1.15],
    [3.7, 0.8, 1.25],
    [-2.9, 2.6, 0.88],
    [3.0, 2.7, 0.92],
  ]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.95, 10), trunkMat);
    tr.position.set(px, 0.48, pz);
    scene.add(tr);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.58 * sc, 18, 14), leafMat);
    top.position.set(px, 1.2 * sc, pz);
    top.castShadow = true;
    scene.add(top);
  }

  for (const [cx, cy, cz, cs] of [
    [-4.3, 4.9, -6.5, 1.5],
    [4.5, 5.3, -7.0, 1.7],
  ]) {
    const cl = createCloudCluster(cs, '#FFFFFF');
    cl.position.set(cx, cy, cz);
    scene.add(cl);
  }
  addBokehGlows(scene, spec.accentColor, 16, 10, 5.5, -3);
}

export function buildAnimalScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera, spec: CgiSceneSpec): void {
  camera.position.set(0.2, 1.9, 4.75);
  camera.lookAt(0, 1.2, 0);

  const furBump = createBumpTexture('fur');
  const meadowMap = createRichAlbedoTexture('meadow', spec.groundColor, '#FEF9C3');
  const groundMat = makePbrMat(spec.variant === 'penguin' ? spec.groundColor : '#FFFFFF', {
    roughness: 0.72,
    map: spec.variant === 'penguin' ? undefined : meadowMap,
    bumpMap: furBump,
    bumpScale: 0.025,
  });
  const hill = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, 0.6, 48), groundMat);
  hill.position.y = -0.3;
  hill.receiveShadow = true;
  scene.add(hill);

  // Soft Storybook Backdrop Trees / Hills
  const treeLeaf = makePbrMat('#15803D', { roughness: 0.5, sheen: 0.45 });
  const trunkMat = makePbrMat('#78350F', { roughness: 0.72 });
  if (spec.variant !== 'penguin') {
    for (const [tx, tz, sc] of [[-2.9, -2.5, 1.3], [3.0, -2.7, 1.4]]) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 1.5, 12), trunkMat);
      tr.position.set(tx, 0.75, tz);
      scene.add(tr);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.95 * sc, 18, 14), treeLeaf);
      crown.position.set(tx, 1.9 * sc, tz);
      scene.add(crown);
    }
  }

  const animal = new THREE.Group();
  const bodyMat = makePbrMat(spec.primaryColor, { roughness: 0.46, sheen: 0.9, sheenColor: spec.secondaryColor, bumpMap: furBump, bumpScale: 0.018 });
  const bellyMat = makePbrMat(spec.secondaryColor, { roughness: 0.5, sheen: 0.65 });
  const accentMat = makePbrMat(spec.accentColor, { roughness: 0.3, clearcoat: 0.5 });

  // Torso + Belly
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.76, 30, 22), bodyMat);
  torso.scale.set(0.96, 1.08, 0.94);
  torso.position.y = 0.78;
  torso.castShadow = true;
  animal.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.56, 24, 18), bellyMat);
  belly.scale.set(0.9, 1.0, 0.65);
  belly.position.set(0, 0.74, 0.35);
  animal.add(belly);

  // Cute Paws
  const pawMat = spec.variant === 'panda' ? bellyMat : bodyMat;
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.25, 10, 14), pawMat);
    leg.position.set(side * 0.38, 0.22, 0.32);
    leg.castShadow = true;
    animal.add(leg);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.32, 10, 14), pawMat);
    arm.position.set(side * 0.58, 0.92, 0.22);
    arm.rotation.z = side * 0.45;
    arm.castShadow = true;
    animal.add(arm);
  }

  // Expressive Pixar Animal Head
  const head = createPixarHead({
    skinColor: spec.primaryColor,
    irisColor: spec.variant === 'penguin' ? '#0284C7' : '#D97706',
    noseColor: spec.variant === 'penguin' ? '#F97316' : '#1E293B',
    blushColor: '#FB7185',
    eyeScale: 1.16,
    snout: spec.variant !== 'penguin',
  });
  head.position.set(0, 1.86, 0.14);
  head.scale.setScalar(0.92);
  animal.add(head);

  if (spec.variant === 'puppy') {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.54, 18), makePbrMat('#B45309', { roughness: 0.48 }));
      ear.position.set(side * 0.56, 1.9, 0.08);
      ear.rotation.z = side * 2.5;
      animal.add(ear);
    }
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.075, 12, 24), accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.32, 0.06);
    animal.add(collar);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), makePbrMat('#FACC15', { metalness: 0.85, roughness: 0.2 }));
    bell.position.set(0, 1.24, 0.5);
    animal.add(bell);

    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), accentMat);
    ball.position.set(1.12, 0.34, 0.72);
    ball.castShadow = true;
    scene.add(ball);
  } else if (spec.variant === 'panda') {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), bellyMat);
      ear.position.set(side * 0.48, 2.38, 0.04);
      animal.add(ear);
      const eyePatch = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), bellyMat);
      eyePatch.scale.set(1.1, 1.25, 0.45);
      eyePatch.position.set(side * 0.24, 1.92, 0.6);
      animal.add(eyePatch);
    }
    const bamMat = makePbrMat('#16A34A', { roughness: 0.34, clearcoat: 0.35 });
    for (const bx of [-1.95, -1.5, 1.75, 2.2]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.9, 14), bamMat);
      b.position.set(bx, 1.95, -1.3);
      scene.add(b);
    }
  } else if (spec.variant === 'penguin') {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 14, 28), accentMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 1.36, 0.06);
    animal.add(scarf);
    const iglooMat = makePbrMat('#E0F2FE', { roughness: 0.22, clearcoat: 0.55 });
    const igloo = new THREE.Mesh(new THREE.SphereGeometry(1.35, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), iglooMat);
    igloo.position.set(-2.05, 0, -2.4);
    scene.add(igloo);
    const crystalMat = makePbrMat('#67E8F9', { roughness: 0.1, clearcoat: 1, emissive: '#0284C7', emissiveIntensity: 0.2 });
    const iceShard = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 6), crystalMat);
    iceShard.position.set(2.2, 0.75, -2.1);
    scene.add(iceShard);
  }

  scene.add(animal);
  if (spec.variant !== 'penguin') {
    for (const [fx, fz] of [[-1.6, 1.1], [1.55, 1.3], [-1.1, 1.75], [0.95, 1.85]]) {
      const f = createFlowerCluster(spec.accentColor, '#FACC15', 1.15);
      f.position.set(fx, 0.12, fz);
      scene.add(f);
    }
  }
  addBokehGlows(scene, '#FDE047', 16, 8.5, 4.8, -3);
}

export function buildBirdScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera, spec: CgiSceneSpec): void {
  camera.position.set(0.25, 2.05, 4.9);
  camera.lookAt(0, 1.68, 0);

  if (spec.variant === 'flamingo') {
    const lake = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 8.5, 0.3, 48),
      makePbrMat('#0EA5E9', { roughness: 0.08, clearcoat: 1.0, metalness: 0.15 }),
    );
    lake.position.y = -0.15;
    scene.add(lake);
  }

  const barkMat = makePbrMat('#78350F', { roughness: 0.75 });
  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 6.4, 18), barkMat);
  branch.rotation.z = Math.PI / 2.15;
  branch.position.set(0, 0.85, 0);
  branch.castShadow = true;
  scene.add(branch);

  const plumageMap = createRichAlbedoTexture('plumage', spec.primaryColor, spec.secondaryColor);
  const bird = new THREE.Group();
  const bodyMat = makePbrMat('#FFFFFF', { roughness: 0.36, sheen: 0.9, sheenColor: spec.secondaryColor, map: plumageMap });
  const chestMat = makePbrMat(spec.secondaryColor, { roughness: 0.4, sheen: 0.75 });
  const beakMat = makePbrMat(spec.accentColor, { roughness: 0.22, clearcoat: 0.65 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.66, 28, 22), bodyMat);
  body.scale.set(0.88, 1.16, 0.9);
  body.position.y = 1.6;
  body.castShadow = true;
  bird.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 18), chestMat);
  chest.scale.set(0.82, 1.0, 0.56);
  chest.position.set(0, 1.56, 0.35);
  bird.add(chest);

  const head = createPixarHead({
    skinColor: spec.primaryColor,
    irisColor: '#F59E0B',
    noseColor: spec.accentColor,
    blushColor: 'none',
    eyeScale: 1.22,
  });
  head.position.set(0, 2.38, 0.14);
  head.scale.setScalar(0.76);
  bird.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 16), beakMat);
  beak.rotation.x = Math.PI * 0.52;
  beak.position.set(0, 2.32, 0.72);
  bird.add(beak);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), bodyMat);
    wing.scale.set(0.42, 1.28, 0.78);
    wing.position.set(side * 0.58, 1.62, -0.04);
    wing.rotation.z = side * 0.25;
    wing.castShadow = true;
    bird.add(wing);
  }

  if (spec.variant === 'peacock') {
    const fanGroup = new THREE.Group();
    fanGroup.position.set(0, 1.75, -0.58);
    for (let i = -6; i <= 6; i++) {
      const a = i * 0.21;
      const feather = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.7, 8, 12), chestMat);
      feather.scale.set(1, 1, 0.25);
      feather.position.set(Math.sin(a) * 1.2, Math.cos(a) * 1.2, 0);
      feather.rotation.z = -a;
      fanGroup.add(feather);

      const eyeSpot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), beakMat);
      eyeSpot.scale.set(1, 1, 0.4);
      eyeSpot.position.set(Math.sin(a) * 1.85, Math.cos(a) * 1.85, 0.06);
      fanGroup.add(eyeSpot);
    }
    bird.add(fanGroup);

    for (let c = -1; c <= 1; c++) {
      const crownPin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 8), beakMat);
      crownPin.position.set(c * 0.14, 2.95, 0.14);
      crownPin.rotation.z = -c * 0.25;
      bird.add(crownPin);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), beakMat);
      orb.position.set(c * 0.19, 3.16, 0.14);
      bird.add(orb);
    }
  } else {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.15, 16), chestMat);
    tail.position.set(0, 1.05, -0.62);
    tail.rotation.x = -2.5;
    bird.add(tail);
  }

  if (spec.variant === 'owl') {
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 24, 18),
      makePbrMat('#FEF9C3', { emissive: '#FEF08A', emissiveIntensity: 0.75 }),
    );
    moon.position.set(-2.5, 3.6, -5.5);
    scene.add(moon);
    for (const side of [-1, 1]) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 10), chestMat);
      tuft.position.set(side * 0.34, 2.86, 0.12);
      tuft.rotation.z = -side * 0.35;
      bird.add(tuft);
    }
  }

  scene.add(bird);

  const leafMat = makePbrMat('#16A34A', { roughness: 0.45, sheen: 0.5 });
  for (const [bx, by, bz] of [[-1.7, 1.2, 0.1], [1.6, 0.7, 0.2], [2.15, 1.05, -0.1], [-2.3, 0.9, -0.2]]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), leafMat);
    leaf.scale.set(1.4, 0.45, 0.8);
    leaf.position.set(bx - 0.18, by - 0.08, bz);
    scene.add(leaf);
    const fl = createFlowerCluster(spec.variant === 'bluebird' ? '#F472B6' : spec.accentColor, '#FDE047', 1.15);
    fl.position.set(bx, by, bz);
    scene.add(fl);
  }
  addBokehGlows(scene, spec.accentColor, 16, 9, 5, -3.5);
}

export function buildSupercarScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera, spec: CgiSceneSpec): void {
  camera.position.set(3.9, 1.95, 4.9);
  camera.lookAt(0, 0.75, 0);

  // Reflective Wet Asphalt Road + Distant City Lights / Mountains
  const roadMat = makePbrMat(spec.groundColor, { roughness: 0.14, metalness: 0.28, clearcoat: 0.92 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(38, 38), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  scene.add(road);

  // Scenic Skyline Silhouettes + Light Beams
  const skylineMat = makePbrMat('#0F172A', { roughness: 0.65 });
  const winGlow = makePbrMat(spec.accentColor, { emissive: spec.accentColor, emissiveIntensity: 0.85 });
  for (let i = -5; i <= 5; i++) {
    const bh = 1.8 + ((Math.abs(i) * 1.3) % 3.5);
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(1.3, bh, 1.1), skylineMat);
    bldg.position.set(i * 2.1, bh / 2, -10.5);
    scene.add(bldg);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.08), winGlow);
    strip.position.set(i * 2.1, bh - 0.4, -9.9);
    scene.add(strip);
  }

  // Glowing Road Stripes
  const stripeMat = makePbrMat(spec.accentColor, { emissive: spec.accentColor, emissiveIntensity: 0.95, roughness: 0.2 });
  for (let z = -12; z <= 12; z += 2.3) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 1.1), stripeMat);
    st.position.set(-2.5, 0.01, z);
    scene.add(st);
  }

  const car = new THREE.Group();
  const coatMat = makePbrMat(spec.primaryColor, { roughness: 0.1, metalness: 0.72, clearcoat: 1.0 });
  const carbonMat = makePbrMat(spec.secondaryColor, { roughness: 0.32, metalness: 0.55 });
  const glassMat = makePbrMat('#0F172A', { roughness: 0.04, metalness: 0.38, clearcoat: 1.0 });
  const ledMat = makePbrMat('#FFFFFF', { emissive: spec.accentColor, emissiveIntensity: 1.6 });

  const profile = new THREE.Shape();
  profile.moveTo(-2.18, 0.22);
  profile.lineTo(-2.22, 0.58);
  profile.quadraticCurveTo(-1.35, 0.88, -0.5, 0.88);
  profile.quadraticCurveTo(0.12, 1.3, 0.88, 1.24);
  profile.quadraticCurveTo(1.58, 0.94, 2.12, 0.74);
  profile.lineTo(2.15, 0.24);
  profile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.78,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.14,
    bevelSegments: 6,
  });
  bodyGeo.center();
  const body = new THREE.Mesh(bodyGeo, coatMat);
  body.position.y = 0.7;
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  // Racing Center Stripe & Side Mirrors
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.05, 0.34), carbonMat);
  stripe.position.set(-0.05, 1.02, 0);
  car.add(stripe);

  for (const sz of [-1.04, 1.04]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.24), coatMat);
    mirror.position.set(-0.45, 1.06, sz);
    car.add(mirror);
  }

  // Sleek Wrap-Around Cockpit Canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.86, 28, 20), glassMat);
  canopy.scale.set(1.45, 0.56, 0.88);
  canopy.position.set(0.15, 1.06, 0);
  car.add(canopy);

  // Rear Aero Wing + Struts
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.07, 1.98), carbonMat);
  wing.position.set(1.88, 1.32, 0);
  wing.rotation.z = -0.12;
  car.add(wing);
  for (const sz of [-0.55, 0.55]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.35, 0.08), carbonMat);
    strut.position.set(1.82, 1.12, sz);
    car.add(strut);
  }

  // Glowing Front LED Headlights + Front Splitter
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 1.96), carbonMat);
  splitter.position.set(-2.22, 0.28, 0);
  car.add(splitter);
  for (const lz of [-0.66, 0.66]) {
    const light = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.32), ledMat);
    light.position.set(-2.12, 0.58, lz);
    car.add(light);
  }

  // Multi-Spoke Metallic Alloy Wheels & Brake Calipers
  const tireMat = makePbrMat('#111827', { roughness: 0.7 });
  const rimMat = makePbrMat('#E2E8F0', { roughness: 0.12, metalness: 0.94, clearcoat: 0.85 });
  const caliperMat = makePbrMat(spec.accentColor, { roughness: 0.25, metalness: 0.4 });
  for (const [wx, wz] of [[-1.36, -0.98], [-1.36, 0.98], [1.34, -0.98], [1.34, 0.98]]) {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, 0.42, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.32, 28), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    wGroup.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.34, 16), rimMat);
    rim.rotation.x = Math.PI / 2;
    wGroup.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 12), caliperMat);
    hub.rotation.x = Math.PI / 2;
    wGroup.add(hub);
    car.add(wGroup);
  }

  car.rotation.y = 0.26;
  scene.add(car);
  addBokehGlows(scene, spec.accentColor, 18, 12, 5.5, -4);
}
