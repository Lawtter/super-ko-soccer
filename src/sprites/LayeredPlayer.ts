import type { PlayerCosmetics } from '../data/teams';
import { drawChibiSprite, drawPixelArtSprite } from './ChibiSpriteSheet';

export type PlayerAnimState =
  | 'idle'
  | 'run'
  | 'kick'
  | 'volley'
  | 'jump'
  | 'bicycle'
  | 'header'
  | 'hurricane'
  | 'dive'
  | 'slide'
  | 'shoulder'
  | 'grabHold'
  | 'grabbed'
  | 'thrown'
  | 'recover'
  | 'hurt'
  | 'ko'
  | 'celebrate';

export interface RenderablePlayer {
  x: number;
  y: number;
  z: number;
  facing: number; // 1 derecha, -1 izquierda
  vy?: number;
  state: PlayerAnimState;
  animTime: number;
  runPhase?: number;
  moveSpeed?: number;
  isCaptain: boolean;
  isUserTeam: boolean;
  isP2Captain?: boolean;
  isKeeper: boolean;
  hasBall: boolean;
  flashTimer: number;
  hp: number;
  maxHp: number;
  koTimer: number;
  koMaxDuration: number;
  frozenTimer?: number;
  shockTimer?: number;
  /** Stun de 3 segundos con piso de Cubo de Rubik 3x3 alrededor del jugador (Mejora Nv.2 del Tiro Rubik) */
  rubikStunTimer?: number;
  keeperMarked?: boolean;
  hurricaneReady?: boolean;
  /** Nivel de carga de Batidora acumulada (0..3) para mostrar aura de poder alrededor del jugador */
  overdriveLevel?: number;
  /** Temporizador > 0 cuando el jugador está hablando / pidiendo el pase con C sostenido */
  callPassTimer?: number;
  /** Flecha de apuntado manual para TIRO (B), PASE (C), BARRIDA (A) o AGARRE (B) */
  aimArrow?: { dx: number; dy: number; superReady: boolean; chargePulse: number; mode?: 'shot' | 'pass' | 'slide' | 'grab' };
  /** Temporizador > 0 de invisibilidad/invulnerabilidad breve al driblar con A */
  invulnTimer?: number;
  /** Progreso 0..1 de carga del agarrón (manteniendo B sin balón) */
  grabChargeRatio?: number;
  /** Progreso 0..1 de carga de la barrida (manteniendo A sin balón) */
  slideChargeRatio?: number;
  /** Emote rápido flotante sobre el jugador */
  emoteText?: string;
  emoteTimer?: number;
  cosmetics: PlayerCosmetics;
}

/**
 * Renderizador pixel-art 8-bit POR CAPAS (estilo cabezón expresivo tipo NES).
 * Todas las prendas se dibujan desde `cosmetics`, listo para la Tienda de Fase 2.
 */
