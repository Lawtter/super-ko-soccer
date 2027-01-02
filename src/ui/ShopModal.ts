import {
  AVATAR_HAIR_COLORS,
  AVATAR_SKIN_TONES,
  SHOP_CATALOG,
  SUPER_SHOT_UPGRADES,
  type ShopCategory,
  type ShopItem,
} from '../data/shopCatalog';
import {
  LINEUP_SLOTS,
  RECRUIT_PLAYERS,
  RECRUIT_TRAITS,
  type RecruitPlayerDef,
} from '../data/recruitPlayers';
import {
  buildPlayerCosmetics,
  SUPER_SHOT_NAMES,
  TEAMS,
  type PlayerCosmetics,
  type SuperShotType,
} from '../data/teams';
import { drawLayeredPlayer } from '../sprites/LayeredPlayer';
import { drawBall } from '../sprites/PitchRenderer';
import { playerProfile } from '../state/PlayerProfile';
import { audio } from '../audio/RetroAudio';

type ShopTabId = ShopCategory | 'players';

const CATEGORY_TABS: Array<{ id: ShopTabId; label: string }> = [
  { id: 'skin', label: '✨ Tamaño/HD' },
  { id: 'hair', label: '💇 Peinados' },
  { id: 'beard', label: '🧔 Barbas' },
  { id: 'accessory', label: '🎩 Accesorios' },
  { id: 'kit', label: '👕 Uniformes' },
  { id: 'supershot', label: '⚡ Súper Tiros' },
  { id: 'players', label: '⭐ Jugadores' },
];

export class ShopModal {
  private overlay: HTMLDivElement;
  private coinsEl: HTMLSpanElement;
  private diamondsEl: HTMLSpanElement;
  private tabsEl: HTMLDivElement;
  private gridEl: HTMLDivElement;
  private avatarControlsEl: HTMLDivElement;
  private previewCanvas: HTMLCanvasElement;
  private previewCtx: CanvasRenderingContext2D;
  private previewNameEl: HTMLDivElement;
  private previewDescEl: HTMLDivElement;
  private feedbackEl: HTMLDivElement;

  private activeCategory: ShopTabId = 'skin';
  private hoveredItem: ShopItem | null = null;
  private selectedPreviewItem: ShopItem | null = null;
  private selectedRecruit: RecruitPlayerDef | null = null;
  private shotPreviewTimer = 0;
  private currentTeamIdx = 0;
  private isOpen = false;
  private animTime = 0;
  private rafId = 0;
  private onCloseCb: (() => void) | null = null;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'shop-overlay';
    this.overlay.innerHTML = `
      <div class="shop-panel">
        <div class="shop-header">
          <div class="shop-header-left">
            <div class="shop-title">TIENDA</div>
            <div class="shop-gender-segmented" title="1. Selecciona el sexo del personaje">
              <button type="button" class="shop-gender-btn" id="shop-gender-male">♂ Masc</button>
              <button type="button" class="shop-gender-btn female" id="shop-gender-female">♀ Fem</button>
            </div>
          </div>
          <div class="shop-header-right">
            <button type="button" class="av-chip" id="shop-test-unlock" title="Desbloquear todo gratis para pruebas">🧪 Todo</button>
            <span class="coin-pill">⚽ <span id="shop-coins">0</span></span>
            <span class="diamond-pill">💎 <span id="shop-diamonds">0</span></span>
            <button type="button" class="shop-close" id="shop-close-btn">✕ Cerrar</button>
          </div>
        </div>
        <div class="shop-tabs" id="shop-tabs"></div>
        <div class="shop-body">
          <div class="shop-preview-col">
            <canvas id="shop-preview-canvas" width="220" height="220"></canvas>
            <div class="preview-info">
              <div class="preview-name" id="shop-preview-name">Tu Avatar</div>
              <div class="preview-desc" id="shop-preview-desc">Personaliza piel, pelo, accesorios y súper tiro</div>
            </div>
            <div class="avatar-quick-controls" id="avatar-quick-controls"></div>
            <div class="shop-feedback" id="shop-feedback"></div>
          </div>
          <div class="shop-grid" id="shop-grid"></div>
        </div>
      </div>
    `;
    document.body.appendChild(this.overlay);

