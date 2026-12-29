import { SHOP_CATALOG, type ShopCategory, type ShopItem } from '../data/shopCatalog';
import { buildPlayerCosmetics, TEAMS, type PlayerCosmetics } from '../data/teams';
import { drawLayeredPlayer } from '../sprites/LayeredPlayer';
import { playerProfile } from '../state/PlayerProfile';
import { audio } from '../audio/RetroAudio';

const CATEGORY_TABS: Array<{ id: ShopCategory; label: string }> = [
  { id: 'skin', label: '✨ Skins' },
  { id: 'hair', label: '💇 Cortes' },
  { id: 'accessory', label: '🎩 Accesorios' },
  { id: 'kit', label: '👕 Uniformes' },
  { id: 'supershot', label: '⚡ Súper Tiros' },
];

export class ShopModal {
  private overlay: HTMLDivElement;
  private coinsEl: HTMLSpanElement;
  private tabsEl: HTMLDivElement;
  private gridEl: HTMLDivElement;
  private previewCanvas: HTMLCanvasElement;
  private previewCtx: CanvasRenderingContext2D;
  private previewNameEl: HTMLDivElement;
  private previewDescEl: HTMLDivElement;
  private feedbackEl: HTMLDivElement;

  private activeCategory: ShopCategory = 'skin';
  private hoveredItem: ShopItem | null = null;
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
          <div class="shop-title">🛒 TIENDA &amp; VESTUARIO <span>· LAW GAMES</span></div>
          <div class="shop-header-right">
            <span class="coin-pill">🪙 <span id="shop-coins">0</span></span>
            <button type="button" class="shop-close" id="shop-close-btn">✕ Cerrar</button>
          </div>
        </div>
        <div class="shop-tabs" id="shop-tabs"></div>
        <div class="shop-body">
          <div class="shop-preview-col">
            <canvas id="shop-preview-canvas" width="240" height="240"></canvas>
            <div class="preview-info">
              <div class="preview-name" id="shop-preview-name">Tu Capitán</div>
              <div class="preview-desc" id="shop-preview-desc">Selecciona una prenda para previsualizar</div>
            </div>
            <div class="shop-feedback" id="shop-feedback"></div>
          </div>
          <div class="shop-grid" id="shop-grid"></div>
        </div>
      </div>
    `;
    document.body.appendChild(this.overlay);

    this.coinsEl = this.overlay.querySelector('#shop-coins')!;
    this.tabsEl = this.overlay.querySelector('#shop-tabs')!;
    this.gridEl = this.overlay.querySelector('#shop-grid')!;
    this.previewCanvas = this.overlay.querySelector('#shop-preview-canvas')!;
    this.previewCtx = this.previewCanvas.getContext('2d')!;
    this.previewNameEl = this.overlay.querySelector('#shop-preview-name')!;
    this.previewDescEl = this.overlay.querySelector('#shop-preview-desc')!;
    this.feedbackEl = this.overlay.querySelector('#shop-feedback')!;

    this.overlay.querySelector('#shop-close-btn')!.addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    this.renderTabs();
  }

  public get openState(): boolean {
    return this.isOpen;
  }

  public open(teamIdx: number, onClose?: () => void): void {
    this.currentTeamIdx = teamIdx;
    this.onCloseCb = onClose ?? null;
    this.hoveredItem = null;
    this.feedbackEl.textContent = '';
    this.isOpen = true;
    this.overlay.classList.add('open');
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
    this.tabsEl.innerHTML = '';
    CATEGORY_TABS.forEach((tab) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `shop-tab${tab.id === this.activeCategory ? ' active' : ''}`;
      btn.textContent = tab.label;
      btn.addEventListener('click', () => {
        this.activeCategory = tab.id;
        this.hoveredItem = null;
        this.feedbackEl.textContent = '';
        this.renderTabs();
        this.refresh();
        audio.blip();
      });
      this.tabsEl.appendChild(btn);
    });
  }

  private refresh(): void {
    this.coinsEl.textContent = String(playerProfile.data.coins);
    const items = SHOP_CATALOG.filter((i) => i.category === this.activeCategory);

    this.gridEl.innerHTML = '';
    items.forEach((item) => {
      const owned = playerProfile.isOwned(item.id);
      const equipped = playerProfile.isEquipped(item);

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `shop-item rarity-${item.rarity}${equipped ? ' equipped' : ''}`;

      const actionLabel = equipped
        ? '✓ EQUIPADO'
        : owned
          ? 'EQUIPAR'
          : `🪙 ${item.price}`;

      card.innerHTML = `
        <div class="item-top">
          <span class="item-badge">${item.badge}</span>
          <span class="item-rarity">${item.rarity.toUpperCase()}</span>
        </div>
        <div class="item-name">${item.name}</div>
        <div class="item-desc">${item.desc}</div>
        <div class="item-action ${equipped ? 'is-equipped' : owned ? 'is-owned' : 'is-buy'}">${actionLabel}</div>
      `;

      card.addEventListener('mouseenter', () => {
        this.hoveredItem = item;
        this.previewNameEl.textContent = `${item.badge} ${item.name}`;
        this.previewDescEl.textContent = item.desc;
      });

      card.addEventListener('click', () => {
        this.hoveredItem = item;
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
          this.feedbackEl.textContent = `Te faltan ${item.price - playerProfile.data.coins} monedas. ¡Juega partidos para ganar más!`;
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
    const base = buildPlayerCosmetics(team, 5, false, true);
    const applied = playerProfile.applyToCaptainCosmetics(base);

    const h = this.hoveredItem;
    if (h) {
      if (h.skinStyle) applied.skinStyle = h.skinStyle;
      if (h.hairStyle) applied.hairStyle = h.hairStyle;
      if (h.beard) applied.beard = h.beard;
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
      this.renderPreview();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private renderPreview(): void {
    const ctx = this.previewCtx;
    ctx.clearRect(0, 0, 240, 240);

    // Fondo estadio/vestuario con piso verde
    ctx.fillStyle = '#0b1320';
    ctx.fillRect(0, 0, 240, 240);
    ctx.fillStyle = '#1ca62c';
    ctx.fillRect(0, 165, 240, 75);
    ctx.fillStyle = '#24c436';
    ctx.fillRect(0, 185, 240, 28);

    const cosmetics = this.getPreviewCosmetics();
    ctx.save();
    ctx.scale(4.5, 4.5);
    ctx.imageSmoothingEnabled = cosmetics.skinStyle === 'hd' || cosmetics.skinStyle === 'hd_legend';
    drawLayeredPlayer(
      ctx,
      {
        x: 27,
        y: 44,
        z: 0,
        facing: 1,
        state: 'run',
        animTime: this.animTime,
        isCaptain: false,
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
