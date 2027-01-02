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

interface HeadAnchor {
  /** Centro horizontal normalizado del cráneo dentro de la celda (0..1) */
  cxNorm: number;
  /** Borde superior exacto (coronilla) normalizado del cráneo dentro de la celda (0..1) */
  topYNorm: number;
  /** Ancho normalizado del cráneo dentro de la celda (0..1) */
  headWNorm: number;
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
  /** Anclajes automáticos del cráneo calculados al cargar cada celda (col + row * cols) */
  headAnchors?: Array<HeadAnchor | null>;
}

const mainRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'magenta' };
const run8Raw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'magenta' };
const actionsRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const hurricane8Raw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'green' };
const femaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const femaleRun8Raw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'green' };
const femaleActionsRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const pixelMaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const pixelFemaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const pixelRun8MaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'magenta' };
const pixelRun8FemaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'green' };
const pixelActionsMaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const pixelActionsFemaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const pixelHurricane8MaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'green' };
const maleBaldRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'magenta' };
const femaleBaldRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const pixelMaleBaldRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'magenta' };
const pixelFemaleBaldRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const maleBaldRun8Raw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'green' };
const femaleBaldRun8Raw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'green' };
const pixelMaleBaldRun8Raw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'green' };
const pixelFemaleBaldRun8Raw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'green' };
const maleBaldHurricane8Raw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'green' };
const femaleBaldHurricane8Raw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'green' };
const pixelMaleBaldHurricane8Raw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'green' };
const pixelFemaleBaldHurricane8Raw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 8, rows: 1, chroma: 'green' };
const maleBaldActionsRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const femaleBaldActionsRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const pixelMaleBaldActionsRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const pixelFemaleBaldActionsRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const hairMaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const hairFemaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const pixelHairMaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };
const pixelHairFemaleRaw: RawSheetData = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: 3, rows: 2, chroma: 'green' };

// Caché de hojas recoloreadas por equipo + rol (1 sola vez por selección -> 60 FPS!)
const mainSheetCache = new Map<string, HTMLCanvasElement>();
const run8SheetCache = new Map<string, HTMLCanvasElement>();
const actionsSheetCache = new Map<string, HTMLCanvasElement>();
const hurricane8SheetCache = new Map<string, HTMLCanvasElement>();
const femaleSheetCache = new Map<string, HTMLCanvasElement>();
const femaleRun8SheetCache = new Map<string, HTMLCanvasElement>();
const femaleActionsSheetCache = new Map<string, HTMLCanvasElement>();
const pixelMaleSheetCache = new Map<string, HTMLCanvasElement>();
const pixelFemaleSheetCache = new Map<string, HTMLCanvasElement>();
const pixelRun8MaleCache = new Map<string, HTMLCanvasElement>();
const pixelRun8FemaleCache = new Map<string, HTMLCanvasElement>();
const pixelActionsMaleCache = new Map<string, HTMLCanvasElement>();
const pixelActionsFemaleCache = new Map<string, HTMLCanvasElement>();
const pixelHurricane8MaleCache = new Map<string, HTMLCanvasElement>();
const maleBaldSheetCache = new Map<string, HTMLCanvasElement>();
const femaleBaldSheetCache = new Map<string, HTMLCanvasElement>();
const pixelMaleBaldCache = new Map<string, HTMLCanvasElement>();
const pixelFemaleBaldCache = new Map<string, HTMLCanvasElement>();
const maleBaldRun8Cache = new Map<string, HTMLCanvasElement>();
const femaleBaldRun8Cache = new Map<string, HTMLCanvasElement>();
const pixelMaleBaldRun8Cache = new Map<string, HTMLCanvasElement>();
const pixelFemaleBaldRun8Cache = new Map<string, HTMLCanvasElement>();
const maleBaldHurricane8Cache = new Map<string, HTMLCanvasElement>();
const femaleBaldHurricane8Cache = new Map<string, HTMLCanvasElement>();
const pixelMaleBaldHurricane8Cache = new Map<string, HTMLCanvasElement>();
const pixelFemaleBaldHurricane8Cache = new Map<string, HTMLCanvasElement>();
const maleBaldActionsCache = new Map<string, HTMLCanvasElement>();
const femaleBaldActionsCache = new Map<string, HTMLCanvasElement>();
const pixelMaleBaldActionsCache = new Map<string, HTMLCanvasElement>();
const pixelFemaleBaldActionsCache = new Map<string, HTMLCanvasElement>();
const hairMaleSheetCache = new Map<string, HTMLCanvasElement>();
const hairFemaleSheetCache = new Map<string, HTMLCanvasElement>();
const pixelHairMaleCache = new Map<string, HTMLCanvasElement>();
const pixelHairFemaleCache = new Map<string, HTMLCanvasElement>();

function ensureSheetLoaded(
  slot: RawSheetData,
  srcUrl: string,
  targetW: number,
  pixelated = false
): boolean {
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
      octx.imageSmoothingEnabled = !pixelated;
      octx.drawImage(slot.img, 0, 0, w, h);
      slot.pixels = octx.getImageData(0, 0, w, h);
      slot.w = w;
      slot.h = h;
      slot.headAnchors = computeSheetHeadAnchors(slot);
      slot.loaded = true;
    };
    slot.img.src = srcUrl;
  }
  return false;
}

/**
 * Escanea los píxeles de piel del cráneo en cada celda (col, row) de la hoja al cargarla
 * para detectar con precisión matemática la coronilla (topY) y centro horizontal (cx) exactos
 * de CADA pose (quieto, 8 cuadros de carrera, barredora, patada, rodilla, KO).
 */
function computeSheetHeadAnchors(slot: RawSheetData): Array<HeadAnchor | null> {
  const res: Array<HeadAnchor | null> = [];
  if (!slot.pixels) return res;
  const { w, h, cols, rows } = slot;
  const data = slot.pixels.data;
  const cw = w / cols;
  const ch = h / rows;

  const isSkinPx = (r: number, g: number, b: number): boolean =>
    r > 160 && g > 100 && b > 65 && r > g + 10 && g >= b - 10 && r - b > 20;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x0 = Math.floor(col * cw);
      const x1 = Math.min(w - 1, Math.floor((col + 1) * cw) - 1);
      const y0 = Math.floor(row * ch);
      const y1 = Math.min(h - 1, Math.floor((row + 1) * ch) - 1);

      // 1. Buscar la primera línea horizontal con una franja ancha de piel (>= 8% del ancho de celda) -> ¡coronilla real!
      const minDomeW = Math.max(3, Math.floor(cw * 0.08));
      let skullTopY = -1;
      let domeLeft = x1;
      let domeRight = x0;

      for (let y = y0; y <= y1; y++) {
        let runStart = -1;
        let bestLen = 0;
        let bestL = 0;
        let bestR = 0;
        for (let x = x0; x <= x1; x++) {
          const idx = (y * w + x) * 4;
          if (isSkinPx(data[idx], data[idx + 1], data[idx + 2])) {
            if (runStart < 0) runStart = x;
            const len = x - runStart + 1;
            if (len > bestLen) {
              bestLen = len;
              bestL = runStart;
              bestR = x;
            }
          } else {
            runStart = -1;
          }
        }
        if (bestLen >= minDomeW) {
          skullTopY = y;
          domeLeft = bestL;
          domeRight = bestR;
          break;
        }
      }

      if (skullTopY < 0) {
        res.push(null);
        continue;
      }

      // 2. Medir el ancho real del cráneo unos píxeles debajo de la coronilla (en la frente, lejos de brazos/pies)
      const bandEnd = Math.min(y1, skullTopY + Math.max(4, Math.round(ch * 0.14)));
      let sumCx = 0;
      let sumW = 0;
      let count = 0;
      const domeMid = (domeLeft + domeRight) * 0.5;
      const maxDev = cw * 0.28;

      for (let y = skullTopY; y <= bandEnd; y++) {
        let bestLen = 0;
        let bestL = 0;
        let bestR = 0;
        let runStart = -1;
        for (let x = Math.max(x0, Math.floor(domeMid - maxDev)); x <= Math.min(x1, Math.ceil(domeMid + maxDev)); x++) {
          const idx = (y * w + x) * 4;
          if (isSkinPx(data[idx], data[idx + 1], data[idx + 2])) {
            if (runStart < 0) runStart = x;
            const len = x - runStart + 1;
            if (len > bestLen) {
              bestLen = len;
              bestL = runStart;
              bestR = x;
            }
          } else {
            runStart = -1;
          }
        }
        if (bestLen >= minDomeW) {
          sumCx += (bestL + bestR) * 0.5;
          sumW += bestLen;
          count++;
        }
      }

      const cx = count > 0 ? sumCx / count : domeMid;
      const headW = count > 0 ? sumW / count : domeRight - domeLeft + 1;
      res.push({
        cxNorm: (cx - x0) / cw,
        topYNorm: (skullTopY - y0) / ch,
        headWNorm: headW / cw,
      });
    }
  }
  return res;
}

