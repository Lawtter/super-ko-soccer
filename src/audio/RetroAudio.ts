export type AudioChannel = 'bgm' | 'sfx' | 'combat' | 'superShots';

const AUDIO_PREFS_KEY = 'super_ko_soccer_audio_v1';

class RetroAudio {
  private ctx: AudioContext | null = null;
  public muted = false;
  public channels: Record<AudioChannel, boolean> = {
    bgm: true,
    sfx: true,
    combat: true,
    superShots: true,
  };

  constructor() {
    this.loadChannelPrefs();
  }

  private loadChannelPrefs(): void {
    try {
      const raw = localStorage.getItem(AUDIO_PREFS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<Record<AudioChannel, boolean>>;
      if (typeof parsed.bgm === 'boolean') this.channels.bgm = parsed.bgm;
      if (typeof parsed.sfx === 'boolean') this.channels.sfx = parsed.sfx;
      if (typeof parsed.combat === 'boolean') this.channels.combat = parsed.combat;
      if (typeof parsed.superShots === 'boolean') this.channels.superShots = parsed.superShots;
    } catch {
      // ignore storage errors
    }
  }

  public setChannel(ch: AudioChannel, enabled: boolean): void {
    this.channels[ch] = enabled;
    try {
      localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(this.channels));
    } catch {
      // ignore
    }
    if (ch === 'bgm') {
      if (enabled && !this.muted) {
        this.startBgm();
      } else {
        this.stopBgmOnly();
      }
    } else if (ch === 'superShots' && !enabled) {
      this.stopAllSuperShotAudio();
    }
  }

