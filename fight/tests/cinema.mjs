import assert from 'node:assert/strict';
import { CHARS } from '../src/chars.js';
import { stepAt, kneeAt, strideFor } from '../src/footwork.js';
import { MiniGame } from '../src/minigames.js';
import { Match } from '../src/game.js';
// The simulation does not draw. Supply only the minimal offscreen sprite surface.
globalThis.document={createElement:()=>({getContext:()=>({})})};
const audio={play(){}},stage={id:'temple'};
for(const fighter of CHARS){
 const length=strideFor(fighter);
 for(const dir of [1,-1]){
  const planted=[];
  for(let i=0;i<101;i++){
   const phase=dir>0?i/200:.5-i/200;
   const foot=stepAt(phase,length);
   assert.equal(foot.planted,true);assert.ok(Math.abs(foot.lift)<1e-10);
   planted.push(phase*length+foot.x);
  }
  assert.ok(Math.max(...planted)-Math.min(...planted)<1e-8);
 }
 for(let i=-500;i<500;i++){
  const p=stepAt(i/500,length),q=stepAt((i+1)/500,length);
  assert.ok(Math.abs(p.x-q.x)<length*.005&&Math.abs(q.lift-p.lift)<.014);
 }
 const m=new Match({chars:[fighter,CHARS[1]],stage,audio,onEnd(){}});
 const f=m.f[0];m.phase='fight';
 for(let i=0;i<36;i++)m.update({right:true},{});
 assert.ok(f.walkBlend>.99&&f.walkPh>0&&Number.isFinite(f.walkPh));
 for(let i=0;i<16;i++)m.update({},{});
 assert.equal(f.walkBlend,0);
 f.x=14;m.camX=0;m.f[1].x=240;
 for(let i=0;i<26;i++)m.update({left:true},{});
 assert.equal(f.walkBlend,0);
}
for(const x of [-10,0,10]){
 const knee=kneeAt({x:0,y:0},{x,y:42},22,23);
 assert.ok(Math.abs(Math.hypot(knee.x,knee.y)-22)<1e-6&&Math.abs(Math.hypot(x-knee.x,42-knee.y)-23)<1e-6);
}
console.log('✓ Appuis en marche avant et arrière, variations continues, départ, arrêt et blocage contre le mur pour 32 combattants');
const game=(kind,id=0)=>new MiniGame({kind,char:CHARS[id],stage,audio,persist:false,random:()=>.37});
for(const bpm of [132,138,148]){
 audio.score={theme:{bpm}};
 const r=game('rhythm');let tick=0;
 while(!r.done&&++tick<2400){
  const n=r.objects.find(n=>n.hitAt===tick);r.update({});
  if(n)r.tap(70+60*n.lane,171);
 }
 assert.equal(r.score,600);assert.equal(r.perfect,60);assert.equal(r.bestCombo,60);assert.equal(r.misses,0);
}
console.log('✓ 60 notes tactiles parfaites aux trois tempos');
const t=game('targets'),f=t.arena.f[0],barrel={idx:2,hp:2,x:143,y:22,r:24,life:100};
t.objects.push(barrel);f.hitbox=()=>({id:0,box:[127,8,157,48]});
t.updateTargets();t.updateTargets();assert.equal(t.score,0);assert.equal(barrel.hp,1);
t.t+=10;t.updateTargets();assert.equal(t.score,25);assert.equal(t.pieces.length,10);
t.objects=[{x:171,y:34,r:23,life:90}];f.proj={o:f,x:171,y:34};t.arena.proj=[f.proj];t.updateTargets();
assert.equal(f.proj,null);assert.equal(t.arena.proj.length,0);
console.log('✓ Deux frappes distinctes sur le fût, débris et libération du projectile');
for(let i=0;i<32;i++){
 const d=game('dodge',i),p=d.arena.f[0];p.crouching=true;
 d.objects=[{idx:7,x:p.x,y:Math.round(77*p.ch.scale),vx:1,r:11}];d.updateDodge();assert.equal(d.lives,3,CHARS[i].id+' garde basse');
 p.crouching=false;d.updateDodge();assert.equal(d.lives,2,CHARS[i].id+' debout');
}
for(const kind of ['dodge','targets','rhythm']){
 const m=game(kind);m.lives=100;
 for(let t=0;t<m.info.duration;t++)m.update({});
 assert.ok(m.done&&m.arena.f[1].hidden&&m.arena.camX===0);
}
console.log('✓ Trajectoires évitables, fin des épreuves, caméra stable, mannequin masqué');
