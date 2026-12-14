import { makeMaterials } from './sprite.js';

// ---------- Coups normaux (communs, ajustés par la puissance et l'allonge du personnage) ----------
// s/a/r : images de préparation / actives / récupération. box : [x avant, y bas, largeur, hauteur].
const N = (o) => ({ lvl: 'mid', push: 2.6, hitstop: 6, sfx: 'l', ...o });
export const NORMALS = {
  a: N({ limb: 'hf', pose: ['lpW', 'lp'], s: 3, a: 3, r: 6, dmg: 4, hs: 14, bs: 9, box: [8, 54, 36, 12], cancel: 1, chain: 1 }),
  b: N({ limb: 'hb', trail: 1, pose: ['hpW', 'hp'], s: 6, a: 4, r: 14, dmg: 9, hs: 20, bs: 14, box: [8, 50, 44, 15], cancel: 1, push: 3.6, hitstop: 10, sfx: 'h' }),
  c: N({ limb: 'ff', pose: ['lkW', 'lk'], s: 4, a: 3, r: 8, dmg: 5, hs: 14, bs: 10, box: [8, 32, 44, 13], cancel: 1, chain: 1 }),
  d: N({ limb: 'fb', trail: 1, pose: ['hkW', 'hk'], s: 8, a: 4, r: 17, dmg: 10, hs: 21, bs: 15, box: [8, 52, 48, 18], push: 4, hitstop: 10, sfx: 'h' }),
  ca: N({ pose: ['crouch', 'clp'], s: 3, a: 3, r: 6, dmg: 3, hs: 13, bs: 9, box: [8, 34, 38, 10], cancel: 1, chain: 1, crouch: 1 }),
  cb: N({ limb: 'hb', trail: 1, pose: ['chpW', 'chp'], s: 5, a: 5, r: 15, dmg: 9, hs: 20, bs: 14, box: [4, 44, 26, 52], cancel: 1, crouch: 1, push: 3, hitstop: 10, sfx: 'h', launchAir: [1.2, 6] }),
  cc: N({ pose: ['crouch', 'clk'], s: 4, a: 3, r: 7, dmg: 4, hs: 13, bs: 9, box: [8, 2, 44, 12], lvl: 'low', cancel: 1, chain: 1, crouch: 1 }),
  cd: N({ limb: 'fb', trail: 1, pose: ['crouch', 'chk'], s: 7, a: 4, r: 20, dmg: 9, hs: 20, bs: 15, box: [8, 0, 52, 14], lvl: 'low', crouch: 1, kd: 1, launch: [1.6, 4.2], hitstop: 10, sfx: 'h' }),
  ja: N({ limb: 'hf', pose: ['jumpUp', 'jp'], s: 4, a: 14, r: 0, dmg: 7, hs: 16, bs: 11, box: [2, 8, 36, 36], lvl: 'high', air: 1, hitstop: 8 }),
  jc: N({ limb: 'ff', trail: 1, pose: ['jumpUp', 'jk'], s: 5, a: 14, r: 0, dmg: 8, hs: 17, bs: 12, box: [2, 0, 44, 30], lvl: 'high', air: 1, hitstop: 8, sfx: 'h' }),
};
NORMALS.jb = { ...NORMALS.ja, dmg: 9, hs: 18, sfx: 'h' };
NORMALS.jd = { ...NORMALS.jc, dmg: 10, hs: 19 };
export const THROW = { throw: 1, pose: ['throw', 'throw'], s: 3, a: 2, r: 22, dmg: 13, range: 36, launch: [3.2, 5.6], hitstop: 12, sfx: 'h' };

