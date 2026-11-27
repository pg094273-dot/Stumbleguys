import * as THREE from 'three';

interface ParticleSlot {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  startScale: number;
  gravity: number;
  color: THREE.Color;
  rotSpeed: number;
}

const MAX_PARTICLES = 240;
const _dummy = new THREE.Object3D();
const _zeroScale = new THREE.Matrix4().makeScale(0, 0, 0);

const CONFETTI_COLORS = ['#fbbf24', '#38bdf8', '#ec4899', '#22c55e', '#a855f7', '#ef4444'];

/**
 * Sistema de partículas 3D optimizado mediante InstancedMesh (0 GC por fotograma).
 */
export class ParticleSystem {
  public mesh: THREE.InstancedMesh;
  private slots: ParticleSlot[] = [];
  private cursor = 0;
  private geo: THREE.BufferGeometry;
  private mat: THREE.MeshBasicMaterial;

  constructor(scene: THREE.Scene) {
    this.geo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    this.mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, MAX_PARTICLES);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.slots.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        startScale: 1,
        gravity: 0,
        color: new THREE.Color('#ffffff'),
        rotSpeed: 0,
      });
      this.mesh.setMatrixAt(i, _zeroScale);
      this.mesh.setColorAt(i, this.slots[i].color);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);
  }

  private spawn(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    scale: number,
    gravity: number,
    hex: string
  ): void {
    const slotIdx = this.cursor;
    const slot = this.slots[slotIdx];
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;
    slot.active = true;
    slot.pos.set(x, y, z);
    slot.vel.set(vx, vy, vz);
    slot.life = life;
    slot.maxLife = life;
    slot.startScale = scale;
    slot.gravity = gravity;
    slot.color.set(hex);
    slot.rotSpeed = (Math.random() - 0.5) * 9;
    this.mesh.setColorAt(slotIdx, slot.color);
  }

  public emitDust(pos: THREE.Vector3): void {
    this.spawn(
      pos.x + (Math.random() - 0.5) * 0.35,
      pos.y + 0.08,
      pos.z + (Math.random() - 0.5) * 0.35,
      (Math.random() - 0.5) * 1.4,
      0.8 + Math.random() * 0.8,
      (Math.random() - 0.5) * 1.4,
      0.38,
      0.65,
      -2.0,
      '#e2e8f0'
    );
  }

  public emitJump(pos: THREE.Vector3, colorHex = '#ffffff'): void {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this.spawn(
        pos.x + Math.cos(a) * 0.25,
        pos.y + 0.1,
        pos.z + Math.sin(a) * 0.25,
        Math.cos(a) * 3.2,
        1.1 + Math.random() * 1.4,
        Math.sin(a) * 3.2,
        0.42,
        0.75,
        -4.0,
        colorHex
      );
    }
  }

  public emitSlide(pos: THREE.Vector3): void {
    for (let i = 0; i < 4; i++) {
      this.spawn(
        pos.x + (Math.random() - 0.5) * 0.4,
        pos.y + 0.14,
        pos.z + (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 2.8,
        1.5 + Math.random() * 1.5,
        (Math.random() - 0.5) * 2.8,
        0.35,
        0.7,
        -6.0,
        '#38bdf8'
      );
    }
  }

  public emitHit(pos: THREE.Vector3): void {
    for (let i = 0; i < 12; i++) {
      this.spawn(
        pos.x,
        pos.y + 0.7,
        pos.z,
        (Math.random() - 0.5) * 9,
        2.5 + Math.random() * 5.5,
        (Math.random() - 0.5) * 9,
        0.55,
        0.95,
        -15.0,
        i % 2 === 0 ? '#facc15' : '#ef4444'
      );
    }
  }

  public emitConfetti(pos: THREE.Vector3): void {
    for (let i = 0; i < 24; i++) {
      this.spawn(
        pos.x + (Math.random() - 0.5) * 2.2,
        pos.y + 1.2 + Math.random() * 1.2,
        pos.z + (Math.random() - 0.5) * 2.2,
        (Math.random() - 0.5) * 8.5,
        4.5 + Math.random() * 6.5,
        (Math.random() - 0.5) * 8.5,
        1.4 + Math.random() * 0.6,
        0.85,
        -9.5,
        CONFETTI_COLORS[i % CONFETTI_COLORS.length]
      );
    }
  }

  public update(dt: number): void {
    let colorDirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const s = this.slots[i];
      if (!s.active) continue;

      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        this.mesh.setMatrixAt(i, _zeroScale);
        continue;
      }

      s.vel.y += s.gravity * dt;
      s.pos.x += s.vel.x * dt;
      s.pos.y += s.vel.y * dt;
      s.pos.z += s.vel.z * dt;

      const t = s.life / s.maxLife;
      const sc = s.startScale * t;
      _dummy.position.copy(s.pos);
      _dummy.rotation.set(s.life * s.rotSpeed, s.life * s.rotSpeed * 0.7, 0);
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
      colorDirty = true;
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    if (colorDirty && this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
  }
}
