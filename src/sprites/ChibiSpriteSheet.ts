import type { RenderablePlayer } from './LayeredPlayer';

interface RGB {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

let rawImage: HTMLImageElement | null = null;
let rawLoaded = false;
let rawPixels: ImageData | null = null;
let rawW = 0;
let rawH = 0;

// Caché de hojas ilustradas completas recoloreadas por equipo (1 sola vez por selección -> 60 FPS!)
const sheetCache = new Map<string, HTMLCanvasElement>();

function ensureRawLoaded(): boolean {
  if (rawLoaded && rawPixels) return true;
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
      rawPixels = octx.getImageData(0, 0, targetW, targetH);
      rawW = targetW;
      rawH = targetH;
      rawLoaded = true;
    };
    rawImage.src = './assets/player_chibi_sheet.jpg';
  }
  return false;
}

function getRecoloredSheet(
  jerseyHex: string,
  shortsHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  if (!ensureRawLoaded() || !rawPixels) return null;
  const key = `${jerseyHex.toLowerCase()}|${shortsHex.toLowerCase()}|${isKeeper ? 'gk' : 'fp'}`;
  const cached = sheetCache.get(key);
  if (cached) return cached;

  const jerseyRgb = hexToRgb(jerseyHex);
  const shortsRgb = hexToRgb(shortsHex);

  const canvas = document.createElement('canvas');
  canvas.width = rawW;
  canvas.height = rawH;
  const ctx = canvas.getContext('2d')!;
  const out = ctx.createImageData(rawW, rawH);
  const src = rawPixels.data;
  const dst = out.data;

  const cellW = rawW / 3;
  const cellH = rawH / 2;

  for (let py = 0; py < rawH; py++) {
    const row = py < cellH ? 0 : 1;
    const relY = (py % cellH) / cellH;

    for (let px = 0; px < rawW; px++) {
      const i = (py * rawW + px) * 4;
      const r = src[i];
      const g = src[i + 1];
      const b = src[i + 2];

      // 1) Chroma-key Magenta (#FF00FF) limpio sin halo rosa
      const magentaExcess = (r + b) * 0.5 - g;
      if (r > 150 && b > 150 && g < 135 && magentaExcess > 76) {
        dst[i + 3] = 0;
        continue;
      }

      if (r > 95 && b > 95 && g < 100 && magentaExcess > 46) {
        const fade = Math.max(0, Math.min(1, (76 - magentaExcess) / 30));
        dst[i] = Math.round(r * 0.25);
        dst[i + 1] = Math.round(g * 0.25);
        dst[i + 2] = Math.round(b * 0.25);
        dst[i + 3] = Math.round(fade * 255);
        continue;
      }

      let nr = r;
      let ng = g;
      let nb = b;

      // 2) Recolorear camiseta roja preservando pliegues y sombreado anime original
      if (r > 138 && r - g > 58 && r - b > 58 && g < 122 && b < 112) {
        const lum = Math.min(1.18, Math.max(0.42, (r * 0.65 + g * 0.25 + b * 0.1) / 192));
        nr = Math.min(255, Math.round(jerseyRgb.r * lum));
        ng = Math.min(255, Math.round(jerseyRgb.g * lum));
        nb = Math.min(255, Math.round(jerseyRgb.b * lum));
      }
      // 3) Recolorear pantaloneta azul preservando pliegues y sombras
      else if (b > 110 && b - r > 38 && b - g > 18 && r < 98) {
        const lum = Math.min(1.2, Math.max(0.45, (b * 0.6 + g * 0.3 + r * 0.1) / 145));
        nr = Math.min(255, Math.round(shortsRgb.r * lum));
        ng = Math.min(255, Math.round(shortsRgb.g * lum));
        nb = Math.min(255, Math.round(shortsRgb.b * lum));
      }
      // 4) ARQUERO PRO: Camisa MANGA LARGA + GUANTES BLANCOS/CELESTES + LICRA LARGA OSCURA debajo de la pantaloneta!
      else if (isKeeper) {
        const isSkin =
          r > 152 && g > 96 && g < 228 && b > 66 && b < 192 && r - b > 26 && r > g;
        const isWhiteSock = r > 188 && g > 188 && b > 188 && Math.abs(r - b) < 25;
        const relX = (px % cellW) / cellW;

        // A) Piernas/rodillas/medias (zona inferior relY >= 0.68) -> ¡LICRA LARGA OSCURA DE ARQUERO!
        if (relY >= 0.68 && (isSkin || isWhiteSock)) {
          const lum = Math.min(1.15, Math.max(0.55, (r + g + b) / (3 * 210)));
          nr = Math.round(24 * lum);
          ng = Math.round(32 * lum);
          nb = Math.round(48 * lum);
        }
        // B) Antebrazos y manos (debajo del mentón, arriba de la licra)
        else if (
          isSkin &&
          ((row === 0 && relY >= 0.48 && relY < 0.72) ||
            (row === 1 && relY >= 0.5 && relY < 0.73))
        ) {
          // Las puntas exteriores de los brazos son las manos -> ¡GUANTES PRO BLANCO-CELESTE!
          const isHandTip = relX < 0.37 || relX > 0.63;
          const lum = Math.min(1.15, Math.max(0.68, (r * 0.5 + g * 0.35 + b * 0.15) / 205));
          if (isHandTip) {
            nr = Math.min(255, Math.round(224 * lum));
            ng = Math.min(255, Math.round(245 * lum));
            nb = Math.min(255, Math.round(255 * lum));
          } else {
            // Todo el antebrazo (luz y sombra) -> ¡MANGA LARGA del color del arquero!
            nr = Math.min(255, Math.round(jerseyRgb.r * lum));
            ng = Math.min(255, Math.round(jerseyRgb.g * lum));
            nb = Math.min(255, Math.round(jerseyRgb.b * lum));
          }
        }
      }

      dst[i] = nr;
      dst[i + 1] = ng;
      dst[i + 2] = nb;
      dst[i + 3] = 255;
    }
  }

  ctx.putImageData(out, 0, 0);

  // 5) Sintetizar un cuadro REAL de PIERNA OPUESTA en Row 1 Col 3 (Run 2):
  // Mantiene la cabeza y torso mirando a la derecha, y espeja SOLO la zona de piernas alrededor de la cadera
  // para que al correr alterne claramente PIE IZQUIERDO ADELANTE <-> PIE DERECHO ADELANTE!
  const run1X = Math.floor(cellW);
  const run2X = Math.floor(cellW * 2);
  const splitY = Math.floor(cellH * 0.63);
  const legsH = Math.floor(cellH) - splitY;

  // Limpiar zona de piernas de Col 3 y dibujar las piernas espejadas de Col 2 (zancada contraria!)
  ctx.clearRect(run2X, splitY, Math.floor(cellW), legsH);
  ctx.save();
  ctx.translate(run2X + cellW * 0.96, splitY);
  ctx.scale(-1, 1);
  ctx.drawImage(canvas, run1X, splitY, cellW, legsH, 0, 0, cellW, legsH);
  ctx.restore();

  sheetCache.set(key, canvas);
  return canvas;
}