// ---------- Coups spéciaux ----------
// ai : rôle du coup pour l'ordinateur (zone, aa = anti-aérien, rush, grab, air, tele).
const proj = (o) => ({ type: 'proj', ai: 'zone', motion: 'qcf', btn: 'p', pose: ['fbW', 'fb'], s: 12, r: 24, speed: [2.5, 3.9], dmg: 8, hs: 18, bs: 12, push: 3, life: 200, size: 1, ...o });
const airProj = (o) => proj({ ai: 'air', air: 1, pose: ['jumpUp', 'jp'], s: 8, r: 8, speed: [2.6, 3.6], fall: 2.4, dmg: 7, ...o });
const rise = (o) => ({ type: 'rise', ai: 'aa', motion: 'dp', btn: 'p', limb: 'hf', trail: 1, pose: ['riseW', 'rise'], s: 4, r: 12, invul: 11, vx: 1.5, vy: [6.6, 8], dmg: [11, 14], hs: 20, bs: 16, box: [0, 30, 30, 62], kd: 1, launch: [1.4, 7], hitstop: 12, sfx: 'h', ...o });
const rush = (o) => ({ type: 'rush', ai: 'rush', motion: 'qcb', btn: 'k', limb: 'ff', trail: 1, pose: ['lkW', 'spin'], s: 8, r: 16, dur: [22, 36], vx: 3, every: 10, dmg: 4, hs: 18, bs: 13, push: 1.2, box: [-6, 36, 52, 20], spin: 1, last: { kd: 1, launch: [2.6, 5] }, hitstop: 7, sfx: 'h', ...o });
const dive = (o) => ({ type: 'dive', ai: 'air', air: 1, motion: 'qcb', btn: 'k', limb: 'ff', trail: 1, pose: ['tuck', 'dive'], s: 5, r: 8, vx: 3.4, vy: 5.2, dmg: 9, hs: 18, bs: 12, push: 2.4, box: [0, -6, 34, 34], lvl: 'high', hitstop: 9, sfx: 'h', ...o });
const grab = (o) => ({ type: 'grab', ai: 'grab', throw: 1, motion: 'qcb', btn: 'p', pose: ['throw', 'slam'], s: 5, a: 2, r: 34, range: 46, dmg: 20, launch: [2.4, 8.2], hitstop: 16, sfx: 'h', kd: 1, ...o });
const tele = (o) => ({ type: 'tele', ai: 'tele', motion: 'qcb', btn: 'p', pose: ['tele', 'tele'], s: 8, gone: 12, r: 10, ...o });

const C = (o) => ({ ...o, mat: makeMaterials(o.colors), mat2: makeMaterials({ ...o.colors, ...o.alt }) });

