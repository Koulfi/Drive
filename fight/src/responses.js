// Angles in radians, distances in the 92-unit reference pose. A reaction
// describes the elasticity of the guard, which knee folds on landing, the
// recovery and a final salute (upper arm, forearm, near glove, chest, stance).
const profiles={};
function act(id,title,hit,fall,rise,finish){
 const [give,dip,parry,swing]=hit;
 const [bank,fold,trail,delay]=fall;
 const [method,drive,lead]=rise;
 const [upper,fore,near,pitch,spread,gesture]=finish;
 profiles[id]={title,give,dip,parry,swing,bank,fold,trail,delay,method,drive,lead,
  upper,fore,near,pitch,spread,gesture};
}
act('akio','Salut du dojo',[.29,5,.36,.25],[-1.44,.14,.59,.22],['kneel',1,1],[.93,-1.43,-.35,.23,-2,'bow']);
act('shen','Lotus immobile',[.18,7,.54,-.22],[-1.38,.54,.11,.07],['lotus',.9,-1],[.42,-1.63,-.58,-.06,-4,'balance']);
act('jules','Rappel du public',[.37,4,.2,.56],[-1.47,.38,.21,.11],['rock',1.14,1],[-.44,-1.12,-.29,-.15,3,'wave']);
act('deon','Dernier panier',[.33,6,.47,.52],[-1.5,.1,.76,.17],['spring',1.28,-1],[-1.24,-1.28,.63,-.14,2,'shoot']);
act('kage','Serment de l’ombre',[.21,8,.35,-.3],[-1.33,.68,.29,-.12],['spring',1.5,1],[.54,-1.32,-.76,.18,4,'kneel']);
act('aran','Poing du champion',[.23,4,.64,.31],[-1.46,.18,.51,.19],['kneel',1.19,-1],[-1.08,-1.77,-.32,-.12,3,'pump']);
act('victor','La révérence',[.31,7,.23,.47],[-1.42,.65,.13,.27],['brace',.87,1],[1.14,.08,-.24,.32,-3,'bow']);
act('nova','Vers les étoiles',[.25,4,.5,.38],[-1.4,.22,.69,.14],['spring',1.1,1],[-1.01,-.86,1.35,-.19,4,'reach']);
act('orion','Salut orbital',[.32,3,.43,.27],[-1.46,.24,.31,.38],['rock',.74,-1],[.24,-1.95,.68,-.08,-2,'salute']);
act('elise','Arabesque',[.4,6,.28,.62],[-1.49,.08,.56,-.1],['lotus',1.23,1],[-.58,-1.55,1.45,-.08,-5,'balance']);
act('ace','Balle de match',[.27,8,.52,.33],[-1.4,.48,.23,.12],['kneel',1.27,1],[.16,-1.41,-.49,.07,2,'pump']);
act('iris','Eurêka',[.38,4,.31,-.23],[-1.43,.44,.17,.31],['brace',.78,-1],[-.84,-1.63,-.18,.09,-1,'inspect']);
act('volt','Expérience réussie',[.46,7,.17,.77],[-1.47,.69,.35,.17],['rock',1.22,1],[-.28,-1.32,-.92,-.23,3,'laugh']);
act('pip','Dernier numéro',[.43,9,.14,.94],[-1.51,.29,.71,-.16],['spring',1.4,-1],[.15,-.41,1.54,.18,6,'wave']);
act('razor','Rappel électrique',[.3,4,.32,.6],[-1.48,.21,.66,.05],['brace',1.13,-1],[-.91,-1.66,.51,-.17,5,'rock']);
act('zeta','Signal cosmique',[.39,3,.24,-.58],[-1.36,.71,.24,.03],['lotus',1.15,-1],[-.4,-.14,-.84,-.16,-2,'hover']);
act('kick','Retour sur la planche',[.35,8,.39,.45],[-1.45,.42,.67,-.08],['spring',1.45,1],[.07,-.36,1.19,.25,6,'ride']);
act('riley','Équilibre parfait',[.31,6,.46,-.42],[-1.48,.12,.65,-.03],['rock',1.3,-1],[-.52,.23,1.54,.14,4,'balance']);
act('maya','Fin de journée',[.26,6,.56,.14],[-1.4,.53,.2,.29],['kneel',.86,1],[1.28,-.48,-.51,-.06,-4,'check']);
act('lyra','Dernier huit temps',[.38,5,.31,.7],[-1.46,.19,.74,.1],['rock',1.35,1],[-.47,-1.43,.75,-.1,3,'groove']);
act('nyx','Encore un riff',[.34,4,.28,.68],[-1.49,.61,.09,.04],['spring',1.31,-1],[-1.19,-1.23,.25,-.2,5,'rock']);
act('scarlet','Salut au balcon',[.36,5,.22,.54],[-1.5,.13,.41,.25],['lotus',.96,1],[.11,-1.09,-.36,.13,-3,'wave']);
act('diya','Soleil levant',[.24,7,.51,.23],[-1.42,.58,.29,.08],['lotus',1.06,-1],[-1.35,-1.52,-.65,-.03,-4,'reach']);
act('amina','Serment de la lionne',[.2,4,.67,.39],[-1.39,.32,.48,.13],['kneel',1.16,-1],[-.34,-.99,-.48,-.09,5,'salute']);
act('pixel','Niveau supérieur',[.33,7,.43,.59],[-1.47,.66,.28,-.15],['spring',1.47,1],[-.78,-1.49,-.13,-.04,1,'pump']);
act('ada','Démonstration terminée',[.29,5,.63,-.18],[-1.44,.41,.17,.33],['brace',.83,1],[.72,-1.07,-.68,.04,-3,'inspect']);
act('verse','Micro au public',[.37,6,.37,.57],[-1.45,.25,.58,.02],['rock',1.17,-1],[.04,-.3,-.6,-.13,4,'groove']);
act('skye','Grand final',[.41,7,.32,.65],[-1.51,.08,.69,-.13],['spring',1.55,1],[-.85,-1.01,-.83,-.06,5,'shoot']);
act('morrigan','Adieu nocturne',[.28,5,.48,-.49],[-1.49,.39,.09,.36],['lotus',.84,-1],[.17,-.76,.34,.15,-3,'bow']);
act('nora','Pouls régulier',[.23,6,.59,.16],[-1.43,.49,.3,.2],['kneel',.92,-1],[.97,-.72,-.16,.06,-1,'check']);
act('chiron','Cabré triomphal',[.19,3,.45,.32],[-.33,.6,.72,.24],['rear',.91,1],[-.48,-.84,-.42,-.19,1,'rear']);
act('bront','Défi du colosse',[.17,4,.69,.51],[-1.33,.33,.13,.43],['brace',.7,1],[-.08,-1.27,-.38,-.16,7,'roar']);
export const responseFor=id=>profiles[id]||profiles.akio;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const ramp=(t,a,b)=>ease((t-a)/(b-a));
const pulse=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
const mix=(a,b,t)=>a+(b-a)*t;
const rad=Math.PI;
export function recoilAt(r,o){
 const blocked=o.state==='blockstun',low=o.hitPose==='hitLo'||o.hitPose==='hitC';
 const f=Math.max(0,(o.frame??0)+(o.alpha??0)),impact=o.impact?.receiving?o.impact:null;
 const age=impact?.age??f+10,strong=o.hardHit!==false;
 const amplitude=(blocked?.7:strong?1:.73)*(o.state==='airhit'?1:ease((o.stun??8)/6));
 const kick=amplitude*(impact?.absorb??1);
 const give=kick*(1+.2*Math.sin(Math.min(1,age/6)*rad)-.22*ramp(f,1,7));
 const follow=amplitude*ramp(age,.5,3.8)*(1-ramp(f,0,9));
 const sign=o.impactDir||1;
 return {
  dx:-sign*((blocked?1.7:3.1)+r.give*3)*give-r.swing*follow,
  sink:(blocked?2.3:low?r.dip+1:r.dip*.37)*give+1.4*follow,
  lean:sign*(blocked?-.085:low?.13+r.give*.52:-r.give)*give+.067*r.swing*follow,
  near:(blocked?-r.parry*1.35:low?-.19:r.swing)*give+.16*follow,
  shoulder:(blocked?.15:low?.27:.29+r.swing*.56)*give+.26*r.swing*follow,
  wrist:(blocked?-.25-r.parry*.44:low?.25:-.35)*give-r.give*follow,
  twistStep:-.11*r.parry*give,plant:(low?.28:.65)*follow
 };
}

