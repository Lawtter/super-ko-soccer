import './styles.css';
import { GAME_CONFIG, TACTICS } from './config/gameConfig';
import { TEAMS } from './data/teams';
import { audio } from './audio/RetroAudio';
import { InputManager } from './engine/InputManager';
import { GameEngine } from './engine/GameEngine';
import { drawPitch, drawBall } from './sprites/PitchRenderer';
import { drawLayeredPlayer } from './sprites/LayeredPlayer';
import { drawHud } from './ui/HudRenderer';
import {
  drawOverlayModal,
  drawSelectScreen,
  drawTitleScreen,
  type SelectScreenState,
} from './ui/MenuScreens';

type AppScreen = 'title' | 'select' | 'match';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingEnabled = false;

const input = new InputManager();

let screen: AppScreen = 'title';
let appTime = 0;
let engine: GameEngine | null = null;

const selectState: SelectScreenState = {
  userTeamIdx: 0,
  cpuTeamIdx: 3,
  tacticIdx: 1,
  cursorRow: 0,
};

// Botones utilitarios flotantes
const muteBtn = document.getElementById('btn-mute') as HTMLButtonElement | null;
muteBtn?.addEventListener('click', () => {
  const muted = audio.toggleMute();
  muteBtn.textContent = muted ? '🔇' : '🔊';
});

const pauseBtn = document.getElementById('btn-pause') as HTMLButtonElement | null;
pauseBtn?.addEventListener('click', () => {
  if (screen === 'match' && engine) {
    if (engine.phase === 'playing') {
      engine.phase = 'paused';
      audio.blip();
    } else if (engine.phase === 'paused') {
      engine.phase = 'playing';
      audio.blip();
    }
  }
});

// Soporte de clic / toque directo sobre el canvas en menús
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  const rect = canvas.getBoundingClientRect();
  const cx = ((e.clientX - rect.left) / rect.width) * GAME_CONFIG.CANVAS_W;
  const cy = ((e.clientY - rect.top) / rect.height) * GAME_CONFIG.CANVAS_H;

  if (screen === 'title') {
    audio.confirm();
    screen = 'select';
    return;
  }

  if (screen === 'select') {
    if (cy >= 26 && cy <= 142) {
      if (cx < GAME_CONFIG.CANVAS_W / 2) {
        selectState.cursorRow = 0;
        selectState.userTeamIdx = (selectState.userTeamIdx + 1) % TEAMS.length;
        if (selectState.userTeamIdx === selectState.cpuTeamIdx) {
          selectState.cpuTeamIdx = (selectState.cpuTeamIdx + 1) % TEAMS.length;
        }
        audio.blip();
      } else {
        selectState.cursorRow = 1;
        selectState.cpuTeamIdx = (selectState.cpuTeamIdx + 1) % TEAMS.length;
        if (selectState.cpuTeamIdx === selectState.userTeamIdx) {
          selectState.cpuTeamIdx = (selectState.cpuTeamIdx + 1) % TEAMS.length;
        }
        audio.blip();
      }
    } else if (cy >= 150 && cy <= 194) {
      selectState.cursorRow = 2;
      selectState.tacticIdx = (selectState.tacticIdx + 1) % TACTICS.length;
      audio.blip();
    } else if (cy >= 198) {
      startMatch();
    }
    return;
  }

  if (screen === 'match' && engine) {
    if (engine.phase === 'halftime') {
      engine.startSecondHalf();
    } else if (engine.phase === 'fulltime') {
      startMatch();
    } else if (engine.phase === 'paused') {
      engine.phase = 'playing';
    }
  }
});

function startMatch(): void {
  audio.confirm();
  const uTeam = TEAMS[selectState.userTeamIdx];
  const cTeam = TEAMS[selectState.cpuTeamIdx];
  const tactic = TACTICS[selectState.tacticIdx].id;
  engine = new GameEngine(uTeam, cTeam, tactic);
  screen = 'match';
}

