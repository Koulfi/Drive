// Sprites procéduraux : squelette animé par poses, rastérisé en pixel art
// (5 tons par matière, tramage, contours teintés) avec costumes détaillés et tissus animés.
const W = 224, H = 200, OX = 112, OY = 184;
const D2R = Math.PI / 180;

function abgr(r, g, b) { return (255 << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255); }
function tones(hex, k = 1) {
  const r = ((hex >> 16) & 255) * k, g = ((hex >> 8) & 255) * k, b = (hex & 255) * k;
  const w = (v, a) => v + (255 - v) * a;
  // reflet, clair, base, ombre, ombre profonde, contour
  return [abgr(w(r, 0.62), w(g, 0.62), w(b, 0.55)), abgr(w(r, 0.28), w(g, 0.26), w(b, 0.22)), abgr(r, g, b),
    abgr(r * 0.64, g * 0.55, b * 0.72), abgr(r * 0.4, g * 0.32, b * 0.5), abgr(r * 0.2, g * 0.14, b * 0.28)];
}
const INK = abgr(20, 12, 28), WHITE = abgr(255, 255, 255), MOUTH = abgr(120, 24, 30);

/** Prépare les matières d'un personnage (tons avant / tons assombris pour les membres arrière). */
export function makeMaterials(colors) {
  const m = {};
  for (const k in colors) m[k] = { f: tones(colors[k]), b: tones(colors[k], 0.74) };
  return m;
}

