export interface InputSnapshot {
  dx: number;
  dy: number;
  aHeld: boolean;
  bHeld: boolean;
  aJustPressed: boolean;
  bJustPressed: boolean;
  abJustPressed: boolean;
  jumpJustPressed: boolean;
  startJustPressed: boolean;
  leftJustPressed: boolean;
  rightJustPressed: boolean;
  upJustPressed: boolean;
  downJustPressed: boolean;
}

export class InputManager {
  private keys = new Set<string>();
  private touchDir = { x: 0, y: 0 };
  private touchA = false;
  private touchB = false;
  private touchJump = false;

  private prevA = false;
  private prevB = false;
  private prevAB = false;
  private prevJump = false;
  private prevStart = false;
  private prevLeft = false;
  private prevRight = false;
  private prevUp = false;
  private prevDown = false;

  // Ventana corta (~65ms) para detectar A+B simultáneos sin disparar pase/tiro por accidente
  private pendingA = 0;
  private pendingB = 0;
  private suppressReleaseChord = false;
  private lastPollTime = performance.now();

  constructor() {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.setupTouchControls();
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.touchDir = { x: 0, y: 0 };
    this.touchA = false;
    this.touchB = false;
    this.touchJump = false;
  };

  private setupTouchControls(): void {
    const container = document.getElementById('touch-controls');
    const dpad = document.getElementById('touch-dpad');
    const thumb = document.getElementById('dpad-thumb');
    const toggleBtn = document.getElementById('btn-touch-toggle');

    toggleBtn?.addEventListener('click', () => {
      container?.classList.toggle('visible');
    });

    if (dpad && thumb) {
      let activePointerId: number | null = null;
      const dirArrows = Array.from(dpad.querySelectorAll<SVGElement>('.dir-arrow'));
      const setActiveArrow = (dirName: string | null) => {
        for (const el of dirArrows) {
          el.classList.toggle('active', el.dataset.dir === dirName);
        }
      };

      const updateStick = (clientX: number, clientY: number) => {
        const rect = dpad.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.34;
        const vx = clientX - cx;
        const vy = clientY - cy;
        const dist = Math.hypot(vx, vy);
        const clamped = Math.min(dist, maxR);
        const angle = Math.atan2(vy, vx);
        const tx = Math.cos(angle) * clamped;
        const ty = Math.sin(angle) * clamped;
        thumb.style.transform = `translate(${tx}px, ${ty}px)`;

        if (dist > 10) {
          this.touchDir.x = Math.cos(angle);
          this.touchDir.y = Math.sin(angle);
          // Iluminar la flecha dorada de 8 direcciones más cercana
          const deg = ((angle * 180) / Math.PI + 360) % 360;
          const sector = Math.round(deg / 45) % 8;
          const dirs = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];
          setActiveArrow(dirs[sector]);
        } else {
          this.touchDir.x = 0;
          this.touchDir.y = 0;
          setActiveArrow(null);
        }
      };

      const resetStick = () => {
        activePointerId = null;
        this.touchDir.x = 0;
        this.touchDir.y = 0;
        thumb.style.transform = 'translate(0px, 0px)';
        setActiveArrow(null);
      };

      dpad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        activePointerId = e.pointerId;
        dpad.setPointerCapture(e.pointerId);
        updateStick(e.clientX, e.clientY);
      });
      dpad.addEventListener('pointermove', (e) => {
        if (e.pointerId !== activePointerId) return;
        e.preventDefault();
        updateStick(e.clientX, e.clientY);
      });
      dpad.addEventListener('pointerup', (e) => {
        if (e.pointerId !== activePointerId) return;
        resetStick();
      });
      dpad.addEventListener('pointercancel', resetStick);
    }

    const actionButtons = document.querySelectorAll<HTMLButtonElement>('[data-action]');
    actionButtons.forEach((btn) => {
      const action = btn.dataset.action;
      const setState = (pressed: boolean) => {
        btn.classList.toggle('pressed', pressed);
        if (action === 'a') this.touchA = pressed;
        if (action === 'b') this.touchB = pressed;
        if (action === 'jump') this.touchJump = pressed;
        if (action === 'sp') {
          this.touchA = pressed;
          this.touchB = pressed;
        }
      };
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        setState(true);
      });
      btn.addEventListener('pointerup', () => setState(false));
      btn.addEventListener('pointercancel', () => setState(false));
    });
  }

  public poll(): InputSnapshot {
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.touchDir.x < -0.35;
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.touchDir.x > 0.35;
    const up = this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.touchDir.y < -0.35;
    const down = this.keys.has('ArrowDown') || this.keys.has('KeyS') || this.touchDir.y > 0.35;

    let dx = 0;
    let dy = 0;
    if (Math.hypot(this.touchDir.x, this.touchDir.y) > 0.1) {
      dx = this.touchDir.x;
      dy = this.touchDir.y;
    } else {
      if (left) dx -= 1;
      if (right) dx += 1;
      if (up) dy -= 1;
      if (down) dy += 1;
      const len = Math.hypot(dx, dy);
      if (len > 1) {
        dx /= len;
        dy /= len;
      }
    }

    const now = performance.now();
    const elapsedMs = Math.min(50, Math.max(0, now - this.lastPollTime));
    this.lastPollTime = now;

    const aHeld = this.keys.has('KeyZ') || this.keys.has('KeyJ') || this.touchA;
    const bHeld = this.keys.has('KeyX') || this.keys.has('KeyK') || this.touchB;
    const abHeld = aHeld && bHeld;
    const jumpKey =
      this.keys.has('Space') ||
      this.keys.has('KeyC') ||
      this.keys.has('KeyL') ||
      this.touchJump;
    const startHeld = this.keys.has('Enter') || this.keys.has('Escape');

    const rawAEdge = aHeld && !this.prevA;
    const rawBEdge = bHeld && !this.prevB;

    if (!aHeld || !bHeld) {
      this.suppressReleaseChord = false;
    }

    let abJustPressed = false;
    let aJustPressed = false;
    let bJustPressed = false;

    if (abHeld && !this.prevAB) {
      abJustPressed = true;
      this.pendingA = 0;
      this.pendingB = 0;
      this.suppressReleaseChord = true;
    } else if (!this.suppressReleaseChord) {
      const CHORD_WINDOW_MS = 45;
      if (rawAEdge) {
        if (this.pendingB > 0) {
          abJustPressed = true;
          this.pendingA = 0;
          this.pendingB = 0;
          this.suppressReleaseChord = true;
        } else {
          this.pendingA = CHORD_WINDOW_MS;
        }
      }
      if (rawBEdge) {
        if (this.pendingA > 0) {
          abJustPressed = true;
          this.pendingA = 0;
          this.pendingB = 0;
          this.suppressReleaseChord = true;
        } else {
          this.pendingB = CHORD_WINDOW_MS;
        }
      }

      if (!abJustPressed) {
        if (this.pendingA > 0) {
          this.pendingA -= elapsedMs;
          if (this.pendingA <= 0) {
            this.pendingA = 0;
            aJustPressed = true;
          }
        }
        if (this.pendingB > 0) {
          this.pendingB -= elapsedMs;
          if (this.pendingB <= 0) {
            this.pendingB = 0;
            bJustPressed = true;
          }
        }
      }
    }

    const snapshot: InputSnapshot = {
      dx,
      dy,
      aHeld,
      bHeld,
      aJustPressed,
      bJustPressed,
      abJustPressed,
      jumpJustPressed: jumpKey && !this.prevJump,
      startJustPressed: startHeld && !this.prevStart,
      leftJustPressed: left && !this.prevLeft,
      rightJustPressed: right && !this.prevRight,
      upJustPressed: up && !this.prevUp,
      downJustPressed: down && !this.prevDown,
    };

    this.prevA = aHeld;
    this.prevB = bHeld;
    this.prevAB = abHeld;
    this.prevJump = jumpKey;
    this.prevStart = startHeld;
    this.prevLeft = left;
    this.prevRight = right;
    this.prevUp = up;
    this.prevDown = down;

    return snapshot;
  }
}
