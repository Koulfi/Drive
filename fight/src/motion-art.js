/** Authored in-betweens, short exposure transitions and continuous body mechanics.
 * No guessed triangle mesh: unrelated silhouettes must never be stretched into each other.
 */
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
function sequence(frames,at){const i=Math.min(frames.length-2,Math.max(0,Math.floor(at))),k=clamp(at-i);return [frames[i],frames[i+1],smooth(k)];}
export function posePlan(o={}) {
 const t=(o.time||0)+(o.alpha||0),f=Math.max(0,(o.frame||0)+(o.alpha||0)),s=o.state,m=o.move;
 if(!s||s==='idle')return [0,1,.5+.5*Math.sin(t*.055)];
 if(s==='walk')return [0,0,0]; // Continuous stance and stride are drawn by footwork.js.
 if(['dash','backdash','roll'].includes(s)){
  const frames=!o.extended?[2,16,3,17]:s==='roll'?[4,38,33,38]:s==='backdash'?[24,25,26,27]:[28,29,30,31];
  const cycle=(o.walkPhase??t*.04)*frames.length,i=Math.floor(cycle),k=cycle-i;
  const index=j=>(j%frames.length+frames.length)%frames.length;
  return [frames[index(i)],frames[index(i+1)],smooth(k)];
 }
 if(s==='crouch'||s==='prejump')return [0,4,smooth(f/(s==='prejump'?3:5))];
 if(s==='jump'){
  const speed=o.vy??0;
  if(o.extended&&speed>4)return [38,5,smooth((8-speed)/4)];
  if(o.extended&&speed< -4)return [22,38,smooth((-speed-4)/4)];
  return [5,22,smooth((3-speed)/6)];
 }
 if(s==='blockstun'||s==='parry')return [15,15,0];
 if(s==='hit'||s==='airhit')return [12,12,0];
 if(s==='down'||s==='ko')return [13,13,0];
 if(s==='getup')return sequence(o.extended?[13,38,4,0]:[13,4,0],clamp(f/20)*(o.extended?3:2));
 if(s==='win')return [0,14,smooth(f/14)];
 if(s==='attack'&&m){
  const rest=o.crouching?4:m.air?5:0,kick=['ff','fb'].includes(m.limb)||['lk','hk','jk','spin','slide','chk','clk'].includes(m.pose?.[1]);
  if(m.type==='buff')return [0,m.heal?14:15,smooth(f/Math.max(1,m.s))];
  if(o.phase===2)return [o.extended?38:4,o.crouching?4:0,smooth(o.landProgress??.5)];
  if(o.extended&&m.spin){
   if(f<m.s)return sequence([rest,32,33],2*clamp(f/Math.max(1,m.s)));
   const age=f-m.s,dur=m.dur?.[o.strong||0]||m.a||20,period=m.every||8;
   if(age>=dur)return sequence([35,21,rest],2*clamp((age-dur)/Math.max(1,m.r)));
   // Separate the pivot from the strike, avoiding the abrupt change of
   // stance between the two unrelated full-extension kick illustrations.
   return sequence([33,34,34,35,32,33],5*(age%period)/period);
  }
  if(o.extended&&m.type==='proj'){
   if(f<m.s)return sequence([rest,36,37,11],3*clamp(f/Math.max(1,m.s)));
   const age=f-m.s,last=((m.shots||1)-1)*(m.interval||0);
   if(age<last)return sequence([11,37,11],2*(age%m.interval)/m.interval);
   return sequence([11,37,19,rest],3*clamp((age-last-2)/Math.max(1,m.r-last-2)));
  }
  if(o.crouching&&kick){
   // Stay low through the full sweep instead of flashing a standing knee.
   const down=o.extended?38:4,hold=m.s+(m.a||3);
   if(f<m.s)return sequence([4,down,23],2*clamp(f/m.s));
   return sequence([23,down,4],2*clamp((f-hold)/Math.max(1,m.r)));
  }
  if(o.extended&&o.crouching&&!kick&&m.pose?.[1]!=='chp'){
   return f<m.s?[4,39,smooth(f/Math.max(1,m.s))]:[39,4,smooth((f-m.s-(m.a||3))/Math.max(1,m.r))];
  }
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
 const t=(o.time||0)+(o.alpha||0),f=Math.max(0,(o.frame||0)+(o.alpha||0)),m=o.move;
 if(o.state==='idle'||!o.state)return {x:Math.sin(t*.026)*.35,y:Math.sin(t*.055)*.55,angle:Math.sin(t*.026)*.003};
 if(['walk','dash','backdash','roll'].includes(o.state)){const ph=(o.walkPhase||0)*Math.PI*2;return {x:0,y:-Math.abs(Math.sin(ph))*.8,angle:o.state==='dash'?.025:0};}
 if(o.state==='hit')return {x:-Math.exp(-f*.12)*2,y:0,angle:-Math.exp(-f*.12)*.025};
 if(o.state==='attack'&&m){const a=Math.max(0,f-m.s),active=m.a||m.dur?.[o.strong||0]||10;
  const load=smooth(f/Math.max(1,m.s)),drive=load*Math.exp(-Math.max(0,a-active)*.18);
  const pivot=m.spin?Math.sin(a/(m.every||8)*Math.PI*2):0;
  return {x:-Math.sin(load*Math.PI)*1.6+drive*1.6,y:Math.sin(load*Math.PI)*1.4-Math.abs(pivot),angle:drive*.013+pivot*.018};}
 return {x:0,y:0,angle:0};
}
