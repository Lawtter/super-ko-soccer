import type { RenderablePlayer } from './LayeredPlayer';

let rawImage: HTMLImageElement | null = null;
let rawLoaded = false;
let normalHeadCanvas: HTMLCanvasElement | null = null;
let koHeadCanvas: HTMLCanvasElement | null = null;

/**
 * Extrae y recorta limpiamente la CABEZA ILUSTRADA Chibi-Anime (normal y KO con ojos en espiral)
 * eliminando el fondo magenta (#FF00FF) y cualquier píxel rojo de la camiseta debajo del mentón.
 */
function extractHeadSprite(
  srcData: ImageData,
  srcW: number,
  x0: number,
  y0: number,
  w: number,
  h: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const out = ctx.createImageData(w, h);
  const src = srcData.data;
  const dst = out.data;

  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const si = ((y0 + py) * srcW + (x0 + px)) * 4;
      const di = (py * w + px) * 4;
      const r = src[si];
      const g = src[si + 1];
      const b = src[si + 2];

      // 1) Eliminar fondo magenta (#FF00FF) con limpieza suave de borde
      const magentaExcess = (r + b) * 0.5 - g;
      if (r > 150 && b > 150 && g < 135 && magentaExcess > 76) {
        dst[di + 3] = 0;
        continue;
      }

      // 2) Eliminar píxeles rojos de la camiseta en la zona inferior del recorte (debajo del mentón)
      const isLowerZone = py > h * 0.72;
      const isRedJersey = r > 138 && r - g > 58 && r - b > 58 && g < 120 && b < 110;
      if (isLowerZone && isRedJersey) {
        dst[di + 3] = 0;
        continue;
      }

      if (r > 95 && b > 95 && g < 100 && magentaExcess > 46) {
        const fade = Math.max(0, Math.min(1, (76 - magentaExcess) / 30));
        dst[di] = Math.round(r * 0.25);
        dst[di + 1] = Math.round(g * 0.25);
        dst[di + 2] = Math.round(b * 0.25);
        dst[di + 3] = Math.round(fade * 255);
        continue;
      }

      dst[di] = r;
      dst[di + 1] = g;
      dst[di + 2] = b;
      dst[di + 3] = 255;
    }
  }

  ctx.putImageData(out, 0, 0);
  return canvas;
}

function ensureHeadsLoaded(): boolean {
  if (rawLoaded && normalHeadCanvas && koHeadCanvas) return true;
  if (!rawImage && typeof Image !== 'undefined') {
    rawImage = new Image();
    rawImage.onload = () => {
      if (!rawImage) return;
      const targetW = 720;
      const targetH = Math.round((rawImage.naturalHeight / Math.max(1, rawImage.naturalWidth)) * targetW);
      const off = document.createElement('canvas');
      off.width = targetW;
      off.height = targetH;
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) return;
      octx.imageSmoothingEnabled = true;
      octx.drawImage(rawImage, 0, 0, targetW, targetH);
      const imgData = octx.getImageData(0, 0, targetW, targetH);

      const cellW = Math.floor(targetW / 3);
      const cellH = Math.floor(targetH / 2);

      // Cabeza normal (Row 1, Col 2 -> mirada determinada anime!)
      normalHeadCanvas = extractHeadSprite(
        imgData,
        targetW,
        cellW + Math.round(cellW * 0.34),
        Math.round(cellH * 0.04),
        Math.round(cellW * 0.48),
        Math.round(cellH * 0.48)
      );

      // Cabeza KO (Row 2, Col 3 -> ojos en espiral + boca gritando + gotitas de sudor!)
      koHeadCanvas = extractHeadSprite(
        imgData,
        targetW,
        cellW * 2 + Math.round(cellW * 0.16),
        cellH + Math.round(cellH * 0.12),
        Math.round(cellW * 0.56),
        Math.round(cellH * 0.52)
      );

      rawLoaded = true;
    };
    rawImage.src = './assets/player_chibi_sheet.jpg';
  }
  return false;
}

/** Dibuja un segmento redondeado cel-shaded con contorno de tinta negra grueso (estilo Chibi-Anime!) */
function drawInkLimb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  lineWidth = 1.25
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

