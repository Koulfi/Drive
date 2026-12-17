import { prepareVoices } from './voices.js';
import { createMenu } from './menu.js';
import { createDojo } from './dojo.js';
import { styleFor,notation } from './styles.js';
import { createMobileUI } from './mobile.js';
import { TeamMatch } from './team.js';
import { MiniGame, MINI_MODES } from './minigames.js';
import { loadArt, matchArt, headshot } from './art.js';
import { versus } from './versus.js';
import { Match, VIEW_W, VIEW_H } from './game.js';
import { classic, simple } from './data.js';
import { CHARS } from './chars.js';
import { Sprite, POSES, RES } from './sprite.js';
import { makeStages } from './stages.js';
import { text, FIRE, ICE } from './font.js';
import { Sound, bindSound } from './audio.js';
import { Input } from './input.js';
import { CPU } from './ai.js';

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = true;
canvas.width = 1280; canvas.height = 896;
ctx.fillStyle = '#17121f'; ctx.fillRect(0,0,1280,896);
ctx.fillStyle = '#f5bc63'; ctx.font = '26px system-ui'; ctx.textAlign = 'center'; ctx.fillText('PRÉPARATION DU TOURNOI…',640,448);
const audio=new Sound();
bindSound(audio,document.getElementById('sound'),document.getElementById('mobile-sound'));

const stages = makeStages();
const arenaSelect = document.getElementById('arena');
arenaSelect.innerHTML = '<option value="-1">Décor du personnage</option><option value="-2">Aléatoire</option>' + stages.map((s,i)=>`<option value="${i}">${s.name}</option>`).join('');

const input = new Input();

const DARK = '#1a0a2a';


const animSprite = new Sprite();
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
function go(scene) {
 if(scene==='title'||scene==='mode'){
  for(const side of [-1,1])audio.voices.stop(side);
 }
 G.scene=scene;G.t=0;G.cursor=0;G.wait=0;syncUI();
 if(scene==='vs'){
  G.arena=pickStage();G.loaded=false;G.skip=false;
  const cast=isTeam()?G.picks.flat():G.sel;
  const ids=cast.map(i=>CHARS[i].id);
  // A slow audio transfer must not hold up the match.
  prepareVoices(ids);
  const loading=Promise.all([preparation,matchArt(ids,G.arena.id)]);
  G.loading=loading;
  loading.then(()=>{if(G.loading===loading)G.loaded=true;});
 }
}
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
  return homeStage(ch);
}
function homeStage(ch){
  const home=ch.homeStage||['temple','temple','rooftop','rooftop','temple','docks','rooftop','docks'][CHARS.indexOf(ch)];
  return stages.find(s=>s.id===home)||stages[0];
}
async function startMini() {
  const stage=pickStage(),char=CHARS[G.sel[0]],kind=G.mode;
  audio.music(false);go('preparing');
  const loading=Promise.all([preparation,matchArt(kind==='rhythm'?[]:[char.id],stage.id)]);G.loading=loading;
  await loading;if(G.scene!=='preparing'||G.loading!==loading)return;
  audio.music(true,stages.indexOf(stage));G.mini=new MiniGame({kind,char,stage,audio});G.paused=false;go('mini');
}
function launch(mode) {
  if(!audio.ready)audio.init(); audio.music(false); G.demo = false; G.mode = mode; G.ready = [false, !isLocal()]; G.picks=[[],[]];
  if(mode==='team') { const pool=[...CHARS.keys()].sort(()=>Math.random()-.5); G.picks[1]=pool.slice(0,2); G.sel[1]=G.picks[1][0]; }
  G.result = null; G.paused = false; go('select'); mobile.launch();
  if(!document.body.classList.contains('immersive'))canvas.scrollIntoView({block:'center',behavior:'smooth'});
}
function syncUI() {
  document.body.classList.toggle('lobby',G.scene==='title'||G.scene==='mode');
  mobile.update();
  const action=document.getElementById('mobile-action');action.hidden=!(G.scene==='mini'||(G.scene==='fight'&&(G.mode==='training'||isTeam())));action.textContent=G.scene==='mini'?'Rejouer':G.mode==='training'?'Replacer':'Relais';
  document.body.dataset.scene = G.scene; document.body.dataset.mode=G.mode;
  if (G.scene !== 'fight' && G.scene !== 'mini') document.getElementById('now-playing').textContent = ''; 
  document.getElementById('status').textContent = G.scene === 'mini' ? G.mini.info.name+' / RECORD : '+G.mini.best+' / ECHAP : PAUSE' : G.scene === 'fight' ? (G.mode === 'training' ? 'LABORATOIRE • R : réinitialiser • B : garde du mannequin' : 'COMBAT EN COURS • Échap : pause') : `${CHARS.length} COMBATTANTS / ${stages.length} ARENES / 2V2 + 3 DEFIS`;
  document.getElementById('team-tools').hidden = !(G.scene === 'fight' && isTeam());
  document.getElementById('mini-tools').hidden = G.scene !== 'mini';
  document.getElementById('training-tools').hidden = !(G.scene === 'fight' && G.mode === 'training');
}
const menu=createMenu({audio,input,launch,characters:CHARS,getCharacter:()=>CHARS[G.sel[0]],home:()=>{
 input.reset();audio.music(false);G.result=null;go('mode');window.scrollTo(0,0);
}});
document.getElementById('difficulty').onchange=e=>G.level=Number(e.target.value);
document.getElementById('fx-quality').onchange=e=>document.body.classList.toggle('reduced-fx',e.target.value==='reduced');
if(matchMedia('(prefers-reduced-motion: reduce)').matches){document.body.classList.add('reduced-fx');document.getElementById('fx-quality').value='reduced';}
document.getElementById('tag1').onclick = () => input.taps.add('KeyT');
document.getElementById('tag2').onclick = () => input.taps.add('KeyY');
document.getElementById('mini-pause').onclick = () => input.taps.add('Escape');
document.getElementById('mini-retry').onclick = () => startMini();
document.getElementById('mini-exit').onclick = () => { audio.music(false);go('mode'); };
document.getElementById('reset').onclick = () => input.taps.add('KeyR');
document.getElementById('guard').onclick = () => input.taps.add('KeyB');
canvas.addEventListener('pointerdown', e => {
  const r=canvas.getBoundingClientRect(),logicalWidth=r.width/r.height*VIEW_H, x=(e.clientX-r.left)/r.height*VIEW_H-(logicalWidth-VIEW_W)/2,y=(e.clientY-r.top)/r.height*VIEW_H;
  if (G.scene === 'select') {
    const col = Math.floor((x-6)/39), row = Math.floor((y-20)/39);
    if (col >= 0 && col < 8 && row >= 0 && row < 4) { const i = G.ready[0] && isLocal() ? 1 : 0; if(!G.ready[i]) { G.sel[i] = row*8+col; confirmSelection(i); } }
  } else if (G.scene === 'vs') G.skip=true;
  else if(G.scene==='mini'&&!G.paused&&G.mode==='rhythm'&&!G.mini.done){
    G.mini.tap(x,y);
  }
});
function autoPause() { input.reset(); if ((G.scene === 'fight' || G.scene === 'mini') && G.result === null) { G.paused = true; audio.music(false); G.cursor = 0; } }
addEventListener('blur', autoPause);
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });
syncUI();
// Bind the menu first so even a tap during portrait decoding is accepted.
const preparation=loadArt(true).then(()=>{G.prepared=true;syncUI();});
createDojo({characters:CHARS,homeStage,preparation,input,getIndex:()=>G.sel[0],practice(index){
  G.sel=[index,index===1?0:1];
  launch('training');confirmSelection(0);go('vs');
}});

