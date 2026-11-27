import * as THREE from 'three';
import { MapConfig, ObstacleDef, PlatformDef, SurfaceType } from '../types';

export interface RuntimePlatform {
  def: PlatformDef;
  pos: THREE.Vector3;
  prevPos: THREE.Vector3;
  deltaPos: THREE.Vector3;
  rotY: number;
  prevRotY: number;
  active: boolean;
  warning: boolean;
  steppedTimer: number;
  respawnTimer: number;
  mesh?: THREE.Object3D;
}

export interface RuntimeObstacle {
  def: ObstacleDef;
  pos: THREE.Vector3;
  angle: number;
  cycleTimer: number;
  meteorActive: boolean;
  meteorImpactFlash: number;
  mesh?: THREE.Object3D;
  secondaryMesh?: THREE.Object3D;
}

export interface ActorPhysicsState {
  id: string;
  name: string;
  isHuman: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  radius: number;
  grounded: boolean;
  groundSurface: SurfaceType;
  coyoteTimer: number;
  jumpBufferTimer: number;
  doubleBoostUsed: boolean;
  slideTimer: number;
  slideCooldown: number;
  stumbleTimer: number;
  eliminated: boolean;
  finished: boolean;
  finishTime: number;
  checkpointIndex: number;
  respawnPos: THREE.Vector3;
  progress: number;
  // Estadisticas de IA
  aiSkill: number;
  aiSpeedMult: number;
  aiWaypointIdx: number;
  aiLaneOffset: number;
  aiReactionCooldown: number;
}

export interface ActorInputCommand {
  moveX: number; // mundo o relativo a camara ya resuelto [-1, 1]
  moveZ: number;
  jumpPressed: boolean;
  slidePressed: boolean;
}

export interface PhysicsEvents {
  jumped: boolean;
  bounced: boolean;
  slid: boolean;
  hit: boolean;
  eliminated: boolean;
  checkpoint: boolean;
}

// Vectores temporales pre-asignados para 0 GC en el bucle de fisica
const _localPos = new THREE.Vector3();
const _segA = new THREE.Vector3();
const _segB = new THREE.Vector3();
const _closest = new THREE.Vector3();
const _push = new THREE.Vector3();

const GRAVITY = -30.0;
const BASE_RUN_SPEED = 9.4;
const JUMP_SPEED = 11.8;
const DOUBLE_BOOST_SPEED = 10.6;
const SLIDE_IMPULSE = 13.8;

export class PhysicsWorld {
  public map: MapConfig;
  public platforms: RuntimePlatform[] = [];
  public obstacles: RuntimeObstacle[] = [];
  public time = 0;

  constructor(map: MapConfig) {
    this.map = map;
    this.platforms = map.platforms.map((def) => ({
      def,
      pos: new THREE.Vector3(def.x, def.y, def.z),
      prevPos: new THREE.Vector3(def.x, def.y, def.z),
      deltaPos: new THREE.Vector3(),
      rotY: 0,
      prevRotY: 0,
      active: true,
      warning: false,
      steppedTimer: -1,
      respawnTimer: 0,
    }));

    this.obstacles = map.obstacles.map((def) => ({
      def,
      pos: new THREE.Vector3(def.x, def.y, def.z),
      angle: def.phase ?? 0,
      cycleTimer: def.phase ?? 0,
      meteorActive: false,
      meteorImpactFlash: 0,
    }));
  }

