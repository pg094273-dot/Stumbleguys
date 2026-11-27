import { CelebrationStyle, CosmeticItem, Rarity } from '../types';

export const RARITY_LABEL: Record<Rarity, string> = {
  comun: 'Común',
  poco_comun: 'Poco común',
  raro: 'Raro',
  epico: 'Épico',
  legendario: 'Legendario',
};

export const RARITY_COLOR: Record<Rarity, string> = {
  comun: '#94a3b8',
  poco_comun: '#22c55e',
  raro: '#3b82f6',
  epico: '#a855f7',
  legendario: '#f59e0b',
};

export const RARITY_PRICE: Record<Rarity, number> = {
  comun: 100,
  poco_comun: 250,
  raro: 500,
  epico: 1000,
  legendario: 2000,
};

export type CharacterArchetype =
  | 'futbolista'
  | 'portero'
  | 'cocinero'
  | 'perro'
  | 'gato'
  | 'astronauta'
  | 'pirata'
  | 'dinosaurio'
  | 'robot'
  | 'ninja'
  | 'vikingo'
  | 'bombero'
  | 'policia'
  | 'superheroe'
  | 'explorador'
  | 'tiburon'
  | 'alien'
  | 'mago'
  | 'caballero'
  | 'piloto';

interface CharacterSpec {
  id: string;
  name: string;
  archetype: CharacterArchetype;
  rarity: Rarity;
  primary: string;
  secondary: string;
  accent: string;
  skin: string;
  desc: string;
  free?: boolean;
}

