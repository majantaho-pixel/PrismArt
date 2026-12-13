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

function createHorseMesh(coatHex: string, maneHex: string): THREE.Group {
  const horse = new THREE.Group();
  const coatMat = makePbrMat(coatHex, { roughness: 0.42, sheen: 0.75, sheenColor: '#FEF3C7' });
  const maneMat = makePbrMat(maneHex, { roughness: 0.55, sheen: 0.6 });
  const hoofMat = makePbrMat('#1E293B', { roughness: 0.35, clearcoat: 0.5 });

  // Muscular Barrel & Haunches
  const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 1.05, 14, 22), coatMat);
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(0, 1.32, 0);
  barrel.castShadow = true;
  horse.add(barrel);

  // Saddle Blanket
  const saddle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 0.56, 20, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
    makePbrMat('#DC2626', { roughness: 0.45, sheen: 0.7 }),
  );
  saddle.rotation.z = Math.PI / 2;
  saddle.position.set(0.05, 1.35, 0);
  horse.add(saddle);

  // Four Sturdy Legs + Hooves
  for (const [lx, lz] of [[-0.58, -0.26], [-0.58, 0.26], [0.58, -0.26], [0.58, 0.26]]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.78, 8, 12), coatMat);
    leg.position.set(lx, 0.55, lz);
    leg.castShadow = true;
    horse.add(leg);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 12), hoofMat);
    hoof.position.set(lx, 0.08, lz);
    horse.add(hoof);
  }

  // Graceful Arched Neck & Expressive Horse Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 0.95, 18), coatMat);
  neck.position.set(0.75, 1.85, 0);
  neck.rotation.z = -0.45;
  neck.castShadow = true;
  horse.add(neck);

  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.45, 12, 16), coatMat);
  head.position.set(1.16, 2.25, 0);
  head.rotation.z = 1.1;
  head.castShadow = true;
  horse.add(head);

  // Expressive Eyes & Ears
  const eyeMat = makePbrMat('#0F172A', { roughness: 0.05, clearcoat: 1.0 });
  const catchMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), eyeMat);
    eye.position.set(1.06, 2.38, side * 0.2);
    horse.add(eye);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), catchMat);
    dot.position.set(1.09, 2.41, side * 0.24);
    horse.add(dot);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 10), coatMat);
    ear.position.set(0.92, 2.58, side * 0.12);
    horse.add(ear);
  }

  // Flowing Braided Mane & Sweeping Tail
  for (let m = 0; m < 6; m++) {
    const lock = new THREE.Mesh(new THREE.SphereGeometry(0.14 - m * 0.01, 12, 10), maneMat);
    lock.position.set(0.84 - m * 0.09, 2.48 - m * 0.15, -0.14);
    horse.add(lock);
  }
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.78, 1.48, 0),
    new THREE.Vector3(-1.12, 1.25, 0.1),
    new THREE.Vector3(-1.26, 0.65, 0.18),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.13, 10, false), maneMat);
  horse.add(tail);

  return horse;
}

function createStorybookGirl(dressColor: string, hatColor: string, hairColor: string): THREE.Group {
  const g = new THREE.Group();
  const dressMat = makePbrMat(dressColor, { roughness: 0.4, sheen: 0.7 });
  const skinMat = makePbrMat('#FDE2C8', { roughness: 0.42, sheen: 0.4 });
  const hairMat = makePbrMat(hairColor, { roughness: 0.4, sheen: 0.65 });

  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.05, 24), dressMat);
  skirt.position.y = 0.72;
  skirt.castShadow = true;
  g.add(skirt);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.34, 8, 10), skinMat);
    leg.position.set(side * 0.14, 0.22, 0);
    g.add(leg);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 8, 10), skinMat);
    arm.position.set(side * 0.36, 1.02, 0.12);
    arm.rotation.z = side * 0.42;
    g.add(arm);
  }

  const head = createPixarHead({
    skinColor: '#FDE2C8',
    irisColor: '#2563EB',
    noseColor: '#FBC2A8',
    blushColor: '#FB7185',
    eyeScale: 1.08,
  });
  head.position.set(0, 1.62, 0.06);
  head.scale.setScalar(0.64);
  g.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.47, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
  hair.position.set(0, 1.68, -0.02);
  hair.rotation.x = -0.2;
  g.add(hair);

  // Cute Sun Hat
  const hatMat = makePbrMat(hatColor, { roughness: 0.55, sheen: 0.5 });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.06, 24), hatMat);
  brim.position.set(0, 1.98, 0.04);
  brim.rotation.x = -0.15;
  g.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.24, 20), hatMat);
  crown.position.set(0, 2.1, 0.02);
  crown.rotation.x = -0.15;
  g.add(crown);

  return g;
}

