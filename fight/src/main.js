import { createMobileUI } from './mobile.js';
import { TeamMatch } from './team.js';
import { MiniGame, MINI_MODES } from './minigames.js';
import { loadArt } from './art.js';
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
ctx.imageSmoothingEnabled = true;
canvas.width = 1280; canvas.height = 896;
ctx.fillStyle = '#17121f'; ctx.fillRect(0,0,1280,896);
ctx.fillStyle = '#f5bc63'; ctx.font = '26px system-ui'; ctx.textAlign = 'center'; ctx.fillText('PRÉPARATION DU TOURNOI…',640,448);
await loadArt();
const stages = makeStages();
const arenaSelect = document.getElementById('arena');
arenaSelect.innerHTML = '<option value="-1">Décor du personnage</option><option value="-2">Aléatoire</option>' + stages.map((s,i)=>`<option value="${i}">${s.name}</option>`).join('');
const audio = new Sound();
const input = new Input();
const LEVELS = ['FACILE', 'NORMAL', 'DIFFICILE'];
const DARK = '#1a0a2a';

addEventListener('pointerdown', () => audio.init(), { once: true });
addEventListener('keydown', () => audio.init(), { once: true });

// Portraits : un rendu du sprite par personnage (et sa variante de couleur)
const portraits = CHARS.map((ch) => [ch.mat, ch.mat2].map((mat) => {
  const sp = new Sprite();
  sp.render(ch, mat, ch.poses.stance || POSES.stance);
  const thumb=document.createElement('canvas');thumb.width=224;thumb.height=208;thumb.getContext('2d').drawImage(sp.canvas,0,0,224,208);return {canvas:thumb,ox:sp.ox,oy:sp.oy,w:sp.w,h:sp.h};
}));
const animSprite = new Sprite(), liveSprites = Array(CHARS.length);

