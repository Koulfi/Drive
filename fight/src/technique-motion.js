import { normalKind, strikeAt } from './guard.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,u)=>a+(b-a)*u;
const ramp=(t,a,b)=>{const u=clamp((t-a)/Math.max(.001,b-a));return u*u*(3-2*u);};
const pulse=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
const tau=2*Math.PI;
const neutral=()=>({chamber:0,extension:0,high:0,punch:0,load:0,drive:0,brace:0,recoil:0,
 shoulder:0,guard:0,wrist:0,sink:0,lean:0,dx:0,aim:0,down:0,turn:0,spin:0,run:0,steps:0,palm:0});

// Physics remains on the 60 Hz simulation. Joint poses are sampled at the
// interpolated height, including when a jump becomes an aerial attack.
export function flightAt(o){
 const frame=Math.max(0,(o.frame??0)+(o.alpha??0));
 const landing=o.landing??20,up=o.vy>0,z=Math.max(0,o.height??0);
 const jump=o.state==='jump'||(o.state==='attack'&&(o.move?.air||o.move?.type==='rise'));
 const load=o.state==='prejump'?ramp(frame,0,2):o.state==='attack'&&o.entryLoad?
  o.entryLoad*(1-ramp(frame,0,Math.min(6,o.move.s))):jump&&o.vy>=0&&o.takeoff?1-ramp(z,0,17):0;
 const land=pulse(landing,0,2.4,2.4,10);
 const air=jump?ramp(z,0,up?38:45):0;
 const tuck=air*(.56+.44*(1-ramp(Math.abs(o.vy||0),.1,7)));
 const direction=o.airDirection||0;
 return {
  air,tuck,load,land,direction,
  compress:load*7.3+land*8.6,
  pitch:.13*load+.16*land+air*(.083*direction+.065*Math.tanh((o.vy||0)*.26)),
  guard:.21*load+.22*land-.29*air+.13*tuck,
  sweep:air*Math.tanh((o.vy||0)*.24),
 };
}

// Each half-turn follows one hit window. The last pivot may finish during
// recovery, rather than speeding up every revolution to fit a fractional one.
function pivotDuration(m,duration){
 const period=m.every||7,last=Math.max(1,Math.floor((duration-1)/period));
 return (last+last%2)*period;
}
export function turnAt(m,age,duration){
 const u=Math.max(0,Math.min(pivotDuration(m,duration),age))/(m.every||7);
 const a=Math.PI*u;
 return a-.12*Math.sin(2*a);
}

