import { Match, VIEW_W, FLOOR } from './game.js';
import { text, FIRE } from './font.js';
export const MINI_MODES = {
 targets:{name:'CIBLES EXPRESS',hint:'DETRUIS LES CIBLES : COUPS ET SPECIAUX',duration:45*60},
 dodge:{name:'PLUIE COSMIQUE',hint:'SAUTE LES ORBES BAS, BAISSE-TOI SOUS LES HAUTS',duration:30*60},
 rhythm:{name:'BATTLE RYTHMIQUE',hint:'U I J K / P P+ K K+ : FRAPPE SUR LA LIGNE',duration:35*60}
};
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
export class MiniGame {
 constructor({kind,char,stage,audio,random=Math.random,persist=true}) {
  this.persist=persist;this.kind=kind;this.info={...MINI_MODES[kind]};this.random=random;
  this.arena=new Match({chars:[char,char],stage,audio,viewWidth:320,width:480,onEnd(){}});this.arena.phase='fight';this.arena.f[1].hidden=true;
  this.arena.f[0].meter=100;this.t=0;this.score=0;this.lives=3;this.combo=0;this.bestCombo=0;this.misses=0;this.done=false;this.objects=[];this.prev={};this.judgement='';this.judgeT=0;
  try{this.best=persist?Number(localStorage.getItem('furie-best-'+kind))||0:0;}catch{this.best=0;}
  if(kind==='rhythm') { this.beatFrames=3600/(audio.score?.theme?.bpm||132); for(let i=0;i<60;i++)this.objects.push({lane:(i*7+Math.floor(i/4))%4,hitAt:5+Math.round((6+i)*this.beatFrames),done:false}); this.info.duration=this.objects.at(-1).hitAt+40; }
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
   const a=this.arena; a.f[1].hidden=true;a.step(input,{});a.f[0].meter=100;
   if(this.kind==='targets')this.updateTargets();else this.updateDodge();
  }
  if(this.t>=this.info.duration||this.lives<=0)this.finish();
  this.prev={...input};
 }
 feedback(label,good=true){this.judgement=label;this.judgeT=35;this.arena.audio.play(good?'ok':'block');}
 updateTargets() {
  const a=this.arena;
  if(this.objects.length<3&&this.t%40===1) this.objects.push({x:155+this.random()*170,y:26+this.random()*50,r:8,life:300,dead:false});
  const hb=a.f[0].hitbox();
  for(const target of this.objects) {
   target.life--;const box=[target.x-target.r,target.y-target.r,target.x+target.r,target.y+target.r];
   let hit=hb&&overlap(hb.box,box);
   for(const p of a.proj)if(overlap([p.x-8,p.y-8,p.x+8,p.y+8],box)){hit=true;p.dead=true;}
   if(hit){target.dead=true;this.score+=10;this.combo++;this.bestCombo=Math.max(this.bestCombo,this.combo);a.burst(target.x,target.y,a.f[0].ch.fx,1);a.shake(3);this.feedback('+10');}
   else if(target.life<=0){target.dead=true;this.combo=0;this.misses++;}
  }
  this.objects=this.objects.filter(o=>!o.dead);a.proj=a.proj.filter(p=>!p.dead);
 }
 updateDodge() {
  const a=this.arena;
  if(this.t%55===1){const side=this.random()<.5?1:-1;this.objects.push({x:side===1?a.camX-15:a.camX+335,y:this.random()<.5?18:68,vx:side*(2.1+this.t/2200),dead:false});}
  const f=a.f[0],hu=f.hurtbox();
  for(const o of this.objects){o.x+=o.vx;
   if(hu&&f.invul<=0&&overlap([o.x-7,o.y-7,o.x+7,o.y+7],hu)){this.lives--;f.invul=65;f.flash=8;o.dead=true;a.burst(f.x,o.y,['#fff','#ffb18a','#ff5e7d'],1);a.shake(7);this.feedback('TOUCHE !',false);}
   if(o.x<a.camX-30||o.x>a.camX+350){o.dead=true;this.score+=5;}
  }
  this.objects=this.objects.filter(o=>!o.dead);
 }
 updateRhythm(input) {
  const keys=['a','b','c','d'];
  for(let lane=0;lane<4;lane++)if(input[keys[lane]]&&!this.prev[keys[lane]]) {
   const note=this.objects.find(n=>!n.done&&n.lane===lane&&Math.abs(n.hitAt-this.t)<=10);
   if(note){const perfect=Math.abs(note.hitAt-this.t)<=4;note.done=true;this.score+=perfect?10:5;this.combo++;this.bestCombo=Math.max(this.bestCombo,this.combo);this.feedback(perfect?'PARFAIT !':'BIEN !');}
   else {this.combo=0;this.misses++;this.feedback('TROP TOT / TARD',false);}
  }
  for(const n of this.objects)if(!n.done&&this.t>n.hitAt+10){n.done=true;this.misses++;this.combo=0;this.feedback('MANQUE',false);}
  if(this.objects.every(n=>n.done))this.finish();
 }
 draw(ctx) {
  const a=this.arena;a.stage.draw(ctx,a.camX,this.t);
  if(this.kind==='rhythm') {
   ctx.fillStyle='rgba(5,8,22,.72)';ctx.fillRect(40,38,240,151);
   const cols=['#ff9b88','#f9d56d','#83d9ff','#a2edb5'];
   for(let i=0;i<4;i++){const x=69+i*60;ctx.fillStyle=cols[i]+'19';ctx.fillRect(x-19,40,38,149);ctx.strokeStyle=cols[i];ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,168,10,0,Math.PI*2);ctx.stroke();text(ctx,['U / P','I / P+','J / K','K / K+'][i],x,181,{align:'center',color:cols[i]});}
   ctx.strokeStyle='#fff9';ctx.beginPath();ctx.moveTo(46,168);ctx.lineTo(274,168);ctx.stroke();
   for(const n of this.objects){const y=168-(n.hitAt-this.t)*1.1;if(n.done||y<43||y>178)continue;const x=69+n.lane*60;ctx.fillStyle=cols[n.lane];ctx.shadowColor=cols[n.lane];ctx.shadowBlur=6;ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
  } else {
   a.f[0].draw(ctx,Math.round(a.camX),FLOOR);
   for(const p of a.proj)a.drawProj(ctx,p,a.camX);
   for(const fx of a.fx)a.drawFx(ctx,fx,a.camX);
   for(const o of this.objects){const x=o.x-a.camX,y=FLOOR-o.y;ctx.save();ctx.globalCompositeOperation='screen';ctx.shadowColor=this.kind==='targets'?'#ffcd72':'#be94ff';ctx.shadowBlur=10;ctx.strokeStyle=this.kind==='targets'?'#ffe297':'#dcbeff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();if(this.kind==='targets'){ctx.beginPath();ctx.arc(x,y,11+Math.sin(this.t*.1),0,Math.PI*2);ctx.stroke();}ctx.restore();}
  }
  ctx.fillStyle='rgba(5,8,22,.85)';ctx.fillRect(0,0,320,34);
  text(ctx,this.info.name,10,7,{color:FIRE});text(ctx,'SCORE '+Math.floor(this.score),10,20,{color:'#fff'});
  text(ctx,String(Math.max(0,Math.ceil((this.info.duration-this.t)/60)))+' S',310,7,{align:'right',scale:2,color:'#ffdb99'});
  text(ctx,this.kind==='dodge'?'VIES '+this.lives:'COMBO '+this.combo,220,22,{color:'#b9e6ef',align:'right'});
  if(this.judgeT>0)text(ctx,this.judgement,160,63,{scale:1,color:FIRE,outline:'#151225',align:'center'});
  if(!this.done){ctx.fillStyle='rgba(5,8,22,.8)';ctx.fillRect(0,209,320,15);text(ctx,this.info.hint,160,213,{align:'center',color:'#e4ddc9'});}
  if(this.done){ctx.fillStyle='rgba(6,7,20,.88)';ctx.fillRect(24,68,272,132);text(ctx,'DEFI TERMINE',160,80,{scale:2,color:FIRE,align:'center'});text(ctx,'SCORE : '+Math.floor(this.score),160,108,{scale:2,color:'#fff',align:'center'});text(ctx,'RECORD : '+this.best+'   COMBO : '+this.bestCombo,160,136,{color:'#a9e3ce',align:'center'});text(ctx,'U / ENTREE : REJOUER',160,159,{color:'#ffdd98',align:'center'});text(ctx,'ECHAP : MENU',160,175,{color:'#aaaec7',align:'center'});}
 }
}
