import { renderIllustrated } from './art.js';
// Sprites procéduraux haute définition : squelette animé par poses, corps modelé par profils
// anatomiques (muscles, vêtements), ombrage en 7 tons avec lumière de contre-jour, contours
// calculés, visages détaillés et tissus animés. Rendu à 2× la résolution du jeu.
export const RES = 2;
const W = 448, H = 416, OX = 224, OY = 384;
const D2R = Math.PI / 180;
const LX = 0.46, LY = -0.62, LZ = 0.635;      // lumière : en haut, devant, vers le spectateur

function abgr(r, g, b) { return (255 << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255); }
function hsl2rgb(h, s, l) {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}
function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
const toward = (h, target, amt) => { let d = ((target - h + 540) % 360) - 180; return h + Math.sign(d) * Math.min(Math.abs(d), amt); };

export const PALS = [null];
/** Rampe de 7 tons : reflet, clair, éclairé, base, ombre, ombre profonde, contour. Les ombres tirent vers le violet. */
function ramp(hex, k = 1) {
  const [h, s, l0] = rgb2hsl((hex >> 16) & 255, (hex >> 8) & 255, hex & 255), l = l0 * k;
  const up = [0.52, 0.3, 0.13], dn = [0.8, 0.6, 0.3];
  const pal = [];
  for (let i = 0; i < 3; i++) pal.push(abgr(...hsl2rgb(toward(h, 50, 7 - i * 2), s * (i === 0 ? 0.72 : 0.92), l + (1 - l) * up[i])));
  pal.push(abgr(...hsl2rgb(h, s, l)));
  for (let i = 0; i < 3; i++) pal.push(abgr(...hsl2rgb(toward(h, 262, 7 + i * 6), Math.min(1, s * 1.1 + 0.04), l * dn[i])));
  pal.id = PALS.length; PALS.push(pal);
  return pal;
}
/** Matières d'un personnage : tons avant (f) et tons assombris pour le côté éloigné (b). */
export function makeMaterials(colors) {
  const m = { f: {}, b: {} };
  for (const k in colors) { m.f[k] = ramp(colors[k]); m.b[k] = ramp(colors[k], 0.76); }
  return m;
}
const WHITE = abgr(255, 255, 255), INK = abgr(22, 14, 30), EYEW = abgr(244, 244, 238), LIP = abgr(134, 40, 44);

// ---------- Poses (angles en degrés : 0 = vers le bas, 90 = vers l'avant, 180 = vers le haut) ----------
const mk = (t, h, af, ab, lf, lb, o = {}) => ({ t, h, af, ab, lf, lb, ...o });
const CL = [[88, -4], [22, -88]]; // jambes accroupies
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
  clk: mk(14, -10, [30, 115], [-20, 60], [68, 74], [22, -88]),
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
  lying: mk(-90, 0, [93, 88], [85, 95], [88, 90], [86, 84], { air: 1, hy: -37 }),
  kip: mk(-70, 20, [40, 20], [20, 0], [150, 138], [140, 126], { air: 1, hy: -32 }),
  getup: mk(42, -20, [12, 22], [-10, 2], ...CL),
  throw: mk(20, -6, [76, 96], [70, 101], [36, 0], [-20, -46]),
  slam: mk(46, -20, [30, 20], [20, 10], [50, -6], [-30, -60]),
  fbW: mk(-9, 0, [-32, 30], [-48, 8], [30, -5], [-20, -45]),
  fb: mk(23, -10, [85, 92], [79, 97], [44, 0], [-32, -54]),
  toss: mk(18, -8, [112, 124], [-30, 60], [36, -2], [-24, -48]),
  lob: mk(-10, -14, [150, 168], [140, 160], [14, -2], [-10, -22]),
  riseW: mk(28, -10, [-24, 58], [-10, 80], [70, -10], [10, -70]),
  rise: mk(-7, -14, [169, 177], [-24, 68], [58, -38], [2, 8], { air: 1 }),
  knee: mk(-10, -4, [60, 150], [40, 140], [96, -20], [-6, -12], { air: 1, hy: -2 }),
  elbow: mk(18, -6, [118, 20], [-30, 80], [30, -6], [-18, -40]),
  spin: mk(-18, 8, [100, 112], [-100, -112], [92, 90], [5, -5], { air: 1, hy: -3 }),
  rush: mk(43, -26, [30, 110], [-10, 90], [44, -10], [-38, -58]),
  fly: mk(78, -62, [92, 94], [-80, -86], [-76, -80], [-84, -90], { air: 1, hy: -6 }),
  slide: mk(-52, 40, [-30, 30], [-60, -20], [84, 88], [60, 10], { air: 1, hy: -30 }),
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

