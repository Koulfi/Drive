import assert from 'node:assert/strict';
import {CHARS} from '../src/chars.js';
import {Match} from '../src/game.js';
import {TeamMatch} from '../src/team.js';
import {Input} from '../src/input.js';
import {demonstration} from '../src/dojo.js';
import {performanceAt,entryTicks,presenceFor} from '../src/presence.js';
import {restSupport,kickAt,fallenLeg} from '../src/footwork.js';
import {motionLink,techniqueAt} from '../src/technique-motion.js';
import {styleFor} from '../src/styles.js';
import {NORMALS} from '../src/data.js';
import {fallAt} from '../src/responses.js';

const events={},touch={};
globalThis.document={createElement:()=>({getContext:()=>({})}),getElementById:()=>null,
 querySelectorAll:()=>[{dataset:{k:'taunt'},classList:{add(){},remove(){}},
  setPointerCapture(){},addEventListener(key,fn){touch[key]=fn;}}]};
globalThis.addEventListener=(k,fn)=>events[k]=fn;
if(!globalThis.navigator)globalThis.navigator={};
let pad=false;
navigator.getGamepads=()=>pad?[{connected:true,axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:i===10}))}]:[];
const inp=new Input();
for(const [i,code] of ['KeyF','KeyN'].entries()){
 events.keydown({code,target:{}});events.keyup({code,target:{}});
 assert.ok(inp.player(i).taunt&&!inp.player(1-i).taunt);inp.endFrame();
}
touch.pointerdown({pointerId:7,preventDefault(){}});touch.pointerup({pointerId:7});
assert.ok(inp.player(0).taunt);inp.endFrame();assert.ok(!inp.player(0).taunt);
pad=true;assert.ok(inp.player(0).taunt);pad=false;
const options={stage:{},audio:{play(){}},onEnd(){}};
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' / '+y);
const signatures=[new Set(),new Set()],names=new Set();
let demos=0,links=0;
for(const ch of CHARS){
 const other=CHARS[ch===CHARS[1]?0:1],p=presenceFor(ch.id);
 const style=styleFor(ch);assert.ok(p);
 for(const entry of [true,false]){
  const duration=entry?entryTicks:p.duration;
  const path=[];
  for(let n=0;n<=duration*8;n++){
   const k=performanceAt(p,entry,n/8);
   assert.ok(Object.values(k).every(Number.isFinite));
   assert.ok(k.weight>=0&&k.weight<=1&&k.hop>=0);
   if(!entry)assert.ok(k.approach===0&&k.hop===0);
   if(n===duration*8){
    for(const key of ['weight','dx','sink','lean','knee','near','approach','lead','rear','hop'])near(k[key],0);
   }
   if(n%32===0)path.push([k.lean,k.upper,k.fore,k.knee]);
  }
  names.add(entry?p.entrance:p.taunt);
  signatures[+entry].add(JSON.stringify(path));
  const demo=demonstration(ch,other,{},entry?22:23);
  let seen=false;
  for(let i=0;i<130;i++){
   demo.advance();
   if(demo.match.f[0].state===(entry?'entrance':'taunt'))seen=true;
   if(!demo.match.t)break;
  }
  assert.ok(seen&&demo.match.f[0].free);
  assert.equal(demo.status(),entry?p.entrance:p.taunt);demos++;
 }
 const m=new Match({...options,chars:[ch,other]}),[a,b]=m.f;
 const clock=m.timer,start=[a.x,b.x];
 for(let i=1;i<=entryTicks;i++){
  m.update({a:true},{taunt:true});
  if(i<entryTicks)assert.ok(a.state==='entrance'&&b.state==='entrance');
  assert.equal(m.timer,clock);assert.deepEqual([a.x,b.x],start);
 }
 m.update({taunt:true},{b:true});
 assert.equal(m.banner.text,'COMBAT !');assert.equal(a.state,'taunt');assert.equal(b.move,NORMALS.b);
 assert.ok(a.throwable&&a.hurtbox()&&!a.canBlock&&!a.hitbox());
 assert.equal(m.calls[0].name,p.taunt);
 for(let i=0;i<17;i++)m.update({},{});
 m.update({d:true},{});
 assert.equal(a.move,NORMALS.d);assert.ok(a.actExit);
 for(let i=0;i<9;i++)m.update({},{});
 assert.ok(!a.actExit);
 const f=new Match({...options,chars:[ch,other]});f.phase='fight';
 for(let i=0;i<p.duration+55;i++)f.update({taunt:true},{});
 assert.ok(f.f[0].free&&f.f[0].tauntT===0);
 f.update({},{});f.update({taunt:true},{});
 assert.equal(f.f[0].state,'taunt');
 f.hit(f.f[1],f.f[0],NORMALS.b,540,58,false);
 assert.equal(f.f[0].state,'hit');
 const leg={upper:20,lower:19,sole:[{x:-5,y:5},{x:8,y:5}]};
 const hip={x:4,y:50},mid={x:13,y:65},foot={x:17,y:85};
 for(const move of [NORMALS.c,NORMALS.d,NORMALS.cc,NORMALS.cd]){
  const at=(frame,link=null)=>techniqueAt({state:'attack',move,frame,link,style});
  const ready=at(move.s*.42),impact=at(move.s),back=at(move.s+move.a+move.r*.35);
  assert.ok(ready.chamber>ready.extension&&back.chamber>back.extension);
  const k=kickAt(leg,impact,hip,mid,foot,0);
  assert.ok(k.shin>k.thigh);
  near(Math.hypot(k.mid.x-hip.x,k.mid.y-hip.y),leg.upper);
  near(Math.hypot(k.foot.x-k.mid.x,k.foot.y-k.mid.y),leg.lower);
  for(const first of [NORMALS.a,NORMALS.b,NORMALS.c,NORMALS.d]){
   const prev=frame=>techniqueAt({state:'attack',move:first,frame,style});
   const from=prev(first.s+1),link=motionLink(from,prev(first.s+.5));
   const initial=at(0,link),last=at(move.s,link);
   for(const key in from){near(initial[key],from[key]);near(last[key],impact[key]);}
   const almost=at(.00001,link);
   for(const key in link.velocity)
    assert.ok(Math.abs((almost[key]-initial[key])/.00001-link.velocity[key])<.001);
   links++;
  }
 }
 for(const state of ['ko','down']){
  const ground=fallAt(style.response,{state,frame:18});
  const heels=[0,1].map(i=>fallenLeg(leg,ground,{x:4,y:82},mid,foot,0,92,1,false,i));
  for(const limb of heels)assert.ok(limb.foot.y<92&&limb.mid.y<92);
  assert.ok(Math.abs(heels[0].foot.x-heels[1].foot.x)>2.5);
 }
}
assert.deepEqual([names.size,...signatures.map(s=>s.size)],[64,32,32]);
const support=restSupport([{x:1,y:-42,head:true},{x:-8,y:-22,head:false}]);
assert.ok(support.tilt< -Math.PI/2&&support.depth>6);
const team=new TeamMatch({...options,teams:[[CHARS[0],CHARS[1]],[CHARS[2],CHARS[3]]]});
team.phase='fight';team.update({taunt:true},{});
assert.equal(team.tag(0),false);
team.newRound();assert.ok(!team.f[0].tauntT&&!team.f[0].actExit);
console.log('✓ 32 entrées et 32 provocations, '+demos+' démonstrations, '+links+' transitions, appuis, clavier, tactile, manette et relais');
