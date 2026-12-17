import assert from 'node:assert/strict';
import {CHARS} from '../src/chars.js';
import {styleFor} from '../src/styles.js';
import {stanceAt,stepAt,strideFor} from '../src/footwork.js';
import {techniqueAt} from '../src/technique-motion.js';
import {NORMALS} from '../src/data.js';
import {finishMove} from '../src/combinations.js';
import {Match} from '../src/game.js';
import {demonstration} from '../src/dojo.js';
import {Input} from '../src/input.js';

const keyEvents={},touchEvents={};
globalThis.addEventListener=(type,listener)=>{keyEvents[type]=listener;};
globalThis.document={createElement:()=>({getContext:()=>({})}),getElementById:()=>null,
 querySelectorAll:()=>[{dataset:{k:'d'},classList:{add(){},remove(){}},setPointerCapture(){},
 addEventListener(type,fn){touchEvents[type]=fn;}}]};
if(!globalThis.navigator)globalThis.navigator={};
const stage={id:'temple'},audio={play(){}};
const rig=(ch,side=0,gap=32)=>{
 const chars=side?[CHARS[1],ch]:[ch,CHARS[1]];
 const m=new Match({chars,stage,audio,onEnd(){}});
 m.phase='fight';m.f[1].x=m.f[0].x+gap;
 return m;
};
const guards=new Set(),cycles=new Set(),sequences=new Set(),names=new Set();
let total=0;
for(const ch of CHARS){
 const style=styleFor(ch),stride=strideFor(ch);
 const guard=stanceAt(style,0,0,0,0,null);
 guards.add(JSON.stringify([guard.near,guard.shoulder,guard.wrist,guard.lean,guard.sink]));
 const points=[];
 for(let i=0;i<500;i++){
  const u=i/500,a=stepAt(u,stride,style),b=stepAt(u+.5,stride,style,1);
  assert.ok(a.planted||b.planted);
  if(a.planted){
   assert.equal(a.lift,0);
   assert.ok(Math.abs(a.x+u*stride-stepAt(0,stride,style).x)<1e-8);
  }
  const p=stanceAt(style,u,20,1,0,null),next=stanceAt(style,u+.002,20,1,0,null);
  for(const key of ['lean','wrist','near','shoulder'])assert.ok(Math.abs(p[key]-next[key])<.02);
  if(i%25===0)points.push([a.x,a.lift*style.lift,p.near-guard.near,p.sink-guard.sink]);
 }
 cycles.add(JSON.stringify(points));
 for(const [index,c] of style.combos.entries()){
  const {keys,name}=c;
  assert.ok(/^[abcd]{3}$/.test(keys));
  sequences.add(keys);names.add(name);
  const fin=finishMove(style,c);
  let link=null;
  for(const [i,move] of [NORMALS[keys[0]],NORMALS[keys[1]],fin].entries()){
   const sample=frame=>techniqueAt({state:'attack',move,frame,link,style,sequence:i+1});
   let prev=sample(0);
   if(link)for(const k in link)assert.ok(Math.abs(link[k]-prev[k])<.00001,ch.id+' '+k);
   for(let j=1;j<=16*(move.s+move.a+move.r);j++){
    const current=sample(j/16);
    for(const k of Object.keys(current))assert.ok(Number.isFinite(current[k]),ch.id+' '+k);
    for(const k of ['extension','chamber','punch','inside']){
     assert.ok(current[k]>=0&&current[k]<=1.00001);
     assert.ok(Math.abs(current[k]-prev[k])<.075,keys+' '+k);
    }
    prev=current;
   }
   link=sample(move.s);
  }
  const scene=demonstration(ch,ch.id==='shen'?CHARS[0]:CHARS[1],stage,index+1);
  for(let n=0;n<109;n++)scene.advance();
  assert.equal(scene.match.f[0].combo,3,name);
  for(const side of [0,1])for(const gap of [26,39])for(const spacing of [2,6,9]){
   const m=rig(ch,side,gap),p=m.f[side];
   let called=false,seen=[];
   for(let n=0;n<70;n++){
    const input=n%spacing===0&&n/spacing<3?{[keys[n/spacing]]:true}:{};
    m.update(...(side?[{},input]:[input,{}]));
    if(p.sequence&&p.sequence!==seen.at(-1))seen.push(p.sequence);
    if(m.calls[side]?.name===name)called=true;
   }
   assert.deepEqual(seen,[1,2,3],name);
   assert.ok(called&&p.combo===3,name+' '+side+' '+gap+' '+spacing);
   total++;
  }
  for(const guard of [true,false]){
   const m=rig(ch,0,guard?34:155);
   for(let i=0;i<47;i++){
    m.update(i%6===0&&i<18?{[keys[i/6]]:true}:{},{guard});
    assert.ok(!m.f[0].move?.signature);
   }
  }
 }
}
assert.deepEqual([guards.size,cycles.size,sequences.size,names.size],[32,32,64,64]);
console.log('✓ 32 gardes, 32 cycles, 64 combinaisons et démonstrations,',total,'essais des deux côtés et 128 défenses ou frappes manquées');

for(const touch of [false,true]){
 const input=new Input(),m=rig(CHARS.find(c=>c.id==='chiron'));
 const e={pointerId:1,preventDefault(){},target:{},code:'KeyK'};
 for(let i=0;i<60;i++){
  if(i===0||i===5){
   if(touch){touchEvents.pointerup(e);touchEvents.pointerdown(e);}
   else{keyEvents.keyup(e);keyEvents.keydown(e);}
  }
  if(i===9){if(touch)touchEvents.pointerup(e);else keyEvents.keyup(e);}
  const press=input.player(0,true);
  if(i===10)press.c=true;
  m.update(press,{});input.endFrame();
 }
 assert.equal(m.f[0].combo,3);
}
console.log('✓ Double pression entre deux images, au clavier et au tactile');
