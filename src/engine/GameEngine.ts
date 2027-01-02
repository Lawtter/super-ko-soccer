import {
  GAME_CONFIG,
  getDifficultyById,
  TACTICS,
  type DifficultyDef,
  type DifficultyId,
  type TacticId,
} from '../config/gameConfig';
import {
  buildPlayerCosmetics,
  SUPER_SHOT_NAMES,
  type GenderDivision,
  type PlayerCosmetics,
  type SuperShotType,
  type TeamDef,
} from '../data/teams';
import {
  getPitchById,
  type PitchDef,
  type PitchId,
  type PitchRock,
  type RainPuddle,
  type SandPit,
} from '../data/pitches';
import type {
  BallRenderState,
  ImpactEffect,
  LightningRenderState,
  MeteorCrater,
  SurfaceParticle,
} from '../sprites/PitchRenderer';
import type { NetMatchSnapshot } from '../net/LanClient';
import { playerProfile } from '../state/PlayerProfile';
import type { RecruitTraitId } from '../data/recruitPlayers';
import type { RenderablePlayer } from '../sprites/LayeredPlayer';
import { audio } from '../audio/RetroAudio';
import type { InputSnapshot } from './InputManager';
import { getShoutForShot, type SuperCutInState } from '../ui/SuperCutIn';

export type MatchPhase =
  | 'kickoff'
  | 'playing'
  | 'goal'
  | 'halftime'
  | 'fulltime'
  | 'paused';

export type PlayerRole = 'gk' | 'def' | 'mid' | 'captain';

export interface PlayerEntity extends RenderablePlayer {
  id: number;
  teamIndex: 0 | 1; // 0 = usuario (ataca derecha), 1 = CPU (ataca izquierda)
  slotIndex: number; // 0=GK, 1=DF1, 2=DF2, 3=MF1, 4=MF2, 5=CAP
  role: PlayerRole;
  recruitId?: string;
  recruitTrait?: RecruitTraitId;
  recruitSuperShot?: SuperShotType;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  vz: number;
  hp: number;
  maxHp: number;
  speed: number;
  power: number;
  stateTimer: number;
  koTimer: number;
  stealCooldown: number;
  stepDist: number;
  stepsRun: number;
  superReady: boolean;
  aiThinkTimer: number;
  orderTimer: number;
  orderType: 'none' | 'press' | 'pass' | 'shoot';
  tackleConnected: boolean;
  grabTargetId: number | null;
  thrownByTeam: 0 | 1 | null;
  extraStunOnLand: number;
  wallSlammed: boolean;
  frozenTimer: number;
  shockTimer: number;
  rubikStunTimer: number;
  rockCooldown: number;
  hurricaneUsedInJump: boolean;
  hurricaneBoostAwarded: boolean;
  hurricaneCharge: number; // 0..3 (3 planchas/agarres o combo Barrida+Agarre -> carga la Batidora!)
  hurricaneReady: boolean;
  callPassTimer: number; // > 0 cuando pide el pase con C (muestra globito hablando "¡PÁSALA!")
  lastCombatMove: 'none' | 'slide' | 'shoulder' | 'hurricane' | 'dive';
  comboTimer: number;
  cactusThornsPending: boolean;
  heartCharmedPending: boolean;
  beerDizzyPending: boolean;
  beesStungPending: boolean;
  tornadoCooldown: number;
  /** Orden táctica táctil (tocar aliado -> tocar destino en la cancha) */
  tacticalTargetX?: number;
  tacticalTargetY?: number;
  tacticalTimer?: number;
  /** Invisibilidad/invulnerabilidad breve al driblar con A */
  invulnTimer: number;
  dribbleDashTimer: number;
  /** Nivel de carga del agarre actual (0..1) para mayor alcance en área y distancia */
  grabChargePower: number;
  /** Nivel de carga de la barrida actual (0..1) para mayor alcance en distancia y área */
  slideChargePower: number;
  /** Emote rápido flotando sobre el capitán */
  emoteText?: string;
  emoteTimer?: number;
  cosmetics: PlayerCosmetics;
}

export interface FieldTornado {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export interface BallEntity extends BallRenderState {
  vx: number;
  vy: number;
  vz: number;
  ownerId: number | null;
  lastTouchTeam: 0 | 1;
  superTimer: number;
  superHitsRemaining: number;
  superBaseDirX: number;
  superBaseDirY: number;
  meteorTargetX?: number;
  meteorTargetY?: number;
  meteorMaxZ?: number;
  meteorDiveStarted?: boolean;
  pickupCooldown: number;
}

export interface MatchBanner {
  text: string;
  subtext: string;
  timer: number;
  color: string;
}

export class GameEngine {
  public teams: [TeamDef, TeamDef];
  public pitch: PitchDef;
  public activeRocks: PitchRock[] = [];
  public activeSandPits: SandPit[] = [];
  public activePuddles: RainPuddle[] = [];
  public stormLightning: LightningRenderState | null = null;
  public surfaceParticles: SurfaceParticle[] = [];
  public impactEffects: ImpactEffect[] = [];
  public meteorCraters: MeteorCrater[] = [];
  private hitStopTimer = 0;
  private dribbleHoldTime: [number, number] = [0, 0];
  public p2Controlled = false;
  private lightningCooldown = 8;
  public fieldTornado: FieldTornado | null = null;
  public fieldTornados: FieldTornado[] = [];
  private tornadoSpawnTimer = 18;
  private lastTornadoDir: { dx: number; dy: number } | null = null;
  private lastSandstormDir: { x: number; y: number } | null = null;
  public difficulty: DifficultyDef;
  public division: GenderDivision;
  public teamDivisions: [GenderDivision, GenderDivision];
  /** Equipo que juega de LOCAL (0 = J1, 1 = J2/CPU): tiene la ventaja del uniforme en caso de choque de colores! */
  public homeTeamIndex: 0 | 1 = 0;
  public tacticId: TacticId = 'balanced';
  public players: PlayerEntity[] = [];
  public ball: BallEntity;

  public phase: MatchPhase = 'kickoff';
  public half: 1 | 2 = 1;
  public clockSec: number = GAME_CONFIG.HALF_DURATION_SEC;
  public score: [number, number] = [0, 0];
  /** Barra de carga de Súper Tiro (0..100) — se llena con jugadas del capitán Y compañeros */
  public superCharge: [number, number] = [0, 0];
  /** Cargas acumulables de Batidora (0..3 MAX) — cada Batidora conectada a un rival suma +1 punto al próximo Súper Tiro! */
  public superPowerBonus: [number, number] = [0, 0];
  public superFlashTimer: [number, number] = [0, 0];
  public koCount: [number, number] = [0, 0];

  public camX = 0;
  public camY = 0;
  public shakeTimer = 0;
  public netRippleLeft = 0;
  public netRippleRight = 0;
  public phaseTimer = 1.2;
  public banner: MatchBanner | null = null;
  public cutIn: SuperCutInState | null = null;
  public lastScorerTeam: 0 | 1 = 0;
  public isGoldenGoal = false;
  /** Permite empates al finalizar el 2do tiempo (Fase de Grupos de la Copa Mundial) */
  public allowDraw = false;

  private kickoffTeam: 0 | 1 = 0;
  private keeperCutInTriggered = false;
  // Contador de cuántas veces cada arquero ha tapado el Tiro Meteorito desde el último gol (la 2da vez lo levanta y entra!)
  private keeperMeteorSaves: [number, number] = [0, 0];
  // Regeneración pasiva del arquero si no le meten gol ni Súper Tiro (recupera 1 raya cada 18s!)
  private keeperRegenTimer: [number, number] = [0, 0];
  private lastCountdownSec = 11;

  /** Aliado seleccionado con 1er toque en cancha esperando el 2do toque de destino táctico */
  public selectedTacticalAllyId: number | null = null;

  /** Tormenta de arena periódica en la cancha de arena: empuja jugadores y mueve mucho más rápido el balón suelto */
  public sandstorm: {
    active: boolean;
    timer: number;
    cooldown: number;
    dirX: number;
    dirY: number;
    intensity: number;
  } = {
      active: false,
      timer: 0,
      cooldown: 12,
      dirX: 1,
      dirY: 0,
      intensity: 0,
    };

  /** Carga del agarre sosteniendo B sin balón + dirección 360° (por equipo 0 / 1) */
  public grabChargeState: [
    { active: boolean; chargeTime: number; dx: number; dy: number },
    { active: boolean; chargeTime: number; dx: number; dy: number },
  ] = [
      { active: false, chargeTime: 0, dx: 1, dy: 0 },
      { active: false, chargeTime: 0, dx: -1, dy: 0 },
    ];

  /** Carga de la barrida sosteniendo A sin balón + dirección 360° (por equipo 0 / 1) */
  public slideChargeState: [
    { active: boolean; chargeTime: number; dx: number; dy: number },
    { active: boolean; chargeTime: number; dx: number; dy: number },
  ] = [
      { active: false, chargeTime: 0, dx: 1, dy: 0 },
      { active: false, chargeTime: 0, dx: -1, dy: 0 },
    ];

  /** Recarga de 15s del Driblado con A sostenido (se reduce -5s al pasar a un aliado y recibirla de vuelta!) */
  public dribbleDashCooldown: [number, number] = [0, 0];
  private dribbleDashPassedToAlly: [boolean, boolean] = [false, false];
  /** Recarga de 4.5s del salto corto con balón controlado para esquivar golpes sin frenar la corrida */
  public ballJumpCooldown: [number, number] = [0, 0];

  /** Modo Hype en los últimos 30 segundos del 2do tiempo (Súper Tiro +30% más rápido!) */
  public isHypeMode = false;
  private hypeBannerShown = false;
  /** Cámara lenta breve (0.65s) al anotar un golazo con Súper Tiro */
  public goalSlowMoTimer = 0;
  /** Modo Entrenamiento Libre (sin reloj, tu capitán + 1 aliado + 2 dummies rivales + arquero rival) */
  public practiceMode = false;
  /** Si es false = Dummies quietos para ensayar combos; si es true = Dummies en defensa suave para ensayar esquives */
  public practiceDummiesActive = false;
  /** Estadísticas del partido para la tarjeta final / MVP y Logros */
  public superShotsFired: [number, number] = [0, 0];
  public grabsPerformed: [number, number] = [0, 0];
  public slidesPerformed: [number, number] = [0, 0];
  /** En Online el jugador usa su Club Propio (3/3/3 -> 5/5/5 según fichajes en Tienda) */
  public isOnlineClubMatch = false;
  /** Si es true (Semifinal y Gran Final del Mundial), los Súper Tiros de la CPU tienen +1 punto oculto (4 puntos totales) */
  public cpuFortifiedSuper = false;
  /** Bloqueo breve para que el jugador que acaba de pasar/patear no golpee ni atrape 2 veces seguidas su propio balón */
  private lastReleasedByPlayerId: number | null = null;
  private lastReleasedLockTimer = 0;

  /** Estado de apuntado manual + carga de Súper Tiro manteniendo B sostenido (por equipo 0 / 1) */
  public shotAimState: [
    { active: boolean; dx: number; dy: number; chargeTime: number },
    { active: boolean; dx: number; dy: number; chargeTime: number },
  ] = [
      { active: false, dx: 1, dy: 0, chargeTime: 0 },
      { active: false, dx: -1, dy: 0, chargeTime: 0 },
    ];

  /** Estado de apuntado manual del PASE arrastrando en C (por equipo 0 / 1) */
  public passAimState: [
    { active: boolean; dx: number; dy: number; holdTime: number },
    { active: boolean; dx: number; dy: number; holdTime: number },
  ] = [
      { active: false, dx: 1, dy: 0, holdTime: 0 },
      { active: false, dx: -1, dy: 0, holdTime: 0 },
    ];

  constructor(
    userTeam: TeamDef,
    cpuTeam: TeamDef,
    tactic: TacticId,
    pitchId: PitchId = 'grass',
    difficultyId: DifficultyId = 'normal',
    division: GenderDivision = 'male',
    team1Division?: GenderDivision,
    homeTeamIndex: 0 | 1 = 0
  ) {
    this.teams = [userTeam, cpuTeam];
    this.pitch = getPitchById(pitchId);
    this.activeRocks = this.generateRandomRocks();
    this.activeSandPits = this.generateRandomSandPits();
    this.activePuddles = this.generateRandomPuddles();
    this.lightningCooldown = 7 + Math.random() * 4;
    this.tornadoSpawnTimer = 16 + Math.random() * 10;
    this.difficulty = getDifficultyById(difficultyId);
    this.division = division;
    this.teamDivisions = [division, team1Division ?? division];
    this.homeTeamIndex = homeTeamIndex;
    this.tacticId = tactic;
    this.ball = this.createBall();
    this.spawnTeams();
    this.resetPositions(0);
    const tag0 = this.teamDivisions[0] === 'female' ? ' ♀' : '';
    const tag1 = this.teamDivisions[1] === 'female' ? ' ♀' : '';
    this.showBanner(
      '1er TIEMPO',
      `${userTeam.name}${tag0} vs ${cpuTeam.name}${tag1} · ${this.pitch.name}`,
      1.5,
      '#fde047'
    );
    audio.whistle();
  }

  /** Genera ubicaciones aleatorias para las piedras en cada partido de Tierra y Piedras */
  private generateRandomRocks(): PitchRock[] {
    if (this.pitch.id !== 'rocks') return [];
    const rocks: PitchRock[] = [];
    const midX = GAME_CONFIG.WORLD_W / 2;
    const midY = GAME_CONFIG.WORLD_H / 2;
    const count = 6;
    let attempts = 0;
    while (rocks.length < count && attempts < 120) {
      attempts++;
      const x = GAME_CONFIG.FIELD_LEFT + 95 + Math.random() * (GAME_CONFIG.FIELD_RIGHT - GAME_CONFIG.FIELD_LEFT - 190);
      const y = GAME_CONFIG.FIELD_TOP + 22 + Math.random() * (GAME_CONFIG.FIELD_BOTTOM - GAME_CONFIG.FIELD_TOP - 44);
      // Evitar el punto exacto del saque inicial
      if (Math.hypot(x - midX, y - midY) < 48) continue;
      // Mantener separación limpia entre piedras
      if (rocks.some((r) => Math.hypot(r.x - x, r.y - y) < 58)) continue;
      rocks.push({ x: Math.round(x), y: Math.round(y), r: 6 + Math.round(Math.random() * 2) });
    }
    return rocks;
  }