export function drawLayeredPlayer(
  ctx: CanvasRenderingContext2D,
  p: RenderablePlayer,
  camX: number,
  camY: number
): void {
  const sx = Math.round(p.x - camX);
  const sy = Math.round(p.y - camY);

  // Aro luminoso en el césped bajo los pies de los Capitanes (J1 dorado / J2 azul cian / Capitán CPU rojo carmesí!)
  const isUserCap = p.isCaptain && p.isUserTeam;
  const isP2Cap = Boolean(p.isP2Captain) && !p.isUserTeam;
  const isCpuCap = p.isCaptain && !p.isUserTeam && !isP2Cap;
  const showCaptainRing = (isUserCap || isP2Cap || isCpuCap) && p.state !== 'ko';
  if (showCaptainRing) {
    const pulse = 0.78 + Math.sin(p.animTime * 8) * 0.22;
    ctx.save();
    ctx.strokeStyle = isP2Cap
      ? `rgba(56, 189, 248, ${pulse})`
      : isCpuCap
        ? `rgba(244, 63, 94, ${pulse})`
        : `rgba(250, 204, 21, ${pulse})`;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 11.5, 4.6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = isP2Cap
      ? 'rgba(56, 189, 248, 0.16)'
      : isCpuCap
        ? 'rgba(244, 63, 94, 0.16)'
        : 'rgba(250, 204, 21, 0.16)';
    ctx.fill();
    ctx.restore();
  }

  // Flecha direccional luminosa de PATEO MANUAL (B) o PASE MANUAL (C)!
  if (p.aimArrow && p.state !== 'ko') {
    const { dx, dy, superReady, chargePulse, mode } = p.aimArrow;
    const isPass = mode === 'pass';
    const isSlideAim = mode === 'slide';
    const ang = Math.atan2(dy, dx);
    const len = superReady ? 38 : 26 + Math.min(10, chargePulse * 8);
    const colMain = isPass
      ? superReady
        ? '#38bdf8'
        : '#4ade80'
      : isSlideAim
        ? superReady
          ? '#facc15'
          : '#22c55e'
        : superReady
          ? '#facc15'
          : '#38bdf8';
    const colGlow = isPass
      ? superReady
        ? 'rgba(56, 189, 248, 0.85)'
        : 'rgba(74, 222, 128, 0.82)'
      : isSlideAim
        ? superReady
          ? 'rgba(250, 204, 21, 0.9)'
          : 'rgba(34, 197, 94, 0.85)'
        : superReady
          ? 'rgba(250, 204, 21, 0.85)'
          : 'rgba(56, 189, 248, 0.78)';
    const tipCol = isPass
      ? superReady
        ? '#e0f2fe'
        : '#dcfce7'
      : superReady
        ? '#fef08a'
        : isSlideAim
          ? '#bbf7d0'
          : '#e0f2fe';
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    ctx.shadowColor = colGlow;
    ctx.shadowBlur = superReady ? 10 : 6;
    // Cuerpo de flecha translúcido
    const grad = ctx.createLinearGradient(8, 0, len, 0);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
    grad.addColorStop(1, colMain);
    ctx.strokeStyle = grad;
    ctx.lineWidth = superReady ? 3.2 : 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(len - 5, 0);
    ctx.stroke();
    // Punta de flecha nítida
    ctx.fillStyle = tipCol;
    ctx.beginPath();
    ctx.moveTo(len, 0);
    ctx.lineTo(len - 7, -4.5);
    ctx.lineTo(len - 5, 0);
    ctx.lineTo(len - 7, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ¡PISO DE CUBO DE RUBIK 3x3 alrededor del jugador aturdido 3s (Mejora Nv.2 del Tiro Cubo de Rubik)!
  // Anillo creciente al cargar el AGARRÓN (B) o la BARRIDA (A) sin balón
  const chargeRingRatio = Math.max(p.grabChargeRatio ?? 0, p.slideChargeRatio ?? 0);
  if (chargeRingRatio > 0.05 && p.state !== 'ko') {
    const gr = Math.min(1, chargeRingRatio);
    const isSlideCharge = (p.slideChargeRatio ?? 0) > (p.grabChargeRatio ?? 0);
    ctx.save();
    ctx.strokeStyle = gr >= 0.95 ? '#facc15' : isSlideCharge ? '#22c55e' : '#38bdf8';
    ctx.lineWidth = 1.6 + gr * 1.5;
    ctx.globalAlpha = 0.55 + gr * 0.42;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1, 10 + gr * 12, 5 + gr * 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Burbuja flotante de Emote Rápido sobre el capitán!
  if (p.emoteText && (p.emoteTimer ?? 0) > 0) {
    const alpha = Math.min(1, (p.emoteTimer ?? 0) * 1.4);
    const floatY = sy - p.z - 39 - Math.sin((p.emoteTimer ?? 0) * 5) * 1.5;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 7px "Segoe UI", system-ui, sans-serif';
    const tw = Math.max(28, ctx.measureText(p.emoteText).width + 10);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(sx - tw / 2, floatY - 7, tw, 13, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.fillText(p.emoteText, sx, floatY + 2);
    ctx.restore();
  }

  if ((p.rubikStunTimer ?? 0) > 0) {
    const rubikCols = [
      '#ef4444', '#facc15', '#3b82f6',
      '#22c55e', '#f8fafc', '#f97316',
      '#3b82f6', '#ef4444', '#facc15',
    ];
    const pulse = 0.78 + Math.sin(p.animTime * 12) * 0.22;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.globalAlpha = pulse;
    ctx.scale(1, 0.48); // perspectiva isométrica sobre el césped
    const tile = 6.2;
    const half = tile * 1.5;
    // Borde exterior neón del tablero Rubik
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-half - 1.4, -half - 1.4, tile * 3 + 2.8, tile * 3 + 2.8);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = rubikCols[r * 3 + c];
        ctx.fillRect(-half + c * tile + 0.5, -half + r * tile + 0.5, tile - 1, tile - 1);
      }
    }
    ctx.restore();
  }

  // Sombra ovalada suave 2D HD en el césped (se encoge suavemente al saltar!)
  const jumpShrink = Math.max(0.45, 1 - p.z * 0.012);
  const shadowRx = (p.state === 'ko' || p.state === 'slide' ? 9.5 : 7.2) * jumpShrink;
  const shadowRy = (p.state === 'ko' || p.state === 'slide' ? 3.2 : 2.6) * jumpShrink;
  ctx.save();
  const shGrad = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, shadowRx);
  shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
  shGrad.addColorStop(0.7, 'rgba(0, 0, 0, 0.24)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(sx, sy, shadowRx, shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Parpadeo de invulnerabilidad / golpe reciente
  if (p.flashTimer > 0 && Math.floor(p.flashTimer * 20) % 2 === 0) {
    return;
  }

  const drawY = Math.round(sy - p.z);
  const odLevel = p.state !== 'ko' ? (p.overdriveLevel ?? 0) : 0;

  // --- AURA DE PODER DE BATIDORA DETRÁS DEL JUGADOR (+1 Dorado, +2 Plasma Cian, +3 MAX Overdrive Carmesí-Dorado) ---
  if (odLevel > 0) {
    drawPlayerOverdriveBack(ctx, sx, sy, drawY, odLevel);
  }

  ctx.save();
  ctx.translate(sx, drawY);
  if (p.facing < 0) {
    ctx.scale(-1, 1);
  }

  const isHdSkin =
    p.cosmetics.skinStyle === 'hd' ||
    p.cosmetics.skinStyle === 'hd_ego' ||
    p.cosmetics.skinStyle === 'hd_crimson' ||
    p.cosmetics.skinStyle === 'hd_legend' ||
    p.cosmetics.skinStyle === 'hd_instinct' ||
    p.cosmetics.skinStyle === 'hd_glitch';
  if ((p.invulnTimer ?? 0) > 0) {
    ctx.globalAlpha = 0.42 + Math.sin(p.animTime * 36) * 0.22;
  }
  if (isHdSkin && drawChibiSprite(ctx, p)) {
    // ¡Dibujado con Sprite Sheet ilustrado Chibi-Anime 2D HD real!
  } else if (!isHdSkin && drawPixelArtSprite(ctx, p)) {
    // ¡Dibujado con Sprite Sheet Pixel-Art 16-bit SNES/GBA real (Masculino y Femenino)!
  } else if (p.state === 'ko' || p.state === 'thrown') {
    if (isHdSkin) {
      drawHdKoPose(ctx, p);
    } else {
      drawKoPose(ctx, p);
    }
  } else if (p.state === 'hurt' || p.state === 'grabbed') {
    if (isHdSkin) {
      drawHdHurtPose(ctx, p);
    } else {
      drawHurtPose(ctx, p);
    }
  } else if (p.state === 'slide') {
    if (isHdSkin) {
      drawHdSlidePose(ctx, p);
    } else {
      drawSlidePose(ctx, p);
    }
  } else if (p.state === 'bicycle') {
    drawBicyclePose(ctx, p);
  } else if (p.state === 'volley') {
    drawVolleyPose(ctx, p);
  } else if (p.state === 'dive' && p.isKeeper) {
    drawKeeperDivePose(ctx, p, isHdSkin);
  } else if (p.state === 'header' || p.state === 'dive') {
    drawHeaderPose(ctx, p);
  } else if (p.state === 'hurricane') {
    drawHurricanePose(ctx, p);
  } else if (isHdSkin) {
    drawHdStandingPose(ctx, p, p.cosmetics.skinStyle === 'hd_legend');
  } else {
    drawStandingPose(ctx, p);
  }

  ctx.restore();

  // --- PARTÍCULAS Y RAYOS DE OVERDRIVE AL FRENTE DEL JUGADOR (+1 / +2 / +3 MAX) ---
  if (odLevel > 0) {
    drawPlayerOverdriveFront(ctx, sx, drawY, odLevel);
  }

  // --- ANIMACIÓN DEL JUGADOR HABLANDO / PIDIENDO EL PASE (globito cómic "¡PÁSALA!" + ondas de voz) ---
  if ((p.callPassTimer ?? 0) > 0 && p.state !== 'ko') {
    const bob = Math.sin(performance.now() * 0.018) * 1.6;
    const bx = sx + p.facing * 4;
    const by = drawY - 40 + bob;
    ctx.save();
    // Ondas sonoras saliendo de la boca
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.2;
    for (let w = 0; w < 2; w++) {
      const r = 4 + w * 3.2;
      ctx.beginPath();
      ctx.arc(
        sx + p.facing * 6,
        drawY - 24,
        r,
        p.facing > 0 ? -0.65 : Math.PI - 0.65,
        p.facing > 0 ? 0.65 : Math.PI + 0.65
      );
      ctx.stroke();
    }
    // Globito cómic limpio
    const label = '¡PÁSALA!';
    ctx.font = 'bold 6.5px "Segoe UI", Arial, sans-serif';
    const tw = Math.max(32, ctx.measureText(label).width + 7);
    const bh = 11;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(bx - tw / 2, by - bh, tw, bh, 4);
    ctx.fill();
    ctx.stroke();
    // Piquito apuntando a la cabeza
    ctx.beginPath();
    ctx.moveTo(bx - 2.5, by);
    ctx.lineTo(bx, by + 3.5);
    ctx.lineTo(bx + 2.5, by);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Texto
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(label, bx, by - 3);
    ctx.restore();
  }

  // Bloque de hielo translúcido si está congelado por el Tiro Congelador!
  if ((p.frozenTimer ?? 0) > 0) {
    ctx.fillStyle = 'rgba(103, 232, 249, 0.48)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.4;
    ctx.fillRect(sx - 10, drawY - 30, 20, 31);
    ctx.strokeRect(sx - 10, drawY - 30, 20, 31);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillRect(sx - 7, drawY - 27, 3, 12);
  }

  // ¡Efecto eléctrico si fue alcanzado por un RAYO en un charco (inmovilizado 3s)!
  if ((p.shockTimer ?? 0) > 0) {
    const flick = Math.floor(p.animTime * 28) % 2 === 0;
    ctx.strokeStyle = flick ? '#fde047' : '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx - 10, drawY - 26);
    ctx.lineTo(sx - 4, drawY - 18);
    ctx.lineTo(sx - 9, drawY - 10);
    ctx.lineTo(sx - 3, drawY - 3);
    ctx.moveTo(sx + 10, drawY - 25);
    ctx.lineTo(sx + 4, drawY - 17);
    ctx.lineTo(sx + 9, drawY - 9);
    ctx.lineTo(sx + 3, drawY - 2);
    ctx.stroke();
    if (flick) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.fillRect(sx - 8, drawY - 28, 16, 28);
    }
  }

  // ¡Mancha / marca visible en el arquero tras tapar 1 vez Meteorito o Portal (el 2do entra con arquero y todo)!
  if (p.isKeeper && p.keeperMarked && p.koTimer <= 0) {
    const pulse = 0.65 + Math.sin(p.animTime * 10) * 0.35;
    ctx.save();
    ctx.globalAlpha = pulse;
    // Mancha/aura quemada morado-naranja en el pecho del arquero
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(sx, drawY - 13, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7e22ce';
    ctx.beginPath();
    ctx.arc(sx, drawY - 13, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Anillo pulsante alrededor de los pies avisando que está marcado
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // --- INDICADOR DE RESISTENCIA MINIMALISTA Y LIMPIO (micro-barra continua ultra delgada) ---
  if (p.state === 'ko' && p.koTimer > 0) {
    const ratio = Math.max(0, Math.min(1, p.koTimer / Math.max(0.1, p.koMaxDuration)));
    const barW = 14;
    const barH = 2.4;
    const bx = sx - barW / 2;
    const by = drawY - 19;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bx - 0.6, by - 0.6, barW + 1.2, barH + 1.2, 1.5);
    ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
    ctx.fill();
    if (ratio > 0.02) {
      ctx.beginPath();
      ctx.roundRect(bx, by, barW * ratio, barH, 1);
      ctx.fillStyle = '#fb923c';
      ctx.fill();
    }
    ctx.restore();
  } else if (
    p.hp < p.maxHp ||
    p.hasBall ||
    p.isKeeper ||
    p.isCaptain ||
    Boolean(p.isP2Captain)
  ) {
    const ratio = Math.max(0, Math.min(1, p.hp / Math.max(1, p.maxHp)));
    const filled = ratio > 0.67 ? 3 : ratio > 0.34 ? 2 : ratio > 0 ? 1 : 0;
    // 3 rayas = VERDE, 2 rayas = AMARILLA, 1 raya = ROJA (con reflejo horizontal brillante estilo retro-arcade)
    const [topCol, shineCol, midCol, botCol] =
      filled === 3
        ? ['#86efac', '#dcfce7', '#22c55e', '#15803d']
        : filled === 2
          ? ['#fef08a', '#fefce8', '#facc15', '#ca8a04']
          : ['#fca5a5', '#fee2e2', '#ef4444', '#b91c1c'];

    const barW = 15;
    const barH = 4;
    const bx = sx - barW / 2;
    const by = drawY - 37;

    ctx.save();
    // Marco exterior fino crema-dorado + fondo oscuro interior
    ctx.beginPath();
    ctx.roundRect(bx - 0.8, by - 0.8, barW + 1.6, barH + 1.6, 1.6);
    ctx.fillStyle = '#120d26';
    ctx.fill();
    ctx.strokeStyle = '#f5e6c8';
    ctx.lineWidth = 0.65;
    ctx.stroke();

    // 3 celdas redondeadas compactas con degradado brillante + línea de reflejo central
    const segW = 4.2;
    const gap = 0.85;
    const startX = bx + 0.35;
    for (let i = 0; i < 3; i++) {
      const cx = startX + i * (segW + gap);
      ctx.beginPath();
      ctx.roundRect(cx, by + 0.3, segW, barH - 0.6, 0.9);
      if (i < filled) {
        const g = ctx.createLinearGradient(cx, by, cx, by + barH);
        g.addColorStop(0, topCol);
        g.addColorStop(0.32, shineCol);
        g.addColorStop(0.45, midCol);
        g.addColorStop(1, botCol);
        ctx.fillStyle = g;
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Indicador GRANDE y claro de los Capitanes (dorado J1 / azul cian J2 / rojo carmesí Capitán CPU!) + ícono 🌀 si la BATIDORA está cargada
  const showPointer = (p.isCaptain || Boolean(p.isP2Captain)) && p.state !== 'ko';
  if (showPointer) {
    const isP2 = Boolean(p.isP2Captain) && !p.isUserTeam;
    const isCpu = p.isCaptain && !p.isUserTeam && !isP2;
    const bob = Math.sin(p.animTime * 9) * 1.8;
    const indY = drawY - 47 + bob;
    ctx.save();
    // Triángulo grande con bisel brillante y contorno negro fuerte
    ctx.beginPath();
    ctx.moveTo(sx, indY + 7.2);
    ctx.lineTo(sx - 5.8, indY);
    ctx.lineTo(sx + 5.8, indY);
    ctx.closePath();
    const ptrGrad = ctx.createLinearGradient(sx, indY, sx, indY + 7.2);
    ptrGrad.addColorStop(0, isP2 ? '#e0f2fe' : isCpu ? '#ffe4e6' : '#fef9c3');
    ptrGrad.addColorStop(0.5, isP2 ? '#38bdf8' : isCpu ? '#f43f5e' : '#facc15');
    ptrGrad.addColorStop(1, isP2 ? '#0284c7' : isCpu ? '#be123c' : '#d97706');
    ctx.fillStyle = ptrGrad;
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    if (p.hurricaneReady) {
      // Ícono espiral/remolino naranja-dorado girando junto al capitán avisando que la Batidora está LISTA!
      const ix = sx + 12;
      const iy = indY + 3.2;
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(p.animTime * 11);
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 1.45);
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 1.8, Math.PI * 0.4, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawStandingPose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  const stride = p.state === 'run' ? Math.sin(p.animTime * 11) : 0;
  const legA = Math.round(stride * 3);
  const legB = -legA;
  const bounce = p.state === 'run' ? Math.abs(Math.round(Math.sin(p.animTime * 11))) : 0;
  const jumpPose = p.state === 'jump' || p.z > 2;

  // --- CAPA 1: Piernas, medias y guayos ---
  if (jumpPose) {
    // Piernas flexionadas en el aire / chilena
    px(ctx, -6, -6, 4, 3, c.socksColor);
    px(ctx, -7, -4, 4, 3, c.bootsColor);
    px(ctx, 2, -7, 5, 3, c.socksColor);
    px(ctx, 5, -7, 4, 3, c.bootsColor);
  } else if (p.state === 'kick') {
    px(ctx, -5, -6, 3, 4, c.socksColor);
    px(ctx, -5, -3, 4, 3, c.bootsColor);
    px(ctx, 2, -7, 5, 3, c.socksColor);
    px(ctx, 6, -7, 4, 3, c.bootsColor);
  } else {
    // Pierna trasera
    px(ctx, -4 + legB, -6, 3, 4, c.socksColor);
    px(ctx, -4 + legB, -3, 4, 3, c.bootsColor);
    // Pierna delantera
    px(ctx, 1 + legA, -6, 3, 4, c.socksColor);
    px(ctx, 1 + legA, -3, 4, 3, c.bootsColor);
  }

  // --- CAPA 2: Pantaloneta ---
  px(ctx, -5, -10 - bounce, 10, 5, c.shortsColor, true);

  // --- CAPA 3: Camiseta + franja + brazos ---
  const shoulderPush = p.state === 'shoulder' ? 2 : 0;
  px(ctx, -6 + shoulderPush, -16 - bounce, 12, 7, c.jerseyPrimary, true);
  // Franja/detalle de camiseta
  px(ctx, -5 + shoulderPush, -13 - bounce, 10, 2, c.jerseyAccent);
  // Brazos (si es arquero con balón, levanta los brazos; si hace agarrón, estira ambas manos adelante!)
  if (p.state === 'celebrate') {
    px(ctx, -7, -21 - bounce, 3, 6, c.skin, true);
    px(ctx, 5, -21 - bounce, 3, 6, c.skin, true);
  } else if (p.isKeeper && p.hasBall) {
    px(ctx, 3, -16 - bounce, 5, 4, '#ffffff', true); // guantes sosteniendo el balón
  } else if (p.state === 'shoulder' || p.state === 'grabHold') {
    // ¡Agarrón con las manos extendidas hacia adelante sujetando al rival!
    px(ctx, 4, -17 - bounce, 7, 3, c.skin, true);
    px(ctx, 5, -13 - bounce, 7, 3, c.skin, true);
  } else if (p.state === 'recover') {
    // Recuperándose tras fallar agarrón o barrida (manos en rodillas / cansado)
    px(ctx, -4, -12, 3, 4, c.skin);
    px(ctx, 3, -12, 3, 4, c.skin);
  } else {
    px(ctx, -6 - Math.round(stride * 1.5), -14 - bounce, 3, 4, c.skin);
    px(ctx, 4 + Math.round(stride * 1.5), -14 - bounce, 3, 4, c.skin);
  }

  // --- CAPA 4: Cabeza grande expresiva (estilo NES) ---
  const headY = -25 - bounce;
  px(ctx, -6, headY, 12, 10, c.skin, true);

  // Ojos grandes y expresivos (hacia adelante; con pestañas si es femenina!)
  const angry = p.state === 'shoulder' || p.state === 'kick' || p.hasBall;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, headY + 3, 3, 3);
  ctx.fillRect(4, headY + 3, 2, 3);
  ctx.fillStyle = '#111111';
  ctx.fillRect(1, headY + 4, 2, 2);
  ctx.fillRect(5, headY + 4, 1, 2);
  if (c.gender === 'female') {
    ctx.fillStyle = '#111111';
    ctx.fillRect(-1, headY + 3, 1, 1);
    ctx.fillRect(3, headY + 2, 1, 1);
  }
  if (angry) {
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, headY + 2, 3, 1);
    ctx.fillRect(4, headY + 2, 2, 1);
  }
  // Boca
  ctx.fillStyle = p.state === 'celebrate' ? '#b91c1c' : '#3f1d0b';
  if (p.state === 'celebrate' || p.state === 'kick') {
    ctx.fillRect(1, headY + 7, 4, 2);
  } else {
    ctx.fillRect(2, headY + 7, 3, 1);
  }

  // --- CAPA 5: Peinado + Barba ---
  drawHair(ctx, c, headY);
  drawBeard(ctx, c, headY);

  // --- CAPA 6: Accesorio de cabeza (banda / gorra / gafas) ---
  drawAccessory(ctx, c, headY);
}

function drawSlidePose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  // Cuerpo inclinado barriéndose hacia adelante
  px(ctx, -10, -8, 9, 6, c.jerseyPrimary, true);
  px(ctx, -9, -6, 7, 2, c.jerseyAccent);
  px(ctx, -2, -7, 6, 5, c.shortsColor, true);
  // Pierna estirada al frente
  px(ctx, 4, -6, 6, 3, c.socksColor);
  px(ctx, 9, -6, 4, 3, c.bootsColor, true);
  // Cabeza inclinada atrás
  const headY = -14;
  px(ctx, -12, headY, 10, 9, c.skin, true);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-5, headY + 3, 3, 3);
  ctx.fillStyle = '#111111';
  ctx.fillRect(-4, headY + 4, 2, 2);
  ctx.fillStyle = c.hairColor;
  ctx.fillRect(-12, headY - 2, 10, 3);
  if (c.accessory === 'headband') {
    ctx.fillStyle = c.accessoryColor;
    ctx.fillRect(-12, headY + 1, 10, 2);
  }
}

function drawBicyclePose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  // Chilena acrobática boca arriba pateando por encima de la cabeza
  ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.fillRect(4, -22, 8, 2);
  ctx.fillRect(6, -18, 7, 2);

  // Cabeza abajo-atrás
  px(ctx, -11, -11, 10, 9, c.skin, true);
  ctx.fillStyle = c.hairColor;
  ctx.fillRect(-12, -11, 4, 9);
  if (c.accessory === 'headband') {
    ctx.fillStyle = c.accessoryColor;
    ctx.fillRect(-9, -11, 2, 9);
  }
  // Torso invertido
  px(ctx, -2, -15, 8, 7, c.jerseyPrimary, true);
  px(ctx, -1, -13, 6, 2, c.jerseyAccent);
  // Pantaloneta
  px(ctx, 2, -19, 7, 5, c.shortsColor, true);
  // Pierna pateando arriba al cielo!
  px(ctx, 4, -25, 4, 7, c.socksColor);
  px(ctx, 4, -28, 5, 4, c.bootsColor, true);
  // Otra pierna recogida
  px(ctx, -2, -20, 4, 4, c.bootsColor);
}

function drawVolleyPose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  // ¡Remate de volea / de primera sin dejarla caer! Arco amarillo + pierna alta pateando
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(4, -12, 11, -Math.PI * 0.45, Math.PI * 0.25);
  ctx.stroke();

  // Pierna de apoyo firme
  px(ctx, -6, -6, 3, 4, c.socksColor);
  px(ctx, -7, -3, 4, 3, c.bootsColor);

  // Pantaloneta y torso inclinado atrás para dar potencia al voleón
  px(ctx, -7, -11, 10, 5, c.shortsColor, true);
  px(ctx, -9, -17, 12, 7, c.jerseyPrimary, true);
  px(ctx, -8, -14, 10, 2, c.jerseyAccent);
  // Brazos abiertos en equilibrio
  px(ctx, -12, -16, 4, 3, c.skin, true);
  px(ctx, 2, -18, 4, 3, c.skin, true);

  // Pierna pateando alta al frente sin dejar caer el balón!
  px(ctx, 2, -12, 7, 3, c.socksColor);
  px(ctx, 8, -14, 5, 4, c.bootsColor, true);

  // Cabeza concentrada mirando el remate
  const headY = -25;
  px(ctx, -8, headY, 12, 10, c.skin, true);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-2, headY + 3, 3, 3);
  ctx.fillRect(2, headY + 3, 2, 3);
  ctx.fillStyle = '#111111';
  ctx.fillRect(-1, headY + 4, 2, 2);
  ctx.fillRect(3, headY + 4, 1, 2);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(-1, headY + 7, 4, 2);
  drawHair(ctx, c, headY);
  drawBeard(ctx, c, headY);
  drawAccessory(ctx, c, headY);
}

