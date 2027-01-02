export type SuperShotType =
  | 'classic'
  | 'fire'
  | 'shark'
  | 'meteor'
  | 'lightning'
  | 'bowling'
  | 'freeze'
  | 'dragon'
  | 'bomb'
  | 'rocket'
  | 'rubik'
  | 'tornado'
  | 'heart'
  | 'beer'
  | 'rhino'
  | 'trex'
  | 'unicorn'
  | 'phoenix'
  | 'octopus'
  | 'ufo'
  | 'disco'
  | 'portal'
  | 'bees'
  | 'cactus'
  | 'kame'
  | 'destructodisc'
  | 'spiralbeam'
  | 'purpleflame'
  | 'rock'
  | 'leaf'
  | 'wind'
  | 'water'
  | 'eagle'
  | 'mole'
  | 'prism'
  | 'thunder'
  | 'mirage'
  | 'kangaroo'
  | 'blackhole'
  | 'quake';

export type HeadAccessory = 'none' | 'headband' | 'cap' | 'shades' | 'crown' | 'bow';

export type GenderDivision = 'male' | 'female';

export type HairStyle =
  | 'spiky'
  | 'mohawk'
  | 'afro'
  | 'ponytail'
  | 'mullet'
  | 'buzz'
  | 'bald'
  | 'receding'
  | 'dreads'
  | 'quiff'
  | 'sidepart'
  | 'long'
  | 'bun'
  | 'pigtails'
  | 'braids';

export type BeardStyle = 'none' | 'stubble' | 'goatee' | 'full';

export type SkinStyle = '8bit' | 'hd' | 'hd_ego' | 'hd_crimson' | 'hd_legend' | 'hd_instinct' | 'hd_glitch';
export type AuraStyle = 'none' | 'blue' | 'purple' | 'crimson' | 'legend' | 'instinct' | 'glitch';

/**
 * Capas cosméticas de un jugador.
 * Base directa del Avatar Maker y la Tienda de Prendas.
 */
export interface PlayerCosmetics {
  gender: GenderDivision;
  skin: string;
  hairColor: string;
  hairStyle: HairStyle;
  beard: BeardStyle;
  jerseyPrimary: string;
  jerseyAccent: string;
  shortsColor: string;
  socksColor: string;
  bootsColor: string;
  accessory: HeadAccessory;
  accessoryColor: string;
  skinStyle?: SkinStyle;
  auraStyle?: AuraStyle;
}

export interface TeamDef {
  id: string;
  code: string;
  name: string;
  flagColors: [string, string, string];
  /** Copas del Mundo históricas ganadas (prioridad como cabeza de serie + Súper Tiro con mejora Nv.2 en CPU) */
  worldCups?: number;
  superShot: SuperShotType;
  superShotName: string;
  stats: {
    speed: number;      // 1..5
    power: number;      // 1..5
    toughness: number;  // 1..5
  };
  kit: {
    jerseyPrimary: string;
    jerseyAccent: string;
    shortsColor: string;
    socksColor: string;
    bootsColor: string;
    gkJersey: string;
    gkShorts: string;
    captainAccessory: HeadAccessory;
    captainAccessoryColor: string;
    skins: string[];
    hairColors: string[];
  };
}

