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

export interface CupProgress {
  round: 0 | 1 | 2; // 0 = Cuartos, 1 = Semifinal, 2 = Final
  userTeamIdx: number;
  qf: CupBracketMatch[]; // 4 partidos (8 selecciones)
  sf: CupBracketMatch[]; // 2 partidos (4 selecciones)
  final: CupBracketMatch; // 1 partido (2 selecciones)
  pitches: number[]; // índices en PITCHES (Cuartos, Semifinal, Final)
}

export const CUP_ROUND_NAMES = ['CUARTOS DE FINAL', 'SEMIFINAL', 'GRAN FINAL'] as const;

let titleHeroImg: HTMLImageElement | null = null;
let titleHeroReady = false;
function getTitleHeroImage(): HTMLImageElement | null {
  if (!titleHeroImg && typeof Image !== 'undefined') {
    titleHeroImg = new Image();
    titleHeroImg.onload = () => {
      titleHeroReady = true;
    };
    titleHeroImg.src = './assets/title_hero_hd.jpg';
  }
  return titleHeroReady ? titleHeroImg : null;
}

export function drawTitleScreen(ctx: CanvasRenderingContext2D, time: number): void {
  const W = GAME_CONFIG.CANVAS_W;
  const H = GAME_CONFIG.CANVAS_H;

  ctx.fillStyle = '#06090d';
  ctx.fillRect(0, 0, W, H);

  const hero = getTitleHeroImage();
  if (hero) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(hero, 0, 0, W, H);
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

  // Monedas, Diamantes y Copas ganadas arriba izquierda
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(6, 10, 20, 0.72)';
  ctx.beginPath();
  ctx.roundRect(6, 5, 166, 15, 4);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(
    `🪙 ${playerProfile.data.coins}   💎 ${playerProfile.data.diamonds}   🔥 ${playerProfile.data.winStreak % 5}/5   🏆 ${playerProfile.data.stats.cupsWon}`,
    10,
    15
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

  // Botón pulsante limpio abajo para no tapar al capitán pateando el meteorito!
  const pulse = 0.85 + Math.sin(time * 5.5) * 0.15;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 108, H - 44, 216, 22, 6);
  const btnGrad = ctx.createLinearGradient(W / 2 - 108, H - 44, W / 2 + 108, H - 22);
  btnGrad.addColorStop(0, '#ea580c');
  btnGrad.addColorStop(0.5, '#f59e0b');
  btnGrad.addColorStop(1, '#ea580c');
  ctx.fillStyle = btnGrad;
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#090d16';
  ctx.font = '900 10px "Segoe UI", Arial, sans-serif';
  ctx.fillText('⚽  TOCA AQUÍ O PULSA ENTER  ⚽', W / 2, H - 30);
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
  const bg = getTitleHeroImage();
  if (bg) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.24;
    ctx.drawImage(bg, 0, 0, W, H);
    ctx.restore();
  }

  // Encabezado con monedas, diamantes, modo y división Masculino/Femenino!
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(`🪙${playerProfile.data.coins} 💎${playerProfile.data.diamonds}`, 14, 15);

  // Botones de modo + Dificultad CPU (el sexo ♂/♀ ahora está dentro de cada tarjeta de equipo!)
  const quickActive = sel.mode === 'quick';
  const diff = DIFFICULTIES[sel.difficultyIdx] ?? DIFFICULTIES[1];
  drawPillBtn(ctx, 108, 4, 72, 16, '⚽ RÁPIDO', quickActive, '#2563eb');
  drawPillBtn(ctx, 186, 4, 68, 16, '🏆 COPA', !quickActive, '#d97706');
  drawPillBtn(
    ctx,
    260,
    4,
    92,
    16,
    sel.mode === 'cup' ? '📈 PROGRESIVA' : diff.label,
    true,
    sel.mode === 'cup' ? '#475569' : diff.color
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

  // Selector de Cancha
  ctx.fillStyle = '#111827';
  ctx.fillRect(18, rowY, halfW, 46);
  ctx.strokeStyle = sel.cursorRow === 2 ? '#fde047' : '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(19, rowY + 1, halfW - 2, 44);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText(sel.mode === 'cup' ? 'CANCHAS DE LA COPA:' : 'CANCHA (TOCA):', 25, rowY + 12);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 10px monospace';
  ctx.fillText(
    sel.mode === 'cup' ? '🌿→🪨→❄️→🏜️ ROTATIVAS' : `◀ ${pitch.emoji} ${pitch.name} ▶`,
    25,
    rowY + 26
  );
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '7px monospace';
  ctx.fillText(
    sel.mode === 'cup' ? '3 rondas · premio +250 monedas' : pitch.desc.slice(0, 32),
    25,
    rowY + 38
  );

  // Selector de Táctica
  const rx = W - 18 - halfW;
  ctx.fillStyle = '#111827';
  ctx.fillRect(rx, rowY, halfW, 46);
  ctx.strokeStyle = sel.cursorRow === 3 ? '#fde047' : '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(rx + 1, rowY + 1, halfW - 2, 44);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText('TÁCTICA (TOCA):', rx + 7, rowY + 12);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 10px monospace';
  ctx.fillText(`◀ ${tactic.name} ▶`, rx + 7, rowY + 26);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '7px monospace';
  ctx.fillText(tactic.desc.slice(0, 32), rx + 7, rowY + 38);

  // Botón iniciar partido / copa
  const btnW = 240;
  ctx.fillStyle = sel.mode === 'cup' ? '#d97706' : '#16a34a';
  ctx.fillRect(W / 2 - btnW / 2, 198, btnW, 28);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(W / 2 - btnW / 2 + 1, 199, btnW - 2, 26);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(
    sel.mode === 'cup' ? '🏆 ¡INICIAR COPA! (ENTER)' : '⚽ ¡JUGAR PARTIDO! (ENTER)',
    W / 2,
    216
  );

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText('TIP: ABRE 🛒 TIENDA ARRIBA PARA EQUIPAR SKINS 2D HD Y SÚPER TIROS', W / 2, H - 4);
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
  ctx.fillStyle = active ? activeColor : '#1e293b';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = active ? '#fde047' : '#475569';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(text, x + w / 2, y + 11);
}

function drawCupInfoCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.fillStyle = '#111827';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 9.5px monospace';
  ctx.fillText('🏆 COPA MUNDIAL (8 EQUIPOS)', x + w / 2, y + 18);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('• CUARTOS (8→4) · 🟡 Normal', x + 10, y + 38);
  ctx.fillText('• SEMIFINAL (4→2) · 🔴 Difícil', x + 10, y + 54);
  ctx.fillText('• GRAN FINAL (2→1) · 💀 Leyenda', x + 10, y + 70);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 10, y + 82, w - 20, 22);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 8.5px monospace';
  ctx.fillText('PREMIO CAMPEÓN: +5 💎', x + w / 2, y + 96);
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
  ctx.fillStyle = '#111827';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = selected ? '#fde047' : '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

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

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 8, y + 86, w - 74, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText(`⚡ ${shotLabel}`, x + 8 + (w - 74) / 2, y + 99);

  // Botón grande y despejado de sexo (♂ MASC / ♀ FEM) abajo-derecha de la tarjeta (nunca tapado por el menú superior!)
  drawPillBtn(
    ctx,
    x + w - 62,
    y + 86,
    54,
    20,
    division === 'female' ? '♀ FEM' : '♂ MASC',
    true,
    division === 'female' ? '#db2777' : '#0284c7'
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
    const cupChampion = Boolean(cup && won && cup.round === 2);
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
        cup && won && cup.round < 2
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
    const cupChampion = Boolean(cup && won && cup.round === 2);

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
      cup && won && cup.round < 2
        ? 'ENTER / A — SIGUIENTE RONDA'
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
 * Pantalla visual de llaves eliminatorias de la Copa Mundial (8 selecciones -> 4 -> 2 -> Campeón).
 * Muestra los equipos eliminados tachados y los que avanzan en cada fase!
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
  ctx.fillRect(0, 0, W, 28);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(0, 27, W, 1.5);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`🏆 COPA MUNDIAL — ${CUP_ROUND_NAMES[cup.round]}`, W / 2, 18);

  // Títulos de columnas
  ctx.font = 'bold 7.5px monospace';
  ctx.fillStyle = cup.round === 0 ? '#fde047' : '#64748b';
  ctx.fillText('CUARTOS (8)', 64, 40);
  ctx.fillStyle = cup.round === 1 ? '#fde047' : '#64748b';
  ctx.fillText('SEMIFINAL (4)', 198, 40);
  ctx.fillStyle = cup.round === 2 ? '#fde047' : '#64748b';
  ctx.fillText('GRAN FINAL (2)', 334, 40);

  const drawMatchBox = (
    m: CupBracketMatch,
    x: number,
    y: number,
    w: number,
    isUserCurrent: boolean
  ): void => {
    const rowH = 14;
    const h = rowH * 2 + 2;
    ctx.fillStyle = '#111827';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = isUserCurrent
      ? Math.floor(time * 6) % 2 === 0
        ? '#fde047'
        : '#38bdf8'
      : m.winner !== undefined
        ? '#334155'
        : '#1e293b';
    ctx.lineWidth = isUserCurrent ? 1.8 : 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    const drawRow = (teamIdx: number, score: number | undefined, ry: number): void => {
      if (teamIdx < 0) {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#475569';
        ctx.font = 'bold 7.5px monospace';
        ctx.fillText('Por definir...', x + 6, ry + 10);
        return;
      }
      const t = TEAMS[teamIdx];
      const isUser = teamIdx === cup.userTeamIdx;
      const isEliminated = m.winner !== undefined && m.winner !== teamIdx;
      const isWinner = m.winner !== undefined && m.winner === teamIdx;

      if (isUser) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
        ctx.fillRect(x + 1, ry + 1, w - 2, rowH - 1);
      }

      drawMiniFlag(ctx, x + 4, ry + 3, t.flagColors);
      ctx.textAlign = 'left';
      ctx.font = 'bold 7.5px monospace';
      ctx.fillStyle = isEliminated
        ? '#64748b'
        : isUser
          ? '#fde047'
          : isWinner
            ? '#4ade80'
            : '#e2e8f0';
      ctx.fillText(t.code, x + 21, ry + 10);

      // Tachado rojo si quedó eliminado!
      if (isEliminated) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 20, ry + 7.5);
        ctx.lineTo(x + 48, ry + 7.5);
        ctx.stroke();
      }

      if (score !== undefined) {
        ctx.textAlign = 'right';
        ctx.fillStyle = isWinner ? '#4ade80' : '#ef4444';
        ctx.fillText(isEliminated ? `${score} ✕` : `${score}`, x + w - 5, ry + 10);
      } else if (isUser && isUserCurrent) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('TÚ', x + w - 5, ry + 10);
      }
    };

    drawRow(m.teamA, m.scoreA, y);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 2, y + rowH, w - 4, 1);
    drawRow(m.teamB, m.scoreB, y + rowH + 1);
  };

  // Posiciones verticales de las llaves
  const qfYs = [48, 84, 122, 158];
  const sfYs = [66, 140];
  const finalY = 103;
  const boxW = 106;

  // Líneas conectoras Cuartos -> Semis -> Final
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  // QF 0 & 1 -> SF 0
  ctx.moveTo(11 + boxW, qfYs[0] + 15);
  ctx.lineTo(131, qfYs[0] + 15);
  ctx.lineTo(131, qfYs[1] + 15);
  ctx.lineTo(11 + boxW, qfYs[1] + 15);
  ctx.moveTo(131, sfYs[0] + 15);
  ctx.lineTo(145, sfYs[0] + 15);
  // QF 2 & 3 -> SF 1
  ctx.moveTo(11 + boxW, qfYs[2] + 15);
  ctx.lineTo(131, qfYs[2] + 15);
  ctx.lineTo(131, qfYs[3] + 15);
  ctx.lineTo(11 + boxW, qfYs[3] + 15);
  ctx.moveTo(131, sfYs[1] + 15);
  ctx.lineTo(145, sfYs[1] + 15);
  // SF 0 & 1 -> Final
  ctx.moveTo(145 + boxW, sfYs[0] + 15);
  ctx.lineTo(266, sfYs[0] + 15);
  ctx.lineTo(266, sfYs[1] + 15);
  ctx.lineTo(145 + boxW, sfYs[1] + 15);
  ctx.moveTo(266, finalY + 15);
  ctx.lineTo(281, finalY + 15);
  ctx.stroke();

  // Dibujar los 4 Cuartos
  cup.qf.forEach((m, i) => {
    drawMatchBox(m, 11, qfYs[i], boxW, cup.round === 0 && i === 0);
  });

  // Dibujar las 2 Semifinales
  cup.sf.forEach((m, i) => {
    drawMatchBox(m, 145, sfYs[i], boxW, cup.round === 1 && i === 0);
  });

  // Dibujar la Gran Final + Trofeo encima
  drawGoldenTrophy(ctx, 334, 72, time);
  drawMatchBox(cup.final, 281, finalY, boxW, cup.round === 2);

  // Barra inferior con info del próximo partido y botón Jugar
  const pitch = PITCHES[cup.pitches[cup.round]] ?? PITCHES[0];
  const diffLabel = cup.round === 0 ? '🟡 NORMAL' : cup.round === 1 ? '🔴 DIFÍCIL' : '💀 LEYENDA';
  const curMatch = cup.round === 0 ? cup.qf[0] : cup.round === 1 ? cup.sf[0] : cup.final;
  const oppIdx = curMatch.teamA === cup.userTeamIdx ? curMatch.teamB : curMatch.teamA;
  const oppName = oppIdx >= 0 ? TEAMS[oppIdx].name : 'RIVAL';

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, H - 40, W, 40);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, H - 40, W, 1);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(`PRÓXIMO: vs ${oppName} · ${pitch.emoji} ${pitch.name} · ${diffLabel}`, 12, H - 24);

  const pulse = Math.floor(time * 3) % 2 === 0;
  ctx.fillStyle = pulse ? '#16a34a' : '#22c55e';
  ctx.fillRect(W - 146, H - 33, 134, 24);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(W - 146, H - 33, 134, 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 9.5px monospace';
  ctx.fillText('⚽ JUGAR (ENTER)', W - 79, H - 17);
}
