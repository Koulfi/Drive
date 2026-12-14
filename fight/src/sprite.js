// Sprites procéduraux : squelette animé par poses, rastérisé en pixel art (aplats 3 tons + contour).
const W = 192, H = 168, OX = 96, OY = 156;
const D2R = Math.PI / 180;

function abgr(r, g, b) { return (255 << 24) | (b << 16) | (g << 8) | r; }
function tones(hex, k = 1) {
  const r = ((hex >> 16) & 255) * k, g = ((hex >> 8) & 255) * k, b = (hex & 255) * k;
  const hi = (v) => Math.min(255, v + (255 - v) * 0.38) | 0;
  return [abgr(hi(r), hi(g), hi(b)), abgr(r | 0, g | 0, b | 0), abgr((r * 0.58) | 0, (g * 0.5) | 0, (b * 0.66) | 0)];
}
const OUTLINE = abgr(22, 14, 30), WHITE = abgr(255, 255, 255);

/** Prépare les matériaux d'un personnage (tons avant / tons assombris pour les membres arrière). */
export function makeMaterials(colors) {
  const m = {};
  for (const k in colors) m[k] = { f: tones(colors[k]), b: tones(colors[k], 0.72) };
  return m;
}

// ---------- Poses (angles en degrés : 0 = vers le bas, 90 = vers l'avant, 180 = vers le haut) ----------
const mk = (t, h, af, ab, lf, lb, o = {}) => ({ t, h, af, ab, lf, lb, ...o });
const CL = [[85, -5], [20, -85]]; // jambes accroupies
export const POSES = {
  stance: mk(6, 0, [35, 125], [-15, 95], [22, -8], [-10, -30]),
  idle2: mk(9, 2, [33, 118], [-12, 92], [28, -12], [-12, -36]),
  walk1: mk(6, 0, [35, 125], [-15, 95], [34, 2], [-22, -40]),
  walk2: mk(6, 0, [35, 125], [-15, 95], [10, -6], [-2, -18]),
  crouch: mk(30, -22, [40, 130], [0, 100], ...CL),
  jumpUp: mk(5, 0, [25, 115], [-25, 80], [62, -22], [30, -55], { air: 1 }),
  jumpFall: mk(2, -5, [60, 140], [-50, 30], [40, 8], [8, -32], { air: 1 }),
  lpW: mk(6, 0, [10, 120], [-15, 95], [22, -8], [-10, -30]),
  lp: mk(11, 0, [82, 88], [-22, 100], [24, -8], [-10, -32]),
  hpW: mk(-3, 0, [30, 120], [-55, 55], [22, -8], [-10, -30]),
  hp: mk(25, -8, [-35, 65], [86, 91], [36, -4], [-22, -46]),
  lkW: mk(-5, 0, [25, 115], [-30, 70], [72, -22], [-4, -10]),
  lk: mk(-13, 4, [20, 110], [-42, 58], [79, 85], [-4, -8]),
  hkW: mk(4, 0, [30, 120], [-30, 70], [4, 0], [62, -40]),
  hk: mk(-29, 10, [-12, 88], [-62, 18], [-6, 2], [106, 113]),
  clp: mk(30, -22, [80, 89], [0, 100], ...CL),
  chpW: mk(34, -20, [30, 120], [-35, 40], ...CL),
  chp: mk(4, -12, [10, 100], [152, 173], [40, -10], [-5, -35]),
  clk: mk(14, -10, [30, 115], [-20, 60], [68, 74], [20, -85]),
  chk: mk(-26, 14, [-25, 12], [-50, -20], [88, -10], [72, 78]),
  jp: mk(22, -8, [52, 62], [-30, 80], [52, -30], [20, -62], { air: 1 }),
  jk: mk(-10, 6, [12, 100], [-52, 40], [66, 71], [40, -72], { air: 1 }),
  blockS: mk(-4, 10, [55, 165], [45, 160], [22, -8], [-10, -30]),
  blockC: mk(20, -8, [55, 165], [45, 160], ...CL),
  hitHi: mk(-21, -24, [-30, 30], [-52, -20], [10, -15], [-25, -45]),
  hitLo: mk(31, 24, [40, 80], [20, 70], [20, -20], [-20, -50]),
  hitC: mk(6, -24, [-20, 40], [-40, 0], ...CL),
  airhit: mk(-66, -18, [100, 80], [62, 40], [72, 50], [50, 22], { air: 1, hy: -8 }),
  lying: mk(-90, 0, [93, 88], [85, 95], [88, 90], [86, 84], { air: 1, hy: -32 }),
  getup: mk(42, -20, [12, 22], [-10, 2], ...CL),
  throw: mk(20, -6, [76, 96], [70, 101], [36, 0], [-20, -46]),
  fbW: mk(-8, 0, [-30, 32], [-46, 10], [30, -5], [-20, -45]),
  fb: mk(22, -10, [84, 92], [78, 97], [42, 0], [-30, -52]),
  riseW: mk(26, -10, [-22, 60], [-10, 80], [70, -10], [10, -70]),
  rise: mk(-6, -14, [168, 176], [-22, 70], [56, -36], [2, 8], { air: 1 }),
  spin: mk(-18, 8, [100, 112], [-100, -112], [92, 90], [5, -5], { air: 1, hy: -3 }),
  rush: mk(42, -26, [30, 110], [-10, 90], [42, -10], [-36, -56]),
  win: mk(0, -8, [172, 178], [-10, 12], [8, 2], [-8, -2]),
  dash: mk(31, -18, [40, 112], [-42, 40], [52, -10], [-40, -70]),
  backdash: mk(-11, 6, [30, 120], [-20, 90], [30, 10], [-10, -30], { air: 1, hy: -3 }),
  superW: mk(-13, -8, [-40, 70], [-55, 40], [30, -6], [-24, -48]),
};

