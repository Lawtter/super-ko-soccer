import { GAME_CONFIG } from '../config/gameConfig';
import type { GameEngine } from '../engine/GameEngine';
import { drawSuperCutIn } from './SuperCutIn';

export function drawHud(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const y0 = GAME_CONFIG.VIEW_H;
  const h = GAME_CONFIG.HUD_H;
  const w = GAME_CONFIG.CANVAS_W;

  // Fondo negro clásico NES
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, y0, w, h);

  // 4 cajas panorámicas (426px ancho total)
  drawRetroBox(ctx, 4, y0 + 3, 124, h - 6);
  drawRetroBox(ctx, 132, y0 + 3, 108, h - 6);
  drawRetroBox(ctx, 244, y0 + 3, 106, h - 6);
  drawRetroBox(ctx, 354, y0 + 3, 68, h - 6);

  const uTeam = engine.teams[0];
  const cTeam = engine.teams[1];

  // --- CAJA 1: Usuario + Barra de Súper Tiro ---
  drawMiniFlag(ctx, 10, y0 + 8, uTeam.flagColors);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(uTeam.code, 26, y0 + 16);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(`KO:${engine.koCount[0]}`, 52, y0 + 16);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(String(engine.score[0]), 121, y0 + 18);

  const capInAttack = engine.isInAttackingHalf(engine.getUserCaptain());
  drawSuperBar(
    ctx,
    10,
    y0 + 24,
    112,
    10,
    engine.superCharge[0],
    engine.superFlashTimer[0] > 0,
    true,
    capInAttack
  );

  // --- CAJA 2: CPU + Barra de Súper Tiro ---
  drawMiniFlag(ctx, 138, y0 + 8, cTeam.flagColors);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(cTeam.code, 154, y0 + 16);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('CPU', 180, y0 + 16);

  ctx.fillStyle = '#f87171';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(String(engine.score[1]), 233, y0 + 18);

  drawSuperBar(
    ctx,
    138,
    y0 + 24,
    96,
    10,
    engine.superCharge[1],
    engine.superFlashTimer[1] > 0,
    false,
    true
  );

  // --- CAJA 3: Minimapa en vivo ---
  const mapX = 248;
  const mapY = y0 + 7;
  const mapW = 98;
  const mapH = 28;
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(mapX, mapY, mapW, mapH);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.strokeRect(mapX + 1, mapY + 1, mapW - 2, mapH - 2);
  ctx.beginPath();
  ctx.moveTo(mapX + mapW / 2, mapY + 1);
  ctx.lineTo(mapX + mapW / 2, mapY + mapH - 1);
  ctx.stroke();

  for (const p of engine.players) {
    const mx =
      mapX +
      2 +
      ((p.x - GAME_CONFIG.FIELD_LEFT) / (GAME_CONFIG.FIELD_RIGHT - GAME_CONFIG.FIELD_LEFT)) *
        (mapW - 4);
    const my =
      mapY +
      2 +
      ((p.y - GAME_CONFIG.FIELD_TOP) / (GAME_CONFIG.FIELD_BOTTOM - GAME_CONFIG.FIELD_TOP)) *
        (mapH - 4);
    ctx.fillStyle = p.koTimer > 0 ? '#111111' : p.teamIndex === 0 ? '#fde047' : '#f43f5e';
    ctx.fillRect(Math.round(mx) - 1, Math.round(my) - 1, 2, 2);
  }

  const bx =
    mapX +
    2 +
    ((engine.ball.x - GAME_CONFIG.FIELD_LEFT) /
      (GAME_CONFIG.FIELD_RIGHT - GAME_CONFIG.FIELD_LEFT)) *
      (mapW - 4);
  const by =
    mapY +
    2 +
    ((engine.ball.y - GAME_CONFIG.FIELD_TOP) /
      (GAME_CONFIG.FIELD_BOTTOM - GAME_CONFIG.FIELD_TOP)) *
      (mapH - 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(bx) - 1, Math.round(by) - 1, 3, 3);

  // --- CAJA 4: TIME ---
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(engine.isGoldenGoal ? 'GOL ORO' : `TIME ${engine.half}T`, 388, y0 + 15);

  const mins = Math.floor(engine.clockSec / 60);
  const secs = Math.floor(engine.clockSec % 60);
  const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;
  ctx.fillStyle = engine.clockSec < 15 && !engine.isGoldenGoal ? '#f87171' : '#ffffff';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(engine.isGoldenGoal ? '∞' : timeStr, 388, y0 + 32);

  // --- CUENTA REGRESIVA FINAL (últimos 10 segundos de cada tiempo) ---
  if (
    engine.phase === 'playing' &&
    !engine.isGoldenGoal &&
    engine.clockSec > 0 &&
    engine.clockSec <= 10
  ) {
    const secNum = Math.ceil(engine.clockSec);
    const frac = engine.clockSec - Math.floor(engine.clockSec); // 1 -> 0 cada segundo
    const popScale = 1 + frac * 0.28;
    const urgent = secNum <= 3;

    ctx.save();
    ctx.translate(GAME_CONFIG.CANVAS_W / 2, 42);
    ctx.scale(popScale, popScale);
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px monospace';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.strokeText(String(secNum), 0, 0);
    ctx.fillStyle = urgent ? '#ef4444' : '#fde047';
    ctx.fillText(String(secNum), 0, 0);
    ctx.restore();
  }

  // --- UN SOLO MODAL EN PANTALLA: Cut-In de Súper Tiro / Arquero, o Banner ---
  if (engine.cutIn) {
    drawSuperCutIn(ctx, engine.cutIn, GAME_CONFIG.CANVAS_W);
  } else if (engine.banner) {
    const bw = 224;
    const bh = engine.banner.subtext ? 36 : 24;
    const bx0 = Math.floor((GAME_CONFIG.CANVAS_W - bw) / 2);
    const by0 = 16;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.84)';
    ctx.fillRect(bx0, by0, bw, bh);
    ctx.strokeStyle = engine.banner.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx0 + 1, by0 + 1, bw - 2, bh - 2);

    ctx.textAlign = 'center';
    ctx.fillStyle = engine.banner.color;
    ctx.font = 'bold 13px monospace';
    ctx.fillText(engine.banner.text, GAME_CONFIG.CANVAS_W / 2, by0 + 16);
    if (engine.banner.subtext) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px monospace';
      ctx.fillText(engine.banner.subtext, GAME_CONFIG.CANVAS_W / 2, by0 + 29);
    }
  }
}

function drawSuperBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  charge: number,
  flashing: boolean,
  isUser: boolean,
  inAttackHalf: boolean
): void {
  const ratio = Math.max(0, Math.min(1, charge / GAME_CONFIG.SUPER_MAX));
  const full = ratio >= 1;
  const activeReady = full && inAttackHalf;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x, y, w, h);

  const fillW = Math.round((w - 2) * ratio);
  if (fillW > 0) {
    if (activeReady) {
      ctx.fillStyle = Math.floor(performance.now() / 110) % 2 === 0 ? '#fde047' : '#f97316';
    } else if (full && !inAttackHalf) {
      ctx.fillStyle = '#94a3b8';
    } else if (flashing) {
      ctx.fillStyle = '#ffffff';
    } else {
      ctx.fillStyle = isUser ? '#eab308' : '#ef4444';
    }
    ctx.fillRect(x + 1, y + 1, fillW, h - 2);
  }

  ctx.strokeStyle = activeReady ? '#fde047' : '#64748b';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

  ctx.textAlign = 'center';
  ctx.font = 'bold 7px monospace';
  ctx.fillStyle = activeReady || (full && !inAttackHalf) ? '#0f172a' : '#f8fafc';
  const label = activeReady
    ? '★ SUPER LISTO!'
    : full && isUser
      ? 'CRUZA A ATAQUE'
      : `SUPER ${Math.floor(ratio * 100)}%`;
  ctx.fillText(label, x + w / 2, y + 8);
}

function drawRetroBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

export function drawMiniFlag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  colors: [string, string, string]
): void {
  ctx.fillStyle = '#000000';
  ctx.fillRect(x - 1, y - 1, 14, 11);
  ctx.fillStyle = colors[0];
  ctx.fillRect(x, y, 12, 3);
  ctx.fillStyle = colors[1];
  ctx.fillRect(x, y + 3, 12, 3);
  ctx.fillStyle = colors[2];
  ctx.fillRect(x, y + 6, 12, 3);
}
