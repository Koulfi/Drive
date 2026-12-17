import assert from 'node:assert/strict';
import {CHARS} from '../src/chars.js';
import {Match,locateImpact} from '../src/game.js';
import {NORMALS} from '../src/data.js';
import {styleFor} from '../src/styles.js';
import {demonstration} from '../src/dojo.js';
import {fallAt,recoilAt,victoryAt} from '../src/responses.js';
import {armAt,nearArmAt,kickAt,fallenLeg,plantAnkle} from '../src/footwork.js';
import {techniqueAt} from '../src/technique-motion.js';
import {guards} from '../src/guard.js';

globalThis.document={createElement:()=>({getContext:()=>({})})};
const finite=v=>Object.values(v).every(x=>typeof x==='string'||Number.isFinite(x));
const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' / '+b);
const unique=Array.from({length:5},()=>new Set());
for(const facing of [1,-1]){
 const e={anchor:{cx:500+48*facing,cy:62,tick:9}};
 const fighter={time:9,x:500,y:0,facing,state:'attack',contact:{x:46,y:-52}};
 locateImpact(e,fighter);close(e.y,52);close(e.x,500+46*facing);
 fighter.time++;fighter.contact.y=-26;
 locateImpact(e,fighter);close(e.y,52);
}
const leg={upper:21,lower:18,sole:[{x:6,y:6},{x:-6,y:6}]};
const hip={x:7,y:51},mid={x:20,y:66},foot={x:21,y:84};
const options={stage:{},audio:{play(){}},onEnd(){}};
for(const ch of CHARS){
 const style=styleFor(ch),r=style.response;
 const partner=CHARS[ch===CHARS[1]?0:1];
 const high=recoilAt(r,{state:'hit',frame:3,hitPose:'hitHi'});
 const low=recoilAt(r,{state:'hit',frame:3,hitPose:'hitLo'});
 const block=recoilAt(r,{state:'blockstun',frame:3});
 assert.ok(high.lean<0&&low.lean>0&&Math.abs(block.lean)<Math.abs(high.lean));
 for(const pose of [high,low,block])assert.ok(finite(pose));
 for(const [i,sample] of [high,low,fallAt(r,{state:'airhit',frame:13}),
  fallAt(r,{state:'getup',frame:8}),victoryAt(r,44)].entries())unique[i].add(JSON.stringify(sample));
 for(const state of ['airhit','ko','down','getup','win']){
  for(let n=0;n<=(state==='win'?160:34)*8;n++){
   const frame=n/8,pose=state==='win'?victoryAt(r,frame):fallAt(r,{state,frame});
   assert.ok(finite(pose),ch.id+' '+state+' '+frame);
   if(state!=='win')for(let i=0;i<2;i++){
    const limb=fallenLeg(leg,pose,hip,mid,foot,0,92,1,false,i);
    assert.ok(finite(limb.mid)&&finite(limb.foot)&&Number.isFinite(limb.toe));
   }
  }
 }
 // In a fast kip-up the rear heel passes close to the hip. Check the
 // moving pivot as well as the fixed-pivot samples above.
 for(const side of [-1,1]){
  let last;
  for(let n=0;n<=640;n++){
   const k=fallAt(r,{state:'getup',frame:n/32});
   const pivot={x:k.dx+side*6*Math.cos(k.lean),y:51+30*k.pelvis+k.sink+side*2.22*Math.sin(k.lean)};
   const limb=fallenLeg(leg,k,pivot,{x:side*15,y:(pivot.y+85)/2},{x:side*22,y:85},0,92,1,false,side===1?1:0);
   if(last)assert.ok(Math.hypot(limb.mid.x-last.x,limb.mid.y-last.y)<1.1,ch.id+' knee '+n/32);
   assert.ok(limb.mid.y<=89);last=limb.mid;
  }
 }
 const up=fallAt(r,{state:'getup',frame:20});
 for(const key of ['lean','weight','pelvis','sink','foot','near','dx'])close(up[key],0);
 for(const key of ['lean','weight','sink','near','dx','spread'])close(victoryAt(r,0)[key],0);
 for(let mode=13;mode<=17;mode++){
  const demo=demonstration(ch,partner,{},mode),p=demo.match.f[0];
  const states=new Set(),moves=new Set();
  for(let i=0;i<156;i++){
   demo.advance();
   states.add(mode===13?demo.status():p.state);if(p.move)moves.add(p.move);
   if(!demo.match.t)break;
  }
  if(mode===13)for(const name of ['Impact haut','Impact au corps','Coup bloqué'])assert.ok(states.has(name),ch.id+' '+name);
  if(mode===14)for(const s of ['airhit','down','getup','idle'])assert.ok(states.has(s));
  if(mode===15)assert.ok(states.has('win'));
  if(mode>=16)assert.equal(moves.size,3);
 }
 const [ex,ey,hx,hy,,sx,sy,fx,fy,tx,ty]=guards[ch.id];
 const arms={shoulder:{x:sx,y:sy},elbow:{x:ex,y:ey},nearHand:{x:hx,y:hy},
  far:{x:fx,y:fy},hand:{x:tx,y:ty},armLength:16,foreLength:16};
 for(const move of [NORMALS.a,NORMALS.b,NORMALS.cb,NORMALS.c,NORMALS.d,NORMALS.cd]){
  const end=move.s+move.a+move.r;
  let last;
  for(let i=0;i<=end*32;i++){
   const frame=i/32;
   const pose=techniqueAt({state:'attack',move,frame,style,sequence:2});
   const near=nearArmAt(arms,{...pose,near:pose.guard},1);
   const far=armAt(arms,pose,1);
   assert.ok(finite(near.hand)&&finite(near.mid)&&finite(far));
   close(Math.hypot(near.hand.x-near.mid.x,near.hand.y-near.mid.y),Math.hypot(ex-hx,ey-hy));
   const kick=kickAt(leg,pose,hip,mid,foot,0);
   if(pose.chamber===1){
    assert.ok(kick.shin>kick.thigh);
    if(frame===move.s){
     close(Math.hypot(kick.mid.x-hip.x,kick.mid.y-hip.y),leg.upper);
     close(Math.hypot(kick.foot.x-kick.mid.x,kick.foot.y-kick.mid.y),leg.lower);
    }
   }
   if(last){
    const shift=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    assert.ok(shift(near.hand,last.near.hand)<1.9,ch.id+' arm '+frame);
    assert.ok(shift(kick.foot,last.kick.foot)<2.1,ch.id+' kick '+frame);
   }
   last={near,kick};
  }
 }
 for(const side of [0,1]){
  const chars=side?[partner,ch]:[ch,partner];
  const m=new Match({...options,chars});m.phase='fight';
  const p=m.f[side],q=m.f[1-side];p.hp=1;
  m.hit(q,p,NORMALS.b,p.x,61,false);
  let impact=false,win=false;
  for(let i=0;i<200;i++){
   m.update({},{});
   impact||=p.state==='ko';win||=q.state==='win';
   if(p.state==='ko')assert.equal(p.y,0);
  }
  assert.ok(impact&&win,ch.id+' KO');
 }
}
for(const set of unique)assert.equal(set.size,32);
for(let angle=0;angle<.4;angle+=.01){
 const y=plantAnkle(leg,angle,92);
 close(y+leg.sole[0].x*Math.sin(angle)+leg.sole[0].y*Math.cos(angle),92);
}
console.log('✓ 32 réactions hautes et basses, chutes, relevés et célébrations distincts, 160 démonstrations, 64 K.-O. et articulations à 32 échantillons par image');
