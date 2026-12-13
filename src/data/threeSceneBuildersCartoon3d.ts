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
import { buildAnimalScene, buildBirdScene } from './threeSceneBuilders';
import { buildDinoScene, buildUnderwaterScene } from './threeSceneBuildersExtra';

function createPixarKid(
  shirtColor: string,
  pantsColor: string,
  hairColor: string,
  irisColor: string,
): THREE.Group {
  const kid = new THREE.Group();
  const shirtMat = makePbrMat(shirtColor, { roughness: 0.4, sheen: 0.75 });
  const pantsMat = makePbrMat(pantsColor, { roughness: 0.55, sheen: 0.4 });
  const skinMat = makePbrMat('#FDE2C8', { roughness: 0.42, sheen: 0.42 });
  const hairMat = makePbrMat(hairColor, { roughness: 0.36, sheen: 0.65 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.48, 12, 18), shirtMat);
  torso.position.y = 0.88;
  torso.castShadow = true;
  kid.add(torso);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.34, 10, 12), pantsMat);
    leg.position.set(side * 0.19, 0.3, 0);
    kid.add(leg);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 10, 12), shirtMat);
    arm.position.set(side * 0.48, 0.96, 0.12);
    arm.rotation.z = side * 0.48;
    kid.add(arm);
  }

  const head = createPixarHead({
    skinColor: '#FDE2C8',
    irisColor,
    noseColor: '#FBC2A8',
    blushColor: '#FB7185',
    eyeScale: 1.12,
  });
  head.position.set(0, 1.78, 0.06);
  head.scale.setScalar(0.76);
  kid.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.54, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hair.position.set(0, 1.86, -0.02);
  hair.rotation.x = -0.22;
  kid.add(hair);

  return kid;
}