function drawKeeperDivePose(
  ctx: CanvasRenderingContext2D,
  p: RenderablePlayer,
  isHdSkin: boolean
): void {
  const c = p.cosmetics;
  // ¡Estirada acrobática de palo a palo con ambos guantes blancos extendidos!
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(-16, -15, 7, 2);
  ctx.fillRect(-18, -10, 8, 2);

  if (isHdSkin) {
    // Versión 2D HD: cuerpo estirado volando + guantes blancos adelante
    hdRect(ctx, -15, -13, 5.5, 3.2, 1.3, c.bootsColor, '#0f172a', 0.9);
    hdRect(ctx, -11, -13.5, 5.5, 3.6, 1.3, c.socksColor, '#0f172a', 0.9);
    hdRect(ctx, -6.5, -15, 6.5, 6.2, 2, c.shortsColor, '#0f172a', 1.0);
    hdRect(ctx, -1, -16, 10, 7.2, 2.5, c.jerseyPrimary, '#0f172a', 1.1);
    ctx.fillStyle = c.jerseyAccent;
    ctx.fillRect(2, -14.8, 3, 4.8);
    // Brazos y guantes blancos extendidos al frente
    hdRect(ctx, 7, -19.5, 7.5, 3.2, 1.3, c.jerseyPrimary, '#0f172a', 0.9);
    hdRect(ctx, 13.5, -20.5, 4.5, 4.5, 1.8, '#f8fafc', '#0f172a', 1.0);
    hdRect(ctx, 7, -11.5, 7.5, 3.2, 1.3, c.jerseyPrimary, '#0f172a', 0.9);
    hdRect(ctx, 13.5, -12.2, 4.5, 4.5, 1.8, '#f8fafc', '#0f172a', 1.0);
    // Cabeza concentrada
    ctx.fillStyle = c.skin;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(9, -15, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.fillRect(10.5, -16.2, 2, 2);
    return;
  }

  // Versión 8-bit: cuerpo horizontal + guantes blancos estirados
  px(ctx, -15, -12, 5, 3, c.bootsColor);
  px(ctx, -11, -13, 5, 4, c.socksColor);
  px(ctx, -6, -15, 6, 6, c.shortsColor, true);
  px(ctx, -1, -16, 9, 7, c.jerseyPrimary, true);
  px(ctx, 1, -14, 5, 2, c.jerseyAccent);
  // Brazos estirados con guantes blancos
  px(ctx, 8, -19, 6, 3, c.jerseyPrimary, true);
  px(ctx, 13, -20, 4, 4, '#f8fafc', true);
  px(ctx, 8, -11, 6, 3, c.jerseyPrimary, true);
  px(ctx, 13, -12, 4, 4, '#f8fafc', true);
  // Cabeza
  const headY = -18;
  px(ctx, 5, headY, 9, 8, c.skin, true);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10, headY + 2, 3, 3);
  ctx.fillStyle = '#111111';
  ctx.fillRect(11, headY + 3, 2, 2);
  if (c.hairStyle !== 'bald') {
    ctx.fillStyle = c.hairColor;
    ctx.fillRect(5, headY - 2, 7, 3);
  }
}

