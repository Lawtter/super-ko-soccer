import './styles.css';
import { DIFFICULTIES, GAME_CONFIG, TACTICS, type DifficultyId } from './config/gameConfig';
import { PITCHES } from './data/pitches';
import { TEAMS } from './data/teams';
import { audio } from './audio/RetroAudio';
import { InputManager } from './engine/InputManager';
import { GameEngine } from './engine/GameEngine';
import { drawPitch, drawBall, drawFieldTornado, drawStormWeather } from './sprites/PitchRenderer';
import { drawLayeredPlayer } from './sprites/LayeredPlayer';
import { drawHud } from './ui/HudRenderer';
import { ShopModal } from './ui/ShopModal';
import { playerProfile, type MatchRewardBreakdown } from './state/PlayerProfile';
import {
  CUP_ROUND_NAMES,
  drawOverlayModal,
  drawSelectScreen,
  drawTitleScreen,
  type CupProgress,
  type SelectScreenState,
} from './ui/MenuScreens';

type AppScreen = 'title' | 'select' | 'match';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingEnabled = false;

const input = new InputManager();
const shopModal = new ShopModal();

let screen: AppScreen = 'title';
let appTime = 0;
let engine: GameEngine | null = null;
let cupProgress: CupProgress | null = null;
let lastReward: MatchRewardBreakdown | null = null;
let rewardGrantedForMatch = false;
let fulltimeElapsed = 0;

const selectState: SelectScreenState = {
  mode: 'quick',
  division: playerProfile.data.avatar.gender,
  difficultyIdx: 1, // Normal por defecto
  userTeamIdx: 0,
  cpuTeamIdx: 3,
  pitchIdx: 0,
  tacticIdx: 1,
  cursorRow: 0,
};

// Botones utilitarios flotantes
const homeBtn = document.getElementById('btn-home') as HTMLButtonElement | null;
homeBtn?.addEventListener('click', () => {
  if (shopModal.openState) shopModal.close();
  audio.blip();
  if (screen === 'match') {
    engine = null;
    cupProgress = null;
    screen = 'select';
  } else {
    screen = 'title';
  }
});

const shopBtn = document.getElementById('btn-shop') as HTMLButtonElement | null;
shopBtn?.addEventListener('click', () => {
  if (screen === 'match' && engine && engine.phase === 'playing') {
    engine.phase = 'paused';
  }
  shopModal.open(selectState.userTeamIdx);
});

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
  if (shopModal.openState) return;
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
    // Selector de modo, División Masculino/Femenino y Dificultad CPU arriba
    if (cy <= 22) {
      if (cx >= 80 && cx <= 152) {
        selectState.mode = 'quick';
        audio.blip();
      } else if (cx >= 153 && cx <= 218) {
        selectState.mode = 'cup';
        audio.blip();
      } else if (cx >= 219 && cx <= 286) {
        selectState.division = selectState.division === 'male' ? 'female' : 'male';
        playerProfile.setAvatarGender(selectState.division);
        audio.blip();
      } else if (cx >= 287 && cx <= 370 && selectState.mode === 'quick') {
        selectState.difficultyIdx = (selectState.difficultyIdx + 1) % DIFFICULTIES.length;
        audio.blip();
      }
      return;
    }

    if (cy >= 25 && cy <= 138) {
      if (cx < GAME_CONFIG.CANVAS_W / 2) {
        selectState.cursorRow = 0;
        selectState.userTeamIdx = (selectState.userTeamIdx + 1) % TEAMS.length;
        if (selectState.userTeamIdx === selectState.cpuTeamIdx) {
          selectState.cpuTeamIdx = (selectState.cpuTeamIdx + 1) % TEAMS.length;
        }
        audio.blip();
      } else if (selectState.mode === 'quick') {
        selectState.cursorRow = 1;
        selectState.cpuTeamIdx = (selectState.cpuTeamIdx + 1) % TEAMS.length;
        if (selectState.cpuTeamIdx === selectState.userTeamIdx) {
          selectState.cpuTeamIdx = (selectState.cpuTeamIdx + 1) % TEAMS.length;
        }
        audio.blip();
      }
    } else if (cy >= 142 && cy <= 190) {
      if (cx < GAME_CONFIG.CANVAS_W / 2) {
        if (selectState.mode === 'quick') {
          selectState.cursorRow = 2;
          selectState.pitchIdx = (selectState.pitchIdx + 1) % PITCHES.length;
          audio.blip();
        }
      } else {
        selectState.cursorRow = 3;
        selectState.tacticIdx = (selectState.tacticIdx + 1) % TACTICS.length;
        audio.blip();
      }
    } else if (cy >= 195) {
      startSession();
    }
    return;
  }

  if (screen === 'match' && engine) {
    if (engine.phase === 'halftime') {
      engine.startSecondHalf();
    } else if (engine.phase === 'fulltime') {
      handlePostMatchContinue();
    } else if (engine.phase === 'paused') {
      engine.phase = 'playing';
    }
  }
});

function startSession(): void {
  if (selectState.mode === 'cup') {
    const others = TEAMS.map((_, i) => i).filter((i) => i !== selectState.userTeamIdx);
    // Mezclar 3 rivales distintos para Cuartos -> Semifinal -> Final
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }
    cupProgress = {
      round: 0,
      opponents: others.slice(0, 3),
      pitches: [0, Math.random() < 0.5 ? 1 : 2, 3], // Césped -> Piedras/Hielo -> Arena!
    };
    launchMatch(cupProgress.opponents[0], cupProgress.pitches[0], 'normal', CUP_ROUND_NAMES[0]);
  } else {
    cupProgress = null;
    const diffId = (DIFFICULTIES[selectState.difficultyIdx] ?? DIFFICULTIES[1]).id;
    launchMatch(selectState.cpuTeamIdx, selectState.pitchIdx, diffId);
  }
}

