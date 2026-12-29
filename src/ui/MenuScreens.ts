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

export function drawOverlayModal(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  tacticId: TacticId,
  reward: MatchRewardBreakdown | null,
  cup: CupProgress | null
): void {
  const W = GAME_CONFIG.CANVAS_W;
  const H = GAME_CONFIG.CANVAS_H;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.76)';
  ctx.fillRect(0, 0, W, H);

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
