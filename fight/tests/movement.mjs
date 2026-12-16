import assert from 'node:assert/strict';
import {guardAt,guards,strikeAt,releaseAt} from '../src/guard.js';
import {NORMALS} from '../src/data.js';
import {CHARS} from '../src/chars.js';
import {Match} from '../src/game.js';
import {posePlan} from '../src/motion-art.js';
globalThis.document={createElement:()=>({getContext:()=>({})})};
assert.deepEqual(Object.keys(guards).sort(),CHARS.map(c=>c.id).sort());
for(const [id,p] of Object.entries(guards)){
 assert.equal(p.length,14,id);assert.ok(p.every(Number.isFinite));
}
for(const dir of [1,-1]){
 const samples=Array.from({length:121},(_,i)=>guardAt(dir*i/120,9,1,dir<0));
 for(const [key,min] of Object.entries({near:.4,wrist:.4,shoulder:.27,lean:.055,dx:2,sink:1.3})){
  const v=samples.map(p=>p[key]);
  assert.ok(Math.max(...v)-Math.min(...v)>min,key);
  assert.ok(Math.abs(v[0]-v[120])<1e-8,key);
  assert.ok(v.slice(1).every((x,i)=>Math.abs(x-v[i])<.1*(Math.max(...v)-Math.min(...v))),key);
 }
}
console.log('✓ 32 gardes calibrées, bras et buste mobiles, boucle continue dans les deux sens');
const {a,b,c,d}=NORMALS;
for(const m of [a,b,c,d]){
 const end=m.s+m.a+m.r;
 for(let j=0;j<=end*12;j++){
  const pose=strikeAt(m,j/12);
  for(const v of Object.values(pose))assert.ok(Number.isFinite(v)&&v>=0&&v<=1);
 }
 const pose=strikeAt(m,m.s);
 assert.equal(pose[m===a||m===b?'punch':'extension'],1);
 assert.ok(Object.values(strikeAt(m,end)).every(x=>x===0));
 for(const attack of [b,d]){
  const start=strikeAt(attack,0,pose);
  assert.deepEqual(start,pose);
  const impact=strikeAt(attack,attack.s,pose);
  assert.deepEqual(impact,strikeAt(attack,attack.s));
 }
 assert.deepEqual(releaseAt(pose,0,8),pose);
 assert.ok(Object.values(releaseAt(pose,4,8)).every(x=>!x));
}
assert.ok(strikeAt(b,2.1,strikeAt(a,4)).punch<.2);
assert.ok(strikeAt(d,3.2,strikeAt(c,4)).extension<.1);
for(const move of [NORMALS.cc,NORMALS.cd]){
 for(let frame=0;frame<move.s+move.a+move.r;frame+=.25){
  const [a,b]=posePlan({state:'attack',crouching:true,move,extended:true,frame});
  assert.ok([a,b].every(i=>[4,23,38].includes(i)));
 }
}
console.log('✓ Extension au contact, reprise du bras et de la jambe, retour en garde et balayages bas');
const audio={play(){}},stage={id:'temple'};
const match=new Match({chars:[CHARS.find(c=>c.id==='ada'),CHARS[1]],stage,audio,onEnd(){}});
match.phase='fight';
const [p,q]=match.f;
p.start(c,0,match);p.f=c.s;p.confirm=true;
match.update({b:true},{});
assert.equal(p.move,b);assert.equal(p.link.extension,1);
p.reset(540,1);q.reset(660,-1);
const shield=p.ch.specials.find(m=>m.effect==='shield');
assert.equal(shield.hits,3);
match.spawn(p,shield,1);const barrier=p.proj;
p.facing=-1;assert.equal(barrier.dir,1);
const hostile={...shield,speed:[2,2],effect:'plasma',hits:1,size:1};
match.spawn(q,hostile,1);q.proj.x=barrier.x+4;q.proj.y=barrier.y;
match.update({},{});
assert.equal(barrier.hits,2);assert.equal(barrier.contactT,barrier.t);assert.equal(q.proj,null);
console.log('✓ Enchaînement réel du kick au direct, orientation et réaction du bouclier au contact');
