import { PITCHES } from '../data/pitches';
import { SUPER_SHOT_NAMES, TEAMS, type GenderDivision } from '../data/teams';
import type { LanClient, LanRoomState, OpenLanRoom } from '../net/LanClient';
import { playerProfile } from '../state/PlayerProfile';

export interface LanLobbyHooks {
  onHostStartMatch: (room: LanRoomState) => void;
  onHostReturnToLobby: () => void;
  onOpenShop?: () => void;
  onLeaveMatch: () => void;
}

export class LanLobbyModal {
  private overlay: HTMLDivElement;
  private client: LanClient;
  private hooks: LanLobbyHooks;
  private rooms: OpenLanRoom[] = [];
  private prepTimer: number | null = null;
  private prepSeconds = 30;
  private prepActive = false;
  private statusMsg = '';
  private statusKind: 'info' | 'ok' | 'warn' = 'info';
  private team0Index = 0;
  private team0Division: GenderDivision = 'male';
  private team1Index = 1;
  private team1Division: GenderDivision = 'female';
  private pitchIndex = 0;
  private playerName = 'Walter';
  private manualCode = '';
  private matchmakingWaiting = false;
  private postMatchInfo: { score: [number, number]; team0Name: string; team1Name: string } | null = null;
  public isOpen = false;

  constructor(client: LanClient, hooks: LanLobbyHooks) {
    this.client = client;
    this.hooks = hooks;
    this.overlay = document.createElement('div');
    this.overlay.className = 'shop-overlay';
    this.overlay.id = 'lan-overlay';
    (document.getElementById('app') ?? document.body).appendChild(this.overlay);
    this.render();
  }

  public open(): void {
    this.postMatchInfo = null;
    this.isOpen = true;
    this.overlay.classList.add('open');
    this.client.connect();
    this.client.requestRooms();
    this.render();
  }

  public openPostMatch(score: [number, number], team0Name: string, team1Name: string): void {
    this.postMatchInfo = { score, team0Name, team1Name };
    this.isOpen = true;
    this.overlay.classList.add('open');
    this.render();
  }

  public setMatchmakingWaiting(waiting: boolean): void {
    this.matchmakingWaiting = waiting;
    if (waiting) {
      this.statusMsg = '🌐 Buscando rival en línea... (cuando otro jugador pulse Partida Rápida entran juntos)';
      this.statusKind = 'info';
    } else if (this.statusMsg.includes('Buscando rival')) {
      this.statusMsg = '';
    }
    this.render();
  }

  public close(): void {
    if (this.matchmakingWaiting) {
      this.client.cancelMatchmaking();
      this.matchmakingWaiting = false;
    }
    this.stopPrepTimer();
    this.postMatchInfo = null;
    this.isOpen = false;
    this.overlay.classList.remove('open');
  }

  private stopPrepTimer(): void {
    if (this.prepTimer !== null) {
      window.clearInterval(this.prepTimer);
      this.prepTimer = null;
    }
    this.prepActive = false;
  }

  private startPrepTimerIfNeeded(hasGuest: boolean, isHost: boolean): void {
    if (!hasGuest || this.postMatchInfo) {
      this.stopPrepTimer();
      return;
    }
    if (this.prepActive) return;
    this.prepActive = true;
    this.prepSeconds = 30;
    this.prepTimer = window.setInterval(() => {
      if (!this.isOpen || this.postMatchInfo) {
        this.stopPrepTimer();
        return;
      }
      this.prepSeconds = Math.max(0, this.prepSeconds - 1);
      const el = this.overlay.querySelector('#lan-prep-countdown');
      if (el) el.textContent = `${this.prepSeconds}s`;
      if (this.prepSeconds <= 0) {
        this.stopPrepTimer();
        if (isHost) {
          this.triggerHostStartMatch();
        }
      }
    }, 1000);
  }