const CHARACTER_DATA: CharacterSpec[] = [
  {
    id: 'char_futbolista',
    name: 'Futbolista',
    archetype: 'futbolista',
    rarity: 'comun',
    primary: '#2563eb',
    secondary: '#ffffff',
    accent: '#fbbf24',
    skin: '#f3c6a5',
    desc: 'Camiseta dorsal #10, medias altas y botas con tacos de competición.',
    free: true,
  },
  {
    id: 'char_portero',
    name: 'Portero',
    archetype: 'portero',
    rarity: 'comun',
    primary: '#16a34a',
    secondary: '#0f172a',
    accent: '#fde047',
    skin: '#eec09d',
    desc: 'Guantes acolchados de parada, gorra visera y uniforme de guardameta.',
    free: true,
  },
  {
    id: 'char_cocinero',
    name: 'Cocinero',
    archetype: 'cocinero',
    rarity: 'comun',
    primary: '#f8fafc',
    secondary: '#1e293b',
    accent: '#ef4444',
    skin: '#f5ccb0',
    desc: 'Gorro toque alto, chaquetilla de doble botón, delantal y pañuelo rojo.',
    free: true,
  },
  {
    id: 'char_perro',
    name: 'Perro',
    archetype: 'perro',
    rarity: 'comun',
    primary: '#d97706',
    secondary: '#fef3c7',
    accent: '#ef4444',
    skin: '#d97706',
    desc: 'Hocico esculpido, orejas caídas, collar con chapa y cola animada.',
    free: true,
  },
  {
    id: 'char_explorador',
    name: 'Explorador',
    archetype: 'explorador',
    rarity: 'comun',
    primary: '#a16207',
    secondary: '#fef3c7',
    accent: '#15803d',
    skin: '#e7b590',
    desc: 'Salacot de aventura, chaleco multibolsillos, pañuelo y mochila de campo.',
  },
  {
    id: 'char_gato',
    name: 'Gato',
    archetype: 'gato',
    rarity: 'poco_comun',
    primary: '#fb923c',
    secondary: '#fff7ed',
    accent: '#ec4899',
    skin: '#fb923c',
    desc: 'Orejas felinas puntiagudas, bigotes, cascabel dorado y cola curvada.',
  },
  {
    id: 'char_pirata',
    name: 'Pirata',
    archetype: 'pirata',
    rarity: 'poco_comun',
    primary: '#991b1b',
    secondary: '#1e293b',
    accent: '#fbbf24',
    skin: '#eab896',
    desc: 'Sombrero tricornio, parche en el ojo, casaca bucanera y garfio plateado.',
  },
  {
    id: 'char_bombero',
    name: 'Bombero',
    archetype: 'bombero',
    rarity: 'poco_comun',
    primary: '#dc2626',
    secondary: '#facc15',
    accent: '#cbd5e1',
    skin: '#f0bfa0',
    desc: 'Casco con visor protector, chaqueta reflectante y tanque de oxígeno.',
  },
  {
    id: 'char_policia',
    name: 'Policía',
    archetype: 'policia',
    rarity: 'poco_comun',
    primary: '#1e3a8a',
    secondary: '#0f172a',
    accent: '#fbbf24',
    skin: '#ecc1a0',
    desc: 'Gorra oficial con insignia, camisa con corbata, placa y cinturón táctico.',
  },
  {
    id: 'char_astronauta',
    name: 'Astronauta',
    archetype: 'astronauta',
    rarity: 'raro',
    primary: '#f1f5f9',
    secondary: '#334155',
    accent: '#38bdf8',
    skin: '#f2c6a6',
    desc: 'Traje espacial presurizado, casco con visor reflectante y mochila orbital.',
  },
  {
    id: 'char_dinosaurio',
    name: 'Dinosaurio',
    archetype: 'dinosaurio',
    rarity: 'raro',
    primary: '#16a34a',
    secondary: '#bef264',
    accent: '#f59e0b',
    skin: '#16a34a',
    desc: 'Cresta dorsal con placas, mandíbula reptiliana, garras y cola robusta.',
  },
  {
    id: 'char_robot',
    name: 'Robot',
    archetype: 'robot',
    rarity: 'raro',
    primary: '#64748b',
    secondary: '#1e293b',
    accent: '#22d3ee',
    skin: '#94a3b8',
    desc: 'Chasis articulado metálico, visor LED luminoso, antena y propulsores.',
  },
  {
    id: 'char_vikingo',
    name: 'Vikingo',
    archetype: 'vikingo',
    rarity: 'raro',
    primary: '#78350f',
    secondary: '#cbd5e1',
    accent: '#f59e0b',
    skin: '#f2c19c',
    desc: 'Casco con grandes cuernos, capa de piel nórdica, barba trenzada y túnica.',
  },
  {
    id: 'char_ninja',
    name: 'Ninja',
    archetype: 'ninja',
    rarity: 'epico',
    primary: '#0f172a',
    secondary: '#334155',
    accent: '#ef4444',
    skin: '#f1c6a8',
    desc: 'Capucha shinobi, cinta roja ondeante, armadura ligera y katana dorsal.',
  },
  {
    id: 'char_superheroe',
    name: 'Superhéroe',
    archetype: 'superheroe',
    rarity: 'epico',
    primary: '#2563eb',
    secondary: '#ef4444',
    accent: '#fde047',
    skin: '#f3c6a5',
    desc: 'Antifaz heroico, emblema estelar en el pecho, cinturón dorado y capa.',
  },
  {
    id: 'char_tiburon',
    name: 'Tiburón',
    archetype: 'tiburon',
    rarity: 'epico',
    primary: '#0284c7',
    secondary: '#f8fafc',
    accent: '#0f172a',
    skin: '#38bdf8',
    desc: 'Aleta dorsal y caudal, fauces con dientes, branquias y traje oceánico.',
  },
  {
    id: 'char_alien',
    name: 'Alienígena',
    archetype: 'alien',
    rarity: 'epico',
    primary: '#84cc16',
    secondary: '#312e81',
    accent: '#22d3ee',
    skin: '#a3e635',
    desc: 'Cabeza extraterrestre con tres ojos, antenas brillantes y traje galáctico.',
  },
  {
    id: 'char_mago',
    name: 'Mago',
    archetype: 'mago',
    rarity: 'legendario',
    primary: '#6d28d9',
    secondary: '#1e1b4b',
    accent: '#fbbf24',
    skin: '#ecc2a3',
    desc: 'Sombrero puntiagudo estrellado, túnica arcana, barba blanca y báculo rúnico.',
  },
  {
    id: 'char_caballero',
    name: 'Caballero Medieval',
    archetype: 'caballero',
    rarity: 'legendario',
    primary: '#cbd5e1',
    secondary: '#475569',
    accent: '#dc2626',
    skin: '#94a3b8',
    desc: 'Yelmo emplumado con visera, hombreras blindadas, coraza y capa real.',
  },
  {
    id: 'char_piloto',
    name: 'Piloto de Carreras',
    archetype: 'piloto',
    rarity: 'legendario',
    primary: '#dc2626',
    secondary: '#ffffff',
    accent: '#facc15',
    skin: '#f3c6a5',
    desc: 'Casco aerodinámico con visera ahumada, mono ignífugo con bandas y guantes.',
  },
];

