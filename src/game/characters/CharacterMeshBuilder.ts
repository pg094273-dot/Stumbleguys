import * as THREE from 'three';
import { CelebrationStyle, CharacterAnimState, CharacterLoadout } from '../types';
import { getCharacterAnimationBank, resolveClipKey } from './AnimationLibrary';
import {
  CHARACTER_SPECS_MAP,
  CharacterArchetype,
  COSMETIC_MAP,
  resolveCharacterId,
} from './characterCatalog';
import { getCharacterPantsTexture, getCharacterTorsoTexture } from './CharacterTextures';
import { createHumanoidSkeleton, HumanSkeletonBones } from './SkeletonRig';

export type { CharacterAnimState };

export interface CharacterRig {
  root: THREE.Group;
  bones: HumanSkeletonBones;
  skeleton: THREE.Skeleton;
  mixer: THREE.AnimationMixer;
  actions: Map<string, THREE.AnimationAction>;
  currentClipKey: string;
  shadowDisc: THREE.Mesh;
  celebrationStyle: CelebrationStyle;
  archetype: CharacterArchetype;
  dispose: () => void;
}

const SHARED_GEO = {
  shadow: new THREE.CircleGeometry(0.46, 20),
  eyeWhite: new THREE.SphereGeometry(0.056, 12, 10),
  eyeIris: new THREE.SphereGeometry(0.036, 10, 8),
  eyePupil: new THREE.SphereGeometry(0.022, 8, 8),
  eyeGloss: new THREE.SphereGeometry(0.01, 6, 6),
  brow: new THREE.BoxGeometry(0.085, 0.022, 0.025),
  jointSphere: new THREE.SphereGeometry(0.072, 10, 8),
  shoulderCap: new THREE.SphereGeometry(0.09, 10, 8),
  neck: new THREE.CylinderGeometry(0.095, 0.115, 0.14, 12),
};

function makeMat(
  colorHex: string,
  roughness = 0.48,
  metalness = 0.08,
  map: THREE.Texture | null = null,
  emissiveHex?: string
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: map ? new THREE.Color('#ffffff') : new THREE.Color(colorHex),
    map: map ?? undefined,
    roughness,
    metalness,
    emissive: emissiveHex ? new THREE.Color(emissiveHex) : new THREE.Color(0x000000),
    emissiveIntensity: emissiveHex ? 0.55 : 0,
  });
}

