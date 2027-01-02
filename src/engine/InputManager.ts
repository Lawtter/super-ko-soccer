export interface InputSnapshot {
  dx: number;
  dy: number;
  aHeld: boolean;
  bHeld: boolean;
  cHeld?: boolean;
  aJustPressed: boolean;
  bJustPressed: boolean;
  aReleased?: boolean;
  bReleased?: boolean;
  aAimX?: number;
  aAimY?: number;
  aAimActive?: boolean;
  bAimX?: number;
  bAimY?: number;
  bAimActive?: boolean;
  bSwipeUpJustPressed?: boolean;
  cReleased?: boolean;
  cAimX?: number;
  cAimY?: number;
  cAimActive?: boolean;
  abJustPressed: boolean;
  jumpJustPressed: boolean;
  cTapJustPressed?: boolean;
  cHighJustPressed?: boolean;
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
  private touchSwipeJumpQueued = false;
  private touchBSwipeUpQueued = false;
  private touchDraggingChord = false;
  private touchAAimX = 0;
  private touchAAimY = 0;
  private touchAAimActive = false;
  private touchBAimX = 0;
  private touchBAimY = 0;
  private touchBAimActive = false;
  private touchCAimX = 0;
  private touchCAimY = 0;
  private touchCAimActive = false;

  private prevA = false;
  private prevB = false;
  private prevAB = false;
  private prevJump = false;
  private prevStart = false;
  private prevLeft = false;
  private prevRight = false;
  private prevUp = false;
  private prevDown = false;

  // Ventana corta para detectar 2 botones simultáneos (= SALTO!) y toque corto vs sostenido/doble toque en C (PASE)
  private pendingA = 0;
  private pendingB = 0;
  private pendingC = 0;
  private pendingCTapMs = 0;
  private recentATapMs = 0;
  private recentBTapMs = 0;
  private cHoldMs = 0;
  private cHoldFired = false;
  private suppressReleaseChord = false;
  private lastPollTime = performance.now();
  private resetTouchFn: (() => void) | null = null;

  constructor() {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.resetTouchButtons();
    });
    this.setupTouchControls();
  }

  /** Limpia cualquier botón táctil o estado de carga/arrastre que haya quedado pegado (gol, pausa, saque, cambio de pantalla) */
  public resetTouchButtons(): void {
    this.resetTouchFn?.();
    this.touchA = false;
    this.touchB = false;
    this.touchJump = false;
    this.touchAAimActive = false;
    this.touchAAimX = 0;
    this.touchAAimY = 0;
    this.touchBAimActive = false;
    this.touchBAimX = 0;
    this.touchBAimY = 0;
    this.touchCAimActive = false;
    this.touchCAimX = 0;
    this.touchCAimY = 0;
    this.touchSwipeJumpQueued = false;
    this.touchBSwipeUpQueued = false;
    this.touchDraggingChord = false;
    this.pendingA = 0;
    this.pendingB = 0;
    this.pendingC = 0;
    this.pendingCTapMs = 0;
    this.cHoldMs = 0;
    this.cHoldFired = false;
    this.suppressReleaseChord = false;
    this.prevA = false;
    this.prevB = false;
    this.prevJump = false;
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
    this.resetTouchButtons();
  };

  private setupTouchControls(): void {
    const container = document.getElementById('touch-controls');
    const dpad = document.getElementById('touch-dpad');
    const thumb = document.getElementById('dpad-thumb');
    const toggleBtn = document.getElementById('btn-touch-toggle');

    toggleBtn?.addEventListener('click', () => {
      container?.classList.toggle('visible');
    });

    const isPortraitRotated = () => window.innerHeight > window.innerWidth && window.innerWidth <= 900;
    const toGameVec = (dxScreen: number, dyScreen: number): { vx: number; vy: number } =>
      isPortraitRotated() ? { vx: dyScreen, vy: -dxScreen } : { vx: dxScreen, vy: dyScreen };

    if (dpad && thumb) {
      let activePointerId: number | null = null;
      const updateStick = (clientX: number, clientY: number) => {
        const rect = dpad.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = Math.min(rect.width, rect.height) * 0.36;
        const { vx, vy } = toGameVec(clientX - cx, clientY - cy);
        const dist = Math.hypot(vx, vy);
        const clamped = Math.min(dist, maxR);
        const angle = Math.atan2(vy, vx);
        const tx = Math.cos(angle) * clamped;
        const ty = Math.sin(angle) * clamped;
        thumb.style.transform = `translate(${tx}px, ${ty}px)`;

        if (dist > 10) {
          this.touchDir.x = Math.cos(angle);
          this.touchDir.y = Math.sin(angle);
        } else {
          this.touchDir.x = 0;
          this.touchDir.y = 0;
        }
      };

      const resetStick = () => {
        activePointerId = null;
        this.touchDir.x = 0;
        this.touchDir.y = 0;
        thumb.style.transform = 'translate(0px, 0px)';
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

    const actionButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-action]'));
    const pointerOrigins = new Map<
      number,
      {
        startBtn: HTMLButtonElement;
        startAction: string;
        startX: number;
        startY: number;
        startTime: number;
        dragging: boolean;
        slidToOther: HTMLButtonElement | null;
        bSwipedUpNoBall?: boolean;
      }
    >();

    const syncButtonsFromOrigins = () => {
      let hasA = false;
      let hasB = false;
      let hasJump = false;
      for (const o of pointerOrigins.values()) {
        if (o.startAction === 'a') hasA = true;
        if (o.startAction === 'b') hasB = true;
        if (o.startAction === 'jump') hasJump = true;
      }
      this.touchA = hasA;
      this.touchB = hasB;
      this.touchJump = hasJump;
      actionButtons.forEach((b) => {
        const act = b.dataset.action;
        const active = (act === 'a' && hasA) || (act === 'b' && hasB) || (act === 'jump' && hasJump);
        b.classList.toggle('pressed', active);
      });
    };

    this.resetTouchFn = () => {
      pointerOrigins.clear();
      this.touchDir.x = 0;
      this.touchDir.y = 0;
      actionButtons.forEach((b) => b.classList.remove('pressed'));
    };

    const setActionState = (action: string | undefined, btn: HTMLButtonElement, pressed: boolean) => {
      btn.classList.toggle('pressed', pressed);
      if (action === 'a') this.touchA = pressed;
      if (action === 'b') this.touchB = pressed;
      if (action === 'jump') this.touchJump = pressed;
    };

    const syncDraggingFlag = () => {
      let anyDrag = false;
      for (const o of pointerOrigins.values()) {
        if (o.dragging) {
          anyDrag = true;
          break;
        }
      }
      this.touchDraggingChord = anyDrag;
    };

    actionButtons.forEach((btn) => {
      const action = btn.dataset.action ?? '';

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        pointerOrigins.set(e.pointerId, {
          startBtn: btn,
          startAction: action,
          startX: e.clientX,
          startY: e.clientY,
          startTime: performance.now(),
          dragging: false,
          slidToOther: null,
        });
        setActionState(action, btn, true);
      });

      btn.addEventListener('pointermove', (e) => {
        const origin = pointerOrigins.get(e.pointerId);
        if (!origin) return;

        // Botón B (TIRO / AGARRE): si arrastras la yema hacia C antes de empezar a cargar (< 360ms) -> ¡SALTA SIEMPRE!
        // Si ya estás manteniendo B para cargar TIRO o AGARRE (>= 360ms) -> arrastrar apunta 360° SIN saltar!
        if (origin.startAction === 'b') {
          const holdMs = performance.now() - origin.startTime;
          const canSwipeJump = holdMs < 360;
          const cBtn = actionButtons.find((b) => b.dataset.action === 'jump');
          let hitC = false;
          if (cBtn && canSwipeJump) {
            const r = cBtn.getBoundingClientRect();
            const pad = 18;
            hitC =
              e.clientX >= r.left - pad &&
              e.clientX <= r.right + pad &&
              e.clientY >= r.top - pad &&
              e.clientY <= r.bottom + pad;
          }

          if (!origin.slidToOther && hitC) {
            origin.dragging = true;
            origin.slidToOther = cBtn ?? origin.startBtn;
            if (cBtn) cBtn.classList.add('pressed');
            this.touchBAimActive = false;
            this.touchB = false;
            this.pendingB = 0;
            this.pendingC = 0;
            this.cHoldFired = true;
            this.touchSwipeJumpQueued = true;
            syncDraggingFlag();
            return;
          }

          if (origin.slidToOther) return;

          const { vx, vy } = toGameVec(e.clientX - origin.startX, e.clientY - origin.startY);
          const dist = Math.hypot(vx, vy);
          if (dist >= 10) {
            this.touchBAimX = vx / dist;
            this.touchBAimY = vy / dist;
            this.touchBAimActive = true;
          } else {
            this.touchBAimActive = false;
          }
          // Arrastrar B hacia arriba (> 24px) dentro de la ventana de gesto (< 360ms) también salta!
          const dyUp = -vy;
          if (canSwipeJump && !origin.bSwipedUpNoBall && dyUp >= 24) {
            origin.bSwipedUpNoBall = true;
            this.touchBSwipeUpQueued = true;
          }
          return;
        }

        // Botón C (PASE): arrastrar el dedo permite apuntar la dirección exacta del pase (y al soltar dispara el pase hacia allá)!
        if (origin.startAction === 'jump') {
          const { vx, vy } = toGameVec(e.clientX - origin.startX, e.clientY - origin.startY);
          const dist = Math.hypot(vx, vy);
          if (dist >= 10) {
            this.touchCAimX = vx / dist;
            this.touchCAimY = vy / dist;
            this.touchCAimActive = true;
            // Cancelar el toque simple/sostenido automático de C para que el pase salga exacto al soltar!
            this.pendingC = 0;
            this.pendingCTapMs = 0;
            this.cHoldFired = true;
          } else {
            this.touchCAimActive = false;
          }
          return;
        }

        // Botón A (BARRIDA): si arrastras hacia arriba / hasta C antes de empezar a cargar (< 360ms) -> ¡SALTA SIEMPRE!
        // Si ya estás cargando la BARRIDA (>= 360ms) -> arrastrar apunta la barrida 360° y NUNCA salta!
        if (origin.startAction !== 'a') return;

        const holdMsA = performance.now() - origin.startTime;
        const canSwipeJumpA = holdMsA < 360;
        const { vx: vxA, vy: vyA } = toGameVec(e.clientX - origin.startX, e.clientY - origin.startY);
        const dyUp = -vyA; // positivo = arrastrando hacia arriba en el espacio horizontal del juego

        if (origin.slidToOther) return;

        // Al arrastrar hacia arriba (> 24px) o llegar al botón C antes de empezar a cargar -> ¡SALTA!
        const cBtn = actionButtons.find((b) => b.dataset.action === 'jump');
        let hitTopBtn = false;
        if (cBtn && canSwipeJumpA) {
          const r = cBtn.getBoundingClientRect();
          const pad = 16;
          hitTopBtn =
            e.clientX >= r.left - pad &&
            e.clientX <= r.right + pad &&
            e.clientY >= r.top - pad &&
            e.clientY <= r.bottom + pad;
        }

        if (canSwipeJumpA && (dyUp >= 24 || hitTopBtn)) {
          origin.dragging = true;
          origin.slidToOther = cBtn ?? origin.startBtn;
          if (cBtn) cBtn.classList.add('pressed');
          this.touchAAimActive = false;
          this.touchA = false;
          this.pendingA = 0;
          this.pendingB = 0;
          this.pendingC = 0;
          this.pendingCTapMs = 0;
          this.cHoldMs = 0;
          this.cHoldFired = true;
          this.touchSwipeJumpQueued = true;
          syncDraggingFlag();
          return;
        }

        // Apuntado manual 360° de la BARRIDA mientras cargas A!
        const distA = Math.hypot(vxA, vyA);
        if (distA >= 10) {
          this.touchAAimX = vxA / distA;
          this.touchAAimY = vyA / distA;
          this.touchAAimActive = true;
        } else {
          this.touchAAimActive = false;
        }
      });

      const releasePointer = (e: PointerEvent) => {
        const origin = pointerOrigins.get(e.pointerId);
        if (origin?.slidToOther && origin.slidToOther !== origin.startBtn) {
          origin.slidToOther.classList.remove('pressed');
        }
        if (origin?.startAction === 'a') {
          this.touchAAimActive = false;
          this.touchAAimX = 0;
          this.touchAAimY = 0;
        }
        if (origin?.startAction === 'b') {
          this.touchBAimActive = false;
          this.touchBAimX = 0;
          this.touchBAimY = 0;
        }
        if (origin?.startAction === 'jump') {
          this.touchCAimActive = false;
          this.touchCAimX = 0;
          this.touchCAimY = 0;
        }
        if (origin?.dragging) {
          // Al soltar tras arrastrar, asegurar que no dispare pase bajo ni acción residual
          this.pendingA = 0;
          this.pendingB = 0;
          this.pendingC = 0;
          this.pendingCTapMs = 0;
          this.cHoldMs = 0;
          this.cHoldFired = true;
        }
        pointerOrigins.delete(e.pointerId);
        syncDraggingFlag();
        syncButtonsFromOrigins();
      };

      btn.addEventListener('pointerup', releasePointer);
      btn.addEventListener('pointercancel', releasePointer);
      btn.addEventListener('lostpointercapture', releasePointer);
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
    const cHeld = this.keys.has('KeyC') || this.keys.has('KeyL') || this.touchJump;
    const spaceJump = this.keys.has('Space');
    const heldCount = (aHeld ? 1 : 0) + (bHeld ? 1 : 0) + (cHeld ? 1 : 0);
    const twoButtonsHeld = heldCount >= 2;
    const startHeld = this.keys.has('Enter') || this.keys.has('Escape');

    const rawAEdge = aHeld && !this.prevA;
    const rawBEdge = bHeld && !this.prevB;
    const rawCEdge = cHeld && !this.prevJump;
    const rawARelease = !aHeld && this.prevA;
    const rawBRelease = !bHeld && this.prevB;
    const rawCRelease = !cHeld && this.prevJump;

    if (this.recentATapMs > 0) this.recentATapMs = Math.max(0, this.recentATapMs - elapsedMs);
    if (this.recentBTapMs > 0) this.recentBTapMs = Math.max(0, this.recentBTapMs - elapsedMs);

    if (heldCount < 2) {
      this.suppressReleaseChord = false;
    }

    let abJustPressed = false;
    let aJustPressed = false;
    let bJustPressed = false;
    let cTapJustPressed = false;
    let cHighJustPressed = false;

    // Presionar 2 botones juntos (A+B, A+C, B+C), arrastrar la yema de un botón a otro en celular, o Espacio -> ¡SALTAR!
    const swipeJump = this.touchSwipeJumpQueued;
    this.touchSwipeJumpQueued = false;
    if (swipeJump || (twoButtonsHeld && !this.prevAB) || (spaceJump && !this.prevAB)) {
      abJustPressed = true;
      this.pendingA = 0;
      this.pendingB = 0;
      this.pendingC = 0;
      this.pendingCTapMs = 0;
      this.cHoldMs = 0;
      this.cHoldFired = true; // evita que al soltar C del salto haga un pase accidental
      this.suppressReleaseChord = true;
    } else if (!this.suppressReleaseChord && !this.touchDraggingChord) {
      const CHORD_WINDOW_MS = 105;
      if (rawAEdge) {
        if (this.pendingB > 0 || this.pendingC > 0 || bHeld || cHeld) {
          abJustPressed = true;
          this.pendingA = 0;
          this.pendingB = 0;
          this.pendingC = 0;
          this.cHoldFired = true;
          this.suppressReleaseChord = true;
        } else if (this.pendingA > 0 || this.recentATapMs > 0) {
          // ¡DOBLE TOQUE RÁPIDO EN A -> BARRIDA INSTANTÁNEA (0 ms de espera)!
          this.pendingA = 0;
          this.recentATapMs = 0;
          aJustPressed = true;
        } else {
          this.pendingA = CHORD_WINDOW_MS;
          this.recentATapMs = 240;
        }
      }
      if (rawBEdge && !abJustPressed) {
        if (this.pendingA > 0 || this.pendingC > 0 || aHeld || cHeld) {
          abJustPressed = true;
          this.pendingA = 0;
          this.pendingB = 0;
          this.pendingC = 0;
          this.cHoldFired = true;
          this.suppressReleaseChord = true;
        } else if (this.pendingB > 0 || this.recentBTapMs > 0) {
          // ¡DOBLE TOQUE RÁPIDO EN B -> AGARRE / TIRO INSTANTÁNEO (0 ms de espera)!
          this.pendingB = 0;
          this.recentBTapMs = 0;
          bJustPressed = true;
        } else {
          this.pendingB = CHORD_WINDOW_MS;
          this.recentBTapMs = 240;
        }
      }

      // Si suelta rápido A o B sin arrastrar (toque limpio), dispara de inmediato sin esperar el resto de la ventana!
      if (!abJustPressed && rawARelease && this.pendingA > 0) {
        this.pendingA = 0;
        aJustPressed = true;
      }
      if (!abJustPressed && rawBRelease && this.pendingB > 0) {
        this.pendingB = 0;
        bJustPressed = true;
      }
      if (rawCEdge && !abJustPressed) {
        if (this.pendingA > 0 || this.pendingB > 0 || aHeld || bHeld) {
          abJustPressed = true;
          this.pendingA = 0;
          this.pendingB = 0;
          this.pendingC = 0;
          this.pendingCTapMs = 0;
          this.cHoldFired = true;
          this.suppressReleaseChord = true;
        } else if (this.pendingCTapMs > 0) {
          // ¡2do toque rápido de C dentro del delay -> PASE ALTO inmediato (sin haber soltado pase bajo)!
          this.pendingCTapMs = 0;
          this.pendingC = 0;
          this.cHoldMs = 0;
          this.cHoldFired = true;
          cHighJustPressed = true;
        } else {
          this.pendingC = CHORD_WINDOW_MS;
          this.cHoldMs = 0;
          this.cHoldFired = false;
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
        if (this.pendingC > 0) {
          this.pendingC -= elapsedMs;
          if (this.pendingC <= 0) {
            this.pendingC = 0;
          }
        }

        // Delay corto (155ms) tras 1er toque de C para confirmar si es pase bajo (1 toque) o pase alto (2 toques rápidos)!
        if (this.pendingCTapMs > 0) {
          this.pendingCTapMs -= elapsedMs;
          if (this.pendingCTapMs <= 0) {
            this.pendingCTapMs = 0;
            cTapJustPressed = true;
          }
        }

        // Botón C (PASE): si está arrastrando flecha manual (touchCAimActive), no dispara tap/hold extra al soltar!
        if (this.touchCAimActive) {
          this.cHoldFired = true;
          this.pendingCTapMs = 0;
        }
        // Botón C (PASE): sostenido >= 220ms -> PASE ALTO / PEDIR PASE; 1 toque -> espera 155ms y sale PASE BAJO; 2 toques -> PASE ALTO!
        if (cHeld && !this.cHoldFired) {
          this.cHoldMs += elapsedMs;
          if (this.cHoldMs >= 220) {
            this.cHoldFired = true;
            this.pendingCTapMs = 0;
            cHighJustPressed = true;
          }
        }
        if (rawCRelease) {
          if (!this.cHoldFired && !this.touchCAimActive) {
            this.pendingCTapMs = 155;
          }
          this.cHoldMs = 0;
          this.cHoldFired = false;
        }
      }
    }

    const aReleased = !aHeld && this.prevA;
    const bReleased = !bHeld && this.prevB;
    const bSwipeUpJustPressed = this.touchBSwipeUpQueued;
    this.touchBSwipeUpQueued = false;

    const snapshot: InputSnapshot = {
      dx,
      dy,
      aHeld,
      bHeld,
      cHeld,
      aJustPressed,
      bJustPressed,
      aReleased,
      bReleased,
      aAimX: this.touchAAimX,
      aAimY: this.touchAAimY,
      aAimActive: this.touchAAimActive,
      bAimX: this.touchBAimX,
      bAimY: this.touchBAimY,
      bAimActive: this.touchBAimActive,
      bSwipeUpJustPressed,
      cReleased: rawCRelease,
      cAimX: this.touchCAimX,
      cAimY: this.touchCAimY,
      cAimActive: this.touchCAimActive,
      abJustPressed,
      jumpJustPressed: cTapJustPressed || cHighJustPressed,
      cTapJustPressed,
      cHighJustPressed,
      startJustPressed: startHeld && !this.prevStart,
      leftJustPressed: left && !this.prevLeft,
      rightJustPressed: right && !this.prevRight,
      upJustPressed: up && !this.prevUp,
      downJustPressed: down && !this.prevDown,
    };

    this.prevA = aHeld;
    this.prevB = bHeld;
    this.prevAB = twoButtonsHeld || spaceJump;
    this.prevJump = cHeld;
    this.prevStart = startHeld;
    this.prevLeft = left;
    this.prevRight = right;
    this.prevUp = up;
    this.prevDown = down;

    return snapshot;
  }
}
