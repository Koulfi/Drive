import {guardAt,keepBody,normalKind,releaseAt,splitGuard,strikeAt} from './guard.js';
/** Fighting shuffle. Stride and contact are in world units, independent of display Hz. */
const tau=2*Math.PI;
const ease=u=>u*u*(3-2*u);
const wrap=p=>p-Math.floor(p);
const mix=(a,b,k)=>a+(b-a)*k;
export const strideFor=ch=>ch.scale*(ch.id==='chiron'?34:29);
export function stepAt(phase,stride){
 const u=wrap(phase),v=Math.max(0,2*u-1);
 // During stance the contact point moves back by exactly the distance travelled.
 // Swing starts and ends at the same velocity as stance, even when walking backwards.
 return {x:stride*(.25-u+ease(v)),lift:Math.sin(Math.PI*v)**2,planted:u<=.5};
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
export function makeRig(frame,id,strike){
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
 return {legs,body,cape,arms:splitGuard(frame,body,id,strike),horse};
}
function paint(g,part,pivot,pos,rotation=0,axis=0,projection=1){
 g.save();g.translate(pos.x,pos.y);g.rotate(rotation);
 if(projection!==1){
  g.rotate(axis);g.scale(projection,1);g.rotate(-axis);
 }
 g.drawImage(part.copy,part.x0-pivot.x,part.y0-pivot.y);g.restore();
}
const endpoint=(p,a,r)=>({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r});
function drawGuard(g,rig,centre,torso,motion,scale){
 const {arms,body}=rig;
 g.save();g.translate(torso.x,torso.y);g.rotate(motion.lean);g.translate(-centre.x,-centre.y);
 if(arms){
  const {shoulder,far,hand,upper,fore,armLength,foreLength}=arms;
  const a=angle(shoulder,far),b=angle(far,hand),u=motion.punch;
  const lift=mix(a+motion.shoulder,-.02-motion.lean,u);
  const reach=mix(b+motion.wrist,-.09-motion.lean,u);
  const sleeve=mix(length(shoulder,far),armLength,u);
  const cuff=mix(Math.max(.69*foreLength,length(far,hand)+2.25/scale),foreLength,u);
  const elbow=endpoint(shoulder,lift,sleeve),zero={x:0,y:0};
  paint(g,upper,zero,shoulder,lift,0,sleeve/armLength);
  paint(g,fore,zero,elbow,reach,0,cuff/foreLength);
 }
 g.drawImage(body.copy,body.x0,body.y0);
 if(arms)paint(g,arms.near,arms.elbow,arms.elbow,motion.near);
 g.restore();
}
export function drawFootwork(g,frame,ch,o,pose){
 const attacking=o.state==='attack',kind=attacking&&normalKind(o.move);
 const f=Math.max(0,(o.frame||0)+(o.alpha||0));
 const comingFromHit=attacking&&o.link&&f<Math.min(4,o.move.s*.55);
 if(attacking&&(o.phase===2||(!kind&&pose!==0&&!comingFromHit)))return false;
 if(ch.id==='chiron'&&(kind==='hk'||kind==='lk'))return false;
 const rig=frame.rig;if(!rig)return false;
 const {legs,horse}=rig,{h,w,scale}=frame;
 const phase=o.walkPhase??0,t=(o.time||0)+(o.alpha||0);
 const walking=o.walkBlend??(o.state==='walk'?1:0),weight=ease(Math.max(0,Math.min(1,walking)));
 const stride=strideFor(ch)/(ch.scale*scale);
 const move=kind?strikeAt(o.move,f,o.link):comingFromHit?releaseAt(o.link,f,o.move.s):null;
 const motion=guardAt(phase,t,weight,o.backward,move,o.walkDirection);
 const {dx,sink,lean}=motion;
 const centre={x:w*.5,y:legs[0].hip.y},torso={x:centre.x+dx/scale,y:centre.y+sink/scale};
 const ratio=2*ch.scale*scale;
 g.save();g.scale(ratio,ratio);g.translate(frame.offset,-h);
 if(rig.cape)paint(g,rig.cape,centre,torso,lean*.54+.063*weight*Math.sin(phase*tau-.8)+.018*Math.sin(t*.09));
 for(const [i,leg] of legs.entries()){
  const {hip,knee,ankle,upper,lower,bend}=leg;
  const step=stepAt(phase+(horse?[0,.5,.75,.25][i]:i*.5),stride);
  const pivot={x:hip.x+dx/scale,y:hip.y+sink/scale+(hip.x-centre.x)*lean};
  const inward=horse?0:(i===0?1:-1)*stride*.071;
  let foot={x:ankle.x+(step.x+inward)*weight,y:ankle.y-weight*step.lift*(horse?2.45:3.1)/scale};
  const fold=kneeAt(pivot,foot,upper,lower,bend),fwd=i===legs.length-1;
  const guide={x:knee.x+(foot.x-ankle.x)*.51+(pivot.x-hip.x)*.49,
               y:knee.y+(foot.y-ankle.y)*.5+(pivot.y-hip.y)*.5};
  const flex=horse?.4:fwd?.56:bend<0?.12:.35;
  let mid={x:mix(guide.x,fold.x,flex)+step.lift*weight*.6/scale,y:mix(guide.y,fold.y,flex)};
  let toe=step.lift*weight*(o.backward?-.08:.085);
  if(fwd&&move?.chamber>0){
   // Fold at the knee, extend from the hip, then recover in the opposite order.
   // The support leg remains solved against its original ground contact.
   const {chamber,extension,high}=move;
   const thigh=mix(angle(pivot,mid),-.19-.31*high,chamber)+.11*extension;
   const calf=mix(angle(mid,foot),1.88,chamber);
   const shin=mix(calf,.16-.57*high,extension);
   mid=endpoint(pivot,thigh,mix(length(pivot,mid),upper,chamber));
   foot=endpoint(mid,shin,mix(length(mid,foot),lower,chamber));
   toe+=.77*chamber-1.82*extension;
  }
  const shinAngle=angle(knee,ankle),thighAngle=angle(hip,knee);
  paint(g,leg.shin,knee,mid,angle(mid,foot)-shinAngle,shinAngle,length(mid,foot)/lower);
  paint(g,leg.shoe,ankle,foot,toe);
  paint(g,leg.thigh,hip,pivot,angle(pivot,mid)-thighAngle,thighAngle,length(pivot,mid)/upper);
 }
 drawGuard(g,rig,centre,torso,motion,scale);
 g.restore();return true;
}
