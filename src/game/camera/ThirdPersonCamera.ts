import * as THREE from 'three';

const _desiredPos = new THREE.Vector3();
const _lookAtTarget = new THREE.Vector3();

export class ThirdPersonCamera {
  public yaw = 0;
  public pitch = 0.36;
  public distance = 9.5;
  public currentPos = new THREE.Vector3(0, 6, 10);
  public currentLookAt = new THREE.Vector3(0, 1, 0);

  public reset(targetPos: THREE.Vector3): void {
    this.yaw = 0;
    this.pitch = 0.36;
    this.currentPos.set(targetPos.x, targetPos.y + 4.5, targetPos.z + this.distance);
    this.currentLookAt.set(targetPos.x, targetPos.y + 1.2, targetPos.z);
  }

  public update(
    camera: THREE.PerspectiveCamera,
    targetPos: THREE.Vector3,
    yawDelta: number,
    pitchDelta: number,
    speedRatio: number,
    victoryOrbit: boolean,
    dt: number
  ): void {
    if (victoryOrbit) {
      this.yaw += 0.65 * dt;
      this.pitch = THREE.MathUtils.lerp(this.pitch, 0.25, 1 - Math.exp(-4 * dt));
    } else {
      this.yaw += yawDelta;
      this.pitch = THREE.MathUtils.clamp(this.pitch + pitchDelta, 0.12, 1.05);
    }

    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertDist = Math.sin(this.pitch) * this.distance + 1.6;

    _desiredPos.set(
      targetPos.x + Math.sin(this.yaw) * horizDist,
      targetPos.y + vertDist,
      targetPos.z + Math.cos(this.yaw) * horizDist
    );

    _lookAtTarget.set(targetPos.x, targetPos.y + 1.25, targetPos.z);

    const posAlpha = 1 - Math.exp(-10 * dt);
    const lookAlpha = 1 - Math.exp(-14 * dt);

    this.currentPos.lerp(_desiredPos, posAlpha);
    this.currentLookAt.lerp(_lookAtTarget, lookAlpha);

    camera.position.copy(this.currentPos);
    camera.lookAt(this.currentLookAt);

    // Sutil ampliacion de FOV al correr rapido o deslizarse
    const targetFov = 58 + THREE.MathUtils.clamp(speedRatio, 0, 1.4) * 6;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * dt));
      camera.updateProjectionMatrix();
    }
  }
}
