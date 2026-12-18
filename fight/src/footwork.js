import {carriedAt,holdAt} from './grappling.js';
import {guardAt,keepBody,splitGuard} from './guard.js';
import {flightAt,techniqueAt} from './technique-motion.js';
import {styleFor} from './styles.js';
import {recoilAt,fallAt,victoryAt} from './responses.js';
import {dodgeAt} from './mobility.js';
/** Fighting shuffle. Stride and contact are in world units, independent of display Hz. */
const tau=2*Math.PI;
const clamp=u=>Math.min(1,Math.max(0,u));
const ease=u=>u*u*(3-2*u);
const wrap=p=>p-Math.floor(p);
const mix=(a,b,k)=>a+(b-a)*k;
export const strideFor=ch=>ch.scale*styleFor(ch).stride;
// Support time, early/late lift, asymmetry between feet and shoulder delay.
// The stance window always covers at least half the cycle so one foot stays down.
const gaits={
 slide:[.58,.11,.08,.42],glide:[.54,-.17,.23,.95],march:[.56,.14,.04,.57],
 stalk:[.62,-.13,.14,1.15],bounce:[.5,.11,-.1,.37],check:[.54,.22,.46,.58],
 float:[.51,-.08,.12,1.32],lurch:[.62,.24,-.31,.91],prance:[.51,.18,.17,.69],
 skate:[.56,-.21,-.57,1.05],sway:[.53,.1,.25,1.35],trot:[.52,.1,.02,.56],
 heavy:[.64,-.18,.06,1.21]
};
export function stepAt(phase,stride,style,leg=0){
 const gait=style&&gaits[style.step];
 const stance=gait?gait[0]:.5,skew=gait?gait[1]:0;
 const u=wrap(phase),swing=Math.max(0,(u-stance)/(1-stance));
 const v=swing+skew*swing*(1-swing)*2;
 // During stance the contact point moves back by exactly the distance travelled.
 // Swing starts and ends at the same velocity as stance, even when walking backwards.
 const lift=Math.sin(Math.PI*v)**2*(gait?1+(leg%2?1:-1)*gait[2]:1);
 return {x:stride*(stance*.5-u+ease(v)),lift,planted:u<=stance,
  roll:lift*(.085+.24*Math.cos(Math.PI*v))};
}
export function stanceAt(style,phase,t,weight,guard,move,direction=1){
 const gait=gaits[style.step],a=phase*tau;
 const beat=a-gait[3],wave=Math.sin(beat),sway=style.step==='sway'||style.step==='lurch';
 const pulse=Math.sin(2*a-gait[3]),breath=t*(.048+style.swing*.021);
 const breathIn=Math.sin(breath),exhale=Math.sin(breath-.68);
 const m=guardAt(phase,t,0,false,move,direction);
 const lift=clamp(Math.max(move?.chamber||0,move?.drive||0,move?.spin||0));
 const free=1-.8*lift,loose=weight*style.swing*(1-.46*guard);
 const shoulder=loose*(.21*wave-.065*pulse);
 const travel=weight*style.bob;
 m.dx+=free*(weight*(.67*direction+(sway?2.45:1.04)*wave)+.34*breathIn-guard*1.1);
 m.sink+=free*(style.bend+guard*1.4+travel*(.46+.56*pulse+.19*wave)+.42*exhale);
 m.lean+=free*(style.pitch+.018*exhale+weight*.028*direction+
   loose*(sway?.088:.043)*Math.cos(beat+.35)-guard*.045);
 m.near+=free*(style.near+.057*exhale+loose*(.26*wave+.061*pulse)-guard*.25);
 m.shoulder+=free*(style.arm+.044*breathIn+shoulder+guard*.14);
 m.wrist+=free*(style.wrist-.061*exhale-loose*(.26*Math.sin(beat-.52)-.07*pulse)-guard*.25);
 m.twistStep=loose*.046*Math.sin(beat+.54)*free;
 return m;
}
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function kneeAt(hip,foot,upper,lower,bend=1){
 const d=Math.max(.001,length(hip,foot)),reach=Math.min(upper+lower,d);
 const along=(upper**2-lower**2+reach**2)/(2*reach);
 const side=bend*Math.sqrt(Math.max(0,upper**2-along**2));
 const dx=(foot.x-hip.x)/d,dy=(foot.y-hip.y)/d;
 return {x:hip.x+along*dx+side*dy,y:hip.y+along*dy-side*dx};
}
// Split the standing pose once at the gap between the boots, following the silhouette
// up to the hips. Overlapping joint regions let rigid segments pivot without cracks.
// Measured waist anchors in the rear view. Project the articulated legs
// under this view as the shoulders turn away from the camera.
const rearAnchors={akio:[.52,.47,.74],elise:[.48,.46,.83],pip:[.53,.47,.79],riley:[.43,.5,.84],
 lyra:[.52,.48,.8],nyx:[.46,.46,.82],diya:[.49,.47,.74],skye:[.46,.47,.82]};