// ---------- Poses (angles en degrés : 0 = vers le bas, 90 = vers l'avant, 180 = vers le haut) ----------
const mk = (t, h, af, ab, lf, lb, o = {}) => ({ t, h, af, ab, lf, lb, ...o });
const CL = [[85, -5], [20, -85]]; // jambes accroupies
export const POSES = {
  stance: mk(6, 0, [35, 125], [-15, 95], [22, -8], [-10, -30]),
  crouch: mk(30, -22, [40, 130], [0, 100], ...CL),
  launch: mk(-2, -6, [70, 150], [-40, 50], [8, 4], [-6, -14], { air: 1, hy: 2 }),
  jumpUp: mk(5, 0, [25, 115], [-25, 80], [62, -22], [30, -55], { air: 1 }),
  jumpFall: mk(2, -5, [60, 140], [-50, 30], [40, 8], [8, -32], { air: 1 }),
  tuck: mk(34, 10, [50, 110], [30, 100], [104, -18], [88, -38], { air: 1, hy: -4 }),
  landing: mk(26, -16, [50, 120], [-30, 60], [70, -12], [14, -70]),
  lpW: mk(4, 0, [0, 118], [-18, 98], [22, -8], [-10, -30]),
  lp: mk(12, 0, [83, 89], [-26, 102], [25, -8], [-11, -33]),
  hpW: mk(-6, 2, [34, 124], [-62, 48], [20, -8], [-8, -28]),
  hp: mk(27, -9, [-38, 62], [87, 92], [38, -3], [-24, -48]),
  lkW: mk(-5, 0, [25, 115], [-30, 70], [74, -24], [-4, -10]),
  lk: mk(-14, 4, [18, 108], [-44, 56], [80, 86], [-4, -8]),
  hkW: mk(6, 0, [30, 120], [-30, 70], [4, 0], [66, -44]),
  hk: mk(-31, 11, [-14, 86], [-64, 16], [-6, 2], [108, 115]),
  clp: mk(30, -22, [81, 89], [0, 100], ...CL),
  chpW: mk(36, -20, [30, 120], [-38, 36], ...CL),
  chp: mk(2, -13, [8, 98], [154, 174], [40, -10], [-5, -35]),
  clk: mk(14, -10, [30, 115], [-20, 60], [68, 74], [20, -85]),
  chk: mk(-28, 15, [-25, 12], [-52, -22], [88, -10], [73, 79]),
  jp: mk(24, -8, [52, 62], [-32, 78], [52, -30], [20, -62], { air: 1 }),
  jk: mk(-11, 6, [12, 100], [-54, 38], [67, 72], [40, -74], { air: 1 }),
  dive: mk(28, -20, [-30, 40], [-60, -10], [38, 40], [70, -60], { air: 1 }),
  blockS: mk(-4, 10, [55, 165], [45, 160], [22, -8], [-10, -30]),
  blockC: mk(20, -8, [55, 165], [45, 160], ...CL),
  hitHi: mk(-23, -26, [-34, 26], [-56, -24], [8, -17], [-27, -47]),
  hitLo: mk(33, 26, [44, 84], [22, 72], [20, -20], [-20, -50]),
  hitC: mk(6, -26, [-22, 38], [-42, -2], ...CL),
  airhit: mk(-66, -18, [100, 80], [62, 40], [72, 50], [50, 22], { air: 1, hy: -8 }),
  lying: mk(-90, 0, [93, 88], [85, 95], [88, 90], [86, 84], { air: 1, hy: -32 }),
  kip: mk(-70, 20, [40, 20], [20, 0], [150, 138], [140, 126], { air: 1, hy: -28 }),
  getup: mk(42, -20, [12, 22], [-10, 2], ...CL),
  throw: mk(20, -6, [76, 96], [70, 101], [36, 0], [-20, -46]),
  slam: mk(46, -20, [30, 20], [20, 10], [50, -6], [-30, -60]),
  fbW: mk(-9, 0, [-32, 30], [-48, 8], [30, -5], [-20, -45]),
  fb: mk(23, -10, [85, 92], [79, 97], [44, 0], [-32, -54]),
  riseW: mk(28, -10, [-24, 58], [-10, 80], [70, -10], [10, -70]),
  rise: mk(-7, -14, [169, 177], [-24, 68], [58, -38], [2, 8], { air: 1 }),
  spin: mk(-18, 8, [100, 112], [-100, -112], [92, 90], [5, -5], { air: 1, hy: -3 }),
  rush: mk(43, -26, [30, 110], [-10, 90], [44, -10], [-38, -58]),
  axeW: mk(-12, 6, [20, 110], [-40, 50], [150, 156], [0, -4]),
  axe: mk(20, -10, [10, 100], [-40, 40], [62, 56], [-8, -14]),
  hamW: mk(-14, -10, [166, 178], [160, 172], [20, -8], [-12, -32]),
  ham: mk(40, -24, [52, 40], [46, 34], [46, -6], [-30, -56]),
  splash: mk(74, -60, [110, 130], [100, 120], [40, -40], [10, -70], { air: 1, hy: -6 }),
  tele: mk(18, -14, [70, 150], [60, 140], [30, -14], [-14, -40]),
  win: mk(0, -8, [172, 178], [-10, 12], [8, 2], [-8, -2]),
  win2: mk(-4, -10, [150, 178], [-14, 20], [8, 2], [-8, -2]),
  backdash: mk(-12, 6, [30, 120], [-20, 90], [34, 12], [-12, -34], { air: 1, hy: -3 }),
  superW: mk(-14, -8, [-44, 66], [-58, 36], [32, -6], [-26, -50]),
};

const L = { th: 19, sh: 19, to: 27, ua: 13, fa: 13, head: 8.5 };

export function hipHeight(p, s) {
  if (p.hip !== undefined) return p.hip;
  if (p.air) return (40 + (p.hy || 0)) * s;
  const r = (p.rot || 0);
  const h = (l) => L.th * Math.cos((l[0] + r) * D2R) + L.sh * Math.cos((l[1] + r) * D2R);
  return (Math.max(h(p.lf), h(p.lb)) + 3) * s;
}
const mix = (a, b, k) => a + (b - a) * k;
const mix2 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];

