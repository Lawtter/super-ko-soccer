class RetroAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  // --- Motor de Música de Fondo (Ritmo Reguetón / Dembow 96 BPM) ---
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmMaster: GainNode | null = null;
  private bgmDuckUntil = 0;
  private bgmRunning = false;
  private noiseBuf: AudioBuffer | null = null;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.bgmMaster) {
      this.bgmMaster = this.ctx.createGain();
      this.bgmMaster.gain.value = 0.24;
      this.bgmMaster.connect(this.ctx.destination);
    }
    if (this.ctx && !this.noiseBuf) {
      const len = Math.floor(this.ctx.sampleRate * 0.25);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensure();
    if (!this.muted) {
      this.startBgm();
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopBgm();
    } else {
      this.ensure();
      this.startBgm();
    }
    return this.muted;
  }

  /** Inicia la música de fondo: Reguetón clásico bailable 94 BPM (onda old-school 2008, 100% original libre de copyright) */
  public startBgm(): void {
    if (this.muted || this.bgmRunning) return;
    const ctx = this.ensure();
    if (!ctx) return;
    this.bgmRunning = true;
    const stepMs = 159.57; // 94 BPM en semicorcheas (groove clásico bailable)
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      this.playReggaetonStep(this.bgmStep);
      this.bgmStep = (this.bgmStep + 1) % 128; // 8 compases (Sección A Verso + Sección B Coro)
    }, stepMs);
  }

  public stopBgm(): void {
    this.bgmRunning = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playReggaetonStep(step: number): void {
    const ctx = this.ctx;
    const out = this.bgmMaster;
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const inBar = step % 16;
    const bar8 = Math.floor(step / 16); // 0..7
    const bar = bar8 % 4; // Progresión original en Re menor: Dm -> Bb -> C -> A
    const isChorus = bar8 >= 4;

    // Atenuar suavemente la música de fondo cuando suena el golpe supersónico de un Súper Tiro
    const targetVol = now < this.bgmDuckUntil ? 0.06 : 0.26;
    out.gain.setTargetAtTime(targetVol, now, 0.05);

    // 1) BOMBO 808 CLÁSICO REGUETÓN (pasos 0, 4, 8, 12 — pegada gorda y redonda)
    if (inBar === 0 || inBar === 4 || inBar === 8 || inBar === 12) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(142, now);
      osc.frequency.exponentialRampToValueAtTime(44, now + 0.12);
      g.gain.setValueAtTime(0.54, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.18);
    }

    // 2) CAJA DEMBOW OLD-SCHOOL ("tum-pa-tum-pa" pasos 3, 6, 11, 14 + repique de timbal al final de cada 4 compases!)
    const isFill = bar === 3 && (inBar === 13 || inBar === 15);
    if (inBar === 3 || inBar === 6 || inBar === 11 || inBar === 14 || isFill) {
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      const pitch = isFill ? (inBar === 13 ? 310 : 250) : inBar === 6 || inBar === 14 ? 245 : 210;
      body.frequency.setValueAtTime(pitch, now);
      body.frequency.exponentialRampToValueAtTime(102, now + 0.075);
      bg.gain.setValueAtTime(isFill ? 0.24 : 0.34, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      body.connect(bg);
      bg.connect(out);
      body.start(now);
      body.stop(now + 0.095);

      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(isFill ? 2400 : 1950, now);
        bp.Q.value = 1.25;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(isFill ? 0.18 : 0.25, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(out);
        src.start(now);
        src.stop(now + 0.085);
      }
    }

    // 3) HI-HAT / SHAKER RÍTMICO (más brillante en el Coro!)
    if ((isChorus || inBar % 2 === 0) && this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6800, now);
      const isOffbeat = inBar % 4 === 2;
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(isOffbeat ? (isChorus ? 0.095 : 0.065) : 0.032, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + (isOffbeat && isChorus ? 0.055 : 0.028));
      src.connect(hp);
      hp.connect(hg);
      hg.connect(out);
      src.start(now);
      src.stop(now + 0.06);
    }

    // 4) BAJO SINTÉTICO LATINO (Dm -> Bb -> C -> A) pegado al Dembow
    const bassRoots = [73.42, 58.27, 65.41, 55.0]; // D2, Bb1, C2, A1
    if (inBar === 0 || inBar === 3 || inBar === 6 || inBar === 8 || inBar === 11 || inBar === 14) {
      const root = bassRoots[bar];
      const freq = inBar === 11 || inBar === 14 ? root * 1.5 : root;
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(280, now);
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.25, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.22);
    }

    // 5) ACORDES SINTÉTICOS CÁLIDOS (pulso romántico old-school en tiempos 0 y 8)
    if (inBar === 0 || inBar === 8) {
      const chords: number[][] = [
        [293.66, 349.23, 440.0], // Dm
        [233.08, 293.66, 349.23], // Bb
        [261.63, 329.63, 392.0], // C
        [220.0, 277.18, 329.63], // A
      ];
      chords[bar].forEach((cf) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(isChorus ? 1400 : 920, now);
        lp.frequency.exponentialRampToValueAtTime(420, now + 0.45);
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(cf, now);
        g.gain.setValueAtTime(isChorus ? 0.048 : 0.032, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.5);
      });
    }

    // 6) MELODÍA PLUCK / CAMPANA ROMÁNTICA OLD-SCHOOL (variación original en Re menor armónica!)
    const verseRiff: number[][] = [
      // Dm
      [587.33, 0, 0, 659.25, 698.46, 0, 659.25, 0, 587.33, 0, 523.25, 0, 440.0, 0, 523.25, 0],
      // Bb
      [466.16, 0, 0, 523.25, 587.33, 0, 523.25, 0, 466.16, 0, 440.0, 0, 349.23, 0, 440.0, 0],
      // C
      [523.25, 0, 0, 587.33, 659.25, 0, 587.33, 0, 523.25, 0, 440.0, 0, 392.0, 0, 440.0, 0],
      // A
      [440.0, 0, 554.37, 0, 659.25, 0, 587.33, 0, 554.37, 0, 440.0, 0, 554.37, 0, 659.25, 0],
    ];
    const chorusRiff: number[][] = [
      // Dm (más brillante y pegadizo para el coro!)
      [880.0, 0, 783.99, 0, 698.46, 0, 659.25, 0, 587.33, 0, 659.25, 698.46, 0, 659.25, 587.33, 0],
      // Bb
      [698.46, 0, 659.25, 0, 587.33, 0, 523.25, 0, 466.16, 0, 523.25, 587.33, 0, 523.25, 466.16, 0],
      // C
      [783.99, 0, 698.46, 0, 659.25, 0, 587.33, 0, 523.25, 0, 587.33, 659.25, 0, 587.33, 523.25, 0],
      // A
      [659.25, 0, 587.33, 0, 554.37, 0, 659.25, 0, 880.0, 0, 783.99, 0, 698.46, 0, 659.25, 0],
    ];

    const note = (isChorus ? chorusRiff : verseRiff)[bar][inBar];
    if (note > 0) {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(isChorus ? 2600 : 1900, now);
      lp.frequency.exponentialRampToValueAtTime(540, now + 0.16);
      const g = ctx.createGain();
      osc.type = isChorus ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(note, now);
      g.gain.setValueAtTime(isChorus ? 0.17 : 0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.2);

      // Armónico suave de guitarra/campana sintética
      const bell = ctx.createOscillator();
      const bg2 = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(note * 2, now);
      bg2.gain.setValueAtTime(isChorus ? 0.045 : 0.025, now);
      bg2.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      bell.connect(bg2);
      bg2.connect(out);
      bell.start(now);
      bell.stop(now + 0.1);
    }
  }

  /** Sonido cinematográfico de Súper Tiro: golpe de impacto + paso supersónico tipo avión (sin cornetica!) */
  public playSuperShotMusic(_superType?: string): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.bgmDuckUntil = now + 1.45;

    // 1) GOLPE DE IMPACTO PROFUNDO (boom cinético al patear)
    const punch = ctx.createOscillator();
    const punchGain = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(165, now);
    punch.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    punchGain.gain.setValueAtTime(0.46, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    punch.connect(punchGain);
    punchGain.connect(ctx.destination);
    punch.start(now);
    punch.stop(now + 0.3);

    // 2) RUGIDO / PASO DE AVIÓN SUPERSÓNICO (efecto Doppler con ruido filtrado barriendo de agudo a grave!)
    const dur = 1.25;
    const len = Math.floor(ctx.sampleRate * dur);
    const jetBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = jetBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = jetBuf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(2.6, now);
    // Barrido Doppler: sube rápido al acercarse y cae grave al pasar el avión!
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + 0.26);
    bp.frequency.exponentialRampToValueAtTime(190, now + dur);

    const jetGain = ctx.createGain();
    jetGain.gain.setValueAtTime(0.02, now);
    jetGain.gain.linearRampToValueAtTime(0.36, now + 0.24);
    jetGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(bp);
    bp.connect(jetGain);
    jetGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.02);

    // 3) Turbina grave acompañando el paso del viento
    const turbine = ctx.createOscillator();
    const tGain = ctx.createGain();
    turbine.type = 'triangle';
    turbine.frequency.setValueAtTime(140, now + 0.04);
    turbine.frequency.exponentialRampToValueAtTime(220, now + 0.28);
    turbine.frequency.exponentialRampToValueAtTime(62, now + 1.05);
    tGain.gain.setValueAtTime(0.01, now + 0.04);
    tGain.gain.linearRampToValueAtTime(0.16, now + 0.26);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    turbine.connect(tGain);
    tGain.connect(ctx.destination);
    turbine.start(now + 0.04);
    turbine.stop(now + 1.12);
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.12,
    delay = 0
  ): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public blip(): void {
    this.tone(520, 680, 0.06, 'square', 0.08);
  }

  public confirm(): void {
    this.tone(440, 440, 0.06, 'square', 0.09, 0);
    this.tone(660, 880, 0.1, 'square', 0.1, 0.06);
  }

  public pass(): void {
    this.tone(240, 110, 0.08, 'triangle', 0.15);
  }

  public kick(): void {
    this.tone(190, 65, 0.11, 'square', 0.14);
  }

  public jump(): void {
    this.tone(260, 560, 0.12, 'square', 0.08);
  }

  public hurricane(): void {
    this.tone(320, 620, 0.08, 'sawtooth', 0.11, 0);
    this.tone(360, 680, 0.08, 'sawtooth', 0.11, 0.09);
    this.tone(400, 740, 0.09, 'sawtooth', 0.11, 0.18);
  }

  public tackle(): void {
    this.tone(150, 55, 0.12, 'sawtooth', 0.14);
  }

  public wallBounce(): void {
    this.tone(160, 95, 0.07, 'triangle', 0.14);
  }

  public ko(): void {
    this.tone(360, 90, 0.16, 'sawtooth', 0.16, 0);
    this.tone(180, 55, 0.2, 'square', 0.14, 0.09);
  }

  public superShot(): void {
    this.tone(280, 920, 0.16, 'sawtooth', 0.15, 0);
    this.tone(680, 160, 0.22, 'square', 0.14, 0.12);
  }

  /** Sonido ascendente al acumular una carga de Batidora (+1, +2, +3 MAX) */
  public hurricaneChargeUp(level: number): void {
    const base = level >= 3 ? 660 : level === 2 ? 520 : 420;
    this.tone(base, base * 1.35, 0.08, 'square', 0.1, 0);
    this.tone(base * 1.35, base * 1.75, 0.11, 'triangle', 0.11, 0.07);
    if (level >= 3) {
      this.tone(base * 1.75, base * 2.2, 0.16, 'sawtooth', 0.12, 0.14);
    }
  }

  /** Sonido especial distinto por cada nivel de carga de Batidora (+1, +2, +3 MAX) en un Súper Tiro */
  public superShotBoosted(level: number): void {
    if (level <= 1) {
      // Nivel 1 (+1): Descarga eléctrica ascendente dorada
      this.tone(310, 1080, 0.18, 'sawtooth', 0.16, 0);
      this.tone(520, 1320, 0.16, 'square', 0.12, 0.06);
      this.tone(880, 220, 0.22, 'sawtooth', 0.14, 0.16);
    } else if (level === 2) {
      // Nivel 2 (+2): Rugido de plasma + arpegio turbo rápido
      this.tone(180, 75, 0.26, 'sawtooth', 0.18, 0);
      this.tone(440, 660, 0.07, 'square', 0.12, 0.02);
      this.tone(660, 990, 0.07, 'square', 0.13, 0.08);
      this.tone(990, 1480, 0.14, 'sawtooth', 0.15, 0.14);
      this.tone(1180, 260, 0.24, 'triangle', 0.14, 0.22);
    } else {
      // Nivel 3 (+3 MAX — ULTRA OVERDRIVE): Fanfarria épica multi-etapa estilo anime arcade
      this.tone(130, 55, 0.34, 'sawtooth', 0.2, 0);
      this.tone(523.25, 523.25, 0.08, 'square', 0.13, 0.02);
      this.tone(659.25, 659.25, 0.08, 'square', 0.13, 0.09);
      this.tone(783.99, 783.99, 0.08, 'square', 0.14, 0.16);
      this.tone(1046.5, 1568, 0.24, 'sawtooth', 0.17, 0.23);
      this.tone(523.25, 784, 0.26, 'triangle', 0.13, 0.23);
      this.tone(1568, 340, 0.28, 'sawtooth', 0.14, 0.38);
    }
  }

  public whistle(): void {
    this.tone(1320, 1360, 0.14, 'sine', 0.1, 0);
    this.tone(1340, 1280, 0.2, 'sine', 0.1, 0.17);
  }

  public countdownBeep(urgent: boolean): void {
    this.tone(urgent ? 880 : 620, urgent ? 920 : 620, 0.08, 'square', urgent ? 0.11 : 0.07);
  }

  /** Sonido de relámpago + trueno retumbante para el escenario de Tormenta Eléctrica */
  public thunder(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Chispa / descarga eléctrica aguda inicial
    this.tone(1450, 120, 0.16, 'sawtooth', 0.14, 0);
    this.tone(920, 80, 0.2, 'square', 0.1, 0.05);

    // 2. Trueno real con ruido blanco filtrado que retumba y se apaga
    const dur = 0.95;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.02);
  }

  public goal(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.3, 0.45, 0.58];
    const durs = [0.09, 0.09, 0.09, 0.13, 0.11, 0.28];
    notes.forEach((n, i) => {
      this.tone(n, n, durs[i], 'square', 0.11, times[i]);
    });
  }

  /** Fanfarria corta de victoria al terminar un partido */
  public victory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const times = [0, 0.11, 0.22, 0.34];
    const durs = [0.1, 0.1, 0.11, 0.32];
    notes.forEach((n, i) => {
      this.tone(n, n, durs[i], 'square', 0.11, times[i]);
    });
  }

  /** Gran fanfarria de Campeón de la Copa (ceremonia de trofeo) */
  public cupChampion(): void {
    const melody = [
      { f: 523.25, t: 0.0, d: 0.12 },
      { f: 659.25, t: 0.13, d: 0.12 },
      { f: 783.99, t: 0.26, d: 0.12 },
      { f: 1046.5, t: 0.4, d: 0.24 },
      { f: 783.99, t: 0.68, d: 0.12 },
      { f: 1046.5, t: 0.82, d: 0.14 },
      { f: 1318.5, t: 0.98, d: 0.2 },
      { f: 1567.98, t: 1.22, d: 0.55 },
    ];
    melody.forEach((n) => {
      this.tone(n.f, n.f, n.d, 'square', 0.12, n.t);
      this.tone(n.f * 0.5, n.f * 0.5, n.d, 'triangle', 0.09, n.t);
    });
  }
}

export const audio = new RetroAudio();
