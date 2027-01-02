import { GAME_CONFIG } from '../config/gameConfig';
import type { SuperShotType } from '../data/teams';
import { PITCHES, type PitchDef, type PitchRock, type RainPuddle, type SandPit } from '../data/pitches';
import {
  drawFacetedRock,
  drawOrganicPuddle,
  drawOrganicSandPit,
  drawStadiumFloodlights,
  getPitchSurfaceCanvas,
} from './ArenaTextures';

export { drawStadiumFloodlights };

export interface SurfaceParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface ImpactEffect {
  x: number;
  y: number;
  z: number;
  color: string;
  accent: string;
  life: number;
  maxLife: number;
  scale: number;
  label?: string;
}

export interface MeteorCrater {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  kind?: 'meteor' | 'bomb';
}

export interface TornadoRenderState {
  x: number;
  y: number;
  radius: number;
}

export interface LightningRenderState {
  puddleIndex: number;
  phase: 'warn' | 'strike';
  timer: number;
}

export interface BallRenderState {
  x: number;
  y: number;
  z: number;
  vx?: number;
  spin: number;
  superType: SuperShotType | null;
  superTimer?: number;
  superBonusLevel?: number;
  portalUsed?: boolean;
  trail: Array<{ x: number; y: number; z: number }>;
  /** Punto exacto desde donde se disparó el Súper Tiro (para rayos continuos que crecen hacia adelante!) */
  originX?: number;
  originY?: number;
}

