import type { InputSnapshot } from '../engine/InputManager';
import type { PlayerCosmetics, SuperShotType } from '../data/teams';
import type { PlayerAnimState } from '../sprites/LayeredPlayer';
import type { PitchRock, RainPuddle, SandPit } from '../data/pitches';
import type { TornadoRenderState, ImpactEffect, LightningRenderState, MeteorCrater, SurfaceParticle } from '../sprites/PitchRenderer';
import type { SuperCutInState } from '../ui/SuperCutIn';

export interface OpenLanRoom {
  code: string;
  hostName: string;
  team0Index: number;
  team1Index: number;
  pitchIndex: number;
}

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
  onRoomCreated?: (code: string) => void;
  onGuestJoined?: (guestName: string) => void;
  onJoinedRoom?: (info: { code: string; hostName: string; team0Index: number; team1Index: number; pitchIndex: number }) => void;
  onStartMatch?: (info: { team0Index: number; team1Index: number; pitchIndex: number }) => void;
  onRemoteInput?: (input: InputSnapshot) => void;
  onSnapshot?: (snap: NetMatchSnapshot) => void;
  onPeerLeft?: (reason: string) => void;
  onError?: (message: string) => void;
  onStatusChange?: (connected: boolean) => void;
}

export class LanClient {
  private ws: WebSocket | null = null;
  public role: LanRole = 'none';
  public roomCode = '';
  public peerName = '';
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
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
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
        this.role = 'host';
        this.roomCode = String(msg.code ?? '');
        this.cb.onRoomCreated?.(this.roomCode);
      } else if (type === 'guest_joined') {
        this.peerName = String(msg.guestName ?? 'Jugador 2');
        this.cb.onGuestJoined?.(this.peerName);
      } else if (type === 'joined_room') {
        this.role = 'guest';
        this.roomCode = String(msg.code ?? '');
        this.peerName = String(msg.hostName ?? 'Jugador 1');
        this.cb.onJoinedRoom?.({
          code: this.roomCode,
          hostName: this.peerName,
          team0Index: Number(msg.team0Index ?? 0),
          team1Index: Number(msg.team1Index ?? 1),
          pitchIndex: Number(msg.pitchIndex ?? 0),
        });
      } else if (type === 'start_match') {
        this.cb.onStartMatch?.({
          team0Index: Number(msg.team0Index ?? 0),
          team1Index: Number(msg.team1Index ?? 1),
          pitchIndex: Number(msg.pitchIndex ?? 0),
        });
      } else if (type === 'input') {
        this.cb.onRemoteInput?.(msg.input as InputSnapshot);
      } else if (type === 'state') {
        this.cb.onSnapshot?.(msg.snapshot as NetMatchSnapshot);
      } else if (type === 'peer_left') {
        this.peerName = '';
        if (this.role === 'guest') {
          this.role = 'none';
          this.roomCode = '';
        }
        this.cb.onPeerLeft?.(String(msg.reason ?? 'El otro jugador salió'));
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

  public createRoom(hostName: string, team0Index: number, team1Index: number, pitchIndex: number): void {
    this.send({ type: 'create_room', hostName, team0Index, team1Index, pitchIndex });
  }

  public joinRoom(code: string, guestName: string): void {
    this.send({ type: 'join_room', code, guestName });
  }

  public leaveRoom(): void {
    this.send({ type: 'leave_room' });
    this.role = 'none';
    this.roomCode = '';
    this.peerName = '';
  }

  public startMatch(team0Index: number, team1Index: number, pitchIndex: number): void {
    this.send({ type: 'start_match', team0Index, team1Index, pitchIndex });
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
