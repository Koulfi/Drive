// Distances in world units. The ascent duration and height determine the
// ballistic arc. The four joint targets describe the two legs at the apex.
const profiles={};
function define(id,jumpName,flight,pose,dodgeName,dodge,cast,drive){
 const [height,ascent,travel]=flight;
 const [knee,shin,trail,heel,arms]=pose;
 const [range,bias,depth,pitch,skip,swivel]=dodge;
 const gravity=2*height/(ascent*ascent);
 const [gesture,arc,twist,weight]=cast;
 const [surge,sweep,upper]=drive;
 profiles[id]={
  jumpName,height,ascent,gravity,impulse:gravity*(ascent+.5),speed:travel/(2*ascent),
  knee,shin,trail,heel,arms,dodgeName,range,bias,depth,pitch,skip,swivel,
  gesture,arc,twist,weight,surge,sweep,upper
 };
}
// Guard and footwork inform the choices, but two people who use a similar
// launch can still have different hang time, recovery, slip and follow-through.
define('akio','Genou armé',[63,17,76],[-.38,2.4,1.31,2.69,-.32],
 'Pas de côté',[48,.12,12,.31,0,.58],['push',2,.24,1],[.27,.1,-.08]);
define('shen','Grue en équilibre',[70,20,69],[-.62,2.02,1.43,1.84,.44],
 'Pas du lotus',[46,-.19,7,.13,2.3,.74],['circle',-5,.14,.67],[-.17,.23,.09]);
define('jules','Saut décalé',[55,17,79],[.13,2.49,1.02,2.85,.27],
 'Déhanchement',[46,.24,9,.2,0,-.7],['flick',-3,-.13,.77],[.18,-.21,.16]);
define('deon','Détente verticale',[81,20,88],[-.71,1.97,1.87,2.63,-.61],
 'Crossover',[53,.33,15,.36,1,-.89],['lob',-9,.38,1.02],[.41,.4,.32]);
define('kage','Bond rasant',[58,15,93],[-.12,2.87,.57,2.65,-.42],
 'Pas de l’ombre',[55,.44,17,.51,0,.28],['flick',3,.37,.62],[.54,-.27,-.23]);
define('aran','Genou de garde',[65,17,74],[-.74,2.47,1.49,2.59,-.49],
 'Retrait du buste',[45,.18,7,-.28,0,.39],['elbow',4,.31,1.21],[.23,.29,-.1]);
define('victor','Saut ramassé',[54,16,65],[.27,2.18,.88,2.7,-.24],
 'Pas de retrait',[44,.32,5,.11,0,-.38],['flick',-1,.16,.75],[.12,.13,.14]);
define('nova','Envol tendu',[79,21,94],[.08,1.75,2.27,2.42,-.75],
 'Impulsion solaire',[52,-.22,8,.35,6.1,.37],['beam',-3,.22,1.26],[-.3,.2,-.18]);
define('orion','Apesanteur',[83,24,84],[-.03,1.58,1.09,2.27,.58],
 'Dérive latérale',[49,-.41,6,.16,7.2,-.45],['beam',3,-.16,.83],[-.47,-.25,.04]);
define('elise','Grand écart',[78,21,87],[-.22,.11,2.78,2.98,.81],
 'Chassé léger',[51,-.14,5,.09,6.6,.91],['circle',-8,-.25,.72],[-.16,.56,.11]);
define('ace','Appel de service',[69,18,80],[.31,1.97,1.84,2.87,-.71],
 'Pas de reprise',[50,.16,10,.23,3.8,-.46],['lob',-11,.33,.92],[.32,.37,-.26]);
define('iris','Saut contrôlé',[57,17,68],[-.12,1.84,1.24,2.37,-.22],
 'Pas de sécurité',[45,-.03,10,.18,1,.48],['scoop',6,.18,.7],[.09,-.18,.13]);
define('volt','Sursaut électrique',[64,16,67],[-.54,2.68,.74,2.22,.76],
 'Écart nerveux',[47,.46,13,.4,3.4,-.78],['arc',-7,.46,1.08],[.48,.24,-.14]);
define('pip','Saut de ressort',[76,18,74],[.02,2.85,.33,2.88,.89],
 'Esquive sur ressort',[47,-.32,16,.22,8.2,.72],['lob',-6,-.39,.94],[-.35,-.52,.25]);
define('razor','Bond d’épaule',[67,17,86],[.24,2.42,1.98,2.36,-.26],
 'Coup d’épaule',[51,.37,15,.57,0,-.4],['shout',3,.32,1.17],[.4,.15,.23]);
define('zeta','Suspension orbitale',[74,23,87],[-.36,1.64,.48,2.75,.65],
 'Ondulation',[54,-.23,11,-.16,4.7,1],['circle',6,-.32,.57],[-.39,-.44,-.16]);
define('kick','Ollie groupé',[71,18,96],[-.34,2.17,.59,2.07,.31],
 'Glisse basse',[56,.26,16,.47,0,.66],['boot',4,.32,.76],[.33,.46,-.21]);
define('riley','Heelflip en suspension',[75,19,90],[-.11,1.04,.82,2.56,.69],
 'Glisse en pivot',[53,-.16,14,.32,1.4,-.93],['boot',-5,-.21,.83],[-.13,-.41,.14]);