// Longueurs du squelette (pixels du jeu, pour un gabarit de taille 1 ≈ 100 px : environ 7,5 têtes)
const L = { th: 24, sh: 23, to: 30, ua: 15, fa: 14, head: 14.6 };
const DEF = { bulk: 1, muscle: 1, leg: 1, arm: 1, head: 1, torso: 1 };

export function hipHeight(p, ch) {
  if (p.hip !== undefined) return p.hip;
  const s = ch.scale, b = ch.build || DEF;
  if (p.air) return (46 + (p.hy || 0)) * s;
  const r = p.rot || 0;
  const h = (l) => (L.th * Math.cos((l[0] + r) * D2R) + L.sh * Math.cos((l[1] + r) * D2R)) * b.leg;
  return (Math.max(h(p.lf), h(p.lb)) + 3.4) * s;
}
const mix = (a, b, k) => a + (b - a) * k;
const mix2 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];

/** Interpole (ou extrapole si k > 1) deux poses ; la rotation globale prend le plus court chemin. */
export function lerpPose(a, b, k, ch) {
  if (k === 0) return a;
  if (k === 1) return b;
  let ra = a.rot || 0, rb = b.rot || 0;
  while (rb - ra > 180) rb -= 360;
  while (rb - ra < -180) rb += 360;
  return {
    t: mix(a.t, b.t, k), h: mix(a.h, b.h, k), af: mix2(a.af, b.af, k), ab: mix2(a.ab, b.ab, k),
    lf: mix2(a.lf, b.lf, k), lb: mix2(a.lb, b.lb, k), rot: mix(ra, rb, k),
    hip: mix(hipHeight(a, ch), hipHeight(b, ch), k), air: k < 0.5 ? a.air : b.air,
  };
}

// Chaîne souple (écharpe, cape, cravate, ceinture) : suit son point d'attache avec inertie.
class Chain {
  constructor(n, len) { this.n = n; this.len = len; this.p = null; }
  update(ax, ay, mx, my, gx, gy, step) {
    if (!this.p) { this.p = []; for (let i = 0; i <= this.n; i++) this.p.push({ x: ax + gx * i * 6, y: ay + i * this.len, ox: ax + gx * i * 6, oy: ay + i * this.len }); }
    const P = this.p;
    P[0].x = ax; P[0].y = ay;
    for (let i = 1; i <= this.n; i++) {
      const q = P[i];
      if (step) {
        const vx = (q.x - q.ox) * 0.86, vy = (q.y - q.oy) * 0.86;
        q.ox = q.x - mx * 0.92; q.oy = q.y - my * 0.92;
        q.x += vx - mx * 0.92 + gx; q.y += vy - my * 0.92 + gy;
      }
      const dx = q.x - P[i - 1].x, dy = q.y - P[i - 1].y, d = Math.hypot(dx, dy) || 1;
      q.x = P[i - 1].x + (dx / d) * this.len; q.y = P[i - 1].y + (dy / d) * this.len;
    }
    return P;
  }
}

