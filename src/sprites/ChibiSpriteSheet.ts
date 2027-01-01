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

interface RawSheetData {
  img: HTMLImageElement | null;
  loaded: boolean;
  pixels: ImageData | null;
  w: number;
  h: number;
  cols: number;
  rows: number;
  chroma: 'magenta' | 'green';
}

const mainRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'magenta' };
const run8Raw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'magenta' };
const actionsRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const femaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const femaleRun8Raw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'green' };
const femaleActionsRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const pixelMaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const pixelFemaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };

// Caché de hojas recoloreadas por equipo + rol (1 sola vez por selección -> 60 FPS!)
const mainSheetCache = new Map<string, HTMLCanvasElement>();
const run8SheetCache = new Map<string, HTMLCanvasElement>();
const actionsSheetCache = new Map<string, HTMLCanvasElement>();
const femaleSheetCache = new Map<string, HTMLCanvasElement>();
const femaleRun8SheetCache = new Map<string, HTMLCanvasElement>();
const femaleActionsSheetCache = new Map<string, HTMLCanvasElement>();
const pixelMaleSheetCache = new Map<string, HTMLCanvasElement>();
const pixelFemaleSheetCache = new Map<string, HTMLCanvasElement>();

function ensureSheetLoaded(slot: RawSheetData, srcUrl: string, targetW: number): boolean {
  if (slot.loaded && slot.pixels) return true;
  if (!slot.img && typeof Image !== 'undefined') {
    slot.img = new Image();
    slot.img.onload = () => {
      if (!slot.img) return;
      const w = targetW;
      const h = Math.round((slot.img.naturalHeight / Math.max(1, slot.img.naturalWidth)) * w);
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) return;
      octx.imageSmoothingEnabled = true;
      octx.drawImage(slot.img, 0, 0, w, h);
      slot.pixels = octx.getImageData(0, 0, w, h);
      slot.w = w;
      slot.h = h;
      slot.loaded = true;
    };
    slot.img.src = srcUrl;
  }
  return false;
}

