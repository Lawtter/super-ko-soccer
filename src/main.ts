import './styles.css';
import { DIFFICULTIES, GAME_CONFIG, TACTICS, type DifficultyId } from './config/gameConfig';
import { PITCHES } from './data/pitches';
import { buildPlayerCosmetics, TEAMS } from './data/teams';
import { audio } from './audio/RetroAudio';
import { InputManager } from './engine/InputManager';
import { GameEngine } from './engine/GameEngine';
import {
  drawBall,
  drawDiscoStageLights,
  drawFieldTornado,
  drawImpactEffects,
  drawMeteorCraters,
  drawPitch,
  drawSandstormOverlay,
  drawStadiumFloodlights,
  drawStormWeather,
  drawSurfaceParticles,
} from './sprites/PitchRenderer';
import { drawLayeredPlayer } from './sprites/LayeredPlayer';
import { drawHud } from './ui/HudRenderer';
import { ShopModal } from './ui/ShopModal';
import { HalftimeModal } from './ui/HalftimeModal';
import { WorldCupModal } from './ui/WorldCupModal';
import { worldCupManager } from './state/WorldCupManager';
import { LanClient, type LanRoomState, type NetMatchSnapshot } from './net/LanClient';
import { cloudAuth } from './net/CloudAuthClient';
import { ALL_ACHIEVEMENTS, type AchievementTab } from './data/achievements';
import { LanLobbyModal } from './ui/LanLobbyModal';
import { type InputSnapshot } from './engine/InputManager';
import { playerProfile, type MatchRewardBreakdown } from './state/PlayerProfile';
import {
  CUP_FINAL_ROUND,
  CUP_ROUND_NAMES,
  drawCupBracketScreen,
  drawOverlayModal,
  drawSelectScreen,
  drawTitleScreen,
  type CupProgress,
  type SelectScreenState,
} from './ui/MenuScreens';

type AppScreen = 'title' | 'select' | 'bracket' | 'match' | 'wifi-guest';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingEnabled = false;

// Registrar Service Worker para versión instalable (PWA iPhone / Android + modo offline)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

const input = new InputManager();
const shopModal = new ShopModal();

let screen: AppScreen = 'title';
let appTime = 0;
let engine: GameEngine | null = null;
let cupProgress: CupProgress | null = null;
let lastReward: MatchRewardBreakdown | null = null;
let rewardGrantedForMatch = false;
let fulltimeElapsed = 0;

// --- MULTIJUGADOR WI-FI LOCAL 1 vs 1 ---
let remoteP2Input: InputSnapshot = {
  dx: 0,
  dy: 0,
  aHeld: false,
  bHeld: false,
  aJustPressed: false,
  bJustPressed: false,
  abJustPressed: false,
  jumpJustPressed: false,
  startJustPressed: false,
  leftJustPressed: false,
  rightJustPressed: false,
  upJustPressed: false,
  downJustPressed: false,
};
let guestSnapshot: NetMatchSnapshot | null = null;
let guestRenderSnap: NetMatchSnapshot | null = null;
let guestCosmeticsById = new Map<number, NonNullable<NetMatchSnapshot['players'][number]['cosmetics']>>();
let guestStaticPitch: {
  activeRocks: NonNullable<NetMatchSnapshot['activeRocks']>;
  activeSandPits: NonNullable<NetMatchSnapshot['activeSandPits']>;
  activePuddles: NonNullable<NetMatchSnapshot['activePuddles']>;
} = { activeRocks: [], activeSandPits: [], activePuddles: [] };
let hostSnapCount = 0;
let netSendTimer = 0;
let wifiPostMatchOpened = false;

function sendHostSnapshot(dt: number, force = false): void {
  if (!engine || !engine.p2Controlled) return;
  netSendTimer += dt;
  if (force || netSendTimer >= 0.033) {
    netSendTimer = 0;
    const includeStatic = hostSnapCount < 5 || hostSnapCount % 90 === 0;
    hostSnapCount += 1;
    lanClient.sendSnapshot(
      engine.exportNetSnapshot(
        selectState.userTeamIdx,
        selectState.cpuTeamIdx,
        selectState.pitchIdx,
        includeStatic
      )
    );
  }
}

const lanClient = new LanClient({
  onRooms: (rooms) => lanLobby.setRooms(rooms),
  onStatusChange: () => lanLobby.refresh(),
  onMatchmakingWaiting: (waiting) => lanLobby.setMatchmakingWaiting(waiting),
  onRoomCreated: (room) => {
    lanLobby.setMatchmakingWaiting(false);
    lanLobby.syncRoom(room);
    lanLobby.setStatus(`Sala ${room.code} creada. ¡Comparte el código o entra desde el otro celular!`, 'ok');
    lanLobby.refresh();
  },
  onGuestJoined: (room) => {
    audio.confirm();
    lanLobby.syncRoom(room);
    lanLobby.setStatus(`¡${room.guestName} se unió! Cada uno puede elegir su equipo y género (♂/♀).`, 'ok');
    lanLobby.refresh();
  },
  onJoinedRoom: (room) => {
    audio.confirm();
    lanLobby.syncRoom(room);
    lanLobby.setStatus(`Conectado a la sala ${room.code} de ${room.hostName}. ¡Elige tu equipo (♂/♀)!`, 'ok');
    lanLobby.refresh();
  },
  onRoomUpdated: (room) => {
    lanLobby.syncRoom(room);
  },
  onStartMatch: (room) => {
    audio.whistle();
    lanLobby.syncRoom(room);
    selectState.userTeamIdx = room.team0Index;
    selectState.cpuTeamIdx = room.team1Index;
    selectState.pitchIdx = room.pitchIndex;
    guestSnapshot = null;
    guestRenderSnap = null;
    guestCosmeticsById.clear();
    guestStaticPitch = { activeRocks: [], activeSandPits: [], activePuddles: [] };
    wifiPostMatchOpened = false;
    lanLobby.close();
    screen = 'wifi-guest';
  },
  onReturnToLobby: (room) => {
    audio.blip();
    guestSnapshot = null;
    guestRenderSnap = null;
    wifiPostMatchOpened = false;
    lanLobby.syncRoom(room);
    screen = 'select';
    lanLobby.open();
    lanLobby.setStatus('De vuelta en la sala: elijan sus nuevos equipos (♂/♀) y cancha', 'info');
  },
  onGuestRequest: (action) => {
    audio.confirm();
    const gName = lanClient.peerName || 'Jugador 2';
    if (action === 'rematch') {
      lanLobby.setStatus(`💬 ¡${gName} pidió REVANCHA! Toca "¡REVANCHA INMEDIATA!"`, 'ok');
    } else {
      lanLobby.setStatus(`💬 ¡${gName} quiere CAMBIAR EQUIPOS! Toca "CAMBIAR EQUIPOS"`, 'info');
    }
    if (!lanLobby.isOpen && engine && engine.phase === 'fulltime') {
      lanLobby.openPostMatch(engine.score, engine.teams[0].name, engine.teams[1].name);
    }
  },
  onRemoteInput: (inp) => {
    // Acumular pulsaciones rápidas (edges) para que ningún toque de botón de J2 se pierda entre frames
    remoteP2Input = {
      ...inp,
      aJustPressed: remoteP2Input.aJustPressed || inp.aJustPressed,
      bJustPressed: remoteP2Input.bJustPressed || inp.bJustPressed,
      abJustPressed: remoteP2Input.abJustPressed || inp.abJustPressed,
      jumpJustPressed: remoteP2Input.jumpJustPressed || inp.jumpJustPressed,
      cTapJustPressed: Boolean(remoteP2Input.cTapJustPressed || inp.cTapJustPressed),
      cHighJustPressed: Boolean(remoteP2Input.cHighJustPressed || inp.cHighJustPressed),
      startJustPressed: remoteP2Input.startJustPressed || inp.startJustPressed,
    };
  },
  onSnapshot: (snap) => {
    if (snap.activeRocks) guestStaticPitch.activeRocks = snap.activeRocks;
    if (snap.activeSandPits) guestStaticPitch.activeSandPits = snap.activeSandPits;
    if (snap.activePuddles) guestStaticPitch.activePuddles = snap.activePuddles;
    for (const p of snap.players) {
      if (p.cosmetics) {
        guestCosmeticsById.set(p.id, p.cosmetics);
      } else {
        const cached = guestCosmeticsById.get(p.id);
        if (cached) p.cosmetics = cached;
      }
    }
    guestSnapshot = snap;
    if (!guestRenderSnap) {
      guestRenderSnap = {
        ...snap,
        ball: { ...snap.ball, trail: [...snap.ball.trail] },
        players: snap.players.map((p) => ({ ...p })),
      };
    }
  },
  onPeerLeft: (reason) => {
    lanLobby.setStatus(reason, 'warn');
    wifiPostMatchOpened = false;
    if (screen === 'wifi-guest') {
      guestSnapshot = null;
      guestRenderSnap = null;
      screen = 'select';
      lanLobby.open();
    } else if (engine && engine.p2Controlled) {
      engine.p2Controlled = false;
    }
    lanLobby.refresh();
  },
  onError: (msg) => lanLobby.setStatus(msg, 'warn'),
});

const lanLobby = new LanLobbyModal(lanClient, {
  onOpenShop: () => {
    shopModal.open(selectState.userTeamIdx);
  },
  onHostStartMatch: (room: LanRoomState) => {
    audio.confirm();
    selectState.mode = 'quick';
    selectState.userTeamIdx = room.team0Index;
    selectState.cpuTeamIdx = room.team1Index;
    selectState.pitchIdx = room.pitchIndex;
    cupProgress = null;
    rewardGrantedForMatch = false;
    lastReward = null;
    fulltimeElapsed = 0;
    wifiPostMatchOpened = false;
    // Al iniciar el siguiente partido en Wi-Fi, alternamos la localidad (0 -> 1 -> 0) para ventaja de uniforme!
    const nextHomeSide: 0 | 1 =
      (room.matchesPlayed ?? 0) > 0 ? ((room.homeSide ?? 0) === 0 ? 1 : 0) : (room.homeSide ?? 0);
    engine = new GameEngine(
      TEAMS[room.team0Index],
      TEAMS[room.team1Index],
      'balanced',
      PITCHES[room.pitchIndex].id,
      'normal',
      room.team0Division,
      room.team1Division,
      nextHomeSide
    );
    engine.isOnlineClubMatch = true;
    engine.applyUserLineupChanges();
    engine.p2Controlled = true;
    hostSnapCount = 0;
    screen = 'match';
  },
  onHostReturnToLobby: () => {
    engine = null;
    wifiPostMatchOpened = false;
    screen = 'select';
  },
  onLeaveMatch: () => {
    wifiPostMatchOpened = false;
    if (screen === 'wifi-guest') {
      guestSnapshot = null;
      guestRenderSnap = null;
      screen = 'select';
    } else if (engine && engine.p2Controlled) {
      engine.p2Controlled = false;
    }
  },
});

