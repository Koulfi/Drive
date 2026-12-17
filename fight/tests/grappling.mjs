import assert from 'node:assert/strict';
import {CHARS} from '../src/chars.js';
import {Match} from '../src/game.js';
import {TeamMatch} from '../src/team.js';
import {NORMALS,THROW} from '../src/data.js';
import {styleFor} from '../src/styles.js';
import {fallAt} from '../src/responses.js';
import {holdAt,holdPlan,carriedAt} from '../src/grappling.js';
import {techniqueAt} from '../src/technique-motion.js';
import {demonstration} from '../src/dojo.js';

globalThis.document={createElement:()=>({getContext:()=>({})})};
const options={stage:{},audio:{play(){}},onEnd(){}};
function match(ch=CHARS[0],partner=CHARS[1],side=1,wall=0){
 const m=new Match({...options,chars:[ch,partner]});
 m.phase='fight';
 const [p,q]=m.f,center=wall<0?31:wall>0?m.width-31:m.width/2;
 m.camX=m.prevCamX=Math.min(m.width-m.viewW,Math.max(0,center-m.viewW/2));
 p.x=p.prevX=center-side*16;q.x=q.prevX=center+side*16;
 p.facing=side;q.facing=-side;
 return m;
}
const names=new Set(),poses=new Set(),rest=new Set();
let count=0,specials=0;
for(const ch of CHARS){
 const style=styleFor(ch),g=style.grapple;
 const other=CHARS[ch===CHARS[1]?0:1];
 for(const name of [g.front,g.back,g.counter.name])names.add(name);
 const ko=fallAt(style.response,{state:'ko',frame:50});
 rest.add([ko.knee,ko.heel,ko.upper,ko.fore,ko.near].join());
 assert.ok(ko.knee!==ko.heel);
 const bed=fallAt(style.response,{state:'down',frame:21}),up=fallAt(style.response,{state:'getup',frame:0});
 for(const key of ['knee','heel','lean','near','upper','fore','dx','sink'])assert.ok(Math.abs(up[key]-bed[key])<.001,ch.id+' '+key);
 for(const reverse of [false,true]){
  const move={...THROW,reverse},plan=holdPlan(g,move);
  poses.add(JSON.stringify([holdAt(plan,.5),plan.launch]));
  for(let n=0;n<=plan.duration*8;n++){
   const frame=n/8,grip=carriedAt(plan,frame,false);
   const p=techniqueAt({state:'attack',move,frame:frame+move.s,style,grabbed:true});
   assert.ok([...Object.values(p),grip.w,grip.leg,grip.lean].every(Number.isFinite));
  }
  assert.deepEqual(carriedAt(plan,plan.duration,false),carriedAt(plan,0,true));
  for(const side of [1,-1])for(const wall of [-1,0,1]){
   const m=match(ch,other,side,wall),[p,q]=m.f;
   const dir=side*(reverse?-1:1);
   m.update({b:true,[dir===1?'right':'left']:true},{});
   for(let i=0;i<move.s;i++)m.update({},{});
   assert.ok(m.clinch&&q.state==='held',ch.id);
   assert.equal(m.calls[0].name,plan.name);
   let crossed=false;
   for(let i=0;i<plan.duration;i++){
    assert.equal(q.hp,other.hp);
    assert.ok(!p.hurtbox()&&!q.hurtbox()&&!p.throwable&&!q.throwable);
    m.update({},{});
    if((p.x-q.x)*side>0)crossed=true;
    for(const f of [p,q])assert.ok(f.x>=14-.001&&f.x<=m.width-14+.001&&f.y>=0&&Math.abs(f.prevX-f.x)<15);
   }
   assert.equal(crossed,reverse);
   assert.equal(q.state,'airhit');assert.equal(q.facing,-dir);
   assert.equal(p.facing,dir);assert.equal(Math.sign(q.vx),dir);
   assert.ok(!m.clinch&&!p.grip&&!q.grip&&q.hp<other.hp);
   const hp=q.hp;
   for(let i=0;i<112;i++)m.update({},{});
   assert.ok(q.free&&p.free&&q.hp===hp&&q.y===0);
   count++;
  }
 }
 for(const move of ch.specials.filter(m=>m.throw)){
  const m=match(ch),[p,q]=m.f;
  p.start(move,1,m);
  for(let t=0;t<42;t++)m.update({},{b:t===move.s+1});
  assert.ok(p.grabbed&&q.hp<q.ch.hp&&!m.clinch);
  specials++;
 }
 for(let mode=18;mode<=21;mode++){
  const demo=demonstration(ch,other,{},mode),[p,q]=demo.match.f;
  const phases=new Set();
  for(let i=0;i<142;i++){
   demo.advance();if(!demo.match.t)break;
   phases.add(p.state);phases.add(q.state);
   if(p.move?.reply)phases.add(p.move.name);
   if(demo.match.calls[0]?.name==='DEGAGEMENT !')phases.add('tech');
  }
  if(mode<20)assert.ok(['held','airhit','down','getup'].every(s=>phases.has(s)),ch.id);
  if(mode===20)assert.ok(phases.has(g.counter.name)&&phases.has('hit')&&p.hp===ch.hp,ch.id);
  if(mode===21)assert.ok(phases.has('tech')&&!phases.has('airhit')&&p.hp===ch.hp);
 }
}
assert.equal(names.size,96);assert.equal(poses.size,64);assert.equal(rest.size,32);
// A fresh tap can be made on contact or during the first four ticks.
for(const tick of [3,4,5,6,7,8,99]){
 const m=match(),[p,q]=m.f;
 for(let i=0;i<35;i++)m.update(i?{}:{b:true,right:true},{b:i===tick});
 assert.equal(q.hp===q.ch.hp,tick<=7);
 assert.equal(p.hp,p.ch.hp);
}
for(const held of [true,false]){
 const m=match(),[p,q]=m.f;
 for(let i=0;i<32;i++){
  const keys={left:i>=(held?0:4)&&i<=7,a:i===8};
  m.update(keys,{b:i===0});
  if(i===6)assert.equal(!!p.riposteT,!held);
  if(i===9)assert.equal(!!p.move?.reply,!held);
 }
 assert.equal(p.hp,p.ch.hp);
}
{
 const m=match(),[p,q]=m.f;
 m.update({left:true},{});
 m.hit(q,p,NORMALS.a,p.x,50,true);
 assert.equal(p.riposteT,0);
}
{
 const m=match(),[p,q]=m.f;
 for(let i=0;i<14;i++)m.update({left:i>=4&&i<8,a:i===7},{b:i===0});
 assert.ok(p.move.reply&&p.confirmHit);
 m.update({sp:true},{});
 for(let i=0;i<6;i++)m.update({},{});
 assert.ok(p.move?.type&&q.hp<q.ch.hp);
}
{
 const m=match(),[p,q]=m.f;
 q.x+=100;p.start(THROW,1,m);
 for(let i=0;i<30;i++)m.update({},{});
 assert.ok(!m.clinch&&p.free&&q.hp===q.ch.hp);
}
{
 const m=new TeamMatch({...options,teams:[[CHARS[0],CHARS[2]],[CHARS[1],CHARS[3]]]});
 m.phase='fight';m.f[1].x=m.f[0].x+31;
 for(let i=0;i<6;i++)m.update({right:true,b:i===0},{});
 assert.ok(m.clinch&&!m.tag(0)&&!m.tag(1));
 m.newRound();assert.ok(!m.clinch&&!m.f.some(f=>f.grip));
}
console.log('✓ '+count+' projections, '+specials+' prises spéciales, 32 contres, 128 démos, 32 poses au sol, dégagements et relais');
