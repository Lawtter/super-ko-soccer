import { GAME_CONFIG } from '../config/gameConfig';
import type { PitchDef } from '../data/pitches';

const surfaceCache = new Map<string, HTMLCanvasElement>();

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Traza una silueta orgánica irregular de 12 nodos suaves (adiós círculos/óvalos artificiales).
 */
export function traceOrganicBlob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  seed: number,
  yScale = 0.66
): void {
  const pts = 12;
  const coords: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < pts; i++) {
    const ang = (i / pts) * Math.PI * 2;
    // Armónicos deterministas para bordes naturales (charcos, dunas, baches)
    const wobble =
      1 +
      Math.sin(ang * 2 + seed * 1.7) * 0.13 +
      Math.cos(ang * 3 - seed * 2.3) * 0.09 +
      Math.sin(ang * 5 + seed * 0.9) * 0.05;
    coords.push({
      x: cx + Math.cos(ang) * r * wobble,
      y: cy + Math.sin(ang) * r * yScale * wobble,
    });
  }

  ctx.beginPath();
  const last = coords[pts - 1];
  const first = coords[0];
  ctx.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
  for (let i = 0; i < pts; i++) {
    const cur = coords[i];
    const next = coords[(i + 1) % pts];
    ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + next.x) / 2, (cur.y + next.y) / 2);
  }
  ctx.closePath();
}

/**
 * Pre-renderiza en caché HD (2x) la textura completa de cada cancha (pasto, tierra, hielo, arena, tormenta).
 * Costo en runtime: 1 solo drawImage súper rápido a 60 FPS!
 */
