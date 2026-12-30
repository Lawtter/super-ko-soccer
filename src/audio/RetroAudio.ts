class RetroAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensure();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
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
