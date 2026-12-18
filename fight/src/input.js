/** Clavier (positions physiques), manettes et commandes tactiles pour deux joueurs. */
const MAP = [
  { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], a: ['KeyU'], b: ['KeyI'], c: ['KeyJ'], d: ['KeyK'], taunt:['KeyF'], dodge:['KeyQ','ShiftLeft'], sp: ['Space', 'KeyH'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], a: ['Numpad4', 'KeyO'], b: ['Numpad5', 'KeyP'], c: ['Numpad1', 'KeyL'], d: ['Numpad2', 'Semicolon'], taunt:['KeyN'], dodge:['NumpadAdd'], sp: ['Numpad0', 'ShiftRight', 'Slash'] },
];
const DIRS = ['left', 'right', 'up', 'down'], BTNS = ['a', 'b', 'c', 'd', 'sp', 'fury', 'tag', 'dodge', 'taunt'];
const SX = [1, 1, 0, -1, -1, -1, 0, 1], SY = [0, 1, 1, 1, 0, -1, -1, -1];

/**
 * Convertit un vecteur de manche en l'une des 8 directions.
 * Zone morte à hystérésis et secteurs « collants » : la direction ne papillonne pas
 * quand le pouce se trouve à la limite entre deux secteurs.
 */
export function eightWay(dx, dy, dead, st) {
  const m = Math.hypot(dx, dy);
  if (m < (st.on ? dead * 0.72 : dead)) { st.on = false; st.x = st.y = 0; return st; }
  const ang = Math.atan2(dy, dx);
  let i = (Math.round(ang / (Math.PI / 4)) + 8) % 8;
  if (st.on) {
    let diff = ang - st.i * (Math.PI / 4);
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    if (Math.abs(diff) < Math.PI / 8 + 0.16) i = st.i;   // marge de 9° avant de changer de secteur
  }
  st.on = true; st.i = i; st.x = SX[i]; st.y = SY[i];
  return st;
}

