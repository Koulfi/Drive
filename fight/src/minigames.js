import { Match, FLOOR } from './game.js';
import { prop } from './art.js';
import { drawTechnique } from './spells.js';
export const MINI_MODES = {
 targets:{name:'CASSE EXPRESS',hint:'Casse les obstacles avant la fin du délai. Les fûts résistent à deux coups.',duration:45*60,goal:400},
 dodge:{name:'ZONE D’ESQUIVE',hint:'Saute les pneus, baisse-toi sous les balles ou renvoie-les avec un coup.',duration:30*60,goal:140},
 rhythm:{name:'STUDIO RYTHME',hint:'Touche les instruments sur le temps ou utilise U · I · J · K.',duration:35*60,goal:500}
};
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const colors=['#ff896c','#fdce57','#68dfff','#86f0bd'];
const keys=['a','b','c','d'],center=i=>70+i*60;
const clamp=x=>Math.min(1,Math.max(0,x));
function label(g,value,x,y,size,color='#fff',align='center',limit=320){
 g.font='800 '+size+'px system-ui, sans-serif';g.textAlign=align;g.fillStyle=color;g.fillText(value,x,y,limit);
}
function pad(g,x,y,w,h,fill='#081020df',r=3){
 g.fillStyle=fill;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
}
function floorShadow(g,x,width,opacity){
 g.save();g.translate(x,FLOOR);g.scale(1,.17);g.globalAlpha=opacity;
 const grad=g.createRadialGradient(0,0,0,0,0,width);grad.addColorStop(0,'#000');grad.addColorStop(1,'#0000');g.fillStyle=grad;g.fillRect(-width,-width,width*2,width*2);g.restore();
}
export class MiniGame {
 constructor({kind,char,stage,audio,random=Math.random,persist=true}) {
  this.persist=persist;this.kind=kind;this.info={...MINI_MODES[kind]};this.random=random;
  this.arena=new Match({chars:[char,char],stage,audio,viewWidth:320,width:320,onEnd(){}});
  this.arena.phase='fight';this.arena.f[1].hidden=true;
  this.arena.f[0].meter=100;this.t=0;this.score=0;this.lives=3;this.combo=0;this.bestCombo=0;this.misses=0;this.done=false;this.objects=[];this.prev={};this.judgement='';this.judgeT=0;
  this.pieces=[];this.next=28;this.serial=0;this.pulses=[0,0,0,0];this.perfect=0;
  if(kind==='dodge')this.arena.f[0].x=160;
  try{this.best=persist?Number(localStorage.getItem('furie-best-'+kind))||0:0;}catch{this.best=0;}
  if(kind==='rhythm') {
   this.beatFrames=3600/(audio.score?.theme?.bpm||132);
   // Three phrases with different syncopation. Keep 60 playable notes for saved records.
   const patterns=[[0,1,2,1,0,2,1,3],[0,2,1,2,3,1,0,3],[0,3,2,1,3,0,1,2]];
   for(let i=0;i<60;i++){
    const section=Math.floor(i/20),off=section&&i%4===2?-.5:section===2&&i%4===1?-.5:0;
    this.objects.push({lane:patterns[section][i%8],hitAt:5+Math.round((6+i+off)*this.beatFrames),done:false});
   }
   this.info.duration=this.objects.at(-1).hitAt+40;
  }
 }
 finish() {
  if(this.done)return;this.done=true;this.best=Math.max(this.best,Math.floor(this.score));
  try{if(this.persist)localStorage.setItem('furie-best-'+this.kind,String(this.best));}catch{}
  this.arena.audio.play('win');
 }
 update(input) {
  if(this.done)return;this.t++;this.arena.t++;if(this.judgeT>0)this.judgeT--;
  if(this.kind==='rhythm') this.updateRhythm(input);
  else {
   const a=this.arena,[f,dummy]=a.f;
   // The hidden opponent only guides aim. The camera and spawn bounds stay fixed.
   dummy.hidden=true;
   const nearest=this.objects.filter(o=>!o.dead&&!o.reflected).sort((a,b)=>Math.abs(a.x-f.x)-Math.abs(b.x-f.x))[0];
   dummy.x=nearest?.x??(f.x<160?305:15);
   a.step(input,{});f.meter=100;
   if(this.kind==='targets')this.updateTargets();else this.updateDodge();
   for(const p of this.pieces){
    p.x+=p.vx;p.y+=p.vy;p.vy-=.26;p.spin+=p.turn;p.life--;
    if(p.y<1&&p.vy<0){p.vy*=-.36;p.vx*=.7;p.y=1;}
   }
   this.pieces=this.pieces.filter(p=>p.life>0);
  }
  if(this.t>=this.info.duration||this.lives<=0)this.finish();
  this.prev={...input};
 }
 feedback(label,good=true,sound=good?'ok':'block'){
  this.judgement=label;this.good=good;this.judgeT=30;if(sound)this.arena.audio.play(sound);
 }
 reward(points){
  this.score+=points;this.combo++;this.bestCombo=Math.max(this.bestCombo,this.combo);
 }
 get wave(){return Math.min(3,1+Math.floor(this.t*3/this.info.duration));}
 fragments(o){
  for(let i=0;i<10;i++)this.pieces.push({x:o.x,y:o.y,idx:o.idx===3?14:o.idx===2?13:12,vx:(this.random()-.5)*7,vy:1+this.random()*4,turn:this.random()-.5,spin:i,life:27+i,size:5+this.random()*9});
 }
 updateTargets() {
  const a=this.arena,f=a.f[0];
  if(this.t>=this.next&&this.objects.length<(this.wave===1?2:3)){
   const idx=[0,1,3,2,1,0,3,1][this.serial++%8],r=[21,16,28,21][idx];
   const slots=[42,101,160,219,278].filter(x=>Math.abs(x-f.x)>35&&this.objects.every(o=>Math.abs(o.x-x)>49));
   if(slots.length){
    const x=slots[Math.floor(this.random()*slots.length)],life=340-this.wave*38;
    this.objects.push({idx,x,start:x,y:idx===1?61:idx===3?13:idx===0?37:r*.98,r,life,max:life,hp:idx===2?2:1,age:0});
    this.next=this.t+96-this.wave*17;
   }
  }
  const hb=f.hitbox();
  for(const target of this.objects) {
   target.life--;target.age=(target.age||0)+1;
   if(target.idx===1){target.x=target.start+Math.sin(target.age*.04)*16;target.y=63+Math.sin(target.age*.054)*12;}
   const box=[target.x-target.r,target.idx===0?0:target.y-target.r,target.x+target.r,target.y+target.r];
   const contact=(this.t-f.f)+'-'+hb?.id;
   let hit=hb&&overlap(hb.box,box)&&target.last!==contact;
   if(hit)target.last=contact;
   for(const p of a.proj)if(!p.dead&&overlap([p.x-8,p.y-8,p.x+8,p.y+8],box)){hit=true;p.dead=true;if(p.o?.proj===p)p.o.proj=null;break;}
   if(hit){
    target.hp=(target.hp||1)-1;
    if(target.hp>0){target.shake=8;this.feedback('ENCORE UN COUP',true,'hitL');continue;}
    target.dead=true;const mult=1+Math.min(3,Math.floor(this.combo/4)),points=(target.idx===2?25:target.idx===1?15:10)*mult;
    this.reward(points);this.fragments(target);a.burst(target.x,target.y,f.ch.fx,1);a.shake(3);this.feedback('+'+points+(mult>1?'   ×'+mult:''),true,target.idx===3?'ice':target.idx===2?'metal':'wood');
   }else if(target.life<=0){target.dead=true;this.combo=0;this.misses++;this.feedback('TROP TARD',false);}
   if(target.shake)target.shake--;
  }
  this.objects=this.objects.filter(o=>!o.dead);a.proj=a.proj.filter(p=>!p.dead);
 }
 updateDodge() {
  const a=this.arena,f=a.f[0],hu=f.hurtbox(),hb=f.hitbox();
  if(this.t>=this.next){
   const side=this.random()<.5?1:-1,idx=[4,6,5,7,6,4,7,5][this.serial++%8],high=idx===6||idx===7,r=[16,12,8,11][idx-4];
   this.objects.push({idx,x:side===1?-17:337,y:high?Math.round(77*f.ch.scale):r,vx:side*(2.15+this.wave*.47),r,age:0,delay:35-this.wave*4,high});
   this.next=this.t+99-this.wave*14;
  }
  for(const o of this.objects){
   if(o.delay>0){o.delay--;continue;}
   o.x+=o.vx;o.age=(o.age||0)+1;
   if(o.idx===5)o.y=12+Math.abs(Math.sin(o.age*.105))*15;
   const r=o.r||7,box=[o.x-r,o.y-r,o.x+r,o.y+r];
   if(!o.reflected&&o.idx!==4&&hb&&overlap(hb.box,box)){
    o.vx*=-1.38;o.reflected=true;this.reward(15);a.burst(o.x,o.y,f.ch.fx,1);this.feedback('RENVOI  +15',true,'hitL');
   }
   if(!o.reflected&&hu&&f.invul<=0&&overlap(box,hu)){this.lives--;this.combo=0;this.misses++;f.invul=65;f.flash=8;o.dead=true;a.burst(f.x,o.y,['#fff','#ffb18a','#ff5e7d'],1);a.shake(7);this.feedback('TOUCHÉ !',false);}
   if(o.x< -30||o.x>350){o.dead=true;if(!o.reflected){this.reward(5);this.feedback('ESQUIVE  +5',true,'whoosh');}}
  }
  this.objects=this.objects.filter(o=>!o.dead);
 }
 tap(x,y){
  if(y<122||y>209||x<40||x>=280)return;
  this.strike(Math.floor((x-40)/60));
 }
 strike(lane){
  if(this.done)return;
  const audio=this.arena.audio;this.pulses[lane]=9;
  audio.play(['kickDrum','snareDrum','conga','cymbal'][lane]);
  const note=this.objects.find(n=>!n.done&&n.lane===lane&&Math.abs(n.hitAt-this.t)<=10);
  if(note){
   const perfect=Math.abs(note.hitAt-this.t)<=4;note.done=true;
   if(perfect)this.perfect++;this.reward(perfect?10:5);
   this.feedback(perfect?'PARFAIT !':note.hitAt>this.t?'BIEN · EN AVANCE':'BIEN · EN RETARD',true,null);
  }else {this.combo=0;this.misses++;this.feedback('HORS TEMPO',false,null);}
 }
 updateRhythm(input) {
  for(let i=0;i<4;i++){if(this.pulses[i]>0)this.pulses[i]--;if(input[keys[i]]&&!this.prev[keys[i]])this.strike(i);}
  for(const n of this.objects)if(!n.done&&this.t>n.hitAt+10){n.done=true;this.misses++;this.combo=0;this.feedback('MANQUÉ',false,null);}
  if(this.objects.every(n=>n.done))this.finish();
 }
 drawRhythm(g,alpha){
  const t=this.t+alpha,beat=this.beatFrames;
  pad(g,37,35,246,167,'#030916e6',6);
  for(let i=0;i<4;i++){
   const x=center(i),col=colors[i],flash=this.pulses[i]/9;
   pad(g,x-28,38,56,160,col+(flash?'42':'10'));
   for(let j=0;j<4;j++){const y=144-((1-t/beat%1)+j)*25;g.fillStyle='#ffffff1a';g.fillRect(x-27,y,54,.5);}
   g.fillStyle=col;g.fillRect(x-27,143,54,1.4);
   prop(g,8+i,x,169,39+flash*6,Math.sin(flash*Math.PI)*.08);
   label(g,['U  /  P','I  /  P+','J  /  K','K  /  K+'][i],x,195,7,col);
  }
  for(const n of this.objects){
   const y=144-(n.hitAt-t)*25/beat;if(n.done||y<41||y>157)continue;
   const x=center(n.lane),col=colors[n.lane];
   pad(g,x-20,y-3.7,40,7.4,col);pad(g,x-18,y-2.6,36,1.1,'#ffffffaa');
  }
  if(t<5+beat*5)label(g,String(Math.ceil((5+beat*5-t)/beat)),160,95,22,'#fff6ca');
 }
 drawObjects(g,alpha){
  for(const o of this.objects){
   if(o.delay>0){
    if(this.done)continue;
    const x=o.vx>0?32:288;
    pad(g,x-24,90,48,28,'#0b1120e0');label(g,o.vx>0?'→':'←',x,104,15,'#ffb45c');label(g,o.high?'BAISSE-TOI':'SAUTE',x,114,6.6);
    continue;
   }
   const x=o.x+(o.vx||0)*alpha+(o.shake?Math.sin(o.shake*2)*2:0),y=FLOOR-o.y;
   floorShadow(g,x,o.r*1.35,Math.max(.16,.76-o.y*.007));
   if(this.kind==='targets'){
    if(o.idx===1){g.fillStyle='#35383e';g.fillRect(x-1.6,y,3.2,o.y);g.fillStyle='#ccd3da';g.fillRect(x-.8,y,.7,o.y);pad(g,x-11,FLOOR-3,22,3,'#22252b');}
    if(o.idx===0){
     prop(g,0,x,FLOOR-14,31);
     prop(g,0,x,FLOOR-41,31);
    }else prop(g,o.idx,x,y,o.r*2.15);
    const top=y-o.r-6;
    pad(g,x-14,top,28,2.4,'#0f1421');pad(g,x-14,top,28*clamp(o.life/o.max),2.4,o.life<72?'#ff785f':'#ffce67');
    if(o.hp===2)label(g,'×2',x,top-2,7);
   }else prop(g,o.idx,x,y,o.r*2.12,(o.age+alpha)*o.vx/o.r);
  }
  for(const p of this.pieces){g.save();g.globalAlpha=clamp(p.life/10);prop(g,p.idx,p.x,FLOOR-p.y,p.size,p.spin);g.restore();}
 }
 draw(g,width=320,alpha=1) {
  const a=this.arena,left=(width-320)/2;
  g.save();g.translate(-left,0);a.stage.draw(g,(1200-width)/2,this.t+alpha,width);g.restore();
  g.save();
  if(this.kind==='rhythm')this.drawRhythm(g,alpha);
  else {
   this.drawObjects(g,alpha);
   const f=a.f[0];f.draw(g,0,FLOOR,alpha);drawTechnique(g,f,0,FLOOR,this.t+alpha,alpha);
   for(const p of a.proj)a.drawProj(g,p,0);
   for(const e of a.fx)a.drawFx(g,e,0);
  }
  pad(g,6,4,308,27,'#060c19e8',5);
  label(g,this.info.name,13,16,8,'#ffc460','left');label(g,'SCORE    '+String(this.score).padStart(4,'0'),13,26,7.7,'#fff','left');
  label(g,this.kind==='dodge'?'VIES    '+this.lives:'SÉRIE    '+this.combo,162,16,8,'#b7edff');
  label(g,this.kind==='rhythm'?this.perfect+' PARFAITS':'VAGUE    '+this.wave+' / 3',162,26,6.5,'#fff');
  label(g,Math.max(0,Math.ceil((this.info.duration-this.t)/60))+' s',306,23,14,'#ffd899','right');
  g.fillStyle='#ffc361';g.fillRect(10,30,300*clamp(1-this.t/this.info.duration),1);
  if(this.judgeT>0&&!this.done){pad(g,108,36,104,15);label(g,this.judgement,160,46,7.5,this.good?'#ffe08c':'#ff9086');}
  if(!this.done){pad(g,3,207,314,15,'#080e1aeb');label(g,this.info.hint,160,217,7.1,'#eff5ff','center',303);}
  else {
   pad(g,37,49,246,145,'#060b18f5',8);
   const rank=this.score>=this.info.goal?'OR':this.score>=this.info.goal*.68?'ARGENT':this.score>=this.info.goal*.35?'BRONZE':'ESSAI';
   if(rank!=='ESSAI')prop(g,15,160,69,26);
   label(g,'DÉFI TERMINÉ   /   '+rank,160,93,9,'#ffcf6f');
   label(g,this.score+' PTS',160,117,20);
   label(g,'RECORD   '+this.best+'     •     MEILLEURE SÉRIE   '+this.bestCombo,160,132,7.6,'#a8e8f4');
   label(g,'OBJECTIF OR   '+this.info.goal+' PTS',160,145,7,'#ffdc9c');
   label(g,'U ou Entrée pour rejouer',160,166,8.5);label(g,'Échap pour quitter',160,179,7,'#b7c5e1');
  }
  g.restore();
 }
}
