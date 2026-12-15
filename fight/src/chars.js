import { diversify } from './techniques.js';
import { NEW_FIGHTERS } from './content.js';
// Les huit combattants : gabarit, couleurs, tenue (peinte segment par segment), garde et coups.
import { makeMaterials, muscleShade, RES } from './sprite.js';
import { proj, airProj, rise, rush, dive, grab, tele } from './data.js';

const band = (t, a, b) => t >= a && t < b;
const mk = (t, h, af, ab, lf, lb, o = {}) => ({ t, h, af, ab, lf, lb, ...o });
const shortHair = (t, w) => t < 0.3 || (w < -0.25 && t < 0.6) || (t < 0.36 && w < 0.35);
/** Mèche de cheveux partant du crâne. */
function tuft(S, t, c, ang, len, r, pal) {
  const b = S.hp(t, c), a = Math.atan2(S.hu[0], -S.hu[1]) + (ang * Math.PI) / 180, k = S.HH / 27;
  S.sp.limb(b[0], b[1], b[0] + Math.sin(a) * len * k, b[1] - Math.cos(a) * len * k, [r * k, r * k * 0.35], [r * k, r * k * 0.35], pal);
}
/** Lunettes : monture autour de l'œil et branche jusqu'à l'oreille. */
function glasses(S, pal) {
  const e = S.hp(0.465, 0.235), u = S.HH / 27, sp = S.sp;
  for (const [x0, y0, x1, y1] of [[-3, -2, 5, -2], [-3, 4, 5, 4], [-3, -2, -3, 4], [5, -2, 5, 4]]) sp.line(e[0] + x0 * u, e[1] + y0 * u, e[0] + x1 * u, e[1] + y1 * u, pal, 6);
  const ear = S.hp(0.47, -0.08); sp.line(e[0] - 3 * u, e[1], ear[0], ear[1], pal, 6);
}
const pin = () => 0;

const C = (o) => ({ build: { bulk: 1, muscle: 1, leg: 1, arm: 1, head: 1, torso: 1, ...o.body }, ...o, mat: makeMaterials(o.colors), mat2: makeMaterials({ ...o.colors, ...o.alt }) });