export const CHARS = [
  C({
    id: 'kaz', name: 'KAZ', title: 'LE POING DU VENT', scale: 1.15, bulk: 1, hp: 100, walk: 1.65, jump: 7.4, power: 1,
    colors: { skin: 0xe8b088, hair: 0x2a2030, top: 0xf0f0f4, pants: 0xe6e6ee, glove: 0xc82828, shoes: 0xe8b088, belt: 0x1c1c22, band: 0xd02020, trim: 0xc82828 },
    alt: { top: 0x3050c0, pants: 0x2a48b0, band: 0xf0d020, glove: 0xf0d020, trim: 0xf0d020 },
    style: { kind: 'gi', hair: 'spiky', band: 1 }, fx: ['#eaffff', '#62d8ff', '#1d6bff'],
    specials: [
      rise({ name: 'DRAGON ASCENDANT', easy: 'd' }),
      proj({ name: 'ONDE DE VENT', easy: 'n' }),
      rush({ name: 'TORNADE', easy: 'u' }),
      rush({ name: 'TALON FOUDRE', easy: 'f', ai: 'rush', motion: 'qcf', btn: 'k', pose: ['axeW', 'axe'], spin: 0, s: 14, vx: 2.6, dur: [8, 8], every: 30, dmg: 11, lvl: 'high', box: [4, 10, 44, 60], last: { kd: 1, launch: [1.2, 3.6] }, r: 18, hop: 3.4, hitstop: 11 }),
      rush({ name: 'PAUME DU VIDE', easy: 'b', ai: 'close', motion: 'qcb', btn: 'p', limb: 'hf', pose: ['fbW', 'fb'], spin: 0, s: 9, vx: 1.6, dur: [6, 6], every: 30, dmg: 13, box: [10, 34, 44, 34], last: { kd: 1, launch: [4.2, 4.4] }, r: 22, burst: 1, hitstop: 13 }),
      airProj({ name: 'ONDE PLONGEANTE', easy: 'air' }),
    ],
    super: proj({ name: 'TEMPETE FINALE', motion: 'super', s: 10, r: 36, speed: [4.6, 4.6], dmg: 6, hits: 6, size: 2.1, hs: 22, bs: 14, last: { kd: 1, launch: [3.5, 6] } }),
    super2: rise({ name: 'DRAGON CELESTE', motion: 'super2', btn: 'k', s: 5, invul: 26, vx: 1.9, vy: [9.4, 9.4], dmg: [6, 6], every: 5, box: [-4, 20, 40, 76], launch: [0.5, 5.4], last: { launch: [2.4, 8] }, r: 22 }),
  }),
  C({
    id: 'livia', name: 'LIVIA', title: "L'ECLAIR ROSE", scale: 1.09, bulk: 0.88, hp: 90, walk: 2.05, jump: 7.8, power: 0.9,
    colors: { skin: 0xf0c0a0, hair: 0xe03a8c, top: 0x18a0a8, pants: 0x20242e, glove: 0xf4f4f4, shoes: 0xe03a8c, belt: 0xf0d020, band: 0, trim: 0xf4f4f4 },
    alt: { top: 0xd86018, hair: 0x40d0e0, shoes: 0x40d0e0 },
    style: { kind: 'street', hair: 'tail' }, fx: ['#fff0fa', '#ff6ad0', '#c81e8c'],
    specials: [
      rise({ name: 'CROISSANT', easy: 'd', btn: 'k', limb: 'ff', pose: ['riseW', 'jk'], vy: [7, 8.4], box: [0, 20, 40, 60] }),
      proj({ name: 'ECLAT', easy: 'n', speed: [3.2, 4.6], dmg: 7, r: 26 }),
      rush({ name: 'FLECHE', easy: 'f', motion: 'qcf', btn: 'k', pose: ['lkW', 'jk'], spin: 0, vx: 4.6, dur: [14, 20], every: 30, dmg: 9, box: [0, 20, 48, 26], last: { kd: 1, launch: [3, 4.5] }, r: 18 }),
      rush({ name: 'MILLE ECLAIRS', easy: 'u', ai: 'close', motion: 'qcb', btn: 'p', limb: 'hf', pose: ['lpW', 'lp'], alt: ['hpW', 'hp'], spin: 0, s: 5, vx: 0.7, dur: [24, 36], every: 4, dmg: 2.2, hs: 14, box: [8, 40, 40, 30], last: { kd: 1, launch: [3, 4.6] }, r: 14, hitstop: 4 }),
      rise({ name: 'ROUE ARRIERE', easy: 'b', ai: 'escape', motion: 'qcb', btn: 'k', limb: 'ff', pose: ['riseW', 'jk'], s: 5, vx: -2.6, vy: [6.2, 7], invul: 14, flip: -1, dmg: [9, 11], box: [-6, 10, 46, 66], r: 8 }),
      dive({ name: 'PIQUE', easy: 'air' }),
    ],
    super: rush({ name: 'DANSE ECARLATE', motion: 'super', btn: 'p', s: 8, vx: 4.2, dur: [48, 48], every: 6, dmg: 4.4, r: 24, last: { kd: 1, launch: [3.5, 7] } }),
    super2: rise({ name: 'COMETE', motion: 'super2', btn: 'k', limb: 'ff', pose: ['riseW', 'jk'], s: 5, invul: 24, vx: 2.4, vy: [9.8, 9.8], dmg: [5.4, 5.4], every: 5, flip: 2, box: [-6, 10, 46, 76], launch: [0.6, 5.6], last: { launch: [3, 7.6] }, r: 20 }),
  }),
  C({
    id: 'borg', name: 'BORG', title: "LA MONTAGNE D'ACIER", scale: 1.3, bulk: 1.2, hp: 115, walk: 1.3, jump: 6.9, power: 1.18,
    colors: { skin: 0xc88a60, hair: 0x5a3a20, top: 0xc88a60, pants: 0x4a5a30, glove: 0x30303a, shoes: 0x241c18, belt: 0x8a2a1c, band: 0, trim: 0xe8e0d0 },
    alt: { pants: 0x30408a, belt: 0xf0d020, skin: 0xa87858, top: 0xa87858 },
    style: { kind: 'brute', hair: 'bald' }, fx: ['#fff6d0', '#ffb030', '#e04810'],
    specials: [
      rise({ name: 'COUP DE TETE', easy: 'd', vy: [5.6, 6.6], dmg: [13, 16], vx: 2.2 }),
      rush({ name: 'BELIER', easy: 'f', motion: 'qcf', btn: 'p', limb: 'hf', pose: ['hpW', 'rush'], spin: 0, vx: 4, dur: [16, 24], every: 40, dmg: 13, box: [0, 30, 36, 40], last: { kd: 1, launch: [3.4, 5] }, r: 20, armor: 1 }),
      proj({ name: 'SEISME', easy: 'df', motion: 'qcb', btn: 'k', pose: ['hamW', 'ham'], s: 16, speed: [3, 3], life: 34, dmg: 10, lvl: 'low', ground: 1, r: 26 }),
      grab({ name: 'ETAU', easy: 'b' }),
      rise({ name: 'BOULET', easy: 'u', ai: 'rush', motion: 'qcf', btn: 'k', limb: 'ff', pose: ['riseW', 'splash'], s: 8, vx: 3, vy: [6.4, 7.6], invul: 0, hitOn: 'down', lvl: 'high', dmg: [14, 16], box: [-18, -4, 46, 40], launch: [1.8, 4.6], r: 16 }),
      rush({ name: 'MARTEAU', easy: 'n', ai: 'close', motion: 'dp', btn: 'k', limb: 'hf', pose: ['hamW', 'ham'], spin: 0, s: 15, vx: 0.8, dur: [6, 6], every: 30, dmg: 15, lvl: 'high', box: [4, 0, 44, 80], last: { kd: 1, launch: [0.8, 7.4] }, r: 24, hitstop: 14, quake: 1 }),
    ],
    super: rush({ name: 'AVALANCHE', motion: 'super', btn: 'p', limb: 'hf', pose: ['hpW', 'rush'], spin: 0, s: 10, vx: 5, dur: [30, 30], every: 7, dmg: 8, box: [0, 20, 40, 56], last: { kd: 1, launch: [4.5, 7.5] }, r: 26, armor: 1 }),
    super2: grab({ name: 'BRISE-MONDE', motion: 'super2', btn: 'p', s: 4, range: 52, dmg: 40, launch: [1.4, 11], hitstop: 26, quake: 1 }),
  }),
  C({
    id: 'sora', name: 'SORA', title: 'LE MOINE ERRANT', scale: 1.17, bulk: 0.95, hp: 96, walk: 1.5, jump: 7.6, power: 0.95,
    colors: { skin: 0xd8a878, hair: 0xd8c070, top: 0x6a3a9a, pants: 0x4a2a78, glove: 0xd8a878, shoes: 0x3a2a20, belt: 0xe8e0c0, band: 0, trim: 0xf0c030 },
    alt: { top: 0x207050, pants: 0x185040, hair: 0xb04020 },
    style: { kind: 'monk', hair: 'hat' }, fx: ['#f6fff0', '#8cf06a', '#1ea83c'],
    specials: [
      rise({ name: 'GRUE CELESTE', easy: 'd', vy: [6.4, 7.6], dmg: [10, 13] }),
      proj({ name: 'ORBE SPIRITUEL', easy: 'n', s: 10, r: 20, speed: [1.6, 4.4], dmg: 8 }),
      rush({ name: 'PAS DU VIDE', easy: 'f', vx: 3.6, dur: [20, 30], every: 9 }),
      tele({ name: 'ECLIPSE', easy: 'b' }),
      proj({ name: 'LOTUS', easy: 'u', ai: 'trap', motion: 'qcf', btn: 'k', pose: ['tele', 'fb'], s: 14, r: 18, speed: [0.25, 0.6], life: 150, dmg: 9, size: 1.3, last: { kd: 1, launch: [2, 5.4] } }),
      airProj({ name: "PLUIE D'ESPRIT", easy: 'air', speed: [2.2, 3.4], fall: 3 }),
    ],
    super: proj({ name: 'NIRVANA', motion: 'super', s: 12, r: 40, speed: [3.4, 3.4], dmg: 5.5, hits: 7, size: 2.4, hs: 22, bs: 14, last: { kd: 1, launch: [3.2, 6.5] } }),
    super2: rush({ name: 'MILLE PAUMES', motion: 'super2', btn: 'k', limb: 'hf', pose: ['lpW', 'lp'], alt: ['hpW', 'hp'], spin: 0, s: 8, vx: 2.2, dur: [50, 50], every: 5, dmg: 4, hs: 16, box: [6, 30, 44, 44], last: { kd: 1, launch: [4, 7] }, r: 22, hitstop: 4 }),
  }),
];

/** Notations pour la liste des coups : commande simplifiée (bouton Spécial) et manipulation classique. */
export const MOTION = { qcf: '↓↘→', qcb: '↓↙←', dp: '→↓↘', super: '↓↘→↓↘→', super2: '↓↙←↓↙←' };
const EASY = { n: 'SP', f: '→ + SP', b: '← + SP', d: '↓ + SP', u: '↑ + SP', df: '↘ + SP', air: 'SAUT, SP' };
export const classic = (sp) => `${sp.air ? 'SAUT ' : ''}${MOTION[sp.motion]} ${sp.btn === 'p' ? 'P' : 'K'}`;
export const simple = (sp, ch) => (sp === ch.super ? 'SP + P FORT' : sp === ch.super2 ? 'SP + K FORT' : EASY[sp.easy]);