export const SUPER_SHOT_NAMES: Record<SuperShotType, string> = {
  classic: 'SÚPER TIRO',
  fire: 'TIRO FUEGO',
  shark: 'TIRO TIBURÓN',
  meteor: 'TIRO METEORITO',
  lightning: 'TIRO RELÁMPAGO',
  bowling: 'TIRO APLANADORA',
  freeze: 'TIRO CONGELADOR',
  dragon: 'TIRO DRAGÓN',
  bomb: 'TIRO BOMBA',
  rocket: 'TIRO COHETE',
  rubik: 'TIRO CUBO DE RUBIK',
  tornado: 'TIRO TORNADO',
  heart: 'TIRO CORAZÓN',
  beer: 'TIRO CERVEZA',
  rhino: 'TIRO RINOCERONTE',
  trex: 'TIRO T-REX',
  unicorn: 'TIRO UNICORNIO',
  phoenix: 'TIRO FÉNIX',
  octopus: 'TIRO PULPO',
  ufo: 'TIRO OVNI',
  disco: 'TIRO BOLA DISCO',
  portal: 'TIRO PORTAL',
  bees: 'TIRO ENJAMBRE',
  cactus: 'TIRO CACTUS',
  kame: 'TIRO ONDA KAME',
  destructodisc: 'TIRO DISCO ELÉCTRICO',
  spiralbeam: 'TIRO RAYO ESPIRAL',
  purpleflame: 'TIRO LLAMA PÚRPURA',
  rock: 'TIRO ROCA',
  leaf: 'TIRO HOJA',
  wind: 'TIRO VIENTO',
  water: 'TIRO AGUA',
  eagle: 'TIRO ÁGUILA',
  mole: 'TIRO TOPO',
  prism: 'TIRO PANTALLA DE LUZ',
  thunder: 'TIRO TRUENO',
  mirage: 'TIRO HOLOGRAMA x3',
  kangaroo: 'TIRO CANGURO',
  blackhole: 'TIRO AGUJERO NEGRO',
  quake: 'TIRO TERREMOTO',
};