  public stepEnvironment(dt: number): void {
    this.time += dt;

    // 1. Actualizar plataformas móviles, giratorias y por fases
    for (const p of this.platforms) {
      p.prevPos.copy(p.pos);
      p.prevRotY = p.rotY;

      if (p.def.moveAxis && p.def.moveRange && p.def.moveSpeed) {
        const offset = Math.sin(this.time * p.def.moveSpeed + (p.def.movePhase ?? 0)) * p.def.moveRange;
        p.pos.set(
          p.def.x + (p.def.moveAxis === 'x' ? offset : 0),
          p.def.y + (p.def.moveAxis === 'y' ? offset : 0),
          p.def.z + (p.def.moveAxis === 'z' ? offset : 0)
        );
      }
      p.deltaPos.subVectors(p.pos, p.prevPos);

      if (p.def.rotateYSpeed) {
        p.rotY += p.def.rotateYSpeed * dt;
      }

      // Plataformas por fases (ej. Supervivencia Plataformas Desaparecidas)
      if (p.def.phaseGroup) {
        const cycle = (this.time % 6.0);
        if (p.def.phaseGroup === 1) {
          p.active = cycle < 3.4 || cycle > 5.4;
          p.warning = cycle >= 2.4 && cycle < 3.4;
        } else {
          p.active = cycle >= 2.4;
          p.warning = cycle >= 5.0;
        }
      } else if (p.def.disappearing) {
        if (p.active && p.steppedTimer >= 0) {
          p.steppedTimer += dt;
          p.warning = p.steppedTimer > (p.def.disappearDelay ?? 0.55) * 0.45;
          if (p.steppedTimer >= (p.def.disappearDelay ?? 0.55)) {
            p.active = false;
            p.warning = false;
            p.steppedTimer = -1;
            p.respawnTimer = p.def.respawnDelay ?? 3.2;
          }
        } else if (!p.active) {
          p.respawnTimer -= dt;
          if (p.respawnTimer <= 0) {
            p.active = true;
            p.warning = false;
          }
        }
      }
    }

    // 2. Actualizar obstáculos animados
    for (const o of this.obstacles) {
      const d = o.def;
      if (d.type === 'sweeper' || d.type === 'spinner_cross' || d.type === 'roller') {
        o.angle += d.speed * dt;
      } else if (d.type === 'hammer_pendulum') {
        o.angle = Math.sin(this.time * d.speed + (d.phase ?? 0)) * 1.15;
      } else if (d.type === 'rolling_ball') {
        const range = d.range ?? 10;
        const t = this.time * (d.speed * 0.25) + (d.phase ?? 0);
        const offset = Math.sin(t) * range;
        o.pos.set(
          d.x + (d.axis === 'x' ? offset : 0),
          d.y + (d.axis === 'z' ? -Math.sin(t) * 0.13 * range : 0),
          d.z + (d.axis === 'z' ? offset : 0)
        );
        // Ajustar altura en rampas inclinadas
        for (const p of this.platforms) {
          if (p.def.tiltX) {
            const halfW = p.def.w * 0.5;
            const halfD = p.def.d * 0.5;
            if (Math.abs(o.pos.x - p.pos.x) <= halfW && Math.abs(o.pos.z - p.pos.z) <= halfD) {
              const dz = o.pos.z - p.pos.z;
              const surfaceY = p.pos.y + p.def.h * 0.5 - dz * Math.tan(p.def.tiltX);
              o.pos.y = surfaceY + (d.radius ?? 1.4);
            }
          }
        }
        o.angle += d.speed * dt;
      } else if (d.type === 'piston_wall' || d.type === 'destroyer_wall') {
        const range = d.range ?? 4;
        const offset = Math.sin(this.time * d.speed + (d.phase ?? 0)) * range;
        o.pos.set(
          d.x + (d.axis === 'x' ? offset : 0),
          d.y,
          d.z + (d.axis === 'z' ? offset : 0)
        );
      } else if (d.type === 'rising_lava') {
        o.pos.y = Math.min(7.5, d.y + this.time * d.speed);
      } else if (d.type === 'meteor_zone') {
        o.cycleTimer += dt * d.speed;
        const phase = o.cycleTimer % 3.2;
        o.meteorActive = phase >= 2.2 && phase < 2.55;
        o.meteorImpactFlash = phase >= 2.2 ? Math.max(0, 1 - (phase - 2.2) * 1.4) : 0;
      }
    }
  }

