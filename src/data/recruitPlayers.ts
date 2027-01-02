import type {
  BeardStyle,
  GenderDivision,
  HairStyle,
  HeadAccessory,
  SuperShotType,
} from './teams';

export type RecruitRarity = 'comun' | 'raro' | 'epico' | 'legendario';
export type RecruitCurrency = 'coins' | 'diamonds';

export type RecruitTraitId =
  | 'speed'
  | 'power'
  | 'tank'
  | 'keeper'
  | 'combo'
  | 'brawler'
  | 'dribbler'
  | 'medic'
  | 'slide'
  | 'sniper';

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
    desc: '+22% potencia de tiro y pase',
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
    desc: 'Vuela más lejos (+3px), recupera vida cada 15s y +28 aguante',
  },
  combo: {
    id: 'combo',
    emoji: '🌪️',
    label: 'Maestro Batidora',
    desc: 'Carga Súper Tiro +30% más rápido',
  },
  brawler: {
    id: 'brawler',
    emoji: '🥊',
    label: 'Noqueador',
    desc: '+35% daño en golpes/barridas y +15 aguante',
  },
  dribbler: {
    id: 'dribbler',
    emoji: '🌀',
    label: 'Regateador',
    desc: '+14% velocidad ágil y +10% potencia de pase/tiro',
  },
  medic: {
    id: 'medic',
    emoji: '💚',
    label: 'Recuperación',
    desc: 'Se levanta del KO 40% más rápido y +18 aguante',
  },
  slide: {
    id: 'slide',
    emoji: '🦅',
    label: 'Cazador Pro',
    desc: 'Barrida y agarre +22% más largos y +10% velocidad',
  },
  sniper: {
    id: 'sniper',
    emoji: '🎯',
    label: 'Francotirador',
    desc: '+16% potencia, +10% velocidad y +14 aguante',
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
  /** Precio alternativo instantáneo en 💎 Diamantes (para fichajes Raros en ⚽ Balones) */
  altDiamondPrice?: number;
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
  // =========================================================================
  // --- FICHAJES MASCULINOS (♂) — Exclusivos para equipo Masculino (10) ---
  // =========================================================================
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
    id: 'rec_m_diego',
    name: 'Diego',
    nickname: 'Halcón',
    gender: 'male',
    trait: 'slide',
    superShot: 'eagle',
    recommendedSlot: 2,
    price: 24,
    currency: 'coins',
    rarity: 'raro',
    look: {
      skin: '#e0a978',
      hairStyle: 'quiff',
      hairColor: '#78350f',
      beard: 'stubble',
      accessory: 'shades',
      accessoryColor: '#f59e0b',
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
    id: 'rec_m_sam',
    name: 'Sam',
    nickname: 'Raíz Férrea',
    gender: 'male',
    trait: 'medic',
    superShot: 'leaf',
    recommendedSlot: 3,
    price: 26,
    currency: 'coins',
    rarity: 'epico',
    look: {
      skin: '#c68652',
      hairStyle: 'afro',
      hairColor: '#14532d',
      beard: 'none',
      accessory: 'headband',
      accessoryColor: '#22c55e',
    },
  },
  {
    id: 'rec_m_marco',
    name: 'Marco',
    nickname: 'Roca Viva',
    gender: 'male',
    trait: 'brawler',
    superShot: 'rock',
    recommendedSlot: 2,
    price: 28,
    currency: 'coins',
    rarity: 'epico',
    look: {
      skin: '#8d5524',
      hairStyle: 'bald',
      hairColor: '#111827',
      beard: 'full',
      accessory: 'headband',
      accessoryColor: '#dc2626',
    },
  },
  {
    id: 'rec_m_leo',
    name: 'Leo',
    nickname: 'Tornado',
    gender: 'male',
    trait: 'dribbler',
    superShot: 'wind',
    recommendedSlot: 4,
    price: 28,
    currency: 'coins',
    rarity: 'epico',
    look: {
      skin: '#f2c49b',
      hairStyle: 'mullet',
      hairColor: '#06b6d4',
      beard: 'none',
      accessory: 'shades',
      accessoryColor: '#38bdf8',
    },
  },
  {
    id: 'rec_m_lucas',
    name: 'Lucas',
    nickname: 'Tiburón',
    gender: 'male',
    trait: 'power',
    superShot: 'shark',
    recommendedSlot: 4,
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
    id: 'rec_m_kairo',
    name: 'Kairo',
    nickname: 'Onda Kame',
    gender: 'male',
    trait: 'sniper',
    superShot: 'kame',
    recommendedSlot: 4,
    price: 3,
    currency: 'diamonds',
    rarity: 'legendario',
    look: {
      skin: '#f7d5b5',
      hairStyle: 'spiky',
      hairColor: '#38bdf8',
      beard: 'none',
      accessory: 'headband',
      accessoryColor: '#facc15',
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

  // =========================================================================
  // --- FICHAJES FEMENINOS (♀) — Exclusivos para equipo Femenino (10) ---
  // =========================================================================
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
    id: 'rec_f_lucia',
    name: 'Lucía',
    nickname: 'Águila Real',
    gender: 'female',
    trait: 'slide',
    superShot: 'eagle',
    recommendedSlot: 2,
    price: 24,
    currency: 'coins',
    rarity: 'raro',
    look: {
      skin: '#e0a978',
      hairStyle: 'ponytail',
      hairColor: '#92400e',
      beard: 'none',
      accessory: 'shades',
      accessoryColor: '#f59e0b',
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
    id: 'rec_f_clara',
    name: 'Clara',
    nickname: 'Selva Viva',
    gender: 'female',
    trait: 'medic',
    superShot: 'leaf',
    recommendedSlot: 3,
    price: 26,
    currency: 'coins',
    rarity: 'epico',
    look: {
      skin: '#c68652',
      hairStyle: 'long',
      hairColor: '#16a34a',
      beard: 'none',
      accessory: 'headband',
      accessoryColor: '#4ade80',
    },
  },
  {
    id: 'rec_f_nadia',
    name: 'Nadia',
    nickname: 'Furia',
    gender: 'female',
    trait: 'brawler',
    superShot: 'rock',
    recommendedSlot: 2,
    price: 28,
    currency: 'coins',
    rarity: 'epico',
    look: {
      skin: '#8d5524',
      hairStyle: 'braids',
      hairColor: '#dc2626',
      beard: 'none',
      accessory: 'headband',
      accessoryColor: '#f97316',
    },
  },
  {
    id: 'rec_f_mia',
    name: 'Mía',
    nickname: 'Brisa',
    gender: 'female',
    trait: 'dribbler',
    superShot: 'wind',
    recommendedSlot: 4,
    price: 28,
    currency: 'coins',
    rarity: 'epico',
    look: {
      skin: '#f2c49b',
      hairStyle: 'ponytail',
      hairColor: '#22d3ee',
      beard: 'none',
      accessory: 'shades',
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
    recommendedSlot: 4,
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
    id: 'rec_f_aiko',
    name: 'Aiko',
    nickname: 'Prisma',
    gender: 'female',
    trait: 'sniper',
    superShot: 'prism',
    recommendedSlot: 4,
    price: 3,
    currency: 'diamonds',
    rarity: 'legendario',
    look: {
      skin: '#f7d5b5',
      hairStyle: 'pigtails',
      hairColor: '#a855f7',
      beard: 'none',
      accessory: 'bow',
      accessoryColor: '#38bdf8',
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

// Economía de Fichajes:
// - Raros (3 por división): 2.500 ⚽ Balones ó 3 💎 Diamantes al instante
// - Épicos (5 por división, incluye Arquero Épico): exclusivos de 5 💎 Diamantes
// - Legendarios (2 por división): exclusivos de 8 💎 Diamantes
for (const rec of RECRUIT_PLAYERS) {
  if (rec.rarity === 'raro') {
    rec.currency = 'coins';
    rec.price = 2500;
    rec.altDiamondPrice = 3;
  } else if (rec.rarity === 'epico') {
    rec.currency = 'diamonds';
    rec.price = 5;
    rec.altDiamondPrice = undefined;
  } else {
    rec.currency = 'diamonds';
    rec.price = 8;
    rec.altDiamondPrice = undefined;
  }
}

export function getRecruitById(id: string | null | undefined): RecruitPlayerDef | undefined {
  if (!id) return undefined;
  return RECRUIT_PLAYERS.find((r) => r.id === id);
}