// One continuous path from launch through the first landing and rebound.
// The pelvis meets the floor at the tick predicted by the actual gravity.
// Keep the two planted feet independent during the return to guard.
// The hand across the chest settles after the shoulder. The knee on
// the far side opens later than the near one, as the hip rolls out.
const resting={
 kneel:[.64,.995,1.98,1.23,.99],
 rock:[.84,.99,1.74,1.52,1.31],
 spring:[.51,.984,1.78,1.14,1.08],
 brace:[.74,.996,1.89,1.42,1.22],
 lotus:[.45,.968,1.42,-1.64,.91],
 rear:[.89,.63,1.63,1.53,.62]
};
export function fallAt(r,o){
 const {method,drive,lead}=r;
 const f=Math.max(0,(o.frame??0)+(o.alpha??0));
 const up=o.state==='getup',air=o.state==='airhit';
 const t=up?clamp(f/20):0;
 const elapsed=clamp(f/Math.max(1,o.flightTicks||26));
 const arc=air?mix(o.fallEntry||0,1,elapsed):1;
 const time=arc+r.delay*arc*(arc-1);
 const rotate=ramp(time,0,.92),settle=ramp(time,.24,1);
 const ground=o.state==='down'||o.state==='ko';
 const rest=air?ramp(time,.68,1)*.67:ground?.67+.33*ramp(f,0,7):1;
 const curl=Math.sin(rad*arc),bounce=air&&o.bounced&&elapsed===1?clamp((o.height||0)/4.3):0;
 const thump=ground?pulse(f,0,1.8,1.8,7.8):0;
 const rock=method==='rock'||method==='spring',swift=method==='spring';
 const liftAt=swift?.2:method==='brace'?.42:.31;
 const sit=ramp(t,.02,.57/Math.sqrt(drive));
 const push=ramp(t,liftAt,.96),plant=ramp(t,.08,.66);
 const gather=pulse(t,.02,.36,.42,.82);
 const lift=pulse(t,.34,.67,.67,.97);
 const press=pulse(t,.57,.79,.79,1);
 const fling=swift?pulse(t,0,.27,.31,.66):0;
 const arch=swift?lift*6*drive:0;
 const heave=method==='brace'?4.4:method==='kneel'?3.4:1.75;
 const ko=o.state==='ko';
 const bedTime=up?21:ground?f:0;
 const relax=ramp(bedTime,0,ko?16:12)*(1-plant);
 // Shoulder, heel and wrist arrive in sequence. Unwind in reverse when
 // rolling up, with the forearm reaching for a brace before the hip rises.
 const lying=(air?.7*ramp(time,.64,1):.7+.3*ramp(bedTime,0,5))*(1-ramp(t,0,.4));
 const armDrop=ramp(bedTime,1,ko?17:11)*(1-ramp(t,.025,.36));
 const heelDrop=ramp(bedTime,1,ko?16:12)*(1-ramp(t,.06,.47));
 const breath=(1-Math.cos(bedTime*(ko?.084:.17)))*relax;
 const [knee,heel,upper,fore,near]=resting[method]||resting.brace;
 const open=ko?.17*relax:0;
 const recoil=pulse(bedTime,0,3.8,3.8,12);
 const breathing=.24*breath;
 const weight=method==='rear'?.055:(-1.54-r.bank)*.59;
 const roll=(weight+r.swing*.034-(ko?.053:0))*relax+.014*breath;
 return {
  weight:rotate*(1-ramp(t,.68,1)),pelvis:settle*(1-push),rest:rest*(1-plant),
  lean:roll+(r.bank-(method==='rear'?0:.07*rest))*rotate*(1-sit)+(rock?.45:method==='lotus'?.29:.56)*gather+
   .21*lift-.15*press+.053*thump+.18*curl*r.swing-.075*bounce,
  sink:heave*lift-arch+.71*thump+breathing-3*curl,
  dx:lead*(1.55*relax+1.3*recoil)+lead*(gather*(rock?5:3)+2*lift)-curl*(4+r.swing*3)-bounce*1.4,
  shoulder:rotate*(1-plant)*(1.18+r.parry*.5)+curl*(.43+r.swing)-gather*.42,
  wrist:rotate*(1-plant)*(.7+r.swing*.56)+curl*.55+gather*.37,
  near:mix(rotate*(1-plant)*(.73+.52*r.swing+rest*.77)+curl*r.swing-gather*.31,
   near+r.swing*.55+.064*breath+.23*recoil,armDrop),
  lying,armDrop,handRest:near+.12*r.swing+.035*breath+.16,
  upper:mix(1.52+.16*r.fold,upper+.08*r.trail,relax),
  fore:mix(method==='lotus'?-1.27:1.26-.16*r.trail,fore+.09*r.swing+.04*breath,armDrop)-.14*recoil,
  heel:mix(.956-.12*r.trail,Math.min(.997,heel-.024*r.trail+.045*open),heelDrop),
  knee:mix(.71-.31*r.fold,Math.min(.895,knee-.13*r.fold+open),relax),
  release:heelDrop,heelKick:recoil,roll,
  tuck:gather,fling,press:lift*drive,plant,thump,bounce,curl,
  foot:rotate*(1-ramp(t,.28,.93)),fold:r.fold,trail:r.trail,lead,
  method
 };
}

