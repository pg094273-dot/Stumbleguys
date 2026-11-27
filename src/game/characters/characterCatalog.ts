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

const CHARACTER_DATA: Array<{
  id: string;
  name: string;
  rarity: Rarity;
  primary: string;
  secondary: string;
  accent: string;
  variantKey: string;
  desc: string;
  free?: boolean;
}> = [
  { id: 'char_bobo', name: 'Bobo Runner', rarity: 'comun', primary: '#3b82f6', secondary: '#ffffff', accent: '#fbbf24', variantKey: 'bean_classic', desc: 'Corredor entusiasta siempre listo para saltar.', free: true },
  { id: 'char_pipa', name: 'Pipa Volt', rarity: 'comun', primary: '#ec4899', secondary: '#fdf2f8', accent: '#22d3ee', variantKey: 'bean_sport', desc: 'Ágil, alegre y veloz en cada curva.', free: true },
  { id: 'char_tito', name: 'Tito Bloque', rarity: 'comun', primary: '#10b981', secondary: '#ecfdf5', accent: '#f59e0b', variantKey: 'bean_square', desc: 'Equilibrio firme frente a los martillos.', free: true },
  { id: 'char_lula', name: 'Lula Brisa', rarity: 'comun', primary: '#06b6d4', secondary: '#ffffff', accent: '#f43f5e', variantKey: 'bean_aerodynamic', desc: 'Especialista en toboganes y rampas.' },
  { id: 'char_milo', name: 'Milo Naranja', rarity: 'comun', primary: '#f97316', secondary: '#fff7ed', accent: '#1e293b', variantKey: 'bean_classic', desc: 'Energía cítrica para carreras largas.' },
  { id: 'char_nina', name: 'Nina Coral', rarity: 'comun', primary: '#fb7185', secondary: '#ffffff', accent: '#fde047', variantKey: 'bean_sport', desc: 'Nunca pierde el ritmo en puentes móviles.' },
  { id: 'char_paco', name: 'Paco Oliva', rarity: 'comun', primary: '#84cc16', secondary: '#f7fee7', accent: '#0f172a', variantKey: 'bean_chunky', desc: 'Resistente a empujones laterales.' },
  { id: 'char_sara', name: 'Sara Cielo', rarity: 'comun', primary: '#38bdf8', secondary: '#f0f9ff', accent: '#fb923c', variantKey: 'bean_aerodynamic', desc: 'Ligera como una nube en saltos altos.' },
  { id: 'char_hugo', name: 'Hugo Menta', rarity: 'poco_comun', primary: '#14b8a6', secondary: '#ccfbf1', accent: '#f43f5e', variantKey: 'bean_sport', desc: 'Fresco bajo presión en la lava.' },
  { id: 'char_kiko', name: 'Kiko Rayo', rarity: 'poco_comun', primary: '#eab308', secondary: '#fefce8', accent: '#2563eb', variantKey: 'bean_visor', desc: 'Reflejos rápidos ante bolas gigantes.' },
  { id: 'char_vera', name: 'Vera Rubí', rarity: 'poco_comun', primary: '#e11d48', secondary: '#ffe4e6', accent: '#fcd34d', variantKey: 'bean_horns', desc: 'Audaz y competitiva desde la salida.' },
  { id: 'char_dani', name: 'Dani Glaciar', rarity: 'poco_comun', primary: '#60a5fa', secondary: '#eff6ff', accent: '#e2e8f0', variantKey: 'bean_chunky', desc: 'Domina los tramos de hielo resbaladizo.' },
  { id: 'char_leo', name: 'Leo Jungla', rarity: 'poco_comun', primary: '#22c55e', secondary: '#dcfce7', accent: '#a16207', variantKey: 'bean_ears', desc: 'Explorador incansable de islas flotantes.' },
  { id: 'char_mia', name: 'Mía Estrella', rarity: 'poco_comun', primary: '#a855f7', secondary: '#faf5ff', accent: '#fde047', variantKey: 'bean_antennae', desc: 'Salta con precisión milimétrica.' },
  { id: 'char_otto', name: 'Otto Acero', rarity: 'raro', primary: '#64748b', secondary: '#e2e8f0', accent: '#38bdf8', variantKey: 'bean_robot', desc: 'Chasis reforzado para arenas extremas.' },
  { id: 'char_zoe', name: 'Zoe Neón', rarity: 'raro', primary: '#0ea5e9', secondary: '#0f172a', accent: '#22d3ee', variantKey: 'bean_visor', desc: 'Brilla en los túneles más oscuros.' },
  { id: 'char_max', name: 'Max Turbo', rarity: 'raro', primary: '#ef4444', secondary: '#1e293b', accent: '#facc15', variantKey: 'bean_aerodynamic', desc: 'Velocidad punta en cada recta.' },
  { id: 'char_sol', name: 'Sol Dorado', rarity: 'raro', primary: '#f59e0b', secondary: '#fef3c7', accent: '#7c2d12', variantKey: 'bean_horns', desc: 'Radiante campeón de torneos.' },
  { id: 'char_bruno', name: 'Bruno Yeti', rarity: 'raro', primary: '#cbd5e1', secondary: '#f8fafc', accent: '#0284c7', variantKey: 'bean_chunky', desc: 'Gigante simpático de la montaña.' },
  { id: 'char_cloe', name: 'Cloe Gato', rarity: 'raro', primary: '#fb923c', secondary: '#fff7ed', accent: '#be123c', variantKey: 'bean_ears', desc: 'Siempre cae de pie tras un tropiezo.' },
  { id: 'char_rex', name: 'Rex Magma', rarity: 'epico', primary: '#dc2626', secondary: '#450a0a', accent: '#fb923c', variantKey: 'bean_horns', desc: 'Forjado en el volcán de supervivencia.' },
  { id: 'char_nova', name: 'Nova Cósmica', rarity: 'epico', primary: '#6366f1', secondary: '#1e1b4b', accent: '#38bdf8', variantKey: 'bean_antennae', desc: 'Viajera espacial de reflejos estelares.' },
  { id: 'char_kael', name: 'Kael Ciber', rarity: 'epico', primary: '#0f172a', secondary: '#334155', accent: '#10b981', variantKey: 'bean_robot', desc: 'Calcula cada salto con precisión digital.' },
  { id: 'char_duna', name: 'Duna Faraón', rarity: 'epico', primary: '#d97706', secondary: '#fef3c7', accent: '#0284c7', variantKey: 'bean_visor', desc: 'Elegancia ancestral en la pista.' },
  { id: 'char_finn', name: 'Finn Corsario', rarity: 'epico', primary: '#0369a1', secondary: '#f1f5f9', accent: '#f59e0b', variantKey: 'bean_classic', desc: 'Navegante experto de plataformas acuáticas.' },
  { id: 'char_vortex', name: 'Vortex Prisma', rarity: 'legendario', primary: '#7c3aed', secondary: '#f8fafc', accent: '#f59e0b', variantKey: 'bean_robot', desc: 'Aura legendaria que intimida a los rivales.' },
  { id: 'char_kronos', name: 'Kronos Titán', rarity: 'legendario', primary: '#eab308', secondary: '#1e293b', accent: '#ef4444', variantKey: 'bean_horns', desc: 'Coloso dorado de los grandes torneos.' },
  { id: 'char_aura', name: 'Aura Fénix', rarity: 'legendario', primary: '#f43f5e', secondary: '#fff1f2', accent: '#fbbf24', variantKey: 'bean_aerodynamic', desc: 'Renace tras cada caída con impulso.' },
  { id: 'char_draco', name: 'Draco Esmeralda', rarity: 'legendario', primary: '#059669', secondary: '#064e3b', accent: '#fde047', variantKey: 'bean_horns', desc: 'Escamas esmeralda y espíritu indomable.' },
  { id: 'char_omega', name: 'Omega Rush', rarity: 'legendario', primary: '#111827', secondary: '#f8fafc', accent: '#38bdf8', variantKey: 'bean_visor', desc: 'El emblema supremo de STUMBLE RUSH.' },
];