// ---------- État global ----------
const G = {
  scene: 'title', t: 0, mode: 'arcade', level: 1, cursor: 0, sel: [0, 1], ready: [false, false],
  match: null, cpu: null, paused: false, arcade: 0, order: [], result: null, count: 0, demo: false,
};
const mobile = createMobileUI({screen:document.getElementById('screen'),getScene:()=>G.scene,onLayout:box=>{canvas.width=Math.round(box.width*Math.min(devicePixelRatio||1,2));canvas.height=Math.round(box.height*Math.min(devicePixelRatio||1,2));if(G.match)G.match.viewW=224*box.width/box.height;},
  onReset:()=>input.reset(),onPause:(force=false)=>{if(force)autoPause();else input.taps.add(G.scene==='mini'&&!G.mini?.done?'Escape':'Enter');},
  onMenu:()=>{audio.music(false);G.result=null;go('mode');},
  onAction:()=>{if(G.scene==='mini')startMini();else if(G.mode==='training')input.taps.add('KeyR');else if(isTeam())input.taps.add('KeyT');}
});
const go = (scene) => { G.scene = scene; G.t = 0; G.cursor = 0; G.wait = 0; syncUI(); };
const isLocal = () => G.mode === 'versus' || G.mode === 'teamlocal';
const isTeam = () => G.mode === 'team' || G.mode === 'teamlocal';
function confirmSelection(i) {
  if(G.ready[i]) return;
  if(isTeam()) {
    if(G.picks[i].includes(G.sel[i])) { audio.play('block'); return; }
    G.picks[i].push(G.sel[i]);
    if(G.picks[i].length<2) G.sel[i]=(G.sel[i]+1)%CHARS.length;
    else { G.ready[i]=true; G.sel[i]=G.picks[i][0]; }
  } else G.ready[i]=true;
  audio.play('ok');
}
function pickStage() {
  const value=Number(arenaSelect.value);
  if(value>=0) return stages[value]||stages[0];
  if(value===-2) return stages[Math.floor(Math.random()*stages.length)];
  const ch=CHARS[G.sel[G.mode==='arcade'?1:0]];
  const home=ch.homeStage||(['temple','temple','rooftop','rooftop','temple','docks','rooftop','docks'][G.sel[G.mode==='arcade'?1:0]]);
  return stages.find(s=>s.id===home)||stages[0];
}
function startMini() {
  const stage=pickStage();audio.music(false);audio.music(true,stages.indexOf(stage));G.mini=new MiniGame({kind:G.mode,char:CHARS[G.sel[0]],stage,audio});G.paused=false;go('mini');
}
function launch(mode) {
  audio.init(); audio.music(false); G.demo = false; G.mode = mode; G.ready = [false, !isLocal()]; G.picks=[[],[]];
  if(mode==='team') { const pool=[...CHARS.keys()].sort(()=>Math.random()-.5); G.picks[1]=pool.slice(0,2); G.sel[1]=G.picks[1][0]; }
  G.result = null; G.paused = false; go('select'); mobile.launch();
}
function syncUI() {
  mobile.update();
  const action=document.getElementById('mobile-action');action.hidden=!(G.scene==='mini'||(G.scene==='fight'&&(G.mode==='training'||isTeam())));action.textContent=G.scene==='mini'?'Rejouer':G.mode==='training'?'Replacer':'Relais';
  document.body.dataset.scene = G.scene; document.body.dataset.mode=G.mode;
  if (G.scene !== 'fight' && G.scene !== 'mini') document.getElementById('now-playing').textContent = ''; 
  document.getElementById('status').textContent = G.scene === 'mini' ? G.mini.info.name+' / RECORD : '+G.mini.best+' / ECHAP : PAUSE' : G.scene === 'fight' ? (G.mode === 'training' ? 'LABORATOIRE • R : réinitialiser • B : garde du mannequin' : 'COMBAT EN COURS • Échap : pause') : `${CHARS.length} COMBATTANTS / ${stages.length} ARENES / 2V2 + 3 DEFIS`;
  document.getElementById('team-tools').hidden = !(G.scene === 'fight' && isTeam());
  document.getElementById('mini-tools').hidden = G.scene !== 'mini';
  document.getElementById('training-tools').hidden = !(G.scene === 'fight' && G.mode === 'training');
}
for (const el of document.querySelectorAll('[data-mode]')) el.onclick = () => launch(el.dataset.mode);
document.getElementById('difficulty').onchange=e=>G.level=Number(e.target.value);
document.getElementById('fx-quality').onchange=e=>document.body.classList.toggle('reduced-fx',e.target.value==='reduced');
if(matchMedia('(prefers-reduced-motion: reduce)').matches){document.body.classList.add('reduced-fx');document.getElementById('fx-quality').value='reduced';}
document.getElementById('sound').onclick = () => { audio.init(); const muted = audio.toggleMute(); document.getElementById('sound').textContent = muted ? 'Son : OFF' : 'Son : ON'; };
document.getElementById('filter').onclick = () => document.body.classList.toggle('crt');

document.getElementById('music-volume').oninput = e => { audio.score.volume = Number(e.target.value)/100; if (audio.score.bus) audio.score.bus.gain.value = audio.score.volume*.8; };
document.getElementById('tag1').onclick = () => input.taps.add('KeyT');
document.getElementById('tag2').onclick = () => input.taps.add('KeyY');
document.getElementById('mini-pause').onclick = () => input.taps.add('Escape');
document.getElementById('mini-retry').onclick = () => startMini();
document.getElementById('mini-exit').onclick = () => { audio.music(false);go('mode'); };
document.getElementById('reset').onclick = () => input.taps.add('KeyR');
document.getElementById('guard').onclick = () => input.taps.add('KeyB');
canvas.addEventListener('pointerdown', e => {
  const r=canvas.getBoundingClientRect(),logicalWidth=r.width/r.height*VIEW_H, x=(e.clientX-r.left)/r.height*VIEW_H-(logicalWidth-VIEW_W)/2,y=(e.clientY-r.top)/r.height*VIEW_H;
  if (G.scene === 'title') { audio.init(); go('mode'); }
  else if (G.scene === 'select') {
    const col = Math.floor((x-6)/39), row = Math.floor((y-20)/39);
    if (col >= 0 && col < 8 && row >= 0 && row < 4) { const i = G.ready[0] && isLocal() ? 1 : 0; if(!G.ready[i]) { G.sel[i] = row*8+col; confirmSelection(i); } }
  } else if (G.scene === 'vs') startMatch();
});
function autoPause() { input.reset(); if ((G.scene === 'fight' || G.scene === 'mini') && G.result === null) { G.paused = true; audio.music(false); G.cursor = 0; } }
addEventListener('blur', autoPause);
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });
syncUI();