export function buildCartoon3dScene(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  spec: CgiSceneSpec,
): void {
  const v = spec.variant;
  if (v === 'puppy' || v === 'panda' || v === 'penguin') {
    buildAnimalScene(scene, camera, spec);
    return;
  }
  if (v === 'owl' || v === 'peacock' || v === 'bluebird') {
    buildBirdScene(scene, camera, spec);
    return;
  }
  if (v === 'trex' || v === 'stego' || v === 'ptero') {
    buildDinoScene(scene, camera, spec);
    return;
  }
  if (v === 'clownfish' || v === 'dolphin' || v === 'turtle') {
    buildUnderwaterScene(scene, camera, spec);
    return;
  }

  const meadowMap = createRichAlbedoTexture('meadow', spec.groundColor, '#FEF08A');
  const scaleBump = createBumpTexture('scales');

  if (v === 'dragon' || v === 'unicorn') {
    camera.position.set(0.35, 2.05, 5.1);
    camera.lookAt(0, 1.35, 0);

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 8.5, 0.5, 48),
      makePbrMat('#FFFFFF', { roughness: 0.68, map: meadowMap }),
    );
    floor.position.y = -0.25;
    floor.receiveShadow = true;
    scene.add(floor);

    const creature = new THREE.Group();
    const bodyMat = makePbrMat(spec.primaryColor, {
      roughness: 0.35,
      sheen: 0.75,
      clearcoat: 0.35,
      bumpMap: v === 'dragon' ? scaleBump : undefined,
      bumpScale: 0.025,
    });
    const secMat = makePbrMat(spec.secondaryColor, { roughness: 0.3, clearcoat: 0.5 });
    const accMat = makePbrMat(spec.accentColor, { roughness: 0.2, clearcoat: 0.8 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.84, 28, 22), bodyMat);
    body.scale.set(0.95, 1.0, 1.24);
    body.position.y = 0.88;
    body.castShadow = true;
    creature.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 16), secMat);
    belly.scale.set(0.86, 0.9, 0.75);
    belly.position.set(0, 0.84, 0.32);
    creature.add(belly);

    for (const [lx, lz] of [[-0.4, 0.42], [0.4, 0.42], [-0.42, -0.4], [0.42, -0.4]]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.32, 10, 12), bodyMat);
      leg.position.set(lx, 0.3, lz);
      creature.add(leg);
    }

    const head = createPixarHead({
      skinColor: spec.primaryColor,
      irisColor: '#2563EB',
      noseColor: spec.secondaryColor,
      blushColor: '#FB7185',
      eyeScale: 1.18,
      snout: true,
    });
    head.position.set(0, 1.92, 0.38);
    head.scale.setScalar(0.82);
    creature.add(head);

    if (v === 'unicorn') {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 16), makePbrMat('#FACC15', { metalness: 0.7, roughness: 0.18, clearcoat: 1 }));
      horn.position.set(0, 2.66, 0.56);
      horn.rotation.x = 0.35;
      creature.add(horn);
    } else {
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.35, 4), accMat);
        wing.position.set(side * 0.92, 1.45, -0.15);
        wing.rotation.z = side * 1.15;
        wing.scale.set(0.22, 1, 0.8);
        creature.add(wing);
      }
    }
    scene.add(creature);
  } else if (v === 'train' || v === 'firetruck' || v === 'balloon' || v === 'submarine') {
    camera.position.set(3.2, 2.05, 5.2);
    camera.lookAt(0, 1.15, 0);

    const floorMat =
      v === 'submarine'
        ? makePbrMat('#FFFFFF', { roughness: 0.55, map: createRichAlbedoTexture('oceanSand', '#FDE68A', '#FFFFFF') })
        : makePbrMat('#FFFFFF', { roughness: 0.68, map: meadowMap });
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 0.5, 48), floorMat);
    floor.position.y = -0.25;
    floor.receiveShadow = true;
    scene.add(floor);

    const primaryMat = makePbrMat(spec.primaryColor, { roughness: 0.14, metalness: 0.4, clearcoat: 1.0 });
    const secMat = makePbrMat(spec.secondaryColor, { roughness: 0.22, clearcoat: 0.8 });
    const accMat = makePbrMat(spec.accentColor, { roughness: 0.25, metalness: 0.6 });

    if (v === 'balloon') {
      const env = new THREE.Mesh(new THREE.SphereGeometry(1.55, 32, 24), primaryMat);
      env.scale.set(1, 1.18, 1);
      env.position.y = 2.95;
      env.castShadow = true;
      scene.add(env);
      const stripeRing = new THREE.Mesh(new THREE.TorusGeometry(1.54, 0.14, 12, 36), secMat);
      stripeRing.rotation.x = Math.PI / 2;
      stripeRing.position.y = 2.95;
      scene.add(stripeRing);
      const basket = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.85), makePbrMat('#92400E', { roughness: 0.65 }));
      basket.position.y = 0.75;
      scene.add(basket);
    } else {
      const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.78, 1.75, 16, 24), primaryMat);
      hull.rotation.z = Math.PI / 2;
      hull.position.set(0, 0.95, 0);
      hull.castShadow = true;
      scene.add(hull);

      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 1.35), secMat);
      cab.position.set(-0.65, 1.35, 0);
      scene.add(cab);

      // Cute Smiling Expressive Front Face on Animated Vehicle
      const face = createPixarHead({
        skinColor: spec.secondaryColor,
        irisColor: '#2563EB',
        noseColor: spec.accentColor,
        blushColor: '#FB7185',
        eyeScale: 1.15,
      });
      face.position.set(1.22, 1.05, 0);
      face.rotation.y = Math.PI / 2;
      face.scale.setScalar(0.68);
      scene.add(face);

      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.16, 0.72, 16), accMat);
      stack.position.set(0.8, 1.9, 0);
      scene.add(stack);

      const wheelMat = makePbrMat('#1E293B', { roughness: 0.65 });
      for (const [wx, wz] of [[-1.0, -0.78], [-1.0, 0.78], [0.85, -0.78], [0.85, 0.78]]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 20), wheelMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.36, wz);
        scene.add(w);
      }
    }
  } else {
    // 'kids_park' | 'kid_pet' | 'family_picnic' | 'magic_wizard'
    camera.position.set(0.25, 2.0, 5.1);
    camera.lookAt(0, 1.35, 0);

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 8.5, 0.5, 48),
      makePbrMat('#FFFFFF', { roughness: 0.68, map: meadowMap }),
    );
    floor.position.y = -0.25;
    floor.receiveShadow = true;
    scene.add(floor);

    const kid1 = createPixarKid(spec.primaryColor, '#1D4ED8', '#78350F', '#2563EB');
    kid1.position.set(-0.68, 0, 0.15);
    kid1.rotation.y = 0.25;
    scene.add(kid1);

    const kid2 = createPixarKid(spec.secondaryColor, '#EC4899', '#1E1B4B', '#10B981');
    kid2.position.set(0.68, 0, 0.25);
    kid2.rotation.y = -0.28;
    scene.add(kid2);

    if (v === 'magic_wizard') {
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 20), makePbrMat('#7C3AED', { roughness: 0.35, sheen: 0.7 }));
      hat.position.set(-0.68, 2.55, 0.15);
      scene.add(hat);
    }

    // Picnic Blanket & Smiling Ball/Gift
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 1.6), makePbrMat(spec.accentColor, { roughness: 0.6 }));
    blanket.position.set(0, 0.03, 0.45);
    scene.add(blanket);
  }

  for (const [fx, fz] of [[-1.9, 1.3], [1.95, 1.2], [-1.2, 1.85]]) {
    const fl = createFlowerCluster(spec.accentColor, '#FDE047', 1.2);
    fl.position.set(fx, 0.14, fz);
    scene.add(fl);
  }
  for (const [cx, cy, cz, cs] of [[-3.8, 4.9, -6.2, 1.35], [3.9, 5.1, -6.6, 1.45]]) {
    const cl = createCloudCluster(cs, '#FFFFFF');
    cl.position.set(cx, cy, cz);
    scene.add(cl);
  }
  addBokehGlows(scene, spec.accentColor, 18, 9, 5, -3);
}