    this.coinsEl = this.overlay.querySelector('#shop-coins')!;
    this.diamondsEl = this.overlay.querySelector('#shop-diamonds')!;
    this.tabsEl = this.overlay.querySelector('#shop-tabs')!;
    this.gridEl = this.overlay.querySelector('#shop-grid')!;
    this.avatarControlsEl = this.overlay.querySelector('#avatar-quick-controls')!;
    this.previewCanvas = this.overlay.querySelector('#shop-preview-canvas')!;
    this.previewCtx = this.previewCanvas.getContext('2d')!;
    this.previewNameEl = this.overlay.querySelector('#shop-preview-name')!;
    this.previewDescEl = this.overlay.querySelector('#shop-preview-desc')!;
    this.feedbackEl = this.overlay.querySelector('#shop-feedback')!;

    this.overlay.querySelector('#shop-close-btn')!.addEventListener('click', () => this.close());
    this.overlay.querySelector('#shop-gender-male')!.addEventListener('click', () => {
      playerProfile.setAvatarGender('male');
      this.hoveredItem = null;
      audio.blip();
      this.renderTabs();
      this.refresh();
    });
    this.overlay.querySelector('#shop-gender-female')!.addEventListener('click', () => {
      playerProfile.setAvatarGender('female');
      this.hoveredItem = null;
      if (this.activeCategory === 'beard') {
        this.activeCategory = 'hair';
      }
      audio.blip();
      this.renderTabs();
      this.refresh();
    });
    this.overlay.querySelector('#shop-test-unlock')!.addEventListener('click', () => {
      playerProfile.unlockAllForTesting();
      this.feedbackEl.textContent = '🧪 ¡Modo Pruebas activado! Todo desbloqueado gratis (999 ⚽ y 99 💎).';
      this.feedbackEl.className = 'shop-feedback ok';
      audio.goal();
      this.refresh();
    });
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    this.renderTabs();
  }

  public get openState(): boolean {
    return this.isOpen;
  }

  public open(teamIdx: number, onClose?: () => void, initialTab?: ShopTabId): void {
    this.currentTeamIdx = teamIdx;
    this.onCloseCb = onClose ?? null;
    if (initialTab) this.activeCategory = initialTab;
    this.hoveredItem = null;
    this.feedbackEl.textContent = '';
    this.isOpen = true;
    this.overlay.classList.add('open');
    this.renderTabs();
    this.refresh();
    this.startPreviewLoop();
    audio.blip();
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.overlay.classList.remove('open');
    cancelAnimationFrame(this.rafId);
    audio.blip();
    this.onCloseCb?.();
  }

  private renderTabs(): void {
    const curGender = playerProfile.data.avatar.gender;
    if (curGender === 'female' && this.activeCategory === 'beard') {
      this.activeCategory = 'hair';
    }
    this.tabsEl.innerHTML = '';
    CATEGORY_TABS.forEach((tab) => {
      // Ocultar la pestaña de Barbas cuando está seleccionado Femenino
      if (curGender === 'female' && tab.id === 'beard') return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `shop-tab${tab.id === this.activeCategory ? ' active' : ''}`;
      btn.textContent = tab.label;
      btn.addEventListener('click', () => {
        this.activeCategory = tab.id;
        this.hoveredItem = null;
        this.selectedPreviewItem = null;
        this.shotPreviewTimer = 0;
        this.feedbackEl.textContent = '';
        this.renderTabs();
        this.refresh();
        audio.blip();
      });
      this.tabsEl.appendChild(btn);
    });
  }

  private renderAvatarQuickControls(): void {
    const av = playerProfile.data.avatar;
    this.avatarControlsEl.innerHTML = '';

    // Actualizar el selector principal de sexo arriba de la Tienda (Liquid Glass segmented control)
    const maleBtn = this.overlay.querySelector('#shop-gender-male');
    const femaleBtn = this.overlay.querySelector('#shop-gender-female');
    maleBtn?.classList.toggle('active', av.gender === 'male');
    femaleBtn?.classList.toggle('active', av.gender === 'female');

    // 1) Tonos de piel (gratis)
    const sRow = document.createElement('div');
    sRow.className = 'av-row';
    sRow.innerHTML = `<span class="av-label">Piel:</span>`;
    AVATAR_SKIN_TONES.forEach((st) => {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.title = st.name;
      sw.className = `swatch${av.skinColor === st.color ? ' active' : ''}`;
      sw.style.background = st.color;
      sw.addEventListener('click', () => {
        playerProfile.setAvatarSkinColor(st.color);
        audio.blip();
        this.refresh();
      });
      sRow.appendChild(sw);
    });
    this.avatarControlsEl.appendChild(sRow);

    // 3) Color de pelo (naturales gratis, fantasía con monedas o diamantes)
    const hRow = document.createElement('div');
    hRow.className = 'av-row';
    hRow.innerHTML = `<span class="av-label">Pelo:</span>`;
    AVATAR_HAIR_COLORS.forEach((hc) => {
      const owned = playerProfile.data.ownedHairColors.includes(hc.id) || hc.price === 0;
      const sw = document.createElement('button');
      sw.type = 'button';
      const priceHint = owned ? 'Gratis / Tuyo' : `${hc.price} ${hc.currency === 'diamonds' ? '💎' : '⚽'}`;
      sw.title = `${hc.name} (${priceHint})`;
      sw.className = `swatch${av.hairColorId === hc.id ? ' active' : ''}${!owned ? ' locked' : ''}`;
      sw.style.background = hc.color;
      if (!owned) sw.textContent = hc.currency === 'diamonds' ? '💎' : '⚽';
      sw.addEventListener('click', () => {
        const res = playerProfile.buyOrEquipHairColor(hc.id);
        if (res === 'bought') {
          this.feedbackEl.textContent = `¡Color ${hc.name} desbloqueado!`;
          this.feedbackEl.className = 'shop-feedback ok';
          audio.goal();
        } else if (res === 'equipped') {
          audio.blip();
        } else {
          const unit = hc.currency === 'diamonds' ? '💎 diamantes' : '⚽ balones';
          this.feedbackEl.textContent = `Necesitas ${hc.price} ${unit} para ${hc.name}.`;
          this.feedbackEl.className = 'shop-feedback warn';
          audio.tackle();
        }
        this.refresh();
      });
      hRow.appendChild(sw);
    });
    this.avatarControlsEl.appendChild(hRow);

    // 4) Diseñador de Uniforme Propio para TODO tu equipo (Camiseta + Pantaloneta)
    const kitColors = [
      '#facc15', '#ef4444', '#2563eb', '#16a34a', '#ffffff', '#111827',
      '#f97316', '#a855f7', '#ec4899', '#06b6d4',
    ];
    const ck = playerProfile.data.customKit ?? {
      enabled: false,
      teamName: '',
      jerseyPrimary: '#facc15',
      shortsColor: '#2563eb',
    };

    const nameRow = document.createElement('div');
    nameRow.className = 'av-row';
    nameRow.innerHTML = `<span class="av-label">Equipo:</span>`;
    const teamInput = document.createElement('input');
    teamInput.type = 'text';
    teamInput.maxLength = 14;
    teamInput.placeholder = 'Tu Club (ej. LAW FC)';
    teamInput.value = ck.teamName ?? '';
    teamInput.style.cssText =
      'width:130px;padding:3px 7px;border-radius:8px;border:1px solid rgba(148,163,184,0.45);background:rgba(15,23,42,0.85);color:#fef08a;font-weight:800;font-size:11px;outline:none;';
    teamInput.addEventListener('change', () => {
      playerProfile.setCustomTeamName(teamInput.value);
      this.feedbackEl.textContent = teamInput.value.trim()
        ? `🏟️ ¡Equipo "${teamInput.value.trim().toUpperCase()}" guardado!`
        : '🏟️ Nombre personalizado limpiado';
      this.feedbackEl.className = 'shop-feedback ok';
      audio.blip();
    });
    nameRow.appendChild(teamInput);
    this.avatarControlsEl.appendChild(nameRow);

    const jRow = document.createElement('div');
    jRow.className = 'av-row';
    jRow.innerHTML = `<span class="av-label">Camisa:</span>`;
    kitColors.forEach((col) => {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.title = `Camiseta ${col}`;
      sw.className = `swatch${ck.enabled && ck.jerseyPrimary === col ? ' active' : ''}`;
      sw.style.background = col;
      sw.addEventListener('click', () => {
        playerProfile.setCustomKit(col, ck.shortsColor, true);
        this.feedbackEl.textContent = '👕 ¡Uniforme personalizado aplicado a todo tu equipo!';
        this.feedbackEl.className = 'shop-feedback ok';
        audio.blip();
        this.refresh();
      });
      jRow.appendChild(sw);
    });
    this.avatarControlsEl.appendChild(jRow);

    const shRow = document.createElement('div');
    shRow.className = 'av-row';
    shRow.innerHTML = `<span class="av-label">Short:</span>`;
    kitColors.forEach((col) => {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.title = `Pantaloneta ${col}`;
      sw.className = `swatch${ck.enabled && ck.shortsColor === col ? ' active' : ''}`;
      sw.style.background = col;
      sw.addEventListener('click', () => {
        playerProfile.setCustomKit(ck.jerseyPrimary, col, true);
        this.feedbackEl.textContent = '🩳 ¡Uniforme personalizado aplicado a todo tu equipo!';
        this.feedbackEl.className = 'shop-feedback ok';
        audio.blip();
        this.refresh();
      });
      shRow.appendChild(sw);
    });
    if (ck.enabled) {
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'av-pill';
      resetBtn.textContent = '↺ Selección';
      resetBtn.title = 'Volver al uniforme original de tu selección';
      resetBtn.addEventListener('click', () => {
        playerProfile.toggleCustomKit(false);
        audio.blip();
        this.refresh();
      });
      shRow.appendChild(resetBtn);
    }
    this.avatarControlsEl.appendChild(shRow);
  }

  private refresh(): void {
    this.coinsEl.textContent = String(playerProfile.data.coins);
    this.diamondsEl.textContent = String(playerProfile.data.diamonds);
    this.renderAvatarQuickControls();

    const curGender = playerProfile.data.avatar.gender;
    this.gridEl.innerHTML = '';

    // --- PESTAÑA FICHAJES: COMPRA DE JUGADORES ESTRELLA Y ASIGNACIÓN DE POSICIÓN ---
    if (this.activeCategory === 'players') {
      const recruits = RECRUIT_PLAYERS.filter((r) => r.gender === curGender);
      if (!this.selectedRecruit || this.selectedRecruit.gender !== curGender) {
        this.selectedRecruit = recruits[0] ?? null;
      }
      recruits.forEach((rec) => {
        const owned = playerProfile.isRecruitOwned(rec.id);
        const assignedSlot = playerProfile.getRecruitAssignedSlot(curGender, rec.id);
        const trait = RECRUIT_TRAITS[rec.trait];
        const isDiamond = rec.currency === 'diamonds';
        const isSelected = this.selectedRecruit?.id === rec.id;

        const card = document.createElement('div');
        card.className = `shop-item recruit-card rarity-${rec.rarity}${assignedSlot >= 0 ? ' equipped' : ''}${isSelected ? ' previewing' : ''}`;

        const recSlotDef = LINEUP_SLOTS[rec.recommendedSlot];
        const slotButtonsHtml = owned
          ? `<div class="recruit-slot-row">
              ${LINEUP_SLOTS.map(
                (sl) =>
                  `<button type="button" class="recruit-slot-btn${assignedSlot === sl.index ? ' active' : ''}" data-slot="${sl.index}" title="${sl.label}">${sl.code}</button>`
              ).join('')}
              <button type="button" class="recruit-slot-btn bench${assignedSlot < 0 ? ' active' : ''}" data-slot="-1" title="Dejar en banca">Banca</button>
            </div>`
          : `<button type="button" class="item-action ${isDiamond ? 'is-diamond' : 'is-buy'}" data-buy-recruit="1">${isDiamond ? `💎 ${rec.price}` : `⚽ ${rec.price}`}</button>`;

        card.innerHTML = `
          <div class="item-top">
            <span class="item-badge">${trait.emoji}</span>
            <span class="item-rarity">${rec.rarity.toUpperCase()}</span>
          </div>
          <div class="item-name">${rec.name} "${rec.nickname}"</div>
          <div class="item-desc"><strong>${trait.label}:</strong> ${trait.desc}</div>
          <div class="item-upgrade-hint">⚡ Súper Tiro: <strong>${SUPER_SHOT_NAMES[rec.superShot]}</strong> · Ideal: ${recSlotDef.emoji} ${recSlotDef.code}</div>
          ${slotButtonsHtml}
        `;

        card.addEventListener('mouseenter', () => {
          this.selectedRecruit = rec;
          this.previewNameEl.textContent = `${trait.emoji} ${rec.name} "${rec.nickname}"`;
          this.previewDescEl.textContent = `${trait.label} · ${SUPER_SHOT_NAMES[rec.superShot]}`;
        });

        card.addEventListener('click', (e) => {
          const target = e.target as HTMLElement | null;
          this.selectedRecruit = rec;
          this.shotPreviewTimer = 0;
          this.previewNameEl.textContent = `${trait.emoji} ${rec.name} "${rec.nickname}"`;
          this.previewDescEl.textContent = `${trait.label} · ${SUPER_SHOT_NAMES[rec.superShot]}`;

          const buyBtn = target?.closest('[data-buy-recruit]') as HTMLElement | null;
          if (buyBtn && !owned) {
            const res = playerProfile.buyRecruit(rec);
            if (res === 'bought') {
              const slotNow = playerProfile.getRecruitAssignedSlot(curGender, rec.id);
              const posMsg = slotNow >= 0 ? ` asignado a ${LINEUP_SLOTS[slotNow].code}` : '';
              this.feedbackEl.textContent = `⭐ ¡Fichaste a ${rec.name} "${rec.nickname}"${posMsg}!`;
              this.feedbackEl.className = 'shop-feedback ok';
              audio.goal();
            } else {
              this.feedbackEl.textContent = isDiamond
                ? `Te faltan ${rec.price - playerProfile.data.diamonds} 💎 para fichar a ${rec.name}.`
                : `Te faltan ${rec.price - playerProfile.data.coins} ⚽ para fichar a ${rec.name}.`;
              this.feedbackEl.className = 'shop-feedback warn';
              audio.tackle();
            }
            this.refresh();
            return;
          }

          const slotBtn = target?.closest('.recruit-slot-btn') as HTMLElement | null;
          if (slotBtn && owned) {
            const slotIdx = Number(slotBtn.dataset.slot);
            if (slotIdx < 0) {
              const prev = playerProfile.getRecruitAssignedSlot(curGender, rec.id);
              if (prev >= 0) playerProfile.assignRecruitToSlot(curGender, prev, null);
              this.feedbackEl.textContent = `${rec.name} pasó a la banca.`;
            } else {
              playerProfile.assignRecruitToSlot(curGender, slotIdx, rec.id);
              this.feedbackEl.textContent = `✓ ${rec.name} titular en ${LINEUP_SLOTS[slotIdx].emoji} ${LINEUP_SLOTS[slotIdx].label} (${LINEUP_SLOTS[slotIdx].code})`;
            }
            this.feedbackEl.className = 'shop-feedback ok';
            audio.confirm();
            this.refresh();
            return;
          }

          audio.blip();
          this.refresh();
        });

        this.gridEl.appendChild(card);
      });
      return;
    }

    const items = SHOP_CATALOG.filter(
      (i) => i.category === this.activeCategory && (!i.genderOnly || i.genderOnly === curGender)
    );

    items.forEach((item) => {
      const owned = playerProfile.isOwned(item.id);
      const equipped = playerProfile.isEquipped(item);
      const isDiamond = item.currency === 'diamonds';

      const isPreviewing = this.selectedPreviewItem?.id === item.id;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `shop-item rarity-${item.rarity}${equipped ? ' equipped' : ''}${isPreviewing ? ' previewing' : ''}`;

      const actionLabel = equipped
        ? '✓ EQUIPADO'
        : owned
          ? 'EQUIPAR'
          : isDiamond
            ? `💎 ${item.price}`
            : `⚽ ${item.price}`;

      const actionCls = equipped
        ? 'is-equipped'
        : owned
          ? 'is-owned'
          : isDiamond
            ? 'is-diamond'
            : 'is-buy';

      const upgradeDef = item.superShot ? SUPER_SHOT_UPGRADES[item.superShot] : null;
      const isUpgraded = item.superShot ? playerProfile.isSuperShotUpgraded(item.superShot) : false;
      const upgradeHtml =
        item.category === 'supershot' && upgradeDef
          ? owned
            ? isUpgraded
              ? `<div class="item-upgrade-badge">★ MEJORADO: ${upgradeDef.effectTitle}</div>`
              : `<div class="item-upgrade-btn" data-upgrade-shot="${upgradeDef.shot}" title="${upgradeDef.effectDesc}">⬆ Mejorar (${upgradeDef.currency === 'diamonds' ? '💎' : '⚽'} ${upgradeDef.price}) · ${upgradeDef.effectTitle}</div>`
            : `<div class="item-upgrade-hint">⬆ Mejora Nv.2: ${upgradeDef.effectDesc}</div>`
          : '';

      card.innerHTML = `
        <div class="item-top">
          <span class="item-badge">${item.badge}</span>
          <span class="item-rarity">${item.rarity.toUpperCase()}</span>
        </div>
        <div class="item-name">${item.name}</div>
        <div class="item-desc">${item.desc}</div>
        ${upgradeHtml}
        <div class="item-action ${actionCls}">${actionLabel}</div>
      `;

      card.addEventListener('mouseenter', () => {
        this.hoveredItem = item;
        this.previewNameEl.textContent = `${item.badge} ${item.name}`;
        this.previewDescEl.textContent = upgradeDef
          ? `${item.desc} · Nv.2: ${upgradeDef.effectDesc}`
          : item.desc;
      });

      card.addEventListener('click', (e) => {
        const targetEl = e.target as HTMLElement | null;
        const upgradeBtn = targetEl?.closest('.item-upgrade-btn') as HTMLElement | null;
        if (upgradeBtn && item.superShot && upgradeDef) {
          e.stopPropagation();
          this.selectedPreviewItem = item;
          this.hoveredItem = item;
          const upRes = playerProfile.buySuperShotUpgrade(item.superShot);
          if (upRes === 'bought') {
            this.feedbackEl.textContent = `★ ¡Mejora Nv.2 desbloqueada: ${upgradeDef.effectTitle}!`;
            this.feedbackEl.className = 'shop-feedback ok';
            audio.goal();
          } else if (upRes === 'insufficient') {
            const unit = upgradeDef.currency === 'diamonds' ? '💎' : '⚽';
            this.feedbackEl.textContent = `Necesitas ${upgradeDef.price} ${unit} para mejorar ${item.name}.`;
            this.feedbackEl.className = 'shop-feedback warn';
            audio.tackle();
          }
          this.refresh();
          return;
        }

        const clickedActionBtn = Boolean(targetEl?.closest('.item-action'));

        // En Súper Tiros: el 1er toque en la tarjeta muestra la VISTA PREVIA ANIMADA del tiro antes de comprarlo!
        // Tocar el botón de precio/equipar (o tocar una 2da vez la tarjeta ya seleccionada) lo compra o equipa.
        if (item.category === 'supershot' && !clickedActionBtn && this.selectedPreviewItem?.id !== item.id) {
          this.selectedPreviewItem = item;
          this.hoveredItem = item;
          this.shotPreviewTimer = 0;
          this.previewNameEl.textContent = `${item.badge} ${item.name}`;
          this.previewDescEl.textContent = item.desc;
          this.feedbackEl.textContent = owned
            ? '👀 Vista previa · Toca EQUIPAR para usarlo'
            : `👀 Vista previa · Toca ${actionLabel} para comprar`;
          this.feedbackEl.className = 'shop-feedback ok';
          audio.blip();
          this.refresh();
          return;
        }

        this.selectedPreviewItem = item;
        this.hoveredItem = item;
        this.shotPreviewTimer = 0;
        this.previewNameEl.textContent = `${item.badge} ${item.name}`;
        this.previewDescEl.textContent = item.desc;
        const res = playerProfile.buyOrEquip(item);
        if (res === 'bought') {
          this.feedbackEl.textContent = `¡Compraste y equipaste ${item.name}!`;
          this.feedbackEl.className = 'shop-feedback ok';
          audio.goal();
        } else if (res === 'equipped') {
          this.feedbackEl.textContent = `Equipado: ${item.name}`;
          this.feedbackEl.className = 'shop-feedback ok';
          audio.confirm();
        } else {
          if (isDiamond) {
            this.feedbackEl.textContent = `Te faltan ${item.price - playerProfile.data.diamonds} 💎. ¡Gana 5 partidos seguidos (+3 💎) o la Copa (+5 💎)!`;
          } else {
            this.feedbackEl.textContent = `Te faltan ${item.price - playerProfile.data.coins} ⚽. ¡Juega partidos (+5 ⚽ c/u)!`;
          }
          this.feedbackEl.className = 'shop-feedback warn';
          audio.tackle();
        }
        this.refresh();
      });

      this.gridEl.appendChild(card);
    });
  }

  private getPreviewCosmetics(): PlayerCosmetics {
    const team = TEAMS[this.currentTeamIdx] ?? TEAMS[0];
    if (this.activeCategory === 'players' && this.selectedRecruit) {
      const isGk = this.selectedRecruit.recommendedSlot === 0;
      const base = buildPlayerCosmetics(team, this.selectedRecruit.recommendedSlot, isGk, false, this.selectedRecruit.gender);
      return playerProfile.applyRecruitCosmetics(base, this.selectedRecruit, isGk);
    }
    const base = buildPlayerCosmetics(team, 5, false, true, playerProfile.data.avatar.gender);
    const applied = playerProfile.applyToCaptainCosmetics(base);

    const h = this.hoveredItem;
    if (h) {
      if (h.skinStyle) applied.skinStyle = h.skinStyle;
      if (h.hairStyle) applied.hairStyle = h.hairStyle;
      if (h.beard !== undefined) applied.beard = h.beard;
      if (h.accessory) {
        applied.accessory = h.accessory;
        if (h.accessoryColor) applied.accessoryColor = h.accessoryColor;
      }
      if (h.kitOverride) {
        applied.jerseyPrimary = h.kitOverride.jerseyPrimary;
        applied.jerseyAccent = h.kitOverride.jerseyAccent;
        applied.shortsColor = h.kitOverride.shortsColor;
        applied.socksColor = h.kitOverride.socksColor;
        applied.bootsColor = h.kitOverride.bootsColor;
      }
    }
    return applied;
  }

  private startPreviewLoop(): void {
    let last = performance.now();
    const tick = (now: number) => {
      if (!this.isOpen) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.animTime += dt;
      this.shotPreviewTimer += dt;
      this.renderPreview();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private getActivePreviewSuperShot(): SuperShotType | null {
    if (this.activeCategory !== 'supershot') return null;
    const team = TEAMS[this.currentTeamIdx] ?? TEAMS[0];
    const picked = this.selectedPreviewItem ?? this.hoveredItem;
    if (picked?.category === 'supershot') {
      return picked.superShot ?? team.superShot;
    }
    return playerProfile.getEquippedSuperShotOverride() ?? team.superShot;
  }

  private renderPreview(): void {
    const ctx = this.previewCtx;
    ctx.clearRect(0, 0, 220, 220);

    ctx.fillStyle = '#0b1320';
    ctx.fillRect(0, 0, 220, 220);
    ctx.fillStyle = '#1ca62c';
    ctx.fillRect(0, 150, 220, 70);
    ctx.fillStyle = '#24c436';
    ctx.fillRect(0, 168, 220, 24);

    const cosmetics = this.getPreviewCosmetics();
    const previewShot = this.getActivePreviewSuperShot();

    // ¡VISTA PREVIA ANIMADA DEL SÚPER TIRO EN VIVO cuando estás en la pestaña Súper Tiros!
    if (previewShot) {
      const cycle = (this.shotPreviewTimer % 1.65) / 1.65; // 0..1 loop continuo
      const isKicking = cycle < 0.22;
      const flyT = Math.max(0, Math.min(1, (cycle - 0.08) / 0.88));
      const isGroundShot =
        previewShot === 'shark' || previewShot === 'rhino' || previewShot === 'trex' || previewShot === 'bowling';

      const bx = 18 + flyT * 62;
      const by = 58 + (previewShot === 'lightning' ? Math.sin(flyT * 18) * 5 : 0);
      const bz = isGroundShot ? 0 : Math.sin(flyT * Math.PI) * 20 + 6;

      const trail: Array<{ x: number; y: number; z: number }> = [];
      for (let i = 7; i >= 1; i--) {
        const pt = Math.max(0, flyT - i * 0.045);
        trail.push({
          x: 18 + pt * 62,
          y: 58 + (previewShot === 'lightning' ? Math.sin(pt * 18) * 5 : 0),
          z: isGroundShot ? 0 : Math.sin(pt * Math.PI) * 20 + 6,
        });
      }

      ctx.save();
      ctx.scale(2.8, 2.8);
      ctx.imageSmoothingEnabled =
        cosmetics.skinStyle === 'hd' ||
        cosmetics.skinStyle === 'hd_ego' ||
        cosmetics.skinStyle === 'hd_crimson' ||
        cosmetics.skinStyle === 'hd_legend';
      drawLayeredPlayer(
        ctx,
        {
          x: 14,
          y: 62,
          z: 0,
          facing: 1,
          state: isKicking ? 'kick' : 'idle',
          animTime: this.animTime,
          isCaptain: true,
          isUserTeam: true,
          isKeeper: false,
          hasBall: false,
          flashTimer: 0,
          hp: 100,
          maxHp: 100,
          koTimer: 0,
          koMaxDuration: 4,
          cosmetics,
        },
        0,
        0
      );

      if (cycle >= 0.08) {
        drawBall(
          ctx,
          {
            x: bx,
            y: by,
            z: bz,
            vx: 220,
            spin: this.animTime * 18,
            superType: previewShot,
            superTimer: this.shotPreviewTimer,
            superBonusLevel: 0,
            trail,
          },
          0,
          0
        );
      }
      ctx.restore();

      // Etiqueta discreta arriba-izquierda confirmando que es vista previa en vivo
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.roundRect(8, 8, 96, 20, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '700 10px -apple-system, "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚡ VISTA PREVIA', 56, 21.5);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.scale(4.2, 4.2);
    ctx.imageSmoothingEnabled =
      cosmetics.skinStyle === 'hd' ||
      cosmetics.skinStyle === 'hd_ego' ||
      cosmetics.skinStyle === 'hd_crimson' ||
      cosmetics.skinStyle === 'hd_legend';
    drawLayeredPlayer(
      ctx,
      {
        x: 26,
        y: 42,
        z: 0,
        facing: 1,
        state: 'run',
        animTime: this.animTime,
        isCaptain: true,
        isUserTeam: true,
        isKeeper: false,
        hasBall: false,
        flashTimer: 0,
        hp: 100,
        maxHp: 100,
        koTimer: 0,
        koMaxDuration: 4,
        cosmetics,
      },
      0,
      0
    );
    ctx.restore();
  }
}
