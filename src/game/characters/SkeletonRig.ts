import * as THREE from 'three';

export interface HumanSkeletonBones {
  Root: THREE.Bone;
  Hips: THREE.Bone;
  Spine: THREE.Bone;
  Chest: THREE.Bone;
  Neck: THREE.Bone;
  Head: THREE.Bone;
  UpperArmL: THREE.Bone;
  ForearmL: THREE.Bone;
  HandL: THREE.Bone;
  UpperArmR: THREE.Bone;
  ForearmR: THREE.Bone;
  HandR: THREE.Bone;
  ThighL: THREE.Bone;
  ShinL: THREE.Bone;
  FootL: THREE.Bone;
  ThighR: THREE.Bone;
  ShinR: THREE.Bone;
  FootR: THREE.Bone;
  BackSocket: THREE.Bone;
  Tail: THREE.Bone;
}

export const BONE_REST_HIPS_Y = 0.56;

export function createHumanoidSkeleton(): {
  bones: HumanSkeletonBones;
  skeleton: THREE.Skeleton;
  boneList: THREE.Bone[];
} {
  const mk = (name: string, x: number, y: number, z: number): THREE.Bone => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    return b;
  };

  const Root = mk('Root', 0, 0, 0);
  const Hips = mk('Hips', 0, BONE_REST_HIPS_Y, 0);
  const Spine = mk('Spine', 0, 0.14, 0);
  const Chest = mk('Chest', 0, 0.22, 0);
  const Neck = mk('Neck', 0, 0.26, 0);
  const Head = mk('Head', 0, 0.12, 0);

  const UpperArmL = mk('UpperArmL', -0.31, 0.19, 0);
  const ForearmL = mk('ForearmL', 0, -0.22, 0);
  const HandL = mk('HandL', 0, -0.19, 0);

  const UpperArmR = mk('UpperArmR', 0.31, 0.19, 0);
  const ForearmR = mk('ForearmR', 0, -0.22, 0);
  const HandR = mk('HandR', 0, -0.19, 0);

  const ThighL = mk('ThighL', -0.14, -0.02, 0);
  const ShinL = mk('ShinL', 0, -0.25, 0);
  const FootL = mk('FootL', 0, -0.23, 0);

  const ThighR = mk('ThighR', 0.14, -0.02, 0);
  const ShinR = mk('ShinR', 0, -0.25, 0);
  const FootR = mk('FootR', 0, -0.23, 0);

  const BackSocket = mk('BackSocket', 0, 0.08, -0.21);
  const Tail = mk('Tail', 0, 0.02, -0.20);

  Root.add(Hips);
  Hips.add(Spine, ThighL, ThighR, Tail);
  Spine.add(Chest);
  Chest.add(Neck, UpperArmL, UpperArmR, BackSocket);
  Neck.add(Head);

  UpperArmL.add(ForearmL);
  ForearmL.add(HandL);

  UpperArmR.add(ForearmR);
  ForearmR.add(HandR);

  ThighL.add(ShinL);
  ShinL.add(FootL);

  ThighR.add(ShinR);
  ShinR.add(FootR);

  const boneList = [
    Root,
    Hips,
    Spine,
    Chest,
    Neck,
    Head,
    UpperArmL,
    ForearmL,
    HandL,
    UpperArmR,
    ForearmR,
    HandR,
    ThighL,
    ShinL,
    FootL,
    ThighR,
    ShinR,
    FootR,
    BackSocket,
    Tail,
  ];

  const skeleton = new THREE.Skeleton(boneList);

  const bones: HumanSkeletonBones = {
    Root,
    Hips,
    Spine,
    Chest,
    Neck,
    Head,
    UpperArmL,
    ForearmL,
    HandL,
    UpperArmR,
    ForearmR,
    HandR,
    ThighL,
    ShinL,
    FootL,
    ThighR,
    ShinR,
    FootR,
    BackSocket,
    Tail,
  };

  return { bones, skeleton, boneList };
}