function rearView(frame,id){
 const anchor=rearAnchors[id];if(!anchor||!frame)return null;
 const {c,w,h}=frame,x=w*anchor[0],y=h*anchor[1];
 const copy=document.createElement('canvas');copy.width=w;copy.height=Math.ceil(y);
 const g=copy.getContext('2d',{willReadFrequently:true});
 // Taper at the belt so the photographed thigh never sticks out behind
 // the rotating leg. The shoulders and hair stay at full width.
 g.beginPath();g.moveTo(0,0);g.lineTo(w,0);g.lineTo(w,y*.72);
 g.lineTo(x+.13*h,y*.86);g.lineTo(x+.1*h,y);g.lineTo(x-.12*h,y);
 g.lineTo(x-.17*h,y*.8);g.lineTo(0,y*.76);g.closePath();g.clip();
 g.drawImage(c,0,0);const tile=g.getImageData(0,0,w,copy.height);keepBody(tile);g.putImageData(tile,0,0);
 return {copy,x,y,width:anchor[2]};
}
// Fit the occiput and upper back to the floor once at rig construction.
// The silhouette is different for a helmet, long hair and a bare head.
export function restSupport(outline){
 let best={tilt:-Math.PI/2,depth:9,cost:Infinity};
 for(let i=-39;i<=6;i++){
  const tilt=-Math.PI/2+i*.01,s=Math.sin(tilt),c=Math.cos(tilt);
  let head=-Infinity,back=-Infinity;
  for(const pt of outline){
   const y=pt.x*s+pt.y*c;
   if(pt.head)head=Math.max(head,y);else back=Math.max(back,y);
  }
  // The shoulder can sink into the near plane while the skull and
  // pelvis bear the weight. Keep the elbow out of the spine estimate.
  const depth=Math.max(6.7,head,Math.min(back,10));
  const cost=(depth-head)**2*6+(depth-8.35)**2+.09*(depth-back)**2+i*i*.00065;
  if(cost<best.cost)best={tilt:tilt+.016,depth:depth+1.25,cost};
 }
 return best;
}
export function makeRig(frame,id,strike,rear){
 const {w,h,c}=frame,horse=id==='chiron',count=horse?4:2;
 if(w<12||h<24)return null;
 const data=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;
 // Nova's red cape crosses the rear thigh. Bind its hem to the waist,
 // not to the swinging knee, and exclude it from the joint measurements.
 let legArt=c,cape=null;
 if(id==='nova'){
  legArt=document.createElement('canvas');legArt.width=w;legArt.height=h;
  const layer=legArt.getContext('2d'),cloth=layer.createImageData(w,h);
  const suit=layer.createImageData(w,h);suit.data.set(data);
  for(let y=Math.floor(h*.46);y<h*.734;y++)for(let x=0;x<w*.61;x++){
   const p=(y*w+x)*4;
   if(!data[p+3]||data[p+2]>=data[p]*1.05)continue;
   cloth.data.set(data.subarray(p,p+4),p);
   data[p+3]=suit.data[p+3]=0;
  }
  layer.putImageData(suit,0,0);
  const copy=document.createElement('canvas');copy.width=w;copy.height=h;copy.getContext('2d').putImageData(cloth,0,0);
  cape={copy,x0:0,y0:0};
 }
 const ink=(x,y)=>data[(y*w+x)*4+3]>100;
 const hipY=Math.floor(h*(horse?.69:id==='volt'?.61:.555)),kneeY=Math.floor(h*(horse?.83:.754)),ankleY=Math.floor(h*.927);
 const limits=Array.from({length:count+1},(_,i)=>new Int16Array(h).fill(i*w/count));
 for(let y=h-1;y>=hipY;y--){
  for(let i=1;i<count;i++){
   const prev=y===h-1?Math.round(w*i/count):limits[i][y+1],range=horse?.1:.24;
   let best=prev,score=-Infinity;
   for(let x=Math.max(1,Math.floor(w*(i/count-range)));x<Math.min(w-1,w*(i/count+range));x++){
    if(ink(x,y))continue;
    let left=x,right=x;
    while(left>0&&!ink(left-1,y))left--;
    while(right<w-1&&!ink(right+1,y))right++;
    if(left===0||right===w-1)continue;
    const cost=right-left-Math.abs((right+left)/2-prev)*1.8;
    if(cost>score){best=(right+left)/2;score=cost;}
    x=right;
   }
   limits[i][y]=Math.round(Math.max(prev-2,Math.min(prev+2,best)));
  }
 }
 for(const edge of limits)edge.fill(edge[hipY],0,hipY);
 function joint(i,y) {
  let total=0,n=0;
  for(let j=y-2;j<=y+2;j++)for(let x=limits[i][j];x<limits[i+1][j];x++)if(ink(x,j)){total+=x;n++;}
  return {x:n?total/n:(limits[i][y]+limits[i+1][y])/2,y};
 }
 function part(i,top,bottom,cap,startJoint,endJoint){
  const copy=document.createElement('canvas'),y0=Math.max(0,Math.floor(top-cap)),y1=Math.min(h,Math.ceil(bottom+cap));
  const x0=i<0?0:Math.min(...limits[i].subarray(y0,y1)),x1=i<0?w:Math.max(...limits[i+1].subarray(y0,y1));
  copy.width=Math.max(1,x1-x0);copy.height=Math.max(1,y1-y0);
  const g=copy.getContext('2d',{willReadFrequently:true});g.translate(-x0,-y0);
  if(i>=0){
   g.beginPath();for(let j=y0;j<y1;j++)g.lineTo(limits[i][j],j);
   for(let j=y1-1;j>=y0;j--)g.lineTo(limits[i+1][j],j+1);
   g.closePath();g.clip();
   // Rounded ends overlap at the anatomical joint even for large kick angles.
   g.beginPath();g.rect(x0,top,x1-x0,bottom-top);
   for(const joint of [startJoint,endJoint])if(joint){
    const r=joint.y===ankleY?h*.032:joint.y===kneeY?h*.047:h*.065;
    g.moveTo(joint.x+r,joint.y);g.arc(joint.x,joint.y,r,0,tau);
   }
   g.clip();
  }
  g.drawImage(legArt,0,0);
  if(i>=0){
   const tile=g.getImageData(0,0,copy.width,copy.height);
   keepBody(tile);g.putImageData(tile,0,0);
  }
  return {copy,x0,y0};
 }
 const legs=[];
 for(let i=0;i<count;i++){
  const hip=joint(i,hipY),knee=joint(i,kneeY),ankle=joint(i,ankleY);
  const bend=knee.x>mix(hip.x,ankle.x,(knee.y-hip.y)/(ankle.y-hip.y))?1:-1;
  // The actual sole may be lower on the other boot. Keep a short outline
  // in ankle space so the loaded foot can roll without skating or hovering.
  const sole=[];
  for(let x=limits[i][ankleY];x<limits[i+1][ankleY];x++){
   for(let y=h-1;y>=ankleY;y--){
    if(x>=limits[i][y]&&x<limits[i+1][y]&&ink(x,y)){
     sole.push({x:x-ankle.x,y:y+1-ankle.y});break;
    }
   }
  }
  legs.push({hip,knee,ankle,bend,sole,upper:length(hip,knee),lower:length(knee,ankle),
   thigh:part(i,hipY,kneeY,h*.065,hip,knee),shin:part(i,kneeY,ankleY,h*.047,knee,ankle),shoe:part(i,ankleY,h,h*.032,ankle)});
 }
 const body=part(-1,0,hipY,h*.009);
 const arms=splitGuard(frame,body,id,strike);
 const contour=[];
 if(!horse){
  const n=body.copy.height,rgba=body.copy.getContext('2d').getImageData(0,0,w,n).data;
  // Use the widest opaque run near eye level. A trailing ribbon or a
  // raised glove at shoulder height must not lift the entire skull.
  const cranial=[];
  for(let y=Math.floor(h*.048);y<h*.43;y+=2){
   const spans=[];
   for(let x=0;x<w;){
    if(rgba[(y*w+x)*4+3]<=153){x++;continue;}
    const start=x;
    while(x<w&&rgba[(y*w+x)*4+3]>153)x++;
    spans.push({start,width:x-start});
   }
   if(!spans.length)continue;
   if(y<h*.123){
    const run=spans.reduce((a,b)=>a.width>b.width?a:b);
    if(run.width*frame.scale>3.1)
     cranial.push({x:(run.start-w*.5)*frame.scale,y:(y-hipY)*frame.scale,head:true});
   }else if(y>h*.19){
    contour.push({x:Math.max(-8.5,(spans[0].start-w*.5)*frame.scale),y:(y-hipY)*frame.scale,head:false});
   }
  }
  cranial.sort((a,b)=>a.x-b.x);
  if(cranial.length)contour.push(cranial[Math.floor(cranial.length*.55)]);
 }
 return {legs,body,cape,arms,back:rearView(rear,id),horse,rest:restSupport(contour)};
}
function paint(g,part,pivot,pos,rotation=0,axis=0,projection=1){
 g.save();g.translate(pos.x,pos.y);g.rotate(rotation);
 if(projection!==1){
  g.rotate(axis);g.scale(projection,1);g.rotate(-axis);
 }
 g.drawImage(part.copy,part.x0-pivot.x,part.y0-pivot.y);g.restore();
}
const endpoint=(p,a,r)=>({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r});

