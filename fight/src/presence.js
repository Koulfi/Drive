// Direction of the far upper arm and forearm, near forearm rotation,
// inclination, weight shift, compression, stance width, lifted knee, heel.
// All distances use the same reference scale as the combat rig.
const frames={
 ready: [1.12,-1.34,-.16,  .02, 0, 1, 0,0,0],
 bow:   [1.47, 1.24, .93,  .48,-3, 5,-3,0,0],
 palms: [1.68,-1.87,-.57,  .12, 0, 2,-3,0,0],
 salute:[ .88,-1.97,-.31, -.09, 1,-1,-2,0,1],
 loose: [1.62, 1.32,1.77, -.09,-2, 0,-2,0,0],
 chest: [1.58,-2.36,-.59, -.15,-2,-1, 2,0,0],
 low:   [1.04, .13,  .93,  .32, 4,12, 5,0,0],
 touch: [1.12, .68,  .68,  .55, 5,16, 4,0,2],
 rise:  [-.95,-1.53, .78, -.21, 0,-2, 1,0,3],
 high:  [-.43,-1.78,-.84, -.11,-1,-1,-1,0,1],
 open:  [-.29,-.47, 1.51, -.18,-3, 0, 2,0,0],
 offer: [ .55,-.23,  .59,  .14, 4, 2, 2,0,1],
 point: [ .19,-.17,-.37,  .19, 5, 3, 2,0,2],
 beckon:[ .41,-1.04, .13, -.09,-3, 2, 0,0,0],
 curl:  [ .46,-1.94,-.36, -.16,-4, 3, 1,0,1],
 cover: [1.16,-1.76,-.77,  .26, 3, 7, 1,0,2],
 twist: [1.85,-.59,  .34, -.26,-5, 5, 3,0,0],
 swing: [ .18, .24, 1.65,  .31, 5, 8, 4,0,4],
 knee:  [ .46,-1.28,-.38, -.12,-5, 0, 0,.85,1],
 crane: [-.64,-.42,  .39, -.13,-4,-1,-2,.96,2],
 glide: [ .48,-.77, 1.35,  .29, 6, 8, 3,.15,4],
 squat: [1.22,-.86,  .19,  .27,-1,13, 6,0,0],
 shrug: [ .64,-.77,  .82, -.21, 0,-2,-2,0,0],
 check: [1.45,-1.06, .37,  .31, 3, 4,-2,0,0],
 brace: [1.69,-1.32,-.71,  .15,-2, 6, 4,0,0],
 lean:  [1.09,-.26, 1.25,  .38, 5, 7, 1,0,3],
 listen:[ .36,-2.09, .94,  .18, 5, 4, 0,0,2],
 face:  [1.21,-1.83,-.53, -.27,-3, 0, 1,0,0],
 strut: [1.98, 1.18, .73, -.13,-3, 1,-1,.49,0],
 cast:  [ .09,-.73,-.8,  -.16, 3, 2, 4,0,2],
 stamp: [ .98,-.31,  .55,  .22, 4, 8, 5,0,1]
};
const cast={};
function act(id,entrance,path,step,bounce,taunt,challenge,duration,beat){
 cast[id]={entrance,taunt,step,bounce,duration,beat,
  arrival:path.split(' ').map(k=>frames[k]),challenge:challenge.split(' ').map(k=>frames[k])};
}
act('akio','Salut du karatéka','loose bow palms ready',15,0,'Approche donc','chest offer curl beckon',67,1);
act('shen','Grue du matin','palms crane knee palms',12,0,'Patience du moine','palms offer palms bow',84,0);
act('jules','Entrée en rythme','twist glide shrug cover',22,2,'Je t’écoute','point listen lean listen',71,2);
act('deon','Double appui','glide knee rise low',26,9,'Deuxième chance','low high point shrug',69,1);
act('kage','Pas de brume','touch low cast cover',29,3,'Signe de l’ombre','brace salute cast twist',56,0);
act('aran','Poussière de piste','loose strut stamp twist',22,1,'Même pas mal','point chest open chest',70,2);
act('victor','Carrure de patron','strut loose check chest',15,0,'Temps écoulé','check lean check shrug',83,2);
act('nova','Éveil solaire','squat open rise cast',18,7,'Défi des étoiles','face open point high',76,1);
act('orion','Premier pas lunaire','knee open strut salute',19,12,'Appel à la base','salute listen point salute',88,1);
act('elise','Révérence','open crane rise bow',21,6,'Rappel sur pointes','bow open crane bow',86,0);
act('ace','Balle de match','glide twist high swing',24,3,'À ton service','check offer high point',66,1);
act('iris','Observation','strut check listen palms',14,0,'Hypothèse rejetée','offer check shrug face',74,2);
act('volt','Sous tension','squat high cast twist',17,4,'Expérience risquée','check high shrug rise',61,3);
act('pip','Entrée de piste','strut open knee bow',24,7,'Une autre ?','lean shrug listen bow',79,3);
act('razor','Dans la fosse','strut chest rise stamp',25,5,'Plus fort','point listen rise chest',62,2);
act('zeta','En apesanteur','low crane cast twist',14,10,'Signal inconnu','lean curl cast check',82,2);
act('kick','Descente de rampe','squat glide knee stamp',30,6,'À la traîne','twist point glide shrug',69,1);
act('riley','Réception en switch','glide crane touch twist',28,8,'À toi de suivre','low open beckon curl',63,2);
act('maya','Prise de poste','strut check chest ready',18,0,'Encore en retard','lean check point check',77,1);
act('lyra','Pas de break','touch swing knee twist',23,4,'Suis le rythme','twist glide shrug swing',72,3);
act('nyx','Premier accord','loose twist rise low',24,5,'Envoie le son','listen point listen rise',64,2);
act('scarlet','Sous les projecteurs','strut face open salute',17,0,'Et… coupez !','offer face swing loose',81,0);
act('diya','Danse des paumes','palms knee open palms',16,2,'Le prochain pas','crane palms offer curl',78,1);
act('amina','Appel du clan','chest knee stamp rise',18,3,'Tiens ta position','chest point stamp brace',73,2);
act('pixel','Partie lancée','check high knee cover',22,5,'Nouvel essai','shrug cast beckon high',58,3);
act('ada','Calcul de distance','check point salute brace',13,0,'Erreur de calcul','check offer check face',75,1);
act('verse','Sur la mesure','glide listen rise chest',23,2,'À toi le micro','face point listen shrug',74,3);
act('skye','Saut de parade','squat rise crane stamp',24,11,'Encore un effort','high knee open rise',68,2);
act('morrigan','Marche de minuit','loose face cast twist',12,1,'Sourire en coin','loose curl face beckon',89,0);
act('nora','Prête à intervenir','glide check salute ready',19,1,'Prise de pouls','offer check lean salute',70,1);
act('chiron','Appel du sabot','chest crane knee stamp',17,3,'Ruade de défi','high stamp knee point',79,2);
act('bront','Le sol tremble','squat chest high stamp',16,4,'Défi du géant','lean chest rise squat',88,2);