function drawHeaderPose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  // Cabezazo en palomita horizontal lanzándose de frente!
  ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
  ctx.fillRect(11, -16, 6, 2);
  ctx.fillRect(12, -12, 5, 2);

  // Piernas estiradas atrás
  px(ctx, -14, -12, 5, 3, c.bootsColor);
  px(ctx, -10, -13, 5, 4, c.socksColor);
  // Pantaloneta y torso horizontal volando
  px(ctx, -6, -15, 6, 6, c.shortsColor, true);
  px(ctx, -1, -16, 8, 7, c.jerseyPrimary, true);
  px(ctx, 1, -14, 5, 2, c.jerseyAccent);
  // Brazo echado atrás
  px(ctx, -3, -10, 5, 3, c.skin, true);
  // Cabeza al frente impactando el balón!
  const headY = -18;
  px(ctx, 5, headY, 10, 9, c.skin, true);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10, headY + 3, 3, 3);
  ctx.fillStyle = '#111111';
  ctx.fillRect(11, headY + 4, 2, 2);
  if (c.hairStyle !== 'bald') {
    ctx.fillStyle = c.hairColor;
    ctx.fillRect(5, headY - 2, 8, 3);
  }
  if (c.accessory === 'headband') {
    ctx.fillStyle = c.accessoryColor;
    ctx.fillRect(5, headY + 1, 10, 2);
  }
}

function drawHurricanePose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  // Batidora giratoria estilo Double Dragon (alterna sentido rápido con estela de viento!)
  const spinFlip = Math.floor(p.animTime * 22) % 2 === 0 ? 1 : -1;

  // Anillo de viento giratorio alrededor de las piernas
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.fillRect(-14, -10, 28, 2);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.7)';
  ctx.fillRect(-12, -7, 24, 2);

  ctx.save();
  ctx.scale(spinFlip, 1);

  // Pierna extendida horizontalmente golpeando en giro
  px(ctx, 4, -11, 7, 4, c.socksColor);
  px(ctx, 10, -12, 5, 5, c.bootsColor, true);
  // Pierna contraria recogida
  px(ctx, -6, -9, 4, 4, c.bootsColor);

  // Pantaloneta y torso girando
  px(ctx, -5, -13, 10, 5, c.shortsColor, true);
  px(ctx, -6, -19, 12, 7, c.jerseyPrimary, true);
  px(ctx, -5, -16, 10, 2, c.jerseyAccent);
  // Brazos pegados al cuerpo en giro
  px(ctx, -7, -18, 3, 5, c.skin);
  px(ctx, 4, -18, 3, 5, c.skin);

  // Cabeza concentrada
  const headY = -28;
  px(ctx, -6, headY, 12, 10, c.skin, true);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, headY + 3, 3, 3);
  ctx.fillRect(4, headY + 3, 2, 3);
  ctx.fillStyle = '#111111';
  ctx.fillRect(1, headY + 4, 2, 2);
  ctx.fillRect(5, headY + 4, 1, 2);
  drawHair(ctx, c, headY);
  drawAccessory(ctx, c, headY);

  ctx.restore();
}

function drawHurtPose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  // Temblor rápido de impacto ("¡Auch!") quedándose quieto 1 segundo
  const tremble = Math.round(Math.sin(p.animTime * 48) * 1.5);

  ctx.save();
  ctx.translate(tremble, 0);

  // Piernas abiertas tambaleándose
  px(ctx, -5, -6, 3, 4, c.socksColor);
  px(ctx, -6, -3, 4, 3, c.bootsColor);
  px(ctx, 2, -6, 3, 4, c.socksColor);
  px(ctx, 2, -3, 4, 3, c.bootsColor);

  // Pantaloneta y torso echado ligeramente hacia atrás
  px(ctx, -5, -10, 10, 5, c.shortsColor, true);
  px(ctx, -7, -16, 12, 7, c.jerseyPrimary, true);
  px(ctx, -6, -13, 10, 2, c.jerseyAccent);

  // Brazos encogidos por el golpe
  px(ctx, -9, -15, 3, 4, c.skin, true);
  px(ctx, 5, -15, 3, 4, c.skin, true);

  // Cabeza echada atrás con gesto de dolor (> < ojos cerrados + boca abierta!)
  const headY = -25;
  px(ctx, -7, headY, 12, 10, c.skin, true);

  // Ojos apretados de dolor (estilo cómic retro)
  ctx.fillStyle = '#111111';
  ctx.fillRect(-1, headY + 3, 3, 1);
  ctx.fillRect(0, headY + 4, 2, 1);
  ctx.fillRect(-1, headY + 5, 3, 1);
  ctx.fillRect(3, headY + 3, 2, 1);
  ctx.fillRect(2, headY + 4, 2, 1);
  ctx.fillRect(3, headY + 5, 2, 1);

  // Boca abierta de quejido
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(0, headY + 7, 4, 2);

  drawHair(ctx, c, headY);
  drawBeard(ctx, c, headY);
  drawAccessory(ctx, c, headY);

  // Chispita / estrellita de golpe al lado
  if (Math.floor(p.animTime * 16) % 2 === 0) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(7, headY - 1, 3, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(8, headY, 1, 1);
  }

  ctx.restore();
}

