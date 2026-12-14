/** Clavier (positions physiques), manettes et commandes tactiles pour deux joueurs. */
const MAP = [
  { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], a: ['KeyU'], b: ['KeyI'], c: ['KeyJ'], d: ['KeyK'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], a: ['Numpad4', 'KeyO'], b: ['Numpad5', 'KeyP'], c: ['Numpad1', 'KeyL'], d: ['Numpad2', 'Semicolon'] },
];
const NAMES = ['left', 'right', 'up', 'down', 'a', 'b', 'c', 'd'];

export class Input {
  constructor() {
    this.keys = new Set(); this.touch = {}; this.prev = [{}, {}]; this.taps = new Set();
    addEventListener('keydown', (e) => {
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      if (!e.repeat) this.taps.add(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    // Croix tactile : direction selon la position du doigt
    const pad = document.getElementById('pad');
    if (pad) {
      const set = (e) => {
        e.preventDefault();
        const r = pad.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, dz = r.width * 0.13;
        this.touch.left = dx < -dz; this.touch.right = dx > dz; this.touch.up = dy < -dz * 1.5; this.touch.down = dy > dz;
      };
      const clear = () => { this.touch.left = this.touch.right = this.touch.up = this.touch.down = false; };
      pad.addEventListener('pointerdown', (e) => { pad.setPointerCapture(e.pointerId); set(e); });
      pad.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') set(e); });
      for (const ev of ['pointerup', 'pointercancel']) pad.addEventListener(ev, clear);
    }
    for (const el of document.querySelectorAll('[data-k]')) {
      const k = el.dataset.k;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.touch[k] = true; if (k === 'ok') this.taps.add('Enter'); el.classList.add('on'); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, () => { this.touch[k] = false; el.classList.remove('on'); });
    }
  }

  /** État des commandes du joueur i. solo : le joueur 1 peut aussi utiliser les flèches. */
  player(i, solo = false) {
    const o = {}, maps = solo ? [MAP[0], { left: MAP[1].left, right: MAP[1].right, up: MAP[1].up, down: MAP[1].down }] : [MAP[i]];
    for (const n of NAMES) o[n] = maps.some((m) => m[n] && m[n].some((c) => this.keys.has(c) || this.taps.has(c))) || (i === 0 && !!this.touch[n]);
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter((p) => p && p.connected) : [];
    const pad = pads[i];
    if (pad) {
      const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0, b = (n) => !!(pad.buttons[n] && pad.buttons[n].pressed);
      o.left ||= ax < -0.5 || b(14); o.right ||= ax > 0.5 || b(15); o.up ||= ay < -0.6 || b(12); o.down ||= ay > 0.5 || b(13);
      o.a ||= b(2); o.b ||= b(3); o.c ||= b(0); o.d ||= b(1); o.start = b(9);
    }
    return o;
  }

  /** Appuis « frais » pour les menus : { up, down, left, right, ok, back } par joueur. */
  menu(i, solo = false) {
    const cur = this.player(i, solo), prev = this.prev[i], e = {};
    for (const n of ['up', 'down', 'left', 'right']) e[n] = cur[n] && !prev[n];
    e.ok = ['a', 'b', 'c', 'd', 'start'].some((n) => cur[n] && !prev[n]) || (i === 0 && (this.taps.has('Enter') || this.taps.has('Space')));
    e.back = i === 0 && (this.taps.has('Escape') || this.taps.has('Backspace'));
    this.prev[i] = cur;
    return e;
  }

  tapped(code) { return this.taps.has(code); }
  endFrame() { this.taps.clear(); }
}