// Mapa de compatibilidad con versiones anteriores guardadas en IndexedDB/localStorage
export const LEGACY_CHARACTER_ID_MAP: Record<string, string> = {
  char_bobo: 'char_futbolista',
  char_pipa: 'char_portero',
  char_tito: 'char_cocinero',
  char_lula: 'char_perro',
  char_milo: 'char_explorador',
  char_nina: 'char_gato',
  char_paco: 'char_bombero',
  char_sara: 'char_policia',
  char_hugo: 'char_explorador',
  char_kiko: 'char_piloto',
  char_vera: 'char_superheroe',
  char_dani: 'char_astronauta',
  char_leo: 'char_dinosaurio',
  char_mia: 'char_alien',
  char_otto: 'char_robot',
  char_zoe: 'char_piloto',
  char_max: 'char_piloto',
  char_sol: 'char_mago',
  char_bruno: 'char_vikingo',
  char_cloe: 'char_gato',
  char_rex: 'char_dinosaurio',
  char_nova: 'char_astronauta',
  char_kael: 'char_ninja',
  char_duna: 'char_explorador',
  char_finn: 'char_pirata',
  char_vortex: 'char_alien',
  char_kronos: 'char_caballero',
  char_aura: 'char_superheroe',
  char_draco: 'char_tiburon',
  char_omega: 'char_caballero',
};

export function resolveCharacterId(id: string): string {
  if (COSMETIC_MAP[id]?.category === 'character') return id;
  if (LEGACY_CHARACTER_ID_MAP[id]) return LEGACY_CHARACTER_ID_MAP[id];
  return 'char_futbolista';
}

const SUIT_DATA: Array<[string, string, Rarity, string, string, string, boolean?]> = [
  ['suit_basico', 'Equipación Clásica', 'comun', '#2563eb', '#f8fafc', 'tracksuit', true],
  ['suit_playa', 'Bañador Tropical', 'comun', '#06b6d4', '#fde047', 'swim', false],
  ['suit_obrero', 'Mono de Taller', 'comun', '#f97316', '#1e293b', 'overall', false],
  ['suit_explorador', 'Chaleco Safari', 'poco_comun', '#a16207', '#fef3c7', 'vest', false],
  ['suit_ninja', 'Traje Sombra', 'poco_comun', '#1e293b', '#ef4444', 'ninja', false],
  ['suit_piloto', 'Mono de Piloto', 'raro', '#dc2626', '#ffffff', 'racing', false],
  ['suit_astronauta', 'Traje Orbital', 'raro', '#f1f5f9', '#38bdf8', 'space', false],
  ['suit_caballero', 'Armadura Real', 'epico', '#94a3b8', '#fbbf24', 'knight', false],
  ['suit_ciber', 'Exoesqueleto Tech', 'epico', '#0f172a', '#22d3ee', 'cyber', false],
  ['suit_campeon', 'Túnica Legendaria', 'legendario', '#f59e0b', '#7c2d12', 'champion', false],
];

const HAT_DATA: Array<[string, string, Rarity, string, string, string, boolean?]> = [
  ['hat_gorra', 'Gorra Rush', 'comun', '#ef4444', '#ffffff', 'cap', true],
  ['hat_gorro', 'Gorro de Lana', 'comun', '#3b82f6', '#fde047', 'beanie', false],
  ['hat_bandana', 'Cinta Runner', 'comun', '#ec4899', '#ffffff', 'headband', false],
  ['hat_casco_obra', 'Casco de Obra', 'poco_comun', '#eab308', '#1e293b', 'hardhat', false],
  ['hat_pirata', 'Sombrero Corsario', 'poco_comun', '#1e293b', '#fbbf24', 'pirate', false],
  ['hat_vikingo', 'Casco Vikingo', 'raro', '#94a3b8', '#fef3c7', 'viking', false],
  ['hat_astronauta', 'Casco Espacial', 'raro', '#e2e8f0', '#0284c7', 'astro_helmet', false],
  ['hat_samurai', 'Yelmo Samurai', 'epico', '#991b1b', '#fbbf24', 'samurai', false],
  ['hat_corona', 'Corona de Campeón', 'legendario', '#fbbf24', '#ef4444', 'crown', false],
  ['hat_halo', 'Aro Estelar', 'legendario', '#38bdf8', '#ffffff', 'halo', false],
];

