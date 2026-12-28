import { GAME_CONFIG, TACTICS, type TacticId } from '../config/gameConfig';
import { buildPlayerCosmetics, TEAMS, type TeamDef } from '../data/teams';
import { drawLayeredPlayer } from '../sprites/LayeredPlayer';
import { drawMiniFlag } from './HudRenderer';
import type { GameEngine } from '../engine/GameEngine';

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
  ctx.fillText('BY LAW GAMES · 6 VS 6 ARCADE', W / 2, 95);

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
      cosmetics: buildPlayerCosmetics(demoTeamA, 5, false, true),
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
  ctx.fillText('A: PASE/BARRIDA · B: TIRO/GOLPE · C: CENTRO ALTO/SALTO', W / 2, H - 5);
}

export interface SelectScreenState {
  userTeamIdx: number;
  cpuTeamIdx: number;
  tacticIdx: number;
  cursorRow: 0 | 1 | 2;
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

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('ELIGE TU SELECCIÓN Y TÁCTICA', W / 2, 18);

  const uTeam = TEAMS[sel.userTeamIdx];
  const cTeam = TEAMS[sel.cpuTeamIdx];
  const tactic = TACTICS[sel.tacticIdx];

  const cardW = 186;
  drawTeamCard(ctx, 20, 26, cardW, 116, 'TU EQUIPO (TOCA)', uTeam, sel.cursorRow === 0, time);
  drawTeamCard(ctx, W - 20 - cardW, 26, cardW, 116, 'RIVAL CPU (TOCA)', cTeam, sel.cursorRow === 1, time);

  const tacY = 150;
  ctx.fillStyle = '#111827';
  ctx.fillRect(20, tacY, W - 40, 44);
  ctx.strokeStyle = sel.cursorRow === 2 ? '#fde047' : '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(21, tacY + 1, W - 42, 42);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('TÁCTICA DE COMPAÑEROS (←/→ O TOCA):', 30, tacY + 13);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(`◀  ${tactic.name}  ▶`, 30, tacY + 27);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '8px monospace';
  ctx.fillText(tactic.desc, 30, tacY + 38);

  // Botón iniciar partido
  const btnW = 220;
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(W / 2 - btnW / 2, 202, btnW, 26);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(W / 2 - btnW / 2 + 1, 203, btnW - 2, 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('¡JUGAR PARTIDO! (ENTER / B)', W / 2, 219);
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
  time: number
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

  drawMiniFlag(ctx, x + 12, y + 19, team.flagColors);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(`◀ ${team.name} ▶`, x + 32, y + 27);

  drawLayeredPlayer(
    ctx,
    {
      x: x + 34,
      y: y + 76,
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
      cosmetics: buildPlayerCosmetics(team, 5, false, true),
    },
    0,
    0
  );

  drawStatBar(ctx, x + 68, y + 42, 'VEL', team.stats.speed, '#38bdf8');
  drawStatBar(ctx, x + 68, y + 55, 'POT', team.stats.power, '#f97316');
  drawStatBar(ctx, x + 68, y + 68, 'AGU', team.stats.toughness, '#22c55e');

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 8, y + 88, w - 16, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(`⚡ ${team.superShotName}`, x + w / 2, y + 101);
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
  tacticId: TacticId
): void {
  const W = GAME_CONFIG.CANVAS_W;
  const H = GAME_CONFIG.CANVAS_H;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.fillRect(0, 0, W, H);

  const bw = 280;
  const bh = 150;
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
    ctx.fillText('PAUSA', W / 2, y + 32);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('ENTER / A — CONTINUAR', W / 2, y + 70);
    ctx.fillText('B — VOLVER AL MENÚ', W / 2, y + 96);
    return;
  }

  if (engine.phase === 'halftime') {
    const tac = TACTICS.find((t) => t.id === tacticId) ?? TACTICS[1];
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('ENTRETIEMPO', W / 2, y + 26);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(
      `${engine.teams[0].code} ${engine.score[0]}  -  ${engine.score[1]} ${engine.teams[1].code}`,
      W / 2,
      y + 54
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('CAMBIAR TÁCTICA (←/→):', W / 2, y + 78);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`◀ ${tac.name} ▶`, W / 2, y + 94);

    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('ENTER / A / B — 2do TIEMPO', W / 2, y + 126);
    return;
  }

  if (engine.phase === 'fulltime') {
    const won = engine.score[0] > engine.score[1];
    ctx.fillStyle = won ? '#fde047' : '#f87171';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(won ? '¡VICTORIA!' : 'FIN DEL PARTIDO', W / 2, y + 28);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(
      `${engine.teams[0].code} ${engine.score[0]}  -  ${engine.score[1]} ${engine.teams[1].code}`,
      W / 2,
      y + 58
    );

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(
      `KOs LOGRADOS: ${engine.koCount[0]}   ·   KOs RECIBIDOS: ${engine.koCount[1]}`,
      W / 2,
      y + 84
    );

    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('ENTER / A — REVANCHA', W / 2, y + 112);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 9px monospace';
    ctx.fillText('B — CAMBIAR EQUIPOS', W / 2, y + 132);
  }
}
