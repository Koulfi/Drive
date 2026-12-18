import {presenceFor} from './presence.js';
import {grappleFor} from './grappling.js';
import {responseFor} from './responses.js';
import {mobilityFor} from './mobility.js';
// Distances in the rig's 92-unit reference space, rotations in degrees.
// Gait: step pattern, stride per cycle, free ankle height, vertical travel, arm swing.
// Guard: stance width adjustment per side, knee bend, pitch, near hand, far arm, wrist.
// The last two letters of the route are alternative endings after the opening pair.
const styles={};
function style(id,title,gait,guard,hands,feet,route,punch,kick){
 const [step,stride,lift,bob,swing]=gait;
 const [width,bend,pitch,near,arm,wrist]=guard,rad=Math.PI/180;
 const combos=[punch,kick].map((name,i)=>({name,keys:route.slice(0,2)+route[2+i]}));
 styles[id]={title,step,stride,lift,bob,swing,width,bend,pitch:pitch*rad,near:near*rad,
  arm:arm*rad,wrist:wrist*rad,hands,feet,combos,motion:mobilityFor(id),response:responseFor(id),grapple:grappleFor(id),presence:presenceFor(id)};
}
// Four routes per opening button pair across the roster. A character can
// choose a hand or foot finish. Neither branch plays itself.
style('akio','Karaté · garde de profil',['slide',32,3,1.3,.77],[1.2,2,3,-11,-6,-5],'straight','snap','aabd','Double impact','Foudre du dojo');
style('shen','Pas du moine',['glide',30,3.8,.85,.66],[-1,1,-2,4,-12,14],'palm','front','aaac','Paume du lotus','Grue blanche');
style('jules','Boxe à contretemps',['sway',27,4.2,2,1.16],[-1.4,1,-3,12,-4,8],'hook','heel','abbc','Vinyle noir','Retour de scène');
style('deon','Pas croisé',['bounce',36,5.1,3.1,1.1],[1.6,4,5,-5,9,10],'over','front','acbd','Double pas','Temps suspendu');
style('kage','Pas furtif',['stalk',35,2.1,1.1,.55],[2.5,6,9,14,-13,-6],'back','blade','acac','Main fantôme','Lame basse');
style('aran','Muay-thaï · garde haute',['check',26,6.6,2.2,.71],[-.8,1,2,-23,8,-11],'hook','round','cabd','Coude du tigre','Tibia de fer');
style('victor','Garde compacte',['march',25,3.3,1.3,.65],[-1.35,.8,0,-13,4,-9],'straight','front','babc','Clause finale','Solde net');
style('nova','Garde héroïque',['march',36,4.3,2.6,.9],[1.7,1,-4,-7,-9,5],'over','thrust','bbbd','Poing solaire','Choc orbital');
style('orion','Marche lunaire',['float',33,6.7,2.7,.67],[1,2.6,-2,3,10,5],'hammer','thrust','bbac','Rentrée orbitale','Gravité zéro');
style('elise','Pas de bourrée',['glide',35,5.3,1.65,1.23],[-1.7,.2,-4,-14,-13,16],'palm','axe','ccbd','Port de bras','Grand battement');
style('ace','Reprise d’appuis',['bounce',26,4.9,3.6,.85],[1.8,4.5,6,-6,-5,-9],'back','snap','abad','Revers croisé','Balle de match');
style('iris','Pas mesuré',['slide',24,2.4,.95,.6],[-.45,2,1,-16,11,4],'palm','heel','adbc','Catalyse','Réaction en chaîne');
style('volt','Marche décalée',['lurch',25,5.7,2.1,1.28],[.6,4.4,8,7,-10,11],'hammer','snap','adad','Arc double','Décharge');
style('pip','Pas de parade',['prance',28,7.3,3.5,1.35],[-1,2.4,-5,16,-11,19],'back','axe','ccac','Tour de piste','Pied de nez');
style('razor','Charge de rue',['lurch',34,4.4,3.2,1.32],[2.1,3.7,7,-14,8,-13],'over','heel','bcbd','Mur du son','Botte de plomb');
style('zeta','Démarche ondulante',['float',31,4.3,1.7,1.2],[-1.6,4.5,5,11,-16,17],'palm','blade','bcac','Synapse','Faille stellaire');
style('kick','Poussée du skateur',['skate',39,4,2.1,1.32],[2.2,5.2,8,12,-9,14],'back','round','caac','Retour de rampe','Kickturn');
style('riley','Glisse en appui bas',['skate',34,5.6,2.7,1.1],[1.55,4.2,5,-6,-15,11],'hook','blade','cdbd','Switch','Rail slide');
style('maya','Pas pressé',['march',23,3.8,1.7,.75],[-1.2,.6,3,-12,9,7],'straight','heel','baad','Dernier rappel','Heures sup');
style('lyra','Groove au sol',['sway',33,5.6,3.5,1.45],[1,5,3,9,-12,14],'hook','round','cdac','Break','Contretemps');
style('nyx','Boxe en rupture',['bounce',29,4.3,2.5,1.24],[1.7,3.9,7,-20,-7,7],'hook','thrust','bdad','Faux accord','Onde punk');
style('scarlet','Escrime de scène',['glide',32,3.2,.72,1.04],[.65,.8,-5,9,-15,10],'back','snap','bdbc','Dernier acte','Hors champ');
style('diya','Garde du soleil',['prance',29,5.3,2.35,.96],[1,2,-2,-17,-8,14],'palm','round','cbad','Mudra solaire','Roue de feu');
style('amina','Appuis de lionne',['stalk',34,3.7,1.9,.94],[2.5,5.6,6,-9,-9,-7],'over','thrust','cbbc','Griffe royale','Terre rouge');
style('pixel','Pas éclair',['slide',22,3.1,2.35,1.2],[.4,3.4,4,-15,7,-5],'straight','blade','daac','Double clic','Saut de trame');
style('ada','Garde en retrait',['check',24,4.2,1.6,.62],[-1.4,1.6,-4,-19,10,-8],'straight','front','dabd','Vecteur','Angle droit');
style('verse','Pont et rebond',['sway',31,4.1,3.1,1.19],[.6,2.6,-5,-15,-4,16],'hook','heel','dbbc','Rime croisée','Basse lourde');
style('skye','Pas de voltige',['prance',34,7,3.9,1.29],[-1.4,.5,-2,-12,-14,11],'over','axe','dbad','Pompon flash','Étoile haute');
style('morrigan','Valse en retrait',['glide',28,2.7,.6,.87],[1.3,1.7,-6,9,-8,-7],'back','axe','dcad','Nocturne','Croissant noir');
style('nora','Garde rapprochée',['check',27,4.4,1.9,.88],[-.8,2.2,4,-19,6,-12],'palm','snap','dcbc','Point vital','Réflexe');
style('chiron','Trot diagonal',['trot',40,5.2,2.2,.82],[.2,1,3,-9,-4,10],'straight','thrust','ddac','Flèche du jour','Ruade solaire');
style('bront','Pas du colosse',['heavy',37,5.4,3.7,1.08],[2.3,4,6,7,-8,-6],'hammer','front','ddbd','Pilier brisé','Séisme');
export const styleFor=ch=>styles[ch.id]||styles.akio;
export const symbols={a:'P',b:'P+',c:'K',d:'K+'};
export const keyboard={a:'U',b:'I',c:'J',d:'K'};
export const notation=(keys,labels=symbols)=>[...keys].map(k=>labels[k]).join(' › ');