/** Interpole (ou extrapole si k > 1) deux poses ; la rotation globale prend le plus court chemin. */
export function lerpPose(a, b, k, s = 1) {
  if (k === 0) return a;
  if (k === 1) return b;
  let ra = a.rot || 0, rb = b.rot || 0;
  while (rb - ra > 180) rb -= 360;
  while (rb - ra < -180) rb += 360;
  return {
    t: mix(a.t, b.t, k), h: mix(a.h, b.h, k), af: mix2(a.af, b.af, k), ab: mix2(a.ab, b.ab, k),
    lf: mix2(a.lf, b.lf, k), lb: mix2(a.lb, b.lb, k), rot: mix(ra, rb, k),
    hip: mix(hipHeight(a, s), hipHeight(b, s), k), air: k < 0.5 ? a.air : b.air,
  };
}

// Chaîne souple (bandeau, queue de cheval, ceinture) : suit son point d'attache avec inertie.
class Chain {
  constructor(n, len) { this.n = n; this.len = len; this.p = null; }
  update(ax, ay, mx, my, gx, gy, step) {
    if (!this.p) { this.p = []; for (let i = 0; i <= this.n; i++) this.p.push({ x: ax + gx * i * 4, y: ay + i * this.len, ox: ax, oy: ay + i * this.len }); }
    const P = this.p;
    P[0].x = ax; P[0].y = ay;
    for (let i = 1; i <= this.n; i++) {
      const q = P[i];
      if (step) {
        const vx = (q.x - q.ox) * 0.84, vy = (q.y - q.oy) * 0.84;
        q.ox = q.x - 0; q.oy = q.y - 0;
        q.x += vx - mx * 0.9 + gx; q.y += vy - my * 0.9 + gy;
        q.ox -= mx * 0.9; q.oy -= my * 0.9;
      }
      const dx = q.x - P[i - 1].x, dy = q.y - P[i - 1].y, d = Math.hypot(dx, dy) || 1;
      q.x = P[i - 1].x + (dx / d) * this.len; q.y = P[i - 1].y + (dy / d) * this.len;
    }
    return P;
  }
}

