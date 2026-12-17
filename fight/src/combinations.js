import {NORMALS} from './data.js';

// Each finish has its own target, weight transfer and recovery. No resource
// cost and no cancel out of the last hit. Total damage uses normal combo scaling.
const finishers={
 straight:[6,11,4.7,51,17],hook:[7,12,4.3,48,22],back:[6,10,5.6,53,18],
 over:[8,13,4.5,47,24],hammer:[8,13,5.3,45,24],palm:[6,10,6.1,46,19],
 round:[8,13,5.3,45,26],blade:[7,12,5.7,42,21],axe:[9,14,4.6,39,35],
 heel:[8,13,5.5,39,25],front:[6,11,6.2,38,19],snap:[6,11,4.8,46,23],thrust:[8,13,6.5,39,20]
};
export function finishMove(style,route){
 const key=route.keys[2],foot=key==='c'||key==='d';
 const technique=foot?style.feet:style.hands;
 const [s,dmg,push,y,height]=finishers[technique];
 return {...(foot?NORMALS.d:NORMALS.b),s,dmg,push,name:route.name,signature:route.keys,
  box:[5,y,foot?52:47,height],a:4,r:foot?19:16,hs:21,cancel:0,chain:0,trail:1,
  kd:technique==='axe'||technique==='hammer',launch:[3.3,4]};
}

export function previewInput(f,keys,next){
 // Each press lasts a single simulation tick, including repeated buttons.
 if(next===0)return {[keys[0]]:true};
 if(next<3&&f.sequence===next&&f.confirmHit&&!f.btn)return {[keys[next]]:true};
 return {};
}
