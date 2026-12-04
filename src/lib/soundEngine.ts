class StudioSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = false;

  private lastPlayed = {
    hover: 0,
    click: 0,
    detent: 0,
    portalLock: 0,
    success: 0,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0.18;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.12;

      master.connect(comp);
      comp.connect(ctx.destination);

      const length = Math.max(1, Math.floor(ctx.sampleRate * 0.03));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this.ctx = ctx;
      this.masterGain = master;
      this.compressor = comp;
      this.noiseBuffer = buffer;
    }

    return this.ctx;
  }

  private canPlay(key: keyof StudioSoundEngine['lastPlayed'], cooldownMs: number): boolean {
    if (!this.enabled) return false;
    const now = performance.now();
    if (now - this.lastPlayed[key] < cooldownMs) return false;
    this.lastPlayed[key] = now;
    return true;
  }

  private readyNodes(): { ctx: AudioContext; master: GainNode } | null {
    if (!this.enabled || !this.ctx || !this.masterGain) return null;
    if (this.ctx.state !== 'running') return null;
    return { ctx: this.ctx, master: this.masterGain };
  }

  async enable(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    this.enabled = true;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx.state === 'running';
  }

  async disable(): Promise<void> {
    this.enabled = false;
    if (this.ctx && this.ctx.state === 'running') {
      await this.ctx.suspend();
    }
  }

  async suspendIfActive(): Promise<void> {
    if (this.ctx && this.ctx.state === 'running') {
      await this.ctx.suspend();
    }
  }

  async resumeIfEnabled(): Promise<void> {
    if (!this.enabled || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  playGlassHover(): void {
    if (!this.canPlay('hover', 45)) return;
    const nodes = this.readyNodes();
    if (!nodes) return;

    const { ctx, master } = nodes;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(900, now);
    filter.connect(master);

    const oscA = ctx.createOscillator();
    const gainA = ctx.createGain();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(1850, now);
    gainA.gain.setValueAtTime(0.0001, now);
    gainA.gain.linearRampToValueAtTime(0.045, now + 0.004);
    gainA.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    oscA.connect(gainA);
    gainA.connect(filter);
    oscA.start(now);
    oscA.stop(now + 0.025);

    const oscB = ctx.createOscillator();
    const gainB = ctx.createGain();
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(2775, now);
    gainB.gain.setValueAtTime(0.0001, now);
    gainB.gain.linearRampToValueAtTime(0.018, now + 0.004);
    gainB.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    oscB.connect(gainB);
    gainB.connect(filter);
    oscB.start(now);
    oscB.stop(now + 0.024);
  }

  playGlassClick(reverse = false): void {
    if (!this.canPlay('click', 35)) return;
    const nodes = this.readyNodes();
    if (!nodes) return;

    const { ctx, master } = nodes;
    const now = ctx.currentTime;

    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(reverse ? 130 : 155, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(reverse ? 78 : 90, now + 0.032);
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(reverse ? 0.085 : 0.115, now + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.034);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(master);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.038);

    const tickOsc = ctx.createOscillator();
    const tickGain = ctx.createGain();
    tickOsc.type = 'sine';
    tickOsc.frequency.setValueAtTime(reverse ? 1020 : 980, now);
    tickOsc.frequency.exponentialRampToValueAtTime(reverse ? 760 : 1240, now + 0.028);
    tickGain.gain.setValueAtTime(0.0001, now);
    tickGain.gain.linearRampToValueAtTime(reverse ? 0.04 : 0.055, now + 0.003);
    tickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    tickOsc.connect(tickGain);
    tickGain.connect(master);
    tickOsc.start(now);
    tickOsc.stop(now + 0.034);
  }

  playFlipTransition(opening: boolean): void {
    if (!this.enabled) return;
    const now = performance.now();
    if (opening && now - this.lastPlayed.click < 140) return;
    if (!opening && now - this.lastPlayed.click < 140) {
      this.lastPlayed.click = 0;
    }
    this.playGlassClick(!opening);
  }

  playDetentTick(): void {
    if (!this.canPlay('detent', 90)) return;
    const nodes = this.readyNodes();
    if (!nodes) return;

    const { ctx, master } = nodes;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.Q.setValueAtTime(5.5, now);
    filter.connect(master);

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1150, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.017);
    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(0.075, now + 0.003);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    osc.connect(oscGain);
    oscGain.connect(filter);
    osc.start(now);
    osc.stop(now + 0.022);

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.linearRampToValueAtTime(0.065, now + 0.002);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
      noise.connect(noiseGain);
      noiseGain.connect(filter);
      noise.start(now);
      noise.stop(now + 0.018);
    }
  }

  playPortalLock(): void {
    if (!this.canPlay('portalLock', 600)) return;
    const nodes = this.readyNodes();
    if (!nodes) return;

    const { ctx, master } = nodes;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(150, now);
    filter.connect(master);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(88, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.102);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);

    osc.connect(gain);
    gain.connect(filter);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playSuccessChime(): void {
    if (!this.canPlay('success', 200)) return;
    const nodes = this.readyNodes();
    if (!nodes) return;

    const { ctx, master } = nodes;
    const now = ctx.currentTime;

    const playNote = (freq: number, offset: number) => {
      const start = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.075);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + 0.08);
    };

    playNote(880, 0);
    playNote(1318.5, 0.045);
  }
}

export const soundEngine = new StudioSoundEngine();