const GLASSES_DATA: Array<[string, string, Rarity, string, string, string, boolean?]> = [
  ['glass_sol', 'Gafas de Sol', 'comun', '#0f172a', '#334155', 'shades', true],
  ['glass_nerd', 'Gafas Clásicas', 'comun', '#1e293b', '#bae6fd', 'round', false],
  ['glass_ski', 'Gafas de Nieve', 'poco_comun', '#f97316', '#38bdf8', 'goggles', false],
  ['glass_estrella', 'Gafas Estrella', 'poco_comun', '#ec4899', '#fde047', 'star', false],
  ['glass_visor', 'Visor Láser', 'raro', '#0f172a', '#22d3ee', 'visor', false],
  ['glass_ciber', 'Visor Dorado', 'epico', '#78350f', '#fbbf24', 'visor', false],
  ['glass_monoculo', 'Monóculo Real', 'raro', '#fbbf24', '#e0f2fe', 'monocle', false],
  ['glass_prisma', 'Gafas Prisma', 'legendario', '#a855f7', '#22d3ee', 'visor', false],
];

const BACKPACK_DATA: Array<[string, string, Rarity, string, string, string, boolean?]> = [
  ['pack_escolar', 'Mochila Urbana', 'comun', '#3b82f6', '#ffffff', 'pack', true],
  ['pack_salvavidas', 'Flotador Salvavidas', 'comun', '#ef4444', '#ffffff', 'ring', false],
  ['pack_bateria', 'Mochila Turbo', 'poco_comun', '#eab308', '#1e293b', 'jetpack', false],
  ['pack_caparazon', 'Escudo Tortuga', 'poco_comun', '#16a34a', '#fde047', 'shell', false],
  ['pack_espada', 'Espada de Acero', 'raro', '#94a3b8', '#ef4444', 'sword', false],
  ['pack_cohete', 'Propulsor Jet', 'raro', '#e2e8f0', '#f97316', 'jetpack', false],
  ['pack_alas_tech', 'Alas Cibernéticas', 'epico', '#0ea5e9', '#0f172a', 'wings', false],
  ['pack_capa', 'Capa de Campeón', 'epico', '#dc2626', '#fbbf24', 'cape', false],
  ['pack_alas_oro', 'Alas Doradas', 'legendario', '#fbbf24', '#fffbeb', 'wings', false],
  ['pack_corona_jet', 'Reactor Prisma', 'legendario', '#8b5cf6', '#38bdf8', 'jetpack', false],
];

const COLOR_DATA: Array<[string, string, Rarity, string, boolean?]> = [
  ['col_original', 'Color Original', 'comun', '#3b82f6', true],
  ['col_azul', 'Azul Cobalto', 'comun', '#2563eb', true],
  ['col_rojo', 'Rojo Rush', 'comun', '#ef4444', true],
  ['col_verde', 'Verde Esmeralda', 'comun', '#10b981', true],
  ['col_amarillo', 'Amarillo Solar', 'comun', '#facc15', false],
  ['col_rosa', 'Rosa Chicle', 'comun', '#ec4899', false],
  ['col_naranja', 'Naranja Fuego', 'comun', '#f97316', false],
  ['col_turquesa', 'Turquesa Glacial', 'poco_comun', '#06b6d4', false],
  ['col_morado', 'Púrpura Cósmico', 'poco_comun', '#8b5cf6', false],
  ['col_lima', 'Lima Eléctrico', 'poco_comun', '#84cc16', false],
  ['col_obsidiana', 'Obsidiana Mate', 'raro', '#1e293b', false],
  ['col_plata', 'Plata Titanio', 'raro', '#cbd5e1', false],
  ['col_oro', 'Oro Brillante', 'epico', '#f59e0b', false],
  ['col_platino', 'Platino Ártico', 'epico', '#e0f2fe', false],
  ['col_prisma', 'Violeta Legendario', 'legendario', '#7c3aed', false],
];

const CELEBRATION_DATA: Array<[string, string, Rarity, CelebrationStyle, string, boolean?]> = [
  ['cel_salto', 'Salto Triunfal', 'comun', 'victory_jump', '#3b82f6', true],
  ['cel_giro', 'Giro Festivo', 'poco_comun', 'spin_dance', '#22c55e', false],
  ['cel_robot', 'Baile Robot', 'raro', 'robot_groove', '#06b6d4', false],
  ['cel_mortal', 'Mortal Aéreo', 'epico', 'backflip', '#a855f7', false],
  ['cel_heroe', 'Pose Superhéroe', 'epico', 'super_hero', '#ef4444', false],
  ['cel_corona', 'Reverencia Real', 'legendario', 'crown_bow', '#f59e0b', false],
];

