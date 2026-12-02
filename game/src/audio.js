// Thistledown Garden — synthesised sound effects.
// One clear job: every sound is made with the Web Audio API at run time,
// so the game ships no audio files and makes no network request.

export class SoundFX {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  ensure() {
    if (!this.context) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (Ctor) this.context = new Ctor();
      } catch {
        this.context = null;
      }
    }
    if (this.context && this.context.state === 'suspended') {
      this.context.resume().catch(() => {});
    }
    return this.context;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, gain, when = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, gain, freq = 1200) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start(t0);
  }

  plant() {
    this.tone(520, 0.09, 'sine', 0.12);
    this.tone(780, 0.12, 'sine', 0.1, 0.06);
  }

  water() {
    this.noise(0.28, 0.14, 900);
    this.tone(300, 0.15, 'sine', 0.05, 0.05);
  }

  harvest() {
    this.tone(660, 0.1, 'triangle', 0.14);
    this.tone(880, 0.14, 'triangle', 0.14, 0.08);
    this.tone(1320, 0.18, 'triangle', 0.1, 0.16);
  }

  clear() {
    this.noise(0.12, 0.1, 500);
    this.tone(220, 0.1, 'square', 0.05);
  }

  error() {
    this.tone(140, 0.16, 'square', 0.07);
  }

  heartLost() {
    this.tone(392, 0.16, 'sawtooth', 0.08);
    this.tone(262, 0.3, 'sawtooth', 0.08, 0.14);
  }

  dayEnd() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.11, i * 0.09));
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.11, i * 0.16));
  }
}
