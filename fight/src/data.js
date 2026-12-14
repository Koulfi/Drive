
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

export { proj, airProj, rise, rush, dive, grab, tele };

/** Notations pour la liste des coups : commande simplifiée (bouton Spécial) et manipulation classique. */
export const MOTION = { qcf: '↓↘→', qcb: '↓↙←', dp: '→↓↘', super: '↓↘→↓↘→', super2: '↓↙←↓↙←' };
const EASY = { n: 'SP', f: '→ + SP', b: '← + SP', d: '↓ + SP', u: '↑ + SP', df: '↘ + SP', air: 'SAUT, SP' };
export const classic = (sp) => `${sp.air ? 'SAUT ' : ''}${MOTION[sp.motion]} ${sp.btn === 'p' ? 'P' : 'K'}`;
export const simple = (sp, ch) => (sp === ch.super ? 'SP + P FORT' : sp === ch.super2 ? 'SP + K FORT' : EASY[sp.easy]);
