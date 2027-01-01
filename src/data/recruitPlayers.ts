import type {
  BeardStyle,
  GenderDivision,
  HairStyle,
  HeadAccessory,
  SuperShotType,
} from './teams';

export type RecruitRarity = 'comun' | 'raro' | 'epico' | 'legendario';
export type RecruitCurrency = 'coins' | 'diamonds';

export type RecruitTraitId = 'speed' | 'power' | 'tank' | 'keeper' | 'combo';

export interface RecruitTraitDef {
  id: RecruitTraitId;
  emoji: string;
  label: string;
  desc: string;
}

export const RECRUIT_TRAITS: Record<RecruitTraitId, RecruitTraitDef> = {
  speed: {
    id: 'speed',
    emoji: '⚡',
    label: 'Velocista',
    desc: '+18% velocidad en cancha',
  },
  power: {
    id: 'power',
    emoji: '💥',
    label: 'Cañonero',
    desc: '+22% potencia de tiro',
  },
  tank: {
    id: 'tank',
    emoji: '🛡️',
    label: 'Muralla',
    desc: '+28 aguante extra (difícil de noquear)',
  },
  keeper: {
    id: 'keeper',
    emoji: '🧤',
    label: 'Manos de Acero',
    desc: 'Reflejos de arquero élite y +28 aguante',
  },
  combo: {
    id: 'combo',
    emoji: '🌪️',
    label: 'Maestro Batidora',
    desc: 'Carga Súper Tiro +30% más rápido',
  },
};

export interface LineupSlotDef {
  index: number;
  code: string;
  label: string;
  emoji: string;
  role: 'gk' | 'def' | 'mid' | 'captain';
}

export const LINEUP_SLOTS: LineupSlotDef[] = [
  { index: 0, code: 'GK', label: 'Arquero', emoji: '🧤', role: 'gk' },
  { index: 1, code: 'DF1', label: 'Defensa Izq', emoji: '🛡️', role: 'def' },
  { index: 2, code: 'DF2', label: 'Defensa Der', emoji: '🛡️', role: 'def' },
  { index: 3, code: 'MF1', label: 'Medio Izq', emoji: '⚙️', role: 'mid' },
  { index: 4, code: 'MF2', label: 'Medio Der', emoji: '⚙️', role: 'mid' },
  { index: 5, code: 'CAP', label: 'Capitán', emoji: '👑', role: 'captain' },
];

export interface RecruitPlayerDef {
  id: string;
  name: string;
  nickname: string;
  gender: GenderDivision;
  trait: RecruitTraitId;
  superShot: SuperShotType;
  recommendedSlot: number; // 0..5
  price: number;
  currency: RecruitCurrency;
  rarity: RecruitRarity;
  look: {
    skin: string;
    hairStyle: HairStyle;
    hairColor: string;
    beard: BeardStyle;
    accessory: HeadAccessory;
    accessoryColor: string;
  };
}