function update(dt: number): void {
  appTime += dt;
  const inp = input.poll();

  if (inp.aJustPressed || inp.bJustPressed || inp.startJustPressed || inp.jumpJustPressed) {
    audio.unlock();
  }

  if (screen === 'title') {
    if (inp.startJustPressed || inp.aJustPressed || inp.bJustPressed || inp.jumpJustPressed) {
      audio.confirm();
      screen = 'select';
    }
    return;
  }

  if (screen === 'select') {
    if (inp.upJustPressed) {
      selectState.cursorRow = ((selectState.cursorRow + 2) % 3) as 0 | 1 | 2;
      audio.blip();
    } else if (inp.downJustPressed) {
      selectState.cursorRow = ((selectState.cursorRow + 1) % 3) as 0 | 1 | 2;
      audio.blip();
    }

    const dir = inp.rightJustPressed ? 1 : inp.leftJustPressed ? -1 : 0;
    if (dir !== 0) {
      if (selectState.cursorRow === 0) {
        selectState.userTeamIdx = (selectState.userTeamIdx + dir + TEAMS.length) % TEAMS.length;
        if (selectState.userTeamIdx === selectState.cpuTeamIdx) {
          selectState.userTeamIdx = (selectState.userTeamIdx + dir + TEAMS.length) % TEAMS.length;
        }
      } else if (selectState.cursorRow === 1) {
        selectState.cpuTeamIdx = (selectState.cpuTeamIdx + dir + TEAMS.length) % TEAMS.length;
        if (selectState.cpuTeamIdx === selectState.userTeamIdx) {
          selectState.cpuTeamIdx = (selectState.cpuTeamIdx + dir + TEAMS.length) % TEAMS.length;
        }
      } else {
        selectState.tacticIdx = (selectState.tacticIdx + dir + TACTICS.length) % TACTICS.length;
      }
      audio.blip();
    }

    if (inp.startJustPressed || inp.bJustPressed || inp.aJustPressed) {
      startMatch();
    }
    return;
  }

  if (screen === 'match' && engine) {
    if (engine.phase === 'paused') {
      if (inp.startJustPressed || inp.aJustPressed) {
        engine.phase = 'playing';
        audio.blip();
      } else if (inp.bJustPressed) {
        audio.blip();
        screen = 'select';
      }
      return;
    }

    if (engine.phase === 'halftime') {
      const dir = inp.rightJustPressed ? 1 : inp.leftJustPressed ? -1 : 0;
      if (dir !== 0) {
        selectState.tacticIdx = (selectState.tacticIdx + dir + TACTICS.length) % TACTICS.length;
        engine.setTactic(TACTICS[selectState.tacticIdx].id);
        audio.blip();
      }
      if (inp.startJustPressed || inp.aJustPressed || inp.bJustPressed) {
        engine.startSecondHalf();
      }
      return;
    }

    if (engine.phase === 'fulltime') {
      if (inp.startJustPressed || inp.aJustPressed) {
        startMatch();
      } else if (inp.bJustPressed) {
        audio.blip();
        screen = 'select';
      }
      return;
    }

    engine.update(dt, inp);
  }
}

const RENDER_SCALE = 3; // Canvas físico 1278x720 (3x) -> letras, HUD y skins 2D HD súper nítidos!

function render(): void {
  ctx.save();
  ctx.scale(RENDER_SCALE, RENDER_SCALE);
  ctx.imageSmoothingEnabled = false;

  if (screen === 'title') {
    drawTitleScreen(ctx, appTime);
    ctx.restore();
    return;
  }

  if (screen === 'select') {
    drawSelectScreen(ctx, selectState, appTime);
    ctx.restore();
    return;
  }

  if (screen === 'match' && engine) {
    const activeEngine = engine;
    const shakeX = activeEngine.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 5) : 0;
    const shakeY = activeEngine.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
    const camX = activeEngine.camX + shakeX;
    const camY = activeEngine.camY + shakeY;

    ctx.save();
    // Recortar área de cancha para no invadir el HUD inferior
    ctx.beginPath();
    ctx.rect(0, 0, GAME_CONFIG.CANVAS_W, GAME_CONFIG.VIEW_H);
    ctx.clip();

    drawPitch(ctx, camX, camY, activeEngine.netRippleLeft, activeEngine.netRippleRight);

    // Ordenar entidades por Y (profundidad 2.5D)
    type DrawItem = { y: number; draw: () => void };
    const items: DrawItem[] = activeEngine.players.map((p) => ({
      y: p.y,
      draw: () => drawLayeredPlayer(ctx, p, camX, camY),
    }));
    items.push({
      y: activeEngine.ball.y + 0.5,
      draw: () => drawBall(ctx, activeEngine.ball, camX, camY),
    });
    items.sort((a, b) => a.y - b.y);
    for (const item of items) item.draw();

    ctx.restore();

    drawHud(ctx, activeEngine);

    if (
      activeEngine.phase === 'paused' ||
      activeEngine.phase === 'halftime' ||
      activeEngine.phase === 'fulltime'
    ) {
      drawOverlayModal(ctx, activeEngine, TACTICS[selectState.tacticIdx].id);
    }
  }

  ctx.restore();
}

let lastTs = performance.now();
let rafId = 0;
function loop(now: number): void {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  update(dt);
  render();
  rafId = requestAnimationFrame(loop);
}

rafId = requestAnimationFrame(loop);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cancelAnimationFrame(rafId);
  });
}