export const TEAMS: TeamDef[] = [
  {
    id: 'colombia',
    code: 'COL',
    name: 'COLOMBIA',
    flagColors: ['#facc15', '#2563eb', '#dc2626'],
    superShot: 'meteor',
    superShotName: 'TIRO METEORITO',
    stats: { speed: 4, power: 4, toughness: 4 },
    kit: {
      jerseyPrimary: '#facc15',
      jerseyAccent: '#1d4ed8',
      shortsColor: '#1e3a8a',
      socksColor: '#dc2626',
      bootsColor: '#111827',
      gkJersey: '#10b981',
      gkShorts: '#064e3b',
      captainAccessory: 'headband',
      captainAccessoryColor: '#dc2626',
      skins: ['#d99b66', '#c68642', '#8d5524', '#e0ac69', '#a66a3c', '#c68642'],
      hairColors: ['#18181b', '#27272a', '#3f2305', '#18181b', '#1c1917', '#27272a'],
    },
  },
  {
    id: 'brasil',
    code: 'BRA',
    name: 'BRASIL',
    worldCups: 5,
    flagColors: ['#16a34a', '#facc15', '#2563eb'],
    superShot: 'shark',
    superShotName: 'TIRO TIBURÓN',
    stats: { speed: 5, power: 4, toughness: 3 },
    kit: {
      jerseyPrimary: '#22c55e',
      jerseyAccent: '#fde047',
      shortsColor: '#2563eb',
      socksColor: '#ffffff',
      bootsColor: '#111827',
      gkJersey: '#f97316',
      gkShorts: '#1f2937',
      captainAccessory: 'headband',
      captainAccessoryColor: '#fde047',
      skins: ['#8d5524', '#c68642', '#6b3e1b', '#d99b66', '#8d5524', '#a66a3c'],
      hairColors: ['#111111', '#18181b', '#111111', '#27272a', '#111111', '#1c1917'],
    },
  },
  {
    id: 'japon',
    code: 'JPN',
    name: 'JAPÓN',
    flagColors: ['#ffffff', '#dc2626', '#ffffff'],
    superShot: 'lightning',
    superShotName: 'TIRO RELÁMPAGO',
    stats: { speed: 5, power: 3, toughness: 4 },
    kit: {
      jerseyPrimary: '#f8fafc',
      jerseyAccent: '#dc2626',
      shortsColor: '#1e293b',
      socksColor: '#dc2626',
      bootsColor: '#1e3a8a',
      gkJersey: '#a855f7',
      gkShorts: '#3b0764',
      captainAccessory: 'headband',
      captainAccessoryColor: '#ffffff',
      skins: ['#f1c27d', '#e5b272', '#f1c27d', '#e0ac69', '#f1c27d', '#e5b272'],
      hairColors: ['#111827', '#1f2937', '#111827', '#0f172a', '#111827', '#18181b'],
    },
  },
  {
    id: 'alemania',
    code: 'ALE',
    name: 'ALEMANIA',
    worldCups: 4,
    flagColors: ['#111827', '#dc2626', '#facc15'],
    superShot: 'bowling',
    superShotName: 'TIRO APLANADORA',
    stats: { speed: 3, power: 5, toughness: 5 },
    kit: {
      jerseyPrimary: '#e879f9',
      jerseyAccent: '#111827',
      shortsColor: '#581c87',
      socksColor: '#f8fafc',
      bootsColor: '#111827',
      gkJersey: '#38bdf8',
      gkShorts: '#0c4a6e',
      captainAccessory: 'shades',
      captainAccessoryColor: '#111827',
      skins: ['#f1c27d', '#e0ac69', '#f5cba7', '#d99b66', '#f1c27d', '#e0ac69'],
      hairColors: ['#eab308', '#ca8a04', '#78350f', '#facc15', '#92400e', '#d97706'],
    },
  },
  {
    id: 'argentina',
    code: 'ARG',
    name: 'ARGENTINA',
    worldCups: 3,
    flagColors: ['#38bdf8', '#ffffff', '#38bdf8'],
    superShot: 'tornado',
    superShotName: 'TIRO TORNADO',
    stats: { speed: 5, power: 4, toughness: 4 },
    kit: {
      jerseyPrimary: '#38bdf8',
      jerseyAccent: '#ffffff',
      shortsColor: '#0f172a',
      socksColor: '#ffffff',
      bootsColor: '#111827',
      gkJersey: '#22c55e',
      gkShorts: '#14532d',
      captainAccessory: 'headband',
      captainAccessoryColor: '#38bdf8',
      skins: ['#f1c27d', '#e0ac69', '#d99b66', '#f5cba7', '#e0ac69', '#e5b272'],
      hairColors: ['#27272a', '#3f2305', '#18181b', '#78350f', '#18181b', '#27272a'],
    },
  },
  {
    id: 'espana',
    code: 'ESP',
    name: 'ESPAÑA',
    worldCups: 1,
    flagColors: ['#dc2626', '#facc15', '#dc2626'],
    superShot: 'dragon',
    superShotName: 'TIRO DRAGÓN',
    stats: { speed: 4, power: 5, toughness: 4 },
    kit: {
      jerseyPrimary: '#dc2626',
      jerseyAccent: '#facc15',
      shortsColor: '#1e3a8a',
      socksColor: '#dc2626',
      bootsColor: '#111827',
      gkJersey: '#fde047',
      gkShorts: '#1f2937',
      captainAccessory: 'headband',
      captainAccessoryColor: '#facc15',
      skins: ['#f1c27d', '#e0ac69', '#f5cba7', '#d99b66', '#f1c27d', '#e0ac69'],
      hairColors: ['#18181b', '#451a03', '#27272a', '#1c1917', '#78350f', '#18181b'],
    },
  },
  {
    id: 'mexico',
    code: 'MEX',
    name: 'MÉXICO',
    flagColors: ['#16a34a', '#ffffff', '#dc2626'],
    superShot: 'bomb',
    superShotName: 'TIRO BOMBA',
    stats: { speed: 4, power: 4, toughness: 5 },
    kit: {
      jerseyPrimary: '#15803d',
      jerseyAccent: '#dc2626',
      shortsColor: '#ffffff',
      socksColor: '#dc2626',
      bootsColor: '#111827',
      gkJersey: '#f43f5e',
      gkShorts: '#111827',
      captainAccessory: 'cap',
      captainAccessoryColor: '#16a34a',
      skins: ['#c68642', '#d99b66', '#a66a3c', '#c68642', '#d99b66', '#b8763c'],
      hairColors: ['#111111', '#18181b', '#27272a', '#111111', '#1c1917', '#111111'],
    },
  },
  {
    id: 'italia',
    code: 'ITA',
    name: 'ITALIA',
    worldCups: 4,
    flagColors: ['#16a34a', '#ffffff', '#dc2626'],
    superShot: 'freeze',
    superShotName: 'TIRO CONGELADOR',
    stats: { speed: 4, power: 4, toughness: 5 },
    kit: {
      jerseyPrimary: '#2563eb',
      jerseyAccent: '#ffffff',
      shortsColor: '#ffffff',
      socksColor: '#2563eb',
      bootsColor: '#111827',
      gkJersey: '#fb923c',
      gkShorts: '#1e293b',
      captainAccessory: 'shades',
      captainAccessoryColor: '#1e3a8a',
      skins: ['#f1c27d', '#e5b272', '#e0ac69', '#f1c27d', '#d99b66', '#e5b272'],
      hairColors: ['#18181b', '#3f2305', '#27272a', '#111111', '#451a03', '#18181b'],
    },
  },
  {
    id: 'francia',
    code: 'FRA',
    name: 'FRANCIA',
    worldCups: 2,
    flagColors: ['#1d4ed8', '#ffffff', '#dc2626'],
    superShot: 'rhino',
    superShotName: 'TIRO RINOCERONTE',
    stats: { speed: 5, power: 5, toughness: 4 },
    kit: {
      jerseyPrimary: '#1e3a8a',
      jerseyAccent: '#ffffff',
      shortsColor: '#ffffff',
      socksColor: '#dc2626',
      bootsColor: '#111827',
      gkJersey: '#eab308',
      gkShorts: '#111827',
      captainAccessory: 'headband',
      captainAccessoryColor: '#dc2626',
      skins: ['#6b3e1b', '#8d5524', '#f1c27d', '#a66a3c', '#6b3e1b', '#d99b66'],
      hairColors: ['#111111', '#18181b', '#78350f', '#111111', '#18181b', '#27272a'],
    },
  },
  {
    id: 'inglaterra',
    code: 'ING',
    name: 'INGLATERRA',
    worldCups: 1,
    flagColors: ['#ffffff', '#dc2626', '#ffffff'],
    superShot: 'phoenix',
    superShotName: 'TIRO FÉNIX',
    stats: { speed: 4, power: 5, toughness: 4 },
    kit: {
      jerseyPrimary: '#f8fafc',
      jerseyAccent: '#1d4ed8',
      shortsColor: '#1e3a8a',
      socksColor: '#f8fafc',
      bootsColor: '#111827',
      gkJersey: '#22c55e',
      gkShorts: '#14532d',
      captainAccessory: 'headband',
      captainAccessoryColor: '#dc2626',
      skins: ['#f5cba7', '#8d5524', '#f1c27d', '#c68642', '#f5cba7', '#e0ac69'],
      hairColors: ['#ca8a04', '#18181b', '#78350f', '#111111', '#eab308', '#3f2305'],
    },
  },
  {
    id: 'portugal',
    code: 'POR',
    name: 'PORTUGAL',
    flagColors: ['#15803d', '#dc2626', '#facc15'],
    superShot: 'trex',
    superShotName: 'TIRO T-REX',
    stats: { speed: 5, power: 5, toughness: 4 },
    kit: {
      jerseyPrimary: '#b91c1c',
      jerseyAccent: '#15803d',
      shortsColor: '#15803d',
      socksColor: '#b91c1c',
      bootsColor: '#111827',
      gkJersey: '#06b6d4',
      gkShorts: '#0f172a',
      captainAccessory: 'shades',
      captainAccessoryColor: '#facc15',
      skins: ['#e0ac69', '#d99b66', '#8d5524', '#f1c27d', '#c68642', '#e0ac69'],
      hairColors: ['#18181b', '#27272a', '#111111', '#3f2305', '#18181b', '#27272a'],
    },
  },
  {
    id: 'paises_bajos',
    code: 'NED',
    name: 'PAÍSES BAJOS',
    flagColors: ['#dc2626', '#ffffff', '#1d4ed8'],
    superShot: 'portal',
    superShotName: 'TIRO PORTAL',
    stats: { speed: 4, power: 5, toughness: 5 },
    kit: {
      jerseyPrimary: '#f97316',
      jerseyAccent: '#111827',
      shortsColor: '#f97316',
      socksColor: '#f97316',
      bootsColor: '#111827',
      gkJersey: '#38bdf8',
      gkShorts: '#0c4a6e',
      captainAccessory: 'headband',
      captainAccessoryColor: '#111827',
      skins: ['#f5cba7', '#8d5524', '#f1c27d', '#a66a3c', '#f5cba7', '#e0ac69'],
      hairColors: ['#eab308', '#111111', '#ca8a04', '#18181b', '#78350f', '#d97706'],
    },
  },
  {
    id: 'marruecos',
    code: 'MAR',
    name: 'MARRUECOS',
    flagColors: ['#dc2626', '#15803d', '#dc2626'],
    superShot: 'ufo',
    superShotName: 'TIRO OVNI',
    stats: { speed: 5, power: 4, toughness: 5 },
    kit: {
      jerseyPrimary: '#dc2626',
      jerseyAccent: '#15803d',
      shortsColor: '#15803d',
      socksColor: '#dc2626',
      bootsColor: '#111827',
      gkJersey: '#fde047',
      gkShorts: '#1e293b',
      captainAccessory: 'cap',
      captainAccessoryColor: '#15803d',
      skins: ['#d99b66', '#c68642', '#e0ac69', '#a66a3c', '#d99b66', '#c68642'],
      hairColors: ['#111111', '#18181b', '#27272a', '#111111', '#18181b', '#1c1917'],
    },
  },
  {
    id: 'croacia',
    code: 'CRO',
    name: 'CROACIA',
    flagColors: ['#dc2626', '#ffffff', '#2563eb'],
    superShot: 'disco',
    superShotName: 'TIRO BOLA DISCO',
    stats: { speed: 4, power: 4, toughness: 5 },
    kit: {
      jerseyPrimary: '#ef4444',
      jerseyAccent: '#ffffff',
      shortsColor: '#ffffff',
      socksColor: '#2563eb',
      bootsColor: '#111827',
      gkJersey: '#14b8a6',
      gkShorts: '#134e4a',
      captainAccessory: 'headband',
      captainAccessoryColor: '#ffffff',
      skins: ['#f5cba7', '#f1c27d', '#e5b272', '#f5cba7', '#e0ac69', '#f1c27d'],
      hairColors: ['#eab308', '#78350f', '#3f2305', '#ca8a04', '#27272a', '#d97706'],
    },
  },
  {
    id: 'uruguay',
    code: 'URU',
    name: 'URUGUAY',
    worldCups: 2,
    flagColors: ['#38bdf8', '#ffffff', '#facc15'],
    superShot: 'rhino',
    superShotName: 'TIRO RINOCERONTE',
    stats: { speed: 4, power: 5, toughness: 5 },
    kit: {
      jerseyPrimary: '#38bdf8',
      jerseyAccent: '#0f172a',
      shortsColor: '#0f172a',
      socksColor: '#0f172a',
      bootsColor: '#111827',
      gkJersey: '#facc15',
      gkShorts: '#713f12',
      captainAccessory: 'headband',
      captainAccessoryColor: '#38bdf8',
      skins: ['#e0ac69', '#d99b66', '#f1c27d', '#c68642', '#e0ac69', '#d99b66'],
      hairColors: ['#18181b', '#27272a', '#3f2305', '#111111', '#451a03', '#18181b'],
    },
  },
  {
    id: 'usa',
    code: 'USA',
    name: 'EE.UU.',
    flagColors: ['#1d4ed8', '#ffffff', '#dc2626'],
    superShot: 'ufo',
    superShotName: 'TIRO OVNI',
    stats: { speed: 5, power: 4, toughness: 4 },
    kit: {
      jerseyPrimary: '#f8fafc',
      jerseyAccent: '#1d4ed8',
      shortsColor: '#1d4ed8',
      socksColor: '#dc2626',
      bootsColor: '#111827',
      gkJersey: '#22c55e',
      gkShorts: '#14532d',
      captainAccessory: 'shades',
      captainAccessoryColor: '#1d4ed8',
      skins: ['#f5cba7', '#8d5524', '#f1c27d', '#c68642', '#e0ac69', '#6b3e1a'],
      hairColors: ['#ca8a04', '#111111', '#78350f', '#18181b', '#3f2305', '#27272a'],
    },
  },
  {
    id: 'chile',
    code: 'CHI',
    name: 'CHILE',
    flagColors: ['#1d4ed8', '#ffffff', '#dc2626'],
    superShot: 'cactus',
    superShotName: 'TIRO CACTUS',
    stats: { speed: 4, power: 4, toughness: 4 },
    kit: {
      jerseyPrimary: '#dc2626',
      jerseyAccent: '#ffffff',
      shortsColor: '#1d4ed8',
      socksColor: '#ffffff',
      bootsColor: '#111827',
      gkJersey: '#0ea5e9',
      gkShorts: '#0c4a6e',
      captainAccessory: 'headband',
      captainAccessoryColor: '#dc2626',
      skins: ['#e0ac69', '#d99b66', '#f1c27d', '#c68642', '#e0ac69', '#d99b66'],
      hairColors: ['#18181b', '#27272a', '#3f2305', '#111111', '#451a03', '#18181b'],
    },
  },
  {
    id: 'ecuador',
    code: 'ECU',
    name: 'ECUADOR',
    flagColors: ['#facc15', '#1d4ed8', '#dc2626'],
    superShot: 'bees',
    superShotName: 'TIRO ENJAMBRE',
    stats: { speed: 5, power: 4, toughness: 4 },
    kit: {
      jerseyPrimary: '#facc15',
      jerseyAccent: '#1e3a8a',
      shortsColor: '#1e3a8a',
      socksColor: '#dc2626',
      bootsColor: '#111827',
      gkJersey: '#10b981',
      gkShorts: '#064e3b',
      captainAccessory: 'none',
      captainAccessoryColor: '#facc15',
      skins: ['#8d5524', '#c68642', '#6b3e1a', '#d99b66', '#8d5524', '#c68642'],
      hairColors: ['#111111', '#18181b', '#111111', '#27272a', '#111111', '#18181b'],
    },
  },
  {
    id: 'peru',
    code: 'PER',
    name: 'PERÚ',
    flagColors: ['#dc2626', '#ffffff', '#dc2626'],
    superShot: 'unicorn',
    superShotName: 'TIRO UNICORNIO',
    stats: { speed: 4, power: 4, toughness: 3 },
    kit: {
      jerseyPrimary: '#f8fafc',
      jerseyAccent: '#dc2626',
      shortsColor: '#f8fafc',
      socksColor: '#dc2626',
      bootsColor: '#111827',
      gkJersey: '#1e293b',
      gkShorts: '#0f172a',
      captainAccessory: 'headband',
      captainAccessoryColor: '#dc2626',
      skins: ['#d99b66', '#c68642', '#e0ac69', '#c68642', '#d99b66', '#e0ac69'],
      hairColors: ['#111111', '#18181b', '#27272a', '#111111', '#18181b', '#111111'],
    },
  },
  {
    id: 'corea',
    code: 'KOR',
    name: 'COREA DEL SUR',
    flagColors: ['#dc2626', '#ffffff', '#1d4ed8'],
    superShot: 'rocket',
    superShotName: 'TIRO COHETE',
    stats: { speed: 5, power: 4, toughness: 4 },
    kit: {
      jerseyPrimary: '#e11d48',
      jerseyAccent: '#111827',
      shortsColor: '#111827',
      socksColor: '#e11d48',
      bootsColor: '#ffffff',
      gkJersey: '#22c55e',
      gkShorts: '#14532d',
      captainAccessory: 'none',
      captainAccessoryColor: '#e11d48',
      skins: ['#f5d0b5', '#f1c27d', '#f5cba7', '#f1c27d', '#f5d0b5', '#f1c27d'],
      hairColors: ['#111111', '#18181b', '#111111', '#27272a', '#111111', '#18181b'],
    },
  },
  {
    id: 'belgica',
    code: 'BEL',
    name: 'BÉLGICA',
    flagColors: ['#111827', '#facc15', '#dc2626'],
    superShot: 'rubik',
    superShotName: 'TIRO CUBO DE RUBIK',
    stats: { speed: 4, power: 5, toughness: 4 },
    kit: {
      jerseyPrimary: '#991b1b',
      jerseyAccent: '#facc15',
      shortsColor: '#111827',
      socksColor: '#991b1b',
      bootsColor: '#111827',
      gkJersey: '#38bdf8',
      gkShorts: '#0369a1',
      captainAccessory: 'none',
      captainAccessoryColor: '#facc15',
      skins: ['#f5cba7', '#8d5524', '#f1c27d', '#f5cba7', '#6b3e1a', '#f1c27d'],
      hairColors: ['#ca8a04', '#111111', '#78350f', '#ca8a04', '#111111', '#3f2305'],
    },
  },
  {
    id: 'suiza',
    code: 'SUI',
    name: 'SUIZA',
    flagColors: ['#dc2626', '#ffffff', '#dc2626'],
    superShot: 'octopus',
    superShotName: 'TIRO PULPO',
    stats: { speed: 4, power: 4, toughness: 5 },
    kit: {
      jerseyPrimary: '#ef4444',
      jerseyAccent: '#ffffff',
      shortsColor: '#ffffff',
      socksColor: '#ef4444',
      bootsColor: '#111827',
      gkJersey: '#facc15',
      gkShorts: '#713f12',
      captainAccessory: 'none',
      captainAccessoryColor: '#ffffff',
      skins: ['#f5cba7', '#f1c27d', '#8d5524', '#f5cba7', '#e0ac69', '#f1c27d'],
      hairColors: ['#78350f', '#ca8a04', '#111111', '#3f2305', '#18181b', '#78350f'],
    },
  },
  {
    id: 'senegal',
    code: 'SEN',
    name: 'SENEGAL',
    flagColors: ['#16a34a', '#facc15', '#dc2626'],
    superShot: 'rhino',
    superShotName: 'TIRO RINOCERONTE',
    stats: { speed: 5, power: 4, toughness: 5 },
    kit: {
      jerseyPrimary: '#f8fafc',
      jerseyAccent: '#16a34a',
      shortsColor: '#16a34a',
      socksColor: '#facc15',
      bootsColor: '#111827',
      gkJersey: '#f97316',
      gkShorts: '#7c2d12',
      captainAccessory: 'headband',
      captainAccessoryColor: '#16a34a',
      skins: ['#6b3e1a', '#522e12', '#8d5524', '#6b3e1a', '#522e12', '#8d5524'],
      hairColors: ['#111111', '#111111', '#18181b', '#111111', '#111111', '#18181b'],
    },
  },
  {
    id: 'australia',
    code: 'AUS',
    name: 'AUSTRALIA',
    flagColors: ['#facc15', '#15803d', '#1d4ed8'],
    superShot: 'shark',
    superShotName: 'TIRO TIBURÓN',
    stats: { speed: 4, power: 4, toughness: 5 },
    kit: {
      jerseyPrimary: '#eab308',
      jerseyAccent: '#15803d',
      shortsColor: '#15803d',
      socksColor: '#ffffff',
      bootsColor: '#111827',
      gkJersey: '#a855f7',
      gkShorts: '#4c1d95',
      captainAccessory: 'cap',
      captainAccessoryColor: '#15803d',
      skins: ['#f5cba7', '#f1c27d', '#e0ac69', '#f5cba7', '#f1c27d', '#d99b66'],
      hairColors: ['#ca8a04', '#78350f', '#3f2305', '#ca8a04', '#18181b', '#78350f'],
    },
  },
];