function addFaceFeatures(
  headBone: THREE.Bone,
  archetype: CharacterArchetype,
  skinMat: THREE.Material,
  darkMat: THREE.Material,
  whiteMat: THREE.Material,
  accentMat: THREE.Material,
  irisColor: string,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): void {
  // Cascos integrales que cubren ojos (robot, piloto visor completo)
  if (archetype === 'robot') {
    const visorGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.11, 0.08));
    const visorMat = trackMat(makeMat('#22d3ee', 0.15, 0.4, null, '#22d3ee'));
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 0.08, 0.22);
    headBone.add(visor);

    // Antena superior robot
    const mastGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.18, 8));
    const mast = new THREE.Mesh(mastGeo, accentMat);
    mast.position.set(0, 0.34, 0);
    const bulbGeo = trackGeo(new THREE.SphereGeometry(0.045, 10, 8));
    const bulb = new THREE.Mesh(bulbGeo, visorMat);
    bulb.position.set(0, 0.44, 0);
    // Orejeras mecánicas
    const earCyl = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 12));
    const eL = new THREE.Mesh(earCyl, accentMat);
    eL.rotation.z = Math.PI / 2;
    eL.position.set(-0.25, 0.08, 0);
    const eR = new THREE.Mesh(earCyl, accentMat);
    eR.rotation.z = Math.PI / 2;
    eR.position.set(0.25, 0.08, 0);
    headBone.add(mast, bulb, eL, eR);
    return;
  }

  const irisMat = trackMat(makeMat(irisColor, 0.25, 0.1));
  const eyePositions: Array<[number, number, number]> =
    archetype === 'alien'
      ? [
          [-0.095, 0.1, 0.215],
          [0.095, 0.1, 0.215],
          [0, 0.185, 0.205],
        ]
      : [
          [-0.088, 0.09, 0.215],
          [0.088, 0.09, 0.215],
        ];

  eyePositions.forEach(([ex, ey, ez], idx) => {
    // Pirata lleva parche en su ojo derecho (-X)
    if (archetype === 'pirata' && idx === 0) {
      const patchGeo = trackGeo(new THREE.CylinderGeometry(0.064, 0.064, 0.025, 12));
      const patch = new THREE.Mesh(patchGeo, darkMat);
      patch.rotation.x = Math.PI / 2;
      patch.position.set(ex, ey, ez + 0.015);
      const strapGeo = trackGeo(new THREE.TorusGeometry(0.245, 0.012, 6, 20));
      const strap = new THREE.Mesh(strapGeo, darkMat);
      strap.rotation.x = Math.PI / 2 - 0.15;
      strap.rotation.z = -0.22;
      strap.position.set(0, ey + 0.02, 0);
      headBone.add(patch, strap);
      return;
    }

    const eye = new THREE.Mesh(SHARED_GEO.eyeWhite, whiteMat);
    eye.position.set(ex, ey, ez);
    eye.scale.set(0.95, 1.12, 0.72);
    const iris = new THREE.Mesh(SHARED_GEO.eyeIris, irisMat);
    iris.position.set(0, 0, 0.032);
    const pupil = new THREE.Mesh(SHARED_GEO.eyePupil, darkMat);
    pupil.position.set(0, 0, 0.02);
    const gloss = new THREE.Mesh(SHARED_GEO.eyeGloss, whiteMat);
    gloss.position.set(0.014, 0.016, 0.016);
    pupil.add(gloss);
    iris.add(pupil);
    eye.add(iris);
    headBone.add(eye);

    if (idx < 2) {
      const brow = new THREE.Mesh(SHARED_GEO.brow, darkMat);
      brow.position.set(ex, ey + 0.075, ez + 0.015);
      brow.rotation.z = idx === 0 ? 0.12 : -0.12;
      headBone.add(brow);
    }
  });

  // Orejas humanas (si no lleva capucha/casco animal)
  if (
    archetype !== 'perro' &&
    archetype !== 'gato' &&
    archetype !== 'tiburon' &&
    archetype !== 'dinosaurio' &&
    archetype !== 'caballero' &&
    archetype !== 'astronauta'
  ) {
    const earGeo = trackGeo(new THREE.SphereGeometry(0.052, 8, 8));
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.scale.set(0.65, 1.1, 0.7);
    earL.position.set(-0.245, 0.07, 0);
    const earR = new THREE.Mesh(earGeo, skinMat);
    earR.scale.set(0.65, 1.1, 0.7);
    earR.position.set(0.245, 0.07, 0);
    headBone.add(earL, earR);
  }

  // Nariz / Hocico / Boca
  if (archetype === 'perro') {
    const snoutGeo = trackGeo(new THREE.SphereGeometry(0.115, 12, 10));
    const snout = new THREE.Mesh(snoutGeo, trackMat(makeMat('#fef3c7', 0.6, 0)));
    snout.scale.set(1.05, 0.8, 1.2);
    snout.position.set(0, 0.01, 0.23);
    const noseGeo = trackGeo(new THREE.SphereGeometry(0.045, 10, 8));
    const nose = new THREE.Mesh(noseGeo, darkMat);
    nose.position.set(0, 0.045, 0.345);
    headBone.add(snout, nose);
  } else if (archetype === 'gato') {
    const muzzleGeo = trackGeo(new THREE.SphereGeometry(0.095, 12, 10));
    const muzzle = new THREE.Mesh(muzzleGeo, whiteMat);
    muzzle.scale.set(1.1, 0.72, 0.9);
    muzzle.position.set(0, 0.01, 0.22);
    const noseGeo = trackGeo(new THREE.ConeGeometry(0.032, 0.035, 3));
    const nose = new THREE.Mesh(noseGeo, trackMat(makeMat('#fb7185', 0.4, 0)));
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.042, 0.305);
    // Bigotes
    const whiskerGeo = trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 4));
    for (const side of [-1, 1]) {
      for (const tilt of [-0.18, 0.18]) {
        const w = new THREE.Mesh(whiskerGeo, darkMat);
        w.rotation.z = Math.PI / 2 + side * tilt;
        w.position.set(side * 0.15, 0.01 + tilt * 0.05, 0.23);
        headBone.add(w);
      }
    }
    headBone.add(muzzle, nose);
  } else if (archetype === 'dinosaurio') {
    const jawGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.13, 0.24));
    const jaw = new THREE.Mesh(jawGeo, skinMat);
    jaw.position.set(0, 0.01, 0.22);
    const toothGeo = trackGeo(new THREE.ConeGeometry(0.022, 0.045, 5));
    for (const tx of [-0.07, 0, 0.07]) {
      const tooth = new THREE.Mesh(toothGeo, whiteMat);
      tooth.rotation.x = Math.PI;
      tooth.position.set(tx, -0.055, 0.31);
      headBone.add(tooth);
    }
    headBone.add(jaw);
  } else if (archetype === 'tiburon') {
    const jawGeo = trackGeo(new THREE.TorusGeometry(0.11, 0.032, 8, 16, Math.PI));
    const mouth = new THREE.Mesh(jawGeo, darkMat);
    mouth.rotation.x = Math.PI;
    mouth.position.set(0, -0.01, 0.21);
    const toothGeo = trackGeo(new THREE.ConeGeometry(0.018, 0.04, 4));
    for (const tx of [-0.06, -0.02, 0.02, 0.06]) {
      const tooth = new THREE.Mesh(toothGeo, whiteMat);
      tooth.rotation.x = Math.PI;
      tooth.position.set(tx, -0.01, 0.235);
      headBone.add(tooth);
    }
    headBone.add(mouth);
  } else {
    // Nariz estilizada + sonrisa expresiva
    const noseGeo = trackGeo(new THREE.SphereGeometry(0.034, 8, 8));
    const nose = new THREE.Mesh(noseGeo, skinMat);
    nose.position.set(0, 0.035, 0.245);
    const smileGeo = trackGeo(new THREE.TorusGeometry(0.062, 0.014, 6, 12, Math.PI * 0.85));
    const smile = new THREE.Mesh(smileGeo, darkMat);
    smile.rotation.z = Math.PI + Math.PI * 0.075;
    smile.position.set(0, -0.015, 0.222);
    headBone.add(nose, smile);
  }
}

