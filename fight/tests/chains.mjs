import assert from 'node:assert/strict';
import {CHARS} from '../src/chars.js';
import {NORMALS} from '../src/data.js';
import {Match} from '../src/game.js';
import {techniqueAt,residual} from '../src/technique-motion.js';
globalThis.document={createElement:()=>({getContext:()=>({})})};
const makeMatch=(ch,gap=24)=>{
 const log=[];
 const m=new Match({chars:[ch,CHARS[1]],stage:{id:'temple'},audio:{play(){},voice(c,kind,side){log.push({id:c.id,kind,side});}},onEnd(){}});
 m.phase='fight';m.f[1].x=m.f[0].x+gap;
 return {m,p:m.f[0],log};
};
const sample=(move,frame,link=null)=>techniqueAt({move,frame,link,state:'attack',height:0,vy:0});
function equalPose(a,b){
 for(const key of Object.keys(a))assert.ok(Math.abs(a[key]-b[key])<.00001,key+' '+a[key]+' vs '+b[key]);
}
let checks=0;
for(const first of [NORMALS.a,NORMALS.ca,NORMALS.c,NORMALS.cc]){
 for(const second of [NORMALS.b,NORMALS.cb,NORMALS.d,NORMALS.cd]){
  const incoming=sample(first,first.s);
  equalPose(incoming,sample(second,0,incoming));
  equalPose(sample(second,second.s),sample(second,second.s,incoming));
  for(let n=0;n<second.s;n+=.125){
   const pose=sample(second,n,incoming);
   assert.ok(Object.values(pose).every(Number.isFinite));
   assert.ok(pose.extension<=1.001&&pose.punch<=1.001);
  }
  const exit=sample(second,second.s+1);
  equalPose(exit,residual(exit,0));assert.equal(residual(exit,6),null);
  checks++;
 }
}
console.log('✓',checks,'passages entre directs et kicks hauts ou bas, à huit instants par image');
for(const ch of CHARS){
 for(const key of ['b','d']){
  const {m,p,log}=makeMatch(ch);
  const seen=[];
  for(let n=0;n<33;n++){
   const prev=p.move;
   m.update(n===0?{a:true}:n===4?{[key]:true}:n===5?{sp:true,right:true}:{},{});
   if(prev!==p.move&&p.move)seen.push(p.move);
  }
  assert.equal(seen[0],NORMALS.a);
  assert.equal(seen[1],NORMALS[key],ch.id+' heavy');
  assert.equal(seen[2]?.easy,'f',ch.id+' buffered special');
  assert.ok(log.some(e=>e.side===-1&&e.kind==='effort')&&log.some(e=>e.side===-1&&e.kind==='strike'));
  assert.ok(log.some(e=>e.side===1&&e.kind==='hurt'));
 }
 const {m,p}=makeMatch(ch,185);
 for(let n=0;n<86;n++){
  m.update(n<8?{right:true}:n===8?{up:true}:n===33?{sp:true}:{},{});
  for(const k of ['x','y','low','walkPh','walkBlend','momentum'])assert.ok(Number.isFinite(p[k]),ch.id+' '+k);
  if(p.tail)assert.ok(Object.values(p.tail).every(Number.isFinite));
 }
 assert.ok(p.free&&!p.airborne,ch.id+' landed');
}
console.log('✓ 64 séries avec commandes durant les pauses d’impact, voix attaquant/défenseur, 32 réceptions');
for(const guard of [true,false]){
 const {m,p}=makeMatch(CHARS[0],guard?27:156);
 for(let n=0;n<27;n++){
  m.update(n===0?{d:true}:n===9?{sp:true}:{},{guard});
  assert.ok(!p.move?.type,'Blocked or missed high kick must recover before a special');
 }
}
console.log('✓ Aucune annulation du pied haut dans le vide ou sur garde');