// Guide the knuckles first, then solve the elbow. This keeps a straight jab
// level, with a shallower arc on the way out than on the way back.
function elbowAt(x,y,upper,lower){
 // Keep a small bend even at full extension. A locked elbow otherwise flips
 // through the line of the strike when the target moves just beyond reach.
 const d=Math.min(Math.hypot(x,y),(upper+lower)*.9985);
 const radius=Math.max(Math.abs(upper-lower)+.002,d);
 const axis=Math.atan2(y,x);
 const bend=(r,s)=>Math.acos(Math.max(-1,Math.min(1,(r*r+radius*radius-s*s)/(2*r*radius))));
 return {lift:axis+bend(upper,lower),reach:axis-bend(lower,upper)};
}

// In the clinch, resolve each hand towards a separate landmark in the
// receiver's frame. Blend the goal before solving the elbow, so the sleeve
// keeps its length when the two fighters differ in size.
function reachTarget(x,y,sleeve,cuff,shoulder,target,near,scale){
 if(!target)return elbowAt(x,y,sleeve,cuff);
 const dx=Math.max(2/scale,target.x-shoulder.x+(near?0:4/scale));
 const dy=target.y-shoulder.y+(near?4:-5)/scale;
 return elbowAt(mix(x,dx,target.w),mix(y,dy,target.w),sleeve,cuff);
}
export function armAt(arms,motion,scale){
 const {shoulder,far,hand,armLength,foreLength}=arms;
 const u=clamp(motion.punch||0),a=angle(shoulder,far),b=angle(far,hand);
 const hook=motion.hook||0,fold=motion.recoil||0;
 const aim=(motion.aim||0)-motion.lean;
 const base=length(shoulder,far),glove=Math.max(.69*foreLength,length(far,hand)+2.25/scale);
 const sleeve=mix(base,armLength,u),cuff=mix(glove,foreLength,u);
 // A hook travels around the guard, an uppercut under it. The elbow
 // unfolds as the fist advances and tucks in on a lower recovery path.
 const reachA=aim+.075+.58*hook,reachB=aim-.065-.49*hook;
 const sweep=4*u*(1-u);
 const arc=sweep*(.38+.86*(motion.cross||0)+2.85*fold+(motion.arc||0))/scale;
 const x=mix(base*Math.cos(a)+glove*Math.cos(b),armLength*Math.cos(reachA)+foreLength*Math.cos(reachB),u);
 const y=mix(base*Math.sin(a)+glove*Math.sin(b),armLength*Math.sin(reachA)+foreLength*Math.sin(reachB),u)+arc;
 const joint=reachTarget(x,y,sleeve,cuff,shoulder,motion.grasp,false,scale);
 const relax=(1-u)**2;
 return {
  lift:joint.lift+relax*motion.shoulder,reach:joint.reach+relax*motion.wrist,
  sleeve,cuff,roll:sweep*(.18-.32*fold)-u*.046*hook
 };
}

// The closer fist starts in front of the ribs. Follow a circular elbow
// path around the near shoulder instead of stretching a strip from the elbow.
export function nearArmAt(arms,motion,scale){
 const {elbow,nearHand,armLength}=arms;
 const u=clamp(motion.inside||0),hook=motion.hook||0,aim=(motion.aim||0)-motion.lean;
 const shoulder={x:elbow.x+2.4/scale,y:elbow.y-armLength*.87};
 const base=angle(elbow,nearHand),a=angle(shoulder,elbow);
 const sleeve=mix(length(shoulder,elbow),armLength,u),cuff=length(elbow,nearHand);
 const x=mix(elbow.x-shoulder.x+cuff*Math.cos(base),armLength*Math.cos(aim+.14+.51*hook)+cuff*Math.cos(aim-.11-.46*hook),u);
 const y=mix(elbow.y-shoulder.y+cuff*Math.sin(base),armLength*Math.sin(aim+.14+.51*hook)+cuff*Math.sin(aim-.11-.46*hook),u)
  +4*u*(1-u)*((motion.arc||0)*.6+1.6*(motion.recoil||0))/scale;
 const joint=reachTarget(x,y,sleeve,cuff,shoulder,motion.grasp,true,scale);
 const lift=mix(a,joint.lift,clamp(u*8));
 const reach=joint.reach+motion.near*(1-u)**2;
 const mid=endpoint(shoulder,lift,sleeve);
 return {shoulder,mid,hand:endpoint(mid,reach,cuff),lift,reach,sleeve,base};
}