export const CHARACTER_SPECS_MAP: Record<string, CharacterSpec> = Object.fromEntries(
  CHARACTER_DATA.map((c) => [c.id, c])
);

export const COSMETIC_CATALOG: CosmeticItem[] = [
  ...CHARACTER_DATA.map((c): CosmeticItem => ({
    id: c.id,
    name: c.name,
    category: 'character',
    rarity: c.rarity,
    price: c.free ? 0 : RARITY_PRICE[c.rarity],
    description: c.desc,
    primaryColor: c.primary,
    secondaryColor: c.secondary,
    accentColor: c.accent,
    variantKey: c.archetype,
    unlockedByDefault: Boolean(c.free),
  })),
  ...SUIT_DATA.map(([id, name, rarity, p, s, v, free]): CosmeticItem => ({
    id,
    name,
    category: 'suit',
    rarity,
    price: free ? 0 : RARITY_PRICE[rarity],
    description: `Disfraz ${name} adaptable al esqueleto 3D.`,
    primaryColor: p,
    secondaryColor: s,
    variantKey: v,
    unlockedByDefault: Boolean(free),
  })),
  ...HAT_DATA.map(([id, name, rarity, p, s, v, free]): CosmeticItem => ({
    id,
    name,
    category: 'hat',
    rarity,
    price: free ? 0 : RARITY_PRICE[rarity],
    description: `Accesorio de cabeza ${name}.`,
    primaryColor: p,
    secondaryColor: s,
    variantKey: v,
    unlockedByDefault: Boolean(free),
  })),
  ...GLASSES_DATA.map(([id, name, rarity, p, s, v, free]): CosmeticItem => ({
    id,
    name,
    category: 'glasses',
    rarity,
    price: free ? 0 : RARITY_PRICE[rarity],
    description: `Gafas ${name} ajustadas al rostro.`,
    primaryColor: p,
    secondaryColor: s,
    variantKey: v,
    unlockedByDefault: Boolean(free),
  })),
  ...BACKPACK_DATA.map(([id, name, rarity, p, s, v, free]): CosmeticItem => ({
    id,
    name,
    category: 'backpack',
    rarity,
    price: free ? 0 : RARITY_PRICE[rarity],
    description: `Mochila o accesorio dorsal ${name}.`,
    primaryColor: p,
    secondaryColor: s,
    variantKey: v,
    unlockedByDefault: Boolean(free),
  })),
  ...COLOR_DATA.map(([id, name, rarity, p, free]): CosmeticItem => ({
    id,
    name,
    category: 'color',
    rarity,
    price: free ? 0 : RARITY_PRICE[rarity],
    description: `Acabado cromático ${name}.`,
    primaryColor: p,
    variantKey: id === 'col_original' ? 'original' : 'color',
    unlockedByDefault: Boolean(free),
  })),
  ...CELEBRATION_DATA.map(([id, name, rarity, style, p, free]): CosmeticItem => ({
    id,
    name,
    category: 'celebration',
    rarity,
    price: free ? 0 : RARITY_PRICE[rarity],
    description: `Animación especial de victoria: ${name}.`,
    primaryColor: p,
    variantKey: style,
    celebrationStyle: style,
    unlockedByDefault: Boolean(free),
  })),
];

export const COSMETIC_MAP: Record<string, CosmeticItem> = Object.fromEntries(
  COSMETIC_CATALOG.map((item) => [item.id, item])
);

export const DEFAULT_OWNED_IDS: string[] = COSMETIC_CATALOG.filter((c) => c.unlockedByDefault).map(
  (c) => c.id
);

export const BOT_NAMES: string[] = [
  'RayoVeloz',
  'MochiSalto',
  'CapitánRush',
  'LolaTurbo',
  'KikoPum',
  'SombraAzul',
  'TornadoX',
  'NubeFugaz',
  'ChispaPro',
  'YetiLoco',
  'Fénix99',
  'TitanRush',
  'PinguDash',
  'EstrellaK',
  'DracoPlay',
  'VortexZ',
];
