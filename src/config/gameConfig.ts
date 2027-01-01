export const GAME_CONFIG = {
  // Resolución interna panorámica 16:9 pixel-perfect (ideal móvil horizontal y PC)
  CANVAS_W: 426,
  CANVAS_H: 240,
  HUD_H: 42,
  VIEW_H: 198, // CANVAS_H - HUD_H

  // Dimensiones del campo en coordenadas del mundo
  WORLD_W: 780,
  WORLD_H: 260,
  FIELD_LEFT: 58,
  FIELD_RIGHT: 722,
  FIELD_TOP: 24,
  FIELD_BOTTOM: 236,

  // Arcos (porterías)
  GOAL_TOP: 94,
  GOAL_BOTTOM: 166,
  GOAL_HEIGHT: 36,
  GOAL_DEPTH: 28,

  // Partido
  HALF_DURATION_SEC: 120, // 2:00 minutos por tiempo

  // Carga de barra de Súper Tiro (0..100, cargada por capitán Y compañeros)
  SUPER_MAX: 100,
  SUPER_GAIN_PASS: 10,
  SUPER_GAIN_STEAL: 14,
  SUPER_GAIN_HIT: 16,
  SUPER_GAIN_KO: 28,
  SUPER_GAIN_DRIBBLE_PER_SEC: 13,

  // Física 2.5D
  GRAVITY: 400,
  PLAYER_JUMP_VEL: 88, // Punto dulce: un poco más alto (~18px) y cómodo para batidora/chilena
  PLAYER_JUMP_BALL_VEL: 92, // Salto con balón (~19.5px)
  PLAYER_JUMP_GRAVITY: 230, // Caída suave para buen control aéreo
  PLAYER_JUMP_APEX_THRESHOLD: 40, // Ventana amplia sostenida en la cima del salto
  PLAYER_JUMP_APEX_MULT: 0.42, // Más tiempo flotando en la cima para activar fácil la Batidora o golpe aéreo!
  BALL_RADIUS: 4.5,
  BALL_GROUND_FRICTION: 0.978,
  BALL_AIR_DRAG: 0.994,
  BALL_BOUNCE: 0.62,

  // Jugadores (3 golpes aprox. -> KO)
  PLAYER_RADIUS: 8,
  KO_DURATION: 4.5,
  SLIDE_DURATION: 0.46,
  SHOULDER_DURATION: 0.32,
} as const;

export type TacticId = 'offensive' | 'balanced' | 'defensive';

export interface TacticDef {
  id: TacticId;
  name: string;
  desc: string;
  forwardBias: number;
  pressAggression: number;
  passRate: number;
}

export const TACTICS: TacticDef[] = [
  {
    id: 'offensive',
    name: 'ATAQUE TOTAL',
    desc: 'Tus compañeros suben, golpean y rematan más',
    forwardBias: 55,
    pressAggression: 0.85,
    passRate: 0.42,
  },
  {
    id: 'balanced',
    name: 'EQUILIBRADA',
    desc: 'Buen balance entre pase, centro y marca',
    forwardBias: 0,
    pressAggression: 0.65,
    passRate: 0.65,
  },
  {
    id: 'defensive',
    name: 'MURALLA',
    desc: 'Defensa cerrada y contragolpe rápido',
    forwardBias: -55,
    pressAggression: 0.5,
    passRate: 0.78,
  },
];

export type DifficultyId = 'easy' | 'normal' | 'hard' | 'legend';

export interface DifficultyDef {
  id: DifficultyId;
  label: string;
  color: string;
  speedScale: number;
  chasers: number;
  thinkMin: number;
  thinkRand: number;
  pressAggression: number;
  skillRate: number;
  interceptSuper: boolean;
}

export const DIFFICULTIES: DifficultyDef[] = [
  {
    id: 'easy',
    label: '🟢 FÁCIL',
    color: '#22c55e',
    speedScale: 0.92,
    chasers: 1,
    thinkMin: 0.52,
    thinkRand: 0.34,
    pressAggression: 0.45,
    skillRate: 0.22,
    interceptSuper: false,
  },
  {
    id: 'normal',
    label: '🟡 NORMAL',
    color: '#eab308',
    speedScale: 1.08,
    chasers: 2,
    thinkMin: 0.32,
    thinkRand: 0.22,
    pressAggression: 0.68,
    skillRate: 0.46,
    interceptSuper: true,
  },
  {
    id: 'hard',
    label: '🔴 DIFÍCIL',
    color: '#ef4444',
    speedScale: 1.2,
    chasers: 2,
    thinkMin: 0.19,
    thinkRand: 0.13,
    pressAggression: 0.86,
    skillRate: 0.72,
    interceptSuper: true,
  },
  {
    id: 'legend',
    label: '💀 LEYENDA',
    color: '#a855f7',
    speedScale: 1.32,
    chasers: 3,
    thinkMin: 0.11,
    thinkRand: 0.08,
    pressAggression: 0.96,
    skillRate: 0.92,
    interceptSuper: true,
  },
];

export function getDifficultyById(id: DifficultyId): DifficultyDef {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1];
}
