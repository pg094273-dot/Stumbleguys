import * as THREE from 'three';
import { CelebrationStyle, CharacterLoadout } from '../types';
import { COSMETIC_MAP } from './characterCatalog';

export type CharacterAnimState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'slide'
  | 'stumble'
  | 'fall'
  | 'celebrate';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shadowDisc: THREE.Mesh;
  celebrationStyle: CelebrationStyle;
  dispose: () => void;
}

const SHARED_GEO = {
  torso: new THREE.CapsuleGeometry(0.36, 0.42, 8, 16),
  belly: new THREE.SphereGeometry(0.28, 14, 12),
  head: new THREE.SphereGeometry(0.33, 18, 16),
  eyeWhite: new THREE.SphereGeometry(0.068, 10, 10),
  eyePupil: new THREE.SphereGeometry(0.036, 8, 8),
  arm: new THREE.CapsuleGeometry(0.095, 0.28, 6, 10),
  hand: new THREE.SphereGeometry(0.105, 10, 8),
  leg: new THREE.CapsuleGeometry(0.11, 0.24, 6, 10),
  shoe: new THREE.BoxGeometry(0.22, 0.12, 0.30),
  shadow: new THREE.CircleGeometry(0.45, 20),
};

function makeMat(colorHex: string, roughness = 0.48, metalness = 0.08): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness,
    metalness,
  });
}