// Profils anatomiques : demi-largeurs avant (F) et arrière (B) le long de chaque segment.
const A = {
  chestF: [6.0, 9.0, 9.8, 8.4, 7.0], chestB: [5.6, 7.6, 7.8, 6.8, 6.0],
  pelvF: [6.8, 6.9, 6.2, 4.8], pelvB: [6.0, 7.6, 7.0, 5.0],
  uaF: [4.5, 5.1, 5.3, 4.4, 3.8], uaB: [4.4, 4.9, 4.4, 3.9, 3.6],
  faF: [4.0, 4.6, 4.0, 3.2, 2.8], faB: [3.8, 4.2, 3.6, 3.0, 2.7],
  thF: [7.2, 8.0, 7.4, 6.2, 5.2], thB: [7.0, 7.0, 6.2, 5.4, 4.8],
  shF: [4.8, 4.6, 4.0, 3.4, 3.0], shB: [4.8, 6.1, 5.4, 4.0, 3.0],
  headF: [0.27, 0.42, 0.46, 0.44, 0.45, 0.545, 0.44, 0.41, 0.25], headB: [0.3, 0.5, 0.56, 0.54, 0.46, 0.34, 0.22, 0.14, 0.08],
  bump: [0.25, 1, 1, 0.55, 0.2],
};