function drawGuard(g,rig,centre,torso,motion,scale){
 const {arms,body}=rig;
 g.save();g.translate(torso.x,torso.y);g.rotate(motion.lean);g.translate(-centre.x,-centre.y);
 if(rig.back&&motion.back){
  const {copy,x,y,width}=rig.back,ratio=centre.y/y;
  g.translate(centre.x,centre.y);g.rotate(motion.twist);
  g.scale(-ratio*width*motion.profile,ratio*.97);g.drawImage(copy,-x,-y);
  g.restore();return;
 }
 if(motion.profile!==1){g.translate(centre.x,0);g.scale(motion.profile,1);g.translate(-centre.x,0);}
 if(arms){
  const {shoulder,upper,fore,armLength,foreLength}=arms;
  let {lift,reach,sleeve,cuff,roll}=armAt(arms,motion,scale);
  if(motion.salute){
   const v=motion.salute;
   lift=mix(lift,v.upper,v.weight);reach=mix(reach,v.fore,v.weight);
   sleeve=mix(sleeve,armLength,v.weight);cuff=mix(cuff,foreLength,v.weight);
  }
  if(motion.fall){
   const r=motion.fall;
   const resting=rig.horse?.5:r.rest;
   lift=mix(lift,mix(.61+.43*r.trail-.34*r.curl,r.upper,resting),r.foot);
   reach=mix(reach,mix(-.6+r.fold-1.09*r.curl,r.fore,resting),r.foot);
  }
  // The shoulder blade slides over the ribs before the elbow opens.
  const shift=motion.slide/scale;
  const root={x:shoulder.x+shift,y:shoulder.y-.42*shift};
  const elbow=endpoint(root,lift,sleeve),zero={x:0,y:0};
  const fistScale=mix(cuff/foreLength,1,ease(clamp(motion.punch*2)));
  const fistLength=(foreLength-arms.wristAt)*fistScale;
  const joint=endpoint(elbow,reach,cuff-fistLength);
  if(motion.punch>0||motion.casting){
   const knuckle=endpoint(joint,reach+roll,fistLength),a=motion.lean;
   const x=(knuckle.x-centre.x)*motion.profile,y=knuckle.y-centre.y;
   motion.fist={x:torso.x+x*Math.cos(a)-y*Math.sin(a),y:torso.y+x*Math.sin(a)+y*Math.cos(a)};
  }
  paint(g,upper,zero,root,lift,0,sleeve/armLength);
  if(motion.punch>0){
   paint(g,arms.sleeve,zero,elbow,reach,0,(cuff-fistLength)/arms.wristAt);
   paint(g,arms.glove,{x:arms.wristAt,y:0},joint,reach+roll,0,fistScale);
  }else paint(g,fore,zero,elbow,reach,0,cuff/foreLength);
 }
 const sleeve=motion.fall&&arms?.restArm;
 const turn=sleeve?sleeve.turn*motion.fall.lying:0;
 if(sleeve&&turn){
  const {torso,root}=sleeve;
  g.drawImage(torso.copy,torso.x0,torso.y0);
  paint(g,sleeve.sleeve,root,root,turn);
 }else g.drawImage(body.copy,body.x0,body.y0);
 if(arms){
  const {elbow,nearHand,near,upper,armLength}=arms,u=motion.inside;
  if(u>0){
   const limb=nearArmAt(arms,motion,scale),{mid,hand,lift,reach,sleeve,base}=limb;
   // At rest the shoulder is already painted into the jacket. Reveal the
   // mobile sleeve as its elbow clears the old silhouette.
   g.save();g.globalAlpha*=ease(clamp(u*5));
   paint(g,upper,{x:0,y:0},limb.shoulder,lift,0,sleeve/armLength);
   g.restore();
   paint(g,near,elbow,mid,reach-base);
   const x=(hand.x-centre.x)*motion.profile,y=hand.y-centre.y;
   const wrist={x:torso.x+x*Math.cos(motion.lean)-y*Math.sin(motion.lean),
    y:torso.y+x*Math.sin(motion.lean)+y*Math.cos(motion.lean)};
   // Hand over the charge continuously, even when both palms are visible.
   const far=motion.fist,share=far?ease(clamp(u/(u+motion.punch+.001))):1;
   motion.fist=far?{x:mix(far.x,wrist.x,share),y:mix(far.y,wrist.y,share)}:wrist;
  }else{
   // Let the near forearm settle across the abdomen. Refer to the
   // original wrist direction, which differs on every guard.
   const r=motion.fall;
   const drape=r&&!rig.horse?mix(motion.near,r.handRest-angle(elbow,nearHand),r.armDrop):motion.near;
   const hinge=turn?endpoint(sleeve.root,angle(sleeve.root,elbow)+turn,length(sleeve.root,elbow)):elbow;
   paint(g,near,elbow,hinge,drape);
  }
 }
 g.restore();
}
export function plantAnkle(leg,angle,floor){
 const sin=Math.sin(angle),cos=Math.cos(angle);
 let contact=0;
 for(const pt of leg.sole)contact=Math.max(contact,pt.x*sin+pt.y*cos);
 return floor-contact;
}