const selectState: SelectScreenState = {
  mode: 'quick',
  division: playerProfile.data.avatar.gender,
  cpuDivision: playerProfile.data.avatar.gender,
  difficultyIdx: 1, // Normal por defecto
  userTeamIdx: 0,
  cpuTeamIdx: 3,
  pitchIdx: 0,
  tacticIdx: 1,
  cursorRow: 0,
};

// Botones utilitarios + Modal única de Pausa y Opciones con botones grandes!
const wifiBtn = document.getElementById('btn-wifi') as HTMLButtonElement | null;
wifiBtn?.addEventListener('click', () => {
  if (shopModal.openState) shopModal.close();
  closeGameMenu();
  audio.unlock();
  audio.blip();
  lanLobby.open();
});

const shopBtn = document.getElementById('btn-shop') as HTMLButtonElement | null;
shopBtn?.addEventListener('click', () => {
  closeGameMenu();
  if (screen === 'match' && engine && engine.phase === 'playing') {
    engine.phase = 'paused';
  }
  shopModal.open(selectState.userTeamIdx);
});

const halftimeModal = new HalftimeModal({
  onStartSecondHalf: (tacticId) => {
    const idx = TACTICS.findIndex((t) => t.id === tacticId);
    if (idx >= 0) selectState.tacticIdx = idx;
    if (engine && engine.phase === 'halftime') {
      engine.setTactic(tacticId);
      engine.applyUserLineupChanges();
      engine.startSecondHalf();
      sendHostSnapshot(0.016, true);
    }
  },
  onOpenShop: () => {
    playerProfile.setAvatarGender(selectState.division);
    shopModal.open(
      selectState.userTeamIdx,
      () => {
        if (halftimeModal.openState) halftimeModal.refresh();
      },
      'players'
    );
  },
});

const worldCupModal = new WorldCupModal({
  onPlayCurrentMatch: () => {
    const cur = worldCupManager.getCurrentUserMatch();
    if (!cur || !worldCupManager.state) return;
    selectState.userTeamIdx = worldCupManager.state.userTeamIdx;
    selectState.division = worldCupManager.state.division;
    launchMatch(cur.opponentIdx, cur.pitchIdx, cur.difficulty, cur.stageLabel, cur.allowDraw);
  },
  onResetCup: () => {
    worldCupManager.reset(selectState.division);
    worldCupManager.startNewCup(selectState.userTeamIdx, selectState.division);
    worldCupModal.open(true);
  },
  onOpenShop: () => {
    shopModal.open(worldCupManager.state?.userTeamIdx ?? selectState.userTeamIdx);
  },
  onCloseToSelect: () => {
    screen = 'select';
  },
});

const btnAEl = document.querySelector<HTMLButtonElement>('.btn-retro.btn-a');
const btnACaptionEl = btnAEl?.parentElement?.querySelector<HTMLElement>('.btn-caption') ?? null;
const btnBEl = document.querySelector<HTMLButtonElement>('.btn-retro.btn-b');
const btnBCaptionEl = btnBEl?.parentElement?.querySelector<HTMLElement>('.btn-caption') ?? null;
let grabMaxNotified = false;
let slideMaxNotified = false;
let lastObservedMatchPhase = '';

function syncDribbleButtonIndicator(): void {
  const curPhase = screen === 'match' && engine ? engine.phase : '';
  const emoteFabWrap = document.getElementById('emote-fab-wrap');
  emoteFabWrap?.classList.toggle('visible', screen === 'match' && Boolean(engine) && curPhase === 'playing');
  const pracBar = document.getElementById('practice-toolbar');
  pracBar?.classList.toggle('visible', screen === 'match' && Boolean(engine?.practiceMode) && curPhase === 'playing');
  const missionsBtnTop = document.getElementById('btn-missions');
  missionsBtnTop?.classList.toggle('has-claim', playerProfile.hasClaimableDailyMission());
  // La música de fondo SOLO suena durante el partido activo (nunca en menús, tienda, copa o pausa!)
  audio.setInMatch(
    screen === 'match' &&
      Boolean(engine) &&
      !gameMenuOpen &&
      !loadingTipOverlay?.classList.contains('open') &&
      curPhase !== 'fulltime' &&
      curPhase !== 'halftime' &&
      curPhase !== 'paused'
  );
  audio.setHypeMode(screen === 'match' && Boolean(engine?.isHypeMode) && curPhase === 'playing');
  if (lastObservedMatchPhase === 'playing' && curPhase !== 'playing') {
    // Al interrumpirse el juego (gol, saque, pausa, entretiempo o fin) soltamos cualquier botón táctil pegado!
    input.resetTouchButtons();
  }
  lastObservedMatchPhase = curPhase;

  if (screen !== 'match' || !engine || engine.phase !== 'playing') {
    if (btnAEl && btnACaptionEl) {
      btnAEl.classList.remove('dribble-ready', 'dribble-cd', 'grab-charging', 'grab-max');
      btnAEl.style.removeProperty('--grab-pct');
      btnACaptionEl.classList.remove('grab-max-caption');
      btnACaptionEl.textContent = 'BARRIDA';
    }
    if (btnBEl && btnBCaptionEl) {
      btnBEl.classList.remove('grab-charging', 'grab-max');
      btnBEl.style.removeProperty('--grab-pct');
      btnBCaptionEl.classList.remove('grab-max-caption');
      btnBCaptionEl.textContent = 'TIRO / AGARRE';
    }
    grabMaxNotified = false;
    slideMaxNotified = false;
    return;
  }

  const cap = engine.getUserCaptain();
  const teamIdx = cap ? cap.teamIndex : 0;

  if (btnAEl && btnACaptionEl) {
    const slide = engine.slideChargeState[teamIdx];
    if (cap?.hasBall) {
      slideMaxNotified = false;
      btnAEl.classList.remove('grab-charging', 'grab-max');
      btnAEl.style.removeProperty('--grab-pct');
      btnACaptionEl.classList.remove('grab-max-caption');
      const cd = engine.dribbleDashCooldown[teamIdx];
      if (cd <= 0.05) {
        btnAEl.classList.add('dribble-ready');
        btnAEl.classList.remove('dribble-cd');
        btnACaptionEl.textContent = '⚡ DRIBLE';
      } else {
        btnAEl.classList.remove('dribble-ready');
        btnAEl.classList.add('dribble-cd');
        btnACaptionEl.textContent = `⏳ ${Math.ceil(cd)}s`;
      }
    } else if (slide.active && slide.chargeTime > 0.05) {
      btnAEl.classList.remove('dribble-ready', 'dribble-cd');
      const ratio = Math.min(1, slide.chargeTime / 0.95);
      btnAEl.style.setProperty('--grab-pct', `${Math.round(ratio * 100)}%`);
      if (ratio >= 0.98) {
        btnAEl.classList.remove('grab-charging');
        btnAEl.classList.add('grab-max');
        btnACaptionEl.classList.add('grab-max-caption');
        btnACaptionEl.textContent = '🔥 ¡SUELTA!';
        if (!slideMaxNotified) {
          slideMaxNotified = true;
          audio.grabMaxReady();
          try {
            navigator.vibrate?.(35);
          } catch {
            // Navegador sin soporte de vibración
          }
        }
      } else {
        slideMaxNotified = false;
        btnAEl.classList.add('grab-charging');
        btnAEl.classList.remove('grab-max');
        btnACaptionEl.classList.remove('grab-max-caption');
        btnACaptionEl.textContent = `CARGA ${Math.round(ratio * 100)}%`;
      }
    } else {
      slideMaxNotified = false;
      btnAEl.classList.remove('dribble-ready', 'dribble-cd', 'grab-charging', 'grab-max');
      btnAEl.style.removeProperty('--grab-pct');
      btnACaptionEl.classList.remove('grab-max-caption');
      btnACaptionEl.textContent = 'BARRIDA';
    }
  }

  // Indicador de carga del agarre (sin balón) o carga híbrida 3 niveles del Súper Tiro (con balón) en Botón B
  if (btnBEl && btnBCaptionEl) {
    const grab = engine.grabChargeState[teamIdx];
    const shotAim = engine.shotAimState[teamIdx];
    if (cap?.hasBall && shotAim.active && shotAim.chargeTime > 0.12) {
      const superFull = engine.superCharge[teamIdx] >= 100;
      const tier = Math.min(3, Math.floor(shotAim.chargeTime / 2));
      const pct = superFull ? 100 : Math.min(100, Math.round((shotAim.chargeTime / 6) * 100));
      btnBEl.style.setProperty('--grab-pct', `${pct}%`);
      if (superFull || tier >= 3) {
        btnBEl.classList.remove('grab-charging');
        btnBEl.classList.add('grab-max');
        btnBCaptionEl.classList.add('grab-max-caption');
        btnBCaptionEl.textContent = '🔥 ¡SÚPER!';
      } else {
        btnBEl.classList.add('grab-charging');
        btnBEl.classList.remove('grab-max');
        btnBCaptionEl.classList.remove('grab-max-caption');
        btnBCaptionEl.textContent = `⚡ ${tier}/3`;
      }
      grabMaxNotified = false;
    } else if (grab.active && grab.chargeTime > 0.05) {
      const ratio = Math.min(1, grab.chargeTime / 0.95);
      btnBEl.style.setProperty('--grab-pct', `${Math.round(ratio * 100)}%`);
      if (ratio >= 0.98) {
        btnBEl.classList.remove('grab-charging');
        btnBEl.classList.add('grab-max');
        btnBCaptionEl.classList.add('grab-max-caption');
        btnBCaptionEl.textContent = '🔥 ¡SUELTA!';
        if (!grabMaxNotified) {
          grabMaxNotified = true;
          audio.grabMaxReady();
          try {
            navigator.vibrate?.(35);
          } catch {
            // Navegador sin soporte de vibración
          }
        }
      } else {
        grabMaxNotified = false;
        btnBEl.classList.add('grab-charging');
        btnBEl.classList.remove('grab-max');
        btnBCaptionEl.classList.remove('grab-max-caption');
        btnBCaptionEl.textContent = `CARGA ${Math.round(ratio * 100)}%`;
      }
    } else {
      grabMaxNotified = false;
      btnBEl.classList.remove('grab-charging', 'grab-max');
      btnBEl.style.removeProperty('--grab-pct');
      btnBCaptionEl.classList.remove('grab-max-caption');
      btnBCaptionEl.textContent = cap?.hasBall ? 'TIRO' : 'AGARRE';
    }
  }
}