export class Input {
  constructor() {
    this.keys = new Map();            // code -> instant de l'appui (pour départager gauche/droite)
    this.touch = {}; this.prev = [{}, {}]; this.taps = new Set(); this.clock = 0;
    this.stick = { on: false, x: 0, y: 0 }; this.padSt = [{ on: false }, { on: false }];
    addEventListener('keydown', (e) => {
      if(e.target.closest?.('dialog')||((e.code==='Enter'||e.code==='Space')&&e.target.closest?.('button')))return;
      if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Slash') e.preventDefault();
      if (!e.repeat) { this.taps.add(e.code); this.keys.set(e.code, ++this.clock); }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.reset());
    this.initTouch();
  }

  // Manche tactile flottant : il se centre là où le pouce se pose
  initTouch() {
    const zone = document.getElementById('stickzone'), base = document.getElementById('stick'), knob = document.getElementById('knob');
    if (zone) {
      const R = 44;
      let id = null, ox = 0, oy = 0;
      const place = (x, y) => { const r=zone.getBoundingClientRect(),margin=56; ox=Math.max(r.left+margin,Math.min(r.right-margin,x));oy=Math.max(r.top+margin,Math.min(r.bottom-margin,y));base.style.left = `${ox}px`; base.style.top = `${oy}px`; };
      this.cancelStick=()=>{if(id!==null&&zone.hasPointerCapture(id))zone.releasePointerCapture(id);id=null;base.style.left='';base.style.top='';base.classList.remove('on');};
      const move = (e) => {
        let dx = e.clientX - ox, dy = e.clientY - oy;
        const m = Math.hypot(dx, dy);
        if (m > R * 1.5) { ox += dx * (1 - (R * 1.5) / m); oy += dy * (1 - (R * 1.5) / m); place(ox, oy); dx = e.clientX - ox; dy = e.clientY - oy; } // la base suit un pouce qui s'éloigne
        const k = Math.min(1, R / (Math.hypot(dx, dy) || 1));
        knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
        eightWay(dx, dy, R * 0.3, this.stick);
      };
      const end = (e) => {
        if (e.pointerId !== id) return;
        id = null; this.stick.on = false; this.stick.x = this.stick.y = 0;
        knob.style.transform = ''; base.classList.remove('on');
      };
      zone.addEventListener('pointerdown', (e) => {
        if (id !== null) return;
        e.preventDefault(); id = e.pointerId; zone.setPointerCapture(id);
        ox = e.clientX; oy = e.clientY; place(ox, oy); base.classList.add('on'); move(e);
      });
      zone.addEventListener('pointermove', (e) => { if (e.pointerId === id) { e.preventDefault(); move(e); } });
      zone.addEventListener('lostpointercapture', end); zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    }
    for (const el of document.querySelectorAll('[data-k]')) {
      const k = el.dataset.k;
      el.addEventListener('pointerdown', e => {
        e.preventDefault();
        if(this.touch[k]!=null)return;
        this.touch[k]=e.pointerId;
        // A complete tap may fit between two simulation ticks.
        this.taps.add(k==='ok'?'Enter':'touch:'+k);
        el.classList.add('on');el.setPointerCapture(e.pointerId);
      });
      for (const ev of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(ev, e => {
        if(this.touch[k]!==e.pointerId)return;
        delete this.touch[k];el.classList.remove('on');
      });
    }
  }

  reset() { this.cancelStick?.(); this.keys.clear(); this.taps.clear(); this.touch = {}; this.prev = [{}, {}]; this.stick.on = false; this.stick.x = this.stick.y = 0; document.querySelectorAll('.on').forEach(el => el.classList.remove('on')); const knob = document.getElementById('knob'); if (knob) knob.style.transform = ''; }

  held(codes) { let t = 0; for (const c of codes || []) { const v = this.keys.get(c) || (this.taps.has(c) ? this.clock : 0); if (v > t) t = v; } return t; }

  /** État des commandes du joueur i. solo : le joueur 1 peut aussi utiliser les flèches. */
  player(i, solo = false) {
    const o = {}, maps = solo ? [MAP[0], { left: MAP[1].left, right: MAP[1].right, up: MAP[1].up, down: MAP[1].down }] : [MAP[i]];
    const t = {};
    for (const n of [...DIRS, ...BTNS]) t[n] = Math.max(...maps.map((m) => this.held(m[n])));
    // Directions opposées enfoncées ensemble : la dernière pressée l'emporte
    o.left = t.left > 0 && t.left > t.right; o.right = t.right > 0 && t.right > t.left;
    o.up = t.up > 0 && t.up > t.down; o.down = t.down > 0 && t.down > t.up;
    for (const n of BTNS) o[n] = t[n] > 0;
    // A release and a new press can both fall between two fixed ticks.
    // Preserve the fresh edge even when the previous sample was also down.
    if(this.taps.size)o.pressed=BTNS.filter(n=>
      MAP[i][n]?.some(code=>this.taps.has(code))||i===0&&this.taps.has('touch:'+n));
    if (i === 0) {
      const s = this.stick;
      if (s.on) { o.left = s.x < 0; o.right = s.x > 0; o.up = s.y < 0; o.down = s.y > 0; }
      for (const n of BTNS) o[n] ||= this.touch[n]!=null||this.taps.has('touch:'+n);
    }
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter((p) => p && p.connected) : [];
    const pad = pads[i];
    if (pad) {
      const b = (n) => !!(pad.buttons[n] && pad.buttons[n].pressed);
      const dx = (b(15) ? 1 : 0) - (b(14) ? 1 : 0), dy = (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
      const s = dx || dy ? { on: true, x: dx, y: dy } : eightWay(pad.axes[0] || 0, pad.axes[1] || 0, 0.42, this.padSt[i]);
      if (s.on) { o.left = s.x < 0; o.right = s.x > 0; o.up = s.y < 0; o.down = s.y > 0; }
      o.taunt ||= b(10);o.dodge ||= b(8);o.a ||= b(2); o.b ||= b(3); o.c ||= b(0); o.d ||= b(1); o.sp ||= b(5) || b(7); o.fury ||= b(4) || b(6); o.start = b(9); o.tag = b(11);
    }
    return o;
  }

  /** Appuis « frais » pour les menus : { up, down, left, right, ok, back } par joueur. */
  menu(i, solo = false) {
    const cur = this.player(i, solo), prev = this.prev[i], e = {};
    for (const n of DIRS) e[n] = cur[n] && !prev[n];
    e.ok = ['a', 'b', 'c', 'd', 'sp', 'start'].some((n) => cur[n] && !prev[n]) || (i === 0 && this.taps.has('Enter'));
    e.back = i === 0 && (this.taps.has('Escape') || this.taps.has('Backspace'));
    this.prev[i] = cur;
    return e;
  }

  tapped(code) { return this.taps.has(code); }
  endFrame() { this.taps.clear(); }
}