export const CHARS = [
  // ------------------------------------------------------------------ KARATÉKA
  C({
    id: 'akio', name: 'AKIO', title: 'LE KARATEKA', scale: 1, hp: 100, walk: 1.65, jump: 7.4, power: 1,
    body: { muscle: 1.08 },
    colors: { skin: 0xe2a878, hair: 0x1c1a22, gi: 0xf2f0ea, belt: 0x17151c, wrap: 0xe6dcc6 },
    alt: { gi: 0x2e3f8a, belt: 0xe8e2d0 },
    fx: ['#eaffff', '#62d8ff', '#1d6bff'],
    poses: { stance: mk(4, 0, [42, 122], [-28, 74], [28, -6], [-16, -34]) },
    outfit: {
      torso: (t, w, M) => (band(t, 0.57, 0.66) ? M.belt : t < 0.5 && w > 0.2 + t * 1.5 ? M.skin : M.gi),
      chestShade: (t, w) => (Math.abs(w - (0.2 + t * 0.93)) < 0.06 ? 1 : w > 0.2 + t * 0.93 ? muscleShade(t, w) : t > 0.7 && Math.abs(w + 0.2) < 0.06 ? 1 : 0),
      hem: { len: 0.4, f: [7.6, 8.6, 9], b: [6.8, 8, 8.6], pal: 'gi' },
      uarm: (t, w, M) => (t < 0.84 ? M.gi : M.skin), farm: (t, w, M) => (t > 0.72 ? M.wrap : M.skin), hand: (t, w, M) => (t < 0.45 ? M.wrap : M.skin),
      thigh: (t, w, M) => M.gi, shin: (t, w, M) => (t < 0.88 ? M.gi : M.skin),
      thighShade: (t, w) => (t > 0.8 && Math.abs(w) < 0.08 ? 1 : 0), shinShade: (t, w) => (t > 0.84 && t < 0.88 ? 1 : 0),
      loose: { uarm: [1.4, 1.6, 1.9, 2.2, 2.4], thigh: [1, 1.3, 1.6, 1.9, 2.2], shin: [2.2, 2.3, 2.5, 2.9, 3.2] },
      head: (t, w, M) => (shortHair(t, w) ? M.hair : null),
      hair: (S) => { for (const [t, c, a] of [[0.08, 0.2, 20], [0.03, 0.02, -5], [0.1, -0.2, -40]]) tuft(S, t, c, a, 7, 4.5, S.F.hair); },
      mid: (S) => { // nœud et pans de ceinture
        const k = S.at(S.ch.build.torso * 30 * 0.4 - 1, 7.2 * S.bw);
        for (const i of [0, 1]) S.sp.ribbon(S.sp.chain('belt' + i, 3, (5 + i) * S.s, k[0], k[1], 0.2 - i * 0.5, 1.3), 1.5 * S.s, 1.1 * S.s, S.F.belt);
        S.sp.disc(k[0], k[1], 2 * S.s, S.F.belt);
      },
    },
    specials: [
      rise({ name: 'POING DU CIEL', easy: 'd' }),
      proj({ name: 'KIAI', easy: 'n' }),
      rush({ name: 'OURAGAN', easy: 'u' }),
      rush({ name: 'TALON FOUDRE', easy: 'f', motion: 'qcf', btn: 'k', pose: ['axeW', 'axe'], spin: 0, s: 14, vx: 2.6, dur: [8, 8], every: 30, dmg: 11, lvl: 'high', box: [4, 10, 44, 60], last: { kd: 1, launch: [1.2, 3.6] }, r: 18, hop: 3.4, hitstop: 11 }),
      rush({ name: 'PAUME DE FER', easy: 'b', ai: 'close', motion: 'qcb', btn: 'p', limb: 'hf', pose: ['fbW', 'fb'], spin: 0, s: 9, vx: 1.6, dur: [6, 6], every: 30, dmg: 13, box: [10, 34, 44, 34], last: { kd: 1, launch: [4.2, 4.4] }, r: 22, burst: 1, hitstop: 13 }),
      airProj({ name: 'KIAI PLONGEANT', easy: 'air' }),
    ],
    super: proj({ name: 'TEMPETE DU DOJO', motion: 'super', s: 10, r: 36, speed: [4.6, 4.6], dmg: 6, hits: 6, size: 2.1, hs: 22, bs: 14, last: { kd: 1, launch: [3.5, 6] } }),
    super2: rise({ name: 'DRAGON BLANC', motion: 'super2', btn: 'k', s: 5, invul: 26, vx: 1.9, vy: [9.4, 9.4], dmg: [6, 6], every: 5, box: [-4, 20, 40, 76], launch: [0.5, 5.4], last: { launch: [2.4, 8] }, r: 22 }),
  }),
  // ------------------------------------------------------------------ MOINE
  C({
    id: 'shen', name: 'SHEN', title: 'LE MOINE', scale: 0.98, hp: 96, walk: 1.5, jump: 7.6, power: 0.95,
    colors: { skin: 0xd9a070, hair: 0x2a2018, robe: 0xe8861c, sash: 0x8a2a18, wrap: 0xe6dcc0, bead: 0x6a3a1c },
    alt: { robe: 0x8a2a2a, sash: 0xe0b030 },
    fx: ['#fffbe0', '#ffd24a', '#e88a10'],
    poses: { stance: mk(2, 0, [56, 152], [12, 96], [18, -6], [-8, -22]), fb: mk(20, -8, [86, 96], [20, 100], [40, -2], [-28, -50]) },
    outfit: {
      open: 1,
      torso: (t, w, M) => (band(t, 0.56, 0.66) ? M.sash : t < 0.56 && w > -0.25 + t * 2 ? M.skin : M.robe),
      chestShade: (t, w) => (w > -0.25 + t * 1.24 ? muscleShade(t, w) : Math.abs(w - (-0.25 + t * 1.24)) < 0.07 || Math.abs(w + 0.5 - t * 0.4) < 0.05 ? 1 : 0),
      hem: { len: 0.5, f: [8, 9.6, 10.6], b: [7.2, 9.2, 10.6], pal: 'robe' },
      uarm: (t, w, M, side) => (side === 'b' ? M.robe : band(t, 0.42, 0.56) ? M.bead : M.skin),
      farm: (t, w, M) => (band(t, 0.78, 0.92) ? M.bead : M.skin),
      thigh: (t, w, M) => M.robe, shin: (t, w, M) => (t > 0.78 ? M.wrap : M.robe),
      shinShade: (t, w) => (t > 0.8 && ((t * 24) | 0) % 2 ? 1 : 0),
      loose: { thigh: [2, 2.6, 3, 3.4, 3.8], shin: [3.6, 3.6, 3.4, 2.4, 0.6] },
      foot: (t, w, M) => (w < -0.45 || band(t, 0.36, 0.5) ? M.bead : M.skin),
      head: () => null,
      hair: (S) => { for (const c of [0.08, 0.17, 0.26]) { const q = S.hp(0.2, c); S.sp.dot(q[0], q[1], S.F.sash, 4); S.sp.dot(q[0] + 1, q[1], S.F.sash, 4); } },
      mid: (S) => { // chapelet
        for (let i = 0; i < 9; i++) { const q = S.at(27 - Math.sin((i / 8) * Math.PI) * 9, -5 + i * 1.7); S.sp.disc(q[0], q[1], 1.25 * S.s, i % 3 ? S.F.bead : S.F.wrap); }
      },
    },
    specials: [
      rise({ name: 'GRUE CELESTE', easy: 'd', vy: [6.4, 7.6], dmg: [10, 13] }),
      proj({ name: 'ORBE SPIRITUEL', easy: 'n', s: 10, r: 20, speed: [1.6, 4.4], dmg: 8 }),
      rush({ name: 'MILLE PAUMES', easy: 'f', ai: 'close', motion: 'qcf', btn: 'k', limb: 'hf', pose: ['lpW', 'lp'], alt: ['hpW', 'hp'], spin: 0, s: 6, vx: 1.2, dur: [24, 36], every: 4, dmg: 2.2, hs: 14, box: [8, 36, 42, 34], last: { kd: 1, launch: [3, 4.6] }, r: 14, hitstop: 4 }),
      tele({ name: 'PAS DU VIDE', easy: 'b' }),
      proj({ name: 'LOTUS', easy: 'u', ai: 'trap', motion: 'qcb', btn: 'k', pose: ['tele', 'fb'], s: 14, r: 18, speed: [0.25, 0.6], life: 150, dmg: 9, size: 1.3, last: { kd: 1, launch: [2, 5.4] } }),
      airProj({ name: "PLUIE D'ESPRIT", easy: 'air', speed: [2.2, 3.4], fall: 3 }),
    ],
    super: proj({ name: 'NIRVANA', motion: 'super', s: 12, r: 40, speed: [3.4, 3.4], dmg: 5.5, hits: 7, size: 2.4, hs: 22, bs: 14, last: { kd: 1, launch: [3.2, 6.5] } }),
    super2: rush({ name: 'CENT MAINS DU BOUDDHA', motion: 'super2', btn: 'k', limb: 'hf', pose: ['lpW', 'lp'], alt: ['hpW', 'hp'], spin: 0, s: 8, vx: 2.2, dur: [50, 50], every: 5, dmg: 4, hs: 16, box: [6, 30, 44, 44], last: { kd: 1, launch: [4, 7] }, r: 22, hitstop: 4 }),
  }),
  // ------------------------------------------------------------------ HIPSTER
  C({
    id: 'jules', name: 'JULES', title: 'LE HIPSTER', scale: 0.99, hp: 98, walk: 1.6, jump: 7.3, power: 0.98,
    body: { bulk: 0.94 },
    colors: { skin: 0xe8b890, hair: 0x7a4a22, plaidA: 0xb02a2a, plaidB: 0x2a1a1c, tee: 0xe8e4d8, jeans: 0x2a3c5a, cuff: 0x7088a8, boot: 0x5a3a22, beanie: 0x2a6a5a },
    alt: { plaidA: 0x2a6a9a, beanie: 0xc8a020, jeans: 0x2a2a30 },
    fx: ['#fff4e0', '#ffb050', '#a85a1c'],
    poses: { stance: mk(12, -6, [30, 106], [0, 82], [18, -8], [-8, -26]) },
    outfit: (() => {
      const plaid = (t, w, M) => { const a = (t * 9) % 1 < 0.36, b = ((w + 1) * 3) % 1 < 0.36; return a !== b ? M.plaidB : M.plaidA; };
      return {
        shoe: 1, noMouth: 1,
        torso: (t, w, M) => (band(t, 0.6, 0.66) ? M.boot : t > 0.66 ? M.jeans : w > 0.6 && t < 0.52 ? M.tee : plaid(t, w, M)),
        chestShade: (t, w) => (Math.abs(w - 0.6) < 0.05 && t < 0.84 ? 1 : 0),
        hem: { len: 0.22, f: [7.6, 8.2, 8.4], b: [6.8, 7.8, 8.2], pal: 'plaidA', paint: plaid },
        uarm: (t, w, M) => (t < 0.86 ? plaid(t, w, M) : M.tee), farm: (t, w, M) => (band(t, 0.82, 0.9) ? M.boot : M.skin),
        farmShade: (t, w) => (t > 0.16 && t < 0.7 && ((t * 16) | 0) % 2 && w > -0.5 && w < 0.6 ? 1 : 0),          // tatouages
        loose: { uarm: [0.8, 0.9, 1, 1.2, 1.6] },
        thigh: (t, w, M) => M.jeans, shin: (t, w, M) => (t > 0.84 ? M.cuff : M.jeans),
        thighShade: (t, w) => (t > 0.78 && ((t * 30) | 0) % 2 ? 1 : 0),
        foot: (t, w, M) => (w < -0.5 ? M.tee : M.boot),
        head: (t, w, M) => (t < 0.34 ? M.beanie : (w < -0.3 && t < 0.6) || (t > 0.6 && w > -0.42) || (band(t, 0.655, 0.72) && w > 0.05) ? M.hair : null),
        headProf: { f: [1.14, 1.1, 1.05, 1, 1, 1, 1.06, 1.22, 1.55], b: [1.14, 1.08, 1, 1, 1, 1, 1.1, 1.35, 1.5] },
        headShade: (t, w) => (t < 0.26 && ((w + 1) * 5) % 1 < 0.3 ? 1 : band(t, 0.27, 0.34) ? -1 : t > 0.74 && ((w + 1) * 6) % 1 < 0.3 ? 1 : 0),
        hair: (S) => glasses(S, S.F.plaidB),
      };
    })(),
    specials: [
      rise({ name: 'UPPERCUT ARTISANAL', easy: 'd' }),
      proj({ name: '33 TOURS', easy: 'n', kind: 'disc', pose: ['fbW', 'toss'], speed: [2.8, 4.2] }),
      rush({ name: 'FIXIE', easy: 'f', motion: 'qcf', btn: 'k', limb: 'hf', pose: ['hpW', 'rush'], spin: 0, vx: 4.2, dur: [14, 22], every: 40, dmg: 11, box: [0, 30, 36, 40], last: { kd: 1, launch: [3.2, 4.8] }, r: 20 }),
      rush({ name: 'LATTE BRULANT', easy: 'b', ai: 'close', motion: 'qcb', btn: 'p', limb: 'hf', pose: ['fbW', 'toss'], spin: 0, s: 10, vx: 0.8, dur: [6, 6], every: 30, dmg: 12, box: [8, 30, 50, 44], last: { kd: 1, launch: [3.6, 4.6] }, r: 24, burst: 1, hitstop: 12 }),
      rush({ name: 'SKATE', easy: 'u', motion: 'qcb', btn: 'k', pose: ['lkW', 'jk'], spin: 0, s: 8, vx: 3.6, dur: [16, 22], every: 30, dmg: 10, box: [0, 14, 48, 30], last: { kd: 1, launch: [2.8, 4.8] }, r: 18, hop: 3 }),
      airProj({ name: 'FACE B', easy: 'air', kind: 'disc' }),
    ],
    super: proj({ name: 'EDITION COLLECTOR', motion: 'super', kind: 'disc', pose: ['fbW', 'toss'], s: 10, r: 36, speed: [4.4, 4.4], dmg: 6, hits: 6, size: 2.2, hs: 22, bs: 14, last: { kd: 1, launch: [3.5, 6] } }),
    super2: rush({ name: 'RAGE ARTISANALE', motion: 'super2', btn: 'k', limb: 'hf', pose: ['lpW', 'lp'], alt: ['hpW', 'hp'], spin: 0, s: 8, vx: 2.6, dur: [48, 48], every: 5, dmg: 4.2, hs: 16, box: [6, 30, 44, 44], last: { kd: 1, launch: [4, 7] }, r: 22, hitstop: 4 }),
  }),
  // ------------------------------------------------------------------ BASKETTEUR
  C({
    id: 'deon', name: 'DEON', title: 'LE BASKETTEUR', scale: 1.07, hp: 102, walk: 1.75, jump: 8.2, power: 1,
    body: { bulk: 0.95, leg: 1.08, arm: 1.08, muscle: 1.06 },
    colors: { skin: 0x8a5a3c, hair: 0x18141a, jersey: 0xf0a81e, trim: 0x5a2a8a, white: 0xf2f2f2, sole: 0xd02828 },
    alt: { jersey: 0xc82828, trim: 0x16161c, sole: 0xf0a81e },
    fx: ['#fff0d0', '#ff9a30', '#c84a10'],
    poses: { stance: mk(16, -8, [50, 100], [-30, 30], [30, -12], [-18, -42]) },
    outfit: {
      shoe: 1,
      torso: (t, w, M) => {
        if (t > 0.6) return M.jersey;
        if (t < 0.08 && w > 0.3) return M.skin;
        if (Math.abs(w) > 0.84) return M.trim;
        if (band(t, 0.2, 0.42) && w > 0.12 && w < 0.62 && (t < 0.245 || Math.abs(w - (0.6 - ((t - 0.2) / 0.22) * 0.36)) < 0.075)) return M.white; // numéro 7
        return M.jersey;
      },
      hem: { len: 0.52, f: [8, 9.4, 10], b: [7.6, 9.2, 10], pal: 'jersey', paint: (t, w, M) => (t > 0.84 || t < 0.1 || Math.abs(w + 0.6) < 0.1 ? M.trim : M.jersey) },
      farm: (t, w, M, side) => (side === 'f' ? (t < 0.72 ? M.trim : t < 0.9 ? M.white : M.skin) : band(t, 0.72, 0.9) ? M.white : M.skin),
      shin: (t, w, M) => (t > 0.58 ? M.white : M.skin), shinShade: (t, w) => (band(t, 0.62, 0.66) ? 1 : 0),
      foot: (t, w, M) => (w < -0.42 ? M.sole : band(t, 0.3, 0.5) ? M.trim : M.white),
      head: (t, w, M) => (band(t, 0.27, 0.345) ? M.trim : t < 0.27 || (w < -0.32 && t < 0.52) ? M.hair : null),
      hair: (S) => { const a = S.hp(-0.1, -0.2), b = S.hp(-0.1, 0.22), u = S.HH / 27; S.sp.limb(a[0], a[1], b[0], b[1], [4 * u, 4.5 * u], [5.5 * u, 5.5 * u], S.F.hair, { c0: 0.35, c1: 0.35 }); },
    },
    specials: [
      rise({ name: 'SLAM DUNK', easy: 'd', limb: 'hf', pose: ['riseW', 'splash'], s: 8, vx: 2.6, vy: [7.4, 8.4], invul: 4, hitOn: 'down', lvl: 'high', dmg: [13, 15], box: [-14, -4, 44, 44], launch: [1.6, 4.4], r: 16 }),
      proj({ name: 'PASSE LASER', easy: 'n', kind: 'ball', pose: ['fbW', 'fb'], speed: [3.2, 4.6], dmg: 8 }),
      rush({ name: 'DRIVE', easy: 'f', motion: 'qcf', btn: 'k', limb: 'hf', pose: ['hpW', 'rush'], spin: 0, vx: 4.6, dur: [14, 20], every: 40, dmg: 10, box: [0, 26, 36, 44], last: { kd: 1, launch: [3, 4.6] }, r: 18 }),
      tele({ name: 'CROSSOVER', easy: 'b', s: 5, gone: 7, r: 8 }),
      proj({ name: 'TROIS POINTS', easy: 'u', ai: 'zone', motion: 'qcb', btn: 'k', kind: 'ball', pose: ['fbW', 'lob'], s: 13, r: 22, speed: [2.3, 3.3], arc: 6.4, grav: 0.2, dmg: 10, lvl: 'high', life: 160 }),
      dive({ name: 'ALLEY-OOP', easy: 'air' }),
    ],
    super: proj({ name: 'PLUIE DE BALLONS', motion: 'super', kind: 'ball', s: 10, r: 36, speed: [4.6, 4.6], dmg: 6, hits: 6, size: 2, hs: 22, bs: 14, last: { kd: 1, launch: [3.5, 6] } }),
    super2: rise({ name: 'DUNK COSMIQUE', motion: 'super2', btn: 'k', limb: 'hf', s: 5, invul: 26, vx: 2, vy: [9.8, 9.8], dmg: [6, 6], every: 5, box: [-4, 20, 40, 76], launch: [0.5, 5.4], last: { launch: [2.4, 8] }, r: 22 }),
  }),
  // ------------------------------------------------------------------ NINJA
  C({
    id: 'kage', name: 'KAGE', title: 'LE NINJA', scale: 0.96, hp: 88, walk: 2.1, jump: 8, power: 0.9,
    body: { bulk: 0.9 },
    colors: { skin: 0xd8a880, hair: 0x101626, suit: 0x1e2a4a, dark: 0x101626, red: 0xb8202a, steel: 0x9aa4b4, wrap: 0x39486e },
    alt: { suit: 0x3a2a2a, wrap: 0x5a3a3a, red: 0x30b0a0 },
    fx: ['#f0f4ff', '#a0b4ff', '#4a5ad0'],
    poses: { stance: mk(18, -14, [45, 125], [-70, -20], [36, -14], [-24, -50]) },
    outfit: {
      noMouth: 1, noEar: 1, noBrow: 1,
      torso: (t, w, M) => (band(t, 0.56, 0.66) ? M.red : M.suit),
      chestShade: (t, w) => (Math.abs(w - (t * 1.5 - 0.35)) < 0.055 || Math.abs(w + (t * 1.5 - 0.6)) < 0.055 ? 1 : 0),
      uarm: (t, w, M) => M.suit, farm: (t, w, M) => (band(t, 0.14, 0.9) ? (w > -0.25 ? M.steel : M.wrap) : M.suit),
      farmShade: (t, w) => (band(t, 0.14, 0.9) && ((t * 10) | 0) % 3 === 0 ? 1 : 0),
      hand: (t, w, M) => M.dark, thigh: (t, w, M) => M.suit, shin: (t, w, M) => (t > 0.18 && ((t * 9) | 0) % 2 ? M.wrap : M.suit), foot: (t, w, M) => M.dark,
      head: (t, w, M) => (band(t, 0.24, 0.365) && w > -0.15 ? M.steel : band(t, 0.385, 0.56) && w > -0.2 ? null : M.suit),
      headShade: (t, w) => (t > 0.56 && ((t * 22) | 0) % 2 ? 1 : 0),
      back: (S) => { // sabre dans le dos et longue écharpe
        const a = S.at(36, -10), b = S.at(8, 4), k = S.lp(a, b, 0.24);
        S.sp.limb(...a, ...k, [1.5 * S.s, 1.5 * S.s], [1.5 * S.s, 1.5 * S.s], S.Bk.red, { shade: (t) => (((t * 8) | 0) % 2 ? 1 : 0) });
        S.sp.limb(...k, ...b, [1.3 * S.s, 1.1 * S.s], [1.3 * S.s, 1.1 * S.s], S.Bk.dark);
        const n = S.at(30, -3.5);
        S.sp.ribbon(S.sp.chain('scarf', 6, 5.2 * S.s, n[0], n[1], -1, 0.5), 3.4 * S.s, 1.4 * S.s, S.Bk.red, { shade: (t, w) => (Math.abs(w) < 0.2 ? 1 : 0) });
      },
      mid: (S) => { const n = S.at(29.5, 1); S.sp.limb(n[0] - 4 * S.s, n[1], n[0] + 4.5 * S.s, n[1] + 1, [2.6 * S.s, 2.6 * S.s], [2.6 * S.s, 2.6 * S.s], S.F.red); },
    },
    specials: [
      rise({ name: 'ENVOL DU FAUCON', easy: 'd', btn: 'k', limb: 'ff', pose: ['riseW', 'jk'], vy: [7, 8.4], box: [0, 20, 40, 60] }),
      proj({ name: 'KUNAI', easy: 'n', kind: 'kunai', pose: ['fbW', 'toss'], s: 8, r: 20, speed: [4.4, 5.8], dmg: 6, size: 0.7 }),
      rush({ name: "LAME DE L'OMBRE", easy: 'f', motion: 'qcf', btn: 'k', limb: 'hf', pose: ['hpW', 'hp'], spin: 0, vx: 5.4, dur: [12, 16], every: 30, dmg: 10, box: [0, 30, 50, 34], last: { kd: 1, launch: [3, 4.5] }, r: 18 }),
      tele({ name: 'ECRAN DE FUMEE', easy: 'b', s: 6, gone: 10, r: 8 }),
      rush({ name: 'SERPENT', easy: 'u', motion: 'qcb', btn: 'k', pose: ['crouch', 'slide'], spin: 0, s: 6, vx: 4.4, dur: [16, 22], every: 30, dmg: 9, lvl: 'low', box: [0, 0, 50, 16], last: { kd: 1, launch: [1.8, 4.6] }, r: 16 }),
      airProj({ name: 'PLUIE DE KUNAIS', easy: 'air', kind: 'kunai', speed: [3.4, 4.4], fall: 3.2, dmg: 6, size: 0.7 }),
    ],
    super: proj({ name: 'MILLE LAMES', motion: 'super', kind: 'kunai', pose: ['fbW', 'toss'], s: 8, r: 34, speed: [5.2, 5.2], dmg: 5.6, hits: 6, size: 1.6, hs: 22, bs: 14, last: { kd: 1, launch: [3.5, 6] } }),
    super2: rush({ name: "DANSE DE L'OMBRE", motion: 'super2', btn: 'k', s: 8, vx: 4.4, dur: [48, 48], every: 6, dmg: 4.4, r: 24, last: { kd: 1, launch: [3.5, 7] } }),
  }),
  // ------------------------------------------------------------------ BOXEUR THAÏ
  C({
    id: 'aran', name: 'ARAN', title: 'LE BOXEUR THAI', scale: 1, hp: 104, walk: 1.8, jump: 7.4, power: 1.1,
    body: { muscle: 1.18, bulk: 0.97 },
    colors: { skin: 0xb87a4e, hair: 0x16121a, shorts: 0xc41e2a, gold: 0xe8b820, wrap: 0xece6d6, rope: 0xd8d0b8 },
    alt: { shorts: 0x1e3a9a, gold: 0xf0f0f0 },
    fx: ['#fff6d0', '#ffb030', '#e04810'],
    idle: { bounce: 1 },
    poses: {
      stance: mk(0, 0, [50, 168], [35, 165], [14, -2], [-6, -18]),
      hp: mk(22, -8, [40, 150], [112, 18], [30, -4], [-20, -44]),     // coup de coude
      lk: mk(-16, 4, [40, 150], [10, 140], [84, 88], [-4, -8]),       // teep
    },
    outfit: {
      bare: 1,
      torso: (t, w, M) => (t > 0.69 ? M.shorts : t > 0.6 ? M.gold : null),
      hem: { len: 0.4, f: [7.8, 8.8, 9.2], b: [7.2, 8.4, 9.2], pal: 'shorts', paint: (t, w, M) => (t > 0.86 || Math.abs(w + 0.55) < 0.11 ? M.gold : M.shorts) },
      uarm: (t, w, M) => (band(t, 0.38, 0.5) ? M.gold : null), farm: (t, w, M) => (t > 0.55 ? M.wrap : null),
      farmShade: (t, w) => (t > 0.55 && ((t * 20) | 0) % 2 ? 1 : 0),
      hand: (t, w, M) => M.wrap, shin: (t, w, M) => (t > 0.7 ? M.wrap : null), foot: (t, w, M) => (t < 0.55 ? M.wrap : null),
      head: (t, w, M) => (band(t, 0.2, 0.262) ? M.rope : shortHair(t, w) ? M.hair : null),
      back: (S) => { const q = S.hp(0.24, -0.5); S.sp.ribbon(S.sp.chain('mongkol', 2, 4.5 * S.s, q[0], q[1], -0.5, 0.6), 1.3 * S.s, 1 * S.s, S.Bk.rope); },
    },
    specials: [
      rise({ name: 'COUDE ASCENDANT', easy: 'd' }),
      rush({ name: 'GENOU VOLANT', easy: 'f', motion: 'qcf', btn: 'k', pose: ['lkW', 'knee'], spin: 0, s: 7, vx: 4.2, dur: [14, 20], every: 30, dmg: 12, box: [0, 26, 40, 40], last: { kd: 1, launch: [2.6, 5.6] }, r: 18, hop: 4 }),
      rush({ name: 'MILLE GENOUX', easy: 'n', ai: 'close', motion: 'qcf', btn: 'p', pose: ['lkW', 'knee'], alt: ['lkW', 'lkW'], spin: 0, s: 5, vx: 0.9, dur: [24, 36], every: 6, dmg: 3.2, hs: 15, box: [4, 24, 38, 40], last: { kd: 1, launch: [2.6, 5.4] }, r: 14, hitstop: 5 }),
      rush({ name: 'TEEP', easy: 'b', ai: 'rush', motion: 'qcb', btn: 'k', pose: ['lkW', 'lk'], spin: 0, s: 8, vx: 2.4, dur: [7, 7], every: 30, dmg: 11, box: [6, 30, 52, 22], last: { kd: 1, launch: [5.2, 3.6] }, r: 20, hitstop: 12 }),
      rush({ name: 'COUDE MARTEAU', easy: 'u', ai: 'close', motion: 'qcb', btn: 'p', limb: 'hf', pose: ['hamW', 'ham'], spin: 0, s: 14, vx: 1.2, dur: [6, 6], every: 30, dmg: 14, lvl: 'high', box: [4, 0, 44, 84], last: { kd: 1, launch: [0.8, 7] }, r: 22, hitstop: 13 }),
      dive({ name: 'GENOU DU CIEL', easy: 'air', pose: ['tuck', 'knee'] }),
    ],
    super: rush({ name: 'FUREUR DU TIGRE', motion: 'super', btn: 'p', pose: ['lkW', 'knee'], alt: ['hpW', 'hp'], spin: 0, s: 8, vx: 2.8, dur: [48, 48], every: 5, dmg: 4.4, hs: 16, box: [4, 24, 44, 50], last: { kd: 1, launch: [3.6, 7.4] }, r: 22, hitstop: 4 }),
    super2: rise({ name: 'ROI DU RING', motion: 'super2', btn: 'k', limb: 'ff', pose: ['riseW', 'knee'], s: 5, invul: 26, vx: 2, vy: [9.4, 9.4], dmg: [6.2, 6.2], every: 5, box: [-4, 20, 40, 76], launch: [0.5, 5.4], last: { launch: [2.4, 8] }, r: 22 }),
  }),
  // ------------------------------------------------------------------ HOMME D'AFFAIRES
  C({
    id: 'victor', name: 'VICTOR', title: "L'HOMME D'AFFAIRES", scale: 1.02, hp: 100, walk: 1.5, jump: 7.1, power: 1.04,
    colors: { skin: 0xe6b894, hair: 0x2a2420, suit: 0x25304e, shirt: 0xf0f0f0, tie: 0xb01e2e, shoe: 0x141216, gold: 0xe0b030 },
    alt: { suit: 0x6a6a72, tie: 0x2a7a4a },
    fx: ['#f4fff0', '#7de08a', '#1e8a3c'],
    poses: { stance: mk(-2, 0, [30, 152], [-8, -2], [10, -2], [-6, -10]), win: mk(-2, -4, [30, 152], [-8, -2], [8, 2], [-8, -2]), win2: mk(-2, -4, [34, 158], [-8, -2], [8, 2], [-8, -2]) },
    outfit: {
      shoe: 1,
      torso: (t, w, M) => (t < 0.5 && w > 0.34 + t * 1.1 ? (w > 0.64 && w < 0.9 ? M.tie : M.shirt) : M.suit),
      chestShade: (t, w) => (Math.abs(w - (0.34 + t * 0.68)) < 0.05 ? 1 : w < 0.34 + t * 0.68 ? pin(t, w) : 0),
      pelvisShade: pin,
      hem: { len: 0.27, f: [7, 7.4, 7.2], b: [6.4, 7.4, 7.6], pal: 'suit' },
      uarm: (t, w, M) => M.suit, farm: (t, w, M, side) => (t > 0.9 ? M.shirt : side === 'f' && band(t, 0.8, 0.9) ? M.gold : M.suit),
      uarmShade: pin, farmShade: pin, hand: () => null,
      thigh: (t, w, M) => M.suit, shin: (t, w, M) => M.suit,
      thighShade: (t, w) => (Math.abs(w - 0.45) < 0.06 ? -1 : pin(t, w)), shinShade: (t, w) => (Math.abs(w - 0.3) < 0.07 ? -1 : 0),
      loose: { uarm: [0.9], farm: [0.9, 0.9, 1, 1.1, 1.2], thigh: [0.8, 1, 1.2, 1.4, 1.6], shin: [1.6, 1.4, 1.5, 1.7, 1.9] },
      foot: (t, w, M) => M.shoe,
      head: (t, w, M) => (t < 0.3 || (w < -0.2 && t < 0.58) ? M.hair : null),
      headShade: (t, w) => (t < 0.26 && Math.abs(w - 0.05) < 0.14 ? -1 : 0),
      hair: (S) => glasses(S, S.F.gold),
      mid: (S) => { // cravate au vent et pochette
        const k = S.at(19, 7.4 * S.bw);
        S.sp.ribbon(S.sp.chain('tie', 2, 4.2 * S.s, k[0], k[1], 0.4, 1.2), 1.9 * S.s, 1.3 * S.s, S.F.tie);
        const q = S.at(21, 2.2); S.sp.dot(q[0], q[1], S.F.shirt, 1); S.sp.dot(q[0] + 1, q[1], S.F.shirt, 1); S.sp.dot(q[0] + 2, q[1], S.F.shirt, 2);
      },
    },
    specials: [
      rise({ name: 'BONUS ANNUEL', easy: 'd' }),
      proj({ name: 'CARTE DE VISITE', easy: 'n', kind: 'card', pose: ['fbW', 'toss'], s: 9, r: 22, speed: [3.6, 5], dmg: 7, size: 0.8 }),
      rush({ name: 'OPA HOSTILE', easy: 'f', motion: 'qcf', btn: 'k', limb: 'hf', pose: ['hpW', 'rush'], spin: 0, vx: 4, dur: [16, 24], every: 40, dmg: 12, box: [0, 30, 36, 40], last: { kd: 1, launch: [3.4, 5] }, r: 20, armor: 1 }),
      grab({ name: 'CLAUSE ABUSIVE', easy: 'b' }),
      rush({ name: 'PLAN SOCIAL', easy: 'u', ai: 'close', motion: 'qcb', btn: 'k', limb: 'hf', pose: ['hamW', 'ham'], spin: 0, s: 15, vx: 0.8, dur: [6, 6], every: 30, dmg: 14, lvl: 'high', box: [4, 0, 44, 84], last: { kd: 1, launch: [0.8, 7.2] }, r: 24, hitstop: 14, quake: 1 }),
      dive({ name: 'PARACHUTE DORE', easy: 'air' }),
    ],
    super: proj({ name: 'PLUIE DE BILLETS', motion: 'super', kind: 'card', pose: ['fbW', 'toss'], s: 10, r: 36, speed: [4.4, 4.4], dmg: 6, hits: 6, size: 2, hs: 22, bs: 14, last: { kd: 1, launch: [3.5, 6] } }),
    super2: grab({ name: 'KRACH BOURSIER', motion: 'super2', btn: 'p', s: 4, range: 52, dmg: 40, launch: [1.4, 11], hitstop: 26, quake: 1 }),
  }),
  // ------------------------------------------------------------------ SUPER-HÉROS
  C({
    id: 'nova', name: 'NOVA', title: 'LE SUPER-HEROS', scale: 1.08, hp: 112, walk: 1.4, jump: 7.6, power: 1.14,
    body: { bulk: 1.07, muscle: 1.2 },
    colors: { skin: 0xf0c098, hair: 0xe8c050, suit: 0x1e58c8, red: 0xc81e28, gold: 0xf0c020 },
    alt: { suit: 0x2a2a34, red: 0x7a2ac8, gold: 0xd8d8e0 },
    fx: ['#ffffff', '#ffe060', '#ff7a14'],
    poses: { stance: mk(-4, -4, [25, 95], [-25, 60], [16, -4], [-12, -22]), fb: mk(8, -2, [20, 100], [-30, 50], [24, -6], [-16, -30]) },
    outfit: {
      shoe: 1, whiteEyes: 1,
      torso: (t, w, M) => (Math.abs(t - 0.2) * 2.6 + Math.abs(w - 0.4) < 0.3 ? M.gold : band(t, 0.58, 0.66) ? M.gold : t > 0.66 ? M.red : M.suit),
      chestShade: muscleShade,
      uarm: (t, w, M) => M.suit, farm: (t, w, M) => (t > 0.3 ? M.red : M.suit), farmShade: (t, w) => (band(t, 0.3, 0.36) ? 1 : 0),
      hand: (t, w, M) => M.red, thigh: (t, w, M) => M.suit, shin: (t, w, M) => (t > 0.24 ? M.red : M.suit), shinShade: (t, w) => (band(t, 0.24, 0.3) ? 1 : 0),
      foot: (t, w, M) => M.red,
      head: (t, w, M) => (band(t, 0.365, 0.575) && w > -0.36 ? M.red : shortHair(t, w) ? M.hair : null),
      hair: (S) => { tuft(S, 0.1, 0.3, 60, 9, 5, S.F.hair); tuft(S, 0.04, 0.1, 20, 7, 5, S.F.hair); },
      back: (S) => { // cape : deux chaînes reliées par un pan de tissu
        const a = S.at(29, -5), b = S.at(29.5, 2.5), L = 9.5 * S.s;
        const A = S.sp.chain('capeA', 4, L, a[0], a[1], -1.1, 0.7), B = S.sp.chain('capeB', 4, L, b[0], b[1], -0.5, 1.0);
        const pts = [...A.map((q) => [q.x - 4 * S.s, q.y]), ...B.slice().reverse().map((q) => [q.x + 2 * S.s, q.y])];
        S.sp.poly(pts, S.Bk.red, 3, (x, y) => { const k = Math.sin(x * 0.42 / RES + y * 0.09 / RES); return k > 0.55 ? -1 : k < -0.5 ? 1 : 0; });
      },
    },
    specials: [
      rise({ name: 'ASCENSION', easy: 'd', vy: [6.8, 8.2], dmg: [12, 15] }),
      proj({ name: 'RAYON STELLAIRE', easy: 'n', kind: 'beam', pose: ['fbW', 'fb'], s: 11, r: 26, speed: [5, 6.4], dmg: 8, size: 0.9 }),
      rush({ name: 'VOL SUPERSONIQUE', easy: 'f', motion: 'qcf', btn: 'k', limb: 'hf', pose: ['hpW', 'fly'], spin: 0, s: 9, vx: 5, dur: [16, 24], every: 40, dmg: 13, box: [0, 24, 46, 30], last: { kd: 1, launch: [3.6, 5] }, r: 20, armor: 1 }),
      proj({ name: 'ONDE DE CHOC', easy: 'b', motion: 'qcb', btn: 'p', pose: ['hamW', 'ham'], s: 16, speed: [3, 3], life: 34, dmg: 10, lvl: 'low', ground: 1, r: 26 }),
      rise({ name: 'METEORE', easy: 'u', ai: 'rush', motion: 'qcb', btn: 'k', limb: 'ff', pose: ['riseW', 'splash'], s: 8, vx: 3, vy: [6.6, 7.8], invul: 0, hitOn: 'down', lvl: 'high', dmg: [14, 16], box: [-18, -4, 46, 40], launch: [1.8, 4.6], r: 16 }),
      dive({ name: 'PIQUE SOLAIRE', easy: 'air', pose: ['tuck', 'fly'], vx: 4, vy: 4.4 }),
    ],
    super: proj({ name: 'SUPERNOVA', motion: 'super', kind: 'beam', s: 12, r: 40, speed: [5.4, 5.4], dmg: 5.6, hits: 7, size: 2.2, hs: 22, bs: 14, last: { kd: 1, launch: [3.4, 6.5] } }),
    super2: rush({ name: 'JUSTICE', motion: 'super2', btn: 'k', limb: 'hf', pose: ['hpW', 'fly'], spin: 0, s: 10, vx: 5.2, dur: [30, 30], every: 7, dmg: 8, box: [0, 16, 46, 50], last: { kd: 1, launch: [4.5, 7.5] }, r: 26, armor: 1 }),
  }),
];

