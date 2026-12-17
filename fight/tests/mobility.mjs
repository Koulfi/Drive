import assert from 'node:assert/strict';
import {CHARS} from '../src/chars.js';
import {NORMALS} from '../src/data.js';
import {styleFor} from '../src/styles.js';
import {Match} from '../src/game.js';
import {dodgeAt,dodgeTicks,rushDistance} from '../src/mobility.js';
import {techniqueAt,flightAt} from '../src/technique-motion.js';
import {demonstration} from '../src/dojo.js';

globalThis.document={createElement:()=>({getContext:()=>({})})};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);
const poses=new Set(),steps=new Set(),casts=new Set();
function rig(c){
 const m=new Match({chars:[c,CHARS[c===CHARS[1]?0:1]],stage:{},audio:{play(){}},onEnd(){},viewWidth:540});
 m.phase='fight';m.f[1].reset(795,-1);
 return m;
}
for(const c of CHARS){
 const style=styleFor(c),profile=style.motion;
 for(const dir of [-1,0,1]){
  const m=rig(c),p=m.f[0],origin=p.x;
  let peak=0,air=0;
  for(let i=0;i<67;i++){
   m.update(!i?{up:true,left:dir<0,right:dir>0}:{},{});
   if(p.airborne)air++;
   if(p.y>peak){
    peak=p.y;
    if(dir===1&&peak>profile.height){
     const f=flightAt({style,state:p.state,height:p.y,vy:p.vy,airDirection:dir});
     poses.add([f.knee,f.shin,f.trail,f.heel,f.guard].join());
    }
   }
  }
  close(peak,profile.height+.01);close(p.x-origin,dir*profile.speed*profile.ascent*2);
  assert.equal(air,2*profile.ascent-1);assert.equal(p.y,0);
 }
 for(const dir of [-1,1]){
  const m=rig(c),p=m.f[0],origin=p.x;
  let safe=0,roll=0;
  for(let i=0;i<36;i++){
   const before=p.x;
   m.update(!i?{dodge:true,left:dir<0}:{},{});
   if(p.invul>0)safe++;
   if(p.state==='roll')roll++;
   assert.ok((p.x-before)*dir>=-1e-6);
  }
  assert.deepEqual([safe,roll,p.meter],[15,dodgeTicks,0]);
  close(p.x-origin,profile.range*(dir<0?-.94:1));
  close(dodgeAt(profile,dodgeTicks,dir).body,0);
 }
 steps.add(JSON.stringify(dodgeAt(profile,9,1)));
 // Release the direction before recovery finishes. Only one jump should fire.
 for(const fromRoll of [true,false]){
  const m=rig(c),p=m.f[0];
  let tapped=false,launched=0;
  for(let i=0;i<125;i++){
   const ready=fromRoll?p.state==='roll'&&p.f===dodgeTicks-4:p.airborne&&p.vy<0&&p.y<-3*p.vy;
   const keys=i===0?(fromRoll?{dodge:true}:{up:true}):!tapped&&ready?{up:true,left:true}:{};
   if(ready)tapped=true;
   m.update(keys,{});
   if(p.state==='prejump'&&!p.f){launched++;if(tapped)assert.equal(p.jumpHx,-1);}
  }
  assert.ok(tapped);assert.equal(launched,fromRoll?1:2);
 }
 // A continuous direction should not stall between walk, launch and landing.
 {
  const m=rig(c),p=m.f[0];
  for(let i=0;i<profile.ascent*2+14;i++){
   const x=p.x;
   m.update({right:true,up:i===6},{});
   assert.ok(p.x>x,c.id+' interrupted step '+i);
  }
  assert.equal(p.state,'walk');
 }
 const moves=[...c.specials,c.super,c.super2];
 const link=techniqueAt({style,state:'attack',move:NORMALS.d,frame:NORMALS.d.s});
 for(const move of moves)for(const strong of [0,1]){
  const duration=move.dur?.[strong]??move.a??move.gone??0;
  const sample=(frame,link=null)=>techniqueAt({style,move,strong,frame,state:'attack',link});
  close(sample(0,link).extension,link.extension);
  for(let i=0;i<=move.s+duration+move.r;i+=.25){
   const pose=sample(i);
   assert.ok(pose&&Object.values(pose).every(Number.isFinite),c.id+' '+move.name+' @ '+i);
  }
  if(move.type==='rush'){
   let last=0;
   for(let i=1;i<=duration;i++){
    const distance=rushDistance(profile,move,i,duration);
    assert.ok(distance>=last);last=distance;
   }
   close(last,move.vx*duration);
  }
 }
 casts.add(JSON.stringify(techniqueAt({style,state:'attack',move:moves[0],frame:moves[0].s*.62,strong:1})));
 for(let mode=3;mode<=12;mode++){
  const demo=demonstration(c,CHARS[c===CHARS[1]?0:1],{},mode),p=demo.match.f[0];
  let seen=false,reverse=false;
  for(let i=0;i<215;i++){
   demo.advance();
   assert.ok(Number.isFinite(p.x+p.y+p.vx+p.vy+p.poseVy));
   if(p.state==='attack'&&p.move.air&&p.airborne){
    assert.ok(Math.abs(p.poseVy-p.prevPoseVy)<=1.350001,c.id+' aerial recoil');
   }
   if(mode===3&&p.state==='jump'||mode===4&&p.state==='roll'){
    if(p.vx>0)seen=true;
    if(p.vx<0)reverse=true;
   }else if(mode>=5&&p.move===moves[mode-5]&&p.f>=p.move.s)seen=true;
   if(demo.match.t===0)break;
  }
  assert.ok(seen&& (mode>=5||reverse),c.id+' Dojo '+mode);
 }
}
assert.deepEqual([poses.size,steps.size,casts.size],[32,32,32]);
console.log('✓ 96 sauts, 64 esquives, 64 commandes anticipées, 256 techniques aux deux puissances et 320 démonstrations');