  private triggerHostStartMatch(): void {
    const room = this.client.roomState;
    const currentRoom: LanRoomState = {
      code: this.client.roomCode,
      hostName: room?.hostName || this.playerName,
      guestName: room?.guestName || this.client.peerName,
      team0Index: this.team0Index,
      team0Division: this.team0Division,
      team1Index: this.team1Index,
      team1Division: this.team1Division,
      pitchIndex: this.pitchIndex,
      hostReady: false,
      guestReady: false,
    };
    this.stopPrepTimer();
    this.client.startMatch(currentRoom);
    this.close();
    this.hooks.onHostStartMatch(currentRoom);
  }

  public setRooms(rooms: OpenLanRoom[]): void {
    this.rooms = rooms;
    if (this.isOpen) this.render();
  }

  public syncRoom(room: LanRoomState): void {
    this.team0Index = room.team0Index;
    this.team0Division = room.team0Division;
    this.team1Index = room.team1Index;
    this.team1Division = room.team1Division;
    this.pitchIndex = room.pitchIndex;
    if (this.client.role === 'host' && room.hostReady && room.guestReady && !this.postMatchInfo && this.isOpen) {
      this.triggerHostStartMatch();
      return;
    }
    if (this.isOpen) this.render();
  }

  public setStatus(msg: string, kind: 'info' | 'ok' | 'warn' = 'info'): void {
    this.statusMsg = msg;
    this.statusKind = kind;
    if (this.isOpen) this.render();
  }

  public refresh(): void {
    if (this.isOpen) this.render();
  }

  private renderTeamCard(
    side: 0 | 1,
    teamIdx: number,
    division: GenderDivision,
    playerLabel: string,
    editable: boolean
  ): string {
    const team = TEAMS[teamIdx] ?? TEAMS[0];
    const teamOptions = TEAMS.map(
      (t, i) => `<option value="${i}" ${i === teamIdx ? 'selected' : ''}>${t.name}</option>`
    ).join('');
    const shotName = SUPER_SHOT_NAMES[team.superShot] ?? 'SÚPER TIRO';
    const clubStats = editable ? playerProfile.getOnlineClubStats(division) : team.stats;
    const clubName = playerProfile.getCustomTeamName() || `${playerProfile.getNickname().toUpperCase()} FC`;
    const clubTag = editable
      ? `<div style="font-size:10.5px;color:#fde047;background:rgba(15,23,42,0.7);padding:3px 7px;border-radius:7px;margin-bottom:4px;">🏟️ Club Online: <strong>${clubName}</strong> (${clubStats.speed}/${clubStats.power}/${clubStats.toughness}) · Mejora fichando ⭐</div>`
      : '';
    const bars = (val: number, color: string) =>
      Array.from({ length: 5 }, (_, i) => `<span class="lan-stat-pip" style="background:${i < val ? color : '#1e293b'}"></span>`).join('');

    return `
      <div class="lan-team-box ${side === 0 ? 'p1' : 'p2'} ${editable ? 'editable' : ''}">
        <div class="lan-team-hdr">
          <span class="lan-player-tag ${side === 0 ? 'p1' : 'p2'}">${playerLabel}</span>
          ${editable ? '<span class="lan-edit-tag">TÚ ELIGES</span>' : '<span class="lan-wait-tag">EN VIVO</span>'}
        </div>
        ${clubTag}

        ${
          editable
            ? `<select id="lan-team${side}" class="lan-team-select">${teamOptions}</select>`
            : `<div class="lan-team-readonly">${team.name} ${division === 'female' ? '♀' : '♂'}</div>`
        }

        <div class="lan-gender-row">
          <button type="button" class="lan-gender-btn ${division === 'male' ? 'active' : ''}"
            data-side="${side}" data-gender="male" ${editable ? '' : 'disabled'}>
            ♂ MASCULINO
          </button>
          <button type="button" class="lan-gender-btn female ${division === 'female' ? 'active' : ''}"
            data-side="${side}" data-gender="female" ${editable ? '' : 'disabled'}>
            ♀ FEMENINO
          </button>
        </div>

        <div class="lan-stats">
          <div><span>VEL</span><div class="lan-pips">${bars(clubStats.speed, '#38bdf8')}</div></div>
          <div><span>POT</span><div class="lan-pips">${bars(clubStats.power, '#f97316')}</div></div>
          <div><span>AGU</span><div class="lan-pips">${bars(clubStats.toughness, '#22c55e')}</div></div>
        </div>
        <div class="lan-shot-pill">⚡ ${shotName}</div>
      </div>
    `;
  }