const gameMenuOverlay = document.getElementById('game-menu-modal') as HTMLElement | null;
const gameMenuTitle = document.getElementById('game-menu-title') as HTMLElement | null;
const menuBtn = document.getElementById('btn-menu') as HTMLButtonElement | null;
const menuResumeBtn = document.getElementById('menu-resume') as HTMLButtonElement | null;
const menuPracticeBtn = document.getElementById('menu-practice') as HTMLButtonElement | null;
const menuHelpBtn = document.getElementById('menu-help') as HTMLButtonElement | null;
const missionsBtnTop = document.getElementById('btn-missions') as HTMLButtonElement | null;
const profileBtnTop = document.getElementById('btn-profile') as HTMLButtonElement | null;
const profileOverlay = document.getElementById('profile-modal') as HTMLElement | null;
const profileCloseBtn = document.getElementById('profile-close-btn') as HTMLButtonElement | null;
const profileBodyEl = document.getElementById('profile-body') as HTMLElement | null;
const missionsOverlay = document.getElementById('missions-modal') as HTMLElement | null;
const missionsCloseBtn = document.getElementById('missions-close-btn') as HTMLButtonElement | null;
const missionsListEl = document.getElementById('missions-list') as HTMLElement | null;
const emoteToggleBtn = document.getElementById('btn-emote-toggle') as HTMLButtonElement | null;
const emoteTrayEl = document.getElementById('emote-tray') as HTMLElement | null;
const helpBtnTop = document.getElementById('btn-help') as HTMLButtonElement | null;
const helpOverlay = document.getElementById('help-modal') as HTMLElement | null;
const helpCloseBtn = document.getElementById('help-close-btn') as HTMLButtonElement | null;
const loadingTipOverlay = document.getElementById('loading-tip-overlay') as HTMLElement | null;
const loadingTipMatchEl = document.getElementById('loading-tip-match') as HTMLElement | null;
const loadingTipTextEl = document.getElementById('loading-tip-text') as HTMLElement | null;
const menuMuteBtn = document.getElementById('menu-mute') as HTMLButtonElement | null;
const audioChBgmBtn = document.getElementById('audio-ch-bgm') as HTMLButtonElement | null;
const audioChSfxBtn = document.getElementById('audio-ch-sfx') as HTMLButtonElement | null;
const audioChCombatBtn = document.getElementById('audio-ch-combat') as HTMLButtonElement | null;
const audioChSuperBtn = document.getElementById('audio-ch-super') as HTMLButtonElement | null;
const menuFsBtn = document.getElementById('menu-fullscreen') as HTMLButtonElement | null;
const menuTouchBtn = document.getElementById('menu-touch') as HTMLButtonElement | null;
const menuHomeBtn = document.getElementById('menu-home') as HTMLButtonElement | null;
let gameMenuOpen = false;
let touchManuallyHidden = false;

const ICO_PLAY = `<svg class="ui-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
const ICO_VOL_ON = `<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
const ICO_VOL_OFF = `<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
const ICO_FS = `<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>`;
const ICO_PAD = `<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="4"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15.5" cy="11" r="1" fill="currentColor" stroke="none"/><circle cx="18" cy="13" r="1" fill="currentColor" stroke="none"/></svg>`;
const ICO_HELP = `<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none"/></svg>`;
const ICO_HOME = `<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10"/></svg>`;

const PRO_LOADING_TIPS: string[] = [
  '🎯 Mantén pulsado B con el balón y arrastra el dedo para apuntar tu disparo con la flecha manual. ¡Además recarga tu Súper Tiro!',
  '🟢 Arrastra el dedo en C para sacar la flecha verde y dirigir el pase exacto. Si sostienes un poco más, sale centro alto (flecha cian).',
  '🦘 Arrastra la yema hacia arriba desde A → C o B → C para saltar. En el aire pulsa A o B para lanzar la Batidora 360° o golpes aéreos.',
  '⚡ ¿Quieres máxima velocidad? Da doble toque en A para barrida instantánea o doble toque en B para agarre rápido sin espera.',
  '🌀 Acumula orbes de Batidora en el piso: 2 cargas (🟡🔵) habilitan Súper Tiro arco a arco y 3 cargas MAX (🟡🔵🟣) suman +1 punto de daño.',
  '📍 Toca 1 vez sobre un compañero aliado en la cancha y luego toca cualquier punto del césped para enviarlo a correr y desmarcarse.',
  '🛡️ Un Súper Tiro gasta 3 puntos: si el arquero tiene toda su vida queda en 1 raya y tarda 25s en recuperar cada raya.',
  '💥 Si estrellas a un rival agarrado contra el muro o contra otro jugador, quedará 2 segundos extra fuera de combate.',
  '❄️ Pista de Hielo: ¡Las barredoras y los agarres tienen mayor alcance porque te deslizas sobre el hielo!',
  '⭐ Compra jugadores estrella en la Tienda (con habilidad y Súper Tiro propio) y cámbialos de posición en el Entretiempo.',
];

let loadingTipTimer: number | null = null;

function showMatchLoadingTip(teamA: string, teamB: string): void {
  if (!loadingTipOverlay || !loadingTipMatchEl || !loadingTipTextEl) return;
  if (loadingTipTimer !== null) {
    window.clearTimeout(loadingTipTimer);
    loadingTipTimer = null;
  }
  const tip = PRO_LOADING_TIPS[Math.floor(Math.random() * PRO_LOADING_TIPS.length)];
  loadingTipMatchEl.textContent = `${teamA}  VS  ${teamB}`;
  loadingTipTextEl.textContent = tip;
  loadingTipOverlay.classList.add('open');
  loadingTipOverlay.setAttribute('aria-hidden', 'false');
  if (engine && engine.phase === 'playing') {
    engine.phase = 'paused';
  }
  loadingTipTimer = window.setTimeout(() => {
    closeMatchLoadingTip();
  }, 2400);
}

function closeMatchLoadingTip(): void {
  if (!loadingTipOverlay?.classList.contains('open')) return;
  if (loadingTipTimer !== null) {
    window.clearTimeout(loadingTipTimer);
    loadingTipTimer = null;
  }
  loadingTipOverlay.classList.remove('open');
  loadingTipOverlay.setAttribute('aria-hidden', 'true');
  if (engine && engine.phase === 'paused' && !gameMenuOpen && !helpOverlay?.classList.contains('open')) {
    engine.phase = 'playing';
  }
}

function openHelpModal(): void {
  closeGameMenu();
  if (shopModal.openState) shopModal.close();
  if (lanLobby.isOpen) lanLobby.close();
  if (screen === 'match' && engine && engine.phase === 'playing') {
    engine.phase = 'paused';
  }
  helpOverlay?.classList.add('open');
  helpOverlay?.setAttribute('aria-hidden', 'false');
  audio.blip();
}

function closeHelpModal(): void {
  if (!helpOverlay?.classList.contains('open')) return;
  helpOverlay.classList.remove('open');
  helpOverlay.setAttribute('aria-hidden', 'true');
  if (screen === 'match' && engine && engine.phase === 'paused' && !gameMenuOpen) {
    engine.phase = 'playing';
  }
  audio.blip();
}

helpBtnTop?.addEventListener('click', openHelpModal);
menuHelpBtn?.addEventListener('click', openHelpModal);
helpCloseBtn?.addEventListener('click', closeHelpModal);

// --- MODO ENTRENAMIENTO LIBRE (PRÁCTICA SIN RELOJ + MINI BARRA + DUMMIES) ---
const pracBallBtn = document.getElementById('prac-ball-btn') as HTMLButtonElement | null;
const pracSuperBtn = document.getElementById('prac-super-btn') as HTMLButtonElement | null;
const pracDummiesBtn = document.getElementById('prac-dummies-btn') as HTMLButtonElement | null;

pracBallBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  engine?.practiceGiveBall();
});
pracSuperBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  engine?.practiceFillSuper();
});
pracDummiesBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!engine || !engine.practiceMode) return;
  engine.practiceDummiesActive = !engine.practiceDummiesActive;
  pracDummiesBtn.classList.toggle('active', engine.practiceDummiesActive);
  pracDummiesBtn.textContent = engine.practiceDummiesActive ? '🎯 Dummies: Activos' : '🎯 Dummies: Quietos';
  audio.blip();
});

menuPracticeBtn?.addEventListener('click', () => {
  closeGameMenu();
  const diffId = (DIFFICULTIES[selectState.difficultyIdx] ?? DIFFICULTIES[1]).id;
  launchMatch(selectState.cpuTeamIdx, selectState.pitchIdx, diffId, undefined, false);
  engine?.enablePracticeMode();
  if (pracDummiesBtn) {
    pracDummiesBtn.classList.remove('active');
    pracDummiesBtn.textContent = '🎯 Dummies: Quietos';
  }
});

// --- PERFIL DE JUGADOR, LOGOS/ESCUDOS Y RANGO COMPETITIVO ---
const PROFILE_LOGOS = [
  { id: 'lion', emoji: '🦁', name: 'León Dorado', bg: 'linear-gradient(135deg,#b45309,#facc15)' },
  { id: 'eagle', emoji: '🦅', name: 'Águila Real', bg: 'linear-gradient(135deg,#1d4ed8,#38bdf8)' },
  { id: 'dragon', emoji: '🐉', name: 'Dragón Fuego', bg: 'linear-gradient(135deg,#991b1b,#f97316)' },
  { id: 'bolt', emoji: '⚡', name: 'Rayo Azul', bg: 'linear-gradient(135deg,#0284c7,#a5f3fc)' },
  { id: 'crown', emoji: '👑', name: 'Corona Real', bg: 'linear-gradient(135deg,#7e22ce,#facc15)' },
  { id: 'shark', emoji: '🦈', name: 'Tiburón Pro', bg: 'linear-gradient(135deg,#0f172a,#0ea5e9)' },
  { id: 'phoenix', emoji: '🔥', name: 'Fénix FC', bg: 'linear-gradient(135deg,#dc2626,#fde047)' },
  { id: 'wolf', emoji: '🐺', name: 'Lobo Alpha', bg: 'linear-gradient(135deg,#334155,#94a3b8)' },
  { id: 'shield', emoji: '🛡️', name: 'Escudo Acero', bg: 'linear-gradient(135deg,#065f46,#34d399)' },
  { id: 'star', emoji: '⭐', name: 'Estrella Pro', bg: 'linear-gradient(135deg,#ca8a04,#fef08a)' },
  { id: 'target', emoji: '🎯', name: 'Francotirador', bg: 'linear-gradient(135deg,#be123c,#fb7185)' },
  { id: 'trophy', emoji: '🏆', name: 'Campeón', bg: 'linear-gradient(135deg,#a16207,#fde047)' },
];

let activeProfileTab: 'profile' | 'achievements' | 'cloud' | 'leaderboard' = 'profile';
let activeAchTab: AchievementTab = 'cups';
let cloudStatusMsg = '';
let cloudStatusKind: 'ok' | 'warn' = 'ok';

