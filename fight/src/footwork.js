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
export function makeRig(frame,id){
 const {w,h,c}=frame,horse=id==='chiron',count=horse?4:2;
 if(w<12||h<24)return null;
 const data=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;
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
 function part(i,top,bottom,cap){
  const copy=document.createElement('canvas'),y0=Math.max(0,Math.floor(top-cap)),y1=Math.min(h,Math.ceil(bottom+cap));
  const x0=i<0?0:Math.min(...limits[i].subarray(y0,y1)),x1=i<0?w:Math.max(...limits[i+1].subarray(y0,y1));
  copy.width=Math.max(1,x1-x0);copy.height=Math.max(1,y1-y0);
  const g=copy.getContext('2d');g.translate(-x0,-y0);
  if(i>=0){
   g.beginPath();for(let j=y0;j<y1;j++)g.lineTo(limits[i][j],j);
   for(let j=y1-1;j>=y0;j--)g.lineTo(limits[i+1][j],j+1);
   g.closePath();g.clip();
  }
  g.drawImage(c,0,0);return {copy,x0,y0};
 }
 const legs=[];
 for(let i=0;i<count;i++){
  const hip=joint(i,hipY),knee=joint(i,kneeY),ankle=joint(i,ankleY);
  const bend=knee.x>mix(hip.x,ankle.x,(knee.y-hip.y)/(ankle.y-hip.y))?1:-1;
  legs.push({hip,knee,ankle,bend,upper:length(hip,knee),lower:length(knee,ankle),
   thigh:part(i,hipY,kneeY,h*.021),shin:part(i,kneeY,ankleY,h*.011),shoe:part(i,ankleY,h,h*.011)});
 }
 return {legs,body:part(-1,0,hipY,h*.018),horse};
}
function paint(g,part,pivot,pos,rotation=0,axis=0,projection=1){
 g.save();g.translate(pos.x,pos.y);g.rotate(rotation);
 if(projection!==1){
  g.rotate(axis);g.scale(projection,1);g.rotate(-axis);
 }
 g.drawImage(part.copy,part.x0-pivot.x,part.y0-pivot.y);g.restore();
}
export function drawFootwork(g,frame,ch,o){
 const rig=frame.rig??=makeRig(frame,ch.id);if(!rig)return false;
 const {legs,body,horse}=rig,{h,w,scale}=frame;
 const phase=o.walkPhase??0,t=(o.time||0)+(o.alpha||0);
 const walking=o.walkBlend??(o.state==='walk'?1:0),weight=ease(Math.max(0,Math.min(1,walking)));
 const stride=strideFor(ch)/(ch.scale*scale);
 const sway=Math.sin(phase*tau),rise=Math.sin(phase*tau*2);
 const sink=weight*(.67+.55*rise)+(1-weight)*(.12+.12*Math.sin(t*.062));
 const dx=weight*(sway*.7+.4)*(o.backward?-1:1);
 const centre={x:w*.5,y:legs[0].hip.y},torso={x:centre.x+dx/scale,y:centre.y+sink/scale};
 const lean=weight*(.013*sway+(o.backward?-.017:.017))+(1-weight)*Math.sin(t*.037)*.004;
 const ratio=2*ch.scale*scale;
 g.save();g.scale(ratio,ratio);g.translate(frame.offset,-h);
 for(const [i,leg] of legs.entries()){
  const {hip,knee,ankle,upper,lower,bend}=leg;
  const step=stepAt(phase+(horse?[0,.5,.75,.25][i]:i*.5),stride);
  const pivot={x:hip.x+dx/scale,y:hip.y+sink/scale+(hip.x-centre.x)*lean};
  const inward=horse?0:(i===0?1:-1)*stride*.071;
  const foot={x:ankle.x+(step.x+inward)*weight,y:ankle.y-weight*step.lift*(horse?2.45:3.1)/scale};
  // The rear leg flexes partly into depth. Project it onto the side view so
  // bringing the feet closer does not force both knees outwards.
  const fold=kneeAt(pivot,foot,upper,lower,bend),fwd=i===legs.length-1;
  const guide={x:knee.x+(foot.x-ankle.x)*.51+(pivot.x-hip.x)*.49,
               y:knee.y+(foot.y-ankle.y)*.5+(pivot.y-hip.y)*.5};
  const flex=horse?.4:fwd?.56:bend<0?.12:.35;
  const mid={x:mix(guide.x,fold.x,flex)+step.lift*weight*.6/scale,y:mix(guide.y,fold.y,flex)};
  const shinAngle=angle(knee,ankle),thighAngle=angle(hip,knee);
  paint(g,leg.shin,knee,mid,angle(mid,foot)-shinAngle,shinAngle,length(mid,foot)/lower);
  paint(g,leg.shoe,ankle,foot,step.lift*weight*(o.backward?-.08:.085));
  paint(g,leg.thigh,hip,pivot,angle(pivot,mid)-thighAngle,thighAngle,length(pivot,mid)/upper);
 }
 paint(g,body,centre,torso,lean);
 g.restore();return true;
}
