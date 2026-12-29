import type { BeardStyle, HairStyle, HeadAccessory, SkinStyle, SuperShotType } from './teams';

export type ShopCategory = 'skin' | 'hair' | 'accessory' | 'kit' | 'supershot';

export interface ShopItem {
  id: string;
  category: ShopCategory;
  name: string;
  desc: string;
  price: number;
  rarity: 'comun' | 'epico' | 'legendario';
  badge: string;
  // Payloads opcionales según categoría
  skinStyle?: SkinStyle;
  hairStyle?: HairStyle;
  beard?: BeardStyle;
  accessory?: HeadAccessory;
  accessoryColor?: string;
  kitOverride?: {
    jerseyPrimary: string;
    jerseyAccent: string;
    shortsColor: string;
    socksColor: string;
    bootsColor: string;
  };
  superShot?: SuperShotType;
}

export const SHOP_CATALOG: ShopItem[] = [
  // --- SKINS VISUALES (8-bit vs 2D HD!) ---
  {
    id: 'skin_8bit',
    category: 'skin',
    name: '8-bit Clásico',
    desc: 'Estilo pixel-art retro original',
    price: 0,
    rarity: 'comun',
    badge: '🕹️',
    skinStyle: '8bit',
  },
  {
    id: 'skin_hd',
    category: 'skin',
    name: 'Skin 2D HD Pro',
    desc: 'Textura suave, sombreado y brazos HD',
    price: 120,
    rarity: 'epico',
    badge: '✨',
    skinStyle: 'hd',
  },
  {
    id: 'skin_hd_legend',
    category: 'skin',
    name: 'Skin 2D HD Legendario',
    desc: 'Textura 2D HD + aura dorada brillante',
    price: 260,
    rarity: 'legendario',
    badge: '👑',
    skinStyle: 'hd_legend',
  },

  // --- CORTES DE PELO Y BARBAS ---
  {
    id: 'hair_default',
    category: 'hair',
    name: 'Corte del Equipo',
    desc: 'Usa el look original de tu selección',
    price: 0,
    rarity: 'comun',
    badge: '⚽',
  },
  {
    id: 'hair_dayro',
    category: 'hair',
    name: 'Estilo Dayro',
    desc: 'Entradas marcadas + candado goleador',
    price: 70,
    rarity: 'epico',
    badge: '🔥',
    hairStyle: 'receding',
    beard: 'goatee',
  },
  {
    id: 'hair_bald_beard',
    category: 'hair',
    name: 'Calvo + Barba Tupida',
    desc: 'Cabeza brillante con barba intimidante',
    price: 80,
    rarity: 'epico',
    badge: '🧔',
    hairStyle: 'bald',
    beard: 'full',
  },
  {
    id: 'hair_afro',
    category: 'hair',
    name: 'Afro Clásico 90s',
    desc: 'Melena voluminosa leyenda sudamericana',
    price: 90,
    rarity: 'epico',
    badge: '🌟',
    hairStyle: 'afro',
    beard: 'stubble',
  },
  {
    id: 'hair_mohawk',
    category: 'hair',
    name: 'Cresta Mohicana',
    desc: 'Estilo callejero agresivo',
    price: 85,
    rarity: 'epico',
    badge: '⚡',
    hairStyle: 'mohawk',
    beard: 'none',
  },
  {
    id: 'hair_dreads',
    category: 'hair',
    name: 'Rastas Callejeras',
    desc: 'Trenzas cayendo con estilo',
    price: 95,
    rarity: 'epico',
    badge: '🎵',
    hairStyle: 'dreads',
    beard: 'goatee',
  },

  // --- ACCESORIOS ---
  {
    id: 'acc_default',
    category: 'accessory',
    name: 'Accesorio Base',
    desc: 'Accesorio por defecto del capitán',
    price: 0,
    rarity: 'comun',
    badge: '🎀',
  },
  {
    id: 'acc_band_gold',
    category: 'accessory',
    name: 'Banda Ninja Dorada',
    desc: 'Cinta dorada ondeando al correr',
    price: 65,
    rarity: 'epico',
    badge: '🥇',
    accessory: 'headband',
    accessoryColor: '#facc15',
  },
  {
    id: 'acc_cap_neon',
    category: 'accessory',
    name: 'Gorra Urbana Neón',
    desc: 'Gorra street verde neón',
    price: 85,
    rarity: 'epico',
    badge: '🧢',
    accessory: 'cap',
    accessoryColor: '#22c55e',
  },
  {
    id: 'acc_shades',
    category: 'accessory',
    name: 'Gafas Cyber',
    desc: 'Lentes oscuros con reflejo celeste',
    price: 110,
    rarity: 'legendario',
    badge: '🕶️',
    accessory: 'shades',
    accessoryColor: '#0f172a',
  },

  // --- UNIFORMES ESPECIALES ---
  {
    id: 'kit_default',
    category: 'kit',
    name: 'Uniforme Selección',
    desc: 'Camiseta oficial de tu país elegido',
    price: 0,
    rarity: 'comun',
    badge: '👕',
  },
  {
    id: 'kit_gold',
    category: 'kit',
    name: 'Edición Campeón Oro',
    desc: 'Negro y dorado de lujo con guayos oro',
    price: 150,
    rarity: 'legendario',
    badge: '🏆',
    kitOverride: {
      jerseyPrimary: '#111827',
      jerseyAccent: '#facc15',
      shortsColor: '#0f172a',
      socksColor: '#facc15',
      bootsColor: '#eab308',
    },
  },
  {
    id: 'kit_cyber',
    category: 'kit',
    name: 'Cyber Neón',
    desc: 'Azul eléctrico y fucsia fosforescente',
    price: 130,
    rarity: 'epico',
    badge: '💠',
    kitOverride: {
      jerseyPrimary: '#0ea5e9',
      jerseyAccent: '#f43f5e',
      shortsColor: '#0f172a',
      socksColor: '#38bdf8',
      bootsColor: '#f43f5e',
    },
  },
  {
    id: 'kit_volcano',
    category: 'kit',
    name: 'Fuego Volcán',
    desc: 'Rojo intenso con franja naranja lava',
    price: 120,
    rarity: 'epico',
    badge: '🌋',
    kitOverride: {
      jerseyPrimary: '#b91c1c',
      jerseyAccent: '#fb923c',
      shortsColor: '#1c1917',
      socksColor: '#fb923c',
      bootsColor: '#facc15',
    },
  },

  // --- SÚPER TIROS EQUIPABLES ---
  {
    id: 'shot_default',
    category: 'supershot',
    name: 'Tiro de tu Selección',
    desc: 'Usa el súper tiro natural de tu país',
    price: 0,
    rarity: 'comun',
    badge: '⚡',
  },
  {
    id: 'shot_shark',
    category: 'supershot',
    name: 'Tiro Tiburón',
    desc: 'Cabeza de tiburón mordiendo con dientes',
    price: 110,
    rarity: 'epico',
    badge: '🦈',
    superShot: 'shark',
  },
  {
    id: 'shot_dragon',
    category: 'supershot',
    name: 'Tiro Dragón',
    desc: 'Cabeza de dragón serpenteando en fuego',
    price: 160,
    rarity: 'legendario',
    badge: '🐉',
    superShot: 'dragon',
  },
  {
    id: 'shot_freeze',
    category: 'supershot',
    name: 'Tiro Congelador',
    desc: 'Congela a defensas y arquero en hielo',
    price: 150,
    rarity: 'legendario',
    badge: '❄️',
    superShot: 'freeze',
  },
  {
    id: 'shot_rubik',
    category: 'supershot',
    name: 'Tiro Cubo de Rubik',
    desc: 'Cubo 3×3 girando con saltos de 90°',
    price: 140,
    rarity: 'epico',
    badge: '🧩',
    superShot: 'rubik',
  },
  {
    id: 'shot_rocket',
    category: 'supershot',
    name: 'Tiro Cohete',
    desc: 'Arranca lento y prende turbo explosivo',
    price: 135,
    rarity: 'epico',
    badge: '🚀',
    superShot: 'rocket',
  },
  {
    id: 'shot_bomb',
    category: 'supershot',
    name: 'Tiro Bomba',
    desc: 'Explota en el área mandando a volar rivales',
    price: 155,
    rarity: 'legendario',
    badge: '💣',
    superShot: 'bomb',
  },
];
