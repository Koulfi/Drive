import { Match, VIEW_W, VIEW_H } from './game.js';
import { classic, simple } from './data.js';
import { CHARS } from './chars.js';
import { Sprite, POSES, RES } from './sprite.js';
import { makeStages } from './stages.js';
import { text, FIRE, ICE } from './font.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { CPU } from './ai.js';

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
const stages = makeStages();
const audio = new Sound();
const input = new Input();
const LEVELS = ['FACILE', 'NORMAL', 'DIFFICILE'];
const DARK = '#1a0a2a';

function fit() {
  const s = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H), k = s >= 2 ? Math.floor(s) : s;
  const wrap = document.getElementById('screen');
  wrap.style.width = `${VIEW_W * k}px`; wrap.style.height = `${VIEW_H * k}px`;
}
addEventListener('resize', fit); fit();
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
addEventListener('pointerdown', () => audio.init(), { once: true });
addEventListener('keydown', () => audio.init(), { once: true });

// Portraits : un rendu du sprite par personnage (et sa variante de couleur)
const portraits = CHARS.map((ch) => [ch.mat, ch.mat2].map((mat) => {
  const sp = new Sprite();
  sp.render(ch, mat, ch.poses.stance || POSES.stance);
  return sp;
}));
const animSprite = new Sprite(), liveSprites = CHARS.map(() => new Sprite());

// ---------- État global ----------
const G = {
  scene: 'title', t: 0, mode: 'arcade', level: 1, cursor: 0, sel: [0, 1], ready: [false, false],
  match: null, cpu: null, paused: false, arcade: 0, order: [], result: null, count: 0, demo: false,
};
const go = (scene) => { G.scene = scene; G.t = 0; G.cursor = 0; };

function startMatch() {
  const [a, b] = G.sel;
  const stage = stages[(G.mode === 'arcade' ? G.arcade : (Math.random() * 3) | 0) % stages.length];
  G.cpu = G.mode === 'versus' ? null : new CPU(G.mode === 'arcade' ? Math.min(2, G.level + (G.arcade >= 4 ? 1 : 0)) : G.level);
  G.match = new Match({ chars: [CHARS[a], CHARS[b]], stage, audio, onEnd: (w) => { G.result = w; G.endT = 0; } });
  G.result = null; G.paused = false;
  audio.music(true);
  go('fight');
}

function startArcade() {
  const me = G.sel[0];
  G.order = [...CHARS.keys()].filter((i) => i !== me).sort(() => Math.random() - 0.5).slice(0, 5);
  G.order.push(me); // dernier combat : son double
  G.arcade = 0; G.sel[1] = G.order[0];
  go('vs');
}