  public stepActor(actor: ActorPhysicsState, cmd: ActorInputCommand, dt: number): PhysicsEvents {
    const events: PhysicsEvents = {
      jumped: false,
      bounced: false,
      slid: false,
      hit: false,
      eliminated: false,
      checkpoint: false,
    };

    if (actor.eliminated || actor.finished) {
      return events;
    }

    // Timers
    if (actor.coyoteTimer > 0) actor.coyoteTimer -= dt;
    if (actor.jumpBufferTimer > 0) actor.jumpBufferTimer -= dt;
    if (actor.slideCooldown > 0) actor.slideCooldown -= dt;
    if (actor.stumbleTimer > 0) actor.stumbleTimer -= dt;

    if (cmd.jumpPressed) {
      actor.jumpBufferTimer = 0.14;
    }

    // Movimiento horizontal (si no esta aturdido ni deslizandose)
    const canControl = actor.stumbleTimer <= 0;
    const isSliding = actor.slideTimer > 0;
    if (isSliding) {
      actor.slideTimer -= dt;
    }

    const inputLen = Math.hypot(cmd.moveX, cmd.moveZ);
    const nx = inputLen > 0.01 ? cmd.moveX / Math.max(1, inputLen) : 0;
    const nz = inputLen > 0.01 ? cmd.moveZ / Math.max(1, inputLen) : 0;

    if (canControl && !isSliding) {
      const maxSpeed = BASE_RUN_SPEED * (actor.isHuman ? 1.0 : actor.aiSpeedMult);
      const isIce = actor.groundSurface === 'ice';
      const isWater = actor.groundSurface === 'water';
      const accel = actor.grounded ? (isIce ? 14 : 48) : 22;
      const targetVx = nx * maxSpeed * (isWater ? 0.78 : 1);
      const targetVz = nz * maxSpeed * (isWater ? 0.78 : 1);

      actor.vel.x = THREE.MathUtils.lerp(actor.vel.x, targetVx, 1 - Math.exp(-accel * dt));
      actor.vel.z = THREE.MathUtils.lerp(actor.vel.z, targetVz, 1 - Math.exp(-accel * dt));

      if (inputLen > 0.12) {
        const targetYaw = Math.atan2(nx, nz);
        let diff = targetYaw - actor.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        actor.yaw += diff * Math.min(1, 14 * dt);
      }
    } else if (actor.grounded && !isSliding) {
      const drag = actor.groundSurface === 'ice' ? 1.4 : 6.5;
      actor.vel.x *= Math.exp(-drag * dt);
      actor.vel.z *= Math.exp(-drag * dt);
    }

    // Salto y doble impulso
    if (actor.jumpBufferTimer > 0 && canControl) {
      if (actor.coyoteTimer > 0) {
        actor.vel.y = JUMP_SPEED;
        actor.grounded = false;
        actor.coyoteTimer = 0;
        actor.jumpBufferTimer = 0;
        actor.slideTimer = 0;
        events.jumped = true;
      } else if (this.map.allowDoubleBoost && !actor.doubleBoostUsed) {
        actor.vel.y = DOUBLE_BOOST_SPEED;
        actor.doubleBoostUsed = true;
        actor.jumpBufferTimer = 0;
        events.jumped = true;
      }
    }

    // Deslizarse / Embestida
    if (cmd.slidePressed && canControl && actor.slideCooldown <= 0 && !isSliding) {
      actor.slideTimer = 0.34;
      actor.slideCooldown = 0.72;
      const dirX = inputLen > 0.1 ? nx : Math.sin(actor.yaw);
      const dirZ = inputLen > 0.1 ? nz : Math.cos(actor.yaw);
      actor.vel.x = dirX * SLIDE_IMPULSE;
      actor.vel.z = dirZ * SLIDE_IMPULSE;
      if (!actor.grounded && actor.vel.y < 3.5) {
        actor.vel.y = Math.max(actor.vel.y, 3.8);
      }
      events.slid = true;
    }

    // Gravedad
    actor.vel.y += GRAVITY * dt;
    if (actor.vel.y < -32) actor.vel.y = -32;

    // Integrar posición
    actor.pos.x += actor.vel.x * dt;
    actor.pos.y += actor.vel.y * dt;
    actor.pos.z += actor.vel.z * dt;

    // Colisión con plataformas
    const prevGrounded = actor.grounded;
    actor.grounded = false;
    actor.groundSurface = 'normal';

    for (const p of this.platforms) {
      if (!p.active) continue;
      const d = p.def;
      const halfW = d.w * 0.5;
      const halfH = d.h * 0.5;
      const halfD = d.d * 0.5;

      // Transformar posición del actor al espacio local de la plataforma
      _localPos.copy(actor.pos).sub(p.pos);
      if (p.rotY !== 0) {
        const c = Math.cos(-p.rotY);
        const s = Math.sin(-p.rotY);
        const lx = _localPos.x * c - _localPos.z * s;
        const lz = _localPos.x * s + _localPos.z * c;
        _localPos.x = lx;
        _localPos.z = lz;
      }
      if (d.tiltX) {
        const c = Math.cos(-d.tiltX);
        const s = Math.sin(-d.tiltX);
        const ly = _localPos.y * c - _localPos.z * s;
        const lz = _localPos.y * s + _localPos.z * c;
        _localPos.y = ly;
        _localPos.z = lz;
      }

      const margin = actor.radius * 0.72;
      if (
        Math.abs(_localPos.x) <= halfW + margin &&
        Math.abs(_localPos.z) <= halfD + margin
      ) {
        const topY = halfH;
        // Aterrizaje por encima
        if (_localPos.y <= topY + 0.16 && _localPos.y >= topY - 1.1 && actor.vel.y <= 1.2) {
          _localPos.y = topY;

          // Volver al espacio mundo para fijar actor.pos.y exacto
          let worldY = p.pos.y + topY;
          if (d.tiltX) {
            worldY = p.pos.y + topY * Math.cos(d.tiltX) - _localPos.z * Math.sin(-d.tiltX);
          }
          actor.pos.y = worldY;
          actor.vel.y = 0;
          actor.grounded = true;
          actor.coyoteTimer = 0.14;
          actor.doubleBoostUsed = false;
          actor.groundSurface = d.surface ?? 'normal';

          // Heredar desplazamiento de plataforma móvil
          actor.pos.add(p.deltaPos);

          // Heredar giro en discos giratorios
          if (p.rotY !== p.prevRotY) {
            const dRot = p.rotY - p.prevRotY;
            const rx = actor.pos.x - p.pos.x;
            const rz = actor.pos.z - p.pos.z;
            const c = Math.cos(dRot);
            const s = Math.sin(dRot);
            actor.pos.x = p.pos.x + rx * c - rz * s;
            actor.pos.z = p.pos.z + rx * s + rz * c;
            actor.yaw += dRot;
          }

          // Superficie especial: cama elastica / rebote
          if (d.surface === 'bounce') {
            actor.vel.y = d.bounceVelocity ?? 15;
            actor.grounded = false;
            actor.doubleBoostUsed = false;
            events.bounced = true;
          }

          // Cinta transportadora
          if (d.surface === 'conveyor' && d.conveyorSpeed) {
            actor.pos.x += d.conveyorSpeed[0] * dt;
            actor.pos.z += d.conveyorSpeed[2] * dt;
          }

          // Baldosa que desaparece
          if (d.disappearing && !d.phaseGroup && p.steppedTimer < 0) {
            p.steppedTimer = 0;
          }

          // Checkpoint
          if (d.checkpointIndex && d.checkpointIndex > actor.checkpointIndex) {
            actor.checkpointIndex = d.checkpointIndex;
            actor.respawnPos.set(p.pos.x, worldY + 1.2, p.pos.z);
            events.checkpoint = true;
          }

          // Meta
          if (d.isGoal && this.map.category === 'race') {
            actor.finished = true;
            actor.finishTime = this.time;
            actor.progress = 1;
          }
        } else if (
          _localPos.y < topY - 0.15 &&
          _localPos.y + 1.3 > -halfH &&
          !d.tiltX &&
          p.rotY === 0
        ) {
          // Empuje lateral contra paredes o bloques altos (ej. túneles)
          const dx = Math.abs(_localPos.x) - halfW;
          const dz = Math.abs(_localPos.z) - halfD;
          if (dx > dz) {
            actor.pos.x = p.pos.x + Math.sign(_localPos.x) * (halfW + margin);
            actor.vel.x = 0;
          } else {
            actor.pos.z = p.pos.z + Math.sign(_localPos.z) * (halfD + margin);
            actor.vel.z = 0;
          }
        }
      }
    }

    // Suavizado ligero al caer
    if (!prevGrounded && actor.grounded && actor.vel.y < -20) {
      actor.stumbleTimer = 0.2;
    }

    // Colisión con obstáculos dinámicos
    for (const o of this.obstacles) {
      const d = o.def;
      if (d.type === 'sweeper' || d.type === 'spinner_cross') {
        const arms = d.type === 'spinner_cross' ? 2 : 1;
        for (let a = 0; a < arms; a++) {
          const ang = o.angle + a * (Math.PI / 2);
          const halfLen = (d.length ?? 10) * 0.5;
          const dx = Math.cos(ang) * halfLen;
          const dz = Math.sin(ang) * halfLen;
          _segA.set(o.pos.x - dx, o.pos.y, o.pos.z - dz);
          _segB.set(o.pos.x + dx, o.pos.y, o.pos.z + dz);
          const hit = this.checkSegmentCollision(actor, _segA, _segB, (d.thickness ?? 0.7) * 0.55);
          if (hit) {
            this.applyKnockback(actor, _push, d.knockback, 6.2);
            events.hit = true;
          }
        }
      } else if (d.type === 'roller') {
        const halfLen = (d.length ?? 8) * 0.5;
        _segA.set(o.pos.x - halfLen, o.pos.y, o.pos.z);
        _segB.set(o.pos.x + halfLen, o.pos.y, o.pos.z);
        const hit = this.checkSegmentCollision(actor, _segA, _segB, d.radius ?? 0.8);
        if (hit) {
          this.applyKnockback(actor, _push, d.knockback, 6.8);
          events.hit = true;
        }
      } else if (d.type === 'hammer_pendulum') {
        const len = d.length ?? 5.5;
        const hx = o.pos.x + Math.sin(o.angle) * len;
        const hy = o.pos.y - Math.cos(o.angle) * len;
        const hz = o.pos.z;
        const rad = (d.radius ?? 1.25) + actor.radius;
        const dx = actor.pos.x - hx;
        const dy = actor.pos.y + 0.7 - hy;
        const dz = actor.pos.z - hz;
        if (dx * dx + dy * dy + dz * dz < rad * rad) {
          _push.set(Math.sign(Math.cos(o.angle)) * (o.angle >= 0 ? 1 : -1) || 1, 0, 0.3).normalize();
          this.applyKnockback(actor, _push, d.knockback, 7.2);
          events.hit = true;
        }
      } else if (d.type === 'rolling_ball') {
        const rad = (d.radius ?? 1.4) + actor.radius;
        const dx = actor.pos.x - o.pos.x;
        const dy = actor.pos.y + 0.65 - o.pos.y;
        const dz = actor.pos.z - o.pos.z;
        const distSq = dx * dx + dy * dy + dz * dz;
        if (distSq < rad * rad && distSq > 0.0001) {
          _push.set(dx, 0, dz).normalize();
          this.applyKnockback(actor, _push, d.knockback, 7.5);
          events.hit = true;
        }
      } else if (d.type === 'piston_wall' || d.type === 'destroyer_wall') {
        const hw = (d.width ?? 4) * 0.5 + actor.radius;
        const hh = (d.height ?? 2) * 0.5;
        const hd = (d.depth ?? 2) * 0.5 + actor.radius;
        const dx = actor.pos.x - o.pos.x;
        const dy = actor.pos.y + 0.65 - o.pos.y;
        const dz = actor.pos.z - o.pos.z;
        if (Math.abs(dx) < hw && Math.abs(dy) < hh + 0.55 && Math.abs(dz) < hd) {
          if (hw - Math.abs(dx) < hd - Math.abs(dz)) {
            _push.set(Math.sign(dx) || 1, 0, 0);
          } else {
            _push.set(0, 0, Math.sign(dz) || 1);
          }
          this.applyKnockback(actor, _push, d.knockback, 5.5);
          events.hit = true;
        }
      } else if (d.type === 'meteor_zone' && o.meteorActive) {
        const dx = actor.pos.x - o.pos.x;
        const dz = actor.pos.z - o.pos.z;
        const rad = d.radius ?? 3.2;
        if (dx * dx + dz * dz < rad * rad && actor.pos.y < o.pos.y + 2.5) {
          const dist = Math.hypot(dx, dz) || 1;
          _push.set(dx / dist, 0, dz / dist);
          this.applyKnockback(actor, _push, d.knockback, 8.5);
          events.hit = true;
        }
      } else if (d.type === 'rising_lava') {
        if (actor.pos.y <= o.pos.y + 0.2) {
          actor.eliminated = true;
          events.eliminated = true;
        }
      }
    }

    // Caída fuera del escenario
    if (actor.pos.y < this.map.fallLimitY) {
      if (this.map.category === 'survival') {
        actor.eliminated = true;
        events.eliminated = true;
      } else {
        // En carreras, reaparecer en el último punto de control
        actor.pos.copy(actor.respawnPos);
        actor.vel.set(0, 0, 0);
        actor.stumbleTimer = 0.25;
        events.hit = true;
      }
    }

    // Calcular progreso en carrera (0..1)
    if (this.map.category === 'race' && this.map.goalZ !== undefined && !actor.finished) {
      const startZ = this.map.spawnCenter[2];
      const totalDist = Math.abs(this.map.goalZ - startZ) || 100;
      const covered = startZ - actor.pos.z;
      actor.progress = THREE.MathUtils.clamp(covered / totalDist, 0, 0.99);
    } else if (this.map.category === 'survival') {
      actor.progress = actor.eliminated ? 0 : 1;
    }

    return events;
  }

