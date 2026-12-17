import { normalKind, strikeAt } from './guard.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,u)=>a+(b-a)*u;
const ramp=(t,a,b)=>{const u=clamp((t-a)/Math.max(.001,b-a));return u*u*(3-2*u);};
const pulse=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
const tau=2*Math.PI;
const neutral=()=>({chamber:0,extension:0,high:0,punch:0,load:0,drive:0,brace:0,recoil:0,
 shoulder:0,guard:0,wrist:0,sink:0,lean:0,dx:0,aim:0,down:0,turn:0,spin:0,run:0,steps:0,palm:0,cross:0,
 arc:0,hook:0,inside:0,plant:0,thigh:0,shin:0,ankle:0,fold:0,advance:0});

// At f=0 the simulator has just accepted the command. Use that first display
// interval as part of the wind-up, and still arrive exactly on the active tick.
export function attackFrame(f,alpha,startup){
 return f<=startup?(f+alpha)*startup/(startup+1):f-1+alpha;
}

// The impact clock advances while simulation poses are held. These are
// visual offsets only, independent of how many times a frame is painted.
export function impactAt(beat,clock){
 if(!beat)return null;
 const t=clock-beat.at;
 if(t<0||t>=10)return null;
 const peak=beat.heavy?2.45:1.75;
 const force=beat.blocked?.38:beat.heavy?1:.64;
 return {
  pressure:force*pulse(t,0,peak,peak,peak+4),
  follow:force*pulse(t,peak*.5,peak+1.6,peak+1.6,10),
  absorb:ramp(t,0,peak),receiving:beat.receiving
 };
}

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
 const duration=Math.min(7,Math.max(1,s*.94));
 for(const key in p){
  let a=from[key]??0;
  if(key==='turn'&&a)a=-((tau-a%tau)%tau);
  // The new hips and knee are already moving as the previous fist folds.
  // A repeated strike instead reloads that joint before extending again.
  const tip=key==='punch'||key==='extension'||key==='inside';
  const wrist=key==='wrist'||key==='guard'||key==='chamber';
  const release=ramp(f,0,duration*(tip?.67:wrist?1:.82));
  if((key==='aim'&&from.punch>.1)||(key==='down'&&from.extension>.1)){
   p[key]=mix(a,p[key],ramp(f,.33*duration,.92*duration));
   continue;
  }
  const enter=tip&&a>.1?ramp(f,.23*duration,.76*duration):
   ramp(f,0,duration*(Math.abs(a)<.008?.28:wrist?.8:.55));
  // Bound the weight of the outgoing pose, including for large angle changes.
  const retain=(1-release)*(1-enter*(tip?.14:.45));
  p[key]=a*retain+p[key]*enter*(Math.abs(a)<.008?1:1-retain);
 }
 return p;
}
// Hook angle, fist arc, contact direction, torso rotation.
const hands={
 straight:[.08,-1.8,.025,.13],hook:[.97,-3.9,.05,.29],palm:[.24,2.4,-.14,.12],
 back:[.47,-5.7,.1,.23],over:[.36,-7.2,.26,.26],hammer:[.6,-8.6,.39,.2]
};
// Thigh and shin direction at impact, ankle roll, knee chamber and swivel.
const feet={
 front:[-.24,-.14,-1.35,-.73,.46],snap:[-.41,-.35,-.89,-.68,.64],
 round:[-.37,-.27,-.55,-.48,1],heel:[-.27,-.2,-1.48,-.41,.84],
 thrust:[-.17,-.1,-1.34,-.6,.64],blade:[-.31,-.24,-.98,-.38,.95],
 axe:[-.62,-.51,-.82,-.9,.55]
};
function personalStrike(p,m,f,style,sequence,knee,hard,hip,shoulder){
 const s=m.s,end=s+m.a,finish=!!m.signature;
 const opening=pulse(f,0,s*.65,s+.6,end+.74*m.r);
 const through=pulse(f,s*.6,s+1,s+1,end+.53*m.r);
 const level=finish?1:hard?.83:.44;
 if(sequence>=2)p.advance=(finish?8:5)*pulse(f,0,s,s,end+m.r*.7);
 if(!knee){
  const [hook,arc,aim,rotation]=hands[style.hands];
  // An inside follow-up uses the other hand. Keep the lead glove covering
  // the cheek while the other shoulder comes through.
  if(sequence===2){
   p.inside=p.punch;p.punch=0;
   p.shoulder+=.24*opening;p.wrist-=.29*opening;
   p.dx+=1.75*hip;
  }
  p.hook=hook*level*shoulder;
  p.arc=arc*level*opening;
  p.aim=aim*level*shoulder+.085*level*through;
  p.cross+=rotation*level*opening;
  p.sink+=level*(through*(style.hands==='hammer'?3:1.2)-.82*opening);
  p.lean+=level*(.048*through-.067*p.load);
  p.guard-=.17*level*through;
  p.dx+=level*(1.55*through-.68*p.load);
 }else{
  const [thigh,shin,ankle,fold,pivot]=feet[style.feet];
  // Load over the standing foot, unfold from the knee and return heel
  // first. The axe kick passes above its target before descending.
  const axe=style.feet==='axe'&&hard;
  const coil=pulse(f,0,.49*s,.49*s,s+.5);
  const chop=axe?pulse(f,.2*s,.79*s,.79*s,s+1.6):0;
  const height=hard?0:.35,drive=p.extension;
  const lift=fold*coil;
  p.thigh=(thigh+height-(-.19-.31*p.high+.11))*drive+lift*.48-.46*chop;
  p.shin=(shin+height-(.16-.57*p.high))*drive-.62*chop;
  p.ankle=(ankle+1.05)*drive+.15*coil-.12*chop;
  p.fold=(style.feet==='round'?.48:.23)*(coil+.5*p.recoil);
  p.plant=pivot*opening;
  p.dx+=-1.6*coil+1.35*through-.88*p.recoil;
  p.sink+=1.72*coil-1.14*drive;
  p.shoulder-=.46*p.plant;p.wrist+=.33*p.plant;
  p.guard+=.45*p.plant-.32*p.recoil;
  p.lean+=.095*coil-.084*p.plant+.085*p.recoil;
 }
}
function normal(m,f,kind,link,style,sequence){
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
 if(!knee){
  p.cross=(hard?1:.36)*pulse(f,.07*m.s,m.s-.45,m.s+.4,m.s+m.a+m.r*.64);
  p.guard-=.14*p.cross;
  p.lean+=.036*p.cross-.027*p.recoil;
  p.wrist-=.28*p.recoil;
  p.dx+=.8*p.cross;
 }
 if(style&&!m.crouch)personalStrike(p,m,f,style,sequence,knee,hard,hip,shoulder);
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
 if(kind)return normal(m,f,kind,o.link,o.style,o.sequence);
 if(!m.type&&!m.air)return null;
 const p=neutral(),s=m.s,age=f-s,duration=m.dur?.[o.strong||0]??m.a??0;

 const loading=pulse(f,0,s*.53,s*.53,s),recovery=ramp(age,duration,duration+m.r);
 const power=m.fury?1.18:1;
 const airborne=m.air||m.type==='rise';
 // Ease the limbs down during descent. Keep a little extension to absorb
 // into the first planted frames, especially on a fast descending kick.
 const landing=m.type==='rise'?ramp(age,2,6):1;
 const ground=airborne&&o.vy<=0?1-.73*landing*(1-ramp(o.height??60,0,44)):1;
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
   const beat=.5+.5*Math.cos(cycle);
   p.drive=thrust*power*(volley?.64+.36*beat:1);
   p.punch=thrust*(volley?.19+.81*beat:m.effect==='blade'?1:.43);
   p.guard=thrust*(volley?-.31*Math.cos(cycle-.35):-.18);
   if(volley){
    p.cross=thrust*(.5+.5*Math.cos(cycle+.54));
    p.aim=thrust*(.145*Math.cos(cycle*.5)-.08);
    p.shoulder=thrust*.25*Math.sin(cycle);
    p.dx=thrust*.95*Math.cos(cycle+.46);
   }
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
 if(ground!==1)for(const key in p)p[key]*=ground;
 return connect(p,o.link,f,s);
}