function addArchetypeCharacterDetails(
  archetype: CharacterArchetype,
  bones: HumanSkeletonBones,
  primaryMat: THREE.Material,
  secondaryMat: THREE.Material,
  accentMat: THREE.Material,
  darkMat: THREE.Material,
  whiteMat: THREE.Material,
  skinMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): void {
  const { Head, Chest, BackSocket, Tail, HandL, HandR } = bones;

  switch (archetype) {
    case 'futbolista': {
      // Pelo dinámico deportivo + cinta frontal
      const hairGeo = trackGeo(new THREE.SphereGeometry(0.252, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56));
      const hair = new THREE.Mesh(hairGeo, darkMat);
      hair.position.set(0, 0.1, -0.01);
      const tuftGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.14, 6));
      const tuft = new THREE.Mesh(tuftGeo, darkMat);
      tuft.position.set(0, 0.34, 0.08);
      tuft.rotation.x = 0.5;
      const bandGeo = trackGeo(new THREE.CylinderGeometry(0.252, 0.252, 0.045, 16));
      const band = new THREE.Mesh(bandGeo, accentMat);
      band.position.set(0, 0.18, 0);
      Head.add(hair, tuft, band);
      break;
    }

    case 'portero': {
      // Gorra de portero + guantes acolchados grandes
      const capGeo = trackGeo(new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));
      const cap = new THREE.Mesh(capGeo, primaryMat);
      cap.position.set(0, 0.1, 0);
      const visorGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.032, 0.18));
      const visor = new THREE.Mesh(visorGeo, secondaryMat);
      visor.position.set(0, 0.17, 0.24);
      Head.add(cap, visor);

      const gloveGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.15, 0.11));
      const gL = new THREE.Mesh(gloveGeo, accentMat);
      gL.position.set(0, -0.02, 0);
      const gR = new THREE.Mesh(gloveGeo, accentMat);
      gR.position.set(0, -0.02, 0);
      HandL.add(gL);
      HandR.add(gR);
      break;
    }

    case 'cocinero': {
      // Gorro Toque alto de chef + bigote + pañuelo + delantal
      const bandGeo = trackGeo(new THREE.CylinderGeometry(0.245, 0.245, 0.14, 16));
      const band = new THREE.Mesh(bandGeo, whiteMat);
      band.position.set(0, 0.3, 0);
      const puffGeo = trackGeo(new THREE.SphereGeometry(0.25, 14, 12));
      const puff = new THREE.Mesh(puffGeo, whiteMat);
      puff.scale.set(1.05, 0.72, 1.05);
      puff.position.set(0, 0.44, 0);
      const stacheGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.035, 0.04));
      const stache = new THREE.Mesh(stacheGeo, trackMat(makeMat('#451a03', 0.7, 0)));
      stache.position.set(0, 0.015, 0.24);
      Head.add(band, puff, stache);

      const apronGeo = trackGeo(new THREE.CylinderGeometry(0.255, 0.295, 0.28, 14, 1, false, -0.9, 1.8));
      const apron = new THREE.Mesh(apronGeo, whiteMat);
      apron.position.set(0, -0.08, 0.02);
      Chest.add(apron);
      break;
    }

    case 'perro': {
      // Orejas caídas articuladas + collar con chapa dorada + cola
      const earGeo = trackGeo(new THREE.CapsuleGeometry(0.065, 0.18, 6, 10));
      const earMat = trackMat(makeMat('#78350f', 0.65, 0));
      const eL = new THREE.Mesh(earGeo, earMat);
      eL.position.set(-0.26, 0.11, -0.02);
      eL.rotation.z = 0.28;
      const eR = new THREE.Mesh(earGeo, earMat);
      eR.position.set(0.26, 0.11, -0.02);
      eR.rotation.z = -0.28;
      Head.add(eL, eR);

      const collarGeo = trackGeo(new THREE.TorusGeometry(0.16, 0.028, 8, 16));
      const collar = new THREE.Mesh(collarGeo, accentMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.24, 0);
      const tagGeo = trackGeo(new THREE.SphereGeometry(0.04, 8, 8));
      const tag = new THREE.Mesh(tagGeo, trackMat(makeMat('#fbbf24', 0.2, 0.7)));
      tag.position.set(0, 0.21, 0.17);
      Chest.add(collar, tag);

      const tailGeo = trackGeo(new THREE.CapsuleGeometry(0.042, 0.22, 6, 8));
      const tail = new THREE.Mesh(tailGeo, primaryMat);
      tail.rotation.x = -0.85;
      tail.position.set(0, 0.06, -0.1);
      Tail.add(tail);
      break;
    }

    case 'gato': {
      // Orejas puntiagudas + cascabel dorado + cola curvada
      const earGeo = trackGeo(new THREE.ConeGeometry(0.095, 0.2, 6));
      const innerGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.13, 6));
      const pinkMat = trackMat(makeMat('#fda4af', 0.5, 0));
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(earGeo, primaryMat);
        ear.position.set(side * 0.16, 0.3, 0);
        ear.rotation.z = -side * 0.28;
        const inner = new THREE.Mesh(innerGeo, pinkMat);
        inner.position.set(side * 0.16, 0.29, 0.025);
        inner.rotation.z = -side * 0.28;
        Head.add(ear, inner);
      }

      const collarGeo = trackGeo(new THREE.TorusGeometry(0.155, 0.024, 8, 16));
      const collar = new THREE.Mesh(collarGeo, accentMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.24, 0);
      const bellGeo = trackGeo(new THREE.SphereGeometry(0.045, 10, 8));
      const bell = new THREE.Mesh(bellGeo, trackMat(makeMat('#fbbf24', 0.18, 0.8)));
      bell.position.set(0, 0.2, 0.165);
      Chest.add(collar, bell);

      const tailGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.32, 6, 8));
      const tail = new THREE.Mesh(tailGeo, primaryMat);
      tail.rotation.x = -0.7;
      tail.position.set(0, 0.12, -0.12);
      Tail.add(tail);
      break;
    }

    case 'astronauta': {
      // Casco espacial abierto frontalmente + cúpula de cristal reflectante + mochila soporte vital
      const backShellGeo = trackGeo(
        new THREE.SphereGeometry(0.316, 16, 14, Math.PI * 0.85, Math.PI * 1.3, 0, Math.PI * 0.92)
      );
      const shellMat = trackMat(makeMat('#f8fafc', 0.24, 0.2));
      const backShell = new THREE.Mesh(backShellGeo, shellMat);
      backShell.position.set(0, 0.1, -0.01);

      const neckRingGeo = trackGeo(new THREE.TorusGeometry(0.245, 0.038, 8, 20));
      const neckRing = new THREE.Mesh(neckRingGeo, accentMat);
      neckRing.rotation.x = Math.PI / 2;
      neckRing.position.set(0, -0.11, 0);

      const visorMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color('#7dd3fc'),
          roughness: 0.06,
          metalness: 0.35,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
        })
      );
      const visorDomeGeo = trackGeo(new THREE.SphereGeometry(0.31, 16, 14));
      const visorDome = new THREE.Mesh(visorDomeGeo, visorMat);
      visorDome.position.set(0, 0.1, 0.01);
      Head.add(backShell, neckRing, visorDome);

      const packGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.38, 0.18));
      const pack = new THREE.Mesh(packGeo, shellMat);
      pack.position.set(0, 0.02, -0.06);
      const stripeGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.07, 0.19));
      const stripe = new THREE.Mesh(stripeGeo, accentMat);
      stripe.position.set(0, 0.06, -0.06);
      BackSocket.add(pack, stripe);
      break;
    }

    case 'pirata': {
      // Tricornio bucanero + garfio en mano derecha (-X) + barba
      const brimGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.36, 0.06, 3));
      const brim = new THREE.Mesh(brimGeo, secondaryMat);
      brim.position.set(0, 0.28, 0);
      brim.rotation.y = Math.PI / 3;
      const crownGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.24, 0.18, 12));
      const crown = new THREE.Mesh(crownGeo, primaryMat);
      crown.position.set(0, 0.36, 0);
      const skullGeo = trackGeo(new THREE.SphereGeometry(0.05, 8, 8));
      const skull = new THREE.Mesh(skullGeo, accentMat);
      skull.position.set(0, 0.35, 0.24);
      Head.add(brim, crown, skull);

      const hookMat = trackMat(makeMat('#cbd5e1', 0.2, 0.85));
      const hookGeo = trackGeo(new THREE.TorusGeometry(0.06, 0.018, 8, 14, Math.PI * 1.4));
      const hook = new THREE.Mesh(hookGeo, hookMat);
      hook.position.set(0, -0.07, 0.02);
      HandL.add(hook);
      break;
    }

    case 'dinosaurio': {
      // Cresta de placas dorsales desde la cabeza hasta la cola + cola gruesa
      const spikeGeo = trackGeo(new THREE.ConeGeometry(0.065, 0.16, 5));
      for (let i = 0; i < 3; i++) {
        const sp = new THREE.Mesh(spikeGeo, accentMat);
        sp.position.set(0, 0.31 - i * 0.07, -0.04 - i * 0.12);
        sp.rotation.x = -0.6 - i * 0.25;
        Head.add(sp);
      }
      for (let i = 0; i < 3; i++) {
        const sp = new THREE.Mesh(spikeGeo, accentMat);
        sp.position.set(0, 0.14 - i * 0.11, -0.04);
        sp.rotation.x = -Math.PI / 2;
        BackSocket.add(sp);
      }
      const tailGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.56, 8));
      const tail = new THREE.Mesh(tailGeo, primaryMat);
      tail.rotation.x = -Math.PI / 2 - 0.22;
      tail.position.set(0, 0.02, -0.22);
      Tail.add(tail);
      break;
    }

    case 'vikingo': {
      // Casco metálico con cuernos + barba trenzada + capa de piel
      const helmGeo = trackGeo(new THREE.SphereGeometry(0.26, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54));
      const steelMat = trackMat(makeMat('#94a3b8', 0.28, 0.72));
      const helm = new THREE.Mesh(helmGeo, steelMat);
      helm.position.set(0, 0.1, 0);
      const hornGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.26, 8));
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(hornGeo, whiteMat);
        horn.position.set(side * 0.27, 0.26, 0);
        horn.rotation.z = -side * 0.72;
        Head.add(horn);
      }
      const beardGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.24, 8));
      const beard = new THREE.Mesh(beardGeo, trackMat(makeMat('#b45309', 0.75, 0)));
      beard.rotation.x = Math.PI;
      beard.position.set(0, -0.08, 0.15);
      Head.add(helm, beard);

      const furGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.07, 8, 16));
      const fur = new THREE.Mesh(furGeo, secondaryMat);
      fur.rotation.x = Math.PI / 2;
      fur.position.set(0, 0.21, 0);
      Chest.add(fur);
      break;
    }

    case 'ninja': {
      // Capucha shinobi con ventana ocular limpia + máscara inferior + cinta roja + katana
      const topCowlGeo = trackGeo(
        new THREE.SphereGeometry(0.258, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.39)
      );
      const topCowl = new THREE.Mesh(topCowlGeo, primaryMat);
      topCowl.position.set(0, 0.105, 0);

      const backCowlGeo = trackGeo(
        new THREE.SphereGeometry(0.257, 14, 12, Math.PI * 0.82, Math.PI * 1.36, 0, Math.PI * 0.86)
      );
      const backCowl = new THREE.Mesh(backCowlGeo, primaryMat);
      backCowl.position.set(0, 0.1, 0);

      const lowerMaskGeo = trackGeo(new THREE.CylinderGeometry(0.254, 0.232, 0.155, 16));
      const lowerMask = new THREE.Mesh(lowerMaskGeo, primaryMat);
      lowerMask.position.set(0, -0.028, 0.008);

      const headbandGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 16));
      const headband = new THREE.Mesh(headbandGeo, accentMat);
      headband.position.set(0, 0.2, 0);

      const tailRibbonGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.22, 0.02));
      const rib = new THREE.Mesh(tailRibbonGeo, accentMat);
      rib.position.set(0.08, 0.12, -0.26);
      rib.rotation.x = 0.45;
      Head.add(topCowl, backCowl, lowerMask, headband, rib);

      const scabbardGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.024, 0.76, 8));
      const scabbard = new THREE.Mesh(scabbardGeo, darkMat);
      scabbard.rotation.z = 0.52;
      scabbard.position.set(0, 0.05, -0.03);
      const hiltGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.16, 8));
      const hilt = new THREE.Mesh(hiltGeo, accentMat);
      hilt.rotation.z = 0.52;
      hilt.position.set(-0.2, 0.35, -0.03);
      BackSocket.add(scabbard, hilt);
      break;
    }

    case 'bombero': {
      // Casco de bombero con ala trasera + visor + bombonas
      const helmGeo = trackGeo(new THREE.SphereGeometry(0.26, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55));
      const helm = new THREE.Mesh(helmGeo, primaryMat);
      helm.position.set(0, 0.12, 0);
      const brimGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 16));
      const brim = new THREE.Mesh(brimGeo, primaryMat);
      brim.position.set(0, 0.16, -0.03);
      const badgeGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.04));
      const badge = new THREE.Mesh(badgeGeo, secondaryMat);
      badge.position.set(0, 0.26, 0.23);
      Head.add(helm, brim, badge);

      const tankGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 10));
      const tL = new THREE.Mesh(tankGeo, accentMat);
      tL.position.set(-0.09, 0.02, -0.05);
      const tR = new THREE.Mesh(tankGeo, accentMat);
      tR.position.set(0.09, 0.02, -0.05);
      BackSocket.add(tL, tR);
      break;
    }

    case 'policia': {
      // Gorra policial con escudo dorado
      const capBaseGeo = trackGeo(new THREE.CylinderGeometry(0.27, 0.24, 0.13, 14));
      const capBase = new THREE.Mesh(capBaseGeo, primaryMat);
      capBase.position.set(0, 0.26, 0);
      const peakGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.03, 0.16));
      const peak = new THREE.Mesh(peakGeo, darkMat);
      peak.position.set(0, 0.19, 0.23);
      const starGeo = trackGeo(new THREE.OctahedronGeometry(0.048, 0));
      const star = new THREE.Mesh(starGeo, accentMat);
      star.position.set(0, 0.27, 0.26);
      Head.add(capBase, peak, star);
      break;
    }

    case 'superheroe': {
      // Antifaz estilizado tras ojos + pelo heroico + gran capa dorsal
      const maskGeo = trackGeo(new THREE.BoxGeometry(0.35, 0.08, 0.04));
      const mask = new THREE.Mesh(maskGeo, secondaryMat);
      mask.position.set(0, 0.095, 0.195);
      const hairGeo = trackGeo(new THREE.SphereGeometry(0.252, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.46));
      const hair = new THREE.Mesh(hairGeo, darkMat);
      hair.position.set(0, 0.11, -0.01);
      Head.add(mask, hair);

      const capeGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.72, 0.035));
      const cape = new THREE.Mesh(capeGeo, secondaryMat);
      cape.position.set(0, -0.18, -0.06);
      cape.rotation.x = 0.16;
      BackSocket.add(cape);
      break;
    }

    case 'explorador': {
      // Salacot safari + mochila de expedición
      const hatBrimGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 16));
      const hatBrim = new THREE.Mesh(hatBrimGeo, secondaryMat);
      hatBrim.position.set(0, 0.22, 0);
      const domeGeo = trackGeo(new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
      const dome = new THREE.Mesh(domeGeo, primaryMat);
      dome.position.set(0, 0.22, 0);
      Head.add(hatBrim, dome);

      const packGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.4, 0.18));
      const pack = new THREE.Mesh(packGeo, primaryMat);
      pack.position.set(0, 0, -0.05);
      const rollGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.4, 10));
      const roll = new THREE.Mesh(rollGeo, accentMat);
      roll.rotation.z = Math.PI / 2;
      roll.position.set(0, 0.22, -0.05);
      BackSocket.add(pack, roll);
      break;
    }

    case 'tiburon': {
      // Aleta dorsal grande en cabeza y espalda + cola caudal
      const finGeo = trackGeo(new THREE.ConeGeometry(0.09, 0.3, 4));
      const headFin = new THREE.Mesh(finGeo, primaryMat);
      headFin.scale.set(0.4, 1, 1.3);
      headFin.position.set(0, 0.36, -0.04);
      headFin.rotation.x = -0.35;
      Head.add(headFin);

      const backFin = new THREE.Mesh(finGeo, primaryMat);
      backFin.scale.set(0.45, 1.25, 1.4);
      backFin.position.set(0, 0.08, -0.06);
      backFin.rotation.x = -0.85;
      BackSocket.add(backFin);

      const tailGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.42, 4));
      const tail = new THREE.Mesh(tailGeo, primaryMat);
      tail.rotation.x = -Math.PI / 2;
      tail.position.set(0, 0.02, -0.18);
      Tail.add(tail);
      break;
    }

    case 'alien': {
      // Dos antenas luminosas + cráneo ovalado
      const glowMat = trackMat(makeMat('#22d3ee', 0.2, 0.2, null, '#22d3ee'));
      const stalkGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.02, 0.2, 8));
      const orbGeo = trackGeo(new THREE.SphereGeometry(0.045, 10, 8));
      for (const side of [-1, 1]) {
        const st = new THREE.Mesh(stalkGeo, primaryMat);
        st.position.set(side * 0.13, 0.33, 0);
        st.rotation.z = -side * 0.28;
        const orb = new THREE.Mesh(orbGeo, glowMat);
        orb.position.set(side * 0.16, 0.43, 0);
        Head.add(st, orb);
      }
      break;
    }

    case 'mago': {
      // Sombrero puntiagudo estrellado + barba larga + báculo luminoso
      const brimGeo = trackGeo(new THREE.CylinderGeometry(0.4, 0.4, 0.035, 18));
      const brim = new THREE.Mesh(brimGeo, primaryMat);
      brim.position.set(0, 0.23, 0);
      const coneGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.5, 14));
      const cone = new THREE.Mesh(coneGeo, primaryMat);
      cone.position.set(0, 0.46, -0.02);
      cone.rotation.x = -0.14;
      const bandGeo = trackGeo(new THREE.CylinderGeometry(0.245, 0.245, 0.055, 14));
      const band = new THREE.Mesh(bandGeo, accentMat);
      band.position.set(0, 0.26, 0);
      const beardGeo = trackGeo(new THREE.ConeGeometry(0.15, 0.28, 8));
      const beard = new THREE.Mesh(beardGeo, whiteMat);
      beard.rotation.x = Math.PI;
      beard.position.set(0, -0.09, 0.15);
      Head.add(brim, cone, band, beard);

      const staffGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.95, 8));
      const staff = new THREE.Mesh(staffGeo, trackMat(makeMat('#78350f', 0.6, 0.1)));
      staff.position.set(0.03, 0.12, 0.04);
      const gemGeo = trackGeo(new THREE.OctahedronGeometry(0.075, 0));
      const gemMat = trackMat(makeMat('#38bdf8', 0.1, 0.3, null, '#38bdf8'));
      const gem = new THREE.Mesh(gemGeo, gemMat);
      gem.position.set(0.03, 0.62, 0.04);
      HandR.add(staff, gem);
      break;
    }

    case 'caballero': {
      // Yelmo medieval con visera metálica + rejilla + penacho + capa real
      const steelMat = trackMat(makeMat('#cbd5e1', 0.24, 0.8));
      const helmGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.265, 0.34, 14));
      const helm = new THREE.Mesh(helmGeo, steelMat);
      helm.position.set(0, 0.12, 0);
      const slitGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.048, 0.08));
      const slit = new THREE.Mesh(slitGeo, darkMat);
      slit.position.set(0, 0.135, 0.24);
      const guardGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.24, 0.09));
      const guard = new THREE.Mesh(guardGeo, accentMat);
      guard.position.set(0, 0.11, 0.24);
      const ventGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.025, 0.06));
      const vent = new THREE.Mesh(ventGeo, darkMat);
      vent.position.set(0, 0.03, 0.248);
      const plumeGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.18, 0.32));
      const plume = new THREE.Mesh(plumeGeo, accentMat);
      plume.position.set(0, 0.34, -0.02);
      Head.add(helm, slit, guard, vent, plume);

      const capeGeo = trackGeo(new THREE.BoxGeometry(0.52, 0.68, 0.035));
      const cape = new THREE.Mesh(capeGeo, accentMat);
      cape.position.set(0, -0.18, -0.06);
      cape.rotation.x = 0.15;
      BackSocket.add(cape);
      break;
    }

    case 'piloto': {
      // Casco integral de carreras con visera oscura + franja deportiva
      const helmGeo = trackGeo(new THREE.SphereGeometry(0.295, 16, 14));
      const helm = new THREE.Mesh(helmGeo, primaryMat);
      helm.position.set(0, 0.1, 0);
      const visorGeo = trackGeo(new THREE.CylinderGeometry(0.302, 0.302, 0.13, 16, 1, false, -0.85, 1.7));
      const visorMat = trackMat(makeMat('#0f172a', 0.08, 0.88));
      const visor = new THREE.Mesh(visorGeo, visorMat);
      visor.position.set(0, 0.1, 0.01);
      const stripeGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.26, 0.56));
      const stripe = new THREE.Mesh(stripeGeo, secondaryMat);
      stripe.position.set(0, 0.28, -0.02);
      Head.add(helm, visor, stripe);
      break;
    }
  }
}

