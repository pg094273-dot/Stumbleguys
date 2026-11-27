import * as THREE from 'three';
import { CelebrationStyle, CharacterAnimState } from '../types';
import { BONE_REST_HIPS_Y } from './SkeletonRig';

const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();

function qTrack(
  boneName: string,
  times: number[],
  eulersXYZ: Array<[number, number, number]>
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  for (const [rx, ry, rz] of eulersXYZ) {
    _euler.set(rx, ry, rz, 'XYZ');
    _quat.setFromEuler(_euler);
    values.push(_quat.x, _quat.y, _quat.z, _quat.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values);
}

function vTrack(
  boneName: string,
  times: number[],
  positions: Array<[number, number, number]>
): THREE.VectorKeyframeTrack {
  const values: number[] = [];
  for (const [x, y, z] of positions) {
    values.push(x, y, z);
  }
  return new THREE.VectorKeyframeTrack(`${boneName}.position`, times, values);
}

function sampleCyclic(
  steps: number,
  duration: number,
  fn: (phase: number) => [number, number, number]
): { times: number[]; poses: Array<[number, number, number]> } {
  const times: number[] = [];
  const poses: Array<[number, number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * duration;
    const phase = (i / steps) * Math.PI * 2;
    times.push(t);
    poses.push(fn(phase));
  }
  return { times, poses };
}

function buildIdleClip(): THREE.AnimationClip {
  const d = 2.0;
  const s = 8;
  const tracks: THREE.KeyframeTrack[] = [];

  const hipsPos = sampleCyclic(s, d, (p) => [0, BONE_REST_HIPS_Y + Math.sin(p) * 0.015, 0]);
  tracks.push(vTrack('Hips', hipsPos.times, hipsPos.poses));

  const chest = sampleCyclic(s, d, (p) => [Math.sin(p) * 0.04, Math.sin(p * 0.5) * 0.04, 0]);
  tracks.push(qTrack('Chest', chest.times, chest.poses));

  const head = sampleCyclic(s, d, (p) => [Math.sin(p - 0.5) * 0.05, Math.sin(p * 0.5) * 0.1, 0]);
  tracks.push(qTrack('Head', head.times, head.poses));

  const armL = sampleCyclic(s, d, (p) => [Math.sin(p) * 0.06, 0, -0.18 - Math.sin(p) * 0.03]);
  const armR = sampleCyclic(s, d, (p) => [-Math.sin(p) * 0.06, 0, 0.18 + Math.sin(p) * 0.03]);
  tracks.push(qTrack('UpperArmL', armL.times, armL.poses));
  tracks.push(qTrack('UpperArmR', armR.times, armR.poses));
  tracks.push(qTrack('ForearmL', [0, d], [[-0.22, 0, 0], [-0.22, 0, 0]]));
  tracks.push(qTrack('ForearmR', [0, d], [[-0.22, 0, 0], [-0.22, 0, 0]]));

  const tail = sampleCyclic(s, d, (p) => [0.25, Math.sin(p * 2) * 0.35, 0]);
  tracks.push(qTrack('Tail', tail.times, tail.poses));

  return new THREE.AnimationClip('idle', d, tracks);
}

function buildWalkClip(): THREE.AnimationClip {
  const d = 0.85;
  const s = 12;
  const tracks: THREE.KeyframeTrack[] = [];

  const hipsPos = sampleCyclic(s, d, (p) => [0, BONE_REST_HIPS_Y + Math.abs(Math.sin(p)) * 0.03, 0]);
  tracks.push(vTrack('Hips', hipsPos.times, hipsPos.poses));

  const hipsRot = sampleCyclic(s, d, (p) => [0.06, Math.sin(p) * 0.08, Math.cos(p) * 0.04]);
  tracks.push(qTrack('Hips', hipsRot.times, hipsRot.poses));

  const chest = sampleCyclic(s, d, (p) => [0.08, -Math.sin(p) * 0.1, 0]);
  tracks.push(qTrack('Chest', chest.times, chest.poses));

  // Piernas en contrafase (-X adelante, +X atrás; rodilla +X)
  const thighL = sampleCyclic(s, d, (p) => [-Math.sin(p) * 0.52, 0, 0]);
  const thighR = sampleCyclic(s, d, (p) => [Math.sin(p) * 0.52, 0, 0]);
  const shinL = sampleCyclic(s, d, (p) => [Math.max(0.06, Math.cos(p) * 0.58 + 0.25), 0, 0]);
  const shinR = sampleCyclic(s, d, (p) => [Math.max(0.06, -Math.cos(p) * 0.58 + 0.25), 0, 0]);
  const footL = sampleCyclic(s, d, (p) => [Math.sin(p) * 0.2, 0, 0]);
  const footR = sampleCyclic(s, d, (p) => [-Math.sin(p) * 0.2, 0, 0]);

  tracks.push(
    qTrack('ThighL', thighL.times, thighL.poses),
    qTrack('ThighR', thighR.times, thighR.poses),
    qTrack('ShinL', shinL.times, shinL.poses),
    qTrack('ShinR', shinR.times, shinR.poses),
    qTrack('FootL', footL.times, footL.poses),
    qTrack('FootR', footR.times, footR.poses)
  );

  // Brazos opuestos a piernas (codo -X flexión natural)
  const armL = sampleCyclic(s, d, (p) => [Math.sin(p) * 0.48, 0, -0.2]);
  const armR = sampleCyclic(s, d, (p) => [-Math.sin(p) * 0.48, 0, 0.2]);
  const foreL = sampleCyclic(s, d, (p) => [-0.35 - Math.max(0, -Math.sin(p)) * 0.35, 0, 0]);
  const foreR = sampleCyclic(s, d, (p) => [-0.35 - Math.max(0, Math.sin(p)) * 0.35, 0, 0]);
  const tail = sampleCyclic(s, d, (p) => [0.22, Math.sin(p * 2) * 0.42, 0]);

  tracks.push(
    qTrack('UpperArmL', armL.times, armL.poses),
    qTrack('UpperArmR', armR.times, armR.poses),
    qTrack('ForearmL', foreL.times, foreL.poses),
    qTrack('ForearmR', foreR.times, foreR.poses),
    qTrack('Tail', tail.times, tail.poses)
  );

  return new THREE.AnimationClip('walk', d, tracks);
}

function buildRunClip(): THREE.AnimationClip {
  const d = 0.56;
  const s = 12;
  const tracks: THREE.KeyframeTrack[] = [];

  const hipsPos = sampleCyclic(s, d, (p) => [0, BONE_REST_HIPS_Y + Math.abs(Math.sin(p)) * 0.065, 0]);
  tracks.push(vTrack('Hips', hipsPos.times, hipsPos.poses));

  const hipsRot = sampleCyclic(s, d, (p) => [0.16, Math.sin(p) * 0.14, Math.cos(p) * 0.05]);
  tracks.push(qTrack('Hips', hipsRot.times, hipsRot.poses));

  const chest = sampleCyclic(s, d, (p) => [0.18, -Math.sin(p) * 0.18, 0]);
  tracks.push(qTrack('Chest', chest.times, chest.poses));
  tracks.push(qTrack('Head', [0, d], [[-0.18, 0, 0], [-0.18, 0, 0]]));

  const thighL = sampleCyclic(s, d, (p) => [-Math.sin(p) * 0.92, 0, 0]);
  const thighR = sampleCyclic(s, d, (p) => [Math.sin(p) * 0.92, 0, 0]);
  const shinL = sampleCyclic(s, d, (p) => [Math.max(0.08, Math.cos(p) * 0.85 + 0.45), 0, 0]);
  const shinR = sampleCyclic(s, d, (p) => [Math.max(0.08, -Math.cos(p) * 0.85 + 0.45), 0, 0]);
  const footL = sampleCyclic(s, d, (p) => [Math.sin(p) * 0.35, 0, 0]);
  const footR = sampleCyclic(s, d, (p) => [-Math.sin(p) * 0.35, 0, 0]);

  tracks.push(
    qTrack('ThighL', thighL.times, thighL.poses),
    qTrack('ThighR', thighR.times, thighR.poses),
    qTrack('ShinL', shinL.times, shinL.poses),
    qTrack('ShinR', shinR.times, shinR.poses),
    qTrack('FootL', footL.times, footL.poses),
    qTrack('FootR', footR.times, footR.poses)
  );

  const armL = sampleCyclic(s, d, (p) => [Math.sin(p) * 0.92, 0, -0.26]);
  const armR = sampleCyclic(s, d, (p) => [-Math.sin(p) * 0.92, 0, 0.26]);
  const foreL = sampleCyclic(s, d, (p) => [-0.85 - Math.max(0, -Math.sin(p)) * 0.45, 0, 0]);
  const foreR = sampleCyclic(s, d, (p) => [-0.85 - Math.max(0, Math.sin(p)) * 0.45, 0, 0]);
  const tail = sampleCyclic(s, d, (p) => [0.35, Math.sin(p * 2) * 0.5, 0]);

  tracks.push(
    qTrack('UpperArmL', armL.times, armL.poses),
    qTrack('UpperArmR', armR.times, armR.poses),
    qTrack('ForearmL', foreL.times, foreL.poses),
    qTrack('ForearmR', foreR.times, foreR.poses),
    qTrack('Tail', tail.times, tail.poses)
  );

  return new THREE.AnimationClip('run', d, tracks);
}

function buildJumpClip(): THREE.AnimationClip {
  const d = 0.6;
  const tracks: THREE.KeyframeTrack[] = [
    vTrack('Hips', [0, 0.3, d], [
      [0, BONE_REST_HIPS_Y + 0.04, 0],
      [0, BONE_REST_HIPS_Y + 0.08, 0],
      [0, BONE_REST_HIPS_Y + 0.04, 0],
    ]),
    qTrack('Hips', [0, 0.3, d], [
      [-0.08, 0, 0],
      [-0.12, 0, 0],
      [-0.08, 0, 0],
    ]),
    qTrack('Chest', [0, 0.3, d], [
      [-0.1, 0, 0],
      [-0.14, 0, 0],
      [-0.1, 0, 0],
    ]),
    qTrack('UpperArmL', [0, 0.3, d], [
      [-2.15, 0, -0.45],
      [-2.3, 0, -0.52],
      [-2.15, 0, -0.45],
    ]),
    qTrack('UpperArmR', [0, 0.3, d], [
      [-2.15, 0, 0.45],
      [-2.3, 0, 0.52],
      [-2.15, 0, 0.45],
    ]),
    qTrack('ForearmL', [0, d], [[-0.45, 0, 0], [-0.45, 0, 0]]),
    qTrack('ForearmR', [0, d], [[-0.45, 0, 0], [-0.45, 0, 0]]),
    qTrack('ThighL', [0, 0.3, d], [[-0.75, 0, 0], [-0.88, 0, 0], [-0.75, 0, 0]]),
    qTrack('ShinL', [0, 0.3, d], [[0.95, 0, 0], [1.1, 0, 0], [0.95, 0, 0]]),
    qTrack('ThighR', [0, 0.3, d], [[0.25, 0, 0], [0.15, 0, 0], [0.25, 0, 0]]),
    qTrack('ShinR', [0, 0.3, d], [[0.45, 0, 0], [0.55, 0, 0], [0.45, 0, 0]]),
  ];
  return new THREE.AnimationClip('jump', d, tracks);
}

function buildFallClip(): THREE.AnimationClip {
  const d = 0.55;
  const s = 8;
  const armL = sampleCyclic(s, d, (p) => [-1.8 + Math.sin(p) * 0.45, 0, -0.85]);
  const armR = sampleCyclic(s, d, (p) => [-1.8 - Math.sin(p) * 0.45, 0, 0.85]);
  const thighL = sampleCyclic(s, d, (p) => [-0.45 + Math.cos(p) * 0.3, 0, -0.15]);
  const thighR = sampleCyclic(s, d, (p) => [-0.45 - Math.cos(p) * 0.3, 0, 0.15]);

  return new THREE.AnimationClip('fall', d, [
    vTrack('Hips', [0, d], [[0, BONE_REST_HIPS_Y, 0], [0, BONE_REST_HIPS_Y, 0]]),
    qTrack('Chest', [0, 0.27, d], [[0.18, 0, -0.08], [0.18, 0, 0.08], [0.18, 0, -0.08]]),
    qTrack('Head', [0, d], [[0.18, 0, 0], [0.18, 0, 0]]),
    qTrack('UpperArmL', armL.times, armL.poses),
    qTrack('UpperArmR', armR.times, armR.poses),
    qTrack('ForearmL', [0, d], [[-0.4, 0, 0], [-0.4, 0, 0]]),
    qTrack('ForearmR', [0, d], [[-0.4, 0, 0], [-0.4, 0, 0]]),
    qTrack('ThighL', thighL.times, thighL.poses),
    qTrack('ThighR', thighR.times, thighR.poses),
    qTrack('ShinL', [0, d], [[0.55, 0, 0], [0.55, 0, 0]]),
    qTrack('ShinR', [0, d], [[0.55, 0, 0], [0.55, 0, 0]]),
  ]);
}

function buildStumbleClip(): THREE.AnimationClip {
  const d = 0.5;
  const s = 8;
  const hipsRot = sampleCyclic(s, d, (p) => [0.35 + Math.sin(p) * 0.2, Math.cos(p) * 0.15, Math.cos(p) * 0.26]);
  const armL = sampleCyclic(s, d, (p) => [Math.sin(p) * 1.1, 0, -0.9]);
  const armR = sampleCyclic(s, d, (p) => [-Math.sin(p) * 1.1, 0, 0.9]);
  const thighL = sampleCyclic(s, d, (p) => [-0.4 + Math.sin(p) * 0.45, 0, 0]);
  const thighR = sampleCyclic(s, d, (p) => [0.3 - Math.sin(p) * 0.45, 0, 0]);

  return new THREE.AnimationClip('stumble', d, [
    vTrack('Hips', [0, 0.25, d], [
      [0, BONE_REST_HIPS_Y - 0.06, 0],
      [0, BONE_REST_HIPS_Y - 0.1, 0],
      [0, BONE_REST_HIPS_Y - 0.06, 0],
    ]),
    qTrack('Hips', hipsRot.times, hipsRot.poses),
    qTrack('UpperArmL', armL.times, armL.poses),
    qTrack('UpperArmR', armR.times, armR.poses),
    qTrack('ThighL', thighL.times, thighL.poses),
    qTrack('ThighR', thighR.times, thighR.poses),
    qTrack('ShinL', [0, d], [[0.55, 0, 0], [0.55, 0, 0]]),
    qTrack('ShinR', [0, d], [[0.45, 0, 0], [0.45, 0, 0]]),
  ]);
}

function buildSlideClip(): THREE.AnimationClip {
  const d = 0.4;
  return new THREE.AnimationClip('slide', d, [
    vTrack('Hips', [0, d], [[0, 0.28, 0], [0, 0.28, 0]]),
    qTrack('Hips', [0, d], [[1.15, 0, 0], [1.15, 0, 0]]),
    qTrack('Chest', [0, d], [[-0.25, 0, 0], [-0.25, 0, 0]]),
    qTrack('Head', [0, d], [[-0.65, 0, 0], [-0.65, 0, 0]]),
    qTrack('UpperArmL', [0, d], [[-1.35, 0, -0.45], [-1.35, 0, -0.45]]),
    qTrack('UpperArmR', [0, d], [[-1.35, 0, 0.45], [-1.35, 0, 0.45]]),
    qTrack('ForearmL', [0, d], [[-0.25, 0, 0], [-0.25, 0, 0]]),
    qTrack('ForearmR', [0, d], [[-0.25, 0, 0], [-0.25, 0, 0]]),
    qTrack('ThighL', [0, d], [[0.18, 0, -0.1], [0.18, 0, -0.1]]),
    qTrack('ThighR', [0, d], [[0.18, 0, 0.1], [0.18, 0, 0.1]]),
    qTrack('ShinL', [0, d], [[0.2, 0, 0], [0.2, 0, 0]]),
    qTrack('ShinR', [0, d], [[0.2, 0, 0], [0.2, 0, 0]]),
  ]);
}

function buildHitClip(): THREE.AnimationClip {
  const d = 0.45;
  return new THREE.AnimationClip('hit', d, [
    vTrack('Hips', [0, 0.15, d], [
      [0, BONE_REST_HIPS_Y, 0],
      [0, BONE_REST_HIPS_Y - 0.08, -0.06],
      [0, BONE_REST_HIPS_Y, 0],
    ]),
    qTrack('Spine', [0, 0.15, d], [[0, 0, 0], [-0.42, 0.12, 0], [-0.12, 0, 0]]),
    qTrack('Head', [0, 0.15, d], [[0, 0, 0], [-0.45, -0.18, 0], [-0.1, 0, 0]]),
    qTrack('UpperArmL', [0, 0.15, d], [[-0.3, 0, -0.4], [-1.2, 0, -1.1], [-0.6, 0, -0.6]]),
    qTrack('UpperArmR', [0, 0.15, d], [[-0.3, 0, 0.4], [-1.2, 0, 1.1], [-0.6, 0, 0.6]]),
    qTrack('ThighL', [0, 0.15, d], [[0, 0, 0], [-0.35, 0, 0], [-0.1, 0, 0]]),
    qTrack('ShinL', [0, 0.15, d], [[0.1, 0, 0], [0.45, 0, 0], [0.15, 0, 0]]),
  ]);
}

function buildUnbalancedClip(): THREE.AnimationClip {
  const d = 0.9;
  const s = 12;
  const hipsRot = sampleCyclic(s, d, (p) => [0.08, Math.sin(p) * 0.12, Math.sin(p) * 0.28]);
  const armL = sampleCyclic(s, d, (p) => [Math.cos(p) * 0.55, 0, -1.25 - Math.sin(p) * 0.25]);
  const armR = sampleCyclic(s, d, (p) => [-Math.cos(p) * 0.55, 0, 1.25 - Math.sin(p) * 0.25]);
  const chest = sampleCyclic(s, d, (p) => [0.1, 0, -Math.sin(p) * 0.22]);

  return new THREE.AnimationClip('unbalanced', d, [
    vTrack('Hips', [0, d], [[0, BONE_REST_HIPS_Y - 0.03, 0], [0, BONE_REST_HIPS_Y - 0.03, 0]]),
    qTrack('Hips', hipsRot.times, hipsRot.poses),
    qTrack('Chest', chest.times, chest.poses),
    qTrack('UpperArmL', armL.times, armL.poses),
    qTrack('UpperArmR', armR.times, armR.poses),
    qTrack('ThighL', [0, d], [[-0.18, 0, -0.14], [-0.18, 0, -0.14]]),
    qTrack('ThighR', [0, d], [[-0.18, 0, 0.14], [-0.18, 0, 0.14]]),
    qTrack('ShinL', [0, d], [[0.32, 0, 0], [0.32, 0, 0]]),
    qTrack('ShinR', [0, d], [[0.32, 0, 0], [0.32, 0, 0]]),
  ]);
}

function buildGetUpClip(): THREE.AnimationClip {
  const d = 0.55;
  return new THREE.AnimationClip('get_up', d, [
    vTrack('Hips', [0, 0.25, d], [
      [0, 0.34, 0],
      [0, 0.44, 0],
      [0, BONE_REST_HIPS_Y, 0],
    ]),
    qTrack('Hips', [0, 0.25, d], [[0.75, 0, 0], [0.35, 0, 0], [0, 0, 0]]),
    qTrack('Chest', [0, 0.25, d], [[0.45, 0, 0], [0.2, 0, 0], [0, 0, 0]]),
    qTrack('UpperArmL', [0, 0.25, d], [[-0.8, 0, -0.4], [-0.45, 0, -0.35], [0, 0, -0.18]]),
    qTrack('UpperArmR', [0, 0.25, d], [[-0.8, 0, 0.4], [-0.45, 0, 0.35], [0, 0, 0.18]]),
    qTrack('ThighL', [0, 0.25, d], [[-1.05, 0, 0], [-0.5, 0, 0], [0, 0, 0]]),
    qTrack('ShinL', [0, 0.25, d], [[1.35, 0, 0], [0.7, 0, 0], [0.05, 0, 0]]),
    qTrack('ThighR', [0, 0.25, d], [[-0.55, 0, 0], [-0.25, 0, 0], [0, 0, 0]]),
    qTrack('ShinR', [0, 0.25, d], [[0.75, 0, 0], [0.35, 0, 0], [0.05, 0, 0]]),
  ]);
}

function buildLoseClip(): THREE.AnimationClip {
  const d = 2.0;
  return new THREE.AnimationClip('lose', d, [
    vTrack('Hips', [0, 1.0, d], [
      [0, BONE_REST_HIPS_Y - 0.04, 0],
      [0, BONE_REST_HIPS_Y - 0.07, 0],
      [0, BONE_REST_HIPS_Y - 0.04, 0],
    ]),
    qTrack('Spine', [0, 1.0, d], [[0.18, 0, 0], [0.24, 0, 0], [0.18, 0, 0]]),
    qTrack('Chest', [0, 1.0, d], [[0.18, 0, 0], [0.24, 0, 0], [0.18, 0, 0]]),
    qTrack('Head', [0, 1.0, d], [[0.38, -0.12, 0], [0.46, 0.12, 0], [0.38, -0.12, 0]]),
    qTrack('UpperArmL', [0, d], [[0.15, 0, -0.09], [0.15, 0, -0.09]]),
    qTrack('UpperArmR', [0, d], [[0.15, 0, 0.09], [0.15, 0, 0.09]]),
    qTrack('ForearmL', [0, d], [[-0.12, 0, 0], [-0.12, 0, 0]]),
    qTrack('ForearmR', [0, d], [[-0.12, 0, 0], [-0.12, 0, 0]]),
    qTrack('ThighL', [0, d], [[-0.08, 0, -0.05], [-0.08, 0, -0.05]]),
    qTrack('ThighR', [0, d], [[-0.08, 0, 0.05], [-0.08, 0, 0.05]]),
    qTrack('ShinL', [0, d], [[0.18, 0, 0], [0.18, 0, 0]]),
    qTrack('ShinR', [0, d], [[0.18, 0, 0], [0.18, 0, 0]]),
  ]);
}

function buildCelebrateClip(style: CelebrationStyle): THREE.AnimationClip {
  const s = 12;
  if (style === 'spin_dance') {
    const d = 1.2;
    const hipsPos = sampleCyclic(s, d, (p) => [0, BONE_REST_HIPS_Y + Math.abs(Math.sin(p * 2)) * 0.16, 0]);
    const hipsRot = sampleCyclic(s, d, (p) => [0, p, 0]);
    return new THREE.AnimationClip(`celebrate_${style}`, d, [
      vTrack('Hips', hipsPos.times, hipsPos.poses),
      qTrack('Hips', hipsRot.times, hipsRot.poses),
      qTrack('UpperArmL', [0, d], [[-2.2, 0, -0.5], [-2.2, 0, -0.5]]),
      qTrack('UpperArmR', [0, d], [[-2.2, 0, 0.5], [-2.2, 0, 0.5]]),
      qTrack('ForearmL', [0, d], [[-0.4, 0, 0], [-0.4, 0, 0]]),
      qTrack('ForearmR', [0, d], [[-0.4, 0, 0], [-0.4, 0, 0]]),
    ]);
  }

  if (style === 'backflip') {
    const d = 1.3;
    const hipsPos = sampleCyclic(s, d, (p) => [0, BONE_REST_HIPS_Y + Math.sin(p * 0.5) * 0.58, 0]);
    const hipsRot = sampleCyclic(s, d, (p) => [-p, 0, 0]);
    return new THREE.AnimationClip(`celebrate_${style}`, d, [
      vTrack('Hips', hipsPos.times, hipsPos.poses),
      qTrack('Hips', hipsRot.times, hipsRot.poses),
      qTrack('ThighL', [0, d], [[-0.7, 0, 0], [-0.7, 0, 0]]),
      qTrack('ShinL', [0, d], [[1.1, 0, 0], [1.1, 0, 0]]),
      qTrack('ThighR', [0, d], [[-0.7, 0, 0], [-0.7, 0, 0]]),
      qTrack('ShinR', [0, d], [[1.1, 0, 0], [1.1, 0, 0]]),
      qTrack('UpperArmL', [0, d], [[-1.7, 0, -0.35], [-1.7, 0, -0.35]]),
      qTrack('UpperArmR', [0, d], [[-1.7, 0, 0.35], [-1.7, 0, 0.35]]),
    ]);
  }

  if (style === 'robot_groove') {
    const d = 1.2;
    const armL = sampleCyclic(s, d, (p) => [Math.round(Math.sin(p)) * 1.15, 0, -0.4]);
    const armR = sampleCyclic(s, d, (p) => [-Math.round(Math.sin(p)) * 1.15, 0, 0.4]);
    const head = sampleCyclic(s, d, (p) => [0, Math.round(Math.cos(p)) * 0.35, 0]);
    const chest = sampleCyclic(s, d, (p) => [0, 0, Math.sin(p) * 0.14]);
    return new THREE.AnimationClip(`celebrate_${style}`, d, [
      vTrack('Hips', [0, 0.3, 0.6, 0.9, d], [
        [0, BONE_REST_HIPS_Y, 0],
        [0, BONE_REST_HIPS_Y - 0.05, 0],
        [0, BONE_REST_HIPS_Y, 0],
        [0, BONE_REST_HIPS_Y - 0.05, 0],
        [0, BONE_REST_HIPS_Y, 0],
      ]),
      qTrack('Chest', chest.times, chest.poses),
      qTrack('Head', head.times, head.poses),
      qTrack('UpperArmL', armL.times, armL.poses),
      qTrack('UpperArmR', armR.times, armR.poses),
      qTrack('ForearmL', [0, d], [[-1.2, 0, 0], [-1.2, 0, 0]]),
      qTrack('ForearmR', [0, d], [[-1.2, 0, 0], [-1.2, 0, 0]]),
    ]);
  }

  if (style === 'super_hero') {
    const d = 1.6;
    const hipsPos = sampleCyclic(s, d, (p) => [0, BONE_REST_HIPS_Y + 0.12 + Math.sin(p) * 0.06, 0]);
    return new THREE.AnimationClip(`celebrate_${style}`, d, [
      vTrack('Hips', hipsPos.times, hipsPos.poses),
      qTrack('Chest', [0, d], [[-0.14, 0, 0], [-0.14, 0, 0]]),
      qTrack('UpperArmL', [0, d], [[-2.5, 0, -0.25], [-2.5, 0, -0.25]]),
      qTrack('UpperArmR', [0, d], [[0.35, 0, 0.38], [0.35, 0, 0.38]]),
      qTrack('ForearmR', [0, d], [[-0.75, 0, 0], [-0.75, 0, 0]]),
      qTrack('ThighL', [0, d], [[-0.25, 0, 0], [-0.25, 0, 0]]),
      qTrack('ShinL', [0, d], [[0.45, 0, 0], [0.45, 0, 0]]),
    ]);
  }

  if (style === 'crown_bow') {
    const d = 1.8;
    return new THREE.AnimationClip(`celebrate_${style}`, d, [
      vTrack('Hips', [0, d], [[0, BONE_REST_HIPS_Y, 0], [0, BONE_REST_HIPS_Y, 0]]),
      qTrack('Spine', [0, 0.9, d], [[0, 0, 0], [0.48, 0, 0], [0, 0, 0]]),
      qTrack('Head', [0, 0.9, d], [[0, 0, 0], [0.25, 0, 0], [0, 0, 0]]),
      qTrack('UpperArmL', [0, 0.9, d], [[-0.2, 0, -0.2], [-0.6, 0, -0.45], [-0.2, 0, -0.2]]),
      qTrack('UpperArmR', [0, 0.9, d], [[-0.2, 0, 0.2], [-1.9, 0, 0.35], [-0.2, 0, 0.2]]),
    ]);
  }

  // victory_jump (default)
  const d = 1.0;
  const hipsPos = sampleCyclic(s, d, (p) => [0, BONE_REST_HIPS_Y + Math.abs(Math.sin(p)) * 0.32, 0]);
  const armL = sampleCyclic(s, d, (p) => [-2.35 + Math.sin(p * 2) * 0.25, 0, -0.42]);
  const armR = sampleCyclic(s, d, (p) => [-2.35 - Math.sin(p * 2) * 0.25, 0, 0.42]);
  const thighL = sampleCyclic(s, d, (p) => [-Math.abs(Math.sin(p)) * 0.35, 0, 0]);
  const thighR = sampleCyclic(s, d, (p) => [-Math.abs(Math.cos(p)) * 0.35, 0, 0]);
  return new THREE.AnimationClip(`celebrate_${style}`, d, [
    vTrack('Hips', hipsPos.times, hipsPos.poses),
    qTrack('UpperArmL', armL.times, armL.poses),
    qTrack('UpperArmR', armR.times, armR.poses),
    qTrack('ForearmL', [0, d], [[-0.3, 0, 0], [-0.3, 0, 0]]),
    qTrack('ForearmR', [0, d], [[-0.3, 0, 0], [-0.3, 0, 0]]),
    qTrack('ThighL', thighL.times, thighL.poses),
    qTrack('ThighR', thighR.times, thighR.poses),
    qTrack('ShinL', [0, 0.5, d], [[0.3, 0, 0], [0.6, 0, 0], [0.3, 0, 0]]),
    qTrack('ShinR', [0, 0.5, d], [[0.6, 0, 0], [0.3, 0, 0], [0.6, 0, 0]]),
  ]);
}

let cachedClipBank: Record<string, THREE.AnimationClip> | null = null;

export function getCharacterAnimationBank(): Record<string, THREE.AnimationClip> {
  if (cachedClipBank) return cachedClipBank;
  cachedClipBank = {
    idle: buildIdleClip(),
    walk: buildWalkClip(),
    run: buildRunClip(),
    jump: buildJumpClip(),
    fall: buildFallClip(),
    stumble: buildStumbleClip(),
    slide: buildSlideClip(),
    hit: buildHitClip(),
    unbalanced: buildUnbalancedClip(),
    get_up: buildGetUpClip(),
    lose: buildLoseClip(),
    celebrate: buildCelebrateClip('victory_jump'),
    celebrate_victory_jump: buildCelebrateClip('victory_jump'),
    celebrate_spin_dance: buildCelebrateClip('spin_dance'),
    celebrate_backflip: buildCelebrateClip('backflip'),
    celebrate_robot_groove: buildCelebrateClip('robot_groove'),
    celebrate_super_hero: buildCelebrateClip('super_hero'),
    celebrate_crown_bow: buildCelebrateClip('crown_bow'),
  };
  return cachedClipBank;
}

export function resolveClipKey(
  state: CharacterAnimState,
  celebrationStyle: CelebrationStyle
): string {
  if (state === 'celebrate') {
    return `celebrate_${celebrationStyle}`;
  }
  return state;
}

export const ALL_ANIMATION_STATES: Array<{ id: CharacterAnimState; label: string }> = [
  { id: 'idle', label: 'Quieto' },
  { id: 'walk', label: 'Caminar' },
  { id: 'run', label: 'Correr' },
  { id: 'jump', label: 'Saltar' },
  { id: 'fall', label: 'Caer' },
  { id: 'stumble', label: 'Tropezar' },
  { id: 'slide', label: 'Deslizarse' },
  { id: 'hit', label: 'Golpe' },
  { id: 'unbalanced', label: 'Desequilibrio' },
  { id: 'get_up', label: 'Levantarse' },
  { id: 'celebrate', label: 'Celebrar' },
  { id: 'lose', label: 'Derrota' },
];