function startMatch() {
  const [a, b] = G.sel;
  const stage = pickStage();
  G.cpu = isLocal() || G.mode === 'training' ? null : new CPU(G.mode === 'arcade' ? Math.min(2, G.level + (G.arcade >= 4 ? 1 : 0)) : G.level);
  const options={chars:[CHARS[a],CHARS[b]],stage,audio,onEnd:w=>{G.result=w;G.endT=0;}};
  G.match = isTeam() ? new TeamMatch({...options,teams:G.picks.map(p=>p.map(i=>CHARS[i]))}) : new Match(options);
  G.match.training = G.mode === 'training'; G.guardDummy = false; document.getElementById('guard').textContent = 'Garde : OFF';
  G.result = null; G.paused = false;
  audio.music(true, stages.indexOf(stage));
  document.getElementById('now-playing').textContent = '♫ ' + audio.score.theme.title.toUpperCase() + ' / ' + stage.name;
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
  const solo = !isLocal() || G.scene === 'title' || G.scene === 'mode';
  const m1 = input.menu(0, solo), m2 = input.menu(1);
  if (input.tapped('F2')) { const muted = audio.toggleMute(); document.getElementById('sound').textContent = muted ? 'Son : OFF' : 'Son : ON'; }
  if (input.tapped('KeyV')) document.body.classList.toggle('crt');

  switch (G.scene) {
    case 'title':
      if (m1.ok && G.t > 20) { audio.play('ok'); go('mode'); }
      break;
    case 'mode': {
      const n = 8;
      if (m1.up) { G.cursor = (G.cursor + n - 1) % n; audio.play('move'); }
      if (m1.down) { G.cursor = (G.cursor + 1) % n; audio.play('move'); }
      if (G.cursor === 6 && (m1.left || m1.right)) { G.level = (G.level + (m1.right ? 1 : 2)) % 3; audio.play('move'); }
      if (m1.ok) {
        audio.play('ok');
        if (G.cursor === 0) launch('arcade');
        else if (G.cursor === 1) launch('versus');
        else if (G.cursor === 2) launch('training');
        else if (G.cursor === 3) launch('team');
        else if (G.cursor === 4) launch('teamlocal');
        else if (G.cursor === 5) go('mini-menu');
        else if (G.cursor === 6) G.level = (G.level + 1) % 3;
        else go('controls');
      }
      if (m1.back) go('title');
      break;
    }
    case 'controls': if ((m1.ok || m1.back) && G.t > 10) { go('mode'); G.cursor = 7; } break;
    case 'select': {
      [m1, m2].forEach((m, i) => {
        if (!isLocal() && i === 1) return;
        if (!G.ready[i]) {
          const c = G.sel[i];
          if (m.left) G.sel[i] = Math.floor(c/8)*8+(c%8+7)%8;
          if (m.right) G.sel[i] = Math.floor(c/8)*8+(c%8+1)%8;
          if (m.up) G.sel[i]=(c+CHARS.length-8)%CHARS.length;
          if (m.down) G.sel[i]=(c+8)%CHARS.length;
          if (G.sel[i] !== c) audio.play('move');
          if (m.ok && G.t > 10) confirmSelection(i);
        }
      });
      if (m1.back) { go('mode'); break; }
      if (G.ready[0] && G.ready[1] && !G.wait) G.wait = 30;
      if (G.wait && --G.wait === 0) { if (G.mode === 'arcade') startArcade(); else if(MINI_MODES[G.mode]) startMini(); else go('vs'); }
      break;
    }
    case 'mini-menu':
      if(m1.up||m1.down)G.cursor=(G.cursor+(m1.up?2:1))%3;
      if(m1.ok)launch(Object.keys(MINI_MODES)[G.cursor]);
      if(m1.back)go('mode');
      break;
    case 'mini':
      if(G.mini.done&&m1.back){audio.music(false);go('mini-menu');break;}
      if(input.tapped('Escape') || (input.tapped('Enter')&&!G.mini.done)) { G.paused=!G.paused;audio.music(!G.paused,stages.indexOf(G.mini.arena.stage),G.mini.t/60); }
      if(G.mini.done&&m1.ok&&G.t>20){startMini();break;}
      if(!G.paused)G.mini.update(input.player(0,true));
      break;
    case 'vs': if (G.t > 110 || (m1.ok && G.t > 20)) startMatch(); break;
    case 'fight': {
      const M = G.match;
      if (input.tapped('Escape') || input.tapped('Enter')) { if (G.result === null) { G.paused = !G.paused; audio.music(!G.paused, stages.indexOf(M.stage)); G.cursor = 0; G.list = false; audio.play('move'); } }
      if (G.paused) {
        if (G.list) { if (m1.ok || m1.back) G.list = false; break; }
        if (m1.up || m1.down) { G.cursor = (G.cursor + (m1.up ? 2 : 1)) % 3; audio.play('move'); }
        if (m1.ok && !input.tapped('Enter')) { if (G.cursor === 0) { G.paused = false; audio.music(true, stages.indexOf(M.stage)); } else if (G.cursor === 1) G.list = true; else { audio.music(false); go('title'); } }
        break;
      }
      if (M.training && input.tapped('KeyR')) M.newRound();
      if (M.training && input.tapped('KeyB')) { G.guardDummy = !G.guardDummy; document.getElementById('guard').textContent = G.guardDummy ? 'Garde : ON' : 'Garde : OFF'; }
      const i1 = G.demo ? G.cpu0.read(M.f[0], M.f[1], M) : input.player(0, !isLocal());
      const i2 = M.training ? { guard: G.guardDummy } : G.cpu ? G.cpu.read(M.f[1], M.f[0], M) : input.player(1);
      if(isTeam()) { i1.tag=input.tapped('KeyT') || input.player(0).tag; i2.tag=G.cpu ? M.f[1].hp<M.f[1].ch.hp*.4 && M.teams[1][1-M.active[1]].hp>M.f[1].hp : input.tapped('KeyY') || input.player(1).tag; }
      M.update(i1, i2);
      audio.score.intensity = Math.max(...M.f.map(f => 1 - f.hp / f.ch.hp));
      document.body.classList.toggle('fury', M.f[0].meter >= 100 && M.phase === 'fight');
      if (G.result !== null && ++G.endT > 30) {
        audio.music(false);
        if (isLocal() || isTeam()) go('rematch');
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
        if (G.cursor === 0) go('vs'); else if (G.cursor === 1) { launch(G.mode); } else go('title');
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

function draw(alpha=1) {
  const logicalWidth=canvas.width/canvas.height*VIEW_H,scale=canvas.height/VIEW_H;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(scale,0,0,scale,0,0);
  if(G.scene!=='fight')ctx.translate((logicalWidth-VIEW_W)/2,0);
  ctx.imageSmoothingEnabled = true;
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
      menuList(['ARCADE', 'VERSUS 2 JOUEURS', 'ENTRAINEMENT', '2V2 RELAIS VS CPU', '2V2 RELAIS LOCAL', 'MINI JEUX', `DIFFICULTE : ${LEVELS[G.level]}`, 'COMMANDES'], 62, G.cursor);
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
      line('ESQUIVE : Q / A OU P + K (20 POW)',180,'#b4e6ed');
      line('RECUL AU DERNIER INSTANT : GARDE PARFAITE',190,'#b4e6ed');
      line('ECHAP : PAUSE   F2 : SON   V : FILTRE ECRAN', 204, '#a8a8c0');
      break;
    case 'mini-menu':
      backdrop(1,.75);title('LES DEFIS',30,3);
      menuList(Object.values(MINI_MODES).map(m=>m.name),90,G.cursor);
      line('3 EPREUVES / RECORDS SAUVEGARDES',170,'#bde6d9');line('ECHAP : RETOUR',206,'#aaa');break;
    case 'mini':
      G.mini.draw(ctx);
      if(G.paused){ctx.fillStyle='rgba(8,6,24,.8)';ctx.fillRect(0,0,320,224);title('PAUSE',85);line('ECHAP : REPRENDRE',125);}
      break;
    case 'select': {
      backdrop(1,.78);
      line(isTeam()?'CHOISIS DEUX COMBATTANTS PAR EQUIPE':'CHOISIS TON COMBATTANT',6,'#ffe0a3');
      CHARS.forEach((ch,i)=>{
        const x=6+i%8*39,y=20+Math.floor(i/8)*39,bw=35,bh=34;
        ctx.fillStyle='#171d30';ctx.fillRect(x,y,bw,bh);
        ctx.save();ctx.beginPath();ctx.rect(x,y,bw,bh);ctx.clip();
        const grad=ctx.createLinearGradient(x,y,x+bw,y+bh);grad.addColorStop(0,ch.fx[2]);grad.addColorStop(1,'#101522');ctx.fillStyle=grad;ctx.fillRect(x,y,bw,bh);
        portrait(i,false,x+17,y+48*ch.scale,.48,false,G.sel.includes(i)?(liveSprites[i]??=new Sprite()):null);ctx.restore();
        text(ctx,ch.name,x+bw/2,y+bh-7,{align:'center',color:'#fff',outline:'#080b16'});
        [0,1].forEach(side=>{
          if(side===1&&!isLocal())return;
          const picked=isTeam()&&G.picks[side].includes(i),focused=G.sel[side]===i;
          if(!picked&&!focused)return;
          ctx.strokeStyle=side?'#77d7ff':'#ffb678';ctx.lineWidth=picked?1.5:.7;ctx.strokeRect(x-1-side,y-1-side,bw+2+side*2,bh+2+side*2);
          text(ctx,picked?String(G.picks[side].indexOf(i)+1):side?'2P':'1P',x+2+side*22,y+2,{color:side?'#8adeff':'#ffcf94',outline:'#090912'});
        });
      });
      const ch=CHARS[G.sel[0]];line(ch.name+' / '+ch.title,180,'#ffe0a3');
      line(isTeam()?G.picks.map((p,i)=>(i?'BLEU ':'ORANGE ')+p.map(c=>CHARS[c].name).join(' + ')).join('  /  '):ch.specials.slice(0,3).map(m=>m.name).join(' / '),192,'#b1dae8');
      line(isTeam()?'2 MEMBRES DIFFERENTS / T ET Y : RELAIS':isLocal()?'J1 : ZQSD + U   J2 : FLECHES + O':'CLIQUE SUR UN PORTRAIT OU DIRECTIONS + POING',210,'#a8a8c0');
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
      if(isTeam()) line(G.picks.map(p=>p.map(i=>CHARS[i].name).join(' + ')).join(' VS '),14,'#ffe0a3');
      if (G.mode === 'arcade') line(`COMBAT ${G.arcade + 1} / ${G.order.length}`, 12, '#ffd23a');
      break;
    }
    case 'fight':
      G.match.viewW=logicalWidth;G.match.draw(ctx,alpha);
      if (G.paused) {
        ctx.fillStyle = 'rgba(8,6,24,0.7)'; ctx.fillRect(0,0,logicalWidth,VIEW_H);ctx.save();ctx.translate((logicalWidth-VIEW_W)/2,0);
        if (G.list) moveList();
        else { title('PAUSE', 50); menuList(['REPRENDRE', 'LISTE DES COUPS', 'QUITTER'], 104, G.cursor); }ctx.restore();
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
  draw(Math.min(1,acc/(1000/60)));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Accès console / tests automatisés
window.__poses = POSES;
window.__fight = {
  G, CHARS, update, draw, input, Sprite, launch, startMatch, startMini, stages,
  demo(a = 0, b = 1, level = 2) { G.mode = 'demo'; G.demo = true; G.level = level; G.sel = [a, b]; G.cpu0 = new CPU(level); startMatch(); },
};