const clamp=x=>Math.max(0,Math.min(1,x));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const ramp=(t,a,b)=>ease((t-a)/(b-a));
const mix=(a,b,u)=>a+(b-a)*u;
export const presenceFor=id=>cast[id];
export const entryTicks=63;

// Four accents with independent timing for the feet, pelvis, elbow and
// wrist. Movement before the bell is visual only, never a free forward dash.
export function performanceAt(p,entry,frame,fade=1){
 const t=clamp(frame/(entry?entryTicks:p.duration));
 const path=entry?p.arrival:p.challenge;
 const sample=(k,delay=0)=>{
  const v=t-delay;
  const a=path[0][k],b=path[1][k],c=path[2][k],d=path[3][k];
  return a+(b-a)*ramp(v,.08,.32)+(c-b)*ramp(v,.33,.51)+(d-c)*ramp(v,.54,.75);
 };
 const weight=(entry?ramp(t,0,.085):ramp(t,0,.15))*(1-ramp(t,.74,1))*fade;
 const wave=Math.sin((t-.18)*p.beat*Math.PI*2)*ramp(t,.14,.29)*(1-ramp(t,.68,.85));
 const pulse=entry?0:wave;
 const landing=entry?ramp(t,.31,.44)*(1-ramp(t,.44,.6)):0;
 const arc=entry?clamp((t-.09)/.34):0;
 const travel=entry?ramp(t,.015,.52):1;
 const hop=entry?p.bounce*4*arc*(1-arc):0;
 return {
  weight,upper:sample(0,.01)-.09*pulse,fore:sample(1,.034)+.27*pulse,
  near:(sample(2,.028)-.13*pulse)*weight,
  lean:(sample(3)+.038*pulse)*weight,dx:(sample(4,-.014)+pulse*.8)*weight,
  sink:(sample(5,-.022)+.58*pulse+landing*p.bounce*.49)*weight,
  spread:sample(6)*weight,knee:sample(7,.027)*weight,heel:sample(8)*weight,
  approach:(travel-1)*p.step,hop,
  lead:entry?p.step*(ramp(t,0,.32)-travel):0,
  rear:entry?p.step*(ramp(t,.19,.54)-travel):0,
  leadLift:entry?Math.sin(Math.PI*ramp(t,0,.32))*4:0,
  rearLift:entry?Math.sin(Math.PI*ramp(t,.19,.54))*4.8:0
 };
}
