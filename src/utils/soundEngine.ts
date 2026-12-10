class CasinoSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private soundEnabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.soundEnabled ? 0.85 : 0;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.24 : 0;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.75;
      this.sfxGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && this.soundEnabled && this.musicEnabled && this.musicTimer === null) {
      this.startMusicLoop();
    }
  }

  public setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
    const ctx = this.ensureContext();
    if (this.masterGain && ctx) {
      this.masterGain.gain.setTargetAtTime(enabled ? 0.85 : 0, ctx.currentTime, 0.04);
    }
    if (enabled && this.musicEnabled && this.musicTimer === null) {
      this.startMusicLoop();
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    const ctx = this.ensureContext();
    if (this.musicGain && ctx) {
      this.musicGain.gain.setTargetAtTime(enabled ? 0.24 : 0, ctx.currentTime, 0.08);
    }
    if (enabled && this.soundEnabled && this.musicTimer === null) {
      this.startMusicLoop();
    } else if (!enabled && this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Smooth Casino Lounge Jazz Progression (Cmaj9 -> A13 -> Dm9 -> G13)
    const chords: Array<{ bass: number; notes: number[] }> = [
      { bass: 130.81, notes: [261.63, 329.63, 392.0, 493.88, 587.33] }, // Cmaj9
      { bass: 110.0, notes: [220.0, 277.18, 329.63, 392.0, 440.0] }, // A7
      { bass: 146.83, notes: [293.66, 349.23, 440.0, 523.25, 659.25] }, // Dm9
      { bass: 98.0, notes: [246.94, 293.66, 349.23, 440.0, 523.25] }, // G13
    ];

    const playStep = () => {
      if (!this.ctx || !this.musicGain || !this.soundEnabled || !this.musicEnabled) return;
      if (this.ctx.state !== 'running') return;

      const now = this.ctx.currentTime;
      const bar = Math.floor(this.stepIndex / 8) % chords.length;
      const beat = this.stepIndex % 8;
      const chord = chords[bar];

      // Warm electric piano chord on beat 0 and soft syncopated stab on beat 3
      if (beat === 0 || beat === 3) {
        const dur = beat === 0 ? 1.5 : 0.75;
        const vol = beat === 0 ? 0.085 : 0.05;
        chord.notes.slice(0, 4).forEach((freq, idx) => {
          this.playWarmRhodes(freq, now + idx * 0.018, dur, vol);
        });
      }

      // Walking upright bass on beats 0, 2, 4, 6
      if (beat % 2 === 0) {
        const bassOffset = beat === 0 ? 1 : beat === 2 ? 1.25 : beat === 4 ? 1.5 : 1.125;
        this.playSoftBass(chord.bass * bassOffset, now, 0.36, 0.13);
      }

      // Subtle casino lounge brushed hi-hat on off-beats
      if (beat % 2 === 1) {
        this.playBrushHat(now, 0.022);
      }

      // Gentle pentatonic vibraphone shimmer on beat 5
      if (beat === 5) {
        const melodyNote = chord.notes[(bar + 2) % chord.notes.length];
        this.playWarmRhodes(melodyNote * 2, now, 0.55, 0.032);
      }

      this.stepIndex++;
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, 340);
  }

  private playWarmRhodes(freq: number, time: number, duration: number, peakGain: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.14, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc2.start(time);
    osc.stop(time + duration + 0.04);
    osc2.stop(time + duration + 0.04);
  }

  private playSoftBass(freq: number, time: number, duration: number, peakGain: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  private playBrushHat(time: number, peakGain: number): void {
    if (!this.ctx || !this.musicGain) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.045);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5500, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peakGain, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noise.start(time);
  }

  // Crisp realistic domino placement clack on casino table
  public playTileClack(isDouble = false): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // 1. Sharp bone/acrylic impact transient
    const bufferSize = Math.floor(ctx.sampleRate * 0.04);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.16));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(isDouble ? 2400 : 1950, now);
    bandpass.Q.setValueAtTime(2.5, now);

    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.65, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    noise.connect(bandpass);
    bandpass.connect(clickGain);
    clickGain.connect(this.sfxGain);
    noise.start(now);

    // 2. Resonant wooden table thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(isDouble ? 210 : 165, now);
    thud.frequency.exponentialRampToValueAtTime(58, now + 0.075);

    thudGain.gain.setValueAtTime(0.55, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    thud.connect(thudGain);
    thudGain.connect(this.sfxGain);
    thud.start(now);
    thud.stop(now + 0.09);

    // 3. Subtle secondary harmonic snap for double tiles
    if (isDouble) {
      const ping = ctx.createOscillator();
      const pingGain = ctx.createGain();
      ping.type = 'triangle';
      ping.frequency.setValueAtTime(880, now + 0.015);
      pingGain.gain.setValueAtTime(0.18, now + 0.015);
      pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      ping.connect(pingGain);
      pingGain.connect(this.sfxGain);
      ping.start(now + 0.015);
      ping.stop(now + 0.17);
    }
  }

  public playDealTick(step: number): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 380 + (step % 4) * 55;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, now + 0.045);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playPassSound(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Comical sad "wah-wah-waaah" descending trombone-style sigh when stuck/passing
    const notes = [
      { start: 0, dur: 0.14, fStart: 310, fEnd: 275, vol: 0.2 },
      { start: 0.15, dur: 0.14, fStart: 275, fEnd: 245, vol: 0.2 },
      { start: 0.3, dur: 0.34, fStart: 245, fEnd: 165, vol: 0.24 },
    ];

    notes.forEach((n) => {
      const t = now + n.start;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(n.fStart, t);
      osc.frequency.exponentialRampToValueAtTime(n.fEnd, t + n.dur);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(820, t);
      filter.frequency.exponentialRampToValueAtTime(380, t + n.dur);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(n.vol, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + n.dur + 0.02);
    });
  }

  public playCheerfulLaugh(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Playful "ha-ha-ha-hí!" rising & bouncing laugh cadence + victory shimmer
    const bursts = [
      { delay: 0.0, pitch: 440, dur: 0.11 },
      { delay: 0.13, pitch: 523.25, dur: 0.11 },
      { delay: 0.26, pitch: 587.33, dur: 0.11 },
      { delay: 0.39, pitch: 659.25, dur: 0.12 },
      { delay: 0.53, pitch: 783.99, dur: 0.22 },
    ];

    bursts.forEach((b) => {
      const t = now + b.delay;
      const osc = ctx.createOscillator();
      const formant = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(b.pitch * 0.92, t);
      osc.frequency.exponentialRampToValueAtTime(b.pitch * 1.12, t + b.dur * 0.5);
      osc.frequency.exponentialRampToValueAtTime(b.pitch * 0.96, t + b.dur);

      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(1150, t);
      formant.Q.setValueAtTime(2.2, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.32, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + b.dur);

      osc.connect(formant);
      formant.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + b.dur + 0.03);
    });
  }

  public playTurnAlert(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, now);
    osc.frequency.setValueAtTime(1046.5, now + 0.07);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playButtonClick(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.035);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playGoldClink(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    [1567.98, 2093.0, 2637.02].forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playVictoryFanfare(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }
}

export const soundEngine = new CasinoSoundEngine();
