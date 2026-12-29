export type SuperShotType =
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
  | 'heart';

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

export type SkinStyle = '8bit' | 'hd' | 'hd_legend';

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
}

export interface TeamDef {
  id: string;
  code: string;
  name: string;
  flagColors: [string, string, string];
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