function startMatch() {
  const [a, b] = G.sel;
  const stage = G.scene==='vs'?G.arena:pickStage();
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
  if(menu.modal()){input.endFrame();return;}
  G.t++;
  const solo = !isLocal() || G.scene === 'title' || G.scene === 'mode';
  const m1 = input.menu(0, solo), m2 = input.menu(1);
  if (input.tapped('F2')) audio.toggleMute();
  if (input.tapped('KeyV')) menu.toggleFilter();

  switch (G.scene) {
    case 'title':case 'mode':
      menu.navigate(m1);break;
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
    case 'mini':
      if(G.mini.done&&m1.back){audio.music(false);go('mode');break;}
      if(input.tapped('Escape') || (input.tapped('Enter')&&!G.mini.done)) { G.paused=!G.paused;audio.music(!G.paused,stages.indexOf(G.mini.arena.stage),G.mini.t/60); }
      if(G.mini.done&&m1.ok&&G.t>20){startMini();break;}
      if(!G.paused)G.mini.update(input.player(0,true));
      break;
    case 'vs': if (m1.ok && G.t > 20) G.skip=true; if(G.loaded&&(G.skip||G.t>140))startMatch();break;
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
      menu.updateDodge(M);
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
function portrait(ci,alt,x,y,scale,flip) {
  const ch=CHARS[ci],sp=animSprite;
  const img=sp.render(ch,alt?ch.mat2:ch.mat,ch.poses.stance||POSES.stance,{time:G.t});
  ctx.save();ctx.translate(x,y);ctx.scale(flip?-scale:scale,scale);
  ctx.drawImage(img,-sp.ox,-sp.oy,sp.w,sp.h);ctx.restore();
}
function moveList() {
  const cols = isLocal() ? [0, 1] : [0];
  cols.forEach((pi) => {
    const ch = G.match.f[pi].ch, x = cols.length > 1 ? 8 + pi * 160 : 70;
    text(ctx, ch.name, x, 8, { scale: 2, color: FIRE, outline: DARK });
    styleFor(ch).combos.forEach((c,i)=>text(ctx,c.name+'   '+notation(c.keys),x,188+10*i,
      {color:'#ffbb83',maxWidth:147}));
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
  if(G.scene!=='fight'&&G.scene!=='vs')ctx.translate((logicalWidth-VIEW_W)/2,0);
  ctx.imageSmoothingEnabled = true;
  switch (G.scene) {
    case 'preparing':backdrop(0,.68);line('PREPARATION DU DEFI...',103,'#ffe2a2');break;
    case 'mini':
      G.mini.draw(ctx,logicalWidth,alpha);
      if(G.paused){ctx.fillStyle='rgba(8,6,24,.8)';ctx.fillRect(0,0,320,224);title('PAUSE',85);line('ECHAP : REPRENDRE',125);}
      break;
    case 'select': {
      backdrop(1,.78);
      text(ctx,isTeam()?'CHOISIS TON DUO':'CHOISIS TON COMBATTANT',C,4,{scale:1.55,align:'center',color:'#fff5dd',shadow:'#080b16'});
      CHARS.forEach((ch,i)=>{
        const x=6+i%8*39,y=20+Math.floor(i/8)*39,bw=35,bh=34;
        ctx.fillStyle='#171d30';ctx.fillRect(x,y,bw,bh);
        ctx.save();ctx.beginPath();ctx.rect(x,y,bw,bh);ctx.clip();
        const grad=ctx.createLinearGradient(x,y,x+bw,y+bh);grad.addColorStop(0,ch.fx[2]);grad.addColorStop(1,'#101522');ctx.fillStyle=grad;ctx.fillRect(x,y,bw,bh);
        if(!headshot(ctx,i,x,y,bw,bh)){
          if(G.prepared)portrait(i,false,x+17,y+48*ch.scale,.48,false);
          else text(ctx,ch.name[0],x+bw/2,y+5,{align:'center',scale:2,color:'#fff'});
        }
        const fade=ctx.createLinearGradient(0,y+bh-15,0,y+bh);fade.addColorStop(0,'#060b1000');fade.addColorStop(1,'#060b10ff');ctx.fillStyle=fade;ctx.fillRect(x,y+bh-15,bw,15);ctx.restore();
        text(ctx,ch.name,x+bw/2,y+bh-8.3,{align:'center',color:'#fff',shadow:'#080b16',maxWidth:bw-2});
        [0,1].forEach(side=>{
          if(side===1&&!isLocal())return;
          const picked=isTeam()&&G.picks[side].includes(i),focused=G.sel[side]===i;
          if(!picked&&!focused)return;
          ctx.strokeStyle=side?'#77d7ff':'#ffb678';ctx.lineWidth=picked?1.5:.7;ctx.strokeRect(x-1-side,y-1-side,bw+2+side*2,bh+2+side*2);
          text(ctx,picked?String(G.picks[side].indexOf(i)+1):side?'2P':'1P',x+2+side*22,y+2,{color:side?'#8adeff':'#ffcf94',outline:'#090912'});
        });
      });
      const ch=CHARS[G.sel[0]];text(ctx,ch.name+'   /   '+ch.title,C,178,{scale:1.25,align:'center',color:'#ff9d67'});
      line(isTeam()?G.picks.map((p,i)=>(i?'BLEU ':'ORANGE ')+p.map(c=>CHARS[c].name).join(' + ')).join('  /  '):ch.specials.slice(0,3).map(m=>m.name).join(' / '),192,'#b1dae8');
      if(!isTeam()&&!MINI_MODES[G.mode])line(styleFor(ch).title+'   •   '+styleFor(ch).combos.map(c=>notation(c.keys)).join('  /  '),201,'#ffcb94');
      line(isTeam()?'2 MEMBRES DIFFERENTS / T ET Y : RELAIS':isLocal()?'J1 : ZQSD + U   J2 : FLECHES + O':'SÉLECTIONNE UN PORTRAIT OU VALIDE AVEC POING',212,'#a8a8c0');
      break;
    }
    case 'vs': {
      const caption=isTeam()?G.picks.map(p=>p.map(i=>CHARS[i].name).join(' + ')).join('   /   '):
       G.mode==='arcade'?'ARCADE    •    COMBAT '+(G.arcade+1)+' / '+G.order.length:G.mode==='training'?'ENTRAÎNEMENT':'DUEL LOCAL';
      versus(ctx,logicalWidth,G.t+alpha,CHARS,G.sel,G.arena,!G.loaded&&G.t>140?'CHARGEMENT…':caption);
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
  const step=1000/60;
  acc += Math.max(0,Math.min(100, now - last)); last = now;
  // Keep the sub-frame phase after a slow frame, without carrying a backlog.
  const ticks=Math.floor(acc/step);
  acc-=ticks*step;
  for(let i=0;i<Math.min(4,ticks);i++)update();
  if(G.scene!=='mode'&&G.scene!=='title')draw(acc/step);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Accès console / tests automatisés
window.__poses = POSES;
window.__fight = {
  G, CHARS, update, draw, input, Sprite, launch, startMatch, startMini, stages,
  demo(a = 0, b = 1, level = 2) { G.mode = 'demo'; G.demo = true; G.level = level; G.sel = [a, b]; G.cpu0 = new CPU(level); go('vs');G.skip=true; },
};
