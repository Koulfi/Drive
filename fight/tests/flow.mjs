import assert from 'node:assert/strict';
import {Match} from '../src/game.js';
import {CHARS} from '../src/chars.js';
import {NORMALS} from '../src/data.js';
import {armAt, stepAt} from '../src/footwork.js';
import {guards, guardAt} from '../src/guard.js';
import {attackFrame, impactAt, techniqueAt} from '../src/technique-motion.js';
const eq=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' != '+b);
for(const s of [3,4,5,6,8,12,17]){
 eq(attackFrame(0,0,s),0);
 eq(attackFrame(s,1,s),s);
 for(let i=0;i<=s;i++){
  eq(attackFrame(i,1,s),attackFrame(i+1,0,s));
  assert.ok(attackFrame(i,1,s)>attackFrame(i,0,s));
 }
}
for(let n=0;n<500;n++){
 const step=stepAt(n/500,29);
 if(step.planted)eq(step.roll,0);
}
const pose=(move,frame,link=null)=>techniqueAt({state:'attack',move,frame,link,height:0,vy:0});
const light=pose(NORMALS.a,NORMALS.a.s);
const heavy=pose(NORMALS.b,NORMALS.b.s);
assert.ok(pose(NORMALS.b,NORMALS.b.s/2,light).punch<.25);
assert.ok(heavy.cross>light.cross);
const overlap=pose(NORMALS.d,2,light);
assert.ok(overlap.chamber>.2&&overlap.punch>.2);
let peak=0,worst='';
for(const ch of CHARS){
 const [,,,,,sx,sy,ex,ey,hx,hy]=guards[ch.id];
 const span=ch.id==='ace'?27:ch.id==='bront'?39:32;
 const rig={shoulder:{x:sx,y:sy},far:{x:ex,y:ey},hand:{x:hx,y:hy},armLength:span*.49,foreLength:span*.51};
 for(const [move,entry] of [[NORMALS.a,null],[NORMALS.b,light],[NORMALS.cb,light],...[...ch.specials,ch.super,ch.super2].filter(m=>['rise','rush','proj'].includes(m.type)&&!m.spin).map(m=>[m,heavy])]){
  let last;
  const end=move.s+Math.max(move.a||0,move.dur?.[0]||0)+move.r;
  for(let i=0;i<=end*32;i++){
   const p=pose(move,i/32,entry),g=guardAt(.1,i/32,0,false,p);
   const v=armAt(rig,{...p,lean:g.lean+p.lean,shoulder:g.shoulder+p.shoulder,wrist:g.wrist+p.wrist},1);
   const x=v.sleeve*Math.cos(v.lift)+v.cuff*Math.cos(v.reach);
   const y=v.sleeve*Math.sin(v.lift)+v.cuff*Math.sin(v.reach);
   assert.ok(Number.isFinite(x+y));
   if(last){
    const shift=Math.hypot(last.x-x,last.y-y);
    if(shift>peak){peak=shift;worst=[ch.id,move.name||move.pose[1],i/32].join(' ');}
   }
   last={x,y};
  }
 }
}
assert.ok(peak<1.1,'Sudden movement '+peak+' '+worst);
console.log('✓ Trajectoires des deux segments du bras sur les 32 gardes, 32 points par image, déplacement maximal',peak.toFixed(2),worst);
globalThis.document={createElement:()=>({getContext:()=>({})})};
for(const guard of [true,false]){
 const m=new Match({chars:CHARS.slice(0,2),stage:{id:'temple'},audio:{play(){}},onEnd(){}});
 m.phase='fight';const [a,b]=m.f;b.x=a.x+26;
 for(let i=0;i<10&&!m.hitstop;i++)m.update({b:i===0},{guard});
 assert.ok(m.hitstop);
 const now=m.t,hp=b.hp,frame=a.f;
 assert.equal(a.contactBeat.blocked,guard);
 assert.equal(impactAt(b.contactBeat,now).absorb,0);
 const start=impactAt(a.contactBeat,now+.25);
 m.update({},{guard});
 assert.equal(a.f,frame);assert.equal(b.hp,hp);
 assert.ok(impactAt(a.contactBeat,m.t+.25).pressure>start.pressure);
 assert.equal(impactAt(b.contactBeat,now+3).absorb,1);
 assert.equal(impactAt(a.contactBeat,now+10),null);
}
console.log('✓ Bras et poids du corps en mouvement durant les pauses sur garde et sur impact, sans coup supplémentaire');