const TEAM_HAIRSTYLES: Record<string, HairStyle[]> = {
  colombia: ['bald', 'afro', 'receding', 'dreads', 'mullet', 'receding'],
  brasil: ['bald', 'dreads', 'mohawk', 'afro', 'ponytail', 'mohawk'],
  japon: ['sidepart', 'spiky', 'ponytail', 'buzz', 'quiff', 'spiky'],
  alemania: ['buzz', 'bald', 'receding', 'mullet', 'quiff', 'quiff'],
  argentina: ['mullet', 'sidepart', 'spiky', 'bald', 'quiff', 'sidepart'],
  espana: ['quiff', 'buzz', 'ponytail', 'receding', 'sidepart', 'quiff'],
  mexico: ['bald', 'mohawk', 'afro', 'receding', 'buzz', 'spiky'],
  italia: ['sidepart', 'ponytail', 'quiff', 'bald', 'mullet', 'ponytail'],
  francia: ['buzz', 'dreads', 'afro', 'quiff', 'bald', 'buzz'],
  inglaterra: ['quiff', 'sidepart', 'buzz', 'afro', 'spiky', 'receding'],
  portugal: ['quiff', 'spiky', 'bald', 'sidepart', 'dreads', 'quiff'],
  paises_bajos: ['dreads', 'ponytail', 'quiff', 'bald', 'buzz', 'spiky'],
  uruguay: ['quiff', 'mullet', 'buzz', 'spiky', 'sidepart', 'ponytail'],
  usa: ['buzz', 'afro', 'quiff', 'spiky', 'dreads', 'sidepart'],
  marruecos: ['buzz', 'quiff', 'receding', 'bald', 'sidepart', 'spiky'],
  croacia: ['long', 'quiff', 'buzz', 'sidepart', 'bald', 'mullet'],
};

