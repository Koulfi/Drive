import assert from 'node:assert/strict';
import {CHARS} from '../src/chars.js';
import {Input} from '../src/input.js';
import {Match} from '../src/game.js';

const events={};
const button={
 dataset:{k:'dodge'},classList:{add(){},remove(){}},setPointerCapture(){},
 addEventListener(name,fn){events[name]=fn;}
};
globalThis.addEventListener=()=>{};
if(!globalThis.navigator)globalThis.navigator={};
globalThis.document={
 getElementById:()=>null,querySelectorAll:s=>s==='[data-k]'?[button]:[],
 createElement:()=>({getContext:()=>({})})
};
const input=new Input(),tap={pointerId:0,preventDefault(){}};
events.pointerdown(tap);
events.lostpointercapture({pointerId:1});
assert.ok(input.player(0).dodge);
events.pointerup(tap);
assert.ok(input.player(0).dodge);
input.endFrame();
assert.ok(!input.player(0).dodge&&!input.player(1).dodge);

function match(ch=CHARS[0]){
 const m=new Match({chars:[ch,CHARS[1]],stage:{id:'temple'},audio:{play(){}},onEnd(){}});
 m.phase='fight';
 return m;
}
function steps(m,n,keys={}){for(let i=0;i<n;i++)m.update(keys,{});}
{
 const m=match();
 m.phase='intro';m.phaseT=63;
 steps(m,1,{dodge:true});
 assert.equal(m.banner.text,'COMBAT !');
 assert.equal(m.f[0].state,'roll');
 assert.equal(m.f[0].dodgeStatus,'20 POW');
}
for(const freeze of ['superT','hitstop']){
 const m=match(),p=m.f[0];
 m[freeze]=6;
 steps(m,1,{dodge:true,left:true});
 steps(m,6);
 assert.equal(p.state,'roll');
 assert.equal(p.rollDir,-1);
 assert.equal(p.meter,0);
 assert.equal(p.invul,15);
 assert.ok(p.throwable);
 steps(m,15);
 assert.equal(p.invul,0);
 assert.ok(p.x<p.prevX);
}
{
 const m=match(),p=m.f[0];
 p.meter=100;
 steps(m,1,{a:true});steps(m,1,{a:true,c:true});
 assert.equal(p.state,'roll');
 steps(m,50,{a:true,c:true});
 assert.equal(p.meter,80);
 steps(m,1,{dodge:true});
 assert.equal(p.meter,60);
 steps(m,35);
 steps(m,1,{dodge:true});
 assert.equal(p.meter,60);
 steps(m,6);
 assert.equal(p.state,'roll');
 assert.equal(p.meter,40);
}
{
 const m=match(),p=m.f[0];
 p.meter=10;steps(m,1,{dodge:true});
 assert.equal(p.meter,10);
 assert.equal(m.calls[0].name,'20 POW REQUIS');
}
{
 const m=match(),[p,q]=m.f;
 q.x=p.x+29;
 steps(m,1,{dodge:true});steps(m,22);
 assert.ok(p.x>q.x,'Forward dodge crosses a nearby opponent');
}
for(const ch of CHARS){
 for(const [key,factor] of [['right',1],['left',-.78]]){
  const m=match(ch),p=m.f[0];
  steps(m,14,{[key]:true});
  assert.ok(Math.abs(p.vx-ch.walk*1.12*factor)<.001,ch.id);
  steps(m,1,{up:true,[key]:true});
  steps(m,6);
  assert.ok(p.y>0);
  const height=p.y;
  steps(m,1,{sp:true,up:true});
  assert.ok(p.y>=height,'No ground teleport during takeoff for '+ch.id);
  steps(m,95);
  assert.ok(p.y===0&&p.free,'Recovery for '+ch.id);
 }
}
console.log('✓ Touches très brèves, esquives, recharge, croisement, coup en vol et vitesse dans les deux sens pour les 32 combattants');