  private stopBgmOnly(): void {
    this.bgmRunning = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  // --- Motor de Música de Fondo (Ritmo Reguetón / Dembow 96 BPM) ---
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmMaster: GainNode | null = null;
  private bgmDuckUntil = 0;
  private bgmRunning = false;
  private inMatch = false;
  private hypeMode = false;
  private noiseBuf: AudioBuffer | null = null;
  private beesAudioEl: HTMLAudioElement | null = null;
  private stompTimer: number | null = null;
  private quakeAudioEl: HTMLAudioElement | null = null;
  private sampleCache = new Map<string, HTMLAudioElement>();
  private bufferCache = new Map<string, AudioBuffer>();
  private bufferLoading = new Map<string, Promise<AudioBuffer | null>>();
  private activeSuperSamples: HTMLAudioElement[] = [];

  private loadAudioBuffer(url: string): Promise<AudioBuffer | null> {
    const existing = this.bufferCache.get(url);
    if (existing) return Promise.resolve(existing);
    const pending = this.bufferLoading.get(url);
    if (pending) return pending;
    const ctx = this.ensure();
    if (!ctx || typeof fetch === 'undefined') return Promise.resolve(null);
    const p = fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
      .then((buf) => {
        if (buf) this.bufferCache.set(url, buf);
        this.bufferLoading.delete(url);
        return buf;
      })
      .catch(() => {
        this.bufferLoading.delete(url);
        return null;
      });
    this.bufferLoading.set(url, p);
    return p;
  }

  /** Reproduce un archivo de audio real (.mp3/.wav) de impacto corto con latencia cero y offset exacto! */
  public playSample(url: string, volume = 0.85, startOffsetSec = 0): void {
    if (this.muted || !this.channels.superShots) return;
    const ctx = this.ensure();
    if (ctx) {
      const playBuf = (buf: AudioBuffer): void => {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const g = ctx.createGain();
        g.gain.value = Math.max(0, Math.min(1.4, volume));
        src.connect(g);
        g.connect(ctx.destination);
        const offset = Math.max(0, Math.min(startOffsetSec, Math.max(0, buf.duration - 0.1)));
        src.start(0, offset);
      };
      const cached = this.bufferCache.get(url);
      if (cached) {
        playBuf(cached);
        return;
      }
      void this.loadAudioBuffer(url).then((buf) => {
        if (buf && !this.muted && this.channels.superShots) playBuf(buf);
      });
      return;
    }
    if (typeof Audio === 'undefined') return;
    let base = this.sampleCache.get(url);
    if (!base) {
      base = new Audio(url);
      base.preload = 'auto';
      this.sampleCache.set(url, base);
    }
    const inst = base.cloneNode(true) as HTMLAudioElement;
    inst.volume = Math.max(0, Math.min(1, volume));
    inst.play().catch(() => { });
  }

  /** Reproduce un audio de Súper Tiro que se detiene automáticamente en cuanto termina el tiro! */
  public playSuperSample(url: string, volume = 0.92, loop = false): void {
    if (this.muted || !this.channels.superShots || typeof Audio === 'undefined') return;
    let base = this.sampleCache.get(url);
    if (!base) {
      base = new Audio(url);
      base.preload = 'auto';
      this.sampleCache.set(url, base);
    }
    const inst = base.cloneNode(true) as HTMLAudioElement;
    inst.loop = loop;
    inst.volume = Math.max(0, Math.min(1, volume));
    this.activeSuperSamples.push(inst);
    inst.addEventListener('ended', () => {
      const i = this.activeSuperSamples.indexOf(inst);
      if (i >= 0) this.activeSuperSamples.splice(i, 1);
    });
    inst.play().catch(() => { });
  }

  /** Detiene TODOS los sonidos activos de Súper Tiros (T-Rex, Dragón, Fénix, Cohete, Rayo, Abejas, Terremoto, Pisadas) */
  public stopAllSuperShotAudio(): void {
    this.stopBeesSwarm();
    this.stopStompLoop();
    this.stopQuakeLoop();
    if (this.activeSuperSamples.length === 0) return;
    const list = this.activeSuperSamples.splice(0);
    for (const el of list) {
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => { });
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

  /** Controla si el jugador está dentro de un partido activo (Partido = Electro-Reguetón 100 BPM; Menús = Electrónica suave a volumen bajo!) */
  public setInMatch(active: boolean): void {
    if (this.inMatch === active) {
      if (!this.muted && this.channels.bgm && !this.bgmRunning) {
        this.startBgm();
      }
      return;
    }
    this.inMatch = active;
    if (this.bgmRunning) {
      this.stopBgmOnly();
      this.bgmStep = 0;
    }
    if (!this.muted && this.channels.bgm) {
      this.startBgm();
    }
  }

  public unlock(): void {
    this.ensure();
    // Precargar el trueno en memoria para que suene con 0ms de latencia al patear!
    void this.loadAudioBuffer('./assets/sfx_lightning_bolt.mp3');
    if (!this.muted && this.channels.bgm) {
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

  /** Activa la música dramática épica (132 BPM) cuando faltan 30 segundos del 2do tiempo (Modo Hype)! */
  public setHypeMode(hype: boolean): void {
    if (this.hypeMode === hype) return;
    this.hypeMode = hype;
    if (this.inMatch && this.bgmRunning) {
      this.stopBgmOnly();
      this.bgmStep = 0;
      if (!this.muted && this.channels.bgm) {
        this.startBgm();
      }
    }
  }

  /** Inicia la música de fondo: en Partido normal = Electro-Reguetón 100 BPM; en Últimos 30s = Épica Dramática 132 BPM; en Menús = Electrónica chill */
  public startBgm(): void {
    if (this.muted || !this.channels.bgm || this.bgmRunning) return;
    const ctx = this.ensure();
    if (!ctx) return;
    this.bgmRunning = true;
    const stepMs = this.inMatch ? (this.hypeMode ? 113.6 : 150) : 129.3;
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.channels.bgm || !this.ctx || this.ctx.state !== 'running') return;
      if (this.inMatch && this.hypeMode) {
        this.playHypeFinalStep(this.bgmStep);
        this.bgmStep = (this.bgmStep + 1) % 128;
      } else if (this.inMatch) {
        this.playReggaetonStep(this.bgmStep);
        this.bgmStep = (this.bgmStep + 1) % 256;
      } else {
        this.playMenuElectronicStep(this.bgmStep);
        this.bgmStep = (this.bgmStep + 1) % 128;
      }
    }, stepMs);
  }

  /** Música épica/dramática de tensión a 132 BPM exclusiva para los ÚLTIMOS 30 SEGUNDOS (Modo Hype) */
  private playHypeFinalStep(step: number): void {
    const ctx = this.ctx;
    const out = this.bgmMaster;
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const inBar = step % 16;
    const bar8 = Math.floor(step / 16); // 0..7
    const bar = bar8 % 4; // Progresión épica dramática en Do menor armónica: Cm -> Ab -> Fm -> G7
    const isClimax = bar8 >= 4;

    const targetVol = now < this.bgmDuckUntil ? 0.06 : 0.29;
    out.gain.setTargetAtTime(targetVol, now, 0.04);

    // 1) Bombo de latido rápido / urgencia (pasos 0, 4, 8, 12 + redoble en 14-15 del último compás)
    if (inBar === 0 || inBar === 4 || inBar === 8 || inBar === 12 || (bar === 3 && inBar >= 14)) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.085);
      g.gain.setValueAtTime(0.56, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    // 2) Caja intensa de marcha épica (pasos 4, 12 + semicorcheas de tensión en compás 3)
    if (inBar === 4 || inBar === 12 || (bar === 3 && inBar >= 12)) {
      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2200, now);
        bp.Q.value = 1.0;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.3, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(out);
        src.start(now);
        src.stop(now + 0.085);
      }
    }