  /** Genera baches grandes de arena profunda que cubren ~70% de la cancha (igual que los charcos en Tormenta!) */
  private generateRandomSandPits(): SandPit[] {
    if (this.pitch.id !== 'sand') return [];
    const pits: SandPit[] = [];
    const cols = 4;
    const rows = 3;
    const fieldW = GAME_CONFIG.FIELD_RIGHT - GAME_CONFIG.FIELD_LEFT;
    const fieldH = GAME_CONFIG.FIELD_BOTTOM - GAME_CONFIG.FIELD_TOP;
    // Dejamos 1 celda al azar más firme para variar las zonas de tierra firme (~30%) cada partido
    const skipCell = Math.floor(Math.random() * (cols * rows));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r * cols + c === skipCell) continue;
        const baseX = GAME_CONFIG.FIELD_LEFT + ((c + 0.5) / cols) * fieldW;
        const baseY = GAME_CONFIG.FIELD_TOP + ((r + 0.5) / rows) * fieldH;
        const jitterX = (Math.random() - 0.5) * 44;
        const jitterY = (Math.random() - 0.5) * 26;
        const x = clamp(Math.round(baseX + jitterX), GAME_CONFIG.FIELD_LEFT + 34, GAME_CONFIG.FIELD_RIGHT - 34);
        const y = clamp(Math.round(baseY + jitterY), GAME_CONFIG.FIELD_TOP + 22, GAME_CONFIG.FIELD_BOTTOM - 22);
        const radius = 56 + Math.round(Math.random() * 18); // r ~56..74 -> cubre ~70% de la cancha!
        pits.push({ x, y, r: radius });
      }
    }
    return pits;
  }

  private getSandPitAt(x: number, y: number): SandPit | null {
    for (const pit of this.activeSandPits) {
      const dx = x - pit.x;
      const dy = (y - pit.y) / 0.68;
      if (Math.hypot(dx, dy) < pit.r) return pit;
    }
    return null;
  }

  /** Genera charcos grandes interconectados que cubren ~70% de la cancha en Tormenta Eléctrica */
  private generateRandomPuddles(): RainPuddle[] {
    if (this.pitch.id !== 'storm') return [];
    const puddles: RainPuddle[] = [];
    // Distribuimos 11 charcos grandes en una cuadrícula orgánica para cubrir ~70% del campo
    // dejando ~30% de "islas secas" donde los jugadores pueden correr a refugiarse!
    const cols = 4;
    const rows = 3;
    const fieldW = GAME_CONFIG.FIELD_RIGHT - GAME_CONFIG.FIELD_LEFT;
    const fieldH = GAME_CONFIG.FIELD_BOTTOM - GAME_CONFIG.FIELD_TOP;
    // Dejamos 1 celda al azar más seca para variar dónde quedan las islas secas cada partido
    const skipCell = Math.floor(Math.random() * (cols * rows));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r * cols + c === skipCell) continue;
        const baseX = GAME_CONFIG.FIELD_LEFT + ((c + 0.5) / cols) * fieldW;
        const baseY = GAME_CONFIG.FIELD_TOP + ((r + 0.5) / rows) * fieldH;
        const jitterX = (Math.random() - 0.5) * 44;
        const jitterY = (Math.random() - 0.5) * 26;
        const x = clamp(Math.round(baseX + jitterX), GAME_CONFIG.FIELD_LEFT + 34, GAME_CONFIG.FIELD_RIGHT - 34);
        const y = clamp(Math.round(baseY + jitterY), GAME_CONFIG.FIELD_TOP + 22, GAME_CONFIG.FIELD_BOTTOM - 22);
        const radius = 56 + Math.round(Math.random() * 18); // r ~56..74 -> cubre ~70% de la cancha!
        puddles.push({ x, y, r: radius });
      }
    }
    return puddles;
  }

  private isOnWetPuddle(x: number, y: number): boolean {
    for (const puddle of this.activePuddles) {
      const dx = x - puddle.x;
      const dy = (y - puddle.y) / 0.66;
      if (Math.hypot(dx, dy) <= puddle.r + 3) {
        return true;
      }
    }
    return false;
  }

  private createBall(): BallEntity {
    return {
      x: GAME_CONFIG.WORLD_W / 2,
      y: GAME_CONFIG.WORLD_H / 2,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      ownerId: null,
      lastTouchTeam: 0,
      superType: null,
      superTimer: 0,
      superBonusLevel: 0,
      superHitsRemaining: 0,
      superBaseDirX: 1,
      superBaseDirY: 0,
      pickupCooldown: 0,
      trail: [],
    };
  }

  private spawnTeams(): void {
    this.players = [];
    let id = 1;

    // Posiciones base relativas al campo (para equipo 0 que ataca derecha)
    const formation: Array<{ role: PlayerRole; x: number; y: number; isCaptain: boolean }> = [
      { role: 'gk', x: 76, y: 130, isCaptain: false },
      { role: 'def', x: 195, y: 82, isCaptain: false },
      { role: 'def', x: 195, y: 178, isCaptain: false },
      { role: 'mid', x: 310, y: 74, isCaptain: false },
      { role: 'mid', x: 310, y: 186, isCaptain: false },
      { role: 'captain', x: 356, y: 130, isCaptain: true },
    ];

    ([0, 1] as const).forEach((teamIndex) => {
      const team = this.teams[teamIndex];
      const teamDivForStats = this.teamDivisions[teamIndex];
      const effectiveStats =
        teamIndex === 0 && this.isOnlineClubMatch
          ? playerProfile.getOnlineClubStats(teamDivForStats)
          : team.stats;
      const diffBoost = teamIndex === 1 ? this.difficulty.speedScale : 1.0;
      const baseSpeed = (52 + effectiveStats.speed * 5) * this.pitch.speedScale * diffBoost;
      const basePower = (148 + effectiveStats.power * 12) * (teamIndex === 1 ? 0.92 + 0.08 * diffBoost : 1);
      const baseHp = 84 + effectiveStats.toughness * 8;

      formation.forEach((slot, idx) => {
        const isKeeper = slot.role === 'gk';
        const hx = teamIndex === 0 ? slot.x : GAME_CONFIG.WORLD_W - slot.x;
        const hy = slot.y;
        const teamDiv = this.teamDivisions[teamIndex];
        const recruit = teamIndex === 0 ? playerProfile.getRecruitAtSlot(teamDiv, idx) : undefined;
        const baseCosmetics = buildPlayerCosmetics(team, idx, isKeeper, slot.isCaptain, teamDiv);
        const cosmetics = recruit
          ? playerProfile.applyRecruitCosmetics(baseCosmetics, recruit, isKeeper)
          : teamIndex === 0 && slot.isCaptain
            ? { ...playerProfile.applyToCaptainCosmetics(baseCosmetics), gender: teamDiv }
            : teamIndex === 0
              ? playerProfile.applyToTeammateCosmetics(baseCosmetics, isKeeper)
              : baseCosmetics;

        let pMaxHp = isKeeper ? 90 : baseHp;
        let pSpeed = slot.isCaptain ? baseSpeed + 8 : isKeeper ? baseSpeed + 10 : baseSpeed;
        let pPower = slot.isCaptain ? basePower + 16 : basePower;
        if (recruit) {
          if (recruit.trait === 'speed') pSpeed = Math.round(pSpeed * 1.18);
          else if (recruit.trait === 'power') pPower = Math.round(pPower * 1.22);
          else if (recruit.trait === 'tank') pMaxHp += 28;
          else if (recruit.trait === 'keeper') {
            pMaxHp += 28;
            pSpeed = Math.round(pSpeed * 1.12);
          } else if (recruit.trait === 'brawler') {
            pMaxHp += 15;
          } else if (recruit.trait === 'dribbler') {
            pSpeed = Math.round(pSpeed * 1.14);
            pPower = Math.round(pPower * 1.1);
          } else if (recruit.trait === 'medic') {
            pMaxHp += 18;
          } else if (recruit.trait === 'slide') {
            pSpeed = Math.round(pSpeed * 1.1);
          } else if (recruit.trait === 'sniper') {
            pPower = Math.round(pPower * 1.16);
            pSpeed = Math.round(pSpeed * 1.1);
            pMaxHp += 14;
          }
        }

        const p: PlayerEntity = {
          id: id++,
          teamIndex,
          slotIndex: idx,
          role: slot.role,
          recruitId: recruit?.id,
          recruitTrait: recruit?.trait,
          recruitSuperShot: recruit?.superShot,
          homeX: hx,
          homeY: hy,
          x: hx,
          y: hy,
          z: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          facing: teamIndex === 0 ? 1 : -1,
          state: 'idle',
          animTime: Math.random() * 5,
          runPhase: Math.random() * 8,
          moveSpeed: 0,
          isCaptain: slot.isCaptain,
          isUserTeam: teamIndex === 0,
          isKeeper,
          hasBall: false,
          flashTimer: 0,
          hp: pMaxHp,
          maxHp: pMaxHp,
          speed: pSpeed,
          power: pPower,
          stateTimer: 0,
          koTimer: 0,
          koMaxDuration: GAME_CONFIG.KO_DURATION,
          stealCooldown: 0,
          stepDist: 0,
          stepsRun: 0,
          superReady: false,
          aiThinkTimer: 0.1 + Math.random() * 0.2,
          orderTimer: 0,
          orderType: 'none',
          tackleConnected: false,
          grabTargetId: null,
          thrownByTeam: null,
          extraStunOnLand: 0,
          wallSlammed: false,
          frozenTimer: 0,
          shockTimer: 0,
          rubikStunTimer: 0,
          rockCooldown: 0,
          hurricaneUsedInJump: false,
          hurricaneBoostAwarded: false,
          hurricaneCharge: 0,
          hurricaneReady: false,
          callPassTimer: 0,
          lastCombatMove: 'none',
          comboTimer: 0,
          cactusThornsPending: false,
          heartCharmedPending: false,
          beerDizzyPending: false,
          beesStungPending: false,
          tornadoCooldown: 0,
          invulnTimer: 0,
          dribbleDashTimer: 0,
          grabChargePower: 0,
          slideChargePower: 0,
          cosmetics,
        };
        this.players.push(p);
      });
    });

    // --- ANTI-CHOQUE DE UNIFORMES CON VENTAJA DEL LOCAL ---
    // Si el uniforme del visitante es parecido al del local, el visitante usa automáticamente un uniforme alterno TODO CLARO o TODO OSCURO!
    const awayIdx: 0 | 1 = this.homeTeamIndex === 0 ? 1 : 0;
    const homeField = this.players.find((pl) => pl.teamIndex === this.homeTeamIndex && !pl.isKeeper);
    const awayField = this.players.find((pl) => pl.teamIndex === awayIdx && !pl.isKeeper);
    if (homeField && awayField) {
      const parseHex = (h: string) => {
        const c = h.replace('#', '').padEnd(6, '0');
        const n = parseInt(c, 16);
        return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
      };
      const hc = parseHex(homeField.cosmetics.jerseyPrimary);
      const ac = parseHex(awayField.cosmetics.jerseyPrimary);
      const dist = Math.hypot(hc.r - ac.r, hc.g - ac.g, hc.b - ac.b);
      if (dist < 120) {
        const homeLum = hc.r * 0.299 + hc.g * 0.587 + hc.b * 0.114;
        const altJersey = homeLum > 140 ? '#111827' : '#f8fafc';
        const altShorts = homeLum > 140 ? '#1f2937' : '#e2e8f0';
        for (const pl of this.players) {
          if (pl.teamIndex === awayIdx && !pl.isKeeper) {
            pl.cosmetics = {
              ...pl.cosmetics,
              jerseyPrimary: altJersey,
              shortsColor: altShorts,
            };
          }
        }
      }
    }
  }

  /**
   * 1er toque sobre un jugador aliado -> lo selecciona.
   * 2do toque en cualquier parte de la cancha -> le ordena correr hacia ese punto táctico!
   */
  public handlePitchTap(worldX: number, worldY: number): boolean {
    if (this.phase !== 'playing') return false;

    const allies = this.players.filter(
      (p) => p.teamIndex === 0 && !p.isCaptain && !p.isKeeper && p.koTimer <= 0
    );

    // Buscar si tocó directamente a un compañero aliado (radio cómodo táctil de 26px)
    let tappedAlly: PlayerEntity | null = null;
    let bestDist = 26;
    for (const a of allies) {
      const d = Math.hypot(a.x - worldX, a.y - 10 - worldY);
      if (d < bestDist) {
        bestDist = d;
        tappedAlly = a;
      }
    }

    if (tappedAlly) {
      if (this.selectedTacticalAllyId === tappedAlly.id) {
        // Volver a tocar al mismo aliado deselecciona
        this.selectedTacticalAllyId = null;
      } else {
        this.selectedTacticalAllyId = tappedAlly.id;
      }
      audio.blip();
      return true;
    }

    // 2do toque en el campo: enviar al aliado seleccionado hacia ese punto exacto!
    if (this.selectedTacticalAllyId) {
      const selected = allies.find((a) => a.id === this.selectedTacticalAllyId);
      if (selected) {
        const tx = clamp(worldX, GAME_CONFIG.FIELD_LEFT + 14, GAME_CONFIG.FIELD_RIGHT - 14);
        const ty = clamp(worldY, GAME_CONFIG.FIELD_TOP + 12, GAME_CONFIG.FIELD_BOTTOM - 12);
        selected.tacticalTargetX = tx;
        selected.tacticalTargetY = ty;
        selected.tacticalTimer = 7.0;
        this.selectedTacticalAllyId = null;
        audio.confirm();
        return true;
      }
      this.selectedTacticalAllyId = null;
    }

    return false;
  }

  public getUserCaptain(): PlayerEntity {
    return this.players.find((p) => p.teamIndex === 0 && p.isCaptain)!;
  }

  /** Dirección de ataque (+1 derecha, -1 izquierda): cambia de lado en el 2do tiempo! */
  public getAttackDir(teamIndex: 0 | 1): 1 | -1 {
    if (this.half === 1) return teamIndex === 0 ? 1 : -1;
    return teamIndex === 0 ? -1 : 1;
  }

  /** Lado de la cancha donde defiende este equipo ('left' o 'right') */
  public getTeamSide(teamIndex: 0 | 1): 'left' | 'right' {
    return this.getAttackDir(teamIndex) === 1 ? 'left' : 'right';
  }

  public getTargetGoalX(teamIndex: 0 | 1): number {
    return this.getAttackDir(teamIndex) === 1 ? GAME_CONFIG.FIELD_RIGHT : GAME_CONFIG.FIELD_LEFT;
  }

  public getDefendGoalX(teamIndex: 0 | 1): number {
    return this.getAttackDir(teamIndex) === 1 ? GAME_CONFIG.FIELD_LEFT : GAME_CONFIG.FIELD_RIGHT;
  }

  /** Los súper tiros solo se habilitan del lado de ataque de la cancha */
  public isInAttackingHalf(p: PlayerEntity): boolean {
    const midX = (GAME_CONFIG.FIELD_LEFT + GAME_CONFIG.FIELD_RIGHT) / 2;
    return this.getAttackDir(p.teamIndex) === 1 ? p.x >= midX : p.x <= midX;
  }

  public canUseSuperShot(p: PlayerEntity, extraHoldBonus = 0): boolean {
    if (this.superCharge[p.teamIndex] < GAME_CONFIG.SUPER_MAX) return false;
    // ¡Con 2 o más cargas efectivas (orbes de Batidora + 1 carga oculta por cada 2 cargas de B sostenido), puedes disparar de arco a arco!
    if (this.superPowerBonus[p.teamIndex] + extraHoldBonus >= 2) return true;
    return this.isInAttackingHalf(p);
  }

  /** Jugador incapacitado (KO, sin rayas, aturdido, congelado, agarrado, lanzado o recuperándose) -> NO puede hacer nada */
  private isIncapacitated(p: PlayerEntity): boolean {
    return (
      p.hp <= 0 ||
      p.koTimer > 0 ||
      p.frozenTimer > 0 ||
      p.shockTimer > 0 ||
      p.rubikStunTimer > 0 ||
      p.state === 'ko' ||
      p.state === 'hurt' ||
      p.state === 'recover' ||
      p.state === 'grabbed' ||
      p.state === 'thrown'
    );
  }

  public setTactic(tactic: TacticId): void {
    this.tacticId = tactic;
  }

  /** Aplica cambios de jugadores fichados realizados en el entretiempo sobre el equipo del usuario (teamIndex 0) */
  public applyUserLineupChanges(): void {
    const team = this.teams[0];
    const teamDiv = this.teamDivisions[0];
    const effectiveStats = this.isOnlineClubMatch
      ? playerProfile.getOnlineClubStats(teamDiv)
      : team.stats;
    const baseSpeed = (52 + effectiveStats.speed * 5) * this.pitch.speedScale;
    const basePower = 148 + effectiveStats.power * 12;
    const baseHp = 84 + effectiveStats.toughness * 8;

    for (const p of this.players) {
      if (p.teamIndex !== 0) continue;
      const idx = p.slotIndex;
      const recruit = playerProfile.getRecruitAtSlot(teamDiv, idx);
      const baseCosmetics = buildPlayerCosmetics(team, idx, p.isKeeper, p.isCaptain, teamDiv);
      p.cosmetics = recruit
        ? playerProfile.applyRecruitCosmetics(baseCosmetics, recruit, p.isKeeper)
        : p.isCaptain
          ? { ...playerProfile.applyToCaptainCosmetics(baseCosmetics), gender: teamDiv }
          : playerProfile.applyToTeammateCosmetics(baseCosmetics, p.isKeeper);

      let pMaxHp = p.isKeeper ? 90 : baseHp;
      let pSpeed = p.isCaptain ? baseSpeed + 8 : p.isKeeper ? baseSpeed + 10 : baseSpeed;
      let pPower = p.isCaptain ? basePower + 16 : basePower;
      if (recruit) {
        if (recruit.trait === 'speed') pSpeed = Math.round(pSpeed * 1.18);
        else if (recruit.trait === 'power') pPower = Math.round(pPower * 1.22);
        else if (recruit.trait === 'tank') pMaxHp += 28;
        else if (recruit.trait === 'keeper') {
          pMaxHp += 28;
          pSpeed = Math.round(pSpeed * 1.12);
        } else if (recruit.trait === 'brawler') {
          pMaxHp += 15;
        } else if (recruit.trait === 'dribbler') {
          pSpeed = Math.round(pSpeed * 1.14);
          pPower = Math.round(pPower * 1.1);
        } else if (recruit.trait === 'medic') {
          pMaxHp += 18;
        } else if (recruit.trait === 'slide') {
          pSpeed = Math.round(pSpeed * 1.1);
        } else if (recruit.trait === 'sniper') {
          pPower = Math.round(pPower * 1.16);
          pSpeed = Math.round(pSpeed * 1.1);
          pMaxHp += 14;
        }
      }
      p.recruitId = recruit?.id;
      p.recruitTrait = recruit?.trait;
      p.recruitSuperShot = recruit?.superShot;
      p.maxHp = pMaxHp;
      p.hp = pMaxHp;
      p.speed = pSpeed;
      p.power = pPower;
    }
  }

  public startSecondHalf(): void {
    this.half = 2;
    this.clockSec = GAME_CONFIG.HALF_DURATION_SEC;
    this.lastCountdownSec = 11;
    // Al iniciar el 2do tiempo todo se reinicia (barras, estamina, estados) excepto el marcador!
    this.superCharge = [0, 0];
    this.superFlashTimer = [0, 0];
    this.cutIn = null;
    this.banner = null;
    // ¡Cambio de lado completo para el 2do tiempo!
    this.players.forEach((p) => {
      p.homeX = GAME_CONFIG.WORLD_W - p.homeX;
      p.hp = p.maxHp;
      p.koTimer = 0;
      p.frozenTimer = 0;
      p.shockTimer = 0;
      p.keeperMarked = false;
      p.hurricaneCharge = 0;
      p.hurricaneReady = false;
      p.cactusThornsPending = false;
      p.heartCharmedPending = false;
      p.beerDizzyPending = false;
      p.beesStungPending = false;
      p.flashTimer = 0;
      p.rockCooldown = 0;
    });
    this.resetPositions(1);
    this.showBanner('2do TIEMPO · CAMBIO DE LADO', '¡AHORA ATACAS A LA IZQUIERDA!', 1.6, '#fde047');
    audio.whistle();
  }

  /** Activa el Modo Entrenamiento Libre (cancha sin reloj, tu capitán + 1 aliado + 2 Dummies rivales + arquero rival) */
  public enablePracticeMode(): void {
    this.practiceMode = true;
    this.practiceDummiesActive = false;
    this.clockSec = 999;
    let allyCount = 0;
    let dummyCount = 0;
    this.players = this.players.filter((p) => {
      if (p.teamIndex === 0) {
        if (p.isCaptain) return true;
        if (!p.isKeeper && allyCount < 1) {
          allyCount++;
          return true;
        }
        return false;
      }
      if (p.isKeeper) return true;
      if (dummyCount < 2) {
        dummyCount++;
        return true;
      }
      return false;
    });
    this.resetPositions(0);
    // Posicionar los 2 Dummies rivales cómodamente en zona ofensiva para practicar combos de inmediato!
    const midX = (GAME_CONFIG.FIELD_LEFT + GAME_CONFIG.FIELD_RIGHT) * 0.5;
    const midY = (GAME_CONFIG.FIELD_TOP + GAME_CONFIG.FIELD_BOTTOM) * 0.5;
    let dIdx = 0;
    for (const p of this.players) {
      if (p.teamIndex === 1 && !p.isKeeper) {
        p.homeX = midX + 58;
        p.homeY = dIdx === 0 ? midY - 30 : midY + 30;
        p.x = p.homeX;
        p.y = p.homeY;
        dIdx++;
      }
    }
    this.showBanner('🏟️ ENTRENAMIENTO LIBRE', 'PRUEBA COMBOS CON LOS 2 DUMMIES Y SÚPER TIROS', 2.0, '#38bdf8');
  }

  /** Devuelve el balón inmediatamente al pie del capitán en Entrenamiento Libre */
  public practiceGiveBall(): void {
    if (!this.practiceMode) return;
    const cap = this.getUserCaptain();
    this.giveBallTo(cap);
    this.spawnImpact(cap.x, cap.y, cap.z + 8, '#38bdf8', '#ffffff', 0.85, '⚽ ¡LISTO!', 0);
    audio.blip();
  }

  /** Llena la barra de Súper Tiro al 100% al instante en Entrenamiento Libre */
  public practiceFillSuper(): void {
    if (!this.practiceMode) return;
    this.superCharge[0] = GAME_CONFIG.SUPER_MAX;
    this.superFlashTimer[0] = 0.45;
    audio.confirm();
  }

  private addSuperCharge(team: 0 | 1, amount: number): void {
    const prev = this.superCharge[team];
    const hasComboStar =
      team === 0 &&
      this.players.some((pl) => pl.teamIndex === 0 && pl.recruitTrait === 'combo' && pl.koTimer <= 0);
    let boosted = hasComboStar ? amount * 1.3 : amount;
    if (this.isHypeMode) boosted *= 1.3;
    this.superCharge[team] = Math.min(GAME_CONFIG.SUPER_MAX, prev + boosted);
    if (amount >= 10) {
      this.superFlashTimer[team] = 0.35;
    }
    if (prev < GAME_CONFIG.SUPER_MAX && this.superCharge[team] >= GAME_CONFIG.SUPER_MAX) {
      audio.confirm();
    }
  }

  public resetPositions(kickoffTeam: 0 | 1): void {
    this.kickoffTeam = kickoffTeam;
    this.phase = 'kickoff';
    this.phaseTimer = 1.05;
    this.keeperMeteorSaves = [0, 0];

    this.ball = this.createBall();
    this.ball.x = GAME_CONFIG.WORLD_W / 2;
    this.ball.y = GAME_CONFIG.WORLD_H / 2;

    this.players.forEach((p) => {
      const dir = this.getAttackDir(p.teamIndex);
      p.x = p.homeX;
      p.y = p.homeY;
      p.z = 0;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
      p.facing = dir;
      p.state = 'idle';
      p.stateTimer = 0;
      // Arqueros y cualquier jugador que estuviera exhausto/KO recuperan sus 3 rayas completas tras cada gol!
      if (p.isKeeper || p.hp <= 0 || p.koTimer > 0) {
        p.hp = p.maxHp;
      }
      p.koTimer = 0;
      p.frozenTimer = 0;
      p.shockTimer = 0;
      p.keeperMarked = false;
      p.hurricaneCharge = 0;
      p.hurricaneReady = false;
      p.cactusThornsPending = false;
      p.heartCharmedPending = false;
      p.beerDizzyPending = false;
      p.beesStungPending = false;
      p.flashTimer = 0;
      p.rockCooldown = 0;
      p.hasBall = false;
      p.stepsRun = 0;
      p.stepDist = 0;
      p.superReady = false;
      p.orderTimer = 0;
      p.orderType = 'none';
      p.grabTargetId = null;
      p.thrownByTeam = null;
      p.extraStunOnLand = 0;
      if (p.isCaptain && p.teamIndex === kickoffTeam) {
        p.x = GAME_CONFIG.WORLD_W / 2 - dir * 12;
        p.y = GAME_CONFIG.WORLD_H / 2;
      }
    });

    this.updateCamera(1);
  }

  private showBanner(text: string, subtext: string, duration: number, color: string): void {
    // Evitar saturar la pantalla con varios modales si ya hay un Cut-In de Súper Tiro activo
    if (this.cutIn && text !== '¡GOOOOL!') return;
    this.banner = { text, subtext, timer: duration, color };
  }

  /** Limpia inmediatamente cualquier estado de carga/apuntado activo (tras gol, saque, pausa o entretiempo) */
  public clearChargeStates(): void {
    for (let t = 0; t < 2; t++) {
      this.grabChargeState[t].active = false;
      this.grabChargeState[t].chargeTime = 0;
      this.slideChargeState[t].active = false;
      this.slideChargeState[t].chargeTime = 0;
      this.shotAimState[t].active = false;
      this.shotAimState[t].chargeTime = 0;
      this.passAimState[t].active = false;
      this.passAimState[t].holdTime = 0;
    }
    for (const p of this.players) {
      p.grabChargeRatio = 0;
      p.slideChargeRatio = 0;
      p.tacticalTargetX = undefined;
      p.tacticalTargetY = undefined;
      p.tacticalTimer = 0;
    }
    this.selectedTacticalAllyId = null;
  }

  public update(dt: number, input: InputSnapshot, p2Input?: InputSnapshot): void {
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.superFlashTimer[0] > 0) this.superFlashTimer[0] = Math.max(0, this.superFlashTimer[0] - dt);
    if (this.superFlashTimer[1] > 0) this.superFlashTimer[1] = Math.max(0, this.superFlashTimer[1] - dt);
    if (this.netRippleLeft > 0) this.netRippleLeft = Math.max(0, this.netRippleLeft - dt);
    if (this.netRippleRight > 0) this.netRippleRight = Math.max(0, this.netRippleRight - dt);
    if (this.banner) {
      this.banner.timer -= dt;
      if (this.banner.timer <= 0) this.banner = null;
    }
    if (this.cutIn) {
      this.cutIn.timer -= dt;
      if (this.cutIn.timer <= 0) this.cutIn = null;
    }

    if (this.phase === 'paused') {
      this.clearChargeStates();
      if (input.startJustPressed) this.phase = 'playing';
      return;
    }

    if (this.phase === 'playing' && input.startJustPressed) {
      this.phase = 'paused';
      this.clearChargeStates();
      audio.blip();
      return;
    }

    if (this.phase === 'halftime' || this.phase === 'fulltime') {
      this.clearChargeStates();
      return;
    }

    if (this.phase === 'kickoff') {
      this.clearChargeStates();
      this.phaseTimer -= dt;
      this.players.forEach((p) => (p.animTime += dt));
      if (this.phaseTimer <= 0) {
        this.phase = 'playing';
        const cap = this.players.find((p) => p.teamIndex === this.kickoffTeam && p.isCaptain);
        if (cap) this.giveBallTo(cap);
      }
      this.updateCamera(dt);
      return;
    }

    if (this.phase === 'goal') {
      this.clearChargeStates();
      const effDt = this.goalSlowMoTimer > 0 ? dt * 0.28 : dt;
      if (this.goalSlowMoTimer > 0) this.goalSlowMoTimer = Math.max(0, this.goalSlowMoTimer - dt);
      this.phaseTimer -= dt;
      this.updateBall(effDt);
      this.players.forEach((p) => {
        p.animTime += effDt;
        if (p.koTimer > 0) {
          p.state = 'ko';
        } else if (p.teamIndex === this.lastScorerTeam) {
          p.state = 'celebrate';
        } else {
          p.state = 'idle';
        }
      });
      if (this.phaseTimer <= 0) {
        if (this.isGoldenGoal) {
          this.phase = 'fulltime';
          audio.whistle();
          return;
        }
        const nextKickoff: 0 | 1 = this.lastScorerTeam === 0 ? 1 : 0;
        this.resetPositions(nextKickoff);
      }
      this.updateCamera(dt);
      return;
    }

    // --- FASE PLAYING ---
    if (this.practiceMode) {
      // En entrenamiento libre el reloj no corre y la barra solo recarga extra cuando TÚ tienes el balón!
      if (this.getUserCaptain().hasBall) {
        this.addSuperCharge(0, 14 * dt);
      }
    } else if (!this.isGoldenGoal) {
      this.clockSec -= dt;
      // ¡MODO HYPE en los últimos 30 segundos del 2do tiempo!
      if (this.half === 2 && this.clockSec <= 30 && this.clockSec > 0) {
        this.isHypeMode = true;
        if (!this.hypeBannerShown) {
          this.hypeBannerShown = true;
          this.showBanner('🔥 ¡ÚLTIMOS 30 SEGUNDOS!', 'MODO HYPE · SÚPER TIRO +30% MÁS RÁPIDO', 1.85, '#f97316');
          audio.confirm();
        }
      }
      if (this.clockSec > 0 && this.clockSec <= 10) {
        const secNum = Math.ceil(this.clockSec);
        if (secNum < this.lastCountdownSec) {
          this.lastCountdownSec = secNum;
          audio.countdownBeep(secNum <= 3);
        }
      }
      if (this.clockSec <= 0) {
        this.clockSec = 0;
        audio.whistle();
        if (this.half === 1) {
          this.phase = 'halftime';
          return;
        }
        if (this.score[0] === this.score[1] && !this.allowDraw) {
          this.isGoldenGoal = true;
          this.showBanner('¡GOL DE ORO!', 'EL PRÓXIMO GOL GANA', 2.0, '#facc15');
          this.resetPositions(0);
          return;
        }
        this.phase = 'fulltime';
        return;
      }
    }

    // Hit-stop estilo Guilty Gear: micro-pausa dramática en impactos fuertes mientras brilla el starburst!
    this.updateImpactEffects(dt);
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    this.handleUserInput(dt, input, 0);
    if (this.p2Controlled && p2Input) {
      this.handleUserInput(dt, p2Input, 1);
    }
    this.updateAI(dt);
    this.updatePlayers(dt);
    this.updateBall(dt);
    this.updateFieldTornado(dt);
    this.updateStormLightning(dt);
    this.updateSurfaceParticles(dt);
    this.checkGoalAndBounds();
    this.updateCamera(dt);
  }

  /** Efecto de impacto starburst estilo Guilty Gear + micro hit-stop opcional */
  private spawnImpact(
    x: number,
    y: number,
    z: number,
    color: string,
    accent: string,
    scale = 1,
    label?: string,
    hitStop = 0
  ): void {
    if (this.impactEffects.length >= 16) this.impactEffects.shift();
    this.impactEffects.push({
      x,
      y,
      z,
      color,
      accent,
      life: 0.34,
      maxLife: 0.34,
      scale,
      label,
    });
    if (hitStop > 0) {
      this.hitStopTimer = Math.max(this.hitStopTimer, hitStop);
    }
  }

  private updateImpactEffects(dt: number): void {
    for (let i = this.impactEffects.length - 1; i >= 0; i--) {
      this.impactEffects[i].life -= dt;
      if (this.impactEffects[i].life <= 0) {
        this.impactEffects.splice(i, 1);
      }
    }
    for (let i = this.meteorCraters.length - 1; i >= 0; i--) {
      this.meteorCraters[i].life -= dt;
      if (this.meteorCraters[i].life <= 0) {
        this.meteorCraters.splice(i, 1);
      }
    }
  }

  /** Partículas dinámicas según el terreno (salpicaduras de agua, arena, hielo y polvo en barridas!) */
  private spawnSurfaceParticle(
    x: number,
    y: number,
    color: string,
    size: number,
    spread = 28,
    vz = 55
  ): void {
    if (this.surfaceParticles.length >= 75) {
      this.surfaceParticles.shift();
    }
    this.surfaceParticles.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 4,
      z: 1,
      vx: (Math.random() - 0.5) * spread,
      vy: (Math.random() - 0.5) * (spread * 0.6),
      vz: vz * (0.65 + Math.random() * 0.6),
      life: 0.34 + Math.random() * 0.18,
      maxLife: 0.52,
      size,
      color,
    });
  }

  private updateSurfaceParticles(dt: number): void {
    if (this.phase !== 'playing' || !this.ball.superType) {
      audio.stopAllSuperShotAudio();
    } else {
      if (this.ball.superType !== 'bees') audio.stopBeesSwarm();
      if (this.ball.superType !== 'rhino' && this.ball.superType !== 'trex') audio.stopStompLoop();
    }

    if (this.phase === 'playing') {
      // --- TORMENTA DE ARENA EN LA CANCHA DE ARENA ---
      if (this.pitch.id === 'sand') {
        const st = this.sandstorm;
        if (st.active) {
          st.timer -= dt;
          st.intensity = Math.min(1, st.intensity + dt * 1.8);
          // Empuja suavemente a todos los jugadores en la dirección del viento
          for (const pl of this.players) {
            if (pl.koTimer > 0) continue;
            pl.vx += st.dirX * 44 * dt;
            pl.vy += st.dirY * 16 * dt;
          }
          // Si el balón NO está en posesión de nadie, el viento lo mueve MUCHÍSIMO más rápido!
          if (this.ball.ownerId === null && !this.ball.superType) {
            this.ball.vx += st.dirX * 175 * dt;
            this.ball.vy += st.dirY * 52 * dt;
          }
          if (st.timer <= 0) {
            st.active = false;
            st.cooldown = 13 + Math.random() * 6;
          }
        } else {
          st.intensity = Math.max(0, st.intensity - dt * 1.6);
          st.cooldown -= dt;
          if (st.cooldown <= 0) {
            st.active = true;
            st.timer = 5.5;
            if (this.lastSandstormDir) {
              // Siguiente tormenta SIEMPRE en dirección opuesta exacta para que sea 100% parejo!
              st.dirX = -this.lastSandstormDir.x;
              st.dirY = -this.lastSandstormDir.y;
              this.lastSandstormDir = null;
            } else {
              const dirs = [
                { x: 1, y: 0 },
                { x: -1, y: 0 },
                { x: 0, y: 1 },
                { x: 0, y: -1 },
                { x: 0.78, y: 0.62 },
                { x: -0.78, y: -0.62 },
                { x: 0.78, y: -0.62 },
                { x: -0.78, y: 0.62 },
              ];
              const pick = dirs[Math.floor(Math.random() * dirs.length)];
              st.dirX = pick.x;
              st.dirY = pick.y;
              this.lastSandstormDir = { x: pick.x, y: pick.y };
            }
            const arrow =
              Math.abs(st.dirX) > 0.3 && Math.abs(st.dirY) > 0.3
                ? st.dirX > 0
                  ? st.dirY > 0 ? '↘ VIENTO DIAGONAL' : '↗ VIENTO DIAGONAL'
                  : st.dirY > 0 ? '↙ VIENTO DIAGONAL' : '↖ VIENTO DIAGONAL'
                : Math.abs(st.dirX) >= Math.abs(st.dirY)
                  ? st.dirX > 0 ? 'VIENTO FUERTE ➔' : '⬅ VIENTO FUERTE'
                  : st.dirY > 0 ? '⬇ VIENTO FUERTE' : '⬆ VIENTO FUERTE';
            this.showBanner('🏜️ ¡TORMENTA DE ARENA!', arrow, 1.6, '#f59e0b');
          }
        }
      }

      for (const p of this.players) {
        if (p.z > 2 || p.koTimer > 0) continue;
        const spd = Math.hypot(p.vx, p.vy);
        if (spd < 32) continue;
        const isSlide = p.state === 'slide' || (this.pitch.id === 'ice' && p.state === 'shoulder');
        const chance = isSlide ? (this.pitch.id === 'ice' ? 0.8 : 0.55) : 0.14;
        if (Math.random() > chance) continue;

        if (this.pitch.id === 'storm' && this.isOnWetPuddle(p.x, p.y)) {
          this.spawnSurfaceParticle(
            p.x,
            p.y + 2,
            Math.random() < 0.5 ? '#bae6fd' : '#38bdf8',
            isSlide ? 2.1 : 1.5,
            isSlide ? 54 : 34,
            isSlide ? 82 : 55
          );
        } else if (this.pitch.id === 'sand') {
          this.spawnSurfaceParticle(
            p.x,
            p.y + 2,
            Math.random() < 0.5 ? '#fde68a' : '#d97706',
            isSlide ? 2.3 : 1.6,
            isSlide ? 44 : 26,
            isSlide ? 62 : 40
          );
        } else if (this.pitch.id === 'ice') {
          this.spawnSurfaceParticle(
            p.x,
            p.y + 2,
            Math.random() < 0.6 ? '#ffffff' : '#7dd3fc',
            isSlide ? 2.0 : 1.3,
            isSlide ? 50 : 32,
            isSlide ? 70 : 42
          );
        } else if (isSlide || this.pitch.id === 'rocks') {
          this.spawnSurfaceParticle(
            p.x,
            p.y + 2,
            this.pitch.id === 'rocks' ? '#d6a168' : '#86efac',
            isSlide ? 2.0 : 1.4,
            isSlide ? 42 : 24,
            isSlide ? 55 : 35
          );
        }
      }
    }

    for (let i = this.surfaceParticles.length - 1; i >= 0; i--) {
      const pt = this.surfaceParticles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.surfaceParticles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z = Math.max(0, pt.z + pt.vz * dt);
      pt.vz -= 260 * dt;
    }
  }

  /** Rayos periódicos en Tormenta Eléctrica -> al caer, el agua conduce y electrocuta TODAS las zonas mojadas! */
  private updateStormLightning(dt: number): void {
    if (this.pitch.id !== 'storm' || this.activePuddles.length === 0) return;

    if (!this.stormLightning) {
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        const idx = Math.floor(Math.random() * this.activePuddles.length);
        this.stormLightning = { puddleIndex: idx, phase: 'warn', timer: 1.45 };
        this.showBanner('⛈️ ¡VIENE UN RAYO!', '¡SAL DEL AGUA O SALTA!', 1.15, '#38bdf8');
      }
      return;
    }

    this.stormLightning.timer -= dt;
    if (this.stormLightning.phase === 'warn' && this.stormLightning.timer <= 0) {
      // ¡CAE EL RAYO! Sonido de relámpago + conducción eléctrica por TODOS los charcos de la cancha!
      this.stormLightning.phase = 'strike';
      this.stormLightning.timer = 0.65;
      this.shakeTimer = Math.max(this.shakeTimer, 0.32);
      audio.thunder();

      let hitSomeone = false;
      for (const p of this.players) {
        // Los arqueros están aislados; los jugadores que saltaron al aire (z > 4) se salvan!
        if (p.isKeeper || p.z > 4) continue;
        if (this.isOnWetPuddle(p.x, p.y)) {
          p.shockTimer = 3.0; // ¡Electrocutado e inmovilizado 3 segundos por pisar agua mojada!
          p.state = 'hurt';
          p.stateTimer = 3.0;
          p.vx = 0;
          p.vy = 0;
          if (p.hasBall) {
            p.hasBall = false;
            this.ball.ownerId = null;
            this.ball.vz = 75;
          }
          hitSomeone = true;
        }
      }
      if (hitSomeone) {
        this.showBanner('⚡ ¡ELECTROCUTADOS!', 'INMOVILIZADOS 3 SEGUNDOS', 1.15, '#fde047');
      }
    } else if (this.stormLightning.phase === 'strike' && this.stormLightning.timer <= 0) {
      this.stormLightning = null;
      this.lightningCooldown = 8.5 + Math.random() * 5;
    }
  }

  /** 2 Tornados ambientales en Tierra y Piedras: alternan dirección contraria en cada oleada, quitan 1 raya y aturden igual que un rayo! */
  private updateFieldTornado(dt: number): void {
    if (this.pitch.id !== 'rocks') return;
    if (this.fieldTornados.length === 0) {
      this.tornadoSpawnTimer -= dt;
      if (this.tornadoSpawnTimer <= 0) {
        let dirX: number;
        let dirY: number;
        if (this.lastTornadoDir) {
          dirX = -this.lastTornadoDir.dx;
          dirY = -this.lastTornadoDir.dy;
          this.lastTornadoDir = null;
        } else {
          const dirs = [
            { dx: 1, dy: 0 },
            { dx: -1, dy: 0 },
            { dx: 0.78, dy: 0.62 },
            { dx: -0.78, dy: -0.62 },
            { dx: 0.78, dy: -0.62 },
            { dx: -0.78, dy: 0.62 },
          ];
          const pick = dirs[Math.floor(Math.random() * dirs.length)];
          dirX = pick.dx;
          dirY = pick.dy;
          this.lastTornadoDir = { dx: dirX, dy: dirY };
        }
        const speed = 46;
        const midY = (GAME_CONFIG.FIELD_TOP + GAME_CONFIG.FIELD_BOTTOM) * 0.5;
        const spawnOne = (offsetY: number, staggerX: number): FieldTornado => {
          const sx = dirX >= 0 ? GAME_CONFIG.FIELD_LEFT - 18 - staggerX : GAME_CONFIG.FIELD_RIGHT + 18 + staggerX;
          const sy = clamp(midY + offsetY, GAME_CONFIG.FIELD_TOP + 22, GAME_CONFIG.FIELD_BOTTOM - 22);
          return { x: sx, y: sy, vx: dirX * speed, vy: dirY * speed, radius: 42 };
        };
        this.fieldTornados = [spawnOne(-44, 0), spawnOne(44, 48)];
        this.fieldTornado = this.fieldTornados[0];
        this.showBanner('🌪️ ¡DOBLE TORNADO!', '¡ESQUÍVALOS O QUEDARÁS ATURDIDO!', 1.35, '#38bdf8');
        audio.hurricane();
      }
      return;
    }

    for (let ti = this.fieldTornados.length - 1; ti >= 0; ti--) {
      const tor = this.fieldTornados[ti];
      tor.x += tor.vx * dt;
      tor.y += tor.vy * dt;

      // Levanta a cualquier jugador de campo que toque, le quita 1 punto (1 raya) y lo inhabilita 3s (igual que el rayo!)
      for (const p of this.players) {
        if (p.isKeeper || p.koTimer > 0 || p.tornadoCooldown > 0) continue;
        if (Math.hypot(p.x - tor.x, p.y - tor.y) < tor.radius) {
          p.tornadoCooldown = 3.2;
          p.vz = 215;
          const flingAngle = Math.random() * Math.PI * 2;
          p.vx = Math.cos(flingAngle) * 115;
          p.vy = Math.sin(flingAngle) * 105;
          p.flashTimer = 0.3;
          p.hp = Math.max(0, p.hp - this.oneBarDamage(p));
          if (p.hp <= 0) {
            p.koTimer = GAME_CONFIG.KO_DURATION;
            p.state = 'ko';
            p.stateTimer = 0;
            audio.ko();
          } else {
            p.shockTimer = 3.0;
            p.state = 'hurt';
            p.stateTimer = 3.0;
            audio.tackle();
          }
          if (p.hasBall) {
            p.hasBall = false;
            this.ball.ownerId = null;
            this.ball.vx = Math.cos(flingAngle) * 90;
            this.ball.vy = Math.sin(flingAngle) * 90;
            this.ball.vz = 145;
          }
          this.shakeTimer = Math.max(this.shakeTimer, 0.14);
        }
      }

      if (this.ball.ownerId === null && Math.hypot(this.ball.x - tor.x, this.ball.y - tor.y) < tor.radius) {
        this.ball.vz = Math.max(this.ball.vz, 130);
      }

      if (
        tor.x < GAME_CONFIG.FIELD_LEFT - 95 ||
        tor.x > GAME_CONFIG.FIELD_RIGHT + 95 ||
        tor.y < GAME_CONFIG.FIELD_TOP - 80 ||
        tor.y > GAME_CONFIG.FIELD_BOTTOM + 80
      ) {
        this.fieldTornados.splice(ti, 1);
      }
    }

    this.fieldTornado = this.fieldTornados[0] ?? null;
    if (this.fieldTornados.length === 0) {
      this.tornadoSpawnTimer = 22 + Math.random() * 12;
    }
  }

  private handleUserInput(dt: number, input: InputSnapshot, teamIndex: 0 | 1 = 0): void {
    const cap =
      teamIndex === 0
        ? this.getUserCaptain()
        : (this.players.find((p) => p.teamIndex === 1 && p.isCaptain) ?? this.getUserCaptain());
    const ballOwner = this.getBallOwner();
    const cTap = Boolean(input.cTapJustPressed);
    const cHigh = Boolean(input.cHighJustPressed);
    const cAny = cTap || cHigh;

    // Mantener C sostenido sin balón -> animación del jugador hablando/llamando el pase ("¡PÁSALA!")
    if (input.cHeld && !cap.hasBall && !this.isIncapacitated(cap)) {
      cap.callPassTimer = Math.max(cap.callPassTimer, 0.35);
    }

    // --- ÓRDENES INMEDIATAS A COMPAÑERO (O ARQUERO PROPIO) CON BALÓN ---
    // C (1 toque) = Pase bajo a ti, C (2 toques o sostenido) = Pase/saque alto a ti, B = ¡DISPARAR / SÚPER TIRO AL ARCO!
    if (
      ballOwner &&
      ballOwner.teamIndex === teamIndex &&
      !ballOwner.isCaptain &&
      !this.isIncapacitated(ballOwner)
    ) {
      if (input.bJustPressed && !ballOwner.isKeeper) {
        const useSuper = this.canUseSuperShot(ballOwner);
        const goalX = this.getTargetGoalX(teamIndex);
        const goalCenterY = (GAME_CONFIG.GOAL_TOP + GAME_CONFIG.GOAL_BOTTOM) / 2;
        const aimX = goalX - ballOwner.x;
        const aimY = goalCenterY - ballOwner.y + input.dy * 18;
        this.shootBall(ballOwner, aimX, aimY, useSuper, false);
        return;
      }
      if (cAny && !this.isIncapacitated(cap)) {
        cap.callPassTimer = cHigh ? 0.72 : 0.45;
        this.passBallToTarget(ballOwner, cap, cHigh);
        return;
      }
    }

    // --- PEDIR PASE DE CABEZA / DE PRIMERA A UN COMPAÑERO CON C CUANDO EL BALÓN VIENE EN EL AIRE ---
    if (
      !ballOwner &&
      !this.ball.superType &&
      !this.isIncapacitated(cap) &&
      cAny
    ) {
      const distCapToBall = Math.hypot(this.ball.x - cap.x, this.ball.y - cap.y);
      if (distCapToBall > 42) {
        let bestMate: PlayerEntity | null = null;
        let bestDist = Infinity;
        for (const mate of this.players) {
          if (
            mate.teamIndex !== teamIndex ||
            mate.isCaptain ||
            mate.isKeeper ||
            this.isIncapacitated(mate)
          ) {
            continue;
          }
          const d = Math.hypot(mate.x - this.ball.x, mate.y - this.ball.y);
          if (d < bestDist) {
            bestDist = d;
            bestMate = mate;
          }
        }
        if (bestMate && bestDist < 125) {
          cap.callPassTimer = 0.6;
          if (bestDist < 42 && this.ball.z < 54 && this.ball.pickupCooldown <= 0) {
            this.headerPassToTarget(bestMate, cap, cHigh);
            return;
          }
          bestMate.orderType = 'pass';
          bestMate.orderTimer = 1.4;
          return;
        }
      }
    }

    // Si el capitán está incapacitado (KO, sin rayas, aturdido, congelado, agarrado, lanzado o recuperándose) NO puede moverse!
    if (this.isIncapacitated(cap)) {
      return;
    }

    // --- SI EL CAPITÁN TIENE AGARRADO A UN RIVAL: apuntar con las flechas y lanzarlo! ---
    if (cap.state === 'grabHold' && cap.grabTargetId !== null) {
      cap.vx = 0;
      cap.vy = 0;
      if (Math.abs(input.dx) > 0.15) {
        cap.facing = input.dx > 0 ? 1 : -1;
      }
      const victim = this.players.find((pl) => pl.id === cap.grabTargetId);
      if (!victim || victim.koTimer > 0) {
        cap.state = 'idle';
        cap.grabTargetId = null;
        return;
      }
      // Mantener al rival levantado frente al capitán mientras apunta
      victim.x = cap.x + cap.facing * 12;
      victim.y = cap.y;
      victim.z = 5;
      victim.vx = 0;
      victim.vy = 0;
      victim.facing = -cap.facing;

      // Al pulsar B/A o al acabarse el tiempo de espera -> ¡LO LANZA hacia las flechas!
      if (input.bJustPressed || input.aJustPressed || cap.stateTimer <= 0.05) {
        const dirX = Math.abs(input.dx) + Math.abs(input.dy) > 0.15 ? input.dx : cap.facing;
        const dirY = Math.abs(input.dx) + Math.abs(input.dy) > 0.15 ? input.dy : 0;
        this.throwGrabbedPlayer(cap, victim, dirX, dirY);
      }
      return;
    }

    if (cap.koTimer <= 0 && cap.frozenTimer <= 0 && cap.state !== 'slide' && cap.state !== 'shoulder' && cap.state !== 'hurricane') {
      const inSandPit = cap.z <= 2 && this.getSandPitAt(cap.x, cap.y) !== null;
      const isChargingShot = this.shotAimState[teamIndex].active;
      const shotChargeTier = isChargingShot
        ? Math.min(3, Math.floor(this.shotAimState[teamIndex].chargeTime / 2))
        : 0;
      const shotChargeSpeedMult =
        shotChargeTier >= 3 ? 0.38 : shotChargeTier === 2 ? 0.46 : shotChargeTier === 1 ? 0.58 : 0.72;
      const grabChargeCur = this.grabChargeState[teamIndex];
      const slideChargeCur = this.slideChargeState[teamIndex];
      const isChargingTackle = grabChargeCur.active || slideChargeCur.active;
      const isTackleMaxCharged =
        (grabChargeCur.active && grabChargeCur.chargeTime >= 0.93) ||
        (slideChargeCur.active && slideChargeCur.chargeTime >= 0.93);
      // Salto corto con balón mantiene la velocidad normal de dominio (0.78x) para esquivar golpes ágilmente!
      // Al cargar Súper Tiro con B sostenido (3 cargas cada 2s), cada carga reduce progresivamente la corrida (0.72 -> 0.58 -> 0.46 -> 0.38).
      // Cuando el agarre o la barrida ya están cargados al MÁXIMO, el jugador corre notablemente más lento (0.44x)!
      // En baches de arena solo reduce ~18% (0.82x).
      const baseCarrySpeed = isTackleMaxCharged
        ? cap.speed * 0.44
        : isChargingShot
          ? cap.speed * shotChargeSpeedMult
          : isChargingTackle
            ? cap.speed * 0.74
            : cap.hasBall
              ? cap.speed * 0.78
              : cap.speed;
      const moveSpeed = inSandPit ? baseCarrySpeed * 0.82 : baseCarrySpeed;
      const targetVx = input.dx * moveSpeed;
      const targetVy = input.dy * moveSpeed;
      // Si está en medio del empuje inicial de Driblado, decae suavemente (empuje puntual, no velocidad constante)
      if (cap.dribbleDashTimer > 0) {
        cap.dribbleDashTimer = Math.max(0, cap.dribbleDashTimer - dt);
        cap.vx *= 0.9;
        cap.vy *= 0.9;
      } else {
        // Física de tracción: en Hielo (traction = 0.045) patina y derrapa suavemente!
        const isIce = this.pitch.id === 'ice';
        const hasStickInput = Math.hypot(input.dx, input.dy) > 0.1;
        if (isIce && !hasStickInput) {
          cap.vx *= 0.968;
          cap.vy *= 0.968;
        } else {
          const tr = isIce ? Math.min(1, dt * 3.2) : this.pitch.traction;
          cap.vx += (targetVx - cap.vx) * tr;
          cap.vy += (targetVy - cap.vy) * tr;
        }
      }
      if (Math.abs(input.dx) > 0.1) {
        cap.facing = input.dx > 0 ? 1 : -1;
      }

      // Regateando con balón: ¡entre más tiempo lo lleves dominado, más rápido sube la carga del Súper Tiro!
      const spd = Math.hypot(cap.vx, cap.vy);
      if (cap.hasBall && spd > 20 && cap.z <= 0.1) {
        this.dribbleHoldTime[teamIndex] += dt;
        const escalate = 1 + Math.min(2.5, this.dribbleHoldTime[teamIndex] * 0.45); // 1x -> hasta 3.5x!
        this.addSuperCharge(teamIndex, GAME_CONFIG.SUPER_GAIN_DRIBBLE_PER_SEC * escalate * dt);
      } else if (!cap.hasBall) {
        this.dribbleHoldTime[teamIndex] = 0;
      }
    }

    // --- SALTO: 2 botones juntos, arrastrar A hacia arriba (siempre), o arrastrar B hacia arriba SIN balón! ---
    // Si ya está cargando barrida (A) o agarre (B) de verdad (>= 0.36s), NO debe salir salto accidental!
    const isChargingSlideOrGrab =
      (this.slideChargeState[teamIndex].active && this.slideChargeState[teamIndex].chargeTime >= 0.36) ||
      (this.grabChargeState[teamIndex].active && this.grabChargeState[teamIndex].chargeTime >= 0.36);
    const wantJump =
      !isChargingSlideOrGrab &&
      (input.abJustPressed || (!cap.hasBall && Boolean(input.bSwipeUpJustPressed)));
    if (wantJump && cap.koTimer <= 0 && cap.z <= 0.5 && cap.state !== 'slide') {
      // Cancelar cualquier inicio de carga residual al saltar con A->C o B->C
      this.slideChargeState[teamIndex].active = false;
      this.slideChargeState[teamIndex].chargeTime = 0;
      this.grabChargeState[teamIndex].active = false;
      this.grabChargeState[teamIndex].chargeTime = 0;
      if (cap.hasBall && this.ballJumpCooldown[teamIndex] > 0) {
        // Salto corto con balón aún en enfriamiento (CD 4.5s)
      } else {
        this.shotAimState[teamIndex].active = false;
        this.shotAimState[teamIndex].chargeTime = 0;
        if (cap.hasBall) {
          // Salto corto táctico para esquivar barrida/agarre manteniendo velocidad de dominio (CD 4.5s)
          cap.vz = GAME_CONFIG.PLAYER_JUMP_BALL_VEL * 0.72;
          this.ballJumpCooldown[teamIndex] = 4.5;
        } else {
          cap.vz = GAME_CONFIG.PLAYER_JUMP_VEL;
        }
        cap.state = 'jump';
        audio.jump();
        return;
      }
    }

    // --- ACCIONES EN EL AIRE (A = Cabezazo/Plancha, B = Chilena/Batidora, C = Pase aéreo) ---
    if (
      cap.z > 2 &&
      cap.koTimer <= 0 &&
      cap.state !== 'hurricane' &&
      cap.state !== 'dive' &&
      cap.state !== 'bicycle' &&
      cap.state !== 'header'
    ) {
      if (input.bJustPressed || input.aJustPressed || cAny) {
        const distToBall = Math.hypot(this.ball.x - cap.x, this.ball.y - cap.y);
        const justReleasedBySelf =
          this.lastReleasedByPlayerId === cap.id && this.lastReleasedLockTimer > 0;
        const canAerialShot =
          cap.hasBall ||
          (!justReleasedBySelf &&
            !this.ball.superType &&
            this.ball.pickupCooldown <= 0 &&
            distToBall < 44 &&
            Math.abs(this.ball.z - cap.z) < 42);

        if (canAerialShot) {
          if (cAny) {
            this.passBall(cap, input.dx, input.dy, cHigh);
            cap.state = 'header';
            cap.stateTimer = 0.34;
            return;
          }
          const useSuper = this.canUseSuperShot(cap);
          if (input.aJustPressed) {
            // ¡CABEZAZO EN PALOMITA!
            this.shootBall(cap, input.dx, input.dy, useSuper, true);
            cap.state = 'header';
            cap.stateTimer = 0.42;
            cap.vx = this.getAttackDir(teamIndex) * (cap.speed * 1.5);
          } else {
            // ¡CHILENA!
            this.shootBall(cap, input.dx, input.dy, useSuper, true);
            cap.state = 'bicycle';
            cap.stateTimer = 0.42;
          }
          return;
        }

        // Sin balón en el aire: si la BATIDORA está cargada, tanto A como B la lanzan al instante!
        if ((input.aJustPressed || input.bJustPressed) && cap.hurricaneReady && !cap.hurricaneUsedInJump) {
          this.startHurricaneKick(cap, input.dx, input.dy);
          return;
        }

        // Si aún no está cargada la Batidora: B = Puño aéreo, A = Patada / Plancha voladora!
        if (input.bJustPressed) {
          this.startAerialPunch(cap, input.dx, input.dy);
          return;
        }

        if (input.aJustPressed) {
          this.startAerialDive(cap, input.dx, input.dy);
          return;
        }
      }
    }

    // --- SI EL CAPITÁN TIENE EL BALÓN: C = PASE (arrastrar apunta flecha manual!), B sostenido = APUNTAR MANUAL + CARGAR SÚPER TIRO, A = BARRIDA ---
    const aim = this.shotAimState[teamIndex];
    const passAim = this.passAimState[teamIndex];
    if (cap.hasBall && cap.koTimer <= 0) {
      const capInPit = cap.z <= 2 && this.getSandPitAt(cap.x, cap.y) !== null;
      const attackDir = this.getAttackDir(teamIndex);

      // ¡PASE MANUAL CON FLECHA: arrastrar la yema en C dirige la flecha y al soltar dispara el pase hacia esa dirección!
      if (input.cHeld && input.cAimActive && cap.z <= 0.5) {
        passAim.active = true;
        passAim.holdTime += dt;
        passAim.dx = input.cAimX ?? attackDir;
        passAim.dy = input.cAimY ?? 0;
        if (Math.abs(passAim.dx) > 0.15) {
          cap.facing = passAim.dx > 0 ? 1 : -1;
        }
      } else if (passAim.active && (input.cReleased || !input.cHeld)) {
        const pdx = passAim.dx;
        const pdy = passAim.dy;
        const isHighPass = passAim.holdTime >= 0.30 || capInPit;
        passAim.active = false;
        passAim.holdTime = 0;
        this.passBall(cap, pdx, pdy, isHighPass);
        return;
      }

      if (input.bHeld && cap.z <= 0.5) {
        const prevTier = aim.active ? Math.min(3, Math.floor(aim.chargeTime / 2)) : 0;
        aim.active = true;
        aim.chargeTime += dt;
        const newTier = Math.min(3, Math.floor(aim.chargeTime / 2));
        // ¡Sistema híbrido: dejar B unido en espacios libres suma 1 carga cada 2s (3 cargas = Súper Tiro listo).
        // Visualmente NO altera los orbes de la Batidora; internamente cada 2 cargas de B sostenido equivalen a +1 carga oculta de Batidora al disparar!
        if (newTier > prevTier) {
          this.addSuperCharge(teamIndex, 34);
          const label = newTier >= 3 ? '🔥 ¡CARGA 3/3!' : `⚡ CARGA ${newTier}/3`;
          this.spawnImpact(cap.x, cap.y, cap.z + 10, '#facc15', '#ffffff', 0.95 + newTier * 0.15, label, 0);
          audio.grabMaxReady();
        }

        // Dirección manual del tiro: prioridad al arrastre del dedo en B, luego joystick izquierdo, luego hacia el arco
        if (input.bAimActive && (Math.abs(input.bAimX ?? 0) > 0.05 || Math.abs(input.bAimY ?? 0) > 0.05)) {
          aim.dx = input.bAimX ?? attackDir;
          aim.dy = input.bAimY ?? 0;
        } else if (Math.hypot(input.dx, input.dy) > 0.15) {
          const dlen = Math.hypot(input.dx, input.dy) || 1;
          aim.dx = input.dx / dlen;
          aim.dy = input.dy / dlen;
        } else {
          aim.dx = attackDir;
          aim.dy = 0;
        }
        if (Math.abs(aim.dx) > 0.15) {
          cap.facing = aim.dx > 0 ? 1 : -1;
        }
      } else if (aim.active && (input.bReleased || !input.bHeld)) {
        // ¡Al soltar B dispara el tiro exactamente hacia la dirección apuntada!
        // Cada 2 cargas de B sostenido (4s) equivale internamente a +1 carga oculta de Batidora al evaluar el Súper Tiro!
        const fireDx = aim.dx;
        const fireDy = aim.dy;
        const holdBonusOrbs = Math.floor(Math.min(3, Math.floor(aim.chargeTime / 2)) / 2);
        aim.active = false;
        aim.chargeTime = 0;
        const useSuper = this.canUseSuperShot(cap, holdBonusOrbs);
        this.shootBall(cap, fireDx, fireDy, useSuper, capInPit, true, holdBonusOrbs);
        return;
      }

      if (cTap) {
        aim.active = false;
        aim.chargeTime = 0;
        if (capInPit) {
          audio.wallBounce();
        } else {
          this.passBall(cap, input.dx, input.dy, false);
        }
      } else if (cHigh) {
        aim.active = false;
        aim.chargeTime = 0;
        // 2 toques rápidos o sostener C -> PASE ALTO / CENTRO BOMBEADO (¡saca el balón de baches de arena!)
        this.passBall(cap, input.dx, input.dy, true);
      } else if (input.bJustPressed && !input.bHeld) {
        // Toque ultra rápido en teclado/móvil donde bHeld ya soltó en el mismo frame
        aim.active = false;
        aim.chargeTime = 0;
        const useSuper = this.canUseSuperShot(cap);
        this.shootBall(cap, input.dx, input.dy, useSuper, capInPit, false);
      } else if (input.aHeld && cap.z <= 0.5 && cap.state !== 'slide') {
        aim.active = false;
        aim.chargeTime = 0;
        // ¡DRIBLADO CON A SOSTENIDO: esquiva en la dirección elegida con invisibilidad breve! Recarga 15s (-5s si pasas a aliado y vuelve)
        if (this.dribbleDashCooldown[teamIndex] <= 0 && cap.dribbleDashTimer <= 0) {
          const dirX = Math.abs(input.dx) + Math.abs(input.dy) > 0.1 ? input.dx : cap.facing;
          const dirY = Math.abs(input.dx) + Math.abs(input.dy) > 0.1 ? input.dy : 0;
          const len = Math.hypot(dirX, dirY) || 1;
          cap.vx = (dirX / len) * (cap.speed * 1.85);
          cap.vy = (dirY / len) * (cap.speed * 1.85);
          cap.facing = cap.vx >= 0 ? 1 : -1;
          cap.dribbleDashTimer = 0.18;
          cap.invulnTimer = 0.52;
          this.dribbleDashCooldown[teamIndex] = 15.0;
          this.dribbleDashPassedToAlly[teamIndex] = false;
          this.spawnImpact(cap.x, cap.y, cap.z + 6, '#38bdf8', '#e0f2fe', 1.05, '💨 ¡DRIBLE!', 0);
          audio.jump();
        }
      }
      return;
    } else {
      if (aim.active) {
        aim.active = false;
        aim.chargeTime = 0;
      }
      if (passAim.active) {
        passAim.active = false;
        passAim.holdTime = 0;
      }
    }

    // --- REMATE / PASE DE PRIMERA sin dejarla caer cuando viene un pase hacia ti! ---
    const justReleasedBySelf =
      this.lastReleasedByPlayerId === cap.id && this.lastReleasedLockTimer > 0;
    if (
      !justReleasedBySelf &&
      !cap.hasBall &&
      ballOwner === null &&
      !this.ball.superType &&
      this.ball.pickupCooldown <= 0 &&
      cap.koTimer <= 0 &&
      cap.z <= 0.5 &&
      cap.state !== 'slide' &&
      (input.bJustPressed || cAny)
    ) {
      const distBall = Math.hypot(this.ball.x - cap.x, this.ball.y - cap.y);
      if (distBall < 54 && this.ball.z < 40) {
        if (input.bJustPressed) {
          const useSuper = this.canUseSuperShot(cap);
          this.shootBall(cap, input.dx, input.dy, useSuper, this.ball.z > 6);
          cap.state = 'volley';
          cap.stateTimer = 0.36;
          return;
        }
        if (cAny) {
          this.passBall(cap, input.dx, input.dy, cHigh);
          cap.state = 'volley';
          cap.stateTimer = 0.28;
          return;
        }
      }
    }

    // --- SIN BALÓN: A = BARRIDA CARGABLE, B = AGARRÓN CARGABLE (dejar A o B unido carga mayor alcance en distancia y área!) ---
    const grabCharge = this.grabChargeState[teamIndex];
    const slideCharge = this.slideChargeState[teamIndex];
    const justPassedOrKicked =
      cap.state === 'kick' ||
      cap.state === 'volley' ||
      (this.ball.pickupCooldown > 0 && this.ball.lastTouchTeam === teamIndex);
    if (
      !justPassedOrKicked &&
      cap.koTimer <= 0 &&
      cap.z <= 0.5 &&
      cap.state !== 'slide' &&
      cap.state !== 'shoulder'
    ) {
      if (input.aHeld) {
        grabCharge.active = false;
        grabCharge.chargeTime = 0;
        slideCharge.active = true;
        slideCharge.chargeTime = Math.min(1.1, slideCharge.chargeTime + dt);
        // Dirección manual 360° de la barrida (arrastre en botón A -> joystick izquierdo -> dirección actual)
        if (input.aAimActive && (Math.abs(input.aAimX ?? 0) > 0.05 || Math.abs(input.aAimY ?? 0) > 0.05)) {
          slideCharge.dx = input.aAimX ?? cap.facing;
          slideCharge.dy = input.aAimY ?? 0;
        } else if (Math.hypot(input.dx, input.dy) > 0.15) {
          const dlen = Math.hypot(input.dx, input.dy) || 1;
          slideCharge.dx = input.dx / dlen;
          slideCharge.dy = input.dy / dlen;
        } else if (slideCharge.chargeTime <= dt * 2) {
          slideCharge.dx = cap.facing;
          slideCharge.dy = 0;
        }
        if (Math.abs(slideCharge.dx) > 0.15) {
          cap.facing = slideCharge.dx > 0 ? 1 : -1;
        }
      } else if (slideCharge.active && (input.aReleased || !input.aHeld)) {
        const chargeRatio = Math.min(1, slideCharge.chargeTime / 0.95);
        const sdx = slideCharge.dx;
        const sdy = slideCharge.dy;
        slideCharge.active = false;
        slideCharge.chargeTime = 0;
        this.startSlideTackle(cap, sdx, sdy, chargeRatio);
        this.commandNearestTeammatePress();
      } else if (input.aJustPressed) {
        grabCharge.active = false;
        grabCharge.chargeTime = 0;
        slideCharge.active = false;
        slideCharge.chargeTime = 0;
        this.startSlideTackle(cap, input.dx, input.dy, 0);
        this.commandNearestTeammatePress();
      } else if (input.bHeld) {
        slideCharge.active = false;
        slideCharge.chargeTime = 0;
        grabCharge.active = true;
        grabCharge.chargeTime = Math.min(1.1, grabCharge.chargeTime + dt);
        // Dirección manual 360° del agarre (arrastre en botón B -> joystick izquierdo -> dirección actual)
        if (input.bAimActive && (Math.abs(input.bAimX ?? 0) > 0.05 || Math.abs(input.bAimY ?? 0) > 0.05)) {
          grabCharge.dx = input.bAimX ?? cap.facing;
          grabCharge.dy = input.bAimY ?? 0;
        } else if (Math.hypot(input.dx, input.dy) > 0.15) {
          const dlen = Math.hypot(input.dx, input.dy) || 1;
          grabCharge.dx = input.dx / dlen;
          grabCharge.dy = input.dy / dlen;
        } else if (grabCharge.chargeTime <= dt * 2) {
          grabCharge.dx = cap.facing;
          grabCharge.dy = 0;
        }
        if (Math.abs(grabCharge.dx) > 0.15) {
          cap.facing = grabCharge.dx > 0 ? 1 : -1;
        }
      } else if (grabCharge.active && (input.bReleased || !input.bHeld)) {
        const chargeRatio = Math.min(1, grabCharge.chargeTime / 0.95);
        const gdx = grabCharge.dx;
        const gdy = grabCharge.dy;
        grabCharge.active = false;
        grabCharge.chargeTime = 0;
        this.startShoulderTackle(cap, gdx, gdy, chargeRatio);
        this.commandNearestTeammatePress();
      } else if (input.bJustPressed) {
        grabCharge.active = false;
        grabCharge.chargeTime = 0;
        this.startShoulderTackle(cap, input.dx, input.dy, 0);
        this.commandNearestTeammatePress();
      }
    } else {
      if (grabCharge.active) {
        grabCharge.active = false;
        grabCharge.chargeTime = 0;
      }
      if (slideCharge.active) {
        slideCharge.active = false;
        slideCharge.chargeTime = 0;
      }
    }
  }

  private commandNearestTeammatePress(): void {
    let best: PlayerEntity | null = null;
    let bestD = Infinity;
    for (const p of this.players) {
      if (p.teamIndex !== 0 || p.isCaptain || p.isKeeper || p.koTimer > 0) continue;
      const d = Math.hypot(p.x - this.ball.x, p.y - this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) {
      best.orderType = 'press';
      best.orderTimer = 1.4;
    }
  }

  private startSlideTackle(p: PlayerEntity, dx: number, dy: number, chargeRatio = 0): void {
    this.slidesPerformed[p.teamIndex] += 1;
    const dirX = Math.abs(dx) + Math.abs(dy) > 0.1 ? dx : p.facing;
    const dirY = Math.abs(dx) + Math.abs(dy) > 0.1 ? dy : 0;
    const len = Math.hypot(dirX, dirY) || 1;
    const isIce = this.pitch.id === 'ice';
    const charge = clamp(chargeRatio, 0, 1);
    const traitSlideBoost = p.recruitTrait === 'slide' ? 1.22 : 1;
    p.state = 'slide';
    p.stateTimer = GAME_CONFIG.SLIDE_DURATION * (isIce ? 1.24 : 1) * (1 + charge * 0.58) * traitSlideBoost;
    p.tackleConnected = false;
    p.slideChargePower = charge;
    const spdMult = (isIce ? 1.78 : 1.65) * (1 + charge * 0.62) * (p.recruitTrait === 'slide' ? 1.1 : 1);
    p.vx = (dirX / len) * (p.speed * spdMult);
    p.vy = (dirY / len) * (p.speed * spdMult);
    p.facing = p.vx >= 0 ? 1 : -1;
    if (charge >= 0.45) {
      this.spawnImpact(p.x, p.y, p.z + 4, '#22c55e', '#fde047', 0.95 + charge * 0.4, '⚡ ¡BARRIDA+!', 0);
    }
    audio.tackle();
  }

  /** Agarrón con las manos (dejar B unido carga mayor alcance en distancia y área!) */
  private startShoulderTackle(p: PlayerEntity, dx: number, dy: number, chargeRatio = 0): void {
    this.grabsPerformed[p.teamIndex] += 1;
    const dirX = Math.abs(dx) + Math.abs(dy) > 0.1 ? dx : p.facing;
    const dirY = Math.abs(dx) + Math.abs(dy) > 0.1 ? dy : 0;
    const len = Math.hypot(dirX, dirY) || 1;
    const isIce = this.pitch.id === 'ice';
    const charge = clamp(chargeRatio, 0, 1);
    const traitGrabBoost = p.recruitTrait === 'slide' ? 1.22 : 1;
    p.state = 'shoulder';
    p.stateTimer = GAME_CONFIG.SHOULDER_DURATION * (isIce ? 1.22 : 1) * (1 + charge * 0.58) * traitGrabBoost;
    p.tackleConnected = false;
    p.grabChargePower = charge;
    const spdMult = (isIce ? 1.52 : 1.38) * (1 + charge * 0.64) * (p.recruitTrait === 'slide' ? 1.1 : 1);
    p.vx = (dirX / len) * (p.speed * spdMult);
    p.vy = (dirY / len) * (p.speed * spdMult);
    p.facing = p.vx >= 0 ? 1 : -1;
    if (charge >= 0.45) {
      this.spawnImpact(p.x, p.y, p.z + 6, '#38bdf8', '#fde047', 0.95 + charge * 0.4, '⚡ ¡AGARRE+!', 0);
    }
    audio.tackle();
  }

  /** Calcula el daño exacto para quitar SIEMPRE 1 sola raya de la barra de 3 rayas (3 -> 2 -> 1 -> 0 KO) */
  private oneBarDamage(victim: PlayerEntity): number {
    const ratio = victim.hp / Math.max(1, victim.maxHp);
    if (ratio > 0.67) {
      // 3 rayas -> exactamente 2 rayas (60%)
      return Math.max(1, victim.hp - Math.round(victim.maxHp * 0.6));
    }
    if (ratio > 0.34) {
      // 2 rayas -> exactamente 1 raya (28%)
      return Math.max(1, victim.hp - Math.round(victim.maxHp * 0.28));
    }
    // 1 raya -> 0 (KO)
    return victim.hp;
  }

  /** Lanza al jugador agarrado hacia la dirección señalada con las flechas! */
  private throwGrabbedPlayer(
    grabber: PlayerEntity,
    victim: PlayerEntity,
    dirX: number,
    dirY: number
  ): void {
    const len = Math.hypot(dirX, dirY) || 1;
    const nx = dirX / len;
    const ny = dirY / len;

    grabber.grabTargetId = null;
    grabber.state = 'kick';
    grabber.stateTimer = 0.22;
    grabber.facing = nx >= 0 ? 1 : -1;

    // Daño exacto de 1 sola raya por el agarrón/lanzamiento
    victim.hp = Math.max(0, victim.hp - this.oneBarDamage(victim));
    victim.state = 'thrown';
    victim.stateTimer = 0.55;
    victim.thrownByTeam = grabber.teamIndex;
    victim.extraStunOnLand = 0;
    victim.wallSlammed = false;
    victim.vx = nx * 245;
    victim.vy = ny * 220;
    victim.vz = 110;
    victim.flashTimer = 0.25;
    this.shakeTimer = Math.max(this.shakeTimer, 0.16);
    this.addSuperCharge(grabber.teamIndex, GAME_CONFIG.SUPER_GAIN_HIT);
    audio.kick();
  }

  /** Patada giratoria en el aire ("Batidora" — se carga con 3 planchas/agarres o combo Barrida+Agarre!) */
  private startHurricaneKick(p: PlayerEntity, dx: number, dy: number): void {
    const dirX = Math.abs(dx) + Math.abs(dy) > 0.1 ? dx : p.facing;
    const dirY = Math.abs(dx) + Math.abs(dy) > 0.1 ? dy : 0;
    const len = Math.hypot(dirX, dirY) || 1;
    p.state = 'hurricane';
    p.stateTimer = 0.54;
    p.tackleConnected = false;
    p.hurricaneUsedInJump = true;
    p.hurricaneBoostAwarded = false;
    p.hurricaneCharge = 0;
    p.hurricaneReady = false;
    p.z = Math.max(4, p.z);
    p.vz = 0;
    p.vx = (dirX / len) * (p.speed * 1.6);
    p.vy = (dirY / len) * (p.speed * 1.25);
    p.facing = p.vx >= 0 ? 1 : -1;
    audio.hurricane();
  }

  /** ¡Patada / Plancha Voladora en el aire (A sin balón): cae en picada derribando al rival! */
  private startAerialDive(p: PlayerEntity, dx: number, dy: number): void {
    const dirX = Math.abs(dx) + Math.abs(dy) > 0.1 ? dx : p.facing;
    const dirY = Math.abs(dx) + Math.abs(dy) > 0.1 ? dy : 0;
    const len = Math.hypot(dirX, dirY) || 1;
    p.state = 'dive';
    p.stateTimer = 0.42;
    p.tackleConnected = false;
    p.vx = (dirX / len) * (p.speed * 1.75);
    p.vy = (dirY / len) * (p.speed * 1.2);
    p.vz = -85;
    p.facing = p.vx >= 0 ? 1 : -1;
    audio.kick();
  }

  /** ¡Puño / Embestida Aérea (B sin balón en el aire cuando aún no está cargada la Batidora)! */
  private startAerialPunch(p: PlayerEntity, dx: number, dy: number): void {
    const dirX = Math.abs(dx) + Math.abs(dy) > 0.1 ? dx : p.facing;
    const dirY = Math.abs(dx) + Math.abs(dy) > 0.1 ? dy : 0;
    const len = Math.hypot(dirX, dirY) || 1;
    p.state = 'shoulder';
    p.stateTimer = 0.36;
    p.tackleConnected = false;
    p.vx = (dirX / len) * (p.speed * 1.55);
    p.vy = (dirY / len) * (p.speed * 1.15);
    p.vz = -45;
    p.facing = p.vx >= 0 ? 1 : -1;
    audio.tackle();
  }

  private passBall(passer: PlayerEntity, dx: number, dy: number, highCross: boolean): void {
    if (passer.isCaptain) {
      this.dribbleDashPassedToAlly[passer.teamIndex] = true;
    }
    const aimX = Math.abs(dx) + Math.abs(dy) > 0.1 ? dx : passer.facing;
    const aimY = Math.abs(dx) + Math.abs(dy) > 0.1 ? dy : 0;

    let bestMate: PlayerEntity | null = null;
    let bestScore = -Infinity;
    for (const mate of this.players) {
      if (mate.teamIndex !== passer.teamIndex || mate.id === passer.id || mate.koTimer > 0) continue;
      if (highCross && mate.isKeeper) continue;
      const vx = mate.x - passer.x;
      const vy = mate.y - passer.y;
      const dist = Math.hypot(vx, vy);
      if (dist < 10) continue;
      const dot = (vx * aimX + vy * aimY) / (dist * (Math.hypot(aimX, aimY) || 1));
      const score = dot * 120 - dist * 0.2;
      if (score > bestScore) {
        bestScore = score;
        bestMate = mate;
      }
    }

    if (bestMate) {
      this.passBallToTarget(passer, bestMate, highCross);
    } else {
      // Pase por bajo = raso y MUCHO más rápido; pase alto (2 toques C) = globo bombeado sobre defensas!
      const spd = highCross ? 125 : 255;
      const loft = highCross ? 215 : 16;
      this.releaseBall(passer, aimX * spd, aimY * spd, loft, null);
      this.addSuperCharge(passer.teamIndex, GAME_CONFIG.SUPER_GAIN_PASS);
      audio.pass();
    }
  }

  private passBallToTarget(passer: PlayerEntity, target: PlayerEntity, highCross = false): void {
    const vx = target.x - passer.x;
    const vy = target.y - passer.y;
    const dist = Math.hypot(vx, vy) || 1;
    let speed: number;
    let loft: number;
    if (passer.isKeeper && highCross) {
      // ¡Saque de meta MUY ALTO bombeado (~110px de altura) para cruzar líneas por arriba!
      loft = 295;
      const flightTime = (2 * loft) / GAME_CONFIG.GRAVITY; // ~1.48s
      speed = clamp(dist / flightTime, 105, 220);
    } else {
      // Pase por bajo = raso y MUCHO más veloz; pase alto (2 toques C) = globo alto más lento por encima!
      speed = highCross
        ? Math.min(142, Math.max(85, dist * 0.82))
        : Math.min(295, Math.max(195, dist * 1.75));
      loft = highCross ? 215 : 14;
    }
    this.releaseBall(passer, (vx / dist) * speed, (vy / dist) * speed, loft, null);
    passer.facing = vx >= 0 ? 1 : -1;
    passer.state = 'kick';
    passer.stateTimer = 0.24;
    this.addSuperCharge(passer.teamIndex, GAME_CONFIG.SUPER_GAIN_PASS);
    audio.pass();
  }

  /** ¡Pase de cabeza aéreo de primera! El defensa salta y te devuelve el balón sin esperar a que caiga al piso */
  private headerPassToTarget(passer: PlayerEntity, target: PlayerEntity, highPass = false): void {
    const vx = target.x - passer.x;
    const vy = target.y - passer.y;
    const dist = Math.hypot(vx, vy) || 1;
    const speed = highPass
      ? Math.min(165, Math.max(105, dist * 0.95))
      : Math.min(195, Math.max(125, dist * 1.18));
    const loft = highPass ? 155 : dist > 120 ? 85 : 52;

    this.releaseBall(passer, (vx / dist) * speed, (vy / dist) * speed, loft, null);
    this.ball.z = Math.max(12, this.ball.z);
    passer.facing = vx >= 0 ? 1 : -1;
    passer.z = Math.max(passer.z, 8);
    passer.vz = Math.max(passer.vz, 125);
    passer.vx = (vx / dist) * (passer.speed * 0.55);
    passer.vy = (vy / dist) * (passer.speed * 0.45);
    passer.state = 'header';
    passer.stateTimer = 0.4;
    passer.orderType = 'none';
    passer.orderTimer = 0;
    this.addSuperCharge(passer.teamIndex, GAME_CONFIG.SUPER_GAIN_PASS);
    this.spawnImpact(passer.x, passer.y, passer.z + 12, '#38bdf8', '#ffffff', 0.72, '', 0);
    audio.pass();
  }

  /** ¡Despeje largo y alto de emergencia cuando el arquero propio está inhabilitado! */
  private clearBallFar(p: PlayerEntity): void {
    const attackDir = this.getAttackDir(p.teamIndex);
    const sideBias = p.y < GAME_CONFIG.WORLD_H / 2 ? -0.22 : 0.22;
    const vx = attackDir * 245;
    const vy = (sideBias + (Math.random() - 0.5) * 0.2) * 140;
    const loft = 250; // ~78px de altura, despeja ~300px lejos del arco propio
    this.releaseBall(p, vx, vy, loft, null);
    p.facing = attackDir;
    p.state = 'kick';
    p.stateTimer = 0.28;
    audio.kick();
  }

  private shootBall(
    shooter: PlayerEntity,
    dx: number,
    dy: number,
    isSuper: boolean,
    isAerial: boolean,
    manualAim = false,
    extraHoldBonus = 0
  ): void {
    const attackDir = this.getAttackDir(shooter.teamIndex);
    const goalX = this.getTargetGoalX(shooter.teamIndex);
    const goalY = clamp(
      (GAME_CONFIG.GOAL_TOP + GAME_CONFIG.GOAL_BOTTOM) / 2 + dy * 28,
      GAME_CONFIG.GOAL_TOP + 8,
      GAME_CONFIG.GOAL_BOTTOM - 8
    );

    let dirX: number;
    let dirY: number;
    if (manualAim && !isSuper && Math.hypot(dx, dy) > 0.15) {
      // ¡PATEO MANUAL 360°! Sale exactamente en la dirección que arrastraste el dedo sobre B!
      dirX = dx;
      dirY = dy;
    } else {
      dirX = goalX - shooter.x;
      dirY = goalY - shooter.y;
    }
    const len = Math.hypot(dirX, dirY) || 1;
    dirX /= len;
    dirY /= len;

    shooter.facing = Math.abs(dirX) > 0.1 ? (dirX > 0 ? 1 : -1) : attackDir;
    shooter.state = 'kick';
    shooter.stateTimer = 0.26;
    shooter.stepsRun = 0;
    shooter.superReady = false;

    if (isSuper && this.canUseSuperShot(shooter, extraHoldBonus)) {
      this.superCharge[shooter.teamIndex] = 0;
      const rawCustomShot = shooter.teamIndex === 0 ? playerProfile.getEquippedSuperShotOverride() : null;
      // ¡El Tiro Corazón SOLO está habilitado para mujeres (♀) y el Tiro Cerveza SOLO para hombres (♂)!
      const customShot =
        (rawCustomShot === 'heart' && this.teamDivisions[shooter.teamIndex] !== 'female') ||
          (rawCustomShot === 'beer' && this.teamDivisions[shooter.teamIndex] !== 'male')
          ? null
          : rawCustomShot;
      // Si el tirador es un jugador fichado estrella, dispara su propio Súper Tiro especial!
      // Todos los tiros (incluidos Clásico y Fuego) son unisex excepto Corazón (♀) y Cerveza (♂)
      const superType: SuperShotType =
        shooter.recruitSuperShot && (!shooter.isCaptain || !customShot)
          ? shooter.recruitSuperShot
          : customShot ?? this.teams[shooter.teamIndex].superShot;
      let speed =
        superType === 'bowling'
          ? 155
          : superType === 'rocket' || superType === 'rhino'
            ? 120
            : superType === 'eagle'
              ? 365
              : superType === 'rock'
                ? 215
                : superType === 'mole'
                  ? 235
                  : superType === 'shark'
                    ? 240
                    : 250;
      const shotUpgraded =
        shooter.teamIndex === 0
          ? playerProfile.isSuperShotUpgraded(superType)
          : (this.teams[1].worldCups ?? 0) > 0;
      if (shotUpgraded && (superType === 'rocket' || superType === 'spiralbeam' || superType === 'eagle')) {
        speed = Math.round(speed * 1.22);
      }
      if (shotUpgraded && superType === 'unicorn') {
        // Mejora Unicornio: acelera a los aliados cercanos con la estela arcoíris!
        for (const ally of this.players) {
          if (ally.teamIndex === shooter.teamIndex && !ally.isKeeper && ally.koTimer <= 0) {
            ally.vx += dirX * 45;
            ally.vy += dirY * 25;
          }
        }
      }
      let vz =
        superType === 'shark' ||
          superType === 'rhino' ||
          superType === 'trex' ||
          superType === 'purpleflame' ||
          superType === 'rock' ||
          superType === 'water' ||
          superType === 'mole'
          ? 0
          : superType === 'phoenix'
            ? 145
            : superType === 'ufo'
              ? 95
              : isAerial
                ? 75
                : 55;

      // ¡Tiro Meteorito de Colombia: sube VERTICAL lento hasta el borde superior visible (sin salir de pantalla!) y baja en diagonal recta al arco!
      const meteorMaxZ = Math.max(48, shooter.y - this.camY - 18);
      if (superType === 'meteor') {
        speed = 0;
        vz = meteorMaxZ / 1.3;
      }

      this.releaseBall(shooter, dirX * speed, dirY * speed, vz, superType);
      this.ball.originX = shooter.x + dirX * 10;
      this.ball.originY = shooter.y;
      this.ball.superBaseDirX = dirX;
      this.ball.superBaseDirY = dirY;
      this.ball.superTimer = 0;
      this.superShotsFired[shooter.teamIndex] += 1;
      // Todos los Súper Tiros (incluido Fénix tras eclosionar) tienen 3 puntos base + 1 extra si completó 3 cargas efectivas
      // (orbes de Batidora + 1 carga oculta por cada 2 cargas de B sostenido, sin mostrarlo visualmente en los orbes!).
      // Hándicap Mundial: en Semifinal y Gran Final, la CPU recibe +1 punto oculto fortificado (4 puntos totales)!
      const bonusPts = Math.min(3, this.superPowerBonus[shooter.teamIndex] + extraHoldBonus);
      this.superPowerBonus[shooter.teamIndex] = 0;
      this.ball.superBonusLevel = bonusPts;
      const extraDamagePt = bonusPts >= 3 ? 1 : 0;
      const isCupLastTwo = shooter.teamIndex === 1 && this.cpuFortifiedSuper;
      this.ball.superHitsRemaining = 3 + extraDamagePt + (isCupLastTwo ? 1 : 0);
      this.ball.portalUsed = false;
      if (superType === 'phoenix') {
        this.ball.z = 2;
        this.ball.vx = 0;
        this.ball.vy = 0;
        this.ball.vz = 68;
      }
      if (superType === 'meteor') {
        // Guardar punto de impacto y techo máximo visible en pantalla!
        this.ball.meteorTargetX = goalX - attackDir * 12;
        this.ball.meteorTargetY = goalY;
        this.ball.meteorMaxZ = meteorMaxZ;
        this.ball.meteorDiveStarted = false;
      }
      this.keeperCutInTriggered = false;
      this.banner = null;
      this.shakeTimer = bonusPts >= 3 ? 0.42 : bonusPts === 2 ? 0.34 : bonusPts === 1 ? 0.28 : 0.22;
      const baseShotName = SUPER_SHOT_NAMES[superType];
      const shotName =
        bonusPts >= 3
          ? `${baseShotName} 👑+3`
          : bonusPts > 0
            ? `${baseShotName} ⚡+${bonusPts}`
            : baseShotName;
      const accentColor =
        bonusPts >= 3
          ? '#f43f5e'
          : superType === 'shark' || superType === 'portal'
            ? '#38bdf8'
            : superType === 'meteor' || superType === 'bomb' || superType === 'phoenix'
              ? '#f97316'
              : superType === 'lightning' || superType === 'thunder' || superType === 'bees' || superType === 'beer'
                ? '#fde047'
                : superType === 'freeze'
                  ? '#67e8f9'
                  : superType === 'rubik'
                    ? '#3b82f6'
                    : superType === 'tornado' || superType === 'trex' || superType === 'cactus' || superType === 'ufo'
                      ? '#22c55e'
                      : superType === 'heart' || superType === 'unicorn' || superType === 'disco'
                        ? '#ec4899'
                        : superType === 'octopus'
                          ? '#a855f7'
                          : superType === 'rhino'
                            ? '#94a3b8'
                            : '#ef4444';
      this.cutIn = {
        cosmetics: shooter.cosmetics,
        shotName,
        shout:
          bonusPts >= 3
            ? '¡ULTRA OVERDRIVE MÁXIMO!'
            : bonusPts === 2
              ? '¡MEGA PODER x2!'
              : getShoutForShot(baseShotName),
        accentColor,
        side: this.getTeamSide(shooter.teamIndex),
        timer: 1.35,
        duration: 1.35,
      };
      const impactText =
        bonusPts >= 3
          ? '👑 ULTRA OVERDRIVE +3!'
          : bonusPts === 2
            ? '⚡ MEGA SUPER +2!'
            : bonusPts === 1
              ? '🔥 SUPER +1!'
              : 'SUPER!';
      this.spawnImpact(
        shooter.x,
        shooter.y,
        shooter.z,
        bonusPts >= 3 ? '#f43f5e' : bonusPts === 2 ? '#38bdf8' : accentColor,
        '#fde047',
        bonusPts >= 3 ? 2.15 : bonusPts === 2 ? 1.85 : bonusPts === 1 ? 1.65 : 1.4,
        impactText,
        bonusPts >= 3 ? 0.11 : bonusPts === 2 ? 0.095 : 0.075
      );
      if (bonusPts > 0) {
        audio.superShotBoosted(bonusPts);
        if (superType === 'lightning' || superType === 'thunder') audio.thunder();
      } else if (superType === 'lightning' || superType === 'thunder') {
        audio.thunder();
      } else {
        audio.superShot();
      }
      audio.playSuperShotMusic(superType);
    } else {
      const speed = shooter.power + (isAerial ? 42 : 0);
      const vz = isAerial ? 88 : 68;
      this.releaseBall(shooter, dirX * speed, dirY * speed, vz, null);
      audio.kick();
    }
  }

  private releaseBall(
    p: PlayerEntity,
    vx: number,
    vy: number,
    vz: number,
    superType: SuperShotType | null
  ): void {
    // Seguridad anti-teletransporte: solo soltar si realmente posee el balón o está cerca en el aire
    const ownsBall = this.ball.ownerId === p.id;
    const nearBall = Math.hypot(this.ball.x - p.x, this.ball.y - p.y) < 52;
    if (!ownsBall && !nearBall) return;

    this.players.forEach((pl) => (pl.hasBall = false));
    p.stealCooldown = 0.24;
    this.ball.ownerId = null;
    this.ball.lastTouchTeam = p.teamIndex;
    this.ball.x = p.x + p.facing * 8;
    this.ball.y = p.y;
    this.ball.z = Math.max(2, p.z + 4);
    this.ball.vx = vx;
    this.ball.vy = vy;
    this.ball.vz = vz;
    this.ball.superType = superType;
    if (!superType) this.ball.superBonusLevel = 0;
    this.ball.trail = [];
    this.ball.pickupCooldown = 0.16;
    this.lastReleasedByPlayerId = p.id;
    this.lastReleasedLockTimer = 0.5;
  }

  private giveBallTo(p: PlayerEntity): void {
    const prevOwnerTeam = this.ball.lastTouchTeam;
    this.lastReleasedByPlayerId = null;
    this.lastReleasedLockTimer = 0;
    this.players.forEach((pl) => (pl.hasBall = false));
    p.hasBall = true;
    this.ball.ownerId = p.id;
    this.ball.lastTouchTeam = p.teamIndex;
    this.ball.superType = null;
    this.ball.trail = [];
    // Si el capitán pasó a un aliado y la recibe de vuelta -> reduce 5s la recarga del Driblado!
    if (p.isCaptain && prevOwnerTeam === p.teamIndex && this.dribbleDashPassedToAlly[p.teamIndex]) {
      this.dribbleDashPassedToAlly[p.teamIndex] = false;
      if (this.dribbleDashCooldown[p.teamIndex] > 0) {
        this.dribbleDashCooldown[p.teamIndex] = Math.max(0, this.dribbleDashCooldown[p.teamIndex] - 5.0);
        this.spawnImpact(p.x, p.y, p.z + 12, '#22c55e', '#bbf7d0', 0.9, '⚡ -5s DRIBLE', 0);
      }
    }
    // Sincronizar posición del balón al instante para evitar saltos/teletransportes
    this.ball.x = p.x + p.facing * (p.isKeeper ? 6 : 8);
    this.ball.y = p.y + 1;
    this.ball.z = p.isKeeper ? p.z + 11 : p.z;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.pickupCooldown = 0.12;
    // Al recibir un pase, el compañero de campo conduce el balón antes de pensar en pasar (nunca lo devuelve al instante!)
    if (!p.isCaptain && !p.isKeeper) {
      p.aiThinkTimer = Math.max(p.aiThinkTimer, 1.55);
    }
  }

  private getBallOwner(): PlayerEntity | null {
    if (this.ball.ownerId == null) return null;
    return this.players.find((p) => p.id === this.ball.ownerId) ?? null;
  }

  private updateAI(dt: number): void {
    const tactic = TACTICS.find((t) => t.id === this.tacticId) ?? TACTICS[1];
    const owner = this.getBallOwner();

    // Elegir qué jugador(es) de cada equipo persiguen la pelota (en Difícil/Leyenda la CPU hace DOBLE MARCA!)
    const chaserIds = new Set<number>();
    ([0, 1] as const).forEach((teamIdx) => {
      const maxChasers = teamIdx === 1 ? this.difficulty.chasers : 1;
      const candidates = this.players
        .filter((p) => {
          if (p.teamIndex !== teamIdx || p.isKeeper || this.isIncapacitated(p)) return false;
          if (teamIdx === 0 && p.isCaptain) return false;
          return true;
        })
        .sort(
          (a, b) =>
            Math.hypot(a.x - this.ball.x, a.y - this.ball.y) -
            Math.hypot(b.x - this.ball.x, b.y - this.ball.y)
        );
      for (let i = 0; i < Math.min(maxChasers, candidates.length); i++) {
        chaserIds.add(candidates[i].id);
      }
    });

    const keeperDownByTeam: [boolean, boolean] = [false, false];
    const keeperWeakOrMarked: [boolean, boolean] = [false, false];
    for (const k of this.players) {
      if (k.isKeeper && this.isIncapacitated(k)) {
        keeperDownByTeam[k.teamIndex] = true;
      }
      if (k.isKeeper && (k.keeperMarked || k.hp < k.maxHp)) {
        keeperWeakOrMarked[k.teamIndex] = true;
      }
    }

    // ¡Si el arquero NO tiene toda la vida (ej. 1 o 2 rayas) o está marcado y viene un Súper Tiro rival,
    // los 3 jugadores de campo más cercanos corren a la trayectoria para absorber puntos y salvar al arquero!
    const meteorShieldOrder = new Map<number, number>();
    if (this.ball.superType) {
      const defTeam: 0 | 1 = this.ball.lastTouchTeam === 0 ? 1 : 0;
      if (keeperWeakOrMarked[defTeam]) {
        const tx =
          this.ball.superType === 'meteor'
            ? (this.ball.meteorTargetX ?? this.getDefendGoalX(defTeam))
            : this.getDefendGoalX(defTeam) + this.getAttackDir(defTeam) * 54;
        const ty =
          this.ball.superType === 'meteor'
            ? (this.ball.meteorTargetY ?? (GAME_CONFIG.GOAL_TOP + GAME_CONFIG.GOAL_BOTTOM) / 2)
            : clamp(this.ball.y, GAME_CONFIG.GOAL_TOP + 6, GAME_CONFIG.GOAL_BOTTOM - 6);
        const candidates = this.players
          .filter(
            (pl) =>
              pl.teamIndex === defTeam &&
              !pl.isKeeper &&
              !(defTeam === 0 && pl.isCaptain) &&
              !this.isIncapacitated(pl)
          )
          .sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty));
        candidates.slice(0, 3).forEach((pl, rank) => meteorShieldOrder.set(pl.id, rank));
      }
    }

    // Si el arquero quedó inhabilitado (ej. dañado por un Súper Tiro), el defensa más cercano corre a cubrir la portería!
    const emergencyGoalieId: [number | null, number | null] = [null, null];
    ([0, 1] as const).forEach((teamIdx) => {
      if (!keeperDownByTeam[teamIdx]) return;
      const gX = this.getDefendGoalX(teamIdx);
      const gY = (GAME_CONFIG.GOAL_TOP + GAME_CONFIG.GOAL_BOTTOM) / 2;
      const defs = this.players
        .filter((d) => d.teamIndex === teamIdx && d.role === 'def' && !this.isIncapacitated(d))
        .sort((a, b) => Math.hypot(a.x - gX, a.y - gY) - Math.hypot(b.x - gX, b.y - gY));
      if (defs.length > 0) {
        emergencyGoalieId[teamIdx] = defs[0].id;
      }
    });

    for (const p of this.players) {
      if (p.teamIndex === 0 && p.isCaptain) continue;
      if (this.p2Controlled && p.teamIndex === 1 && p.isCaptain) continue;
      if (
        this.isIncapacitated(p) ||
        p.state === 'slide' ||
        p.state === 'shoulder' ||
        p.state === 'grabHold' ||
        p.state === 'dive'
      ) {
        continue;
      }

      p.aiThinkTimer -= dt;
      if (p.orderTimer > 0) {
        p.orderTimer -= dt;
        if (p.orderTimer <= 0) p.orderType = 'none';
      }

      if (p.isKeeper) {
        this.updateKeeperAI(p);
        continue;
      }

      // En Entrenamiento Libre, si los Dummies están en modo "Quietos", tanto los 2 dummies rivales como tu aliado
      // permanecen quietos por defecto (tu aliado solo se mueve si le das orden táctil o te devuelve el pase si se la pasas!).
      if (this.practiceMode && !this.practiceDummiesActive && !p.isCaptain) {
        if (p.teamIndex === 1 && p.koTimer > 1.8) p.koTimer = 1.8;
        if (p.teamIndex === 0 && p.hasBall) {
          // Si le pasaste el balón al aliado en entrenamiento, te lo devuelve limpio al capitán tras 0.5s!
          p.vx = 0;
          p.vy = 0;
          if (p.aiThinkTimer <= 0) {
            this.passBallToTarget(p, this.getUserCaptain(), false);
          }
          continue;
        }
        const hasTacticalOrder = p.teamIndex === 0 && p.tacticalTimer && p.tacticalTimer > 0;
        if (!hasTacticalOrder) {
          const distHome = Math.hypot(p.homeX - p.x, p.homeY - p.y);
          if (p.teamIndex === 1 && distHome > 26 && p.state === 'idle') {
            this.steerTowards(p, p.homeX, p.homeY, p.speed * 0.55);
          } else {
            p.vx *= 0.8;
            p.vy *= 0.8;
          }
          p.facing = p.teamIndex === 1 ? -1 : 1;
          continue;
        }
      }

      const attackDir = this.getAttackDir(p.teamIndex);
      const goalX = this.getTargetGoalX(p.teamIndex);
      const ownGoalX = this.getDefendGoalX(p.teamIndex);
      const ownKeeperDown = keeperDownByTeam[p.teamIndex];

      if (p.hasBall) {
        // ¡Si el arquero está inhabilitado y el defensa recupera en zona propia -> DESPEJA LEJOS!
        const distOwnGoal = Math.abs(ownGoalX - p.x);
        if (ownKeeperDown && distOwnGoal < 215 && (p.role === 'def' || distOwnGoal < 150)) {
          const rivalClose = this.players.some(
            (opp) =>
              opp.teamIndex !== p.teamIndex &&
              !this.isIncapacitated(opp) &&
              Math.hypot(opp.x - p.x, opp.y - p.y) < 110
          );
          if (rivalClose || distOwnGoal < 145 || p.aiThinkTimer <= 0.15) {
            this.clearBallFar(p);
            p.aiThinkTimer = 0.45;
            continue;
          }
        }

        // El que lleva el balón corre más lento (0.78x) que los jugadores sin balón
        const targetX = goalX - attackDir * 40;
        const targetY = (GAME_CONFIG.GOAL_TOP + GAME_CONFIG.GOAL_BOTTOM) / 2;
        this.steerTowards(p, targetX, targetY, p.speed * 0.78);

        // ¡SOLO los jugadores principales (capitanes) cargan el Súper Tiro corriendo con el balón!
        if (p.isCaptain && p.teamIndex === 1 && !this.p2Controlled) {
          const spd = Math.hypot(p.vx, p.vy);
          if (spd > 18 && p.z <= 0.1) {
            this.dribbleHoldTime[1] += dt;
            const escalate = 1 + Math.min(2.6, this.dribbleHoldTime[1] * 0.48);
            const diffChargeBoost = 1 + this.difficulty.skillRate * 0.55;
            this.addSuperCharge(1, GAME_CONFIG.SUPER_GAIN_DRIBBLE_PER_SEC * escalate * diffChargeBoost * dt);
          }
        }

        if (p.aiThinkTimer <= 0) {
          p.aiThinkTimer =
            p.teamIndex === 1
              ? this.difficulty.thinkMin + Math.random() * this.difficulty.thinkRand
              : 0.65 + Math.random() * 0.4;
          const distGoal = Math.abs(goalX - p.x);

          if (p.teamIndex === 0) {
            // Compañero del usuario: avanza con el balón; dispara cerca del arco y solo devuelve el pase si lo presionan o el capitán está más adelantado!
            if (distGoal < 125) {
              const useSuper = this.canUseSuperShot(p);
              this.shootBall(p, attackDir, 0, useSuper, false);
            } else {
              const cap = this.getUserCaptain();
              const pressured = this.players.some(
                (opp) =>
                  opp.teamIndex !== p.teamIndex &&
                  !this.isIncapacitated(opp) &&
                  Math.hypot(opp.x - p.x, opp.y - p.y) < 48
              );
              const capAhead =
                attackDir === 1 ? cap.x > p.x + 28 : cap.x < p.x - 28;
              if (
                !this.isIncapacitated(cap) &&
                Math.hypot(cap.x - p.x, cap.y - p.y) < 210 &&
                (pressured || (capAhead && Math.random() < tactic.passRate * 0.55))
              ) {
                const capInAttackBox = Math.abs(goalX - cap.x) < 250;
                const wantHigh = capInAttackBox && Math.random() < 0.45;
                this.passBallToTarget(p, cap, wantHigh);
              }
            }
          } else {
            // CPU con balón: ¡si el arquero está KO o fuera del arco, patea DIRECTO AL ARCO buscando el gol!
            const oppKeeper = this.players.find((k) => k.isKeeper && k.teamIndex !== p.teamIndex);
            const openGoal =
              !oppKeeper ||
              oppKeeper.koTimer > 0 ||
              Math.abs(oppKeeper.x - goalX) > 32;

            if (openGoal && distGoal < 290) {
              const useSuper = this.canUseSuperShot(p) && distGoal < 290;
              this.shootBall(p, attackDir, 0, useSuper, false);
            } else if (this.canUseSuperShot(p) && distGoal < 315) {
              const goalMidY = (GAME_CONFIG.GOAL_TOP + GAME_CONFIG.GOAL_BOTTOM) / 2;
              const smartAim = oppKeeper && oppKeeper.y > goalMidY ? -0.28 : 0.28;
              this.shootBall(p, attackDir, smartAim, true, false);
            } else if (distGoal < 195) {
              // Apuntar limpio al rincón contrario al arquero dentro de los palos (sin patear a lo loco a los jugadores!)
              const goalMidY = (GAME_CONFIG.GOAL_TOP + GAME_CONFIG.GOAL_BOTTOM) / 2;
              const cornerDir = oppKeeper && oppKeeper.y > goalMidY ? -0.35 : 0.35;
              this.shootBall(p, attackDir, cornerDir, false, false);
            } else {
              const mates = this.players.filter(
                (m) =>
                  m.teamIndex === 1 &&
                  m.id !== p.id &&
                  !m.isKeeper &&
                  !this.isIncapacitated(m) &&
                  (attackDir === 1 ? m.x > p.x - 10 : m.x < p.x + 10)
              );
              const dangerNearby = this.players.some(
                (u) => u.teamIndex === 0 && !this.isIncapacitated(u) && Math.hypot(u.x - p.x, u.y - p.y) < 42
              );
              if (mates.length > 0 && (dangerNearby || Math.random() < 0.4 + this.difficulty.skillRate * 0.3)) {
                const target = mates[Math.floor(Math.random() * mates.length)];
                const isCross = Math.abs(goalX - target.x) < 185 && Math.random() < this.difficulty.skillRate;
                this.passBallToTarget(p, target, isCross);
              }
            }
          }
        }
        continue;
      }

      // ¡ORDEN TÁCTICA TÁCTIL DEL USUARIO! Si el usuario le marcó un punto en la cancha, corre directo hacia allá!
      if (
        p.teamIndex === 0 &&
        !p.hasBall &&
        p.tacticalTimer &&
        p.tacticalTimer > 0 &&
        p.tacticalTargetX !== undefined &&
        p.tacticalTargetY !== undefined
      ) {
        p.tacticalTimer = Math.max(0, p.tacticalTimer - dt);
        const distTarget = Math.hypot(p.tacticalTargetX - p.x, p.tacticalTargetY - p.y);
        if (distTarget > 9) {
          this.steerTowards(p, p.tacticalTargetX, p.tacticalTargetY, p.speed * 1.15);
        } else {
          // Llegó al destino: sostiene la posición un momento mirando al balón listo para recibir pase!
          p.vx *= 0.8;
          p.vy *= 0.8;
          p.facing = this.ball.x >= p.x ? 1 : -1;
          if (p.tacticalTimer > 1.8) p.tacticalTimer = 1.8;
        }
        if (p.tacticalTimer <= 0) {
          p.tacticalTargetX = undefined;
          p.tacticalTargetY = undefined;
        }
        continue;
      }

      // ¡Defensa heroica contra TIRO METEORITO!
      // 1) Si el arquero está MARCADO (morado), los 3 jugadores de campo más cercanos al arco corren en fila al punto exacto de caída para frenarlo entre 3!
      // 2) Otros rivales que estén pegados mientras sube saltan a intentar frenarlo arriba.
      if (this.ball.superType && this.ball.lastTouchTeam !== p.teamIndex) {
        const shieldRank = meteorShieldOrder.get(p.id);
        if (shieldRank !== undefined) {
          const isMet = this.ball.superType === 'meteor';
          const tx = isMet
            ? (this.ball.meteorTargetX ?? ownGoalX + attackDir * 14)
            : ownGoalX + attackDir * (26 + shieldRank * 14);
          const ty = isMet
            ? (this.ball.meteorTargetY ?? (GAME_CONFIG.GOAL_TOP + GAME_CONFIG.GOAL_BOTTOM) / 2)
            : clamp(this.ball.y, GAME_CONFIG.GOAL_TOP + 6, GAME_CONFIG.GOAL_BOTTOM - 6);
          const offsetX = isMet ? attackDir * (2 + shieldRank * 7) : 0;
          this.steerTowards(p, tx + offsetX, ty, p.speed * 1.45);
          continue;
        }
      }
      if (this.ball.superType === 'meteor' && this.ball.lastTouchTeam !== p.teamIndex) {
        const distToMeteor = Math.hypot(p.x - this.ball.x, p.y - this.ball.y);
        if (!this.ball.meteorDiveStarted && distToMeteor < 72) {
          this.steerTowards(p, this.ball.x, this.ball.y, p.speed * 1.2);
          if (distToMeteor < 26 && p.z <= 0.5 && this.ball.z > 8 && this.ball.z < 46) {
            p.vz = GAME_CONFIG.PLAYER_JUMP_VEL;
            p.state = 'jump';
            audio.jump();
          }
          continue;
        }
      }

      // ¡Emergencia: si un Súper Tiro (o golpe) dejó al arquero inhabilitado, un defensa corre a la portería a defenderla!
      if (ownKeeperDown && p.id === emergencyGoalieId[p.teamIndex]) {
        const goalLineX = ownGoalX + attackDir * 14;
        const ballRightInFront =
          owner === null && Math.hypot(this.ball.x - p.x, this.ball.y - p.y) < 42 && Math.abs(this.ball.x - ownGoalX) < 85;
        if (ballRightInFront) {
          this.steerTowards(p, this.ball.x, this.ball.y, p.speed * 1.2);
        } else {
          const coverY = clamp(this.ball.y, GAME_CONFIG.GOAL_TOP + 8, GAME_CONFIG.GOAL_BOTTOM - 8);
          this.steerTowards(p, goalLineX, coverY, p.speed * 1.18);
        }
        p.facing = attackDir;
        continue;
      }

      // El otro defensa, si el balón anda suelto cerca del área con arquero caído, corre a despejarlo lejos!
      if (ownKeeperDown && p.role === 'def' && owner === null && Math.abs(ownGoalX - this.ball.x) < 190) {
        this.steerTowards(p, this.ball.x, this.ball.y, p.speed * 1.12);
        continue;
      }

      // ¡Defensa heroica contra tu Súper Tiro en Difícil/Leyenda: los defensas CPU se cruzan en la trayectoria!
      if (
        p.teamIndex === 1 &&
        this.difficulty.interceptSuper &&
        this.ball.superType &&
        this.ball.lastTouchTeam === 0
      ) {
        const cpuGoalX = this.getDefendGoalX(1);
        const betweenBallAndGoal =
          (this.ball.x < p.x && p.x < cpuGoalX) || (cpuGoalX < p.x && p.x < this.ball.x);
        if (betweenBallAndGoal && Math.abs(p.x - this.ball.x) < 180) {
          this.steerTowards(p, p.x, this.ball.y, p.speed * 1.12);
          continue;
        }
      }

      // Si el usuario le pidió pase a este compañero mientras el balón viene en el aire -> ¡corre y lo CABECEA de primera!
      if (
        p.orderType === 'pass' &&
        this.ball.ownerId === null &&
        !this.ball.superType &&
        !p.isKeeper
      ) {
        const dBall = Math.hypot(this.ball.x - p.x, this.ball.y - p.y);
        const cap = this.players.find((pl) => pl.teamIndex === p.teamIndex && pl.isCaptain);
        if (dBall < 40 && this.ball.z < 54 && this.ball.pickupCooldown <= 0 && cap && !this.isIncapacitated(cap)) {
          this.headerPassToTarget(p, cap, false);
          continue;
        }
        this.steerTowards(p, this.ball.x, this.ball.y, p.speed * 1.04);
        continue;
      }

      // Si viene un balón alto cerca de un atacante CPU -> ¡salta a conectar CABEZAZO!
      if (
        p.teamIndex === 1 &&
        this.ball.ownerId === null &&
        this.ball.z > 12 &&
        p.z <= 0.5 &&
        Math.hypot(p.x - this.ball.x, p.y - this.ball.y) < 34 &&
        Math.random() < this.difficulty.skillRate
      ) {
        p.vz = GAME_CONFIG.PLAYER_JUMP_VEL;
        p.state = 'jump';
        audio.jump();
        continue;
      }

      // Sin balón: presionar si es el perseguidor más cercano o recibió orden
      // ¡Si el arquero rival tiene el balón en sus manos, NINGÚN jugador IA va a intentar quitárselo (evita que se estrellen y queden KO)!
      const oppKeeperHasBall = Boolean(owner && owner.isKeeper && owner.teamIndex !== p.teamIndex);
      if (oppKeeperHasBall && owner) {
        // Se repliegan fuera del área rival para marcar el saque en vez de estrellarse con el arquero!
        const safeLineX = owner.x - attackDir * 95;
        const retreatX = attackDir === 1 ? Math.min(p.homeX, safeLineX) : Math.max(p.homeX, safeLineX);
        const tx = clamp(retreatX, GAME_CONFIG.FIELD_LEFT + 34, GAME_CONFIG.FIELD_RIGHT - 34);
        const ty = clamp(p.homeY, GAME_CONFIG.FIELD_TOP + 18, GAME_CONFIG.FIELD_BOTTOM - 18);
        this.steerTowards(p, tx, ty, p.speed * 0.92);
        continue;
      }

      const isChaser = chaserIds.has(p.id) || p.orderType === 'press';
      if (isChaser && (!owner || owner.teamIndex !== p.teamIndex)) {
        this.steerTowards(p, this.ball.x, this.ball.y, p.speed * (p.teamIndex === 1 ? 0.96 : 0.88));

        // Intentar barrida / agarrón / batidora si está cerca del rival con balón
        if (owner && owner.teamIndex !== p.teamIndex && p.aiThinkTimer <= 0) {
          const dOwner = Math.hypot(owner.x - p.x, owner.y - p.y);
          const aggr = p.teamIndex === 0 ? tactic.pressAggression : this.difficulty.pressAggression;
          if (dOwner < 36 && Math.random() < aggr) {
            p.aiThinkTimer = p.teamIndex === 1 ? this.difficulty.thinkMin + 0.35 : 0.95;
            if (p.teamIndex === 1 && p.hurricaneReady && dOwner < 28 && p.z <= 0.5 && Math.random() < this.difficulty.skillRate * 0.45) {
              // ¡La CPU solo puede lanzar Patada Batidora cuando TAMBIÉN la ha cargado con 3 golpes o combo!
              p.vz = GAME_CONFIG.PLAYER_JUMP_VEL;
              p.z = 10;
              this.startHurricaneKick(p, owner.x - p.x, owner.y - p.y);
            } else if (dOwner > 18) {
              this.startSlideTackle(p, owner.x - p.x, owner.y - p.y);
            } else {
              this.startShoulderTackle(p, owner.x - p.x, owner.y - p.y);
            }
          }
        }
      } else {
        // ¡Desmarque inteligente buscando ESPACIOS LIBRES para recibir pase!
        const bias = p.teamIndex === 0 ? tactic.forwardBias * attackDir : 0;
        const teamHasBall = owner !== null && owner.teamIndex === p.teamIndex;
        const ballShift = (this.ball.x - GAME_CONFIG.WORLD_W / 2) * 0.52;

        // Si nuestro equipo tiene el balón (o nuestro arquero va a sacar), adelantarse y abrir la cancha!
        const pushUp = teamHasBall ? attackDir * (owner?.isKeeper ? 95 : 58) : 0;
        let tx = p.homeX + ballShift + bias + pushUp;
        let ty = p.homeY + (this.ball.y - GAME_CONFIG.WORLD_H / 2) * 0.22;

        // Separarse de rivales cercanos buscando hueco libre para pase
        if (teamHasBall) {
          let repelX = 0;
          let repelY = 0;
          for (const opp of this.players) {
            if (opp.teamIndex === p.teamIndex || opp.koTimer > 0) continue;
            const dx = p.x - opp.x;
            const dy = p.y - opp.y;
            const d = Math.hypot(dx, dy);
            if (d < 68 && d > 1) {
              const force = (68 - d) / 68;
              repelX += (dx / d) * force * 42;
              repelY += (dy / d) * force * 52;
            }
          }
          // También evitar amontonarse con el portador del balón
          if (owner) {
            const dOwn = Math.hypot(p.x - owner.x, p.y - owner.y);
            if (dOwn < 55 && dOwn > 1) {
              repelX += ((p.x - owner.x) / dOwn) * 35;
              repelY += ((p.y - owner.y) / dOwn) * 45;
            }
          }
          tx += repelX;
          ty += repelY;
        }

        tx = clamp(tx, GAME_CONFIG.FIELD_LEFT + 34, GAME_CONFIG.FIELD_RIGHT - 34);
        ty = clamp(ty, GAME_CONFIG.FIELD_TOP + 18, GAME_CONFIG.FIELD_BOTTOM - 18);
        this.steerTowards(p, tx, ty, p.speed * (teamHasBall ? 0.94 : 0.82));
      }
    }
  }

  private updateKeeperAI(gk: PlayerEntity): void {
    const attackDir = this.getAttackDir(gk.teamIndex);
    const goalLineX = this.getDefendGoalX(gk.teamIndex) + attackDir * 14;
    if (gk.hasBall) {
      gk.vx = 0;
      gk.vy = 0;
      gk.facing = attackDir;
      // Espera ~1.65s para que sus compañeros se abran y busquen espacio libre, luego saca ALTO!
      if (gk.aiThinkTimer <= 0) {
        gk.aiThinkTimer = 1.65;
        const mates =
          this.practiceMode && !this.practiceDummiesActive
            ? []
            : this.players.filter(
              (m) => m.teamIndex === gk.teamIndex && !m.isKeeper && m.koTimer <= 0
            );
        if (mates.length > 0) {
          // Evaluar qué compañero tiene MÁS espacio libre (más lejos del rival más cercano)
          let bestTarget = mates[0];
          let bestOpenScore = -Infinity;
          for (const m of mates) {
            let minOppDist = 999;
            for (const opp of this.players) {
              if (opp.teamIndex === gk.teamIndex || opp.koTimer > 0) continue;
              const d = Math.hypot(m.x - opp.x, m.y - opp.y);
              if (d < minOppDist) minOppDist = d;
            }
            const captainBonus = gk.teamIndex === 0 && m.isCaptain ? 18 : 0;
            const score = minOppDist + captainBonus;
            if (score > bestOpenScore) {
              bestOpenScore = score;
              bestTarget = m;
            }
          }
          // Saque ALTO bombeado para pasar por encima de rivales sin que lo intercepten fácil!
          this.passBallToTarget(gk, bestTarget, true);
        } else {
          // Modo Entrenamiento Libre (o sin compañeros activos): despeja el balón hacia la mitad de la cancha!
          const midX = (GAME_CONFIG.FIELD_LEFT + GAME_CONFIG.FIELD_RIGHT) * 0.5;
          const midY = (GAME_CONFIG.FIELD_TOP + GAME_CONFIG.FIELD_BOTTOM) * 0.5;
          const dx = midX - gk.x;
          const dy = midY - gk.y;
          const dist = Math.hypot(dx, dy) || 1;
          const loft = 165;
          const flightTime = (2 * loft) / GAME_CONFIG.GRAVITY;
          const speed = clamp(dist / flightTime, 120, 230);
          this.releaseBall(gk, (dx / dist) * speed, (dy / dist) * speed, loft, null);
          gk.state = 'kick';
          gk.stateTimer = 0.24;
          audio.kick();
        }
      }
      return;
    }

    // Predicción de trayectoria: en tiros ondulantes (Corazón, Dragón, Unicornio, Pulpo, etc.) sigue SIEMPRE la Y real del balón
    // para que nunca salte hacia arriba dejando el arco vacío!
    const isWavingSuper =
      this.ball.superType === 'heart' ||
      this.ball.superType === 'beer' ||
      this.ball.superType === 'dragon' ||
      this.ball.superType === 'unicorn' ||
      this.ball.superType === 'octopus' ||
      this.ball.superType === 'bees' ||
      this.ball.superType === 'phoenix' ||
      this.ball.superType === 'tornado' ||
      this.ball.superType === 'portal' ||
      this.ball.superType === 'disco';

    let predictedY = this.ball.y;
    const comingTowardsGoal =
      (attackDir === 1 && this.ball.vx < -25) ||
      (attackDir === -1 && this.ball.vx > 25);
    const ballSpeed = Math.hypot(this.ball.vx, this.ball.vy);
    const distXToGoal = Math.abs(goalLineX - this.ball.x);
    let timeToGoal = 99;

    if (comingTowardsGoal && this.ball.ownerId == null) {
      timeToGoal = distXToGoal / Math.max(40, Math.abs(this.ball.vx));
      if (!isWavingSuper && timeToGoal < 0.85) {
        predictedY = this.ball.y + this.ball.vy * timeToGoal;
      }
    }

    const defendGoalX = this.getDefendGoalX(gk.teamIndex);
    const ballInPenaltyBox =
      Math.abs(this.ball.x - defendGoalX) <= 72 &&
      this.ball.y >= GAME_CONFIG.GOAL_TOP - 28 &&
      this.ball.y <= GAME_CONFIG.GOAL_BOTTOM + 28;

    // ¡SI UN RIVAL ENTRA AL ÁREA DEL PORTERO CON EL BALÓN -> EL ARQUERO SALE A POR ÉL, LE QUITA EL BALÓN Y LO MANDA A VOLAR!
    const ballOwner = this.getBallOwner();
    if (
      ballOwner &&
      ballOwner.teamIndex !== gk.teamIndex &&
      !ballOwner.isKeeper &&
      Math.abs(ballOwner.x - defendGoalX) <= 70 &&
      ballOwner.y >= GAME_CONFIG.GOAL_TOP - 24 &&
      ballOwner.y <= GAME_CONFIG.GOAL_BOTTOM + 24
    ) {
      const rushX = clamp(
        ballOwner.x,
        Math.min(defendGoalX + attackDir * 8, defendGoalX + attackDir * 68),
        Math.max(defendGoalX + attackDir * 8, defendGoalX + attackDir * 68)
      );
      const rushY = clamp(ballOwner.y, GAME_CONFIG.GOAL_TOP - 22, GAME_CONFIG.GOAL_BOTTOM + 22);
      this.steerTowards(gk, rushX, rushY, gk.speed * 1.48);
      gk.facing = attackDir;

      // Al alcanzarlo dentro del área: ¡le quita el balón y manda a volar a los rivales cercanos (el arquero es intocable)!
      if (Math.hypot(ballOwner.x - gk.x, ballOwner.y - gk.y) < 20) {
        this.giveBallTo(gk);
        gk.aiThinkTimer = 1.65;
        gk.flashTimer = 0.4;
        this.shakeTimer = Math.max(this.shakeTimer, 0.18);
        for (const opp of this.players) {
          if (opp.teamIndex === gk.teamIndex || opp.isKeeper || opp.koTimer > 0) continue;
          if (Math.hypot(opp.x - gk.x, opp.y - gk.y) < 28) {
            opp.vz = 165;
            this.damagePlayer(opp, 34, attackDir * 155, (opp.y - gk.y) * 3.5, gk.teamIndex);
          }
        }
        this.spawnImpact(gk.x + attackDir * 6, gk.y, 10, '#38bdf8', '#fde047', 1.25, '¡MI ÁREA!', 0.05);
        audio.tackle();
      }
      return;
    }

    const targetY = clamp(
      predictedY,
      GAME_CONFIG.GOAL_TOP + 6,
      GAME_CONFIG.GOAL_BOTTOM - 6
    );

    // ¡ESTIRADA ACROBÁTICA DE PALO A PALO!
    // Si el arquero solo tiene 1 carga de salud (<= 34% HP), NO puede tirarse a los palos: solo corre a tapar!
    const canDiveToPosts = gk.hp / Math.max(1, gk.maxHp) > 0.34;
    const isIncomingShot =
      comingTowardsGoal &&
      this.ball.ownerId == null &&
      (ballSpeed > 78 || Boolean(this.ball.superType)) &&
      timeToGoal < 1.0 &&
      distXToGoal < 255 &&
      predictedY >= GAME_CONFIG.GOAL_TOP - 16 &&
      predictedY <= GAME_CONFIG.GOAL_BOTTOM + 16;

    const lateralGap = targetY - gk.y;
    const isSuperIncoming = Boolean(this.ball.superType);
    const isFastShot = ballSpeed > 105 || isSuperIncoming;
    const wantDive =
      canDiveToPosts &&
      isIncomingShot &&
      isFastShot &&
      gk.z <= 2 &&
      ((isSuperIncoming && distXToGoal < 155 && timeToGoal < 0.62 && Math.abs(lateralGap) >= 8) ||
        (distXToGoal < 135 && timeToGoal < 0.48 && Math.abs(lateralGap) >= 12));

    if (wantDive) {
      const diveDirY = Math.sign(lateralGap) || (targetY > (GAME_CONFIG.GOAL_TOP + GAME_CONFIG.GOAL_BOTTOM) / 2 ? 1 : -1);
      const diveSpeed = clamp(
        Math.abs(lateralGap) / Math.max(0.16, Math.min(0.28, timeToGoal)),
        105,
        235
      );
      gk.state = 'dive';
      gk.stateTimer = 0.48;
      gk.vx = clamp((goalLineX - gk.x) * 2.6, -48, 48);
      gk.vy = diveDirY * diveSpeed;
      gk.vz = 86;
      gk.facing = attackDir;
      audio.jump();
      return;
    }

    // En tiros ondulantes (Corazón, Dragón, etc.), si no se tiró aún, persigue directamente la Y del balón a máxima velocidad!
    if (isWavingSuper && comingTowardsGoal && this.ball.ownerId == null) {
      const trackY = clamp(this.ball.y, GAME_CONFIG.GOAL_TOP + 5, GAME_CONFIG.GOAL_BOTTOM - 5);
      this.steerTowards(gk, goalLineX, trackY, gk.speed * 1.75);
      gk.facing = attackDir;
      return;
    }

    // Si viene un remate normal o cercano, el arquero corre firme hacia la Y del balón sin tirarse al vacío!
    if (isIncomingShot) {
      const cutAngleX = goalLineX + attackDir * 10;
      this.steerTowards(gk, cutAngleX, targetY, gk.speed * 1.58);
      gk.facing = attackDir;
      return;
    }

    // ¡Si el balón anda suelto dentro de su área (y no es Súper Tiro rival), el arquero SALE a cogerlo con la mano!
    const isEnemySuper = Boolean(this.ball.superType && this.ball.lastTouchTeam !== gk.teamIndex);
    if (ballInPenaltyBox && this.ball.ownerId == null && !isEnemySuper && this.ball.z < 36) {
      const rushX = clamp(
        this.ball.x,
        Math.min(defendGoalX + attackDir * 8, defendGoalX + attackDir * 68),
        Math.max(defendGoalX + attackDir * 8, defendGoalX + attackDir * 68)
      );
      const rushY = clamp(this.ball.y, GAME_CONFIG.GOAL_TOP - 24, GAME_CONFIG.GOAL_BOTTOM + 24);
      this.steerTowards(gk, rushX, rushY, gk.speed * 1.25);
      gk.facing = attackDir;
      return;
    }

    this.steerTowards(gk, goalLineX, targetY, gk.speed * 1.22);
    gk.facing = attackDir;
  }

  private steerTowards(p: PlayerEntity, tx: number, ty: number, speed: number): void {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const dist = Math.hypot(dx, dy);
    const inPit = p.z <= 2 && !p.isKeeper && this.getSandPitAt(p.x, p.y) !== null;
    const effectiveSpeed = inPit ? speed * 0.82 : speed;

    // Zona muerta con histéresis: si la IA ya está quieta esperando el balón, no da micro-pasitos nerviosos (< 9px)!
    const stopDist = p.state === 'run' ? 5 : 9.5;
    if (dist < stopDist) {
      if (this.pitch.id === 'ice') {
        p.vx *= 0.965;
        p.vy *= 0.965;
      } else {
        p.vx *= 0.62;
        p.vy *= 0.62;
        if (Math.hypot(p.vx, p.vy) < 6) {
          p.vx = 0;
          p.vy = 0;
        }
      }
      return;
    }

    // Llegada suave + interpolación de velocidad para que la carrera de 8 cuadros se vea SIEMPRE fluida sin "pulsitos"!
    const arriveScale = dist < 24 ? clamp((dist - 4) / 20, 0.42, 1) : 1;
    const desiredVx = (dx / dist) * effectiveSpeed * arriveScale;
    const desiredVy = (dy / dist) * effectiveSpeed * arriveScale;
    if (this.pitch.id === 'ice') {
      // También la IA patina y derrapa en la Pista de Hielo!
      p.vx += (desiredVx - p.vx) * 0.055;
      p.vy += (desiredVy - p.vy) * 0.055;
    } else {
      p.vx += (desiredVx - p.vx) * 0.28;
      p.vy += (desiredVy - p.vy) * 0.28;
    }
    if (Math.abs(dx) > 4) p.facing = dx > 0 ? 1 : -1;
  }

  private updatePlayers(dt: number): void {
    for (const p of this.players) {
      p.animTime += dt;
      if (p.flashTimer > 0) p.flashTimer = Math.max(0, p.flashTimer - dt);
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.isCaptain && this.dribbleDashCooldown[p.teamIndex] > 0) {
        this.dribbleDashCooldown[p.teamIndex] = Math.max(0, this.dribbleDashCooldown[p.teamIndex] - dt);
      }
      if (p.isCaptain && this.ballJumpCooldown[p.teamIndex] > 0) {
        this.ballJumpCooldown[p.teamIndex] = Math.max(0, this.ballJumpCooldown[p.teamIndex] - dt);
      }
      p.grabChargeRatio =
        p.isCaptain && this.grabChargeState[p.teamIndex].active
          ? Math.min(1, this.grabChargeState[p.teamIndex].chargeTime / 0.95)
          : 0;
      p.slideChargeRatio =
        p.isCaptain && this.slideChargeState[p.teamIndex].active
          ? Math.min(1, this.slideChargeState[p.teamIndex].chargeTime / 0.95)
          : 0;
      if (p.callPassTimer > 0) p.callPassTimer = Math.max(0, p.callPassTimer - dt);
      if (p.emoteTimer && p.emoteTimer > 0) {
        p.emoteTimer = Math.max(0, p.emoteTimer - dt);
        if (p.emoteTimer <= 0) p.emoteText = undefined;
      }
      if (p.stealCooldown > 0) p.stealCooldown = Math.max(0, p.stealCooldown - dt);
      if (p.rockCooldown > 0) p.rockCooldown = Math.max(0, p.rockCooldown - dt);
      if (p.tornadoCooldown > 0) p.tornadoCooldown = Math.max(0, p.tornadoCooldown - dt);

      // Regeneración pasiva de resistencia del arquero: recupera 1 raya (+30 HP) cada 20s (¡15s si es Arquero Épico!)
      if (p.isKeeper && p.koTimer <= 0 && p.hp > 0 && p.hp < p.maxHp) {
        this.keeperRegenTimer[p.teamIndex] += dt;
        const regenSec = p.recruitTrait === 'keeper' ? 15 : 20;
        if (this.keeperRegenTimer[p.teamIndex] >= regenSec) {
          this.keeperRegenTimer[p.teamIndex] = 0;
          p.hp = Math.min(p.maxHp, p.hp + 30);
          p.flashTimer = 0.25;
        }
      } else if (p.isKeeper && p.hp >= p.maxHp) {
        this.keeperRegenTimer[p.teamIndex] = 0;
      }
      if (p.comboTimer > 0) p.comboTimer = Math.max(0, p.comboTimer - dt);

      // Congelado por Tiro Congelador -> quieto en cubo de hielo!
      if (p.frozenTimer > 0) {
        p.frozenTimer = Math.max(0, p.frozenTimer - dt);
        p.vx = 0;
        p.vy = 0;
        p.state = 'idle';
        continue;
      }

      // Stun de 3 segundos con piso de Cubo de Rubik 3x3 alrededor del jugador (Mejora Nv.2 Tiro Rubik)!
      if (p.rubikStunTimer > 0) {
        p.rubikStunTimer = Math.max(0, p.rubikStunTimer - dt);
        p.vx = 0;
        p.vy = 0;
        p.state = 'hurt';
        if (p.rubikStunTimer <= 0) {
          p.state = 'idle';
          p.stateTimer = 0;
        }
        continue;
      }

      // Electrocutado por rayo en charco -> inmovilizado 3 segundos temblando!
      if (p.shockTimer > 0) {
        p.shockTimer = Math.max(0, p.shockTimer - dt);
        p.vx = 0;
        p.vy = 0;
        p.state = 'hurt';
        if (p.shockTimer <= 0) {
          p.state = 'idle';
          p.stateTimer = 0;
        }
        continue;
      }

      // Seguro anti-bug: ningún jugador puede quedarse jugando con 0 rayas (sin estar lanzado o KO)
      if (p.hp <= 0 && p.koTimer <= 0 && p.state !== 'thrown' && p.state !== 'grabbed') {
        p.koTimer = GAME_CONFIG.KO_DURATION;
        p.state = 'ko';
        p.hasBall = false;
        if (this.ball.ownerId === p.id) this.ball.ownerId = null;
      }

      // Estado KO (sale volando por los aires con ojos brotados y rebota en el piso y muros!)
      if (p.koTimer > 0) {
        p.koTimer -= dt * (p.recruitTrait === 'medic' ? 1.65 : 1);
        p.state = 'ko';
        p.vx *= 0.92;
        p.vy *= 0.92;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.z > 0 || p.vz > 0) {
          p.z += p.vz * dt;
          p.vz -= GAME_CONFIG.GRAVITY * dt;
          if (p.z <= 0) {
            p.z = 0;
            p.vz = Math.abs(p.vz) > 70 ? -p.vz * 0.35 : 0;
          }
        }
        if (p.x < GAME_CONFIG.FIELD_LEFT + 6) {
          p.x = GAME_CONFIG.FIELD_LEFT + 6;
          p.vx = Math.abs(p.vx) * 0.7;
          audio.wallBounce();
        } else if (p.x > GAME_CONFIG.FIELD_RIGHT - 6) {
          p.x = GAME_CONFIG.FIELD_RIGHT - 6;
          p.vx = -Math.abs(p.vx) * 0.7;
          audio.wallBounce();
        }
        if (p.y < GAME_CONFIG.FIELD_TOP + 6) {
          p.y = GAME_CONFIG.FIELD_TOP + 6;
          p.vy = Math.abs(p.vy) * 0.7;
          audio.wallBounce();
        } else if (p.y > GAME_CONFIG.FIELD_BOTTOM - 6) {
          p.y = GAME_CONFIG.FIELD_BOTTOM - 6;
          p.vy = -Math.abs(p.vy) * 0.7;
          audio.wallBounce();
        }
        if (p.koTimer <= 0) {
          p.hp = p.isKeeper ? p.maxHp : p.maxHp * 0.7;
          p.flashTimer = 0.8;
          // ¡Efectos post-KO de 3 segundos extra al levantarse (Mejoras Nv.2: Cactus / Corazón / Cerveza)!
          if (p.cactusThornsPending) {
            p.cactusThornsPending = false;
            p.state = 'hurt';
            p.stateTimer = 3.0;
            p.vx = 0;
            p.vy = 0;
            this.spawnImpact(p.x, p.y, p.z, '#16a34a', '#fde047', 0.95, '🌵¡ESPINAS 3s!');
            audio.tackle();
          } else if (p.heartCharmedPending) {
            // ¡Mejora Tiro Corazón (♀): al pararse queda 3 segundos enamorado!
            p.heartCharmedPending = false;
            p.state = 'hurt';
            p.stateTimer = 3.0;
            p.vx = 0;
            p.vy = 0;
            this.spawnImpact(p.x, p.y, p.z, '#ec4899', '#fde047', 1.0, '💖¡ENAMORADO 3s!');
            audio.blip();
          } else if (p.beerDizzyPending) {
            // ¡Mejora Tiro Cerveza (♂): al pararse queda 3 segundos mareado/borracho!
            p.beerDizzyPending = false;
            p.state = 'hurt';
            p.stateTimer = 3.0;
            p.vx = (Math.random() - 0.5) * 45;
            p.vy = (Math.random() - 0.5) * 35;
            this.spawnImpact(p.x, p.y, p.z, '#f59e0b', '#fef08a', 1.0, '🍺¡MAREADO 3s!');
            audio.blip();
          } else if (p.beesStungPending) {
            // ¡Tiro Enjambre: al pararse queda 2 segundos quitándose la abeja!
            p.beesStungPending = false;
            p.state = 'hurt';
            p.stateTimer = 2.0;
            p.vx = 0;
            p.vy = 0;
            this.spawnImpact(p.x, p.y, p.z, '#eab308', '#fef08a', 0.9, '🐝¡ABEJA!');
            audio.blip();
          } else {
            p.state = 'idle';
          }
        }
        continue;
      }

      // Si el jugador tenía a alguien agarrado pero ya no está en grabHold (por rayo, KO, golpe, etc.), soltar referencia
      if (p.grabTargetId !== null && p.state !== 'grabHold') {
        p.grabTargetId = null;
      }

      // Si está siendo agarrado, comprobar que quien lo sujeta siga activo en grabHold; si fue interrumpido, liberar!
      if (p.state === 'grabbed') {
        const holder = this.players.find(
          (h) => h.state === 'grabHold' && h.grabTargetId === p.id && !this.isIncapacitated(h)
        );
        if (holder) {
          continue;
        }
        p.stateTimer = 0;
        p.z = 0;
        p.vz = 0;
        if (p.hp <= 0) {
          p.koTimer = GAME_CONFIG.KO_DURATION;
          p.state = 'ko';
        } else {
          p.state = 'idle';
        }
      }

      // Si está volando LANZADO por un agarrón -> ¡puede chocar con sus propios compañeros (BOLICHE)!
      if (p.state === 'thrown') {
        p.stateTimer -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        if (p.z > 0 || p.vz > 0) {
          p.z += p.vz * dt;
          p.vz -= GAME_CONFIG.GRAVITY * dt;
          if (p.z <= 0) {
            p.z = 0;
            p.vz = 0;
          }
        }
        // Rebotar contra muros / tribuna -> ¡si se azota contra la valla/tribuna suma +1s de stun extra!
        let hitWall = false;
        if (p.x < GAME_CONFIG.FIELD_LEFT + 6) {
          p.x = GAME_CONFIG.FIELD_LEFT + 6;
          p.vx = Math.abs(p.vx) * 0.65;
          hitWall = true;
        } else if (p.x > GAME_CONFIG.FIELD_RIGHT - 6) {
          p.x = GAME_CONFIG.FIELD_RIGHT - 6;
          p.vx = -Math.abs(p.vx) * 0.65;
          hitWall = true;
        }
        if (p.y < GAME_CONFIG.FIELD_TOP + 6) {
          p.y = GAME_CONFIG.FIELD_TOP + 6;
          p.vy = Math.abs(p.vy) * 0.65;
          hitWall = true;
        } else if (p.y > GAME_CONFIG.FIELD_BOTTOM - 6) {
          p.y = GAME_CONFIG.FIELD_BOTTOM - 6;
          p.vy = -Math.abs(p.vy) * 0.65;
          hitWall = true;
        }
        if (hitWall) {
          audio.wallBounce();
          if (!p.wallSlammed) {
            p.wallSlammed = true;
            p.extraStunOnLand += 2.0; // ¡+2 segundos extra de stun por estrellarse contra el muro!
            this.shakeTimer = Math.max(this.shakeTimer, 0.22);
          }
        }

        // ¡Choque contra OTRO jugador del mismo equipo rival -> +2s stun adicional y 1 raya al compañero!
        const attackerTeam = p.thrownByTeam ?? (p.teamIndex === 0 ? 1 : 0);
        for (const ally of this.players) {
          if (
            ally.id === p.id ||
            ally.teamIndex !== p.teamIndex ||
            ally.isKeeper ||
            ally.koTimer > 0 ||
            ally.flashTimer > 0
          ) {
            continue;
          }
          if (Math.hypot(ally.x - p.x, ally.y - p.y) < 17) {
            p.extraStunOnLand += 2.0; // ¡+2 segundos extra de stun por chocar con su compañero!
            this.damagePlayer(ally, this.oneBarDamage(ally), p.vx, p.vy, attackerTeam);
            p.vx *= 0.45;
            p.vy *= 0.45;
            break;
          }
        }

        // Al terminar el vuelo / aterrizar: cae KO si quedó sin rayas, o aturdido (1s + extraStunOnLand)
        if (p.stateTimer <= 0 || (p.z <= 0 && Math.hypot(p.vx, p.vy) < 40)) {
          p.thrownByTeam = null;
          if (p.hp <= 0) {
            p.hp = 0;
            p.koTimer = GAME_CONFIG.KO_DURATION + p.extraStunOnLand;
            p.state = 'ko';
            p.vz = 110;
            this.koCount[attackerTeam] += 1;
            this.addSuperCharge(attackerTeam, GAME_CONFIG.SUPER_GAIN_KO);
            audio.ko();
          } else {
            p.state = 'hurt';
            p.stateTimer = 1.0 + p.extraStunOnLand;
            audio.tackle();
          }
          p.extraStunOnLand = 0;
        }
        continue;
      }

      // Timers de barrida / agarrón / patada / estirada de arquero / golpe recibido / recuperación por fallo (1s)
      if (p.stateTimer > 0) {
        p.stateTimer -= dt;
        if (p.state === 'slide' || p.state === 'shoulder') {
          const slideDrag = this.pitch.id === 'ice' ? 0.972 : 0.93;
          p.vx *= slideDrag;
          p.vy *= slideDrag;
        } else if (p.state === 'dive') {
          p.vx *= 0.94;
          p.vy *= 0.95;
          if (p.isKeeper) {
            // Frena suavemente si ya se alineó con la Y del balón (evita pasarse de largo hacia el palo!)
            const clampedBallY = clamp(this.ball.y, GAME_CONFIG.GOAL_TOP + 5, GAME_CONFIG.GOAL_BOTTOM - 5);
            const dyBall = clampedBallY - p.y;
            if (Math.abs(dyBall) < 6 || (Math.abs(p.vy) > 10 && Math.sign(p.vy) !== Math.sign(dyBall))) {
              p.vy *= 0.62;
            }
            p.y = clamp(p.y, GAME_CONFIG.GOAL_TOP + 4, GAME_CONFIG.GOAL_BOTTOM - 4);
          }
        } else if (p.state === 'hurt' || p.state === 'recover') {
          p.vx *= 0.76;
          p.vy *= 0.76;
        }
        if (p.stateTimer <= 0) {
          // Si falló la barrida o el agarrón sin tocar a nadie -> pierde 1 segundo recuperándose!
          if ((p.state === 'slide' || p.state === 'shoulder') && !p.tackleConnected) {
            p.state = 'recover';
            p.stateTimer = 0.95;
            p.vx *= 0.25;
            p.vy *= 0.25;
          } else {
            // La Batidora (al ser cargada por golpes/combo) te deja seguir jugando de inmediato!
            p.state = 'idle';
          }
        }
      }

      // Física vertical (salto realista a media altura + sostenido en la cima; batidora se mantiene fija y SUCCIONA a los cercanos!)
      if (p.state === 'hurricane' && p.stateTimer > 0) {
        p.vz = 0;
        // ¡Efecto vórtice: la Batidora chupa hacia adentro a los jugadores cercanos (excepto arqueros)!
        const pullRadius = 64;
        for (const other of this.players) {
          if (other.id === p.id || other.isKeeper || other.koTimer > 0 || other.flashTimer > 0) continue;
          const dx = p.x - other.x;
          const dy = p.y - other.y;
          const d = Math.hypot(dx, dy);
          if (d > 6 && d < pullRadius) {
            const strength = (1 - d / pullRadius) * 195 * dt;
            other.x += (dx / d) * strength;
            other.y += (dy / d) * strength;
          }
        }
      } else if (p.z > 0 || p.vz > 0) {
        const isActiveJump =
          p.state === 'jump' ||
          p.state === 'bicycle' ||
          p.state === 'header' ||
          p.state === 'dive' ||
          p.state === 'volley' ||
          p.state === 'hurricane';
        let g = isActiveJump ? GAME_CONFIG.PLAYER_JUMP_GRAVITY : GAME_CONFIG.GRAVITY;
        if (isActiveJump && Math.abs(p.vz) < GAME_CONFIG.PLAYER_JUMP_APEX_THRESHOLD) {
          g *= GAME_CONFIG.PLAYER_JUMP_APEX_MULT;
        }
        p.z += p.vz * dt;
        p.vz -= g * dt;
        if (p.z <= 0) {
          p.z = 0;
          p.vz = 0;
          p.hurricaneUsedInJump = false; // Al pisar el suelo ya puede hacer batidora en el próximo salto
          if (p.state === 'jump') {
            p.state = 'idle';
            p.stateTimer = 0;
          }
        }
      }

      // Integrar posición libremente (los baches de arena ya solo reducen ~18% la velocidad, sin atascar!)
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Límites cerrados de la cancha indoor (nadie sale de los muros)
      const hitLeft = p.x < GAME_CONFIG.FIELD_LEFT + 5;
      const hitRight = p.x > GAME_CONFIG.FIELD_RIGHT - 5;
      const hitTop = p.y < GAME_CONFIG.FIELD_TOP + 5;
      const hitBottom = p.y > GAME_CONFIG.FIELD_BOTTOM - 5;

      // ¡En la Pista de Hielo: si resbalas rápido y chocas contra un muro, rebotas y quedas aturdido 1 segundo!
      if (
        this.pitch.id === 'ice' &&
        !p.isKeeper &&
        p.z <= 3 &&
        p.rockCooldown <= 0 &&
        (hitLeft || hitRight || hitTop || hitBottom)
      ) {
        const impactSpd =
          hitLeft
            ? -p.vx
            : hitRight
              ? p.vx
              : hitTop
                ? -p.vy
                : p.vy;
        if (impactSpd > 62) {
          p.rockCooldown = 1.4;
          p.state = 'hurt';
          p.stateTimer = 1.0;
          if (hitLeft) p.vx = Math.abs(p.vx) * 0.55;
          if (hitRight) p.vx = -Math.abs(p.vx) * 0.55;
          if (hitTop) p.vy = Math.abs(p.vy) * 0.55;
          if (hitBottom) p.vy = -Math.abs(p.vy) * 0.55;
          this.shakeTimer = Math.max(this.shakeTimer, 0.14);
          audio.wallBounce();
        }
      }

      p.x = clamp(p.x, GAME_CONFIG.FIELD_LEFT + 5, GAME_CONFIG.FIELD_RIGHT - 5);
      p.y = clamp(p.y, GAME_CONFIG.FIELD_TOP + 5, GAME_CONFIG.FIELD_BOTTOM - 5);

      // Piedras aleatorias en la cancha de Tierra y Piedras -> ¡tropiezo cómico al chocarlas!
      if (this.activeRocks.length > 0 && p.z <= 2 && p.rockCooldown <= 0 && !p.isKeeper) {
        for (const rock of this.activeRocks) {
          if (Math.hypot(p.x - rock.x, p.y - rock.y) < rock.r + 5 && Math.hypot(p.vx, p.vy) > 35) {
            p.rockCooldown = 1.4;
            p.state = 'hurt';
            p.stateTimer = 0.45;
            p.vz = 95;
            p.vx *= -0.4;
            p.vy *= -0.4;
            audio.wallBounce();
            break;
          }
        }
      }

      // Actualizar animación con cadencia proporcional a la velocidad real (caminar/trotar vs sprint!)
      if (p.stateTimer <= 0) {
        const speed = Math.hypot(p.vx, p.vy);
        p.moveSpeed = speed;
        if (p.z > 2) {
          p.state = 'jump';
        } else if (p.state === 'run' ? speed > 12 : speed > 22) {
          p.state = 'run';
          const cadence = clamp((speed / 66) * 12.2, 4.2, 13.0);
          p.runPhase = ((p.runPhase ?? 0) + dt * cadence) % 8000;
        } else {
          p.state = 'idle';
        }
      }

      // Colisión de barrida / agarrón / BATIDORA / PLANCHA VOLADORA contra jugadores (¡la batidora también le pega a aliados!)
      if (p.state === 'slide' || p.state === 'shoulder' || p.state === 'hurricane' || p.state === 'dive') {
        const isHurricane = p.state === 'hurricane';
        const isSlide = p.state === 'slide';
        const isDive = p.state === 'dive';
        // ¡Una Barrida o Agarrón que YA conectó un golpe NO puede volver a golpear en el mismo deslizamiento!
        if ((isSlide || p.state === 'shoulder') && p.tackleConnected) {
          continue;
        }
        const baseTackleRad = this.pitch.id === 'ice' ? 17 : 15;
        const grabBonusRad = p.state === 'shoulder' ? (p.grabChargePower ?? 0) * 16 : 0;
        const slideBonusRad = isSlide ? (p.slideChargePower ?? 0) * 15 : 0;
        const hitRadius = isHurricane ? 24 : isDive ? 18 : baseTackleRad + grabBonusRad + slideBonusRad;
        // Si el rival salta en el momento exacto del agarre (other.z > 4), logra esquivarlo!
        const zTolerance = isHurricane ? 42 : isDive ? 28 : isSlide ? 2 : 4;
        for (const other of this.players) {
          if (other.id === p.id || other.flashTimer > 0 || other.invulnTimer > 0) continue;
          const isAlly = other.teamIndex === p.teamIndex;
          // Solo la Batidora puede volver a levantar a un rival caído/recuperándose en el suelo (koTimer > 0)!
          if (other.koTimer > 0 && (!isHurricane || isAlly || other.isKeeper)) continue;
          // Solo la batidora tiene fuego amigo contra aliados
          if (isAlly && !isHurricane) continue;
          // ¡Si la víctima está en el aire o acaba de arrancar a saltar, la barrida pasa por debajo sin tocarla!
          if (isSlide && (other.z > 2 || other.vz > 0)) continue;

          const dist = Math.hypot(other.x - p.x, other.y - p.y);
          if (dist < hitRadius && Math.abs(other.z - p.z) < zTolerance) {
            // ¡Si el enemigo estaba KO / recuperándose en el suelo y le pega la BATIDORA -> LO LEVANTA y REINICIA su contador de stun/KO!
            if (isHurricane && !isAlly && other.koTimer > 0) {
              const knockX = other.x - p.x || p.facing;
              const knockY = other.y - p.y;
              const kLen = Math.hypot(knockX, knockY) || 1;
              other.vx = (knockX / kLen) * 145;
              other.vy = (knockY / kLen) * 105;
              other.z = Math.max(other.z, 6);
              other.vz = 155;
              other.koMaxDuration = Math.max(other.koMaxDuration, GAME_CONFIG.KO_DURATION);
              other.koTimer = other.koMaxDuration;
              other.state = 'ko';
              other.flashTimer = 0.48;
              this.shakeTimer = Math.max(this.shakeTimer, 0.16);
              audio.ko();
              if (this.superPowerBonus[p.teamIndex] < 3) {
                this.superPowerBonus[p.teamIndex] = Math.min(3, this.superPowerBonus[p.teamIndex] + 1);
                const lvl = this.superPowerBonus[p.teamIndex];
                const lbl =
                  lvl >= 3
                    ? '👑 +3 OVERDRIVE MÁX!'
                    : lvl === 2
                      ? '⚡ +2 MEGA PODER!'
                      : '🌀 +1 PODER!';
                const c1 = lvl >= 3 ? '#f43f5e' : lvl === 2 ? '#38bdf8' : '#f97316';
                this.spawnImpact(other.x, other.y, other.z + 12, c1, '#fde047', 1.2 + lvl * 0.14, lbl, 0.045);
                audio.hurricaneChargeUp(lvl);
              } else {
                this.spawnImpact(other.x, other.y, other.z + 12, '#f97316', '#fde047', 1.15, '🌀 ¡ARRIBA!', 0.04);
              }
              continue;
            }
            // ¡Protección del arquero rival: nadie le puede hacer falta -> quien lo toque SALE VOLANDO!
            if (other.isKeeper) {
              if (isAlly) continue; // no golpear a tu propio arquero
              const repelX = p.x - other.x || this.getAttackDir(other.teamIndex);
              const repelY = p.y - other.y;
              p.vz = 185;
              this.damagePlayer(p, p.maxHp, repelX, repelY, other.teamIndex);
              other.flashTimer = 0.25;
              break;
            }

            // Barrida, Agarrón, Plancha y Batidora quitan 1 raya (+35% daño si es Noqueador!)
            const baseDmg = this.oneBarDamage(other);
            const dmg = p.recruitTrait === 'brawler' ? Math.round(baseDmg * 1.35) : baseDmg;
            const knockX = other.x - p.x || p.facing;
            const knockY = other.y - p.y;
            const moveType = p.state as 'slide' | 'shoulder' | 'hurricane' | 'dive';
            // Carga de la Batidora: 3 planchas/barridas/agarres O encadenar Barrida/Plancha + Agarre (o Agarre + Barrida/Plancha)!
            if (!p.tackleConnected && !isAlly && moveType !== 'hurricane') {
              const prevWasTackle = p.lastCombatMove === 'slide' || p.lastCombatMove === 'dive';
              const prevWasGrab = p.lastCombatMove === 'shoulder';
              const curIsTackle = moveType === 'slide' || moveType === 'dive';
              const curIsGrab = moveType === 'shoulder';
              const isMixCombo =
                p.comboTimer > 0 && ((prevWasTackle && curIsGrab) || (prevWasGrab && curIsTackle));

              const wasReady = p.hurricaneReady;
              if (isMixCombo) {
                // ¡Combo Barrida+Agarre o Agarre+Barrida -> CARGA LA BATIDORA AL INSTANTE!
                p.hurricaneCharge = 3;
                p.hurricaneReady = true;
                this.addSuperCharge(p.teamIndex, 15);
                this.spawnImpact(other.x, other.y, other.z, '#38bdf8', '#fde047', 1.3, '🌀 BATIDORA!', 0.065);
                audio.confirm();
              } else {
                p.hurricaneCharge = Math.min(3, p.hurricaneCharge + 1);
                if (p.hurricaneCharge >= 3) {
                  p.hurricaneReady = true;
                  if (!wasReady) {
                    this.spawnImpact(p.x, p.y, p.z, '#f97316', '#fde047', 1.2, '🌀 BATIDORA!', 0.05);
                    audio.confirm();
                  }
                }
              }
              p.lastCombatMove = moveType;
              p.comboTimer = 3.5;
            }
            p.tackleConnected = true;
            const victimHadBall = other.hasBall || this.ball.ownerId === other.id;

            // --- ¡AGARRÓN (shoulder): sujeta al rival para tirarlo hacia donde apuntes con las flechas! ---
            if (p.state === 'shoulder') {
              if (victimHadBall) {
                other.hasBall = false;
                this.ball.ownerId = null;
                this.ball.x = p.x;
                this.ball.y = p.y + 8;
                this.ball.vx = 0;
                this.ball.vy = 0;
                this.ball.vz = 40;
                this.ball.pickupCooldown = 0.4;
                this.addSuperCharge(p.teamIndex, GAME_CONFIG.SUPER_GAIN_STEAL);
              }
              if (p.teamIndex === 0 && p.isCaptain) {
                p.state = 'grabHold';
                p.stateTimer = 0.85;
                p.grabTargetId = other.id;
                p.vx = 0;
                p.vy = 0;
                other.state = 'grabbed';
                other.vx = 0;
                other.vy = 0;
                audio.tackle();
                break;
              } else {
                const targetAlly = this.players.find(
                  (a) => a.teamIndex === other.teamIndex && a.id !== other.id && !a.isKeeper && a.koTimer <= 0
                );
                const tx = targetAlly ? targetAlly.x - p.x : p.facing;
                const ty = targetAlly ? targetAlly.y - p.y : (Math.random() - 0.5) * 2;
                this.throwGrabbedPlayer(p, other, tx, ty);
                break;
              }
            }

            if (isAlly) {
              // Fuego amigo con la batidora: quita 1 raya y aturde/KO al aliado sin sumar SUPER ni KO a favor
              other.hp -= dmg;
              const len = Math.hypot(knockX, knockY) || 1;
              other.flashTimer = 0.45;
              this.shakeTimer = Math.max(this.shakeTimer, 0.12);
              if (other.hp <= 0) {
                other.hp = 0;
                other.koTimer = GAME_CONFIG.KO_DURATION;
                other.state = 'ko';
                other.vz = 155;
                other.vx = (knockX / len) * 120;
                other.vy = (knockY / len) * 120;
                audio.ko();
              } else {
                other.state = 'hurt';
                other.stateTimer = 2.0; // +1 segundo extra aturdido tras golpe de Batidora!
                other.vx = (knockX / len) * 85;
                other.vy = (knockY / len) * 85;
                audio.tackle();
              }
              if (victimHadBall) {
                this.giveBallTo(p);
              }
              continue;
            }

            this.damagePlayer(other, dmg, knockX, knockY, p.teamIndex);
            // A los rivales golpeados por la Batidora les suma +1 segundo extra aturdidos (2.0s en total)
            // Y ¡CADA rival golpeado por la Batidora suma +1 carga (2 rivales = +2, 3 rivales = +3 MAX)!
            if (isHurricane && !isAlly) {
              if (other.koTimer <= 0) {
                other.stateTimer = Math.max(other.stateTimer, 2.0);
              }
              if (this.superPowerBonus[p.teamIndex] < 3) {
                this.superPowerBonus[p.teamIndex] = Math.min(3, this.superPowerBonus[p.teamIndex] + 1);
                const lvl = this.superPowerBonus[p.teamIndex];
                const lbl =
                  lvl >= 3
                    ? '👑 +3 OVERDRIVE MÁX!'
                    : lvl === 2
                      ? '⚡ +2 MEGA PODER!'
                      : '🌀 +1 PODER!';
                const c1 = lvl >= 3 ? '#f43f5e' : lvl === 2 ? '#38bdf8' : '#f97316';
                this.spawnImpact(other.x, other.y, other.z + 12, c1, '#fde047', 1.15 + lvl * 0.14, lbl, 0.045);
                audio.hurricaneChargeUp(lvl);
              }
            } else if (isHurricane && other.koTimer <= 0) {
              other.stateTimer = Math.max(other.stateTimer, 2.0);
            }

            // Robar balón limpio a tus pies (incluso si el golpe lo dejó KO!)
            if (victimHadBall) {
              this.giveBallTo(p);
              this.addSuperCharge(p.teamIndex, GAME_CONFIG.SUPER_GAIN_STEAL);
            }
          }
        }
      }

      // Incluso corriendo normal: si un jugador rival choca al arquero en pie, ¡sale volando!
      if (!p.isKeeper && p.koTimer <= 0 && p.flashTimer <= 0) {
        const oppKeeper = this.players.find(
          (k) => k.isKeeper && k.teamIndex !== p.teamIndex && k.koTimer <= 0
        );
        if (oppKeeper) {
          const distK = Math.hypot(p.x - oppKeeper.x, p.y - oppKeeper.y);
          if (distK < 13 && Math.abs(p.z - oppKeeper.z) < 16) {
            const repelX = p.x - oppKeeper.x || this.getAttackDir(oppKeeper.teamIndex);
            const repelY = p.y - oppKeeper.y;
            p.vz = 180;
            this.damagePlayer(p, p.maxHp, repelX, repelY, oppKeeper.teamIndex);
            oppKeeper.flashTimer = 0.2;
          }
        }
      }
    }
  }

  private damagePlayer(
    target: PlayerEntity,
    dmg: number,
    dirX: number,
    dirY: number,
    attackerTeam: 0 | 1
  ): void {
    target.hp -= dmg;
    const len = Math.hypot(dirX, dirY) || 1;
    target.vx = (dirX / len) * 140;
    target.vy = (dirY / len) * 140;
    target.flashTimer = 0.65;
    this.shakeTimer = Math.max(this.shakeTimer, 0.14);

    if (target.hp <= 0) {
      target.hp = 0;
      target.koTimer = GAME_CONFIG.KO_DURATION;
      target.state = 'ko';
      // ¡Se levanta por los aires con los ojos brotados al perder las 3 rayas!
      target.vz = Math.max(target.vz, 170);
      if (target.hasBall) {
        target.hasBall = false;
        this.ball.ownerId = null;
        this.ball.vx = (dirX / len) * 60;
        this.ball.vy = (dirY / len) * 60;
        this.ball.vz = 70;
      }
      this.koCount[attackerTeam] += 1;
      // ¡KO del capitán O de cualquier compañero carga fuerte la barra de Súper Tiro!
      this.addSuperCharge(attackerTeam, GAME_CONFIG.SUPER_GAIN_KO);
      this.spawnImpact(target.x, target.y, target.z, '#f97316', '#fde047', 1.35, 'KO!', 0.08);
      audio.ko();
    } else {
      // Perdió 1 raya -> animación de golpe y se queda quieto aturdido por 1 segundo!
      target.state = 'hurt';
      target.stateTimer = 1.0;
      target.vx = (dirX / len) * 95;
      target.vy = (dirY / len) * 95;
      target.stealCooldown = 0.65;
      // Cada golpe violento (barrida o codazo) también suma carga al Súper Tiro del equipo
      this.addSuperCharge(attackerTeam, GAME_CONFIG.SUPER_GAIN_HIT);
      this.spawnImpact(target.x, target.y, target.z, '#ef4444', '#ffffff', 0.95, undefined, 0.042);
      audio.tackle();
    }
  }

  private updateBall(dt: number): void {
    if (this.ball.pickupCooldown > 0) {
      this.ball.pickupCooldown = Math.max(0, this.ball.pickupCooldown - dt);
    }
    if (this.lastReleasedLockTimer > 0) {
      this.lastReleasedLockTimer = Math.max(0, this.lastReleasedLockTimer - dt);
      if (this.lastReleasedLockTimer <= 0) {
        this.lastReleasedByPlayerId = null;
      }
    }

    const owner = this.getBallOwner();
    if (owner) {
      this.ball.x = owner.x + owner.facing * (owner.isKeeper ? 6 : 8);
      this.ball.y = owner.y + 1;
      // Si es el arquero, la sostiene arriba con las manos!
      this.ball.z = owner.isKeeper ? owner.z + 11 : owner.z;
      this.ball.vx = owner.vx;
      this.ball.vy = owner.vy;
      this.ball.spin += Math.hypot(owner.vx, owner.vy) * dt * 0.04;
      return;
    }

    // Trayectorias especiales de Súper Tiros
    if (this.ball.superType) {
      this.ball.superTimer += dt;
      this.ball.trail.push({ x: this.ball.x, y: this.ball.y, z: this.ball.z });
      if (this.ball.trail.length > 10) this.ball.trail.shift();

      // Si el Súper Tiro se acerca al arquero rival y el arquero tiene sus 3 RAYAS llenas -> ¡Modal del arquero diciendo que lo va a detener!
      if (!this.keeperCutInTriggered && this.ball.superTimer > 0.35) {
        const defTeam: 0 | 1 = this.ball.lastTouchTeam === 0 ? 1 : 0;
        const defGk = this.players.find((pl) => pl.teamIndex === defTeam && pl.isKeeper);
        const markableShot =
          this.ball.superType === 'meteor' || this.ball.superType === 'portal';
        const unstoppableMarked =
          markableShot && (this.keeperMeteorSaves[defTeam] >= 1 || Boolean(defGk?.keeperMarked));
        if (
          !unstoppableMarked &&
          defGk &&
          defGk.koTimer <= 0 &&
          defGk.hp >= defGk.maxHp &&
          Math.abs(this.ball.x - defGk.x) < 165
        ) {
          this.keeperCutInTriggered = true;
          this.banner = null;
          this.cutIn = {
            cosmetics: defGk.cosmetics,
            isKeeper: true,
            shotName: 'ARQUERO AL 100%',
            shout: '¡LA VOY A DETENER!',
            accentColor: '#22c55e',
            side: this.getTeamSide(defTeam),
            timer: 1.25,
            duration: 1.25,
          };
        }
      }

      if (this.ball.superType === 'shark') {
        // Aleta de tiburón bajo el césped zigzagueando; cerca del arco salta explosivo!
        const targetGoalX = this.getTargetGoalX(this.ball.lastTouchTeam);
        const distToGoal = Math.abs(targetGoalX - this.ball.x);
        const perpX = -this.ball.superBaseDirY;
        const perpY = this.ball.superBaseDirX;
        const wave = Math.sin(this.ball.superTimer * 12) * 120;
        this.ball.vx = this.ball.superBaseDirX * 235 + perpX * wave * 0.25;
        this.ball.vy = this.ball.superBaseDirY * 235 + perpY * wave * 0.25;
        if (distToGoal < 75 && this.ball.z <= 2) {
          this.ball.vz = 155;
        }
      } else if (this.ball.superType === 'lightning') {
        // ¡Tiro Relámpago clásico en zig-zag eléctrico brillante!
        const perpX = -this.ball.superBaseDirY;
        const perpY = this.ball.superBaseDirX;
        const zig = Math.sign(Math.sin(this.ball.superTimer * 22)) * 340;
        this.ball.vx = this.ball.superBaseDirX * 245 + perpX * zig * 0.42;
        this.ball.vy = this.ball.superBaseDirY * 245 + perpY * zig * 0.42;
      } else if (this.ball.superType === 'thunder') {
        // ¡Tiro Trueno va DERECHO al arco: cae un trueno del cielo en cada rival que toca y electrocuta charcos en cancha mojada!
        this.ball.vx = this.ball.superBaseDirX * 255;
        this.ball.vy = this.ball.superBaseDirY * 255;
        if (this.pitch.id === 'storm' && this.activePuddles.length > 0) {
          const thunderUpg = this.ball.lastTouchTeam === 0 && playerProfile.isSuperShotUpgraded('thunder');
          const extraRad = thunderUpg ? 18 : 10;
          const shockDur = thunderUpg ? 3.0 : 2.2;
          for (const pud of this.activePuddles) {
            const dBall = Math.hypot(this.ball.x - pud.x, (this.ball.y - pud.y) / 0.65);
            if (dBall <= pud.r + 12) {
              for (const pl of this.players) {
                if (pl.teamIndex === this.ball.lastTouchTeam || pl.koTimer > 0 || pl.shockTimer > 0.4) continue;
                const dPl = Math.hypot(pl.x - pud.x, (pl.y - pud.y) / 0.65);
                if (dPl <= pud.r + extraRad) {
                  pl.shockTimer = Math.max(pl.shockTimer, shockDur);
                  this.spawnImpact(pl.x, pl.y, pl.z + 4, '#38bdf8', '#fde047', 1.35, '⚡ ¡CHARCO!', 0.04);
                }
              }
            }
          }
        }
      } else if (this.ball.superType === 'meteor') {
        // Trayectoria en TRIÁNGULO (~2s):
        // Fase 1 (0..1.30s): sube VERTICAL lento donde se pateó hasta lo alto del cielo!
        // Fase 2 (1.30..1.55s): pausa breve arriba cargando energía!
        // Fase 3 (1.55s+): baja en LÍNEA RECTA DIAGONAL con toda directo al arco!
        if (this.ball.superTimer < 1.3) {
          const maxZ = this.ball.meteorMaxZ ?? 85;
          this.ball.vx = 0;
          this.ball.vy = 0;
          this.ball.vz = this.ball.z < maxZ ? maxZ / 1.3 : 0;
        } else if (this.ball.superTimer < 1.55) {
          const maxZ = this.ball.meteorMaxZ ?? 85;
          this.ball.z = Math.min(this.ball.z, maxZ);
          this.ball.vx = 0;
          this.ball.vy = 0;
          this.ball.vz = 0;
        } else if (!this.ball.meteorDiveStarted) {
          this.ball.meteorDiveStarted = true;
          const tx = this.ball.meteorTargetX ?? this.getTargetGoalX(this.ball.lastTouchTeam);
          const ty = this.ball.meteorTargetY ?? (GAME_CONFIG.GOAL_TOP + GAME_CONFIG.GOAL_BOTTOM) / 2;
          const diveTime = 0.42; // Bajada brutal en línea recta diagonal (~0.42s)!
          this.ball.vx = (tx - this.ball.x) / diveTime;
          this.ball.vy = (ty - this.ball.y) / diveTime;
          this.ball.vz = -this.ball.z / diveTime;
          audio.superShot();
        }
      } else if (this.ball.superType === 'bowling') {
        // ¡Aplanadora gigante: pesada y más lenta (155 px/s), pero imparable hasta llegar al arco!
        this.ball.z = Math.min(this.ball.z, 2);
        this.ball.vz = 0;
        this.ball.vx = this.ball.superBaseDirX * 155;
        this.ball.vy = this.ball.superBaseDirY * 155;
      } else if (this.ball.superType === 'dragon') {
        const perpX = -this.ball.superBaseDirY;
        const perpY = this.ball.superBaseDirX;
        const wave = Math.sin(this.ball.superTimer * 13) * 115;
        this.ball.vx = this.ball.superBaseDirX * 235 + perpX * wave * 0.25;
        this.ball.vy = this.ball.superBaseDirY * 235 + perpY * wave * 0.25;
        this.ball.z = Math.min(this.ball.z, 10);
        this.ball.vz = 0;
      } else if (this.ball.superType === 'leaf') {
        // ¡Tiro Hoja: trayectoria curva ondulante veloz envuelta en hojas cortantes!
        const perpX = -this.ball.superBaseDirY;
        const perpY = this.ball.superBaseDirX;
        const weave = Math.sin(this.ball.superTimer * 11) * 95;
        this.ball.vx = this.ball.superBaseDirX * 255 + perpX * weave * 0.35;
        this.ball.vy = this.ball.superBaseDirY * 255 + perpY * weave * 0.35;
        this.ball.z = 8 + Math.sin(this.ball.superTimer * 10) * 4;
        this.ball.vz = 0;
      } else if (this.ball.superType === 'wind') {
        // ¡Tiro Viento: ráfaga potente que EMPUJA Y ALEJA a los rivales cercanos a su paso!
        this.ball.z = 10;
        this.ball.vz = 0;
        const isUpgradedWind =
          this.ball.lastTouchTeam === 0
            ? playerProfile.isSuperShotUpgraded('wind')
            : (this.teams[1].worldCups ?? 0) > 0;
        const gustRad = isUpgradedWind ? 84 : 62;
        const gustForce = isUpgradedWind ? 340 : 240;
        for (const pl of this.players) {
          if (pl.teamIndex === this.ball.lastTouchTeam || pl.isKeeper || pl.koTimer > 0) continue;
          const dx = pl.x - this.ball.x;
          const dy = pl.y - this.ball.y;
          const d = Math.hypot(dx, dy);
          if (d > 2 && d < gustRad) {
            const push = (1 - d / gustRad) * gustForce * dt * 4.2;
            pl.vx += (dx / d) * push + this.ball.superBaseDirX * push * 0.35;
            pl.vy += (dy / d) * push;
          }
        }
      } else if (this.ball.superType === 'mole') {
        // ¡Tiro Topo: se mete DEBAJO DE LA TIERRA hasta el arco y LEVANTA por los aires a los rivales en su camino!
        this.ball.z = 0;
        this.ball.vz = 0;
        const isUpgradedMole =
          this.ball.lastTouchTeam === 0
            ? playerProfile.isSuperShotUpgraded('mole')
            : (this.teams[1].worldCups ?? 0) > 0;
        const popRad = isUpgradedMole ? 42 : 26;
        for (const pl of this.players) {
          if (pl.teamIndex === this.ball.lastTouchTeam || pl.isKeeper || pl.koTimer > 0 || pl.flashTimer > 0) continue;
          const d = Math.hypot(pl.x - this.ball.x, pl.y - this.ball.y);
          if (d < popRad && pl.z < 6) {
            pl.z = 8;
            pl.vz = 195;
            pl.state = 'ko';
            pl.koTimer = 1.6;
            pl.flashTimer = 0.5;
            this.spawnImpact(pl.x, pl.y, 4, '#92400e', '#fde68a', 1.15, '🕳️ ¡TOPO!', 0.04);
          }
        }
      } else if (this.ball.superType === 'rock' || this.ball.superType === 'water') {
        this.ball.z = 2;
        this.ball.vz = 0;
      } else if (this.ball.superType === 'eagle' || this.ball.superType === 'prism' || this.ball.superType === 'mirage') {
        this.ball.z = 12;
        this.ball.vz = 0;
      } else if (this.ball.superType === 'kangaroo') {
        this.ball.vx = this.ball.superBaseDirX * 215;
        this.ball.vy = this.ball.superBaseDirY * 215;
        if (this.ball.z <= 1 && this.ball.vz <= 5) {
          const upg = this.ball.lastTouchTeam === 0 && playerProfile.isSuperShotUpgraded('kangaroo');
          this.ball.vz = upg ? 255 : 225;
          audio.wallBounce();
        }
      } else if (this.ball.superType === 'blackhole') {
        this.ball.vx = this.ball.superBaseDirX * 190;
        this.ball.vy = this.ball.superBaseDirY * 190;
        this.ball.z = 12;
        this.ball.vz = 0;
        const upg = this.ball.lastTouchTeam === 0 && playerProfile.isSuperShotUpgraded('blackhole');
        const pullR = upg ? 95 : 74;
        for (const opp of this.players) {
          if (opp.teamIndex === this.ball.lastTouchTeam || opp.isKeeper || this.isIncapacitated(opp)) continue;
          const dx = this.ball.x - opp.x;
          const dy = this.ball.y - opp.y;
          const d = Math.hypot(dx, dy);
          if (d < pullR && d > 8) {
            opp.x += (dx / d) * 120 * dt;
            opp.y += (dy / d) * 120 * dt;
          }
        }
      } else if (this.ball.superType === 'quake') {
        this.ball.vx = this.ball.superBaseDirX * 205;
        this.ball.vy = this.ball.superBaseDirY * 205;
        this.ball.z = 0;
        this.ball.vz = 0;
        this.shakeTimer = Math.max(this.shakeTimer, 0.12);
        const upg = this.ball.lastTouchTeam === 0 && playerProfile.isSuperShotUpgraded('quake');
        const quakeR = upg ? 42 : 28;
        for (const opp of this.players) {
          if (opp.teamIndex === this.ball.lastTouchTeam || opp.isKeeper || this.isIncapacitated(opp) || opp.z > 4) continue;
          if (Math.hypot(opp.x - this.ball.x, opp.y - this.ball.y) < quakeR) {
            opp.vz = Math.max(opp.vz, 135);
          }
        }
      } else if (this.ball.superType === 'tornado') {
        // ¡Tiro Tornado alto que va DERECHO al arco y CHUPA hacia adentro a los rivales cercanos!
        this.ball.z = 0;
        this.ball.vz = 0;
        this.ball.vx = this.ball.superBaseDirX * 220;
        this.ball.vy = this.ball.superBaseDirY * 220;
        const pullR = 68;
        for (const opp of this.players) {
          if (opp.teamIndex === this.ball.lastTouchTeam || opp.isKeeper || this.isIncapacitated(opp)) continue;
          const dx = this.ball.x - opp.x;
          const dy = this.ball.y - opp.y;
          const d = Math.hypot(dx, dy);
          if (d > 6 && d < pullR) {
            const pull = (1 - d / pullR) * 210 * dt;
            opp.x += (dx / d) * pull;
            opp.y += (dy / d) * pull;
          }
        }
      } else if (this.ball.superType === 'rocket') {
        const turbo = this.ball.superTimer > 0.32 ? 320 : 140;
        this.ball.vx = this.ball.superBaseDirX * turbo;
        this.ball.vy = this.ball.superBaseDirY * turbo;
      } else if (this.ball.superType === 'heart' || this.ball.superType === 'beer') {
        // Trayectoria suave ondulada para Tiro Corazón (♀) y Tiro Cerveza (♂)!
        const perpX = -this.ball.superBaseDirY;
        const perpY = this.ball.superBaseDirX;
        const sway = Math.sin(this.ball.superTimer * 9) * 140;
        this.ball.vx = this.ball.superBaseDirX * 235 + perpX * sway * 0.3;
        this.ball.vy = this.ball.superBaseDirY * 235 + perpY * sway * 0.3;
      } else if (this.ball.superType === 'rubik') {
        const step = Math.floor(this.ball.superTimer * 6) % 4;
        const perpX = -this.ball.superBaseDirY;
        const perpY = this.ball.superBaseDirX;
        const side = step === 1 ? -145 : step === 3 ? 145 : 0;
        this.ball.vx = this.ball.superBaseDirX * 225 + perpX * side * 0.5;
        this.ball.vy = this.ball.superBaseDirY * 225 + perpY * side * 0.5;
      } else if (this.ball.superType === 'rhino') {
        // ¡TIRO RINOCERONTE! Arranca lento pisando fuerte, luego embiste turbo buscando defensas delante como target para limpiar el camino!
        this.ball.z = 0;
        this.ball.vz = 0;
        const charging = this.ball.superTimer > 0.42;
        const spd = charging ? 285 : 115;
        let aimX = this.ball.superBaseDirX;
        let aimY = this.ball.superBaseDirY;
        if (charging) {
          const atkDir = this.getAttackDir(this.ball.lastTouchTeam);
          let bestTarget: PlayerEntity | null = null;
          let bestDist = 135;
          for (const opp of this.players) {
            if (opp.teamIndex === this.ball.lastTouchTeam || opp.isKeeper || this.isIncapacitated(opp)) continue;
            const ahead = (opp.x - this.ball.x) * atkDir;
            if (ahead > 4 && ahead < 130) {
              const d = Math.hypot(opp.x - this.ball.x, opp.y - this.ball.y);
              if (d < bestDist) {
                bestDist = d;
                bestTarget = opp;
              }
            }
          }
          if (bestTarget) {
            const dx = bestTarget.x - this.ball.x;
            const dy = bestTarget.y - this.ball.y;
            const l = Math.hypot(dx, dy) || 1;
            aimX = dx / l;
            aimY = dy / l;
          } else {
            const gx = this.getTargetGoalX(this.ball.lastTouchTeam);
            const gy = (GAME_CONFIG.GOAL_TOP + GAME_CONFIG.GOAL_BOTTOM) / 2;
            const dx = gx - this.ball.x;
            const dy = gy - this.ball.y;
            const l = Math.hypot(dx, dy) || 1;
            aimX = dx / l;
            aimY = dy / l;
          }
        }
        this.ball.vx = aimX * spd;
        this.ball.vy = aimY * spd;
      } else if (this.ball.superType === 'trex') {
        this.ball.z = Math.abs(Math.sin(this.ball.superTimer * 10)) * 7;
        this.ball.vz = 0;
        this.ball.vx = this.ball.superBaseDirX * 240;
        this.ball.vy = this.ball.superBaseDirY * 240;
        if (Math.sin(this.ball.superTimer * 10) < -0.92) {
          this.shakeTimer = Math.max(this.shakeTimer, 0.08);
        }
      } else if (this.ball.superType === 'unicorn') {
        this.ball.vx = this.ball.superBaseDirX * 238;
        this.ball.vy = this.ball.superBaseDirY * 238;
        if (this.ball.z <= 1 && this.ball.vz <= 5) {
          this.ball.vz = 115;
        }
      } else if (this.ball.superType === 'phoenix') {
        // ¡TIRO FÉNIX! 0..0.95s: Huevo sube desde el piso agrietándose -> 0.95s+: ¡Eclosiona el Fénix y baja en fuego al arco!
        if (this.ball.superTimer < 0.95) {
          this.ball.vx = 0;
          this.ball.vy = 0;
          this.ball.vz = 66;
        } else {
          if (!this.ball.portalUsed) {
            // Reutilizamos el flag para detonar la eclosión 1 sola vez!
            this.ball.portalUsed = true;
            this.shakeTimer = Math.max(this.shakeTimer, 0.24);
            this.spawnImpact(this.ball.x, this.ball.y, this.ball.z, '#f97316', '#fde047', 1.4, '¡FÉNIX!', 0.06);
            audio.superShot();
            audio.playSuperSample('./assets/sfx_phoenix.mp3', 0.94);
          }
          const targetGoalX = this.getTargetGoalX(this.ball.lastTouchTeam);
          const distG = Math.abs(targetGoalX - this.ball.x);
          this.ball.vx = this.ball.superBaseDirX * 265;
          this.ball.vy = this.ball.superBaseDirY * 265;
          this.ball.vz = distG < 140 ? -Math.max(0, this.ball.z - 8) * 3.5 : 0;
        }
      } else if (this.ball.superType === 'octopus') {
        const perpX = -this.ball.superBaseDirY;
        const perpY = this.ball.superBaseDirX;
        const swim = Math.sin(this.ball.superTimer * 11) * 145;
        this.ball.vx = this.ball.superBaseDirX * 235 + perpX * swim * 0.3;
        this.ball.vy = this.ball.superBaseDirY * 235 + perpY * swim * 0.3;
      } else if (this.ball.superType === 'ufo') {
        this.ball.z = 18 + Math.sin(this.ball.superTimer * 8) * 3;
        this.ball.vz = 0;
        this.ball.vx = this.ball.superBaseDirX * 232;
        this.ball.vy = this.ball.superBaseDirY * 232;
        for (const opp of this.players) {
          if (opp.teamIndex === this.ball.lastTouchTeam || opp.isKeeper || this.isIncapacitated(opp)) continue;
          if (Math.hypot(opp.x - this.ball.x, opp.y - this.ball.y) < 34 && opp.z < 12) {
            opp.vz = Math.max(opp.vz, 130);
          }
        }
      } else if (this.ball.superType === 'portal') {
        this.ball.vx = this.ball.superBaseDirX * 245;
        this.ball.vy = this.ball.superBaseDirY * 245;
        const targetGoalX = this.getTargetGoalX(this.ball.lastTouchTeam);
        if (!this.ball.portalUsed && this.ball.superTimer >= 0.28 && Math.abs(targetGoalX - this.ball.x) > 130) {
          this.ball.portalUsed = true;
          this.ball.x += this.ball.superBaseDirX * 115;
          this.ball.y = clamp(
            this.ball.y + this.ball.superBaseDirY * 115,
            GAME_CONFIG.FIELD_TOP + 18,
            GAME_CONFIG.FIELD_BOTTOM - 18
          );
          this.ball.trail = [];
          audio.jump();
        }
      } else if (this.ball.superType === 'bees') {
        // Fase 1 (0..0.75s): recoge el enjambre de abejas en el lugar -> Fase 2: ¡sale disparado en nube masiva!
        if (this.ball.superTimer < 0.75) {
          this.ball.vx = 0;
          this.ball.vy = 0;
          this.ball.vz = 0;
          this.ball.z = 10;
        } else {
          const perpX = -this.ball.superBaseDirY;
          const perpY = this.ball.superBaseDirX;
          const buzz = Math.sin(this.ball.superTimer * 26) * 155;
          this.ball.vx = this.ball.superBaseDirX * 245 + perpX * buzz * 0.3;
          this.ball.vy = this.ball.superBaseDirY * 245 + perpY * buzz * 0.3;
        }
      } else if (this.ball.superType === 'cactus') {
        // Fase 1 (0..0.85s): ¡El cactus gigante brota rompiendo el suelo (invulnerable)! -> Fase 2: ¡sale disparado girando con espinas!
        if (this.ball.superTimer < 0.85) {
          this.ball.vx = 0;
          this.ball.vy = 0;
          this.ball.vz = 0;
          this.ball.z = 0;
        } else {
          if (!this.ball.portalUsed) {
            this.ball.portalUsed = true;
            this.shakeTimer = Math.max(this.shakeTimer, 0.2);
            this.spawnImpact(this.ball.x, this.ball.y, 6, '#16a34a', '#fde047', 1.25, '🌵¡ESPINAS!', 0.05);
            audio.superShot();
          }
          this.ball.z = 6;
          this.ball.vx = this.ball.superBaseDirX * 260;
          this.ball.vy = this.ball.superBaseDirY * 260;
        }
      } else {
        // Bomba, Congelador, Bola Disco: impulso constante garantizado hasta la portería!
        this.ball.vx = this.ball.superBaseDirX * 245;
        this.ball.vy = this.ball.superBaseDirY * 245;
      }
    }

    // Integrar posición del balón (con blindaje anti-NaN para evitar que la cámara se salga o ponga pantalla negra!)
    if (!Number.isFinite(this.ball.vx)) this.ball.vx = 0;
    if (!Number.isFinite(this.ball.vy)) this.ball.vy = 0;
    if (!Number.isFinite(this.ball.vz)) this.ball.vz = 0;
    this.ball.x += this.ball.vx * dt;
    this.ball.y += this.ball.vy * dt;
    this.ball.z += this.ball.vz * dt;
    if (!Number.isFinite(this.ball.x) || !Number.isFinite(this.ball.y)) {
      this.ball.x = (GAME_CONFIG.FIELD_LEFT + GAME_CONFIG.FIELD_RIGHT) * 0.5;
      this.ball.y = (GAME_CONFIG.FIELD_TOP + GAME_CONFIG.FIELD_BOTTOM) * 0.5;
      this.ball.z = 0;
      this.ball.vx = 0;
      this.ball.vy = 0;
      this.ball.vz = 0;
    }
    this.ball.spin += Math.hypot(this.ball.vx, this.ball.vy) * dt * 0.05;

    // Gravedad y rebote (los Súper Tiros ignoran la fricción; Meteorito y Fénix controlan su propia altura!)
    if (this.ball.z > 0) {
      if (this.ball.superType !== 'meteor' && this.ball.superType !== 'phoenix') {
        this.ball.vz -= GAME_CONFIG.GRAVITY * dt;
      }
      if (!this.ball.superType) {
        this.ball.vx *= GAME_CONFIG.BALL_AIR_DRAG;
        this.ball.vy *= GAME_CONFIG.BALL_AIR_DRAG;
      }
    } else {
      this.ball.z = 0;
      // ¡Impacto del Tiro Meteorito contra la cancha -> CRÁTER ANIMADO con magma + explosión y sigue rasante al gol!
      if (this.ball.superType === 'meteor' && this.ball.meteorDiveStarted && Math.abs(this.ball.vz) > 45) {
        if (this.meteorCraters.length >= 4) this.meteorCraters.shift();
        this.meteorCraters.push({ x: this.ball.x, y: this.ball.y, life: 5.0, maxLife: 5.0 });
        this.shakeTimer = Math.max(this.shakeTimer, 0.28);
        this.spawnImpact(this.ball.x, this.ball.y, 2, '#f97316', '#fde047', 1.45, 'BOOM!', 0.065);
        audio.playSample('./assets/sfx_meteor_impact.mp3', 0.96);
        for (let e = 0; e < 12; e++) {
          this.spawnSurfaceParticle(
            this.ball.x,
            this.ball.y,
            e % 2 === 0 ? '#f97316' : '#fde047',
            2.4,
            95,
            110
          );
        }
        // Después de abrir el cráter, sigue derecho al arco a toda velocidad!
        this.ball.vz = 0;
        const atkDir = this.getAttackDir(this.ball.lastTouchTeam);
        if (Math.abs(this.ball.vx) < 220) {
          this.ball.vx = atkDir * 280;
        }
        audio.ko();
      } else if (!this.ball.superType && this.getSandPitAt(this.ball.x, this.ball.y)) {
        // ¡En la cancha de arena, si el balón cae en un bache de arena se queda quieto allí sin rebotar!
        this.ball.vx = 0;
        this.ball.vy = 0;
        this.ball.vz = 0;
      } else if (Math.abs(this.ball.vz) > 35) {
        this.ball.vz = -this.ball.vz * GAME_CONFIG.BALL_BOUNCE;
      } else {
        this.ball.vz = 0;
      }
      if (!this.ball.superType) {
        if (this.ball.z <= 1 && this.getSandPitAt(this.ball.x, this.ball.y)) {
          this.ball.vx = 0;
          this.ball.vy = 0;
          this.ball.vz = 0;
        } else {
          this.ball.vx *= this.pitch.ballFriction;
          this.ball.vy *= this.pitch.ballFriction;
        }
      }
      const isSuperStartup =
        (this.ball.superType === 'cactus' && this.ball.superTimer < 0.85) ||
        (this.ball.superType === 'phoenix' && this.ball.superTimer < 0.95) ||
        (this.ball.superType === 'bees' && this.ball.superTimer < 0.75) ||
        (this.ball.superType === 'meteor' && this.ball.superTimer < 1.55);
      if (!isSuperStartup && Math.hypot(this.ball.vx, this.ball.vy) < 40) {
        this.ball.superType = null;
        this.ball.trail = [];
      }
    }

    // Rebote del balón en piedras aleatorias de la cancha (los Súper Tiros pasan por encima sin desviarse!)
    if (!this.ball.superType && this.activeRocks.length > 0 && this.ball.z < 9) {
      for (const rock of this.activeRocks) {
        const dx = this.ball.x - rock.x;
        const dy = this.ball.y - rock.y;
        const dist = Math.hypot(dx, dy);
        if (dist < rock.r + GAME_CONFIG.BALL_RADIUS && dist > 0.1) {
          const nx = dx / dist;
          const ny = dy / dist;
          const spd = Math.max(60, Math.hypot(this.ball.vx, this.ball.vy) * 0.85);
          this.ball.vx = nx * spd;
          this.ball.vy = ny * spd;
          this.ball.vz = Math.max(this.ball.vz, 55);
          audio.wallBounce();
          break;
        }
      }
    }

    // Intercepción / atajada del arquero / impacto con jugadores
    const isSuperInvulnerableStartup =
      (this.ball.superType === 'phoenix' && this.ball.superTimer < 0.95) ||
      (this.ball.superType === 'cactus' && this.ball.superTimer < 0.85) ||
      (this.ball.superType === 'bees' && this.ball.superTimer < 0.75);
    if (!isSuperInvulnerableStartup && this.ball.pickupCooldown <= 0 && this.phase === 'playing') {
      const ballSpeed = Math.hypot(this.ball.vx, this.ball.vy);
      for (const p of this.players) {
        // Un jugador aturdido, KO, sin rayas, congelado, agarrado o lanzado NO puede cabecear ni tocar el balón!
        if (this.isIncapacitated(p) || p.stealCooldown > 0) continue;
        // Quien acaba de soltar el pase/tiro no puede volver a golpearlo ni atraparlo inmediatamente!
        if (p.id === this.lastReleasedByPlayerId && this.lastReleasedLockTimer > 0) continue;
        const dist = Math.hypot(p.x - this.ball.x, p.y - this.ball.y);
        const jumpingIntoMeteor = this.ball.superType === 'meteor' && p.z > 2;
        const isGiantBowling = this.ball.superType === 'bowling';
        const isIceWall = this.ball.superType === 'freeze' || this.ball.superType === 'trex';
        const isDragon = this.ball.superType === 'dragon';
        const isBigHeart = this.ball.superType === 'heart' || this.ball.superType === 'beer';
        const isUpgradedRhino =
          this.ball.superType === 'rhino' &&
          this.ball.lastTouchTeam === 0 &&
          playerProfile.isSuperShotUpgraded('rhino');
        const reach =
          p.state === 'hurricane'
            ? 22
            : isIceWall
              ? 28
              : isUpgradedRhino
                ? 26
                : isBigHeart
                  ? 23
                  : isDragon
                    ? 22
                    : isGiantBowling
                      ? 21
                      : p.isKeeper
                        ? p.state === 'dive'
                          ? p.recruitTrait === 'keeper' ? 34 : 31
                          : p.recruitTrait === 'keeper' ? 21 : 19
                        : jumpingIntoMeteor
                          ? 16
                          : 11;
        const zReach =
          p.state === 'hurricane'
            ? 30
            : p.isKeeper
              ? p.state === 'dive'
                ? 42
                : 30
              : jumpingIntoMeteor
                ? 28
                : isDragon || isBigHeart
                  ? 24
                  : 16;
        if (dist < reach && Math.abs(this.ball.z - p.z) < zReach) {
          // --- LÓGICA ESPECIAL DEL ARQUERO (Sistema de 3 puntos por Súper Tiro; tiros normales NO le quitan vida!) ---
          if (p.isKeeper && p.teamIndex !== this.ball.lastTouchTeam) {
            if (this.ball.superType) {
              const isMarkableShot =
                this.ball.superType === 'meteor' || this.ball.superType === 'portal';
              const isSecondMarkedHit =
                isMarkableShot && (this.keeperMeteorSaves[p.teamIndex] >= 1 || Boolean(p.keeperMarked));
              const keeperShotUpgraded =
                this.ball.lastTouchTeam === 0 && playerProfile.isSuperShotUpgraded(this.ball.superType);
              // Mejoras Nv.2 de Tiros Aéreos Legendarios dejan estado adicional al arquero (retraso de recuperación / aturdimiento / abducción)!
              this.keeperRegenTimer[p.teamIndex] =
                keeperShotUpgraded &&
                  (this.ball.superType === 'phoenix' ||
                    this.ball.superType === 'meteor' ||
                    this.ball.superType === 'dragon')
                  ? -12
                  : 0;

              if (this.ball.superType === 'trex') {
                this.spawnImpact(p.x, p.y, p.z, '#22c55e', '#fde047', 1.5, '¡ÑAM!', 0.1);
              } else if (this.ball.superType === 'ufo') {
                p.vz = keeperShotUpgraded ? 265 : 240;
                this.spawnImpact(
                  p.x,
                  p.y,
                  p.z,
                  '#4ade80',
                  '#ffffff',
                  1.45,
                  keeperShotUpgraded ? '🛸 ¡ABDUCCIÓN NV.2!' : '¡ABDUCIDO!',
                  0.09
                );
              } else if (keeperShotUpgraded && this.ball.superType === 'phoenix') {
                this.spawnImpact(p.x, p.y, p.z + 8, '#f97316', '#fde047', 1.35, '🔥 ¡QUEMADO +12s!', 0.06);
              } else if (keeperShotUpgraded && this.ball.superType === 'dragon') {
                p.shockTimer = Math.max(p.shockTimer, 1.5);
                this.spawnImpact(p.x, p.y, p.z + 8, '#ef4444', '#fde047', 1.35, '🐉 ¡CHAMUSCADO!', 0.06);
              } else if (keeperShotUpgraded && (this.ball.superType === 'kame' || this.ball.superType === 'spiralbeam')) {
                p.shockTimer = Math.max(p.shockTimer, 1.5);
                this.spawnImpact(p.x, p.y, p.z + 8, '#38bdf8', '#fde047', 1.4, '⚡ ¡ATURDIDO!', 0.06);
              } else if (keeperShotUpgraded && this.ball.superType === 'meteor') {
                p.shockTimer = Math.max(p.shockTimer, 1.5);
                this.spawnImpact(p.x, p.y, p.z + 8, '#f97316', '#fef08a', 1.4, '☄️ ¡IMPACTO +12s!', 0.06);
              }

              if (this.ball.superType === 'thunder') {
                // ¡Cae un relámpago inmediato del cielo sobre el arquero y vuelve a sonar el trueno al final!
                this.spawnImpact(p.x, p.y, p.z + 6, '#38bdf8', '#fde047', 1.5, '⚡ ¡TRUENO!', 0.05);
                audio.thunder();
                audio.playSample('./assets/sfx_lightning_bolt.mp3', 1.1, 0.62);
              }

              // Cada punto restante del Súper Tiro (3 - defensas que lo golpearon) equivale a 1 raya (30 HP) del arquero!
              const remainingPts = Math.max(1, this.ball.superHitsRemaining);
              const shotPowerHp = remainingPts * 30;

              // Si el arquero tiene TODA su vida (3 rayas = 90 HP) y llega un Súper Tiro estándar de 3 pts (sin bono +1)
              // -> ¡Atajada heroica SIN mandarlo a volar, queda con 1 sola raya (30 HP)!
              // Si el Súper Tiro viene POTENCIADO con 4+ pts (por Batidora acertada o Fénix), ¡LO LEVANTA PARA GOL!
              if (p.hp >= p.maxHp && remainingPts === 3 && !isSecondMarkedHit) {
                if (isMarkableShot) {
                  this.keeperMeteorSaves[p.teamIndex] += 1;
                  p.keeperMarked = true;
                }
                p.hp = 30;
                p.flashTimer = 0.5;
                this.shakeTimer = Math.max(this.shakeTimer, 0.24);
                this.ball.superType = null;
                this.ball.trail = [];
                this.giveBallTo(p);
                p.aiThinkTimer = 1.65;
                this.spawnImpact(p.x, p.y, p.z + 8, '#38bdf8', '#fde047', 1.3, '¡ATAJADÓN!', 0.06);
                audio.pass();
                break;
              }

              // Si el Súper Tiro trae MÁS poder que la vida actual del arquero (ej: arquero con 2 rayas vs tiro de 3 pts)
              // O es 2do golpe marcado de Meteorito/Portal -> ¡LO LEVANTA CON ARQUERO Y TODO PARA GOL!
              if (p.hp < shotPowerHp || isSecondMarkedHit) {
                p.vz = 215;
                this.damagePlayer(p, p.maxHp, this.ball.vx, this.ball.vy, this.ball.lastTouchTeam);
                continue; // el balón NO se frena -> gol!
              }

              // Si fue el 1er Meteorito o Portal desde el último gol/tiempo, queda marcado
              if (isMarkableShot) {
                this.keeperMeteorSaves[p.teamIndex] += 1;
                p.keeperMarked = true;
              }

              // Si al arquero le SOBRA vida tras absorber los puntos restantes (ej: 2 defensas + arquero -> queda con 2 rayas; 1 defensa -> queda con 1 raya!)
              if (p.hp > shotPowerHp) {
                p.hp -= shotPowerHp;
                p.flashTimer = 0.45;
                this.shakeTimer = Math.max(this.shakeTimer, 0.2);
                this.ball.superType = null;
                this.ball.trail = [];
                this.giveBallTo(p);
                p.aiThinkTimer = 1.65;
                this.spawnImpact(p.x, p.y, p.z + 8, '#38bdf8', '#fde047', 1.15, '¡ATAJADA!', 0.05);
                audio.pass();
                break;
              }

              // Si le quedaba exactamente la vida justa (ej: 1 raya vs 1 pt restante tras 2 defensas) -> rebote KO!
              p.vz = 155;
              this.damagePlayer(p, p.maxHp, this.ball.vx * 0.5, this.ball.vy * 0.5, this.ball.lastTouchTeam);
              this.ball.superType = null;
              this.ball.trail = [];
              const reboundDir = this.getAttackDir(p.teamIndex);
              this.ball.vx = reboundDir * 95;
              this.ball.vy = (Math.random() - 0.5) * 90;
              this.ball.vz = 95;
              this.ball.pickupCooldown = 0.28;
              break;
            }

            // Tiros normales NUNCA le quitan vida al arquero: los atrapa limpio y saca ALTO!
            this.giveBallTo(p);
            p.aiThinkTimer = 1.65;
            p.flashTimer = 0.35;
            audio.pass();
            break;
          }

          // Un Súper Tiro en vuelo NUNCA puede ser alterado ni detenido por el mismo equipo que lo pateó!
          if (this.ball.superType && p.teamIndex === this.ball.lastTouchTeam) {
            continue;
          }

          // Si es Súper Tiro de rival contra jugador de campo: ¡LOS LEVANTA (y aplica Mejora Nv.2 si está comprada en la Tienda)!
          if (this.ball.superType && p.teamIndex !== this.ball.lastTouchTeam) {
            const st = this.ball.superType;
            const upgraded =
              this.ball.lastTouchTeam === 0 && playerProfile.isSuperShotUpgraded(st);

            if (st === 'freeze') {
              p.frozenTimer = upgraded ? 3.0 : 1.6;
              p.hasBall = false;
              audio.ko();
            } else if (st === 'rubik' && upgraded) {
              // ¡MEJORA TIRO RUBIK: 3 segundos en stun con piso de Cubo de Rubik 3×3 alrededor del jugador!
              p.rubikStunTimer = 3.0;
              p.state = 'hurt';
              p.stateTimer = 3.0;
              p.vx = 0;
              p.vy = 0;
              p.hasBall = false;
              this.spawnImpact(p.x, p.y, p.z + 10, '#3b82f6', '#facc15', 1.25, '🧩 ¡RUBIK 3s!', 0.05);
              audio.ko();
            } else if (st === 'bees' && upgraded) {
              // ¡MEJORA TIRO ABEJAS: 3 segundos inmovilizados espantando el enjambre!
              p.shockTimer = 3.0;
              p.state = 'hurt';
              p.stateTimer = 3.0;
              p.vx = 0;
              p.vy = 0;
              p.hasBall = false;
              this.spawnImpact(p.x, p.y, p.z + 10, '#facc15', '#18181b', 1.2, '🐝 ¡3s INMÓVIL!', 0.05);
              audio.ko();
            } else if (st === 'disco') {
              const dur = upgraded ? 2.5 : 1.3;
              p.shockTimer = dur;
              p.state = 'hurt';
              p.stateTimer = dur;
              p.vx = 0;
              p.vy = 0;
              p.hasBall = false;
              audio.blip();
            } else if ((st === 'lightning' || st === 'octopus') && upgraded) {
              const dur = st === 'octopus' ? 3.0 : 2.5;
              p.shockTimer = dur;
              p.state = 'hurt';
              p.stateTimer = dur;
              p.vx = 0;
              p.vy = 0;
              p.hasBall = false;
              this.spawnImpact(
                p.x,
                p.y,
                p.z + 10,
                st === 'octopus' ? '#a855f7' : '#38bdf8',
                '#fde047',
                1.2,
                st === 'octopus' ? '🐙 ¡TINTA 3s!' : '⚡ ¡DESCARGA!',
                0.05
              );
              audio.ko();
            } else {
              p.vz =
                st === 'ufo' && upgraded
                  ? 265
                  : st === 'tornado' && upgraded
                    ? 250
                    : st === 'rhino' || st === 'trex'
                      ? 235
                      : st === 'shark' || st === 'meteor'
                        ? 215
                        : 175;

              // ¡MEJORA TIRO TIBURÓN: deja un charco de agua al impactar que frena rivales!
              if (st === 'shark' && upgraded) {
                if (this.activePuddles.length >= 6) this.activePuddles.shift();
                this.activePuddles.push({ x: p.x, y: p.y, r: 26 });
                this.spawnImpact(p.x, p.y, 4, '#38bdf8', '#e0f2fe', 1.15, '🦈 ¡CHARCO!', 0.04);
              }

              // Si es Tiro Bomba TNT -> deja rastro de pólvora / piso quemado al estallar!
              if (st === 'thunder') {
                // ¡Cae un relámpago inmediato del cielo sobre cada jugador que se atraviese y lo electrocuta!
                const shockDur = upgraded ? 3.0 : 2.1;
                p.shockTimer = Math.max(p.shockTimer, shockDur);
                this.spawnImpact(p.x, p.y, p.z + 4, '#38bdf8', '#fde047', 1.45, '⚡ ¡TRUENO!', 0.05);
                audio.thunder();
              }
              if (st === 'bomb') {
                if (this.meteorCraters.length >= 4) this.meteorCraters.shift();
                this.meteorCraters.push({ x: this.ball.x, y: this.ball.y, life: 5.5, maxLife: 5.5, kind: 'bomb' });
                this.spawnImpact(this.ball.x, this.ball.y, 2, '#ef4444', '#fde047', 1.4, '¡BUUUM!', 0.06);
                audio.bombExplosion();
              }

              // ¡MEJORA Onda / Rugido / Cráter / Aliento de Fuego: hace tropezar a rivales cercanos!
              if (upgraded && (st === 'bomb' || st === 'meteor' || st === 'dragon' || st === 'trex' || st === 'tornado')) {
                for (const near of this.players) {
                  if (near.id === p.id || near.teamIndex === this.ball.lastTouchTeam || near.isKeeper || this.isIncapacitated(near)) continue;
                  if (Math.hypot(near.x - p.x, near.y - p.y) < 46) {
                    near.state = 'hurt';
                    near.stateTimer = 1.6;
                    near.vx = (near.x - p.x) * 2.2;
                    near.vy = (near.y - p.y) * 2.2;
                  }
                }
              }

              // Efectos post-KO (3s con Mejora Nv.2 comprada en Tienda!)
              if (st === 'cactus' && upgraded) {
                p.cactusThornsPending = true;
              } else if (st === 'heart' && upgraded) {
                p.heartCharmedPending = true;
              } else if (st === 'beer' && upgraded) {
                p.beerDizzyPending = true;
              } else if (st === 'bees') {
                p.beesStungPending = true;
              }

              // Incluso si el Meteorito está subiendo vertical (vx=0, vy=0), los manda a volar lejos!
              const hasHoriz = Math.abs(this.ball.vx) + Math.abs(this.ball.vy) > 5;
              const hitDirX = hasHoriz ? this.ball.vx : (p.x - this.ball.x || this.ball.superBaseDirX);
              const hitDirY = hasHoriz ? this.ball.vy : (p.y - this.ball.y || this.ball.superBaseDirY);
              this.damagePlayer(p, 999, hitDirX, hitDirY, this.ball.lastTouchTeam);

              // ¡MEJORA TIRO APLANADORA: +2s extra de KO en el suelo!
              if (st === 'bowling' && upgraded && p.koTimer > 0) {
                p.koTimer += 2.0;
                p.koMaxDuration += 2.0;
              }
            }
            this.ball.superHitsRemaining -= 1;
            if (this.ball.superHitsRemaining <= 0) {
              // ¡3er jugador detiene el Súper Tiro (incluso si el Meteorito iba subiendo)!
              const hadHoriz = Math.abs(this.ball.vx) + Math.abs(this.ball.vy) > 10;
              this.ball.superType = null;
              this.ball.meteorDiveStarted = false;
              this.ball.trail = [];
              this.ball.vx = hadHoriz ? this.ball.vx * -0.3 : -this.ball.superBaseDirX * 75;
              this.ball.vy = hadHoriz ? this.ball.vy * 0.4 : (Math.random() - 0.5) * 70;
              this.ball.vz = 85;
              break;
            }
            this.ball.vx *= 0.9;
            this.ball.vy *= 0.9;
            continue;
          }
          // ¡Si el balón llega justo mientras hace la BATIDORA -> remate giratorio (o SÚPER TIRO si está cargado y en ataque)!
          if (p.state === 'hurricane') {
            const useSuper = this.canUseSuperShot(p);
            this.shootBall(p, p.facing, 0, useSuper, true);
            break;
          }
          // ¡Si el jugador saltó a buscar un balón alto -> CABEZAZO automático al contacto aéreo!
          if (!p.isKeeper && p.z > 4 && this.ball.z > 6) {
            if (p.orderType === 'pass' && !p.isCaptain) {
              const cap = this.players.find((pl) => pl.teamIndex === p.teamIndex && pl.isCaptain);
              if (cap && !this.isIncapacitated(cap)) {
                this.headerPassToTarget(p, cap, false);
                break;
              }
            }
            const useSuper = this.canUseSuperShot(p);
            const atkDir = this.getAttackDir(p.teamIndex);
            this.shootBall(p, atkDir, 0, useSuper, true);
            p.state = 'header';
            p.stateTimer = 0.42;
            p.vx = atkDir * (p.speed * 1.45);
            break;
          }

          // ¡TIRO NORMAL A QUEMARROPA contra un jugador de campo rival -> lo deshabilita (rodilla al suelo) un momento!
          if (
            !p.isKeeper &&
            !this.ball.superType &&
            p.teamIndex !== this.ball.lastTouchTeam &&
            ballSpeed > 148
          ) {
            p.state = 'hurt';
            p.stateTimer = 1.15;
            p.vx = this.ball.vx * 0.22;
            p.vy = this.ball.vy * 0.22;
            p.flashTimer = 0.35;
            this.ball.vx *= -0.35;
            this.ball.vy = (Math.random() - 0.5) * 75;
            this.ball.vz = 65;
            this.ball.pickupCooldown = 0.25;
            this.spawnImpact(p.x, p.y, p.z + 8, '#f97316', '#fde047', 0.95, '¡BALONAZO!', 0.04);
            audio.tackle();
            break;
          }

          this.giveBallTo(p);
          if (p.isKeeper) {
            p.aiThinkTimer = this.practiceMode ? 0.65 : 1.65;
          }
          audio.pass();
          break;
        }
      }
    }
  }

  private checkGoalAndBounds(): void {
    const { FIELD_LEFT, FIELD_RIGHT, FIELD_TOP, FIELD_BOTTOM, GOAL_TOP, GOAL_BOTTOM, GOAL_HEIGHT } =
      GAME_CONFIG;

    const inGoalY = this.ball.y > GOAL_TOP + 2 && this.ball.y < GOAL_BOTTOM - 2;

    // Gol en arco derecho -> anota el equipo que ataca hacia la derecha!
    if (this.ball.x > FIELD_RIGHT + 3 && inGoalY && this.ball.z <= GOAL_HEIGHT) {
      const scoringTeam: 0 | 1 = this.getAttackDir(0) === 1 ? 0 : 1;
      this.scoreGoal(scoringTeam, 'right');
      return;
    }

    // Gol en arco izquierdo -> anota el equipo que ataca hacia la izquierda!
    if (this.ball.x < FIELD_LEFT - 3 && inGoalY && this.ball.z <= GOAL_HEIGHT) {
      const scoringTeam: 0 | 1 = this.getAttackDir(0) === -1 ? 0 : 1;
      this.scoreGoal(scoringTeam, 'left');
      return;
    }

    // Cancha cerrada tipo hockey/showbol: ¡REBOTES EN TODOS LOS MUROS!
    // Si un Súper Tiro pega en un muro lateral, de fondo o en el palo/travesaño -> vuelve a balón normal (no queda dando vueltas!)
    const bounceRestitution = 0.86;
    const pad = GAME_CONFIG.BALL_RADIUS;
    let bouncedWall = false;
    let hitGoalpost = false;

    // Muros superior e inferior + malla
    if (this.ball.y < FIELD_TOP + pad) {
      this.ball.y = FIELD_TOP + pad;
      this.ball.vy = Math.abs(this.ball.vy) * bounceRestitution;
      bouncedWall = true;
      if (Math.abs(this.ball.vy) > 18) audio.wallBounce();
    } else if (this.ball.y > FIELD_BOTTOM - pad) {
      this.ball.y = FIELD_BOTTOM - pad;
      this.ball.vy = -Math.abs(this.ball.vy) * bounceRestitution;
      bouncedWall = true;
      if (Math.abs(this.ball.vy) > 18) audio.wallBounce();
    }

    // Muros izquierdo y derecho (fuera de la boca del arco, o por encima del travesaño / palos)
    const blockedByEndWall = !inGoalY || this.ball.z > GOAL_HEIGHT;
    if (blockedByEndWall) {
      if (this.ball.x > FIELD_RIGHT - pad) {
        this.ball.x = FIELD_RIGHT - pad;
        this.ball.vx = -Math.abs(this.ball.vx) * bounceRestitution;
        bouncedWall = true;
        if (
          Math.abs(this.ball.y - GOAL_TOP) <= 12 ||
          Math.abs(this.ball.y - GOAL_BOTTOM) <= 12 ||
          (inGoalY && this.ball.z > GOAL_HEIGHT)
        ) {
          hitGoalpost = true;
        }
        if (Math.abs(this.ball.vx) > 18) audio.wallBounce();
      } else if (this.ball.x < FIELD_LEFT + pad) {
        this.ball.x = FIELD_LEFT + pad;
        this.ball.vx = Math.abs(this.ball.vx) * bounceRestitution;
        bouncedWall = true;
        if (
          Math.abs(this.ball.y - GOAL_TOP) <= 12 ||
          Math.abs(this.ball.y - GOAL_BOTTOM) <= 12 ||
          (inGoalY && this.ball.z > GOAL_HEIGHT)
        ) {
          hitGoalpost = true;
        }
        if (Math.abs(this.ball.vx) > 18) audio.wallBounce();
      }
    }

    if (bouncedWall && this.ball.superType) {
      this.ball.superType = null;
      this.ball.superBonusLevel = 0;
      this.ball.trail = [];
      this.ball.vx *= 0.62;
      this.ball.vy *= 0.62;
      this.ball.vz = Math.max(this.ball.vz, 55);
      if (hitGoalpost) {
        this.shakeTimer = Math.max(this.shakeTimer, 0.16);
        this.spawnImpact(this.ball.x, this.ball.y, this.ball.z, '#fde047', '#ffffff', 1.15, '¡PALO!', 0.04);
      }
    }
  }

  private scoreGoal(scoringTeam: 0 | 1, goalSide: 'left' | 'right'): void {
    this.score[scoringTeam] += 1;
    const wasSuperGoal = Boolean(this.ball.superType);
    this.lastScorerTeam = scoringTeam;
    this.phase = 'goal';
    this.phaseTimer = wasSuperGoal ? 2.45 : 2.1;
    this.goalSlowMoTimer = wasSuperGoal ? 0.65 : 0;
    this.ball.ownerId = null;
    this.ball.superType = null;
    this.ball.vx *= 0.25;
    this.ball.vy *= 0.25;
    this.cutIn = null;
    this.shakeTimer = 0.35;
    if (goalSide === 'right') this.netRippleRight = 0.85;
    else this.netRippleLeft = 0.85;
    this.showBanner('¡GOOOOL!', this.teams[scoringTeam].name, 2.0, '#fde047');
    audio.goal();
  }

  private updateCamera(dt: number): void {
    const cap = this.getUserCaptain();
    // Enfocar principalmente la pelota con ligera anticipación al capitán
    const focusX = this.ball.x * 0.78 + cap.x * 0.22;
    const focusY = this.ball.y * 0.8 + cap.y * 0.2;

    const targetX = clamp(
      focusX - GAME_CONFIG.CANVAS_W / 2,
      0,
      GAME_CONFIG.WORLD_W - GAME_CONFIG.CANVAS_W
    );
    const targetY = clamp(
      focusY - GAME_CONFIG.VIEW_H / 2,
      0,
      GAME_CONFIG.WORLD_H - GAME_CONFIG.VIEW_H
    );

    const lerp = Math.min(1, dt * 5.5);
    this.camX += (targetX - this.camX) * lerp;
    this.camY += (targetY - this.camY) * lerp;
  }

  /** Exporta una foto ultra-ligera del partido para sincronizar 1 vs 1 por Wi-Fi local (Host -> J2) */
  public exportNetSnapshot(
    team0Index: number,
    team1Index: number,
    pitchIndex: number,
    includeStatic = false
  ): NetMatchSnapshot {
    return {
      camX: Math.round(this.camX * 10) / 10,
      camY: Math.round(this.camY * 10) / 10,
      shakeTimer: this.shakeTimer,
      netRippleLeft: this.netRippleLeft,
      netRippleRight: this.netRippleRight,
      half: this.half,
      clockSec: Math.round(this.clockSec * 10) / 10,
      isGoldenGoal: this.isGoldenGoal,
      phase: this.phase,
      score: [this.score[0], this.score[1]],
      koCount: [this.koCount[0], this.koCount[1]],
      superCharge: [Math.round(this.superCharge[0]), Math.round(this.superCharge[1])],
      superPowerBonus: [this.superPowerBonus[0], this.superPowerBonus[1]],
      superFlashTimer: [this.superFlashTimer[0], this.superFlashTimer[1]],
      team0Index,
      team1Index,
      pitchIndex,
      banner: this.banner
        ? { text: this.banner.text, subtext: this.banner.subtext, color: this.banner.color }
        : null,
      cutIn: this.cutIn,
      stormLightning: this.stormLightning,
      fieldTornado: this.fieldTornado,
      ...(includeStatic
        ? {
          activeRocks: this.activeRocks,
          activeSandPits: this.activeSandPits,
          activePuddles: this.activePuddles,
        }
        : {}),
      ball: {
        x: Math.round(this.ball.x * 10) / 10,
        y: Math.round(this.ball.y * 10) / 10,
        z: Math.round(this.ball.z * 10) / 10,
        vx: Math.round(this.ball.vx),
        vy: Math.round(this.ball.vy),
        spin: Math.round(this.ball.spin * 10) / 10,
        superType: this.ball.superType,
        superTimer: Math.round(this.ball.superTimer * 100) / 100,
        superBonusLevel: this.ball.superBonusLevel ?? 0,
        trail: this.ball.trail.slice(-8),
      },
      players: this.players.map((p) => ({
        id: p.id,
        teamIndex: p.teamIndex,
        x: Math.round(p.x * 10) / 10,
        y: Math.round(p.y * 10) / 10,
        z: Math.round(p.z * 10) / 10,
        facing: p.facing,
        state: p.state,
        animTime: Math.round(p.animTime * 100) / 100,
        isCaptain: p.isCaptain,
        isUserTeam: p.isUserTeam,
        isKeeper: p.isKeeper,
        hasBall: p.hasBall,
        flashTimer: p.flashTimer,
        hp: p.hp,
        maxHp: p.maxHp,
        koTimer: Math.round(p.koTimer * 100) / 100,
        koMaxDuration: p.koMaxDuration,
        frozenTimer: p.frozenTimer,
        shockTimer: p.shockTimer,
        keeperMarked: Boolean(p.keeperMarked),
        hurricaneReady: p.hurricaneReady,
        hurricaneCharge: p.hurricaneCharge,
        callPassTimer: p.callPassTimer > 0 ? Math.round(p.callPassTimer * 100) / 100 : 0,
        ...(includeStatic ? { cosmetics: p.cosmetics } : {}),
      })),
      meteorCraters: this.meteorCraters,
      impactEffects: this.impactEffects,
      surfaceParticles: this.surfaceParticles,
    };
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