export function buildCharacterRig(
  loadout: CharacterLoadout,
  withContactShadow = true
): CharacterRig {
  const charId = resolveCharacterId(loadout.characterId);
  const spec = CHARACTER_SPECS_MAP[charId] ?? CHARACTER_SPECS_MAP['char_futbolista'];
  const colorItem = COSMETIC_MAP[loadout.colorId];
  const suitItem = loadout.suitId ? COSMETIC_MAP[loadout.suitId] : null;
  const hatItem = loadout.hatId ? COSMETIC_MAP[loadout.hatId] : null;
  const glassItem = loadout.glassesId ? COSMETIC_MAP[loadout.glassesId] : null;
  const packItem = loadout.backpackId ? COSMETIC_MAP[loadout.backpackId] : null;
  const celItem = COSMETIC_MAP[loadout.celebrationId];

  const useCustomColor = colorItem && colorItem.variantKey !== 'original';
  const primaryHex = suitItem?.primaryColor ?? (useCustomColor ? colorItem.primaryColor : spec.primary);
  const secondaryHex = suitItem?.secondaryColor ?? spec.secondary;
  const accentHex = spec.accent;
  const skinHex =
    spec.archetype === 'perro' ||
    spec.archetype === 'gato' ||
    spec.archetype === 'dinosaurio' ||
    spec.archetype === 'tiburon' ||
    spec.archetype === 'alien' ||
    spec.archetype === 'robot' ||
    spec.archetype === 'caballero'
      ? useCustomColor
        ? colorItem.primaryColor
        : spec.skin
      : spec.skin;

  const isMetallic =
    spec.archetype === 'robot' ||
    spec.archetype === 'caballero' ||
    loadout.colorId === 'col_oro' ||
    loadout.colorId === 'col_plata' ||
    loadout.colorId === 'col_platino';

  const disposables: Array<{ dispose: () => void }> = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const torsoTex = getCharacterTorsoTexture(
    suitItem ? suitItem.variantKey : spec.archetype,
    primaryHex,
    secondaryHex,
    accentHex
  );
  const pantsTex = getCharacterPantsTexture(spec.archetype, secondaryHex, accentHex);

  const primaryMat = trackMat(
    makeMat(primaryHex, isMetallic ? 0.24 : 0.48, isMetallic ? 0.72 : 0.08, torsoTex)
  );
  const plainPrimaryMat = trackMat(
    makeMat(primaryHex, isMetallic ? 0.24 : 0.48, isMetallic ? 0.72 : 0.08)
  );
  const secondaryMat = trackMat(makeMat(secondaryHex, 0.52, isMetallic ? 0.45 : 0.08, pantsTex));
  const plainSecondaryMat = trackMat(makeMat(secondaryHex, 0.52, isMetallic ? 0.45 : 0.08));
  const accentMat = trackMat(makeMat(accentHex, 0.3, 0.35));
  const skinMat = trackMat(makeMat(skinHex, isMetallic ? 0.3 : 0.52, isMetallic ? 0.55 : 0.03));
  const whiteMat = trackMat(makeMat('#ffffff', 0.24, 0.0));
  const darkMat = trackMat(makeMat('#0f172a', 0.3, 0.14));
  const shoeMat = trackMat(makeMat(spec.archetype === 'futbolista' ? '#0f172a' : secondaryHex, 0.45, 0.12));

  const root = new THREE.Group();
  const { bones, skeleton } = createHumanoidSkeleton();
  root.add(bones.Root);

  // 1. Cadera / Cintura (Hips)
  const pelvisGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.21, 0.18, 14));
  const pelvis = new THREE.Mesh(pelvisGeo, plainSecondaryMat);
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  bones.Hips.add(pelvis);

  const beltGeo = trackGeo(new THREE.CylinderGeometry(0.248, 0.248, 0.06, 16));
  const belt = new THREE.Mesh(beltGeo, darkMat);
  belt.position.y = 0.075;
  const buckleGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.07, 0.04));
  const buckle = new THREE.Mesh(buckleGeo, accentMat);
  buckle.position.set(0, 0.075, 0.24);
  bones.Hips.add(belt, buckle);

  // 2. Columna y Pecho esculpido (Spine & Chest)
  const waistGeo = trackGeo(new THREE.CylinderGeometry(0.235, 0.22, 0.2, 14));
  const waist = new THREE.Mesh(waistGeo, plainPrimaryMat);
  waist.position.y = 0.08;
  waist.castShadow = true;
  bones.Spine.add(waist);

  const chestGeo = trackGeo(new THREE.CylinderGeometry(0.275, 0.235, 0.3, 16));
  const chest = new THREE.Mesh(chestGeo, primaryMat);
  chest.position.y = 0.11;
  chest.castShadow = true;
  chest.receiveShadow = true;
  bones.Chest.add(chest);

  // Hombros redondeados
  const shL = new THREE.Mesh(SHARED_GEO.shoulderCap, plainPrimaryMat);
  shL.position.set(-0.27, 0.19, 0);
  const shR = new THREE.Mesh(SHARED_GEO.shoulderCap, plainPrimaryMat);
  shR.position.set(0.27, 0.19, 0);
  bones.Chest.add(shL, shR);

  // 3. Cuello y Cabeza anatómica
  const neck = new THREE.Mesh(SHARED_GEO.neck, skinMat);
  neck.position.y = 0.04;
  bones.Neck.add(neck);

  const headGeo = trackGeo(new THREE.SphereGeometry(0.25, 18, 16));
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.scale.set(1.02, 1.05, 0.98);
  headMesh.position.y = 0.1;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  bones.Head.add(headMesh);

  addFaceFeatures(
    bones.Head,
    spec.archetype,
    skinMat,
    darkMat,
    whiteMat,
    accentMat,
    spec.archetype === 'alien' ? '#0f172a' : '#2563eb',
    trackGeo,
    trackMat
  );

  // 4. Brazos articulados (UpperArm -> Forearm -> Hand)
  const sleeveMat = plainPrimaryMat;
  const armSkinMat =
    spec.archetype === 'astronauta' ||
    spec.archetype === 'piloto' ||
    spec.archetype === 'bombero' ||
    spec.archetype === 'ninja' ||
    spec.archetype === 'caballero'
      ? plainSecondaryMat
      : skinMat;

  const upperArmGeo = trackGeo(new THREE.CylinderGeometry(0.078, 0.068, 0.22, 10));
  const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.056, 0.19, 10));
  const handGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 8));

  for (const [upper, fore, hand] of [
    [bones.UpperArmL, bones.ForearmL, bones.HandL],
    [bones.UpperArmR, bones.ForearmR, bones.HandR],
  ] as const) {
    const uMesh = new THREE.Mesh(upperArmGeo, sleeveMat);
    uMesh.position.y = -0.11;
    uMesh.castShadow = true;
    const elbow = new THREE.Mesh(SHARED_GEO.jointSphere, sleeveMat);
    elbow.scale.setScalar(0.88);
    elbow.position.y = -0.22;
    upper.add(uMesh, elbow);

    const fMesh = new THREE.Mesh(forearmGeo, armSkinMat);
    fMesh.position.y = -0.095;
    fMesh.castShadow = true;
    fore.add(fMesh);

    const hMesh = new THREE.Mesh(handGeo, armSkinMat);
    hMesh.scale.set(0.95, 1.1, 0.85);
    hMesh.castShadow = true;
    hand.add(hMesh);
  }

  // 5. Piernas articuladas (Thigh -> Shin -> Foot)
  const thighGeo = trackGeo(new THREE.CylinderGeometry(0.102, 0.082, 0.25, 12));
  const shinGeo = trackGeo(new THREE.CylinderGeometry(0.078, 0.064, 0.23, 12));
  const shoeBodyGeo = trackGeo(new THREE.BoxGeometry(0.145, 0.08, 0.23));
  const soleGeo = trackGeo(new THREE.BoxGeometry(0.155, 0.032, 0.245));

  const shinMat =
    spec.archetype === 'futbolista' || spec.archetype === 'portero'
      ? plainPrimaryMat
      : plainSecondaryMat;

  for (const [thigh, shin, foot] of [
    [bones.ThighL, bones.ShinL, bones.FootL],
    [bones.ThighR, bones.ShinR, bones.FootR],
  ] as const) {
    const tMesh = new THREE.Mesh(thighGeo, secondaryMat);
    tMesh.position.y = -0.125;
    tMesh.castShadow = true;
    const knee = new THREE.Mesh(SHARED_GEO.jointSphere, shinMat);
    knee.position.y = -0.25;
    thigh.add(tMesh, knee);

    const sMesh = new THREE.Mesh(shinGeo, shinMat);
    sMesh.position.y = -0.115;
    sMesh.castShadow = true;
    shin.add(sMesh);

    const shoe = new THREE.Mesh(shoeBodyGeo, shoeMat);
    shoe.position.set(0, -0.015, 0.04);
    shoe.castShadow = true;
    const sole = new THREE.Mesh(soleGeo, whiteMat);
    sole.position.set(0, -0.044, 0.04);
    foot.add(shoe, sole);
  }

  // 6. Geometría exclusiva de cada uno de los 20 personajes
  addArchetypeCharacterDetails(
    spec.archetype,
    bones,
    plainPrimaryMat,
    plainSecondaryMat,
    accentMat,
    darkMat,
    whiteMat,
    skinMat,
    trackGeo,
    trackMat
  );

  // 7. Accesorios equipables de la tienda (montados sobre huesos del esqueleto)
  if (hatItem) {
    const hatMat = trackMat(makeMat(hatItem.primaryColor, 0.38, 0.2));
    const hatSecMat = trackMat(makeMat(hatItem.secondaryColor ?? '#ffffff', 0.35, 0.3));
    if (hatItem.variantKey === 'crown') {
      const crownGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.15, 0.14, 6));
      const crown = new THREE.Mesh(crownGeo, hatMat);
      crown.position.set(0, 0.39, 0);
      bones.Head.add(crown);
    } else if (hatItem.variantKey === 'halo') {
      const haloGeo = trackGeo(new THREE.TorusGeometry(0.22, 0.03, 8, 24));
      const halo = new THREE.Mesh(haloGeo, hatMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 0.48, 0);
      bones.Head.add(halo);
    } else if (hatItem.variantKey === 'cap') {
      const domeGeo = trackGeo(new THREE.SphereGeometry(0.26, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));
      const dome = new THREE.Mesh(domeGeo, hatMat);
      dome.position.set(0, 0.13, 0);
      const brimGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.03, 0.16));
      const brim = new THREE.Mesh(brimGeo, hatSecMat);
      brim.position.set(0, 0.2, 0.24);
      bones.Head.add(dome, brim);
    } else {
      const topGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.26, 0.16, 12));
      const top = new THREE.Mesh(topGeo, hatMat);
      top.position.set(0, 0.36, 0);
      bones.Head.add(top);
    }
  }

  if (glassItem) {
    const frameMat = trackMat(makeMat(glassItem.primaryColor, 0.25, 0.5));
    const lensMat = trackMat(makeMat(glassItem.secondaryColor ?? '#22d3ee', 0.12, 0.7));
    if (glassItem.variantKey === 'visor' || glassItem.variantKey === 'goggles') {
      const visorGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.1, 0.1));
      const visor = new THREE.Mesh(visorGeo, lensMat);
      visor.position.set(0, 0.09, 0.235);
      bones.Head.add(visor);
    } else {
      const lensGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12));
      const lL = new THREE.Mesh(lensGeo, frameMat);
      lL.rotation.x = Math.PI / 2;
      lL.position.set(-0.088, 0.09, 0.25);
      const lR = new THREE.Mesh(lensGeo, frameMat);
      lR.rotation.x = Math.PI / 2;
      lR.position.set(0.088, 0.09, 0.25);
      const bridgeGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.02, 0.025));
      const bridge = new THREE.Mesh(bridgeGeo, frameMat);
      bridge.position.set(0, 0.095, 0.25);
      bones.Head.add(lL, lR, bridge);
    }
  }

  if (packItem) {
    const pMat = trackMat(makeMat(packItem.primaryColor, 0.35, 0.3));
    const pSec = trackMat(makeMat(packItem.secondaryColor ?? '#ffffff', 0.3, 0.4));
    if (packItem.variantKey === 'wings') {
      const wingGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.26, 0.04));
      const wL = new THREE.Mesh(wingGeo, pMat);
      wL.position.set(-0.28, 0.06, -0.05);
      wL.rotation.set(0, 0.35, 0.25);
      const wR = new THREE.Mesh(wingGeo, pMat);
      wR.position.set(0.28, 0.06, -0.05);
      wR.rotation.set(0, -0.35, -0.25);
      bones.BackSocket.add(wL, wR);
    } else if (packItem.variantKey === 'cape') {
      const capeGeo = trackGeo(new THREE.BoxGeometry(0.5, 0.65, 0.035));
      const cape = new THREE.Mesh(capeGeo, pMat);
      cape.position.set(0, -0.18, -0.06);
      cape.rotation.x = 0.16;
      bones.BackSocket.add(cape);
    } else if (packItem.variantKey === 'jetpack') {
      const tankGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 10));
      const tL = new THREE.Mesh(tankGeo, pMat);
      tL.position.set(-0.1, 0, -0.04);
      const tR = new THREE.Mesh(tankGeo, pMat);
      tR.position.set(0.1, 0, -0.04);
      const nozGeo = trackGeo(new THREE.ConeGeometry(0.07, 0.1, 8));
      const nL = new THREE.Mesh(nozGeo, pSec);
      nL.position.set(-0.1, -0.21, -0.04);
      const nR = new THREE.Mesh(nozGeo, pSec);
      nR.position.set(0.1, -0.21, -0.04);
      bones.BackSocket.add(tL, tR, nL, nR);
    } else {
      const boxGeo = trackGeo(new THREE.BoxGeometry(0.34, 0.36, 0.16));
      const box = new THREE.Mesh(boxGeo, pMat);
      box.position.set(0, 0, -0.04);
      box.castShadow = true;
      bones.BackSocket.add(box);
    }
  }

  // 8. Sombra de contacto
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x050914,
      transparent: true,
      opacity: withContactShadow ? 0.38 : 0,
      depthWrite: false,
    })
  );
  const shadowDisc = new THREE.Mesh(SHARED_GEO.shadow, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.025;
  shadowDisc.visible = withContactShadow;
  root.add(shadowDisc);

  // 9. AnimationMixer real con los 12 estados + celebraciones
  const mixer = new THREE.AnimationMixer(bones.Root);
  const actions = new Map<string, THREE.AnimationAction>();
  const bank = getCharacterAnimationBank();
  for (const [key, clip] of Object.entries(bank)) {
    actions.set(key, mixer.clipAction(clip));
  }
  const initialAction = actions.get('idle')!;
  initialAction.play();

  return {
    root,
    bones,
    skeleton,
    mixer,
    actions,
    currentClipKey: 'idle',
    shadowDisc,
    celebrationStyle: celItem?.celebrationStyle ?? 'victory_jump',
    archetype: spec.archetype,
    dispose: () => {
      mixer.stopAllAction();
      for (const d of disposables) d.dispose();
    },
  };
}