// Work in joint space throughout a kick. The thigh leads the heel, the
// shin follows through in a shallow arc, then folds before the leg lowers.
export function kickAt(leg,move,pivot,mid,foot,toe,contact=0){
 const {upper,lower}=leg;
 const u=clamp(move.chamber),e=clamp(move.extension),high=move.high;
 const swivel=move.swivel||0,flex=move.flex||0,back=move.recoil;
 const bend=4*e*(1-e);
 const planted=move.groundKick||0;
 // Raise the knee with a folded shin. When the lower leg swings through,
 // allow the knee to descend a little and the ankle to lag behind it.
 const cock=-.19-.31*high-flex-.13*bend+.09*back+
  planted*(1-e)*(.18+.21*back+move.down*.62);
 const thigh=mix(angle(pivot,mid),cock,u)+u*(.11*e+move.thigh+.038*contact);
 const folded=1.86+move.fold-.08*swivel+.16*planted*(1-e);
 const start=mix(angle(mid,foot),folded,u);
 let shin=mix(start,.16-.57*high+move.down,e)+u*(move.shin+.087*contact);
 // The shin must stay on the flexion side of the knee even for an axe kick.
 const limit=thigh+.097+.063*contact+.065*planted*(1-e);
 shin=mix(shin,Math.max(limit,shin),u);
 const knee=endpoint(pivot,thigh,mix(length(pivot,mid),upper*(1-.09*swivel*(1-e)),u));
 const boot=endpoint(knee,shin,mix(length(mid,foot),lower*(1-.072*swivel*bend),u));
 const ankleTurn=.46+.2*swivel-.24*back;
 const rotation=mix(toe,ankleTurn,u)+u*((-1.05-ankleTurn+move.down)*e+
  move.ankle+.19*bend+.2*planted*(move.through||0));
 return {mid:knee,foot:boot,toe:rotation,thigh,shin};
}