function renderProfileModal(): void {
  if (!profileBodyEl) return;
  const nick = playerProfile.getNickname();
  const logoId = playerProfile.getLogoId();
  const curLogo = PROFILE_LOGOS.find((l) => l.id === logoId) ?? PROFILE_LOGOS[0];
  const rank = playerProfile.getCompetitiveRank();
  const st = playerProfile.data.stats;
  const club = playerProfile.getCustomTeamName() || `${nick.toUpperCase()} FC`;
  const onlineClubStats = playerProfile.getOnlineClubStats(playerProfile.data.avatar.gender);
  const claimableAch = playerProfile.hasClaimableAchievement();

  const tabsHtml = `
    <div class="prof-tabs-bar">
      <button type="button" class="prof-tab-btn${activeProfileTab === 'profile' ? ' active' : ''}" data-ptab="profile">🪪 Perfil</button>
      <button type="button" class="prof-tab-btn${activeProfileTab === 'achievements' ? ' active' : ''}" data-ptab="achievements">🏆 Logros${claimableAch ? ' 🔴' : ''}</button>
      <button type="button" class="prof-tab-btn${activeProfileTab === 'cloud' ? ' active' : ''}" data-ptab="cloud">☁️ Cuenta Online</button>
      <button type="button" class="prof-tab-btn${activeProfileTab === 'leaderboard' ? ' active' : ''}" data-ptab="leaderboard">🌍 Top Mundial</button>
    </div>
  `;

  let contentHtml = '';

  if (activeProfileTab === 'profile') {
    contentHtml = `
      <div class="profile-hero-card">
        <div class="profile-logo-big" style="background:${curLogo.bg}">${curLogo.emoji}</div>
        <div style="flex:1;">
          <input id="profile-nick-input" class="profile-nick-input" type="text" maxlength="14" value="${nick}" placeholder="Tu Apodo Online" />
          <div class="profile-rank-pill" style="color:${rank.color};">
            <span>${rank.badge} RANGO ${rank.name}</span>
            <span>· ${rank.points} PTS</span>
            <span>· 🏟️ ${club} (${onlineClubStats.speed}/${onlineClubStats.power}/${onlineClubStats.toughness})</span>
          </div>
        </div>
      </div>
      <div class="profile-stats-row">
        <div class="profile-stat-box"><strong>${st.matchesWon}</strong><span>Victorias</span></div>
        <div class="profile-stat-box"><strong>${st.totalGoals}</strong><span>Goles</span></div>
        <div class="profile-stat-box"><strong>${st.totalGrabs ?? 0}</strong><span>Agarrones</span></div>
        <div class="profile-stat-box"><strong>${st.cupsWon}</strong><span>🏆 Copas</span></div>
      </div>
      <div style="font-size:11px;font-weight:900;color:#94a3b8;letter-spacing:0.06em;">ELIGE TU LOGO / ESCUDO DE PERFIL</div>
      <div class="profile-logos-grid">
        ${PROFILE_LOGOS.map(
          (l) => `
          <button type="button" class="profile-logo-opt${l.id === logoId ? ' active' : ''}" data-logo-id="${l.id}">
            <span class="pl-ico">${l.emoji}</span>
            <span>${l.name}</span>
          </button>`
        ).join('')}
      </div>
    `;
  } else if (activeProfileTab === 'achievements') {
    const list = ALL_ACHIEVEMENTS.filter((a) => a.tab === activeAchTab);
    const doneCount = list.filter((a) => playerProfile.getAchievementProgress(a) >= a.target).length;
    contentHtml = `
      <div class="ach-subtabs">
        <button type="button" class="ach-sub-btn${activeAchTab === 'cups' ? ' active' : ''}" data-achtab="cups">🏆 Copas por Selección</button>
        <button type="button" class="ach-sub-btn${activeAchTab === 'offline' ? ' active' : ''}" data-achtab="offline">⚽ Hitos Offline</button>
        <button type="button" class="ach-sub-btn${activeAchTab === 'online' ? ' active' : ''}" data-achtab="online">🌐 Hitos Online</button>
      </div>
      <div class="ach-summary">Completados en esta categoría: <strong>${doneCount} / ${list.length}</strong></div>
      <div class="ach-list">
        ${list
          .map((a) => {
            const prog = Math.min(a.target, playerProfile.getAchievementProgress(a));
            const pct = Math.min(100, Math.round((prog / a.target) * 100));
            const unlocked = prog >= a.target;
            const claimed = playerProfile.isAchievementClaimed(a.id);
            const btnHtml = claimed
              ? `<span class="ach-badge claimed">✓ COBRADO</span>`
              : unlocked
                ? `<button type="button" class="ach-claim-btn" data-claim-ach="${a.id}">Cobrar +${a.rewardCoins} ⚽</button>`
                : `<span class="ach-badge locked">+${a.rewardCoins} ⚽</span>`;
            return `
              <div class="ach-card${unlocked ? ' unlocked' : ''}">
                <div class="ach-ico">${a.emoji}</div>
                <div class="ach-info">
                  <div class="ach-title">${a.title}</div>
                  <div class="ach-desc">${a.desc}</div>
                  <div class="ach-bar-wrap">
                    <div class="ach-bar-fill" style="width:${pct}%"></div>
                  </div>
                  <div class="ach-prog-txt">${prog.toLocaleString('es-CO')} / ${a.target.toLocaleString('es-CO')}</div>
                </div>
                ${btnHtml}
              </div>`;
          })
          .join('')}
      </div>
    `;
  } else if (activeProfileTab === 'cloud') {
    const cloudUser = cloudAuth.getUser();
    const statusHtml = cloudStatusMsg
      ? `<div class="cloud-status ${cloudStatusKind}">${cloudStatusMsg}</div>`
      : '';
    if (cloudUser) {
      contentHtml = `
        ${statusHtml}
        <div class="cloud-box">
          <div class="cloud-title">✅ Sesión Online Activa (MySQL)</div>
          <div class="cloud-meta"><strong>Correo:</strong> ${cloudUser.email}</div>
          <div class="cloud-meta"><strong>Apodo:</strong> ${cloudUser.nickname} · <strong>ELO Online:</strong> ${cloudUser.elo}</div>
          <div class="cloud-meta"><strong>Club Online:</strong> ${club} (${onlineClubStats.speed}/${onlineClubStats.power}/${onlineClubStats.toughness})</div>
          <div class="cloud-actions">
            <button type="button" id="cloud-sync-btn" class="ach-claim-btn">☁️ Guardar en la Nube Ahora</button>
            <button type="button" id="cloud-logout-btn" class="prof-tab-btn">Cerrar Sesión</button>
          </div>
        </div>
      `;
    } else {
      contentHtml = `
        ${statusHtml}
        <div class="cloud-box">
          <div class="cloud-title">☁️ Crea tu Cuenta Online (Guardado en MySQL)</div>
          <div class="cloud-sub">Guarda tus 💎 Diamantes, ⚽ Balones, Club Propio, Jugadores, Súper Tiros y Logros para jugar desde cualquier celular o PC.</div>
          <input id="cloud-email" class="av-club-input" type="email" placeholder="Tu correo (ej. jugador@gmail.com)" />
          <input id="cloud-pass" class="av-club-input" type="password" placeholder="Contraseña (mín. 4 caracteres)" />
          <div class="cloud-actions">
            <button type="button" id="cloud-register-btn" class="ach-claim-btn">✨ Crear Cuenta</button>
            <button type="button" id="cloud-login-btn" class="prof-tab-btn active">🔑 Iniciar Sesión</button>
          </div>
        </div>
      `;
    }
  } else if (activeProfileTab === 'leaderboard') {
    contentHtml = `<div id="cloud-lb-box" class="cloud-box"><div class="cloud-sub">⏳ Cargando Top Mundial Online...</div></div>`;
  }

  profileBodyEl.innerHTML = `${tabsHtml}${contentHtml}`;

  // Navegación de pestañas principales
  profileBodyEl.querySelectorAll<HTMLButtonElement>('[data-ptab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.ptab as typeof activeProfileTab;
      if (!tab) return;
      activeProfileTab = tab;
      audio.blip();
      renderProfileModal();
    });
  });

  // Sub-pestañas y cobro de Logros
  profileBodyEl.querySelectorAll<HTMLButtonElement>('[data-achtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.achtab as AchievementTab;
      if (!t) return;
      activeAchTab = t;
      audio.blip();
      renderProfileModal();
    });
  });
  profileBodyEl.querySelectorAll<HTMLButtonElement>('[data-claim-ach]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.claimAch;
      if (!id) return;
      const gained = playerProfile.claimAchievement(id);
      if (gained > 0) {
        audio.goal();
        renderProfileModal();
      }
    });
  });

  // Perfil básico (apodo + escudo)
  const nickEl = profileBodyEl.querySelector('#profile-nick-input') as HTMLInputElement | null;
  nickEl?.addEventListener('change', () => {
    playerProfile.setNickname(nickEl.value);
    audio.blip();
  });
  profileBodyEl.querySelectorAll<HTMLButtonElement>('[data-logo-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.logoId;
      if (!id) return;
      playerProfile.setLogoId(id);
      audio.confirm();
      renderProfileModal();
    });
  });

  // Cuenta Online (Registro / Login / Sync / Logout)
  profileBodyEl.querySelector('#cloud-register-btn')?.addEventListener('click', async () => {
    const email = (profileBodyEl.querySelector('#cloud-email') as HTMLInputElement | null)?.value ?? '';
    const pass = (profileBodyEl.querySelector('#cloud-pass') as HTMLInputElement | null)?.value ?? '';
    const res = await cloudAuth.register(email, pass, playerProfile.getNickname(), playerProfile.data);
    cloudStatusMsg = res.ok ? '✅ ¡Cuenta creada y perfil guardado en MySQL!' : `⚠️ ${res.error}`;
    cloudStatusKind = res.ok ? 'ok' : 'warn';
    if (res.ok) audio.goal();
    else audio.tackle();
    renderProfileModal();
  });
  profileBodyEl.querySelector('#cloud-login-btn')?.addEventListener('click', async () => {
    const email = (profileBodyEl.querySelector('#cloud-email') as HTMLInputElement | null)?.value ?? '';
    const pass = (profileBodyEl.querySelector('#cloud-pass') as HTMLInputElement | null)?.value ?? '';
    const res = await cloudAuth.login(email, pass);
    if (res.ok && res.profile) {
      playerProfile.importCloudProfile(res.profile as Partial<typeof playerProfile.data>);
    }
    cloudStatusMsg = res.ok ? '✅ ¡Sesión iniciada y perfil sincronizado!' : `⚠️ ${res.error}`;
    cloudStatusKind = res.ok ? 'ok' : 'warn';
    if (res.ok) audio.goal();
    else audio.tackle();
    renderProfileModal();
  });
  profileBodyEl.querySelector('#cloud-sync-btn')?.addEventListener('click', async () => {
    const res = await cloudAuth.syncProfile(playerProfile.data);
    cloudStatusMsg = res.ok ? `☁️ ¡Perfil guardado en MySQL! (ELO: ${res.elo ?? 1000})` : `⚠️ ${res.error}`;
    cloudStatusKind = res.ok ? 'ok' : 'warn';
    if (res.ok) audio.confirm();
    else audio.tackle();
    renderProfileModal();
  });
  profileBodyEl.querySelector('#cloud-logout-btn')?.addEventListener('click', () => {
    cloudAuth.logout();
    cloudStatusMsg = 'Sesión cerrada en este dispositivo.';
    cloudStatusKind = 'ok';
    audio.blip();
    renderProfileModal();
  });

  // Top Mundial Online
  if (activeProfileTab === 'leaderboard') {
    void cloudAuth.fetchLeaderboard().then((rows) => {
      const box = profileBodyEl.querySelector('#cloud-lb-box');
      if (!box) return;
      if (rows.length === 0) {
        box.innerHTML = `<div class="cloud-sub">Aún no hay jugadores registrados en el ranking Online (o el servidor MySQL local no está iniciado con <code>npm run online:server</code>).</div>`;
        return;
      }
      box.innerHTML = `
        <div class="cloud-title">🌍 TOP MUNDIAL ONLINE</div>
        <div class="ach-list">
          ${rows
            .map(
              (r, idx) => `
              <div class="ach-card">
                <div class="ach-ico">${idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}</div>
                <div class="ach-info">
                  <div class="ach-title">${r.nickname} · <span style="color:#fde047;">${r.club_name}</span></div>
                  <div class="ach-desc">${r.online_matches_won}V Online · ${r.cups_won} 🏆 Copas · ${r.total_goals} ⚽ Goles</div>
                </div>
                <span class="ach-badge claimed">${r.elo_rating} ELO</span>
              </div>`
            )
            .join('')}
        </div>
      `;
    });
  }
}