function buildRecoloredCanvas(
  slot: RawSheetData,
  jerseyHex: string,
  shortsHex: string,
  skinHex: string,
  hairHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  if (!slot.loaded || !slot.pixels) return null;

  const jerseyRgb = hexToRgb(jerseyHex);
  const shortsRgb = hexToRgb(shortsHex);
  const skinRgb = hexToRgb(skinHex);
  const hairRgb = hexToRgb(hairHex);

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

      const isSkin =
        r > 158 && g > 100 && g < 232 && b > 68 && b < 196 && r - b > 24 && r > g;
      const isBrownHair =
        relY < 0.58 &&
        r > 52 &&
        r < 178 &&
        g > 24 &&
        g < 122 &&
        b > 8 &&
        b < 88 &&
        r - g > 12 &&
        r - b > 24 &&
        g >= b;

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
      else if (isKeeper && (isSkin || (r > 188 && g > 188 && b > 188 && Math.abs(r - b) < 25)) && relY >= 0.48) {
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
        } else if (isSkin) {
          const lum = Math.min(1.16, Math.max(0.62, (r * 0.5 + g * 0.35 + b * 0.15) / 212));
          nr = Math.min(255, Math.round(skinRgb.r * lum));
          ng = Math.min(255, Math.round(skinRgb.g * lum));
          nb = Math.min(255, Math.round(skinRgb.b * lum));
        }
      }
      // 5) Recolorear tono de PIEL (6 tonos del Avatar Maker y selecciones!)
      else if (isSkin) {
        const lum = Math.min(1.16, Math.max(0.62, (r * 0.5 + g * 0.35 + b * 0.15) / 212));
        nr = Math.min(255, Math.round(skinRgb.r * lum));
        ng = Math.min(255, Math.round(skinRgb.g * lum));
        nb = Math.min(255, Math.round(skinRgb.b * lum));
      }
      // 6) Recolorear color de CABELLO (naturales + fantasía de la Tienda!)
      else if (isBrownHair) {
        const lum = Math.min(1.32, Math.max(0.42, (r * 0.55 + g * 0.3 + b * 0.15) / 96));
        nr = Math.min(255, Math.round(hairRgb.r * lum));
        ng = Math.min(255, Math.round(hairRgb.g * lum));
        nb = Math.min(255, Math.round(hairRgb.b * lum));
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

function getCachedRecolor(
  slot: RawSheetData,
  cache: Map<string, HTMLCanvasElement>,
  url: string,
  targetW: number,
  jerseyHex: string,
  shortsHex: string,
  skinHex: string,
  hairHex: string,
  isKeeper: boolean,
  pixelated = false
): HTMLCanvasElement | null {
  if (!ensureSheetLoaded(slot, url, targetW, pixelated)) return null;
  const key = `${jerseyHex.toLowerCase()}|${shortsHex.toLowerCase()}|${skinHex.toLowerCase()}|${hairHex.toLowerCase()}|${isKeeper ? 'gk' : 'fp'}`;
  let cached = cache.get(key);
  if (!cached) {
    if (cache.size > 140) cache.clear();
    const built = buildRecoloredCanvas(slot, jerseyHex, shortsHex, skinHex, hairHex, isKeeper);
    if (!built) return null;
    cache.set(key, built);
    cached = built;
  }
  return cached;
}

function getMainSheet(jerseyHex: string, shortsHex: string, skinHex: string, hairHex: string, isKeeper: boolean): HTMLCanvasElement | null {
  return getCachedRecolor(mainRaw, mainSheetCache, './assets/player_chibi_sheet.jpg', 720, jerseyHex, shortsHex, skinHex, hairHex, isKeeper);
}

function getRun8Sheet(
  isFemale: boolean,
  jerseyHex: string,
  shortsHex: string,
  skinHex: string,
  hairHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  const raw = isFemale ? femaleRun8Raw : run8Raw;
  const cache = isFemale ? femaleRun8SheetCache : run8SheetCache;
  const url = isFemale ? './assets/player_chibi_female_run8.png' : './assets/player_chibi_run8.png';
  return getCachedRecolor(raw, cache, url, 1120, jerseyHex, shortsHex, skinHex, hairHex, isKeeper);
}

function getActionsSheet(jerseyHex: string, shortsHex: string, skinHex: string, hairHex: string, isKeeper: boolean): HTMLCanvasElement | null {
  return getCachedRecolor(actionsRaw, actionsSheetCache, './assets/player_chibi_actions_sheet.jpg', 720, jerseyHex, shortsHex, skinHex, hairHex, isKeeper);
}

function getHurricane8Sheet(jerseyHex: string, shortsHex: string, skinHex: string, hairHex: string, isKeeper: boolean): HTMLCanvasElement | null {
  return getCachedRecolor(hurricane8Raw, hurricane8SheetCache, './assets/player_chibi_hurricane8.png', 1120, jerseyHex, shortsHex, skinHex, hairHex, isKeeper);
}

function getFemaleSheet(jerseyHex: string, shortsHex: string, skinHex: string, hairHex: string, isKeeper: boolean): HTMLCanvasElement | null {
  return getCachedRecolor(femaleRaw, femaleSheetCache, './assets/player_chibi_female_sheet.jpg', 720, jerseyHex, shortsHex, skinHex, hairHex, isKeeper);
}

function getFemaleActionsSheet(jerseyHex: string, shortsHex: string, skinHex: string, hairHex: string, isKeeper: boolean): HTMLCanvasElement | null {
  return getCachedRecolor(femaleActionsRaw, femaleActionsSheetCache, './assets/player_chibi_female_actions_sheet.jpg', 720, jerseyHex, shortsHex, skinHex, hairHex, isKeeper);
}

function getPixelSheet(
  isFemale: boolean,
  jerseyHex: string,
  shortsHex: string,
  skinHex: string,
  hairHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  const raw = isFemale ? pixelFemaleRaw : pixelMaleRaw;
  const cache = isFemale ? pixelFemaleSheetCache : pixelMaleSheetCache;
  const url = isFemale ? './assets/player_pixel_female_sheet.png' : './assets/player_pixel_male_sheet.png';
  // Resolución retro 16-bit nítida (216px -> 72px por celda) sin suavizado para que se note bien el estilo pixelado frente al 2D HD!
  return getCachedRecolor(raw, cache, url, 216, jerseyHex, shortsHex, skinHex, hairHex, isKeeper, true);
}

function getPixelRun8Sheet(
  isFemale: boolean,
  jerseyHex: string,
  shortsHex: string,
  skinHex: string,
  hairHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  const raw = isFemale ? pixelRun8FemaleRaw : pixelRun8MaleRaw;
  const cache = isFemale ? pixelRun8FemaleCache : pixelRun8MaleCache;
  const url = isFemale ? './assets/player_chibi_female_run8.png' : './assets/player_chibi_run8.png';
  // 8 cuadros × 50px = 400px -> misma densidad de píxel retro que la hoja base (~45px de altura real de muñeco)!
  return getCachedRecolor(raw, cache, url, 400, jerseyHex, shortsHex, skinHex, hairHex, isKeeper, true);
}

function getPixelActionsSheet(
  isFemale: boolean,
  jerseyHex: string,
  shortsHex: string,
  skinHex: string,
  hairHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  const raw = isFemale ? pixelActionsFemaleRaw : pixelActionsMaleRaw;
  const cache = isFemale ? pixelActionsFemaleCache : pixelActionsMaleCache;
  const url = isFemale ? './assets/player_chibi_female_actions_sheet.jpg' : './assets/player_chibi_actions_sheet.jpg';
  return getCachedRecolor(raw, cache, url, 216, jerseyHex, shortsHex, skinHex, hairHex, isKeeper, true);
}

function getPixelHurricane8Sheet(
  jerseyHex: string,
  shortsHex: string,
  skinHex: string,
  hairHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  return getCachedRecolor(
    pixelHurricane8MaleRaw,
    pixelHurricane8MaleCache,
    './assets/player_chibi_hurricane8.png',
    400,
    jerseyHex,
    shortsHex,
    skinHex,
    hairHex,
    isKeeper,
    true
  );
}

function getBaldSheet(
  isFemale: boolean,
  isPixelMode: boolean,
  jerseyHex: string,
  shortsHex: string,
  skinHex: string,
  hairHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  const raw = isFemale
    ? isPixelMode
      ? pixelFemaleBaldRaw
      : femaleBaldRaw
    : isPixelMode
      ? pixelMaleBaldRaw
      : maleBaldRaw;
  const cache = isFemale
    ? isPixelMode
      ? pixelFemaleBaldCache
      : femaleBaldSheetCache
    : isPixelMode
      ? pixelMaleBaldCache
      : maleBaldSheetCache;
  const url = isFemale
    ? './assets/player_chibi_female_bald_sheet.jpg'
    : './assets/player_chibi_male_bald_sheet.jpg';
  return getCachedRecolor(
    raw,
    cache,
    url,
    isPixelMode ? 216 : 720,
    jerseyHex,
    shortsHex,
    skinHex,
    hairHex,
    isKeeper,
    isPixelMode
  );
}

function getBaldRun8Sheet(
  isFemale: boolean,
  isPixelMode: boolean,
  jerseyHex: string,
  shortsHex: string,
  skinHex: string,
  hairHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  const raw = isFemale
    ? isPixelMode
      ? pixelFemaleBaldRun8Raw
      : femaleBaldRun8Raw
    : isPixelMode
      ? pixelMaleBaldRun8Raw
      : maleBaldRun8Raw;
  const cache = isFemale
    ? isPixelMode
      ? pixelFemaleBaldRun8Cache
      : femaleBaldRun8Cache
    : isPixelMode
      ? pixelMaleBaldRun8Cache
      : maleBaldRun8Cache;
  const url = isFemale
    ? './assets/player_chibi_female_bald_run8.png'
    : './assets/player_chibi_male_bald_run8.png';
  return getCachedRecolor(
    raw,
    cache,
    url,
    isPixelMode ? 400 : 1120,
    jerseyHex,
    shortsHex,
    skinHex,
    hairHex,
    isKeeper,
    isPixelMode
  );
}

function getBaldHurricane8Sheet(
  isFemale: boolean,
  isPixelMode: boolean,
  jerseyHex: string,
  shortsHex: string,
  skinHex: string,
  hairHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  const raw = isFemale
    ? isPixelMode
      ? pixelFemaleBaldHurricane8Raw
      : femaleBaldHurricane8Raw
    : isPixelMode
      ? pixelMaleBaldHurricane8Raw
      : maleBaldHurricane8Raw;
  const cache = isFemale
    ? isPixelMode
      ? pixelFemaleBaldHurricane8Cache
      : femaleBaldHurricane8Cache
    : isPixelMode
      ? pixelMaleBaldHurricane8Cache
      : maleBaldHurricane8Cache;
  const url = isFemale
    ? './assets/player_chibi_female_bald_hurricane8.png'
    : './assets/player_chibi_male_bald_hurricane8.png';
  return getCachedRecolor(
    raw,
    cache,
    url,
    isPixelMode ? 400 : 1120,
    jerseyHex,
    shortsHex,
    skinHex,
    hairHex,
    isKeeper,
    isPixelMode
  );
}

function getBaldActionsSheet(
  isFemale: boolean,
  isPixelMode: boolean,
  jerseyHex: string,
  shortsHex: string,
  skinHex: string,
  hairHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  const raw = isFemale
    ? isPixelMode
      ? pixelFemaleBaldActionsRaw
      : femaleBaldActionsRaw
    : isPixelMode
      ? pixelMaleBaldActionsRaw
      : maleBaldActionsRaw;
  const cache = isFemale
    ? isPixelMode
      ? pixelFemaleBaldActionsCache
      : femaleBaldActionsCache
    : isPixelMode
      ? pixelMaleBaldActionsCache
      : maleBaldActionsCache;
  const url = isFemale
    ? './assets/player_chibi_female_bald_actions_sheet.jpg'
    : './assets/player_chibi_male_bald_actions_sheet.jpg';
  return getCachedRecolor(
    raw,
    cache,
    url,
    isPixelMode ? 216 : 720,
    jerseyHex,
    shortsHex,
    skinHex,
    hairHex,
    isKeeper,
    isPixelMode
  );
}

/** Recolorea una hoja de peinados ilustrados 2D HD (chroma verde + teñido al color de pelo elegido en Tienda) */
function getHairOverlaySheet(
  isFemale: boolean,
  isPixelMode: boolean,
  hairHex: string
): HTMLCanvasElement | null {
  const raw = isFemale
    ? isPixelMode
      ? pixelHairFemaleRaw
      : hairFemaleRaw
    : isPixelMode
      ? pixelHairMaleRaw
      : hairMaleRaw;
  const cache = isFemale
    ? isPixelMode
      ? pixelHairFemaleCache
      : hairFemaleSheetCache
    : isPixelMode
      ? pixelHairMaleCache
      : hairMaleSheetCache;
  const url = isFemale ? './assets/hairstyles_female_sheet.jpg' : './assets/hairstyles_male_sheet.jpg';
  if (!ensureSheetLoaded(raw, url, isPixelMode ? 216 : 600, isPixelMode)) return null;

  const key = hairHex.toLowerCase();
  const hit = cache.get(key);
  if (hit) return hit;
  if (cache.size > 40) cache.clear();
  if (!raw.pixels) return null;

  const { w, h } = raw;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const src = raw.pixels.data;
  const out = ctx.createImageData(w, h);
  const dst = out.data;
  const hairRgb = hexToRgb(hairHex);

  for (let i = 0; i < src.length; i += 4) {
    const r = src[i];
    const g = src[i + 1];
    const b = src[i + 2];

    // Eliminar fondo verde puro (#00FF00) y halo verde de antialiasing
    if (g > 115 && g - r > 32 && g - b > 32) {
      dst[i + 3] = 0;
      continue;
    }

    // Mantener contornos negros/muy oscuros nítidos y recolorear el cuerpo castaño del peinado
    const maxCh = Math.max(r, g, b);
    if (maxCh < 48) {
      dst[i] = r;
      dst[i + 1] = g;
      dst[i + 2] = b;
      dst[i + 3] = 255;
    } else {
      const lum = Math.min(1.38, Math.max(0.36, (r * 0.55 + g * 0.3 + b * 0.15) / 102));
      dst[i] = Math.min(255, Math.round(hairRgb.r * lum));
      dst[i + 1] = Math.min(255, Math.round(hairRgb.g * lum));
      dst[i + 2] = Math.min(255, Math.round(hairRgb.b * lum));
      dst[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  cache.set(key, canvas);
  return canvas;
}

const CUSTOM_MALE_HAIRS = new Set(['bald', 'receding', 'afro', 'mohawk', 'dreads', 'quiff', 'mullet']);
const CUSTOM_FEMALE_HAIRS = new Set(['bald', 'ponytail', 'long', 'pigtails', 'bun', 'braids', 'afro']);

type BakedSlotKind = 'base' | 'actions' | 'run8' | 'hurricane8';

interface BakedHairBundleConfig {
  base: string;
  actions: string;
  run8: string;
  hurricane8: string;
}

/**
 * Cortes de cabello "horneados" 2D HD completos (4 hojas nativas por corte: base 3x2, acciones 3x2, carrera 8x1 y batidora 8x1).
 * Al estar dibujados en castaño base, el shader recolorea automáticamente a CUALQUIER color de pelo elegido en la Tienda!
 */
const BAKED_HAIR_URLS: Record<string, BakedHairBundleConfig> = {
  'male:afro': {
    base: './assets/player_chibi_male_afro_sheet.jpg',
    actions: './assets/player_chibi_male_afro_actions_sheet.jpg',
    run8: './assets/player_chibi_male_afro_run8.jpg',
    hurricane8: './assets/player_chibi_male_afro_hurricane8.jpg',
  },
  'male:mohawk': {
    base: './assets/player_chibi_male_mohawk_sheet.jpg',
    actions: './assets/player_chibi_male_mohawk_actions_sheet.jpg',
    run8: './assets/player_chibi_male_mohawk_run8.jpg',
    hurricane8: './assets/player_chibi_male_mohawk_hurricane8.jpg',
  },
  'male:dreads': {
    base: './assets/player_chibi_male_dreads_sheet.jpg',
    actions: './assets/player_chibi_male_dreads_actions_sheet.jpg',
    run8: './assets/player_chibi_male_dreads_run8.jpg',
    hurricane8: './assets/player_chibi_male_dreads_hurricane8.jpg',
  },
  'male:receding': {
    base: './assets/player_chibi_male_receding_sheet.jpg',
    actions: './assets/player_chibi_male_receding_actions_sheet.jpg',
    run8: './assets/player_chibi_male_receding_run8.jpg',
    hurricane8: './assets/player_chibi_male_receding_hurricane8.jpg',
  },
};

const bakedRawRegistry = new Map<string, RawSheetData>();
const bakedCacheRegistry = new Map<string, Map<string, HTMLCanvasElement>>();

function getBakedHairKey(cosmetics: RenderablePlayer['cosmetics']): string | null {
  const hs = cosmetics.hairStyle;
  if (!hs) return null;
  const g = cosmetics.gender === 'female' ? 'female' : 'male';
  const key = `${g}:${hs}`;
  return key in BAKED_HAIR_URLS ? key : null;
}

function getBakedHairSheet(
  bakedKey: string,
  kind: BakedSlotKind,
  isPixelMode: boolean,
  jerseyHex: string,
  shortsHex: string,
  skinHex: string,
  hairHex: string,
  isKeeper: boolean
): HTMLCanvasElement | null {
  const cfg = BAKED_HAIR_URLS[bakedKey];
  if (!cfg) return null;
  const regKey = `${bakedKey}|${kind}|${isPixelMode ? 'px' : 'hd'}`;
  let raw = bakedRawRegistry.get(regKey);
  if (!raw) {
    const isStrip = kind === 'run8' || kind === 'hurricane8';
    raw = { img: null, loaded: false, pixels: null, w: 0, h: 0, cols: isStrip ? 8 : 3, rows: isStrip ? 1 : 2, chroma: 'green' };
    bakedRawRegistry.set(regKey, raw);
  }
  let cache = bakedCacheRegistry.get(regKey);
  if (!cache) {
    cache = new Map<string, HTMLCanvasElement>();
    bakedCacheRegistry.set(regKey, cache);
  }
  const isStrip = kind === 'run8' || kind === 'hurricane8';
  const targetW = isStrip ? (isPixelMode ? 400 : 1120) : isPixelMode ? 216 : 720;
  return getCachedRecolor(
    raw,
    cache,
    cfg[kind],
    targetW,
    jerseyHex,
    shortsHex,
    skinHex,
    hairHex,
    isKeeper,
    isPixelMode
  );
}

function usesCustomBaldBaseCosmetics(cosmetics: RenderablePlayer['cosmetics']): boolean {
  if (getBakedHairKey(cosmetics)) return false;
  const hs = cosmetics.hairStyle;
  if (!hs) return false;
  return cosmetics.gender === 'female'
    ? CUSTOM_FEMALE_HAIRS.has(hs)
    : CUSTOM_MALE_HAIRS.has(hs);
}

function usesCustomBaldBase(p: RenderablePlayer): boolean {
  return usesCustomBaldBaseCosmetics(p.cosmetics);
}

/**
 * Dibuja al jugador en modo RETRO PIXEL-ART 16-BIT (SNES/GBA) reutilizando automáticamente
 * los ciclos fluidos de 8 cuadros (Google Flow), la batidora 360° y las 6 poses de acción en versión pixelada nítida!
 */
export function drawPixelArtSprite(ctx: CanvasRenderingContext2D, p: RenderablePlayer): boolean {
  return renderPlayerSpriteInternal(ctx, p, true);
}

/**
 * Dibuja al jugador con su CUERPO COMPLETO ILUSTRADO Chibi-Anime 2D HD:
 * - Carrera fluida de 8 cuadros reales (player_chibi_run8.png / player_chibi_female_run8.png)
 * - Hojas Femeninas dedicadas (base + 6 poses de acción)
 * - Hoja de Poses de Acción Masculina (Agarrón, Batidora, Celebración, Rodilla, Chilena, Cabezazo)
 * - Recoloreo automático de las 16 selecciones + traje de arquero manga larga, guantes y licra!
 */
export function drawChibiSprite(ctx: CanvasRenderingContext2D, p: RenderablePlayer): boolean {
  return renderPlayerSpriteInternal(ctx, p, false);
}

function renderPlayerSpriteInternal(
  ctx: CanvasRenderingContext2D,
  p: RenderablePlayer,
  isPixelMode: boolean
): boolean {
  const isFemale = p.cosmetics.gender === 'female';
  const skinHex = p.cosmetics.skin || '#f1c27d';
  const hairHex = p.cosmetics.hairColor || '#451a03';
  const bakedKey = getBakedHairKey(p.cosmetics);
  const useBald = !bakedKey && usesCustomBaldBase(p);
  const baldSheet = useBald
    ? getBaldSheet(isFemale, isPixelMode, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
    : null;
  const mainSheet = bakedKey
    ? getBakedHairSheet(bakedKey, 'base', isPixelMode, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
    : baldSheet
      ? baldSheet
      : isPixelMode
        ? getPixelSheet(false, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
        : getMainSheet(p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper);
  // ¡Si usa corte horneado completo (ej. Afro 2D HD) o base calva, cargamos su tira de 8 cuadros nativa!
  const run8Sheet = bakedKey
    ? getBakedHairSheet(bakedKey, 'run8', isPixelMode, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
    : baldSheet
      ? getBaldRun8Sheet(isFemale, isPixelMode, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
      : isPixelMode
        ? getPixelRun8Sheet(isFemale, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
        : getRun8Sheet(isFemale, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper);
  const actionsSheet = bakedKey
    ? getBakedHairSheet(bakedKey, 'actions', isPixelMode, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
    : baldSheet
      ? getBaldActionsSheet(isFemale, isPixelMode, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
      : isPixelMode
        ? getPixelActionsSheet(isFemale, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
        : isFemale
          ? getFemaleActionsSheet(p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
          : getActionsSheet(p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper);
  const hurricane8Sheet = bakedKey
    ? getBakedHairSheet(bakedKey, 'hurricane8', isPixelMode, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
    : baldSheet
      ? getBaldHurricane8Sheet(isFemale, isPixelMode, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
      : !isFemale
        ? isPixelMode
          ? getPixelHurricane8Sheet(p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
          : getHurricane8Sheet(p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
        : null;
  const femaleSheet = isFemale
    ? bakedKey
      ? mainSheet
      : baldSheet
        ? baldSheet
        : isPixelMode
          ? getPixelSheet(true, p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
          : getFemaleSheet(p.cosmetics.jerseyPrimary, p.cosmetics.shortsColor, skinHex, hairHex, p.isKeeper)
    : null;
  if (!mainSheet) return false;

  // ¡AURAS COMBINABLES: funcionan con CUALQUIER avatar (Pixel-Art 8-bit o 2D HD) cuando el capitán equipa un Aura!
  // También soporta skinStyle legacy ('hd_ego', 'hd_crimson', 'hd_legend', 'hd_instinct', 'hd_glitch') para preview-cargas.html!
  const resolvedAura =
    p.cosmetics.auraStyle !== undefined
      ? p.cosmetics.auraStyle
      : p.cosmetics.skinStyle === 'hd_ego'
        ? 'purple'
        : p.cosmetics.skinStyle === 'hd_crimson'
          ? 'crimson'
          : p.cosmetics.skinStyle === 'hd_legend'
            ? 'legend'
            : p.cosmetics.skinStyle === 'hd_instinct'
              ? 'instinct'
              : p.cosmetics.skinStyle === 'hd_glitch'
                ? 'glitch'
                : p.cosmetics.skinStyle === 'hd'
                  ? 'blue'
                  : 'none';
  const showDbzKi =
    p.isUserTeam &&
    p.isCaptain &&
    p.state !== 'ko' &&
    p.state !== 'thrown' &&
    resolvedAura !== 'none';
  const isEgoKi = resolvedAura === 'purple';
  const isCrimsonKi = resolvedAura === 'crimson';
  const isLegendKi = resolvedAura === 'legend';
  const isInstinctKi = resolvedAura === 'instinct';
  const isGlitchKi = resolvedAura === 'glitch';
  if (showDbzKi) {
    if (isEgoKi) {
      drawUltraEgoKiBack(ctx);
    } else if (isCrimsonKi) {
      drawCrimsonFuryKiBack(ctx);
    } else if (isInstinctKi) {
      drawUltraInstinctKiBack(ctx);
    } else if (isGlitchKi) {
      drawGlitchKiBack(ctx);
    } else {
      drawDbzKiBack(ctx, isLegendKi);
    }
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
  // Todos los cortes horneados mantienen exactamente la misma altura real de cuerpo (31.5px) que el jugador estándar!
  let drawH = 34.4;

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
  } else if (p.state === 'hurricane' && hurricane8Sheet) {
    // ¡BATIDORA 360° REAL DE 8 CUADROS EXTRAÍDA DE GOOGLE FLOW (giro completo frente -> perfil -> espalda -> frente)!
    activeSheet = hurricane8Sheet;
    usedFemaleSheet = isFemale;
    cellW = hurricane8Sheet.width / 8;
    cellH = hurricane8Sheet.height;
    col = Math.floor(p.animTime * 22) % 8;
    row = 0;
    drawH = bakedKey ? 34.4 : baldSheet ? 38.0 : 34;
    offsetY = -2;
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
    if (p.isKeeper) {
      // ¡Volada horizontal de arquero hacia los palos!
      rot = (p.vy ?? 0) < -10 ? -0.95 : (p.vy ?? 0) > 10 ? 0.95 : -0.75;
      scaleX = 1.16;
      scaleY = 0.92;
      offsetY = -5;
    } else {
      rot = -0.22;
      offsetY = -4;
    }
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
    // Calibración exacta por fillRatio real (Afro base=0.916, run8=0.923 -> 34.1px = idéntico 31.5px real parado y corriendo!)
    drawH = bakedKey ? 34.1 : baldSheet ? 38.2 : isFemale ? 35.6 : 32.5;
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
  ctx.imageSmoothingEnabled = !isPixelMode;
  ctx.translate(0, offsetY);
  ctx.scale(scaleX, scaleY);
  if (rot !== 0) {
    ctx.translate(0, -drawH * 0.45);
    ctx.rotate(rot);
    ctx.translate(0, drawH * 0.45);
  }

  // ¡Aura pegada EXACTAMENTE a la silueta real del personaje (cabeza, brazos, piernas) para Épico 2, Épico 3 e Instinto Supremo!
  if (showDbzKi && (isEgoKi || isCrimsonKi || isInstinctKi)) {
    drawTintedSilhouetteAura(
      ctx,
      activeSheet,
      col * cellW,
      row * cellH,
      cellW,
      cellH,
      drawW,
      drawH,
      isEgoKi ? 'purple' : isCrimsonKi ? 'crimson' : 'instinct'
    );
  }

  // ¡AUTO-HEAD ANCHOR: obtenemos las coordenadas EXACTAS del cráneo real de la celda actual (col, row)!
  const activeRawSlot: RawSheetData | null = (() => {
    if (baldSheet) {
      if (run8Sheet && activeSheet === run8Sheet) {
        return isFemale
          ? isPixelMode ? pixelFemaleBaldRun8Raw : femaleBaldRun8Raw
          : isPixelMode ? pixelMaleBaldRun8Raw : maleBaldRun8Raw;
      }
      if (hurricane8Sheet && activeSheet === hurricane8Sheet) {
        return isFemale
          ? isPixelMode ? pixelFemaleBaldHurricane8Raw : femaleBaldHurricane8Raw
          : isPixelMode ? pixelMaleBaldHurricane8Raw : maleBaldHurricane8Raw;
      }
      if (actionsSheet && activeSheet === actionsSheet) {
        return isFemale
          ? isPixelMode ? pixelFemaleBaldActionsRaw : femaleBaldActionsRaw
          : isPixelMode ? pixelMaleBaldActionsRaw : maleBaldActionsRaw;
      }
      return isFemale
        ? isPixelMode ? pixelFemaleBaldRaw : femaleBaldRaw
        : isPixelMode ? pixelMaleBaldRaw : maleBaldRaw;
    }
    return null;
  })();

  const cellAnchor = activeRawSlot?.headAnchors?.[row * activeRawSlot.cols + col] ?? null;
  const autoHead = cellAnchor
    ? {
        skullX: -drawW / 2 + cellAnchor.cxNorm * drawW,
        skullTopY: -drawH + 2 + cellAnchor.topYNorm * drawH,
        headW: cellAnchor.headWNorm * drawW,
      }
    : null;

  // ¡Capa TRASERA del peinado (pelo largo, rastas, mullet) DETRÁS de la cara y hombros para que nunca tape el rostro!
  const usingBaldRun8 = Boolean(baldSheet && run8Sheet && activeSheet === run8Sheet);
  const needsBaldHairOverlay = Boolean(baldSheet && p.cosmetics.hairStyle !== 'bald');
  if (needsBaldHairOverlay) {
    drawIllustratedHairOverlay(ctx, p, isPixelMode, hairHex, 'back', usingBaldRun8, autoHead);
  }

  if (showDbzKi && isGlitchKi) {
    // ¡GLITCH CYBER REAL: Clones fantasma RGB (cian izq / magenta der) + cortes horizontales desplazándose a los lados!
    drawGlitchSlicedPlayer(
      ctx,
      activeSheet,
      col * cellW,
      row * cellH,
      cellW,
      cellH,
      drawW,
      drawH
    );
  } else {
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
  }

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

  // ¡PEINADO ILUSTRADO 2D HD / PIXEL-ART (capa frontal / flequillo) sobre la base calva!
  if (needsBaldHairOverlay) {
    drawIllustratedHairOverlay(ctx, p, isPixelMode, hairHex, 'front', usingBaldRun8, autoHead);
  }

  // Accesorios (corona, gorra, gafas, banda, moño) y barbas 2D HD sobre la cabeza!
  drawSpriteHeadCosmetics(ctx, p, autoHead);

  ctx.restore();

  // ¡EFECTOS DE KI AL FRENTE: Rayos SSJ2 (Épico 1 / Legendario), Tribales Morados (Épico 2) o Furia Roja-Negra (Épico 3)!
  if (showDbzKi) {
    if (isEgoKi) {
      drawUltraEgoKiFront(ctx);
    } else if (isCrimsonKi) {
      drawCrimsonFuryKiFront(ctx);
    } else if (isInstinctKi) {
      drawUltraInstinctKiFront(ctx);
    } else if (isGlitchKi) {
      drawGlitchKiFront(ctx);
    } else {
      drawDbzKiLightningFront(ctx, isLegendKi);
    }
  }

  return true;
}

let auraMaskCanvas: HTMLCanvasElement | null = null;
let auraMaskCtx: CanvasRenderingContext2D | null = null;

/**
 * Dibuja un aura brillante que rodea y sigue EXACTAMENTE la silueta real del cuerpo del personaje
 * (cabeza, cabello, brazos y piernas en movimiento — nunca un círculo!).
 */
function drawTintedSilhouetteAura(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  drawW: number,
  drawH: number,
  tone: 'purple' | 'crimson' | 'instinct'
): void {
  if (!auraMaskCanvas) {
    auraMaskCanvas = document.createElement('canvas');
    auraMaskCanvas.width = 96;
    auraMaskCanvas.height = 96;
    auraMaskCtx = auraMaskCanvas.getContext('2d');
  }
  if (!auraMaskCtx || !auraMaskCanvas) return;

  const now = performance.now() / 1000;
  const pulse = 1 + Math.sin(now * 10) * 0.03;
  const mw = auraMaskCanvas.width;
  const mh = auraMaskCanvas.height;

  // 1. Extraer la silueta exacta del frame actual y teñirla según el aura
  auraMaskCtx.clearRect(0, 0, mw, mh);
  auraMaskCtx.globalCompositeOperation = 'source-over';
  auraMaskCtx.drawImage(sheet, sx, sy, sw, sh, 0, 0, mw, mh);
  auraMaskCtx.globalCompositeOperation = 'source-in';
  auraMaskCtx.fillStyle = tone === 'purple' ? '#9333ea' : tone === 'instinct' ? '#e0f2fe' : '#fca5a5';
  auraMaskCtx.fillRect(0, 0, mw, mh);
  auraMaskCtx.globalCompositeOperation = 'source-over';

  const outerGlow = tone === 'purple' ? '#7e22ce' : tone === 'instinct' ? '#818cf8' : '#ef4444';
  const innerGlow = tone === 'purple' ? '#d946ef' : tone === 'instinct' ? '#ffffff' : '#fef08a';

  ctx.save();
  // Anclamos la base del aura exactamente a la altura del piso/pies (y = 2) para que NUNCA baje del suelo!
  const floorY = 2;

  // Capa exterior amplia morado oscuro-intenso rodeando toda la figura hacia arriba y los lados
  const outerScaleX = (tone === 'purple' ? 1.40 : 1.26) * pulse;
  const outerScaleY = (tone === 'purple' ? 1.24 : 1.16) * pulse;
  const ow = drawW * outerScaleX;
  const oh = drawH * outerScaleY;
  ctx.shadowColor = outerGlow;
  ctx.shadowBlur = tone === 'purple' ? 14 : 11;
  ctx.globalAlpha = tone === 'purple' ? 0.80 : 0.72;
  ctx.drawImage(auraMaskCanvas, 0, 0, mw, mh, -ow / 2, floorY - oh, ow, oh);

  // Capa intermedia intensa pegada al contorno del cuerpo (anclada al piso igual)
  const midScaleX = (tone === 'purple' ? 1.22 : 1.13) * pulse;
  const midScaleY = (tone === 'purple' ? 1.12 : 1.07) * pulse;
  const midW = drawW * midScaleX;
  const midH = drawH * midScaleY;
  ctx.shadowColor = innerGlow;
  ctx.shadowBlur = tone === 'purple' ? 7.5 : 5.5;
  ctx.globalAlpha = tone === 'purple' ? 0.90 : 0.88;
  ctx.drawImage(auraMaskCanvas, 0, 0, mw, mh, -midW / 2, floorY - midH, midW, midH);
  ctx.restore();
}

/** Dibuja 4 variantes distintas de llamas tribales curvas con puntas afiladas (estilo Ultra Ego!) */
function drawTribalFlame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle: number,
  flipX: number,
  alpha: number,
  fillCol: string,
  glowCol: string,
  variant = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale * flipX, scale);
  ctx.globalAlpha = alpha;
  ctx.shadowColor = glowCol;
  ctx.shadowBlur = 5.5;
  ctx.fillStyle = fillCol;

  ctx.beginPath();
  const v = ((variant % 4) + 4) % 4;
  if (v === 0) {
    // Variante 0: Tribal garra en C con púa lateral y gancho inferior
    ctx.moveTo(-1.2, 4.2);
    ctx.bezierCurveTo(-4.8, 2.2, -5.2, -2.5, -1.6, -5.4);
    ctx.quadraticCurveTo(-0.2, -6.5, 2.2, -7.2);
    ctx.bezierCurveTo(0.4, -4.4, 0.8, -2.2, 3.2, -1.8);
    ctx.bezierCurveTo(1.2, -0.4, 0.6, 1.5, 2.4, 3.2);
    ctx.bezierCurveTo(0.2, 2.6, -0.4, 3.5, -1.2, 4.2);
  } else if (v === 1) {
    // Variante 1: Tribal serpiente en S con doble curva fluida y puntas gemelas
    ctx.moveTo(-3.4, 4.8);
    ctx.bezierCurveTo(-0.5, 3.6, 2.8, 1.8, 1.8, -0.6);
    ctx.bezierCurveTo(0.8, -2.8, -3.2, -3.2, -2.2, -6.6);
    ctx.quadraticCurveTo(-0.2, -4.4, 1.6, -5.2);
    ctx.bezierCurveTo(0.4, -2.6, 4.2, -1.2, 3.6, 1.8);
    ctx.bezierCurveTo(3.0, 4.2, -0.4, 5.4, -3.4, 4.8);
  } else if (v === 2) {
    // Variante 2: Tribal cuerno bifurcado (dos puntas afiladas en horquilla)
    ctx.moveTo(-1.0, 4.6);
    ctx.bezierCurveTo(-3.6, 2.2, -4.8, -0.8, -3.6, -5.4);
    ctx.quadraticCurveTo(-2.0, -2.2, -0.4, -2.4);
    ctx.bezierCurveTo(0.4, -4.4, 2.0, -6.2, 4.2, -6.0);
    ctx.bezierCurveTo(2.4, -3.2, 2.2, -0.8, 3.4, 1.6);
    ctx.bezierCurveTo(1.4, 1.0, 0.4, 2.8, -1.0, 4.6);
  } else {
    // Variante 3: Tribal espiral/remolino compacto con cola afilada
    ctx.moveTo(-4.0, 2.0);
    ctx.bezierCurveTo(-4.6, -1.8, -1.2, -5.2, 2.8, -4.4);
    ctx.bezierCurveTo(5.0, -3.8, 5.2, -0.6, 2.6, 0.6);
    ctx.quadraticCurveTo(3.6, -1.6, 1.4, -2.4);
    ctx.bezierCurveTo(-1.0, -3.0, -2.2, -0.4, -0.6, 1.8);
    ctx.bezierCurveTo(0.4, 3.2, 2.6, 3.2, 3.8, 4.4);
    ctx.bezierCurveTo(0.6, 4.8, -3.4, 4.4, -4.0, 2.0);
  }
  ctx.closePath();
  ctx.fill();

  // Contorno fino neón alrededor del tribal
  ctx.strokeStyle = glowCol;
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.restore();
}

interface EgoOrbitTribal {
  yBase: number;
  rx: number;
  ry: number;
  speed: number;
  phase: number;
  variant: number;
  scale: number;
  flip: number;
  isMagenta: boolean;
}

const EGO_ORBIT_TRIBALS: EgoOrbitTribal[] = [
  { yBase: -27, rx: 14.5, ry: 4.2, speed: 2.4, phase: 0.0, variant: 0, scale: 0.82, flip: 1, isMagenta: false },
  { yBase: -22, rx: 16.0, ry: 4.8, speed: -2.1, phase: 1.5, variant: 1, scale: 0.88, flip: -1, isMagenta: false },
  { yBase: -15, rx: 15.0, ry: 4.4, speed: 2.7, phase: 3.1, variant: 2, scale: 0.84, flip: 1, isMagenta: false },
  { yBase: -9, rx: 13.8, ry: 3.8, speed: -2.5, phase: 4.6, variant: 3, scale: 0.78, flip: -1, isMagenta: false },
  { yBase: -25, rx: 11.8, ry: 3.5, speed: 3.1, phase: 2.2, variant: 2, scale: 0.72, flip: -1, isMagenta: true },
  { yBase: -12, rx: 12.2, ry: 3.6, speed: -2.9, phase: 5.3, variant: 0, scale: 0.74, flip: 1, isMagenta: true },
  { yBase: -18, rx: 16.5, ry: 5.0, speed: 1.9, phase: 0.9, variant: 3, scale: 0.8, flip: 1, isMagenta: false },
];

/** Dibuja los tribales que orbitan 360° alrededor del personaje (capa trasera o delantera según profundidad Z) */
function drawUltraEgoOrbitingTribals(ctx: CanvasRenderingContext2D, frontPass: boolean): void {
  const now = performance.now() / 1000;
  for (let i = 0; i < EGO_ORBIT_TRIBALS.length; i++) {
    const tr = EGO_ORBIT_TRIBALS[i];
    const ang = now * tr.speed + tr.phase;
    const depth = Math.sin(ang); // < 0 detrás del cuerpo, >= 0 delante del cuerpo
    if (frontPass ? depth < 0 : depth >= 0) continue;

    const x = Math.cos(ang) * tr.rx;
    const y = tr.yBase + depth * tr.ry + Math.sin(now * 5 + i) * 1.1;
    // Más grande y nítido cuando pasa por delante, ligeramente más pequeño detrás
    const depthScale = tr.scale * (0.86 + depth * 0.18);
    const alpha = frontPass ? 0.92 : 0.78;
    const tangentRot = Math.cos(ang) * 0.45 * Math.sign(tr.speed) + Math.sin(now * 4 + i) * 0.2;

    drawTribalFlame(
      ctx,
      x,
      y,
      depthScale,
      tangentRot,
      tr.flip,
      alpha,
      tr.isMagenta ? 'rgba(217, 70, 239, 0.84)' : '#18032e',
      tr.isMagenta ? '#f5d0fe' : '#e879f9',
      tr.variant
    );
  }
}

/** Aura Épico 2 (Ultra Ego Morado): tribales variados orbitando por detrás del personaje */
function drawUltraEgoKiBack(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  drawUltraEgoOrbitingTribals(ctx, false);
  ctx.restore();
}

/** Efectos frontales de Épico 2 (Ultra Ego Morado): tribales orbitando al frente + anillito y chispas magenta */
function drawUltraEgoKiFront(ctx: CanvasRenderingContext2D): void {
  const now = performance.now() / 1000;
  ctx.save();

  // 1. Tribales pasando por delante en su órbita 360°
  drawUltraEgoOrbitingTribals(ctx, true);

  // 2. Anillito de energía fucsia-blanco orbitando alrededor
  const ringAng = now * 2.2 + 0.8;
  const ringX = Math.cos(ringAng) * 13.5;
  const ringY = -18 + Math.sin(ringAng) * 4.5;
  ctx.save();
  ctx.globalAlpha = 0.88;
  ctx.strokeStyle = '#f0abfc';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(ringX, ringY, 2.2, 2.8, 0.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 0.65;
  ctx.stroke();
  ctx.restore();

  // 3. Chispitas magenta-blancas girando alrededor del cuerpo
  for (let s = 0; s < 6; s++) {
    const a = now * (s % 2 === 0 ? 3.2 : -2.6) + (s / 6) * Math.PI * 2;
    const sx = Math.cos(a) * (11 + (s % 3) * 2.4);
    const sy = -10 - (s % 4) * 5.5 + Math.sin(a) * 3.2;
    const pulse = 0.65 + Math.sin(now * 12 + s) * 0.35;
    ctx.fillStyle = s % 2 === 0 ? `rgba(255, 255, 255, ${pulse})` : `rgba(240, 171, 252, ${pulse})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.85 + (s % 2) * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** Aura Épico 3 (Furia Roja y Negra): llamas dentadas negras exteriores + núcleo rojo incandescente */
function drawCrimsonFuryKiBack(ctx: CanvasRenderingContext2D): void {
  const now = performance.now() / 1000;
  ctx.save();

  // 1. Corona exterior de llamas negras dentadas y feroces rodeando al personaje
  ctx.save();
  ctx.fillStyle = 'rgba(8, 2, 6, 0.88)';
  ctx.shadowColor = '#991b1b';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  const spikes = 18;
  for (let i = 0; i <= spikes; i++) {
    const t = i / spikes;
    const ang = -Math.PI * 0.5 + t * Math.PI * 2;
    const jag =
      (i % 2 === 0 ? 1.24 : 0.92) +
      Math.sin(now * 22 + i * 2.7) * 0.12 +
      Math.cos(now * 15 - i * 1.9) * 0.08;
    const rx = 14.5 * jag;
    const ry = 20.5 * jag;
    const px = Math.cos(ang) * rx;
    const py = -17 + Math.sin(ang) * ry;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. Capa media de llamas rojo sangre intenso subiendo con furia
  ctx.save();
  const midGrad = ctx.createLinearGradient(0, 3, 0, -39);
  midGrad.addColorStop(0, 'rgba(153, 27, 27, 0.92)');
  midGrad.addColorStop(0.45, 'rgba(220, 38, 38, 0.85)');
  midGrad.addColorStop(0.85, 'rgba(239, 68, 68, 0.58)');
  midGrad.addColorStop(1, 'rgba(127, 29, 29, 0)');
  ctx.fillStyle = midGrad;
  ctx.beginPath();
  for (let i = 0; i <= spikes; i++) {
    const t = i / spikes;
    const ang = -Math.PI * 0.5 + t * Math.PI * 2;
    const jag = (i % 2 === 0 ? 1.08 : 0.84) + Math.sin(now * 26 + i * 3.1) * 0.1;
    const px = Math.cos(ang) * 11.8 * jag;
    const py = -17 + Math.sin(ang) * 17.8 * jag;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 3. Núcleo vertical incandescente rojo-rosado-amarillo (exacto al centro ardiente de tu imagen!)
  const coreGrad = ctx.createLinearGradient(0, 1, 0, -36);
  coreGrad.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
  coreGrad.addColorStop(0.4, 'rgba(253, 164, 175, 0.72)');
  coreGrad.addColorStop(0.78, 'rgba(239, 68, 68, 0.52)');
  coreGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.ellipse(0, -17, 6.2 + Math.sin(now * 20) * 0.7, 17.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Ráfagas verticales de fuego incandescente subiendo dentro del núcleo
  for (let s = 0; s < 4; s++) {
    const p = (now * 2.8 + s * 0.25) % 1;
    const sx = (s - 1.5) * 3.2 + Math.sin(now * 14 + s) * 0.8;
    const sy = 1 - p * 33;
    const a = Math.sin(p * Math.PI) * 0.75;
    ctx.strokeStyle = s % 2 === 0 ? `rgba(254, 240, 138, ${a})` : `rgba(252, 165, 165, ${a})`;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy - 6.5);
    ctx.stroke();
  }

  ctx.restore();
}

/** Efectos frontales de Épico 3 (Furia Roja y Negra): pavesas negras-rojas y chispas ardientes */
function drawCrimsonFuryKiFront(ctx: CanvasRenderingContext2D): void {
  const now = performance.now() / 1000;
  ctx.save();

  // 1. 4 llamas tribales negras con borde rojo sangre subiendo por los costados
  for (let i = 0; i < 4; i++) {
    const phase = (now * 1.85 + i * 0.25) % 1;
    const side = i % 2 === 0 ? -1 : 1;
    const alpha = Math.sin(phase * Math.PI) * 0.9;
    const fx = side * (9.5 + (i % 2) * 3) + Math.sin(now * 14 + i * 2) * 1.8;
    const fy = -3 - phase * 30;
    drawTribalFlame(
      ctx,
      fx,
      fy,
      0.55 + (1 - phase) * 0.35,
      side * (0.15 + phase * 0.3),
      side,
      alpha,
      '#090206',
      '#ef4444'
    );
  }

  // 2. Brasas ardientes rojas y doradas subiendo rápido
  for (let s = 0; s < 6; s++) {
    const p = (now * 2.5 + s * 0.17) % 1;
    const sx = Math.sin(s * 2.3 + now * 2.4) * (11 + (s % 2) * 3.5);
    const sy = -2 - p * 35;
    const a = Math.sin(p * Math.PI) * 0.95;
    ctx.fillStyle =
      s % 3 === 0
        ? `rgba(254, 240, 138, ${a})`
        : s % 3 === 1
          ? `rgba(239, 68, 68, ${a})`
          : `rgba(15, 4, 8, ${a})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.85 + (1 - p) * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** Dibuja el jugador con efecto Glitch Cyber real: clones RGB cian/magenta + franjas horizontales que se desplazan a los lados! */
function drawGlitchSlicedPlayer(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  drawW: number,
  drawH: number
): void {
  const now = performance.now() / 1000;
  const tick = Math.floor(now * 14);
  const burst = (tick % 6 === 0) || (tick % 11 === 0); // picos fuertes de distorsión rítmica
  const rgbShift = burst ? 3.8 : 1.7 + Math.sin(now * 26) * 0.6;

  if (!auraMaskCanvas) {
    auraMaskCanvas = document.createElement('canvas');
    auraMaskCanvas.width = 96;
    auraMaskCanvas.height = 96;
    auraMaskCtx = auraMaskCanvas.getContext('2d');
  }

  // 1. Fantasmas de aberración cromática RGB (Cian desplazado a la izquierda, Magenta a la derecha)
  if (auraMaskCtx && auraMaskCanvas) {
    const mw = auraMaskCanvas.width;
    const mh = auraMaskCanvas.height;
    // Cian izq
    auraMaskCtx.clearRect(0, 0, mw, mh);
    auraMaskCtx.globalCompositeOperation = 'source-over';
    auraMaskCtx.drawImage(sheet, sx, sy, sw, sh, 0, 0, mw, mh);
    auraMaskCtx.globalCompositeOperation = 'source-in';
    auraMaskCtx.fillStyle = '#06b6d4';
    auraMaskCtx.fillRect(0, 0, mw, mh);
    auraMaskCtx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.globalAlpha = burst ? 0.58 : 0.34;
    ctx.drawImage(auraMaskCanvas, 0, 0, mw, mh, -drawW / 2 - rgbShift, -drawH + 2, drawW, drawH);

    // Magenta der
    auraMaskCtx.globalCompositeOperation = 'source-in';
    auraMaskCtx.fillStyle = '#ec4899';
    auraMaskCtx.fillRect(0, 0, mw, mh);
    auraMaskCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(auraMaskCanvas, 0, 0, mw, mh, -drawW / 2 + rgbShift, -drawH + 2, drawW, drawH);
    ctx.restore();
  }

  // 2. Cortar el sprite del jugador en 6 franjas horizontales y mover partes a los lados!
  const slices = 6;
  const sliceSrcH = sh / slices;
  const sliceDstH = drawH / slices;
  for (let s = 0; s < slices; s++) {
    const hash = Math.sin(tick * 19.3 + s * 7.7);
    let dx = 0;
    if (burst && Math.abs(hash) > 0.35) {
      dx = Math.sign(hash) * (3.2 + Math.abs(hash) * 4.2);
    } else if (Math.abs(hash) > 0.72) {
      dx = Math.sign(hash) * (1.8 + Math.abs(hash) * 2.4);
    }
    ctx.drawImage(
      sheet,
      sx,
      sy + s * sliceSrcH,
      sw,
      sliceSrcH + 0.5,
      -drawW / 2 + dx,
      -drawH + 2 + s * sliceDstH,
      drawW,
      sliceDstH + 0.3
    );
  }
}

/** Aura trasera Glitch Cyber: resplandor neón cian/magenta y barras digitales de escaneo */
function drawGlitchKiBack(ctx: CanvasRenderingContext2D): void {
  const now = performance.now() / 1000;
  const tick = Math.floor(now * 16);
  ctx.save();

  // Resplandor digital dual cian-magenta
  ctx.save();
  ctx.translate(0, -16);
  ctx.scale(1.05, 1.4);
  const gAura = ctx.createRadialGradient(0, 0, 3, 0, 0, 18.5);
  gAura.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
  gAura.addColorStop(0.5, 'rgba(236, 72, 153, 0.38)');
  gAura.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = gAura;
  ctx.beginPath();
  ctx.arc(0, 0, 18.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Barras horizontales de interferencia detrás del jugador
  for (let i = 0; i < 5; i++) {
    const seed = tick * 11.7 + i * 5.3;
    if (Math.sin(seed) < -0.25) continue;
    const by = -4 - ((i * 7 + (tick % 7)) % 32);
    const bw = 14 + Math.abs(Math.cos(seed)) * 16;
    const bx = Math.sin(seed * 1.9) * 10 - bw * 0.5;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(34, 211, 238, 0.52)' : 'rgba(244, 63, 94, 0.52)';
    ctx.fillRect(bx, by, bw, 2.0);
  }

  // Base holográfica glitch en los pies
  ctx.strokeStyle = tick % 2 === 0 ? 'rgba(34, 211, 238, 0.72)' : 'rgba(236, 72, 153, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, -1, 15, 5.2, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

/** Efectos frontales Glitch Cyber: píxeles neón flotantes y cortes finos de señal sobre el jugador */
function drawGlitchKiFront(ctx: CanvasRenderingContext2D): void {
  const now = performance.now() / 1000;
  const tick = Math.floor(now * 16);
  ctx.save();

  // Cuadritos digitales / píxeles desprendiéndose hacia los lados
  for (let i = 0; i < 8; i++) {
    const seed = tick * 9.1 + i * 4.3;
    if (Math.cos(seed) < 0.05) continue;
    const px = Math.sin(seed * 2.3) * 16;
    const py = -3 - ((i * 5.2 + tick * 1.3) % 34);
    const pw = 2.2 + (i % 3) * 1.8;
    const ph = 1.5 + (i % 2) * 1.2;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(34, 211, 238, 0.92)'
        : i % 3 === 1
          ? 'rgba(236, 72, 153, 0.92)'
          : 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(px, py, pw, ph);
  }

  // 2 líneas finas de corte horizontal brillante cruzando el cuerpo
  if (tick % 3 !== 0) {
    const ly = -8 - (tick * 7) % 24;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(-15 + (tick % 5) * 2, ly, 22, 1.0);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.78)';
    ctx.fillRect(-12 - (tick % 4) * 2, ly + 1.2, 18, 0.9);
  }

  ctx.restore();
}

/** Aura trasera de Instinto Supremo (estilo Ultra Instinto): ondas verticales plateadas, azul eléctrico y violeta suave! */
function drawUltraInstinctKiBack(ctx: CanvasRenderingContext2D): void {
  const now = performance.now() / 1000;
  const pulse = 1 + Math.sin(now * 7.5) * 0.05;
  ctx.save();

  // 1. Halo vertical etéreo plateado -> azul eléctrico -> violeta lavanda rodeando todo el cuerpo
  ctx.save();
  ctx.translate(0, -18);
  ctx.scale(1.05, 1.52);
  const bodyAura = ctx.createRadialGradient(0, 0, 2.5, 0, 0, 19.5 * pulse);
  bodyAura.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
  bodyAura.addColorStop(0.32, 'rgba(191, 219, 254, 0.78)');
  bodyAura.addColorStop(0.62, 'rgba(129, 140, 248, 0.56)');
  bodyAura.addColorStop(0.84, 'rgba(168, 85, 247, 0.34)');
  bodyAura.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = bodyAura;
  ctx.beginPath();
  ctx.arc(0, 0, 19.5 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. 7 lenguas verticales de plasma plateado-azul-violeta ondulando suavemente hacia arriba!
  const plumes = [
    { x: -12, h: 35, w: 6.2, speed: 6.8, phase: 0.2 },
    { x: -7.5, h: 41, w: 7.4, speed: 7.9, phase: 1.4 },
    { x: -3, h: 45, w: 8.2, speed: 6.4, phase: 2.5 },
    { x: 0, h: 47, w: 8.8, speed: 7.2, phase: 0.8 },
    { x: 3.5, h: 44, w: 8.0, speed: 8.1, phase: 3.3 },
    { x: 8, h: 40, w: 7.2, speed: 6.6, phase: 4.1 },
    { x: 12, h: 34, w: 6.0, speed: 7.5, phase: 5.0 },
  ];
  for (let i = 0; i < plumes.length; i++) {
    const pl = plumes[i];
    const sway = Math.sin(now * pl.speed + pl.phase) * 2.6;
    const hNow = pl.h * pulse + Math.cos(now * (pl.speed * 0.9) + pl.phase) * 2.8;
    const pGrad = ctx.createLinearGradient(pl.x, 3, pl.x + sway, -hNow);
    pGrad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    pGrad.addColorStop(0.38, 'rgba(147, 197, 253, 0.56)');
    pGrad.addColorStop(0.75, 'rgba(167, 139, 250, 0.36)');
    pGrad.addColorStop(1, 'rgba(192, 132, 252, 0)');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.moveTo(pl.x - pl.w * 0.55, 3);
    ctx.bezierCurveTo(
      pl.x - pl.w * 0.8,
      -hNow * 0.36,
      pl.x + sway - pl.w * 0.35,
      -hNow * 0.74,
      pl.x + sway * 1.15,
      -hNow
    );
    ctx.bezierCurveTo(
      pl.x + sway + pl.w * 0.35,
      -hNow * 0.74,
      pl.x + pl.w * 0.8,
      -hNow * 0.36,
      pl.x + pl.w * 0.55,
      3
    );
    ctx.closePath();
    ctx.fill();
  }

  // 3. Núcleo blanco plateado incandescente pegado detrás del cuerpo
  const coreGrad = ctx.createLinearGradient(0, 3, 0, -37);
  coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
  coreGrad.addColorStop(0.6, 'rgba(224, 242, 254, 0.58)');
  coreGrad.addColorStop(1, 'rgba(199, 210, 254, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-13, -1, -12, -22, -4, -35);
  ctx.quadraticCurveTo(0, -40, 4, -35);
  ctx.bezierCurveTo(12, -22, 13, -1, 0, 3);
  ctx.closePath();
  ctx.fill();

  // 4. Base luminosa plateada-lavanda en los pies
  const footGrad = ctx.createRadialGradient(0, -1, 2, 0, -1, 18);
  footGrad.addColorStop(0, 'rgba(255, 255, 255, 0.90)');
  footGrad.addColorStop(0.5, 'rgba(147, 197, 253, 0.48)');
  footGrad.addColorStop(0.82, 'rgba(168, 85, 247, 0.24)');
  footGrad.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = footGrad;
  ctx.beginPath();
  ctx.ellipse(0, -1, 18, 6.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Efectos frontales de Instinto Supremo: orbes plateados, azul hielo y lavanda flotando serenamente hacia arriba! */
function drawUltraInstinctKiFront(ctx: CanvasRenderingContext2D): void {
  const now = performance.now() / 1000;
  ctx.save();

  for (let i = 0; i < 14; i++) {
    const speed = 0.55 + (i % 4) * 0.14;
    const phase = (now * speed + i * 0.137) % 1;
    const spread = 13.5 + (i % 3) * 3.2;
    const px = Math.sin(i * 2.1 + now * 1.45) * spread;
    const py = 1 - phase * 42;
    const alpha = Math.sin(phase * Math.PI) * 0.92;
    const r = 0.9 + (i % 3) * 0.48;

    // Halo suave alrededor del orbe de energía
    const glowColor =
      i % 3 === 0
        ? `rgba(255, 255, 255, ${(alpha * 0.55).toFixed(2)})`
        : i % 3 === 1
          ? `rgba(147, 197, 253, ${(alpha * 0.55).toFixed(2)})`
          : `rgba(192, 132, 252, ${(alpha * 0.55).toFixed(2)})`;
    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.arc(px, py, r * 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Punto central blanco plateado nítido
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** Aura constante azul eléctrica (Épico 1) o Ki Ultra Dorado-Violeta VIP (Legendario)! */
function drawDbzKiBack(ctx: CanvasRenderingContext2D, isLegend: boolean): void {
  const now = performance.now() / 1000;
  const pulse = 1 + Math.sin(now * (isLegend ? 10.5 : 9)) * (isLegend ? 0.06 : 0.045);
  ctx.save();

  // 1. Resplandor constante envolviendo todo el cuerpo (de pies a cabeza)
  ctx.save();
  ctx.translate(0, -16);
  ctx.scale(1, isLegend ? 1.42 : 1.38);
  const auraR = (isLegend ? 19.5 : 17.5) * pulse;
  const bodyAura = ctx.createRadialGradient(0, 0, 3, 0, 0, auraR);
  if (isLegend) {
    // Ki Ultra Dorado-Violeta VIP
    bodyAura.addColorStop(0, 'rgba(254, 249, 195, 0.90)');
    bodyAura.addColorStop(0.38, 'rgba(250, 204, 21, 0.66)');
    bodyAura.addColorStop(0.72, 'rgba(168, 85, 247, 0.46)');
    bodyAura.addColorStop(1, 'rgba(109, 40, 217, 0)');
  } else {
    bodyAura.addColorStop(0, 'rgba(224, 242, 254, 0.80)');
    bodyAura.addColorStop(0.42, 'rgba(56, 189, 248, 0.56)');
    bodyAura.addColorStop(0.75, 'rgba(2, 132, 199, 0.30)');
    bodyAura.addColorStop(1, 'rgba(14, 165, 233, 0)');
  }
  ctx.fillStyle = bodyAura;
  ctx.beginPath();
  ctx.arc(0, 0, auraR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Silueta continua de llama de Ki suave sin borde duro
  const flicker = Math.sin(now * 16) * (isLegend ? 1.3 : 0.9);
  const w = (isLegend ? 15.0 : 13.5) * pulse;
  const topY = (isLegend ? -39 : -36) - flicker;
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-w * 1.25, 0, -w * 1.15, -18, -w * 0.55, -30);
  ctx.quadraticCurveTo(-w * 0.25, topY + 2, 0, topY - 2);
  ctx.quadraticCurveTo(w * 0.25, topY + 2, w * 0.55, -30);
  ctx.bezierCurveTo(w * 1.15, -18, w * 1.25, 0, 0, 3);
  ctx.closePath();

  const flameGrad = ctx.createLinearGradient(0, 3, 0, topY);
  if (isLegend) {
    flameGrad.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
    flameGrad.addColorStop(0.48, 'rgba(250, 204, 21, 0.52)');
    flameGrad.addColorStop(0.82, 'rgba(192, 132, 252, 0.40)');
    flameGrad.addColorStop(1, 'rgba(147, 51, 234, 0.16)');
  } else {
    flameGrad.addColorStop(0, 'rgba(186, 230, 253, 0.60)');
    flameGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.38)');
    flameGrad.addColorStop(1, 'rgba(14, 165, 233, 0.14)');
  }
  ctx.fillStyle = flameGrad;
  ctx.fill();

  // 3. Base luminosa constante en los pies
  const footR = isLegend ? 18 : 16;
  const footGrad = ctx.createRadialGradient(0, -1, 2, 0, -2, footR);
  if (isLegend) {
    footGrad.addColorStop(0, 'rgba(254, 249, 195, 0.88)');
    footGrad.addColorStop(0.45, 'rgba(250, 204, 21, 0.54)');
    footGrad.addColorStop(0.78, 'rgba(168, 85, 247, 0.30)');
    footGrad.addColorStop(1, 'rgba(126, 34, 206, 0)');
  } else {
    footGrad.addColorStop(0, 'rgba(224, 242, 254, 0.78)');
    footGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.40)');
    footGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
  }
  ctx.fillStyle = footGrad;
  ctx.beginPath();
  ctx.ellipse(0, -1, footR, isLegend ? 7.2 : 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Anillo orbital dorado-violeta VIP en la base (exclusivo Legendario)
  if (isLegend) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.62)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(0, -1, 14.5 * pulse, 5.2 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

/** Rayos bio-eléctricos cian-blancos (Épico 1) o Dorado-Violeta VIP + destellos (Legendario)! */
function drawDbzKiLightningFront(ctx: CanvasRenderingContext2D, isLegend: boolean): void {
  const now = performance.now() / 1000;
  const tick = Math.floor(now * 16);
  ctx.save();

  // Arcos eléctricos finos y quebrados saltando alrededor de hombros, cabeza y piernas
  const arcCount = isLegend ? 5 : 3;
  for (let b = 0; b < arcCount; b++) {
    const cycle = (tick + b * 3) % 5;
    if (cycle === 4) continue; // micro-parpadeo orgánico de chispa

    const seed = tick * 17.3 + b * 11.1;
    const baseAngle = (b / arcCount) * Math.PI * 2 + Math.sin(seed * 0.3) * 0.9;
    const cx = 0;
    const cy = -18;
    const r0 = 10 + (Math.abs(Math.sin(seed)) * 4);
    const r1 = r0 + (isLegend ? 6 : 5) + Math.abs(Math.cos(seed * 1.4)) * 4;
    const span = 0.85 + Math.abs(Math.sin(seed * 1.9)) * 0.6;

    // 4 segmentos quebrados en arco alrededor del cuerpo
    const pts: Array<{ x: number; y: number }> = [];
    for (let s = 0; s <= 4; s++) {
      const t = s / 4;
      const a = baseAngle + t * span;
      const jitterR = s === 0 || s === 4 ? 0 : Math.sin(seed * 2.7 + s * 4.1) * 4.2;
      const rad = r0 + (r1 - r0) * Math.sin(t * Math.PI) + jitterR;
      pts.push({
        x: cx + Math.cos(a) * rad * 1.05,
        y: cy + Math.sin(a) * rad * 1.25,
      });
    }

    // Resplandor eléctrico: Dorado/Violeta alternado para Legendario, Celeste para Épico 1
    if (isLegend) {
      ctx.strokeStyle = b % 2 === 0
        ? 'rgba(250, 204, 21, 0.96)'
        : 'rgba(192, 132, 252, 0.95)';
    } else {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
    }
    ctx.lineWidth = isLegend ? 2.5 : 2.3;
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    // Ramita secundaria bifurcada
    const mid = pts[2];
    const forkX = mid.x + Math.cos(baseAngle + 0.5) * 6.5;
    const forkY = mid.y + Math.sin(baseAngle + 0.5) * 6.5;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(mid.x, mid.y);
    ctx.lineTo(forkX, forkY);
    ctx.stroke();

    // Núcleo blanco/dorado ultra afilado
    ctx.strokeStyle = isLegend && b % 2 === 0 ? '#fef9c3' : '#ffffff';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.moveTo(mid.x, mid.y);
    ctx.lineTo(forkX, forkY);
    ctx.stroke();
  }

  // Destellos estelares dorados VIP ascendentes (exclusivo Legendario)
  if (isLegend) {
    for (let i = 0; i < 6; i++) {
      const phase = (now * 0.95 + i * 0.17) % 1;
      const sx = Math.sin(i * 2.4 + now * 1.6) * 14.5;
      const sy = -2 - phase * 36;
      const alpha = Math.sin(phase * Math.PI) * 0.92;
      const sz = 1.6 + Math.sin(now * 9 + i) * 0.6;
      ctx.fillStyle = i % 2 === 0
        ? `rgba(254, 240, 138, ${alpha.toFixed(2)})`
        : `rgba(216, 180, 254, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(sx, sy - sz * 1.5);
      ctx.lineTo(sx + sz * 0.45, sy - sz * 0.45);
      ctx.lineTo(sx + sz * 1.5, sy);
      ctx.lineTo(sx + sz * 0.45, sy + sz * 0.45);
      ctx.lineTo(sx, sy + sz * 1.5);
      ctx.lineTo(sx - sz * 0.45, sy + sz * 0.45);
      ctx.lineTo(sx - sz * 1.5, sy);
      ctx.lineTo(sx - sz * 0.45, sy - sz * 0.45);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

interface AutoHeadBox {
  skullX: number;
  skullTopY: number;
  headW: number;
}

/** Dibuja el peinado ilustrado 2D HD (o pixel-art) anclado AUTOMÁTICAMENTE a la coronilla real del cráneo de cada cuadro! */
function drawIllustratedHairOverlay(
  ctx: CanvasRenderingContext2D,
  p: RenderablePlayer,
  isPixelMode: boolean,
  hairHex: string,
  layer: 'back' | 'front',
  usingBaldRun8 = false,
  autoHead: AutoHeadBox | null = null
): void {
  const isFemale = p.cosmetics.gender === 'female';
  const hairSheet = getHairOverlaySheet(isFemale, isPixelMode, hairHex);
  if (!hairSheet) return;

  type HairCell = {
    col: number;
    row: number;
    w: number;
    h: number;
    /** Desplazamiento horizontal desde el centro real del cráneo (skullX) */
    ox: number;
    /** Desplazamiento vertical del centro del peinado respecto a la coronilla real (skullTopY) */
    oyFromTop: number;
    splitBack?: boolean;
    topClipRatio?: number;
  };
  const maleMap: Record<string, HairCell> = {
    receding: { col: 0, row: 0, w: 19.6, h: 14.0, ox: -0.2, oyFromTop: 3.4 },
    afro: { col: 1, row: 0, w: 21.8, h: 16.0, ox: -0.3, oyFromTop: 3.0 },
    mohawk: { col: 2, row: 0, w: 19.8, h: 16.0, ox: -0.2, oyFromTop: 2.8 },
    dreads: { col: 0, row: 1, w: 20.6, h: 17.0, ox: -0.9, oyFromTop: 5.2, splitBack: true, topClipRatio: 0.48 },
    quiff: { col: 1, row: 1, w: 19.6, h: 14.0, ox: 0.2, oyFromTop: 3.2 },
    mullet: { col: 2, row: 1, w: 21.0, h: 16.4, ox: -0.6, oyFromTop: 4.8, splitBack: true, topClipRatio: 0.52 },
  };
  const femaleMap: Record<string, HairCell> = {
    ponytail: { col: 0, row: 0, w: 25.8, h: 18.8, ox: -2.0, oyFromTop: 4.6 },
    long: { col: 1, row: 0, w: 24.2, h: 19.8, ox: -0.8, oyFromTop: 6.2, splitBack: true, topClipRatio: 0.50 },
    pigtails: { col: 2, row: 0, w: 24.8, h: 18.8, ox: -0.7, oyFromTop: 5.6, splitBack: true, topClipRatio: 0.50 },
    bun: { col: 0, row: 1, w: 24.8, h: 19.0, ox: -1.4, oyFromTop: 5.0 },
    braids: { col: 1, row: 1, w: 24.0, h: 20.2, ox: -0.6, oyFromTop: 6.4, splitBack: true, topClipRatio: 0.50 },
    afro: { col: 2, row: 1, w: 23.6, h: 17.6, ox: 0.1, oyFromTop: 4.4 },
  };

  const cfg = isFemale ? femaleMap[p.cosmetics.hairStyle] : maleMap[p.cosmetics.hairStyle];
  if (!cfg) return;

  if (layer === 'back' && !cfg.splitBack) return;

  // Durante la batidora 360° calva, ocultar peinado en los cuadros de espalda (6..7)
  if (p.state === 'hurricane') {
    const spinFrame = Math.floor(p.animTime * 22) % 8;
    if (spinFrame >= 6) return;
  }

  // ¡ANCLAJE AUTOMÁTICO AL CRÁNEO REAL DEL CUADRO ACTUAL! (Cero desfase en barredora, salto, patada o los 8 cuadros de carrera!)
  let skullX = 0.6;
  let skullTopY = -29.2;
  let extraRot = 0;

  if (autoHead) {
    skullX = autoHead.skullX;
    skullTopY = autoHead.skullTopY;
    if (p.state === 'ko' || p.state === 'thrown') extraRot = -0.22;
    else if (p.state === 'slide') extraRot = -0.05;
  } else if (usingBaldRun8) {
    skullX = isFemale ? 1.7 : 2.0;
    skullTopY = isFemale ? -30.5 : -30.3;
  } else if (p.state === 'slide') {
    skullX = isFemale ? -1.4 : -2.6;
    skullTopY = isFemale ? -24.8 : -23.8;
    extraRot = -0.05;
  } else if (p.state === 'ko' || p.state === 'thrown') {
    skullX = -3.8;
    skullTopY = -23.2;
    extraRot = -0.22;
  }

  const cw = hairSheet.width / 3;
  const ch = hairSheet.height / 2;

  ctx.save();
  ctx.imageSmoothingEnabled = !isPixelMode;
  ctx.translate(skullX + cfg.ox, skullTopY + cfg.oyFromTop);
  if (extraRot !== 0) ctx.rotate(extraRot);

  if (layer === 'front' && cfg.splitBack) {
    // En el pase frontal, recortamos solo el flequillo superior para que la melena quede detrás de la cara y hombros!
    const clipH = cfg.h * (cfg.topClipRatio ?? 0.48);
    ctx.beginPath();
    ctx.rect(-cfg.w / 2, -cfg.h / 2, cfg.w, clipH);
    ctx.clip();
  }

  ctx.drawImage(
    hairSheet,
    cfg.col * cw,
    cfg.row * ch,
    cw,
    ch,
    -cfg.w / 2,
    -cfg.h / 2,
    cfg.w,
    cfg.h
  );
  ctx.restore();
}

/** Dibuja accesorios (corona, gorra, gafas, banda, moño) y barbas cel-shaded calibrados al píxel sobre el sprite 2D HD / Pixel-Art */
function drawSpriteHeadCosmetics(
  ctx: CanvasRenderingContext2D,
  p: RenderablePlayer,
  autoHead: AutoHeadBox | null = null
): void {
  if (p.state === 'ko' || p.state === 'thrown' || p.state === 'bicycle' || p.state === 'hurricane') return;
  const isRun = p.state === 'run';
  const hx = autoHead
    ? autoHead.skullX
    : p.state === 'slide'
      ? -1.2
      : p.state === 'header'
        ? 3.2
        : isRun
          ? 1.4
          : 0.6;
  const hy = autoHead
    ? autoHead.skullTopY + 5.6
    : p.state === 'slide'
      ? -19.5
      : p.state === 'hurt' || p.state === 'recover'
        ? -18.5
        : -23.5;
  const wave = Math.sin(p.animTime * 12) * 1.1;
  const accColor = p.cosmetics.accessoryColor || '#facc15';
  const hairCol = p.cosmetics.hairColor || '#1e1b18';

  ctx.save();

  // 1) Barba pegada a la línea real de la mandíbula (solo masculino)
  if (p.cosmetics.gender !== 'female' && p.cosmetics.beard && p.cosmetics.beard !== 'none') {
    ctx.fillStyle = hairCol;
    ctx.strokeStyle = 'rgba(9, 13, 22, 0.78)';
    ctx.lineWidth = 0.65;
    if (p.cosmetics.beard === 'full') {
      // Barba completa perfilada pegada a la línea real de la mandíbula (sin tapar la mejilla!)
      ctx.beginPath();
      ctx.moveTo(hx - 2.2, hy + 4.0);
      ctx.quadraticCurveTo(hx - 1.2, hy + 6.6, hx + 1.4, hy + 6.8);
      ctx.quadraticCurveTo(hx + 3.4, hy + 6.5, hx + 3.8, hy + 4.7);
      ctx.lineTo(hx + 2.9, hy + 4.8);
      ctx.quadraticCurveTo(hx + 1.4, hy + 5.7, hx - 1.0, hy + 4.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.cosmetics.beard === 'goatee') {
      // Candado limpio en el mentón
      ctx.beginPath();
      ctx.roundRect(hx + 0.5, hy + 5.3, 2.0, 1.5, 0.7);
      ctx.fill();
      ctx.stroke();
    } else if (p.cosmetics.beard === 'stubble') {
      // Barba corta sutil
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(hx - 1.6, hy + 4.8);
      ctx.quadraticCurveTo(hx + 1.2, hy + 6.6, hx + 3.5, hy + 5.2);
      ctx.lineTo(hx + 3.0, hy + 4.7);
      ctx.quadraticCurveTo(hx + 1.2, hy + 5.7, hx - 0.8, hy + 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // 2) Accesorios de cabeza calibrados sobre ojos, frente, coronilla y nuca
  const acc = p.cosmetics.accessory;
  if (acc === 'crown') {
    // Corona dorada elegante inclinada en la coronilla
    ctx.save();
    ctx.translate(hx - 0.2, hy - 5.2);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-3.4, 0.6);
    ctx.lineTo(-4.0, -3.2);
    ctx.lineTo(-1.5, -1.2);
    ctx.lineTo(0, -4.0);
    ctx.lineTo(1.6, -1.2);
    ctx.lineTo(4.0, -3.2);
    ctx.lineTo(3.4, 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Joyita roja central
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -0.7, 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (acc === 'cap') {
    // Gorra deportiva ajustada al cráneo con visera hacia adelante
    ctx.save();
    ctx.translate(hx - 0.4, hy - 1.8);
    ctx.fillStyle = accColor;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 0.95;
    // Copa de la gorra
    ctx.beginPath();
    ctx.arc(0, 0, 5.4, Math.PI * 1.05, -0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Visera limpia al frente
    ctx.beginPath();
    ctx.moveTo(2.4, -0.8);
    ctx.quadraticCurveTo(6.4, -1.0, 8.4, 0.4);
    ctx.quadraticCurveTo(5.6, 0.9, 2.2, 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (acc === 'shades') {
    // Gafas de sol deportivas anime curvas (lentes oscuros ahumados con brillo diagonal, cubriendo AMBOS ojos!)
    const gx = isRun ? hx - 2.4 : hx - 2.8;
    const gy = isRun ? hy + 0.7 : hy + 1.1;
    // Patilla hacia la oreja
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(gx, gy + 0.9);
    ctx.lineTo(gx - 2.6, gy + 1.3);
    ctx.stroke();

    // Lente izquierdo (más grande por perspectiva 3/4) y lente derecho
    ctx.fillStyle = '#090d16';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.6;
    // Puente superior
    ctx.fillRect(gx + 2.8, gy + 0.3, 1.4, 0.8);
    // Lente izquierdo
    ctx.beginPath();
    ctx.roundRect(gx, gy, 3.3, 2.9, [0.8, 0.8, 1.3, 1.3]);
    ctx.fill();
    ctx.stroke();
    // Lente derecho
    ctx.beginPath();
    ctx.roundRect(gx + 3.9, gy, 3.0, 2.8, [0.8, 0.8, 1.3, 1.3]);
    ctx.fill();
    ctx.stroke();

    // Brillo diagonal estilo anime en ambos lentes
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(gx + 0.7, gy + 2.1);
    ctx.lineTo(gx + 2.0, gy + 0.6);
    ctx.moveTo(gx + 4.5, gy + 2.0);
    ctx.lineTo(gx + 5.7, gy + 0.6);
    ctx.stroke();
  } else if (acc === 'bow') {
    // Moño delicado atado en la nuca / base de la coleta!
    const bx = hx - 4.6;
    const by = hy - 2.6;
    ctx.fillStyle = accColor;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(bx - 1.6, by - 0.7, 1.9, 1.1, -0.45, 0, Math.PI * 2);
    ctx.ellipse(bx + 0.8, by - 1.5, 1.9, 1.1, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx - 0.3, by - 1.0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (acc === 'headband') {
    // Banda deportiva pegada a la frente + tiras cortas ondeando detrás
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(hx - 4.4, hy - 1.2);
    ctx.quadraticCurveTo(hx + 0.6, hy - 2.1, hx + 4.4, hy - 1.1);
    ctx.stroke();
    ctx.strokeStyle = accColor;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Tiras ondeando atrás
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(hx - 4.4, hy - 1.2);
    ctx.quadraticCurveTo(hx - 7.5, hy - 1.8 + wave, hx - 10.2, hy + 0.4 + wave);
    ctx.stroke();
    ctx.strokeStyle = accColor;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Dibuja un primer plano (cabeza + hombros) del MISMO sprite real que está en la cancha
 * (2D HD o Pixel-Art 16-bit, masculino o femenino, arquero o jugador, con su piel, pelo, uniforme y accesorios)
 * dentro de los recuadros de acción (Cut-In de Súper Tiro y Arquero!).
 */
export function drawChibiPortrait(
  ctx: CanvasRenderingContext2D,
  cosmetics: RenderablePlayer['cosmetics'],
  isKeeper: boolean,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  jitterY = 0
): boolean {
  const isFemale = cosmetics.gender === 'female';
  const isPixel = cosmetics.skinStyle === '8bit';
  const skinHex = cosmetics.skin || '#f1c27d';
  const hairHex = cosmetics.hairColor || '#451a03';
  const bakedKey = getBakedHairKey(cosmetics);
  const useBald = !bakedKey && usesCustomBaldBaseCosmetics(cosmetics);

  const sheet = bakedKey
    ? getBakedHairSheet(bakedKey, 'base', isPixel, cosmetics.jerseyPrimary, cosmetics.shortsColor, skinHex, hairHex, isKeeper)
    : useBald
      ? getBaldSheet(isFemale, isPixel, cosmetics.jerseyPrimary, cosmetics.shortsColor, skinHex, hairHex, isKeeper)
      : isPixel
        ? getPixelSheet(isFemale, cosmetics.jerseyPrimary, cosmetics.shortsColor, skinHex, hairHex, isKeeper)
        : isFemale
          ? getFemaleSheet(cosmetics.jerseyPrimary, cosmetics.shortsColor, skinHex, hairHex, isKeeper)
          : getMainSheet(cosmetics.jerseyPrimary, cosmetics.shortsColor, skinHex, hairHex, isKeeper);
  if (!sheet) return false;

  const cellW = sheet.width / 3;
  const cellH = sheet.height / 2;
  // Usamos la pose de patada/grito (boca abierta expresiva!) para el Cut-In:
  // en hoja femenina (y pixel-art no-calvo/no-horneado) está en (col 2, row 0); en hoja masculina / bald / horneada en (col 0, row 1)!
  const col = isFemale || (isPixel && !useBald && !bakedKey) ? 2 : 0;
  const row = isFemale || (isPixel && !useBald && !bakedKey) ? 0 : 1;

  ctx.save();
  ctx.beginPath();
  ctx.rect(boxX, boxY, boxW, boxH);
  ctx.clip();

  // Resplandor radial anime detrás del rostro
  const cx = boxX + boxW / 2;
  const cy = boxY + boxH / 2;
  const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, boxW * 0.7);
  aura.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
  aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(boxX, boxY, boxW, boxH);

  // Recorte centrado en cabeza + hombros (65% superior de la celda)
  const cropW = cellW * 0.76;
  const cropH = cellH * 0.68;
  const sx = col * cellW + (cellW - cropW) * 0.5;
  const sy = row * cellH + cellH * 0.03;

  ctx.imageSmoothingEnabled = !isPixel;
  ctx.drawImage(sheet, sx, sy, cropW, cropH, boxX - 3, boxY - 1 + jitterY, boxW + 6, boxH + 5);

  // Dibujar también su peinado personalizado (si no es calvo) y accesorios/barba reales escalados al primer plano!
  ctx.translate(cx - 1, boxY + boxH + 22 + jitterY);
  ctx.scale(1.9, 1.9);
  const portraitDummy: RenderablePlayer = {
    x: 0,
    y: 0,
    z: 0,
    facing: 1,
    state: 'idle',
    animTime: performance.now() / 1000,
    isCaptain: true,
    isUserTeam: true,
    isKeeper,
    hasBall: false,
    flashTimer: 0,
    hp: 100,
    maxHp: 100,
    koTimer: 0,
    koMaxDuration: 4,
    cosmetics,
  };
  if (useBald && cosmetics.hairStyle !== 'bald') {
    drawIllustratedHairOverlay(ctx, portraitDummy, isPixel, hairHex, 'front', false, null);
  }
  drawSpriteHeadCosmetics(ctx, portraitDummy);

  ctx.restore();
  return true;
}