export function animateCharacterRig(
  rig: CharacterRig,
  state: CharacterAnimState,
  _time: number,
  speedRatio: number,
  dt: number
): void {
  const nextKey = resolveClipKey(state, rig.celebrationStyle);
  if (nextKey !== rig.currentClipKey) {
    const prevAction = rig.actions.get(rig.currentClipKey);
    const nextAction = rig.actions.get(nextKey) ?? rig.actions.get('idle');
    if (nextAction) {
      nextAction.reset();
      nextAction.setEffectiveWeight(1);
      nextAction.play();
      if (prevAction && prevAction !== nextAction) {
        const fade = state === 'hit' || state === 'jump' || state === 'slide' ? 0.08 : 0.16;
        nextAction.crossFadeFrom(prevAction, fade, true);
      }
      rig.currentClipKey = nextKey;
    }
  }

  const activeAction = rig.actions.get(rig.currentClipKey);
  if (activeAction) {
    if (state === 'run') {
      activeAction.timeScale = THREE.MathUtils.clamp(0.75 + speedRatio * 0.55, 0.7, 1.45);
    } else if (state === 'walk') {
      activeAction.timeScale = THREE.MathUtils.clamp(0.7 + speedRatio * 0.6, 0.6, 1.2);
    } else {
      activeAction.timeScale = 1.0;
    }
  }

  rig.mixer.update(dt);
}
