/** Son synthétisé (Web Audio) : moteur, crissement des pneus, vent. */
export class GameAudio {
  constructor() { this.ctx = null; this.muted = false; }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);

    // Moteur : deux oscillateurs + sous-harmonique, filtrés selon la charge
    this.engFilter = ctx.createBiquadFilter();
    this.engFilter.type = 'lowpass';
    this.engGain = ctx.createGain();
    this.engGain.gain.value = 0;
    this.engFilter.connect(this.engGain).connect(this.master);
    this.osc = [['sawtooth', 1, 0.5], ['square', 0.5, 0.35], ['sawtooth', 1.506, 0.22]].map(([type, mult, g]) => {
      const o = ctx.createOscillator(); o.type = type;
      const gn = ctx.createGain(); gn.gain.value = g;
      o.connect(gn).connect(this.engFilter); o.start();
      return { o, mult };
    });

    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = (type, freq, q) => {
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(f).connect(g).connect(this.master); src.start();
      return { f, g };
    };
    this.squeal = noise('bandpass', 1500, 9);
    this.wind = noise('lowpass', 420, 0.5);
    this.gravel = noise('lowpass', 180, 0.7);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  update(car, active) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, k = 0.05;
    const f = (car.rpm / 60) * 3; // 6 cylindres
    for (const { o, mult } of this.osc) o.frequency.setTargetAtTime(f * mult, t, 0.03);
    const thr = car.throttleOut || 0;
    this.engFilter.frequency.setTargetAtTime(500 + car.rpm * 0.28 + thr * 2600, t, k);
    this.engGain.gain.setTargetAtTime(active ? 0.1 + thr * 0.16 + (car.rpm / 8000) * 0.05 : 0, t, k);
    const road = car.onRoad ? 1 : 0;
    this.squeal.g.gain.setTargetAtTime(active ? car.slide * 0.22 * road : 0, t, k);
    this.squeal.f.frequency.setTargetAtTime(1300 + car.slide * 500, t, k);
    this.wind.g.gain.setTargetAtTime(active ? Math.min(0.3, (car.speed / 90) ** 2 * 0.35) : 0, t, k);
    this.gravel.g.gain.setTargetAtTime(active && !car.onRoad ? Math.min(0.5, car.speed / 40) : 0, t, k);
  }
}
