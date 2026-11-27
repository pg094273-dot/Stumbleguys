import { ActorInputCommand, ActorPhysicsState, PhysicsWorld } from '../physics/PhysicsEngine';

/**
 * Inteligencia Artificial independiente para los 12 rivales.
 * Navega por puntos de control, esquiva obstáculos, calcula saltos ante huecos y plataformas móviles,
 * y reacciona según su nivel de habilidad individual.
 */
export function computeBotInput(
  bot: ActorPhysicsState,
  world: PhysicsWorld,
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

  if (bot.aiReactionCooldown > 0) {
    bot.aiReactionCooldown -= dt;
  }

  const waypoints = world.map.waypoints;
  if (!waypoints.length) return cmd;

  let wp = waypoints[bot.aiWaypointIdx % waypoints.length];
  const targetX = wp.x + bot.aiLaneOffset * (world.map.category === 'race' ? 1 : 0.4);
  const targetZ = wp.z;

  const dx = targetX - bot.pos.x;
  const dz = targetZ - bot.pos.z;
  const dist = Math.hypot(dx, dz);

  // Avanzar al siguiente punto de control cuando se alcanza
  if (dist < wp.radius) {
    if (world.map.category === 'race') {
      if (bot.aiWaypointIdx < waypoints.length - 1) {
        bot.aiWaypointIdx++;
      }
    } else {
      // En supervivencia los bots patrullan de forma dinámica y aleatoria
      bot.aiWaypointIdx = (bot.aiWaypointIdx + 1 + (Math.random() < 0.25 ? 1 : 0)) % waypoints.length;
    }
    wp = waypoints[bot.aiWaypointIdx];
  }

  let dirX = dist > 0.01 ? dx / dist : 0;
  let dirZ = dist > 0.01 ? dz / dist : 0;

  // Evasión de obstáculos cercanos (bolas, meteoritos, muros)
  for (const o of world.obstacles) {
    if (o.def.type === 'rolling_ball' || o.def.type === 'meteor_zone') {
      const ox = bot.pos.x - o.pos.x;
      const oz = bot.pos.z - o.pos.z;
      const d = Math.hypot(ox, oz);
      const dangerRadius = (o.def.radius ?? 2) + 2.8;
      if (d < dangerRadius && d > 0.01) {
        const evadeWeight = bot.aiSkill * 1.35;
        dirX += (ox / d) * evadeWeight;
        dirZ += (oz / d) * evadeWeight;
      }
    }
  }

  // Normalizar dirección deseada
  const norm = Math.hypot(dirX, dirZ) || 1;
  cmd.moveX = dirX / norm;
  cmd.moveZ = dirZ / norm;

  // Detección de vacío delante para decidir saltar
  if (bot.grounded && bot.aiReactionCooldown <= 0) {
    const lookDist = 2.0 + bot.aiSkill * 0.7;
    const probeX = bot.pos.x + cmd.moveX * lookDist;
    const probeZ = bot.pos.z + cmd.moveZ * lookDist;
    let floorAhead = false;

    for (const p of world.platforms) {
      if (!p.active) continue;
      if (
        Math.abs(probeX - p.pos.x) <= p.def.w * 0.55 &&
        Math.abs(probeZ - p.pos.z) <= p.def.d * 0.55 &&
        Math.abs(bot.pos.y - (p.pos.y + p.def.h * 0.5)) < 2.4
      ) {
        floorAhead = true;
        break;
      }
    }

    // Saltar ante huecos, plataformas bajas que desaparecen o barredores cercanos
    let sweeperNear = false;
    for (const o of world.obstacles) {
      if (o.def.type === 'sweeper' || o.def.type === 'spinner_cross' || o.def.type === 'roller' || o.def.type === 'destroyer_wall') {
        const d = Math.hypot(bot.pos.x - o.pos.x, bot.pos.z - o.pos.z);
        if (d < (o.def.length ?? 12) * 0.55 && Math.abs(bot.pos.y + 0.5 - o.pos.y) < 1.8) {
          sweeperNear = true;
          break;
        }
      }
    }

    const mistakeChance = (1 - bot.aiSkill) * 0.08;
    if ((!floorAhead || wp.jumpSuggested || sweeperNear) && Math.random() > mistakeChance) {
      cmd.jumpPressed = true;
      bot.aiReactionCooldown = 0.45 - bot.aiSkill * 0.12;
    } else if (world.map.category === 'race' && bot.aiSkill > 0.65 && Math.random() < 0.008) {
      cmd.slidePressed = true;
      bot.aiReactionCooldown = 0.85;
    }
  }

  return cmd;
}