export function getPitchSurfaceCanvas(pitch: PitchDef): HTMLCanvasElement {
  const cached = surfaceCache.get(pitch.id);
  if (cached) return cached;

  const scale = 2;
  const fieldW = GAME_CONFIG.FIELD_RIGHT - GAME_CONFIG.FIELD_LEFT;
  const fieldH = GAME_CONFIG.FIELD_BOTTOM - GAME_CONFIG.FIELD_TOP;
  const off = document.createElement('canvas');
  off.width = fieldW * scale;
  off.height = fieldH * scale;
  const c = off.getContext('2d')!;
  c.scale(scale, scale);

  const rand = mulberry32(
    pitch.id === 'grass'
      ? 101
      : pitch.id === 'rocks'
        ? 202
        : pitch.id === 'ice'
          ? 303
          : pitch.id === 'sand'
            ? 404
            : 505
  );

  // 1. Base de terreno (Césped Pro usa textura fotorrealista de grama sintética densa sin rayas caricaturescas!)
  if (pitch.id === 'grass' || pitch.id === 'storm') {
    const isStorm = pitch.id === 'storm';
    const pxW = off.width;
    const pxH = off.height;
    const img = c.createImageData(pxW, pxH);
    const data = img.data;

    // Paleta real de cancha sintética profesional (tomada de tu referencia!)
    const baseR = isStorm ? 34 : 68;
    const baseG = isStorm ? 94 : 154;
    const baseB = isStorm ? 46 : 44;

    for (let y = 0; y < pxH; y++) {
      // Gradiente suave de luz solar natural (más cálido/claro arriba, más profundo abajo)
      const lightBias = (1 - y / pxH) * 14 - 5;
      // Sutilísima franja vertical de corte de césped (apenas 4% contraste, súper realista!)
      for (let x = 0; x < pxW; x++) {
        const band = Math.floor(x / 88) % 2 === 0 ? 3.5 : -3.5;
        // Variación orgánica suave por parches de pasto
        const patch =
          Math.sin(x * 0.025 + y * 0.018) * 4.5 +
          Math.cos(x * 0.06 - y * 0.05) * 3.0;
        // Grano denso de briznas de césped sintético (luz, raíz oscura y punta brillante)
        const blade = (rand() - 0.5) * 30;
        const tip = rand() > 0.94 ? 16 : rand() < 0.06 ? -15 : 0;

        const delta = lightBias + band + patch + blade + tip;
        const idx = (y * pxW + x) * 4;
        data[idx] = Math.max(12, Math.min(245, Math.round(baseR + delta * 0.78)));
        data[idx + 1] = Math.max(24, Math.min(245, Math.round(baseG + delta * 1.1)));
        data[idx + 2] = Math.max(10, Math.min(235, Math.round(baseB + delta * 0.62)));
        data[idx + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);

    // Desgaste realista sutil frente a las porterías (área chica)
    const midY = fieldH / 2;
    for (const gx of [18, fieldW - 18]) {
      const wearGrad = c.createRadialGradient(gx, midY, 2, gx, midY, 26);
      wearGrad.addColorStop(0, isStorm ? 'rgba(69, 44, 24, 0.34)' : 'rgba(130, 102, 54, 0.22)');
      wearGrad.addColorStop(1, 'rgba(130, 102, 54, 0)');
      c.fillStyle = wearGrad;
      c.beginPath();
      c.ellipse(gx, midY, 20, 32, 0, 0, Math.PI * 2);
      c.fill();
    }

    if (isStorm) {
      // Brillo húmedo sutil sobre el césped mojado de tormenta
      const sheen = c.createLinearGradient(0, 0, fieldW, fieldH);
      sheen.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
      sheen.addColorStop(0.5, 'rgba(15, 23, 42, 0.16)');
      sheen.addColorStop(1, 'rgba(56, 189, 248, 0.08)');
      c.fillStyle = sheen;
      c.fillRect(0, 0, fieldW, fieldH);
    }
  } else {
    const stripeH = 14;
    for (let y = 0; y < fieldH; y += stripeH) {
      const isLight = Math.floor(y / stripeH) % 2 === 0;
      c.fillStyle = isLight ? pitch.stripeLight : pitch.stripeDark;
      c.fillRect(0, y, fieldW, Math.min(stripeH, fieldH - y));
    }
  }

  // 2. Textura rica específica para las demás canchas (tierra, hielo, arena)
  if (pitch.id === 'rocks') {
    // Grano de tierra, gravilla y grietas naturales
    for (let i = 0; i < 4200; i++) {
      const dx = rand() * fieldW;
      const dy = rand() * fieldH;
      const kind = rand();
      c.fillStyle =
        kind < 0.45
          ? 'rgba(120, 53, 15, 0.22)'
          : kind < 0.85
            ? 'rgba(253, 224, 171, 0.16)'
            : 'rgba(68, 64, 60, 0.28)';
      c.fillRect(dx, dy, 1.8, 1.4);
    }
    // Grietas secas sutiles
    c.strokeStyle = 'rgba(87, 41, 16, 0.26)';
    c.lineWidth = 0.8;
    for (let i = 0; i < 24; i++) {
      let cx = 20 + rand() * (fieldW - 40);
      let cy = 15 + rand() * (fieldH - 30);
      c.beginPath();
      c.moveTo(cx, cy);
      for (let s = 0; s < 4; s++) {
        cx += (rand() - 0.5) * 20;
        cy += (rand() - 0.5) * 14;
        c.lineTo(cx, cy);
      }
      c.stroke();
    }
  } else if (pitch.id === 'ice') {
    // Reflejo cristalino diagonal de pista de hielo profesional
    const iceGrad = c.createLinearGradient(0, 0, fieldW, fieldH);
    iceGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    iceGrad.addColorStop(0.28, 'rgba(186, 230, 253, 0.06)');
    iceGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.26)');
    iceGrad.addColorStop(0.82, 'rgba(125, 211, 252, 0.08)');
    iceGrad.addColorStop(1, 'rgba(255, 255, 255, 0.20)');
    c.fillStyle = iceGrad;
    c.fillRect(0, 0, fieldW, fieldH);

    // Rayones / marcas curvas de patines en el hielo
    c.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    c.lineWidth = 0.7;
    for (let i = 0; i < 110; i++) {
      const sx = rand() * fieldW;
      const sy = rand() * fieldH;
      const len = 10 + rand() * 26;
      const ang = (rand() - 0.5) * 1.4;
      c.beginPath();
      c.moveTo(sx, sy);
      c.quadraticCurveTo(
        sx + Math.cos(ang) * len * 0.5,
        sy + Math.sin(ang) * len * 0.5 + (rand() - 0.5) * 7,
        sx + Math.cos(ang) * len,
        sy + Math.sin(ang) * len
      );
      c.stroke();
    }

    // Escarcha blanca suave cerca de los muros
    const frostTop = c.createLinearGradient(0, 0, 0, 14);
    frostTop.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    frostTop.addColorStop(1, 'rgba(255, 255, 255, 0)');
    c.fillStyle = frostTop;
    c.fillRect(0, 0, fieldW, 14);
  } else if (pitch.id === 'sand') {
    // Ondas de viento sobre dunas de arena dorada
    c.strokeStyle = 'rgba(180, 120, 42, 0.22)';
    c.lineWidth = 1.2;
    for (let y = 8; y < fieldH; y += 11) {
      c.beginPath();
      for (let x = 0; x <= fieldW; x += 24) {
        const wy = y + Math.sin(x * 0.04 + y * 0.2) * 2.2;
        if (x === 0) c.moveTo(x, wy);
        else c.lineTo(x, wy);
      }
      c.stroke();
    }
    // Miles de granitos de arena brillante y oscura
    for (let i = 0; i < 4500; i++) {
      const sx = rand() * fieldW;
      const sy = rand() * fieldH;
      c.fillStyle =
        rand() > 0.5 ? 'rgba(254, 243, 199, 0.28)' : 'rgba(146, 94, 34, 0.20)';
      c.fillRect(sx, sy, 1.3, 1.3);
    }
  }

  // 3. Sombra suave proyectada por los muros perimetrales del estadio indoor
  const topShadow = c.createLinearGradient(0, 0, 0, 16);
  topShadow.addColorStop(0, 'rgba(0, 0, 0, 0.30)');
  topShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = topShadow;
  c.fillRect(0, 0, fieldW, 16);

  const botShadow = c.createLinearGradient(0, fieldH - 12, 0, fieldH);
  botShadow.addColorStop(0, 'rgba(0, 0, 0, 0)');
  botShadow.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
  c.fillStyle = botShadow;
  c.fillRect(0, fieldH - 12, fieldW, 12);

  surfaceCache.set(pitch.id, off);
  return off;
}

/**
 * Charco orgánico realista con borde húmedo oscuro, reflejos de cielo y chisporroteo eléctrico.
 */
export function drawOrganicPuddle(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  r: number,
  idx: number,
  now: number,
  anyStriking: boolean,
  anyWarning: boolean,
  isTargeted: boolean,
  blinkOn: boolean
): void {
  const seed = idx * 3.7 + 1.3;

  // 1. Borde exterior de tierra/pasto empapado
  traceOrganicBlob(ctx, px, py, r * 1.07, seed, 0.66);
  ctx.fillStyle = 'rgba(8, 47, 73, 0.32)';
  ctx.fill();

  // 2. Cuerpo principal del agua con degradado de profundidad
  traceOrganicBlob(ctx, px, py, r, seed, 0.66);
  if (anyStriking) {
    ctx.fillStyle = blinkOn ? 'rgba(250, 204, 21, 0.72)' : 'rgba(56, 189, 248, 0.78)';
  } else if (anyWarning && blinkOn) {
    ctx.fillStyle = isTargeted ? 'rgba(250, 204, 21, 0.56)' : 'rgba(56, 189, 248, 0.54)';
  } else {
    const grad = ctx.createRadialGradient(px - r * 0.2, py - r * 0.15, r * 0.1, px, py, r);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.52)');
    grad.addColorStop(0.65, 'rgba(14, 116, 144, 0.58)');
    grad.addColorStop(1, 'rgba(8, 51, 68, 0.64)');
    ctx.fillStyle = grad;
  }
  ctx.fill();

  // Borde brillante del espejo de agua
  ctx.strokeStyle = anyStriking
    ? '#ffffff'
    : anyWarning
      ? isTargeted
        ? '#fde047'
        : 'rgba(125, 211, 252, 0.75)'
      : 'rgba(186, 230, 253, 0.38)';
  ctx.lineWidth = anyStriking ? 1.8 : isTargeted && anyWarning ? 1.5 : 0.9;
  ctx.stroke();

  // 3. Reflejos diagonales de cielo / luz sobre el agua (recortados al charco orgánico)
  ctx.save();
  traceOrganicBlob(ctx, px, py, r * 0.94, seed, 0.66);
  ctx.clip();

  if (!anyStriking) {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.16)';
    ctx.beginPath();
    ctx.moveTo(px - r * 0.7, py - r * 0.5);
    ctx.lineTo(px - r * 0.25, py - r * 0.5);
    ctx.lineTo(px - r * 0.55, py + r * 0.5);
    ctx.lineTo(px - r * 0.95, py + r * 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(224, 242, 254, 0.12)';
    ctx.beginPath();
    ctx.moveTo(px + r * 0.1, py - r * 0.5);
    ctx.lineTo(px + r * 0.32, py - r * 0.5);
    ctx.lineTo(px + r * 0.05, py + r * 0.5);
    ctx.lineTo(px - r * 0.15, py + r * 0.5);
    ctx.closePath();
    ctx.fill();

    // Dos ondas suaves de gotas cayendo
    for (let w = 0; w < 2; w++) {
      const phase = ((now * 0.85 + idx * 0.37 + w * 0.5) % 1);
      const ox = px + Math.sin(seed + w * 2.4) * r * 0.35;
      const oy = py + Math.cos(seed + w * 1.9) * r * 0.2;
      const rr = 3 + phase * (r * 0.32);
      ctx.strokeStyle = `rgba(224, 242, 254, ${(0.45 * (1 - phase)).toFixed(2)})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(ox, oy, rr, rr * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Arcos eléctricos corriendo por toda el agua!
    ctx.strokeStyle = blinkOn ? '#fef08a' : '#e0f2fe';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const a1 = now * 16 + idx * 2.1;
    ctx.moveTo(px - r * 0.72, py + Math.sin(a1) * r * 0.26);
    ctx.lineTo(px - r * 0.22, py - Math.cos(a1 * 1.4) * r * 0.3);
    ctx.lineTo(px + r * 0.22, py + Math.sin(a1 * 1.7) * r * 0.28);
    ctx.lineTo(px + r * 0.72, py - Math.cos(a1) * r * 0.22);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Bache orgánico de arena profunda con relieve iluminado, sombra interior y textura de duna.
 */
export function drawOrganicSandPit(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  r: number,
  idx: number
): void {
  const seed = idx * 4.3 + 2.1;

  // 1. Borde elevado de arena iluminada por el sol
  traceOrganicBlob(ctx, px + 1.5, py + 1.5, r * 1.05, seed, 0.68);
  ctx.fillStyle = 'rgba(254, 243, 199, 0.42)';
  ctx.fill();

  // 2. Depresión principal de arena blanda con degradado de profundidad
  traceOrganicBlob(ctx, px, py, r, seed, 0.68);
  const grad = ctx.createRadialGradient(px + r * 0.12, py + r * 0.1, r * 0.1, px, py, r);
  grad.addColorStop(0, '#9a6525');
  grad.addColorStop(0.68, '#b87f36');
  grad.addColorStop(1, '#c99345');
  ctx.fillStyle = grad;
  ctx.fill();

  // 3. Sombra interior en el borde superior-izquierdo + surcos de arena (recortado)
  ctx.save();
  traceOrganicBlob(ctx, px, py, r, seed, 0.68);
  ctx.clip();

  traceOrganicBlob(ctx, px + 3, py + 3, r, seed, 0.68);
  ctx.strokeStyle = 'rgba(92, 52, 14, 0.45)';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Pequeños surcos de arena blanda
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.25)';
  ctx.lineWidth = 1;
  for (let i = -2; i <= 2; i++) {
    const sy = py + i * (r * 0.2);
    ctx.beginPath();
    ctx.moveTo(px - r * 0.55, sy);
    ctx.quadraticCurveTo(px, sy + 2.5, px + r * 0.55, sy - 1);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Roca 2D estilizada angular con facetas de luz, sombra y volumen real (adiós círculos planos).
 */
export function drawFacetedRock(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  r: number,
  idx: number
): void {
  const seed = idx * 5.1;
  // Sombra proyectada en el suelo
  ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.beginPath();
  ctx.ellipse(rx + 2, ry + 2.5, r * 1.15, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  // Polígono irregular de 7 vértices
  const verts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + (seed % 1);
    const rad = r * (0.82 + Math.sin(i * 2.4 + seed) * 0.22);
    verts.push({ x: rx + Math.cos(a) * rad, y: ry + Math.sin(a) * rad * 0.74 });
  }

  // Cara base sombreada
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  verts.forEach((v, i) => (i === 0 ? ctx.moveTo(v.x, v.y) : ctx.lineTo(v.x, v.y)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Faceta media
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(rx - r * 0.55, ry - r * 0.15);
  ctx.lineTo(rx + r * 0.1, ry - r * 0.65);
  ctx.lineTo(rx + r * 0.6, ry - r * 0.05);
  ctx.lineTo(rx, ry + r * 0.25);
  ctx.closePath();
  ctx.fill();

  // Brillo superior sunlit
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(rx - r * 0.35, ry - r * 0.25);
  ctx.lineTo(rx + r * 0.05, ry - r * 0.55);
  ctx.lineTo(rx + r * 0.3, ry - r * 0.2);
  ctx.closePath();
  ctx.fill();
}

/**
 * Iluminación ambiental de estadio moderno (haces suaves de reflectores desde las esquinas + viñeta sutil).
 */
export function drawStadiumFloodlights(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  isStorm: boolean
): void {
  ctx.save();
  // Reflectores suaves desde las esquinas superiores
  const beamAlpha = isStorm ? 0.07 : 0.11;
  for (const cx of [18, W - 18]) {
    const g = ctx.createRadialGradient(cx, 0, 6, cx, 10, 145);
    g.addColorStop(0, `rgba(255, 251, 235, ${beamAlpha})`);
    g.addColorStop(1, 'rgba(255, 251, 235, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // Viñeta cinemática muy sutil en bordes
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.68);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, isStorm ? 'rgba(2, 6, 23, 0.32)' : 'rgba(2, 6, 23, 0.18)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