export class Sprite {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W; this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d');
    this.img = this.ctx.createImageData(W, H);
    this.buf = new Uint32Array(this.img.data.buffer);
    this.ox = OX; this.oy = OY;
    this.chains = {};
    this.joints = { hf: [0, 0], hb: [0, 0], ff: [0, 0], fb: [0, 0] };
  }

  // Capsule effilée ombrée. o.clip : masque ; o.decal : détail peint sur le corps existant, sans contour.
  cap(x0, y0, x1, y1, r0, r1, pal, o) {
    const buf = this.buf, flash = this.flash, clip = o && o.clip, decal = o && o.decal;
    const R = Math.max(r0, r1) + 2;
    const xa = Math.max(0, Math.floor(Math.min(x0, x1) - R)), xb = Math.min(W - 1, Math.ceil(Math.max(x0, x1) + R));
    const ya = Math.max(0, Math.floor(Math.min(y0, y1) - R)), yb = Math.min(H - 1, Math.ceil(Math.max(y0, y1) + R));
    const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1;
    for (let y = ya; y <= yb; y++)
      for (let x = xa; x <= xb; x++) {
        let t = ((x - x0) * dx + (y - y0) * dy) / len2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = x - (x0 + dx * t), ey = y - (y0 + dy * t), r = r0 + (r1 - r0) * t;
        const d2 = ex * ex + ey * ey, i = y * W + x;
        if (d2 > (r + 1) * (r + 1)) continue;
        if (clip && !clip(x, y)) continue;
        if (decal) { if (d2 <= r * r && buf[i] !== 0 && buf[i] !== INK) buf[i] = flash ? WHITE : pal[decal]; continue; }
        if (d2 > r * r) { buf[i] = pal[5]; continue; }
        if (flash) { buf[i] = WHITE; continue; }
        const l = (-ex * 0.55 - ey * 0.83) / (r || 1);
        buf[i] = l > 0.74 ? pal[0] : l > 0.3 ? pal[1] : l > -0.22 ? pal[2] : l > -0.42 ? (((x + y) & 1) ? pal[2] : pal[3]) : l > -0.8 ? pal[3] : pal[4];
      }
  }

  // Trait d'un pixel peint uniquement sur le corps (plis, muscles, coutures)
  seg(x0, y0, x1, y1, col) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n);
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const i = y * W + x;
      if (this.buf[i] !== 0) this.buf[i] = this.flash ? WHITE : col;
    }
  }

  chain(name, n, len, ax, ay, gx, gy) {
    const c = this.chains[name] || (this.chains[name] = new Chain(n, len));
    return c.update(ax, ay, this.mx, this.my, gx, gy, this.step);
  }

  drawChain(P, r0, r1, pal) {
    for (let i = 1; i < P.length; i++) {
      const k0 = (i - 1) / (P.length - 1), k1 = i / (P.length - 1);
      this.cap(P[i - 1].x, P[i - 1].y, P[i].x, P[i].y, r0 + (r1 - r0) * k0, r0 + (r1 - r0) * k1, pal);
    }
  }

  /**
   * Rend le personnage `ch` dans la pose `p` (tourné vers la droite).
   * o : { flash, time, expr (0 neutre, 1 attaque, 2 touché, 3 victoire), mx, my (déplacement local), step }.
   */
  render(ch, p, o = {}) {
    const buf = this.buf, s = ch.scale, bw = ch.bulk, m = ch.mat, st = ch.style, kind = st.kind;
    buf.fill(0);
    this.flash = !!o.flash; this.mx = o.mx || 0; this.my = o.my || 0; this.step = o.step !== false;
    const expr = o.expr || 0, rot = p.rot || 0;
    const V = (a, l) => { const r = (a + rot) * D2R; return [Math.sin(r) * l * s, Math.cos(r) * l * s]; };
    const hipX = OX, hipY = OY - hipHeight(p, s);
    const ta = (p.t + rot) * D2R, tx = Math.sin(ta), ty = -Math.cos(ta), fx = Math.cos(ta), fy = Math.sin(ta);
    const at = (d, f = 0) => [hipX + (tx * d + fx * f) * s, hipY + (ty * d + fy * f) * s]; // point le long du torse
    const C = (a, b, r0, r1, pal, opt) => this.cap(a[0], a[1], b[0], b[1], r0 * s, r1 * s, pal, opt);
    const lp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const waist = at(10), chest = at(L.to - 6), neck = at(L.to - 1), shoulder = at(L.to - 4.5);
    const ha = (p.t + p.h + rot) * D2R, hr = L.head * s;
    const hu = [Math.sin(ha), -Math.cos(ha)], hf = [Math.cos(ha), Math.sin(ha)];           // haut / avant de la tête
    const head = [neck[0] + hu[0] * (hr + 1.5 * s), neck[1] + hu[1] * (hr + 1.5 * s)];
    const hp = (u, v) => [head[0] + (hf[0] * u - hu[0] * v) * hr, head[1] + (hf[1] * u - hu[1] * v) * hr]; // repère de la tête (v vers le bas)
    const hl = (x, y) => { const dx = (x - head[0]) / hr, dy = (y - head[1]) / hr; return [dx * hf[0] + dy * hf[1], -(dx * hu[0] + dy * hu[1])]; };

    const leg = (l, side, off) => {
      const h0 = [hipX + fx * off * s, hipY + fy * off * s], k = V(l[0], L.th), a = V(l[1], L.sh);
      const knee = [h0[0] + k[0], h0[1] + k[1]], ank = [knee[0] + a[0], knee[1] + a[1]];
      const flat = Math.abs(l[1] + rot) < 50 && Math.abs(rot) < 40, f = V(flat ? 90 - rot : l[1] + 55, 7);
      const toe = [ank[0] + f[0], ank[1] + f[1]];
      const P = m.pants[side], S = m.skin[side], SH = m.shoes[side], T = m.trim[side];
      this.joints[side === 'f' ? 'ff' : 'fb'] = [toe[0] - OX, toe[1] - OY];
      if (kind === 'gi') {
        C(knee, ank, 5 * bw, 6 * bw, P);
        C(h0, knee, 6.8 * bw, 5.6 * bw, P);
        this.seg(...lp(knee, ank, 0.9), ...lp(knee, ank, 0.9).map((v, i) => v + (i ? 0 : 5 * s)), P[4]);
        C(ank, toe, 3.3, 2.9, S);
        this.seg(toe[0] - 1, toe[1], toe[0] + 1, toe[1] - 2, S[4]);
      } else if (kind === 'street') {
        C(knee, ank, 4.6 * bw, 3.6 * bw, S);
        C(lp(knee, ank, 0.42), ank, 4.7 * bw, 4.1 * bw, SH);
        C(lp(knee, ank, 0.4), lp(knee, ank, 0.46), 4.9 * bw, 4.9 * bw, T);
        C(h0, lp(h0, knee, 0.74), 6.4 * bw, 5.6 * bw, P);
        C(lp(h0, knee, 0.74), knee, 5.2 * bw, 4.8 * bw, S);
        C(knee, knee, 4.6 * bw, 4.6 * bw, T);                       // genouillère
        C(ank, toe, 3.6, 3.1, SH);
        this.seg(ank[0] - 3 * s, ank[1] + 3.6 * s, toe[0] + 2 * s, toe[1] + 3.2 * s, T[1]);
      } else if (kind === 'brute') {
        C(knee, ank, 5.4 * bw, 4.6 * bw, P);
        C(lp(knee, ank, 0.52), ank, 5 * bw, 4.6 * bw, SH);
        C(lp(knee, ank, 0.5), lp(knee, ank, 0.56), 5.3 * bw, 5.3 * bw, T);
        C(h0, knee, 7.2 * bw, 5.9 * bw, P);
        C(lp(h0, knee, 0.4), lp(h0, knee, 0.62), 3.4 * bw, 3.4 * bw, P, { decal: 3 });  // poche
        C(ank, toe, 4.1, 3.6, SH);
        this.seg(ank[0] - 4 * s, ank[1] + 4.2 * s, toe[0] + 3 * s, toe[1] + 3.8 * s, SH[5]);
      } else {
        C(lp(knee, ank, 0.7), ank, 3.6 * bw, 3.3 * bw, m.belt[side]);    // bandes de cheville
        for (const q of [0.78, 0.9]) C(lp(knee, ank, q), lp(knee, ank, q), 3.8 * bw, 3.8 * bw, m.belt[side], { decal: 3 });
        C(knee, lp(knee, ank, 0.72), 6.6 * bw, 6.9 * bw, P);
        C(h0, knee, 7.6 * bw, 7 * bw, P);
        this.seg(...lp(h0, knee, 0.2), ...lp(knee, ank, 0.7), P[4]);     // pli du hakama
        C(ank, toe, 3.3, 2.8, SH);
        this.seg(ank[0] - 2 * s, ank[1] + 3.2 * s, toe[0] + 2 * s, toe[1] + 3 * s, T[3]);
      }
    };

    const arm = (a, side, off) => {
      const s0 = [shoulder[0] + fx * off * s, shoulder[1] + fy * off * s], e = V(a[0], L.ua), f = V(a[1], L.fa);
      const el = [s0[0] + e[0], s0[1] + e[1]], wr = [el[0] + f[0], el[1] + f[1]];
      const fist = lp(el, wr, 1.2);
      const S = m.skin[side], T = m.top[side], G = m.glove[side], TR = m.trim[side];
      this.joints[side === 'f' ? 'hf' : 'hb'] = [fist[0] - OX, fist[1] - OY];
      if (kind === 'monk') {
        C(el, lp(el, wr, 0.85), 5 * bw, 7 * bw, T);                      // manche évasée
        C(lp(el, wr, 0.82), lp(el, wr, 0.86), 7.1 * bw, 7.1 * bw, TR, { decal: 2 });
        C(s0, el, 5 * bw, 5 * bw, T);
        C(lp(el, wr, 0.95), fist, 3.3, 3.5, S);
        return;
      }
      C(el, wr, 4.3 * bw, 3.4 * bw, S);
      C(s0, el, 4.8 * bw, 4.2 * bw, kind === 'street' ? T : S);
      C(lp(s0, el, 0.45), lp(s0, el, 0.5), 5 * bw, 5 * bw, S, { decal: 1 });                     // relief du biceps
      C(s0, s0, 5.5 * bw, 5.5 * bw, kind === 'brute' ? S : T);                                   // épaule
      if (kind === 'street') C(lp(s0, el, 0.9), el, 4.6 * bw, 4.6 * bw, TR);
      if (kind === 'brute') {
        C(lp(s0, el, 0.55), lp(s0, el, 0.62), 5 * bw, 5 * bw, m.belt[side], { decal: 3 });       // tatouage
        C(lp(el, wr, 0.5), wr, 3.9 * bw, 3.7 * bw, TR);                                          // bandages
      } else C(lp(el, wr, 0.78), wr, 3.8 * bw, 3.8 * bw, kind === 'gi' ? G : TR);
      C(wr, fist, 4, 4.3, G);
      this.seg(fist[0] - 1, fist[1] - 3 * s, fist[0] + 2 * s, fist[1] - 3 * s, G[0]);
    };

    // ----- Éléments derrière le corps -----
    const back = hp(-0.95, -0.25);
    if (st.hair === 'tail') this.drawChain(this.chain('tail', 4, 5.2 * s, back[0], back[1] - 2 * s, -0.5, 0.55), 4.2 * s, 1.6 * s, m.hair.b);
    if (st.hair === 'hat') this.drawChain(this.chain('queue', 3, 4.6 * s, back[0] + 2, back[1] + 3 * s, -0.4, 0.6), 2.6 * s, 1.2 * s, m.hair.b);
    if (st.band) for (const k of [0, 1]) this.drawChain(this.chain('band' + k, 3, (4.2 + k) * s, back[0], back[1] - k * 1.5, -0.55, 0.32 + k * 0.14), 1.5, 1, m.band.b);
    arm(p.ab, 'b', -2.2);
    leg(p.lb, 'b', -2.6);
    leg(p.lf, 'f', 2);

    // ----- Torse -----
    const TOP = m.top.f, SK = m.skin.f;
    const hip = [hipX, hipY];
    if (kind === 'street') {
      C(hip, waist, 6.6 * bw, 6.2 * bw, m.pants.f);
      C(waist, chest, 6.2 * bw, 8.4 * bw, SK);
      C(at(17), chest, 7.6 * bw, 8.8 * bw, TOP);
      this.seg(...at(16, -6), ...at(17, 8), TOP[4]);
      C(at(L.to - 3, 3), at(L.to - 1, 4.5), 2.6, 2, m.trim.f);          // col
      this.seg(...at(12, 5), ...at(13, 5), SK[4]);                      // nombril
    } else if (kind === 'brute') {
      C(hip, waist, 7 * bw, 6.8 * bw, m.pants.f);
      C(waist, chest, 6.8 * bw, 9.2 * bw, SK);
      this.seg(...at(19, 1), ...at(18, 9), SK[3]); this.seg(...at(18.5, 1), ...at(17.5, 9), SK[4]);   // pectoraux
      for (const d of [11, 14.5]) this.seg(...at(d, 3), ...at(d, 7.5), SK[3]);                          // abdominaux
      this.seg(...at(10, 5.5), ...at(17, 5.5), SK[3]);
      C(at(L.to - 3, 5), at(9, -6), 1.7, 1.7, m.belt.f, { decal: 3 });  // sangle en bandoulière
      this.seg(...at(22, 6), ...at(24.5, 3), MOUTH);                    // cicatrice
    } else {
      C(hip, waist, 6.8 * bw, 6.4 * bw, TOP);
      C(waist, chest, 6.4 * bw, 8.8 * bw, TOP);
      if (kind === 'gi') {
        C(at(L.to - 3, 4.5), at(13, 3.5), 3.4, 1.4, SK, { decal: 2 });  // ouverture du kimono
        C(at(L.to - 6, 5), at(L.to - 8, 5.5), 1.8, 1.4, SK, { decal: 3 });
        this.seg(...at(L.to - 1, 1), ...at(12, 2), TOP[4]); this.seg(...at(L.to - 1, 8), ...at(12, 5), TOP[3]);
      } else {
        this.seg(...at(L.to - 1, 6), ...at(11, -3), m.trim.f[2]); this.seg(...at(L.to - 2, 6), ...at(10, -3), TOP[4]);  // croisé de la robe
      }
    }
    // Ceinture, nœud et pans flottants
    const along = (x, y) => Math.abs((x - hipX) * tx + (y - hipY) * ty - 8.5 * s) < 2.4 * s;
    C(at(7), at(10), 7.4 * bw, 7 * bw, m.belt.f, { clip: along });
    const knot = at(8.5, 6.2 * bw);
    if (kind === 'gi' || kind === 'monk') {
      for (const k of [0, 1]) this.drawChain(this.chain('belt' + k, 3, (4 + k) * s, knot[0], knot[1], 0.1 - k * 0.25, 0.7), 1.7, 1.2, m.belt.f);
      C(knot, knot, 2.2, 2.2, m.belt.f);
    } else C(knot, knot, 2, 2, m.trim.f);                               // boucle

    // ----- Cou et tête -----
    C(neck, lp(neck, head, 0.5), 3.4 * bw, 3.2 * bw, SK);
    if (kind === 'monk') for (let i = 0; i < 6; i++) { const b = at(L.to - 2.5 - Math.sin(i / 5 * Math.PI) * 3.5, -4 + i * 2.4); C(b, b, 1.3, 1.3, i % 2 ? m.trim.f : m.belt.f); } // chapelet
    const jaw = hp(0.28, 0.48);
    this.cap(jaw[0], jaw[1], jaw[0], jaw[1], hr * 0.62, hr * 0.62, SK);
    this.cap(head[0], head[1], head[0], head[1], hr, hr, SK);
    this.seg(...hp(-0.25, 0.1), ...hp(-0.25, 0.35), SK[3]);            // oreille
    const HR = m.hair.f;
    if (st.hair === 'spiky') {
      this.cap(head[0], head[1], head[0], head[1], hr + 0.7, hr + 0.7, HR, { clip: (x, y) => { const [u, v] = hl(x, y); return v < -0.3 - u * 0.35 || u < -0.5; } });
      for (const [u, v, a, l] of [[0.3, -0.85, 150, 7], [-0.15, -0.95, 178, 8], [-0.6, -0.8, -150, 7], [-0.9, -0.4, -120, 6]]) {
        const b = hp(u, v), d = V(a + p.t + p.h, l); this.cap(b[0], b[1], b[0] + d[0], b[1] + d[1], 3.2 * s, 0.8, HR);
      }
    } else if (st.hair === 'tail') {
      this.cap(head[0], head[1], head[0], head[1], hr + 0.8, hr + 0.8, HR, { clip: (x, y) => { const [u, v] = hl(x, y); return v < -0.15 - u * 0.5 || u < -0.35; } });
      const fr = hp(0.55, -0.5); this.cap(fr[0], fr[1], ...hp(0.85, 0.05), 2.6 * s, 1, HR);      // mèche
      this.seg(...hp(-0.5, -0.8), ...hp(0.2, -0.85), HR[0]);
      this.seg(...hp(0.02, 0.5), ...hp(0.02, 0.62), m.trim.f[1]);                                 // boucle d'oreille
    } else if (st.hair === 'bald') {
      const mo = hp(-0.1, -0.98); this.cap(mo[0], mo[1], ...hp(-0.75, -0.6), 2.4 * s, 1.6 * s, HR);  // crête
      this.cap(jaw[0], jaw[1], jaw[0], jaw[1], hr * 0.66, hr * 0.66, HR, { clip: (x, y) => { const [u, v] = hl(x, y); return v > 0.42 && u > -0.2; } }); // barbe
      this.seg(...hp(0.55, -0.45), ...hp(0.8, 0.1), SK[0]);                                       // balafre
    } else {
      const b0 = hp(-1.5, -0.32), b1 = hp(1.6, -0.32), top = hp(0, -1.5);
      this.cap(b0[0], b0[1], b1[0], b1[1], 1.5, 1.5, HR);                                         // bord du chapeau
      this.cap(...lp(b0, b1, 0.14), ...lp(b0, b1, 0.86), 2.6 * s, 2.6 * s, HR, { clip: (x, y) => hl(x, y)[1] < -0.3 });
      this.cap(...lp(b0, b1, 0.3), ...lp(b0, b1, 0.7), 5 * s, 5 * s, HR, { clip: (x, y) => hl(x, y)[1] < -0.3 });
      this.cap(top[0], top[1], ...hp(0, -1.0), 1.2, 3.4 * s, HR);
      this.seg(...hp(-1.2, -0.42), ...hp(1.3, -0.42), HR[3]); this.seg(...hp(-0.7, -0.75), ...hp(0.8, -0.75), HR[3]);
      this.seg(...hp(0.1, -0.2), ...hp(0.3, 0.75), m.belt.f[3]);                                  // jugulaire
    }
    if (st.band) {
      this.cap(head[0], head[1], head[0], head[1], hr, hr, m.band.f, { clip: (x, y) => { const v = hl(x, y)[1]; return v >= -0.58 && v < -0.2; } });
      this.seg(...hp(-0.9, -0.3), ...hp(0.9, -0.3), m.band.f[3]);
    }
    if (!this.flash) { // visage
      const px = (u, v, c) => { const q = hp(u, v), i = Math.round(q[1]) * W + Math.round(q[0]); if (buf[i] !== 0) buf[i] = c; };
      const nose = hp(1.02, 0.18); buf[Math.round(nose[1]) * W + Math.round(nose[0])] = SK[2];
      px(0.92, 0.3, SK[3]);
      if (expr === 2) { px(0.35, 0.02, INK); px(0.5, 0.06, INK); px(0.65, 0.02, INK); }          // yeux fermés
      else { px(0.36, 0.0, WHITE); px(0.36, 0.12, WHITE); px(0.52, 0.0, INK); px(0.52, 0.12, INK); px(0.64, 0.0, INK); px(0.64, 0.12, INK); }
      const by = st.band ? -0.14 : -0.24, ang = expr === 1 ? 0.1 : 0;
      if (st.hair !== 'hat') { px(0.3, by - ang, INK); px(0.45, by, INK); px(0.6, by + ang, INK); px(0.74, by + ang * 1.6, INK); }
      if (expr === 1 || expr === 2) { px(0.55, 0.52, MOUTH); px(0.7, 0.52, MOUTH); px(0.55, 0.66, MOUTH); px(0.7, 0.64, INK); }
      else if (expr === 3) { px(0.5, 0.52, INK); px(0.64, 0.58, INK); px(0.78, 0.5, INK); }
      else { px(0.56, 0.54, SK[4]); px(0.7, 0.54, SK[4]); }
    }
    arm(p.af, 'f', 2.4);
    this.ctx.putImageData(this.img, 0, 0);
    return this.canvas;
  }
}
