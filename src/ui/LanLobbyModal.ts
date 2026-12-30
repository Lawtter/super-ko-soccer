import { PITCHES } from '../data/pitches';
import { TEAMS } from '../data/teams';
import type { LanClient, OpenLanRoom } from '../net/LanClient';

export interface LanLobbyHooks {
  onHostStartMatch: (team0Index: number, team1Index: number, pitchIndex: number) => void;
  onLeaveMatch: () => void;
}

export class LanLobbyModal {
  private overlay: HTMLDivElement;
  private client: LanClient;
  private hooks: LanLobbyHooks;
  private rooms: OpenLanRoom[] = [];
  private statusMsg = '';
  private statusKind: 'info' | 'ok' | 'warn' = 'info';
  private team0Index = 0;
  private team1Index = 1;
  private pitchIndex = 0;
  private playerName = 'Walter';
  private manualCode = '';
  public isOpen = false;

  constructor(client: LanClient, hooks: LanLobbyHooks) {
    this.client = client;
    this.hooks = hooks;
    this.overlay = document.createElement('div');
    this.overlay.className = 'shop-overlay';
    this.overlay.id = 'lan-overlay';
    document.body.appendChild(this.overlay);
    this.render();
  }

  public open(): void {
    this.isOpen = true;
    this.overlay.classList.add('open');
    this.client.connect();
    this.client.requestRooms();
    this.render();
  }

  public close(): void {
    this.isOpen = false;
    this.overlay.classList.remove('open');
  }