// The ankle travels from flight to a resting heel, then plants before
// the pelvis rises. Only joint angles blend; the bones keep their lengths.
export function fallenLeg(leg,r,pivot,mid,foot,toe,h,scale,horse,i){
 const {upper,lower}=leg,front=horse?i>=2:i===1;
 const leading=front===(r.lead>0);
 const fold=front?r.fold:r.trail;
 const reach=upper+lower;
 const toeAngle=(horse?-.27:-1.07+.44*fold+(front?.52:-.24)*r.release)*(1-r.plant)-.27*r.curl+.17*r.heelKick;
 const sole=leg.sole?.length?plantAnkle(leg,toeAngle,h):h-5.8/scale;
 const floor=horse?h-4.7/scale:mix(h-5.8/scale,sole-(front?0:1.2/scale),r.lying);
 const spread=horse?(front?1:-1):1;
 const extent=horse?.46+.23*fold-.07*r.release:front?r.knee:r.heel;
 const loose=fold*(1-r.plant)+r.tuck*(leading?.28:.5);
 const offset=horse?(front?.82:1.04):1;
 const lie=horse?0:r.lying;
 const span=Math.sqrt(Math.max(1,reach**2-(floor-pivot.y)**2));
 const x=pivot.x+spread*mix(reach,span,lie)*Math.max(.2,extent-.32*r.tuck)*offset;
 const y=floor-(r.curl*(7+16*loose)+r.bounce*6+r.heelKick*(front?1.3:3.3)+r.fling*(leading?21:15))/scale;
 // The back heel may pass under the hip only after it has left the
 // floor. Otherwise the two-bone solution changes sides within one frame.
 const clearance=ease(clamp((floor-pivot.y)*scale/26));
 const set=front||horse?r.plant:r.plant*(.26+.74*clearance);
 const to={x:mix(x,foot.x,set),y:mix(y,foot.y,r.plant)};
 const bend=horse?spread:1;
 const d=Math.max(Math.abs(upper-lower)+.1,Math.min(reach-.01,length(pivot,to)));
 // Keep the rear hooves on the same angular branch as they tuck up.
 const axis=angle(pivot,to);
 const bearing=horse&&!front&&axis<0?axis+tau:axis;
 const a=bearing-bend*Math.acos(Math.max(-1,Math.min(1,(upper*upper+d*d-lower*lower)/(2*upper*d))));
 const b=bearing+bend*Math.acos(Math.max(-1,Math.min(1,(lower*lower+d*d-upper*upper)/(2*lower*d))));
 const w=r.foot;
 const thigh=mix(angle(pivot,mid),a,w),shin=mix(angle(mid,foot),b,w);
 const knee=endpoint(pivot,thigh,mix(length(pivot,mid),upper,w));
 knee.y=Math.min(knee.y,h-3/scale);
 const ankle=endpoint(knee,shin,mix(length(mid,foot),lower,w));
 ankle.y=Math.min(ankle.y,floor+(1-w)*4/scale);
 return {mid:knee,foot:ankle,toe:mix(toe,toeAngle,w)};
}
export function drawFootwork(g,frame,ch,o,pose){
 const attacking=o.state==='attack';
 const style=o.style||styleFor(ch);
 const move=techniqueAt(o.style?o:{...o,style});
 if(attacking&&!move&&pose!==0)return false;

 const rig=frame.rig;if(!rig)return false;
 const {legs,horse}=rig,{h,w,scale}=frame;
 const air=flightAt(o.style?o:{...o,style});
 const age=(o.frame||0)+(o.alpha||0);
 const fall=['airhit','ko','down','getup'].includes(o.state)?fallAt(style.response,o):null;
 const carried=o.state==='held'&&o.grip?carriedAt(o.grip,age,false):
  o.state==='airhit'&&o.throwExit&&age<11?carriedAt(o.throwExit,age,true):null;
 const salute=o.state==='win'?victoryAt(style.response,age):o.show;
 if(fall&&o.carryAir&&o.state==='airhit'){
  const factor=1-ease(clamp(age/7));
  const carried=flightAt({...o,state:'jump',style});
  for(const key of ['air','tuck','reach','sweep','pitch','guard','shoulder','wrist'])air[key]=carried[key]*factor;
 }
 const dir=o.rollDir||1,slip=o.state==='roll'?dodgeAt(style.motion,age,dir):null;
 const evade=slip?.body||0,skip=slip?.skip||0;
 const advance=Math.max(move?.run||0,evade);
 const phase=(o.walkPhase??0)+(move?.steps||0)/strideFor(ch),t=(o.time||0)+(o.alpha||0);
 const walking=o.walkBlend??(o.state==='walk'?1:0);
 const weight=ease(Math.max(0,Math.min(1,walking)));
 const stride=strideFor(ch)/(ch.scale*scale);
 const direction=o.walkDirection??(o.backward?-1:1);
 const motion=stanceAt(style,phase,t,weight,o.guardBlend||0,move,direction);
 const momentum=o.momentum||0;
 motion.dx+=1.3*momentum+(slip?.dx||0);
 motion.sink+=(slip?.sink||0)*(horse?.58:1)-skip;
 motion.lean+=.065*momentum+(slip?.lean||0);
 motion.near+=.24*air.sweep+(slip?.near||0);
 motion.wrist+=air.wrist-.34*air.sweep+(slip?.wrist||0);
 motion.shoulder+=air.shoulder-.28*air.sweep+(slip?.arm||0);
 // Shift onto the bent supporting leg before reaching low. This weight
 // is continuous through a chain, including a crouching jab into a special.
 const low=o.low??(o.crouching||o.state==='crouch'?1:0);
 motion.sink+=low*(horse?6.5:15.5);
 motion.dx-=low*1.45;motion.lean+=low*.16;motion.near-=.18*low;
 motion.shoulder-=.12*low;motion.wrist+=.09*low;
 const impact=o.impact;
 if(impact&&!impact.receiving){
  const {pressure,follow}=impact;
  motion.dx+=1.38*pressure-.62*follow;
  motion.lean+=.036*pressure-.019*follow;
  motion.sink+=.83*follow;
  motion.near-=.12*follow;
  motion.shoulder+=.08*pressure;
 }
 let stagger=0;
 if(o.state==='hit'||o.state==='blockstun'||o.state==='airhit'&&age<7){
  const recoil=recoilAt(style.response,o);
  const receive=fall?.74*(1-ease(clamp(age/7))):1;
  for(const k of ['dx','sink','lean','near','shoulder','wrist','twistStep'])motion[k]+=recoil[k]*receive;
  stagger=recoil.plant*receive;
 }
 if(o.move?.reply&&age<o.move.s){
  const guard=recoilAt(style.response,{...o,state:'blockstun',stun:5});
  const keep=1-ease(clamp(age/o.move.s));
  for(const k of ['dx','sink','lean','near','shoulder','wrist','twistStep'])motion[k]+=guard[k]*keep;
 }
 const spin=move?.spin||0,turn=move?.turn||0,across=Math.cos(turn),depth=Math.sin(turn);
 motion.dx+=(move?.dx||0)+air.direction*air.air*1.1;
 motion.sink+=air.compress+(move?.sink||0);
 motion.lean+=air.pitch+(move?.lean||0);
 motion.near+=air.guard+(move?.guard||0);
 motion.shoulder+=.4*air.load-.41*air.tuck+.24*air.land+(move?.shoulder||0);
 motion.wrist+=.33*air.air-.32*air.land+(move?.wrist||0);
 motion.aim=move?.aim||0;
 motion.hook=move?.hook||0;
 motion.arc=move?.arc||0;
 motion.inside=move?.inside||0;
 motion.cross=move?.cross||0;
 motion.recoil=move?.recoil||0;
 // Shoulders lead the pelvis slightly. Pass through a narrower profile on
 // both sides without dissolving one silhouette into another.
 const shoulders=turn+.24*spin;
 motion.profile=1-.23*spin*Math.sin(shoulders)**2-.055*motion.cross+motion.twistStep-(slip?.turn||0);
 motion.back=spin>.5&&Math.cos(shoulders)<-.08;motion.twist=-.09*depth;
 if(salute){
  motion.salute=salute;
  motion.near=motion.near*(1-salute.weight)+salute.near;
  motion.lean=motion.lean*(1-salute.weight)+salute.lean;
  motion.dx+=salute.dx;motion.sink+=salute.sink;
 }
 if(fall){
  motion.fall=fall;
  // Lower the hip towards the contact plane, not the sprite's bounding box.
  const clearance=horse?10.4:mix(ch.id==='bront'?14:9.5,rig.rest.depth,fall.lying);
  const bed=(h-legs[0].hip.y)*scale-clearance;
  motion.sink=mix(motion.sink,bed,fall.pelvis)+fall.sink;
  motion.dx=motion.dx*(1-fall.weight)+fall.dx;
  motion.lean=motion.lean*(1-fall.weight)+fall.lean;
  // The asymmetrical cape shifts the standing frame's centre away from
  // Nova's spine. Roll her shoulders the remaining distance to the ground.
  if(rig.cape)motion.lean-=.29*fall.pelvis*(1-fall.plant);
  if(!horse)motion.lean=mix(motion.lean,rig.rest.tilt+fall.roll*.24+.044*fall.thump,fall.lying);
  motion.near=motion.near*(1-fall.weight)+fall.near;
  motion.shoulder+=fall.shoulder*(1-fall.foot);motion.wrist+=fall.wrist*(1-fall.foot);
 }
 if(carried){
  for(const k of ['lean','sink','dx','near','shoulder','wrist'])motion[k]=mix(motion[k],carried[k],carried.w);
  motion.profile-=.13*carried.w*carried.curl;
 }
 if(move?.swivel&&!horse){
  motion.dx-=4.3*move.swivel;
  motion.sink+=1.24*move.swivel;
 }
 const {dx,sink,lean}=motion;
 const centre={x:w*.5,y:legs[0].hip.y},torso={x:centre.x+dx/scale,y:centre.y+sink/scale};
 if(attacking&&o.grip){
  const plan=o.grip,progress=clamp((age-o.move.s)/plan.duration);
  const q=holdAt(plan,progress),unit=ch.scale*scale;
  const span=Math.abs(mix(plan.startGap,q.span,q.catchUp));
  const x=(span-5)/unit-frame.offset-torso.x;
  const y=h-(q.height+(plan.low?43:53)*plan.targetScale)/unit-torso.y;
  const c=Math.cos(lean),s=Math.sin(lean);
  motion.grasp={x:centre.x+(x*c+y*s)/motion.profile,y:centre.y+y*c-x*s,
   w:ease(clamp(progress*4))*(1-ease(clamp((progress-.72)/.28)))};
 }
 const ratio=2*ch.scale*scale;
 g.save();g.scale(ratio,ratio);g.translate(frame.offset,-h);
 if(rig.cape){
  const pitch=lean*(fall?.94:.54)+.063*weight*Math.sin(phase*tau-.8)+.018*Math.sin(t*.09);
  if(fall){
   const ground=h+Math.max(0,o.height||0)/(ch.scale*scale);
   // Cloth reaching the floor folds back under the body. Project only
   // the part of the hem beyond the contact line into this shallow fold.
   g.beginPath();g.rect(-2*w,-2*h,5*w,ground+2*h);g.clip();
   g.save();g.translate(0,ground);g.transform(1,0,-.52,-.19,0,0);
   g.translate(0,-ground);
   paint(g,rig.cape,centre,torso,pitch);g.restore();
  }
  paint(g,rig.cape,centre,torso,pitch);
 }
 // Crossing the camera plane changes which leg occludes the other.
 const order=spin&&depth<0?[1,0]:null;
 for(let layer=0;layer<legs.length;layer++){
  const i=order?order[layer]:layer,leg=legs[i];
  const {hip,knee,ankle,upper,lower,bend}=leg;
  const step=stepAt(phase+(horse?[0,.5,.5,0][i]:i*.5),stride,style,i);
  const pivot={x:hip.x+dx/scale,y:hip.y+sink/scale+(hip.x-centre.x)*lean};
  if(fall){
   const offset=hip.x-centre.x;
   const bank=horse?fall.lean*.32:fall.lean;
   pivot.x=torso.x+offset*Math.cos(bank);
   pivot.y=torso.y+offset*Math.sin(bank)*(horse?.4:.37);
  }
  if(spin)pivot.x=mix(pivot.x,torso.x+(hip.x-centre.x)*across,spin);
  const inward=horse?0:(i===0?1:-1)*stride*.052;
  const spread=(horse?0:(i===0?-1:1)*(style.width+(salute?.spread||0))/scale)*(1-air.air);
  // Return the free foot first, keeping the support ankle planted longer.
  const transfer=weight*(1-weight);
  const stepWeight=Math.max(weight+transfer*(.36-.86*step.lift),advance);
  const pivotHeel=!horse&&i===0?(motion.cross+(move?.plant||0))*(1-air.air):0;
  let foot={x:ankle.x+spread+(step.x+inward)*stepWeight+1.5*pivotHeel/scale,
   y:ankle.y-(stepWeight*step.lift*(style.lift+advance*2)+1.23*pivotHeel)/scale};
  if(o.show){
   const front=horse?(i===0||i===3):i===1;
   foot.x+=(front?o.show.lead:o.show.rear)/ch.scale/scale;
   foot.y-=(front?o.show.leadLift:o.show.rearLift)/ch.scale/scale;
  }
  if(stagger&&!horse){
   foot.x+=(i===0?-3.2:.9)*stagger/scale;
   if(i===1)foot.y-=stagger*1.3/scale;
  }
  if(salute&&i===0)foot.y-=salute.heel/scale;
  if(slip){
   const front=(i>=legs.length/2)===(dir>0);
   const bend=front?slip.lead:slip.late;
   foot.x+=dir*(front?1:-1)*bend*style.motion.swivel*3.2/scale;
   foot.y-=(skip*(front?1.38:.92)+bend*evade*1.1)/scale;
  }
  if(move?.swivel&&!horse){
   const u=move.swivel;
   if(i===0){
    // Pivot around the ball of the foot and let the heel lift.
    foot.x+=u*(centre.x-ankle.x)*.34;
    pivot.x-=u*1.35/scale;
   }else{
    pivot.x+=u*1.54/scale;
    pivot.y-=u*1.16/scale;
   }
  }
  if(move?.advance&&!horse){
   const plant=move.advance/ch.scale/scale;
   foot.x+=i?plant*.27:-plant*.68;
   if(i===0)foot.y-=Math.sin(clamp(move.advance/8)*Math.PI)*1.25/scale;
  }
  const roll=.15*pivotHeel+(i===0&&!horse?.16*(move?.swivel||0):0);
  // Keep the pivot on the ball of the foot as the hip turns. The rear
  // ankle follows an arc around a fixed toe instead of sliding forward.
  if(i===0&&!horse&&move?.groundKick&&leg.sole.length){
   const tip=leg.sole[leg.sole.length-1];
   // Close the stance during preparation, before the knee is high.
   const gather=(centre.x-ankle.x)*(.41+.1*move.swivel)*(1-low);
   const pivotX=ankle.x+gather+tip.x*(1-Math.cos(roll))+tip.y*Math.sin(roll);
   foot.x=mix(foot.x,pivotX,move.groundKick);
  }
  if(i===0&&!horse&&leg.sole.length&&roll>0){
   const load=ease(clamp(roll*10))*(1-stepWeight*step.lift)*(1-air.air);
   foot.y=mix(foot.y,plantAnkle(leg,roll,h),clamp(load));
  }
  if(spin&&i===0)foot.x=mix(foot.x,centre.x-(3+across*3)/scale,spin);
  if(move?.down&&o.move?.pose?.[1]==='slide'&&i===0)foot.x-=move.chamber*10/scale;
  const fold=kneeAt(pivot,foot,upper,lower,bend),fwd=i===legs.length-1;
  const guide={x:knee.x+(foot.x-ankle.x)*.51+(pivot.x-hip.x)*.49,
               y:knee.y+(foot.y-ankle.y)*.5+(pivot.y-hip.y)*.5};
  const flex=horse?.4:fwd?.56:bend<0?.12:.35;
  let mid={x:mix(guide.x,fold.x,flex)+step.lift*weight*.6/scale,y:mix(guide.y,fold.y,flex)};
  let toe=step.roll*stepWeight*mix(direction,1,advance)+.16*depth*spin+roll;
  if(i===0&&!horse&&move?.swivel){
   const plant=move.groundKick||0;
   mid.x=mix(mid.x,fold.x,.57*move.swivel);
   mid.x+=plant*(1.9+1.25*(move.through||0))/scale;
   mid.y=mix(mid.y,fold.y,.57*move.swivel);
  }
  // Compress against the planted ankle, then free the two knees at
  // different rates. The rear heel comes up behind the pelvis at the apex.
  const compression=clamp(air.compress/7+(move?.sink||0)/12+evade+low+stagger+(salute?.sink||0)/12+(fall?.press||0));
  if(compression>0&&!horse){
   const bendKnee=kneeAt(pivot,foot,upper,lower,fwd?1:bend);
   mid.x=mix(mid.x,bendKnee.x,compression*.72);mid.y=mix(mid.y,bendKnee.y,compression*.72);
  }
  if(air.air){
   const lead=horse?i>=2:fwd;
   const phase=clamp(.4*air.tuck+.6*air.reach);
   const a=lead?mix(.79,air.knee,phase):mix(1.75,air.trail,phase);
   const b=lead?mix(1.54,air.shin,phase):mix(1.91,air.heel,phase);
   const u=air.air*(horse?.63:1);
   const floating=endpoint(pivot,a-air.direction*.13,upper);
   const boot=endpoint(floating,b-air.direction*.075,lower);
   mid.x=mix(mid.x,floating.x,u);mid.y=mix(mid.y,floating.y,u);
   foot.x=mix(foot.x,boot.x,u);foot.y=mix(foot.y,boot.y,u);
   toe+=u*(lead?.42+.35*(b-2):.7+.23*(b-2));
  }
  if(horse&&i>=2&&move?.chamber>0){
   // The two front hooves rise from the chest. Keep the rear pair bearing
   // weight and let the far carpus fold under the leading leg.
   const lift=move.chamber,reach=move.extension*(fwd?1:.44);
   const upperEnd=endpoint(pivot,-.06-.48*reach,upper);
   const lowerEnd=endpoint(upperEnd,1.94-2.28*reach,lower);
   mid.x=mix(mid.x,upperEnd.x,lift);mid.y=mix(mid.y,upperEnd.y,lift);
   foot.x=mix(foot.x,lowerEnd.x,lift);foot.y=mix(foot.y,lowerEnd.y,lift);
   toe=mix(toe,.35-1.6*reach,lift);
  }else if(fwd&&move?.chamber>0){
   // Fold at the knee, extend from the hip, then recover in the opposite order.
   // The support leg remains solved against its original ground contact.
   const check=impact&&!impact.receiving?impact.pressure:0;
   const strike=kickAt(leg,move,pivot,mid,foot,toe,check);
   mid=strike.mid;foot=strike.foot;toe=strike.toe;
   if(spin){
    // Project the hip, knee and heel from a circular sweep in depth.
    // Foreshortening is applied independently to each bone.
    // Bring the heel under the knee on the way round, then open at contact.
    const tuck=depth*depth;
    const kneeX=pivot.x+upper*(.94*across+.13*depth),kneeY=pivot.y+upper*(-.23+.24*depth-.27*move.orbitLift-.14*tuck);
    mid.x=mix(mid.x,kneeX,spin);mid.y=mix(mid.y,kneeY,spin);
    foot.x=mix(foot.x,kneeX+lower*((.96-.25*tuck)*across-.21*depth),spin);
    foot.y=mix(foot.y,kneeY+lower*(-.2*across+.42*depth+.09-.3*move.orbitLift+.42*tuck),spin);
    toe=mix(toe,-1.03*across+.33*depth-.21*move.orbitLift,spin);
   }
  }
  if(salute?.knee&&(horse?i>=2:fwd)){
   const u=salute.knee*(horse&&i===2?.76:1);
   const a=mix(angle(pivot,mid),horse?-.45:ch.id==='riley'?.1:-.39,u);
   const b=mix(angle(mid,foot),horse?2.45:2.33,u);
   mid=endpoint(pivot,a,mix(length(pivot,mid),upper,u));
   foot=endpoint(mid,b,mix(length(mid,foot),lower,u));toe+=.65*u;
  }
  if(fall){
   const limb=fallenLeg(leg,fall,pivot,mid,foot,toe,h,scale,horse,i);
   mid=limb.mid;foot=limb.foot;toe=limb.toe;
  }
  if(carried?.leg){
   // Fold the leading knee first while the other heel trails the arc.
   const u=carried.leg,front=horse?i>=2:i===1;
   const arc=carried.curl*(front?1.36:.73),kick=carried.cast;
   const target=horse?(front?.64:2.41):1.55-(arc+(front?.51:.23)*kick)*(1-.66*carried.turn);
   const shin=horse?(front?1.97:1.28):1.68+(front?.84:.43)*carried.curl-.62*kick;
   const a=mix(angle(pivot,mid),target,u),b=mix(angle(mid,foot),shin,u);
   const upperLen=mix(length(pivot,mid),upper,u),lowerLen=mix(length(mid,foot),lower,u);
   mid=endpoint(pivot,a,upperLen);foot=endpoint(mid,b,lowerLen);toe-=u*(front?.68:.28);
  }
  if(fwd&&move?.chamber)motion.foot=foot;
  const shinAngle=angle(knee,ankle),thighAngle=angle(hip,knee);
  paint(g,leg.shin,knee,mid,angle(mid,foot)-shinAngle,shinAngle,length(mid,foot)/lower);
  if(spin&&fwd&&across<0){
   g.save();g.translate(foot.x,foot.y);g.scale(-1,1);
   paint(g,leg.shoe,ankle,{x:0,y:0},-toe);g.restore();
  }else paint(g,leg.shoe,ankle,foot,toe);
  paint(g,leg.thigh,hip,pivot,angle(pivot,mid)-thighAngle,thighAngle,length(pivot,mid)/upper);
 }
 motion.slide=(move?.slide||0)+.93*motion.punch;
 if(impact&&!impact.receiving){
  motion.slide-=.92*impact.pressure*motion.punch;
  motion.hook+=.13*impact.pressure*motion.punch;
 }
 motion.casting=o.move?.type==='proj';
 // Clip the last loose edge of cloth at the stage plane. Do not
 // impose a floor on poses that are still travelling through the air.
 if(fall&&fall.lying>0){
  const ground=h+Math.max(0,o.height||0)/(ch.scale*scale);
  g.beginPath();g.rect(-2*w,-2*h,5*w,ground+2*h);g.clip();
 }
 drawGuard(g,rig,centre,torso,motion,scale);
 if(o.move&&attacking){
  const kick=o.move.limb?.startsWith('f')||['clk','chk'].includes(o.move.pose?.[1]);
  const pt=o.move.type?(motion.foot||motion.fist):kick?motion.foot:motion.fist;
  if(pt){
   const toeReach=kick&&!o.move.type?4.6*ch.scale:0;
   o.contact={x:(pt.x+frame.offset)*ratio*.5+toeReach,y:(pt.y-h)*ratio*.5};
  }
 }
 g.restore();return true;
}