function drawKoPose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  const airborne = p.z > 2;

  if (airborne) {
    // ¡Saliendo volando por los aires con los OJOS BROTADOS y boca abierta de susto!
    px(ctx, -11, -14, 5, 4, c.bootsColor);
    px(ctx, -8, -12, 6, 5, c.shortsColor, true);
    px(ctx, -3, -15, 9, 7, c.jerseyPrimary, true);
    px(ctx, -2, -13, 7, 2, c.jerseyAccent);
    // Brazos abiertos al aire
    px(ctx, -4, -20, 3, 5, c.skin, true);
    px(ctx, 5, -20, 3, 5, c.skin, true);
    // Cabeza con OJOS GIGANTES BROTADOS!
    px(ctx, 4, -18, 10, 9, c.skin, true);
    // Ojos saltones enormes sobresaliendo de la cara
    ctx.fillStyle = '#111111';
    ctx.fillRect(8, -19, 8, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(9, -18, 6, 4);
    ctx.fillStyle = '#111111';
    ctx.fillRect(10, -17, 2, 2);
    ctx.fillRect(13, -17, 2, 2);
    // Boca abierta gritando
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(9, -12, 4, 3);
    return;
  }

  // Tirado boca arriba en el piso con OJOS BROTADOS y estrellitas girando
  px(ctx, -10, -6, 7, 5, c.shortsColor, true);
  px(ctx, -13, -5, 4, 3, c.bootsColor);
  px(ctx, -3, -7, 8, 6, c.jerseyPrimary, true);
  px(ctx, -1, -5, 5, 2, c.jerseyAccent);
  // Cabeza tumbada
  px(ctx, 4, -9, 9, 8, c.skin, true);
  // Ojos brotados saltones (clásico NES!)
  ctx.fillStyle = '#111111';
  ctx.fillRect(6, -11, 7, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(7, -10, 5, 4);
  const eyeJitter = Math.floor(p.animTime * 16) % 2;
  ctx.fillStyle = '#111111';
  ctx.fillRect(8 + eyeJitter, -9, 1, 2);
  ctx.fillRect(10 + eyeJitter, -9, 1, 2);
  // Boca abierta mareada
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(8, -4, 3, 2);

  // Estrellitas girando sobre la cabeza
  const starAngle = p.animTime * 8;
  for (let i = 0; i < 3; i++) {
    const a = starAngle + (i * Math.PI * 2) / 3;
    const stX = Math.round(8 + Math.cos(a) * 6);
    const stY = Math.round(-15 + Math.sin(a) * 2.5);
    ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ffffff';
    ctx.fillRect(stX, stY, 2, 2);
  }
}

function drawHair(ctx: CanvasRenderingContext2D, c: PlayerCosmetics, headY: number): void {
  if (c.hairStyle === 'bald') {
    // Calvo brillante con destello blanco clásico!
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, headY + 1, 2, 1);
    ctx.fillRect(-1, headY, 2, 1);
    return;
  }

  ctx.fillStyle = c.hairColor;
  switch (c.hairStyle) {
    case 'spiky':
      ctx.fillRect(-6, headY - 2, 12, 3);
      ctx.fillRect(-7, headY - 3, 3, 2);
      ctx.fillRect(-2, headY - 4, 4, 2);
      ctx.fillRect(3, headY - 3, 3, 2);
      ctx.fillRect(-6, headY + 1, 3, 4);
      break;
    case 'afro':
      ctx.fillRect(-8, headY - 4, 15, 6);
      ctx.fillRect(-9, headY - 2, 4, 6);
      ctx.fillRect(-6, headY - 5, 11, 2);
      break;
    case 'mohawk':
      ctx.fillRect(-2, headY - 5, 5, 5);
      ctx.fillRect(-4, headY - 3, 8, 2);
      ctx.fillRect(-5, headY - 1, 10, 2);
      break;
    case 'ponytail':
      ctx.fillRect(-6, headY - 2, 12, 3);
      ctx.fillRect(-6, headY + 1, 3, 4);
      // Coleta larga saliendo atrás!
      ctx.fillRect(-9, headY + 1, 3, 3);
      ctx.fillRect(-11, headY + 3, 3, 4);
      break;
    case 'mullet':
      ctx.fillRect(-6, headY - 2, 12, 3);
      ctx.fillRect(-8, headY + 1, 4, 7);
      ctx.fillRect(-9, headY + 5, 3, 3);
      break;
    case 'buzz':
      // Rapado / fade corto muy limpio
      ctx.fillRect(-6, headY - 1, 12, 2);
      ctx.fillRect(-6, headY + 1, 2, 2);
      break;
    case 'receding':
      // Entradas pronunciadas / perdiendo el pelo (estilo Dayro Moreno!)
      ctx.fillRect(-6, headY - 1, 5, 2); // pelo atrás
      ctx.fillRect(-6, headY + 1, 3, 4); // patilla/lados
      ctx.fillRect(-1, headY - 1, 3, 1); // mechoncito central ligero
      // Brillo sutil en la frente amplia
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, headY, 2, 1);
      break;
    case 'dreads':
      // Rastas cayendo atrás y a los lados
      ctx.fillRect(-7, headY - 3, 13, 4);
      ctx.fillRect(-8, headY + 1, 2, 7);
      ctx.fillRect(-5, headY + 1, 2, 6);
      ctx.fillRect(-9, headY + 2, 2, 6);
      break;
    case 'quiff':
      // Copete alto moderno hacia adelante
      ctx.fillRect(-6, headY - 2, 11, 3);
      ctx.fillRect(-1, headY - 4, 7, 3);
      ctx.fillRect(3, headY - 5, 4, 2);
      ctx.fillRect(-6, headY + 1, 2, 3);
      break;
    case 'long':
      // Pelo largo suelto femenino cayendo hasta los hombros
      ctx.fillRect(-7, headY - 2, 14, 4);
      ctx.fillRect(-8, headY + 1, 4, 11);
      ctx.fillRect(-5, headY + 6, 3, 6);
      break;
    case 'bun':
      // Moño / chongo deportivo alto
      ctx.fillRect(-6, headY - 2, 12, 3);
      ctx.fillRect(-5, headY - 6, 6, 4);
      ctx.fillRect(-4, headY - 7, 4, 2);
      ctx.fillRect(-6, headY + 1, 3, 4);
      break;
    case 'pigtails':
      // Dos colitas divertidas a los lados
      ctx.fillRect(-6, headY - 2, 12, 3);
      ctx.fillRect(-10, headY, 4, 7);
      ctx.fillRect(-11, headY + 5, 3, 4);
      ctx.fillRect(4, headY - 1, 3, 3);
      break;
    case 'braids':
      // Trenzas largas detalladas
      ctx.fillRect(-7, headY - 2, 13, 4);
      ctx.fillRect(-8, headY + 2, 2, 10);
      ctx.fillRect(-5, headY + 2, 2, 9);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-8, headY + 10, 2, 1);
      ctx.fillRect(-5, headY + 9, 2, 1);
      break;
    case 'sidepart':
    default:
      ctx.fillRect(-6, headY - 2, 12, 3);
      ctx.fillRect(-6, headY + 1, 3, 4);
      // Raya al lado
      ctx.fillStyle = c.skin;
      ctx.fillRect(-2, headY - 2, 1, 2);
      break;
  }
}

function drawBeard(ctx: CanvasRenderingContext2D, c: PlayerCosmetics, headY: number): void {
  if (c.beard === 'none') return;
  ctx.fillStyle = c.hairColor;
  if (c.beard === 'full') {
    // Barba tupida cubriendo mandíbula y mentón (brutal en calvos!)
    ctx.fillRect(-4, headY + 6, 10, 4);
    ctx.fillRect(-1, headY + 9, 7, 2);
    ctx.fillRect(0, headY + 6, 6, 1); // bigote
  } else if (c.beard === 'goatee') {
    // Candado / chivera alrededor de la boca (estilo Dayro Moreno!)
    ctx.fillRect(1, headY + 6, 5, 1); // bigote
    ctx.fillRect(1, headY + 8, 5, 2); // mentón
    ctx.fillRect(1, headY + 7, 1, 2);
    ctx.fillRect(5, headY + 7, 1, 2);
  } else if (c.beard === 'stubble') {
    // Barba de 3 días sutil
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-2, headY + 7, 8, 3);
    ctx.globalAlpha = 1;
  }
}

