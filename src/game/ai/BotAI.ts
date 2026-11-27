import { BotTier, DifficultyLevel } from '../types';
import {
  ActorInputCommand,
  ActorPhysicsState,
  BotPersonality,
  PhysicsWorld,
} from '../physics/PhysicsEngine';

export interface BotProfile {
  tier: BotTier;
  skill: number;
  speedMult: number;
  jumpSkill: number;
  recoverySkill: number;
  personality: BotPersonality;
}

const PERSONALITIES: BotPersonality[] = ['agresivo', 'calculador', 'prudente', 'oportunista'];

export function createBotProfile(index: number, difficulty: DifficultyLevel): BotProfile {
  let tier: BotTier = 'intermedio';
  if (difficulty === 'facil') {
    tier = index % 3 === 0 ? 'intermedio' : 'principiante';
  } else if (difficulty === 'normal') {
    if (index < 3) tier = 'principiante';
    else if (index < 9) tier = 'intermedio';
    else tier = 'experto';
  } else {
    // dificil
    if (index === 0) tier = 'principiante';
    else if (index < 5) tier = 'intermedio';
    else tier = 'experto';
  }

  const variance = ((index * 23) % 10) / 100; // 0.00 .. 0.09
  const personality = PERSONALITIES[index % PERSONALITIES.length];

  if (tier === 'principiante') {
    return {
      tier,
      skill: 0.42 + variance,
      speedMult: 0.90 + variance * 0.5,
      jumpSkill: 0.55 + variance,
      recoverySkill: 0.45 + variance,
      personality,
    };
  }
  if (tier === 'intermedio') {
    return {
      tier,
      skill: 0.70 + variance,
      speedMult: 0.95 + variance * 0.5,
      jumpSkill: 0.78 + variance,
      recoverySkill: 0.74 + variance,
      personality,
    };
  }
  return {
    tier,
    skill: 0.90 + variance * 0.8,
    speedMult: 0.99 + variance * 0.4,
    jumpSkill: 0.94 + variance * 0.5,
    recoverySkill: 0.92 + variance * 0.6,
    personality,
  };
}

/**
 * Selecciona el carril X objetivo para un waypoint (soportando rutas alternativas).
 */
function pickWaypointTargetX(bot: ActorPhysicsState, wpIdx: number, world: PhysicsWorld): number {
  const wp = world.map.waypoints[wpIdx];
  if (!wp) return 0;

  if (wp.altX && wp.altX.length > 0) {
    // Elegir la ruta alternativa más acorde al carril asignado del bot
    let bestX = wp.altX[0];
    let bestDiff = Math.abs(bot.pos.x - bestX);
    for (let i = 1; i < wp.altX.length; i++) {
      const candidate = wp.altX[i];
      const bias = bot.aiLaneOffset * 0.35;
      const diff = Math.abs(bot.pos.x + bias - candidate);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestX = candidate;
      }
    }
    return bestX + (bot.aiLaneOffset % 1.4);
  }

  const maxSpread = ((wp.corridorWidth ?? 12) * 0.36);
  const clampedOffset = Math.max(-maxSpread, Math.min(maxSpread, bot.aiLaneOffset));
  return wp.x + clampedOffset * (world.map.category === 'race' ? 1 : 0.45);
}

/**
 * Inteligencia Artificial avanzada para los 12 rivales:
 * - 3 niveles de IA (Principiante, Intermedio, Experto) y 3 dificultades globales
 * - Separación entre corredores, regulación en pasos estrechos y adelantamientos
 * - Predicción de trayectoria de obstáculos dinámicos y huecos
 * - Selección de rutas alternativas y recuperación automática ante atascos
 */