/** Dibuja una pierna articulada completa a 60 FPS (muslo/pantaloneta -> rodilla doblada -> media -> guayo!) */
function drawArticulatedLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  hipAngle: number,
  kneeBend: number,
  shortsCol: string,
  skinCol: string,
  socksCol: string,
  bootsCol: string
): void {
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(hipAngle);

  // Muslo / manga de pantaloneta
  drawInkLimb(ctx, -2.3, -0.5, 4.6, 5.2, 1.8, shortsCol, 1.2);
  // Rodilla (piel)
  drawInkLimb(ctx, -1.7, 3.8, 3.4, 2.5, 1.2, skinCol, 1.0);

  // Pantorrilla + media + guayo articulados en la rodilla!
  ctx.translate(0, 5.2);
  ctx.rotate(kneeBend);
  drawInkLimb(ctx, -1.7, -0.4, 3.4, 4.4, 1.2, socksCol, 1.1);
  // Guayo con taco mirando al frente (+X)
  drawInkLimb(ctx, -1.8, 3.2, 5.6, 2.9, 1.3, bootsCol, 1.2);
  ctx.restore();
}

/** Dibuja un brazo articulado completo a 60 FPS (manga -> antebrazo -> puño o guante de arquero!) */
function drawArticulatedArm(
  ctx: CanvasRenderingContext2D,
  shoulderX: number,
  shoulderY: number,
  shoulderAngle: number,
  elbowBend: number,
  jerseyCol: string,
  skinCol: string,
  isKeeper: boolean
): void {
  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  ctx.rotate(shoulderAngle);

  // Manga de camiseta
  drawInkLimb(ctx, -1.9, -0.5, 3.8, 4.2, 1.5, jerseyCol, 1.15);

  // Antebrazo + mano/guante articulados en el codo!
  ctx.translate(0, 3.4);
  ctx.rotate(elbowBend);
  drawInkLimb(ctx, -1.5, -0.3, 3.0, 4.0, 1.2, skinCol, 1.05);

  // Puño o guante blanco de arquero
  ctx.beginPath();
  ctx.arc(0.3, 4.1, isKeeper ? 2.3 : 1.75, 0, Math.PI * 2);
  ctx.fillStyle = isKeeper ? '#f8fafc' : skinCol;
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();
}

/**
 * Renderizador HÍBRIDO 60 FPS:
 * - Cuerpo y extremidades articuladas con cinemática fluida a 60 FPS (carrera completa, patada, barrida, volada y KO).
 * - Cabeza REAL ILUSTRADA Chibi-Anime (con ojos anime determinados o espirales KO) sincronizada sobre el cuello!
 */