export function buildCharacterRig(
  loadout: CharacterLoadout,
  withContactShadow = true
): CharacterRig {
  const charItem = COSMETIC_MAP[loadout.characterId] ?? COSMETIC_MAP['char_bobo'];
  const colorItem = COSMETIC_MAP[loadout.colorId];
  const suitItem = loadout.suitId ? COSMETIC_MAP[loadout.suitId] : null;
  const hatItem = loadout.hatId ? COSMETIC_MAP[loadout.hatId] : null;
  const glassItem = loadout.glassesId ? COSMETIC_MAP[loadout.glassesId] : null;
  const packItem = loadout.backpackId ? COSMETIC_MAP[loadout.backpackId] : null;
  const celItem = COSMETIC_MAP[loadout.celebrationId];

  const baseColor = colorItem?.primaryColor ?? charItem.primaryColor;
  const suitPrimary = suitItem?.primaryColor ?? baseColor;
  const suitSecondary = suitItem?.secondaryColor ?? charItem.secondaryColor ?? '#ffffff';
  const accentColor = charItem.accentColor ?? '#fbbf24';

  const disposables: Array<{ dispose: () => void }> = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const isMetallicChar =
    charItem.variantKey === 'bean_robot' ||
    loadout.colorId === 'col_oro' ||
    loadout.colorId === 'col_plata' ||
    loadout.colorId === 'col_platino';

  const bodyMat = trackMat(
    makeMat(suitPrimary, isMetallicChar ? 0.25 : 0.46, isMetallicChar ? 0.65 : 0.08)
  );
  const skinMat = trackMat(makeMat(baseColor, 0.42, isMetallicChar ? 0.45 : 0.05));
  const secondaryMat = trackMat(makeMat(suitSecondary, 0.62, 0.05));
  const accentMat = trackMat(makeMat(accentColor, 0.28, 0.35));
  const whiteMat = trackMat(makeMat('#ffffff', 0.2, 0.0));
  const darkMat = trackMat(makeMat('#0f172a', 0.25, 0.15));
  const shoeMat = trackMat(makeMat(suitSecondary, 0.55, 0.1));

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.52;
  root.add(bodyPivot);

  // 1. Torso principal (escala segun variante de personaje)
  const torso = new THREE.Mesh(SHARED_GEO.torso, bodyMat);
  torso.position.y = 0.26;
  torso.castShadow = true;
  torso.receiveShadow = true;
  if (charItem.variantKey === 'bean_chunky') {
    torso.scale.set(1.18, 0.98, 1.15);
  } else if (charItem.variantKey === 'bean_aerodynamic') {
    torso.scale.set(0.92, 1.06, 0.92);
  } else if (charItem.variantKey === 'bean_square') {
    torso.scale.set(1.08, 1.0, 1.04);
  }
  bodyPivot.add(torso);

  // 2. Pechera / detalle de disfraz
  const belly = new THREE.Mesh(SHARED_GEO.belly, secondaryMat);
  belly.position.set(0, 0.22, 0.16);
  belly.scale.set(0.85, 0.95, 0.62);
  belly.castShadow = true;
  bodyPivot.add(belly);

  // Cinturon / franja deportiva si hay traje
  if (suitItem) {
    const beltGeo = trackGeo(new THREE.TorusGeometry(0.35, 0.045, 8, 20));
    const belt = new THREE.Mesh(beltGeo, accentMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.08;
    bodyPivot.add(belt);
  }

  // 3. Cabeza y rostro expresivo
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0.02);
  bodyPivot.add(headGroup);

  const head = new THREE.Mesh(SHARED_GEO.head, skinMat);
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);

  // Ojos
  const eyeLeft = new THREE.Mesh(SHARED_GEO.eyeWhite, whiteMat);
  eyeLeft.position.set(-0.11, 0.05, 0.28);
  const pupilLeft = new THREE.Mesh(SHARED_GEO.eyePupil, darkMat);
  pupilLeft.position.set(0, 0, 0.048);
  eyeLeft.add(pupilLeft);

  const eyeRight = new THREE.Mesh(SHARED_GEO.eyeWhite, whiteMat);
  eyeRight.position.set(0.11, 0.05, 0.28);
  const pupilRight = new THREE.Mesh(SHARED_GEO.eyePupil, darkMat);
  pupilRight.position.set(0, 0, 0.048);
  eyeRight.add(pupilRight);

  headGroup.add(eyeLeft, eyeRight);

  // Rasgos propios de la apariencia base
  if (charItem.variantKey === 'bean_horns') {
    const hornGeo = trackGeo(new THREE.ConeGeometry(0.065, 0.2, 8));
    const hL = new THREE.Mesh(hornGeo, accentMat);
    hL.position.set(-0.22, 0.26, 0);
    hL.rotation.z = 0.45;
    const hR = new THREE.Mesh(hornGeo, accentMat);
    hR.position.set(0.22, 0.26, 0);
    hR.rotation.z = -0.45;
    headGroup.add(hL, hR);
  } else if (charItem.variantKey === 'bean_ears') {
    const earGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.22, 6));
    const eL = new THREE.Mesh(earGeo, skinMat);
    eL.position.set(-0.2, 0.28, 0);
    eL.rotation.z = 0.25;
    const eR = new THREE.Mesh(earGeo, skinMat);
    eR.position.set(0.2, 0.28, 0);
    eR.rotation.z = -0.25;
    headGroup.add(eL, eR);
  } else if (charItem.variantKey === 'bean_antennae') {
    const stemGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 6));
    const tipGeo = trackGeo(new THREE.SphereGeometry(0.055, 8, 8));
    const stem = new THREE.Mesh(stemGeo, secondaryMat);
    stem.position.set(0, 0.36, 0);
    const tip = new THREE.Mesh(tipGeo, accentMat);
    tip.position.set(0, 0.48, 0);
    headGroup.add(stem, tip);
  } else if (charItem.variantKey === 'bean_visor' || charItem.variantKey === 'bean_robot') {
    const bandGeo = trackGeo(new THREE.BoxGeometry(0.52, 0.12, 0.2));
    const band = new THREE.Mesh(bandGeo, accentMat);
    band.position.set(0, 0.06, 0.24);
    headGroup.add(band);
  }

  // 4. Sombreros y cascos equipables
  if (hatItem) {
    const hatMat = trackMat(makeMat(hatItem.primaryColor, 0.38, 0.2));
    const hatSecMat = trackMat(makeMat(hatItem.secondaryColor ?? '#ffffff', 0.35, 0.3));
    if (hatItem.variantKey === 'crown') {
      const crownGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.18, 0.16, 6));
      const crown = new THREE.Mesh(crownGeo, hatMat);
      crown.position.set(0, 0.35, 0);
      headGroup.add(crown);
    } else if (hatItem.variantKey === 'halo') {
      const haloGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.035, 8, 24));
      const halo = new THREE.Mesh(haloGeo, hatMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 0.46, 0);
      headGroup.add(halo);
    } else if (hatItem.variantKey === 'cap') {
      const domeGeo = trackGeo(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55));
      const dome = new THREE.Mesh(domeGeo, hatMat);
      dome.position.set(0, 0.04, 0);
      const brimGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.04, 0.24));
      const brim = new THREE.Mesh(brimGeo, hatSecMat);
      brim.position.set(0, 0.14, 0.34);
      headGroup.add(dome, brim);
    } else if (hatItem.variantKey === 'viking' || hatItem.variantKey === 'samurai') {
      const helmGeo = trackGeo(new THREE.SphereGeometry(0.35, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58));
      const helm = new THREE.Mesh(helmGeo, hatMat);
      helm.position.set(0, 0.03, 0);
      const wingGeo = trackGeo(new THREE.ConeGeometry(0.06, 0.22, 6));
      const wL = new THREE.Mesh(wingGeo, hatSecMat);
      wL.position.set(-0.34, 0.22, 0);
      wL.rotation.z = 0.85;
      const wR = new THREE.Mesh(wingGeo, hatSecMat);
      wR.position.set(0.34, 0.22, 0);
      wR.rotation.z = -0.85;
      headGroup.add(helm, wL, wR);
    } else if (hatItem.variantKey === 'astro_helmet') {
      const glassDomeGeo = trackGeo(new THREE.SphereGeometry(0.41, 14, 12));
      const glassMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: hatSecMat.color,
          roughness: 0.1,
          metalness: 0.2,
          transparent: true,
          opacity: 0.38,
        })
      );
      const dome = new THREE.Mesh(glassDomeGeo, glassMat);
      headGroup.add(dome);
    } else {
      const capGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.33, 0.2, 12));
      const cap = new THREE.Mesh(capGeo, hatMat);
      cap.position.set(0, 0.28, 0);
      headGroup.add(cap);
    }
  }

  // 5. Gafas equipables
  if (glassItem) {
    const frameMat = trackMat(makeMat(glassItem.primaryColor, 0.25, 0.5));
    const lensMat = trackMat(makeMat(glassItem.secondaryColor ?? '#22d3ee', 0.12, 0.7));
    if (glassItem.variantKey === 'visor' || glassItem.variantKey === 'goggles') {
      const visorGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.14, 0.14));
      const visor = new THREE.Mesh(visorGeo, lensMat);
      visor.position.set(0, 0.05, 0.29);
      headGroup.add(visor);
    } else {
      const lensGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 12));
      const lL = new THREE.Mesh(lensGeo, frameMat);
      lL.rotation.x = Math.PI / 2;
      lL.position.set(-0.11, 0.05, 0.33);
      const lR = new THREE.Mesh(lensGeo, frameMat);
      lR.rotation.x = Math.PI / 2;
      lR.position.set(0.11, 0.05, 0.33);
      const bridgeGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.025, 0.03));
      const bridge = new THREE.Mesh(bridgeGeo, frameMat);
      bridge.position.set(0, 0.06, 0.33);
      headGroup.add(lL, lR, bridge);
    }
  }

  // 6. Mochilas / alas / capas equipables
  if (packItem) {
    const pMat = trackMat(makeMat(packItem.primaryColor, 0.35, 0.3));
    const pSec = trackMat(makeMat(packItem.secondaryColor ?? '#ffffff', 0.3, 0.4));
    if (packItem.variantKey === 'wings') {
      const wingGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.32, 0.05));
      const wL = new THREE.Mesh(wingGeo, pMat);
      wL.position.set(-0.34, 0.32, -0.34);
      wL.rotation.y = 0.35;
      wL.rotation.z = 0.25;
      const wR = new THREE.Mesh(wingGeo, pMat);
      wR.position.set(0.34, 0.32, -0.34);
      wR.rotation.y = -0.35;
      wR.rotation.z = -0.25;
      bodyPivot.add(wL, wR);
    } else if (packItem.variantKey === 'cape') {
      const capeGeo = trackGeo(new THREE.BoxGeometry(0.52, 0.68, 0.04));
      const cape = new THREE.Mesh(capeGeo, pMat);
      cape.position.set(0, 0.18, -0.36);
      cape.rotation.x = 0.18;
      bodyPivot.add(cape);
    } else if (packItem.variantKey === 'jetpack') {
      const tankGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.42, 10));
      const tL = new THREE.Mesh(tankGeo, pMat);
      tL.position.set(-0.14, 0.25, -0.35);
      const tR = new THREE.Mesh(tankGeo, pMat);
      tR.position.set(0.14, 0.25, -0.35);
      const nozzleGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.12, 8));
      const nL = new THREE.Mesh(nozzleGeo, pSec);
      nL.position.set(-0.14, 0.0, -0.35);
      const nR = new THREE.Mesh(nozzleGeo, pSec);
      nR.position.set(0.14, 0.0, -0.35);
      bodyPivot.add(tL, tR, nL, nR);
    } else {
      const boxGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.44, 0.22));
      const box = new THREE.Mesh(boxGeo, pMat);
      box.position.set(0, 0.24, -0.34);
      box.castShadow = true;
      bodyPivot.add(box);
    }
  }

  // 7. Brazos articulados
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.42, 0.42, 0);
  const leftArmMesh = new THREE.Mesh(SHARED_GEO.arm, bodyMat);
  leftArmMesh.position.y = -0.18;
  leftArmMesh.castShadow = true;
  const leftHand = new THREE.Mesh(SHARED_GEO.hand, skinMat);
  leftHand.position.y = -0.36;
  leftArm.add(leftArmMesh, leftHand);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.42, 0.42, 0);
  const rightArmMesh = new THREE.Mesh(SHARED_GEO.arm, bodyMat);
  rightArmMesh.position.y = -0.18;
  rightArmMesh.castShadow = true;
  const rightHand = new THREE.Mesh(SHARED_GEO.hand, skinMat);
  rightHand.position.y = -0.36;
  rightArm.add(rightArmMesh, rightHand);
  bodyPivot.add(rightArm);

  // 8. Piernas y zapatillas articuladas
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.17, -0.04, 0);
  const leftLegMesh = new THREE.Mesh(SHARED_GEO.leg, bodyMat);
  leftLegMesh.position.y = -0.18;
  leftLegMesh.castShadow = true;
  const leftShoe = new THREE.Mesh(SHARED_GEO.shoe, shoeMat);
  leftShoe.position.set(0, -0.38, 0.05);
  leftShoe.castShadow = true;
  leftLeg.add(leftLegMesh, leftShoe);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.17, -0.04, 0);
  const rightLegMesh = new THREE.Mesh(SHARED_GEO.leg, bodyMat);
  rightLegMesh.position.y = -0.18;
  rightLegMesh.castShadow = true;
  const rightShoe = new THREE.Mesh(SHARED_GEO.shoe, shoeMat);
  rightShoe.position.set(0, -0.38, 0.05);
  rightShoe.castShadow = true;
  rightLeg.add(rightLegMesh, rightShoe);
  bodyPivot.add(rightLeg);

  // 9. Sombra de contacto en el suelo
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x050914,
      transparent: true,
      opacity: withContactShadow ? 0.36 : 0,
      depthWrite: false,
    })
  );
  const shadowDisc = new THREE.Mesh(SHARED_GEO.shadow, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  shadowDisc.visible = withContactShadow;
  root.add(shadowDisc);

  return {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    shadowDisc,
    celebrationStyle: celItem?.celebrationStyle ?? 'victory_jump',
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export function animateCharacterRig(
  rig: CharacterRig,
  state: CharacterAnimState,
  time: number,
  speedRatio: number,
  dt: number
): void {
  const damp = 1 - Math.exp(-14 * dt);

  let targetBodyY = 0.52;
  let targetBodyRx = 0;
  let targetBodyRy = 0;
  let targetBodyRz = 0;
  let targetHeadRx = 0;
  let targetLArmRx = 0;
  let targetLArmRz = 0.14;
  let targetRArmRx = 0;
  let targetRArmRz = -0.14;
  let targetLLegRx = 0;
  let targetRLegRx = 0;

  if (state === 'idle') {
    targetBodyY = 0.52 + Math.sin(time * 2.6) * 0.025;
    targetLArmRz = 0.16 + Math.sin(time * 2.6) * 0.04;
    targetRArmRz = -0.16 - Math.sin(time * 2.6) * 0.04;
    targetHeadRx = Math.sin(time * 1.5) * 0.04;
  } else if (state === 'run') {
    const freq = 10 + speedRatio * 6;
    const swing = 0.65 + speedRatio * 0.45;
    const s = Math.sin(time * freq);
    targetBodyY = 0.52 + Math.abs(Math.cos(time * freq)) * 0.08;
    targetBodyRx = 0.14 + speedRatio * 0.12;
    targetLLegRx = s * swing;
    targetRLegRx = -s * swing;
    targetLArmRx = -s * swing * 0.9;
    targetRArmRx = s * swing * 0.9;
    targetLArmRz = 0.25;
    targetRArmRz = -0.25;
  } else if (state === 'jump') {
    targetBodyY = 0.56;
    targetBodyRx = -0.08;
    targetLArmRx = -2.1;
    targetRArmRx = -2.1;
    targetLArmRz = 0.4;
    targetRArmRz = -0.4;
    targetLLegRx = 0.45;
    targetRLegRx = -0.35;
  } else if (state === 'slide') {
    targetBodyY = 0.36;
    targetBodyRx = 1.15;
    targetHeadRx = -0.55;
    targetLArmRx = -0.9;
    targetRArmRx = -0.9;
    targetLArmRz = 0.5;
    targetRArmRz = -0.5;
    targetLLegRx = 0.2;
    targetRLegRx = 0.2;
  } else if (state === 'stumble' || state === 'fall') {
    targetBodyY = 0.44;
    targetBodyRx = Math.sin(time * 18) * 0.35 + 0.55;
    targetBodyRz = Math.cos(time * 16) * 0.38;
    targetLArmRx = Math.sin(time * 20) * 1.4;
    targetRArmRx = -Math.sin(time * 20) * 1.4;
    targetLArmRz = 0.9;
    targetRArmRz = -0.9;
    targetLLegRx = -0.4;
    targetRLegRx = 0.5;
  } else if (state === 'celebrate') {
    switch (rig.celebrationStyle) {
      case 'spin_dance':
        targetBodyY = 0.56 + Math.abs(Math.sin(time * 6)) * 0.18;
        targetBodyRy = (time * 5.2) % (Math.PI * 2);
        targetLArmRx = -2.3;
        targetRArmRx = -2.3;
        targetLArmRz = 0.55;
        targetRArmRz = -0.55;
        break;
      case 'backflip':
        targetBodyY = 0.72 + Math.abs(Math.sin(time * 3.5)) * 0.55;
        targetBodyRx = -(time * 4.5) % (Math.PI * 2);
        targetLArmRx = -1.6;
        targetRArmRx = -1.6;
        break;
      case 'robot_groove':
        targetBodyY = 0.52 + Math.abs(Math.sin(time * 8)) * 0.04;
        targetBodyRz = Math.sin(time * 4) * 0.14;
        targetLArmRx = Math.round(Math.sin(time * 6)) * 1.2;
        targetRArmRx = -Math.round(Math.sin(time * 6)) * 1.2;
        targetHeadRx = Math.round(Math.cos(time * 6)) * 0.2;
        break;
      case 'super_hero':
        targetBodyY = 0.62 + Math.sin(time * 3) * 0.06;
        targetBodyRx = -0.1;
        targetLArmRx = -2.5;
        targetRArmRx = 0.3;
        targetLArmRz = 0.2;
        targetRArmRz = -0.4;
        break;
      case 'crown_bow':
        targetBodyY = 0.52;
        targetBodyRx = Math.max(0, Math.sin(time * 2.5)) * 0.55;
        targetLArmRx = -0.5;
        targetRArmRx = -1.8;
        break;
      case 'victory_jump':
      default:
        targetBodyY = 0.54 + Math.abs(Math.sin(time * 5.5)) * 0.35;
        targetLArmRx = -2.4 + Math.sin(time * 11) * 0.3;
        targetRArmRx = -2.4 - Math.sin(time * 11) * 0.3;
        targetLArmRz = 0.45;
        targetRArmRz = -0.45;
        targetLLegRx = Math.sin(time * 5.5) * 0.3;
        targetRLegRx = -Math.sin(time * 5.5) * 0.3;
        break;
    }
  }

  rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, targetBodyY, damp);
  rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, targetBodyRx, damp);
  if (state === 'celebrate' && rig.celebrationStyle === 'spin_dance') {
    rig.bodyPivot.rotation.y = targetBodyRy;
  } else {
    rig.bodyPivot.rotation.y = THREE.MathUtils.lerp(rig.bodyPivot.rotation.y, targetBodyRy, damp);
  }
  rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, targetBodyRz, damp);
  rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, targetHeadRx, damp);

  rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, targetLArmRx, damp);
  rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, targetLArmRz, damp);
  rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, targetRArmRx, damp);
  rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, targetRArmRz, damp);

  rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, targetLLegRx, damp);
  rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, targetRLegRx, damp);
}
