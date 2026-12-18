export type WinnerSoundPreset =
  | 'gala-fanfare'
  | 'grand-orchestra'
  | 'festival-chime'
  | 'classic-short';

const MUTED_KEY = 'undi_audio_muted';
const PRESET_KEY = 'undi_winner_sound';

class StageAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private winnerPreset: WinnerSoundPreset = 'gala-fanfare';

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTED_KEY) === '1';
      const saved = localStorage.getItem(PRESET_KEY) as WinnerSoundPreset | null;
      if (
        saved === 'gala-fanfare' ||
        saved === 'grand-orchestra' ||
        saved === 'festival-chime' ||
        saved === 'classic-short'
      ) {
        this.winnerPreset = saved;
      }
    } catch {
      // Ignore storage errors in restricted file:// contexts
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(next: boolean): void {
    this.muted = next;
    try {
      localStorage.setItem(MUTED_KEY, next ? '1' : '0');
    } catch {
      // Ignore
    }
  }

  getWinnerPreset(): WinnerSoundPreset {
    return this.winnerPreset;
  }

  setWinnerPreset(preset: WinnerSoundPreset): void {
    this.winnerPreset = preset;
    try {
      localStorage.setItem(PRESET_KEY, preset);
    } catch {
      // Ignore
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private scheduleNote(
    ctx: AudioContext,
    params: {
      freq: number;
      start: number;
      dur: number;
      type: OscillatorType;
      vol: number;
      filterHz?: number;
    }
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = params.type;
    osc.frequency.setValueAtTime(params.freq, params.start);

    gain.gain.setValueAtTime(0.0001, params.start);
    gain.gain.linearRampToValueAtTime(params.vol, params.start + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0008, params.start + params.dur);

    if (params.filterHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(params.filterHz, params.start);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(ctx.destination);
    osc.start(params.start);
    osc.stop(params.start + params.dur + 0.03);
  }

  private scheduleBassHit(ctx: AudioContext, start: number, freq = 130.81, dur = 0.45): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.4, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, start + dur);

    gain.gain.setValueAtTime(0.18, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  playTick(intensity = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + intensity * 180, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.032);

    gain.gain.setValueAtTime(0.08 * Math.min(1.2, intensity), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.038);
  }

  playStartCue(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [330, 440, 554.37].forEach((freq, idx) => {
      this.scheduleNote(ctx, {
        freq,
        start: now + idx * 0.055,
        dur: 0.2,
        type: 'sine',
        vol: 0.09,
      });
    });
  }

  playWinnerFanfare(overridePreset?: WinnerSoundPreset): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const preset = overridePreset ?? this.winnerPreset;
    const now = ctx.currentTime;

    if (preset === 'classic-short') {
      const notes = [
        { freq: 523.25, delay: 0, dur: 0.16 },
        { freq: 659.25, delay: 0.11, dur: 0.16 },
        { freq: 783.99, delay: 0.22, dur: 0.18 },
        { freq: 1046.5, delay: 0.35, dur: 0.85 },
        { freq: 783.99, delay: 0.35, dur: 0.85 },
        { freq: 659.25, delay: 0.35, dur: 0.85 },
      ];
      notes.forEach((n) =>
        this.scheduleNote(ctx, {
          freq: n.freq,
          start: now + n.delay,
          dur: n.dur,
          type: 'triangle',
          vol: 0.11,
        })
      );
      return;
    }

    if (preset === 'gala-fanfare') {
      // ~3.8s triumphant brass & shimmer fanfare
      this.scheduleBassHit(ctx, now, 130.81, 0.5);
      this.scheduleBassHit(ctx, now + 0.82, 130.81, 0.9);

      const brassMelody = [
        { freq: 523.25, delay: 0.0, dur: 0.16 }, // C5
        { freq: 523.25, delay: 0.18, dur: 0.14 }, // C5
        { freq: 659.25, delay: 0.34, dur: 0.18 }, // E5
        { freq: 783.99, delay: 0.54, dur: 0.22 }, // G5
        { freq: 1046.5, delay: 0.82, dur: 2.6 }, // C6 grand sustain
        { freq: 783.99, delay: 0.82, dur: 2.6 }, // G5
        { freq: 659.25, delay: 0.82, dur: 2.6 }, // E5
        { freq: 523.25, delay: 0.82, dur: 2.6 }, // C5
      ];
      brassMelody.forEach((n) =>
        this.scheduleNote(ctx, {
          freq: n.freq,
          start: now + n.delay,
          dur: n.dur,
          type: 'sawtooth',
          vol: 0.055,
          filterHz: 2400,
        })
      );

      // Shimmering celebration bells
      const bells = [1046.5, 1318.5, 1567.98, 2093.0, 1567.98, 2093.0];
      bells.forEach((freq, idx) => {
        this.scheduleNote(ctx, {
          freq,
          start: now + 1.15 + idx * 0.24,
          dur: 0.95,
          type: 'sine',
          vol: 0.07,
        });
      });
      return;
    }

    if (preset === 'grand-orchestra') {
      // ~5.2s Grand Prize ceremonial fanfare
      this.scheduleBassHit(ctx, now, 130.81, 0.45);
      this.scheduleBassHit(ctx, now + 0.45, 146.83, 0.45);
      this.scheduleBassHit(ctx, now + 0.95, 164.81, 0.5);
      this.scheduleBassHit(ctx, now + 1.48, 130.81, 1.4);

      const phrases = [
        // Opening call
        { freq: 392.0, delay: 0.0, dur: 0.22 }, // G4
        { freq: 523.25, delay: 0.22, dur: 0.22 }, // C5
        { freq: 659.25, delay: 0.45, dur: 0.24 }, // E5
        { freq: 783.99, delay: 0.7, dur: 0.24 }, // G5
        { freq: 880.0, delay: 0.95, dur: 0.26 }, // A5
        { freq: 987.77, delay: 1.21, dur: 0.26 }, // B5
        // Grand climax chord (C6 major)
        { freq: 1046.5, delay: 1.48, dur: 3.4 },
        { freq: 783.99, delay: 1.48, dur: 3.4 },
        { freq: 659.25, delay: 1.48, dur: 3.4 },
        { freq: 523.25, delay: 1.48, dur: 3.4 },
        { freq: 261.63, delay: 1.48, dur: 3.4 },
      ];
      phrases.forEach((n) =>
        this.scheduleNote(ctx, {
          freq: n.freq,
          start: now + n.delay,
          dur: n.dur,
          type: 'sawtooth',
          vol: 0.052,
          filterHz: 2200,
        })
      );

      // Sparkling chime cascade after climax
      const cascade = [1046.5, 1318.5, 1567.98, 2093.0, 2637.02, 2093.0, 1567.98, 2093.0];
      cascade.forEach((freq, idx) => {
        this.scheduleNote(ctx, {
          freq,
          start: now + 1.85 + idx * 0.28,
          dur: 1.2,
          type: 'triangle',
          vol: 0.065,
        });
      });
      return;
    }

    // 'festival-chime' (~4.2s upbeat sparkling celebration)
    this.scheduleBassHit(ctx, now, 130.81, 0.5);
    this.scheduleBassHit(ctx, now + 0.72, 164.81, 0.5);
    this.scheduleBassHit(ctx, now + 1.44, 130.81, 1.0);

    const arpeggio = [
      523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98,
      1174.66, 1396.91, 1760.0, 1567.98, 1318.5, 1046.5,
      1567.98, 2093.0,
    ];
    arpeggio.forEach((freq, idx) => {
      this.scheduleNote(ctx, {
        freq,
        start: now + idx * 0.14,
        dur: idx === arpeggio.length - 1 ? 2.1 : 0.45,
        type: 'triangle',
        vol: 0.09,
      });
    });

    // Warm sustaining pad underneath
    [261.63, 329.63, 392.0, 523.25].forEach((freq) => {
      this.scheduleNote(ctx, {
        freq,
        start: now + 1.44,
        dur: 2.6,
        type: 'sine',
        vol: 0.065,
      });
    });
  }
}

export const stageAudio = new StageAudioEngine();