export const RECRUIT_PLAYERS: RecruitPlayerDef[] = [
  // --- FICHAJES MASCULINOS (♂) ---
  {
    id: 'rec_m_mateo',
    name: 'Mateo',
    nickname: 'El Rayo',
    gender: 'male',
    trait: 'speed',
    superShot: 'lightning',
    recommendedSlot: 3,
    price: 20,
    currency: 'coins',
    rarity: 'raro',
    look: {
      skin: '#e0a978',
      hairStyle: 'spiky',
      hairColor: '#facc15',
      beard: 'none',
      accessory: 'headband',
      accessoryColor: '#38bdf8',
    },
  },
  {
    id: 'rec_m_dante',
    name: 'Dante',
    nickname: 'Muralla',
    gender: 'male',
    trait: 'tank',
    superShot: 'rhino',
    recommendedSlot: 1,
    price: 22,
    currency: 'coins',
    rarity: 'raro',
    look: {
      skin: '#a96c42',
      hairStyle: 'mohawk',
      hairColor: '#1f2937',
      beard: 'full',
      accessory: 'none',
      accessoryColor: '#ef4444',
    },
  },
  {
    id: 'rec_m_bruno',
    name: 'Bruno',
    nickname: 'Guante de Oro',
    gender: 'male',
    trait: 'keeper',
    superShot: 'freeze',
    recommendedSlot: 0,
    price: 25,
    currency: 'coins',
    rarity: 'epico',
    look: {
      skin: '#f2c49b',
      hairStyle: 'quiff',
      hairColor: '#0284c7',
      beard: 'stubble',
      accessory: 'cap',
      accessoryColor: '#0ea5e9',
    },
  },
  {
    id: 'rec_m_lucas',
    name: 'Lucas',
    nickname: 'Tiburón',
    gender: 'male',
    trait: 'power',
    superShot: 'shark',
    recommendedSlot: 5,
    price: 30,
    currency: 'coins',
    rarity: 'epico',
    look: {
      skin: '#d49a6a',
      hairStyle: 'dreads',
      hairColor: '#111827',
      beard: 'goatee',
      accessory: 'shades',
      accessoryColor: '#06b6d4',
    },
  },
  {
    id: 'rec_m_zack',
    name: 'Zack',
    nickname: 'Dragón',
    gender: 'male',
    trait: 'combo',
    superShot: 'dragon',
    recommendedSlot: 5,
    price: 4,
    currency: 'diamonds',
    rarity: 'legendario',
    look: {
      skin: '#f7d5b5',
      hairStyle: 'spiky',
      hairColor: '#ef4444',
      beard: 'none',
      accessory: 'crown',
      accessoryColor: '#facc15',
    },
  },

  // --- FICHAJES FEMENINOS (♀) ---
  {
    id: 'rec_f_valeria',
    name: 'Valeria',
    nickname: 'Centella',
    gender: 'female',
    trait: 'speed',
    superShot: 'lightning',
    recommendedSlot: 3,
    price: 20,
    currency: 'coins',
    rarity: 'raro',
    look: {
      skin: '#e0a978',
      hairStyle: 'ponytail',
      hairColor: '#38bdf8',
      beard: 'none',
      accessory: 'headband',
      accessoryColor: '#facc15',
    },
  },
  {
    id: 'rec_f_sofia',
    name: 'Sofía',
    nickname: 'Titán',
    gender: 'female',
    trait: 'tank',
    superShot: 'rubik',
    recommendedSlot: 1,
    price: 22,
    currency: 'coins',
    rarity: 'raro',
    look: {
      skin: '#a96c42',
      hairStyle: 'braids',
      hairColor: '#1f2937',
      beard: 'none',
      accessory: 'none',
      accessoryColor: '#a855f7',
    },
  },
  {
    id: 'rec_f_elena',
    name: 'Elena',
    nickname: 'Escudo',
    gender: 'female',
    trait: 'keeper',
    superShot: 'freeze',
    recommendedSlot: 0,
    price: 25,
    currency: 'coins',
    rarity: 'epico',
    look: {
      skin: '#f2c49b',
      hairStyle: 'bun',
      hairColor: '#0ea5e9',
      beard: 'none',
      accessory: 'cap',
      accessoryColor: '#38bdf8',
    },
  },
  {
    id: 'rec_f_camila',
    name: 'Camila',
    nickname: 'Reina',
    gender: 'female',
    trait: 'power',
    superShot: 'heart',
    recommendedSlot: 5,
    price: 30,
    currency: 'coins',
    rarity: 'epico',
    look: {
      skin: '#d49a6a',
      hairStyle: 'long',
      hairColor: '#ec4899',
      beard: 'none',
      accessory: 'bow',
      accessoryColor: '#f43f5e',
    },
  },
  {
    id: 'rec_f_hana',
    name: 'Hana',
    nickname: 'Fénix',
    gender: 'female',
    trait: 'combo',
    superShot: 'phoenix',
    recommendedSlot: 5,
    price: 4,
    currency: 'diamonds',
    rarity: 'legendario',
    look: {
      skin: '#f7d5b5',
      hairStyle: 'pigtails',
      hairColor: '#f97316',
      beard: 'none',
      accessory: 'crown',
      accessoryColor: '#facc15',
    },
  },
];

export function getRecruitById(id: string | null | undefined): RecruitPlayerDef | undefined {
  if (!id) return undefined;
  return RECRUIT_PLAYERS.find((r) => r.id === id);
}
