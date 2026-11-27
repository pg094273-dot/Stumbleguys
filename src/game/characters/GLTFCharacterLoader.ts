import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getCharacterAnimationBank } from './AnimationLibrary';

const BONE_ALIASES: Record<string, string> = {
  root: 'Root',
  armature: 'Root',
  hips: 'Hips',
  pelvis: 'Hips',
  mixamorig_hips: 'Hips',
  spine: 'Spine',
  mixamorig_spine: 'Spine',
  chest: 'Chest',
  spine1: 'Chest',
  spine2: 'Chest',
  mixamorig_spine2: 'Chest',
  neck: 'Neck',
  mixamorig_neck: 'Neck',
  head: 'Head',
  mixamorig_head: 'Head',
  upperarml: 'UpperArmL',
  upper_arm_l: 'UpperArmL',
  leftarm: 'UpperArmL',
  mixamorig_leftarm: 'UpperArmL',
  forearml: 'ForearmL',
  forearm_l: 'ForearmL',
  leftforearm: 'ForearmL',
  mixamorig_leftforearm: 'ForearmL',
  handl: 'HandL',
  hand_l: 'HandL',
  lefthand: 'HandL',
  mixamorig_lefthand: 'HandL',
  upperarmr: 'UpperArmR',
  upper_arm_r: 'UpperArmR',
  rightarm: 'UpperArmR',
  mixamorig_rightarm: 'UpperArmR',
  forearmr: 'ForearmR',
  forearm_r: 'ForearmR',
  rightforearm: 'ForearmR',
  mixamorig_rightforearm: 'ForearmR',
  handr: 'HandR',
  hand_r: 'HandR',
  righthand: 'HandR',
  mixamorig_righthand: 'HandR',
  thighl: 'ThighL',
  thigh_l: 'ThighL',
  leftupleg: 'ThighL',
  mixamorig_leftupleg: 'ThighL',
  shinl: 'ShinL',
  shin_l: 'ShinL',
  leftleg: 'ShinL',
  mixamorig_leftleg: 'ShinL',
  footl: 'FootL',
  foot_l: 'FootL',
  leftfoot: 'FootL',
  mixamorig_leftfoot: 'FootL',
  thighr: 'ThighR',
  thigh_r: 'ThighR',
  rightupleg: 'ThighR',
  mixamorig_rightupleg: 'ThighR',
  shinr: 'ShinR',
  shin_r: 'ShinR',
  rightleg: 'ShinR',
  mixamorig_rightleg: 'ShinR',
  footr: 'FootR',
  foot_r: 'FootR',
  rightfoot: 'FootR',
  mixamorig_rightfoot: 'FootR',
};

export interface LoadedGLTFCharacter {
  scene: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Map<string, THREE.AnimationAction>;
  dispose: () => void;
}

const loader = new GLTFLoader();

function normalizeBoneHierarchy(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Bone).isBone) {
      const normalized = obj.name.toLowerCase().replace(/[^a-z0-9_]/g, '');
      const canonical = BONE_ALIASES[normalized];
      if (canonical) {
        obj.name = canonical;
      }
    }
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
}

function buildMixerForGLTF(gltf: GLTF, targetHeight = 1.48): LoadedGLTFCharacter {
  const root = gltf.scene;
  normalizeBoneHierarchy(root);

  // Ajustar escala uniforme para igualar la altura del juego
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  if (size.y > 0.05) {
    const scale = targetHeight / size.y;
    root.scale.setScalar(scale);
  }
  box.setFromObject(root);
  root.position.y -= box.min.y;

  const mixer = new THREE.AnimationMixer(root);
  const actions = new Map<string, THREE.AnimationAction>();

  // Registrar clips embebidos del archivo GLB si existen
  for (const clip of gltf.animations) {
    const key = clip.name.toLowerCase();
    actions.set(key, mixer.clipAction(clip));
  }

  // Completar estados faltantes con los AnimationClips compartidos del motor
  const bank = getCharacterAnimationBank();
  for (const [key, clip] of Object.entries(bank)) {
    if (!actions.has(key)) {
      actions.set(key, mixer.clipAction(clip));
    }
  }

  const dispose = () => {
    mixer.stopAllAction();
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) m?.dispose();
      }
    });
  };

  return { scene: root, mixer, actions, dispose };
}

/**
 * Carga un personaje humanoide en formato GLB/GLTF desde recursos locales offline o ArrayBuffer.
 */
export async function loadOfflineGLTFCharacter(
  source: string | ArrayBuffer
): Promise<LoadedGLTFCharacter> {
  if (typeof source === 'string') {
    const gltf = await loader.loadAsync(source);
    return buildMixerForGLTF(gltf);
  }
  const gltf = await new Promise<GLTF>((resolve, reject) => {
    loader.parse(source, '', resolve, reject);
  });
  return buildMixerForGLTF(gltf);
}
