import {NORMALS} from './data.js';

// Each throw has two finishes. Times are simulation ticks, speeds and
// distances are in world units. The same score drives both skeletons.
const book={};
function pair(id,front,back,reply,action,ticks,height,travel,speed,lift,key,start,step,angle){
 const base=NORMALS[key],kick=key.endsWith('c')||key==='d';
 const counter={...base,reply:true,name:reply,s:start,a:4,r:12,step,angle,
  dmg:6+start*.75,hs:18,bs:10,push:2.55,chain:0,cancel:1,hitstop:6,
  box:[3,base.box[1],kick?49:46,base.box[3]]};
 book[id]={front,back,action,ticks,height,travel,speed,lift,counter};
}
//                 Projection avant       Renversement            Riposte
pair('akio','Bascule du tigre','Revers du dojo','Poing foudroyant','hip',14,22,7,3.3,3.6,'b',4,10,-.09);
pair('shen','Paume du courant','Retour du lotus','Aiguille du sud','draw',15,15,4,3.7,3.1,'a',3,8,-.16);
pair('jules','Roulé de scène','Rappel en coulisse','Crochet de minuit','wheel',13,26,6,3,4,'b',4,9,.1);
pair('deon','Écran de force','Pivot de raquette','Premier pas','lift',16,33,10,2.4,4.6,'cb',5,14,-.27);
pair('kage','Fauchage furtif','Ombre inversée','Talon fantôme','sweep',12,9,7,4.1,2.35,'cc',3,11,.17);
pair('aran','Prise du canyon','Virage à sec','Direct brûlant','drive',14,13,13,4.2,2.8,'a',3,13,.12);
pair('victor','Étau du titan','Pont du colosse','Marteau du nord','lift',17,39,7,2.2,5.1,'b',5,9,.27);
pair('nova','Vague stellaire','Orbite inverse','Éclat polaire','wheel',16,32,5,2.9,4.5,'d',5,12,-.16);
pair('orion','Mise en orbite','Retour sur Terre','Propulsion','lift',17,37,4,2.6,5.4,'cb',5,10,-.36);
pair('elise','Porté croisé','Grand renversé','Pointe tendue','wheel',15,30,8,2.8,4.1,'d',4,13,-.23);
pair('ace','Prise à la volée','Revers croisé','Retour de service','draw',13,17,9,3.8,3.2,'a',3,12,.07);
pair('iris','Effet de levier','Force opposée','Réaction éclair','hip',14,20,5,3.25,4.2,'c',4,11,-.14);
pair('volt','Haute tension','Polarité inverse','Contact instable','drive',15,18,11,3.9,3.4,'cb',4,12,-.19);
pair('pip','Tour de piste','Salto surprise','Coup de théâtre','wheel',16,34,10,3.2,4.6,'c',4,14,.18);
pair('razor','Charge de fosse','Reflux du pogo','Retour ampli','drive',13,12,15,4.4,2.9,'b',4,13,.22);
pair('zeta','Champ gravitant','Faille spatiale','Impulsion alien','lift',15,35,3,2.1,5.6,'d',5,11,-.26);
pair('kick','Rail de côté','Transfert arrière','Talon sur rail','sweep',12,11,10,4.05,2.65,'c',3,14,.04);
pair('riley','Glisse dérobée','Demi-tour aérien','Pied de travers','sweep',13,13,12,3.8,2.7,'cc',4,13,.23);
pair('maya','Classement direct','Retour expéditeur','Dossier urgent','draw',14,14,7,3.75,3.5,'a',3,9,.05);
pair('lyra','Tour sur la main','Vrille arrière','Contretemps','wheel',14,28,9,3.1,4.2,'d',4,14,-.1);
pair('nyx','Fosse sauvage','Larsen arrière','Dissonance','drive',12,14,14,4.1,3.05,'b',4,12,.18);
pair('scarlet','Cascade doublée','Champ inverse','Dernière réplique','hip',15,24,7,3.35,3.9,'b',4,11,-.13);
pair('diya','Spirale de soie','Roue du paon','Pas du cobra','draw',15,21,5,3.4,3.75,'c',3,10,-.11);
pair('amina','Prise de la reine','Arc des ancêtres','Garde royale','hip',16,29,10,3.6,4.3,'cb',5,13,-.24);
pair('pixel','Décalage éclair','Inversion des axes','Réponse rapide','sweep',12,10,6,3.85,2.85,'a',3,10,-.06);
pair('ada','Prise en triangle','Vecteur opposé','Angle mort','draw',14,16,6,3.65,3.45,'cc',4,12,.13);
pair('verse','Basse lourde','Revers du flow','Syncope','drive',14,17,12,4,3.15,'b',4,14,.03);
pair('skye','Porté de pointe','Voltige arrière','Battement haut','lift',16,36,9,2.75,4.7,'d',5,14,-.19);
pair('morrigan','Étreinte de brume','Valse des ombres','Morsure nocturne','wheel',17,31,4,2.85,4.35,'c',4,9,-.08);
pair('nora','Prise de secours','Position latérale','Réflexe vital','hip',13,19,6,3.45,3.65,'a',3,11,.14);
pair('chiron','Croc de sabot','Ruade retournée','Sabot de garde','sweep',15,15,14,4.3,3.16,'c',4,13,.11);
pair('bront','Poigne du géant','Arche du cyclope','Poing du roc','lift',18,42,8,2.45,5.3,'b',5,12,.3);