// ---------- Mise à jour des scènes ----------
function update() {
  G.t++;
  const solo = G.mode !== 'versus' || G.scene === 'title' || G.scene === 'mode';
  const m1 = input.menu(0, solo), m2 = input.menu(1);
  if (input.tapped('KeyM')) audio.toggleMute();
  if (input.tapped('KeyV')) document.body.classList.toggle('crt');

  switch (G.scene) {
    case 'title':
      if (m1.ok && G.t > 20) { audio.play('ok'); go('mode'); }
      break;
    case 'mode': {
      const n = 4;
      if (m1.up) { G.cursor = (G.cursor + n - 1) % n; audio.play('move'); }
      if (m1.down) { G.cursor = (G.cursor + 1) % n; audio.play('move'); }
      if (G.cursor === 2 && (m1.left || m1.right)) { G.level = (G.level + (m1.right ? 1 : 2)) % 3; audio.play('move'); }
      if (m1.ok) {
        audio.play('ok');
        if (G.cursor === 0) { G.mode = 'arcade'; G.ready = [false, true]; go('select'); }
        else if (G.cursor === 1) { G.mode = 'versus'; G.ready = [false, false]; go('select'); }
        else if (G.cursor === 2) G.level = (G.level + 1) % 3;
        else go('controls');
      }
      if (m1.back) go('title');
      break;
    }
    case 'controls': if ((m1.ok || m1.back) && G.t > 10) { go('mode'); G.cursor = 3; } break;
    case 'select': {
      [m1, m2].forEach((m, i) => {
        if (G.mode === 'arcade' && i === 1) return;
        if (!G.ready[i]) {
          const c = G.sel[i];
          if (m.left) G.sel[i] = (c & 4) | ((c + 3) & 3);
          if (m.right) G.sel[i] = (c & 4) | ((c + 1) & 3);
          if (m.up || m.down) G.sel[i] = c ^ 4;
          if (G.sel[i] !== c) audio.play('move');
          if (m.ok && G.t > 10) { G.ready[i] = true; audio.play('ok'); }
        }
      });
      if (m1.back) { go('mode'); break; }
      if (G.ready[0] && G.ready[1] && !G.wait) G.wait = 30;
      if (G.wait && --G.wait === 0) { if (G.mode === 'arcade') startArcade(); else go('vs'); }
      break;
    }
    case 'vs': if (G.t > 110 || (m1.ok && G.t > 20)) startMatch(); break;
    case 'fight': {
      const M = G.match;
      if (input.tapped('Escape') || input.tapped('KeyP') || input.tapped('Enter')) { if (G.result === null) { G.paused = !G.paused; G.cursor = 0; G.list = false; audio.play('move'); } }
      if (G.paused) {
        if (G.list) { if (m1.ok || m1.back) G.list = false; break; }
        if (m1.up || m1.down) { G.cursor = (G.cursor + (m1.up ? 2 : 1)) % 3; audio.play('move'); }
        if (m1.ok && !input.tapped('Enter')) { if (G.cursor === 0) G.paused = false; else if (G.cursor === 1) G.list = true; else { audio.music(false); go('title'); } }
        break;
      }
      const i1 = G.demo ? G.cpu0.read(M.f[0], M.f[1], M) : input.player(0, G.mode !== 'versus');
      const i2 = G.cpu ? G.cpu.read(M.f[1], M.f[0], M) : input.player(1);
      M.update(i1, i2);
      document.body.classList.toggle('fury', M.f[0].meter >= 100 && M.phase === 'fight');
      if (G.result !== null && ++G.endT > 30) {
        audio.music(false);
        if (G.mode === 'versus') go('rematch');
        else if (G.result === 0) {
          if (++G.arcade >= G.order.length) go('ending');
          else { G.sel[1] = G.order[G.arcade]; go('vs'); }
        } else { G.count = 9; go('continue'); }
      }
      break;
    }
    case 'rematch':
      if (m1.up || m1.down || m2.up || m2.down) { G.cursor = (G.cursor + (m1.up || m2.up ? 2 : 1)) % 3; audio.play('move'); }
      if ((m1.ok || m2.ok) && G.t > 20) {
        audio.play('ok');
        if (G.cursor === 0) go('vs'); else if (G.cursor === 1) { G.ready = [false, false]; go('select'); } else go('title');
      }
      break;
    case 'continue':
      if (G.t % 60 === 0 && --G.count < 0) { go('title'); break; }
      if (m1.ok && G.t > 20) { audio.play('ok'); go('vs'); }
      break;
    case 'ending': if ((m1.ok && G.t > 60) || G.t > 900) go('title'); break;
  }
  input.endFrame();
}

