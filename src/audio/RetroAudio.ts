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
  private beesNodes: { sources: AudioScheduledSourceNode[]; gain: GainNode } | null = null;
  private stompTimer: number | null = null;
  private quakeNodes: { sources: AudioScheduledSourceNode[]; gain: GainNode; crackTimer: number } | null = null;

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
    this.stopBeesSwarm();
    this.stopStompLoop();
    this.stopQuakeLoop();
  }

  /** Inicia estruendo tectónico continuo de tierra abriéndose y rocas quebrándose hasta que termine el Tiro Terremoto */
  public startQuakeLoop(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    this.stopQuakeLoop();
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.02, now);
    master.gain.linearRampToValueAtTime(0.56, now + 0.18);
    master.connect(ctx.destination);

    // 1) Estruendo tectónico profundo continuo (tierra rasgándose!)
    const len = Math.floor(ctx.sampleRate * 2.0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const rumble = ctx.createBufferSource();
    rumble.buffer = buf;
    rumble.loop = true;

    const dist = ctx.createWaveShaper();
    dist.curve = this.makeDistortionCurve(55);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(165, now);

    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = 6.5;
    lfoG.gain.value = 55;
    lfo.connect(lfoG);
    lfoG.connect(lp.frequency);

    rumble.connect(dist);
    dist.connect(lp);
    lp.connect(master);

    // Sub-vibración sísmica (44 Hz)
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(44, now);
    subG.gain.value = 0.42;
    sub.connect(subG);
    subG.connect(master);

    rumble.start(now);
    lfo.start(now);
    sub.start(now);

    // 2) Grietas y rocas quebrándose continuamente mientras se abre la fisura hacia el arco!
    const crackTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const c = this.ctx;
      const t = c.currentTime;
      if (this.noiseBuf) {
        const src = c.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(420 + Math.random() * 900, t);
        bp.Q.value = 1.6;
        const cg = c.createGain();
        cg.gain.setValueAtTime(0.32 + Math.random() * 0.16, t);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        src.connect(bp);
        bp.connect(cg);
        cg.connect(c.destination);
        src.start(t);
        src.stop(t + 0.12);
      }
      this.tone(115 + Math.random() * 45, 38, 0.11, 'triangle', 0.22, 0);
    }, 155);

    this.quakeNodes = { sources: [rumble, lfo, sub], gain: master, crackTimer };
  }

  public stopQuakeLoop(): void {
    if (!this.quakeNodes) return;
    const { sources, gain, crackTimer } = this.quakeNodes;
    this.quakeNodes = null;
    window.clearInterval(crackTimer);
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      sources.forEach((s) => {
        try {
          s.stop(now + 0.2);
        } catch {
          // ignore
        }
      });
    } catch {
      // ignore
    }
  }

  /** Inicia pisadas rítmicas continuas de Rinoceronte o T-Rex (más graves y fuertes!) hasta que termine el tiro */
  public startStompLoop(kind: 'rhino' | 'trex'): void {
    const ctx = this.ensure();
    if (!ctx) return;
    this.stopStompLoop();

    const isTrex = kind === 'trex';
    const intervalMs = isTrex ? 265 : 205;
    let stepIdx = 0;

    const triggerStomp = () => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const c = this.ctx;
      const t = c.currentTime;
      const accent = stepIdx % 2 === 0 ? 1.0 : 0.86;
      stepIdx++;

      // 1) Golpe sub-sísmico en la tierra (T-Rex más profundo y fuerte por ser gigante!)
      const sub = c.createOscillator();
      const sg = c.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(isTrex ? 96 : 118, t);
      sub.frequency.exponentialRampToValueAtTime(isTrex ? 20 : 30, t + (isTrex ? 0.22 : 0.16));
      sg.gain.setValueAtTime((isTrex ? 0.64 : 0.44) * accent, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + (isTrex ? 0.25 : 0.18));
      sub.connect(sg);
      sg.connect(c.destination);
      sub.start(t);
      sub.stop(t + 0.27);

      // 2) Crujido de tierra / impacto de pisada
      if (this.noiseBuf) {
        const src = c.createBufferSource();
        src.buffer = this.noiseBuf;
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(isTrex ? 240 : 360, t);
        const ng = c.createGain();
        ng.gain.setValueAtTime((isTrex ? 0.42 : 0.26) * accent, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + (isTrex ? 0.2 : 0.14));
        src.connect(lp);
        lp.connect(ng);
        ng.connect(c.destination);
        src.start(t);
        src.stop(t + 0.22);
      }
    };

    triggerStomp();
    this.stompTimer = window.setInterval(triggerStomp, intervalMs);
  }

  public stopStompLoop(): void {
    if (this.stompTimer !== null) {
      window.clearInterval(this.stompTimer);
      this.stompTimer = null;
    }
  }

  /** Inicia el zumbido orgánico realista de un panal/enjambre de abejas hasta que termine el tiro! */
  public startBeesSwarm(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    this.stopBeesSwarm();
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.01, now);
    // Crece orgánicamente mientras salen las abejas del panal y vuelan en nube!
    master.gain.linearRampToValueAtTime(0.42, now + 0.45);

    // Filtro formante de alas de insecto (elimina el sonido "sintetizador" y deja el zumbido áspero y aéreo de abejas reales)
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 320;

    const bp1 = ctx.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.value = 1180;
    bp1.Q.value = 1.3;

    const shelf = ctx.createBiquadFilter();
    shelf.type = 'peaking';
    shelf.frequency.value = 2650;
    shelf.gain.value = 7;

    hp.connect(bp1);
    bp1.connect(shelf);
    shelf.connect(master);
    master.connect(ctx.destination);

    const sources: AudioScheduledSourceNode[] = [];

    // CAPA 1: 7 abejas individuales con aleteo rápido (185..255 Hz) + vaivén errático tipo vuelo alrededor del oído
    const beeSpecs = [
      { f: 188, wob: 2.3, dep: 22, flt: 29 },
      { f: 201, wob: 3.1, dep: 28, flt: 34 },
      { f: 213, wob: 1.9, dep: 18, flt: 26 },
      { f: 224, wob: 3.7, dep: 32, flt: 38 },
      { f: 236, wob: 2.7, dep: 24, flt: 31 },
      { f: 248, wob: 4.1, dep: 30, flt: 41 },
      { f: 196, wob: 5.2, dep: 36, flt: 36 },
    ];

    beeSpecs.forEach((b) => {
      const osc = ctx.createOscillator();
      const wob = ctx.createOscillator();
      const wobG = ctx.createGain();
      const flt = ctx.createOscillator();
      const fltG = ctx.createGain();
      const vGain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(b.f, now);

      // Movimiento irregular de la abeja acercándose y alejándose (Doppler de vuelo!)
      wob.type = 'sine';
      wob.frequency.setValueAtTime(b.wob, now);
      wobG.gain.setValueAtTime(b.dep, now);
      wob.connect(wobG);
      wobG.connect(osc.frequency);

      // Vibración rápida de aleteo en amplitud
      flt.type = 'triangle';
      flt.frequency.setValueAtTime(b.flt, now);
      fltG.gain.setValueAtTime(0.055, now);
      flt.connect(fltG);
      fltG.connect(vGain.gain);

      vGain.gain.setValueAtTime(0.11, now);
      osc.connect(vGain);
      vGain.connect(hp);

      osc.start(now);
      wob.start(now);
      flt.start(now);
      sources.push(osc, wob, flt);
    });

    // CAPA 2: Ruido aéreo de alas batiendo a 215 Hz (el secreto de cine para que suene a insectos reales y no a órgano!)
    const noiseLen = Math.floor(ctx.sampleRate * 2.0);
    const nBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const nCh = nBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      // Modulación directa de ráfagas de aire de alas (~215 Hz + ligera variación caótica)
      const tSec = i / ctx.sampleRate;
      const wingEnv = 0.5 + 0.5 * Math.sin(2 * Math.PI * (215 + Math.sin(tSec * 9) * 18) * tSec);
      nCh[i] = (Math.random() * 2 - 1) * wingEnv;
    }
    const wingNoise = ctx.createBufferSource();
    wingNoise.buffer = nBuf;
    wingNoise.loop = true;

    const wingBp = ctx.createBiquadFilter();
    wingBp.type = 'bandpass';
    wingBp.frequency.value = 1750;
    wingBp.Q.value = 1.1;

    const wingG = ctx.createGain();
    wingG.gain.setValueAtTime(0.34, now);

    wingNoise.connect(wingBp);
    wingBp.connect(wingG);
    wingG.connect(master);
    wingNoise.start(now);
    sources.push(wingNoise);

    this.beesNodes = { sources, gain: master };
  }

  /** Detiene suavemente el zumbido de abejas cuando el tiro termina */
  public stopBeesSwarm(): void {
    if (!this.beesNodes) return;
    const { sources, gain } = this.beesNodes;
    this.beesNodes = null;
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      sources.forEach((s) => {
        try {
          s.stop(now + 0.18);
        } catch {
          // ignore already stopped
        }
      });
    } catch {
      // ignore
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

  /** ¡BUUUUUMMM!!! Estallido cinematográfico masivo cuando detona el Tiro Bomba TNT */
  public bombExplosion(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.bgmDuckUntil = now + 1.5;

    // 1) Sub-bajo sísmico de explosión (120 Hz -> 20 Hz)
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.65);
    subG.gain.setValueAtTime(0.68, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    sub.connect(subG);
    subG.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 1.0);

    // 2) Onda explosiva distorsionada + retumbe largo (1.6s)
    const dur = 1.65;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const dist = ctx.createWaveShaper();
    dist.curve = this.makeDistortionCurve(65);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, now);
    lp.frequency.exponentialRampToValueAtTime(380, now + 0.35);
    lp.frequency.exponentialRampToValueAtTime(65, now + dur);

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.62, now);
    ng.gain.exponentialRampToValueAtTime(0.28, now + 0.32);
    ng.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(dist);
    dist.connect(lp);
    lp.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.02);
  }

  /** Curva de saturación/distorsión orgánica para rugidos, explosiones y chillidos cinematográficos */
  private makeDistortionCurve(amount = 40): Float32Array<ArrayBuffer> {
    const samples = 256;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  /** Sonido temático cinematográfico de cada Súper Tiro (síntesis multicapa con distorsión y formantes!) */
  public playSuperShotMusic(superType?: string): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.bgmDuckUntil = now + 1.55;

    const makeNoise = (dur: number): AudioBufferSourceNode => {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      return src;
    };

    // 0) GOLPE CINÉTICO DE PODER BASE
    const punch = ctx.createOscillator();
    const punchGain = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(165, now);
    punch.frequency.exponentialRampToValueAtTime(34, now + 0.22);
    punchGain.gain.setValueAtTime(0.42, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    punch.connect(punchGain);
    punchGain.connect(ctx.destination);
    punch.start(now);
    punch.stop(now + 0.28);

    // 1) T-REX -> ¡RUGIDO DE CAZA ATERRADOR + CHILLIDO JURÁSICO + PISADAS GIGANTES CONTINUAS!
    if (superType === 'trex') {
      this.startStompLoop('trex');
      const dist = ctx.createWaveShaper();
      dist.curve = this.makeDistortionCurve(85);

      // Gruñido inicial de acecho/caza (0.0s..0.22s) -> ¡estalla en chillido depredador aterrador!
      const hunt = ctx.createOscillator();
      const shriek = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const vibG = ctx.createGain();

      hunt.type = 'sawtooth';
      hunt.frequency.setValueAtTime(140, now);
      hunt.frequency.exponentialRampToValueAtTime(240, now + 0.18);
      hunt.frequency.exponentialRampToValueAtTime(72, now + 1.35);

      shriek.type = 'sawtooth';
      shriek.frequency.setValueAtTime(480, now + 0.12);
      shriek.frequency.exponentialRampToValueAtTime(1480, now + 0.26); // ¡Chillido de caza desgarrador!
      shriek.frequency.exponentialRampToValueAtTime(980, now + 0.72);
      shriek.frequency.exponentialRampToValueAtTime(320, now + 1.35);

      vib.frequency.setValueAtTime(38, now);
      vibG.gain.setValueAtTime(145, now);
      vib.connect(vibG);
      vibG.connect(shriek.frequency);

      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(1350, now + 0.12);
      formant.frequency.exponentialRampToValueAtTime(520, now + 1.32);
      formant.Q.value = 2.6;

      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.02, now + 0.12);
      sg.gain.linearRampToValueAtTime(0.42, now + 0.24);
      sg.gain.setValueAtTime(0.36, now + 0.75);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 1.42);

      shriek.connect(dist);
      dist.connect(formant);
      formant.connect(sg);
      sg.connect(ctx.destination);
      shriek.start(now + 0.12);
      vib.start(now + 0.12);
      shriek.stop(now + 1.44);
      vib.stop(now + 1.44);

      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.36, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 1.38);
      const hlp = ctx.createBiquadFilter();
      hlp.type = 'lowpass';
      hlp.frequency.value = 460;
      hunt.connect(hlp);
      hlp.connect(hg);
      hg.connect(ctx.destination);
      hunt.start(now);
      hunt.stop(now + 1.4);

      // Aliento salvaje de depredador
      const breath = makeNoise(1.3);
      const bbp = ctx.createBiquadFilter();
      bbp.type = 'bandpass';
      bbp.frequency.setValueAtTime(1100, now + 0.12);
      bbp.frequency.exponentialRampToValueAtTime(340, now + 1.3);
      bbp.Q.value = 1.4;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.02, now + 0.12);
      bg.gain.linearRampToValueAtTime(0.32, now + 0.24);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
      breath.connect(bbp);
      bbp.connect(bg);
      bg.connect(ctx.destination);
      breath.start(now + 0.12);
      breath.stop(now + 1.38);
      return;
    }

    // 2) TIBURÓN / PULPO -> Olas gigantes rompiendo contra las rocas + espuma marina + mordida/tentáculo!
    if (superType === 'shark' || superType === 'octopus') {
      const wave = makeNoise(1.45);
      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.Q.value = 0.95;
      lp.frequency.setValueAtTime(190, now);
      lp.frequency.exponentialRampToValueAtTime(1350, now + 0.34); // golpe de la ola en las rocas!
      lp.frequency.exponentialRampToValueAtTime(160, now + 1.4);
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.04, now);
      wg.gain.linearRampToValueAtTime(0.48, now + 0.3);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 1.44);
      wave.connect(lp);
      lp.connect(wg);
      wg.connect(ctx.destination);
      wave.start(now);
      wave.stop(now + 1.46);

      // Espuma fina y rocío del mar
      const spray = makeNoise(1.1);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3400;
      const spg = ctx.createGain();
      spg.gain.setValueAtTime(0.01, now + 0.18);
      spg.gain.linearRampToValueAtTime(0.18, now + 0.34);
      spg.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      spray.connect(hp);
      hp.connect(spg);
      spg.connect(ctx.destination);
      spray.start(now + 0.15);
      spray.stop(now + 1.2);

      // Mordida rápida de tiburón o burbujas de pulpo
      if (superType === 'shark') {
        this.tone(420, 95, 0.08, 'sawtooth', 0.24, 0.26);
        this.tone(360, 80, 0.09, 'sawtooth', 0.22, 0.48);
      } else {
        [0.14, 0.24, 0.35, 0.47, 0.62].forEach((d, idx) => {
          const f = 340 + idx * 135;
          this.tone(f, f * 1.75, 0.08, 'sine', 0.13, d);
        });
      }
      return;
    }

    // 3) AVE FÉNIX -> Grito majestuoso de águila/halcón en llamas + batir de alas de fuego!
    if (superType === 'phoenix') {
      const bird = ctx.createOscillator();
      const bird2 = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const vibG = ctx.createGain();
      bird.type = 'sawtooth';
      bird2.type = 'triangle';
      bird.frequency.setValueAtTime(3250, now + 0.04);
      bird.frequency.exponentialRampToValueAtTime(2450, now + 0.32);
      bird.frequency.exponentialRampToValueAtTime(1280, now + 1.05);
      bird2.frequency.setValueAtTime(1625, now + 0.04);
      bird2.frequency.exponentialRampToValueAtTime(640, now + 1.05);

      vib.frequency.setValueAtTime(38, now);
      vibG.gain.setValueAtTime(185, now);
      vib.connect(vibG);
      vibG.connect(bird.frequency);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, now);
      bp.Q.value = 3.5;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.01, now + 0.04);
      bg.gain.linearRampToValueAtTime(0.32, now + 0.12);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 1.1);

      bird.connect(bp);
      bird2.connect(bp);
      bp.connect(bg);
      bg.connect(ctx.destination);
      bird.start(now + 0.04);
      bird2.start(now + 0.04);
      vib.start(now + 0.04);
      bird.stop(now + 1.12);
      bird2.stop(now + 1.12);
      vib.stop(now + 1.12);

      // 2 aletazos de fuego
      [0.05, 0.42].forEach((d) => {
        const w = makeNoise(0.42);
        const wlp = ctx.createBiquadFilter();
        wlp.type = 'bandpass';
        wlp.frequency.setValueAtTime(700, now + d);
        wlp.frequency.exponentialRampToValueAtTime(240, now + d + 0.38);
        const wg = ctx.createGain();
        wg.gain.setValueAtTime(0.28, now + d);
        wg.gain.exponentialRampToValueAtTime(0.001, now + d + 0.4);
        w.connect(wlp);
        wlp.connect(wg);
        wg.connect(ctx.destination);
        w.start(now + d);
        w.stop(now + d + 0.42);
      });
      return;
    }

    // 4) DRAGÓN -> Rugido dracónico profundo distorsionado + lanzallamas rugiendo!
    if (superType === 'dragon') {
      const dist = ctx.createWaveShaper();
      dist.curve = this.makeDistortionCurve(60);
      const roar = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      roar.type = 'sawtooth';
      roar.frequency.setValueAtTime(210, now + 0.03);
      roar.frequency.exponentialRampToValueAtTime(62, now + 1.15);
      lfo.frequency.setValueAtTime(28, now);
      lfoG.gain.setValueAtTime(38, now);
      lfo.connect(lfoG);
      lfoG.connect(roar.frequency);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(620, now);
      bp.frequency.exponentialRampToValueAtTime(280, now + 1.1);
      bp.Q.value = 1.9;
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.36, now + 0.03);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      roar.connect(dist);
      dist.connect(bp);
      bp.connect(rg);
      rg.connect(ctx.destination);
      roar.start(now + 0.03);
      lfo.start(now + 0.03);
      roar.stop(now + 1.22);
      lfo.stop(now + 1.22);

      // Aliento lanzallamas
      const flame = makeNoise(1.2);
      const flp = ctx.createBiquadFilter();
      flp.type = 'bandpass';
      flp.frequency.setValueAtTime(1500, now + 0.08);
      flp.frequency.exponentialRampToValueAtTime(380, now + 1.18);
      const fg = ctx.createGain();
      fg.gain.setValueAtTime(0.02, now + 0.08);
      fg.gain.linearRampToValueAtTime(0.34, now + 0.22);
      fg.gain.exponentialRampToValueAtTime(0.001, now + 1.22);
      flame.connect(flp);
      flp.connect(fg);
      fg.connect(ctx.destination);
      flame.start(now + 0.08);
      flame.stop(now + 1.25);
      return;
    }

    // 5) RINOCERONTE -> Bufido de embestida + pisadas pesadas continuas hasta el gol o detención!
    if (superType === 'rhino') {
      this.startStompLoop('rhino');
      const snort = makeNoise(0.55);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(520, now + 0.08);
      bp.Q.value = 3.0;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.34, now + 0.08);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      snort.connect(bp);
      bp.connect(sg);
      sg.connect(ctx.destination);
      snort.start(now + 0.08);
      snort.stop(now + 0.65);
      return;
    }

    // 6) ENJAMBRE DE ABEJAS -> Zumbido realista continuo hasta que el tiro termina!
    if (superType === 'bees') {
      this.startBeesSwarm();
      return;
    }

    // 7) CONGELADOR -> Crujido de hielo + cascada cristalina + viento ártico!
    if (superType === 'freeze') {
      [1567, 2093, 2637, 3135, 3520, 4186].forEach((f, idx) => {
        this.tone(f, f * 1.03, 0.22, 'sine', 0.11, idx * 0.05);
      });
      const wind = makeNoise(1.15);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(3400, now);
      hp.frequency.exponentialRampToValueAtTime(1400, now + 1.1);
      hp.Q.value = 1.8;
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.24, now);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 1.12);
      wind.connect(hp);
      hp.connect(wg);
      wg.connect(ctx.destination);
      wind.start(now);
      wind.stop(now + 1.15);
      return;
    }

    // 8) TORNADO -> Ciclón aullando con doble remolino!
    if (superType === 'tornado') {
      const wind = makeNoise(1.35);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 5.0;
      bp.frequency.setValueAtTime(280, now);
      bp.frequency.exponentialRampToValueAtTime(1550, now + 0.42);
      bp.frequency.exponentialRampToValueAtTime(380, now + 0.84);
      bp.frequency.exponentialRampToValueAtTime(1350, now + 1.25);
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.04, now);
      wg.gain.linearRampToValueAtTime(0.42, now + 0.22);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 1.32);
      wind.connect(bp);
      bp.connect(wg);
      wg.connect(ctx.destination);
      wind.start(now);
      wind.stop(now + 1.35);
      return;
    }

    // 9) OVNI / PORTAL -> Platillo volador / salto dimensional cuántico!
    if (superType === 'ufo' || superType === 'portal') {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(superType === 'portal' ? 280 : 720, now);
      osc.frequency.exponentialRampToValueAtTime(superType === 'portal' ? 1680 : 390, now + 1.15);
      lfo.frequency.setValueAtTime(superType === 'portal' ? 20 : 10, now);
      lfoG.gain.setValueAtTime(175, now);
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 1.22);
      lfo.stop(now + 1.22);
      if (superType === 'portal') {
        this.tone(1800, 320, 0.16, 'triangle', 0.2, 0.35);
      }
      return;
    }

    // 10) CUBO DE RUBIK -> Clics mecánicos rápidos de cubo de plástico girando!
    if (superType === 'rubik') {
      [0.04, 0.1, 0.17, 0.24, 0.32, 0.4, 0.49, 0.58].forEach((d, i) => {
        this.tone(1050 + (i % 3) * 280, 380, 0.038, 'square', 0.15, d);
      });
      this.tone(880, 1320, 0.22, 'triangle', 0.14, 0.64);
      return;
    }

    // 11) CERVEZA -> ¡POP! de destape + espuma efervescente + brindis de vidrio!
    if (superType === 'beer') {
      this.tone(220, 960, 0.065, 'sine', 0.38, 0.04); // ¡POP!
      const fizz = makeNoise(1.05);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(4400, now + 0.08);
      const fg = ctx.createGain();
      fg.gain.setValueAtTime(0.3, now + 0.08);
      fg.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      fizz.connect(hp);
      hp.connect(fg);
      fg.connect(ctx.destination);
      fizz.start(now + 0.08);
      fizz.stop(now + 1.12);
      this.tone(2450, 2420, 0.18, 'sine', 0.1, 0.22); // brindis!
      return;
    }

    // 12) CORAZÓN / UNICORNIO / DISCO -> Arpa cristalina / funk disco brillante!
    if (superType === 'heart' || superType === 'unicorn' || superType === 'disco') {
      const notes =
        superType === 'disco'
          ? [220, 330, 440, 554, 659, 880]
          : [587, 740, 880, 1174, 1480, 1760, 2217];
      notes.forEach((f, idx) => {
        this.tone(f, f * 1.015, 0.2, superType === 'disco' ? 'triangle' : 'sine', 0.13, idx * 0.06);
      });
      return;
    }

    // 13) BOMBA -> Mecha chispeando al salir (el ¡BUUUUUMMM! suena exactamente al estallar con audio.bombExplosion()!)
    if (superType === 'bomb') {
      const fuse = makeNoise(1.25);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(3800, now);
      hp.Q.value = 1.6;
      const fg = ctx.createGain();
      fg.gain.setValueAtTime(0.24, now);
      fg.gain.exponentialRampToValueAtTime(0.08, now + 1.2);
      fuse.connect(hp);
      hp.connect(fg);
      fg.connect(ctx.destination);
      fuse.start(now);
      fuse.stop(now + 1.26);
      return;
    }

    // 13B) APLANADORA -> Rodado pesado metálico + pinos de bolos chocando!
    if (superType === 'bowling') {
      const boom = makeNoise(1.2);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(820, now);
      lp.frequency.exponentialRampToValueAtTime(75, now + 1.12);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.52, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 1.18);
      boom.connect(lp);
      lp.connect(bg);
      bg.connect(ctx.destination);
      boom.start(now);
      boom.stop(now + 1.2);
      // Pinos de bolos chocando
      [0.14, 0.21, 0.29, 0.38].forEach((d, i) => {
        this.tone(1350 - i * 160, 520, 0.06, 'triangle', 0.16, d);
      });
      return;
    }

    // 14) CACTUS -> Latigazo seco + 5 espinas silbando!
    if (superType === 'cactus') {
      const whip = makeNoise(0.14);
      const whp = ctx.createBiquadFilter();
      whp.type = 'bandpass';
      whp.frequency.setValueAtTime(2800, now);
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.35, now);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      whip.connect(whp);
      whp.connect(wg);
      wg.connect(ctx.destination);
      whip.start(now);
      whip.stop(now + 0.14);
      [0.08, 0.16, 0.24, 0.33, 0.42].forEach((d) => {
        this.tone(2100, 440, 0.08, 'triangle', 0.15, d);
      });
      return;
    }

    // 14B) COHETE -> Fase 1: Despegue de cohete rugiendo -> Fase 2: ¡RUPTURA DE LA BARRERA DEL SONIDO + paso supersónico!
    if (superType === 'rocket') {
      this.bgmDuckUntil = now + 1.85;

      // FASE 1 (0.0s..0.60s): Encendido y despegue de cohete espacial (turbinas + estruendo grave creciente)
      const liftoff = makeNoise(0.66);
      const liftDist = ctx.createWaveShaper();
      liftDist.curve = this.makeDistortionCurve(35);
      const liftLp = ctx.createBiquadFilter();
      liftLp.type = 'lowpass';
      liftLp.frequency.setValueAtTime(190, now);
      liftLp.frequency.exponentialRampToValueAtTime(1150, now + 0.52);
      const liftG = ctx.createGain();
      liftG.gain.setValueAtTime(0.05, now);
      liftG.gain.linearRampToValueAtTime(0.46, now + 0.48);
      liftG.gain.exponentialRampToValueAtTime(0.06, now + 0.64);
      liftoff.connect(liftDist);
      liftDist.connect(liftLp);
      liftLp.connect(liftG);
      liftG.connect(ctx.destination);
      liftoff.start(now);
      liftoff.stop(now + 0.66);

      // Vibración grave del propulsor al despegar
      const thrust = ctx.createOscillator();
      const thrustG = ctx.createGain();
      thrust.type = 'sawtooth';
      thrust.frequency.setValueAtTime(52, now);
      thrust.frequency.exponentialRampToValueAtTime(118, now + 0.54);
      const tlp = ctx.createBiquadFilter();
      tlp.type = 'lowpass';
      tlp.frequency.value = 220;
      thrustG.gain.setValueAtTime(0.28, now);
      thrustG.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      thrust.connect(tlp);
      tlp.connect(thrustG);
      thrustG.connect(ctx.destination);
      thrust.start(now);
      thrust.stop(now + 0.6);

      // FASE 2 (0.56s): ¡RUPTURA DE LA BARRERA DEL SONIDO (doble estallido supersónico "CRACK-BOOM!")!
      const boomT = now + 0.56;
      [0, 0.055].forEach((offset, idx) => {
        const sb = ctx.createOscillator();
        const sbG = ctx.createGain();
        sb.type = 'sine';
        sb.frequency.setValueAtTime(idx === 0 ? 185 : 135, boomT + offset);
        sb.frequency.exponentialRampToValueAtTime(22, boomT + offset + 0.34);
        sbG.gain.setValueAtTime(idx === 0 ? 0.62 : 0.48, boomT + offset);
        sbG.gain.exponentialRampToValueAtTime(0.001, boomT + offset + 0.42);
        sb.connect(sbG);
        sbG.connect(ctx.destination);
        sb.start(boomT + offset);
        sb.stop(boomT + offset + 0.45);
      });

      // Estela de desplazamiento supersónico (avión rompiendo el aire tras el boom!)
      const passDur = 1.18;
      const jet = makeNoise(passDur);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 2.2;
      bp.frequency.setValueAtTime(3400, boomT);
      bp.frequency.exponentialRampToValueAtTime(190, boomT + passDur);
      const jg = ctx.createGain();
      jg.gain.setValueAtTime(0.5, boomT);
      jg.gain.exponentialRampToValueAtTime(0.001, boomT + passDur);
      jet.connect(bp);
      bp.connect(jg);
      jg.connect(ctx.destination);
      jet.start(boomT);
      jet.stop(boomT + passDur + 0.02);
      return;
    }

    // 14C) RELÁMPAGO -> Cortes eléctricos / chispazos de alto voltaje + rayo + trueno retumbando!
    if (superType === 'lightning') {
      this.bgmDuckUntil = now + 1.8;

      // 1) Cortes eléctricos / arcos de alto voltaje ("BZZT-KZZT-BZZT!")
      [0.0, 0.09, 0.19, 0.31, 0.44].forEach((d, idx) => {
        const arc = makeNoise(0.075);
        const dist = ctx.createWaveShaper();
        dist.curve = this.makeDistortionCurve(85);
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(2800 + (idx % 2) * 1400, now + d);
        hp.Q.value = 1.8;
        const ag = ctx.createGain();
        ag.gain.setValueAtTime(0.42, now + d);
        ag.gain.exponentialRampToValueAtTime(0.001, now + d + 0.07);
        arc.connect(dist);
        dist.connect(hp);
        hp.connect(ag);
        ag.connect(ctx.destination);
        arc.start(now + d);
        arc.stop(now + d + 0.078);

        // Zumbido de cortocircuito eléctrico (120Hz + chispa aguda)
        this.tone(120, 95, 0.065, 'sawtooth', 0.22, d);
        this.tone(3600 - idx * 350, 750, 0.055, 'square', 0.14, d);
      });

      // 2) ¡TRUENO MASIVO RETUMBANDO EN EL CIELO (1.75s)!
      const thunderDur = 1.75;
      const thunder = makeNoise(thunderDur);
      const tDist = ctx.createWaveShaper();
      tDist.curve = this.makeDistortionCurve(45);
      const tLp = ctx.createBiquadFilter();
      tLp.type = 'lowpass';
      tLp.frequency.setValueAtTime(1600, now + 0.08);
      tLp.frequency.exponentialRampToValueAtTime(280, now + 0.45);
      tLp.frequency.exponentialRampToValueAtTime(75, now + thunderDur);

      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.01, now + 0.08);
      tg.gain.linearRampToValueAtTime(0.58, now + 0.14); // chasquido fuerte del rayo
      tg.gain.exponentialRampToValueAtTime(0.24, now + 0.55);
      tg.gain.linearRampToValueAtTime(0.34, now + 0.78); // segundo retumbe de trueno
      tg.gain.exponentialRampToValueAtTime(0.001, now + thunderDur);

      thunder.connect(tDist);
      tDist.connect(tLp);
      tLp.connect(tg);
      tg.connect(ctx.destination);
      thunder.start(now + 0.08);
      thunder.stop(now + thunderDur + 0.02);
      return;
    }

    // 14D) TERREMOTO -> Tierra abriéndose y rocas quebrándose continuamente hasta llegar a portería!
    if (superType === 'quake') {
      this.startQuakeLoop();
      return;
    }

    // 14E) ONDA KAME -> Carga energética ascendente -> ¡ESTALLIDO DE RAYO DE PLASMA CONTINUO!
    if (superType === 'kame') {
      this.bgmDuckUntil = now + 1.85;
      const chg = ctx.createOscillator();
      const chgG = ctx.createGain();
      chg.type = 'sine';
      chg.frequency.setValueAtTime(220, now);
      chg.frequency.exponentialRampToValueAtTime(1480, now + 0.26);
      chgG.gain.setValueAtTime(0.18, now);
      chgG.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      chg.connect(chgG);
      chgG.connect(ctx.destination);
      chg.start(now);
      chg.stop(now + 0.32);

      const beam = makeNoise(1.45);
      const dist = ctx.createWaveShaper();
      dist.curve = this.makeDistortionCurve(50);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1850, now + 0.14);
      bp.frequency.exponentialRampToValueAtTime(420, now + 1.55);
      bp.Q.value = 1.6;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.01, now + 0.12);
      bg.gain.linearRampToValueAtTime(0.5, now + 0.24);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 1.58);
      beam.connect(dist);
      dist.connect(bp);
      bp.connect(bg);
      bg.connect(ctx.destination);
      beam.start(now + 0.12);
      beam.stop(now + 1.6);

      // Resonancia láser grave acompañando el haz
      this.tone(420, 140, 1.35, 'sawtooth', 0.16, 0.18);
      return;
    }

    // 14F) DISCO ELÉCTRICO -> Sierra de energía girando a alta velocidad + chispazos eléctricos!
    if (superType === 'destructodisc') {
      this.bgmDuckUntil = now + 1.55;
      const saw = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const sg = ctx.createGain();
      saw.type = 'sawtooth';
      saw.frequency.setValueAtTime(1450, now);
      saw.frequency.exponentialRampToValueAtTime(820, now + 1.25);
      lfo.frequency.setValueAtTime(36, now);
      lfoG.gain.setValueAtTime(190, now);
      lfo.connect(lfoG);
      lfoG.connect(saw.frequency);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2100;
      bp.Q.value = 2.5;
      sg.gain.setValueAtTime(0.26, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      saw.connect(bp);
      bp.connect(sg);
      sg.connect(ctx.destination);
      saw.start(now);
      lfo.start(now);
      saw.stop(now + 1.32);
      lfo.stop(now + 1.32);

      [0.05, 0.22, 0.42, 0.65].forEach((d) => {
        this.tone(3200, 900, 0.06, 'square', 0.12, d);
      });
      return;
    }

    // 14G) RAYO ESPIRAL -> Taladro láser perforador girando + descarga eléctrica!
    if (superType === 'spiralbeam') {
      this.bgmDuckUntil = now + 1.65;
      const drill = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modG = ctx.createGain();
      const dg = ctx.createGain();
      drill.type = 'sawtooth';
      drill.frequency.setValueAtTime(980, now);
      drill.frequency.exponentialRampToValueAtTime(2200, now + 0.28);
      drill.frequency.exponentialRampToValueAtTime(540, now + 1.35);
      mod.frequency.setValueAtTime(52, now);
      modG.gain.setValueAtTime(260, now);
      mod.connect(modG);
      modG.connect(drill.frequency);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1650;
      bp.Q.value = 2.2;
      dg.gain.setValueAtTime(0.32, now);
      dg.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
      drill.connect(bp);
      bp.connect(dg);
      dg.connect(ctx.destination);
      drill.start(now);
      mod.start(now);
      drill.stop(now + 1.42);
      mod.stop(now + 1.42);

      const whoosh = makeNoise(1.1);
      const wbp = ctx.createBiquadFilter();
      wbp.type = 'bandpass';
      wbp.frequency.setValueAtTime(2400, now + 0.05);
      wbp.frequency.exponentialRampToValueAtTime(320, now + 1.1);
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.3, now + 0.05);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 1.12);
      whoosh.connect(wbp);
      wbp.connect(wg);
      wg.connect(ctx.destination);
      whoosh.start(now + 0.05);
      whoosh.stop(now + 1.15);
      return;
    }

    // 15) FUEGO / METEORITO / CLÁSICO -> Paso supersónico de avión / cometa en llamas!
    const dur = 1.25;
    const jet = makeNoise(dur);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(2.4, now);
    bp.frequency.setValueAtTime(superType === 'fire' ? 300 : 440, now);
    bp.frequency.exponentialRampToValueAtTime(superType === 'fire' ? 2100 : 2650, now + 0.26);
    bp.frequency.exponentialRampToValueAtTime(165, now + dur);

    const jetGain = ctx.createGain();
    jetGain.gain.setValueAtTime(0.02, now);
    jetGain.gain.linearRampToValueAtTime(0.42, now + 0.24);
    jetGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    jet.connect(bp);
    bp.connect(jetGain);
    jetGain.connect(ctx.destination);
    jet.start(now);
    jet.stop(now + dur + 0.02);

    const turbine = ctx.createOscillator();
    const tGain = ctx.createGain();
    turbine.type = 'triangle';
    turbine.frequency.setValueAtTime(145, now + 0.04);
    turbine.frequency.exponentialRampToValueAtTime(235, now + 0.28);
    turbine.frequency.exponentialRampToValueAtTime(55, now + 1.05);
    tGain.gain.setValueAtTime(0.01, now + 0.04);
    tGain.gain.linearRampToValueAtTime(0.18, now + 0.25);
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
