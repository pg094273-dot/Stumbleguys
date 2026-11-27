/**
 * Tipos centrales del motor de juego, físicas, mapas, IA, economía y progresión de STUMBLE RUSH.
 */

export type Rarity = 'comun' | 'poco_comun' | 'raro' | 'epico' | 'legendario';

export type CosmeticCategory =
  | 'character'
  | 'suit'
  | 'hat'
  | 'glasses'
  | 'backpack'
  | 'color'
  | 'celebration';

export type CelebrationStyle =
  | 'victory_jump'
  | 'spin_dance'
  | 'backflip'
  | 'robot_groove'
  | 'super_hero'
  | 'crown_bow';

export interface CosmeticItem {
  id: string;
  name: string;
  category: CosmeticCategory;
  rarity: Rarity;
  price: number;
  description: string;
  primaryColor: string;
  secondaryColor?: string;
  accentColor?: string;
  variantKey: string;
  celebrationStyle?: CelebrationStyle;
  unlockedByDefault?: boolean;
}

export interface CharacterLoadout {
  characterId: string;
  colorId: string;
  suitId: string | null;
  hatId: string | null;
  glassesId: string | null;
  backpackId: string | null;
  celebrationId: string;
}

export type GameMode = 'race' | 'survival' | 'tournament';

export type DifficultyLevel = 'facil' | 'normal' | 'dificil';

export type BotTier = 'principiante' | 'intermedio' | 'experto';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'stumble'
  | 'slide'
  | 'hit'
  | 'unbalanced'
  | 'get_up'
  | 'celebrate'
  | 'lose';

export type QualityLevel = 'auto' | 'alta' | 'media' | 'baja';

export type ControlMode = 'auto' | 'touch' | 'gamepad';

export type SurfaceType = 'normal' | 'ice' | 'water' | 'conveyor' | 'bounce' | 'lava';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
  surface?: SurfaceType;
  conveyorSpeed?: [number, number, number];
  bounceVelocity?: number;
  // Movimiento
  moveAxis?: 'x' | 'y' | 'z';
  moveRange?: number;
  moveSpeed?: number;
  movePhase?: number;
  // Rotación continua (ej. plataforma giratoria)
  rotateYSpeed?: number;
  // Plataforma que desaparece al pisarla o por fases
  disappearing?: boolean;
  phaseGroup?: number; // para mapas por fases
  disappearDelay?: number;
  respawnDelay?: number;
  // Rampa inclinada (rotación en X)
  tiltX?: number;
  tiltZ?: number;
  isGoal?: boolean;
  checkpointIndex?: number;
}

export type ObstacleType =
  | 'sweeper'
  | 'hammer_pendulum'
  | 'spinner_cross'
  | 'rolling_ball'
  | 'roller'
  | 'piston_wall'
  | 'meteor_zone'
  | 'destroyer_wall'
  | 'rising_lava';

export interface ObstacleDef {
  id: string;
  type: ObstacleType;
  x: number;
  y: number;
  z: number;
  radius?: number;
  length?: number;
  thickness?: number;
  width?: number;
  height?: number;
  depth?: number;
  speed: number;
  phase?: number;
  axis?: 'x' | 'y' | 'z';
  range?: number;
  color: string;
  accentColor?: string;
  knockback: number;
}

export interface WaypointDef {
  x: number;
  y: number;
  z: number;
  radius: number;
  jumpSuggested?: boolean;
  /** Carriles alternativos en X para rutas múltiples y adelantamientos */
  altX?: number[];
  /** Ancho útil de paso para regular congestión */
  corridorWidth?: number;
}

export type MapTheme =
  | 'sky_park'
  | 'mountain'
  | 'ice_glacier'
  | 'neon_tunnel'
  | 'canyon_bridge'
  | 'tropical_water'
  | 'factory_forge'
  | 'ancient_ruins'
  | 'rainbow_apex'
  | 'volcano_lava'
  | 'cyber_grid'
  | 'meteor_crater';

export interface MapConfig {
  id: string;
  index: number;
  name: string;
  category: 'race' | 'survival';
  difficulty: 1 | 2 | 3;
  theme: MapTheme;
  skyColor: string;
  fogColor: string;
  description: string;
  durationSeconds: number;
  qualifyCount: number;
  fallLimitY: number;
  spawnCenter: [number, number, number];
  spawnSpread: [number, number];
  goalZ?: number;
  allowDoubleBoost?: boolean;
  platforms: PlatformDef[];
  obstacles: ObstacleDef[];
  waypoints: WaypointDef[];
}

export interface PlayerHudSnapshot {
  id: string;
  name: string;
  isHuman: boolean;
  rank: number;
  finished: boolean;
  eliminated: boolean;
  progress: number;
  checkpoint: number;
}

export interface MatchHudState {
  phase: 'countdown' | 'playing' | 'finished';
  countdownValue: number;
  timeRemaining: number;
  elapsedTime: number;
  qualifiedCount: number;
  totalAlive: number;
  qualifyTarget: number;
  humanRank: number;
  humanFinished: boolean;
  humanEliminated: boolean;
  humanSpeed: number;
  canDoubleBoost: boolean;
  fps: number;
  activeControlMode: 'touch' | 'gamepad';
  leaderboard: PlayerHudSnapshot[];
  bannerText: string | null;
}

export interface MatchResult {
  matchUid: string;
  mode: GameMode;
  mapId: string;
  mapName: string;
  category: 'race' | 'survival';
  placement: number;
  totalPlayers: number;
  qualified: boolean;
  won: boolean;
  reachedFinal: boolean;
  completedTournament: boolean;
  finishTime: number;
  coinsEarned: number;
  xpEarned: number;
  isNewRecord: boolean;
}

export interface TournamentState {
  active: boolean;
  round: 1 | 2 | 3;
  mapIds: [string, string, string];
  participants: string[]; // nombres de los sobrevivientes
  humanQualified: boolean;
  totalCoinsSoFar: number;
}

export interface PlayerRecord {
  bestTimeSeconds: number | null;
  bestPlacement: number;
  wins: number;
  plays: number;
}

export interface GameSettings {
  quality: QualityLevel;
  difficulty: DifficultyLevel;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  controlMode: ControlMode;
  cameraSensitivity: number;
  showFps: boolean;
}

export interface SaveData {
  version: number;
  playerName: string;
  coins: number;
  xp: number;
  level: number;
  wins: number;
  losses: number;
  racesPlayed: number;
  survivalPlayed: number;
  tournamentsCompleted: number;
  bestPlacement: number;
  ownedIds: string[];
  loadout: CharacterLoadout;
  favoriteLoadout: CharacterLoadout;
  unlockedMaps: string[];
  records: Record<string, PlayerRecord>;
  awardedMatchIds: string[];
  settings: GameSettings;
  shopSeedDay: string;
}

export type ScreenRoute =
  | 'menu'
  | 'playing'
  | 'maps'
  | 'characters'
  | 'customize'
  | 'shop'
  | 'inventory'
  | 'stats'
  | 'settings';