function buildRecoloredCanvas(
  slot: RawSheetData,
  jerseyHex: string,
  shortsHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  if (!slot.loaded || !slot.pixels) return null;

  const jerseyRgb = hexToRgb(jerseyHex);
  const shortsRgb = hexToRgb(shortsHex);

  const canvas = document.createElement('canvas');
  canvas.width = slot.w;
  canvas.height = slot.h;
  const ctx = canvas.getContext('2d')!;
  const out = ctx.createImageData(slot.w, slot.h);
  const src = slot.pixels.data;
  const dst = out.data;

  const cellW = slot.w / slot.cols;
  const cellH = slot.h / slot.rows;

  for (let py = 0; py < slot.h; py++) {
    const row = Math.min(slot.rows - 1, Math.floor(py / cellH));
    const relY = (py % cellH) / cellH;

    for (let px = 0; px < slot.w; px++) {
      const i = (py * slot.w + px) * 4;
      const r = src[i];
      const g = src[i + 1];
      const b = src[i + 2];

      // 1) Chroma-key limpio (Magenta #FF00FF o Verde #00FF00) sin halo de color en los bordes
      if (slot.chroma === 'green') {
        const greenExcess = g - Math.max(r, b);
        if (g > 135 && greenExcess > 48) {
          dst[i + 3] = 0;
          continue;
        }
        if (g > 95 && greenExcess > 24) {
          const fade = Math.max(0, Math.min(1, (48 - greenExcess) / 24));
          dst[i] = Math.round(r * 0.25);
          dst[i + 1] = Math.round(g * 0.22);
          dst[i + 2] = Math.round(b * 0.25);
          dst[i + 3] = Math.round(fade * 255);
          continue;
        }
      } else {
        const magentaExcess = (r + b) * 0.5 - g;
        if (r > 148 && b > 148 && g < 138 && magentaExcess > 72) {
          dst[i + 3] = 0;
          continue;
        }
        if (r > 92 && b > 92 && g < 104 && magentaExcess > 42) {
          const fade = Math.max(0, Math.min(1, (72 - magentaExcess) / 30));
          dst[i] = Math.round(r * 0.22);
          dst[i + 1] = Math.round(g * 0.22);
          dst[i + 2] = Math.round(b * 0.22);
          dst[i + 3] = Math.round(fade * 255);
          continue;
        }
      }

      let nr = r;
      let ng = g;
      let nb = b;

      // 2) Recolorear camiseta roja preservando pliegues y sombreado anime original
      if (r > 135 && r - g > 54 && r - b > 54 && g < 126 && b < 116) {
        const lum = Math.min(1.18, Math.max(0.42, (r * 0.65 + g * 0.25 + b * 0.1) / 192));
        nr = Math.min(255, Math.round(jerseyRgb.r * lum));
        ng = Math.min(255, Math.round(jerseyRgb.g * lum));
        nb = Math.min(255, Math.round(jerseyRgb.b * lum));
      }
      // 3) Recolorear pantaloneta azul preservando pliegues y sombras
      else if (b > 108 && b - r > 36 && b - g > 16 && r < 100) {
        const lum = Math.min(1.2, Math.max(0.45, (b * 0.6 + g * 0.3 + r * 0.1) / 145));
        nr = Math.min(255, Math.round(shortsRgb.r * lum));
        ng = Math.min(255, Math.round(shortsRgb.g * lum));
        nb = Math.min(255, Math.round(shortsRgb.b * lum));
      }
      // 4) ARQUERO PRO: Camisa MANGA LARGA + GUANTES BLANCOS/CELESTES + LICRA LARGA OSCURA!
      else if (isKeeper) {
        const isSkin =
          r > 152 && g > 96 && g < 228 && b > 66 && b < 192 && r - b > 26 && r > g;
        const isWhiteSock = r > 188 && g > 188 && b > 188 && Math.abs(r - b) < 25;
        const relX = (px % cellW) / cellW;

        if (relY >= 0.68 && (isSkin || isWhiteSock)) {
          const lum = Math.min(1.15, Math.max(0.55, (r + g + b) / (3 * 210)));
          nr = Math.round(24 * lum);
          ng = Math.round(32 * lum);
          nb = Math.round(48 * lum);
        } else if (
          isSkin &&
          ((row === 0 && relY >= 0.48 && relY < 0.72) ||
            (row === 1 && relY >= 0.5 && relY < 0.73))
        ) {
          const isHandTip = relX < 0.37 || relX > 0.63;
          const lum = Math.min(1.15, Math.max(0.68, (r * 0.5 + g * 0.35 + b * 0.15) / 205));
          if (isHandTip) {
            nr = Math.min(255, Math.round(224 * lum));
            ng = Math.min(255, Math.round(245 * lum));
            nb = Math.min(255, Math.round(255 * lum));
          } else {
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
  return canvas;
}

function getMainSheet(jerseyHex: string, shortsHex: string, isKeeper: boolean): HTMLCanvasElement | null {
  if (!ensureSheetLoaded(mainRaw, './assets/player_chibi_sheet.jpg', 720)) return null;
  const key = `${jerseyHex.toLowerCase()}|${shortsHex.toLowerCase()}|${isKeeper ? 'gk' : 'fp'}`;
  let cached = mainSheetCache.get(key);
  if (!cached) {
    const built = buildRecoloredCanvas(mainRaw, jerseyHex, shortsHex, isKeeper);
    if (!built) return null;
    mainSheetCache.set(key, built);
    cached = built;
  }
  return cached;
}

function getRun8Sheet(
  isFemale: boolean,
  jerseyHex: string,
  shortsHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  const raw = isFemale ? femaleRun8Raw : run8Raw;
  const cache = isFemale ? femaleRun8SheetCache : run8SheetCache;
  const url = isFemale ? './assets/player_chibi_female_run8.png' : './assets/player_chibi_run8.png';
  if (!ensureSheetLoaded(raw, url, 1120)) return null;
  const key = `${jerseyHex.toLowerCase()}|${shortsHex.toLowerCase()}|${isKeeper ? 'gk' : 'fp'}`;
  let cached = cache.get(key);
  if (!cached) {
    const built = buildRecoloredCanvas(raw, jerseyHex, shortsHex, isKeeper);
    if (!built) return null;
    cache.set(key, built);
    cached = built;
  }
  return cached;
}

function getActionsSheet(jerseyHex: string, shortsHex: string, isKeeper: boolean): HTMLCanvasElement | null {
  if (!ensureSheetLoaded(actionsRaw, './assets/player_chibi_actions_sheet.jpg', 720)) return null;
  const key = `${jerseyHex.toLowerCase()}|${shortsHex.toLowerCase()}|${isKeeper ? 'gk' : 'fp'}`;
  let cached = actionsSheetCache.get(key);
  if (!cached) {
    const built = buildRecoloredCanvas(actionsRaw, jerseyHex, shortsHex, isKeeper);
    if (!built) return null;
    actionsSheetCache.set(key, built);
    cached = built;
  }
  return cached;
}

function getFemaleSheet(jerseyHex: string, shortsHex: string, isKeeper: boolean): HTMLCanvasElement | null {
  if (!ensureSheetLoaded(femaleRaw, './assets/player_chibi_female_sheet.jpg', 720)) return null;
  const key = `${jerseyHex.toLowerCase()}|${shortsHex.toLowerCase()}|${isKeeper ? 'gk' : 'fp'}`;
  let cached = femaleSheetCache.get(key);
  if (!cached) {
    const built = buildRecoloredCanvas(femaleRaw, jerseyHex, shortsHex, isKeeper);
    if (!built) return null;
    femaleSheetCache.set(key, built);
    cached = built;
  }
  return cached;
}

function getFemaleActionsSheet(jerseyHex: string, shortsHex: string, isKeeper: boolean): HTMLCanvasElement | null {
  if (!ensureSheetLoaded(femaleActionsRaw, './assets/player_chibi_female_actions_sheet.jpg', 720)) return null;
  const key = `${jerseyHex.toLowerCase()}|${shortsHex.toLowerCase()}|${isKeeper ? 'gk' : 'fp'}`;
  let cached = femaleActionsSheetCache.get(key);
  if (!cached) {
    const built = buildRecoloredCanvas(femaleActionsRaw, jerseyHex, shortsHex, isKeeper);
    if (!built) return null;
    femaleActionsSheetCache.set(key, built);
    cached = built;
  }
  return cached;
}

function getPixelSheet(
  isFemale: boolean,
  jerseyHex: string,
  shortsHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  const raw = isFemale ? pixelFemaleRaw : pixelMaleRaw;
  const cache = isFemale ? pixelFemaleSheetCache : pixelMaleSheetCache;
  const url = isFemale ? './assets/player_pixel_female_sheet.png' : './assets/player_pixel_male_sheet.jpg';
  if (!ensureSheetLoaded(raw, url, 720)) return null;
  const key = `${jerseyHex.toLowerCase()}|${shortsHex.toLowerCase()}|${isKeeper ? 'gk' : 'fp'}`;
  let cached = cache.get(key);
  if (!cached) {
    const built = buildRecoloredCanvas(raw, jerseyHex, shortsHex, isKeeper);
    if (!built) return null;
    cache.set(key, built);
    cached = built;
  }
  return cached;
}

/**
 * Dibuja al jugador en modo RETRO PIXEL-ART 16-BIT (SNES/GBA) con las hojas generadas en Nano Banana
 * para Masculino y Femenino, con píxeles nítidos (imageSmoothingEnabled = false) y recoloreo de las 16 selecciones!
 */
export function drawPixelArtSprite(ctx: CanvasRenderingContext2D, p: RenderablePlayer): boolean {
  const isFemale = p.cosmetics.gender === 'female';
  const sheet = getPixelSheet(isFemale, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, p.isKeeper);
  if (!sheet) return false;

  const cellW = sheet.width / 3;
  const cellH = sheet.height / 2;
  let col = 0;
  let row = 0;
  let rot = 0;
  let offsetY = 0;
  let scaleX = 1;
  let scaleY = 1;
  const drawH = 34;

  if (p.state === 'ko' || p.state === 'thrown') {
    col = 2;
    row = 1;
    rot = p.z > 2 ? Math.sin(p.animTime * 12) * 0.22 - 0.1 : 0.12;
    offsetY = p.z > 2 ? -2 : 4;
  } else if (p.state === 'slide' || p.state === 'dive') {
    col = 0;
    row = 1;
    offsetY = p.state === 'dive' ? -3 : 2;
    if (p.state === 'dive') rot = -0.2;
  } else if (p.state === 'hurt' || p.state === 'recover' || p.state === 'grabbed') {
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
    col = 2;
    row = 0;
    if (p.state === 'bicycle') rot = -0.85;
    if (p.state === 'header') rot = 0.45;
    if (p.state === 'hurricane') {
      scaleX = Math.cos(p.animTime * 28) >= 0 ? 1 : -1;
      offsetY = -2;
    }
  } else if (p.state === 'run' || p.state === 'jump' || p.state === 'shoulder') {
    col = 1;
    row = 0;
    const strideBob = p.state === 'run' ? Math.abs(Math.sin((p.runPhase ?? p.animTime * 10) * 0.85)) * 2.2 : 0;
    rot = p.state === 'jump' ? -0.06 : 0.05;
    offsetY = -1.5 - strideBob;
  } else {
    col = 0;
    row = 0;
    if (p.state === 'celebrate') {
      offsetY = -Math.abs(Math.sin(p.animTime * 11)) * 6;
    } else {
      const br = Math.sin(p.animTime * 5) * 0.02;
      scaleY = 1 + br;
      scaleX = 1 - br * 0.6;
    }
  }

  const drawW = drawH * (cellW / cellH);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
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
  ctx.restore();
  return true;
}

/**
 * Dibuja al jugador con su CUERPO COMPLETO ILUSTRADO Chibi-Anime 2D HD:
 * - Carrera fluida de 8 cuadros reales (player_chibi_run8.png)
 * - Hojas Femeninas dedicadas (base + 6 poses de acción)
 * - Hoja de Poses de Acción Masculina (Agarrón, Batidora, Celebración, Rodilla, Chilena, Cabezazo)
 * - Recoloreo automático de las 16 selecciones + traje de arquero manga larga, guantes y licra!
 */
export function drawChibiSprite(ctx: CanvasRenderingContext2D, p: RenderablePlayer): boolean {
  const isFemale = p.cosmetics.gender === 'female';
  const mainSheet = getMainSheet(p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, p.isKeeper);
  const run8Sheet = getRun8Sheet(isFemale, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, p.isKeeper);
  const actionsSheet = isFemale
    ? getFemaleActionsSheet(p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, p.isKeeper)
    : getActionsSheet(p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, p.isKeeper);
  const femaleSheet = isFemale
    ? getFemaleSheet(p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, p.isKeeper)
    : null;
  if (!mainSheet) return false;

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

  let activeSheet = femaleSheet ?? mainSheet;
  let usedFemaleSheet = Boolean(femaleSheet);
  let cellW = activeSheet.width / 3;
  let cellH = activeSheet.height / 2;
  let col = 0;
  let row = 0;
  let rot = 0;
  let offsetY = 0;
  let scaleX = 1;
  let scaleY = 1;
  let drawH = 34;

  if (p.state === 'ko' || p.state === 'thrown') {
    col = 2;
    row = 1;
    rot = p.z > 2 ? Math.sin(p.animTime * 12) * 0.22 - 0.12 : 0.16;
    offsetY = p.z > 2 ? -2 : 4;
  } else if (p.state === 'slide') {
    if (usedFemaleSheet) {
      col = 0;
      row = 1;
    } else {
      col = 1;
      row = 1;
    }
    offsetY = 2;
  } else if ((p.state === 'shoulder' || p.state === 'grabHold') && actionsSheet) {
    // ¡POSE ILUSTRADA DE AGARRÓN CON BRAZOS EXTENDIDOS (o PUÑO AÉREO femenino cuando p.z > 2)!
    activeSheet = actionsSheet;
    usedFemaleSheet = isFemale;
    cellW = actionsSheet.width / 3;
    cellH = actionsSheet.height / 2;
    if (isFemale && p.state === 'shoulder' && p.z > 2) {
      col = 0;
      row = 1; // Puño / embestida aérea femenina!
    } else {
      col = 0;
      row = 0;
    }
    offsetY = 0;
  } else if (p.state === 'hurricane' && actionsSheet) {
    // ¡ANIMACIÓN GIRATORIA 360° DE BATIDORA CON ESTELA DE VIENTO!
    activeSheet = actionsSheet;
    usedFemaleSheet = isFemale;
    cellW = actionsSheet.width / 3;
    cellH = actionsSheet.height / 2;
    col = 1;
    row = 0;
    scaleX = Math.cos(p.animTime * 28) >= 0 ? 1 : -1;
    offsetY = -2;
  } else if (p.state === 'celebrate' && actionsSheet) {
    // ¡CELEBRACIÓN DE GOL SALTANDO FELIZ CON BRAZOS ARRIBA!
    activeSheet = actionsSheet;
    usedFemaleSheet = isFemale;
    cellW = actionsSheet.width / 3;
    cellH = actionsSheet.height / 2;
    col = 2;
    row = 0;
    offsetY = -Math.abs(Math.sin(p.animTime * 10)) * 7;
  } else if (p.state === 'bicycle' && actionsSheet) {
    // ¡CHILENA ILUSTRADA EN EL AIRE!
    activeSheet = actionsSheet;
    usedFemaleSheet = isFemale;
    cellW = actionsSheet.width / 3;
    cellH = actionsSheet.height / 2;
    col = 1;
    row = 1;
    offsetY = -3;
  } else if (p.state === 'header' && actionsSheet) {
    // ¡CABEZAZO EN PALOMITA ILUSTRADO!
    activeSheet = actionsSheet;
    usedFemaleSheet = isFemale;
    cellW = actionsSheet.width / 3;
    cellH = actionsSheet.height / 2;
    col = 2;
    row = 1;
    offsetY = -2;
  } else if (p.state === 'hurt' || p.state === 'recover' || p.state === 'grabbed') {
    // ¡RODILLA AL SUELO RECUPERANDO AIRE (ilustrada para ambos sexos)!
    if (usedFemaleSheet) {
      col = 1;
      row = 1;
      offsetY = 2;
    } else if (actionsSheet) {
      activeSheet = actionsSheet;
      usedFemaleSheet = false;
      cellW = actionsSheet.width / 3;
      cellH = actionsSheet.height / 2;
      col = 0;
      row = 1;
      offsetY = 2;
    } else {
      col = 1;
      row = 1;
      rot = 0.26;
      offsetY = 5.5;
    }
  } else if (p.state === 'kick' || p.state === 'volley') {
    if (usedFemaleSheet) {
      col = 2;
      row = 0;
    } else {
      col = 0;
      row = 1;
    }
  } else if (p.state === 'dive') {
    col = usedFemaleSheet ? 0 : 1;
    row = 1;
    rot = -0.22;
    offsetY = -4;
  } else if (p.state === 'run' && run8Sheet) {
    // ¡SECUENCIA FLUIDA REAL DE 8 CUADROS PARA HOMBRES Y MUJERES CON VELOCIDAD PROPORCIONAL (caminar/trotar vs correr rápido)!
    activeSheet = run8Sheet;
    usedFemaleSheet = isFemale;
    cellW = run8Sheet.width / 8;
    cellH = run8Sheet.height;
    col =
      p.runPhase !== undefined
        ? Math.floor(p.runPhase) % 8
        : Math.floor(p.animTime * 11) % 8;
    row = 0;
    const isJogging = (p.moveSpeed ?? 65) < 44;
    drawH = 35;
    offsetY = isJogging ? 0 : -0.5;
    rot = isJogging ? -0.04 : 0.03;
  } else if (p.state === 'run' || p.state === 'jump') {
    col = 1;
    row = 0;
    const strideBob = p.state === 'run' ? Math.abs(Math.sin((p.runPhase ?? p.animTime * 10) * 0.85)) * 2.4 : 0;
    rot = p.state === 'jump' ? -0.06 : 0.05;
    offsetY = -2 - strideBob;
  } else {
    col = 0;
    row = 0;
    if (p.state === 'celebrate') {
      offsetY = -Math.abs(Math.sin(p.animTime * 11)) * 6;
    } else {
      const br = Math.sin(p.animTime * 5) * 0.02;
      scaleY = 1 + br;
      scaleX = 1 - br * 0.6;
    }
  }

  // Anillos de viento girando alrededor durante la Batidora!
  if (p.state === 'hurricane') {
    const now = performance.now() / 1000;
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -14, 18, 6, Math.sin(now * 20) * 0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, -10, 15, 5, -Math.sin(now * 20) * 0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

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
    activeSheet,
    col * cellW,
    row * cellH,
    cellW,
    cellH,
    -drawW / 2,
    -drawH + 2,
    drawW,
    drawH
  );

  // Coleta procedural solo si cayó en fallback sin hoja femenina
  if (isFemale && !usedFemaleSheet && p.state !== 'ko' && p.state !== 'thrown') {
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