export function drawChibiSprite(ctx: CanvasRenderingContext2D, p: RenderablePlayer): boolean {
  if (!ensureHeadsLoaded() || !normalHeadCanvas || !koHeadCanvas) return false;

  const c = p.cosmetics;
  const t = p.animTime;
  const isKo = p.state === 'ko' || p.state === 'thrown';
  const isSlide = p.state === 'slide';
  const isDive = p.state === 'dive';
  const isKick =
    p.state === 'kick' || p.state === 'volley' || p.state === 'bicycle' || p.state === 'header';
  const isHurricane = p.state === 'hurricane';
  const isGrab = p.state === 'shoulder' || p.state === 'grabHold';
  const isRun = p.state === 'run';
  const isJump = p.state === 'jump' || p.z > 2;

  // Aura dorada VIP para Skin Legendario
  if (c.skinStyle === 'hd_legend' && !isKo) {
    const grad = ctx.createRadialGradient(0, -15, 3, 0, -15, 19);
    grad.addColorStop(0, 'rgba(250, 204, 21, 0.44)');
    grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -15, 19, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- PARÁMETROS CINEMÁTICOS FLUIDOS A 60 FPS ---
  const cycle = t * 13.5; // frecuencia natural de zancada
  let bodyTilt = 0;
  let bodyBobY = 0;
  let legBackHip = 0;
  let legBackKnee = 0;
  let legFrontHip = 0;
  let legFrontKnee = 0;
  let armBackAng = 0;
  let armBackElbow = -0.35;
  let armFrontAng = 0;
  let armFrontElbow = -0.35;

  if (isKo) {
    const airborne = p.z > 2;
    const flail = Math.sin(t * 20);
    bodyTilt = airborne ? -1.15 + Math.sin(t * 10) * 0.2 : -1.48;
    bodyBobY = airborne ? -3 : 6;
    legBackHip = airborne ? -0.45 + flail * 0.55 : -0.2;
    legBackKnee = airborne ? 0.5 + flail * 0.35 : 0.25;
    legFrontHip = airborne ? 0.45 - flail * 0.55 : 0.15;
    legFrontKnee = airborne ? 0.4 - flail * 0.35 : 0.15;
    armBackAng = airborne ? -2.2 + flail * 0.5 : -1.8;
    armBackElbow = -0.3;
    armFrontAng = airborne ? -1.6 - flail * 0.5 : -0.8;
    armFrontElbow = -0.3;
  } else if (isSlide) {
    bodyTilt = -0.78;
    bodyBobY = 5.5;
    legFrontHip = -1.25; // pierna estirada al frente!
    legFrontKnee = 0.08;
    legBackHip = 0.4;
    legBackKnee = 1.25; // pierna trasera doblada
    armBackAng = 0.95;
    armBackElbow = -0.2;
    armFrontAng = -0.75;
    armFrontElbow = -0.35;
  } else if (isDive) {
    bodyTilt = 1.25; // volada horizontal de arquero!
    bodyBobY = -5;
    legFrontHip = 0.25;
    legFrontKnee = 0.2;
    legBackHip = -0.15;
    legBackKnee = 0.3;
    armBackAng = -2.85; // ambos guantes estirados al frente!
    armBackElbow = -0.1;
    armFrontAng = -2.55;
    armFrontElbow = -0.1;
  } else if (isKick) {
    const kickSwing = Math.sin(Math.min(1, t * 8) * Math.PI);
    bodyTilt = p.state === 'bicycle' ? -1.35 : -0.26;
    bodyBobY = -1.5;
    legFrontHip = -1.25 * Math.max(0.55, kickSwing); // pierna pateando alto al frente!
    legFrontKnee = 0.12;
    legBackHip = 0.35;
    legBackKnee = 0.45;
    armBackAng = 0.85;
    armBackElbow = -0.5;
    armFrontAng = -0.95;
    armFrontElbow = -0.6;
  } else if (isHurricane) {
    bodyTilt = Math.sin(t * 24) * 0.35;
    bodyBobY = -3;
    legFrontHip = -1.1;
    legFrontKnee = 0.15;
    legBackHip = 1.1;
    legBackKnee = 0.15;
    armBackAng = -1.5;
    armFrontAng = 1.5;
  } else if (isRun) {
    // ¡CICLO COMPLETO DE CARRERA FLUIDO A 60 FPS (ambas piernas y brazos en contra-fase real)!
    const s = Math.sin(cycle);
    const c2 = Math.cos(cycle);
    bodyTilt = 0.16; // inclinación atlética hacia adelante
    bodyBobY = -Math.abs(s) * 2.2;
    legFrontHip = s * 0.82;
    legFrontKnee = Math.max(0, -c2) * 0.95 + 0.12;
    legBackHip = -s * 0.82;
    legBackKnee = Math.max(0, c2) * 0.95 + 0.12;
    armFrontAng = -s * 0.85;
    armFrontElbow = -0.85;
    armBackAng = s * 0.85;
    armBackElbow = -0.85;
  } else if (isJump) {
    bodyTilt = 0.08;
    bodyBobY = -1;
    legFrontHip = -0.55;
    legFrontKnee = 0.85;
    legBackHip = 0.45;
    legBackKnee = 0.95;
    armFrontAng = -1.45;
    armFrontElbow = -0.45;
    armBackAng = -1.15;
    armBackElbow = -0.45;
  } else if (isGrab) {
    bodyTilt = 0.18;
    legFrontHip = -0.22;
    legBackHip = 0.28;
    armFrontAng = -1.35;
    armFrontElbow = -0.15;
    armBackAng = -1.15;
    armBackElbow = -0.15;
  } else {
    // Idle / Celebrate / Hurt con respiración suave a 60 FPS
    const breathe = Math.sin(t * 5);
    bodyTilt = p.state === 'hurt' ? Math.sin(t * 42) * 0.2 : 0.03;
    bodyBobY =
      p.state === 'celebrate'
        ? -Math.abs(Math.sin(t * 11)) * 4.5
        : breathe * 0.6;
    legFrontHip = -0.14;
    legFrontKnee = 0.18;
    legBackHip = 0.16;
    legBackKnee = 0.18;
    armFrontAng = p.state === 'celebrate' ? -2.4 : 0.18 + breathe * 0.06;
    armFrontElbow = -0.55;
    armBackAng = p.state === 'celebrate' ? -2.2 : -0.18 - breathe * 0.06;
    armBackElbow = -0.55;
  }

  ctx.save();
  ctx.translate(0, -10.5 + bodyBobY);
  ctx.rotate(bodyTilt);

  // 1) Brazo trasero (detrás del torso)
  drawArticulatedArm(ctx, -1.5, -6.5, armBackAng, armBackElbow, c.jerseyPrimary, c.skin, p.isKeeper);

  // 2) Pierna trasera (detrás de la cadera)
  drawArticulatedLeg(ctx, -1.4, 0.5, legBackHip, legBackKnee, c.shortsColor, c.skin, c.socksColor, c.bootsColor);

  // 3) Cadera / Pantaloneta
  drawInkLimb(ctx, -4.6, -2.2, 9.2, 4.6, 1.8, c.shortsColor, 1.25);

  // 4) Pierna delantera
  drawArticulatedLeg(ctx, 1.6, 0.5, legFrontHip, legFrontKnee, c.shortsColor, c.skin, c.socksColor, c.bootsColor);

  // 5) Torso / Camiseta con brillo cel-shaded + franja deportiva
  const jGrad = ctx.createLinearGradient(-4, -9.5, 4, -1);
  jGrad.addColorStop(0, '#ffffff');
  jGrad.addColorStop(0.22, c.jerseyPrimary);
  jGrad.addColorStop(1, c.jerseyPrimary);
  ctx.beginPath();
  ctx.roundRect(-4.8, -9.2, 9.6, 7.8, 2.6);
  ctx.fillStyle = jGrad;
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // Franja deportiva de la selección
  ctx.fillStyle = c.jerseyAccent;
  ctx.fillRect(-4.0, -5.8, 8.0, 2.0);

  // 6) Coleta larga femenina cel-shaded detrás de la cabeza (♀)
  if (c.gender === 'female' && !isKo) {
    const wave = Math.sin(t * 12) * 1.6;
    ctx.fillStyle = c.hairColor || '#451a03';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-5.5, -17.5);
    ctx.quadraticCurveTo(-11.5, -19 + wave, -13.5, -11.5 + wave);
    ctx.quadraticCurveTo(-9.5, -9.5 + wave * 0.6, -6.5, -14.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c.accessoryColor || '#f472b6';
    ctx.beginPath();
    ctx.arc(-6.2, -17.8, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 7) CABEZA ILUSTRADA REAL CHIBI-ANIME (normal determinada o KO ojos en espiral!)
  const headImg = isKo ? koHeadCanvas : normalHeadCanvas;
  const headH = isKo ? 16.5 : 15.8;
  const headW = headH * (headImg.width / headImg.height);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(headImg, -headW * 0.48, -9.2 - headH + 2.4, headW, headH);
  ctx.restore();

  // Banda roja ondeando para el Capitán masculino
  if (c.gender !== 'female' && c.accessory === 'headband' && !isKo) {
    const wave = Math.sin(t * 13) * 1.5;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-5.2, -18.2);
    ctx.quadraticCurveTo(-9.2, -19.2 + wave, -12.5, -16.5 + wave);
    ctx.stroke();
    ctx.strokeStyle = c.accessoryColor || '#ef4444';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // 8) Brazo delantero (encima del torso para profundidad real!)
  drawArticulatedArm(ctx, 1.8, -6.5, armFrontAng, armFrontElbow, c.jerseyPrimary, c.skin, p.isKeeper);

  ctx.restore();

  // Estrellitas doradas girando sobre la cabeza cuando cae KO al césped
  if (isKo && p.z <= 2) {
    const starA = t * 8;
    for (let i = 0; i < 3; i++) {
      const a = starA + (i * Math.PI * 2) / 3;
      const stx = Math.cos(a) * 8;
      const sty = -18 + Math.sin(a) * 2.5;
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ffffff';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(stx, sty, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  return true;
}