  private render(): void {
    const role = this.client.role;
    const connected = this.client.connected;
    const room = this.client.roomState;

    const pitchOptions = PITCHES.map(
      (p, i) => `<option value="${i}" ${i === this.pitchIndex ? 'selected' : ''}>${p.name}</option>`
    ).join('');

    let bodyHtml = '';

    // --- PANTALLA DE FIN DE PARTIDO WI-FI 1 vs 1 (REVANCHA O CAMBIAR EQUIPOS) ---
    if (this.postMatchInfo && (role === 'host' || role === 'guest')) {
      const { score, team0Name, team1Name } = this.postMatchInfo;
      const p1Won = score[0] > score[1];
      const p2Won = score[1] > score[0];
      const titleText =
        p1Won
          ? role === 'host'
            ? '🏆 ¡GANASTE EL PARTIDO!'
            : `🏆 GANÓ ${room?.hostName || 'JUGADOR 1'}`
          : p2Won
            ? role === 'guest'
              ? '🏆 ¡GANASTE EL PARTIDO!'
              : `🏆 GANÓ ${room?.guestName || 'JUGADOR 2'}`
            : '🤝 ¡EMPATE!';

      const wins = room?.seriesWins ?? [0, 0];
      const totalMatches = room?.matchesPlayed ?? (wins[0] + wins[1]);
      const p1Name = room?.hostName || 'Jugador 1';
      const p2Name = room?.guestName || 'Jugador 2';
      const nextHome = (room?.homeSide ?? 0) === 0 ? p2Name : p1Name;
      const seriesLeader =
        wins[0] > wins[1]
          ? `👑 Lidera ${p1Name}`
          : wins[1] > wins[0]
            ? `👑 Lidera ${p2Name}`
            : '⚖️ Serie empatada';

      bodyHtml = `
        <div class="lan-card lan-postmatch">
          <h2 class="lan-pm-title">${titleText}</h2>
          <div class="lan-pm-score">
            <span>${team0Name}</span>
            <strong>${score[0]} - ${score[1]}</strong>
            <span>${team1Name}</span>
          </div>
          <div class="lan-pm-series" style="background:#0b1220;border:1px solid #334155;border-radius:10px;padding:8px 12px;margin:8px 0;text-align:center;font-size:13px;">
            <div style="color:#fde047;font-weight:900;">🏆 SERIE (${totalMatches} ${totalMatches === 1 ? 'partido' : 'partidos'}): ${p1Name} ${wins[0]} - ${wins[1]} ${p2Name}</div>
            <div style="color:#94a3b8;font-size:11px;margin-top:3px;">${seriesLeader} · Próximo Local (uniforme): 🏠 ${nextHome}</div>
          </div>
          <p class="lan-hint">
            ${
              role === 'host'
                ? 'Elige si quieren revancha inmediata o volver a la sala para cambiar equipos y cancha.'
                : 'Puedes pedir revancha o cambiar de equipo; el partido arrancará sincronizado en ambos celulares.'
            }
          </p>
          <div class="lan-actions">
            <button id="lan-rematch-btn" class="lan-btn primary" type="button">
              ⚽ ${role === 'host' ? '¡REVANCHA INMEDIATA!' : 'PEDIR REVANCHA'}
            </button>
            <button id="lan-back-lobby-btn" class="lan-btn blue" type="button">
              📋 CAMBIAR EQUIPOS
            </button>
            <button id="lan-leave-btn" class="lan-btn danger" type="button">
              Salir
            </button>
          </div>
        </div>
      `;
    } else if (role === 'host' || role === 'guest') {
      const isHost = role === 'host';
      const hasGuest = Boolean(room?.guestName || this.client.peerName);
      const hostReady = Boolean(room?.hostReady);
      const guestReady = Boolean(room?.guestReady);
      const myReady = isHost ? hostReady : guestReady;
      this.startPrepTimerIfNeeded(hasGuest, isHost);
      const homeSide = room?.homeSide ?? 0;
      const wins = room?.seriesWins ?? [0, 0];
      const p1HomeTag = homeSide === 0 ? ' · 🏠 LOCAL' : '';
      const p2HomeTag = homeSide === 1 ? ' · 🏠 LOCAL' : '';
      const p1Label = `🟡 J1 · ${room?.hostName || this.playerName}${p1HomeTag}`;
      const p2Label = `🔵 J2 · ${room?.guestName || (hasGuest ? this.client.peerName : 'Esperando...')}${p2HomeTag}`;
      const seriesTag =
        wins[0] + wins[1] > 0
          ? ` · 🏆 Serie ${wins[0]}-${wins[1]}`
          : '';

      bodyHtml = `
        <div class="lan-room-top">
          <div class="lan-badge ${isHost ? '' : 'guest'}">
            ${isHost ? `SALA ${this.client.roomCode} · ERES JUGADOR 1` : `SALA ${this.client.roomCode} · ERES JUGADOR 2`}${seriesTag}
          </div>
          <div class="lan-peer-inline ${hasGuest ? 'ready' : ''}">
            ${
              hasGuest
                ? `⏱️ Prep: <strong id="lan-prep-countdown">${this.prepSeconds}s</strong> · J1 ${hostReady ? '✅' : '⏳'} · J2 ${guestReady ? '✅' : '⏳'}`
                : '⏳ Esperando a J2 en Wi-Fi...'
            }
          </div>
        </div>

        <div class="lan-grid">
          ${this.renderTeamCard(0, this.team0Index, this.team0Division, p1Label, isHost)}
          ${this.renderTeamCard(1, this.team1Index, this.team1Division, p2Label, !isHost)}
        </div>

        <div class="lan-bottom-bar">
          <div class="lan-pitch-row">
            <label>🏟️ Cancha:
              ${
                isHost
                  ? `<select id="lan-pitch">${pitchOptions}</select>`
                  : `<strong class="lan-pitch-name">${PITCHES[this.pitchIndex]?.name ?? 'Césped Pro'}</strong>`
              }
            </label>
          </div>
          <div class="lan-actions">
            ${
              hasGuest
                ? `<button id="lan-prep-shop-btn" class="lan-btn blue" type="button">🛍️ TIRO / JUGADORES</button>
                   <button id="lan-ready-btn" class="lan-btn primary" type="button">
                     ${myReady ? '✅ LISTO (Esperando rival)' : '⚡ ¡LISTO PARA JUGAR!'}
                   </button>`
                : isHost
                  ? `<button id="lan-start-btn" class="lan-btn primary" type="button" disabled>
                      ⚽ ¡INICIAR PARTIDO 1 vs 1!
                     </button>`
                  : `<div class="lan-wait-host">⏳ Elige tu equipo y género (♂/♀)...</div>`
            }
            <button id="lan-leave-btn" class="lan-btn danger" type="button">
              ${isHost ? 'Cerrar Sala' : 'Salir'}
            </button>
          </div>
        </div>
      `;
    } else {
      const roomsHtml =
        this.rooms.length > 0
          ? this.rooms
              .map(
                (r) => `
                <button class="lan-room-row" data-join-code="${r.code}" type="button">
                  <div>
                    <strong>Sala ${r.code}</strong> · de ${r.hostName}
                    <small>${TEAMS[r.team0Index]?.name ?? 'Equipo 1'} (${r.team0Division === 'female' ? '♀' : '♂'}) · ${PITCHES[r.pitchIndex]?.name ?? 'Césped'}</small>
                  </div>
                  <span class="lan-join-pill">UNIRSE ▶</span>
                </button>`
              )
              .join('')
          : `<div class="lan-empty">No hay salas abiertas en este Wi-Fi todavía. ¡Crea una a la izquierda!</div>`;

      bodyHtml = `
        <div class="lan-grid">
          <div class="lan-card">
            <h3>🏠 CREAR SALA (JUGADOR 1)</h3>
            <label class="lan-field">Tu nombre
              <input id="lan-name" type="text" maxlength="16" value="${this.playerName}" placeholder="Tu nombre" />
            </label>
            <p class="lan-hint">Al crear la sala, tú y Jugador 2 podrán elegir cada uno su propio equipo y género (♂ / ♀) en vivo.</p>
            <button id="lan-quick-btn" class="lan-btn blue" type="button" ${connected ? '' : 'disabled'} style="margin-bottom:8px;">
              ${this.matchmakingWaiting ? '⏳ CANCELAR BÚSQUEDA ONLINE' : '🌐 PARTIDA RÁPIDA ONLINE'}
            </button>
            <button id="lan-create-btn" class="lan-btn primary" type="button" ${connected ? '' : 'disabled'}>
              📡 CREAR SALA CON CÓDIGO
            </button>
          </div>

          <div class="lan-card">
            <h3>📲 UNIRSE A SALA (JUGADOR 2)</h3>
            <label class="lan-field">Tu nombre
              <input id="lan-guest-name" type="text" maxlength="16" value="${this.playerName === 'Walter' ? 'Jugador 2' : this.playerName}" placeholder="Tu nombre" />
            </label>
            <div class="lan-rooms-list">${roomsHtml}</div>
            <div class="lan-manual-join">
              <input id="lan-code-input" type="tel" maxlength="4" value="${this.manualCode}" placeholder="Código (4 dígitos)" />
              <button id="lan-join-code-btn" class="lan-btn blue" type="button" ${connected ? '' : 'disabled'}>
                Entrar
              </button>
            </div>
          </div>
        </div>
      `;
    }

    this.overlay.innerHTML = `
      <div class="shop-panel lan-panel">
        <div class="shop-header">
          <div class="shop-title">🌐 MULTIJUGADOR ONLINE / WI-FI 1 vs 1 <span>${connected ? '● Conectado' : '○ Conectando...'}</span></div>
          <button id="lan-close-btn" class="shop-close" type="button">✕ Cerrar</button>
        </div>
        <div class="lan-body">
          ${this.statusMsg ? `<div class="lan-status ${this.statusKind}">${this.statusMsg}</div>` : ''}
          ${bodyHtml}
        </div>
      </div>
    `;

    this.overlay.querySelector('#lan-close-btn')?.addEventListener('click', () => this.close());
    this.overlay.querySelector('#lan-quick-btn')?.addEventListener('click', () => {
      if (this.matchmakingWaiting) {
        this.client.cancelMatchmaking();
        this.setMatchmakingWaiting(false);
      } else {
        const myName = (this.overlay.querySelector<HTMLInputElement>('#lan-name')?.value.trim() || this.playerName);
        this.playerName = myName;
        this.client.quickMatch(myName, this.team0Index, this.team0Division, this.pitchIndex);
        this.setMatchmakingWaiting(true);
      }
    });

    const nameEl = this.overlay.querySelector<HTMLInputElement>('#lan-name');
    nameEl?.addEventListener('input', () => {
      this.playerName = nameEl.value.trim() || 'Jugador 1';
    });

    const guestNameEl = this.overlay.querySelector<HTMLInputElement>('#lan-guest-name');

    // Selectores de equipo en vivo (J1 edita team0, J2 edita team1)
    const t0 = this.overlay.querySelector<HTMLSelectElement>('#lan-team0');
    t0?.addEventListener('change', () => {
      this.team0Index = Number(t0.value);
      this.client.updateRoom({ team0Index: this.team0Index });
      this.render();
    });
    const t1 = this.overlay.querySelector<HTMLSelectElement>('#lan-team1');
    t1?.addEventListener('change', () => {
      this.team1Index = Number(t1.value);
      this.client.updateRoom({ team1Index: this.team1Index });
      this.render();
    });
    const pt = this.overlay.querySelector<HTMLSelectElement>('#lan-pitch');
    pt?.addEventListener('change', () => {
      this.pitchIndex = Number(pt.value);
      this.client.updateRoom({ pitchIndex: this.pitchIndex });
    });

    // Botones independientes ♂ MASCULINO / ♀ FEMENINO por cada jugador!
    this.overlay.querySelectorAll<HTMLButtonElement>('.lan-gender-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const side = Number(btn.dataset.side);
        const gender = btn.dataset.gender === 'female' ? 'female' : 'male';
        if (side === 0 && role === 'host') {
          this.team0Division = gender;
          this.client.updateRoom({ team0Division: gender });
          this.render();
        } else if (side === 1 && role === 'guest') {
          this.team1Division = gender;
          this.client.updateRoom({ team1Division: gender });
          this.render();
        }
      });
    });

    this.overlay.querySelector('#lan-create-btn')?.addEventListener('click', () => {
      this.setStatus('Creando sala Wi-Fi...', 'info');
      this.client.createRoom(
        this.playerName || 'Jugador 1',
        this.team0Index,
        this.team0Division,
        this.team1Index,
        this.team1Division,
        this.pitchIndex
      );
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('[data-join-code]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.joinCode || '';
        const gName = guestNameEl?.value.trim() || 'Jugador 2';
        this.client.joinRoom(code, gName);
      });
    });

    const codeInput = this.overlay.querySelector<HTMLInputElement>('#lan-code-input');
    codeInput?.addEventListener('input', () => {
      this.manualCode = codeInput.value.replace(/\D/g, '').slice(0, 4);
      codeInput.value = this.manualCode;
    });
    this.overlay.querySelector('#lan-join-code-btn')?.addEventListener('click', () => {
      if (this.manualCode.length !== 4) {
        this.setStatus('Escribe el código de 4 dígitos de la sala', 'warn');
        return;
      }
      const gName = guestNameEl?.value.trim() || 'Jugador 2';
      this.client.joinRoom(this.manualCode, gName);
    });

    this.overlay.querySelector('#lan-prep-shop-btn')?.addEventListener('click', () => {
      this.hooks.onOpenShop?.();
    });

    this.overlay.querySelector('#lan-ready-btn')?.addEventListener('click', () => {
      const isHost = role === 'host';
      const nextReady = isHost ? !room?.hostReady : !room?.guestReady;
      if (isHost) {
        this.client.updateRoom({ hostReady: nextReady });
        if (nextReady && room?.guestReady) {
          this.triggerHostStartMatch();
        }
      } else {
        this.client.updateRoom({ guestReady: nextReady });
      }
    });

    this.overlay.querySelector('#lan-start-btn')?.addEventListener('click', () => {
      this.triggerHostStartMatch();
    });

    // Botones post-partido (Revancha / Cambiar equipos)
    this.overlay.querySelector('#lan-rematch-btn')?.addEventListener('click', () => {
      if (role === 'host') {
        const currentRoom: LanRoomState = {
          code: this.client.roomCode,
          hostName: room?.hostName || this.playerName,
          guestName: room?.guestName || this.client.peerName,
          team0Index: this.team0Index,
          team0Division: this.team0Division,
          team1Index: this.team1Index,
          team1Division: this.team1Division,
          pitchIndex: this.pitchIndex,
        };
        this.client.startMatch(currentRoom);
        this.close();
        this.hooks.onHostStartMatch(currentRoom);
      } else if (role === 'guest') {
        this.client.requestGuestAction('rematch');
        this.setStatus('📨 ¡Revancha solicitada! Esperando a que J1 confirme...', 'ok');
      }
    });

    this.overlay.querySelector('#lan-back-lobby-btn')?.addEventListener('click', () => {
      if (role === 'host') {
        this.postMatchInfo = null;
        this.client.returnToLobby();
        this.hooks.onHostReturnToLobby();
        this.setStatus('Elijan sus nuevos equipos (♂/♀) y cancha para el siguiente partido', 'info');
        this.render();
      } else if (role === 'guest') {
        this.client.requestGuestAction('lobby');
        this.setStatus('📨 Pediste cambiar de equipo. Esperando a J1...', 'info');
      }
    });

    this.overlay.querySelector('#lan-leave-btn')?.addEventListener('click', () => {
      this.postMatchInfo = null;
      this.client.leaveRoom();
      this.hooks.onLeaveMatch();
      this.setStatus('Saliste de la sala Wi-Fi', 'info');
      this.render();
    });
  }
}
