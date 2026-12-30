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

export interface CupProgress {
  round: 0 | 1 | 2; // 0 = Cuartos, 1 = Semifinal, 2 = Final
  opponents: number[]; // índices en TEAMS
  pitches: number[]; // índices en PITCHES
}

export const CUP_ROUND_NAMES = ['CUARTOS DE FINAL', 'SEMIFINAL', 'GRAN FINAL'] as const;

export function drawTitleScreen(ctx: CanvasRenderingContext2D, time: number): void {
  const W = GAME_CONFIG.CANVAS_W;
  const H = GAME_CONFIG.CANVAS_H;

  ctx.fillStyle = '#0b1320';
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1ca62c' : '#24c436';
    ctx.fillRect(0, 152 + i * 15, W, 15);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 152, W, 2);

  ctx.fillStyle = '#334155';
  for (let i = 0; i < 24; i++) {
    const sx = (i * 53 + 17) % W;
    const sy = (i * 29 + 11) % 70;
    ctx.fillRect(sx, sy, 2, 2);
  }

  // Monedas, Diamantes y Copas ganadas arriba izquierda
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(
    `🪙 ${playerProfile.data.coins}   💎 ${playerProfile.data.diamonds}   🔥 ${playerProfile.data.winStreak % 5}/5   🏆 ${playerProfile.data.stats.cupsWon}`,
    10,
    14
  );

  ctx.textAlign = 'center';
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('SUPER KO', W / 2 + 2, 48 + 2);
  ctx.fillStyle = '#fde047';
  ctx.fillText('SUPER KO', W / 2, 48);

  ctx.fillStyle = '#000000';
  ctx.font = 'bold 30px monospace';
  ctx.fillText('SOCCER', W / 2 + 2, 78 + 2);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('SOCCER', W / 2, 78);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 9px monospace';
  ctx.fillText('BY LAW GAMES · 6 VS 6 SHOWBOL ARCADE', W / 2, 95);

  const demoTeamA = TEAMS[0];
  const demoTeamB = TEAMS[3];
  const bounceZ = Math.abs(Math.sin(time * 5)) * 14;

  drawLayeredPlayer(
    ctx,
    {
      x: W / 2 - 58,
      y: 188,
      z: bounceZ,
      facing: 1,
      state: bounceZ > 4 ? 'jump' : 'run',
      animTime: time,
      isCaptain: true,
      isUserTeam: true,
      isKeeper: false,
      hasBall: false,
      flashTimer: 0,
      hp: 100,
      maxHp: 100,
      koTimer: 0,
      koMaxDuration: 4.5,
      cosmetics: playerProfile.applyToCaptainCosmetics(
        buildPlayerCosmetics(demoTeamA, 5, false, true)
      ),
    },
    0,
    0
  );

  drawLayeredPlayer(
    ctx,
    {
      x: W / 2 + 58,
      y: 188,
      z: 0,
      facing: -1,
      state: 'ko',
      animTime: time,
      isCaptain: true,
      isUserTeam: false,
      isKeeper: false,
      hasBall: false,
      flashTimer: 0,
      hp: 0,
      maxHp: 100,
      koTimer: 2.5,
      koMaxDuration: 4.5,
      cosmetics: buildPlayerCosmetics(demoTeamB, 5, false, true),
    },
    0,
    0
  );

  const ballZ = Math.abs(Math.sin(time * 6.5)) * 22;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(W / 2 - 4, 186, 8, 3);
  ctx.fillStyle = '#000000';
  ctx.fillRect(W / 2 - 4, Math.round(182 - ballZ), 8, 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(W / 2 - 3, Math.round(183 - ballZ), 6, 6);

  if (Math.floor(time * 2.4) % 2 === 0) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(W / 2 - 112, 112, 224, 22);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.strokeRect(W / 2 - 111, 113, 222, 20);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('TOCA AQUÍ O PRESIONA ENTER', W / 2, 127);
  }

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, H - 16, W, 16);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('MODO COPA · 4 CANCHAS · TIENDA DE PRENDAS & SKINS 2D HD', W / 2, H - 5);
}

export interface SelectScreenState {
  mode: GameMode;
  division: GenderDivision;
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

  ctx.fillStyle = '#0b1320';
  ctx.fillRect(0, 0, W, H);

  // Encabezado con monedas, diamantes, modo y división Masculino/Femenino!
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(`🪙${playerProfile.data.coins} 💎${playerProfile.data.diamonds}`, 14, 15);

  // Botones de modo + División Masculino / Femenino + Dificultad CPU
  const quickActive = sel.mode === 'quick';
  const diff = DIFFICULTIES[sel.difficultyIdx] ?? DIFFICULTIES[1];
  drawPillBtn(ctx, 82, 4, 68, 16, '⚽ RÁPIDO', quickActive, '#2563eb');
  drawPillBtn(ctx, 154, 4, 62, 16, '🏆 COPA', !quickActive, '#d97706');
  drawPillBtn(
    ctx,
    220,
    4,
    64,
    16,
    sel.division === 'female' ? '♀ FEM' : '♂ MASC',
    true,
    sel.division === 'female' ? '#db2777' : '#0284c7'
  );
  drawPillBtn(
    ctx,
    288,
    4,
    78,
    16,
    sel.mode === 'cup' ? '📈 PROGRES.' : diff.label,
    true,
    sel.mode === 'cup' ? '#475569' : diff.color
  );

  const uTeam = TEAMS[sel.userTeamIdx];
  const cTeam = TEAMS[sel.cpuTeamIdx];
  const pitch = PITCHES[sel.pitchIdx];
  const tactic = TACTICS[sel.tacticIdx];

  const cardW = 188;
  drawTeamCard(ctx, 18, 25, cardW, 112, 'TU EQUIPO (TOCA)', uTeam, sel.cursorRow === 0, time, true, sel.division);
  if (sel.mode === 'quick') {
    drawTeamCard(ctx, W - 18 - cardW, 25, cardW, 112, 'RIVAL CPU (TOCA)', cTeam, sel.cursorRow === 1, time, false, sel.division);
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
  ctx.font = 'bold 10px monospace';
  ctx.fillText('🏆 COPA SUPER KO', x + w / 2, y + 18);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('• RONDA 1: CUARTOS (🌿)', x + 12, y + 38);
  ctx.fillText('• RONDA 2: SEMIFINAL (❄️/🪨)', x + 12, y + 54);
  ctx.fillText('• RONDA 3: GRAN FINAL (🏜️)', x + 12, y + 70);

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

  const customShot = isUser ? playerProfile.getEquippedSuperShotOverride() : null;
  const shotLabel = customShot ? SUPER_SHOT_NAMES[customShot] : team.superShotName;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 8, y + 86, w - 16, 19);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(`⚡ ${shotLabel}`, x + w / 2, y + 98);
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