profileBtnTop?.addEventListener('click', () => {
  audio.blip();
  renderProfileModal();
  profileOverlay?.classList.add('open');
  profileOverlay?.setAttribute('aria-hidden', 'false');
});
profileCloseBtn?.addEventListener('click', () => {
  audio.blip();
  profileOverlay?.classList.remove('open');
  profileOverlay?.setAttribute('aria-hidden', 'true');
});
profileOverlay?.addEventListener('click', (e) => {
  if (e.target === profileOverlay) {
    profileOverlay.classList.remove('open');
    profileOverlay.setAttribute('aria-hidden', 'true');
  }
});

// --- MISIONES DIARIAS (SOLO ⚽ BALONES) ---
function renderDailyMissionsModal(): void {
  if (!missionsListEl) return;
  const list = playerProfile.getDailyMissions();
  missionsListEl.innerHTML = list
    .map((m) => {
      const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
      const ready = !m.claimed && m.progress >= m.target;
      return `
        <div class="mission-row">
          <div class="mission-info">
            <div class="mission-title">${m.title}</div>
            <div class="mission-bar"><div class="mission-bar-fill" style="width:${pct}%"></div></div>
            <div class="mission-prog">${m.progress} / ${m.target} · Premio: +${m.rewardCoins} ⚽ Balones</div>
          </div>
          <button type="button" class="mission-claim-btn" data-claim-id="${m.id}" ${ready ? '' : 'disabled'}>
            ${m.claimed ? '✓ Listo' : ready ? `+${m.rewardCoins} ⚽` : `${pct}%`}
          </button>
        </div>
      `;
    })
    .join('');
  missionsListEl.querySelectorAll<HTMLButtonElement>('[data-claim-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.claimId as 'goals3' | 'kos4' | 'supers3';
      const got = playerProfile.claimDailyMission(id);
      if (got > 0) {
        audio.confirm();
        renderDailyMissionsModal();
      }
    });
  });
}

missionsBtnTop?.addEventListener('click', () => {
  audio.blip();
  renderDailyMissionsModal();
  missionsOverlay?.classList.add('open');
  missionsOverlay?.setAttribute('aria-hidden', 'false');
});
missionsCloseBtn?.addEventListener('click', () => {
  audio.blip();
  missionsOverlay?.classList.remove('open');
  missionsOverlay?.setAttribute('aria-hidden', 'true');
});
missionsOverlay?.addEventListener('click', (e) => {
  if (e.target === missionsOverlay) {
    missionsOverlay.classList.remove('open');
    missionsOverlay.setAttribute('aria-hidden', 'true');
  }
});

// --- EMOTES RÁPIDOS EN PARTIDO ---
emoteToggleBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  emoteTrayEl?.classList.toggle('open');
  audio.blip();
});
emoteTrayEl?.querySelectorAll<HTMLButtonElement>('[data-emote]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const txt = btn.dataset.emote ?? '🔥';
    if (engine) {
      const cap = engine.getUserCaptain();
      cap.emoteText = txt;
      cap.emoteTimer = 2.4;
      audio.blip();
    }
    emoteTrayEl.classList.remove('open');
  });
});
helpOverlay?.addEventListener('click', (e) => {
  if (e.target === helpOverlay) closeHelpModal();
});
loadingTipOverlay?.addEventListener('click', closeMatchLoadingTip);

function refreshGameMenuLabels(): void {
  if (gameMenuTitle) {
    gameMenuTitle.textContent =
      screen === 'match' || screen === 'wifi-guest' ? 'PAUSA Y OPCIONES' : 'OPCIONES';
  }
  if (menuResumeBtn) {
    menuResumeBtn.innerHTML = `${ICO_PLAY}<span>${
      screen === 'match' || screen === 'wifi-guest' ? 'Continuar partido' : 'Volver'
    }</span>`;
  }
  if (menuHelpBtn) {
    menuHelpBtn.innerHTML = `${ICO_HELP}<span>Guía de controles y trucos</span>`;
  }
  if (menuMuteBtn) {
    menuMuteBtn.innerHTML = audio.muted
      ? `${ICO_VOL_OFF}<span>Sonido General: Silenciado</span>`
      : `${ICO_VOL_ON}<span>Sonido General: Activo</span>`;
  }
  const syncChBtn = (btn: HTMLButtonElement | null, label: string, on: boolean) => {
    if (!btn) return;
    btn.classList.toggle('active', on && !audio.muted);
    btn.textContent = `${label}: ${on ? 'ON' : 'OFF'}`;
  };
  syncChBtn(audioChBgmBtn, '🎵 Música', audio.channels.bgm);
  syncChBtn(audioChSfxBtn, '🔔 Efectos', audio.channels.sfx);
  syncChBtn(audioChCombatBtn, '💥 Golpes', audio.channels.combat);
  syncChBtn(audioChSuperBtn, '⚡ Súper Tiros', audio.channels.superShots);
  if (menuFsBtn) {
    menuFsBtn.innerHTML = `${ICO_FS}<span>${
      document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'
    }</span>`;
  }
  if (menuTouchBtn) {
    menuTouchBtn.innerHTML = `${ICO_PAD}<span>${
      touchManuallyHidden ? 'Controles táctiles: Ocultos' : 'Controles táctiles: Visibles'
    }</span>`;
  }
  if (menuHomeBtn) {
    menuHomeBtn.innerHTML = `${ICO_HOME}<span>Salir al menú principal</span>`;
  }
}

// --- LÍMITE DE PAUSAS EN PARTIDOS WI-FI / EN LÍNEA (30s por pausa, máximo 3 por partido) ---
let wifiPausesLeft = 3;
let wifiPauseRemainingSec = 0;
let wifiNoPauseBannerTimer = 0;
const wifiPausePill = document.createElement('div');
wifiPausePill.className = 'wifi-pause-pill';
document.body.appendChild(wifiPausePill);

function isOnlineOrWifiMatch(): boolean {
  return Boolean((screen === 'match' && engine?.p2Controlled) || screen === 'wifi-guest');
}

function updateWifiPausePill(): void {
  if (wifiNoPauseBannerTimer > 0) {
    wifiPausePill.textContent = '🚫 Sin pausas disponibles (0/3)';
    wifiPausePill.classList.add('open', 'warn');
    return;
  }
  if (isOnlineOrWifiMatch() && gameMenuOpen && wifiPauseRemainingSec > 0) {
    wifiPausePill.textContent = `⏸ PAUSA: ${Math.ceil(wifiPauseRemainingSec)}s · Quedan ${wifiPausesLeft}/3`;
    wifiPausePill.classList.add('open');
    wifiPausePill.classList.remove('warn');
  } else {
    wifiPausePill.classList.remove('open', 'warn');
  }
}

function openGameMenu(): void {
  if (shopModal.openState) shopModal.close();
  if (lanLobby.isOpen) lanLobby.close();
  if (isOnlineOrWifiMatch()) {
    if (wifiPausesLeft <= 0) {
      wifiNoPauseBannerTimer = 2.4;
      audio.tackle();
      updateWifiPausePill();
      return;
    }
    wifiPausesLeft -= 1;
    wifiPauseRemainingSec = 30;
  }
  if (screen === 'match' && engine && engine.phase === 'playing') {
    engine.phase = 'paused';
  }
  gameMenuOpen = true;
  refreshGameMenuLabels();
  gameMenuOverlay?.classList.add('open');
  gameMenuOverlay?.setAttribute('aria-hidden', 'false');
  updateWifiPausePill();
  audio.blip();
}

function closeGameMenu(): void {
  if (!gameMenuOpen) return;
  gameMenuOpen = false;
  wifiPauseRemainingSec = 0;
  gameMenuOverlay?.classList.remove('open');
  gameMenuOverlay?.setAttribute('aria-hidden', 'true');
  updateWifiPausePill();
  if (screen === 'match' && engine && engine.phase === 'paused') {
    engine.phase = 'playing';
  }
}

menuBtn?.addEventListener('click', () => {
  if (gameMenuOpen) closeGameMenu();
  else openGameMenu();
});

gameMenuOverlay?.addEventListener('click', (e) => {
  if (e.target === gameMenuOverlay) closeGameMenu();
});

menuResumeBtn?.addEventListener('click', () => {
  audio.blip();
  closeGameMenu();
});

menuMuteBtn?.addEventListener('click', () => {
  audio.toggleMute();
  refreshGameMenuLabels();
});
audioChBgmBtn?.addEventListener('click', () => {
  audio.setChannel('bgm', !audio.channels.bgm);
  refreshGameMenuLabels();
});
audioChSfxBtn?.addEventListener('click', () => {
  audio.setChannel('sfx', !audio.channels.sfx);
  audio.blip();
  refreshGameMenuLabels();
});
audioChCombatBtn?.addEventListener('click', () => {
  audio.setChannel('combat', !audio.channels.combat);
  audio.tackle();
  refreshGameMenuLabels();
});
audioChSuperBtn?.addEventListener('click', () => {
  audio.setChannel('superShots', !audio.channels.superShots);
  audio.blip();
  refreshGameMenuLabels();
});