// A cancel is a transfer of the joint targets, never a crossfade of images.
// Release the old limb over the wind-up, with time to fold before a repeat.
function connect(p,from,f,s){
 if(!from)return p;
 const duration=Math.min(6,Math.max(1,s*.84));
 const u=ramp(f,0,duration);
 for(const key in p){
  let a=from[key]??0;
  if(key==='turn'&&a)a=-((tau-a%tau)%tau);
  const retract=(key==='punch'||key==='extension')&&a>.1;
  p[key]=mix(a,p[key],retract?ramp(f,0,duration*.75):u);
 }
 return p;
}
function normal(m,f,kind,link){
 const p={...neutral(),...strikeAt(m,f)};
 const knee=kind==='hk'||kind==='lk',hard=kind==='hp'||kind==='hk';
 const force=hard?1:.64;
 const hip=pulse(f,0,m.s*.8,m.s+m.a*.45,m.s+m.a+m.r*.83);
 // The hip starts the motion, the shoulder follows, then the wrist recovers.
 const shoulder=pulse(f,m.s*.17,m.s,m.s+m.a*.6,m.s+m.a+m.r*.72);
 p.dx=force*(hip*1.35-p.load*1.65-p.recoil*.73);
 p.lean=force*(knee?-.045:.05)*shoulder;
 p.guard=force*((knee?.26:-.18)*shoulder+.12*p.recoil);
 p.shoulder=force*(.31*p.load-.17*hip+.08*p.recoil);
 p.wrist=force*(-.29*p.load+.16*p.recoil);
 if(m.crouch){
  if(knee){
   p.down=.61*hip;p.sink=(hard?4:2)*hip;p.high=0;
   p.lean+=.095*hip;p.dx+=2.1*hip;
  }else if(hard){
   p.sink=-9*hip;p.lean-=.14*shoulder;
   p.aim=-1.05*shoulder;
  }else p.aim=.22*shoulder;
 }
 return connect(p,link,f,m.s);
}
export function residual(pose,age,duration=6){
 if(!pose||age>=duration)return null;
 const p=neutral();
 for(const key in p){
  // Let the extremities finish just after the weight shifts back to centre.
  const span=['wrist','guard','punch','extension','chamber'].includes(key)?duration:duration*.86;
  p[key]=(pose[key]||0)*(1-ramp(age,0,span));
 }
 return p;
}
export function techniqueAt(o){
 const m=o.move,f=Math.max(0,(o.frame??0)+(o.alpha??0));
 if(o.state!=='attack'||!m||o.phase===2)return residual(o.tail,o.tailAge);
 const kind=normalKind(m);
 if(kind)return normal(m,f,kind,o.link);
 if(!m.type&&!m.air)return null;
 const p=neutral(),s=m.s,age=f-s,duration=m.dur?.[o.strong||0]??m.a??0;

 const loading=pulse(f,0,s*.53,s*.53,s),recovery=ramp(age,duration,duration+m.r);
 const power=m.fury?1.18:1;
 const airborne=m.air||m.type==='rise';
 // Ease the limbs down during descent. Keep a little extension to absorb
 // into the first planted frames, especially on a fast descending kick.
 const ground=airborne&&o.vy<=0?.27+.73*ramp(o.height??60,0,44):1;
 if(m.type==='proj'){
  const last=((m.shots||1)-1)*(m.interval||0);
  let throwArm=0;
  for(let i=0;i<(m.shots||1);i++){
   const tick=s+i*(m.interval||0);
   const length=i===(m.shots||1)-1?Math.max(3,Math.min(13,m.r-last-1)):m.interval*.77;
   throwArm=Math.max(throwArm,pulse(f,tick-(i?m.interval*.42:Math.min(6,s*.53)),tick,tick+1,tick+length));
  }
  const gather=pulse(f,0,s*.57,s*.57,s+last+Math.max(3,m.r-last)*.74);
  const position=(m.air?.55:m.arc?-.48:m.ground?.32:.12);
  p.punch=throwArm;p.palm=throwArm;p.aim=position;
  p.load=loading;p.drive=(m.air?.38:.77)*throwArm;
  p.sink=gather*(m.ground?7.2:3.3)-throwArm*1.35;
  p.dx=-2.6*loading+1.4*throwArm;
  p.lean=-.09*loading+.055*throwArm;
  p.guard=power*(.35*gather-.24*throwArm);
  p.shoulder=.43*loading;p.wrist=-.37*loading;
  p.recoil=pulse(age,last,last+3,last+3,m.r);
 }else if(m.spin){
  const settle=Math.min(m.r*.4,Math.max(0,pivotDuration(m,duration)-duration));
  const wind=pulse(f,0,s*.43,s*.43,s),u=pulse(f,s*.21,s,s+duration+settle,s+duration+m.r*.83);
  p.turn=turnAt(m,age,duration);
  p.spin=u;p.chamber=pulse(f,s*.06,s*.69,s+duration+m.r*.34,s+duration+m.r);
  p.brace=.8*u;p.lean=-.25*u*Math.cos(p.turn)+.094*wind;
  p.dx=-2.5*wind-1.6*Math.cos(p.turn)*u;
  p.sink=4*wind-u*(1.9+1.2*Math.cos(p.turn*2));
  p.guard=-.48*wind+u*(.29+.32*Math.sin(p.turn-.58));
  p.shoulder=.4*wind+.8*u*Math.sin(p.turn-.31);
  p.wrist=.15*wind-u*.58*Math.cos(p.turn+.4);
 }else if(m.type==='rush'){
  const low=m.pose?.[1]==='slide',knee=m.pose?.[1]==='knee';
  const foot=low||knee||m.pose?.[1]==='lk';
  const thrust=ramp(f,.34*s,s)*(1-recovery);
  const stride=thrust*(1-ramp(age,duration,duration+5));
  p.load=loading;p.sink=3.5*loading;
  if(foot){
   p.chamber=ramp(f,.1*s,s*.72)*(1-recovery);
   p.extension=(knee?.09:1)*thrust;p.down=low?.44:0;
   p.sink+=(low?14:1)*thrust;p.lean=(low?-.2:.065)*thrust;p.brace=thrust;
   p.guard=.29*thrust;p.shoulder=-.45*thrust;
  }else{
   const volley=m.alt||m.fury,cycle=tau*Math.max(0,age)/(m.every||7);
   p.drive=thrust*power;p.punch=thrust*(volley?.67+.33*Math.cos(cycle):m.effect==='blade'?1:.43);
   p.guard=thrust*(volley?.38*Math.cos(cycle):-.18);
   p.lean=thrust*(m.effect==='gravity'?.33:.19);
   p.sink+=thrust*4;p.run=(m.hop||m.alt)?0:stride;
   p.steps=clamp(age/duration)*duration*Math.abs(m.vx||0);
   p.wrist=-.42*loading;
  }
 }else if(m.type==='rise'){
  const peak=ramp(f,.43*s,s+2)*(1-ramp(age,5,21));
  p.load=loading;p.sink=6.5*loading-1.4*peak;p.lean=.16*loading-.17*peak;
  p.dx=-1.42*loading+1.4*peak;p.guard=.32*loading-.34*peak;
  if(m.limb==='ff'){p.chamber=peak;p.extension=peak;p.high=peak;p.down=-.55;}
  else{p.punch=peak;p.aim=-1.24;p.shoulder=.45*loading;}
 }else if(m.type==='dive'||m.air){
  const dive=m.type==='dive',kick=m.limb==='ff'||m.limb==='fb';
  const drive=ramp(f,0,s)*(dive?1:1-ramp(age,6,16));
  if(kick){
   p.chamber=ramp(f,0,s*.6)*(dive?1:1-ramp(age,8,18));
   p.extension=drive;p.down=dive?.78:.38;p.brace=.78*drive;p.guard=.28*drive;
  }else{p.punch=drive;p.aim=.66;p.drive=.56*drive;}
  p.lean=(dive?.19:.09)*drive;
 }else if(m.type==='grab'){
  const catchHand=pulse(f,0,s,s+2,s+11);
  const lift=pulse(age,0,6,6,13),drop=pulse(age,7,12,12,m.r-7);
  p.punch=catchHand*.85;p.aim=-.5*lift;
  p.sink=4*catchHand-4*lift+8*drop;p.drive=catchHand*.84;
  p.lean=-.18*lift+.23*drop;p.guard=-.53*lift+.44*drop;
  p.shoulder=-.5*lift+.45*drop;p.wrist=-.6*lift;
 }else if(m.type==='buff'||m.type==='tele'){
  const hold=ramp(f,0,s)*(1-ramp(age,m.gone||Math.min(7,m.r*.36),(m.gone||0)+m.r));
  p.sink=(m.heal?-2:6)*hold;p.lean=hold*(m.heal?-.075:.11);
  p.shoulder=-.35*hold;p.wrist=-.54*hold;p.guard=-.38*hold;
 }else return null;
 if(ground!==1&&!(m.type==='rise'&&age<0))for(const key in p)p[key]*=ground;
 return connect(p,o.link,f,s);
}