export const grappleFor=id=>book[id]||book.akio;
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const ramp=(t,a,b)=>ease((t-a)/(b-a));
const mix=(a,b,t)=>a+(b-a)*t;
export function holdPlan(profile,m){
 const back=!!m.reverse,special=!!m.type;
 const {action,ticks,height,travel,speed,lift}=profile;
 const wheel=action==='wheel',low=action==='sweep',high=action==='lift';
 return {action,back,low,wheel,high,duration:ticks+(back?2:special?4:0),
  peak:height+(special?13:0),travel,launch:[speed*(back?.87:special?.78:1),
   lift+(special?1.95:back?.55:0)],name:special?m.name:back?profile.back:profile.front};
}

// Positive gap is in front of the thrower. A reversal changes sides while
// the defender is weightless, never by teleporting at the release frame.
export function holdAt(plan,t){
 const {low,high,wheel,action,back,travel,peak}=plan;
 const pull=action==='draw',drive=action==='drive';
 const catchUp=ramp(t,0,.33),load=ramp(t,0,.4)*(1-ramp(t,.41,.8));
 const rise=ramp(t,low?.32:.21,high?.81:.72),cast=ramp(t,high?.71:.58,1.08);
 const pivot=ramp(t,.29,.93),turn=back?pivot:0;
 const entry=travel*(catchUp*.44+.56*ramp(t,.56,1))-load*(pull?5:1.5);
 const close=low?26:drive?24:high?18:20;
 // Hermite end tangents match the first free-flight velocity. The hips
 // keep moving through release even in a short, low sweep.
 const leave=ramp(t,.55,1),tangent=(t-1)*Math.max(0,(t-.65)/.35)**2*plan.duration;
 const gap=close+(32-close)*leave-(wheel||pull?7:2)*load;
 const span=(back?mix(close,-31,pivot):gap)+(back?-1:1)*plan.launch[0]*tangent;
 const apex=peak*rise*(1-(low?.08:wheel?.37:.2)*leave);
 const height=apex+(back?Math.sin(Math.PI*turn)*(low?32:21):0)+(plan.launch[1]-.42)*tangent;
 const pitch=low?-.8:wheel?-1.03:pull?-.57:high?-.38:-.67;
 const lean=(.19*load+pitch*rise-(back?.41:.26)*cast)*(back?ramp(Math.abs(span),0,17):1);
 return {catchUp,load,rise,cast,entry,span,height,lean,turn};
}

export function graspPose(p,o,f){
 const m=o.move,s=m.s,age=f-s;
 const plan=holdPlan(o.style?.grapple||book.akio,m);
 const missed=o.grabbed===false&&age>0;
 const end=m.a+m.r-(m.type&&missed?8:0);
 const t=missed?0:Math.min(1,Math.max(0,age/plan.duration));
 const {load,rise,cast,turn}=holdAt(plan,t);
 const hold=ramp(f,0,s)*(1-ramp(age,missed?0:plan.duration,missed?10:end));
 const {low,high,wheel,back,action}=plan;
 const reach=.83-.41*load+.17*cast,heave=rise*(1-.78*cast);
 const swing=back?Math.sin(Math.PI*turn):0;
 p.drive=hold*(.42+.5*load);p.punch=hold*reach;p.inside=hold*(.76-.34*load+.16*cast);
 p.aim=hold*((low?.42:.2)+.25*load-(high?1.26:wheel?.99:low?.2:.64)*heave+.34*cast);
 p.palm=hold;p.hook=hold*(.62*load+.16);p.slide=hold*(1.9-2.4*load);
 p.sink=hold*((low?5:2)+load*(high?10:6)-heave*(high?6:3)+cast*4);
 p.lean=hold*(.14+load*(action==='draw'?-.27:.14)-(high?.39:.18)*heave+.18*cast-.21*swing);
 p.dx=hold*(2.5-load*3.4+cast*(action==='drive'?6:3))*(1-swing);
 p.cross=hold*(.38+.53*rise);p.plant=hold*(.46+.47*cast);
 p.advance=hold*plan.travel*(.4+.6*cast);
 p.guard=hold*(.33*load-.78*heave);p.shoulder=-.55*heave*hold;
 p.wrist=hold*(.39*load-.39*heave);
 if(low){p.chamber=.69*heave*hold;p.extension=.47*cast*hold;
  p.thigh=.56;p.shin=1.1;p.ankle=-.42;p.fold=.52;p.swivel=heave*hold*.48;}
 return p;
}

// Retain the final joint targets into free flight. Body, arms and feet
// release on slightly different beats rather than snapping to a jump pose.
export function carriedAt(plan,frame,exiting){
 const t=exiting?1:Math.max(0,frame/plan.duration);
 const q=holdAt(plan,t);
 const w=exiting?1-ramp(frame,0,10):q.catchUp;
 const curl=q.rise*(1-.38*q.cast),trail=q.load+curl;
 return {w,lean:q.lean,sink:5*q.load-1.6*curl,dx:1.8*q.load,
  near:-.53*trail+.67*q.cast,shoulder:.7*trail-.68*q.cast,wrist:-.66*trail,
  leg:q.rise*(exiting?1-ramp(frame,1,11):1),curl,cast:q.cast,turn:Math.sin(q.turn*Math.PI),low:plan.low};
}