function enterFullscreen(): void {
  const docEl = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void>;
  };
  if (document.fullscreenElement) return;
  const req = docEl.requestFullscreen?.bind(docEl) ?? docEl.webkitRequestFullscreen?.bind(docEl);
  if (req) {
    req()
      .then(() => {
        const ori = window.screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
        ori?.lock?.('landscape').catch(() => {});
        refreshGameMenuLabels();
      })
      .catch(() => {});
  }
}

menuFsBtn?.addEventListener('click', () => {
  if (document.fullscreenElement) {
    document.exitFullscreen?.().then(() => refreshGameMenuLabels()).catch(() => {});
  } else {
    enterFullscreen();
  }
});

menuTouchBtn?.addEventListener('click', () => {
  touchManuallyHidden = !touchManuallyHidden;
  const tc = document.getElementById('touch-controls');
  if (tc) {
    tc.classList.toggle('visible', !touchManuallyHidden && (screen === 'match' || screen === 'wifi-guest'));
  }
  refreshGameMenuLabels();
  audio.blip();
});

menuHomeBtn?.addEventListener('click', () => {
  gameMenuOpen = false;
  gameMenuOverlay?.classList.remove('open');
  gameMenuOverlay?.setAttribute('aria-hidden', 'true');
  audio.blip();
  if (screen === 'wifi-guest') {
    lanClient.leaveRoom();
    guestSnapshot = null;
    screen = 'select';
  } else if (screen === 'match') {
    if (engine?.p2Controlled) lanClient.leaveRoom();
    engine = null;
    cupProgress = null;
    screen = 'select';
  } else {
    screen = 'title';
  }
});