const TEAM_BEARDS: Record<string, BeardStyle[]> = {
  colombia: ['full', 'none', 'goatee', 'stubble', 'none', 'goatee'],
  brasil: ['full', 'stubble', 'none', 'none', 'goatee', 'stubble'],
  japon: ['none', 'none', 'stubble', 'full', 'none', 'none'],
  alemania: ['stubble', 'full', 'goatee', 'none', 'stubble', 'none'],
  argentina: ['full', 'stubble', 'none', 'full', 'goatee', 'stubble'],
  espana: ['stubble', 'full', 'none', 'goatee', 'stubble', 'full'],
  mexico: ['full', 'goatee', 'none', 'goatee', 'stubble', 'goatee'],
  italia: ['stubble', 'none', 'goatee', 'full', 'stubble', 'stubble'],
  francia: ['stubble', 'full', 'none', 'goatee', 'full', 'stubble'],
  inglaterra: ['stubble', 'none', 'full', 'stubble', 'none', 'goatee'],
  portugal: ['stubble', 'goatee', 'full', 'none', 'stubble', 'none'],
  paises_bajos: ['full', 'stubble', 'none', 'full', 'goatee', 'stubble'],
  marruecos: ['full', 'full', 'stubble', 'goatee', 'full', 'stubble'],
  croacia: ['stubble', 'none', 'full', 'stubble', 'goatee', 'none'],
};