function launchMatch(
  cpuIdx: number,
  pitchIdx: number,
  difficultyId: DifficultyId,
  cupLabel?: string
): void {
  audio.confirm();
  const uTeam = TEAMS[selectState.userTeamIdx];
  const cTeam = TEAMS[cpuIdx];
  const tactic = TACTICS[selectState.tacticIdx].id;
  const pitch = PITCHES[pitchIdx] ?? PITCHES[0];
  lastReward = null;
  rewardGrantedForMatch = false;
  fulltimeElapsed = 0;
  engine = new GameEngine(uTeam, cTeam, tactic, pitch.id, difficultyId, selectState.division);
  if (cupLabel) {
    engine.banner = {
      text: `🏆 ${cupLabel}`,
      subtext: `${uTeam.name} vs ${cTeam.name} · ${pitch.name}`,
      timer: 1.8,
      color: '#fde047',
    };
  }
  screen = 'match';
}

function handlePostMatchContinue(): void {
  if (!engine) return;
  const won = engine.score[0] > engine.score[1];
  if (cupProgress && won && cupProgress.round < 2) {
    cupProgress.round = (cupProgress.round + 1) as 0 | 1 | 2;
    const diffId: DifficultyId = cupProgress.round === 1 ? 'hard' : 'legend';
    launchMatch(
      cupProgress.opponents[cupProgress.round],
      cupProgress.pitches[cupProgress.round],
      diffId,
      CUP_ROUND_NAMES[cupProgress.round]
    );
  } else {
    startSession();
  }
}

function update(dt: number): void {
  appTime += dt;
  if (shopModal.openState) return;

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
      selectState.cursorRow = ((selectState.cursorRow + 3) % 4) as 0 | 1 | 2 | 3;
      audio.blip();
    } else if (inp.downJustPressed) {
      selectState.cursorRow = ((selectState.cursorRow + 1) % 4) as 0 | 1 | 2 | 3;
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
        if (selectState.mode === 'quick') {
          selectState.cpuTeamIdx = (selectState.cpuTeamIdx + dir + TEAMS.length) % TEAMS.length;
          if (selectState.cpuTeamIdx === selectState.userTeamIdx) {
            selectState.cpuTeamIdx = (selectState.cpuTeamIdx + dir + TEAMS.length) % TEAMS.length;
          }
        } else {
          selectState.mode = 'quick';
        }
      } else if (selectState.cursorRow === 2) {
        selectState.pitchIdx = (selectState.pitchIdx + dir + PITCHES.length) % PITCHES.length;
      } else {
        selectState.tacticIdx = (selectState.tacticIdx + dir + TACTICS.length) % TACTICS.length;
      }
      audio.blip();
    }

    if (inp.startJustPressed || inp.bJustPressed || inp.aJustPressed) {
      startSession();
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
      fulltimeElapsed += dt;
      const won = engine.score[0] > engine.score[1];
      const wonCup = Boolean(cupProgress && won && cupProgress.round === 2);
      const introDur = wonCup ? 3.2 : won ? 1.5 : 1.1;

      if (!rewardGrantedForMatch) {
        rewardGrantedForMatch = true;
        lastReward = playerProfile.grantMatchRewards(
          engine.score[0],
          engine.koCount[0],
          won,
          wonCup
        );
        if (wonCup) {
          audio.cupChampion();
        } else if (won) {
          audio.victory();
        } else {
          audio.whistle();
        }
      }

      // Durante la animación de celebración, pulsar A/Enter tras 0.8s adelanta al resumen; luego continúa normal
      if (fulltimeElapsed < introDur) {
        if (fulltimeElapsed > 0.8 && (inp.startJustPressed || inp.aJustPressed)) {
          fulltimeElapsed = introDur;
        }
        return;
      }

      if (inp.startJustPressed || inp.aJustPressed) {
        handlePostMatchContinue();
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
    ctx.beginPath();
    ctx.rect(0, 0, GAME_CONFIG.CANVAS_W, GAME_CONFIG.VIEW_H);
    ctx.clip();

    drawPitch(
      ctx,
      camX,
      camY,
      activeEngine.netRippleLeft,
      activeEngine.netRippleRight,
      activeEngine.pitch,
      activeEngine.activeRocks,
      activeEngine.activeSandPits,
      activeEngine.activePuddles,
      activeEngine.stormLightning
    );

    type DrawItem = { y: number; draw: () => void };
    const items: DrawItem[] = activeEngine.players.map((p) => ({
      y: p.y,
      draw: () => drawLayeredPlayer(ctx, p, camX, camY),
    }));
    items.push({
      y: activeEngine.ball.y + 0.5,
      draw: () => drawBall(ctx, activeEngine.ball, camX, camY),
    });
    if (activeEngine.fieldTornado) {
      const tor = activeEngine.fieldTornado;
      items.push({
        y: tor.y + 1,
        draw: () => drawFieldTornado(ctx, tor, camX, camY),
      });
    }
    items.sort((a, b) => a.y - b.y);
    for (const item of items) item.draw();

    if (activeEngine.pitch.id === 'storm') {
      drawStormWeather(ctx, activeEngine.activePuddles, activeEngine.stormLightning, camX, camY);
    }

    ctx.restore();

    drawHud(ctx, activeEngine);

    if (
      activeEngine.phase === 'paused' ||
      activeEngine.phase === 'halftime' ||
      activeEngine.phase === 'fulltime'
    ) {
      drawOverlayModal(
        ctx,
        activeEngine,
        TACTICS[selectState.tacticIdx].id,
        lastReward,
        cupProgress,
        fulltimeElapsed
      );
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