// Soporte de clic / toque directo sobre el canvas en menús
canvas.addEventListener('pointerdown', (e) => {
  if (shopModal.openState) return;
  audio.unlock();
  // Intentar bloquear orientación horizontal nativa cuando el navegador lo permita
  try {
    const orient = window.screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    orient?.lock?.('landscape').catch(() => {});
  } catch {
    // Safari iOS u otro navegador sin lock nativo (ya está cubierto por rotación automática CSS 90°)
  }
  const rect = canvas.getBoundingClientRect();
  const portraitRotated = window.innerHeight > window.innerWidth && window.innerWidth <= 900;
  const cx = portraitRotated
    ? ((e.clientY - rect.top) / rect.height) * GAME_CONFIG.CANVAS_W
    : ((e.clientX - rect.left) / rect.width) * GAME_CONFIG.CANVAS_W;
  const cy = portraitRotated
    ? (1 - (e.clientX - rect.left) / rect.width) * GAME_CONFIG.CANVAS_H
    : ((e.clientY - rect.top) / rect.height) * GAME_CONFIG.CANVAS_H;

  if (screen === 'title') {
    enterFullscreen();
    audio.confirm();
    screen = 'select';
    return;
  }

  if (screen === 'match' && engine && engine.phase === 'playing') {
    // Nunca seleccionar aliados si el toque cayó sobre la cruceta táctil o los botones de acción!
    const touchRoot = document.getElementById('touch-controls');
    if (touchRoot?.classList.contains('visible')) {
      const pads = touchRoot.querySelectorAll<HTMLElement>('#touch-dpad, .action-pad');
      for (const pad of pads) {
        const pr = pad.getBoundingClientRect();
        if (
          pr.width > 0 &&
          e.clientX >= pr.left - 18 &&
          e.clientX <= pr.right + 18 &&
          e.clientY >= pr.top - 18 &&
          e.clientY <= pr.bottom + 18
        ) {
          return;
        }
      }
    }
    // Toques en el campo (por encima de la barra HUD inferior) para seleccionar un aliado y mandarlo a una posición!
    if (cy < GAME_CONFIG.CANVAS_H - 36) {
      const worldX = cx + engine.camX;
      const worldY = cy + engine.camY;
      engine.handlePitchTap(worldX, worldY);
    }
    return;
  }

  if (screen === 'select') {
    // Selector de modo y Dificultad CPU arriba a la izquierda (x: 14..216, sin chocar con Wi-Fi/Tienda/Menú a la derecha!)
    if (cy <= 23) {
      if (cx >= 14 && cx <= 76) {
        selectState.mode = 'quick';
        audio.blip();
      } else if (cx >= 77 && cx <= 131) {
        selectState.mode = 'cup';
        audio.blip();
      } else if (cx >= 132 && cx <= 218 && selectState.mode === 'quick') {
        selectState.difficultyIdx = (selectState.difficultyIdx + 1) % DIFFICULTIES.length;
        audio.blip();
      }
      return;
    }

    if (cy >= 25 && cy <= 138) {
      const cardW = 188;
      const rightCardX = GAME_CONFIG.CANVAS_W - 18 - cardW;
      // Botón ♂/♀ abajo-derecha DENTRO de la tarjeta TU EQUIPO (x: 142..204, y: 108..136)
      if (cx >= 18 + cardW - 66 && cx <= 18 + cardW && cy >= 108 && cy <= 136) {
        selectState.division = selectState.division === 'male' ? 'female' : 'male';
        playerProfile.setAvatarGender(selectState.division);
        audio.blip();
        return;
      }
      // Cápsula de SÚPER TIRO dentro de TU EQUIPO (x: 24..136, y: 108..136) -> rota entre tiros comprados!
      if (cx >= 24 && cx <= 18 + cardW - 66 && cy >= 108 && cy <= 136) {
        if (playerProfile.cycleOwnedSuperShot(selectState.division)) {
          audio.confirm();
          return;
        }
      }
      // Avatar / botón ✨ AURA dentro de TU EQUIPO (x: 22..80, y: 48..108) -> rota entre auras/skins compradas!
      if (cx >= 22 && cx <= 80 && cy >= 48 && cy <= 108) {
        if (playerProfile.cycleOwnedAura()) {
          audio.confirm();
          return;
        }
      }
      // Botón ♂/♀ abajo-derecha DENTRO de la tarjeta RIVAL CPU (x: rightCardX+122..rightCardX+188, y: 108..136)
      if (
        selectState.mode === 'quick' &&
        cx >= rightCardX + cardW - 66 &&
        cx <= rightCardX + cardW &&
        cy >= 108 &&
        cy <= 136
      ) {
        selectState.cpuDivision = selectState.cpuDivision === 'male' ? 'female' : 'male';
        audio.blip();
        return;
      }

      if (cx < GAME_CONFIG.CANVAS_W / 2) {
        selectState.cursorRow = 0;
        const step = cx < 18 + cardW / 2 ? -1 : 1;
        selectState.userTeamIdx = (selectState.userTeamIdx + step + TEAMS.length) % TEAMS.length;
        if (selectState.userTeamIdx === selectState.cpuTeamIdx) {
          selectState.userTeamIdx = (selectState.userTeamIdx + step + TEAMS.length) % TEAMS.length;
        }
        audio.blip();
      } else if (selectState.mode === 'quick') {
        selectState.cursorRow = 1;
        const step = cx < rightCardX + cardW / 2 ? -1 : 1;
        selectState.cpuTeamIdx = (selectState.cpuTeamIdx + step + TEAMS.length) % TEAMS.length;
        if (selectState.cpuTeamIdx === selectState.userTeamIdx) {
          selectState.cpuTeamIdx = (selectState.cpuTeamIdx + step + TEAMS.length) % TEAMS.length;
        }
        audio.blip();
      }
    } else if (cy >= 142 && cy <= 190) {
      const halfW = 188;
      const rightX = GAME_CONFIG.CANVAS_W - 18 - halfW;
      if (cx < GAME_CONFIG.CANVAS_W / 2) {
        if (selectState.mode === 'quick') {
          selectState.cursorRow = 2;
          const step = cx < 18 + halfW / 2 ? -1 : 1;
          selectState.pitchIdx = (selectState.pitchIdx + step + PITCHES.length) % PITCHES.length;
          audio.blip();
        }
      } else {
        selectState.cursorRow = 3;
        const step = cx < rightX + halfW / 2 ? -1 : 1;
        selectState.tacticIdx = (selectState.tacticIdx + step + TACTICS.length) % TACTICS.length;
        audio.blip();
      }
    } else if (cy >= 195) {
      startSession();
    }
    return;
  }

  if (screen === 'bracket' && cupProgress) {
    launchCurrentCupMatch();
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

function launchCurrentCupMatch(): void {
  if (!cupProgress) return;
  const curMatch = cupProgress.matches[cupProgress.round];
  const oppIdx = curMatch.teamA === cupProgress.userTeamIdx ? curMatch.teamB : curMatch.teamA;
  const diffId: DifficultyId = cupProgress.difficulties[cupProgress.round] ?? 'normal';
  launchMatch(
    oppIdx,
    cupProgress.pitches[cupProgress.round],
    diffId,
    `${CUP_ROUND_NAMES[cupProgress.round]} (${cupProgress.round + 1}/8)`
  );
}

function startSession(): void {
  if (selectState.mode === 'cup') {
    // Cargar la Copa guardada para LA DIVISIÓN ELEGIDA (♂ o ♀) — así nunca mezcla femenino con masculino!
    const existing = worldCupManager.loadForDivision(selectState.division);
    const isNewDraw = !existing;
    if (!existing) {
      worldCupManager.startNewCup(selectState.userTeamIdx, selectState.division);
    } else {
      selectState.userTeamIdx = existing.userTeamIdx;
      selectState.division = existing.division;
    }
    cupProgress = null;
    audio.confirm();
    worldCupModal.open(isNewDraw);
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
  cupLabel?: string,
  allowDraw = false
): void {
  audio.confirm();
  wifiPausesLeft = 3;
  wifiPauseRemainingSec = 0;
  wifiNoPauseBannerTimer = 0;
  updateWifiPausePill();
  const rawUTeam = TEAMS[selectState.userTeamIdx];
  const customClub = playerProfile.getCustomTeamName();
  const uTeam = customClub
    ? { ...rawUTeam, name: customClub, code: customClub.replace(/\s+/g, '').slice(0, 3).toUpperCase() }
    : rawUTeam;
  const cTeam = TEAMS[cpuIdx];
  const tactic = TACTICS[selectState.tacticIdx].id;
  const pitch = PITCHES[pitchIdx] ?? PITCHES[0];
  lastReward = null;
  rewardGrantedForMatch = false;
  fulltimeElapsed = 0;
  engine = new GameEngine(
    uTeam,
    cTeam,
    tactic,
    pitch.id,
    difficultyId,
    selectState.division,
    selectState.mode === 'quick' ? selectState.cpuDivision : selectState.division
  );
  engine.allowDraw = allowDraw;
  if (cupLabel) {
    const lowLbl = cupLabel.toLowerCase();
    engine.cpuFortifiedSuper =
      lowLbl.includes('semi') || (lowLbl.includes('final') && !lowLbl.includes('cuartos') && !lowLbl.includes('octavos'));
    engine.banner = {
      text: `🏆 ${cupLabel}`,
      subtext: `${uTeam.name} vs ${cTeam.name} · ${pitch.name}`,
      timer: 1.8,
      color: '#fde047',
    };
  }
  screen = 'match';
  showMatchLoadingTip(uTeam.name, cTeam.name);
}

function handlePostMatchContinue(): void {
  if (!engine) return;
  if (selectState.mode === 'cup' && worldCupManager.state && !engine.p2Controlled) {
    const res = worldCupManager.recordUserMatchResult(engine.score[0], engine.score[1]);
    if (res.wonCup) {
      audio.cupChampion();
    } else {
      audio.confirm();
    }
    screen = 'select';
    worldCupModal.open();
    return;
  }
  const won = engine.score[0] > engine.score[1];
  if (cupProgress && won && cupProgress.round < CUP_FINAL_ROUND) {
    const cur = cupProgress.matches[cupProgress.round];
    cur.scoreA = engine.score[0];
    cur.scoreB = engine.score[1];
    cur.winner = cupProgress.userTeamIdx;
    cupProgress.round += 1;
    audio.confirm();
    screen = 'bracket';
  } else {
    startSession();
  }
}

function update(dt: number): void {
  appTime += dt;
  syncDribbleButtonIndicator();
  if (wifiNoPauseBannerTimer > 0) {
    wifiNoPauseBannerTimer = Math.max(0, wifiNoPauseBannerTimer - dt);
    updateWifiPausePill();
  }
  if (isOnlineOrWifiMatch() && gameMenuOpen && wifiPauseRemainingSec > 0) {
    wifiPauseRemainingSec = Math.max(0, wifiPauseRemainingSec - dt);
    updateWifiPausePill();
    if (wifiPauseRemainingSec <= 0) {
      closeGameMenu();
    }
  }
  if (shopModal.openState || worldCupModal.openState) return;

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

  if (screen === 'bracket' && cupProgress) {
    if (inp.startJustPressed || inp.aJustPressed) {
      launchCurrentCupMatch();
    } else if (inp.bJustPressed) {
      audio.blip();
      screen = 'select';
    }
    return;
  }

  if (screen === 'wifi-guest') {
    // Interpolación suave a 60 FPS en el celular de J2 para movimiento ultra fluido!
    if (guestSnapshot && guestRenderSnap) {
      const target = guestSnapshot;
      const cur = guestRenderSnap;
      const alpha = Math.min(1, dt * 26);

      cur.camX += (target.camX - cur.camX) * alpha;
      cur.camY += (target.camY - cur.camY) * alpha;
      cur.shakeTimer = target.shakeTimer;
      cur.netRippleLeft = target.netRippleLeft;
      cur.netRippleRight = target.netRippleRight;
      cur.half = target.half;
      cur.clockSec = target.clockSec;
      cur.isGoldenGoal = target.isGoldenGoal;
      cur.phase = target.phase;
      cur.score = target.score;
      cur.koCount = target.koCount;
      cur.superCharge = target.superCharge;
      cur.superPowerBonus = target.superPowerBonus;
      cur.superFlashTimer = target.superFlashTimer;
      cur.banner = target.banner;
      cur.cutIn = target.cutIn;
      cur.stormLightning = target.stormLightning;
      cur.fieldTornado = target.fieldTornado;
      cur.meteorCraters = target.meteorCraters;
      cur.impactEffects = target.impactEffects;
      cur.surfaceParticles = target.surfaceParticles;

      const ballDist = Math.hypot(target.ball.x - cur.ball.x, target.ball.y - cur.ball.y);
      if (ballDist > 55) {
        cur.ball = { ...target.ball, trail: [...target.ball.trail] };
      } else {
        cur.ball.x += (target.ball.x - cur.ball.x) * alpha;
        cur.ball.y += (target.ball.y - cur.ball.y) * alpha;
        cur.ball.z += (target.ball.z - cur.ball.z) * alpha;
        cur.ball.vx = target.ball.vx;
        cur.ball.vy = target.ball.vy;
        cur.ball.spin = target.ball.spin;
        cur.ball.superType = target.ball.superType;
        cur.ball.superTimer = target.ball.superTimer;
        cur.ball.superBonusLevel = target.ball.superBonusLevel ?? 0;
        cur.ball.trail = target.ball.trail;
      }

      for (let i = 0; i < target.players.length; i++) {
        const tp = target.players[i];
        let cp = cur.players[i];
        if (!cp || cp.id !== tp.id) {
          cur.players[i] = { ...tp };
          continue;
        }
        const pDist = Math.hypot(tp.x - cp.x, tp.y - cp.y);
        if (pDist > 45) {
          cp.x = tp.x;
          cp.y = tp.y;
          cp.z = tp.z;
        } else {
          cp.x += (tp.x - cp.x) * alpha;
          cp.y += (tp.y - cp.y) * alpha;
          cp.z += (tp.z - cp.z) * alpha;
        }
        cp.facing = tp.facing;
        cp.state = tp.state;
        cp.animTime += dt;
        cp.hasBall = tp.hasBall;
        cp.flashTimer = tp.flashTimer;
        cp.hp = tp.hp;
        cp.maxHp = tp.maxHp;
        cp.koTimer = tp.koTimer;
        cp.frozenTimer = tp.frozenTimer;
        cp.shockTimer = tp.shockTimer;
        cp.keeperMarked = tp.keeperMarked;
        cp.hurricaneReady = tp.hurricaneReady;
        cp.hurricaneCharge = tp.hurricaneCharge;
        if (tp.cosmetics) cp.cosmetics = tp.cosmetics;
      }
    }

    // Si el partido Wi-Fi terminó, abrir automáticamente el menú de Revancha / Cambiar Equipos en J2!
    if (guestSnapshot && guestSnapshot.phase === 'fulltime' && !wifiPostMatchOpened) {
      wifiPostMatchOpened = true;
      audio.whistle();
      const t0 = TEAMS[guestSnapshot.team0Index]?.name ?? 'Equipo 1';
      const t1 = TEAMS[guestSnapshot.team1Index]?.name ?? 'Equipo 2';
      lanLobby.openPostMatch(guestSnapshot.score, t0, t1);
    }

    netSendTimer += dt;
    const hasEdge =
      inp.aJustPressed || inp.bJustPressed || inp.abJustPressed || inp.jumpJustPressed;
    if (hasEdge || netSendTimer >= 0.02) {
      netSendTimer = 0;
      lanClient.sendInput(inp);
    }
    return;
  }

  if (screen === 'match' && engine) {
    // ¡Congelar 100% el partido (saque, cronómetro e IA rival) mientras esté visible el consejo inicial, Guía, Pausa o Tienda!
    if (
      loadingTipOverlay?.classList.contains('open') ||
      helpOverlay?.classList.contains('open') ||
      gameMenuOpen ||
      shopModal.openState
    ) {
      return;
    }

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
      sendHostSnapshot(dt);
      if (!halftimeModal.openState && !shopModal.openState) {
        halftimeModal.open(
          engine.teams[0].name,
          engine.teams[1].name,
          engine.score,
          selectState.division,
          TACTICS[selectState.tacticIdx]?.id ?? 'balanced'
        );
      }
      if (inp.startJustPressed && halftimeModal.openState && !shopModal.openState) {
        halftimeModal.close();
        engine.applyUserLineupChanges();
        engine.startSecondHalf();
        sendHostSnapshot(dt, true);
      }
      return;
    } else if (halftimeModal.openState) {
      halftimeModal.close();
    }

    if (engine.phase === 'fulltime') {
      sendHostSnapshot(dt);
      fulltimeElapsed += dt;
      const won = engine.score[0] > engine.score[1];
      const wonCup = Boolean(
        (cupProgress && won && cupProgress.round === CUP_FINAL_ROUND) ||
          (selectState.mode === 'cup' && worldCupManager.state?.stage === 'final' && won)
      );
      const introDur = wonCup ? 3.2 : won ? 1.5 : 1.1;

      if (!rewardGrantedForMatch) {
        rewardGrantedForMatch = true;
        const isOnlineMatch = lanClient.role === 'host' || lanClient.role === 'guest';
        lastReward = playerProfile.grantMatchRewards(
          engine.score[0],
          engine.koCount[0],
          won,
          wonCup,
          engine.superShotsFired[0],
          isOnlineMatch,
          {
            grabs: engine.grabsPerformed[0],
            slides: engine.slidesPerformed[0],
            cupTeamId: wonCup ? engine.teams[0].id : undefined,
          }
        );
        if (cloudAuth.isLoggedIn()) {
          void cloudAuth.syncProfile(playerProfile.data);
        }
        if (wonCup) {
          audio.cupChampion();
        } else if (won) {
          audio.victory();
        } else {
          audio.whistle();
        }
      }

      // En Wi-Fi 1 vs 1: registrar el ganador en la serie y abrir el menú sincronizado de Revancha / Cambiar Equipos!
      if (engine.p2Controlled) {
        if (fulltimeElapsed >= 1.2 && !wifiPostMatchOpened) {
          wifiPostMatchOpened = true;
          const winnerSide: 0 | 1 = engine.score[0] >= engine.score[1] ? 0 : 1;
          lanClient.reportMatchResult(winnerSide);
          sendHostSnapshot(dt, true);
          lanLobby.openPostMatch(engine.score, engine.teams[0].name, engine.teams[1].name);
        }
        return;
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

    if (engine.p2Controlled) {
      engine.update(dt, inp, remoteP2Input);
      // Limpiar pulsaciones ya consumidas por el motor
      remoteP2Input.aJustPressed = false;
      remoteP2Input.bJustPressed = false;
      remoteP2Input.abJustPressed = false;
      remoteP2Input.jumpJustPressed = false;
      remoteP2Input.cTapJustPressed = false;
      remoteP2Input.cHighJustPressed = false;
      remoteP2Input.startJustPressed = false;

      sendHostSnapshot(dt);
    } else {
      engine.update(dt, inp);
    }
  }
}

const IS_MOBILE = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
const RENDER_SCALE = IS_MOBILE ? 2 : 3; // 852x480 en celular (2.25x más rápido en Honor/Android!) y 1278x720 en PC
if (IS_MOBILE) {
  canvas.width = GAME_CONFIG.CANVAS_W * RENDER_SCALE;
  canvas.height = GAME_CONFIG.CANVAS_H * RENDER_SCALE;
}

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

  if (screen === 'bracket' && cupProgress) {
    drawCupBracketScreen(ctx, cupProgress, appTime);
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
      activeEngine.stormLightning,
      activeEngine.isHypeMode
    );

    drawMeteorCraters(ctx, activeEngine.meteorCraters, camX, camY);
    drawSurfaceParticles(ctx, activeEngine.surfaceParticles, camX, camY);

    // --- INDICADORES VISUALES DE ÓRDENES TÁCTICAS EN CANCHA (aliado seleccionado + ruta punteada al destino) ---
    {
      const nowT = performance.now() / 1000;
      const pulse = 0.68 + Math.sin(nowT * 9) * 0.32;
      for (const p of activeEngine.players) {
        if (p.teamIndex !== 0 || p.isCaptain || p.isKeeper || p.koTimer > 0) continue;
        const px = Math.round(p.x - camX);
        const py = Math.round(p.y - camY);

        if (activeEngine.selectedTacticalAllyId === p.id) {
          ctx.save();
          ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(px, py, 12.5, 5.2, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
          ctx.fill();
          ctx.font = '800 6.5px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#e0f2fe';
          ctx.fillText('📍 TOCA DESTINO', px, py - 39);
          ctx.restore();
        }

        if (
          p.tacticalTimer &&
          p.tacticalTimer > 0 &&
          p.tacticalTargetX !== undefined &&
          p.tacticalTargetY !== undefined
        ) {
          const tx = Math.round(p.tacticalTargetX - camX);
          const ty = Math.round(p.tacticalTargetY - camY);
          ctx.save();
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.78)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.setLineDash([]);

          // Retícula pulsante en el destino
          ctx.strokeStyle = `rgba(74, 222, 128, ${pulse})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(tx, ty, 7.5, 3.4, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#86efac';
          ctx.beginPath();
          ctx.arc(tx, ty, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    type DrawItem = { y: number; draw: () => void };
    const items: DrawItem[] = activeEngine.players.map((p) => {
      const teamBonus = activeEngine.superPowerBonus[p.teamIndex] ?? 0;
      const showAura = teamBonus > 0 && (p.isCaptain || p.hasBall) && !p.isKeeper;
      const isP2Cap = activeEngine.p2Controlled && p.teamIndex === 1 && p.isCaptain;
      const aimState = p.isCaptain && p.hasBall ? activeEngine.shotAimState[p.teamIndex] : null;
      const passAimState = p.isCaptain && p.hasBall ? activeEngine.passAimState[p.teamIndex] : null;
      const slideAimState = p.isCaptain && !p.hasBall ? activeEngine.slideChargeState[p.teamIndex] : null;
      const grabAimState = p.isCaptain && !p.hasBall ? activeEngine.grabChargeState[p.teamIndex] : null;
      const aimArrow =
        aimState && aimState.active
          ? {
              dx: aimState.dx,
              dy: aimState.dy,
              superReady: activeEngine.superCharge[p.teamIndex] >= 100,
              chargePulse: aimState.chargeTime,
              mode: 'shot' as const,
            }
          : passAimState && passAimState.active
            ? {
                dx: passAimState.dx,
                dy: passAimState.dy,
                superReady: passAimState.holdTime >= 0.3,
                chargePulse: passAimState.holdTime,
                mode: 'pass' as const,
              }
            : slideAimState && slideAimState.active && slideAimState.chargeTime > 0.08
              ? {
                  dx: slideAimState.dx,
                  dy: slideAimState.dy,
                  superReady: slideAimState.chargeTime >= 0.93,
                  chargePulse: slideAimState.chargeTime,
                  mode: 'slide' as const,
                }
              : grabAimState && grabAimState.active && grabAimState.chargeTime > 0.08
                ? {
                    dx: grabAimState.dx,
                    dy: grabAimState.dy,
                    superReady: grabAimState.chargeTime >= 0.93,
                    chargePulse: grabAimState.chargeTime,
                    mode: 'grab' as const,
                  }
                : undefined;
      return {
        y: p.y,
        draw: () =>
          drawLayeredPlayer(
            ctx,
            isP2Cap || showAura || aimArrow
              ? {
                  ...p,
                  ...(isP2Cap ? { isP2Captain: true } : {}),
                  ...(showAura ? { overdriveLevel: teamBonus } : {}),
                  ...(aimArrow ? { aimArrow } : {}),
                }
              : p,
            camX,
            camY
          ),
      };
    });
    items.push({
      y: activeEngine.ball.y + 0.5,
      draw: () => drawBall(ctx, activeEngine.ball, camX, camY),
    });
    for (const tor of activeEngine.fieldTornados) {
      items.push({
        y: tor.y + 1,
        draw: () => drawFieldTornado(ctx, tor, camX, camY),
      });
    }
    items.sort((a, b) => a.y - b.y);
    for (const item of items) item.draw();

    drawImpactEffects(ctx, activeEngine.impactEffects, camX, camY);

    if (activeEngine.pitch.id === 'storm') {
      drawStormWeather(ctx, activeEngine.activePuddles, activeEngine.stormLightning, camX, camY);
    }
    if (activeEngine.pitch.id === 'sand' && activeEngine.sandstorm.intensity > 0.02) {
      drawSandstormOverlay(
        ctx,
        GAME_CONFIG.CANVAS_W,
        GAME_CONFIG.VIEW_H,
        activeEngine.sandstorm.dirX,
        activeEngine.sandstorm.intensity,
        appTime
      );
    }
    if (activeEngine.ball.superType === 'disco') {
      drawDiscoStageLights(ctx, GAME_CONFIG.CANVAS_W, GAME_CONFIG.VIEW_H, appTime);
    }

    if (!IS_MOBILE) {
      drawStadiumFloodlights(
        ctx,
        GAME_CONFIG.CANVAS_W,
        GAME_CONFIG.VIEW_H,
        activeEngine.pitch.id === 'storm'
      );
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

  if (screen === 'wifi-guest') {
    if (!guestRenderSnap) {
      ctx.fillStyle = '#06090d';
      ctx.fillRect(0, 0, GAME_CONFIG.CANVAS_W, GAME_CONFIG.CANVAS_H);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('📡 SINCRONIZANDO PARTIDO WI-FI...', GAME_CONFIG.CANVAS_W / 2, GAME_CONFIG.CANVAS_H / 2);
      ctx.textAlign = 'left';
    } else {
      const snap = guestRenderSnap;
      const pitchDef = PITCHES[snap.pitchIndex] ?? PITCHES[0];
      const team0 = TEAMS[snap.team0Index] ?? TEAMS[0];
      const team1 = TEAMS[snap.team1Index] ?? TEAMS[1];
      const shakeX = snap.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 5) : 0;
      const shakeY = snap.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
      const camX = snap.camX + shakeX;
      const camY = snap.camY + shakeY;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, GAME_CONFIG.CANVAS_W, GAME_CONFIG.VIEW_H);
      ctx.clip();

      drawPitch(
        ctx,
        camX,
        camY,
        snap.netRippleLeft,
        snap.netRippleRight,
        pitchDef,
        guestStaticPitch.activeRocks,
        guestStaticPitch.activeSandPits,
        guestStaticPitch.activePuddles,
        snap.stormLightning
      );
      drawMeteorCraters(ctx, snap.meteorCraters, camX, camY);
      drawSurfaceParticles(ctx, snap.surfaceParticles, camX, camY);

      type DrawItem = { y: number; draw: () => void };
      const items: DrawItem[] = snap.players.map((p, idx) => {
        const team = p.teamIndex === 0 ? team0 : team1;
        const cosmetics =
          p.cosmetics ??
          guestCosmeticsById.get(p.id) ??
          buildPlayerCosmetics(team, idx % 6, p.isKeeper, p.isCaptain, 'male');
        const teamBonus = snap.superPowerBonus?.[p.teamIndex] ?? 0;
        const showAura = teamBonus > 0 && (p.isCaptain || p.hasBall) && !p.isKeeper;
        return {
          y: p.y,
          draw: () =>
            drawLayeredPlayer(
              ctx,
              {
                ...p,
                cosmetics,
                isP2Captain: p.teamIndex === 1 && p.isCaptain,
                overdriveLevel: showAura ? teamBonus : 0,
              },
              camX,
              camY
            ),
        };
      });
      items.push({
        y: snap.ball.y + 0.5,
        draw: () => drawBall(ctx, snap.ball, camX, camY),
      });
      if (snap.fieldTornado) {
        const tor = snap.fieldTornado;
        items.push({
          y: tor.y + 1,
          draw: () => drawFieldTornado(ctx, tor, camX, camY),
        });
      }
      items.sort((a, b) => a.y - b.y);
      for (const item of items) item.draw();

      drawImpactEffects(ctx, snap.impactEffects, camX, camY);
      if (pitchDef.id === 'storm') {
        drawStormWeather(ctx, guestStaticPitch.activePuddles, snap.stormLightning, camX, camY);
      }
      if (snap.ball.superType === 'disco') {
        drawDiscoStageLights(ctx, GAME_CONFIG.CANVAS_W, GAME_CONFIG.VIEW_H, appTime);
      }
      if (!IS_MOBILE) {
        drawStadiumFloodlights(ctx, GAME_CONFIG.CANVAS_W, GAME_CONFIG.VIEW_H, pitchDef.id === 'storm');
      }
      ctx.restore();

      // HUD sincronizado usando la misma función drawHud (incluyendo métodos requeridos!)
      const p1Cap =
        snap.players.find((p) => p.teamIndex === 0 && p.isCaptain) ?? snap.players[0];
      drawHud(ctx, {
        teams: [team0, team1],
        p2Controlled: true,
        phase: snap.phase,
        score: snap.score,
        koCount: snap.koCount ?? [0, 0],
        half: snap.half,
        clockSec: snap.clockSec,
        isGoldenGoal: snap.isGoldenGoal,
        superCharge: snap.superCharge,
        superPowerBonus: snap.superPowerBonus ?? [0, 0],
        superFlashTimer: snap.superFlashTimer,
        players: snap.players,
        ball: snap.ball,
        banner: snap.banner ? { ...snap.banner, timer: 1 } : null,
        cutIn: snap.cutIn,
        getUserCaptain: () => p1Cap,
        isInAttackingHalf: (pl: { teamIndex: 0 | 1; x: number }) => {
          const midX = GAME_CONFIG.WORLD_W / 2;
          const atkDir = snap.half === 1 ? (pl.teamIndex === 0 ? 1 : -1) : pl.teamIndex === 0 ? -1 : 1;
          return atkDir === 1 ? pl.x >= midX : pl.x <= midX;
        },
      } as unknown as GameEngine);
    }
  }

  ctx.restore();
}

const touchControlsEl = document.getElementById('touch-controls');

function syncTouchVisibility(): void {
  if (!touchControlsEl) return;
  const inMatch = screen === 'match' || screen === 'wifi-guest';
  touchControlsEl.classList.toggle('menu-hidden', !inMatch || touchManuallyHidden);
  document.body.classList.toggle('in-match', inMatch);
}

let lastTs = performance.now();
let rafId = 0;
function loop(now: number): void {
  rafId = requestAnimationFrame(loop);
  const dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
  lastTs = now;
  try {
    syncTouchVisibility();
    update(dt);
    render();
  } catch (err) {
    // Blindaje anti-pantalla negra: si ocurre un error puntual en un cuadro, recuperamos el contexto sin congelar el juego!
    console.error('[SuperKOSoccer frame error]', err);
    try {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    } catch {
      // ignore
    }
  }
}

rafId = requestAnimationFrame(loop);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cancelAnimationFrame(rafId);
  });
}