const FEMALE_HAIRSTYLES: HairStyle[] = ['ponytail', 'long', 'bun', 'pigtails', 'braids', 'ponytail'];

export function buildPlayerCosmetics(
  team: TeamDef,
  slotIndex: number,
  isKeeper: boolean,
  isCaptain: boolean,
  division: GenderDivision = 'male'
): PlayerCosmetics {
  const maleStyles = TEAM_HAIRSTYLES[team.id] ?? [
    'bald',
    'afro',
    'receding',
    'ponytail',
    'dreads',
    'spiky',
  ];
  const teamBeards = TEAM_BEARDS[team.id] ?? ['full', 'none', 'goatee', 'stubble', 'none', 'none'];
  const isFemale = division === 'female';
  return {
    gender: division,
    skin: team.kit.skins[slotIndex % team.kit.skins.length],
    hairColor: team.kit.hairColors[slotIndex % team.kit.hairColors.length],
    hairStyle: isFemale
      ? FEMALE_HAIRSTYLES[slotIndex % FEMALE_HAIRSTYLES.length]
      : maleStyles[slotIndex % maleStyles.length],
    beard: isFemale ? 'none' : teamBeards[slotIndex % teamBeards.length],
    jerseyPrimary: isKeeper ? team.kit.gkJersey : team.kit.jerseyPrimary,
    jerseyAccent: team.kit.jerseyAccent,
    shortsColor: isKeeper ? team.kit.gkShorts : team.kit.shortsColor,
    socksColor: team.kit.socksColor,
    bootsColor: team.kit.bootsColor,
    accessory: isCaptain ? (isFemale ? 'bow' : team.kit.captainAccessory) : 'none',
    accessoryColor: team.kit.captainAccessoryColor,
    skinStyle: '8bit',
  };
}
