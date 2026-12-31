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

// Caché de hojas recoloreadas por combinación de camiseta + pantaloneta (1 sola vez por equipo -> 60 FPS!)
const sheetCache = new Map<string, HTMLCanvasElement>();

function ensureRawLoaded(): boolean {
  if (rawLoaded && rawPixels) return true;
  if (!rawImage && typeof Image !== 'undefined') {
    rawImage = new Image();
    rawImage.onload = () => {
      if (!rawImage) return;
      // Reducir ligeramente a 720x480 en memoria para que el recoloreo inicial tarde <3ms en celulares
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

function getRecoloredSheet(jerseyHex: string, shortsHex: string): HTMLCanvasElement | null {
  if (!ensureRawLoaded() || !rawPixels) return null;
  const key = `${jerseyHex.toLowerCase()}|${shortsHex.toLowerCase()}`;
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

  for (let i = 0; i < src.length; i += 4) {
    const r = src[i];
    const g = src[i + 1];
    const b = src[i + 2];

    // 1) Chroma-key Magenta (#FF00FF) con limpieza suave de bordes para cero halo rosa!
    const magentaExcess = (r + b) * 0.5 - g;
    if (r > 150 && b > 150 && g < 135 && magentaExcess > 78) {
      dst[i] = 0;
      dst[i + 1] = 0;
      dst[i + 2] = 0;
      dst[i + 3] = 0;
      continue;
    }

    // Borde anti-aliased cerca del magenta -> oscurecer hacia el trazo negro de tinta y suavizar alpha
    if (r > 95 && b > 95 && g < 100 && magentaExcess > 46) {
      const fade = Math.max(0, Math.min(1, (78 - magentaExcess) / 32));
      dst[i] = Math.round(r * 0.25);
      dst[i + 1] = Math.round(g * 0.25);
      dst[i + 2] = Math.round(b * 0.25);
      dst[i + 3] = Math.round(fade * 255);
      continue;
    }

    let nr = r;
    let ng = g;
    let nb = b;

    // 2) Recolorear CAMISETA ROJA preservando exactamente el cel-shading y sombras originales!
    if (r > 138 && r - g > 58 && r - b > 58 && g < 122 && b < 112) {
      const lum = Math.min(1.18, Math.max(0.42, (r * 0.65 + g * 0.25 + b * 0.1) / 192));
      nr = Math.min(255, Math.round(jerseyRgb.r * lum));
      ng = Math.min(255, Math.round(jerseyRgb.g * lum));
      nb = Math.min(255, Math.round(jerseyRgb.b * lum));
    }
    // 3) Recolorear PANTALONETA AZUL preservando pliegues y sombras!
    else if (b > 110 && b - r > 38 && b - g > 18 && r < 98) {
      const lum = Math.min(1.2, Math.max(0.45, (b * 0.6 + g * 0.3 + r * 0.1) / 145));
      nr = Math.min(255, Math.round(shortsRgb.r * lum));
      ng = Math.min(255, Math.round(shortsRgb.g * lum));
      nb = Math.min(255, Math.round(shortsRgb.b * lum));
    }

    dst[i] = nr;
    dst[i + 1] = ng;
    dst[i + 2] = nb;
    dst[i + 3] = 255;
  }

  ctx.putImageData(out, 0, 0);
  sheetCache.set(key, canvas);
  return canvas;
}

/**
 * Dibuja al jugador usando el Sprite Sheet ilustrado Chibi-Anime 2D HD (con recoloreo por selección).
 * Devuelve `true` si el sprite ya cargó y se dibujó; `false` si aún está cargando (usa fallback).
 */
export function drawChibiSprite(ctx: CanvasRenderingContext2D, p: RenderablePlayer): boolean {
  const sheet = getRecoloredSheet(p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor);
  if (!sheet) return false;

  const cellW = sheet.width / 3;
  const cellH = sheet.height / 2;

  let col = 0;
  let row = 0;
  let rot = 0;
  let offsetY = 0;
  let scaleBoost = 1;

  if (p.state === 'ko' || p.state === 'thrown') {
    col = 2;
    row = 1;
    rot = p.z > 2 ? Math.sin(p.animTime * 12) * 0.25 - 0.12 : 0.18;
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
  } else if (p.state === 'run' || p.state === 'jump') {
    if (p.state === 'jump') {
      col = 1;
      row = 0;
      offsetY = -2;
      rot = -0.06;
    } else {
      // Ciclo de carrera completo de 4 fases (impulso -> zancada -> paso -> zancada) con inclinación y rebote anime!
      const phase = Math.floor(p.animTime * 12) % 4;
      col = phase === 0 ? 1 : phase === 1 ? 0 : phase === 2 ? 2 : 0;
      row = 0;
      const bounceWave = Math.abs(Math.sin(p.animTime * 12 * (Math.PI / 2)));
      offsetY = -bounceWave * 2.4;
      rot = phase === 0 || phase === 2 ? 0.09 : -0.03;
    }
  } else {
    col = 0;
    row = 0;
    if (p.state === 'celebrate') {
      offsetY = -Math.abs(Math.sin(p.animTime * 11)) * 4;
    } else if (p.state === 'hurt' || p.state === 'grabbed') {
      rot = Math.sin(p.animTime * 42) * 0.14;
    }
  }

  // Aura dorada VIP para Skin Legendario
  if (p.cosmetics.skinStyle === 'hd_legend' && p.state !== 'ko') {
    const grad = ctx.createRadialGradient(0, -15, 3, 0, -15, 19);
    grad.addColorStop(0, 'rgba(250, 204, 21, 0.45)');
    grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -15, 19, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tamaño jugable perfecto en el mismo ángulo de cámara actual (~33px de alto)
  const drawH = 34 * scaleBoost;
  const drawW = drawH * (cellW / cellH);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(0, offsetY);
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

  // Coleta larga cel-shaded + moñito deportivo para jugadoras Femeninas (♀) mientras generamos su hoja dedicada
  if (p.cosmetics.gender === 'female' && p.state !== 'ko' && p.state !== 'thrown') {
    const wave = Math.sin(p.animTime * 11) * 1.4;
    const headBaseX = p.state === 'slide' ? -5.5 : -5.0;
    const headBaseY = p.state === 'slide' ? -18.5 : -24.0;

    // Cola de caballo ondulante con contorno negro de tinta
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

    // Moñito / cinta deportiva rosa o del color del equipo
    const bowCol = p.cosmetics.accessoryColor || '#f472b6';
    ctx.fillStyle = bowCol;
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
