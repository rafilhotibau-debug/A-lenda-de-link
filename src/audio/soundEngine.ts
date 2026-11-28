import { OcarinaNoteId, OCARINA_NOTE_META } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureCtx();
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playOcarinaNote(note: OcarinaNoteId, duration = 0.42): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const freq = OCARINA_NOTE_META[note].freq;
    const now = ctx.currentTime;

    // Warm flute-like dual oscillator + gentle vibrato
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.08, now);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.5, now);
    lfoGain.gain.setValueAtTime(3.2, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.045);
    gain.gain.setValueAtTime(0.19, now + duration * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    osc1.stop(now + duration + 0.02);
    osc2.stop(now + duration + 0.02);
    lfo.stop(now + duration + 0.02);
  }

  public playSongSuccess(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const start = ctx.currentTime + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.34);
    });
  }

  public playSwordSlash(comboStep = 0): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Noise burst filtered for blade whoosh
    const bufferSize = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseFreq = 900 + comboStep * 280;
    filter.frequency.setValueAtTime(baseFreq * 1.6, now);
    filter.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.15);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playSpinAttack(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.42);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public playShieldParry(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    [880, 1340, 2120].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.14 / (i + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    });
  }

  public playEnemyHit(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.14);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playPlayerHurt(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(95, now + 0.22);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playRupee(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [987.77, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.15, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.2);
    });
  }

  public playHeart(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 739.99, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.14, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.22);
    });
  }

  public playChestFanfare(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sequence = [
      { f: 440, t: 0, d: 0.14 },
      { f: 466.16, t: 0.14, d: 0.14 },
      { f: 493.88, t: 0.28, d: 0.14 },
      { f: 523.25, t: 0.44, d: 0.55 },
    ];
    sequence.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      gain.gain.setValueAtTime(0.18, now + n.t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    });
  }

  public playPotBreak(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.5);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1100;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public playZTarget(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046.5, now);
    osc.frequency.exponentialRampToValueAtTime(1567.98, now + 0.08);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playRoll(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playJump(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(430, now + 0.11);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playFairyChime(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1174.66, 1567.98, 2093.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      gain.gain.setValueAtTime(0.09, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.38);
    });
  }

  public playDialogueAdvance(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.05);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playIntroMotif(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Nostalgic warm harp & ocarina intro cadence
    const melody = [
      { f: 587.33, t: 0.0, d: 0.9 },
      { f: 440.0, t: 0.7, d: 0.8 },
      { f: 523.25, t: 1.4, d: 1.1 },
      { f: 493.88, t: 2.4, d: 0.9 },
      { f: 392.0, t: 3.2, d: 1.2 },
      { f: 440.0, t: 4.5, d: 1.4 },
      { f: 587.33, t: 6.0, d: 1.0 },
      { f: 659.25, t: 6.9, d: 1.3 },
      { f: 587.33, t: 8.2, d: 1.5 },
    ];
    melody.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      gain.gain.setValueAtTime(0.001, now + n.t);
      gain.gain.exponentialRampToValueAtTime(0.11, now + n.t + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.04);
    });
  }

  public playCharacterVoiceCue(cue: CharacterVoiceCue): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const tone = (
      freq: number,
      endFreq: number,
      delay: number,
      dur: number,
      type: OscillatorType,
      vol: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + delay + dur);
      }
      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.exponentialRampToValueAtTime(vol, now + delay + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    switch (cue) {
      case 'navi':
        tone(1396.91, 1760, 0, 0.09, 'sine', 0.065);
        tone(2093, 2349.32, 0.055, 0.11, 'sine', 0.055);
        break;
      case 'saria':
        tone(783.99, 880, 0, 0.08, 'triangle', 0.07);
        tone(987.77, 1046.5, 0.07, 0.11, 'sine', 0.065);
        break;
      case 'zelda':
        tone(523.25, 523.25, 0, 0.16, 'sine', 0.055);
        tone(659.25, 659.25, 0.04, 0.16, 'sine', 0.055);
        tone(783.99, 783.99, 0.08, 0.18, 'triangle', 0.05);
        break;
      case 'malon':
        tone(587.33, 659.25, 0, 0.09, 'triangle', 0.07);
        tone(739.99, 880, 0.075, 0.11, 'triangle', 0.065);
        break;
      case 'ruto':
        tone(880, 1244.51, 0, 0.09, 'sine', 0.065);
        tone(1046.5, 1479.98, 0.065, 0.11, 'sine', 0.06);
        break;
      case 'impa':
        tone(392, 349.23, 0, 0.11, 'triangle', 0.07);
        tone(523.25, 493.88, 0.06, 0.12, 'sine', 0.055);
        break;
      case 'nabooru':
        tone(440, 554.37, 0, 0.09, 'sawtooth', 0.04);
        tone(587.33, 659.25, 0.07, 0.11, 'triangle', 0.06);
        break;
      case 'sheik':
        tone(659.25, 659.25, 0, 0.12, 'triangle', 0.055);
        tone(493.88, 493.88, 0.06, 0.15, 'sine', 0.055);
        break;
      case 'deku':
        tone(110, 82.41, 0, 0.22, 'triangle', 0.095);
        tone(164.81, 130.81, 0.05, 0.18, 'sine', 0.065);
        break;
      case 'darunia':
        tone(146.83, 196, 0, 0.1, 'sawtooth', 0.05);
        tone(196, 130.81, 0.07, 0.14, 'triangle', 0.085);
        break;
      case 'talon':
        tone(220, 185, 0, 0.13, 'triangle', 0.075);
        tone(196, 174.61, 0.09, 0.13, 'sine', 0.065);
        break;
      case 'kaepora':
        tone(415.3, 369.99, 0, 0.09, 'sine', 0.075);
        tone(329.63, 293.66, 0.1, 0.14, 'sine', 0.08);
        break;
      case 'rauru':
        tone(261.63, 261.63, 0, 0.2, 'sine', 0.06);
        tone(392, 392, 0.04, 0.2, 'triangle', 0.05);
        break;
      case 'ganondorf':
        tone(130.81, 116.54, 0, 0.2, 'sawtooth', 0.05);
        tone(185, 174.61, 0.04, 0.18, 'triangle', 0.06);
        break;
      case 'ganon':
        tone(92.5, 65.41, 0, 0.24, 'sawtooth', 0.065);
        tone(138.59, 98, 0.03, 0.22, 'square', 0.04);
        break;
      case 'legend':
        tone(440, 440, 0, 0.15, 'sine', 0.05);
        tone(587.33, 587.33, 0.05, 0.17, 'triangle', 0.05);
        break;
      case 'narrator':
        tone(293.66, 329.63, 0, 0.14, 'triangle', 0.055);
        break;
      case 'sacred':
        tone(587.33, 880, 0, 0.16, 'sine', 0.06);
        break;
      default:
        tone(493.88, 554.37, 0, 0.09, 'sine', 0.05);
        break;
    }
  }
}

export type CharacterVoiceCue =
  | 'navi'
  | 'saria'
  | 'zelda'
  | 'malon'
  | 'ruto'
  | 'impa'
  | 'nabooru'
  | 'sheik'
  | 'deku'
  | 'darunia'
  | 'talon'
  | 'kaepora'
  | 'rauru'
  | 'ganondorf'
  | 'ganon'
  | 'narrator'
  | 'legend'
  | 'sacred'
  | 'neutral';

export const soundEngine = new SoundEngine();
