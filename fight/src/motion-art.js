/** Authored in-betweens, short exposure transitions and continuous body mechanics.
 * No guessed triangle mesh: unrelated silhouettes must never be stretched into each other.
 */
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
function sequence(frames,at){const i=Math.min(frames.length-2,Math.max(0,Math.floor(at))),k=clamp(at-i);return [frames[i],frames[i+1],smooth(k)];}
export function posePlan(o={}) {
 const t=(o.time||0)+(o.alpha||0),f=(o.frame||0)+(o.alpha||0),s=o.state,m=o.move;
 if(!s||s==='idle')return [0,1,.5+.5*Math.sin(t*.055)];
 if(['walk','dash','backdash','roll'].includes(s)){
  const cycle=(o.walkPhase??t*.04)*4,frames=[2,16,3,17],i=Math.floor(cycle),k=cycle-i;
  return [frames[((i%4)+4)%4],frames[((i+1)%4+4)%4],smooth(k)];
 }
 if(s==='crouch'||s==='prejump')return [0,4,smooth(f/(s==='prejump'?3:5))];
 if(s==='jump')return [5,22,smooth((3-(o.vy??0))/5)];
 if(s==='blockstun'||s==='parry')return [15,15,0];
 if(s==='hit'||s==='airhit')return [12,12,0];
 if(s==='down'||s==='ko')return [13,13,0];
 if(s==='getup')return f<7?[13,4,smooth(f/7)]:[4,0,smooth((f-7)/14)];
 if(s==='win')return [0,14,smooth(f/14)];
 if(s==='attack'&&m){
  const rest=o.crouching?4:0,kick=['ff','fb'].includes(m.limb)||['lk','hk','jk','spin','slide','chk','clk'].includes(m.pose?.[1]);
  if(m.type==='buff')return [0,m.heal?14:15,smooth(f/Math.max(1,m.s))];
  if(o.phase===2)return [4,rest,smooth(o.landProgress??.5)];
  if(m.type==='rise'&&o.phase===1)return [10,22,smooth(-(o.vy??0)/4)];
  if(m.type==='dive')return [5,20,smooth((f-m.s+3)/5)];
  const wind=kick?8:6,strike=m.type==='proj'||m.type==='tele'||m.throw?11:m.type==='rise'||m.pose?.[1]==='chp'?10:o.crouching&&kick?23:kick?9:7;
  const middle=kick?20:18,retract=kick?21:19;
  if(f<m.s){const at=f/Math.max(1,m.s);return at<.45?[rest,wind,smooth(at/.45)]:[wind,middle,smooth((at-.45)/.55)];}
  const active=m.a||m.dur?.[o.strong||0]||Math.min(10,m.r||10),age=f-m.s;
  if(age<2)return [middle,strike,smooth(age/2)];
  if(age<active){
   if(m.alt||m.spin){const a=(age%(m.every||10))/Math.max(1,m.every||10);return a<.22?[middle,strike,smooth(a/.22)]:[strike,retract,smooth((a-.55)/.45)];}
   return [strike,strike,0];
  }
  return sequence([strike,retract,rest],clamp((age-active)/Math.max(1,m.r))*2);
 }
 return [0,0,0];
}
/** Testable exposure selection. Crossfades are intentionally brief, with no anatomy warping. */
export function exposure(a,b,k){return a===b?[a,a,0]:k<.32?[a,a,0]:k>.68?[b,b,0]:[a,b,smooth((k-.32)/.36)];}
export function bodyMotion(o={}){
 const t=(o.time||0)+(o.alpha||0),f=(o.frame||0)+(o.alpha||0),m=o.move;
 if(o.state==='idle'||!o.state)return {x:Math.sin(t*.026)*.35,y:Math.sin(t*.055)*.55,angle:Math.sin(t*.026)*.003};
 if(['walk','dash','backdash','roll'].includes(o.state)){const ph=(o.walkPhase||0)*Math.PI*2;return {x:0,y:-Math.abs(Math.sin(ph))*.8,angle:o.state==='dash'?.025:0};}
 if(o.state==='hit')return {x:-Math.exp(-f*.12)*2,y:0,angle:-Math.exp(-f*.12)*.025};
 if(o.state==='attack'&&m){const a=Math.max(0,f-m.s),active=m.a||m.dur?.[o.strong||0]||10;return {x:f<m.s?-Math.sin(f/m.s*Math.PI)*.7:Math.exp(-Math.max(0,a-active)*.18)*1.1,y:0,angle:0};}
 return {x:0,y:0,angle:0};
}