function drawAccessory(ctx: CanvasRenderingContext2D, c: PlayerCosmetics, headY: number): void {
  if (c.accessory === 'headband') {
    ctx.fillStyle = c.accessoryColor;
    ctx.fillRect(-6, headY + 1, 12, 2);
    // Colitas de la banda ondeando atrás
    ctx.fillRect(-9, headY + 1, 3, 1);
    ctx.fillRect(-10, headY + 2, 3, 1);
  } else if (c.accessory === 'cap') {
    ctx.fillStyle = c.accessoryColor;
    ctx.fillRect(-6, headY - 2, 12, 3);
    ctx.fillRect(4, headY, 5, 2);
  } else if (c.accessory === 'shades') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-1, headY + 3, 7, 3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, headY + 4, 2, 1);
    ctx.fillRect(4, headY + 4, 2, 1);
  } else if (c.accessory === 'crown') {
    // Corona Real VIP dorada!
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-5, headY - 7, 10, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-4, headY - 4, 8, 3);
    ctx.fillRect(-4, headY - 6, 2, 2);
    ctx.fillRect(-1, headY - 7, 2, 3);
    ctx.fillRect(2, headY - 6, 2, 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-1, headY - 3, 2, 1);
  } else if (c.accessory === 'bow') {
    // Moño / lazo deportivo arriba de la cabeza
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-6, headY - 5, 11, 4);
    ctx.fillStyle = c.accessoryColor || '#f472b6';
    ctx.fillRect(-5, headY - 4, 4, 2);
    ctx.fillRect(0, headY - 4, 4, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, headY - 4, 1, 2);
  }
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  outline = false
): void {
  if (outline) {
    ctx.fillStyle = '#111111';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  }
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/**
 * Skin 2D HD comprable en la Tienda (con textura suave, sombreado, brazos animados y aura legendaria).
 */
function drawHdStandingPose(
  ctx: CanvasRenderingContext2D,
  p: RenderablePlayer,
  legendaryAura: boolean
): void {
  const c = p.cosmetics;
  // Mismo tamaño exacto que el muñeco pixel 8-bit (0.94x compensa el trazo 2D HD)
  ctx.save();
  ctx.scale(0.94, 0.94);
  const stride = p.state === 'run' ? Math.sin(p.animTime * 11) * 3 : 0;
  const armSwing = p.state === 'run' ? Math.sin(p.animTime * 11) * 2.4 : 0;
  const bounce = p.state === 'run' ? Math.abs(Math.sin(p.animTime * 11)) * 1.4 : 0;

  // Aura dorada brillante para Skin 2D HD Legendario
  if (legendaryAura) {
    const grad = ctx.createRadialGradient(0, -14, 3, 0, -14, 18);
    grad.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
    grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -14, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Piernas y guayos
  hdRect(ctx, -4 - stride, -6, 3.5, 4.5, 1.4, c.socksColor, '#0f172a', 0.9);
  hdRect(ctx, -4.5 - stride, -3, 5, 3, 1.4, c.bootsColor, '#0f172a', 0.9);
  hdRect(ctx, 1 + stride, -6, 3.5, 4.5, 1.4, c.socksColor, '#0f172a', 0.9);
  hdRect(ctx, 1 + stride, -3, 5, 3, 1.4, c.bootsColor, '#0f172a', 0.9);

  const isGrabbing = p.state === 'shoulder' || p.state === 'grabHold';

  // Brazo trasero (solo cuando NO está agarrando con ambos brazos hacia adelante!)
  if (!isGrabbing) {
    hdRect(ctx, -9 - armSwing * 0.6, -16.8 - bounce, 3.5, 3.8, 1.4, c.jerseyPrimary, '#0f172a', 1);
    hdRect(ctx, -9.2 - armSwing, -13.6 - bounce, 3.2, 4, 1.4, c.skin, '#0f172a', 1);
  } else {
    // Brazo trasero extendido al frente agarrando (detrás del torso)
    hdRect(ctx, 4.5, -17.2 - bounce, 3.8, 3.2, 1.2, c.jerseyPrimary, '#0f172a', 0.95);
    hdRect(ctx, 7.6, -17.0 - bounce, 4.6, 2.8, 1.2, c.skin, '#0f172a', 0.95);
  }

  // Pantaloneta
  hdRect(ctx, -5.5, -11 - bounce, 11, 6, 2, c.shortsColor, '#0f172a', 1.1);

  // Camiseta con brillo textil
  const jGrad = ctx.createLinearGradient(-6, -18 - bounce, 6, -10 - bounce);
  jGrad.addColorStop(0, '#ffffff');
  jGrad.addColorStop(0.28, c.jerseyPrimary);
  jGrad.addColorStop(1, c.jerseyPrimary);
  hdRect(ctx, -6.5, -17.5 - bounce, 13, 8, 3, jGrad, '#0f172a', 1.2);
  ctx.fillStyle = c.jerseyAccent;
  ctx.fillRect(-5.5, -14 - bounce, 11, 2.2);

  // Brazo delantero (o extendido en agarrón)
  if (isGrabbing) {
    hdRect(ctx, 4.2, -13.8 - bounce, 3.8, 3.2, 1.2, c.jerseyPrimary, '#0f172a', 0.95);
    hdRect(ctx, 7.4, -13.6 - bounce, 4.8, 2.9, 1.2, c.skin, '#0f172a', 0.95);
  } else {
    hdRect(ctx, 5.5 + armSwing * 0.6, -16.8 - bounce, 3.5, 3.8, 1.4, c.jerseyPrimary, '#0f172a', 1);
    hdRect(ctx, 6 + armSwing, -13.6 - bounce, 3.2, 4, 1.4, c.skin, '#0f172a', 1);
  }

  // Cabeza Chibi-Anime 2D HD expresiva con contorno de tinta negra y cejas intensas
  const headY = -22.6 - bounce;
  const skinGrad = ctx.createRadialGradient(2, headY - 2, 1, 0, headY, 8.2);
  skinGrad.addColorStop(0, '#fff7ed');
  skinGrad.addColorStop(0.38, c.skin);
  skinGrad.addColorStop(1, c.skin);
  ctx.fillStyle = skinGrad;
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.arc(0, headY, 6.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ojos Chibi-Anime grandes con brillo + cejas determinadas inclinadas!
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.ellipse(1.5, headY - 0.3, 2.0, 2.4, 0, 0, Math.PI * 2);
  ctx.ellipse(4.8, headY - 0.3, 1.55, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.arc(2.1, headY - 0.1, 1.15, 0, Math.PI * 2);
  ctx.arc(5.1, headY - 0.1, 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(1.5, headY - 1.3, 0.85, 0.85);
  ctx.fillRect(4.7, headY - 1.2, 0.7, 0.7);
  // Cejas anime determinadas
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-0.3, headY - 3.0);
  ctx.lineTo(3.1, headY - 2.2);
  ctx.moveTo(3.7, headY - 2.2);
  ctx.lineTo(6.1, headY - 2.9);
  ctx.stroke();

  // Barba
  if (c.beard !== 'none') {
    ctx.fillStyle = c.hairColor;
    if (c.beard === 'full') {
      ctx.beginPath();
      ctx.arc(0.5, headY + 1.4, 5.4, 0.15 * Math.PI, 0.9 * Math.PI);
      ctx.fill();
    } else if (c.beard === 'goatee') {
      hdRect(ctx, 0.6, headY + 2.4, 4.2, 3.2, 1.2, c.hairColor, '#0f172a', 0.5);
    } else if (c.beard === 'stubble') {
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(0.5, headY + 1.6, 5.2, 0.2 * Math.PI, 0.85 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  ctx.fillStyle = '#451a03';
  ctx.fillRect(1.8, headY + 2.8, 2.6, 1);

  // Peinado 2D HD (incluye peinados femeninos!)
  if (c.hairStyle === 'bald') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-1.5, headY - 3.6, 2.2, 1.0, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.hairStyle === 'receding') {
    ctx.fillStyle = c.hairColor;
    ctx.beginPath();
    ctx.arc(-2.4, headY - 2.2, 4.5, Math.PI * 0.75, Math.PI * 1.72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(1.2, headY - 4.5, 2.2, 1.1);
  } else {
    ctx.fillStyle = c.hairColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    // Pelo largo / trenzas / colitas cayendo atrás
    if (c.hairStyle === 'long' || c.hairStyle === 'braids') {
      hdRect(ctx, -7.8, headY - 1, 5.2, 12.5, 2, c.hairColor, '#0f172a', 0.9);
    } else if (c.hairStyle === 'ponytail' || c.hairStyle === 'pigtails') {
      hdRect(ctx, -10.5, headY - 2, 5.0, 8.5, 2.2, c.hairColor, '#0f172a', 0.9);
    } else if (c.hairStyle === 'bun') {
      ctx.beginPath();
      ctx.arc(-2.2, headY - 8.2, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(-0.3, headY - 1.4, c.hairStyle === 'afro' ? 7.6 : 6.4, Math.PI * 0.92, Math.PI * 2.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (c.hairStyle === 'spiky' || c.hairStyle === 'mohawk') {
      ctx.beginPath();
      ctx.moveTo(-4, headY - 6.2);
      ctx.lineTo(-1, headY - 9.8);
      ctx.lineTo(1.5, headY - 6.5);
      ctx.lineTo(4.2, headY - 8.6);
      ctx.lineTo(5.2, headY - 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Accesorio 2D HD
  if (c.accessory === 'headband') {
    hdRect(ctx, -6.2, headY - 3.6, 12.4, 2.3, 1, c.accessoryColor, '#0f172a', 0.8);
    const wave = Math.sin(p.animTime * 14) * 1.5;
    ctx.strokeStyle = c.accessoryColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, headY - 2.5);
    ctx.quadraticCurveTo(-9, headY - 3 + wave, -12, headY - 1.5 + wave);
    ctx.stroke();
  } else if (c.accessory === 'cap') {
    hdRect(ctx, -6.2, headY - 6.4, 12.4, 3.6, 1.6, c.accessoryColor, '#0f172a', 0.9);
    hdRect(ctx, 2, headY - 4.2, 6.8, 2.0, 1, c.accessoryColor, '#0f172a', 0.8);
  } else if (c.accessory === 'shades') {
    hdRect(ctx, -0.5, headY - 2.2, 6.8, 3.2, 1, '#0f172a', '#0f172a', 0.5);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0.6, headY - 1.4, 2.1, 1.3);
    ctx.fillRect(3.6, headY - 1.4, 2.1, 1.3);
  } else if (c.accessory === 'crown') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-4.5, headY - 6.2);
    ctx.lineTo(-4.5, headY - 10.5);
    ctx.lineTo(-1.8, headY - 8.2);
    ctx.lineTo(0, headY - 11.2);
    ctx.lineTo(1.8, headY - 8.2);
    ctx.lineTo(4.5, headY - 10.5);
    ctx.lineTo(4.5, headY - 6.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (c.accessory === 'bow') {
    const col = c.accessoryColor || '#f472b6';
    hdRect(ctx, -5.5, headY - 8.8, 4.5, 3, 1.2, col, '#0f172a', 0.8);
    hdRect(ctx, 0.5, headY - 8.8, 4.5, 3, 1.2, col, '#0f172a', 0.8);
    hdRect(ctx, -1.5, headY - 8.4, 2.5, 2.2, 1, '#ffffff', '#0f172a', 0.6);
  }

  ctx.restore();
}

function drawHdSlidePose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  ctx.save();
  ctx.scale(0.94, 0.94);

  // Chispas / polvo de barrida
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.arc(-11, -3, 2.2, 0, Math.PI * 2);
  ctx.arc(-14, -5.5, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Pierna estirada al frente + guayo
  hdRect(ctx, 2, -5.8, 7.5, 3.2, 1.3, c.socksColor, '#090d16', 1.1);
  hdRect(ctx, 8.5, -6.2, 5.2, 3.8, 1.5, c.bootsColor, '#090d16', 1.15);

  // Pierna doblada atrás
  hdRect(ctx, -6, -4.5, 4.5, 3.0, 1.2, c.bootsColor, '#090d16', 1.0);

  // Pantaloneta + camiseta inclinada hacia atrás
  hdRect(ctx, -5, -8.5, 8.5, 5.5, 2, c.shortsColor, '#090d16', 1.2);
  hdRect(ctx, -10.5, -13.2, 9.5, 7.2, 2.6, c.jerseyPrimary, '#090d16', 1.25);
  ctx.fillStyle = c.jerseyAccent;
  ctx.fillRect(-9.2, -10.5, 7.2, 2.1);

  // Brazo apoyado atrás
  hdRect(ctx, -13, -8.8, 4.8, 3.0, 1.2, c.skin, '#090d16', 1.05);

  // Cabeza Chibi-Anime inclinada con mirada intensa!
  const hx = -6.5;
  const hy = -18.2;
  ctx.fillStyle = c.skin;
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(hx, hy, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pelo
  if (c.hairStyle !== 'bald') {
    ctx.fillStyle = c.hairColor;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(hx - 0.5, hy - 1.2, 6.3, Math.PI * 0.9, Math.PI * 2.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Ojos determinados mirando hacia adelante
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(hx + 2.2, hy - 0.2, 1.8, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.arc(hx + 2.8, hy - 0.1, 1.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(hx + 0.4, hy - 2.8);
  ctx.lineTo(hx + 4.0, hy - 2.0);
  ctx.stroke();

  ctx.restore();
}

function drawHdHurtPose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  const shake = Math.sin(p.animTime * 48) * 1.4;
  ctx.save();
  ctx.scale(0.94, 0.94);
  ctx.translate(shake, 0);

  // Piernas
  hdRect(ctx, -4.5, -6, 3.6, 4.5, 1.3, c.socksColor, '#090d16', 1.0);
  hdRect(ctx, -5, -3, 5, 3, 1.3, c.bootsColor, '#090d16', 1.0);
  hdRect(ctx, 1, -6, 3.6, 4.5, 1.3, c.socksColor, '#090d16', 1.0);
  hdRect(ctx, 1, -3, 5, 3, 1.3, c.bootsColor, '#090d16', 1.0);

  // Brazos abiertos por el impacto
  hdRect(ctx, -10.5, -18, 4.2, 3.4, 1.3, c.skin, '#090d16', 1.1);
  hdRect(ctx, 6.2, -18, 4.2, 3.4, 1.3, c.skin, '#090d16', 1.1);

  // Pantaloneta + camiseta
  hdRect(ctx, -5.5, -11, 11, 6, 2, c.shortsColor, '#090d16', 1.15);
  hdRect(ctx, -6.5, -17.5, 13, 8, 3, c.jerseyPrimary, '#090d16', 1.25);
  ctx.fillStyle = c.jerseyAccent;
  ctx.fillRect(-5.5, -14, 11, 2.2);

  // Cabeza Chibi-Anime aturdida con ojos > < y boca abierta!
  const headY = -22.5;
  ctx.fillStyle = c.skin;
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, headY, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (c.hairStyle !== 'bald') {
    ctx.fillStyle = c.hairColor;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(-0.3, headY - 1.4, 6.6, Math.PI * 0.92, Math.PI * 2.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Ojos de dolor (> <)
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0.2, headY - 1.8);
  ctx.lineTo(2.4, headY - 0.5);
  ctx.lineTo(0.2, headY + 0.8);
  ctx.moveTo(5.6, headY - 1.8);
  ctx.lineTo(3.6, headY - 0.5);
  ctx.lineTo(5.6, headY + 0.8);
  ctx.stroke();

  // Boca de susto
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.ellipse(2.8, headY + 2.6, 2.0, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHdKoPose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  const airborne = p.z > 2;
  const flail = airborne ? Math.sin(p.animTime * 20) * 3.2 : 0;
  const handCol = p.isKeeper ? '#f8fafc' : c.skin;

  ctx.save();
  ctx.rotate(airborne ? -0.34 : 0);

  // Pierna trasera (media + guayo)
  ctx.save();
  ctx.translate(-11, -6.5);
  ctx.rotate(airborne ? -0.35 + flail * 0.14 : -0.18);
  hdRect(ctx, -6, -1.6, 5.5, 3.2, 1.3, c.socksColor, '#0f172a', 0.9);
  hdRect(ctx, -9.2, -2.0, 4.4, 3.8, 1.4, c.bootsColor, '#0f172a', 0.95);
  ctx.restore();

  // Brazo trasero (manga + antebrazo + mano/guante)
  ctx.save();
  ctx.translate(1.5, -8.5);
  ctx.rotate(airborne ? -1.15 - flail * 0.15 : -0.65);
  hdRect(ctx, -1.6, -4.6, 3.4, 4.2, 1.3, c.jerseyPrimary, '#0f172a', 0.95);
  hdRect(ctx, -1.5, -8.4, 3.0, 4.4, 1.3, c.skin, '#0f172a', 0.9);
  ctx.fillStyle = handCol;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(0, -9.2, p.isKeeper ? 2.4 : 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Pantaloneta
  hdRect(ctx, -12.5, -8.5, 7.2, 6.8, 2.2, c.shortsColor, '#0f172a', 1.1);

  // Pierna delantera (media + guayo)
  ctx.save();
  ctx.translate(-10.5, -3.2);
  ctx.rotate(airborne ? 0.35 - flail * 0.14 : 0.15);
  hdRect(ctx, -6, -1.6, 5.5, 3.2, 1.3, c.socksColor, '#0f172a', 0.9);
  hdRect(ctx, -9.2, -2.0, 4.4, 3.8, 1.4, c.bootsColor, '#0f172a', 0.95);
  ctx.restore();

  // Torso / Camiseta 2D HD + franja deportiva
  const jKoGrad = ctx.createLinearGradient(-6, -10, 5, -1);
  jKoGrad.addColorStop(0, '#ffffff');
  jKoGrad.addColorStop(0.28, c.jerseyPrimary);
  jKoGrad.addColorStop(1, c.jerseyPrimary);
  hdRect(ctx, -6.5, -9.2, 11.5, 7.6, 2.8, jKoGrad, '#0f172a', 1.2);
  ctx.fillStyle = c.jerseyAccent;
  ctx.fillRect(-2.2, -8.4, 2.5, 6.0);

  // Brazo delantero (manga + antebrazo + mano/guante)
  ctx.save();
  ctx.translate(1.2, -2.2);
  ctx.rotate(airborne ? 0.95 + flail * 0.15 : 0.42);
  hdRect(ctx, -1.6, 0, 3.4, 4.0, 1.3, c.jerseyPrimary, '#0f172a', 0.95);
  hdRect(ctx, -1.5, 3.4, 3.0, 4.2, 1.3, c.skin, '#0f172a', 0.9);
  ctx.fillStyle = handCol;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(0, 8.2, p.isKeeper ? 2.4 : 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Cabeza con sombreado facial suave
  const skinKoGrad = ctx.createRadialGradient(11, -9, 1, 9.5, -7, 7);
  skinKoGrad.addColorStop(0, '#fff7ed');
  skinKoGrad.addColorStop(0.35, c.skin);
  skinKoGrad.addColorStop(1, c.skin);
  ctx.fillStyle = skinKoGrad;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(9.5, -7, 6.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pelo 2D HD
  if (c.hairStyle !== 'bald') {
    ctx.fillStyle = c.hairColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.arc(10.8, -7.2, 6.1, -0.55 * Math.PI, 0.48 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Ojos brotados gigantes + espiral mareada estilo Chibi-Anime KO!
  const jitter = Math.sin(p.animTime * 42) * 0.45;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.arc(8.2, -10.8, 3.2, 0, Math.PI * 2);
  ctx.arc(12.2, -10.2, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (airborne) {
    // Ojos saltones de susto volando!
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(8.5 + jitter, -10.8, 1.15, 0, Math.PI * 2);
    ctx.arc(12.4 + jitter, -10.2, 1.05, 0, Math.PI * 2);
    ctx.fill();
    // Gotitas de sudor cómicas volando
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(5.5, -15.5, 1.2, 0, Math.PI * 2);
    ctx.arc(14.8, -14.8, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Espirales mareadas estilo anime cuando cae al césped!
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 0.85;
    for (const [ex, ey] of [
      [8.2, -10.8],
      [12.2, -10.2],
    ]) {
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 3.2; a += 0.5) {
        const rr = a * 0.22;
        const pxS = ex + Math.cos(a + p.animTime * 8) * rr;
        const pyS = ey + Math.sin(a + p.animTime * 8) * rr;
        if (a === 0) ctx.moveTo(pxS, pyS);
        else ctx.lineTo(pxS, pyS);
      }
      ctx.stroke();
    }
  }

  // Boca abierta gritando
  ctx.fillStyle = '#991b1b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(7.8, -4.6, 2.4, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Estrellitas doradas girando alrededor de la cabeza cuando cae KO
  if (!airborne) {
    const starA = p.animTime * 8;
    for (let i = 0; i < 3; i++) {
      const a = starA + (i * Math.PI * 2) / 3;
      const stx = 9.5 + Math.cos(a) * 7.5;
      const sty = -16.2 + Math.sin(a) * 2.6;
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ffffff';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(stx, sty, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

function hdRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient,
  stroke: string,
  lineWidth: number
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

/** Cargas de Batidora (+1, +2, +3 MAX) en el piso: anillo + 1, 2 o 3 BOLAS ELECTRIFICADAS de distinto color (Amarillo, Azul Claro y Morado Oscuro)! */
function drawPlayerOverdriveBack(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  _drawY: number,
  level: number
): void {
  const now = performance.now() / 1000;
  const tick = Math.floor(now * 20);
  const pulse = 0.8 + Math.sin(now * (level >= 3 ? 14 : 9)) * 0.2;

  ctx.save();

  // 1. Área luminosa en el césped bajo los pies (1=Amarillo, 2=Azul Claro, 3=Morado Oscuro)
  const ringRx = 12.5 + level * 2.2;
  const ringRy = 5.0 + level * 0.9;
  const groundGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, ringRx + 4);
  if (level >= 3) {
    groundGrad.addColorStop(0, 'rgba(107, 33, 168, 0.62)');
    groundGrad.addColorStop(0.55, 'rgba(168, 85, 247, 0.34)');
    groundGrad.addColorStop(1, 'rgba(88, 28, 135, 0)');
  } else if (level === 2) {
    groundGrad.addColorStop(0, 'rgba(56, 189, 248, 0.52)');
    groundGrad.addColorStop(0.6, 'rgba(125, 211, 252, 0.24)');
    groundGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  } else {
    groundGrad.addColorStop(0, 'rgba(253, 224, 71, 0.48)');
    groundGrad.addColorStop(0.6, 'rgba(250, 204, 21, 0.2)');
    groundGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  }
  ctx.fillStyle = groundGrad;
  ctx.beginPath();
  ctx.ellipse(sx, sy, ringRx + 4, ringRy + 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Borde animado del anillo del suelo
  ctx.strokeStyle =
    level >= 3
      ? `rgba(147, 51, 234, ${pulse})`
      : level === 2
        ? `rgba(56, 189, 248, ${pulse})`
        : `rgba(253, 224, 71, ${pulse})`;
  ctx.lineWidth = level >= 3 ? 2.1 : 1.7;
  ctx.beginPath();
  ctx.ellipse(sx, sy, ringRx, ringRy, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (level >= 2) {
    ctx.strokeStyle = level >= 3 ? 'rgba(192, 132, 252, 0.9)' : 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    ctx.lineDashOffset = -now * 28;
    ctx.beginPath();
    ctx.ellipse(sx, sy, ringRx + 2.5, ringRy + 1.1, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 2. BOLAS ELECTRIFICADAS orbitando a ras del piso — cada una de diferente color:
  //    Carga 1: Amarillo (#facc15) | Carga 2: Azul Claro (#38bdf8) | Carga 3 MAX: Morado Oscuro (#581c87)
  const orbPalette = [
    { core: '#fef9c3', mid: '#facc15', glow: 'rgba(250, 204, 21, 0.72)', spark: '#fde047', rim: '#ca8a04' },
    { core: '#e0f2fe', mid: '#38bdf8', glow: 'rgba(56, 189, 248, 0.76)', spark: '#7dd3fc', rim: '#0284c7' },
    { core: '#e9d5ff', mid: '#581c87', glow: 'rgba(107, 33, 168, 0.85)', spark: '#c084fc', rim: '#3b0764' },
  ];

  const orbCount = Math.min(3, level);
  for (let i = 0; i < orbCount; i++) {
    const pal = orbPalette[i];
    const a = now * (3.1 + level * 0.55) + (i * Math.PI * 2) / orbCount;
    const ox = sx + Math.cos(a) * (ringRx + 1.8);
    const oy = sy + Math.sin(a) * (ringRy + 1.0);
    const orbR = 3.1;

    // Halo eléctrico alrededor de la esfera
    const oGlow = ctx.createRadialGradient(ox, oy, 0.5, ox, oy, orbR * 2.2);
    oGlow.addColorStop(0, pal.glow);
    oGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = oGlow;
    ctx.beginPath();
    ctx.arc(ox, oy, orbR * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Esfera de energía con degradado 3D
    const sph = ctx.createRadialGradient(ox - 0.8, oy - 0.8, 0.4, ox, oy, orbR);
    sph.addColorStop(0, pal.core);
    sph.addColorStop(0.55, pal.mid);
    sph.addColorStop(1, pal.rim);
    ctx.fillStyle = sph;
    ctx.beginPath();
    ctx.arc(ox, oy, orbR, 0, Math.PI * 2);
    ctx.fill();

    // Pequeñas chispas eléctricas finas + punticos brillantes saltando alrededor de cada bola!
    for (let s = 0; s < 4; s++) {
      const sparkOn = (tick + i * 2 + s) % 3 !== 0;
      if (!sparkOn) continue;
      const sa = (tick * 1.7 + i * 2.3 + s * 1.57) % (Math.PI * 2);
      const x1 = ox + Math.cos(sa) * (orbR - 0.2);
      const y1 = oy + Math.sin(sa) * (orbR - 0.2);
      const xm = ox + Math.cos(sa + 0.28) * (orbR + 1.5);
      const ym = oy + Math.sin(sa + 0.28) * (orbR + 1.5);
      const x2 = ox + Math.cos(sa - 0.12) * (orbR + 2.5);
      const y2 = oy + Math.sin(sa - 0.12) * (orbR + 2.5);

      ctx.strokeStyle = pal.spark;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(xm, ym);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.45;
      ctx.stroke();

      // Puntico de chispa desprendiéndose de la bola
      const dotX = ox + Math.cos(sa + 0.45) * (orbR + 2.9);
      const dotY = oy + Math.sin(sa + 0.45) * (orbR + 2.9);
      ctx.fillStyle = s % 2 === 0 ? '#ffffff' : pal.spark;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/** Sin efectos sobre el cuerpo para cargas de Batidora (el Ki eléctrico en el cuerpo es exclusivo del Skin Épico/Legendario) */
function drawPlayerOverdriveFront(
  _ctx: CanvasRenderingContext2D,
  _sx: number,
  _drawY: number,
  _level: number
): void {
  // Intencionalmente vacío: las cargas de Batidora viven solo en el piso bajo los pies!
}
