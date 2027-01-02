import { GAME_CONFIG } from '../config/gameConfig';
import type { GameEngine } from '../engine/GameEngine';
import { drawSuperCutIn } from './SuperCutIn';

export function drawHud(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const y0 = GAME_CONFIG.VIEW_H;
  const h = GAME_CONFIG.HUD_H;
  const w = GAME_CONFIG.CANVAS_W;

  // Fondo metálico oscuro estilizado (referencia Chibi-Anime 2D HD!)
  const bgGrad = ctx.createLinearGradient(0, y0, 0, y0 + h);
  bgGrad.addColorStop(0, '#070b14');
  bgGrad.addColorStop(0.5, '#0f172a');
  bgGrad.addColorStop(1, '#060911');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, y0, w, h);

  // Riel superior plateado-metálico brillante
  const railGrad = ctx.createLinearGradient(0, y0, w, y0);
  railGrad.addColorStop(0, '#334155');
  railGrad.addColorStop(0.25, '#94a3b8');
  railGrad.addColorStop(0.5, '#38bdf8');
  railGrad.addColorStop(0.75, '#94a3b8');
  railGrad.addColorStop(1, '#334155');
  ctx.fillStyle = railGrad;
  ctx.fillRect(0, y0, w, 1.8);

  const uTeam = engine.teams[0];
  const cTeam = engine.teams[1];
  const userCap = engine.getUserCaptain();
  const capInAttack = engine.isInAttackingHalf(userCap);

  // --- ALA IZQUIERDA METÁLICA: MARCADOR [COL 2 - 1 BRA] + KO + BATIDORA ---
  drawMetallicWing(ctx, 4, y0 + 5, 114, h - 10, 'left', '#facc15');

  drawMiniFlag(ctx, 10, y0 + 10, uTeam.flagColors);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 8.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText(uTeam.code, 24, y0 + 18);

  // Marcador central grande
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`${engine.score[0]} - ${engine.score[1]}`, 62, y0 + 19);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 8.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText(cTeam.code, 98, y0 + 18);
  drawMiniFlag(ctx, 100, y0 + 10, cTeam.flagColors);

  // Fila inferior izquierda: KO + indicador de Batidora (3 punticos o 🌀) + J2/CPU
  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText(`KO:${engine.koCount[0]}`, 10, y0 + 31);

  if (userCap.hurricaneReady) {
    const pulse = Math.floor(performance.now() / 130) % 2 === 0;
    ctx.fillStyle = pulse ? '#fde047' : '#f97316';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('🌀LISTA', 42, y0 + 31);
  } else {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < userCap.hurricaneCharge ? '#f97316' : '#334155';
      ctx.beginPath();
      ctx.arc(46 + i * 6, y0 + 28.5, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = engine.p2Controlled ? '#38bdf8' : '#94a3b8';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText(engine.p2Controlled ? 'VS J2' : 'VS CPU', 110, y0 + 31);

  // --- CENTRO: BARRAS SUPER BRILLANTES FLANQUEANDO EL RELOJ CIRCULAR METÁLICO! ---
  const clockCx = 213;
  const clockCy = y0 + h / 2 + 1;

  const bonus0 = engine.superPowerBonus?.[0] ?? 0;
  const canSuperFromAnywhere = bonus0 >= 2;
  // Barra SUPER Equipo 1 (Izquierda del reloj)
  drawGlowSuperBar(
    ctx,
    122,
    y0 + 13,
    70,
    10,
    engine.superCharge[0],
    engine.superFlashTimer[0] > 0,
    true,
    capInAttack || canSuperFromAnywhere
  );
  const bonusPulse = Math.floor(performance.now() / 120) % 2 === 0;
  ctx.textAlign = 'left';
  ctx.fillStyle =
    bonus0 >= 3
      ? bonusPulse
        ? '#f472b6'
        : '#fde047'
      : bonus0 === 2
        ? '#38bdf8'
        : bonus0 === 1
          ? '#fde047'
          : '#7dd3fc';
  ctx.font = 'bold 6.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText(
    bonus0 >= 3
      ? 'SUPER J1 👑+3 MAX'
      : bonus0 > 0
        ? `SUPER J1 ⚡+${bonus0}`
        : 'SUPER J1',
    124,
    y0 + 10.5
  );

  // Barra SUPER Equipo 2 (Derecha del reloj)
  drawGlowSuperBar(
    ctx,
    234,
    y0 + 13,
    70,
    10,
    engine.superCharge[1],
    engine.superFlashTimer[1] > 0,
    false,
    true
  );
  const bonus1 = engine.superPowerBonus?.[1] ?? 0;
  ctx.textAlign = 'right';
  ctx.fillStyle =
    bonus1 >= 3
      ? bonusPulse
        ? '#f472b6'
        : '#fde047'
      : bonus1 === 2
        ? '#38bdf8'
        : bonus1 === 1
          ? '#fde047'
          : '#fca5a5';
  ctx.font = 'bold 6.5px "Segoe UI", Arial, sans-serif';
  const p2Lbl = engine.p2Controlled ? 'SUPER J2' : 'SUPER CPU';
  ctx.fillText(
    bonus1 >= 3
      ? `${p2Lbl} 👑+3 MAX`
      : bonus1 > 0
        ? `${p2Lbl} ⚡+${bonus1}`
        : p2Lbl,
    302,
    y0 + 10.5
  );

  // Texto de estado debajo de las barras SUPER
  const superReady = engine.superCharge[0] >= GAME_CONFIG.SUPER_MAX && (capInAttack || canSuperFromAnywhere);
  ctx.textAlign = 'center';
  ctx.font = 'bold 6.8px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = superReady ? '#fde047' : '#94a3b8';
  ctx.fillText(
    superReady
      ? !capInAttack && canSuperFromAnywhere
        ? '⚡ ¡DISPARA DE ARCO A ARCO!'
        : '🔥 ¡DISPARA CON B!'
      : engine.superCharge[0] >= GAME_CONFIG.SUPER_MAX
        ? 'CRUZA A ATAQUE'
        : `${uTeam.superShotName}`,
    157,
    y0 + 32
  );
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(cTeam.superShotName, 269, y0 + 32);

  // RELOJ CIRCULAR METÁLICO CENTRAL (estilo referencia Chibi-Anime!)
  ctx.save();
  const hypePulse = engine.isHypeMode && Math.floor(performance.now() / 220) % 2 === 0;
  // Aro exterior brillante cian/acero (o fuego dorado-rojo en Modo Hype últimos 30s!)
  const ringGrad = ctx.createLinearGradient(clockCx, clockCy - 19, clockCx, clockCy + 19);
  ringGrad.addColorStop(0, engine.isHypeMode ? '#fef08a' : '#e0f2fe');
  ringGrad.addColorStop(0.5, engine.isHypeMode ? '#f97316' : '#38bdf8');
  ringGrad.addColorStop(1, engine.isHypeMode ? '#dc2626' : '#1e3a8a');
  ctx.beginPath();
  ctx.arc(clockCx, clockCy, 19.5, 0, Math.PI * 2);
  ctx.fillStyle = '#090d16';
  ctx.fill();
  ctx.strokeStyle =
    (engine.clockSec < 15 && !engine.isGoldenGoal && !engine.practiceMode) || hypePulse
      ? '#ef4444'
      : ringGrad;
  ctx.lineWidth = engine.isHypeMode ? 3.0 : 2.6;
  ctx.stroke();

  // Aro interior sutil
  ctx.beginPath();
  ctx.arc(clockCx, clockCy, 16, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = engine.practiceMode ? '#4ade80' : engine.isHypeMode ? '#fde047' : '#7dd3fc';
  ctx.font = 'bold 6.5px monospace';
  ctx.fillText(
    engine.practiceMode ? 'PRÁC' : engine.isGoldenGoal ? 'ORO' : engine.isHypeMode ? '🔥2T' : `${engine.half}T`,
    clockCx,
    clockCy - 5.5
  );

  const mins = Math.floor(engine.clockSec / 60);
  const secs = Math.floor(engine.clockSec % 60);
  const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;
  ctx.fillStyle =
    engine.practiceMode
      ? '#86efac'
      : engine.clockSec < 15 && !engine.isGoldenGoal
        ? '#f87171'
        : engine.isHypeMode
          ? '#fde047'
          : '#ffffff';
  ctx.font = '900 10.5px monospace';
  ctx.fillText(engine.isGoldenGoal || engine.practiceMode ? '∞' : timeStr, clockCx, clockCy + 7.5);
  ctx.restore();

  // --- ALA DERECHA METÁLICA: MINIMAPA EN VIVO ---
  drawMetallicWing(ctx, 310, y0 + 5, 112, h - 10, 'right', '#38bdf8');

  const mapX = 319;
  const mapY = y0 + 8;
  const mapW = 94;
  const mapH = 26;
  ctx.fillStyle = '#15803d';
  ctx.fillRect(mapX, mapY, mapW, mapH);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mapX + 0.5, mapY + 0.5, mapW - 1, mapH - 1);
  ctx.beginPath();
  ctx.moveTo(mapX + mapW / 2, mapY + 1);
  ctx.lineTo(mapX + mapW / 2, mapY + mapH - 1);
  ctx.stroke();

  // Primero dibujar jugadores normales y luego los CAPITANES encima con un ícono rombo/estrella distinto!
  for (const p of engine.players) {
    if (p.isCaptain) continue;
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
    ctx.fillStyle = p.koTimer > 0 ? '#090d16' : p.teamIndex === 0 ? '#fde047' : '#fb7185';
    ctx.fillRect(Math.round(mx) - 1, Math.round(my) - 1, 2.2, 2.2);
  }

  // Capitanes de cada equipo: ícono rombo brillante (◆) más grande con borde oscuro para distinguirlos al instante!
  for (const p of engine.players) {
    if (!p.isCaptain) continue;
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
    const r = 3.1;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(mx, my - r);
    ctx.lineTo(mx + r, my);
    ctx.lineTo(mx, my + r);
    ctx.lineTo(mx - r, my);
    ctx.closePath();
    ctx.fillStyle =
      p.koTimer > 0
        ? '#090d16'
        : p.teamIndex === 0
          ? '#fef08a'
          : engine.p2Controlled
            ? '#38bdf8'
            : '#f43f5e';
    ctx.fill();
    ctx.strokeStyle = p.koTimer > 0 ? '#ef4444' : '#090d16';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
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

  // --- CUENTA REGRESIVA FINAL (últimos 10 segundos de cada tiempo) ---
  if (
    engine.phase === 'playing' &&
    !engine.isGoldenGoal &&
    engine.clockSec > 0 &&
    engine.clockSec <= 10
  ) {
    const secNum = Math.ceil(engine.clockSec);
    const frac = engine.clockSec - Math.floor(engine.clockSec);
    const popScale = 1 + frac * 0.28;
    const urgent = secNum <= 3;

    ctx.save();
    ctx.translate(GAME_CONFIG.CANVAS_W / 2, 42);
    ctx.scale(popScale, popScale);
    ctx.textAlign = 'center';
    ctx.font = '900 28px "Segoe UI", Arial, sans-serif';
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

    ctx.textAlign = 'center';
    ctx.font = 'italic 900 14px "Segoe UI", Arial, sans-serif';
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

function drawGlowSuperBar(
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

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.fillStyle = '#0f172a';
  ctx.fill();

  const fillW = Math.max(0, (w - 2) * ratio);
  if (fillW > 0.5) {
    const g = ctx.createLinearGradient(x, y, x + w, y);
    if (activeReady) {
      const pulse = Math.floor(performance.now() / 110) % 2 === 0;
      g.addColorStop(0, pulse ? '#fef08a' : '#f97316');
      g.addColorStop(1, pulse ? '#f97316' : '#ef4444');
    } else if (flashing) {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#fef08a');
    } else if (isUser) {
      g.addColorStop(0, '#0ea5e9');
      g.addColorStop(0.55, '#facc15');
      g.addColorStop(1, '#f97316');
    } else {
      g.addColorStop(0, '#f97316');
      g.addColorStop(1, '#dc2626');
    }
    ctx.beginPath();
    ctx.roundRect(x + 1, y + 1, fillW, h - 2, 2);
    ctx.fillStyle = g;
    ctx.fill();
    // Brillo cristalino superior
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(x + 2, y + 1.5, Math.max(0, fillW - 2), 2.2);
  }

  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.strokeStyle = activeReady ? '#fde047' : '#94a3b8';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = 'bold 6.8px monospace';
  ctx.fillStyle = activeReady ? '#090d16' : '#ffffff';
  ctx.fillText(activeReady ? '★ LISTO!' : `${Math.floor(ratio * 100)}%`, x + w / 2, y + 7.5);
  ctx.restore();
}

function drawMetallicWing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  side: 'left' | 'right',
  accent: string
): void {
  const cut = 7;
  ctx.save();
  ctx.beginPath();
  if (side === 'left') {
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - cut, y + h);
    ctx.lineTo(x + 4, y + h);
  } else {
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - 4, y + h);
    ctx.lineTo(x, y + h);
  }
  ctx.closePath();

  const fillGrad = ctx.createLinearGradient(x, y, x, y + h);
  fillGrad.addColorStop(0, '#1e293b');
  fillGrad.addColorStop(1, '#090d16');
  ctx.fillStyle = fillGrad;
  ctx.fill();

  const borderGrad = ctx.createLinearGradient(x, y, x, y + h);
  borderGrad.addColorStop(0, '#cbd5e1');
  borderGrad.addColorStop(1, '#475569');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Línea interior de acento
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (side === 'left') {
    ctx.moveTo(x + 2, y + 2);
    ctx.lineTo(x + w - 3, y + 2);
  } else {
    ctx.moveTo(x + cut + 1, y + 2);
    ctx.lineTo(x + w - 2, y + 2);
  }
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
  ctx.fillRect(x - 1, y - 1, 13, 10);
  ctx.fillStyle = colors[0];
  ctx.fillRect(x, y, 11, 2.7);
  ctx.fillStyle = colors[1];
  ctx.fillRect(x, y + 2.7, 11, 2.7);
  ctx.fillStyle = colors[2];
  ctx.fillRect(x, y + 5.4, 11, 2.7);
}