// ---------- Rendu des scènes ----------
const C = VIEW_W / 2;
const title = (str, y, s = 3, pal = FIRE) => text(ctx, str, C, y, { scale: s, color: pal, outline: DARK, align: 'center' });
const line = (str, y, col = '#fff', align = 'center', x = C) => text(ctx, str, x, y, { color: col, shadow: '#0a0a14', align });
function backdrop(i, dim = 0.6) {
  stages[i].draw(ctx, 80 + Math.sin(G.t * 0.01) * 70, G.t);
  ctx.fillStyle = `rgba(8,6,24,${dim})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
function menuList(items, y, cursor) {
  items.forEach((it, i) => {
    const on = i === cursor;
    if (on) { ctx.fillStyle = '#c8200f'; ctx.fillRect(C - 82, y + i * 16 - 3, 164, 13); ctx.fillStyle = '#ffd23a'; ctx.fillRect(C - 82, y + i * 16 - 3, 3, 13); }
    line(it, y + i * 16, on ? '#fff' : '#a8a8c0');
  });
}
function portrait(ci, alt, x, y, scale, flip, live) {
  const ch = CHARS[ci];
  let img = portraits[ci][alt ? 1 : 0].canvas, sp = portraits[ci][0];
  if (live) {
    const b = Math.sin(G.t * 0.085), b2 = Math.sin(G.t * 0.085 - 0.9), P = ch.poses.stance || POSES.stance;
    const p = { ...P, t: P.t + 1.8 * b, af: [P.af[0] + 3 * b2, P.af[1] - 5 * b2], ab: [P.ab[0] + 2.5 * b2, P.ab[1] - 4 * b2], lf: [P.lf[0] + 3 * b, P.lf[1] - 3.5 * b], lb: [P.lb[0] - 2 * b, P.lb[1] - 3.5 * b] };
    img = (live.render ? live : animSprite).render(ch, alt ? ch.mat2 : ch.mat, p, { time: G.t });
  }
  ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -scale : scale, scale);
  ctx.drawImage(img, -sp.ox, -sp.oy, sp.w, sp.h); ctx.restore();
}

function moveList() {
  const cols = G.mode === 'versus' ? [0, 1] : [0];
  cols.forEach((pi) => {
    const ch = CHARS[G.sel[pi]], x = cols.length > 1 ? 8 + pi * 160 : 70;
    text(ctx, ch.name, x, 8, { scale: 2, color: FIRE, outline: DARK });
    [...ch.specials, ch.super, ch.super2].forEach((sp, i) => {
      const y = 32 + i * 19 + (i >= ch.specials.length ? 8 : 0), sup = i >= ch.specials.length;
      text(ctx, sp.name, x, y, { color: sup ? '#ffd23a' : '#fff', shadow: '#0a0a14' });
      text(ctx, simple(sp, ch), x + 6, y + 9, { color: sup ? FIRE : '#7dff9a', shadow: '#0a0a14' });
      if (cols.length === 1) text(ctx, `OU ${classic(sp)}`, x + 86, y + 9, { color: '#9ad8ff', shadow: '#0a0a14' });
    });
  });
  line('SP : SPECIAL   P : POING   K : PIED   FURIES : JAUGE MAX', 212, '#a8a8c0');
}

function draw() {
  ctx.setTransform(RES, 0, 0, RES, 0, 0);
  ctx.imageSmoothingEnabled = false;
  switch (G.scene) {
    case 'title':
      backdrop(0, 0.45);
      text(ctx, 'FURIE', C, 44, { scale: 7, color: FIRE, outline: DARK, align: 'center' });
      text(ctx, "'98", C + 96, 84, { scale: 3, color: ICE, outline: DARK, align: 'center' });
      line('LE TOURNOI DES OMBRES', 112, '#ffd23a');
      if ((G.t >> 5) & 1) line(document.body.classList.contains('touch') ? 'TOUCHEZ OK' : 'APPUYEZ SUR ENTREE', 156);
      line('CREDIT 01', 206, '#a8a8c0');
      break;
    case 'mode':
      backdrop(1);
      title('MENU', 30);
      menuList(['ARCADE', 'VERSUS 2 JOUEURS', `DIFFICULTE : ${LEVELS[G.level]}`, 'COMMANDES'], 84, G.cursor);
      line('ECHAP : RETOUR', 206, '#a8a8c0');
      break;
    case 'controls':
      backdrop(2, 0.72);
      title('COMMANDES', 14, 2);
      [['', 'JOUEUR 1', 'JOUEUR 2'], ['BOUGER', 'Z Q S D', 'FLECHES'], ['POING', 'U / I', 'O / P'], ['PIED', 'J / K', 'L / M'], ['SPECIAL', 'ESPACE', 'MAJ DROITE']].forEach(([a, b, c], i) => {
        line(a, 40 + i * 12, '#ffd23a', 'left', 24); line(b, 40 + i * 12, '#fff', 'left', 110); line(c, 40 + i * 12, '#fff', 'left', 210);
      });
      line('GARDE : RECULER   COURSE : AVANT X2', 102, '#9ad8ff');
      line('PROJECTION : DIRECTION + POING FORT', 112, '#9ad8ff');
      line('COUPS SPECIAUX : SPECIAL + UNE DIRECTION', 126, '#7dff9a');
      line('SEUL  →  ←  ↓  ↑  OU EN SAUT : UN COUP CHACUN', 138);
      line('FURIES (JAUGE MAX) : SPECIAL + COUP FORT', 150, '#ffd23a');
      line('CLASSIQUE : ↓↘→  ↓↙←  →↓↘  + POING OU PIED', 164, '#9ad8ff');
      line('LISTE COMPLETE : PAUSE PENDANT LE COMBAT', 180, FIRE);
      line('P : PAUSE   M : SON   V : FILTRE ECRAN', 204, '#a8a8c0');
      break;
    case 'select': {
      backdrop(1, 0.7);
      title('CHOISISSEZ VOTRE COMBATTANT', 6, 1);
      CHARS.forEach((ch, i) => {
        const x = 34 + (i % 4) * 66, y = 22 + ((i / 4) | 0) * 68, bw = 56, bh = 58;
        ctx.fillStyle = '#0a0a14'; ctx.fillRect(x - 2, y - 2, bw + 4, bh + 4);
        ctx.fillStyle = ['#3a2050', '#503a1e', '#203a50', '#402a50', '#1e2a40', '#50241e', '#2a3040', '#1e3a5a'][i]; ctx.fillRect(x, y, bw, bh);
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x, y, bw, 20);
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, bw, bh); ctx.clip();          // cadrage en buste
        portrait(i, false, x + 22, y + 4 + 104 * ch.scale * (ch.build.leg > 1 ? 1.05 : 1), 1, false, G.sel.includes(i) ? liveSprites[i] : null);
        ctx.restore();
        text(ctx, ch.name, x + bw / 2, y + bh - 9, { color: '#fff', outline: '#0a0a14', align: 'center' });
        [0, 1].forEach((p) => {
          if (G.sel[p] !== i || (G.mode === 'arcade' && p === 1)) return;
          const col = p ? '#38a8ff' : '#ff3a30', blink = G.ready[p] || ((G.t >> 3) & 1);
          if (blink) { ctx.fillStyle = col; ctx.fillRect(x - 3 - p, y - 3 - p, bw + 6 + p * 2, 2); ctx.fillRect(x - 3 - p, y + bh + 1 + p, bw + 6 + p * 2, 2); ctx.fillRect(x - 3 - p, y - 3 - p, 2, bh + 6 + p * 2); ctx.fillRect(x + bw + 1 + p, y - 3 - p, 2, bh + 6 + p * 2); }
          text(ctx, p ? '2P' : '1P', x + (p ? 42 : 2), y + 2, { color: col, outline: '#0a0a14' });
        });
      });
      const ch = CHARS[G.sel[0]];
      line(ch.title, 160, '#ffd23a');
      line(ch.specials.slice(0, 3).map((s) => s.name).join(' - '), 172, '#9ad8ff');
      line(ch.specials.slice(3).map((s) => s.name).join(' - '), 182, '#9ad8ff');
      line(`FURIES : ${ch.super.name} - ${ch.super2.name}`, 194, FIRE);
      line(G.mode === 'versus' ? 'J1 : ZQSD + U    J2 : FLECHES + O' : 'DIRECTIONS PUIS POING', 210, '#a8a8c0');
      break;
    }
    case 'vs': {
      backdrop(G.mode === 'arcade' ? G.arcade % 3 : 0, 0.75);
      const k = Math.min(1, G.t / 14), same = G.sel[0] === G.sel[1];
      portrait(G.sel[0], false, -70 + 140 * k, 184, 1.5, false);
      portrait(G.sel[1], same, VIEW_W + 70 - 140 * k, 184, 1.5, true);
      text(ctx, CHARS[G.sel[0]].name, 16, 184, { scale: 2, color: '#fff', outline: DARK });
      text(ctx, CHARS[G.sel[1]].name, VIEW_W - 16, 184, { scale: 2, color: '#fff', outline: DARK, align: 'right' });
      if (G.t > 14) title('VS', 80, G.t < 20 ? 7 : 6);
      if (G.mode === 'arcade') line(`COMBAT ${G.arcade + 1} / ${G.order.length}`, 12, '#ffd23a');
      break;
    }
    case 'fight':
      G.match.draw(ctx);
      if (G.paused) {
        ctx.fillStyle = 'rgba(8,6,24,0.7)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        if (G.list) moveList();
        else { title('PAUSE', 50); menuList(['REPRENDRE', 'LISTE DES COUPS', 'QUITTER'], 104, G.cursor); }
      }
      break;
    case 'rematch':
      backdrop(0);
      title(`JOUEUR ${G.result + 1} GAGNE`, 40, 2);
      portrait(G.sel[G.result], G.result === 1 && G.sel[0] === G.sel[1], 54, 196, 1, false, animSprite);
      menuList(['REVANCHE', 'CHANGER DE COMBATTANT', 'MENU PRINCIPAL'], 100, G.cursor);
      break;
    case 'continue':
      backdrop(1, 0.8);
      title('CONTINUER ?', 50);
      text(ctx, String(Math.max(0, G.count)), C, 92, { scale: 8, color: FIRE, outline: DARK, align: 'center' });
      line('APPUYEZ SUR UN BOUTON', 180);
      break;
    case 'ending':
      backdrop(0, 0.5);
      title('FELICITATIONS !', 24, 2, ICE);
      portrait(G.sel[0], false, C, 176, 1.5, false, animSprite);
      text(ctx, CHARS[G.sel[0]].name, C, 176, { scale: 3, color: FIRE, outline: DARK, align: 'center' });
      line('CHAMPION DU TOURNOI DES OMBRES', 206, '#ffd23a');
      break;
  }
}

// ---------- Boucle à pas fixe (60 images par seconde) ----------
let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min(100, now - last); last = now;
  let n = 0;
  while (acc >= 1000 / 60 && n++ < 4) { update(); acc -= 1000 / 60; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Accès console / tests automatisés
window.__poses = POSES;
window.__fight = {
  G, CHARS, update, draw, input, Sprite,
  demo(a = 0, b = 1, level = 2) { G.mode = 'demo'; G.demo = true; G.level = level; G.sel = [a, b]; G.cpu0 = new CPU(level); startMatch(); },
};
