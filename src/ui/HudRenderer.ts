import { GAME_CONFIG } from '../config/gameConfig';
import type { GameEngine } from '../engine/GameEngine';
import { drawSuperCutIn } from './SuperCutIn';

export function drawHud(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const y0 = GAME_CONFIG.VIEW_H;
  const h = GAME_CONFIG.HUD_H;
  const w = GAME_CONFIG.CANVAS_W;

  // Fondo oscuro estilizado estilo Guilty Gear Strive con línea metálica superior
  const bgGrad = ctx.createLinearGradient(0, y0, 0, y0 + h);
  bgGrad.addColorStop(0, '#090d16');
  bgGrad.addColorStop(1, '#111827');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, y0, w, h);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(0, y0, w, 1.5);

  // Paneles inclinados con contorno de tinta + acento dorado/carmesí
  drawAnimePanel(ctx, 4, y0 + 4, 124, h - 8, '#fde047');
  drawAnimePanel(ctx, 132, y0 + 4, 108, h - 8, '#ef4444');
  drawAnimePanel(ctx, 244, y0 + 4, 104, h - 8, '#38bdf8');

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
  ctx.fillText(`KO:${engine.koCount[0]}`, 48, y0 + 16);

  // Indicador visual de carga de BATIDORA (3 punticos o 🌀 brillante cuando está lista!)
  const userCap = engine.getUserCaptain();
  if (userCap.hurricaneReady) {
    const pulse = Math.floor(performance.now() / 130) % 2 === 0;
    ctx.fillStyle = pulse ? '#fde047' : '#f97316';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('🌀', 78, y0 + 16);
  } else {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < userCap.hurricaneCharge ? '#f97316' : '#334155';
      ctx.beginPath();
      ctx.arc(80 + i * 6, y0 + 13, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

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

  ctx.fillStyle = engine.p2Controlled ? '#38bdf8' : '#94a3b8';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(engine.p2Controlled ? 'J2' : 'CPU', 180, y0 + 16);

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

  // --- CAJA 4: EMBLEMA CIRCULAR DE RELOJ ESTILO GUILTY GEAR ---
  const clockCx = 388;
  const clockCy = y0 + h / 2 + 1;
  // Alas/puntas de tinta oscuras laterales del emblema
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(clockCx - 30, clockCy);
  ctx.lineTo(clockCx - 16, clockCy - 10);
  ctx.lineTo(clockCx + 16, clockCy - 10);
  ctx.lineTo(clockCx + 30, clockCy);
  ctx.lineTo(clockCx + 16, clockCy + 10);
  ctx.lineTo(clockCx - 16, clockCy + 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Círculo metálico central del reloj
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.arc(clockCx, clockCy, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = engine.clockSec < 15 && !engine.isGoldenGoal ? '#ef4444' : '#fde047';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 6.5px monospace';
  ctx.fillText(engine.isGoldenGoal ? 'ORO' : `${engine.half}T`, clockCx, clockCy - 5);

  const mins = Math.floor(engine.clockSec / 60);
  const secs = Math.floor(engine.clockSec % 60);
  const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;
  ctx.fillStyle = engine.clockSec < 15 && !engine.isGoldenGoal ? '#f87171' : '#ffffff';
  ctx.font = 'italic bold 11px monospace';
  ctx.fillText(engine.isGoldenGoal ? '∞' : timeStr, clockCx, clockCy + 8);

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

  // --- UN SOLO MODAL EN PANTALLA: Cut-In de Súper Tiro / Arquero, o Cartel Cómic Estilo Guilty Gear! ---
  if (engine.cutIn) {
    drawSuperCutIn(ctx, engine.cutIn, GAME_CONFIG.CANVAS_W);
  } else if (engine.banner) {
    const cx = GAME_CONFIG.CANVAS_W / 2;
    const cy = 34;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.04);

    // Estrella cómic puntiaguda detrás del cartel (como el "Go!" de Guilty Gear!)
    ctx.fillStyle = '#090d16';
    ctx.strokeStyle = engine.banner.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const pts = 16;
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const rx = i % 2 === 0 ? 116 : 96;
      const ry = i % 2 === 0 ? 23 : 16;
      const px = Math.cos(a) * rx;
      const py = Math.sin(a) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Texto principal inclinado con doble contorno grueso estilo anime
    ctx.textAlign = 'center';
    ctx.font = 'italic bold 14px monospace';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000000';
    ctx.strokeText(engine.banner.text, 0, engine.banner.subtext ? -1 : 5);
    ctx.fillStyle = engine.banner.color;
    ctx.fillText(engine.banner.text, 0, engine.banner.subtext ? -1 : 5);

    if (engine.banner.subtext) {
      ctx.font = 'bold 7.5px monospace';
      ctx.lineWidth = 2.5;
      ctx.strokeText(engine.banner.subtext, 0, 11);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(engine.banner.subtext, 0, 11);
    }
    ctx.restore();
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

function drawAnimePanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string
): void {
  const cut = 5;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Línea de acento brillante en el borde izquierdo inclinado (estilo Guilty Gear)
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x, y + h);
  ctx.stroke();
  ctx.restore();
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
