export type PitchId = 'grass' | 'rocks' | 'ice' | 'sand' | 'storm';

export interface PitchRock {
  x: number;
  y: number;
  r: number;
}

export interface SandPit {
  x: number;
  y: number;
  r: number;
}

export interface RainPuddle {
  x: number;
  y: number;
  r: number;
}

export interface PitchDef {
  id: PitchId;
  name: string;
  emoji: string;
  desc: string;
  stripeLight: string;
  stripeDark: string;
  lineColor: string;
  wallTrim: string;
  /** Factor de velocidad de jugadores (1 = normal, <1 arena pesada) */
  speedScale: number;
  /** Inercia / derrape (1 = giro instantáneo, <1 patina como hielo) */
  traction: number;
  /** Fricción del balón en el suelo */
  ballFriction: number;
  /** Piedras físicas en la cancha que hacen tropezar y desvían el balón */
  rocks: PitchRock[];
}

export const PITCHES: PitchDef[] = [
  {
    id: 'grass',
    name: 'CÉSPED PRO',
    emoji: '🌿',
    desc: 'Cancha clásica equilibrada',
    stripeLight: '#24c436',
    stripeDark: '#1ca62c',
    lineColor: '#ffffff',
    wallTrim: '#eab308',
    speedScale: 1.0,
    traction: 1.0,
    ballFriction: 0.978,
    rocks: [],
  },
  {
    id: 'rocks',
    name: 'TIERRA Y PIEDRAS',
    emoji: '🪨',
    desc: 'Piedras que hacen tropezar y desvían el balón',
    stripeLight: '#c28c53',
    stripeDark: '#b07b44',
    lineColor: '#fef3c7',
    wallTrim: '#f97316',
    speedScale: 0.96,
    traction: 0.95,
    ballFriction: 0.968,
    rocks: [
      { x: 245, y: 78, r: 7 },
      { x: 340, y: 185, r: 8 },
      { x: 435, y: 82, r: 7 },
      { x: 525, y: 178, r: 8 },
      { x: 390, y: 128, r: 6 },
    ],
  },
  {
    id: 'ice',
    name: 'PISTA DE HIELO',
    emoji: '❄️',
    desc: 'Resbalas al frenar; barridas y agarres tienen mucho mayor alcance',
    stripeLight: '#bae6fd',
    stripeDark: '#93c5fd',
    lineColor: '#ffffff',
    wallTrim: '#38bdf8',
    speedScale: 1.05,
    traction: 0.045,
    ballFriction: 0.994,
    rocks: [],
  },
  {
    id: 'sand',
    name: 'ARENA PLAYA',
    emoji: '🏜️',
    desc: 'Los baches de arena reducen ~18% tu velocidad y frenan el balón en seco sin rebotar',
    stripeLight: '#f3d08b',
    stripeDark: '#e4be73',
    lineColor: '#fffbeb',
    wallTrim: '#ef4444',
    speedScale: 0.95,
    traction: 0.85,
    ballFriction: 0.935,
    rocks: [],
  },
  {
    id: 'storm',
    name: 'TORMENTA ELÉCTRICA',
    emoji: '⛈️',
    desc: 'Lluvia, charcos y rayos que inmovilizan 3 segundos',
    stripeLight: '#16803c',
    stripeDark: '#126b32',
    lineColor: '#e0f2fe',
    wallTrim: '#38bdf8',
    speedScale: 0.96,
    traction: 0.75,
    ballFriction: 0.985,
    rocks: [],
  },
];

export function getPitchById(id: PitchId): PitchDef {
  return PITCHES.find((p) => p.id === id) ?? PITCHES[0];
}
