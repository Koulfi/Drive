import { graspPose } from './grappling.js';
import { normalKind, strikeAt } from './guard.js';
import { rushDistance } from './mobility.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,u)=>a+(b-a)*u;
const ramp=(t,a,b)=>{const u=clamp((t-a)/Math.max(.001,b-a));return u*u*(3-2*u);};
const pulse=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
const tau=2*Math.PI;
const neutral=()=>({chamber:0,extension:0,high:0,punch:0,load:0,drive:0,brace:0,recoil:0,
 shoulder:0,guard:0,wrist:0,sink:0,lean:0,dx:0,aim:0,down:0,turn:0,spin:0,run:0,steps:0,palm:0,cross:0,
 arc:0,hook:0,inside:0,plant:0,thigh:0,shin:0,ankle:0,fold:0,advance:0,orbitLift:0,slide:0,swivel:0,flex:0,groundKick:0,through:0});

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
  absorb:ramp(t,0,peak),age:t,receiving:beat.receiving
 };
}

// Physics remains on the 60 Hz simulation. Joint poses are sampled at the
// interpolated height, including when a jump becomes an aerial attack.
export function flightAt(o){
 const frame=Math.max(0,(o.frame??0)+(o.alpha??0));
 const landing=o.landing??20,z=Math.max(0,o.height??0);
 const profile=o.style?.motion;
 const jump=o.state==='jump'||(o.state==='attack'&&(o.move?.air||o.move?.type==='rise'||o.move?.hop));
 const load=o.state==='prejump'?ramp(frame,0,2):o.state==='attack'&&o.entryLoad?
  o.entryLoad*(1-ramp(frame,0,Math.min(6,o.move.s))):jump&&o.vy>=0&&o.takeoff?1-ramp(z,0,17):0;
 const mass=profile?.weight??1;
 const land=pulse(landing,0,1.8+.6*mass,1.8+.6*mass,7+3*mass);
 const jointSpeed=o.poseVy??o.vy??0;
 const speed=Math.tanh(jointSpeed*.24);
 const air=jump||landing<1?ramp(z,0,Math.min(42,(profile?.height||65)*.59)-3.5*speed):0;
 const tuck=air*(.56+.44*(1-ramp(Math.abs(jointSpeed),.1,7)));
 const direction=o.airDirection||0;
 const open=air*(1-speed*speed),sweep=air*speed;
 // A rebound reuses the loaded knees instead of stacking two crouches.
 const impulse=profile?.arms||0,settle=land*(o.landingPower??1)*(1-load);
 const reach=open*(1-.38*Math.max(0,-direction));
 return {
  air,tuck,load,land,direction,sweep,reach,
  compress:load*(4.7+2.6*mass)+settle*(5.4+3.2*mass),
  pitch:.13*load+.16*settle+air*(.092*direction+.1*speed)-impulse*.12*open,
  guard:.21*load+.22*settle-.29*air+.13*tuck+impulse*(.47*air+.39*open),
  shoulder:-impulse*(.65*air+.26*open)+.12*sweep,
  wrist:impulse*(.48*air-.22*sweep),
  heel:profile?.heel??2.8,knee:profile?.knee??-.32,
  shin:profile?.shin??2.19,trail:profile?.trail??1.14,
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

// Capture the velocity as well as the position at a cancel. The bounded
// tangent preserves the hip and shoulder follow-through without letting
// a late cancel accelerate the next strike beyond its target.
const tangentLimits={dx:1.55,sink:1.3,lean:.092,shoulder:.21,wrist:.23,guard:.17,
 slide:1.2,arc:1.65,aim:.22,thigh:.13,shin:.14,ankle:.15,fold:.11};
export function motionLink(p,previous){
 if(!p||!previous)return p;
 const velocity={};
 for(const k in tangentLimits){
  const limit=tangentLimits[k],v=2*(p[k]-previous[k]);
  velocity[k]=Math.max(-limit,Math.min(limit,v));
 }
 return {...p,velocity};
}

// A cancel is a transfer of the joint targets, never a crossfade of images.
// Release the old limb over the wind-up, with time to fold before a repeat.
function connect(p,from,f,s,repeatKick=false){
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
  // Two kicks can share the loaded hip. Fold the shin but don't lower
  // the knee to a standing pose between the two strikes.
  if(key==='chamber'&&a>.1&&repeatKick){
   p[key]=mix(a,p[key],ramp(f,.18*duration,duration));
   continue;
  }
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
 // Retract on a lower arc than the strike. Pass the weight through the
 // support leg before the next arm or knee reaches full extension.
 if(f>0&&f<duration){
  const returnArm=(from.punch+from.inside)*pulse(f,0,.32*duration,.32*duration,.88*duration);
  const foldLeg=from.extension*pulse(f,0,.43*duration,.43*duration,duration);
  const transfer=pulse(f,0,.53*duration,.53*duration,duration);
  p.arc+=2.8*returnArm;p.hook+=.22*returnArm;
  p.slide-=.84*returnArm;p.guard-=.12*returnArm;
  p.fold+=.18*foldLeg;p.ankle+=.11*foldLeg;
  p.sink+=.77*returnArm+1.12*foldLeg;
  p.lean+=.036*foldLeg-.028*returnArm;
  p.dx+=transfer*(.86*from.drive-.72*from.swivel);
  if(from.velocity){
   // Cubic Hermite tangent, zero velocity and displacement at contact.
   const carry=f*(1-f/duration)**2;
   for(const k in from.velocity)p[k]+=carry*from.velocity[k];
  }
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
  p.slide=(.84+1.48*level)*shoulder-.82*p.load-.67*p.recoil;
  if(sequence===2)p.slide=-.84*shoulder;
  p.hook=hook*level*shoulder;
  p.arc=arc*level*opening;
  p.aim=(aim-.096)*level*shoulder+.062*level*through+.095*p.recoil;
  p.cross+=rotation*level*opening;
  p.sink+=level*(through*(style.hands==='hammer'?3:1.2)-.82*opening);
  p.lean+=level*(.048*through-.067*p.load);
  p.guard-=.17*level*through+.085*hip;
  p.dx+=level*(1.55*through-.68*p.load);
 }else{
  const [thigh,shin,ankle,fold,pivot]=feet[style.feet];
  // Load over the standing foot, unfold from the knee and return heel
  // first. The axe kick passes above its target before descending.
  const axe=style.feet==='axe'&&hard;
  const coil=pulse(f,0,.5*s,.5*s,s+.5);
  const pivotIn=pulse(f,0,.67*s,end+.2*m.r,end+.82*m.r);
  const recover=pulse(f,end+.18*m.r,end+.38*m.r,end+.42*m.r,end+.89*m.r);
  p.groundKick=opening;
  p.through=pulse(f,s*.7,s+1.6,s+2.4,end+m.r*.33);
  const chop=axe?pulse(f,.2*s,.79*s,.79*s,s+1.6):0;
  // Straight high kicks aim at the upper guard. Keep the low version
  // level with the ribs and the descending axe kick above the guard.
  const height=hard?Math.min(0,-.48-thigh):.35,drive=p.extension;
  const returnBeat=pulse(f,end-1,end+m.r*.32,end+m.r*.43,end+m.r*.86);
  const rotate=pulse(f,.05*s,.8*s,end-.5,end+m.r*.79);
  // Thigh drives first. A heel kick retracts heel first while a round
  // kick follows through, the toes travelling on a slightly wider arc.
  const whip=style.feet==='round'||style.feet==='blade';
  p.flex=(-fold*.28*coil+.085*returnBeat)*p.chamber;
  p.swivel=pivot*rotate;
  p.thigh=(thigh+height+.08+.31*p.high)*drive-.36*chop+.14*recover;
  if(whip)p.thigh+=.13*p.through-.1*coil;
  p.shin=(shin+height-.16+.57*p.high)*drive-.44*chop;
  if(whip)p.shin+=.16*p.through;
  p.ankle=(ankle+1.05)*drive+.14*coil-.08*chop+.19*returnBeat;
  p.fold=(whip?.64:.44)*(coil+.73*returnBeat);
  p.plant=pivot*opening;
  p.dx+=-3.35*coil+(whip?2.14:1.28)*through-2.38*returnBeat-1.14*pivotIn;
  p.sink+=1.55*coil-.64*drive+1.17*returnBeat+1.6*recover;
  // Counterbalance the swivel with the outside arm, then cover the face
  // again before the heel lands. A roundhouse opens farther than a snap.
  p.shoulder+=(whip?1.13:.71)*through-.38*coil+.16*recover;
  p.wrist+=(whip?.71:.25)*through-.37*returnBeat;
  p.guard-=.48*through+.22*returnBeat;
  p.shoulder-=.56*p.swivel;p.wrist+=.32*p.plant;
  p.guard+=.55*p.plant-.38*returnBeat;
  p.lean+=.055*coil-.11*p.swivel+.049*returnBeat-(hard?.19:.115)*through;
  p.dx-=1.55*through;
  p.guard-=.29*drive;
  p.shoulder+=(whip?.43:.18)*p.through;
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
  p.slide=hip*1.6-.81*p.load-1.08*p.recoil;
  p.cross=(hard?1:.36)*pulse(f,.07*m.s,m.s-.45,m.s+.4,m.s+m.a+m.r*.64);
  p.guard-=.14*p.cross;
  p.lean+=.036*p.cross-.027*p.recoil;
  p.wrist-=.28*p.recoil;
  p.dx+=.8*p.cross;
 }
 if(style&&!m.crouch)personalStrike(p,m,f,style,sequence,knee,hard,hip,shoulder);
 if(m.crouch){
  if(knee){
   p.groundKick=hip;p.through=shoulder;
   p.down=.61*hip;p.sink=(hard?4:2)*hip;p.high=0;
   p.swivel=hip*(hard?.79:.46);p.thigh=.54*p.extension;p.shin=-.15*p.extension;
   p.fold=.25*p.load;p.guard-=.31*hip;p.shoulder+=.42*hip;
   p.flex=-.28*p.load+.19*p.recoil;p.ankle=.22*p.extension;
   p.lean+=.095*hip;p.dx+=2.1*hip;
  }else if(hard){
   p.sink=-9*hip;p.lean-=.14*shoulder;
   p.aim=-1.05*shoulder;
  }else p.aim=.22*shoulder;
 }
 if(m.reply){
  const shift=pulse(f,0,m.s,m.s+1,m.s+m.a+m.r);
  p.advance=m.step*shift;
  p.dx-=1.4*p.load;p.lean-=.14*p.load;
  p.guard-=.29*p.load;p.wrist-=.29*p.load;
  if(knee){p.thigh+=m.angle*hip;p.shin+=m.angle*shoulder;}
  else{p.aim+=m.angle*shoulder;p.cross+=.26*hip;}
 }
 return connect(p,link,f,m.s,knee);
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
function specialMotion(p,o,f,duration,load){
 const profile=o.style?.motion,m=o.move;
 if(!profile||!m.type)return;
 const {gesture,weight,arc,twist,upper,sweep}=profile;
 const age=f-m.s,last=((m.shots||1)-1)*(m.interval||0);
 const active=m.type==='proj'?last+1:m.type==='rise'?4:m.gone||duration||3;
 const hold=pulse(f,0,m.s*.82,m.s+active,m.s+active+Math.max(4,m.r*.79));
 const follow=pulse(age,-m.s*.39,1,1,Math.min(16,m.r+active));
 const force=m.fury?1.18:1;
 p.dx+=weight*(1.15*follow-1.6*load);
 p.sink+=weight*(1.82*load+.92*follow);
 p.lean+=twist*(.24*follow-.17*load);
 p.shoulder+=twist*(.62*load-.41*follow);
 p.guard+=.42*twist*hold-.19*weight*follow;
 p.wrist-=.41*twist*load;
 p.arc=arc*hold;
 if(m.type==='proj'){
  const fire=p.palm,prep=pulse(f,0,m.s*.65,m.s*.65,m.s+3);
  const alternate=m.fury&&m.shots>1?(.5-.5*Math.cos(Math.PI*Math.max(0,age)/(m.interval||8))):0;
  const gestureNow=m.ground&&m.effect==='earth'?'ground':m.effect==='shield'?'push':gesture;
  p.cross+=fire*(.48+twist*.6);p.aim+=.28*upper*hold;
  p.plant+=fire*(m.air?0:.46*weight);
  if(gestureNow==='boot'){
   p.chamber=pulse(f,.1*m.s,.76*m.s,m.s+last+3,m.s+m.r);
   p.extension=fire;p.punch=0;p.brace=.9*fire;
   p.thigh=-.14*fire;p.shin=-.24*fire;p.lean-=.21*fire;
   p.guard+=.39*fire;p.shoulder-=.46*prep;
  }else if(gestureNow==='lob'){
   p.shoulder-=1.1*prep;p.wrist-=.72*prep;
   p.punch+=.57*load*(1-fire);p.aim-=.99*prep;
   p.lean-=.11*prep;p.inside=.38*prep;
  }else if(gestureNow==='bow'){
   p.guard-=.59*hold;p.inside=.53*prep;
   p.shoulder-=.43*prep;p.punch+=.53*prep*(1-fire);p.lean-=.12*fire;
  }else if(gestureNow==='circle'||gestureNow==='arc'){
   p.shoulder-=.72*prep;p.wrist+=.78*prep;
   p.aim+=.61*prep*Math.sign(arc);p.guard-=.73*prep;
   p.punch+=.36*load*(1-fire);p.inside=(gestureNow==='arc'?.62:.35)*fire;
   p.sink-=3.7*prep;
  }else if(gestureNow==='ground'||gestureNow==='scoop'){
   p.sink+=(gestureNow==='ground'?6.1:3.3)*fire;
   p.aim+=gestureNow==='ground'?.48*fire:.66*prep-.16*fire;
   p.lean+=.17*fire;p.guard+=.23*prep;p.inside=.41*fire;
  }else if(gestureNow==='shout'){
   p.punch*=.44;p.lean+=.13*fire;p.dx+=1.46*fire;
   p.guard-=.68*hold;p.wrist+=.31*fire;p.shoulder-=.39*prep;
  }else if(gestureNow==='flick'){
   p.hook=.74*prep;p.shoulder+=.44*prep;p.wrist-=.79*prep;
   p.guard+=.33*fire;p.aim-=.21*fire;
  }else if(gestureNow==='beam'||gestureNow==='push'){
   p.inside=fire*(gestureNow==='beam'?.87:.65);
   p.lean+=.074*fire;p.sink+=1.44*fire;
   p.guard+=.45*load;p.shoulder-=.47*load;
  }
  if(alternate&&gestureNow!=='boot'){
   p.inside=mix(p.inside,fire,alternate);
   p.punch*=1-.88*alternate;p.lean-=.07*alternate*fire;
  }
 }else if(m.spin){
  p.orbitLift=sweep*p.spin;
  p.lean-=.19*sweep*p.spin*Math.cos(p.turn);
  p.guard+=p.spin*(.74*sweep+.29*Math.sin(p.turn)*weight);
  p.sink+=p.spin*2.7*twist*Math.cos(2*p.turn);
 }else if(m.type==='rush'){
  p.steps=Math.abs(rushDistance(profile,m,age,duration));
  const cycle=Math.PI*Math.max(0,age)/(m.every||7);
  if(m.alt||m.fury){
   // Switch hands on successive contacts, including Shen's palm flurry.
   const other=(1-Math.cos(cycle))*.5;
   if(p.punch){
    p.inside=p.punch*other;p.punch*=1-other;
    p.cross+=.44*hold*other;
   }else p.fold+=hold*.38*other;
  }
  if(m.pose?.[1]==='slide'){
   p.down+=sweep*.19*hold;p.lean+=twist*.3*hold;p.guard+=sweep*hold;
  }else if(m.pose?.[1]==='knee'||m.pose?.[1]==='lk'){
   p.thigh-=.33*weight*hold;p.fold+=.42*hold;p.lean-=.21*twist*hold;
  }else if(m.pose?.[1]==='fly'){
   p.punch=Math.max(p.punch,.86*hold);p.aim-=.34*hold;
   p.guard+=.73*hold;p.sink-=4*hold;
  }else if(gesture==='boot'||m.signature==='skate'||m.signature==='grind'){
   p.lean+=.15*hold;p.sink+=7.5*hold;p.guard+=.58*hold;p.run*=.38;
  }else{
   p.aim+=.62*upper*hold;p.hook+=.67*weight*hold;
   p.shoulder+=.53*sweep*hold;p.lean+=.18*twist*hold;
   if(gesture==='elbow'){p.hook+=.59*hold;p.punch=Math.max(p.punch,.7*hold);}
   if(gesture==='beam'){p.sink-=4*hold;p.guard+=.39*hold;}
  }
 }else if(m.type==='rise'){
  const lift=Math.max(p.chamber,p.punch);
  p.aim+=upper*lift;p.lean+=upper*.38*lift;
  p.guard+=profile.arms*lift*.83;
  if(p.chamber){p.thigh-=.41*lift;p.shin+=sweep*lift;p.ankle+=.35*lift;}
  else{p.hook+=(.42+.4*twist)*lift;p.cross+=.59*lift;}
 }else if(m.type==='dive'){
  p.down+=sweep*.41*p.extension;p.lean+=twist*.39*p.brace;
  p.thigh+=.31*p.chamber;p.guard+=profile.arms*.74*p.chamber;
 }else{
  p.guard+=.71*profile.arms*hold;p.lean-=.33*sweep*hold;
  p.sink+=3*weight*hold;p.wrist+=.62*sweep*hold;
  p.inside=(m.type==='grab'?.64*p.punch:.42*hold)*force;
 }
}
export function techniqueAt(o){
 const m=o.move,f=Math.max(0,(o.frame??0)+(o.alpha??0));
 if(o.state!=='attack'||!m||o.phase===2)return residual(o.tail,o.tailAge);
 if(m.throw)return connect(graspPose(neutral(),o,f),o.link,f,m.s);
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
 const ground=airborne?1-.73*landing*ramp(-(o.vy||0),0,2.5)*(1-ramp(o.height??60,0,44)):1;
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
  if(m.limb==='ff'){
   p.chamber=ramp(f,.09*s,.79*s)*(1-ramp(age,9,23));
   p.extension=peak;p.high=peak;p.down=-.55;
   p.fold=.44*loading+.27*pulse(age,7,14,16,22);
   p.flex=.12*loading;p.ankle+=.21*loading;
  }
  else{p.punch=peak;p.aim=-1.24;p.shoulder=.45*loading;}
 }else if(m.type==='dive'||m.air){
  const dive=m.type==='dive',kick=m.limb==='ff'||m.limb==='fb';
  const drive=ramp(f,0,s)*(dive?1:1-ramp(age,6,16));
  if(kick){
   p.chamber=ramp(f,0,s*.6)*(dive?1:1-ramp(age,8,18));
   // The knee takes the lead in flight. A dive stays extended until landing.
   p.extension=ramp(f,s*.37,s)*(dive?1:1-ramp(age,4,14));
   p.fold=.38*loading+(dive?0:.24*pulse(age,4,10,10,17));
   p.flex=.11*loading;p.ankle+=.19*loading;p.shoulder+=.4*drive;
   p.down=dive?.78:.38;p.brace=.78*drive;p.guard=.28*drive;
  }else{p.punch=drive;p.aim=.66;p.drive=.56*drive;}
  p.lean=(dive?.19:.09)*drive;
 }else if(m.type==='buff'||m.type==='tele'){
  const hold=ramp(f,0,s)*(1-ramp(age,m.gone||Math.min(7,m.r*.36),(m.gone||0)+m.r));
  p.sink=(m.heal?-2:6)*hold;p.lean=hold*(m.heal?-.075:.11);
  p.shoulder=-.35*hold;p.wrist=-.54*hold;p.guard=-.38*hold;
 }else return null;
 specialMotion(p,o,f,duration,loading);
 if(ground!==1)for(const key in p)p[key]*=ground;
 return connect(p,o.link,f,s);
}