define('maya','Pas de course',[53,15,73],[-.16,2.33,1.82,2.54,-.31],
 'Pas pressé',[49,.39,9,.34,0,.18],['flick',-6,.19,.8],[.37,.11,.08]);
define('lyra','Freeze aérien',[74,19,84],[-.68,1.17,.49,2.66,.47],
 'Top rock',[51,-.06,17,.38,2.4,-1],['shout',-4,-.42,.84],[.14,.58,-.28]);
define('nyx','Pogo',[68,16,77],[-.41,2.72,.88,2.96,-.54],
 'Plongeon punk',[50,.36,16,.5,1.5,.57],['arc',-4,.4,1.14],[.39,-.31,.24]);
define('scarlet','Saut de cascade',[67,18,83],[.07,1.12,1.67,2.93,.36],
 'Retrait en pivot',[49,.03,8,-.22,2.5,-.86],['circle',-3,.31,.71],[.19,.33,.2]);
define('diya','Bond du tigre',[70,19,79],[-.57,2.17,1.26,2.88,.24],
 'Pas du vent',[52,-.29,11,.17,3.2,.9],['push',-4,-.26,.81],[-.18,.42,-.2]);
define('amina','Bond de lionne',[64,17,84],[-.63,2.63,1.83,2.27,-.37],
 'Traque basse',[50,.19,16,.45,0,-.54],['ground',6,.42,1.24],[.31,-.23,.28]);
define('pixel','Saut de plateforme',[73,17,82],[-.41,1.33,1.48,2.44,-.76],
 'Décalage éclair',[54,.49,8,.21,4.3,.42],['push',-1,.12,.58],[.52,-.37,-.24]);
define('ada','Parabole',[62,18,71],[.18,2.06,1.07,2.54,-.19],
 'Pas oblique',[46,-.18,8,-.19,1,.62],['arc',5,-.19,.68],[-.24,.27,.12]);
define('verse','Bond syncopé',[63,18,80],[-.24,1.89,1.66,2.95,.13],
 'Contretemps',[48,-.35,12,.29,1.8,-.81],['shout',1,.15,1.03],[-.27,-.17,.22]);
define('skye','Saut en V',[80,20,81],[-.45,.09,2.96,3.12,.96],
 'Pas chassé',[53,.02,6,.15,7.3,-.53],['lob',-7,-.34,.73],[.11,.63,-.07]);
define('morrigan','Vol de nuit',[72,22,78],[.16,1.62,1.67,2.08,.72],
 'Effacement',[51,-.38,7,-.2,5.6,.8],['arc',-6,-.36,.62],[-.45,-.35,.17]);
define('nora','Saut en appui',[58,16,75],[-.29,2.08,1.47,2.51,-.37],
 'Écart clinique',[48,.22,10,.27,1.2,-.47],['flick',2,-.18,.66],[.28,.19,-.12]);
define('chiron','Saut d’obstacle',[66,18,97],[-.43,2.64,1.87,2.12,-.14],
 'Pas de traverse',[54,.07,6,.17,3.8,.53],['bow',-2,.35,1.05],[.21,.26,-.04]);
define('bront','Bond du titan',[47,16,61],[.38,2.24,1.27,2.47,.18],
 'Affaissement',[44,-.25,17,.46,0,.32],['ground',-2,.49,1.43],[-.34,-.12,.34]);

export const mobilityFor=id=>profiles[id]||profiles.akio;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const envelope=(t,start,peak,hold,end)=>ease((t-start)/(peak-start))*(1-ease((t-hold)/(end-hold)));
export const dodgeTicks=22;
export function dodgeTravel(profile,frame,dir){
 // Reserve the last tick for the planted, stationary stance.
 const u=clamp(frame/(dodgeTicks-1));
 const bias=dir>0?profile.bias:profile.bias*.72+.14;
 return profile.range*(dir>0?1:-.94)*ease(u+bias*u*(1-u));
}
export function dodgeAt(profile,frame,dir){
 const u=clamp(frame/dodgeTicks);
 const t=u+(dir>0?profile.bias:profile.bias*.72+.14)*u*(1-u);
 const body=envelope(t,0,.38,.54,1);
 const lead=envelope(t,0,.26,.4,.85),late=envelope(t,.12,.52,.62,1);
 const skip=envelope(t,.14,.44,.47,.81)*profile.skip;
 const pivot=Math.sin(t*Math.PI*2)*body*profile.swivel;
 return {body,skip,pivot,lead,late,
  lean:dir*(profile.pitch*(lead*.62+body*.38)-.08*late)+.13*pivot,
  sink:profile.depth*(body-.32*skip/8),
  dx:dir*(lead*4.9-late*2.35)+pivot*2,
  near:-.51*lead+.25*late+.39*pivot,
  arm:-.42*body+.48*pivot+.24*late,
  wrist:-.46*lead-.34*pivot+.22*late,
  turn:.19*body*Math.abs(profile.swivel)};
}
// Integrated speed curve. Change the acceleration without accumulating
// rounding errors, moving the hit windows or changing the total reach.
export function rushDistance(profile,m,t,duration){
 const u=clamp(t/duration);
 const surge=profile.surge*(m.fury?.75:1);
 return (m.vx||0)*duration*(u+surge*u*(1-u)-.066*Math.sin(2*Math.PI*u));
}