const L = { th: 19, sh: 19, to: 27, ua: 13, fa: 13, head: 8.5 };

function hipHeight(p, s) {
  if (p.hip !== undefined) return p.hip;
  if (p.air) return (40 + (p.hy || 0)) * s;
  const h = (l) => L.th * Math.cos(l[0] * D2R) + L.sh * Math.cos(l[1] * D2R);
  return (Math.max(h(p.lf), h(p.lb)) + 3) * s;
}
const mix = (a, b, k) => a + (b - a) * k;
const mix2 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];

/** Interpole deux poses (la hauteur de hanche est résolue puis interpolée). */
export function lerpPose(a, b, k, s = 1) {
  if (k <= 0) return a;
  if (k >= 1) return b;
  return {
    t: mix(a.t, b.t, k), h: mix(a.h, b.h, k), af: mix2(a.af, b.af, k), ab: mix2(a.ab, b.ab, k),
    lf: mix2(a.lf, b.lf, k), lb: mix2(a.lb, b.lb, k), hip: mix(hipHeight(a, s), hipHeight(b, s), k), air: k < 0.5 ? a.air : b.air,
  };
}

export class Sprite {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W; this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d');
    this.img = this.ctx.createImageData(W, H);
    this.buf = new Uint32Array(this.img.data.buffer);
    this.ox = OX; this.oy = OY;
  }

  // Capsule effilée avec contour et ombrage en 3 tons
  cap(x0, y0, x1, y1, r0, r1, pal, clip) {
    const buf = this.buf, flash = this.flash;
    const R = Math.max(r0, r1) + 2;
    const xa = Math.max(0, Math.floor(Math.min(x0, x1) - R)), xb = Math.min(W - 1, Math.ceil(Math.max(x0, x1) + R));
    const ya = Math.max(0, Math.floor(Math.min(y0, y1) - R)), yb = Math.min(H - 1, Math.ceil(Math.max(y0, y1) + R));
    const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1;
    for (let y = ya; y <= yb; y++)
      for (let x = xa; x <= xb; x++) {
        let t = ((x - x0) * dx + (y - y0) * dy) / len2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = x - (x0 + dx * t), ey = y - (y0 + dy * t), r = r0 + (r1 - r0) * t;
        const d2 = ex * ex + ey * ey;
        if (d2 > (r + 1) * (r + 1)) continue;
        if (clip && !clip(x, y)) continue;
        if (d2 > r * r) { buf[y * W + x] = OUTLINE; continue; }
        const l = (-ex * 0.55 - ey * 0.83) / r;
        buf[y * W + x] = flash ? WHITE : l > 0.42 ? pal[0] : l < -0.3 ? pal[2] : pal[1];
      }
  }

  /** Rend le personnage `ch` dans la pose `p` (tourné vers la droite). flash : silhouette blanche. */
  render(ch, p, flash = false, time = 0) {
    const buf = this.buf, s = ch.scale, m = ch.mat, st = ch.style;
    buf.fill(0);
    this.flash = flash;
    const dir = (a, l) => [Math.sin(a * D2R) * l * s, Math.cos(a * D2R) * l * s];
    const hipY = OY - hipHeight(p, s), hipX = OX;
    const tx = Math.sin(p.t * D2R), ty = -Math.cos(p.t * D2R);
    const chest = [hipX + tx * L.to * s, hipY + ty * L.to * s];
    const sh = [hipX + tx * (L.to - 4) * s, hipY + ty * (L.to - 4) * s];
    const ha = (p.t + p.h) * D2R;
    const head = [chest[0] + Math.sin(ha) * (L.head + 1.5) * s, chest[1] - Math.cos(ha) * (L.head + 1.5) * s];
    const bw = ch.bulk;

    const leg = (l, side, off) => {
      const hx = hipX + off * s, k = dir(l[0], L.th), a = dir(l[1], L.sh);
      const kx = hx + k[0], ky = hipY + k[1], ax = kx + a[0], ay = ky + a[1];
      this.cap(hx, hipY, kx, ky, 6.2 * s * bw, 5 * s * bw, m.pants[side]);
      this.cap(kx, ky, ax, ay, 4.8 * s * bw, 3.8 * s * bw, (st.shorts ? m.skin : m.pants)[side]);
      // Pied : à plat si la jambe est en appui, dans l'axe du tibia sinon
      const flat = Math.abs(l[1]) < 50, fa = flat ? 90 : l[1] + 55, f = dir(fa, 6.5);
      this.cap(ax, ay, ax + f[0], ay + f[1], 3.4 * s, 3 * s, m.shoes[side]);
    };
    const arm = (a, side, off) => {
      const sx = sh[0] + off * s, e = dir(a[0], L.ua), f = dir(a[1], L.fa);
      const ex = sx + e[0], ey = sh[1] + e[1], fx = ex + f[0], fy = ey + f[1];
      this.cap(sx, sh[1], ex, ey, 4.6 * s * bw, 4 * s * bw, (st.sleeves ? m.top : m.skin)[side]);
      this.cap(ex, ey, fx, fy, 3.9 * s * bw, 3.4 * s * bw, (st.sleeves > 1 ? m.top : m.skin)[side]);
      this.cap(fx, fy, fx, fy, 4.2 * s, 4.2 * s, m.glove[side]);
    };

    const hx = head[0], hy = head[1], hr = L.head * s;
    const sway = Math.sin(time * 0.15) * 2 - p.t * 0.12;
    // Éléments derrière le corps
    if (st.hair === 'tail') this.cap(hx - hr, hy - 2, hx - hr - 7 * s + sway, hy + 16 * s, 3.5 * s, 2 * s, m.hair.b);
    if (st.hair === 'long') this.cap(hx - hr * 0.6, hy, hx - hr - 3 * s + sway, hy + 20 * s, 5 * s, 3 * s, m.hair.b);
    if (st.band) for (const k of [0, 1]) this.cap(hx - hr, hy - 3, hx - hr - 9 * s + sway * (1 + k), hy + (2 + k * 5) * s, 1.4, 1, m.band.b);
    arm(p.ab, 'b', -2);
    leg(p.lb, 'b', -2.5);
    leg(p.lf, 'f', 2);
    // Torse + ceinture
    this.cap(hipX, hipY - 1, chest[0] - tx * 5 * s, chest[1] - ty * 5 * s, 7 * s * bw, 9 * s * bw, m.top.f);
    if (st.vest) this.cap(hipX + tx * 8 * s + 1, hipY + ty * 8 * s, chest[0] - tx * 6 * s + 2, chest[1] - ty * 6 * s, 3.2 * s, 4.2 * s, m.skin.f);
    this.cap(hipX - 1, hipY, hipX + 1, hipY, 7.2 * s * bw, 7.2 * s * bw, m.belt.f, (x, y) => Math.abs((x - hipX) * tx + (y - hipY) * ty) < 3 * s);
    // Tête
    this.cap(hx, hy, hx, hy, hr, hr, m.skin.f);
    if (st.hair !== 'bald' && st.hair !== 'hat')
      this.cap(hx - 1, hy - 1.5, hx - 1, hy - 1.5, hr + 0.6, hr + 0.6, m.hair.f, (x, y) => y < hy - hr * 0.3 - (x - hx) * 0.35 || x < hx - hr * 0.45);
    if (st.hair === 'spiky') for (const [a, l] of [[-150, 6], [-175, 7], [160, 6]]) {
      const d = dir(a, l); this.cap(hx - 2, hy - hr * 0.6, hx - 2 + d[0], hy - hr * 0.6 + d[1], 3 * s, 1.2, m.hair.f);
    }
    if (st.hair === 'bald') this.cap(hx + 2, hy + hr * 0.55, hx + 3, hy + hr * 0.6, 3.6 * s, 3.2 * s, m.hair.f); // barbe
    if (st.band) this.cap(hx, hy, hx, hy, hr, hr, m.band.f, (x, y) => y >= hy - hr * 0.55 && y < hy - hr * 0.2);
    if (st.hair === 'hat') {
      this.cap(hx - hr - 5 * s, hy - hr * 0.45, hx + hr + 5 * s, hy - hr * 0.45, 1.6, 1.6, m.hair.f);
      this.cap(hx - 4 * s, hy - hr * 0.75, hx + 4 * s, hy - hr * 0.75, 3.2 * s, 3.2 * s, m.hair.f, (x, y) => y < hy - hr * 0.5);
    }
    if (!flash) { // œil et sourcil
      const ex = Math.round(hx + hr * 0.4), ey = Math.round(hy + (st.hair === 'hat' ? 1 : 0));
      buf[ey * W + ex] = buf[(ey + 1) * W + ex] = buf[ey * W + ex + 1] = buf[(ey + 1) * W + ex + 1] = OUTLINE;
      buf[ey * W + ex - 1] = WHITE;
      if (!st.band) buf[(ey - 2) * W + ex - 1] = buf[(ey - 2) * W + ex] = buf[(ey - 2) * W + ex + 1] = buf[(ey - 2) * W + ex + 2] = OUTLINE;
    }
    arm(p.af, 'f', 2);
    this.ctx.putImageData(this.img, 0, 0);
    return this.canvas;
  }
}