export function computeBotInput(
  bot: ActorPhysicsState,
  world: PhysicsWorld,
  allActors: ActorPhysicsState[],
  dt: number
): ActorInputCommand {
  const cmd: ActorInputCommand = {
    moveX: 0,
    moveZ: 0,
    jumpPressed: false,
    slidePressed: false,
  };

  if (bot.eliminated || bot.finished || bot.stumbleTimer > 0) {
    return cmd;
  }

  if (bot.aiReactionCooldown > 0) bot.aiReactionCooldown -= dt;
  if (bot.aiRecoverTimer > 0) bot.aiRecoverTimer -= dt;

  // 1. Detección de atascos cada 0.7s
  bot.aiStuckCheckClock += dt;
  if (bot.aiStuckCheckClock >= 0.7) {
    const moved = Math.hypot(
      bot.pos.x - bot.aiLastCheckPos.x,
      bot.pos.z - bot.aiLastCheckPos.z
    );
    bot.aiLastCheckPos.copy(bot.pos);
    bot.aiStuckCheckClock = 0;

    if (moved < 0.75) {
      bot.aiStuckTimer += 0.7;
      if (bot.aiStuckTimer >= 0.7) {
        bot.aiRecoverTimer = 0.75;
        bot.aiRecoverDir = bot.aiRecoverDir >= 0 ? -1 : 1;
        bot.aiLaneOffset = ((Math.random() - 0.5) * 6.5);
        bot.aiStuckTimer = 0;
      }
    } else {
      bot.aiStuckTimer = 0;
    }
  }

  const waypoints = world.map.waypoints;
  if (!waypoints.length) return cmd;

  let wpIdx = bot.aiWaypointIdx % waypoints.length;
  let wp = waypoints[wpIdx];

  let targetX = pickWaypointTargetX(bot, wpIdx, world);
  let targetZ = wp.z;

  // Supervivencia: consultar baldosa actual y lava ascendente
  const underTile = world.probeFloor(bot.pos.x, bot.pos.y, bot.pos.z, 2.5, false);
  const standingOnWarning = Boolean(underTile?.platform.warning);
  const hasRisingLava = world.obstacles.some((o) => o.def.type === 'rising_lava');

  // Si estamos sobre una plataforma parpadeando en alerta o en arena de baldosas por fases, priorizar baldosas activas seguras
  const isPhaseArena =
    world.map.category === 'survival' && world.platforms.some((p) => Boolean(p.def.phaseGroup));

  let escapingWarningTile = false;
  if (world.map.category === 'survival' && (standingOnWarning || isPhaseArena)) {
    const aheadActive = world.probeFloor(
      bot.pos.x + (targetX - bot.pos.x) * 0.35,
      bot.pos.y,
      bot.pos.z + (targetZ - bot.pos.z) * 0.35,
      2.6,
      true
    );
    if (standingOnWarning || !aheadActive) {
      let bestScore = Infinity;
      let safeX = targetX;
      let safeZ = targetZ;
      for (const p of world.platforms) {
        if (!p.active || p.warning) continue;
        if (Math.abs(p.pos.y + p.def.h * 0.5 - bot.pos.y) > 2.5) continue;
        const dBot = Math.hypot(p.pos.x - bot.pos.x, p.pos.z - bot.pos.z);
        if (dBot < 0.8 || dBot > 6.8) continue;
        const dWp = Math.hypot(p.pos.x - wp.x, p.pos.z - wp.z);
        // Preferir baldosas adyacentes cercanas que acerquen al waypoint o al centro seguro
        const score = dBot * 0.9 + dWp * 0.45 + Math.hypot(p.pos.x, p.pos.z) * 0.25;
        if (score < bestScore) {
          bestScore = score;
          safeX = p.pos.x;
          safeZ = p.pos.z;
        }
      }
      if (bestScore < Infinity) {
        targetX = safeX;
        targetZ = safeZ;
        escapingWarningTile = true;
      }
    }
  }

  // Si hay una plataforma móvil bajo el waypoint, seguir su posición actual
  if (!escapingWarningTile) {
    for (const p of world.platforms) {
      if (!p.active || !p.def.moveAxis) continue;
      if (Math.abs(p.def.z - wp.z) < p.def.d * 0.65 && Math.abs(p.def.x - wp.x) < p.def.w * 0.75) {
        targetX = p.pos.x + Math.max(-p.def.w * 0.25, Math.min(p.def.w * 0.25, bot.aiLaneOffset * 0.4));
        targetZ = p.pos.z;
        break;
      }
    }
  }

  let dx = targetX - bot.pos.x;
  let dz = targetZ - bot.pos.z;
  let dist = Math.hypot(dx, dz);

  // Avanzar waypoint al alcanzarlo (o si ya lo sobrepasamos en carrera hacia -Z)
  const passedInRace =
    world.map.category === 'race' &&
    bot.pos.z < wp.z - 2.0 &&
    Math.abs(bot.pos.y - wp.y) < 5.0;

  if (
    world.map.category === 'survival' &&
    hasRisingLava &&
    bot.pos.y >= 6.0 &&
    underTile
  ) {
    // Mantenerse seguro en la cumbre mientras la lava asciende abajo
    targetX = underTile.platform.pos.x + Math.sin(world.time * 1.1 + (bot.aiLaneOffset % 2)) * 2.2;
    targetZ = underTile.platform.pos.z + Math.cos(world.time * 1.1 + (bot.aiLaneOffset % 2)) * 2.2;
    dx = targetX - bot.pos.x;
    dz = targetZ - bot.pos.z;
    dist = Math.hypot(dx, dz);
  } else if (!escapingWarningTile && (dist < wp.radius || passedInRace)) {
    if (world.map.category === 'race') {
      if (bot.aiWaypointIdx < waypoints.length - 1) {
        bot.aiWaypointIdx++;
      }
    } else {
      // Supervivencia: elegir siguiente zona segura sin caer en baldosas en alerta ni bajar a la lava
      let nextIdx = (bot.aiWaypointIdx + 1) % waypoints.length;
      if (hasRisingLava && bot.pos.y >= 2.0) {
        // Priorizar el waypoint más alto disponible
        let highestY = -Infinity;
        for (let i = 0; i < waypoints.length; i++) {
          if (waypoints[i].y > highestY) {
            highestY = waypoints[i].y;
            nextIdx = i;
          }
        }
      } else {
        for (let tries = 0; tries < waypoints.length; tries++) {
          const candIdx = (bot.aiWaypointIdx + 1 + tries) % waypoints.length;
          const candWp = waypoints[candIdx];
          if (world.probeFloor(candWp.x, bot.pos.y, candWp.z, 3.5, true)) {
            nextIdx = candIdx;
            break;
          }
        }
      }
      bot.aiWaypointIdx = nextIdx;
    }
    wpIdx = bot.aiWaypointIdx % waypoints.length;
    wp = waypoints[wpIdx];
    targetX = pickWaypointTargetX(bot, wpIdx, world);
    targetZ = wp.z;
    dx = targetX - bot.pos.x;
    dz = targetZ - bot.pos.z;
    dist = Math.hypot(dx, dz);
  }

  let dirX = dist > 0.01 ? dx / dist : 0;
  let dirZ = dist > 0.01 ? dz / dist : 0;

  // 2. Recuperación activa si está atascado
  if (bot.aiRecoverTimer > 0) {
    dirX = bot.aiRecoverDir * 0.85 + dirX * 0.3;
    dirZ = dirZ * 0.55;
    if (bot.grounded && bot.aiReactionCooldown <= 0) {
      cmd.jumpPressed = true;
      bot.aiReactionCooldown = 0.35;
    }
  }

  // 3. Evasión predictiva de obstáculos dinámicos
  const lookAhead = bot.aiTier === 'experto' ? 1.0 : bot.aiTier === 'intermedio' ? 0.72 : 0.4;
  for (const o of world.obstacles) {
    const d = o.def;
    if (d.type === 'rolling_ball' || d.type === 'meteor_zone') {
      const ox = bot.pos.x - o.pos.x;
      const oz = bot.pos.z - o.pos.z;
      const distance = Math.hypot(ox, oz);
      const dangerRadius = (d.radius ?? 2.0) + 3.1 * lookAhead + 1.2;
      if (distance < dangerRadius && distance > 0.01) {
        const w = bot.aiSkill * 1.65;
        dirX += (ox / distance) * w;
        dirZ += (oz / distance) * w * 0.55;
      }
    } else if (d.type === 'hammer_pendulum') {
      const swingX = o.pos.x + Math.sin(o.angle) * (d.length ?? 5.5);
      const dzH = Math.abs(bot.pos.z - o.pos.z);
      if (dzH < 4.2 && Math.abs(bot.pos.y + 0.6 - (o.pos.y - (d.length ?? 5.5))) < 3.0) {
        const awayX = bot.pos.x >= swingX ? 1 : -1;
        dirX += awayX * bot.aiSkill * 1.45;
      }
    } else if (d.type === 'piston_wall') {
      const dzP = bot.pos.z - o.pos.z;
      if (Math.abs(dzP) < 4.5 && dzP > -1.0) {
        const avoidX = bot.pos.x >= o.pos.x ? 1 : -1;
        dirX += avoidX * bot.aiSkill * 1.3;
      }
    }
  }

  // 4. Separación entre corredores + regulación en pasos estrechos (anti-amontonamiento)
  const corridorW = wp.corridorWidth ?? 12;
  let speedScale = 1.0;

  for (const other of allActors) {
    if (other.id === bot.id || other.eliminated || other.finished) continue;
    if (Math.abs(other.pos.y - bot.pos.y) > 1.5) continue;

    const ox = bot.pos.x - other.pos.x;
    const oz = bot.pos.z - other.pos.z;
    const d = Math.hypot(ox, oz);
    if (d < 1.75 && d > 0.01) {
      const sepWeight = (1.75 - d) * (bot.aiPersonality === 'agresivo' ? 0.55 : 0.95);
      dirX += (ox / d) * sepWeight;
      dirZ += (oz / d) * sepWeight * 0.5;
    }

    // Si hay alguien justo delante en el mismo carril: adelantar o regular paso
    const toOtherX = other.pos.x - bot.pos.x;
    const toOtherZ = other.pos.z - bot.pos.z;
    const forwardDot = toOtherX * dirX + toOtherZ * dirZ;
    if (forwardDot > 0.3 && d < 2.3) {
      if (corridorW >= 7.5 && bot.aiTier !== 'principiante') {
        // Adelantar desviándose lateralmente
        const passSide = bot.pos.x >= other.pos.x ? 1 : -1;
        dirX += passSide * 0.85;
      } else {
        // Paso estrecho: ceder brevemente para no atascarse en masa
        speedScale = Math.min(speedScale, 0.7);
      }
    }
  }

  // 5. Normalizar dirección y evitar precipicios laterales en supervivencia
  const norm = Math.hypot(dirX, dirZ) || 1;
  let moveX = dirX / norm;
  let moveZ = dirZ / norm;

  if (bot.grounded && world.map.category === 'survival') {
    const safeCheckDist = bot.aiTier === 'principiante' ? 1.4 : 2.1;
    const aheadFloor = world.probeFloor(
      bot.pos.x + moveX * safeCheckDist,
      bot.pos.y,
      bot.pos.z + moveZ * safeCheckDist,
      3.5,
      true
    );
    const farSafeFloor = world.probeFloor(
      bot.pos.x + moveX * (safeCheckDist + 3.4),
      bot.pos.y,
      bot.pos.z + moveZ * (safeCheckDist + 3.4),
      3.5,
      true
    );
    if (!aheadFloor && !farSafeFloor) {
      // Girar hacia el centro seguro si no hay plataforma delante ni tras un salto
      const toCenterX = -bot.pos.x;
      const toCenterZ = -bot.pos.z;
      const cLen = Math.hypot(toCenterX, toCenterZ) || 1;
      moveX = toCenterX / cLen;
      moveZ = toCenterZ / cLen;
    }
  }

  cmd.moveX = moveX * speedScale;
  cmd.moveZ = moveZ * speedScale;

  // 6. Decisión inteligente de salto y doble impulso
  if (bot.grounded && bot.aiReactionCooldown <= 0) {
    const lookDist = 1.85 + bot.aiJumpSkill * 0.85;
    const probeX = bot.pos.x + moveX * lookDist;
    const probeZ = bot.pos.z + moveZ * lookDist;
    const floorAhead = world.probeFloor(probeX, bot.pos.y, probeZ, 2.8, false);
    const midFloor = world.probeFloor(
      bot.pos.x + moveX * (lookDist + 0.65),
      bot.pos.y,
      bot.pos.z + moveZ * (lookDist + 0.65),
      2.8,
      false
    );
    const farFloor = world.probeFloor(
      bot.pos.x + moveX * (lookDist + 3.0),
      bot.pos.y,
      bot.pos.z + moveZ * (lookDist + 3.0),
      3.5,
      false
    );

    let hazardJump = false;
    for (const o of world.obstacles) {
      const d = o.def;
      // Solo saltar obstáculos que estén a altura corporal (ignorar barras altas >1.45m sobre el suelo)
      const relH = o.pos.y - bot.pos.y;
      if (relH < -0.3 || relH > 1.45) continue;

      if (d.type === 'sweeper' || d.type === 'spinner_cross') {
        const arms = d.type === 'spinner_cross' ? 2 : 1;
        const halfLen = (d.length ?? 10) * 0.52;
        for (let a = 0; a < arms; a++) {
          const ang = o.angle + a * (Math.PI / 2);
          const ax = Math.cos(ang);
          const az = Math.sin(ang);
          const rx = bot.pos.x - o.pos.x;
          const rz = bot.pos.z - o.pos.z;
          const along = rx * ax + rz * az;
          const perp = Math.abs(rx * -az + rz * ax);
          if (Math.abs(along) <= halfLen && perp < 2.2) {
            hazardJump = true;
            break;
          }
        }
        if (hazardJump) break;
      } else if (d.type === 'roller') {
        const halfLen = (d.length ?? 8) * 0.52;
        if (Math.abs(bot.pos.x - o.pos.x) <= halfLen && Math.abs(bot.pos.z - o.pos.z) < 2.1) {
          hazardJump = true;
          break;
        }
      } else if (d.type === 'destroyer_wall') {
        const alongAxis = d.axis === 'x' ? Math.abs(bot.pos.x - o.pos.x) : Math.abs(bot.pos.z - o.pos.z);
        if (alongAxis < 2.5) {
          hazardJump = true;
          break;
        }
      }
    }

    const mistakeChance =
      bot.aiTier === 'principiante' ? 0.14 : bot.aiTier === 'intermedio' ? 0.04 : 0.005;

    const nearEdgeGap = !world.probeFloor(
      bot.pos.x + moveX * 1.05,
      bot.pos.y,
      bot.pos.z + moveZ * 1.05,
      2.8,
      false
    );

    const needsGapJump =
      (!floorAhead && !midFloor && (Boolean(farFloor) || world.map.category === 'race')) ||
      (nearEdgeGap && (Boolean(farFloor) || world.map.category === 'race'));

    if (nearEdgeGap && !farFloor && world.map.category === 'survival') {
      // No hay suelo delante ni detrás del hueco: frenar y retroceder en vez de caer al vacío
      cmd.moveX = -moveX * 0.65;
      cmd.moveZ = -moveZ * 0.65;
    } else if ((needsGapJump || wp.jumpSuggested || hazardJump) && Math.random() > mistakeChance) {
      cmd.jumpPressed = true;
      bot.aiReactionCooldown =
        bot.aiTier === 'experto' ? 0.28 : bot.aiTier === 'intermedio' ? 0.38 : 0.54;
    } else if (
      world.map.category === 'race' &&
      bot.aiTier === 'experto' &&
      !hazardJump &&
      floorAhead &&
      bot.slideCooldown <= 0 &&
      Math.random() < 0.015
    ) {
      // Los bots expertos usan deslizamiento/dash en tramos rectos despejados
      cmd.slidePressed = true;
      bot.aiReactionCooldown = 0.85;
    }
  } else if (bot.grounded && world.map.category === 'survival') {
    // Incluso en cooldown de salto, no caminar ciegamente hacia una baldosa apagada justo delante
    const stepFloor = world.probeFloor(
      bot.pos.x + moveX * 1.05,
      bot.pos.y,
      bot.pos.z + moveZ * 1.05,
      2.6,
      false
    );
    if (!stepFloor) {
      const far = world.probeFloor(
        bot.pos.x + moveX * 4.2,
        bot.pos.y,
        bot.pos.z + moveZ * 4.2,
        3.2,
        false
      );
      if (far) {
        cmd.jumpPressed = true;
      } else {
        cmd.moveX = -moveX * 0.5;
        cmd.moveZ = -moveZ * 0.5;
      }
    }
  } else if (
    !bot.grounded &&
    world.map.allowDoubleBoost &&
    !bot.doubleBoostUsed &&
    bot.vel.y < -1.8 &&
    bot.aiRecoverySkill > 0.6
  ) {
    // Usar doble impulso en el aire si no hay suelo justo debajo
    const under = world.probeFloor(bot.pos.x, bot.pos.y, bot.pos.z, 3.0, false);
    if (!under) {
      cmd.jumpPressed = true;
    }
  }

  return cmd;
}