    // 3) Bajo galopante dramático en semicorcheas (Cm -> Ab -> Fm -> G)
    const bassRoots = [65.41, 51.91, 87.31, 98.0]; // C2, Ab1, F2, G2
    if (inBar % 2 === 0) {
      const root = bassRoots[bar];
      const freq = inBar % 4 === 2 ? root * 2 : root;
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(640, now);
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    // 4) Stabs orquestales/brass dramáticos en tiempos fuertes (0, 6, 12)
    if (inBar === 0 || inBar === 6 || inBar === 12) {
      const chords: number[][] = [
        [261.63, 311.13, 392.0], // Cm
        [207.65, 261.63, 311.13], // Ab
        [174.61, 207.65, 261.63], // Fm
        [196.0, 246.94, 293.66], // G
      ];
      chords[bar].forEach((cf) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(isClimax ? 2800 : 1900, now);
        lp.frequency.exponentialRampToValueAtTime(620, now + 0.22);
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(cf, now);
        g.gain.setValueAtTime(0.068, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.25);
      });
    }

    // 5) Arpegio agudo de tensión + melodía heroica final!
    const tensionArps: number[][] = [
      [523.25, 622.25, 783.99, 1046.5], // Cm
      [415.3, 523.25, 622.25, 830.61],  // Ab
      [349.23, 415.3, 523.25, 698.46],  // Fm
      [392.0, 493.88, 587.33, 783.99],  // G
    ];
    const arpFreq = tensionArps[bar][inBar % 4] * (isClimax && inBar % 8 >= 4 ? 1.5 : 1);
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3200, now);
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(arpFreq, now);
    g.gain.setValueAtTime(isClimax ? 0.065 : 0.048, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(lp);
    lp.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Música electrónica suave / synth-lobby a bajo volumen para pantalla de inicio, selección, tienda y copa */
  private playMenuElectronicStep(step: number): void {
    const ctx = this.ctx;
    const out = this.bgmMaster;
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const inBar = step % 16;
    const bar8 = Math.floor(step / 16); // 0..7
    const bar = bar8 % 4; // Am -> F -> C -> G (ambiente electrónico moderno y relajado)
    const isLift = bar8 >= 4;

    // Volumen deliberadamente más bajo y agradable para los menús
    out.gain.setTargetAtTime(0.115, now, 0.08);

    // 1) Bombo electrónico suave four-on-the-floor
    if (inBar === 0 || inBar === 4 || inBar === 8 || inBar === 12) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      g.gain.setValueAtTime(0.36, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    // 2) Hi-hat electrónico suave en contratiempo
    if ((inBar % 4 === 2 || (isLift && inBar % 2 === 1)) && this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(8400, now);
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(inBar % 4 === 2 ? 0.075 : 0.028, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      src.connect(hp);
      hp.connect(hg);
      hg.connect(out);
      src.start(now);
      src.stop(now + 0.05);
    }

    // 3) Pad / acorde electrónico cálido flotante al inicio de cada compás
    if (inBar === 0) {
      const pads: number[][] = [
        [220.0, 261.63, 329.63], // Am
        [174.61, 220.0, 261.63], // F
        [261.63, 329.63, 392.0], // C
        [196.0, 246.94, 293.66], // G
      ];
      pads[bar].forEach((pf) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(isLift ? 1200 : 820, now);
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(pf, now);
        g.gain.setValueAtTime(0.005, now);
        g.gain.linearRampToValueAtTime(0.075, now + 0.25);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 1.9);
      });
    }

    // 4) Arpegio cristalino electrónico minimalista (estilo lobby moderno)
    const arps: number[][] = [
      [440.0, 523.25, 659.25, 880.0], // Am
      [349.23, 440.0, 523.25, 698.46], // F
      [523.25, 659.25, 783.99, 1046.5], // C
      [392.0, 493.88, 587.33, 783.99], // G
    ];
    if (inBar % 2 === 0) {
      const note = arps[bar][(inBar / 2) % 4];
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(isLift ? 2600 : 1800, now);
      lp.frequency.exponentialRampToValueAtTime(600, now + 0.16);
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note, now);
      g.gain.setValueAtTime(isLift ? 0.085 : 0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.2);
    }
  }

  public stopBgm(): void {
    this.bgmRunning = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.stopAllSuperShotAudio();
  }

  /** Inicia el audio real de terremoto (en loop) hasta que termine el Tiro Terremoto */
  public startQuakeLoop(): void {
    if (this.muted || !this.channels.superShots || typeof Audio === 'undefined') return;
    this.stopQuakeLoop();
    const el = new Audio('./assets/sfx_quake_rumble.mp3');
    el.loop = true;
    el.volume = 0.94;
    this.quakeAudioEl = el;
    el.play().catch(() => { });
  }

  public stopQuakeLoop(): void {
    if (!this.quakeAudioEl) return;
    try {
      this.quakeAudioEl.pause();
      this.quakeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    this.quakeAudioEl = null;
  }

  /** Inicia pisadas rítmicas continuas de Rinoceronte o T-Rex (más graves y fuertes!) hasta que termine el tiro */
  public startStompLoop(kind: 'rhino' | 'trex'): void {
    if (!this.channels.superShots) return;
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

  /** Inicia el audio real de enjambre de abejas (en loop) hasta que termine el tiro! */
  public startBeesSwarm(): void {
    if (this.muted || !this.channels.superShots || typeof Audio === 'undefined') return;
    this.stopBeesSwarm();
    const el = new Audio('./assets/sfx_bees_swarm.mp3');
    el.loop = true;
    el.volume = 0.92;
    this.beesAudioEl = el;
    el.play().catch(() => { });
  }

  /** Detiene el audio de abejas justo cuando el tiro termina */
  public stopBeesSwarm(): void {
    if (!this.beesAudioEl) return;
    try {
      this.beesAudioEl.pause();
      this.beesAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    this.beesAudioEl = null;
  }

  private playReggaetonStep(step: number): void {
    const ctx = this.ctx;
    const out = this.bgmMaster;
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const inBar = step % 16;
    const bar16 = Math.floor(step / 16); // 0..15
    const section = Math.floor(bar16 / 4); // 0=Intro Arp, 1=Hook Club, 2=Verso Groove, 3=Clímax Drop
    const bar = bar16 % 4; // Progresión club original en Fa# menor: F#m -> D -> A -> E

    const isIntro = section === 0;
    const isHook = section === 1 || section === 3;
    const isVerse = section === 2;
    const isClimax = section === 3;

    // Atenuar suavemente la música de fondo cuando suena un Súper Tiro
    const targetVol = now < this.bgmDuckUntil ? 0.055 : 0.27;
    out.gain.setTargetAtTime(targetVol, now, 0.045);

    // 1) BOMBO 808 ELECTRO-CLUB (cuatro al piso pasos 0, 4, 8, 12 + golpe seco con click)
    if (inBar === 0 || inBar === 4 || inBar === 8 || inBar === 12) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(46, now + 0.095);
      g.gain.setValueAtTime(isIntro ? 0.44 : 0.58, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    // 2) CAJA DEMBOW + CLAP ELECTRÓNICO ("tum-pa-tum-pa" pasos 3, 6, 11, 14 + repique de redoble en compás 3!)
    const isClimaxRoll = isClimax && bar === 3 && inBar >= 12;
    const isMiniFill = !isClimaxRoll && bar === 3 && (inBar === 13 || inBar === 15);
    if (inBar === 3 || inBar === 6 || inBar === 11 || inBar === 14 || isMiniFill || isClimaxRoll) {
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      const pitch = isClimaxRoll ? 260 + (inBar - 12) * 35 : isMiniFill ? 290 : inBar === 6 || inBar === 14 ? 255 : 215;
      body.frequency.setValueAtTime(pitch, now);
      body.frequency.exponentialRampToValueAtTime(108, now + 0.065);
      bg.gain.setValueAtTime(isClimaxRoll ? 0.28 : isMiniFill ? 0.22 : 0.34, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      body.connect(bg);
      bg.connect(out);
      body.start(now);
      body.stop(now + 0.085);

      // Capa de palmas / snare brillante estilo 2008 club
      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(isClimaxRoll ? 2600 : 2150, now);
        bp.Q.value = 1.1;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(isClimaxRoll ? 0.24 : isHook ? 0.28 : 0.21, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(out);
        src.start(now);
        src.stop(now + 0.08);
      }
    }

    // 3) HI-HAT / SHAKER 16AVOS CRISTALINO
    if (this.noiseBuf && (isHook || isVerse || inBar % 2 === 0)) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(7600, now);
      const isOffbeat = inBar % 4 === 2;
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(isOffbeat ? (isHook ? 0.11 : 0.075) : 0.032, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + (isOffbeat ? 0.055 : 0.025));
      src.connect(hp);
      hp.connect(hg);
      hg.connect(out);
      src.start(now);
      src.stop(now + 0.06);
    }

    // 4) BAJO ELECTRO-BOUNCE OCTAVADO (F#m -> D -> A -> E) pegado al Dembow
    const bassRoots = [92.5, 73.42, 110.0, 82.41]; // F#2, D2, A2, E2
    if (inBar === 0 || inBar === 3 || inBar === 6 || inBar === 8 || inBar === 11 || inBar === 14) {
      const root = bassRoots[bar];
      const freq = inBar === 6 || inBar === 14 ? root * 2 : inBar === 11 ? root * 1.5 : root;
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520, now);
      lp.frequency.exponentialRampToValueAtTime(170, now + 0.16);
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(isIntro ? 0.19 : 0.27, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    // 5) STABS DE SINTETIZADOR CLUB RÍTMICOS (acordes secos estilo electro-reguetón 2008!)
    const stabSteps = isVerse
      ? inBar === 0 || inBar === 3 || inBar === 6 || inBar === 10 || inBar === 12
      : inBar === 0 || inBar === 6 || inBar === 10;
    if (!isIntro && stabSteps) {
      const chords: number[][] = [
        [369.99, 440.0, 554.37], // F#m
        [293.66, 369.99, 440.0], // D
        [329.63, 440.0, 554.37], // A
        [329.63, 415.3, 493.88], // E
      ];
      chords[bar].forEach((cf) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.Q.value = 2.6;
        lp.frequency.setValueAtTime(isHook ? 2400 : 1750, now);
        lp.frequency.exponentialRampToValueAtTime(480, now + 0.16);
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(cf, now);
        g.gain.setValueAtTime(isHook ? 0.052 : 0.044, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.19);
      });
    }

    // 6) ARPEGIO BRILLANTE DE 16AVOS (el toque chispeante de la intro y el clímax club!)
    if (isIntro || isClimax) {
      const arps: number[][] = [
        [739.99, 880.0, 1108.73, 1318.51], // F#m7 brillo
        [587.33, 739.99, 880.0, 1174.66],  // D
        [659.25, 880.0, 1108.73, 1318.51], // A
        [659.25, 830.61, 987.77, 1318.51], // E
      ];
      const arpNote = arps[bar][inBar % 4];
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3400, now);
      lp.frequency.exponentialRampToValueAtTime(950, now + 0.11);
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(arpNote, now);
      g.gain.setValueAtTime(isIntro ? 0.072 : 0.048, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.115);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    // 7) LEAD PRINCIPAL ELECTRO-SYNTH STACCATO (supersaw brillante con pegada bailable 100% original!)
    const hookLead: number[][] = [
      // F#m
      [739.99, 0, 739.99, 880.0, 0, 739.99, 659.25, 0, 554.37, 0, 659.25, 739.99, 0, 880.0, 739.99, 0],
      // D
      [587.33, 0, 587.33, 739.99, 0, 880.0, 739.99, 0, 587.33, 0, 659.25, 739.99, 0, 659.25, 587.33, 0],
      // A
      [880.0, 0, 880.0, 1108.73, 0, 987.77, 880.0, 0, 659.25, 0, 739.99, 880.0, 0, 987.77, 880.0, 0],
      // E
      [830.61, 0, 830.61, 987.77, 0, 830.61, 659.25, 0, 493.88, 0, 659.25, 830.61, 987.77, 0, 830.61, 0],
    ];
    const verseLead: number[][] = [
      [554.37, 0, 0, 659.25, 739.99, 0, 0, 0, 554.37, 0, 659.25, 0, 739.99, 0, 880.0, 0],
      [587.33, 0, 0, 659.25, 739.99, 0, 0, 0, 587.33, 0, 440.0, 0, 587.33, 0, 739.99, 0],
      [659.25, 0, 0, 739.99, 880.0, 0, 0, 0, 659.25, 0, 554.37, 0, 659.25, 0, 880.0, 0],
      [659.25, 0, 830.61, 0, 987.77, 0, 830.61, 0, 659.25, 0, 493.88, 0, 659.25, 0, 830.61, 0],
    ];

    const leadNote = isHook ? hookLead[bar][inBar] : isVerse ? verseLead[bar][inBar] : 0;
    if (leadNote > 0) {
      // Doble oscilador desafinado sutilmente (+6/-6 cents) para sonido grueso de synth club 2008!
      [-6, 6].forEach((detuneCents) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.Q.value = 3.2;
        lp.frequency.setValueAtTime(isHook ? 3600 : 2500, now);
        lp.frequency.exponentialRampToValueAtTime(680, now + 0.14);
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(leadNote, now);
        osc.detune.setValueAtTime(detuneCents, now);
        g.gain.setValueAtTime(isHook ? 0.082 : 0.064, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.155);
        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.165);
      });
    }
  }

  /** ¡BUUUUUMMM!!! Estallido cinematográfico masivo cuando detona el Tiro Bomba TNT */
  public bombExplosion(): void {
    if (!this.channels.superShots) return;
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
    if (!this.channels.superShots) return;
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

    // 1) T-REX -> ¡AUDIO REAL DE RUGIDO T-REX + PISADAS GIGANTES CONTINUAS!
    if (superType === 'trex') {
      this.bgmDuckUntil = now + 3.2;
      this.startStompLoop('trex');
      this.playSuperSample('./assets/sfx_trex_roar.mp3', 0.92);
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

    // 3) AVE FÉNIX -> En el despegue del huevo solo chispazo/fuego suave; el grito real del Fénix suena al eclosionar arriba rumbo al arco!
    if (superType === 'phoenix') {
      this.tone(180, 420, 0.28, 'triangle', 0.14, 0);
      return;
    }

    // 4) DRAGÓN -> Audio real de rugido de dragón!
    if (superType === 'dragon') {
      this.bgmDuckUntil = now + 2.8;
      this.playSuperSample('./assets/sfx_dragon_roar.mp3', 0.95);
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

    // 14B) COHETE -> Audio real de despegue de cohete espacial!
    if (superType === 'rocket') {
      this.bgmDuckUntil = now + 2.8;
      this.playSuperSample('./assets/sfx_rocket_launch.mp3', 0.94);
      return;
    }

    // 14C) RELÁMPAGO -> Cortes eléctricos / chispazos de alto voltaje + rayo + trueno retumbando!
    if (superType === 'lightning') {
      this.bgmDuckUntil = now + 1.8;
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
        this.tone(120, 95, 0.065, 'sawtooth', 0.22, d);
        this.tone(3600 - idx * 350, 750, 0.055, 'square', 0.14, d);
      });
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
      tg.gain.linearRampToValueAtTime(0.58, now + 0.14);
      tg.gain.exponentialRampToValueAtTime(0.24, now + 0.55);
      tg.gain.linearRampToValueAtTime(0.34, now + 0.78);
      tg.gain.exponentialRampToValueAtTime(0.001, now + thunderDur);
      thunder.connect(tDist);
      tDist.connect(tLp);
      tLp.connect(tg);
      tg.connect(ctx.destination);
      thunder.start(now + 0.08);
      thunder.stop(now + thunderDur + 0.02);
      return;
    }

    // 14C-2) TRUENO -> Suena el trueno real INMEDIATAMENTE apenas patea el balón (saltando los 0.62s de aire inicial)!
    if (superType === 'thunder') {
      this.bgmDuckUntil = now + 2.8;
      this.thunder();
      this.playSample('./assets/sfx_lightning_bolt.mp3', 1.15, 0.62);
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

    // 14H) LLAMA PÚRPURA (Iori Yagami KOF) -> Ráfaga rítmica de estallidos de fuego morado brotando del piso!
    if (superType === 'purpleflame') {
      this.bgmDuckUntil = now + 1.85;
      // 6 estallidos consecutivos de llamaradas subiendo desde el suelo!
      [0.0, 0.22, 0.44, 0.66, 0.88, 1.1].forEach((d, idx) => {
        const burst = makeNoise(0.32);
        const dist = ctx.createWaveShaper();
        dist.curve = this.makeDistortionCurve(55);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(280 + idx * 45, now + d);
        bp.frequency.exponentialRampToValueAtTime(1450, now + d + 0.14);
        bp.frequency.exponentialRampToValueAtTime(220, now + d + 0.3);
        bp.Q.value = 1.4;
        const bg = ctx.createGain();
        bg.gain.setValueAtTime(0.02, now + d);
        bg.gain.linearRampToValueAtTime(0.42, now + d + 0.06);
        bg.gain.exponentialRampToValueAtTime(0.001, now + d + 0.31);
        burst.connect(dist);
        dist.connect(bp);
        bp.connect(bg);
        bg.connect(ctx.destination);
        burst.start(now + d);
        burst.stop(now + d + 0.32);

        // Golpe grave oscuro al brotar cada pilar del piso
        this.tone(135, 36, 0.16, 'sine', 0.34, d);
      });
      return;
    }

    // 14I) TIRO ROCA -> Retumbo pesado de piedra rodando + golpe seco de peñasco
    if (superType === 'rock') {
      this.bgmDuckUntil = now + 1.4;
      this.tone(110, 32, 0.38, 'sawtooth', 0.32, 0);
      const grind = makeNoise(1.0);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, now);
      lp.frequency.exponentialRampToValueAtTime(140, now + 0.95);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.36, now);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
      grind.connect(lp);
      lp.connect(rg);
      rg.connect(ctx.destination);
      grind.start(now);
      grind.stop(now + 1.02);
      return;
    }

    // 14J) TIRO HOJA -> Remolino crujiente y cortante de hojas en el viento
    if (superType === 'leaf') {
      this.bgmDuckUntil = now + 1.25;
      [0, 0.16, 0.34, 0.54].forEach((d, i) => {
        const sw = makeNoise(0.24);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1400 + i * 260, now + d);
        bp.frequency.exponentialRampToValueAtTime(3200, now + d + 0.12);
        bp.Q.value = 2.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.22, now + d);
        g.gain.exponentialRampToValueAtTime(0.001, now + d + 0.22);
        sw.connect(bp);
        bp.connect(g);
        g.connect(ctx.destination);
        sw.start(now + d);
        sw.stop(now + d + 0.24);
      });
      return;
    }

    // 14K) TIRO VIENTO -> Ráfaga huracanada expansiva silbante
    if (superType === 'wind') {
      this.bgmDuckUntil = now + 1.5;
      const gust = makeNoise(1.25);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, now);
      bp.frequency.exponentialRampToValueAtTime(1850, now + 0.45);
      bp.frequency.exponentialRampToValueAtTime(360, now + 1.2);
      bp.Q.value = 3.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.04, now);
      g.gain.linearRampToValueAtTime(0.42, now + 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.24);
      gust.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      gust.start(now);
      gust.stop(now + 1.26);
      return;
    }

    // 14L) TIRO AGUA -> Rompiente de gran oleaje marino
    if (superType === 'water') {
      this.bgmDuckUntil = now + 1.5;
      const wave = makeNoise(1.3);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(320, now);
      lp.frequency.exponentialRampToValueAtTime(2200, now + 0.42);
      lp.frequency.exponentialRampToValueAtTime(480, now + 1.25);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.04, now);
      g.gain.linearRampToValueAtTime(0.44, now + 0.36);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.28);
      wave.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      wave.start(now);
      wave.stop(now + 1.3);
      return;
    }

    // 14M) TIRO ÁGUILA -> Chillido agudo de águila + corte supersónico veloz!
    if (superType === 'eagle') {
      this.bgmDuckUntil = now + 1.25;
      this.tone(2450, 1650, 0.22, 'sawtooth', 0.16, 0);
      this.tone(2100, 1180, 0.28, 'triangle', 0.14, 0.14);
      const zip = makeNoise(0.45);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1800, now + 0.08);
      const zg = ctx.createGain();
      zg.gain.setValueAtTime(0.32, now + 0.08);
      zg.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      zip.connect(hp);
      hp.connect(zg);
      zg.connect(ctx.destination);
      zip.start(now + 0.08);
      zip.stop(now + 0.52);
      return;
    }

    // 14N) TIRO TOPO -> Excavación rápida bajo tierra + temblor terroso
    if (superType === 'mole') {
      this.bgmDuckUntil = now + 1.45;
      [0, 0.18, 0.36, 0.54, 0.72, 0.9].forEach((d) => {
        this.tone(115, 42, 0.14, 'triangle', 0.28, d);
        const dirt = makeNoise(0.16);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(520, now + d);
        const dg = ctx.createGain();
        dg.gain.setValueAtTime(0.24, now + d);
        dg.gain.exponentialRampToValueAtTime(0.001, now + d + 0.15);
        dirt.connect(lp);
        lp.connect(dg);
        dg.connect(ctx.destination);
        dirt.start(now + d);
        dirt.stop(now + d + 0.16);
      });
      return;
    }

    // 14O) TIRO PANTALLA DE LUZ -> Acorde brillante prismático multicolor!
    if (superType === 'prism') {
      this.bgmDuckUntil = now + 1.45;
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((freq, idx) => {
        this.tone(freq, freq * 1.12, 0.42, 'sine', 0.11, idx * 0.06);
        this.tone(freq * 2, freq * 2.05, 0.28, 'triangle', 0.05, idx * 0.06 + 0.03);
      });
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
    if (!this.channels.sfx) return;
    this.tone(520, 680, 0.06, 'square', 0.08);
  }

  public confirm(): void {
    if (!this.channels.sfx) return;
    this.tone(440, 440, 0.06, 'square', 0.09, 0);
    this.tone(660, 880, 0.1, 'square', 0.1, 0.06);
  }

  /** Destello sonoro nítido al llegar al 100% de carga del agarre (Botón B) */
  public grabMaxReady(): void {
    if (!this.channels.sfx) return;
    this.tone(880, 1046, 0.065, 'triangle', 0.14, 0);
    this.tone(1318, 1568, 0.11, 'sine', 0.16, 0.055);
  }

  public pass(): void {
    if (!this.channels.sfx) return;
    this.tone(240, 110, 0.08, 'triangle', 0.15);
  }

  public kick(): void {
    if (!this.channels.sfx) return;
    this.tone(190, 65, 0.11, 'square', 0.14);
  }

  public jump(): void {
    if (!this.channels.sfx) return;
    this.tone(260, 560, 0.12, 'square', 0.08);
  }

  public hurricane(): void {
    if (!this.channels.combat) return;
    this.tone(320, 620, 0.08, 'sawtooth', 0.11, 0);
    this.tone(360, 680, 0.08, 'sawtooth', 0.11, 0.09);
    this.tone(400, 740, 0.09, 'sawtooth', 0.11, 0.18);
  }

  public tackle(): void {
    if (!this.channels.combat) return;
    this.tone(150, 55, 0.12, 'sawtooth', 0.14);
  }

  public wallBounce(): void {
    if (!this.channels.sfx) return;
    this.tone(160, 95, 0.07, 'triangle', 0.14);
  }

  public ko(): void {
    if (!this.channels.combat) return;
    this.tone(360, 90, 0.16, 'sawtooth', 0.16, 0);
    this.tone(180, 55, 0.2, 'square', 0.14, 0.09);
  }

  public superShot(): void {
    if (!this.channels.superShots) return;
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
    if (!this.channels.superShots) return;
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
    if (!this.channels.sfx) return;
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
    if (!this.channels.sfx) return;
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
