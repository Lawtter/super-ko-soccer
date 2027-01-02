import type { InputSnapshot } from '../engine/InputManager';
import type { GenderDivision, PlayerCosmetics, SuperShotType } from '../data/teams';
import type { PlayerAnimState } from '../sprites/LayeredPlayer';
import type { PitchRock, RainPuddle, SandPit } from '../data/pitches';
import type {
  TornadoRenderState,
  ImpactEffect,
  LightningRenderState,
  MeteorCrater,
  SurfaceParticle,
} from '../sprites/PitchRenderer';
import type { SuperCutInState } from '../ui/SuperCutIn';

export interface LanRoomState {
  code: string;
  hostName: string;
  guestName: string;
  team0Index: number;
  team0Division: GenderDivision;
  team1Index: number;
  team1Division: GenderDivision;
  pitchIndex: number;
  homeSide?: 0 | 1;
  seriesWins?: [number, number];
  matchesPlayed?: number;
  hostReady?: boolean;
  guestReady?: boolean;
}

export type OpenLanRoom = LanRoomState;

export interface NetPlayerState {
  id: number;
  teamIndex: 0 | 1;
  x: number;
  y: number;
  z: number;
  facing: number;
  state: PlayerAnimState;
  animTime: number;
  isCaptain: boolean;
  isUserTeam: boolean;
  isKeeper: boolean;
  hasBall: boolean;
  flashTimer: number;
  hp: number;
  maxHp: number;
  koTimer: number;
  koMaxDuration: number;
  frozenTimer: number;
  shockTimer: number;
  keeperMarked: boolean;
  hurricaneReady: boolean;
  hurricaneCharge: number;
  callPassTimer?: number;
  cosmetics?: PlayerCosmetics;
}

export interface NetMatchSnapshot {
  camX: number;
  camY: number;
  shakeTimer: number;
  netRippleLeft: number;
  netRippleRight: number;
  half: 1 | 2;
  clockSec: number;
  isGoldenGoal: boolean;
  phase: string;
  score: [number, number];
  koCount: [number, number];
  superCharge: [number, number];
  superPowerBonus?: [number, number];
  superFlashTimer: [number, number];
  team0Index: number;
  team1Index: number;
  pitchIndex: number;
  banner: { text: string; subtext: string; color: string } | null;
  cutIn: SuperCutInState | null;
  stormLightning: LightningRenderState | null;
  fieldTornado: TornadoRenderState | null;
  activeRocks?: PitchRock[];
  activeSandPits?: SandPit[];
  activePuddles?: RainPuddle[];
  ball: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    spin: number;
    superType: SuperShotType | null;
    superTimer: number;
    superBonusLevel?: number;
    trail: Array<{ x: number; y: number; z: number }>;
  };
  players: NetPlayerState[];
  meteorCraters: MeteorCrater[];
  impactEffects: ImpactEffect[];
  surfaceParticles: SurfaceParticle[];
}

export type LanRole = 'none' | 'host' | 'guest';

export interface LanClientCallbacks {
  onRooms?: (rooms: OpenLanRoom[]) => void;
  onRoomCreated?: (room: LanRoomState) => void;
  onGuestJoined?: (room: LanRoomState) => void;
  onJoinedRoom?: (room: LanRoomState) => void;
  onRoomUpdated?: (room: LanRoomState) => void;
  onStartMatch?: (room: LanRoomState) => void;
  onReturnToLobby?: (room: LanRoomState) => void;
  onGuestRequest?: (action: 'rematch' | 'lobby') => void;
  onRemoteInput?: (input: InputSnapshot) => void;
  onSnapshot?: (snap: NetMatchSnapshot) => void;
  onPeerLeft?: (reason: string) => void;
  onError?: (message: string) => void;
  onStatusChange?: (connected: boolean) => void;
  onMatchmakingWaiting?: (waiting: boolean) => void;
}

export class LanClient {
  private ws: WebSocket | null = null;
  public role: LanRole = 'none';
  public roomCode = '';
  public peerName = '';
  public roomState: LanRoomState | null = null;
  public connected = false;
  private cb: LanClientCallbacks;

  constructor(callbacks: LanClientCallbacks) {
    this.cb = callbacks;
  }