export class Sprite {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W; this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d');
    // Allocate the procedural rasterizer only if an illustrated atlas is unavailable.
    this.img = null;
    this.ox = OX / RES; this.oy = OY / RES; this.w = W / RES; this.h = H / RES;
    this.chains = {};
    this.joints = { hf: [0, 0], hb: [0, 0], ff: [0, 0], fb: [0, 0] };
  }

  /**
   * Segment modelé : de (ax,ay) à (bx,by), demi-largeurs pf (côté avant) et pb (côté arrière).
   * o.paint(t,w) : matière selon la position ; o.shade(t,w) : décalage de ton (plis, muscles) ;
   * o.c0/o.c1 : arrondi des extrémités ; o.shadow : assombrit ce qui se trouve dessous (ombre portée).
   */
  limb(ax, ay, bx, by, pf, pb, pal, o = {}) {
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 0.001, ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
    const n = pf.length - 1;
    let rm = 0; for (let i = 0; i <= n; i++) rm = Math.max(rm, pf[i], pb[i]);
    const e0 = ((pf[0] + pb[0]) / 2) * (o.c0 ?? 1), e1 = ((pf[n] + pb[n]) / 2) * (o.c1 ?? 1), R = rm + Math.max(e0, e1) + 1;
    const xa = Math.max(1, Math.floor(Math.min(ax, bx) - R)), xb = Math.min(W - 2, Math.ceil(Math.max(ax, bx) + R));
    const ya = Math.max(1, Math.floor(Math.min(ay, by) - R)), yb = Math.min(H - 2, Math.ceil(Math.max(ay, by) + R));
    const grp = this.g, ord = ++this.ordN, paint = o.paint, shade = o.shade, PAL = this.pal, TONE = this.tone, GRP = this.grp, ORD = this.ord;
    for (let y = ya; y <= yb; y++)
      for (let x = xa; x <= xb; x++) {
        const px = x + 0.5 - ax, py = y + 0.5 - ay, al = px * ux + py * uy, c = px * nx + py * ny;
        let t = al / len, an = 0, rf, rb;
        if (t < 0) { if (e0 <= 0) continue; an = al / e0; if (an < -1) continue; rf = pf[0]; rb = pb[0]; t = 0; }
        else if (t > 1) { if (e1 <= 0) continue; an = (al - len) / e1; if (an > 1) continue; rf = pf[n]; rb = pb[n]; t = 1; }
        else { const f = t * n, i = Math.min(n - 1, f | 0), k = f - i; rf = pf[i] + (pf[i + 1] - pf[i]) * k; rb = pb[i] + (pb[i + 1] - pb[i]) * k; }
        const r = c >= 0 ? rf : rb;
        if (r <= 0) continue;
        const w = c / r, q = w * w + an * an;
        if (q > 1) continue;
        const i = y * W + x;
        if (o.shadow) { if (PAL[i] && GRP[i] !== grp && TONE[i] < 5) TONE[i]++; continue; }
        const z = Math.sqrt(1 - q), lx = nx * w + ux * an, ly = ny * w + uy * an;
        const d = lx * LX + ly * LY + z * LZ;
        let tn = d > 0.9 ? 0 : d > 0.66 ? 1 : d > 0.36 ? 2 : d > 0.06 ? 3 : d > -0.28 ? 4 : 5;
        if (tn >= 4 && lx * -0.78 + ly * -0.42 > 0.74) tn = 2;        // liseré de contre-jour
        if (shade) { tn += shade(t, w); tn = tn < 0 ? 0 : tn > 5 ? 5 : tn; }
        const p = (paint && paint(t, w)) || pal;
        PAL[i] = p.id; TONE[i] = tn; GRP[i] = grp; ORD[i] = ord;
      }
  }

  /** Polygone plein (capes, pans de tissu). shade(x,y) : décalage de ton pour les plis. */
  poly(pts, pal, tone = 3, shade) {
    let ya = H, yb = 0;
    for (const p of pts) { ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
    const grp = this.g, ord = ++this.ordN;
    for (let y = Math.max(1, Math.floor(ya)); y <= Math.min(H - 2, Math.ceil(yb)); y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= y + 0.5) !== (b[1] <= y + 0.5)) xs.push(a[0] + ((y + 0.5 - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.max(1, Math.round(xs[k])); x < Math.min(W - 1, Math.round(xs[k + 1])); x++) {
          const i = y * W + x, tn = tone + (shade ? shade(x, y) : 0);
          this.pal[i] = pal.id; this.tone[i] = tn < 0 ? 0 : tn > 5 ? 5 : tn; this.grp[i] = grp; this.ord[i] = ord;
        }
    }
  }

  dot(x, y, pal, tone) { x = Math.round(x); y = Math.round(y); if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return; const i = y * W + x; if (this.pal[i]) { this.pal[i] = pal.id; this.tone[i] = tone; } }
  line(x0, y0, x1, y1, pal, tone) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let k = 0; k <= n; k++) this.dot(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, pal, tone); }
  disc(x, y, r, pal, o) { this.limb(x, y, x + 0.01, y, [r, r], [r, r], pal, o); }

  chain(name, n, len, ax, ay, gx, gy) {
    const c = this.chains[name] || (this.chains[name] = new Chain(n, len));
    return c.update(ax, ay, this.mx, this.my, gx, gy, this.step);
  }

  /** Dessine une chaîne comme un ruban effilé. */
  ribbon(P, r0, r1, pal, o) {
    for (let i = 1; i < P.length; i++) {
      const k0 = (i - 1) / (P.length - 1), k1 = i / (P.length - 1), a = r0 + (r1 - r0) * k0, b = r0 + (r1 - r0) * k1;
      this.limb(P[i - 1].x, P[i - 1].y, P[i].x, P[i].y, [a, b], [a, b], pal, o);
    }
  }

  /**
   * Rend le personnage `ch` (matières `mat`) dans la pose `p`, tourné vers la droite.
   * o : { flash, time, expr (0 neutre, 1 attaque, 2 touché, 3 victoire), mx, my (déplacement local), step }.
   */
  render(ch, mat, p, o = {}) {
    if (renderIllustrated(this, ch, mat, p, o)) return this.canvas;
    if (!this.img) {
    this.img = this.ctx.createImageData(W, H);
    this.buf = new Uint32Array(this.img.data.buffer);
    this.pal = new Uint8Array(W * H); this.tone = new Uint8Array(W * H); this.grp = new Uint8Array(W * H); this.ord = new Uint16Array(W * H);
    }
    this.pal.fill(0); this.ordN = 0;
    this.mx = (o.mx || 0) * RES; this.my = (o.my || 0) * RES; this.step = o.step !== false;
    const B = ch.build || DEF, s = ch.scale * RES, bw = B.bulk, mu = B.muscle, O = ch.outfit, F = mat.f, Bk = mat.b;
    const expr = o.expr || 0, time = o.time || 0, rot = p.rot || 0;
    const V = (a, l) => { const r = (a + rot) * D2R; return [Math.sin(r) * l * s, Math.cos(r) * l * s]; };
    const hip = [OX, OY - hipHeight(p, ch) * RES];
    const ta = (p.t + rot) * D2R, tx = Math.sin(ta), ty = -Math.cos(ta), fx = Math.cos(ta), fy = Math.sin(ta);
    const Lto = L.to * B.torso, HH = L.head * B.head * s;
    const at = (d, f = 0) => [hip[0] + (tx * d + fx * f) * s, hip[1] + (ty * d + fy * f) * s];
    const lp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    // Profil mis à l'échelle : carrure, muscles et ampleur du vêtement
    const pr = (arr, loose, flatK) => arr.map((v, i) => (v * bw * (flatK || 1 + (mu - 1) * (A.bump[i] ?? 0.5)) + (loose ? (loose[i] ?? loose[loose.length - 1]) : 0)) * s);
    const LS = O.loose || {};
    const S = { sp: this, s, at, lp, F, Bk, time, hip, bw, ch, expr, p, V };

    const leg = (l, side, off) => {
      const M = side === 'f' ? F : Bk;
      const h0 = [hip[0] + fx * off * s, hip[1] + fy * off * s], k = V(l[0], L.th * B.leg), a = V(l[1], L.sh * B.leg);
      const knee = [h0[0] + k[0], h0[1] + k[1]], ank = [knee[0] + a[0], knee[1] + a[1]];
      this.limb(...knee, ...ank, pr(A.shF, LS.shin), pr(A.shB, LS.shin), M.skin, { paint: O.shin && ((t, w) => O.shin(t, w, M)), shade: O.shinShade, c0: 0.8, c1: 0.5 });
      this.limb(...h0, ...knee, pr(A.thF, LS.thigh), pr(A.thB, LS.thigh), M.skin, { paint: O.thigh && ((t, w) => O.thigh(t, w, M)), shade: O.thighShade || ((t, w) => (t > 0.86 && w > 0.1 ? -1 : 0)), c0: 0.9, c1: 0.7 });
      const flat = Math.abs(l[1] + rot) < 50 && Math.abs(rot) < 40, fa = flat ? 90 - rot : l[1] + 58, d = V(fa, 1), nn = [d[1] / s, -d[0] / s];
      const heel = [ank[0] - d[0] * 2.6 - nn[0] * 1.2 * s, ank[1] - d[1] * 2.6 - nn[1] * 1.2 * s], toe = [ank[0] + d[0] * 7.8 - nn[0] * 1.6 * s, ank[1] + d[1] * 7.8 - nn[1] * 1.6 * s];
      const big = O.shoe ? 1.18 : 1;
      this.limb(...heel, ...toe, [2.7, 3.1, 2.5, 1.9].map((v) => v * s * big), [2.5, 2.3, 2.1, 1.7].map((v) => v * s * big), M.skin, { paint: O.foot && ((t, w) => O.foot(t, w, M)), c0: 0.7, c1: 0.9 });
      this.joints[side === 'f' ? 'ff' : 'fb'] = [(toe[0] - OX) / RES, (toe[1] - OY) / RES];
      return { h0, knee, ank, toe };
    };

    const arm = (a, side, s0, shadow) => {
      const M = side === 'f' ? F : Bk;
      const e = V(a[0], L.ua * B.arm), f = V(a[1], L.fa * B.arm), el = [s0[0] + e[0], s0[1] + e[1]], wr = [el[0] + f[0], el[1] + f[1]];
      const fd = [f[0] / (L.fa * B.arm), f[1] / (L.fa * B.arm)], fn = [fd[1] / s, -fd[0] / s];
      const open = O.open, hl = open ? 7.4 : 5.4, tip = [wr[0] + fd[0] * hl, wr[1] + fd[1] * hl];
      if (shadow) { // ombre portée du bras sur le corps
        const q = (pt) => [pt[0] - 2.5, pt[1] + 4];
        this.limb(...q(s0), ...q(el), pr(A.uaF, LS.uarm), pr(A.uaB, LS.uarm), M.skin, { shadow: 1 });
        this.limb(...q(el), ...q(wr), pr(A.faF, LS.farm), pr(A.faB, LS.farm), M.skin, { shadow: 1 });
      }
      this.limb(...el, ...wr, pr(A.faF, LS.farm), pr(A.faB, LS.farm), M.skin, { paint: O.farm && ((t, w) => O.farm(t, w, M, side)), shade: O.farmShade, c0: 0.9, c1: 0.5 });
      this.limb(...s0, ...el, pr(A.uaF, LS.uarm), pr(A.uaB, LS.uarm), M.skin, { paint: O.uarm && ((t, w) => O.uarm(t, w, M, side)), shade: O.uarmShade || ((t, w) => (mu > 1.05 && t > 0.3 && t < 0.7 && Math.abs(w + 0.15) < 0.09 ? 1 : 0)), c0: 1.15, c1: 0.8 });
      if (open) {
        this.limb(...wr, ...tip, [2.8, 3.2, 2.4, 1.3].map((v) => v * s), [2.4, 2.8, 2.1, 1.2].map((v) => v * s), M.skin, { paint: O.hand && ((t, w) => O.hand(t, w, M)), shade: (t, w) => (t > 0.5 && (Math.abs(w - 0.15) < 0.13 || Math.abs(w + 0.45) < 0.13) ? 1 : 0), c0: 0.4, c1: 1 });
      } else {
        this.limb(...wr, ...tip, [3.4, 4.3, 4.1].map((v) => v * s * bw), [3.2, 3.9, 3.7].map((v) => v * s * bw), M.skin, { paint: O.hand && ((t, w) => O.hand(t, w, M)), shade: (t, w) => (t > 0.72 && w > 0.15 ? -1 : Math.abs(t - 0.5) < 0.07 || (t > 0.5 && Math.abs(w + 0.2) < 0.1) ? 1 : 0), c0: 0.3, c1: 0.85 });
        const th0 = [wr[0] + fd[0] * 1.2 + fn[0] * 2.8 * s, wr[1] + fd[1] * 1.2 + fn[1] * 2.8 * s];
        this.limb(th0[0], th0[1], th0[0] + fd[0] * 3, th0[1] + fd[1] * 3, [1.3 * s, 1.2 * s], [1.2 * s, 1.1 * s], (O.hand && O.hand(0.5, 0.5, M)) || M.skin);
      }
      this.joints[side === 'f' ? 'hf' : 'hb'] = [(tip[0] - OX) / RES, (tip[1] - OY) / RES];
      return { s0, el, wr, tip };
    };

    const shF = at(Lto - 1.6, 3.4 * bw), shB = at(Lto - 1, -4.4 * bw), waist = at(Lto * 0.4), top = at(Lto), crotch = at(-3.2);
    const neck0 = at(Lto + 0.6, 0.8), ha = (p.t + p.h + rot) * D2R, hu = [Math.sin(ha), -Math.cos(ha)], hf = [Math.cos(ha), Math.sin(ha)];
    const hc = [neck0[0] + hu[0] * (HH * 0.52 + 2.4 * s), neck0[1] + hu[1] * (HH * 0.52 + 2.4 * s)];
    const crown = [hc[0] + hu[0] * HH * 0.5, hc[1] + hu[1] * HH * 0.5], chin = [hc[0] - hu[0] * HH * 0.5 + hf[0] * HH * 0.05, hc[1] - hu[1] * HH * 0.5 + hf[1] * HH * 0.05];
    const hp = (t, c) => [crown[0] + (chin[0] - crown[0]) * t + hf[0] * c * HH, crown[1] + (chin[1] - crown[1]) * t + hf[1] * c * HH];
    Object.assign(S, { shF, shB, waist, top, neck0, crown, chin, hp, HH, hf, hu, tx, ty, fx, fy, pr });

    // ----- Arrière-plan du personnage : cape, écharpe, fourreau… -----
    this.g = 1; if (O.back) O.back(S);
    this.g = 2; S.armB = arm(p.ab, 'b', shB, false);
    this.g = 3; S.legB = leg(p.lb, 'b', -2.8);
    this.g = 4; S.legF = leg(p.lf, 'f', 2.2);

    // ----- Torse -----
    this.g = 5;
    const tp = O.torso && ((t, w) => O.torso(0.62 + t * 0.38, w, F)), cp = O.torso && ((t, w) => O.torso(t * 0.62, w, F));
    this.limb(...waist, ...crotch, pr(A.pelvF, LS.pelvis, 0.96), pr(A.pelvB, LS.pelvis, 0.96), F.skin, { paint: tp, shade: O.pelvisShade, c0: 0.2, c1: 0.9 });
    if (O.hem) { // pan de veste ou de tunique qui retombe sur les cuisses
      const k = lp(S.legF.knee, S.legB.knee, 0.5), end = lp(waist, k, O.hem.len);
      this.limb(...waist, ...end, O.hem.f.map((v) => v * s * bw), O.hem.b.map((v) => v * s * bw), F[O.hem.pal], { paint: O.hem.paint && ((t, w) => O.hem.paint(t, w, F)), shade: (t, w) => (t > 0.3 && (Math.abs(w - 0.2) < 0.07 || Math.abs(w + 0.5) < 0.07) ? 1 : 0), c0: 0.2, c1: 0.25 });
    }
    this.limb(...top, ...waist, pr(A.chestF, LS.chest), pr(A.chestB, LS.chest), F.skin, { paint: cp, shade: O.chestShade || (O.bare ? muscleShade : null), c0: 0.5, c1: 0.3 });
    if (O.mid) O.mid(S);

    // ----- Cou et tête -----
    this.g = 6;
    this.limb(...at(Lto - 3, 0.2), hc[0] - hf[0] * 1.2 * s, hc[1] - hf[1] * 1.2 * s, [3.6 * s * bw, 3.3 * s * bw], [3.8 * s * bw, 3.4 * s * bw], F.skin, { paint: O.neck && ((t, w) => O.neck(t, w, F)), shade: (t, w) => (t > 0.45 ? 1 : 0), c0: 0, c1: 0 });
    const HP = O.headProf || {};
    const hfP = A.headF.map((v, i) => v * HH * (HP.f ? HP.f[i] : 1)), hbP = A.headB.map((v, i) => v * HH * (HP.b ? HP.b[i] : 1));
    this.limb(crown[0] - 1.5, crown[1] + 5, chin[0] - 1.5, chin[1] + 5, hfP, hbP, F.skin, { shadow: 1, c0: 0.3, c1: 0.5 });   // ombre du menton
    this.limb(...crown, ...chin, hfP, hbP, F.skin, {
      paint: O.head && ((t, w) => O.head(t, w, F)),
      shade: (t, w) => (O.headShade ? O.headShade(t, w) : 0) + (t > 0.6 && w < -0.05 ? 1 : 0) + (t > 0.385 && t < 0.44 && w > 0.1 ? 1 : 0),
      c0: 0.62, c1: 0.55,
    });
    if (!O.noEar) { const e = hp(0.5, -0.1); this.disc(e[0], e[1], HH * 0.085, F.skin, { shade: () => 1 }); this.dot(e[0], e[1], F.skin, 5); }
    if (O.hair) O.hair(S);
    this.face(S, O);

    // ----- Bras avant et premiers plans -----
    this.g = 7; S.armF = arm(p.af, 'f', shF, true);
    this.g = 8; if (O.front) O.front(S);
    this.resolve(!!o.flash);
    return this.canvas;
  }

  face(S, O) {
    const { hp, HH, F, expr, time } = S, sk = F.skin, u = HH / 27;   // u ≈ 1 px écran pour une tête standard
    const P = (t, c, pal, tone) => { const q = hp(t, c); this.dot(q[0], q[1], pal, tone); };
    const blink = expr === 2 || (time % 210) < 6;
    if (!O.noEyes) {
      const e = hp(0.465, 0.235);
      if (blink) this.line(e[0] - 2 * u, e[1] + u, e[0] + 3 * u, e[1] + u, sk, 6);
      else {
        this.eyes.push([e[0], e[1], u, !!O.whiteEyes]);
      }
      const tilt = expr === 1 ? 0.02 : expr === 2 ? -0.02 : 0;
      if (!O.noBrow) for (let k = 0; k <= 5; k++) { P(0.395 - tilt + (k / 5) * tilt * 2.4, 0.12 + k * 0.05, F.hair || sk, 5); P(0.41 - tilt + (k / 5) * tilt * 2.4, 0.12 + k * 0.05, F.hair || sk, 5); }
    }
    P(0.655, 0.4, sk, 5); P(0.66, 0.36, sk, 4);                         // narine
    if (O.noMouth) return;
    const m = hp(0.795, 0.22);
    if (expr === 1 || expr === 2) { const n = expr === 2 ? 4 : 3; for (let x = 0; x <= 4; x++) for (let y = 0; y < n; y++) this.mouth.push([m[0] + x * u, m[1] + (y - 1) * u, y === 0 && expr === 1]); }
    else if (expr === 3) { for (let x = 0; x <= 5; x++) this.dot(m[0] + x * u, m[1] - (x > 3 ? u : 0), sk, 6); }
    else for (let x = 0; x <= 4; x++) this.dot(m[0] + x * u, m[1], sk, 5);
    P(0.87, 0.24, sk, 4);
  }

  /** Passe finale : contours de silhouette, traits entre parties qui se chevauchent, couleurs. */
  resolve(flash) {
    const { buf, pal, tone, grp, ord } = this;
    for (let i = W; i < W * (H - 1); i++) {
      const p = pal[i];
      if (!p) { buf[i] = 0; continue; }
      if (flash) { buf[i] = WHITE; continue; }
      let t = tone[i];
      if (!pal[i - 1] || !pal[i + 1] || !pal[i - W] || !pal[i + W]) t = 6;
      else {
        const g = grp[i], o = ord[i];
        if ((grp[i - 1] !== g && ord[i - 1] < o) || (grp[i + 1] !== g && ord[i + 1] < o) || (grp[i - W] !== g && ord[i - W] < o) || (grp[i + W] !== g && ord[i + W] < o)) t = Math.max(t, 5);
      }
      buf[i] = PALS[p][t];
    }
    if (!flash) {
      for (const [x, y, u, white] of this.eyes) { // blanc de l'œil, iris, paupière
        const put = (dx, dy, c) => { const i = Math.round(y + dy * u) * W + Math.round(x + dx * u); if (pal[i]) buf[i] = c; };
        for (let a = -2; a <= 3; a++) { put(a, -1, INK); for (let b = 0; b <= 2; b++) put(a, b, a === -2 || a === 3 ? (b === 1 ? EYEW : INK) : EYEW); }
        if (!white) for (let a = 1; a <= 2; a++) for (let b = 0; b <= 2; b++) put(a, b, INK);
      }
      for (const [x, y, teeth] of this.mouth) { const i = Math.round(y) * W + Math.round(x); if (pal[i]) buf[i] = teeth ? EYEW : LIP; }
    }
    this.eyes.length = 0; this.mouth.length = 0;
    this.ctx.putImageData(this.img, 0, 0);
  }
}
Sprite.prototype.eyes = []; Sprite.prototype.mouth = [];

// Dessin des muscles d'un torse nu : pectoraux, sillon médian, abdominaux, côtes.
export function muscleShade(t, w) {
  if (Math.abs(t - 0.36) < 0.022 && w > -0.15 && w < 0.86) return 1;              // bas des pectoraux
  if (t > 0.1 && t < 0.36 && Math.abs(w - 0.42) < 0.035) return 1;                // sternum
  if (t > 0.4 && Math.abs(w - 0.44) < 0.035) return 1;                            // ligne blanche
  if ((Math.abs(t - 0.52) < 0.018 || Math.abs(t - 0.68) < 0.018 || Math.abs(t - 0.84) < 0.018) && w > 0.12 && w < 0.78) return 1;
  if (t > 0.42 && t < 0.9 && Math.abs(w - 0.05) < 0.04) return 1;                 // bord des obliques
  if (t > 0.14 && t < 0.3 && w > 0.5) return -1;                                  // relief du pectoral
  return 0;
}