/**
 * Dibuja al jugador con su CUERPO COMPLETO ILUSTRADO Chibi-Anime 2D HD (recoloreo automático por equipo).
 */
export function drawChibiSprite(ctx: CanvasRenderingContext2D, p: RenderablePlayer): boolean {
  const sheet = getRecoloredSheet(p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, p.isKeeper);
  if (!sheet) return false;

  const cellW = sheet.width / 3;
  const cellH = sheet.height / 2;

  let col = 0;
  let row = 0;
  let rot = 0;
  let offsetY = 0;
  let scaleX = 1;
  let scaleY = 1;

  if (p.state === 'ko' || p.state === 'thrown') {
    col = 2;
    row = 1;
    rot = p.z > 2 ? Math.sin(p.animTime * 12) * 0.22 - 0.12 : 0.16;
    offsetY = p.z > 2 ? -2 : 4;
  } else if (p.state === 'slide') {
    col = 1;
    row = 1;
    offsetY = 2;
  } else if (
    p.state === 'kick' ||
    p.state === 'volley' ||
    p.state === 'bicycle' ||
    p.state === 'header' ||
    p.state === 'hurricane'
  ) {
    col = 0;
    row = 1;
    if (p.state === 'bicycle') rot = -0.85;
    if (p.state === 'hurricane') rot = p.animTime * 20;
  } else if (p.state === 'dive') {
    col = 1;
    row = 1;
    rot = -0.22;
    offsetY = -4;
  } else if (p.state === 'run') {
    // Ciclo dinámico de 4 tiempos usando las poses ilustradas completas + squash & stretch anime
    const phase = Math.floor(p.animTime * 11) % 4;
    if (phase === 0) {
      col = 1;
      row = 0;
      rot = 0.08;
      scaleX = 1.04;
      scaleY = 0.96;
      offsetY = -2.2;
    } else if (phase === 1) {
      col = 0;
      row = 0;
      rot = 0.03;
      scaleX = 0.97;
      scaleY = 1.03;
      offsetY = -0.4;
    } else if (phase === 2) {
      col = 2;
      row = 0;
      rot = 0.1;
      scaleX = 1.05;
      scaleY = 0.95;
      offsetY = -2.6;
    } else {
      col = 0;
      row = 0;
      rot = -0.02;
      scaleX = 0.98;
      scaleY = 1.02;
      offsetY = -0.2;
    }
  } else if (p.state === 'jump') {
    col = 1;
    row = 0;
    rot = -0.06;
    offsetY = -2;
  } else {
    col = 0;
    row = 0;
    if (p.state === 'celebrate') {
      offsetY = -Math.abs(Math.sin(p.animTime * 11)) * 4;
    } else if (p.state === 'hurt' || p.state === 'grabbed') {
      rot = Math.sin(p.animTime * 42) * 0.14;
    } else {
      // Respiración sutil en idle
      const br = Math.sin(p.animTime * 5) * 0.02;
      scaleY = 1 + br;
      scaleX = 1 - br * 0.6;
    }
  }

  // Aura dorada VIP para Skin Legendario
  if (p.cosmetics.skinStyle === 'hd_legend' && p.state !== 'ko') {
    const grad = ctx.createRadialGradient(0, -16, 3, 0, -16, 20);
    grad.addColorStop(0, 'rgba(250, 204, 21, 0.45)');
    grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -16, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  const drawH = 34;
  const drawW = drawH * (cellW / cellH);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(0, offsetY);
  ctx.scale(scaleX, scaleY);
  if (rot !== 0) {
    ctx.translate(0, -drawH * 0.45);
    ctx.rotate(rot);
    ctx.translate(0, drawH * 0.45);
  }
  ctx.drawImage(
    sheet,
    col * cellW,
    row * cellH,
    cellW,
    cellH,
    -drawW / 2,
    -drawH + 2,
    drawW,
    drawH
  );

  // Coleta larga cel-shaded + moñito para Femenino (temporal hasta generar hoja femenina dedicada)
  if (p.cosmetics.gender === 'female' && p.state !== 'ko' && p.state !== 'thrown') {
    const wave = Math.sin(p.animTime * 11) * 1.4;
    const headBaseX = p.state === 'slide' ? -5.5 : -5.0;
    const headBaseY = p.state === 'slide' ? -18.5 : -24.0;
    ctx.fillStyle = p.cosmetics.hairColor || '#451a03';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(headBaseX, headBaseY);
    ctx.quadraticCurveTo(headBaseX - 6, headBaseY - 2 + wave, headBaseX - 8.5, headBaseY + 5 + wave);
    ctx.quadraticCurveTo(headBaseX - 5, headBaseY + 7 + wave * 0.6, headBaseX - 2, headBaseY + 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.cosmetics.accessoryColor || '#f472b6';
    ctx.beginPath();
    ctx.arc(headBaseX - 1.2, headBaseY - 0.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Banda roja ondeando para el Capitán masculino
  if (
    p.cosmetics.gender !== 'female' &&
    p.cosmetics.accessory === 'headband' &&
    p.state !== 'ko' &&
    p.state !== 'thrown'
  ) {
    const wave = Math.sin(p.animTime * 12) * 1.4;
    const bx = p.state === 'slide' ? -5.5 : -5.0;
    const by = p.state === 'slide' ? -19.5 : -25.0;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx - 4, by - 1 + wave, bx - 7.5, by + 1.5 + wave);
    ctx.stroke();
    ctx.strokeStyle = p.cosmetics.accessoryColor || '#ef4444';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  ctx.restore();

  return true;
}