const SUIT_DATA: Array<[string, string, Rarity, string, string, string, boolean?]> = [
  ['suit_basico', 'Chándal Deportivo', 'comun', '#2563eb', '#f8fafc', 'tracksuit', true],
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
  ['pack_espada', 'Espada de Juguete', 'raro', '#94a3b8', '#ef4444', 'sword', false],
  ['pack_cohete', 'Propulsor Jet', 'raro', '#e2e8f0', '#f97316', 'jetpack', false],
  ['pack_alas_tech', 'Alas Cibernéticas', 'epico', '#0ea5e9', '#0f172a', 'wings', false],
  ['pack_capa', 'Capa de Campeón', 'epico', '#dc2626', '#fbbf24', 'cape', false],
  ['pack_alas_oro', 'Alas Doradas', 'legendario', '#fbbf24', '#fffbeb', 'wings', false],
  ['pack_corona_jet', 'Reactor Prisma', 'legendario', '#8b5cf6', '#38bdf8', 'jetpack', false],
];

const COLOR_DATA: Array<[string, string, Rarity, string, boolean?]> = [
  ['col_azul', 'Azul Cobalto', 'comun', '#3b82f6', true],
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
    variantKey: c.variantKey,
    unlockedByDefault: Boolean(c.free),
  })),
  ...SUIT_DATA.map(([id, name, rarity, p, s, v, free]): CosmeticItem => ({
    id,
    name,
    category: 'suit',
    rarity,
    price: free ? 0 : RARITY_PRICE[rarity],
    description: `Disfraz ${name} compatible con todos los personajes.`,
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
    description: `Gafas ${name} con estilo único.`,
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
    description: `Acabado de color ${name}.`,
    primaryColor: p,
    variantKey: 'color',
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
  'CapitánBobo',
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
