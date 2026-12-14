/** Clavier (positions physiques : fonctionne en AZERTY comme en QWERTY), manette et tactile. */
export class Input {
  constructor() {
    this.keys = new Set();
    this.touch = { left: false, right: false, gas: false, brake: false };
    this.steer = 0;
    this.onAction = () => {};
    const actions = { KeyC: 'camera', KeyR: 'reset', KeyM: 'mute', KeyP: 'pause', Escape: 'pause', Enter: 'start' };
    addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat && actions[e.code]) this.onAction(actions[e.code]);
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    for (const el of document.querySelectorAll('[data-touch]')) {
      const name = el.dataset.touch;
      const set = (v) => (e) => { e.preventDefault(); this.touch[name] = v; el.classList.toggle('on', v); };
      el.addEventListener('pointerdown', set(true));
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, set(false));
    }
  }

  /** Écrit les commandes du joueur dans `out`. */
  read(dt, out) {
    const k = this.keys, t = this.touch;
    let throttle = k.has('ArrowUp') || k.has('KeyW') || t.gas ? 1 : 0;
    let brake = k.has('ArrowDown') || k.has('KeyS') || t.brake ? 1 : 0;
    let dir = (k.has('ArrowLeft') || k.has('KeyA') || t.left ? 1 : 0) - (k.has('ArrowRight') || k.has('KeyD') || t.right ? 1 : 0);
    let handbrake = k.has('Space');
    let analog = false;

    const pad = navigator.getGamepads ? [...navigator.getGamepads()].find((p) => p && p.connected) : null;
    if (pad) {
      const ax = pad.axes[0] || 0;
      if (Math.abs(ax) > 0.08) { dir = -Math.sign(ax) * Math.abs(ax) ** 1.6; analog = true; }
      throttle = Math.max(throttle, pad.buttons[7]?.value || 0);
      brake = Math.max(brake, pad.buttons[6]?.value || 0);
      handbrake = handbrake || !!pad.buttons[0]?.pressed;
    }
    if (analog) this.steer = dir;
    else {
      // Lissage du clavier : braquage progressif, retour au centre plus rapide
      const rate = dir === 0 || Math.sign(dir) !== Math.sign(this.steer) ? 6 : 3.2;
      this.steer += Math.min(rate * dt, Math.max(-rate * dt, dir - this.steer));
    }
    out.throttle = throttle; out.brake = brake; out.steer = this.steer; out.handbrake = handbrake;
  }
}
