import assert from 'node:assert/strict';
import {CHARS} from '../src/chars.js';
import {NORMALS} from '../src/data.js';
import {Match} from '../src/game.js';
import {flightAt,turnAt,techniqueAt} from '../src/technique-motion.js';
globalThis.document={createElement:()=>({getContext:()=>({})})};
const moves=CHARS.flatMap(c=>[...c.specials,c.super,c.super2]);
let spins=0;
for(const move of moves){
 for(const strong of [0,1]){
  const sample=(frame,link=null)=>techniqueAt({state:'attack',move,frame,strong,link,height:67,vy:1});
  const duration=move.dur?.[strong]??move.a??move.gone??0;
  const end=move.s+duration+move.r;
  for(let f=0;f<=end;f+=.25){
   const pose=sample(f);
   assert.ok(pose&&Object.values(pose).every(Number.isFinite),move.name+' @ '+f);
  }
  if(move.spin){
   spins++;
   assert.equal(sample(move.s).spin,1);assert.equal(sample(end).chamber,0);
   let last=0;
   for(let f=0;f<=duration+move.r;f+=.25){
    const ang=turnAt(move,f,duration);
    assert.ok(ang>=last&&ang-last<.19);last=ang;
    if(f<duration&&f%move.every===0)assert.ok(Math.abs(Math.sin(ang))<1e-8);
   }
   assert.ok(Math.abs(Math.cos(last)-1)<1e-8);
  }
  const link=techniqueAt({state:'attack',move:NORMALS.d,frame:NORMALS.d.s});
  assert.equal(sample(0,link).extension,1);
  assert.equal(sample(0,link).chamber,1);
 }
}
console.log('✓',moves.length,'techniques aux deux puissances, dont',spins,'rotations, sans rupture du geste initial');
const match=new Match({chars:[CHARS[0],CHARS[1]],stage:{id:'temple'},audio:{play(){}},onEnd(){}});
match.phase='fight';
const p=match.f[0];
for(const dir of [-1,0,1]){
 p.reset(540,1);match.f[1].reset(845,-1);
 const poses=[];
 for(let i=0;i<55;i++){
  match.step(i===0?{up:true,left:dir<0,right:dir>0}:{},{});
  poses.push(flightAt({state:p.state,frame:p.f,landing:p.landing,vy:p.vy,height:p.y,takeoff:p.takeoff,airDirection:p.jumpHx}));
 }
 const high=poses.findIndex(a=>a.tuck>.99),impact=poses.findIndex(a=>a.land>.9);
 assert.ok(poses.some(a=>a.load===1)&&high>5&&impact>high+8);
 assert.ok(poses[high].direction===dir&&poses[high+7].tuck<poses[high].tuck);
 assert.ok(poses[impact].compress>7&&poses.at(-1).compress===0);
}
console.log('✓ Impulsion, sommet, détente et réception des sauts avant, verticaux et arrière en match');
