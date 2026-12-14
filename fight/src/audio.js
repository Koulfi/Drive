/** Bruitages et musique synthétisés (Web Audio), dans l'esprit des puces sonores d'arcade. */
export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.musicOn = false; }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.out = this.ctx.createGain(); this.out.gain.value = 0.5; this.out.connect(this.ctx.destination);
    const n = this.ctx.sampleRate, b = (this.noiseBuf = this.ctx.createBuffer(1, n, n)), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }

  toggleMute() { this.muted = !this.muted; if (this.ctx) this.out.gain.value = this.muted ? 0 : 0.5; return this.muted; }

  tone(type, f0, f1, dur, vol, at = 0) {
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + 0.02);
  }

  noise(type, freq, dur, vol, at = 0, f1) {
    const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }

  play(name) {
    if (!this.ctx || this.muted) return;
    const T = (...a) => this.tone(...a), N = (...a) => this.noise(...a);
    switch (name) {
      case 'hitL': N('bandpass', 1400, 0.07, 0.5); T('sine', 200, 70, 0.08, 0.5); break;
      case 'hitH': N('lowpass', 2600, 0.16, 0.7); T('sine', 150, 40, 0.2, 0.8); T('square', 90, 40, 0.1, 0.2); break;
      case 'block': T('square', 880, 520, 0.05, 0.16); N('highpass', 3000, 0.05, 0.25); break;
      case 'whoosh': N('bandpass', 500, 0.1, 0.16, 0, 1900); break;
      case 'special': T('sawtooth', 220, 760, 0.18, 0.18); N('bandpass', 900, 0.15, 0.15, 0, 2600); break;
      case 'fireball': T('sawtooth', 980, 180, 0.32, 0.2); N('bandpass', 2200, 0.3, 0.2, 0, 500); break;
      case 'super': [220, 277, 330, 440, 554, 660, 880].forEach((f, i) => T('sawtooth', f, f * 1.02, 0.16, 0.16, i * 0.07)); N('lowpass', 400, 0.7, 0.3, 0, 5000); break;
      case 'ko': T('sine', 220, 36, 1.0, 0.8); N('lowpass', 3000, 0.6, 0.6, 0, 200); T('square', 440, 60, 0.7, 0.12); break;
      case 'thud': T('sine', 95, 38, 0.14, 0.7); N('lowpass', 500, 0.08, 0.3); break;
      case 'round': [392, 523, 659].forEach((f, i) => T('square', f, f, 0.12, 0.14, i * 0.12)); break;
      case 'fight': T('square', 784, 784, 0.1, 0.16); T('square', 1047, 1047, 0.3, 0.16, 0.1); break;
      case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => T('square', f, f, 0.13, 0.14, i * 0.11)); break;
      case 'move': T('square', 660, 660, 0.04, 0.1); break;
      case 'ok': T('square', 660, 660, 0.06, 0.12); T('square', 990, 990, 0.1, 0.12, 0.06); break;
    }
  }

  /** Boucle musicale : basse, mélodie pentatonique et batterie, planifiées en avance. */
  music(on) {
    if (!this.ctx || on === this.musicOn) return;
    this.musicOn = on;
    clearInterval(this.timer);
    if (!on) return;
    const step = 60 / 148 / 2, c = this.ctx;
    const bass = [45, 45, 57, 45, 45, 57, 45, 52, 41, 41, 53, 41, 41, 53, 41, 48, 43, 43, 55, 43, 43, 55, 43, 50, 40, 40, 52, 40, 43, 55, 47, 52];
    const lead = [69, 0, 72, 74, 0, 76, 0, 74, 72, 0, 69, 0, 67, 69, 0, 0, 74, 0, 76, 79, 0, 81, 0, 79, 76, 0, 74, 76, 0, 72, 71, 0,
      69, 0, 72, 74, 0, 76, 0, 79, 81, 0, 79, 0, 76, 74, 0, 0, 79, 0, 76, 74, 0, 72, 0, 71, 69, 0, 71, 72, 74, 76, 79, 83];
    const hz = (m) => 440 * 2 ** ((m - 69) / 12);
    let i = 0, next = c.currentTime + 0.1;
    this.timer = setInterval(() => {
      while (next < c.currentTime + 0.25) {
        const at = next - c.currentTime;
        if (!this.muted) {
          this.tone('triangle', hz(bass[i % 32]), hz(bass[i % 32]), step * 0.9, 0.26, at);
          const l = lead[i % 64]; if (l) this.tone('square', hz(l), hz(l), step * 1.3, 0.055, at);
          if (i % 4 === 0) this.tone('sine', 130, 40, 0.1, 0.4, at);
          if (i % 8 === 4) this.noise('bandpass', 1800, 0.09, 0.2, at);
          if (i % 2 === 1) this.noise('highpass', 7000, 0.03, 0.07, at);
        }
        i++; next += step;
      }
    }, 60);
  }
}
