import { DIFFICULTIES, GAME_CONFIG, TACTICS, type TacticId } from '../config/gameConfig';
import { PITCHES } from '../data/pitches';
import {
  buildPlayerCosmetics,
  SUPER_SHOT_NAMES,
  TEAMS,
  type GenderDivision,
  type TeamDef,
} from '../data/teams';
import { drawLayeredPlayer } from '../sprites/LayeredPlayer';
import { playerProfile, type MatchRewardBreakdown } from '../state/PlayerProfile';
import { drawMiniFlag } from './HudRenderer';
import type { GameEngine } from '../engine/GameEngine';

export type GameMode = 'quick' | 'cup';

export interface CupBracketMatch {
  teamA: number; // índice en TEAMS (-1 si aún por definir)
  teamB: number;
  scoreA?: number;
  scoreB?: number;
  winner?: number;
}

export const CUP_ROUND_NAMES = [
  'GRUPO · FECHA 1',
  'GRUPO · FECHA 2',
  'GRUPO · FECHA 3',
  'PLAYOFF (16)',
  'OCTAVOS DE FINAL',
  'CUARTOS DE FINAL',
  'SEMIFINAL',
  'GRAN FINAL',
] as const;

export const CUP_FINAL_ROUND = 7;

export interface CupProgress {
  round: number; // 0..7 (8 partidos completos hasta levantar el trofeo!)
  userTeamIdx: number;
  matches: CupBracketMatch[]; // 8 enfrentamientos del camino al título
  pitches: number[]; // 8 canchas rotativas
  difficulties: ('easy' | 'normal' | 'hard' | 'legend')[];
}

let titleHeroMaleImg: HTMLImageElement | null = null;
let titleHeroMaleReady = false;
let titleHeroFemaleImg: HTMLImageElement | null = null;
let titleHeroFemaleReady = false;
const initialTitleHeroOffset = Math.random() < 0.5 ? 0 : 1;

function ensureTitleHeroImages(): void {
  if (typeof Image === 'undefined') return;
  if (!titleHeroMaleImg) {
    titleHeroMaleImg = new Image();
    titleHeroMaleImg.onload = () => {
      titleHeroMaleReady = true;
    };
    titleHeroMaleImg.src = './assets/title_hero_hd.jpg';
  }
  if (!titleHeroFemaleImg) {
    titleHeroFemaleImg = new Image();
    titleHeroFemaleImg.onload = () => {
      titleHeroFemaleReady = true;
    };
    titleHeroFemaleImg.src = './assets/title_hero_female_hd.jpg';
  }
}

function getTitleHeroImages(): HTMLImageElement[] {
  ensureTitleHeroImages();
  const list: HTMLImageElement[] = [];
  if (titleHeroMaleReady && titleHeroMaleImg) list.push(titleHeroMaleImg);
  if (titleHeroFemaleReady && titleHeroFemaleImg) list.push(titleHeroFemaleImg);
  return list;
}

function getDivisionHeroImage(division: GenderDivision): HTMLImageElement | null {
  ensureTitleHeroImages();
  if (division === 'female') {
    if (titleHeroFemaleReady && titleHeroFemaleImg) return titleHeroFemaleImg;
    return titleHeroMaleReady ? titleHeroMaleImg : null;
  }
  if (titleHeroMaleReady && titleHeroMaleImg) return titleHeroMaleImg;
  return titleHeroFemaleReady ? titleHeroFemaleImg : null;
}

/** Dibuja un panel o botón estilo Apple iOS 26 Liquid Glass sobre el canvas (vidrio translúcido + reflejo especular superior) */
function drawLiquidGlassRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  opts?: {
    tint?: string;
    border?: string;
    glow?: string;
    active?: boolean;
  }
): void {
  const tint = opts?.tint ?? 'rgba(15, 23, 42, 0.56)';
  const border = opts?.border ?? (opts?.active ? 'rgba(255, 255, 255, 0.62)' : 'rgba(255, 255, 255, 0.24)');

  ctx.save();
  if (opts?.glow) {
    ctx.shadowColor = opts.glow;
    ctx.shadowBlur = 10;
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = tint;
  ctx.fill();
  ctx.restore();

  // Gradiente de refracción especular superior (efecto lente Liquid Glass iOS 26)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();
  const sheen = ctx.createLinearGradient(x, y, x, y + h * 0.55);
  sheen.addColorStop(0, opts?.active ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.19)');
  sheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.04)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h * 0.55);

  // Filo superior luminoso de cristal
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(x + radius * 0.6, y + 0.6);
  ctx.lineTo(x + w - radius * 0.6, y + 0.6);
  ctx.stroke();
  ctx.restore();

  // Borde exterior de vidrio fino
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, radius);
  ctx.strokeStyle = border;
  ctx.lineWidth = opts?.active ? 1.4 : 1;
  ctx.stroke();
  ctx.restore();
}