function createCutePet(kind: 'cat' | 'dog' | 'rabbit', colorHex: string): THREE.Group {
  const p = new THREE.Group();
  const furMat = makePbrMat(colorHex, { roughness: 0.52, sheen: 0.8 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), furMat);
  body.scale.set(0.95, 0.95, 1.15);
  body.position.y = 0.36;
  body.castShadow = true;
  p.add(body);

  const head = createPixarHead({
    skinColor: colorHex,
    irisColor: kind === 'cat' ? '#10B981' : '#D97706',
    noseColor: '#FB7185',
    blushColor: '#FDA4AF',
    eyeScale: 1.18,
    snout: kind === 'dog',
  });
  head.position.set(0, 0.78, 0.16);
  head.scale.setScalar(0.48);
  p.add(head);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(
      new THREE.ConeGeometry(kind === 'rabbit' ? 0.08 : 0.12, kind === 'rabbit' ? 0.44 : 0.22, 12),
      furMat,
    );
    ear.position.set(side * 0.2, kind === 'rabbit' ? 1.18 : 1.06, 0.14);
    if (kind === 'dog') ear.rotation.z = side * 2.2;
    p.add(ear);
  }
  return p;
}

export function buildStorybookScene(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  spec: CgiSceneSpec,
): void {
  const meadowMap = createRichAlbedoTexture('meadow', spec.groundColor, '#FDE047');
  const woodMap = createRichAlbedoTexture('woodgrain', '#92400E', '#451A03');
  const stoneBump = createBumpTexture('stone');

  const meadowMat = makePbrMat('#FFFFFF', { roughness: 0.72, map: meadowMap });
  const woodMat = makePbrMat('#FFFFFF', { roughness: 0.68, map: woodMap });
  const roofMat = makePbrMat(spec.accentColor, { roughness: 0.52, bumpMap: stoneBump, bumpScale: 0.025 });
  const leafMat = makePbrMat('#16A34A', { roughness: 0.48, sheen: 0.5 });

  const v = spec.variant;

  if (v === 'girl_horse' || v === 'horse_farm') {
    camera.position.set(0.4, 2.2, 5.8);
    camera.lookAt(0, 1.4, 0);

    const hill = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 0.6, 48), meadowMat);
    hill.position.y = -0.3;
    hill.receiveShadow = true;
    scene.add(hill);

    // Rustic Red Countryside Barn & Wooden Fence
    const barn = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 2.4), makePbrMat('#DC2626', { roughness: 0.65, map: woodMap }));
    barn.position.set(-2.5, 1.1, -3.2);
    barn.castShadow = true;
    scene.add(barn);
    const barnRoof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.3, 4), roofMat);
    barnRoof.rotation.y = Math.PI / 4;
    barnRoof.position.set(-2.5, 2.85, -3.2);
    scene.add(barnRoof);

    for (let x = -4; x <= 4; x += 1.0) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.14), woodMat);
      post.position.set(x, 0.45, -1.6);
      scene.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.12, 0.1), woodMat);
    rail.position.set(0, 0.72, -1.6);
    scene.add(rail);

    const horse = createHorseMesh(spec.primaryColor, spec.secondaryColor);
    horse.position.set(v === 'girl_horse' ? -0.55 : 0, 0, 0.25);
    horse.rotation.y = -0.25;
    scene.add(horse);

    if (v === 'girl_horse') {
      const girl = createStorybookGirl(spec.accentColor, '#FDE047', '#78350F');
      girl.position.set(1.15, 0, 0.45);
      girl.rotation.y = -0.45;
      scene.add(girl);
    } else {
      const foal = createHorseMesh(spec.secondaryColor, spec.primaryColor);
      foal.scale.setScalar(0.62);
      foal.position.set(1.65, 0, 0.6);
      foal.rotation.y = -2.6;
      scene.add(foal);
    }
  } else if (v === 'farmhouse' || v === 'country_house') {
    camera.position.set(0.6, 2.5, 6.8);
    camera.lookAt(0, 1.5, -0.5);

    const hill = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 10.5, 0.6, 48), meadowMat);
    hill.position.y = -0.3;
    hill.receiveShadow = true;
    scene.add(hill);

    const stoneMat = makePbrMat('#F1F5F9', { roughness: 0.6, bumpMap: stoneBump, bumpScale: 0.04 });
    const house = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.1, 2.5), stoneMat);
    house.position.set(0, 1.05, -1.2);
    house.castShadow = true;
    scene.add(house);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.75, 1.55, 4), makePbrMat(spec.primaryColor, { roughness: 0.55 }));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 2.85, -1.2);
    scene.add(roof);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.2, 0.45), stoneMat);
    chimney.position.set(0.85, 3.1, -1.4);
    scene.add(chimney);

    const glowWin = makePbrMat('#FEF08A', { emissive: '#F59E0B', emissiveIntensity: 1.15 });
    for (const wx of [-0.85, 0.85]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.62, 0.08), glowWin);
      w.position.set(wx, 1.15, 0.07);
      scene.add(w);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 0.1), woodMat);
    door.position.set(0, 0.58, 0.06);
    scene.add(door);

    const girl = createStorybookGirl(spec.secondaryColor, '#FEF08A', '#92400E');
    girl.position.set(-1.35, 0, 1.2);
    scene.add(girl);
    const dog = createCutePet('dog', '#F59E0B');
    dog.position.set(1.25, 0, 1.35);
    scene.add(dog);
  } else if (v === 'girl_pets') {
    camera.position.set(0.2, 1.9, 5.0);
    camera.lookAt(0, 1.1, 0);

    const hill = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 0.6, 48), meadowMat);
    hill.position.y = -0.3;
    hill.receiveShadow = true;
    scene.add(hill);

    const girl = createStorybookGirl(spec.primaryColor, '#FACC15', '#78350F');
    girl.position.set(0, 0, 0);
    scene.add(girl);

    const dog = createCutePet('dog', '#F59E0B');
    dog.position.set(-1.15, 0, 0.45);
    dog.rotation.y = 0.4;
    scene.add(dog);

    const cat = createCutePet('cat', spec.secondaryColor);
    cat.position.set(1.05, 0, 0.48);
    cat.rotation.y = -0.4;
    scene.add(cat);

    const bunny = createCutePet('rabbit', '#F8FAFC');
    bunny.scale.setScalar(0.82);
    bunny.position.set(0.45, 0, 1.15);
    scene.add(bunny);
  } else {
    // 'forest_adventure' | 'flower_garden' | 'magical_forest' | 'nature_explorers'
    camera.position.set(0.3, 2.25, 5.8);
    camera.lookAt(0, 1.35, -0.5);

    const hill = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 0.6, 48), meadowMat);
    hill.position.y = -0.3;
    hill.receiveShadow = true;
    scene.add(hill);

    // Towering Storybook Trees + Giant Glowing Mushrooms
    for (const [tx, tz, sc] of [[-2.8, -1.8, 1.3], [2.9, -2.0, 1.35], [-1.5, -3.5, 1.5], [1.6, -3.4, 1.4]]) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 3.0, 14), woodMat);
      tr.position.set(tx, 1.5, tz);
      tr.castShadow = true;
      scene.add(tr);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.15 * sc, 18, 14), leafMat);
      crown.position.set(tx, 3.1 * sc, tz);
      scene.add(crown);
    }

    const girl = createStorybookGirl(spec.primaryColor, '#FEF08A', '#7C2D12');
    girl.position.set(-0.45, 0, 0.45);
    girl.rotation.y = 0.25;
    scene.add(girl);

    const pet = createCutePet(v === 'magical_forest' ? 'rabbit' : 'dog', spec.secondaryColor);
    pet.position.set(0.85, 0, 0.85);
    pet.rotation.y = -0.35;
    scene.add(pet);

    const mushCap = makePbrMat(spec.accentColor, { roughness: 0.35, sheen: 0.6 });
    const stalkMat = makePbrMat('#FEF9C3', { roughness: 0.6 });
    for (const [mx, mz] of [[-1.9, 1.0], [2.0, 0.9]]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.45, 12), stalkMat);
      st.position.set(mx, 0.22, mz);
      scene.add(st);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mushCap);
      cap.position.set(mx, 0.42, mz);
      scene.add(cap);
    }
  }

  for (const [fx, fz] of [[-1.8, 1.4], [1.7, 1.5], [-0.9, 1.9], [2.2, 1.1]]) {
    const fl = createFlowerCluster(spec.accentColor, '#FDE047', 1.2);
    fl.position.set(fx, 0.14, fz);
    scene.add(fl);
  }
  for (const [cx, cy, cz, cs] of [[-3.8, 4.9, -6.2, 1.4], [3.9, 5.1, -6.6, 1.5]]) {
    const cl = createCloudCluster(cs, '#FFFFFF');
    cl.position.set(cx, cy, cz);
    scene.add(cl);
  }
  addBokehGlows(scene, '#FDE047', 16, 9, 5, -3);
}