// Each expansion fighter has a distinct movement profile and a named six-move kit.
for (const [i, spec] of NEW_FIGHTERS.entries()) {
  const base = CHARS[spec.base], n = spec.moves;
  const fast = [1,6,7,8,9,11].includes(i), heavy = [0,4].includes(i);
  const kind = i === 2 ? 'ball' : i === 10 ? 'card' : i === 8 || i === 9 ? 'disc' : i === 0 || i === 4 ? 'beam' : undefined;
  CHARS.push({ ...base, id:spec.id,name:spec.name,title:spec.title,homeStage:spec.stage,
    scale:heavy?1.06:i===7?.98:1, hp:heavy?112:fast?94:102,
    walk:fast?1.95:heavy?1.35:1.65,jump:i===0?8.8:fast?8:7.3,power:heavy?1.08:fast?.94:1,
    fx:spec.fx,poses:{...base.poses},
    specials:[
      rise({name:n[0],easy:'d',limb:fast?'ff':'hf',vy:i===0?[8.5,9.5]:[6.6,8],dmg:heavy?[13,16]:[10,13]}),
      proj({name:n[1],easy:'n',kind,speed:fast?[3.4,4.6]:[2.2,3.8],size:heavy?1.3:1,dmg:heavy?10:8}),
      rush({name:n[2],easy:'f',motion:'qcf',spin:[1,5,11].includes(i)?1:0,vx:fast?4.1:2.6,dur:[18,28],every:fast?7:12,dmg:fast?3:5}),
      [0,4,7].includes(i)?tele({name:n[3],easy:'b'}):rush({name:n[3],easy:'b',motion:'qcb',spin:0,s:9,vx:1.6,dur:[7,7],every:30,dmg:12,limb:'hf',pose:['hpW','hp']}),
      proj({name:n[4],easy:'u',motion:'qcb',btn:'k',ground:1,s:16,speed:[2.8,3.2],life:75,dmg:10}),
      airProj({name:n[5],easy:'air',kind,dmg:7})
    ],
    super:proj({name:n[6],motion:'super',kind,s:10,r:38,speed:[4.6,4.6],dmg:5.5,hits:7,size:2.2,last:{kd:1,launch:[3.2,6.5]}}),
    super2:rise({name:n[7],motion:'super2',btn:'k',limb:'ff',invul:25,vy:[9,9],dmg:[6,6],every:5,last:{launch:[3,8]}})
  });
}

for(const ch of CHARS)diversify(ch);