export function drawTitleScreen(ctx: CanvasRenderingContext2D, time: number): void {
  const W = GAME_CONFIG.CANVAS_W;
  const H = GAME_CONFIG.CANVAS_H;

  ctx.fillStyle = '#06090d';
  ctx.fillRect(0, 0, W, H);

  const heroes = getTitleHeroImages();
  if (heroes.length > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if (heroes.length === 1) {
      ctx.drawImage(heroes[0], 0, 0, W, H);
    } else {
      // Rotación automática suave entre chicos y chicas cada 5.5 s con cross-fade de 1.1 s
      const slideDur = 5.5;
      const fadeDur = 1.1;
      const cycle = time / slideDur;
      const idxA = (Math.floor(cycle) + initialTitleHeroOffset) % heroes.length;
      const idxB = (idxA + 1) % heroes.length;
      const phase = (time % slideDur) / slideDur;
      const fadeStart = 1 - fadeDur / slideDur;
      ctx.drawImage(heroes[idxA], 0, 0, W, H);
      if (phase > fadeStart) {
        const t = (phase - fadeStart) / (1 - fadeStart);
        // Smoothstep para una transición súper limpia
        const alpha = t * t * (3 - 2 * t);
        ctx.globalAlpha = alpha;
        ctx.drawImage(heroes[idxB], 0, 0, W, H);
        ctx.globalAlpha = 1;
      }
    }
    // Viñeta suave arriba y abajo para máxima legibilidad del logo y botón
    const topVignette = ctx.createLinearGradient(0, 0, 0, 92);
    topVignette.addColorStop(0, 'rgba(6, 9, 18, 0.78)');
    topVignette.addColorStop(1, 'rgba(6, 9, 18, 0)');
    ctx.fillStyle = topVignette;
    ctx.fillRect(0, 0, W, 92);

    const botVignette = ctx.createLinearGradient(0, H - 54, 0, H);
    botVignette.addColorStop(0, 'rgba(6, 9, 18, 0)');
    botVignette.addColorStop(1, 'rgba(6, 9, 18, 0.88)');
    ctx.fillStyle = botVignette;
    ctx.fillRect(0, H - 54, W, 54);
    ctx.restore();
  } else {
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1ca62c' : '#24c436';
      ctx.fillRect(0, 152 + i * 15, W, 15);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 152, W, 2);
  }

  // Monedas, Diamantes y Copas ganadas arriba izquierda — cápsula Liquid Glass
  drawLiquidGlassRect(ctx, 6, 5, 134, 16, 8, {
    tint: 'rgba(15, 23, 42, 0.52)',
    border: 'rgba(255, 255, 255, 0.28)',
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fef9c3';
  ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    `🪙 ${playerProfile.data.coins}   💎 ${playerProfile.data.diamonds}   🏆 ${playerProfile.data.stats.cupsWon}`,
    12,
    15.5
  );

  // Logo estilo Guilty Gear / Arcade Chibi 2D HD arriba
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 26px "Segoe UI", Arial, sans-serif';
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#090d16';
  ctx.strokeText('SUPER KO', W / 2, 46);
  const logoGrad = ctx.createLinearGradient(0, 22, 0, 48);
  logoGrad.addColorStop(0, '#fef08a');
  logoGrad.addColorStop(0.55, '#facc15');
  logoGrad.addColorStop(1, '#ea580c');
  ctx.fillStyle = logoGrad;
  ctx.fillText('SUPER KO', W / 2, 46);

  ctx.font = '900 25px "Segoe UI", Arial, sans-serif';
  ctx.strokeText('SOCCER', W / 2, 72);
  const subGrad = ctx.createLinearGradient(0, 50, 0, 74);
  subGrad.addColorStop(0, '#e0f2fe');
  subGrad.addColorStop(0.5, '#38bdf8');
  subGrad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = subGrad;
  ctx.fillText('SOCCER', W / 2, 72);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('BY LAW GAMES · 6 VS 6 CHIBI-ANIME ARCADE', W / 2, 86);
  ctx.restore();

  // Botón pulsante Liquid Glass abajo para no tapar al capitán pateando el meteorito!
  const pulse = 0.88 + Math.sin(time * 5.5) * 0.12;
  ctx.save();
  ctx.globalAlpha = pulse;
  drawLiquidGlassRect(ctx, W / 2 - 112, H - 44, 224, 23, 11.5, {
    tint: 'rgba(245, 158, 11, 0.42)',
    border: 'rgba(254, 240, 138, 0.72)',
    glow: 'rgba(245, 158, 11, 0.55)',
    active: true,
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('TOCA AQUÍ O PULSA ENTER', W / 2, H - 29.5);
  ctx.restore();

  ctx.fillStyle = 'rgba(9, 13, 22, 0.82)';
  ctx.fillRect(0, H - 15, W, 15);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText('COPA MUNDIAL · 25 SÚPER TIROS 2D HD · WI-FI 1 VS 1 · TIENDA', W / 2, H - 5);
}

export interface SelectScreenState {
  mode: GameMode;
  division: GenderDivision;
  cpuDivision: GenderDivision;
  difficultyIdx: number;
  userTeamIdx: number;
  cpuTeamIdx: number;
  pitchIdx: number;
  tacticIdx: number;
  cursorRow: 0 | 1 | 2 | 3; // 0 = modo/tu equipo, 1 = rival, 2 = cancha, 3 = táctica
}

export function drawSelectScreen(
  ctx: CanvasRenderingContext2D,
  sel: SelectScreenState,
  time: number
): void {
  const W = GAME_CONFIG.CANVAS_W;
  const H = GAME_CONFIG.CANVAS_H;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, W, H);
  const bg = getDivisionHeroImage(sel.division);
  if (bg) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.24;
    ctx.drawImage(bg, 0, 0, W, H);
    ctx.restore();
  }

  // Cápsula Liquid Glass arriba a la IZQUIERDA (x: 14..216) dejando toda la derecha libre para Wi-Fi / Tienda / Guía / Menú!
  drawLiquidGlassRect(ctx, 14, 3, 204, 18, 9, {
    tint: 'rgba(15, 23, 42, 0.44)',
    border: 'rgba(255, 255, 255, 0.22)',
  });
  const quickActive = sel.mode === 'quick';
  const diff = DIFFICULTIES[sel.difficultyIdx] ?? DIFFICULTIES[1];
  drawPillBtn(ctx, 17, 5, 58, 14, 'RÁPIDO', quickActive, '#38bdf8');
  drawPillBtn(ctx, 78, 5, 52, 14, 'COPA', !quickActive, '#facc15');
  drawPillBtn(
    ctx,
    133,
    5,
    82,
    14,
    sel.mode === 'cup' ? 'PROGRESIVA' : diff.label,
    true,
    sel.mode === 'cup' ? '#94a3b8' : diff.color
  );

  const uTeam = TEAMS[sel.userTeamIdx];
  const cTeam = TEAMS[sel.cpuTeamIdx];
  const pitch = PITCHES[sel.pitchIdx];
  const tactic = TACTICS[sel.tacticIdx];

  const cardW = 188;
  drawTeamCard(ctx, 18, 25, cardW, 112, 'TU EQUIPO', uTeam, sel.cursorRow === 0, time, true, sel.division);
  if (sel.mode === 'quick') {
    drawTeamCard(ctx, W - 18 - cardW, 25, cardW, 112, 'RIVAL CPU', cTeam, sel.cursorRow === 1, time, false, sel.cpuDivision);
  } else {
    drawCupInfoCard(ctx, W - 18 - cardW, 25, cardW, 112);
  }

  // Fila inferior dividida: Izquierda = Cancha, Derecha = Táctica
  const rowY = 143;
  const halfW = 188;

  // Selector de Cancha — Liquid Glass
  drawLiquidGlassRect(ctx, 18, rowY, halfW, 46, 10, {
    tint: sel.cursorRow === 2 ? 'rgba(30, 58, 138, 0.52)' : 'rgba(15, 23, 42, 0.54)',
    border: sel.cursorRow === 2 ? 'rgba(253, 224, 71, 0.78)' : 'rgba(255, 255, 255, 0.22)',
    active: sel.cursorRow === 2,
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
  ctx.font = '700 7.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(sel.mode === 'cup' ? 'CANCHAS DE LA COPA:' : 'CANCHA (TOCA):', 26, rowY + 12);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    sel.mode === 'cup' ? '🌿→🪨→❄️→🏜️ ROTATIVAS' : `◀ ${pitch.emoji} ${pitch.name} ▶`,
    26,
    rowY + 26
  );
  ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
  ctx.font = '600 7px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    sel.mode === 'cup' ? '8 partidos · 16 selecciones · +10 💎' : pitch.desc.slice(0, 32),
    26,
    rowY + 38
  );

  // Selector de Táctica — Liquid Glass
  const rx = W - 18 - halfW;
  drawLiquidGlassRect(ctx, rx, rowY, halfW, 46, 10, {
    tint: sel.cursorRow === 3 ? 'rgba(30, 58, 138, 0.52)' : 'rgba(15, 23, 42, 0.54)',
    border: sel.cursorRow === 3 ? 'rgba(253, 224, 71, 0.78)' : 'rgba(255, 255, 255, 0.22)',
    active: sel.cursorRow === 3,
  });

  ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
  ctx.font = '700 7.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('TÁCTICA (TOCA):', rx + 8, rowY + 12);
  ctx.fillStyle = '#fef08a';
  ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`◀ ${tactic.name} ▶`, rx + 8, rowY + 26);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
  ctx.font = '600 7px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(tactic.desc.slice(0, 32), rx + 8, rowY + 38);

  // Botón iniciar partido / copa — Cápsula Liquid Glass elegante (mismo estilo cristalino que Wi-Fi / Tienda!)
  const btnW = 210;
  drawLiquidGlassRect(ctx, W / 2 - btnW / 2, 198, btnW, 26, 13, {
    tint: sel.mode === 'cup' ? 'rgba(245, 158, 11, 0.34)' : 'rgba(34, 197, 94, 0.34)',
    border: sel.mode === 'cup' ? 'rgba(253, 224, 71, 0.58)' : 'rgba(134, 239, 172, 0.58)',
    glow: sel.mode === 'cup' ? 'rgba(245, 158, 11, 0.32)' : 'rgba(34, 197, 94, 0.32)',
    active: true,
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 10.5px -apple-system, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    sel.mode === 'cup' ? 'INICIAR COPA' : 'JUGAR PARTIDO',
    W / 2,
    214.5
  );

  // Saldo compacto en cápsula Liquid Glass abajo-izquierda (sin estorbar arriba!)
  drawLiquidGlassRect(ctx, 18, 202, 80, 18, 9, {
    tint: 'rgba(15, 23, 42, 0.48)',
    border: 'rgba(255, 255, 255, 0.22)',
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef9c3';
  ctx.font = '700 7.5px -apple-system, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`🪙 ${playerProfile.data.coins}   💎 ${playerProfile.data.diamonds}`, 58, 213.5);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
  ctx.font = '600 7px -apple-system, "Segoe UI", system-ui, sans-serif';
  ctx.fillText('TIP: ABRE TIENDA ARRIBA PARA EQUIPAR SKINS 2D HD Y SÚPER TIROS', W / 2, H - 4);
}

function drawPillBtn(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  active: boolean,
  activeColor: string
): void {
  // Mismo acabado cristal translúcido iOS 26 Liquid Glass que los botones Wi-Fi / Tienda / Menú!
  drawLiquidGlassRect(ctx, x, y, w, h, h / 2, {
    tint: active ? activeColor + '42' : 'rgba(255, 255, 255, 0.08)',
    border: active ? activeColor + 'aa' : 'rgba(255, 255, 255, 0.22)',
    active,
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = active ? '#ffffff' : 'rgba(226, 232, 240, 0.82)';
  ctx.font = '700 7.4px -apple-system, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(text, x + w / 2, y + h * 0.68);
}

function drawCupInfoCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  drawLiquidGlassRect(ctx, x, y, w, h, 12, {
    tint: 'rgba(15, 23, 42, 0.56)',
    border: 'rgba(250, 204, 21, 0.52)',
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = '800 9.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('🏆 COPA MUNDIAL (8 PARTIDOS)', x + w / 2, y + 16);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 7.4px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('• P1–P3: GRUPOS (🟢 Fácil / 🟡 Normal)', x + 9, y + 32);
  ctx.fillText('• P4: PLAYOFF · P5–P6: OCTAVOS/CUARTOS', x + 9, y + 46);
  ctx.fillText('• P7: SEMIFINAL · P8: GRAN FINAL 💀', x + 9, y + 60);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
  ctx.fillText('16 selecciones · 8 rivales distintos', x + 9, y + 74);

  drawLiquidGlassRect(ctx, x + 10, y + 83, w - 20, 21, 8, {
    tint: 'rgba(56, 189, 248, 0.22)',
    border: 'rgba(125, 211, 252, 0.45)',
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '800 8.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PREMIO CAMPEÓN: +10 💎', x + w / 2, y + 97);
}

function drawTeamCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  team: TeamDef,
  selected: boolean,
  time: number,
  isUser: boolean,
  division: GenderDivision
): void {
  drawLiquidGlassRect(ctx, x, y, w, h, 12, {
    tint: selected ? 'rgba(30, 58, 138, 0.46)' : 'rgba(15, 23, 42, 0.54)',
    border: selected ? 'rgba(253, 224, 71, 0.78)' : 'rgba(255, 255, 255, 0.22)',
    active: selected,
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = selected ? '#fde047' : '#94a3b8';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(label, x + w / 2, y + 12);

  drawMiniFlag(ctx, x + 12, y + 18, team.flagColors);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(`◀ ${team.name} ▶`, x + 30, y + 26);

  const baseCosmetics = buildPlayerCosmetics(team, 5, false, true, division);
  const previewCosmetics = isUser
    ? playerProfile.applyToCaptainCosmetics(baseCosmetics)
    : baseCosmetics;

  drawLayeredPlayer(
    ctx,
    {
      x: x + 34,
      y: y + 74,
      z: 0,
      facing: 1,
      state: selected ? 'run' : 'idle',
      animTime: time,
      isCaptain: true,
      isUserTeam: selected,
      isKeeper: false,
      hasBall: false,
      flashTimer: 0,
      hp: 100,
      maxHp: 100,
      koTimer: 0,
      koMaxDuration: 4.5,
      cosmetics: previewCosmetics,
    },
    0,
    0
  );

  drawStatBar(ctx, x + 68, y + 40, 'VEL', team.stats.speed, '#38bdf8');
  drawStatBar(ctx, x + 68, y + 53, 'POT', team.stats.power, '#f97316');
  drawStatBar(ctx, x + 68, y + 66, 'AGU', team.stats.toughness, '#22c55e');

  const rawCustomShot = isUser ? playerProfile.getEquippedSuperShotOverride() : null;
  const customShot =
    (rawCustomShot === 'heart' && division !== 'female') ||
    (rawCustomShot === 'beer' && division !== 'male')
      ? null
      : rawCustomShot;
  const shotLabel = customShot ? SUPER_SHOT_NAMES[customShot] : team.superShotName;

  // Etiqueta del Súper Tiro en cápsula Liquid Glass sutil (tocable para rotar entre tiros comprados!)
  const multiShots = isUser && playerProfile.getOwnedCount('supershot') > 1;
  drawLiquidGlassRect(ctx, x + 8, y + 86, w - 74, 20, 10, {
    tint: multiShots ? 'rgba(30, 58, 138, 0.56)' : 'rgba(15, 23, 42, 0.45)',
    border: multiShots ? 'rgba(250, 204, 21, 0.52)' : 'rgba(255, 255, 255, 0.16)',
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef08a';
  ctx.font = '700 6.8px -apple-system, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    multiShots ? `⚡ ${shotLabel} ▸` : `⚡ ${shotLabel}`,
    x + 8 + (w - 74) / 2,
    y + 98.5
  );

  // Indicador discreto ✨ AURA sobre el personaje si el jugador compró varias auras/skins!
  if (isUser && playerProfile.getOwnedCount('skin') > 1) {
    drawLiquidGlassRect(ctx, x + 10, y + 73, 48, 11, 5.5, {
      tint: 'rgba(88, 28, 135, 0.65)',
      border: 'rgba(216, 180, 254, 0.6)',
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5d0fe';
    ctx.font = '800 5.6px -apple-system, "Segoe UI", system-ui, sans-serif';
    ctx.fillText('✨ AURA ▸', x + 34, y + 80.5);
  }

  // Botón Liquid Glass de sexo (♂ MASC / ♀ FEM) abajo-derecha de la tarjeta
  drawPillBtn(
    ctx,
    x + w - 62,
    y + 86,
    54,
    20,
    division === 'female' ? '♀ FEM' : '♂ MASC',
    true,
    division === 'female' ? '#ec4899' : '#38bdf8'
  );
}

function drawStatBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  val: number,
  color: string
): void {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(label, x, y + 7);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < val ? color : '#334155';
    ctx.fillRect(x + 26 + i * 14, y, 10, 7);
  }
}

function drawConfetti(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  colors: string[],
  count: number
): void {
  for (let i = 0; i < count; i++) {
    const seed = i * 37.7;
    const x = ((seed * 19 + Math.sin(t * 2.2 + i) * 18) % W + W) % W;
    const y = ((t * (42 + (i % 5) * 11) + seed * 13) % (H + 16)) - 8;
    const rot = t * 5 + i;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(-2.5, -1.2, 5, 2.4);
    ctx.restore();
  }
}

function drawFireworks(ctx: CanvasRenderingContext2D, W: number, H: number, t: number): void {
  const bursts = [
    { cx: W * 0.2, cy: H * 0.24, delay: 0.0, color: '#fde047' },
    { cx: W * 0.8, cy: H * 0.22, delay: 0.45, color: '#38bdf8' },
    { cx: W * 0.34, cy: H * 0.16, delay: 0.9, color: '#f472b6' },
    { cx: W * 0.68, cy: H * 0.18, delay: 1.35, color: '#4ade80' },
  ];
  for (const b of bursts) {
    const localT = (t - b.delay + 4) % 1.8;
    if (localT > 1.15) continue;
    const progress = localT / 1.15;
    const radius = 6 + progress * 34;
    const alpha = Math.max(0, 1 - progress);
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2 + progress * 0.3;
      const px = b.cx + Math.cos(ang) * radius;
      const py = b.cy + Math.sin(ang) * radius + progress * progress * 8;
      ctx.fillStyle = k % 2 === 0 ? b.color : '#ffffff';
      ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
    }
    ctx.restore();
  }
}

function drawGoldenTrophy(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 1 + Math.sin(t * 7) * 0.05;
  ctx.scale(pulse, pulse);

  // Halo dorado detrás de la copa
  ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
  ctx.beginPath();
  ctx.arc(0, -4, 22, 0, Math.PI * 2);
  ctx.fill();

  // Base de madera/oro
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-10, 12, 20, 5);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-7, 9, 14, 3);
  ctx.fillRect(-3, 2, 6, 8);

  // Asas laterales de la copa
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-11, -7, 5, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(11, -7, 5, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  // Cuerpo dorado principal de la copa
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(-11, -16);
  ctx.lineTo(11, -16);
  ctx.lineTo(8, -1);
  ctx.quadraticCurveTo(0, 5, -8, -1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Brillo especular
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(-7, -14, 3, 11);

  // Estrellas destellando alrededor
  for (let i = 0; i < 4; i++) {
    const a = t * 3 + i * 1.57;
    const sx = Math.cos(a) * 18;
    const sy = -6 + Math.sin(a) * 14;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 1, sy - 3, 2, 6);
    ctx.fillRect(sx - 3, sy - 1, 6, 2);
  }
  ctx.restore();
}

export function drawOverlayModal(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  tacticId: TacticId,
  reward: MatchRewardBreakdown | null,
  cup: CupProgress | null,
  celebrationTime = 99
): void {
  const W = GAME_CONFIG.CANVAS_W;
  const H = GAME_CONFIG.CANVAS_H;

  if (engine.phase === 'fulltime') {
    const won = engine.score[0] > engine.score[1];
    const cupChampion = Boolean(cup && won && cup.round === CUP_FINAL_ROUND);
    const introDur = cupChampion ? 3.2 : won ? 1.5 : 1.1;
    const teamColors = [
      engine.teams[0].flagColors[0],
      engine.teams[0].flagColors[1],
      '#fde047',
      '#38bdf8',
      '#f472b6',
    ];

    // --- FASE 1: ANIMACIÓN DE CELEBRACIÓN ANTES DEL RESUMEN ---
    if (celebrationTime < introDur) {
      if (cupChampion) {
        // ¡GRAN CEREMONIA DE CAMPEÓN DE LA COPA!
        ctx.fillStyle = 'rgba(7, 12, 26, 0.88)';
        ctx.fillRect(0, 0, W, H);

        // Reflectores dorados girando en el fondo
        ctx.save();
        ctx.translate(W / 2, H - 18);
        for (let b = -1; b <= 1; b += 2) {
          ctx.save();
          ctx.rotate(b * (0.32 + Math.sin(celebrationTime * 2.4) * 0.16));
          ctx.fillStyle = 'rgba(253, 224, 71, 0.12)';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-36, -H);
          ctx.lineTo(36, -H);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();

        drawFireworks(ctx, W, H, celebrationTime);
        drawConfetti(ctx, W, H, celebrationTime, teamColors, 48);

        // Podio dorado #1
        ctx.fillStyle = '#d97706';
        ctx.fillRect(W / 2 - 44, H - 52, 88, 36);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(W / 2 - 44, H - 52, 88, 6);
        ctx.fillStyle = '#78350f';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('1°', W / 2, H - 27);

        // Capitán y compañeros saltando en el podio con la Copa!
        const userPlayers = engine.players.filter((p) => p.teamIndex === 0 && !p.isKeeper);
        const captain = userPlayers.find((p) => p.isCaptain) ?? userPlayers[0];
        const mates = userPlayers.filter((p) => p.id !== captain?.id).slice(0, 2);

        mates.forEach((m, idx) => {
          const mx = W / 2 + (idx === 0 ? -74 : 74);
          const jumpZ = Math.abs(Math.sin(celebrationTime * 6.5 + idx * 1.4)) * 10;
          drawLayeredPlayer(
            ctx,
            {
              x: mx,
              y: H - 26,
              z: jumpZ,
              facing: idx === 0 ? 1 : -1,
              state: 'jump',
              animTime: celebrationTime,
              isCaptain: false,
              isUserTeam: true,
              isKeeper: false,
              hasBall: false,
              flashTimer: 0,
              hp: 100,
              maxHp: 100,
              koTimer: 0,
              koMaxDuration: 4.5,
              cosmetics: m.cosmetics,
            },
            0,
            0
          );
        });

        if (captain) {
          const capJump = Math.abs(Math.sin(celebrationTime * 7.5)) * 11;
          drawLayeredPlayer(
            ctx,
            {
              x: W / 2,
              y: H - 54,
              z: capJump,
              facing: 1,
              state: 'jump',
              animTime: celebrationTime,
              isCaptain: true,
              isUserTeam: true,
              isKeeper: false,
              hasBall: false,
              flashTimer: 0,
              hp: 100,
              maxHp: 100,
              koTimer: 0,
              koMaxDuration: 4.5,
              cosmetics: captain.cosmetics,
            },
            0,
            0
          );
          // ¡Trofeo dorado gigante sostenido en alto!
          drawGoldenTrophy(ctx, W / 2, H - 96 - capJump * 0.6, celebrationTime);
        }

        // Título rebotando con premio de diamantes
        const pop = Math.min(1, celebrationTime / 0.35);
        ctx.save();
        ctx.translate(W / 2, 34);
        ctx.scale(0.85 + pop * 0.15, 0.85 + pop * 0.15);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 17px monospace';
        ctx.fillText('🏆 ¡CAMPEÓN DE LA COPA! 🏆', 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`${engine.teams[0].name.toUpperCase()} SE LLEVA EL TROFEO`, 0, 17);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 9.5px monospace';
        ctx.fillText('+💎 5 DIAMANTES  ·  ¡GLORIA TOTAL!', 0, 32);
        ctx.restore();
        return;
      }

      // ¡ANIMACIÓN CORTA AL TERMINAR UN PARTIDO NORMAL / RONDA DE COPA!
      ctx.fillStyle = 'rgba(7, 12, 26, 0.72)';
      ctx.fillRect(0, 0, W, H);
      if (won) {
        drawConfetti(ctx, W, H, celebrationTime, teamColors, 30);
      }

      const pop = Math.min(1, celebrationTime / 0.25);
      ctx.save();
      ctx.translate(W / 2, H / 2 - 22);
      ctx.scale(0.75 + pop * 0.25, 0.75 + pop * 0.25);
      ctx.textAlign = 'center';
      ctx.fillStyle = won ? '#4ade80' : '#f87171';
      ctx.font = 'bold 18px monospace';
      const title =
        cup && won && cup.round < CUP_FINAL_ROUND
          ? `🏆 ¡A ${CUP_ROUND_NAMES[cup.round + 1]}!`
          : won
            ? '🎉 ¡VICTORIA! 🎉'
            : '⏱️ ¡FIN DEL PARTIDO!';
      ctx.fillText(title, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(
        `${engine.teams[0].code} ${engine.score[0]}  -  ${engine.score[1]} ${engine.teams[1].code}`,
        0,
        22
      );
      ctx.restore();

      if (won) {
        const cap = engine.players.find((p) => p.teamIndex === 0 && p.isCaptain);
        if (cap) {
          const jz = Math.abs(Math.sin(celebrationTime * 8.5)) * 12;
          drawLayeredPlayer(
            ctx,
            {
              x: W / 2,
              y: H / 2 + 54,
              z: jz,
              facing: 1,
              state: 'jump',
              animTime: celebrationTime,
              isCaptain: true,
              isUserTeam: true,
              isKeeper: false,
              hasBall: false,
              flashTimer: 0,
              hp: 100,
              maxHp: 100,
              koTimer: 0,
              koMaxDuration: 4.5,
              cosmetics: cap.cosmetics,
            },
            0,
            0
          );
        }
      }
      return;
    }

    // --- FASE 2: FONDO FESTIVO DETRÁS DEL MODAL DE RESUMEN ---
    ctx.fillStyle = 'rgba(0, 0, 0, 0.76)';
    ctx.fillRect(0, 0, W, H);
    if (cupChampion) {
      drawFireworks(ctx, W, H, celebrationTime);
      drawConfetti(ctx, W, H, celebrationTime, teamColors, 32);
    } else if (won) {
      drawConfetti(ctx, W, H, celebrationTime, teamColors, 18);
    }
  } else {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.76)';
    ctx.fillRect(0, 0, W, H);
  }

  const bw = 300;
  const bh = 164;
  const x = Math.floor((W - bw) / 2);
  const y = Math.floor((H - bh) / 2);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x, y, bw, bh);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);

  ctx.textAlign = 'center';

  if (engine.phase === 'paused') {
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('PAUSA', W / 2, y + 36);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('ENTER / A — CONTINUAR', W / 2, y + 78);
    ctx.fillText('B — VOLVER AL MENÚ', W / 2, y + 106);
    return;
  }

  if (engine.phase === 'halftime') {
    const tac = TACTICS.find((t) => t.id === tacticId) ?? TACTICS[1];
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('ENTRETIEMPO · CAMBIO DE LADO', W / 2, y + 26);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(
      `${engine.teams[0].code} ${engine.score[0]}  -  ${engine.score[1]} ${engine.teams[1].code}`,
      W / 2,
      y + 56
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('CAMBIAR TÁCTICA (←/→):', W / 2, y + 82);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`◀ ${tac.name} ▶`, W / 2, y + 98);

    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('ENTER / A / B — 2do TIEMPO', W / 2, y + 136);
    return;
  }

  if (engine.phase === 'fulltime') {
    const won = engine.score[0] > engine.score[1];
    const cupChampion = Boolean(cup && won && cup.round === CUP_FINAL_ROUND);

    ctx.fillStyle = cupChampion ? '#fde047' : won ? '#4ade80' : '#f87171';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(
      cupChampion
        ? '🏆 ¡CAMPEÓN DE LA COPA!'
        : cup && won
          ? `¡AVANZAS A ${CUP_ROUND_NAMES[cup.round + 1]}!`
          : won
            ? '¡VICTORIA!'
            : 'FIN DEL PARTIDO',
      W / 2,
      y + 24
    );

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(
      `${engine.teams[0].code} ${engine.score[0]}  -  ${engine.score[1]} ${engine.teams[1].code}`,
      W / 2,
      y + 50
    );

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 8.5px monospace';
    ctx.fillText(
      `KOs LOGRADOS: ${engine.koCount[0]}   ·   KOs RECIBIDOS: ${engine.koCount[1]}`,
      W / 2,
      y + 70
    );

    if (reward) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 16, y + 79, bw - 32, 38);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 10px monospace';
      const diamondText = reward.totalDiamonds > 0 ? `   +💎 ${reward.totalDiamonds}` : '';
      ctx.fillText(`+🪙 ${reward.totalCoins} MONEDAS${diamondText}`, W / 2, y + 95);
      ctx.fillStyle = reward.streakDiamonds > 0 ? '#38bdf8' : '#94a3b8';
      ctx.font = '7.5px monospace';
      const detail =
        reward.streakDiamonds > 0
          ? `🔥 ¡5 VICTORIAS SEGUIDAS! (+3 💎 DIAMANTES)`
          : `Partido:+${reward.matchCoins}🪙  Bono:+${reward.bonusCoins}🪙  Racha: ${reward.winStreak % 5}/5`;
      ctx.fillText(detail, W / 2, y + 109);
    }

    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(
      cup && won && cup.round < CUP_FINAL_ROUND
        ? `ENTER / A — PARTIDO ${cup.round + 2} DE 8`
        : 'ENTER / A — JUGAR OTRA VEZ',
      W / 2,
      y + 134
    );
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 8.5px monospace';
    ctx.fillText('B — MENÚ   ·   🛒 TIENDA ARRIBA', W / 2, y + 151);
  }
}

/**
 * Pantalla visual del Camino de 8 Partidos al Trofeo de la Copa Mundial (16 selecciones).
 * 2 filas × 4 partidos (Grupos 1-3 -> Playoff -> Octavos -> Cuartos -> Semifinal -> Gran Final 🏆).
 */
export function drawCupBracketScreen(
  ctx: CanvasRenderingContext2D,
  cup: CupProgress,
  time: number
): void {
  const W = GAME_CONFIG.CANVAS_W;
  const H = GAME_CONFIG.CANVAS_H;

  ctx.fillStyle = '#090f1d';
  ctx.fillRect(0, 0, W, H);

  // Encabezado Copa Mundial
  ctx.fillStyle = '#111c33';
  ctx.fillRect(0, 0, W, 26);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(0, 25, W, 1.5);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(
    `🏆 COPA MUNDIAL — PARTIDO ${cup.round + 1}/8: ${CUP_ROUND_NAMES[cup.round]}`,
    W / 2,
    17
  );

  const shortTitles = [
    'P1 · GRUPO 1',
    'P2 · GRUPO 2',
    'P3 · GRUPO 3',
    'P4 · PLAYOFF',
    'P5 · OCTAVOS',
    'P6 · CUARTOS',
    'P7 · SEMIFINAL',
    'P8 · 🏆 FINAL',
  ];

  const cardW = 94;
  const cardH = 62;
  const gapX = 9;
  const startX = Math.round((W - (cardW * 4 + gapX * 3)) / 2);
  const rowYs = [36, 114];

  for (let i = 0; i < 8; i++) {
    const row = i < 4 ? 0 : 1;
    const col = i % 4;
    const x = startX + col * (cardW + gapX);
    const y = rowYs[row];
    const m = cup.matches[i];
    const isCurrent = i === cup.round;
    const isDone = i < cup.round && m.winner !== undefined;
    const isLocked = i > cup.round;

    // Flecha conectora al siguiente partido
    if (col < 3) {
      ctx.strokeStyle = isDone ? '#4ade80' : '#334155';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + cardW + 1, y + cardH / 2);
      ctx.lineTo(x + cardW + gapX - 1, y + cardH / 2);
      ctx.stroke();
    }

    // Caja de partido
    ctx.fillStyle = isCurrent ? '#172554' : isDone ? '#0f1f1a' : '#111827';
    ctx.fillRect(x, y, cardW, cardH);
    ctx.strokeStyle = isCurrent
      ? Math.floor(time * 6) % 2 === 0
        ? '#fde047'
        : '#38bdf8'
      : isDone
        ? '#22c55e'
        : '#334155';
    ctx.lineWidth = isCurrent ? 2 : 1.1;
    ctx.strokeRect(x + 0.5, y + 0.5, cardW - 1, cardH - 1);

    // Título de ronda
    ctx.fillStyle = isCurrent ? '#fde047' : isDone ? '#4ade80' : '#64748b';
    ctx.fillRect(x + 1, y + 1, cardW - 2, 13);
    ctx.textAlign = 'center';
    ctx.fillStyle = isCurrent || isDone ? '#090d16' : '#e2e8f0';
    ctx.font = 'bold 7px monospace';
    ctx.fillText(shortTitles[i], x + cardW / 2, y + 10);

    // Filas de los 2 equipos
    const drawMiniTeamRow = (teamIdx: number, score: number | undefined, ry: number, isUser: boolean): void => {
      const t = TEAMS[teamIdx];
      if (!t) return;
      drawMiniFlag(ctx, x + 5, ry + 3, t.flagColors);
      ctx.textAlign = 'left';
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = isLocked && !isUser ? '#64748b' : isUser ? '#fde047' : '#f1f5f9';
      ctx.fillText(t.code, x + 22, ry + 11);

      if (score !== undefined) {
        ctx.textAlign = 'right';
        ctx.fillStyle = isUser ? '#4ade80' : '#f87171';
        ctx.fillText(String(score), x + cardW - 6, ry + 11);
      } else if (isCurrent && isUser) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('TÚ', x + cardW - 5, ry + 11);
      }
    };

    drawMiniTeamRow(m.teamA, m.scoreA, y + 17, m.teamA === cup.userTeamIdx);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 4, y + 32, cardW - 8, 1);
    drawMiniTeamRow(m.teamB, m.scoreB, y + 34, m.teamB === cup.userTeamIdx);

    // Pie de cancha / estado
    const pDef = PITCHES[cup.pitches[i]] ?? PITCHES[0];
    ctx.textAlign = 'center';
    ctx.font = 'bold 6.5px monospace';
    ctx.fillStyle = isDone ? '#4ade80' : isCurrent ? '#7dd3fc' : '#64748b';
    ctx.fillText(
      isDone ? '✓ GANADO' : `${pDef.emoji} ${pDef.name.slice(0, 11)}`,
      x + cardW / 2,
      y + 57
    );
  }

  // Barra inferior con info del próximo partido y botón Jugar
  const pitch = PITCHES[cup.pitches[cup.round]] ?? PITCHES[0];
  const diffId = cup.difficulties[cup.round] ?? 'normal';
  const diffLabel =
    diffId === 'easy'
      ? '🟢 FÁCIL'
      : diffId === 'normal'
        ? '🟡 NORMAL'
        : diffId === 'hard'
          ? '🔴 DIFÍCIL'
          : '💀 LEYENDA';
  const curMatch = cup.matches[cup.round];
  const oppIdx = curMatch.teamA === cup.userTeamIdx ? curMatch.teamB : curMatch.teamA;
  const oppName = oppIdx >= 0 ? TEAMS[oppIdx].name : 'RIVAL';

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, H - 38, W, 38);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, H - 38, W, 1);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(`SIGUIENTE: vs ${oppName} · ${pitch.emoji} ${pitch.name} · ${diffLabel}`, 12, H - 16);

  const pulse = Math.floor(time * 3) % 2 === 0;
  ctx.fillStyle = pulse ? '#16a34a' : '#22c55e';
  ctx.fillRect(W - 144, H - 31, 132, 23);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(W - 144, H - 31, 132, 23);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 9.5px monospace';
  ctx.fillText('⚽ JUGAR (ENTER)', W - 78, H - 16);
}