  public connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      this.requestRooms();
      return;
    }
    const envUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_ONLINE_WS_URL;
    const host = window.location.hostname;
    const isLocalDev =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.startsWith('192.168.') ||
      host.startsWith('10.') ||
      host.endsWith('.local');
    const isNativeApp =
      window.location.protocol === 'capacitor:' ||
      window.location.protocol === 'file:' ||
      window.location.protocol === 'ionic:';
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = envUrl
      ? envUrl
      : isNativeApp
        ? 'wss://www.lawinmo.com/soccer-ws'
        : isLocalDev
          ? `${proto}//${window.location.host}/ws`
          : `${proto}//${window.location.host}/soccer-ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.connected = true;
      this.cb.onStatusChange?.(true);
      this.requestRooms();
    };

    ws.onmessage = (ev) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      const type = String(msg.type ?? '');
      if (type === 'rooms') {
        this.cb.onRooms?.((msg.rooms as OpenLanRoom[]) || []);
      } else if (type === 'room_created') {
        const room = msg.room as LanRoomState;
        this.role = 'host';
        this.roomCode = room.code;
        this.roomState = room;
        this.cb.onRoomCreated?.(room);
      } else if (type === 'guest_joined') {
        const room = msg.room as LanRoomState;
        this.peerName = room.guestName || 'Jugador 2';
        this.roomState = room;
        this.cb.onGuestJoined?.(room);
      } else if (type === 'joined_room') {
        const room = msg.room as LanRoomState;
        this.role = 'guest';
        this.roomCode = room.code;
        this.peerName = room.hostName || 'Jugador 1';
        this.roomState = room;
        this.cb.onJoinedRoom?.(room);
      } else if (type === 'room_updated') {
        const room = msg.room as LanRoomState;
        this.roomState = room;
        this.cb.onRoomUpdated?.(room);
      } else if (type === 'start_match') {
        const room = msg.room as LanRoomState;
        this.roomState = room;
        this.cb.onStartMatch?.(room);
      } else if (type === 'return_to_lobby') {
        const room = msg.room as LanRoomState;
        this.roomState = room;
        this.cb.onReturnToLobby?.(room);
      } else if (type === 'guest_request') {
        const action = String(msg.action ?? '');
        if (action === 'rematch' || action === 'lobby') {
          this.cb.onGuestRequest?.(action);
        }
      } else if (type === 'input') {
        this.cb.onRemoteInput?.(msg.input as InputSnapshot);
      } else if (type === 'state') {
        this.cb.onSnapshot?.(msg.snapshot as NetMatchSnapshot);
      } else if (type === 'peer_left') {
        this.peerName = '';
        if (this.role === 'guest') {
          this.role = 'none';
          this.roomCode = '';
          this.roomState = null;
        } else if (this.roomState) {
          this.roomState = { ...this.roomState, guestName: '' };
        }
        this.cb.onPeerLeft?.(String(msg.reason ?? 'El otro jugador salió'));
      } else if (type === 'matchmaking_waiting') {
        this.cb.onMatchmakingWaiting?.(true);
      } else if (type === 'matchmaking_cancelled') {
        this.cb.onMatchmakingWaiting?.(false);
      } else if (type === 'error') {
        this.cb.onError?.(String(msg.message ?? 'Error de conexión'));
      }
    };

    ws.onclose = () => {
      this.connected = false;
      this.cb.onStatusChange?.(false);
    };

    ws.onerror = () => {
      this.cb.onError?.('No se pudo conectar al servidor Wi-Fi local');
    };
  }

  private send(payload: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public requestRooms(): void {
    this.send({ type: 'list_rooms' });
  }

  public quickMatch(
    name: string,
    teamIndex: number,
    division: GenderDivision,
    pitchIndex: number
  ): void {
    this.send({ type: 'quick_match', name, teamIndex, division, pitchIndex });
  }

  public cancelMatchmaking(): void {
    this.send({ type: 'cancel_matchmaking' });
  }

  public createRoom(
    hostName: string,
    team0Index: number,
    team0Division: GenderDivision,
    team1Index: number,
    team1Division: GenderDivision,
    pitchIndex: number
  ): void {
    this.send({
      type: 'create_room',
      hostName,
      team0Index,
      team0Division,
      team1Index,
      team1Division,
      pitchIndex,
    });
  }

  public joinRoom(code: string, guestName: string): void {
    this.send({ type: 'join_room', code, guestName });
  }

  public updateRoom(
    patch: Partial<
      Pick<
        LanRoomState,
        'team0Index' | 'team0Division' | 'team1Index' | 'team1Division' | 'pitchIndex' | 'hostReady' | 'guestReady'
      >
    >
  ): void {
    this.send({ type: 'update_room', ...patch });
  }

  public leaveRoom(): void {
    this.send({ type: 'leave_room' });
    this.role = 'none';
    this.roomCode = '';
    this.peerName = '';
    this.roomState = null;
  }

  public startMatch(room: LanRoomState): void {
    this.send({
      type: 'start_match',
      team0Index: room.team0Index,
      team0Division: room.team0Division,
      team1Index: room.team1Index,
      team1Division: room.team1Division,
      pitchIndex: room.pitchIndex,
    });
  }

  public returnToLobby(): void {
    this.send({ type: 'return_to_lobby' });
  }

  public reportMatchResult(winner: 0 | 1): void {
    if (this.role === 'host') {
      this.send({ type: 'report_match_result', winner });
    }
  }

  public requestGuestAction(action: 'rematch' | 'lobby'): void {
    if (this.role === 'guest') {
      this.send({ type: 'request_action', action });
    }
  }

  public sendInput(input: InputSnapshot): void {
    if (this.role === 'guest') {
      this.send({ type: 'input', input });
    }
  }

  public sendSnapshot(snapshot: NetMatchSnapshot): void {
    if (this.role === 'host') {
      this.send({ type: 'state', snapshot });
    }
  }
}