  public resolveActorPairCollisions(actors: ActorPhysicsState[]): void {
    const n = actors.length;
    for (let i = 0; i < n; i++) {
      const a = actors[i];
      if (a.eliminated || a.finished) continue;
      for (let j = i + 1; j < n; j++) {
        const b = actors[j];
        if (b.eliminated || b.finished) continue;
        if (Math.abs(a.pos.y - b.pos.y) > 1.35) continue;

        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const minDist = a.radius + b.radius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist && distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const overlap = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const nz = dz / dist;

          a.pos.x -= nx * overlap;
          a.pos.z -= nz * overlap;
          b.pos.x += nx * overlap;
          b.pos.z += nz * overlap;

          // Empuje si alguien embiste deslizandose
          const aSliding = a.slideTimer > 0 ? 7.5 : 2.2;
          const bSliding = b.slideTimer > 0 ? 7.5 : 2.2;
          a.vel.x -= nx * bSliding;
          a.vel.z -= nz * bSliding;
          b.vel.x += nx * aSliding;
          b.vel.z += nz * aSliding;
        }
      }
    }
  }

  private checkSegmentCollision(
    actor: ActorPhysicsState,
    a: THREE.Vector3,
    b: THREE.Vector3,
    radius: number
  ): boolean {
    // Chequeo vertical primero
    if (actor.pos.y > a.y + radius + 0.25 || actor.pos.y + 1.35 < a.y - radius) {
      return false;
    }
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const apx = actor.pos.x - a.x;
    const apz = actor.pos.z - a.z;
    const lenSq = abx * abx + abz * abz || 1;
    const t = THREE.MathUtils.clamp((apx * abx + apz * abz) / lenSq, 0, 1);
    _closest.set(a.x + abx * t, a.y, a.z + abz * t);

    const dx = actor.pos.x - _closest.x;
    const dz = actor.pos.z - _closest.z;
    const minDist = radius + actor.radius;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDist * minDist) {
      const dist = Math.sqrt(dSq) || 0.01;
      _push.set(dx / dist, 0, dz / dist);
      actor.pos.x = _closest.x + _push.x * (minDist + 0.05);
      actor.pos.z = _closest.z + _push.z * (minDist + 0.05);
      return true;
    }
    return false;
  }

  private applyKnockback(
    actor: ActorPhysicsState,
    dir: THREE.Vector3,
    force: number,
    upForce: number
  ): void {
    actor.vel.x = dir.x * force;
    actor.vel.z = dir.z * force;
    actor.vel.y = Math.max(actor.vel.y, upForce);
    actor.grounded = false;
    actor.slideTimer = 0;
    actor.stumbleTimer = 0.45;
  }
}
