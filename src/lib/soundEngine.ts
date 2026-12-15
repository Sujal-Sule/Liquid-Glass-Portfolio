interface DroneNodes {
  oscs: OscillatorNode[];
  lfo: OscillatorNode;
  lfoGain: GainNode;
  filter: BiquadFilterNode;
  padGain: GainNode;
}

class StudioSoundEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private sfxEnabled = true;
  private ambientPlaying = false;
  private ambientVolume = 0.05;
  private isTabHidden = false;

  private ambientAudioEl: HTMLAudioElement | null = null;
  private ambientMediaSource: MediaElementAudioSourceNode | null = null;
  private droneNodes: DroneNodes | null = null;
  private ambientStopTimer: number | null = null;
  private mp3Failed = false;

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
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.12;
      comp.connect(ctx.destination);

      const sfxBus = ctx.createGain();
      sfxBus.gain.value = this.sfxEnabled ? 0.18 : 0;
      sfxBus.connect(comp);

      const ambientBus = ctx.createGain();
      ambientBus.gain.value = 0;
      ambientBus.connect(comp);

      const length = Math.max(1, Math.floor(ctx.sampleRate * 0.03));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this.ctx = ctx;
      this.compressor = comp;
      this.sfxGain = sfxBus;
      this.ambientGain = ambientBus;
      this.noiseBuffer = buffer;
    }

    return this.ctx;
  }

  private getTargetAmbientGain(): number {
    if (!this.ambientPlaying || this.isTabHidden) return 0;
    return Math.max(0, Math.min(1, this.ambientVolume)) * 0.65;
  }

  private rampAmbientGain(target: number, durationSec: number): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const param = this.ambientGain.gain;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(target, now + Math.max(0.02, durationSec));
  }

  private startGenerativeDrone(): void {
    if (!this.ctx || !this.ambientGain || this.droneNodes) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.45, now);
    padGain.connect(this.ambientGain);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, now);
    filter.Q.setValueAtTime(1.1, now);
    filter.connect(padGain);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.08, now);
    lfoGain.gain.setValueAtTime(120, now);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(now);

    const voices: Array<{ freq: number; type: OscillatorType; gain: number; detune: number }> = [
      { freq: 73.42, type: 'sine', gain: 0.36, detune: -4 },
      { freq: 110.0, type: 'triangle', gain: 0.16, detune: 5 },
      { freq: 164.81, type: 'sine', gain: 0.22, detune: -6 },
      { freq: 174.61, type: 'sine', gain: 0.16, detune: 4 },
    ];

    const oscs: OscillatorNode[] = [];
    for (const voice of voices) {
      const osc = ctx.createOscillator();
      const vGain = ctx.createGain();
      osc.type = voice.type;
      osc.frequency.setValueAtTime(voice.freq, now);
      osc.detune.setValueAtTime(voice.detune, now);
      vGain.gain.setValueAtTime(voice.gain, now);
      osc.connect(vGain);
      vGain.connect(filter);
      osc.start(now);
      oscs.push(osc);
    }

    this.droneNodes = { oscs, lfo, lfoGain, filter, padGain };
  }

  private stopGenerativeDrone(): void {
    if (!this.droneNodes) return;
    const { oscs, lfo, lfoGain, filter, padGain } = this.droneNodes;
    this.droneNodes = null;

    for (const osc of oscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // noop
      }
    }
    try {
      lfo.stop();
      lfo.disconnect();
      lfoGain.disconnect();
      filter.disconnect();
      padGain.disconnect();
    } catch {
      // noop
    }
  }

  private stopAmbientMediaNodes(): void {
    if (this.ambientAudioEl) {
      this.ambientAudioEl.pause();
    }
    this.stopGenerativeDrone();
  }

  private clearAmbientStopTimer(): void {
    if (this.ambientStopTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.ambientStopTimer);
      this.ambientStopTimer = null;
    }
  }

  async unlockAudioContext(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    return ctx.state === 'running';
  }

  setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.ctx && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.18 : 0, now, 0.02);
    }
  }

  setAmbientVolume(volume: number): void {
    this.ambientVolume = Math.max(0, Math.min(1, volume));
    if (this.ambientPlaying && !this.isTabHidden && this.ctx) {
      this.rampAmbientGain(this.getTargetAmbientGain(), 0.12);
    }
  }

  async enableAmbient(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain) return false;

    this.clearAmbientStopTimer();

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    if (ctx.state !== 'running') return false;

    this.ambientPlaying = true;
    let usingMp3 = false;

    if (!this.mp3Failed && typeof Audio !== 'undefined') {
      try {
        if (!this.ambientAudioEl) {
          const audio = new Audio('/audio/ambient.mp3');
          audio.loop = true;
          audio.preload = 'auto';
          audio.crossOrigin = 'anonymous';
          audio.addEventListener('error', () => {
            this.mp3Failed = true;
            if (this.ambientPlaying && !this.droneNodes) {
              this.startGenerativeDrone();
            }
          });
          this.ambientAudioEl = audio;
          this.ambientMediaSource = ctx.createMediaElementSource(audio);
          this.ambientMediaSource.connect(this.ambientGain);
        }

        const playPromise = this.ambientAudioEl.play();
        usingMp3 = true;
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            this.mp3Failed = true;
            if (this.ambientAudioEl) {
              this.ambientAudioEl.pause();
            }
            if (this.ambientPlaying && !this.droneNodes) {
              this.startGenerativeDrone();
            }
          });
        }
      } catch {
        this.mp3Failed = true;
        if (this.ambientAudioEl) {
          this.ambientAudioEl.pause();
        }
      }
    }

    if (!usingMp3) {
      this.startGenerativeDrone();
    }

    if (!this.isTabHidden) {
      this.rampAmbientGain(this.getTargetAmbientGain(), 1.2);
    }

    return true;
  }

  async disableAmbient(): Promise<void> {
    this.ambientPlaying = false;
    this.clearAmbientStopTimer();

    if (this.ctx && this.ambientGain) {
      this.rampAmbientGain(0, 0.7);
      this.ambientStopTimer = window.setTimeout(() => {
        if (!this.ambientPlaying) {
          this.stopAmbientMediaNodes();
        }
      }, 740);
    } else {
      this.stopAmbientMediaNodes();
    }
  }

  handleVisibilityChange(hidden: boolean): void {
    this.isTabHidden = hidden;
    if (!this.ctx || !this.ambientGain || !this.ambientPlaying) return;

    if (hidden) {
      this.rampAmbientGain(0, 0.5);
    } else {
      void this.unlockAudioContext().then((running) => {
        if (running && this.ambientPlaying && !this.isTabHidden) {
          this.rampAmbientGain(this.getTargetAmbientGain(), 0.7);
        }
      });
    }
  }

  private canPlay(key: keyof StudioSoundEngine['lastPlayed'], cooldownMs: number): boolean {
    if (!this.sfxEnabled) return false;
    const now = performance.now();
    if (now - this.lastPlayed[key] < cooldownMs) return false;
    this.lastPlayed[key] = now;
    return true;
  }

  private readySfxNodes(): { ctx: AudioContext; sfx: GainNode } | null {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return null;
    if (this.ctx.state !== 'running') return null;
    return { ctx: this.ctx, sfx: this.sfxGain };
  }

  playGlassHover(): void {
    if (!this.canPlay('hover', 45)) return;
    const nodes = this.readySfxNodes();
    if (!nodes) return;

    const { ctx, sfx } = nodes;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(900, now);
    filter.connect(sfx);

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
    const nodes = this.readySfxNodes();
    if (!nodes) return;

    const { ctx, sfx } = nodes;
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
    bodyGain.connect(sfx);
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
    tickGain.connect(sfx);
    tickOsc.start(now);
    tickOsc.stop(now + 0.034);
  }

  playFlipTransition(opening: boolean): void {
    if (!this.sfxEnabled) return;
    const now = performance.now();
    if (opening && now - this.lastPlayed.click < 140) return;
    if (!opening && now - this.lastPlayed.click < 140) {
      this.lastPlayed.click = 0;
    }
    this.playGlassClick(!opening);
  }

  playDetentTick(): void {
    if (!this.canPlay('detent', 90)) return;
    const nodes = this.readySfxNodes();
    if (!nodes) return;

    const { ctx, sfx } = nodes;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.Q.setValueAtTime(5.5, now);
    filter.connect(sfx);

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
    const nodes = this.readySfxNodes();
    if (!nodes) return;

    const { ctx, sfx } = nodes;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(150, now);
    filter.connect(sfx);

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
    const nodes = this.readySfxNodes();
    if (!nodes) return;

    const { ctx, sfx } = nodes;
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
      gain.connect(sfx);
      osc.start(start);
      osc.stop(start + 0.08);
    };

    playNote(880, 0);
    playNote(1318.5, 0.045);
  }
}

export const soundEngine = new StudioSoundEngine();
