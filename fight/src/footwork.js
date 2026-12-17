import {guardAt,keepBody,splitGuard} from './guard.js';
import {flightAt,techniqueAt} from './technique-motion.js';
import {styleFor} from './styles.js';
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
  g.drawImage(i>=0?legArt:c,0,0);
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
  legs.push({hip,knee,ankle,bend,upper:length(hip,knee),lower:length(knee,ankle),
   thigh:part(i,hipY,kneeY,h*.065,hip,knee),shin:part(i,kneeY,ankleY,h*.047,knee,ankle),shoe:part(i,ankleY,h,h*.032,ankle)});
 }
 const body=part(-1,0,hipY,h*.009);
 return {legs,body,cape,arms:splitGuard(frame,body,id,strike),back:rearView(rear,id),horse};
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
export function armAt(arms,motion,scale){
 const {shoulder,far,hand,armLength,foreLength}=arms;
 const u=clamp(motion.punch),a=angle(shoulder,far),b=angle(far,hand);
 const hook=motion.hook||0;
 const targetA=-.02-motion.lean+.91*motion.aim+.53*hook,targetB=-.09-motion.lean+motion.aim-.47*hook;
 const base=length(shoulder,far),glove=Math.max(.69*foreLength,length(far,hand)+2.25/scale);
 const sleeve=mix(base,armLength,u),cuff=mix(glove,foreLength,u);
 if(!u)return {lift:a+motion.shoulder,reach:b+motion.wrist,sleeve,cuff};
 const arc=4*u*(1-u)*(.32+1.6*motion.cross+1.95*motion.recoil+(motion.arc||0))/scale;
 const x=mix(base*Math.cos(a)+glove*Math.cos(b),armLength*Math.cos(targetA)+foreLength*Math.cos(targetB),u);
 const y=mix(base*Math.sin(a)+glove*Math.sin(b),armLength*Math.sin(targetA)+foreLength*Math.sin(targetB),u)+arc;
 const d=Math.min(sleeve+cuff,Math.max(Math.abs(sleeve-cuff)+.001,Math.hypot(x,y)));
 const axis=Math.atan2(y,x);
 const bend=(r,s)=>Math.acos(Math.max(-1,Math.min(1,(r*r+d*d-s*s)/(2*r*d))));
 // Solve from the calibrated guard. Layer the wind-up on the joints after
 // solving so a tightly folded arm cannot flip across the shoulder.
 const folded=(1-u)**2;
 return {lift:axis+bend(sleeve,cuff)+folded*motion.shoulder,
  reach:axis-bend(cuff,sleeve)+folded*motion.wrist,sleeve,cuff};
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
  const {lift,reach,sleeve,cuff}=armAt(arms,motion,scale);
  const elbow=endpoint(shoulder,lift,sleeve),zero={x:0,y:0};
  if(motion.punch>0||motion.casting){
   const knuckle=endpoint(elbow,reach,cuff),a=motion.lean;
   const x=(knuckle.x-centre.x)*motion.profile,y=knuckle.y-centre.y;
   motion.fist={x:torso.x+x*Math.cos(a)-y*Math.sin(a),y:torso.y+x*Math.sin(a)+y*Math.cos(a)};
  }
  paint(g,upper,zero,shoulder,lift,0,sleeve/armLength);
  paint(g,fore,zero,elbow,reach,0,cuff/foreLength);
 }
 g.drawImage(body.copy,body.x0,body.y0);
 if(arms){
  const {elbow,nearHand,near,upper,armLength}=arms,u=motion.inside;
  if(u>0){
   // The foreground sleeve sweeps across the chest from the existing
   // elbow. Only reveal the section that has moved out of the guard.
   const base=angle(elbow,nearHand);
   const a=mix(base+motion.near,motion.aim-motion.lean-.31*motion.hook,u);
   const end={x:elbow.x+u*armLength*1.14,
    y:elbow.y+u*(motion.aim*9-10+3.1*motion.hook)/scale+4*u*(1-u)*motion.arc/scale};
   const joint={x:elbow.x+u*2/scale,y:elbow.y-8*u/scale};
   paint(g,upper,{x:0,y:0},joint,angle(joint,end),0,length(joint,end)/armLength);
   paint(g,near,elbow,end,a-base);
   const hand=endpoint(end,a,length(elbow,nearHand));
   const x=(hand.x-centre.x)*motion.profile,y=hand.y-centre.y;
   const wrist={x:torso.x+x*Math.cos(motion.lean)-y*Math.sin(motion.lean),
    y:torso.y+x*Math.sin(motion.lean)+y*Math.cos(motion.lean)};
   // Hand over the charge continuously, even when both palms are visible.
   const far=motion.fist,share=far?ease(clamp(u/(u+motion.punch+.001))):1;
   motion.fist=far?{x:mix(far.x,wrist.x,share),y:mix(far.y,wrist.y,share)}:wrist;
  }else paint(g,near,elbow,elbow,motion.near);
 }
 g.restore();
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
 if(o.state==='hit'||o.state==='blockstun'){
  const blocked=o.state==='blockstun',body=o.hitPose==='hitLo'||o.hitPose==='hitC';
  const response=impact?.receiving?impact.absorb:1;
  const absorb=response*ease(clamp((o.stun??6)/6));
  motion.dx-=(blocked?2:3.6)*absorb;
  motion.sink+=(blocked?2.8:body?5.4:1.6)*absorb;
  motion.lean+=(blocked?-.085:body?.25:-.29)*absorb;
  motion.near+=(blocked?-.61:.39)*absorb;
  motion.wrist-=(blocked?.43:.24)*absorb;motion.shoulder+=(blocked?.14:.47)*absorb;
  if(impact?.receiving){
   motion.dx-=1.1*impact.pressure;
   motion.near+=.15*impact.follow;
   motion.wrist-=.14*impact.follow;
  }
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
 const {dx,sink,lean}=motion;
 const centre={x:w*.5,y:legs[0].hip.y},torso={x:centre.x+dx/scale,y:centre.y+sink/scale};
 const ratio=2*ch.scale*scale;
 g.save();g.scale(ratio,ratio);g.translate(frame.offset,-h);
 if(rig.cape)paint(g,rig.cape,centre,torso,lean*.54+.063*weight*Math.sin(phase*tau-.8)+.018*Math.sin(t*.09));
 // Crossing the camera plane changes which leg occludes the other.
 const order=spin&&depth<0?[1,0]:null;
 for(let layer=0;layer<legs.length;layer++){
  const i=order?order[layer]:layer,leg=legs[i];
  const {hip,knee,ankle,upper,lower,bend}=leg;
  const step=stepAt(phase+(horse?[0,.5,.5,0][i]:i*.5),stride,style,i);
  const pivot={x:hip.x+dx/scale,y:hip.y+sink/scale+(hip.x-centre.x)*lean};
  if(spin)pivot.x=mix(pivot.x,torso.x+(hip.x-centre.x)*across,spin);
  const inward=horse?0:(i===0?1:-1)*stride*.052;
  const spread=(horse?0:(i===0?-1:1)*style.width/scale)*(1-air.air);
  // Return the free foot first, keeping the support ankle planted longer.
  const transfer=weight*(1-weight);
  const stepWeight=Math.max(weight+transfer*(.36-.86*step.lift),advance);
  const pivotHeel=!horse&&i===0?(motion.cross+(move?.plant||0))*(1-air.air):0;
  let foot={x:ankle.x+spread+(step.x+inward)*stepWeight+1.5*pivotHeel/scale,
   y:ankle.y-(stepWeight*step.lift*(style.lift+advance*2)+1.23*pivotHeel)/scale};
  if(slip){
   const front=(i>=legs.length/2)===(dir>0);
   const bend=front?slip.lead:slip.late;
   foot.x+=dir*(front?1:-1)*bend*style.motion.swivel*3.2/scale;
   foot.y-=(skip*(front?1.38:.92)+bend*evade*1.1)/scale;
  }
  if(move?.advance&&!horse){
   const plant=move.advance/ch.scale/scale;
   foot.x+=i?plant*.27:-plant*.68;
   if(i===0)foot.y-=Math.sin(clamp(move.advance/8)*Math.PI)*1.25/scale;
  }
  if(spin&&i===0)foot.x=mix(foot.x,centre.x-(3+across*3)/scale,spin);
  if(move?.down&&o.move?.pose?.[1]==='slide'&&i===0)foot.x-=move.chamber*10/scale;
  const fold=kneeAt(pivot,foot,upper,lower,bend),fwd=i===legs.length-1;
  const guide={x:knee.x+(foot.x-ankle.x)*.51+(pivot.x-hip.x)*.49,
               y:knee.y+(foot.y-ankle.y)*.5+(pivot.y-hip.y)*.5};
  const flex=horse?.4:fwd?.56:bend<0?.12:.35;
  let mid={x:mix(guide.x,fold.x,flex)+step.lift*weight*.6/scale,y:mix(guide.y,fold.y,flex)};
  let toe=step.roll*stepWeight*mix(direction,1,advance)+.16*depth*spin+.15*pivotHeel;
  // Compress against the planted ankle, then free the two knees at
  // different rates. The rear heel comes up behind the pelvis at the apex.
  const compression=clamp(air.compress/7+(move?.sink||0)/12+evade+low);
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
   const {chamber,extension,high}=move;
   const thigh=mix(angle(pivot,mid),-.19-.31*high,chamber)+.11*extension+move.thigh;
   const calf=mix(angle(mid,foot),1.88+move.fold,chamber);
   const shin=mix(calf,.16-.57*high+move.down,extension)+move.shin;
   mid=endpoint(pivot,thigh,mix(length(pivot,mid),upper,chamber));
   foot=endpoint(mid,shin,mix(length(mid,foot),lower,chamber));
   toe=mix(toe,.77,chamber)-(1.82-move.down)*extension+move.ankle;
   if(spin){
    // Project the hip, knee and heel from a circular sweep in depth.
    // Foreshortening is applied independently to each bone.
    const kneeX=pivot.x+upper*(.94*across+.13*depth),kneeY=pivot.y+upper*(-.23+.24*depth-.27*move.orbitLift);
    mid.x=mix(mid.x,kneeX,spin);mid.y=mix(mid.y,kneeY,spin);
    foot.x=mix(foot.x,kneeX+lower*(.96*across-.21*depth),spin);
    foot.y=mix(foot.y,kneeY+lower*(-.2*across+.42*depth+.09-.3*move.orbitLift),spin);
    toe=mix(toe,-1.03*across+.33*depth-.21*move.orbitLift,spin);
   }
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
 motion.casting=o.move?.type==='proj';
 drawGuard(g,rig,centre,torso,motion,scale);
 if(o.move?.trail||o.move?.type){
  const pt=o.move.type?(motion.foot||motion.fist):o.move.limb?.startsWith('f')?motion.foot:motion.fist;
  if(pt)o.contact={x:(pt.x+frame.offset)*ratio*.5,y:(pt.y-h)*ratio*.5};
 }
 g.restore();return true;
}
