import { TACTICS, type TacticId } from '../config/gameConfig';
import { LINEUP_SLOTS, RECRUIT_PLAYERS, RECRUIT_TRAITS } from '../data/recruitPlayers';
import { SUPER_SHOT_NAMES, type GenderDivision } from '../data/teams';
import { playerProfile } from '../state/PlayerProfile';
import { audio } from '../audio/RetroAudio';

export interface HalftimeModalCallbacks {
  onStartSecondHalf: (tacticId: TacticId) => void;
  onOpenShop: () => void;
}

export class HalftimeModal {
  private overlay: HTMLDivElement;
  private scoreEl: HTMLDivElement;
  private tacticsEl: HTMLDivElement;
  private slotsEl: HTMLDivElement;
  private hintEl: HTMLDivElement;
  private isOpen = false;
  private division: GenderDivision = 'male';
  private tacticId: TacticId = 'balanced';
  private cbs: HalftimeModalCallbacks;

  constructor(cbs: HalftimeModalCallbacks) {
    this.cbs = cbs;
    this.overlay = document.createElement('div');
    this.overlay.className = 'halftime-overlay';
    this.overlay.setAttribute('aria-hidden', 'true');
    this.overlay.innerHTML = `
      <div class="halftime-panel">
        <div class="halftime-header">
          <div class="halftime-title">⏱️ ENTRETIEMPO · CAMBIOS DE EQUIPO</div>
          <div class="halftime-score" id="ht-score">0 - 0</div>
        </div>
        <div class="halftime-tactics-row">
          <span class="halftime-section-lbl">TÁCTICA:</span>
          <div class="halftime-tactics" id="ht-tactics"></div>
        </div>
        <div class="halftime-slots-grid" id="ht-slots"></div>
        <div class="halftime-hint" id="ht-hint"></div>
        <div class="halftime-footer">
          <button type="button" class="ht-btn-shop" id="ht-shop-btn">⭐ Fichar Jugadores</button>
          <button type="button" class="ht-btn-start" id="ht-start-btn">▶ INICIAR 2DO TIEMPO</button>
        </div>
      </div>
    `;
    (document.getElementById('app') ?? document.body).appendChild(this.overlay);

    this.scoreEl = this.overlay.querySelector('#ht-score')!;
    this.tacticsEl = this.overlay.querySelector('#ht-tactics')!;
    this.slotsEl = this.overlay.querySelector('#ht-slots')!;
    this.hintEl = this.overlay.querySelector('#ht-hint')!;

    this.overlay.querySelector('#ht-start-btn')!.addEventListener('click', () => {
      audio.confirm();
      this.close();
      this.cbs.onStartSecondHalf(this.tacticId);
    });

    this.overlay.querySelector('#ht-shop-btn')!.addEventListener('click', () => {
      audio.blip();
      this.cbs.onOpenShop();
    });
  }

  public get openState(): boolean {
    return this.isOpen;
  }

  public open(
    team0Name: string,
    team1Name: string,
    score: [number, number],
    division: GenderDivision,
    tacticId: TacticId
  ): void {
    this.division = division;
    this.tacticId = tacticId;
    this.scoreEl.textContent = `${team0Name} ${score[0]} - ${score[1]} ${team1Name}`;
    this.isOpen = true;
    this.overlay.classList.add('open');
    this.overlay.setAttribute('aria-hidden', 'false');
    this.refresh();
  }

  public close(): void {
    this.isOpen = false;
    this.overlay.classList.remove('open');
    this.overlay.setAttribute('aria-hidden', 'true');
  }

  public refresh(): void {
    // 1) Tácticas
    this.tacticsEl.innerHTML = '';
    TACTICS.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ht-tactic-btn${this.tacticId === t.id ? ' active' : ''}`;
      btn.textContent = t.name;
      btn.addEventListener('click', () => {
        this.tacticId = t.id;
        audio.blip();
        this.refresh();
      });
      this.tacticsEl.appendChild(btn);
    });

    // 2) 6 Posiciones de cancha
    const ownedRecruits = RECRUIT_PLAYERS.filter(
      (r) => r.gender === this.division && playerProfile.isRecruitOwned(r.id)
    );
    const lineup = playerProfile.getLineup(this.division);

    this.slotsEl.innerHTML = '';
    LINEUP_SLOTS.forEach((slot) => {
      const currentId = lineup[slot.index];
      const currentRec = ownedRecruits.find((r) => r.id === currentId);
      const card = document.createElement('div');
      card.className = `ht-slot-card${currentRec ? ' has-star' : ''}`;

      const selectHtml = `
        <select class="ht-slot-select" data-slot="${slot.index}">
          <option value="">Jugador Base (${slot.code})</option>
          ${ownedRecruits
            .map((r) => {
              const tr = RECRUIT_TRAITS[r.trait];
              const sel = r.id === currentId ? ' selected' : '';
              return `<option value="${r.id}"${sel}>${tr.emoji} ${r.name} "${r.nickname}" (${SUPER_SHOT_NAMES[r.superShot]})</option>`;
            })
            .join('')}
        </select>
      `;

      const detailHtml = currentRec
        ? `<div class="ht-slot-meta">${RECRUIT_TRAITS[currentRec.trait].emoji} ${RECRUIT_TRAITS[currentRec.trait].label} · ⚡ ${SUPER_SHOT_NAMES[currentRec.superShot]}</div>`
        : `<div class="ht-slot-meta muted">Titular estándar de tu selección</div>`;

      card.innerHTML = `
        <div class="ht-slot-top">
          <span class="ht-slot-badge">${slot.emoji} ${slot.code}</span>
          <span class="ht-slot-name">${slot.label}</span>
        </div>
        ${selectHtml}
        ${detailHtml}
      `;

      const selEl = card.querySelector('select')!;
      selEl.addEventListener('change', () => {
        const val = selEl.value || null;
        playerProfile.assignRecruitToSlot(this.division, slot.index, val);
        audio.confirm();
        this.refresh();
      });

      this.slotsEl.appendChild(card);
    });

    if (ownedRecruits.length === 0) {
      this.hintEl.textContent =
        '💡 Aún no tienes jugadores fichados en esta división. Toca "⭐ Fichar Jugadores" para comprar estrellas con habilidades y Súper Tiros propios.';
    } else {
      this.hintEl.textContent = `⭐ Tienes ${ownedRecruits.length} jugador(es) estrella listos. Cambia sus posiciones y los verás entrar en el 2do tiempo.`;
    }
  }
}