export function drawPitch(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  netRippleLeft: number,
  netRippleRight: number,
  pitch: PitchDef = PITCHES[0],
  activeRocks?: PitchRock[],
  activeSandPits?: SandPit[],
  activePuddles?: RainPuddle[],
  lightning?: LightningRenderState | null,
  hypeMode = false
): void {
  const {
    FIELD_LEFT,
    FIELD_RIGHT,
    FIELD_TOP,
    FIELD_BOTTOM,
    GOAL_TOP,
    GOAL_BOTTOM,
    GOAL_DEPTH,
  } = GAME_CONFIG;

  // Fondo exterior oscuro tipo estadio indoor
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, GAME_CONFIG.CANVAS_W, GAME_CONFIG.VIEW_H);

  // Superficie HD texturizada en caché (pasto real, tierra agrietada, hielo con rayones, dunas de arena o césped húmedo!)
  const fieldX = Math.round(FIELD_LEFT - camX);
  const fieldY = Math.round(FIELD_TOP - camY);
  const fieldW = FIELD_RIGHT - FIELD_LEFT;
  const fieldH = FIELD_BOTTOM - FIELD_TOP;

  const surfaceCanvas = getPitchSurfaceCanvas(pitch);
  ctx.drawImage(surfaceCanvas, fieldX, fieldY, fieldW, fieldH);

  // Líneas del campo
  const L = Math.round(FIELD_LEFT - camX);
  const R = Math.round(FIELD_RIGHT - camX);
  const T = Math.round(FIELD_TOP - camY);
  const B = Math.round(FIELD_BOTTOM - camY);
  const midX = Math.round((FIELD_LEFT + FIELD_RIGHT) / 2 - camX);
  const midY = Math.round((FIELD_TOP + FIELD_BOTTOM) / 2 - camY);

  // En los últimos 30 segundos (Modo Hype), todas las líneas del campo cambian de colores neón dinámicamente!
  const hypeHue = (performance.now() * 0.22) % 360;
  const lineCol = hypeMode ? `hsl(${hypeHue}, 96%, 64%)` : pitch.lineColor;

  ctx.save();
  ctx.strokeStyle = lineCol;
  ctx.fillStyle = hypeMode ? lineCol : '#ffffff';
  ctx.lineWidth = hypeMode ? 2.4 : 2;
  if (hypeMode) {
    ctx.shadowColor = lineCol;
    ctx.shadowBlur = 8;
  }

  // Perímetro
  ctx.strokeRect(L, T, R - L, B - T);

  // Línea central y círculo central
  ctx.beginPath();
  ctx.moveTo(midX, T);
  ctx.lineTo(midX, B);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(midX, midY, 32, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillRect(midX - 2, midY - 2, 4, 4);

  // Área grande izquierda
  const boxW = 74;
  const boxH = 124;
  const boxTop = midY - Math.floor(boxH / 2);
  const penSpotOffset = 14; // Distancia del punto penal al borde del área grande
  const penArcR = 26;
  // Ángulo exacto donde el círculo de radio 26 intercepta la línea vertical del área (cos(θ) = 14/26) — cero puntas salidas!
  const penArcAngle = Math.acos(penSpotOffset / penArcR);

  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';

  ctx.strokeRect(L, boxTop, boxW, boxH);
  // Área chica izquierda
  ctx.strokeRect(L, midY - 40, 26, 80);
  // Punto penal izquierdo
  ctx.beginPath();
  ctx.arc(L + boxW - penSpotOffset, midY, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Semicírculo área izquierda (exactamente al ras de la línea del área)
  ctx.beginPath();
  ctx.arc(L + boxW - penSpotOffset, midY, penArcR, -penArcAngle, penArcAngle);
  ctx.stroke();

  // Área grande derecha
  ctx.strokeRect(R - boxW, boxTop, boxW, boxH);
  // Área chica derecha
  ctx.strokeRect(R - 26, midY - 40, 26, 80);
  // Punto penal derecho
  ctx.beginPath();
  ctx.arc(R - boxW + penSpotOffset, midY, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Semicírculo área derecha (exactamente al ras de la línea del área)
  ctx.beginPath();
  ctx.arc(R - boxW + penSpotOffset, midY, penArcR, Math.PI - penArcAngle, Math.PI + penArcAngle);
  ctx.stroke();

  // Arcos de tiro de esquina en las 4 esquinas
  const cornerR = 9;
  ctx.beginPath();
  ctx.arc(L, T, cornerR, 0, Math.PI * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(R, T, cornerR, Math.PI * 0.5, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(R, B, cornerR, Math.PI, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(L, B, cornerR, Math.PI * 1.5, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Charcos ORGÁNICOS grandes de lluvia (~70% de la cancha) con reflejos y chisporroteo eléctrico!
  if (activePuddles && activePuddles.length > 0) {
    const now = performance.now() / 1000;
    const anyStriking = lightning?.phase === 'strike';
    const anyWarning = lightning?.phase === 'warn';
    const blinkOn = Math.floor(now * 16) % 2 === 0;

    activePuddles.forEach((puddle, idx) => {
      const px = Math.round(puddle.x - camX);
      const py = Math.round(puddle.y - camY);
      const isTargeted = Boolean(lightning && lightning.puddleIndex === idx);
      drawOrganicPuddle(
        ctx,
        px,
        py,
        puddle.r,
        idx,
        now,
        anyStriking,
        anyWarning,
        isTargeted,
        blinkOn
      );
    });
  }

  // Baches ORGÁNICOS de arena profunda con relieve de duna y sombra interior!
  if (activeSandPits && activeSandPits.length > 0) {
    activeSandPits.forEach((pit, idx) => {
      const px = Math.round(pit.x - camX);
      const py = Math.round(pit.y - camY);
      drawOrganicSandPit(ctx, px, py, pit.r, idx);
    });
  }

  // Rocas 2D estilizadas angulares con facetas y volumen real!
  const rocksToDraw = activeRocks ?? pitch.rocks;
  rocksToDraw.forEach((rock, idx) => {
    const rx = Math.round(rock.x - camX);
    const ry = Math.round(rock.y - camY);
    drawFacetedRock(ctx, rx, ry, rock.r, idx);
  });

  // --- MUROS CERRADOS TIPO HOCKEY / SHOWBOL + MALLA SUPERIOR ---
  drawIndoorWalls(ctx, L, R, T, B, Math.round(GOAL_TOP - camY), Math.round(GOAL_BOTTOM - camY));

  // Porterías retro con red en cuadrícula empotradas en el muro
  drawGoal(ctx, L - GOAL_DEPTH, Math.round(GOAL_TOP - camY), GOAL_DEPTH, GOAL_BOTTOM - GOAL_TOP, 'left', netRippleLeft);
  drawGoal(ctx, R, Math.round(GOAL_TOP - camY), GOAL_DEPTH, GOAL_BOTTOM - GOAL_TOP, 'right', netRippleRight);
}

function drawIndoorWalls(
  ctx: CanvasRenderingContext2D,
  L: number,
  R: number,
  T: number,
  B: number,
  goalTop: number,
  goalBottom: number
): void {
  const wallH = 12;
  const meshH = 15;
  const fieldW = R - L;
  const wallTop = T - wallH;
  const meshTop = wallTop - meshH;
  const now = performance.now() / 1000;

  // --- 1) GRADAS / PÚBLICO DE FONDO DETRÁS DE LA MALLA NORTE ---
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(L - 12, meshTop - 8, fieldW + 24, meshH + 8);

  // Grada escalonada sutil
  ctx.fillStyle = '#131d31';
  ctx.fillRect(L - 8, meshTop - 4, fieldW + 16, 6);
  ctx.fillStyle = '#1a2742';
  ctx.fillRect(L - 8, meshTop + 2, fieldW + 16, 6);

  // Público animado (punticos de colores vitoreando suavemente)
  const crowdColors = ['#facc15', '#38bdf8', '#f87171', '#4ade80', '#e2e8f0', '#fb923c'];
  for (let cx = L + 4; cx < R - 4; cx += 9) {
    const idx = Math.floor((cx - L) / 9);
    const cheer = Math.sin(now * 3.5 + idx * 1.7) > 0.65 ? -1 : 0;
    ctx.fillStyle = crowdColors[idx % crowdColors.length];
    ctx.fillRect(cx, meshTop + 1 + cheer, 3, 3);
    ctx.fillStyle = crowdColors[(idx + 3) % crowdColors.length];
    ctx.fillRect(cx + 4, meshTop + 6 - cheer, 3, 3);
  }

  // --- 2) MALLA METÁLICA ROMBOIDAL SUPERIOR + POSTES DE ACERO ---
  ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
  ctx.fillRect(L - 6, meshTop, fieldW + 12, meshH);

  // Tejido diagonal (malla ciclónica / rombos)
  ctx.save();
  ctx.beginPath();
  ctx.rect(L - 5, meshTop, fieldW + 10, meshH);
  ctx.clip();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let x = L - meshH; x <= R + meshH; x += 6) {
    ctx.moveTo(x, meshTop);
    ctx.lineTo(x + meshH, wallTop);
    ctx.moveTo(x + meshH, meshTop);
    ctx.lineTo(x, wallTop);
  }
  ctx.stroke();
  ctx.restore();

  // Travesaño metálico superior con brillo
  ctx.fillStyle = '#475569';
  ctx.fillRect(L - 7, meshTop - 1, fieldW + 14, 3);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(L - 7, meshTop - 1, fieldW + 14, 1);

  // Postes metálicos verticales + focos del estadio cada 72 px
  for (let px = L; px <= R; px += 72) {
    // Poste de acero
    ctx.fillStyle = '#334155';
    ctx.fillRect(px - 2, meshTop - 2, 4, meshH + 3);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(px - 1, meshTop - 2, 1.5, meshH + 3);
    // Foco LED arriba del poste
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(px - 2, meshTop - 3, 4, 1.5);
  }

  // --- 3) VALLAS PERIMETRALES NORTE (ESTILO SHOWBOL / HOCKEY PRO) ---
  // Sombra proyectada sobre el césped
  ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.fillRect(L, T, fieldW, 4);

  // Cuerpo blanco/gris metálico del muro
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(L - 6, wallTop, fieldW + 12, wallH);
  // Pasamanos superior azul oscuro
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(L - 6, wallTop, fieldW + 12, 2.5);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(L - 6, wallTop, fieldW + 12, 1);
  // Zócalo inferior amarillo de seguridad (contra el césped)
  ctx.fillStyle = '#eab308';
  ctx.fillRect(L - 6, T - 2.5, fieldW + 12, 2.5);

  // Paneles publicitarios LED limpios a lo largo de la valla norte
  const sponsors: Array<{ bg: string; fg: string; text: string }> = [
    { bg: '#0f172a', fg: '#fde047', text: 'SUPER KO SOCCER' },
    { bg: '#1d4ed8', fg: '#ffffff', text: 'LAW GAMES' },
    { bg: '#b91c1c', fg: '#fef08a', text: '6v6 KO ARENA' },
    { bg: '#0f172a', fg: '#38bdf8', text: 'SIN FALTAS' },
  ];
  const panelW = 84;
  ctx.font = 'bold 5.5px monospace';
  ctx.textAlign = 'center';
  for (let i = 0; L + 8 + i * (panelW + 10) < R - 20; i++) {
    const px = L + 8 + i * (panelW + 10);
    const w = Math.min(panelW, R - 8 - px);
    if (w < 46) break;
    const sp = sponsors[i % sponsors.length];
    ctx.fillStyle = sp.bg;
    ctx.fillRect(px, wallTop + 3, w, 6.2);
    ctx.fillStyle = sp.fg;
    ctx.fillText(sp.text, px + w / 2, wallTop + 7.8);
  }

  // --- 4) MUROS LATERALES + MALLA LATERAL (IZQUIERDA Y DERECHA, FUERA DE LOS ARCOS) ---
  const drawSideWall = (x: number, y1: number, y2: number, isLeft: boolean) => {
    const h = y2 - y1;
    if (h <= 0) return;
    // Malla exterior oscura
    ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
    ctx.fillRect(isLeft ? x - 5 : x + 6, y1, 5, h);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let gy = y1 + 3; gy < y2; gy += 5) {
      ctx.moveTo(isLeft ? x - 5 : x + 6, gy);
      ctx.lineTo(isLeft ? x : x + 11, gy);
    }
    ctx.stroke();

    // Valla metálica lateral con profundidad 3D
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(x, y1, 6, h);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(isLeft ? x : x + 4.5, y1, 1.5, h);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(isLeft ? x + 4.5 : x, y1, 1.5, h);

    // Postes metálicos en los extremos del tramo
    ctx.fillStyle = '#475569';
    ctx.fillRect(x - 1, y1 - 1, 8, 3);
    ctx.fillRect(x - 1, y2 - 2, 8, 3);
  };

  drawSideWall(L - 6, wallTop, goalTop, true);
  drawSideWall(L - 6, goalBottom, B + 5, true);
  drawSideWall(R, wallTop, goalTop, false);
  drawSideWall(R, goalBottom, B + 5, false);

  // --- 5) BARANDA INFERIOR ACRÍLICA TRANSLÚCIDA (NO TAPA JUGADORES) ---
  ctx.fillStyle = 'rgba(234, 179, 8, 0.85)';
  ctx.fillRect(L - 6, B, fieldW + 12, 2);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.34)';
  ctx.fillRect(L - 6, B + 2, fieldW + 12, 6);
  // Brillos diagonales de acrílico/vidrio estilo pista de hockey
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  for (let gx = L + 12; gx < R - 12; gx += 44) {
    ctx.fillRect(gx, B + 2, 12, 5);
  }
  // Borde superior del acrílico y postes bajos
  ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
  ctx.fillRect(L - 6, B + 7.5, fieldW + 12, 1.5);
  for (let px = L; px <= R; px += 72) {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(px - 1.5, B, 3, 9);
  }
}

function drawGoal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  side: 'left' | 'right',
  ripple: number
): void {
  const dir = side === 'left' ? -1 : 1; // hacia afuera/atrás de la cancha
  const shake = ripple > 0 ? Math.sin(ripple * 38) * 2.5 : 0;
  const frontX = side === 'left' ? x + w : x;
  const backX = frontX + dir * w + dir * shake;
  const taper = 4; // ligera perspectiva hacia atrás (trapecio limpio estilo arcade pro!)

  ctx.save();

  // 1) Fondo interior sombreado del arco (profundidad limpia sin cajas raras)
  const depthGrad = ctx.createLinearGradient(frontX, y, backX, y);
  depthGrad.addColorStop(0, 'rgba(10, 20, 16, 0.28)');
  depthGrad.addColorStop(1, 'rgba(6, 10, 18, 0.72)');
  ctx.fillStyle = depthGrad;
  ctx.beginPath();
  ctx.moveTo(frontX, y);
  ctx.lineTo(backX, y + taper);
  ctx.lineTo(backX, y + h - taper);
  ctx.lineTo(frontX, y + h);
  ctx.closePath();
  ctx.fill();

  // 2) Malla blanca nítida recortada exactamente al trapecio del arco
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(frontX, y);
  ctx.lineTo(backX, y + taper);
  ctx.lineTo(backX, y + h - taper);
  ctx.lineTo(frontX, y + h);
  ctx.closePath();
  ctx.clip();

  // Cuadrícula de red fina y uniforme (con ondulación al meter gol!)
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.62)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  const minX = Math.min(frontX, backX);
  const maxX = Math.max(frontX, backX);
  for (let gx = minX + 4; gx < maxX; gx += 4.5) {
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
  }
  for (let gy = y + 4; gy < y + h; gy += 4.5) {
    ctx.moveTo(minX, gy);
    ctx.lineTo(maxX, gy);
  }
  ctx.stroke();

  // Borde interior trasero de la red (sutil, marca el fondo del arco)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(backX, y + taper);
  ctx.lineTo(backX, y + h - taper);
  ctx.stroke();
  ctx.restore();

  // 3) Soportes laterales de acero (conectando los dos postes con el fondo de la red)
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(frontX, y);
  ctx.lineTo(backX, y + taper);
  ctx.lineTo(backX, y + h - taper);
  ctx.lineTo(frontX, y + h);
  ctx.stroke();

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 4) Sombra proyectada del travesaño sobre el césped
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(frontX - dir * 3, y + 1, 3, h - 2);

  // 5) Travesaño frontal blanco tubular brillante con contorno negro de tinta
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 5.0;
  ctx.beginPath();
  ctx.moveTo(frontX, y);
  ctx.lineTo(frontX, y + h);
  ctx.stroke();

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3.0;
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(frontX - dir * 0.6, y + 1);
  ctx.lineTo(frontX - dir * 0.6, y + h - 1);
  ctx.stroke();

  // 6) Los 2 postes redondos con tapa metálica brillante en las esquinas
  for (const py of [y, y + h]) {
    ctx.beginPath();
    ctx.arc(frontX, py, 3.3, 0, Math.PI * 2);
    ctx.fillStyle = '#090d16';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(frontX, py, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(frontX - 0.5, py - 0.5, 0.9, 0, Math.PI * 2);
    ctx.fillStyle = '#e0f2fe';
    ctx.fill();
  }

  ctx.restore();
}

export function drawBall(
  ctx: CanvasRenderingContext2D,
  ball: BallRenderState,
  camX: number,
  camY: number
): void {
  const bonusLevel = ball.superType ? (ball.superBonusLevel ?? 0) : 0;
  const bx = Math.round(ball.x - camX);
  const by = Math.round(ball.y - camY);
  const bz = Math.round(ball.z);
  const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;

  if (bonusLevel > 0) {
    drawSuperOverdriveBack(ctx, bx, by, bz, dir, bonusLevel);
  }
  drawBallCore(ctx, ball, camX, camY);
  if (bonusLevel > 0) {
    drawSuperOverdriveFront(ctx, bx, by, bz, dir, bonusLevel);
  }
}

/** Aura trasera de Overdrive cuando el Súper Tiro lleva cargas de Batidora (+1, +2, +3 MAX) */
function drawSuperOverdriveBack(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bz: number,
  dir: number,
  level: number
): void {
  const now = performance.now() / 1000;
  const cy = by - bz;
  ctx.save();

  // 1. Resplandor extra en el césped según nivel
  const groundR = 24 + level * 9;
  const gGrad = ctx.createRadialGradient(bx, by, 2, bx, by, groundR);
  if (level >= 3) {
    gGrad.addColorStop(0, 'rgba(244, 63, 94, 0.72)');
    gGrad.addColorStop(0.45, 'rgba(253, 224, 71, 0.42)');
    gGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
  } else if (level === 2) {
    gGrad.addColorStop(0, 'rgba(56, 189, 248, 0.65)');
    gGrad.addColorStop(0.5, 'rgba(251, 146, 60, 0.3)');
    gGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  } else {
    gGrad.addColorStop(0, 'rgba(253, 224, 71, 0.58)');
    gGrad.addColorStop(0.55, 'rgba(249, 115, 22, 0.25)');
    gGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
  }
  ctx.fillStyle = gGrad;
  ctx.beginPath();
  ctx.ellipse(bx, by, groundR, groundR * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Nivel 3 (+3 MAX): Estrella explosiva dorada-carmesí estilo Guilty Gear + ondas de choque atrás!
  if (level >= 3) {
    // Ondas de choque detrás del balón
    for (let r = 0; r < 3; r++) {
      const phase = (now * 4.5 + r * 0.33) % 1;
      const rx = bx - dir * (10 + phase * 34);
      const rad = 10 + phase * 16;
      ctx.strokeStyle = r % 2 === 0 ? `rgba(253, 224, 71, ${0.85 * (1 - phase)})` : `rgba(244, 63, 94, ${0.85 * (1 - phase)})`;
      ctx.lineWidth = 2.2 * (1 - phase * 0.5);
      ctx.beginPath();
      ctx.ellipse(rx, cy, rad * 0.38, rad, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Estrella giratoria de 12 puntas detrás del proyectil
    ctx.save();
    ctx.translate(bx, cy);
    ctx.rotate(now * 7.5);
    const spikes = 12;
    ctx.fillStyle = 'rgba(244, 63, 94, 0.38)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? 28 + Math.sin(now * 22 + i) * 4 : 13;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (level === 2) {
    // Nivel 2 (+2): Estela de ondas cian detrás del proyectil
    for (let r = 0; r < 2; r++) {
      const phase = (now * 4 + r * 0.5) % 1;
      const rx = bx - dir * (8 + phase * 26);
      const rad = 9 + phase * 12;
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.8 * (1 - phase)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(rx, cy, rad * 0.35, rad, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/** Efectos frontales de Overdrive (+1 anillo eléctrico dorado, +2 plasma doble + cono sónico, +3 rayos + corona) */
function drawSuperOverdriveFront(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bz: number,
  dir: number,
  level: number
): void {
  const now = performance.now() / 1000;
  const cy = by - bz;
  ctx.save();

  if (level === 1) {
    // NIVEL 1 (+1): Anillo giratorio dorado-naranja + 4 chispas orbitando
    ctx.save();
    ctx.translate(bx, cy);
    ctx.rotate(now * 9);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#f97316';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 17, Math.sin(a) * 17, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (level === 2) {
    // NIVEL 2 (+2): Doble anillo de plasma contra-rotando + cono aerodinámico supersónico!
    ctx.save();
    ctx.translate(bx, cy);
    ctx.rotate(now * 10);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 10, 0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-now * 20);
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 9, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Cono aerodinámico cortando el viento al frente
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(bx - dir * 6, cy - 16);
    ctx.quadraticCurveTo(bx + dir * 24, cy, bx - dir * 6, cy + 16);
    ctx.stroke();
  } else {
    // NIVEL 3 (+3 MAX — ULTRA OVERDRIVE): Cono dorado-carmesí + rayos eléctricos quebrados crepitando!
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.95)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(bx - dir * 8, cy - 21);
    ctx.quadraticCurveTo(bx + dir * 28, cy, bx - dir * 8, cy + 21);
    ctx.stroke();

    // 4 arcos de relámpago anime crepitando alrededor
    for (let i = 0; i < 4; i++) {
      const a0 = now * 11 + (i * Math.PI) / 2;
      const a1 = a0 + 0.9;
      const r = 19 + Math.sin(now * 25 + i * 2) * 3;
      const x0 = bx + Math.cos(a0) * r;
      const y0 = cy + Math.sin(a0) * r;
      const xm = bx + Math.cos((a0 + a1) * 0.5) * (r + 7);
      const ym = cy + Math.sin((a0 + a1) * 0.5) * (r + 7);
      const x1 = bx + Math.cos(a1) * r;
      const y1 = cy + Math.sin(a1) * r;

      ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : '#fde047';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(xm, ym);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawBallCore(
  ctx: CanvasRenderingContext2D,
  ball: BallRenderState,
  camX: number,
  camY: number
): void {
  const bx = Math.round(ball.x - camX);
  const by = Math.round(ball.y - camY);
  const bz = Math.round(ball.z);

  // Reflejo luminoso cálido sobre el césped debajo de cualquier Súper Tiro (estilo ilustración 2D HD!)
  if (ball.superType) {
    ctx.save();
    const glowR = 22 + Math.min(12, bz * 0.25);
    const groundGlow = ctx.createRadialGradient(bx, by, 2, bx, by, glowR);
    const glowRgb =
      ball.superType === 'freeze' ||
      ball.superType === 'lightning' ||
      ball.superType === 'thunder' ||
      ball.superType === 'shark'
        ? '56, 189, 248'
        : ball.superType === 'ufo' || ball.superType === 'trex' || ball.superType === 'cactus'
          ? '74, 222, 128'
          : ball.superType === 'portal' || ball.superType === 'octopus'
            ? '168, 85, 247'
            : '251, 146, 60';
    groundGlow.addColorStop(0, `rgba(${glowRgb}, 0.52)`);
    groundGlow.addColorStop(0.55, `rgba(${glowRgb}, 0.2)`);
    groundGlow.addColorStop(1, `rgba(${glowRgb}, 0)`);
    ctx.fillStyle = groundGlow;
    ctx.beginPath();
    ctx.ellipse(bx, by, glowR, glowR * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- TIRO TIBURÓN: aleta cortando el césped + cabeza de tiburón mordiendo con dientes grandes! ---
  if (ball.superType === 'shark') {
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    drawSharkBall(ctx, bx, by, bz, dir);
    return;
  }

  // --- TIRO DRAGÓN (Cuerpo continuo serpentino fluido estilo Shen Long con escamas, panza dorada y aura de fuego!) ---
  if (ball.superType === 'dragon') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const drawY = by - bz;

    // 1. Calcular columna vertebral fluida y continua (sin círculos separados ni giros bruscos!)
    const segs = 26;
    const spine: Array<{ x: number; y: number; r: number }> = [];
    for (let i = 0; i <= segs; i++) {
      const frac = i / segs; // 0 = cuello, 1 = punta de cola
      const x = bx - dir * (i * 4.2);
      // Onda serpentina elegante y progresiva (nace suave en el cuello y fluye hasta la cola!)
      const waveAmp = 2.5 + Math.pow(frac, 0.75) * 11.5;
      const y = drawY + Math.sin(now * 7.8 - i * 0.34) * waveAmp;
      const r = Math.max(1.8, 8.6 * (1 - frac * 0.76));
      spine.push({ x, y, r });
    }

    ctx.save();
    // 1A. Aura luminosa dorada-fuego continua siguiendo toda la silueta del dragón
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 22;
    ctx.beginPath();
    spine.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    // 1B. Construir contorno superior e inferior del cuerpo continuo (cinta orgánica afinada hacia la cola)
    const upper: Array<{ x: number; y: number }> = [];
    const lower: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < spine.length; i++) {
      const p0 = spine[Math.max(0, i - 1)];
      const p1 = spine[Math.min(spine.length - 1, i + 1)];
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      // Asegurar que la normal superior apunte hacia arriba (ny < 0)
      const sign = ny <= 0 ? 1 : -1;
      upper.push({ x: spine[i].x + nx * sign * spine[i].r, y: spine[i].y + ny * sign * spine[i].r });
      lower.push({ x: spine[i].x - nx * sign * spine[i].r, y: spine[i].y - ny * sign * spine[i].r });
    }

    // Crin/aletas dorsales elegantes a lo largo del lomo
    ctx.fillStyle = '#14532d';
    for (let i = 2; i < segs - 1; i += 2) {
      const u = upper[i];
      const uNext = upper[i + 1];
      const hFin = 4.2 * (1 - i / segs) + 1.4;
      ctx.beginPath();
      ctx.moveTo(u.x, u.y);
      ctx.lineTo(u.x - dir * 3.5, u.y - hFin);
      ctx.lineTo(uNext.x, uNext.y);
      ctx.closePath();
      ctx.fill();
    }

    // Cuerpo principal verde esmeralda continuo con degradado y borde limpio
    const bodyGrad = ctx.createLinearGradient(bx, drawY - 12, bx, drawY + 12);
    bodyGrad.addColorStop(0, '#4ade80');
    bodyGrad.addColorStop(0.5, '#16a34a');
    bodyGrad.addColorStop(1, '#14532d');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    upper.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    for (let i = lower.length - 1; i >= 0; i--) ctx.lineTo(lower[i].x, lower[i].y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Panza dorada continua estilizada en la mitad inferior del cuerpo
    ctx.strokeStyle = '#fde047';
    ctx.lineCap = 'round';
    for (let i = 1; i < segs; i++) {
      const a = spine[i - 1];
      const b = spine[i];
      ctx.lineWidth = Math.max(1.2, a.r * 0.52);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y + a.r * 0.36);
      ctx.lineTo(b.x, b.y + b.r * 0.36);
      ctx.stroke();
    }

    // Mechón de fuego dorado en la punta de la cola
    const tail = spine[segs];
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(tail.x - dir * 11, tail.y - 4.5);
    ctx.lineTo(tail.x - dir * 7, tail.y);
    ctx.lineTo(tail.x - dir * 10, tail.y + 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Cabeza majestuosa de Shen Long orientada suavemente con el movimiento!
    ctx.save();
    ctx.translate(bx, drawY);
    if (dir < 0) ctx.scale(-1, 1);
    const headPitch = Math.cos(now * 7.8) * 0.14;
    ctx.rotate(headPitch);

    // Resplandor dorado detrás de la cabeza
    const hGlow = ctx.createRadialGradient(0, 0, 3, 0, 0, 18);
    hGlow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
    hGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = hGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();

    // Cuernos / astas doradas ramificadas hacia atrás
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-4, -7);
    ctx.lineTo(-14, -15);
    ctx.moveTo(-9, -11);
    ctx.lineTo(-8, -16);
    ctx.stroke();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Crin verde-amarilla detrás de la cabeza
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(-14, -4);
    ctx.lineTo(-12, 5);
    ctx.lineTo(-3, 5);
    ctx.closePath();
    ctx.fill();

    // Hocico verde esmeralda alargado + mandíbula mordiendo
    const chomp = Math.floor(now * 14) % 2 === 0 ? 3 : 1;
    ctx.fillStyle = '#22c55e';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.quadraticCurveTo(-2, -10, 9, -7);
    ctx.lineTo(17, -2);
    ctx.lineTo(14, 1);
    ctx.lineTo(-4, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mandíbula inferior + colmillos blancos
    ctx.fillStyle = '#15803d';
    ctx.fillRect(-4, 1 + chomp, 16, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(6, 1, 2, 2.5);
    ctx.fillRect(11, 0, 2, 2.5);

    // Ojo rojo brillante feroz de Shen Long!
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(2, -6, 4, 2.5);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(4, -5.5, 1.5, 1.5);

    // ¡Bigotes largos dorados ondeando en el viento!
    const wWave = Math.sin(now * 16) * 4;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(13, -3);
    ctx.quadraticCurveTo(4, -10 + wWave, -12, -8 - wWave * 0.6);
    ctx.moveTo(13, 0);
    ctx.quadraticCurveTo(4, 9 - wWave, -10, 10 + wWave * 0.6);
    ctx.stroke();

    ctx.restore();
    return;
  }

  // --- SÚPER TIRO CLÁSICO (POR DEFECTO): balón agrandado cambiando de color + ondas expansivas ---
  if (ball.superType === 'classic') {
    const now = performance.now() / 1000;
    const cy = by - bz;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const hue = (now * 260) % 360;
    const hue2 = (hue + 55) % 360;
    const r = 7.4 + Math.sin(now * 16) * 0.7; // ~1.7x más grande que el balón normal

    ctx.save();
    // 1. Ondas expansivas concéntricas detrás y alrededor del balón
    for (let i = 0; i < 3; i++) {
      const phase = (now * 3.4 + i / 3) % 1;
      const alpha = (1 - phase) * 0.85;
      const rx = bx - dir * (phase * 22);
      const ringR = r + 2 + phase * 14;
      ctx.strokeStyle = `hsla(${(hue + i * 45) % 360}, 95%, 65%, ${alpha})`;
      ctx.lineWidth = 2.2 * (1 - phase * 0.5);
      ctx.beginPath();
      ctx.ellipse(rx, cy, ringR * 0.52, ringR, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Halo luminoso cambiante de color alrededor del balón
    const aura = ctx.createRadialGradient(bx, cy, 2, bx, cy, r + 9);
    aura.addColorStop(0, `hsla(${hue}, 100%, 75%, 0.85)`);
    aura.addColorStop(0.55, `hsla(${hue2}, 95%, 58%, 0.42)`);
    aura.addColorStop(1, `hsla(${hue2}, 95%, 50%, 0)`);
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(bx, cy, r + 9, 0, Math.PI * 2);
    ctx.fill();

    // 3. Balón de fútbol agrandado girando con paneles que cambian de color
    ctx.translate(bx, cy);
    ctx.rotate(ball.spin * 1.4);
    const ballGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, r);
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.65, `hsl(${hue}, 95%, 68%)`);
    ballGrad.addColorStop(1, `hsl(${hue2}, 90%, 42%)`);
    ctx.fillStyle = ballGrad;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pentágonos clásicos del balón teñidos con brillo
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brillo especular blanco superior
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.32, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // --- TIRO FUEGO (POR DEFECTO MASCULINO): balón envuelto en llamas con gran estela de fuego como en la portada ---
  if (ball.superType === 'fire') {
    const now = performance.now() / 1000;
    const cy = by - bz;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const r = 7.2 + Math.sin(now * 20) * 0.5;

    ctx.save();
    // 1. Gran estela de llamas cometa detrás del balón (3 capas: rojo -> naranja -> amarillo vivo)
    const tailLen = 36 + Math.sin(now * 24) * 5;
    const flameLayers: Array<{ len: number; spread: number; color: string; alpha: number }> = [
      { len: tailLen, spread: r * 1.45, color: '#dc2626', alpha: 0.78 },
      { len: tailLen * 0.78, spread: r * 1.15, color: '#f97316', alpha: 0.88 },
      { len: tailLen * 0.52, spread: r * 0.78, color: '#fde047', alpha: 0.94 },
    ];
    for (let li = 0; li < flameLayers.length; li++) {
      const fl = flameLayers[li];
      const wob1 = Math.sin(now * 28 + li * 1.7) * 3.2;
      const wob2 = Math.cos(now * 33 + li * 2.3) * 2.6;
      ctx.fillStyle = fl.color;
      ctx.globalAlpha = fl.alpha;
      ctx.beginPath();
      ctx.moveTo(bx + dir * (r * 0.6), cy);
      ctx.quadraticCurveTo(
        bx - dir * (fl.len * 0.35),
        cy - fl.spread + wob1,
        bx - dir * fl.len,
        cy - fl.spread * 0.15 + wob2
      );
      ctx.lineTo(bx - dir * (fl.len * 0.72), cy + wob1 * 0.4);
      ctx.lineTo(bx - dir * (fl.len * 0.94), cy + fl.spread * 0.25 - wob2);
      ctx.quadraticCurveTo(
        bx - dir * (fl.len * 0.35),
        cy + fl.spread - wob1,
        bx + dir * (r * 0.6),
        cy
      );
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 2. Chispas / brasas ardientes volando por la estela
    for (let s = 0; s < 8; s++) {
      const p = (now * 4.5 + s * 0.19) % 1;
      const sx = bx - dir * (r + p * (tailLen + 6));
      const sy = cy + Math.sin(s * 3.7 + now * 16) * (r * 1.15) - p * 4;
      const sr = (1 - p) * 2.1 + 0.5;
      ctx.fillStyle = s % 2 === 0 ? '#fef08a' : '#fb923c';
      ctx.globalAlpha = (1 - p) * 0.95;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Corona de fuego brillante rodeando el balón
    const aura = ctx.createRadialGradient(bx, cy, r * 0.4, bx, cy, r + 9);
    aura.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
    aura.addColorStop(0.5, 'rgba(249, 115, 22, 0.55)');
    aura.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(bx, cy, r + 9, 0, Math.PI * 2);
    ctx.fill();

    // 4. Balón clásico girando con brillo incandescente de fuego
    ctx.translate(bx, cy);
    ctx.rotate(ball.spin * 1.5);
    const ballGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, r);
    ballGrad.addColorStop(0, '#fffbeb');
    ballGrad.addColorStop(0.7, '#fed7aa');
    ballGrad.addColorStop(1, '#f97316');
    ctx.fillStyle = ballGrad;
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pentágonos clásicos del balón
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Reflejo blanco ardiente
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.3, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // --- TIRO ONDA KAME (Estilo Kamehameha: crece desde el punto exacto de disparo hacia adelante, NUNCA detrás del tirador!) ---
  if (ball.superType === 'kame') {
    const now = performance.now() / 1000;
    const cy = by - bz;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const r = 13.5 + Math.sin(now * 32) * 1.4;
    const originScreenX =
      ball.originX !== undefined
        ? Math.round(ball.originX - camX)
        : ball.trail.length > 0
          ? Math.round(ball.trail[0].x - camX)
          : bx;
    const rawSpan = (bx - originScreenX) * dir;
    const beamLen = Math.max(0, rawSpan);

    ctx.save();
    if (beamLen > 2) {
      // 1. Halo exterior azul eléctrico del rayo creciendo desde el tirador hasta la esfera
      const beamStartX = dir > 0 ? originScreenX : bx;
      const beamGrad = ctx.createLinearGradient(bx, cy - r * 1.15, bx, cy + r * 1.15);
      beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      beamGrad.addColorStop(0.22, 'rgba(56, 189, 248, 0.82)');
      beamGrad.addColorStop(0.5, 'rgba(240, 249, 255, 0.98)');
      beamGrad.addColorStop(0.78, 'rgba(56, 189, 248, 0.82)');
      beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(beamStartX, cy - r * 1.15, beamLen, r * 2.3);

      // 2. Núcleo blanco incandescente central del rayo
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.94;
      ctx.fillRect(beamStartX, cy - r * 0.45, beamLen, r * 0.9);
      ctx.globalAlpha = 1;

      // Destello de origen en las manos/pies del tirador
      const srcGlow = ctx.createRadialGradient(originScreenX, cy, 1, originScreenX, cy, r * 1.25);
      srcGlow.addColorStop(0, '#ffffff');
      srcGlow.addColorStop(0.5, 'rgba(125, 211, 252, 0.85)');
      srcGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = srcGlow;
      ctx.beginPath();
      ctx.arc(originScreenX, cy, r * 1.25, 0, Math.PI * 2);
      ctx.fill();

      // 3. Anillos de presión recorriendo el rayo SOLO entre el tirador y la esfera
      for (let i = 0; i < 3; i++) {
        const p = (now * 5 + i / 3) % 1;
        const distFromHead = Math.min(beamLen - 2, 12 + p * Math.max(12, beamLen - 14));
        const rx = bx - dir * distFromHead;
        ctx.strokeStyle = `rgba(186, 230, 253, ${(1 - p) * 0.85})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(rx, cy, 4, r * (0.95 + p * 0.35), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 4. Cabeza esférica gigante de plasma + picos de energía hacia atrás (como en la referencia!)
    const headGlow = ctx.createRadialGradient(bx, cy, 2, bx, cy, r * 1.7);
    headGlow.addColorStop(0, '#ffffff');
    headGlow.addColorStop(0.45, 'rgba(186, 230, 253, 0.95)');
    headGlow.addColorStop(0.75, 'rgba(56, 189, 248, 0.65)');
    headGlow.addColorStop(1, 'rgba(2, 132, 199, 0)');
    ctx.fillStyle = headGlow;
    ctx.beginPath();
    ctx.arc(bx, cy, r * 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Picos flameantes celeste-blancos en el borde de la esfera
    ctx.fillStyle = '#e0f2fe';
    for (let k = 0; k < 7; k++) {
      const ang = (k / 6 - 0.5) * 1.9 + Math.sin(now * 28 + k) * 0.12;
      const spikeLen = r * (1.35 + (k % 2) * 0.45);
      ctx.beginPath();
      ctx.moveTo(bx + dir * Math.cos(ang) * (r * 0.5), cy + Math.sin(ang) * (r * 0.7));
      ctx.lineTo(bx - dir * spikeLen * 0.95, cy + Math.sin(ang) * spikeLen);
      ctx.lineTo(bx - dir * (r * 0.3), cy + Math.sin(ang) * (r * 0.35));
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, cy, r * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // --- TIRO DISCO ELÉCTRICO (Estilo Kienzan eléctrico: disco plano cortante giratorio + rayos eléctricos) ---
  if (ball.superType === 'destructodisc') {
    const now = performance.now() / 1000;
    const cy = by - bz;
    const rx = 17.5 + Math.sin(now * 40) * 1.1;
    const ry = 6.2;

    ctx.save();
    // 1. Halo eléctrico alrededor del disco
    const glow = ctx.createRadialGradient(bx, cy, 3, bx, cy, rx + 9);
    glow.addColorStop(0, 'rgba(254, 249, 195, 0.92)');
    glow.addColorStop(0.55, 'rgba(56, 189, 248, 0.52)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(bx, cy, rx + 9, ry + 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Disco cortante plano incandescente con filo luminoso
    const discGrad = ctx.createRadialGradient(bx, cy, 2, bx, cy, rx);
    discGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    discGrad.addColorStop(0.55, 'rgba(254, 240, 138, 0.88)');
    discGrad.addColorStop(0.85, 'rgba(250, 204, 21, 0.95)');
    discGrad.addColorStop(1, '#ffffff');
    ctx.fillStyle = discGrad;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(bx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Líneas de giro ultrarrápido dentro del disco
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const a = now * 26 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.ellipse(bx, cy, rx * 0.72, ry * 0.72, 0, a, a + 0.9);
      ctx.stroke();
    }

    // 3. Rayos eléctricos azules/blancos crepitando por todo el filo del disco!
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    for (let b = 0; b < 4; b++) {
      const baseA = now * 16 + (b * Math.PI) / 2;
      const x1 = bx + Math.cos(baseA) * rx;
      const y1 = cy + Math.sin(baseA) * ry;
      const x2 = bx + Math.cos(baseA + 0.7) * (rx + 4);
      const y2 = cy + Math.sin(baseA + 0.7) * (ry + 4);
      const mx = (x1 + x2) / 2 + Math.sin(now * 60 + b * 4) * 4;
      const my = (y1 + y2) / 2 + Math.cos(now * 55 + b * 3) * 4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(mx, my);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // --- TIRO RAYO ESPIRAL (Estilo Makankosappo de Piccoro: crece desde el tirador hacia adelante!) ---
  if (ball.superType === 'spiralbeam') {
    const now = performance.now() / 1000;
    const cy = by - bz;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const originScreenX =
      ball.originX !== undefined
        ? Math.round(ball.originX - camX)
        : ball.trail.length > 0
          ? Math.round(ball.trail[0].x - camX)
          : bx;
    const beamLen = Math.max(0, (bx - originScreenX) * dir);

    ctx.save();
    // 1. Estela púrpura-magenta de velocidad detrás del rayo (como en la referencia!)
    const auraGrad = ctx.createLinearGradient(bx, cy - 15, bx, cy + 15);
    auraGrad.addColorStop(0, 'rgba(192, 38, 211, 0)');
    auraGrad.addColorStop(0.5, 'rgba(217, 70, 239, 0.55)');
    auraGrad.addColorStop(1, 'rgba(192, 38, 211, 0)');
    ctx.fillStyle = auraGrad;
    ctx.fillRect(dir > 0 ? bx - beamLen : bx, cy - 15, beamLen, 30);

    // 2. Haz central dorado-amarillo brillante
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx - dir * beamLen, cy);
    ctx.lineTo(bx + dir * 6, cy);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(bx - dir * beamLen, cy);
    ctx.lineTo(bx + dir * 7, cy);
    ctx.stroke();

    // 3. Espiral helicoidal amarilla envolviendo todo el rayo!
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    const steps = 38;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps; // 0 = punta, 1 = cola
      const x = bx - dir * (u * beamLen);
      const amp = 11.5 * (1 - u * 0.45); // más ancha cerca de la punta, más fina atrás!
      const y = cy + Math.sin(u * Math.PI * 10 - now * 28) * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 4. Rayos eléctricos celestes rodeando la espiral
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.3;
    for (let k = 0; k < 3; k++) {
      const u0 = ((now * 3.5 + k / 3) % 0.8) + 0.05;
      const sx = bx - dir * (u0 * beamLen);
      ctx.beginPath();
      ctx.moveTo(sx, cy - 11);
      ctx.lineTo(sx - dir * 8, cy + Math.sin(now * 50 + k) * 9);
      ctx.lineTo(sx - dir * 16, cy + 10);
      ctx.stroke();
    }

    // 5. Punta perforadora brillante
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(bx + dir * 5, cy, 11, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(bx + dir * 6, cy, 6.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // --- TIRO LLAMA PÚRPURA (Estilo Iori Yagami KOF: ráfaga de estallidos/pilares de fuego morado brotando del piso!) ---
  if (ball.superType === 'purpleflame') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const groundY = by + 2;
    const originScreenX =
      ball.originX !== undefined
        ? Math.round(ball.originX - camX)
        : ball.trail.length > 0
          ? Math.round(ball.trail[0].x - camX)
          : bx;
    const maxSpan = Math.max(0, (bx - originScreenX) * dir);

    ctx.save();
    // 1. Estela rasante de fuego oscuro recorriendo el suelo (solo delante del punto de disparo!)
    const trailLen = Math.min(118, maxSpan);
    if (trailLen > 2) {
      const gGrad = ctx.createLinearGradient(bx, groundY, bx - dir * trailLen, groundY);
      gGrad.addColorStop(0, 'rgba(168, 85, 247, 0.92)');
      gGrad.addColorStop(0.5, 'rgba(126, 34, 206, 0.65)');
      gGrad.addColorStop(1, 'rgba(88, 28, 135, 0)');
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.ellipse(bx - dir * (trailLen * 0.45), groundY, trailLen * 0.55, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Cadena de hasta 6 PILARES/ESTALLIDOS MORADOS brotando verticalmente del piso (nunca detrás del tirador!)
    for (let i = 5; i >= 0; i--) {
      if (i * 19 > maxSpan) continue;
      const phase = ((now * 9 - i * 0.55) % 1 + 1) % 1;
      const px = bx - dir * (i * 19);
      const py = groundY;
      // Cada pilar crece explosivamente y luego se disipa hacia atrás
      const burstScale = Math.sin(phase * Math.PI) * (1 - i * 0.08);
      const pillarH = (16 + burstScale * 30) * (i === 0 ? 1.15 : 1);
      const pillarW = (8.5 + burstScale * 5) * (1 - i * 0.05);
      const wob = Math.sin(now * 26 + i * 2.1) * 2.6;

      // Cráter / anillo luminoso violeta en el piso
      ctx.fillStyle = `rgba(192, 132, 252, ${0.55 * (1 - i * 0.12)})`;
      ctx.beginPath();
      ctx.ellipse(px, py, pillarW * 1.15, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Llama exterior morado oscuro / índigo
      ctx.fillStyle = `rgba(88, 28, 135, ${0.88 * (1 - i * 0.1)})`;
      ctx.beginPath();
      ctx.moveTo(px - pillarW, py);
      ctx.quadraticCurveTo(px - pillarW * 0.85, py - pillarH * 0.55, px + wob, py - pillarH);
      ctx.quadraticCurveTo(px + pillarW * 0.85, py - pillarH * 0.55, px + pillarW, py);
      ctx.closePath();
      ctx.fill();

      // Llama media púrpura neón
      ctx.fillStyle = `rgba(168, 85, 247, ${0.92 * (1 - i * 0.08)})`;
      ctx.beginPath();
      ctx.moveTo(px - pillarW * 0.68, py);
      ctx.quadraticCurveTo(px - pillarW * 0.5, py - pillarH * 0.5, px - wob * 0.6, py - pillarH * 0.84);
      ctx.quadraticCurveTo(px + pillarW * 0.5, py - pillarH * 0.5, px + pillarW * 0.68, py);
      ctx.closePath();
      ctx.fill();

      // Núcleo incandescente blanco-lavanda
      ctx.fillStyle = `rgba(245, 208, 254, ${0.95 * (1 - i * 0.08)})`;
      ctx.beginPath();
      ctx.moveTo(px - pillarW * 0.34, py);
      ctx.quadraticCurveTo(px, py - pillarH * 0.62, px + pillarW * 0.34, py);
      ctx.closePath();
      ctx.fill();

      // Chispas violetas subiendo desde cada estallido
      ctx.fillStyle = '#e879f9';
      ctx.beginPath();
      ctx.arc(px + Math.sin(now * 20 + i * 3) * 6, py - pillarH - 3 - phase * 6, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Núcleo ardiente morado en la punta del avance
    const headGlow = ctx.createRadialGradient(bx, by - 4, 2, bx, by - 4, 14);
    headGlow.addColorStop(0, '#ffffff');
    headGlow.addColorStop(0.45, '#e879f9');
    headGlow.addColorStop(1, 'rgba(126, 34, 206, 0)');
    ctx.fillStyle = headGlow;
    ctx.beginPath();
    ctx.arc(bx, by - 4, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // --- TIRO ROCA (Peñasco gigante giratorio con grietas ardientes y escombros) ---
  if (ball.superType === 'rock') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    ctx.save();
    // Estela de polvo y piedras rodando
    for (let i = 1; i <= 5; i++) {
      const px = bx - dir * (i * 11);
      ctx.fillStyle = `rgba(120, 113, 108, ${0.42 - i * 0.06})`;
      ctx.beginPath();
      ctx.arc(px, by + 2 - (i % 2) * 3, 5 + i * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(bx, by - bz - 6);
    ctx.rotate(now * 8 * dir);
    // Roca poligonal irregular
    const rockPts = [
      [14, -2], [11, 10], [2, 14], [-10, 11], [-14, 1], [-11, -10], [-1, -14], [10, -11],
    ];
    ctx.fillStyle = '#57534e';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 2;
    ctx.beginPath();
    rockPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Faceta iluminada superior
    ctx.fillStyle = '#a8a29e';
    ctx.beginPath();
    ctx.moveTo(-8, -9);
    ctx.lineTo(4, -11);
    ctx.lineTo(8, -2);
    ctx.lineTo(-3, 0);
    ctx.closePath();
    ctx.fill();
    // Grietas minerales doradas/naranjas
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(1, 1);
    ctx.lineTo(7, -3);
    ctx.moveTo(1, 1);
    ctx.lineTo(-2, 9);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // --- TIRO HOJA (Torbellino de hojas verdes cortantes girando alrededor del balón) ---
  if (ball.superType === 'leaf') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    ctx.save();
    // Hojas flotantes en la estela
    for (let i = 0; i < 8; i++) {
      const lx = bx - dir * (10 + i * 11) + Math.sin(now * 14 + i * 2) * 5;
      const ly = by - bz + Math.cos(now * 12 + i * 1.7) * 9;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(now * 10 + i * 1.2);
      ctx.fillStyle = i % 2 === 0 ? '#22c55e' : '#86efac';
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.2, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Núcleo verde brillante con 6 hojas cortantes girando
    ctx.translate(bx, by - bz);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 16);
    glow.addColorStop(0, '#dcfce7');
    glow.addColorStop(0.55, 'rgba(34, 197, 94, 0.85)');
    glow.addColorStop(1, 'rgba(21, 128, 61, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 6; k++) {
      const a = now * 16 + (k * Math.PI) / 3;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.quadraticCurveTo(11, -5, 16, 0);
      ctx.quadraticCurveTo(11, 5, 4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // --- TIRO VIENTO (Cono huracanado expansivo con cintas de aire que empuja rivales!) ---
  if (ball.superType === 'wind') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    ctx.save();
    ctx.translate(bx, by - bz);
    // Ondas de choque expansivas de viento
    for (let i = 0; i < 4; i++) {
      const phase = ((now * 5 + i * 0.25) % 1);
      const rx = 8 + phase * 18;
      const ry = 10 + phase * 22;
      ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - phase) * 0.85})`;
      ctx.lineWidth = 2.4 - phase * 1.4;
      ctx.beginPath();
      ctx.ellipse(-dir * phase * 28, 0, rx * 0.45, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Cono de aire turquesa-blanco
    const coneGrad = ctx.createLinearGradient(dir * 16, 0, -dir * 68, 0);
    coneGrad.addColorStop(0, 'rgba(240, 249, 255, 0.92)');
    coneGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.45)');
    coneGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(dir * 16, 0);
    ctx.lineTo(-dir * 68, -24);
    ctx.lineTo(-dir * 68, 24);
    ctx.closePath();
    ctx.fill();
    // Cintas espirales aerodinámicas
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 1.8;
    for (let s = -1; s <= 1; s += 2) {
      ctx.beginPath();
      for (let t = 0; t <= 12; t++) {
        const px = dir * 10 - dir * t * 5.2;
        const py = Math.sin(now * 22 + t * 0.7 + s) * (4 + t * 1.4) * s;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // --- TIRO AGUA (Tsunami anime multicapa con tubo turquesa, líneas de corriente y espuma agresiva!) ---
  if (ball.superType === 'water') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const groundY = by + 3;

    // 1. Torrente de agua y espuma corriendo por el césped en toda la estela (ball.trail)
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      const px = Math.round(pt.x - camX);
      const py = Math.round(pt.y - camY + 2);
      const waveH = 4 + a * 9;
      ctx.save();
      ctx.globalAlpha = a * 0.58;
      ctx.fillStyle = i % 2 === 0 ? '#0369a1' : '#0284c7';
      ctx.beginPath();
      ctx.ellipse(px, py, 8 + a * 12, waveH * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      // Listones de espuma blanca en la estela
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.lineWidth = 1.1 + a * 1.1;
      ctx.beginPath();
      ctx.moveTo(px - dir * 8, py - 1 + Math.sin(now * 20 + i * 1.7) * 2.5);
      ctx.quadraticCurveTo(px, py - 3.5, px + dir * 7, py + Math.cos(now * 18 + i) * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(bx, groundY);
    if (dir < 0) ctx.scale(-1, 1);

    const surge = Math.sin(now * 15) * 2.2;

    // 2. Resplandor húmedo / bruma turquesa en la base del tsunami
    const mistGrad = ctx.createRadialGradient(2, -10, 4, 0, -10, 38);
    mistGrad.addColorStop(0, 'rgba(56, 189, 248, 0.50)');
    mistGrad.addColorStop(0.55, 'rgba(2, 132, 199, 0.25)');
    mistGrad.addColorStop(1, 'rgba(14, 116, 144, 0)');
    ctx.fillStyle = mistGrad;
    ctx.beginPath();
    ctx.ellipse(0, -10, 38, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Capa 1 (Fondo): Gran muralla oscura del Tsunami levantándose atrás
    const deepGrad = ctx.createLinearGradient(-36, -34, 18, 6);
    deepGrad.addColorStop(0, '#0f172a');
    deepGrad.addColorStop(0.4, '#1e3a8a');
    deepGrad.addColorStop(0.78, '#0369a1');
    deepGrad.addColorStop(1, '#0891b2');
    ctx.fillStyle = deepGrad;
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-48, 5);
    ctx.bezierCurveTo(-36, -8, -22, -26 - surge, -2, -33 - surge);
    ctx.bezierCurveTo(16, -37 - surge, 28, -24 - surge * 0.5, 22, -11);
    ctx.bezierCurveTo(15, -20, 6, -21, 0, -11);
    ctx.bezierCurveTo(-4, -3, 10, 1, 24, 4);
    ctx.lineTo(-48, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Capa 2 (Tubo interior turquesa luminoso + núcleo hidro-vórtice)
    const barrelGrad = ctx.createLinearGradient(-16, -28, 12, 2);
    barrelGrad.addColorStop(0, '#67e8f9');
    barrelGrad.addColorStop(0.45, '#06b6d4');
    barrelGrad.addColorStop(1, '#0e7490');
    ctx.fillStyle = barrelGrad;
    ctx.beginPath();
    ctx.moveTo(-34, 4);
    ctx.bezierCurveTo(-22, -10, -12, -23 - surge * 0.8, 4, -27 - surge * 0.8);
    ctx.bezierCurveTo(14, -28 - surge * 0.5, 19, -20, 15, -13);
    ctx.bezierCurveTo(9, -18, 2, -16, -3, -8);
    ctx.bezierCurveTo(-6, -1, 6, 2, 16, 4);
    ctx.closePath();
    ctx.fill();

    // Núcleo de energía acuática girando dentro del tubo de la ola
    const coreGrad = ctx.createRadialGradient(2, -10, 1, 2, -10, 8.5);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.5, '#67e8f9');
    coreGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(2, -10, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // 5. Líneas de corriente anime (estilo Hokusai / Demon Slayer) recorriendo la curva de la ola!
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.78)';
    ctx.lineCap = 'round';
    for (let s = 0; s < 4; s++) {
      const off = s * 5.2;
      const flowShift = Math.sin(now * 22 + s * 1.4) * 1.6;
      ctx.lineWidth = s === 0 ? 1.8 : 1.15;
      ctx.beginPath();
      ctx.moveTo(-36 + off * 1.4, 2 - s * 1.4);
      ctx.bezierCurveTo(
        -20 + off,
        -10 - s * 2.6 + flowShift,
        -6 + off * 0.7,
        -24 + off * 0.5 - surge * 0.7,
        12 - s * 2.2,
        -24 + off * 1.15 - surge * 0.5
      );
      ctx.stroke();
    }

    // 6. Capa 3 (Oleaje frontal rompiendo abajo con espuma turbia)
    const frontGrad = ctx.createLinearGradient(-12, -12, 22, 6);
    frontGrad.addColorStop(0, '#38bdf8');
    frontGrad.addColorStop(0.55, '#0284c7');
    frontGrad.addColorStop(1, '#1e40af');
    ctx.fillStyle = frontGrad;
    ctx.beginPath();
    ctx.moveTo(-26, 5);
    ctx.quadraticCurveTo(-8, -11, 8, -4);
    ctx.quadraticCurveTo(18, -10, 26, 3);
    ctx.quadraticCurveTo(10, 6, -26, 5);
    ctx.closePath();
    ctx.fill();

    // 7. Cresta de espuma agresiva con garras de agua (estilo Gran Ola de Kanagawa!)
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 0.9;
    const clawOffsets = [
      { x: 18, y: -24 - surge, len: 11, ang: 0.45 },
      { x: 22, y: -17 - surge * 0.7, len: 10, ang: 0.85 },
      { x: 11, y: -29 - surge, len: 10, ang: 0.12 },
      { x: 2, y: -31 - surge, len: 9, ang: -0.22 },
      { x: -8, y: -27 - surge * 0.8, len: 8, ang: -0.5 },
      { x: 23, y: -8, len: 8, ang: 0.3 },
    ];
    for (let c = 0; c < clawOffsets.length; c++) {
      const cl = clawOffsets[c];
      const wobble = Math.sin(now * 24 + c * 1.9) * 1.8;
      ctx.save();
      ctx.translate(cl.x, cl.y);
      ctx.rotate(cl.ang + wobble * 0.05);
      ctx.beginPath();
      ctx.moveTo(-3, 2);
      ctx.quadraticCurveTo(cl.len * 0.45, -3.5, cl.len + wobble * 0.5, 0.5);
      ctx.quadraticCurveTo(cl.len * 0.4, 2.2, -2, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Espuma blanca hirviendo en la base de impacto frontal
    ctx.fillStyle = 'rgba(240, 249, 255, 0.92)';
    for (let f = 0; f < 6; f++) {
      const fx = -16 + f * 7.5 + Math.sin(now * 20 + f * 2.1) * 2;
      const fy = 3 + Math.cos(now * 18 + f) * 1.2;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 4.5 - (f % 2) * 1.1, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 8. Gotas afiladas de alta velocidad saliendo disparadas de la cresta
    for (let d = 0; d < 8; d++) {
      const phase = (now * 2.6 + d * 0.14) % 1;
      const dx = 18 - phase * 58 + (d % 3) * 4;
      const dy = -26 + Math.sin(phase * Math.PI) * (-14) + (d % 4) * 5;
      const alpha = Math.sin(phase * Math.PI) * 0.95;
      ctx.fillStyle = d % 2 === 0 ? `rgba(255, 255, 255, ${alpha.toFixed(2)})` : `rgba(125, 211, 252, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(dx, dy, 3.2, 1.3, -0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // --- TIRO ÁGUILA (Águila Real/Calva en picada supersónica con plumaje detallado y onda de choque!) ---
  if (ball.superType === 'eagle') {
    const now = performance.now() / 1000;
    const vx = ball.vx ?? 1;
    const prevPt = ball.trail.length >= 2 ? ball.trail[ball.trail.length - 2] : null;
    const dyTrail = prevPt ? (ball.y - prevPt.y) : 0;
    const dxTrail = prevPt ? Math.abs(ball.x - prevPt.x) : 12;
    const dir = vx >= 0 ? 1 : -1;
    const pitch = Math.max(-0.28, Math.min(0.28, Math.atan2(dyTrail, dxTrail + 4) * 0.65));
    const flap = Math.sin(now * 24) * 8.5;
    const drawY = by - bz;

    // 1. Estela supersónica de viento y plumas sueltas sobre ball.trail
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      const px = Math.round(pt.x - camX);
      const py = Math.round(pt.y - camY - pt.z);
      ctx.save();
      ctx.globalAlpha = a * 0.45;
      ctx.strokeStyle = i % 2 === 0 ? '#fef08a' : '#e0f2fe';
      ctx.lineWidth = 1.2 + a * 2.2;
      ctx.beginPath();
      ctx.moveTo(px - dir * 6, py - 4 + Math.sin(now * 18 + i) * 2);
      ctx.lineTo(px + dir * 4, py - 4 + Math.sin(now * 18 + i) * 2);
      ctx.moveTo(px - dir * 8, py + 4 - Math.sin(now * 18 + i) * 2);
      ctx.lineTo(px + dir * 3, py + 4 - Math.sin(now * 18 + i) * 2);
      ctx.stroke();

      // Pequeñas plumas flotando en la estela
      if (i % 2 === 1) {
        ctx.translate(px, py + Math.sin(now * 14 + i * 2.3) * 5);
        ctx.rotate(now * 5 + i);
        ctx.globalAlpha = a * 0.85;
        ctx.fillStyle = i % 4 === 1 ? '#f8fafc' : '#92400e';
        ctx.beginPath();
        ctx.ellipse(0, 0, 3.6, 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(bx, drawY);
    if (dir < 0) ctx.scale(-1, 1);
    ctx.rotate(pitch);

    // 2. Cono supersónico dorado-celeste envolviendo el vuelo en picada
    const coneGrad = ctx.createLinearGradient(24, 0, -48, 0);
    coneGrad.addColorStop(0, 'rgba(254, 249, 195, 0.72)');
    coneGrad.addColorStop(0.35, 'rgba(250, 204, 21, 0.34)');
    coneGrad.addColorStop(0.7, 'rgba(186, 230, 253, 0.16)');
    coneGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.quadraticCurveTo(4, -15, -48, -22);
    ctx.lineTo(-38, 0);
    ctx.lineTo(-48, 22);
    ctx.quadraticCurveTo(4, 15, 26, 0);
    ctx.closePath();
    ctx.fill();

    // Anillo de ruptura de viento (onda Mach)
    const machPulse = (now * 4) % 1;
    ctx.strokeStyle = `rgba(254, 249, 195, ${(0.75 * (1 - machPulse)).toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(10 - machPulse * 24, 0, 4.5 + machPulse * 4, 13 + machPulse * 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 3. Cola blanca en abanico (plumas individuales bien definidas)
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.15;
    for (let t = -2; t <= 2; t++) {
      ctx.beginPath();
      ctx.moveTo(-10, t * 1.4);
      ctx.quadraticCurveTo(-19, t * 3.8, -26 + Math.abs(t) * 1.4, t * 4.4);
      ctx.quadraticCurveTo(-22, t * 2.2, -10, t * 1.4 + 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 4. Ala trasera (superior) con plumas primarias oscuras y coberteras doradas
    const backWingY = -16 + flap * 0.95;
    ctx.fillStyle = '#451a03';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(4, -3);
    ctx.quadraticCurveTo(-2, backWingY - 5, -18, backWingY - 2);
    // Puntas escalonadas de plumas primarias
    ctx.lineTo(-14, backWingY + 2);
    ctx.lineTo(-21, backWingY + 4);
    ctx.lineTo(-14, backWingY + 7);
    ctx.lineTo(-19, backWingY + 10);
    ctx.quadraticCurveTo(-10, -5 + flap * 0.35, -7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Capa media bronce-dorado del ala trasera
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.moveTo(3, -3);
    ctx.quadraticCurveTo(-2, backWingY + 1, -13, backWingY + 3);
    ctx.quadraticCurveTo(-7, -4 + flap * 0.3, -5, 0);
    ctx.closePath();
    ctx.fill();

    // 5. Cuerpo musculoso y aerodinámico marrón chocolate con brillo dorado
    const bodyGrad = ctx.createLinearGradient(-12, -5, 10, 6);
    bodyGrad.addColorStop(0, '#451a03');
    bodyGrad.addColorStop(0.55, '#78350f');
    bodyGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(-1, 1, 12, 5.8, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 6. Garras doradas listas para el ataque debajo del pecho
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1, 5.5);
    ctx.lineTo(5, 9.5);
    ctx.moveTo(-2, 5.5);
    ctx.lineTo(1, 9.5);
    ctx.stroke();
    // Uñas curvas afiladas negras
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(5, 9.5);
    ctx.lineTo(8, 8.8);
    ctx.moveTo(5, 9.5);
    ctx.lineTo(7, 11.4);
    ctx.moveTo(1, 9.5);
    ctx.lineTo(3.5, 11.2);
    ctx.stroke();

    // 7. Cabeza y cuello blanco níveo icónico de Águila con plumaje dentado
    const headGrad = ctx.createRadialGradient(11, -3.5, 1, 11, -2, 7.5);
    headGrad.addColorStop(0, '#ffffff');
    headGrad.addColorStop(0.7, '#f1f5f9');
    headGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = headGrad;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(5, -3.5);
    ctx.quadraticCurveTo(9, -7.8, 14.5, -5.2);
    ctx.quadraticCurveTo(17, -2.5, 15.5, 1.5);
    ctx.quadraticCurveTo(11, 4.2, 6, 3.8);
    // Plumaje dentado en el cuello
    ctx.lineTo(8, 1.6);
    ctx.lineTo(5.2, 0.2);
    ctx.lineTo(7.5, -1.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 8. Pico rapaz dorado curvo y ganchudo (característico del águila!)
    const beakGrad = ctx.createLinearGradient(14, -4, 24, 1);
    beakGrad.addColorStop(0, '#fef08a');
    beakGrad.addColorStop(0.55, '#facc15');
    beakGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = beakGrad;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(14.5, -4.2);
    ctx.quadraticCurveTo(21.5, -4.2, 23.5, 1.2); // punta ganchuda hacia abajo
    ctx.quadraticCurveTo(19.5, -0.4, 14.8, 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Mandíbula inferior pequeña
    ctx.fillStyle = '#ca8a04';
    ctx.beginPath();
    ctx.moveTo(14.6, 0.4);
    ctx.lineTo(19.2, 0.8);
    ctx.lineTo(15.2, 2.2);
    ctx.closePath();
    ctx.fill();

    // 9. Ojo feroz de águila (ceja inclinada + iris dorado + brillo)
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(12.2, -2.5, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(12.6, -2.4, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(11.7, -3.2, 0.9, 0.9);
    // Ceja rapaz marcada
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(9.8, -4.4);
    ctx.lineTo(14.4, -3.3);
    ctx.stroke();

    // 10. Ala delantera (primer plano) poderosa y majestuosa con 4 plumas de punta
    const frontWingY = 16 - flap * 0.95;
    const wingGrad = ctx.createLinearGradient(5, 0, -18, frontWingY);
    wingGrad.addColorStop(0, '#92400e');
    wingGrad.addColorStop(0.5, '#78350f');
    wingGrad.addColorStop(1, '#451a03');
    ctx.fillStyle = wingGrad;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(5, 1);
    ctx.quadraticCurveTo(0, frontWingY + 5, -17, frontWingY + 2);
    // Puntas escalonadas de plumas primarias
    ctx.lineTo(-13, frontWingY - 2);
    ctx.lineTo(-20, frontWingY - 4);
    ctx.lineTo(-13, frontWingY - 7);
    ctx.lineTo(-18, frontWingY - 10);
    ctx.quadraticCurveTo(-9, 5 - flap * 0.35, -7, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brillo dorado en el borde de ataque del ala delantera
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(4, 1.5);
    ctx.quadraticCurveTo(-1, frontWingY * 0.65, -12, frontWingY * 0.72);
    ctx.stroke();

    // Destello frontal supersónico en la punta del pico
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(25, -5);
    ctx.quadraticCurveTo(28, 0, 25, 5);
    ctx.stroke();

    ctx.restore();
    return;
  }

  // --- TIRO TOPO (Túnel subterráneo con montículo de tierra moviéndose y terrones volando!) ---
  if (ball.superType === 'mole') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const groundY = by + 3;
    ctx.save();
    // Surco / túnel de tierra removida detrás del topo
    for (let i = 6; i >= 1; i--) {
      const mx = bx - dir * (i * 12);
      ctx.fillStyle = `rgba(120, 53, 15, ${0.82 - i * 0.1})`;
      ctx.beginPath();
      ctx.ellipse(mx, groundY, 9, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Montículo principal activo rompiendo el césped
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx - 16, groundY + 2);
    ctx.quadraticCurveTo(bx, groundY - 16 - Math.abs(Math.sin(now * 24)) * 4, bx + 16, groundY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Terrones y piedras saltando hacia arriba
    for (let i = 0; i < 6; i++) {
      const phase = ((now * 6 + i * 0.22) % 1);
      const tx = bx + Math.sin(i * 2.4) * (10 + phase * 12);
      const ty = groundY - 6 - Math.sin(phase * Math.PI) * 18;
      ctx.fillStyle = i % 2 === 0 ? '#92400e' : '#d97706';
      ctx.beginPath();
      ctx.arc(tx, ty, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // --- TIRO PANTALLA DE LUZ DE COLORES (Muro prismático arcoíris deslumbrante!) ---
  if (ball.superType === 'prism') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const rainbow = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7'];
    ctx.save();
    ctx.translate(bx, by - bz);
    // Estela de franjas de luz multicolor
    const bandH = 6.2;
    const startY = -(rainbow.length * bandH) / 2;
    rainbow.forEach((col, idx) => {
      const y0 = startY + idx * bandH;
      const g = ctx.createLinearGradient(dir * 10, y0, -dir * 66, y0);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.78;
      ctx.fillRect(dir > 0 ? -66 : -10, y0, 76, bandH + 0.5);
    });
    // Pantalla frontal luminosa blanca-prisma
    ctx.globalAlpha = 0.95;
    const screenGrad = ctx.createLinearGradient(0, startY - 4, 0, -startY + 4);
    rainbow.forEach((col, idx) => screenGrad.addColorStop(idx / (rainbow.length - 1), col));
    ctx.fillStyle = screenGrad;
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 14;
    ctx.fillRect(dir * 4 - 4, startY - 3, 8, rainbow.length * bandH + 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(dir * 4 - 1.5, startY, 3, rainbow.length * bandH);
    // Destellos de estrellas prismáticas
    for (let s = 0; s < 5; s++) {
      const sy = startY + ((s * 9 + now * 45) % (rainbow.length * bandH));
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dir * 6 + Math.sin(now * 20 + s) * 3, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // --- TIRO CUBO DE RUBIK ---
  if (ball.superType === 'rubik') {
    const colors = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#f97316', '#ffffff'];
    const now = performance.now() / 1000;
    const shift = Math.floor(now * 9);
    ctx.save();
    ctx.translate(bx, by - bz);
    ctx.rotate(now * 7);
    const cell = 4;
    const half = 6;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-half - 1, -half - 1, 14, 14);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = colors[(r * 3 + c + shift) % colors.length];
        ctx.fillRect(-half + c * cell + 0.5, -half + r * cell + 0.5, cell - 1, cell - 1);
      }
    }
    ctx.restore();
    return;
  }

  // --- TIRO COHETE (cohete aeroespacial detallado con volumen metálico, remaches, escotilla y propulsor turbo!) ---
  if (ball.superType === 'rocket') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const turbo = Math.abs(ball.vx ?? 200) > 165;
    const drawY = by - bz;

    // Estela de humo denso + fuego de propulsor
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      ctx.fillStyle = turbo && i > ball.trail.length - 4 ? '#f97316' : 'rgba(226, 232, 240, 0.55)';
      ctx.globalAlpha = a * 0.65;
      ctx.beginPath();
      ctx.arc(Math.round(pt.x - camX), Math.round(pt.y - camY - pt.z), 3 + (1 - a) * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(bx, drawY);
    if (dir < 0) ctx.scale(-1, 1);

    // 1. Llamarada del propulsor (pequeña al arrancar -> cono turbo azul/amarillo/naranja al encender!)
    const flick = Math.sin(now * 45) * 2.5;
    const flameLen = (turbo ? 24 : 10) + flick;
    // Capa exterior naranja
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-13, -4.2);
    ctx.lineTo(-13 - flameLen, 0);
    ctx.lineTo(-13, 4.2);
    ctx.closePath();
    ctx.fill();
    // Capa media amarilla
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(-13, -2.6);
    ctx.lineTo(-13 - flameLen * 0.72, 0);
    ctx.lineTo(-13, 2.6);
    ctx.closePath();
    ctx.fill();
    // Núcleo plasma azul-blanco cuando está en turbo!
    if (turbo) {
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(-13, -1.4);
      ctx.lineTo(-13 - flameLen * 0.42, 0);
      ctx.lineTo(-13, 1.4);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Aletas estabilizadoras rojas aerodinámicas (superior e inferior)
    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-11, -5);
    ctx.lineTo(-17, -11);
    ctx.lineTo(-5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-11, 5);
    ctx.lineTo(-17, 11);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Tobera metálica trasera
    ctx.fillStyle = '#334155';
    ctx.fillRect(-14, -4, 4, 8);
    ctx.strokeRect(-14, -4, 4, 8);

    // 4. Fuselaje cilíndrico metálico con sombreado 3D real
    const bodyGrad = ctx.createLinearGradient(0, -6.5, 0, 6.5);
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(0.32, '#e2e8f0');
    bodyGrad.addColorStop(0.75, '#94a3b8');
    bodyGrad.addColorStop(1, '#475569');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-11, -6, 19, 12, 3);
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Líneas de paneles metálicos y franja roja
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-9, -5.5, 3, 11);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-2, -5.5);
    ctx.lineTo(-2, 5.5);
    ctx.stroke();

    // 5. Ojiva / punta cónica roja aerodinámica con brillo
    const noseGrad = ctx.createLinearGradient(8, -6, 8, 6);
    noseGrad.addColorStop(0, '#f87171');
    noseGrad.addColorStop(0.45, '#dc2626');
    noseGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = noseGrad;
    ctx.beginPath();
    ctx.moveTo(7, -6);
    ctx.quadraticCurveTo(15, -4, 19, 0);
    ctx.quadraticCurveTo(15, 4, 7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 6. Ventanilla circular de cabina con marco plateado y reflejo de vidrio
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(2.5, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(2.5, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1.7, -0.8, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Aleta central sutil
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-13, -1, 6, 2);

    ctx.restore();
    return;
  }

  // --- TIRO CORAZÓN (GRANDE, brillante y palpitante con lluvia de corazoncitos y mayor alcance!) ---
  if (ball.superType === 'heart') {
    const now = performance.now() / 1000;
    const pulse = 1 + Math.sin(now * 20) * 0.14;
    // Estela de mini corazones rosados y dorados
    for (let i = 0; i < ball.trail.length; i += 2) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      ctx.globalAlpha = a * 0.8;
      drawHeartShape(
        ctx,
        Math.round(pt.x - camX),
        Math.round(pt.y - camY - pt.z),
        5.2 * a,
        i % 4 === 0 ? '#f472b6' : '#fde047'
      );
    }
    ctx.globalAlpha = 1;

    // Aura rosada-dorada expansiva
    const hGrad = ctx.createRadialGradient(bx, by - bz, 3, bx, by - bz, 25);
    hGrad.addColorStop(0, 'rgba(244, 114, 182, 0.78)');
    hGrad.addColorStop(0.55, 'rgba(250, 204, 21, 0.35)');
    hGrad.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.arc(bx, by - bz, 25, 0, Math.PI * 2);
    ctx.fill();

    // Corazón principal GRANDE palpitando + destellos alrededor
    drawHeartShape(ctx, bx, by - bz, 15.2 * pulse, '#ec4899', '#ffffff');
    for (let k = 0; k < 4; k++) {
      const ang = now * 7 + (k * Math.PI) / 2;
      const sx = bx + Math.cos(ang) * 16;
      const sy = by - bz + Math.sin(ang) * 13;
      drawHeartShape(ctx, sx, sy, 3.2, k % 2 === 0 ? '#fde047' : '#f9a8d4');
    }
    return;
  }

  // --- TIRO CERVEZA (exclusivo hombres ♂: jarra dorada espumosa 2D HD volando con burbujas y espuma!) ---
  if (ball.superType === 'beer') {
    const now = performance.now() / 1000;
    const drawY = by - bz;
    const tilt = Math.sin(now * 16) * 0.22;

    // Estela de burbujas doradas y copos de espuma blanca
    for (let i = 0; i < ball.trail.length; i += 2) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.fillStyle = i % 4 === 0 ? '#ffffff' : '#fbbf24';
      ctx.beginPath();
      ctx.arc(Math.round(pt.x - camX), Math.round(pt.y - camY - pt.z), 3.6 * a + 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Aura dorada espumosa brillante
    const bGrad = ctx.createRadialGradient(bx, drawY, 3, bx, drawY, 24);
    bGrad.addColorStop(0, 'rgba(251, 191, 36, 0.78)');
    bGrad.addColorStop(0.55, 'rgba(254, 243, 199, 0.35)');
    bGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(bx, drawY, 24, 0, Math.PI * 2);
    ctx.fill();

    // Jarra de cerveza 2D HD
    ctx.save();
    ctx.translate(bx, drawY);
    ctx.rotate(tilt);

    // Asa de vidrio a la derecha
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(8, 1, 5.2, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Cuerpo de la jarra con cerveza dorada ámbar
    const mugGrad = ctx.createLinearGradient(-8, -9, 8, 11);
    mugGrad.addColorStop(0, '#fde047');
    mugGrad.addColorStop(0.5, '#f59e0b');
    mugGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = mugGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-8.5, -8, 17, 19, 3);
    ctx.fill();
    ctx.stroke();

    // Rayas de brillo vertical del vaso
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.fillRect(-5.5, -5, 2.5, 13);
    ctx.fillRect(0.5, -5, 2, 13);

    // Espuma blanca esponjosa rebosando arriba!
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    const foams = [
      { x: -6, y: -9, r: 4.5 },
      { x: -1, y: -11, r: 5.5 },
      { x: 5, y: -9.5, r: 4.6 },
      { x: 8, y: -6.5, r: 3.2 },
    ];
    for (const f of foams) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Burbujas espumosas orbitando alrededor
    for (let k = 0; k < 4; k++) {
      const ang = now * 8 + (k * Math.PI) / 2;
      const sx = bx + Math.cos(ang) * 16;
      const sy = drawY + Math.sin(ang) * 13;
      ctx.fillStyle = k % 2 === 0 ? '#ffffff' : '#fde047';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // --- TIRO HOLOGRAMA x3 (3 balones en abanico rosa-violeta confundiendo defensas!) ---
  if (ball.superType === 'mirage') {
    const now = performance.now() / 1000;
    const spread = Math.min(26, 10 + (ball.superTimer ?? 0) * 28);
    const drawY = by - bz;
    for (const lane of [-1, 0, 1] as const) {
      const ly = drawY + lane * spread;
      const isCenter = lane === 0;
      ctx.save();
      ctx.globalAlpha = isCenter ? 0.98 : 0.65;
      const mGrad = ctx.createRadialGradient(bx - 2, ly - 2, 2, bx, ly, 10.5);
      mGrad.addColorStop(0, '#ffffff');
      mGrad.addColorStop(0.45, '#f472b6');
      mGrad.addColorStop(1, 'rgba(168, 85, 247, 0.25)');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.arc(bx, ly, 9.5 + Math.sin(now * 16 + lane) * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isCenter ? '#fde047' : '#f9a8d4';
      ctx.lineWidth = isCenter ? 2 : 1.3;
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  // --- TIRO CANGURO (Balón elástico verde-lima dando botes altísimos con ondas de impacto!) ---
  if (ball.superType === 'kangaroo') {
    const drawY = by - bz;
    // Aro elástico en el césped debajo del salto
    ctx.save();
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(bx, by + 2, 11 + Math.min(8, bz * 0.12), 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Estela verde neón
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      ctx.fillStyle = `rgba(163, 230, 53, ${(a * 0.6).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(pt.x - camX, pt.y - camY - pt.z, 2.5 + a * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Esfera elástica brillante
    const kGrad = ctx.createRadialGradient(bx - 2, drawY - 2, 1.5, bx, drawY, 9.5);
    kGrad.addColorStop(0, '#ffffff');
    kGrad.addColorStop(0.45, '#bef264');
    kGrad.addColorStop(1, '#15803d');
    ctx.fillStyle = kGrad;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, drawY, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // --- TIRO AGUJERO NEGRO (Singularidad gravitacional morada-negra con brazos espirales!) ---
  if (ball.superType === 'blackhole') {
    const now = performance.now() / 1000;
    const drawY = by - bz;
    const outerR = 19 + Math.sin(now * 10) * 2;
    const bhGrad = ctx.createRadialGradient(bx, drawY, 2, bx, drawY, outerR);
    bhGrad.addColorStop(0, '#000000');
    bhGrad.addColorStop(0.55, '#581c87');
    bhGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = bhGrad;
    ctx.beginPath();
    ctx.arc(bx, drawY, outerR, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(bx, drawY);
    for (let i = 0; i < 6; i++) {
      const a0 = now * 10 + (i * Math.PI * 2) / 6;
      const startR = outerR * 0.95;
      ctx.strokeStyle = i % 2 === 0 ? '#e9d5ff' : '#a855f7';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * startR, Math.sin(a0) * startR);
      ctx.quadraticCurveTo(Math.cos(a0 + 0.7) * (startR * 0.45), Math.sin(a0 + 0.7) * (startR * 0.45), 0, 0);
      ctx.stroke();
    }
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(0, 0, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // --- TIRO TERREMOTO (Fisura tectónica con lava ardiente partiendo el césped!) ---
  if (ball.superType === 'quake') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const groundY = by + 2;
    ctx.save();
    // Grieta de lava abriéndose detrás del balón
    const tailLen = Math.min(115, 22 + ball.trail.length * 6.5);
    const startX = bx - dir * tailLen;
    const segs = 7;
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const x = startX + (bx - startX) * u;
      const jag = i === 0 || i === segs ? 0 : Math.sin(i * 2.9 + now * 6) * 4.5;
      pts.push({ x, y: groundY + jag });
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = '#291509';
    ctx.lineWidth = 16;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 11;
    ctx.stroke();

    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 6.5;
    ctx.stroke();

    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3.8;
    ctx.stroke();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Roca/lava en la punta rompiendo la tierra
    const qGrad = ctx.createRadialGradient(bx, groundY - 4, 2, bx, groundY - 4, 12);
    qGrad.addColorStop(0, '#fef08a');
    qGrad.addColorStop(0.5, '#f97316');
    qGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = qGrad;
    ctx.beginPath();
    ctx.arc(bx, groundY - 4, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // --- TIRO RELÁMPAGO (zig-zag eléctrico clásico con venas ramificadas!) ---
  if (ball.superType === 'lightning') {
    drawLightningBall(ctx, bx, by, bz, ball.trail, camX, camY);
    return;
  }

  // --- TIRO TRUENO (Esfera de alto voltaje en línea recta lanzando rayos y truenos en todas direcciones!) ---
  if (ball.superType === 'thunder') {
    const now = performance.now() / 1000;
    const tick = Math.floor(now * 22);
    const drawY = by - bz;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;

    // Estela de plasma azul-dorado con trazos eléctricos quebrados
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      const px = Math.round(pt.x - camX);
      const py = Math.round(pt.y - camY - pt.z);
      ctx.save();
      ctx.globalAlpha = a * 0.8;
      ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#fde047';
      ctx.beginPath();
      ctx.arc(px, py, 2.5 + a * 5.2, 0, Math.PI * 2);
      ctx.fill();
      if (i > 0) {
        const prev = ball.trail[i - 1];
        const ppx = Math.round(prev.x - camX);
        const ppy = Math.round(prev.y - camY - prev.z);
        ctx.strokeStyle = i % 2 === 0 ? '#fef08a' : '#7dd3fc';
        ctx.lineWidth = 1.6 * a;
        ctx.beginPath();
        ctx.moveTo(ppx, ppy);
        ctx.lineTo((ppx + px) * 0.5, (ppy + py) * 0.5 + Math.sin(now * 40 + i * 2.1) * 5.5);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(bx, drawY);

    // Aura eléctrica intensa alrededor de la esfera trueno
    const tGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    tGlow.addColorStop(0, '#ffffff');
    tGlow.addColorStop(0.35, '#fde047');
    tGlow.addColorStop(0.7, 'rgba(56, 189, 248, 0.78)');
    tGlow.addColorStop(1, 'rgba(37, 99, 235, 0)');
    ctx.fillStyle = tGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    // 6 rayos / truenos quebrados saliendo disparados desde el balón hacia todas direcciones!
    for (let k = 0; k < 6; k++) {
      const seed = tick * 13.7 + k * 7.3;
      const ang = (k / 6) * Math.PI * 2 + Math.sin(seed * 0.4) * 0.45;
      const len = 16 + Math.abs(Math.sin(seed)) * 12;
      const p1x = Math.cos(ang + 0.18) * (len * 0.38);
      const p1y = Math.sin(ang + 0.18) * (len * 0.38);
      const p2x = Math.cos(ang - 0.22) * (len * 0.72);
      const p2y = Math.sin(ang - 0.22) * (len * 0.72);
      const p3x = Math.cos(ang + 0.08) * len;
      const p3y = Math.sin(ang + 0.08) * len;

      // Halo azul/dorado del rayo
      ctx.strokeStyle = k % 2 === 0 ? '#38bdf8' : '#facc15';
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(p3x, p3y);
      ctx.stroke();

      // Ramificación secundaria del rayo
      const forkX = p2x + Math.cos(ang + 0.7) * 7.5;
      const forkY = p2y + Math.sin(ang + 0.7) * 7.5;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p2x, p2y);
      ctx.lineTo(forkX, forkY);
      ctx.stroke();

      // Núcleo blanco incandescente
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(p3x, p3y);
      ctx.moveTo(p2x, p2y);
      ctx.lineTo(forkX, forkY);
      ctx.stroke();
    }

    // Núcleo del balón trueno electrificado
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Arco de impacto frontal
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(dir * 2, 0, 11, -0.7, 0.7, dir < 0);
    ctx.stroke();

    ctx.restore();
    return;
  }

  // --- TIRO APLANADORA (bola metálica GIGANTE pesada rodando imparable con surco en el césped!) ---
  if (ball.superType === 'bowling') {
    const now = performance.now() / 1000;
    const drawY = by - bz;
    const R = 14.5;

    // Surco aplastado oscuro detrás de la aplanadora
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.globalAlpha = a * 0.6;
      ctx.beginPath();
      ctx.ellipse(Math.round(pt.x - camX), Math.round(pt.y - camY + 3), R * 0.85, R * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Sombra pesada debajo
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 4, R * 1.08, R * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();

    // Esfera metálica gigante con brillo de acero y remaches girando
    ctx.save();
    ctx.translate(bx, drawY - 4);
    const steelGrad = ctx.createRadialGradient(-5, -5, 2, 0, 0, R);
    steelGrad.addColorStop(0, '#f8fafc');
    steelGrad.addColorStop(0.35, '#94a3b8');
    steelGrad.addColorStop(0.75, '#334155');
    steelGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = steelGrad;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Banda roja + remaches metálicos rotando pesado
    ctx.rotate(now * 6);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-R + 2, 0);
    ctx.lineTo(R - 2, 0);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (R * 0.65), Math.sin(a) * (R * 0.65), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // --- TIRO BOMBA (bomba clásica TNT detallada con mecha chispeando y resplandor rojo!) ---
  if (ball.superType === 'bomb') {
    const now = performance.now() / 1000;
    const drawY = by - bz;
    const pulse = 1 + Math.sin(now * 24) * 0.08;

    // Estela de humo oscuro y chispas
    for (let i = 0; i < ball.trail.length; i += 2) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      ctx.fillStyle = i % 4 === 0 ? '#f97316' : 'rgba(51, 65, 85, 0.55)';
      ctx.globalAlpha = a * 0.7;
      ctx.beginPath();
      ctx.arc(Math.round(pt.x - camX), Math.round(pt.y - camY - pt.z - 2), 3 + a * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Sombra en el suelo
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 2, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(bx, drawY - 2);
    ctx.scale(pulse, pulse);

    // Resplandor rojo de alerta detrás de la bomba
    const bGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, 17);
    bGlow.addColorStop(0, 'rgba(239, 68, 68, 0.55)');
    bGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = bGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();

    // Casquillo metálico superior
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-3.5, -13, 7, 4);
    ctx.strokeRect(-3.5, -13, 7, 4);

    // Mecha curva encendida
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.quadraticCurveTo(4, -18, 9, -16);
    ctx.stroke();

    // Chispa brillante estrellada en la punta de la mecha
    const sparkR = Math.floor(now * 28) % 2 === 0 ? 4.5 : 3;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(9, -16, sparkR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(9, -16, sparkR * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Cuerpo esférico negro metálico con brillo especular
    const bodyGrad = ctx.createRadialGradient(-4, -4, 1.5, 0, 0, 11);
    bodyGrad.addColorStop(0, '#64748b');
    bodyGrad.addColorStop(0.35, '#1e293b');
    bodyGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Franja roja de dinamita + letras blancas "TNT"
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-10, -3.5, 20, 7);
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-10, -3.5, 20, 7);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 6.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TNT', 0, 2.2);

    // Reflejo curvo superior izquierdo
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-4.5, -5.5, 2.6, 1.4, -0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }

  // --- TIRO CONGELADOR (PARED GIGANTE de cristales de hielo avanzando y congelando a los cercanos!) ---
  if (ball.superType === 'freeze') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const drawY = by - bz;

    // Estela de escarcha congelada en el piso
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.globalAlpha = a * 0.65;
      ctx.fillRect(Math.round(pt.x - camX - 4), Math.round(pt.y - camY - 22), 8, 44);
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(bx, drawY);
    if (dir < 0) ctx.scale(-1, 1);

    // Aura helada grande
    const fGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
    fGrad.addColorStop(0, 'rgba(186, 230, 253, 0.65)');
    fGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Pared vertical de 5 grandes cristales / picos de hielo (~46px de alto!)
    const wallGrad = ctx.createLinearGradient(-10, -24, 12, 24);
    wallGrad.addColorStop(0, '#e0f2fe');
    wallGrad.addColorStop(0.5, '#67e8f9');
    wallGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = wallGrad;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-7, -23);
    ctx.lineTo(9, -18);
    ctx.lineTo(4, -10);
    ctx.lineTo(13, -3);
    ctx.lineTo(5, 4);
    ctx.lineTo(11, 12);
    ctx.lineTo(4, 18);
    ctx.lineTo(8, 23);
    ctx.lineTo(-7, 23);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brillos internos cristalinos + copos
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillRect(-4, -17, 3, 14);
    ctx.fillRect(-2, 3, 3, 13);
    for (let k = 0; k < 4; k++) {
      const sy = -18 + k * 12 + Math.sin(now * 12 + k) * 2;
      const sx = -12 - ((now * 28 + k * 9) % 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.restore();
    return;
  }

  // --- TIRO TORNADO (embudo ALTO derecho con vórtice de succión en el césped!) ---
  if (ball.superType === 'tornado') {
    const now = performance.now() / 1000;
    // Zona de succión en el piso
    ctx.fillStyle = 'rgba(45, 212, 191, 0.22)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 2, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // 11 anillos altos subiendo ~48px
    for (let i = 0; i < 11; i++) {
      const rw = 4.5 + i * 2.1;
      const sway = Math.sin(now * 24 + i * 0.75) * (1.8 + i * 0.28);
      const ry = by - i * 4.4;
      ctx.strokeStyle = i % 2 === 0 ? '#2dd4bf' : '#e0f2fe';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(bx + sway, ry, rw, 2.4 + i * 0.14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Partículas de viento girando alrededor del embudo alto
    for (let k = 0; k < 5; k++) {
      const a = now * 14 + (k * Math.PI * 2) / 5;
      const px = bx + Math.cos(a) * (9 + k * 3);
      const py = by - 6 - k * 8 + Math.sin(a) * 3;
      ctx.fillStyle = k % 2 === 0 ? '#ffffff' : '#5eead4';
      ctx.fillRect(px, py, 2.2, 2.2);
    }
    return;
  }

  // --- TIRO RINOCERONTE (RINOCERONTE COMPLETO GRANDE GALOPANDO CON ARMADURA, 4 PATAS ANIMADAS, 2 CUERNOS Y VAPOR!) ---
  if (ball.superType === 'rhino') {
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const now = performance.now() / 1000;
    const charging = Math.abs(ball.vx ?? 200) > 150;
    const gallop = now * (charging ? 22 : 12);
    const bob = Math.abs(Math.sin(gallop)) * 3.2;
    const drawY = by - bz;

    // Nubes grandes de polvo levantadas por las pezuñas al galopar
    for (let i = 0; i < 5; i++) {
      const phase = (now * (charging ? 5 : 3) + i * 0.2) % 1;
      const dx = bx - dir * (16 + phase * 28);
      const dy = by + 4 - phase * 10 + Math.sin(i * 2) * 3;
      ctx.fillStyle = `rgba(226, 232, 240, ${(0.6 * (1 - phase)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(dx, dy, 3.5 + phase * 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sombra grande en el césped
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 5, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(bx, drawY - 8 - bob);
    if (dir < 0) ctx.scale(-1, 1);

    // 1. Patas traseras y delanteras del lado lejano (sombreadas, galopando!)
    const strideA = Math.sin(gallop) * 6;
    const strideB = Math.sin(gallop + Math.PI) * 6;
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.3;
    // Pata trasera lejana
    ctx.beginPath();
    ctx.roundRect(-17 + strideB * 0.7, 3, 6, 11, 2);
    ctx.fill();
    ctx.stroke();
    // Pata delantera lejana
    ctx.beginPath();
    ctx.roundRect(4 + strideA * 0.7, 3, 6, 11, 2);
    ctx.fill();
    ctx.stroke();

    // 2. Cola trasera con mechón moviéndose
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, -2);
    ctx.quadraticCurveTo(-26, -1 + Math.sin(gallop) * 2, -28, 4);
    ctx.stroke();

    // 3. Cuerpo grande acorazado con sombreado 3D metálico-gris + pliegues de armadura!
    const bodyGrad = ctx.createLinearGradient(0, -13, 0, 8);
    bodyGrad.addColorStop(0, '#94a3b8');
    bodyGrad.addColorStop(0.45, '#64748b');
    bodyGrad.addColorStop(1, '#334155');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-5, -2, 16, 10.5, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Placas / pliegues característicos de la piel de rinoceronte
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-11, -2, 9, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2, -2, 9.5, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // 4. Patas cercanas (más claras, con pezuñas oscuras galopando fuerte!)
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.4;
    // Pata trasera cercana
    ctx.beginPath();
    ctx.roundRect(-14 + strideA, 3, 6.5, 11.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-14 + strideA, 12.5, 6.5, 2.5);
    // Pata delantera cercana
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.roundRect(6 + strideB, 3, 6.5, 11.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6 + strideB, 12.5, 6.5, 2.5);

    // 5. Cabeza poderosa agachada embistiendo
    const headGrad = ctx.createLinearGradient(8, -12, 22, 6);
    headGrad.addColorStop(0, '#94a3b8');
    headGrad.addColorStop(0.6, '#64748b');
    headGrad.addColorStop(1, '#334155');
    ctx.fillStyle = headGrad;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(6, -10);
    ctx.quadraticCurveTo(16, -11, 23, -3);
    ctx.lineTo(24, 3);
    ctx.quadraticCurveTo(17, 7, 8, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Orejas puntiagudas atrás de la cabeza
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(7, -9);
    ctx.lineTo(5, -16);
    ctx.lineTo(11, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ojo furioso rojo brillante + ceja enojada
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(13, -6, 3.5, 2.5);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(15, -5.5, 1.2, 1.2);
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(12, -7.5);
    ctx.lineTo(17.5, -5.5);
    ctx.stroke();

    // 6. ¡DOS CUERNOS CURVOS REALISTAS DE MARFIL (cuerno pequeño atrás + GRAN CUERNO frontal)!
    // Cuerno secundario pequeño
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(16, -5);
    ctx.quadraticCurveTo(19, -11, 21, -10);
    ctx.lineTo(19, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // GRAN CUERNO FRONTAL curvo (con brillo dorado si ya entró en turbo!)
    ctx.fillStyle = charging ? '#fef9c3' : '#f8fafc';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, -2);
    ctx.quadraticCurveTo(28, -9, 32, -16);
    ctx.quadraticCurveTo(29, -3, 24, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bufido de vapor blanco saliendo de la nariz!
    const steam = (now * 4) % 1;
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.75 * (1 - steam)).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(24 + steam * 9, 1 - steam * 6, 2 + steam * 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }

  // --- TIRO T-REX (T-REX COMPLETO GIGANTE CORRIENDO A PISOTONES CON COLA, PATAS MUSCULOSAS, BRACITOS Y MANDÍBULA MORDIENDO!) ---
  if (ball.superType === 'trex') {
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const now = performance.now() / 1000;
    const stride = now * 16;
    const bob = Math.abs(Math.sin(stride)) * 3.5;
    const chomp = Math.floor(now * 10) % 2 === 0 ? 5.5 : 1;
    const drawY = by - bz;

    // Polvo sísmico bajo las pisadas gigantes
    for (let i = 0; i < 4; i++) {
      const ph = (now * 4 + i * 0.25) % 1;
      ctx.fillStyle = `rgba(214, 180, 130, ${(0.55 * (1 - ph)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(bx - dir * (10 + ph * 26), by + 5 - ph * 8, 3 + ph * 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sombra gigante en el césped (2x)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(bx - dir * 6, by + 8, 44, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(bx, drawY - 26 - bob * 1.6);
    ctx.scale(dir * 2, 2);

    // 1. Pata trasera lejana (sombreada)
    const legA = Math.sin(stride) * 7;
    const legB = Math.sin(stride + Math.PI) * 7;
    ctx.fillStyle = '#14532d';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-9 + legB * 0.7, 3, 7, 13, 3);
    ctx.fill();
    ctx.stroke();

    // 2. Cola larga jurásica ondeando atrás
    const tailWag = Math.sin(stride * 0.8) * 3;
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(-22, -6 + tailWag * 0.4, -34, -2 + tailWag);
    ctx.quadraticCurveTo(-22, 4 + tailWag * 0.5, -9, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Cuerpo musculoso inclinado hacia adelante + panza clara + rayas de tigre/jurásicas
    const bodyGrad = ctx.createLinearGradient(0, -14, 0, 8);
    bodyGrad.addColorStop(0, '#22c55e');
    bodyGrad.addColorStop(0.55, '#16a34a');
    bodyGrad.addColorStop(1, '#14532d');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(-2, -3, 14, 10, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Panza crema amarillenta
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(-1, 3, 10, 4.5, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Rayas oscuras en el lomo
    ctx.fillStyle = '#14532d';
    ctx.fillRect(-10, -11, 3, 5);
    ctx.fillRect(-4, -12, 3, 6);
    ctx.fillRect(2, -11, 3, 5);

    // 4. Pata trasera cercana musculosa con 3 garras blancas!
    ctx.fillStyle = '#16a34a';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-5 + legA * 0.6, 2, 6, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-7 + legA, 6, 6.5, 11, 2);
    ctx.fill();
    ctx.stroke();
    // Garritas del pie
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-1 + legA, 14.5, 4, 2.5);

    // 5. ¡Bracitos chiquitos típicos de T-Rex moviéndose!
    ctx.fillStyle = '#22c55e';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(7, -1 + Math.sin(stride) * 1.5, 6, 3, 1);
    ctx.fill();
    ctx.stroke();

    // 6. ¡CABEZA GIGANTE DE T-REX con mandíbula enorme mordiendo!
    // Cráneo superior
    ctx.fillStyle = '#22c55e';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, -15);
    ctx.quadraticCurveTo(14, -18, 26, -13);
    ctx.lineTo(27, -6);
    ctx.lineTo(9, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Interior rojo de la boca abierta
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(10, -6, 15, chomp + 3);

    // Dientes superiores filosos
    ctx.fillStyle = '#ffffff';
    for (let t = 0; t < 4; t++) {
      ctx.beginPath();
      ctx.moveTo(12 + t * 3.5, -6);
      ctx.lineTo(13.5 + t * 3.5, -2.5);
      ctx.lineTo(15 + t * 3.5, -6);
      ctx.closePath();
      ctx.fill();
    }

    // Mandíbula inferior abriendo y cerrando!
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(8, -5 + chomp);
    ctx.lineTo(25, -4 + chomp);
    ctx.lineTo(22, 1 + chomp);
    ctx.lineTo(8, 0 + chomp);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dientes inferiores
    ctx.fillStyle = '#ffffff';
    for (let t = 0; t < 3; t++) {
      ctx.fillRect(13 + t * 3.8, -6.5 + chomp, 2, 2.5);
    }

    // Ojo amarillo reptil feroz con pupila vertical
    ctx.fillStyle = '#fde047';
    ctx.fillRect(11, -14, 4.5, 3.5);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(13, -14, 1.4, 3.5);

    ctx.restore();
    return;
  }

  // --- TIRO UNICORNIO (estela arcoíris + cabeza blanca con cuerno dorado!) ---
  if (ball.superType === 'unicorn') {
    const rainbow = ['#ef4444', '#f97316', '#fde047', '#22c55e', '#38bdf8', '#a855f7'];
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      ctx.fillStyle = rainbow[i % rainbow.length];
      ctx.globalAlpha = ((i + 1) / (ball.trail.length + 1)) * 0.85;
      ctx.fillRect(Math.round(pt.x - camX - 3), Math.round(pt.y - camY - pt.z - 3), 6, 6);
    }
    ctx.globalAlpha = 1;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    ctx.save();
    ctx.translate(bx, by - bz);
    if (dir < 0) ctx.scale(-1, 1);
    // Crin rosada
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(-10, -9, 7, 10);
    // Cabeza blanca
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -3, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(2, -4, 7, 5);
    // Ojo tierno
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(2, -6, 2, 2);
    // Cuerno dorado brillante
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(4, -8);
    ctx.lineTo(13, -15);
    ctx.lineTo(7, -5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  // --- TIRO FÉNIX (Huevo ardiente que sube y se agrieta -> ¡eclosiona en el aire en un FÉNIX MAJESTUOSO en llamas!) ---
  if (ball.superType === 'phoenix') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const st = ball.superTimer ?? 1.2;
    const drawY = by - bz;

    // FASE 1 (0..0.95s): HUEVO ARDIENTE DEL FÉNIX SUBIENDO Y AGRIETÁNDOSE!
    if (st < 0.95) {
      const wobble = st > 0.55 ? Math.sin(now * 42) * 2.5 : Math.sin(now * 10) * 0.8;
      // Nido de fuego en el piso debajo del huevo
      ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
      ctx.beginPath();
      ctx.ellipse(bx, by + 2, 16, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(bx + wobble, drawY - 4);

      // Aura incandescente creciendo antes de romperse
      const auraR = 14 + st * 14;
      const eGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
      eGlow.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
      eGlow.addColorStop(0.55, 'rgba(249, 115, 22, 0.55)');
      eGlow.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = eGlow;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Forma de huevo dorado-naranja con volumen 3D
      const eggGrad = ctx.createRadialGradient(-3, -4, 1.5, 0, 0, 12);
      eggGrad.addColorStop(0, '#fef9c3');
      eggGrad.addColorStop(0.45, '#f59e0b');
      eggGrad.addColorStop(0.85, '#b45309');
      eggGrad.addColorStop(1, '#7c2d12');
      ctx.fillStyle = eggGrad;
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.5, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Grietas luminosas apareciendo a medida que va a eclosionar!
      if (st > 0.35) {
        ctx.strokeStyle = st > 0.7 ? '#ffffff' : '#fef08a';
        ctx.lineWidth = st > 0.7 ? 2.0 : 1.3;
        ctx.beginPath();
        ctx.moveTo(-6, -2);
        ctx.lineTo(-2, 1);
        ctx.lineTo(1, -3);
        ctx.lineTo(5, 1);
        ctx.lineTo(7, -1);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // FASE 2 (0.95s+): ¡FÉNIX MAJESTUOSO DE CUERPO COMPLETO EN LLAMAS CON ESTELA DE FUEGO INTENSO!
    const flap = Math.sin(now * 19) * 11;
    // Estela gruesa y viva de FUEGO (3 capas: rojo -> naranja -> amarillo brillante) por todo su recorrido!
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      const px = Math.round(pt.x - camX);
      const py = Math.round(pt.y - camY - pt.z);
      const flicker = Math.sin(now * 34 + i * 1.9) * 2.5;
      // Capa exterior roja llameante
      ctx.fillStyle = '#dc2626';
      ctx.globalAlpha = a * 0.55;
      ctx.beginPath();
      ctx.arc(px, py + flicker * 0.5, 4.5 + a * 8.5, 0, Math.PI * 2);
      ctx.fill();
      // Capa media naranja viva
      ctx.fillStyle = '#f97316';
      ctx.globalAlpha = a * 0.78;
      ctx.beginPath();
      ctx.arc(px, py - flicker * 0.3, 3 + a * 5.8, 0, Math.PI * 2);
      ctx.fill();
      // Núcleo amarillo incandescente
      if (i > 1) {
        ctx.fillStyle = '#fef08a';
        ctx.globalAlpha = a * 0.85;
        ctx.beginPath();
        ctx.arc(px, py, 1.5 + a * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(bx, drawY);
    if (dir < 0) ctx.scale(-1, 1);

    // Resplandor solar intenso + lenguas de fuego girando alrededor del Fénix!
    const pGlow = ctx.createRadialGradient(0, 0, 5, 0, 0, 34);
    pGlow.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
    pGlow.addColorStop(0.5, 'rgba(249, 115, 22, 0.55)');
    pGlow.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = pGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();

    // 8 lenguas de fuego danzando alrededor de todo el cuerpo del Fénix!
    for (let f = 0; f < 8; f++) {
      const ang = now * 11 + (f * Math.PI * 2) / 8;
      const dist = 16 + Math.sin(now * 22 + f * 1.7) * 4;
      const fx = Math.cos(ang) * dist;
      const fy = Math.sin(ang) * (dist * 0.78);
      ctx.fillStyle = f % 2 === 0 ? '#f97316' : '#fde047';
      ctx.beginPath();
      ctx.moveTo(fx, fy - 4.5);
      ctx.quadraticCurveTo(fx - 7, fy, fx - 11, fy + 2);
      ctx.quadraticCurveTo(fx - 3, fy + 4.5, fx + 3, fy);
      ctx.closePath();
      ctx.fill();
    }

    // 1. Tres largas plumas de cola flameantes ondulando atrás
    for (let c = -1; c <= 1; c++) {
      const wave = Math.sin(now * 16 + c * 1.4) * 5;
      ctx.strokeStyle = c === 0 ? '#fde047' : '#f97316';
      ctx.lineWidth = c === 0 ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.moveTo(-6, c * 2);
      ctx.quadraticCurveTo(-20, c * 6 + wave * 0.5, -34, c * 8 - wave);
      ctx.stroke();
    }

    // 2. Ala trasera (superior, batiendo amplio con capas rojo -> naranja -> oro!)
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(2, -2);
    ctx.quadraticCurveTo(-8, -20 + flap, -22, -16 + flap * 1.15);
    ctx.quadraticCurveTo(-10, -7 + flap * 0.4, -8, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(1, -2);
    ctx.quadraticCurveTo(-6, -15 + flap * 0.85, -17, -12 + flap);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();

    // 3. Cuerpo aerodinámico de ave de fuego + cuello arqueado
    const bGrad = ctx.createLinearGradient(-10, -5, 14, 5);
    bGrad.addColorStop(0, '#f97316');
    bGrad.addColorStop(0.55, '#fde047');
    bGrad.addColorStop(1, '#ffffff');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 5.2, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4. Cabeza de Fénix con cresta de plumas doradas y pico afilado!
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(11, -3, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cresta real flameante
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(9, -7);
    ctx.lineTo(1, -13);
    ctx.lineTo(12, -8);
    ctx.lineTo(6, -14);
    ctx.lineTo(13, -6);
    ctx.closePath();
    ctx.fill();
    // Pico dorado afilado
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(14.5, -4.5);
    ctx.lineTo(21, -2);
    ctx.lineTo(14.5, -0.5);
    ctx.closePath();
    ctx.fill();
    // Ojo brillante
    ctx.fillStyle = '#090d16';
    ctx.fillRect(12, -4.5, 2, 1.8);

    // 5. Ala delantera (inferior, batiendo amplio con plumas doradas!)
    ctx.fillStyle = '#f97316';
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(3, 2);
    ctx.quadraticCurveTo(-5, 19 - flap, -20, 17 - flap * 1.15);
    ctx.quadraticCurveTo(-8, 8 - flap * 0.4, -7, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(2, 2);
    ctx.quadraticCurveTo(-4, 13 - flap * 0.8, -14, 11 - flap * 0.9);
    ctx.lineTo(-5, 1);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
    return;
  }

  // --- TIRO PULPO (KRAKEN ANIME CEL-SHADED: cúpula estilizada, 5 tentáculos gruesos cónicos con ventosas y tinta!) ---
  if (ball.superType === 'octopus') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const drawY = by - bz;
    const bob = Math.sin(now * 10) * 2.5;

    // Estela de manchas de tinta oscura en el césped
    for (let i = 0; i < ball.trail.length; i += 2) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      ctx.fillStyle = 'rgba(24, 10, 48, 0.62)';
      ctx.globalAlpha = a * 0.7;
      ctx.beginPath();
      ctx.ellipse(Math.round(pt.x - camX), Math.round(pt.y - camY + 3), 5 + a * 6, 3 + a * 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Sombra bajo el pulpo
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(bx - dir * 3, by + 5, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(bx, drawY - 7 + bob);
    if (dir < 0) ctx.scale(-1, 1);

    // Helper para dibujar un tentáculo grueso que se afina en punta curvada con ventosas
    const drawTentacle = (
      baseY: number,
      len: number,
      amp: number,
      phase: number,
      fill: string
    ): void => {
      const w1 = Math.sin(now * 11 + phase) * amp;
      const w2 = Math.cos(now * 9 + phase) * amp;
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2, baseY - 3.2);
      ctx.quadraticCurveTo(-len * 0.45, baseY - 4 + w1, -len, baseY + w2);
      ctx.quadraticCurveTo(-len * 0.48, baseY + 3.5 + w1, -2, baseY + 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ventosas rosadas ordenadas en la parte inferior del tentáculo
      ctx.fillStyle = '#f5d0fe';
      for (let k = 1; k <= 3; k++) {
        const f = k / 4.2;
        const sx = -2 - len * f;
        const sy = baseY + 1.5 + w1 * (f * 0.8);
        ctx.beginPath();
        ctx.arc(sx, sy, 1.35 * (1 - f * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // 1. Tentáculos traseros (tono oscuro para profundidad 3D)
    drawTentacle(-7, 29, 5, 0.4, '#4c1d95');
    drawTentacle(7, 30, 5, 2.2, '#4c1d95');

    // 2. Tentáculos delanteros (más vivos, ondulando con fuerza!)
    drawTentacle(-4, 34, 6.5, 1.2, '#7e22ce');
    drawTentacle(1, 37, 6, 3.1, '#9333ea');
    drawTentacle(5, 32, 6.5, 4.7, '#7e22ce');

    // 3. Manto / cabeza estilizada tipo Kraken anime inclinada hacia adelante
    const domeGrad = ctx.createRadialGradient(4, -8, 2, 2, -2, 16);
    domeGrad.addColorStop(0, '#d8b4fe');
    domeGrad.addColorStop(0.35, '#9333ea');
    domeGrad.addColorStop(0.8, '#581c87');
    domeGrad.addColorStop(1, '#2e1065');
    ctx.fillStyle = domeGrad;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(2, -5, 13.5, 11.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brillo cel-shaded curvo en la frente del pulpo
    ctx.fillStyle = 'rgba(243, 232, 255, 0.52)';
    ctx.beginPath();
    ctx.ellipse(-2, -11, 5, 2.4, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // 4. Rostro feroz con DOS ojos dorados expresivos + ceño fruncido!
    // Ojo lejano
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(11, -3, 2.6, 3.0, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#090d16';
    ctx.fillRect(11.2, -4.2, 1.3, 2.4);

    // Ojo cercano (más grande)
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(5.5, -2, 3.2, 3.4, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#090d16';
    ctx.fillRect(6, -3.4, 1.6, 2.8);

    // Ceño fruncido agresivo sobre ambos ojos
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(2, -6.5);
    ctx.lineTo(8.5, -4.2);
    ctx.lineTo(14, -6.2);
    ctx.stroke();

    ctx.restore();
    return;
  }

  // --- TIRO OVNI (Trípode estilo LA GUERRA DE LOS MUNDOS caminando con 3 patas largas y rayo verde abductor!) ---
  if (ball.superType === 'ufo') {
    const now = performance.now() / 1000;
    const dir = (ball.vx ?? 1) >= 0 ? 1 : -1;
    const headY = by - Math.max(24, bz + 12);
    const stride = now * 13;

    // 1. Rayo verde abductor ancho desde el trípode hasta el suelo!
    const beamPulse = 0.34 + Math.sin(now * 18) * 0.1;
    const beamGrad = ctx.createLinearGradient(bx, headY + 6, bx, by + 4);
    beamGrad.addColorStop(0, `rgba(74, 222, 128, ${(beamPulse + 0.25).toFixed(2)})`);
    beamGrad.addColorStop(1, `rgba(74, 222, 128, ${beamPulse.toFixed(2)})`);
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(bx - 5, headY + 5);
    ctx.lineTo(bx + 5, headY + 5);
    ctx.lineTo(bx + 19, by + 5);
    ctx.lineTo(bx - 19, by + 5);
    ctx.closePath();
    ctx.fill();

    // Anillos de energía subiendo dentro del rayo abductor
    for (let r = 0; r < 3; r++) {
      const ph = (now * 2.2 + r * 0.33) % 1;
      const ry = by + 2 - ph * (by - headY - 6);
      const rw = 16 - ph * 11;
      ctx.strokeStyle = `rgba(187, 247, 208, ${(0.75 * (1 - ph)).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(bx, ry, rw, 2.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. ¡3 PATAS METÁLICAS ARTICULADAS estilo Trípode de La Guerra de los Mundos caminando!
    const legSpecs = [
      { hipX: -8, phase: 0, color: '#334155' },
      { hipX: 0, phase: 2.1, color: '#475569' },
      { hipX: 8, phase: 4.2, color: '#64748b' },
    ];
    for (const leg of legSpecs) {
      const step = Math.sin(stride + leg.phase);
      const lift = Math.max(0, Math.cos(stride + leg.phase)) * 6;
      const hipX = bx + leg.hipX * dir;
      const hipY = headY + 4;
      const footX = bx + (leg.hipX * 1.9 + step * 11) * dir;
      const footY = by + 3 - lift;
      const kneeX = (hipX + footX) / 2 + leg.hipX * 0.7 * dir;
      const kneeY = (hipY + footY) / 2 - 6;

      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      ctx.strokeStyle = leg.color;
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Articulación luminosa en la rodilla
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(kneeX, kneeY, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Cabeza / capucha metálica alienígena del Trípode con visor verde brillante!
    ctx.save();
    ctx.translate(bx, headY);
    if (dir < 0) ctx.scale(-1, 1);

    const hoodGrad = ctx.createLinearGradient(0, -12, 0, 8);
    hoodGrad.addColorStop(0, '#94a3b8');
    hoodGrad.addColorStop(0.45, '#475569');
    hoodGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = hoodGrad;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-13, 3);
    ctx.quadraticCurveTo(-11, -11, 2, -12);
    ctx.quadraticCurveTo(14, -10, 15, 2);
    ctx.quadraticCurveTo(2, 8, -13, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3 luces / ojos alienígenas verdes brillantes en el visor frontal
    const blink = Math.floor(now * 14) % 3;
    for (let e = 0; e < 3; e++) {
      ctx.fillStyle = e === blink ? '#ffffff' : '#4ade80';
      ctx.beginPath();
      ctx.arc(3 + e * 3.8, -4 + e * 1.2, e === 1 ? 2.2 : 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // --- TIRO BOLA DISCO (espejos brillantes + rayos láser de fiesta!) ---
  if (ball.superType === 'disco') {
    const now = performance.now() / 1000;
    const drawY = by - bz;
    const laserColors = ['#f472b6', '#38bdf8', '#fde047', '#4ade80'];
    ctx.save();
    ctx.translate(bx, drawY);
    for (let i = 0; i < 4; i++) {
      const ang = now * 6 + i * (Math.PI / 2);
      ctx.strokeStyle = laserColors[i];
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * 18, Math.sin(ang) * 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Cuadritos espejo brillando
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -4, 3, 3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(1, -2, 3, 3);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(-2, 2, 3, 3);
    ctx.restore();
    return;
  }

  // --- TIRO PORTAL (anillo azul/naranja interdimensional!) ---
  if (ball.superType === 'portal') {
    const now = performance.now() / 1000;
    const drawY = by - bz;
    const color = ball.portalUsed ? '#f97316' : '#38bdf8';
    ctx.save();
    ctx.translate(bx, drawY);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(Math.cos(now * 16) * 2, Math.sin(now * 16) * 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // --- TIRO ENJAMBRE DE ABEJAS (Fase 1: recoge abejas alrededor -> Fase 2: nube gigante de 14 abejas zumbando!) ---
  if (ball.superType === 'bees') {
    const now = performance.now() / 1000;
    const st = ball.superTimer ?? 1.0;
    const gathering = st < 0.75;
    const drawY = by - bz;

    // Aura dorada de panal / zumbido
    const bGlow = ctx.createRadialGradient(bx, drawY, 2, bx, drawY, gathering ? 28 : 22);
    bGlow.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
    bGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = bGlow;
    ctx.beginPath();
    ctx.arc(bx, drawY, gathering ? 28 : 22, 0, Math.PI * 2);
    ctx.fill();

    // Balón central miel-dorado
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx, drawY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 14 abejitas animadas: al inicio convergen desde afuera (recogiendo el enjambre), luego vuelan en nube densa!
    const gatherFrac = gathering ? Math.max(0, 1 - st / 0.75) : 0; // 1 -> 0
    const beeCount = gathering ? 12 : 16;
    for (let i = 0; i < beeCount; i++) {
      const ang = now * (gathering ? 10 : 16) + (i * Math.PI * 2) / beeCount;
      const orbitR = gathering
        ? 10 + gatherFrac * 44 + (i % 3) * 5
        : 7 + (i % 4) * 5.2 + Math.sin(now * 20 + i) * 3;
      const rx = bx + Math.cos(ang) * orbitR;
      const ry = drawY + Math.sin(ang * 1.25) * (orbitR * 0.72);
      // Cuerpo amarillo con rayitas negras + alitas blancas aleteando
      ctx.fillStyle = '#fde047';
      ctx.fillRect(rx - 2.5, ry - 1.5, 5, 3);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(rx - 1.2, ry - 1.5, 1.3, 3);
      ctx.fillRect(rx + 1.0, ry - 1.5, 1.2, 3);
      const wingUp = Math.floor(now * 40 + i) % 2 === 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillRect(rx - 1.5, ry - (wingUp ? 3.5 : 2.2), 3, 1.6);
    }
    return;
  }

  // --- TIRO CACTUS (Fase 1: ¡Un cactus saguaro gigante brota rompiendo el suelo con tierra y flor! -> Fase 2: bola gigante de espinas!) ---
  if (ball.superType === 'cactus') {
    const now = performance.now() / 1000;
    const st = ball.superTimer ?? 1.5;
    const drawY = by - bz;

    // FASE 1 (0..1.30s): ¡EL CACTUS BROTA DEL SUELO ROMPIENDO LA TIERRA!
    if (st < 1.3) {
      const grow = Math.min(1, Math.max(0, (st - 0.15) / 0.85)); // 0 -> 1 subiendo del suelo
      const rumble = st < 0.35 || st > 1.05 ? Math.sin(now * 48) * 2.2 : 0;
      const h = 36 * grow;

      // Grieta y montículo de tierra levantada en el suelo
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.ellipse(bx, by + 3, 18, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Terrones de tierra saltando mientras brota
      for (let d = 0; d < 5; d++) {
        const ph = (now * 4 + d * 0.2) % 1;
        const dx = bx + Math.cos(d * 1.4) * (8 + ph * 14);
        const dy = by + 1 - Math.sin(ph * Math.PI) * 14;
        ctx.fillStyle = d % 2 === 0 ? '#78350f' : '#a16207';
        ctx.fillRect(dx, dy, 2.5, 2.5);
      }

      if (grow > 0.05) {
        ctx.save();
        ctx.translate(bx + rumble, by + 2);
        // Recorte para que salga literalmente DESDE abajo del suelo!
        ctx.beginPath();
        ctx.rect(-28, -48, 56, 48);
        ctx.clip();

        // Tronco principal verde estriado del cactus saguaro
        const cGrad = ctx.createLinearGradient(-7, 0, 7, 0);
        cGrad.addColorStop(0, '#14532d');
        cGrad.addColorStop(0.4, '#22c55e');
        cGrad.addColorStop(1, '#15803d');
        ctx.fillStyle = cGrad;
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-6.5, -h, 13, h + 4, 6);
        ctx.fill();
        ctx.stroke();

        // Brazos laterales del cactus cuando ya salió más de la mitad
        if (grow > 0.45) {
          const armH = (grow - 0.45) * 24;
          ctx.beginPath();
          ctx.roundRect(-15, -h * 0.65 - armH * 0.6, 8, armH + 5, 4);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.roundRect(7, -h * 0.55 - armH * 0.5, 8, armH + 4, 4);
          ctx.fill();
          ctx.stroke();
        }

        // Espinas doradas brillando a los lados
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.1;
        for (let s = 1; s <= 4; s++) {
          const sy = -h * (s / 5);
          ctx.beginPath();
          ctx.moveTo(-6, sy);
          ctx.lineTo(-10, sy - 1.5);
          ctx.moveTo(6, sy);
          ctx.lineTo(10, sy - 1.5);
          ctx.stroke();
        }

        // Flor rosada brillante en la punta del cactus!
        if (grow > 0.75) {
          ctx.fillStyle = '#f472b6';
          ctx.beginPath();
          ctx.arc(0, -h - 2, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(0, -h - 2, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Destello verde-dorado antes de salir disparado (1.05..1.30s)
        if (st > 1.05) {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
          ctx.beginPath();
          ctx.arc(0, -h * 0.5, 18, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      return;
    }

    // FASE 2 (1.30s+): ¡Bola gigante de cactus girando furiosa disparando espinas doradas!
    ctx.save();
    ctx.translate(bx, drawY);
    ctx.rotate(now * 14);
    const cGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, 11);
    cGrad.addColorStop(0, '#4ade80');
    cGrad.addColorStop(0.6, '#16a34a');
    cGrad.addColorStop(1, '#14532d');
    ctx.fillStyle = cGrad;
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 10 grandes espinas doradas afiladas sobresaliendo
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // --- TIRO METEORITO (roca espacial en llamas con cola de fuego y diana pulsante en el suelo!) ---
  if (ball.superType === 'meteor') {
    const now = performance.now() / 1000;
    const drawY = by - bz;
    const pulse = Math.floor(now * 14) % 2 === 0;

    // Diana roja-dorada pulsante en el suelo mientras vuela alto
    if (bz > 8) {
      const targetR = Math.max(8, 16 - bz * 0.08);
      ctx.strokeStyle = pulse ? '#ef4444' : '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(bx, by, targetR, targetR * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.fill();
    }

    // Estela de fuego y humo ardiente
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#fde047';
      ctx.globalAlpha = a * 0.78;
      ctx.beginPath();
      ctx.arc(Math.round(pt.x - camX), Math.round(pt.y - camY - pt.z), 3 + a * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Aura incandescente alrededor del meteorito
    const mGrad = ctx.createRadialGradient(bx, drawY, 2, bx, drawY, 16);
    mGrad.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
    mGrad.addColorStop(0.55, 'rgba(249, 115, 22, 0.65)');
    mGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.arc(bx, drawY, 16, 0, Math.PI * 2);
    ctx.fill();

    // Roca meteórica irregular girando con grietas de lava
    ctx.save();
    ctx.translate(bx, drawY);
    ctx.rotate(now * 9);
    ctx.fillStyle = '#451a03';
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const rr = i % 2 === 0 ? 8.5 : 6.2;
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Grietas de lava brillando dentro de la roca
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(1, 0);
    ctx.lineTo(4, -3);
    ctx.moveTo(1, 0);
    ctx.lineTo(-1, 4);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Estela de Súper Tiro
  if (ball.superType && ball.trail.length > 0) {
    const trailColor = ball.superType === 'freeze' ? '#67e8f9' : '#ef4444';
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i];
      const alpha = (i + 1) / (ball.trail.length + 1);
      ctx.fillStyle = trailColor;
      ctx.globalAlpha = alpha * 0.65;
      const r = Math.max(2, Math.round(4 * alpha));
      ctx.fillRect(Math.round(t.x - camX - r), Math.round(t.y - camY - t.z - r), r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sombra ovalada suave 2D HD en el césped (se encoge al subir el balón!)
  const ballShRx = Math.max(2.4, 5.2 - bz * 0.035);
  const ballShRy = Math.max(1.1, 2.2 - bz * 0.014);
  ctx.save();
  const bShGrad = ctx.createRadialGradient(bx, by, 0.3, bx, by, ballShRx);
  bShGrad.addColorStop(0, 'rgba(0, 0, 0, 0.44)');
  bShGrad.addColorStop(0.7, 'rgba(0, 0, 0, 0.22)');
  bShGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bShGrad;
  ctx.beginPath();
  ctx.ellipse(bx, by, ballShRx, ballShRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const drawY = by - bz;

  // Balón (especial si es Súper Tiro)
  if (ball.superType) {
    const size = 9;
    const half = Math.floor(size / 2);
    ctx.fillStyle = '#111111';
    ctx.fillRect(bx - half - 1, drawY - half - 1, size + 2, size + 2);
    ctx.fillStyle = ball.superType === 'freeze' ? '#67e8f9' : '#dc2626';
    ctx.fillRect(bx - half, drawY - half, size, size);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx - 2, drawY - 2, 4, 4);
  } else {
    // Balón clásico pixelado blanco y negro
    ctx.fillStyle = '#111111';
    ctx.fillRect(bx - 4, drawY - 4, 8, 8);
    // Balón clásico 2D HD redondo con pentágonos giratorios y contorno negro anime!
    const r = 4.6;
    ctx.save();
    ctx.translate(bx, drawY);
    const bGrad = ctx.createRadialGradient(-1.5, -1.6, 0.6, 0, 0, r);
    bGrad.addColorStop(0, '#ffffff');
    bGrad.addColorStop(0.7, '#e2e8f0');
    bGrad.addColorStop(1, '#94a3b8');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Pentágonos negros rotando con ball.spin
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
    ctx.clip();
    ctx.rotate(ball.spin * 2.2);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(0, 0, 1.55, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 3.7, Math.sin(a) * 3.7, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }
}

/**
 * Cabeza de tiburón pixel-art 8-bit mordiendo con dientes grandes y aleta dorsal.
 */
export function drawSharkBall(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bz: number,
  dir: number
): void {
  const now = performance.now() / 1000;
  const chompOpen = Math.floor(performance.now() / 85) % 2 === 0;
  const jawGap = chompOpen ? 4 : 1;
  const drawY = by - bz;

  // ¡Humedad de agua en el césped + olas espumosas saliendo a ambos lados + aleta dorsal atrás en el agua!
  drawSharkWaterWake(ctx, bx, by, dir, now);

  ctx.save();
  ctx.translate(bx, drawY);
  if (dir < 0) ctx.scale(-1, 1);

  // Aleta dorsal atrás
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(-14, -3);
  ctx.lineTo(-4, -3);
  ctx.lineTo(-10, -14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.moveTo(-12, -3);
  ctx.lineTo(-5, -3);
  ctx.lineTo(-10, -12);
  ctx.closePath();
  ctx.fill();

  // Cabeza superior del tiburón (hocico puntiagudo)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-11, -10, 21, 10);
  ctx.fillRect(9, -8, 6, 6);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(-10, -9, 19, 8);
  ctx.fillRect(8, -7, 6, 4);
  // Lomo más oscuro
  ctx.fillStyle = '#0369a1';
  ctx.fillRect(-10, -9, 19, 3);

  // Ojo feroz
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(1, -7, 4, 3);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(3, -6, 2, 2);
  // Ceja enojada
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(1, -8, 4, 1);

  // Interior rojo oscuro de la boca abierta
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(-2, -1, 14, jawGap + 3);

  // Dientes grandes superiores (picos blancos afilados!)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, -1, 2, 3);
  ctx.fillRect(4, -1, 2, 3);
  ctx.fillRect(8, -1, 2, 3);
  ctx.fillRect(11, -2, 2, 3);

  // Mandíbula inferior (se abre y cierra mordiendo!)
  const lowerY = 1 + jawGap;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-8, lowerY, 19, 5);
  ctx.fillStyle = '#e2e8f0'; // panza/mandíbula clara
  ctx.fillRect(-7, lowerY + 1, 17, 3);

  // Dientes grandes inferiores apuntando arriba!
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(2, lowerY - 2, 2, 3);
  ctx.fillRect(6, lowerY - 2, 2, 3);
  ctx.fillRect(10, lowerY - 2, 2, 3);

  ctx.restore();
}

/**
 * Estela húmeda de océano + olas espumosas abriéndose a ambos lados + aleta dorsal cortando el agua atrás!
 */
export function drawSharkWaterWake(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  dir: number,
  now: number
): void {
  ctx.save();
  ctx.translate(bx, by);
  if (dir < 0) ctx.scale(-1, 1);

  // 1. Humedad / charco alargado azul profundo detrás del tiburón
  const wetGrad = ctx.createLinearGradient(12, 0, -48, 0);
  wetGrad.addColorStop(0, 'rgba(14, 165, 233, 0.72)');
  wetGrad.addColorStop(0.55, 'rgba(2, 132, 199, 0.56)');
  wetGrad.addColorStop(1, 'rgba(3, 105, 161, 0)');
  ctx.fillStyle = wetGrad;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.quadraticCurveTo(-8, -14, -46, -15);
  ctx.lineTo(-42, 0);
  ctx.lineTo(-46, 15);
  ctx.quadraticCurveTo(-8, 14, 12, 0);
  ctx.closePath();
  ctx.fill();

  // 2. Olas espumosas celestes y blancas abriéndose fuerte a AMBOS LADOS
  for (const side of [-1, 1]) {
    const wave = Math.sin(now * 18 + side) * 2.4;
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.95)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(9, side * 4);
    ctx.quadraticCurveTo(-6, side * (12 + wave * 0.5), -32, side * (16 + wave));
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(6, side * 3);
    ctx.quadraticCurveTo(-8, side * (9 + wave * 0.4), -24, side * (11 + wave));
    ctx.stroke();

    // Gotas de agua salpicando hacia los costados
    for (let g = 0; g < 4; g++) {
      const phase = (now * 4.5 + g * 0.25 + (side > 0 ? 0.5 : 0)) % 1;
      const gx = 4 - phase * 28;
      const gy = side * (6 + phase * 13) - Math.sin(phase * Math.PI) * 5;
      ctx.fillStyle = g % 2 === 0 ? '#ffffff' : '#7dd3fc';
      ctx.beginPath();
      ctx.arc(gx, gy, 2.0 * (1 - phase * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Aleta dorsal trasera saliendo de la humedad detrás de la cabeza del tiburón!
  const finBob = Math.sin(now * 14) * 1.4;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(-26, 1);
  ctx.lineTo(-14, 1);
  ctx.lineTo(-22, -13 + finBob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-15.5, 0);
  ctx.lineTo(-21.5, -11 + finBob);
  ctx.closePath();
  ctx.fill();
  // Espuma blanca en la base de la aleta trasera
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-28, 2);
  ctx.lineTo(-12, 2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Tiro Relámpago: bola de plasma eléctrico con estela de rayo principal y venas ramificadas a ambos lados.
 */
export function drawLightningBall(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bz: number,
  trail: Array<{ x: number; y: number; z: number }>,
  camX: number,
  camY: number
): void {
  const now = performance.now() / 1000;
  const drawY = by - bz;
  const flick = Math.floor(now * 24) % 2 === 0;

  ctx.save();
  // Destello inicial de trueno cayendo del cielo cuando apenas arranca el tiro!
  if (trail.length > 0 && trail.length < 5) {
    const startX = Math.round(trail[0].x - camX);
    const startY = Math.round(trail[0].y - camY - trail[0].z);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(startX + 8, 0);
    ctx.lineTo(startX - 7, startY * 0.35);
    ctx.lineTo(startX + 6, startY * 0.7);
    ctx.lineTo(startX, startY);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Rayo principal zigzagueando por la estela + VENAS eléctricas ramificadas a ambos lados!
  if (trail.length > 1) {
    const pts = trail.map((pt, idx) => ({
      x: Math.round(pt.x - camX) + Math.sin(now * 55 + idx * 3.1) * 2.2,
      y: Math.round(pt.y - camY - pt.z) + Math.cos(now * 48 + idx * 2.7) * 2.2,
    }));
    pts.push({ x: bx, y: drawY });

    // Resplandor cyan exterior
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Rayo amarillo eléctrico
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Núcleo blanco brillante
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();

    // ¡Pequeñas VENAS / ramificaciones de relámpago saliendo a los lados!
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i];
      const side = (i + (flick ? 1 : 0)) % 2 === 0 ? -1 : 1;
      const veinLen = 10 + ((i * 7) % 10);
      const midX = p.x - 4 + Math.sin(now * 40 + i) * 3;
      const midY = p.y + side * (veinLen * 0.55);
      const endX = midX - 5 + Math.cos(now * 35 + i) * 4;
      const endY = midY + side * (veinLen * 0.6);

      ctx.strokeStyle = i % 2 === 0 ? '#7dd3fc' : '#fef08a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(midX, midY);
      ctx.lineTo(endX, endY);
      // Sub-venita secundaria bifurcada
      ctx.moveTo(midX, midY);
      ctx.lineTo(midX + 4, midY + side * 5);
      ctx.stroke();
    }
  }

  // Aura de plasma alrededor de la bola eléctrica
  const grad = ctx.createRadialGradient(bx, drawY, 2, bx, drawY, 15);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.45, 'rgba(253, 224, 71, 0.8)');
  grad.addColorStop(0.8, 'rgba(56, 189, 248, 0.4)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(bx, drawY, 15, 0, Math.PI * 2);
  ctx.fill();

  // Chispas radiales cortas saliendo del balón
  ctx.strokeStyle = flick ? '#ffffff' : '#fde047';
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 5; k++) {
    const a = now * 16 + (k * Math.PI * 2) / 5;
    const mx = bx + Math.cos(a) * 8;
    const my = drawY + Math.sin(a) * 8;
    const ex = bx + Math.cos(a + 0.35) * 14;
    const ey = drawY + Math.sin(a + 0.35) * 14;
    ctx.beginPath();
    ctx.moveTo(bx, drawY);
    ctx.lineTo(mx, my);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, drawY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawHeartShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  highlight?: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#831843';
  ctx.lineWidth = Math.max(0.8, size * 0.14);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.45);
  ctx.bezierCurveTo(-size * 0.9, -size * 0.1, -size * 0.9, -size * 0.85, 0, -size * 0.35);
  ctx.bezierCurveTo(size * 0.9, -size * 0.85, size * 0.9, -size * 0.1, 0, size * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (highlight) {
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.arc(-size * 0.32, -size * 0.32, size * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Tornado ambiental GIGANTE que cruza lentamente la cancha levantando a todos (menos a los arqueros).
 */
export function drawFieldTornado(
  ctx: CanvasRenderingContext2D,
  tornado: TornadoRenderState,
  camX: number,
  camY: number
): void {
  const tx = tornado.x - camX;
  const ty = tornado.y - camY;
  const r = tornado.radius;
  const now = performance.now() / 1000;

  // Zona de succión / sombra gigante en el piso acorde al radio real del tornado
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(tx, ty + 2, r, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(tx, ty + 2, r * 0.92, r * 0.4, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Embudo giratorio grande de 13 anillos crecientes hacia arriba
  for (let i = 0; i < 13; i++) {
    const rw = r * 0.24 + i * (r * 0.085);
    const sway = Math.sin(now * 14 + i * 0.72) * (3 + i * 0.65);
    const ry = ty - i * 5.4;
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(226, 232, 240, 0.85)' : 'rgba(125, 211, 252, 0.78)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(tx + sway, ry, rw, 3.8 + i * 0.25, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Piedritas y polvo girando alrededor del tornado gigante
  for (let k = 0; k < 8; k++) {
    const a = now * 10 + (k * Math.PI) / 4;
    const orbit = r * 0.42 + k * (r * 0.09);
    const px = tx + Math.cos(a) * orbit;
    const py = ty - 8 - k * 8 + Math.sin(a) * 5;
    ctx.fillStyle = k % 2 === 0 ? '#fde047' : '#cbd5e1';
    ctx.fillRect(px, py, 3, 3);
  }
}

/**
 * Capa de lluvia diagonal + impacto visual de rayo cayendo del cielo en Tormenta Eléctrica.
 */
export function drawStormWeather(
  ctx: CanvasRenderingContext2D,
  puddles: RainPuddle[],
  lightning: LightningRenderState | null,
  camX: number,
  camY: number
): void {
  const now = performance.now() / 1000;
  // Gotas de lluvia cayendo en diagonal sobre toda la cancha
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 42; i++) {
    const rx = ((i * 47 + now * 170) % (GAME_CONFIG.CANVAS_W + 40)) - 20;
    const ry = ((i * 31 + now * 310) % (GAME_CONFIG.VIEW_H + 20)) - 10;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 4, ry + 10);
  }
  ctx.stroke();

  // Impacto animado de RAYO cayendo desde el cielo y electrocutando toda el agua!
  if (lightning && lightning.phase === 'strike') {
    const puddle = puddles[lightning.puddleIndex];
    if (puddle) {
      const tx = puddle.x - camX;
      const ty = puddle.y - camY;
      const elapsed = Math.max(0, 0.65 - lightning.timer);
      // Descenso rápido del rayo en los primeros 0.11s y luego destello vibrante
      const descent = Math.min(1, elapsed / 0.11);
      const fade = Math.min(1, lightning.timer / 0.25);

      // Destello atmosférico blanco-amarillo en toda la pantalla
      ctx.fillStyle = `rgba(254, 249, 195, ${(0.34 * fade).toFixed(3)})`;
      ctx.fillRect(0, 0, GAME_CONFIG.CANVAS_W, GAME_CONFIG.VIEW_H);

      // Rayo principal cayendo en zig-zag con ramificaciones!
      const jitter = Math.sin(now * 65) * 4;
      const pts: Array<[number, number]> = [
        [tx + 14 + jitter * 0.4, 0],
        [tx - 10 - jitter, ty * 0.26],
        [tx + 11 + jitter, ty * 0.52],
        [tx - 7 - jitter * 0.6, ty * 0.76],
        [tx, ty],
      ];

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        const segEnd = i / (pts.length - 1);
        const segStart = (i - 1) / (pts.length - 1);
        if (descent >= segEnd) {
          ctx.lineTo(pts[i][0], pts[i][1]);
        } else if (descent > segStart) {
          const t = (descent - segStart) / (segEnd - segStart);
          ctx.lineTo(
            pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t,
            pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t
          );
          break;
        }
      }
      ctx.stroke();

      // Núcleo blanco brillante del rayo
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Ramificaciones secundarias al impactar
      if (descent >= 0.7) {
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pts[2][0], pts[2][1]);
        ctx.lineTo(pts[2][0] + 18, pts[2][1] + 18);
        ctx.moveTo(pts[1][0], pts[1][1]);
        ctx.lineTo(pts[1][0] - 16, pts[1][1] + 16);
        ctx.stroke();
      }

      // Onda expansiva eléctrica donde golpeó el agua
      if (descent >= 0.95) {
        const ringR = 10 + elapsed * 75;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(tx, ty, ringR, ringR * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

/**
 * Luces de discoteca cubriendo TODO el escenario mientras vuela el Tiro Bola Disco!
 */
export function drawDiscoStageLights(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  now: number
): void {
  const palette = [
    'rgba(236, 72, 153, 0.20)', // magenta
    'rgba(56, 189, 248, 0.20)', // cyan
    'rgba(250, 204, 21, 0.18)', // dorado
    'rgba(168, 85, 247, 0.22)', // violeta
    'rgba(74, 222, 128, 0.18)', // verde neón
  ];
  const beat = Math.floor(now * 6) % palette.length;

  ctx.save();
  // 1. Baño de color disco cambiando al ritmo en todo el escenario
  ctx.fillStyle = palette[beat];
  ctx.fillRect(0, 0, W, H);

  // 2. Cuatro haces de reflectores de colores barriendo la cancha desde arriba!
  const beamColors = ['#f472b6', '#38bdf8', '#fde047', '#4ade80'];
  for (let i = 0; i < 4; i++) {
    const originX = (W / 5) * (i + 1);
    const sweep = Math.sin(now * 4.5 + i * 1.6) * 0.55;
    ctx.save();
    ctx.translate(originX, 0);
    ctx.rotate(sweep);
    ctx.fillStyle = beamColors[(i + beat) % beamColors.length];
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-26, H * 1.2);
    ctx.lineTo(26, H * 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 3. Destellos / puntos de bola de espejos girando por toda la cancha
  for (let k = 0; k < 18; k++) {
    const sx = ((k * 59 + now * 45) % (W - 20)) + 10;
    const sy = ((k * 37 + Math.sin(now * 5 + k) * 24) % (H - 16)) + 8;
    ctx.fillStyle = beamColors[(k + beat) % beamColors.length];
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Dibuja partículas dinámicas de superficie (salpicaduras de agua, polvo, arena y chispas de hielo).
 */
export function drawSurfaceParticles(
  ctx: CanvasRenderingContext2D,
  particles: SurfaceParticle[],
  camX: number,
  camY: number
): void {
  if (particles.length === 0) return;
  ctx.save();
  for (const pt of particles) {
    const alpha = Math.max(0, Math.min(1, pt.life / Math.max(0.01, pt.maxLife)));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    const sx = pt.x - camX;
    const sy = pt.y - camY - pt.z;
    ctx.beginPath();
    ctx.arc(sx, sy, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Cráter animado de impacto del Tiro Meteorito de Colombia:
 * grietas ardientes de lava que laten y se enfrían con humo y onda expansiva!
 */
export function drawMeteorCraters(
  ctx: CanvasRenderingContext2D,
  craters: MeteorCrater[],
  camX: number,
  camY: number
): void {
  if (craters.length === 0) return;
  const now = performance.now() / 1000;
  for (const cr of craters) {
    const elapsed = cr.maxLife - cr.life;
    const fade = Math.min(1, cr.life / 1.2);
    const pop = Math.min(1, elapsed / 0.14);
    const sx = cr.x - camX;
    const sy = cr.y - camY;
    const r = 20 * (0.55 + pop * 0.45);

    ctx.save();
    ctx.globalAlpha = fade;

    if (cr.kind === 'bomb') {
      // ¡Piso quemado con hollín y rastros de pólvora negra tras explosión del Tiro Bomba TNT!
      if (elapsed < 0.35) {
        const waveT = elapsed / 0.35;
        ctx.strokeStyle = `rgba(251, 146, 60, ${(1 - waveT).toFixed(2)})`;
        ctx.lineWidth = 3 * (1 - waveT) + 0.8;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 12 + waveT * 42, (12 + waveT * 42) * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      const br = 24 * (0.6 + pop * 0.4);
      const scorchGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, br * 1.25);
      scorchGrad.addColorStop(0, 'rgba(9, 9, 11, 0.88)');
      scorchGrad.addColorStop(0.55, 'rgba(24, 24, 27, 0.72)');
      scorchGrad.addColorStop(1, 'rgba(24, 24, 27, 0)');
      ctx.fillStyle = scorchGrad;
      ctx.beginPath();
      ctx.ellipse(sx, sy, br * 1.3, br * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rayos de hollín / pólvora salpicados alrededor
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.2;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(a) * br * 0.4, sy + Math.sin(a) * br * 0.25);
        ctx.lineTo(sx + Math.cos(a) * br * 1.35, sy + Math.sin(a) * br * 0.82);
        ctx.stroke();
      }

      // Granitos de pólvora y brasitas apagándose en el piso quemado
      for (let k = 0; k < 14; k++) {
        const a = k * 2.399;
        const d = br * (0.25 + ((k * 37) % 100) / 100);
        const px = sx + Math.cos(a) * d;
        const py = sy + Math.sin(a) * d * 0.62;
        const ember = elapsed < 1.8 && k % 4 === 0;
        ctx.fillStyle = ember ? '#f97316' : '#090d16';
        ctx.fillRect(px, py, ember ? 2.2 : 1.8, ember ? 2.2 : 1.8);
      }

      ctx.restore();
      continue;
    }

    // 1. Onda expansiva de choque al instante del impacto (primeros 0.4s)
    if (elapsed < 0.4) {
      const waveT = elapsed / 0.4;
      ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - waveT).toFixed(2)})`;
      ctx.lineWidth = 2.4 * (1 - waveT) + 0.6;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 10 + waveT * 36, (10 + waveT * 36) * 0.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Borde quemado de tierra levantada
    ctx.fillStyle = '#291509';
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 1.15, r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Hueco interior del cráter con magma caliente latiendo
    const heat = Math.max(0, 1 - elapsed / 3.2);
    const glow = 0.65 + Math.sin(now * 12) * 0.35;
    ctx.fillStyle = '#1c0f08';
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 0.78, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    if (heat > 0.05) {
      const lavaGrad = ctx.createRadialGradient(sx, sy, 1, sx, sy, r * 0.75);
      lavaGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.85 * heat * glow).toFixed(2)})`);
      lavaGrad.addColorStop(0.55, `rgba(249, 115, 22, ${(0.7 * heat).toFixed(2)})`);
      lavaGrad.addColorStop(1, 'rgba(124, 45, 18, 0)');
      ctx.fillStyle = lavaGrad;
      ctx.beginPath();
      ctx.ellipse(sx, sy, r * 0.85, r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Grietas radiales alrededor del cráter
    ctx.strokeStyle = heat > 0.25 ? '#fb923c' : '#451a03';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * r * 0.4, sy + Math.sin(a) * r * 0.24);
      ctx.lineTo(sx + Math.cos(a + 0.08) * r * 1.28, sy + Math.sin(a + 0.08) * r * 0.76);
      ctx.stroke();
    }

    ctx.restore();
  }
}

/**
 * Explosiones de impacto estilo GUILTY GEAR STRIVE:
 * rayos radiales blancos/dorados, anillo de fuego cel-shaded y cartel cómic inclinado ("KO!", "COMBO!", "SUPER!").
 */
export function drawImpactEffects(
  ctx: CanvasRenderingContext2D,
  effects: ImpactEffect[],
  camX: number,
  camY: number
): void {
  if (effects.length === 0) return;
  for (const ef of effects) {
    const t = 1 - ef.life / Math.max(0.01, ef.maxLife); // 0 -> 1
    const alpha = Math.max(0, 1 - t * t);
    const sx = ef.x - camX;
    const sy = ef.y - camY - ef.z - 8;
    const baseR = (10 + t * 22) * ef.scale;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.globalAlpha = alpha;

    // 0. ¡RAYO VERTICAL CAYENDO DEL CIELO sobre el jugador cuando el impacto es eléctrico (⚡)!
    if (ef.label && (ef.label.includes('⚡') || ef.label.includes('RAYO') || ef.label.includes('TRUENO') || ef.label.includes('CHARCO'))) {
      const boltTop = -sy - 20;
      const segs = 7;
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 5.5 * (1 - t * 0.6);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, boltTop);
      for (let s = 1; s < segs; s++) {
        const u = s / segs;
        const jx = (s % 2 === 0 ? 1 : -1) * (8 + (s % 3) * 4);
        ctx.lineTo(jx, boltTop * (1 - u));
      }
      ctx.lineTo(0, 4);
      ctx.stroke();

      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 2.4 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, boltTop);
      for (let s = 1; s < segs; s++) {
        const u = s / segs;
        const jx = (s % 2 === 0 ? 1 : -1) * (8 + (s % 3) * 4);
        ctx.lineTo(jx, boltTop * (1 - u));
      }
      ctx.lineTo(0, 4);
      ctx.stroke();
      ctx.restore();
    }

    // 1. Anillo exterior de fuego/energía cel-shaded con borde de tinta
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = (5.2 - t * 2.5) * ef.scale;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = ef.color;
    ctx.lineWidth = (3.4 - t * 1.8) * ef.scale;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Rayos radiales puntiagudos (starburst estilo anime Guilty Gear!)
    const spikes = 10;
    for (let i = 0; i < spikes; i++) {
      const ang = (i / spikes) * Math.PI * 2 + 0.25;
      const len = (i % 2 === 0 ? 1.45 : 0.95) * baseR;
      const inner = baseR * 0.24;
      ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : ef.accent;
      ctx.lineWidth = i % 2 === 0 ? 2.1 : 1.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
      ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
      ctx.stroke();
    }

    // 3. Núcleo blanco explosivo en los primeros instantes
    if (t < 0.45) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.34 * (1 - t * 1.8), 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Palabra cómic inclinada estilo "Go!" / "KO!" con contorno grueso de tinta
    if (ef.label) {
      ctx.save();
      ctx.translate(0, -14 - t * 10);
      ctx.rotate(-0.14);
      const pop = t < 0.2 ? 0.7 + (t / 0.2) * 0.45 : 1.05;
      ctx.scale(pop, pop);
      ctx.textAlign = 'center';
      ctx.font = 'italic bold 11px monospace';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#090d16';
      ctx.strokeText(ef.label, 0, 0);
      ctx.fillStyle = ef.accent;
      ctx.fillText(ef.label, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }
}


/** Efecto polvoriento y ráfagas de arena volando en el aire durante la Tormenta de Arena */
export function drawSandstormOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dirX: number,
  intensity: number,
  time: number
): void {
  if (!Number.isFinite(intensity) || intensity <= 0.02 || !Number.isFinite(time)) return;
  const safeI = Math.max(0, Math.min(1, intensity));
  ctx.save();
  // Neblina dorada polvorienta cubriendo la cancha
  const haze = ctx.createLinearGradient(0, 0, w, h);
  haze.addColorStop(0, `rgba(217, 155, 67, ${0.26 * safeI})`);
  haze.addColorStop(0.5, `rgba(245, 198, 118, ${0.34 * safeI})`);
  haze.addColorStop(1, `rgba(180, 120, 48, ${0.28 * safeI})`);
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, w, h);

  // Ráfagas rápidas de arena cruzando el aire en la dirección del viento
  const dir = dirX >= 0 ? 1 : -1;
  ctx.strokeStyle = `rgba(254, 243, 199, ${0.52 * safeI})`;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 36; i++) {
    const speed = 260 + (i % 5) * 65;
    const rawX = (time * speed * dir + i * 73) % (w + 80);
    const sx = rawX < -40 ? rawX + w + 80 : rawX > w + 40 ? rawX - (w + 80) : rawX;
    const sy = ((i * 37 + Math.sin(time * 4 + i) * 10) % h + h) % h;
    const len = 18 + (i % 4) * 9;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + dir * len, sy + 2.5);
    ctx.stroke();
  }

  // Granos de polvo flotando
  ctx.fillStyle = `rgba(253, 230, 138, ${0.65 * intensity})`;
  for (let i = 0; i < 28; i++) {
    const speed = 190 + (i % 4) * 55;
    const rawX = (time * speed * dir + i * 51) % w;
    const px = rawX < 0 ? rawX + w : rawX;
    const py = ((i * 29 + Math.cos(time * 5 + i) * 8) % h + h) % h;
    ctx.fillRect(px, py, 2, 1.5);
  }
  ctx.restore();
}