  public setRooms(rooms: OpenLanRoom[]): void {
    this.rooms = rooms;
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

  private render(): void {
    const role = this.client.role;
    const connected = this.client.connected;

    const teamOptions = (selected: number) =>
      TEAMS.map((t, i) => `<option value="${i}" ${i === selected ? 'selected' : ''}>${t.name}</option>`).join('');
    const pitchOptions = PITCHES.map(
      (p, i) => `<option value="${i}" ${i === this.pitchIndex ? 'selected' : ''}>${p.name}</option>`
    ).join('');

    let bodyHtml = '';

    if (role === 'host') {
      const hasGuest = Boolean(this.client.peerName);
      bodyHtml = `
        <div class="lan-card">
          <div class="lan-badge">ANFITRIÓN · JUGADOR 1 (FLECHA DORADA)</div>
          <div class="lan-code-box">
            <small>CÓDIGO DE SALA WI-FI</small>
            <div class="lan-code">${this.client.roomCode}</div>
          </div>
          <p class="lan-hint">
            En el otro celular abre <strong>http://${window.location.host}</strong> y toca <strong>📡 Wi-Fi</strong> para unirte con 1 toque.
          </p>
          <div class="lan-peer-status ${hasGuest ? 'ready' : ''}">
            ${
              hasGuest
                ? `✅ ¡${this.client.peerName} (Jugador 2) conectado y listo!`
                : '⏳ Esperando a que Jugador 2 se una en tu red Wi-Fi...'
            }
          </div>
          <div class="lan-pickers">
            <label>Equipo J1 (Tú)
              <select id="lan-team0">${teamOptions(this.team0Index)}</select>
            </label>
            <label>Equipo J2 (Rival)
              <select id="lan-team1">${teamOptions(this.team1Index)}</select>
            </label>
            <label>Cancha
              <select id="lan-pitch">${pitchOptions}</select>
            </label>
          </div>
          <div class="lan-actions">
            <button id="lan-start-btn" class="lan-btn primary" type="button" ${hasGuest ? '' : 'disabled'}>
              ⚽ ¡INICIAR PARTIDO 1 vs 1!
            </button>
            <button id="lan-leave-btn" class="lan-btn danger" type="button">Cerrar Sala</button>
          </div>
        </div>
      `;
    } else if (role === 'guest') {
      bodyHtml = `
        <div class="lan-card">
          <div class="lan-badge guest">INVITADO · JUGADOR 2 (FLECHA AZUL)</div>
          <div class="lan-peer-status ready">
            ✅ Conectado a la sala <strong>${this.client.roomCode}</strong> de <strong>${this.client.peerName}</strong>
          </div>
          <p class="lan-hint">
            Esperando a que <strong>${this.client.peerName}</strong> toque <em>"¡INICIAR PARTIDO 1 vs 1!"</em>...<br/>
            ¡Tu capitán tendrá la flecha <strong>AZUL CIAN</strong> arriba!
          </p>
          <div class="lan-actions">
            <button id="lan-leave-btn" class="lan-btn danger" type="button">Salir de la Sala</button>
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
                    <small>${TEAMS[r.team0Index]?.name ?? 'Equipo 1'} vs ${TEAMS[r.team1Index]?.name ?? 'Equipo 2'}</small>
                  </div>
                  <span class="lan-join-pill">UNIRSE ▶</span>
                </button>`
              )
              .join('')
          : `<div class="lan-empty">No hay salas abiertas en este Wi-Fi todavía. ¡Crea una abajo!</div>`;

      bodyHtml = `
        <div class="lan-grid">
          <div class="lan-card">
            <h3>🏠 CREAR PARTIDA (JUGADOR 1)</h3>
            <label class="lan-field">Tu nombre
              <input id="lan-name" type="text" maxlength="16" value="${this.playerName}" placeholder="Tu nombre" />
            </label>
            <div class="lan-pickers">
              <label>Tu equipo (J1)
                <select id="lan-team0">${teamOptions(this.team0Index)}</select>
              </label>
              <label>Equipo rival (J2)
                <select id="lan-team1">${teamOptions(this.team1Index)}</select>
              </label>
              <label>Cancha
                <select id="lan-pitch">${pitchOptions}</select>
              </label>
            </div>
            <button id="lan-create-btn" class="lan-btn primary" type="button" ${connected ? '' : 'disabled'}>
              📡 CREAR SALA WI-FI
            </button>
          </div>

          <div class="lan-card">
            <h3>📲 UNIRSE A PARTIDA (JUGADOR 2)</h3>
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
          <div class="shop-title">📡 MULTIJUGADOR WI-FI 1 vs 1 <span>${connected ? '● Conectado' : '○ Conectando...'}</span></div>
          <button id="lan-close-btn" class="shop-close" type="button">✕ Cerrar</button>
        </div>
        <div class="lan-body">
          ${this.statusMsg ? `<div class="lan-status ${this.statusKind}">${this.statusMsg}</div>` : ''}
          ${bodyHtml}
        </div>
      </div>
    `;

    this.overlay.querySelector('#lan-close-btn')?.addEventListener('click', () => this.close());

    const nameEl = this.overlay.querySelector<HTMLInputElement>('#lan-name');
    nameEl?.addEventListener('input', () => {
      this.playerName = nameEl.value.trim() || 'Jugador';
    });

    const t0 = this.overlay.querySelector<HTMLSelectElement>('#lan-team0');
    t0?.addEventListener('change', () => {
      this.team0Index = Number(t0.value);
    });
    const t1 = this.overlay.querySelector<HTMLSelectElement>('#lan-team1');
    t1?.addEventListener('change', () => {
      this.team1Index = Number(t1.value);
    });
    const pt = this.overlay.querySelector<HTMLSelectElement>('#lan-pitch');
    pt?.addEventListener('change', () => {
      this.pitchIndex = Number(pt.value);
    });

    this.overlay.querySelector('#lan-create-btn')?.addEventListener('click', () => {
      this.setStatus('Creando sala Wi-Fi...', 'info');
      this.client.createRoom(this.playerName || 'Jugador 1', this.team0Index, this.team1Index, this.pitchIndex);
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('[data-join-code]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.joinCode || '';
        this.client.joinRoom(code, this.playerName === 'Walter' ? 'Jugador 2' : this.playerName);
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
      this.client.joinRoom(this.manualCode, this.playerName === 'Walter' ? 'Jugador 2' : this.playerName);
    });

    this.overlay.querySelector('#lan-start-btn')?.addEventListener('click', () => {
      this.client.startMatch(this.team0Index, this.team1Index, this.pitchIndex);
      this.close();
      this.hooks.onHostStartMatch(this.team0Index, this.team1Index, this.pitchIndex);
    });

    this.overlay.querySelector('#lan-leave-btn')?.addEventListener('click', () => {
      this.client.leaveRoom();
      this.hooks.onLeaveMatch();
      this.setStatus('Saliste de la sala Wi-Fi', 'info');
      this.render();
    });
  }
}