// Salutes have a preparation, a timed accent, then relaxed, living holds.
export function victoryAt(r,frame){
 const f=Math.max(frame,0),{gesture,drive}=r;
 const t=f*(.78+.22*drive),start=ramp(t,0,15),lift=ramp(t,6,31);
 const load=pulse(t,0,7,9,21),beat=pulse(t,17,28,30,44);
 const settle=pulse(t,27,42,42,61);
 const breath=Math.sin((t-34)*.078)*ramp(t,30,52);
 let {upper,fore,near,pitch,spread}=r;
 let dx=0,sink=0,knee=0,heel=0;
 const wave=Math.sin((t-23)*.22),loop=Math.sin((t-20)*.15);
 switch(gesture){
  case 'bow':{
   const bow=pulse(t,12,39,55,89);pitch+=.43*bow;dx+=3*bow;
   upper+=.24*bow;fore+=.45*bow;near+=.38*bow;break;
  }
  case 'balance':knee=lift*(.76+.08*breath);pitch-=.06*loop;heel=1.5;break;
  case 'salute':fore-=.48*pulse(t,18,32,55,83);upper-=.18*beat;break;
  case 'shoot':upper-=.23*beat;fore+=.56*settle;heel=3*beat;sink=-3*beat;break;
  case 'pump':{
   const pump=beat+.7*pulse(t,49,60,61,79);upper-=.44*pump;fore-=.29*pump;
   dx=2.7*pump;sink=-2.3*pump;near-=.19*pump;break;
  }
  case 'wave':fore+=.55*wave;upper+=.13*loop;pitch+=.08*loop;break;
  case 'inspect':upper+=.36*loop;fore-=.38*loop;pitch+=.08*loop;break;
  case 'kneel':sink=14*lift;pitch+=.19*beat;near+=.3*lift;break;
  case 'rock':pitch+=.1*wave;upper+=.12*loop;near+=.52*wave;break;
  case 'groove':dx=3*loop;near-=.42*wave;upper+=.36*wave;sink=2.4*(1-loop);break;
  case 'ride':dx=4*loop;pitch+=.16*loop;sink=7+2*wave;break;
  case 'hover':upper+=.29*loop;fore+=.23*loop;near+=.56*loop;break;
  case 'check':fore-=.59*settle;pitch+=.18*settle;near+=.25*settle;break;
  case 'laugh':pitch+=.09*Math.sin(t*.49);near-=.3*wave;sink=1.6*wave;break;
  case 'rear':knee=lift*(.6+.12*loop);pitch-=.14*beat;sink=-4*lift;break;
  case 'roar':pitch+=.34*beat-.1*settle;upper-=.56*settle;near+=.6*beat;spread+=1.2*beat;break;
  case 'reach':upper-=.17*beat;fore-=.24*beat;near+=.32*lift;break;
 }
 return {weight:lift,upper:upper+.034*breath,fore:fore-.048*breath,near:near*lift,
  lean:pitch*lift+.085*load+.018*breath,dx:dx*lift-1.6*load,
  sink:3*load+sink*start-.48*breath,spread:spread*start,knee,heel:heel*lift};
}
