/**
 * Anatomical landmarks measured on the neutral guard, in the same 92-unit
 * reference space as art.js. Each row describes the visible elbow, knuckles
 * and sleeve radius, then the opposite shoulder, elbow, hand and cuff.
 * The last two values bound the outside hand (microphone, flask, gloves).
 */
export const guards={
 akio:     [-10,  32,   4,  23,  3.8,   8,  21,  15,  32,  17,  21,  3.8,  12,  16],
 shen:     [-15,  34,   1,  29,  3.8,   9,  21,  14,  34,  15,  23,  3.6,  11,  18],
 jules:    [ -8,  31,   7,  21,  3.4,   9,  20,  17,  32,  19,  21,  3.6,  14,  16],
 deon:     [-11,  31,   5,  19,  3.8,   7,  19,  13,  30,  14,  18,  3.5,  10,  14],
 kage:     [ -6,  30,   8,  21,  3.7,   9,  20,  15,  31,  18,  21,  3.3,  14,  16],
 aran:     [ -6,  28,   8,  18,  3.6,   8,  20,  12,  29,  16,  17,  3.2,  12,  13],
 victor:   [-10,  32,   5,  22,  3.5,   8,  21,  17,  32,  20,  20,  3.8,  15,  15],
 nova:     [  0,  28,  12,  20, 3.65,  14,  21,  21,  28,  24,  18,  3.5,  19,  13],
 orion:    [ -9,  31,   6,  24,  4.7,  10,  21,  18,  30,  22,  18,  4.6,  16,  13],
 elise:    [-14,  32,  -3,  23,  2.9,   6,  20,  14,  30,  19,  16,  2.8,  15,  11],
 ace:      [-12,  31,   2,  29,  3.0,   6,  21,  11,  31,  16,  28,  2.8,  12,  24],
 iris:     [ -8,  32,   3,  22,  3.6,   9,  21,  16,  31,  22,  20,  4.1,  17,  10],
 volt:     [-12,  34,   2,  28,  3.8,  10,  25,  15,  34,  20,  23,  3.7,  15,  18],
 pip:      [-13,  32,   2,  25,  4.1,   9,  21,  14,  32,  18,  18,  3.8,  13,  12],
 razor:    [-12,  32,   3,  24,  3.9,   7,  22,  11,  33,  15,  23,  3.6,  10,  18],
 zeta:     [-13,  31,   3,  24,  3.1,   5,  20,  10,  31,  15,  21,  3.2,  10,  16],
 kick:     [ -9,  33,   5,  21,  3.0,   9,  21,  15,  33,  18,  21,  3.2,  13,  16],
 riley:    [ -7,  31,   3,  23,  3.5,  10,  21,  15,  31,  17,  20,  3.5,  13,  15],
 maya:     [-10,  29,   0,  20,  3.0,   7,  20,  13,  30,  14,  19,  3.1,  10,  15],
 lyra:     [ -6,  32,   7,  23,  3.6,  12,  22,  18,  33,  21,  21,  3.3,  17,  17],
 nyx:      [ -9,  31,   5,  24,  3.0,   7,  20,  12,  31,  13,  19,  3.3,   9,  15],
 scarlet:  [-12,  32,   1,  22,  3.0,   7,  20,  12,  30,  16,  18,  2.9,  12,  14],
 diya:     [ -6,  31,   6,  21,  3.3,   8,  20,  16,  30,  16,  16,  3.0,  12,  11],
 amina:    [-12,  33,   2,  26,  3.3,   8,  23,  16,  33,  16,  21,  3.2,  12,  16],
 pixel:    [-12,  32,   1,  23,  3.2,   8,  21,  14,  31,  17,  20,  3.3,  13,  15],
 ada:      [ -9,  34,   4,  24,  3.2,   7,  22,  12,  33,  16,  22,  3.3,  12,  17],
 verse:    [-13,  30,   0,  26,  3.9,   9,  20,  17,  31,  16,  19,  3.6,  12,  14],
 skye:     [ -4,  32,   7,  24,  3.1,  10,  21,  17,  31,  17,  20,  3.0,  13,  15],
 morrigan: [ -8,  32,   2,  22,  3.1,   8,  21,  16,  30,  16,  18,  3.2,  12,  13],
 nora:     [-10,  31,   3,  22,  3.1,   8,  20,  16,  31,  17,  18,  3.1,  13,  13],
 chiron:   [  6,  29,  19,  21,  3.5,  20,  19,  28,  29,  30,  20,  3.3,  25,  15],
 bront:    [-14,  32,   3,  33,  5.6,  10,  21,  20,  33,  22,  25,  5.2,  15,  20],
};
const mix=(a,b,k)=>a+(b-a)*k;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const ramp=(t,a,b)=>ease((t-a)/(b-a));
const tau=2*Math.PI;
export function releaseAt(from,frame,startup){
 const u=1-ramp(frame,0,Math.min(4,startup*.55));
 const pose={};
 for(const k in from)pose[k]=from[k]*u;
 return pose;
}
export function normalKind(m){
 if(!m||m.type||m.air||m.throw)return null;
 const pose=m.pose?.[1]?.replace(/^c/,'');
 return ['lp','hp','lk','hk'].includes(pose)?pose:null;
}
// Sample one continuous motion, including reversals and cancels. No pose
// snapshots are mixed: the previous strike hands its joint angles to the next.
export function strikeAt(move,f,from=null){
 const kind=normalKind(move),kick=kind==='hk'||kind==='lk',heavy=kind==='hk'||kind==='hp';
 const s=move.s,release=s+move.a,end=release+move.r;
 // The thigh lifts before the shin accelerates. The heel starts
 // travelling back while the hip is still turned toward the opponent.
 const lift=ramp(f,0,s*(kick?.75:.61))*(1-ramp(f,release+move.r*(kick?.29:.21),end));
 // Accelerate into the active frame. The retraction starts with the
 // forearm or heel while the upper arm or thigh is still loaded.
 const reach=ramp(f,s*(kick?.43:.26),s)*(1-ramp(f,kick?s+.38:release-1.25,release+move.r*(kick?.39:.56)));
 const coil=ramp(f,0,s*.36)*(1-ramp(f,s*.36,s));
 const drive=ramp(f,s*.16,s+.5)*(1-ramp(f,release-1,end));
 const power=heavy?1:.74;
 const pose={
  chamber:kick?lift:0, extension:kick?reach:0, high:kind==='hk'?lift:0,
  punch:kick?0:reach, load:coil*power, drive:kick?0:drive*power,
  brace:kick?drive*power:0, recoil:ramp(f,release-1,release+move.r*.35)*(1-ramp(f,release+move.r*.35,end))
 };
 if(from){
  // Same-side chains have to reload, or two consecutive directs look
  // like one long hold. Keep the elbow/knee moving through the link.
  const repeat=kick?from.extension>0:from.punch>0;
  const u=ramp(f,0,Math.min(5,s*(repeat?.42:.84)));
  for(const k in pose)pose[k]=mix(from[k],pose[k],u);
 }
 return pose;
}
export function guardAt(phase,t,weight,backward,attack,direction){
 const a=phase*tau,b=Math.sin(t*.073),c=Math.sin(t*.073-.72);
 const shift=Math.sin(a-.32),roll=Math.cos(a-.24),step=Math.sin(2*a-.52);
 const sign=direction??(backward?-1:1);
 const {chamber=0,brace=0,extension=0,punch=0,load=0,drive=0,recoil=0}=attack||{};
 return {
  dx:weight*(.5*sign+1.12*shift)+.2*b+drive*4.8-load*1.65+brace*2.7,
  sink:weight*(.72+.72*step)+(1-weight)*(.34+.34*b)+1.62*load+drive*.63-brace*1.04+recoil*.62,
  lean:weight*(.031*roll+.027*sign)+(1-weight)*.009*c+drive*.146-load*.044-.095*chamber-.15*extension,
  near:weight*(.232*Math.sin(a-.73)+.059*step)+.045*c-.28*drive+.12*load+.22*brace,
  shoulder:weight*(.156*shift-.044*step)+.025*b+.24*load-.24*brace,
  wrist:weight*(-.235*Math.sin(a-.91)+.065*step)-.05*c-.18*load+.34*brace,
  punch
 };
}

// Build the overlapping sleeve and glove pieces once per fighter. All pixel
// sampling happens here, never in the animation loop.
export function splitGuard(frame,body,id,strike){
 const points=guards[id];if(!points)return null;
 const {w,scale}=frame,k=1/scale,h=body.copy.height;
 const [ex,ey,hx,hy,r,sx,sy,fx,fy,tx,ty,rf,outer,top]=points;
 const pt=(x,y)=>({x:w/2+x*k,y:y*k});
 const elbow=pt(ex,ey),shoulder=pt(sx,sy),far=pt(fx,fy),hand=pt(tx,ty);
 const g=body.copy.getContext('2d',{willReadFrequently:true});
 const source=g.getImageData(0,0,w,h),base=g.getImageData(0,0,w,h),data=source.data;
 const near=g.createImageData(w,h);
 const segment=(x,y,x0,y0,x1,y1)=>clamp(((x-x0)*(x1-x0)+(y-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2));
 const mask=new Uint8Array(w*h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const index=j*w+i,p=index*4;if(!data[p+3])continue;
  const x=(i+.5-w/2)*scale,y=(j+.5)*scale;
  const u=segment(x,y,ex,ey,hx,hy),radius=r*(1-.26*Math.sin(u*Math.PI)+.07*u);
  const dist=Math.hypot(x-mix(ex,hx,u),y-mix(ey,hy,u));
  if(dist<radius){
   near.data.set(data.subarray(p,p+4),p);
   if(u>.08&&dist<radius-.18)mask[index]=1;
   continue;
  }
  // The opposite arm is behind the rib cage. Its hidden sleeve comes
  // from the extended illustration, so opening the guard reveals real cloth.
  const inside=mix(sx+.6,sx-1.6,ramp(y,sy,fy+2));
  if(y>=top&&y<=fy+rf+3&&x>=mix(outer,inside,ramp(y,sy-2,sy+3)))base.data[p+3]=0;
 }
 // Reconstruct only the strip of fabric occluded by the near forearm.
 // Interpolate neighbouring cloth samples along the short axis of the sleeve.
 for(let x=0;x<w;x++)for(let y=0;y<h;y++){
  if(!mask[y*w+x])continue;
  const start=y;while(y<h&&mask[y*w+x])y++;
  const a=4*(Math.max(0,start-1)*w+x),b=4*(Math.min(h-1,y)*w+x);
  for(let j=start;j<y;j++){
   const p=(j*w+x)*4,u=(j-start+1)/(y-start+1);
   for(let c=0;c<3;c++)base.data[p+c]=mix(data[a+c],data[b+c],u)*.88;
   base.data[p+3]=Math.max(data[a+3],data[b+3]);
  }
 }
 keepBody(base);g.putImageData(base,0,0);
 function crop(tile){
  let x0=w,x1=0,y0=h,y1=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(tile.data[(y*w+x)*4+3]){
   x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
  }
  const copy=document.createElement('canvas');
  copy.width=Math.max(1,x1-x0+1);copy.height=Math.max(1,y1-y0+1);
  copy.getContext('2d').putImageData(tile,-x0,-y0);
  return {copy,x0,y0};
 }
 // The standing upper sleeve protrudes behind the back. Split it at
 // the shoulder so it can fold over the ribs during a fall. The two
 // layers are identical to the original silhouette at zero rotation.
 let restArm=null;
 if(id!=='chiron'){
  const torso=g.getImageData(0,0,w,h),sleeve=g.createImageData(w,h);
  const ax=ex+2.7,ay=ey-12.5;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const at=(j*w+i)*4;if(!base.data[at+3])continue;
   const x=(i+.5-w/2)*scale,y=(j+.5)*scale;
   if(y<ay-2.4||y>ey+r+.95||x>ex+r+3.1)continue;
   const u=segment(x,y,ax,ay,ex,ey);
   const d=Math.hypot(x-mix(ax,ex,u),y-mix(ay,ey,u));
   if(d<r+2.4||x<ex&&y>=ay){
    sleeve.data.set(base.data.subarray(at,at+4),at);
    if(y>=ay+.72&&x<Math.min(-5.65,ex+r*.74)&&d>1.8)torso.data[at+3]=0;
   }
  }
  restArm={torso:crop(torso),sleeve:crop(sleeve),root:pt(ax,ay),
   turn:-Math.min(.86,Math.max(.23,(-ex-2)/13))};
 }
 return {restArm,near:crop(near),nearHand:pt(hx,hy),...straightArm(strike,scale,rf,id),shoulder,elbow,far,hand};
}

// The extended direct contains a continuous shoulder-to-fist silhouette.
// Locate its axis from opaque runs in the sleeve and cuff, then split at
// the elbow with overlapping caps. The same two bones also fold into guard.
function straightArm(strike,scale,r,id){
 const {w,h,c}=strike,s=strike.scale;
 const data=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;
 function centreAt(x){
  const column=Math.max(0,Math.min(w-1,Math.round(x))),limit=Math.ceil(h*.55);
  let length=0,mid=h*.23;
  for(let y=0;y<limit;y++){
   if(!data[(y*w+column)*4+3])continue;
   const start=y;while(y<limit&&data[(y*w+column)*4+3])y++;
   if(y-start>length){length=y-start;mid=(start+y)/2;}
  }
  return mid;
 }
 const tip=id==='verse'?5:0;
 const wrist=w-(tip+6)/s,shaft=w-(tip+20)/s;
 const y1=centreAt(shaft),y2=centreAt(wrist);
 const tilt=Math.atan2(y2-y1,wrist-shaft);
 const span=Math.min(w*s*.61, id==='bront'?39:id==='ace'?27:32);
 const half=span*.49,elbowX=w-(span-half+tip)/s;
 const elbowY=y2+(elbowX-wrist)*Math.tan(tilt);
 function bone(front){
  const copy=document.createElement('canvas'),radius=r+1.6;
  const left=front?-r:-half-r,right=front?span-half+tip+2:r;
  const thickness=id==='iris'||id==='verse'?8:radius;
  copy.width=Math.ceil((right-left)/scale);copy.height=Math.ceil(2*thickness/scale);
  const ctx=copy.getContext('2d');
  ctx.translate(-left/scale,thickness/scale);
  ctx.beginPath();
  ctx.rect((front?0:left)/scale,-thickness/scale,(front?right:-left)/scale,2*thickness/scale);
  ctx.moveTo(r/scale,0);ctx.arc(0,0,r/scale,0,2*Math.PI);ctx.clip();
  ctx.rotate(-tilt);
  ctx.drawImage(c,-elbowX*s/scale,-elbowY*s/scale,w*s/scale,h*s/scale);
  return {copy,x0:(left+(front?0:half))/scale,y0:-thickness/scale};
 }
 const fore=bone(true),length=(span-half)/scale;
 // Split along the wrist with overlapping rounded ends. The glove keeps
 // the same size when the forearm turns towards the camera.
 const wristAt=length*.64,cap=Math.min(2.1/scale,length*.14);
 function section(hand){
  const copy=document.createElement('canvas');
  copy.width=fore.copy.width;copy.height=fore.copy.height;
  const g=copy.getContext('2d'),x=wristAt-fore.x0;
  g.beginPath();g.rect(hand?x:0,0,hand?copy.width-x:x,copy.height);
  g.moveTo(x+cap,-fore.y0);g.arc(x,-fore.y0,cap,0,Math.PI*2);g.clip();
  g.drawImage(fore.copy,0,0);
  return {copy,x0:fore.x0,y0:fore.y0};
 }
 return {upper:bone(false),fore,armLength:half/scale,foreLength:length,
  sleeve:section(false),glove:section(true),wristAt};
}

// A sleeve cut can leave isolated fringe pixels. Keep the connected trunk.
export function keepBody({width:w,height:h,data}){
 const seen=new Uint16Array(w*h),queue=new Int32Array(w*h);
 let largest=0,label=0,size=0;
 for(let i=0;i<seen.length;i++){
  if(seen[i]||!data[i*4+3])continue;
  let n=1;queue[0]=i;seen[i]=++label;
  for(let k=0;k<n;k++){
   const j=queue[k],x=j%w;
   for(const p of [x?j-1:-1,x<w-1?j+1:-1,j-w,j+w]){
    if(p>=0&&p<seen.length&&!seen[p]&&data[p*4+3]){seen[p]=label;queue[n++]=p;}
   }
  }
  if(n>size){largest=label;size=n;}
 }
 for(let i=0;i<seen.length;i++)if(seen[i]!==largest)data[i*4+3]=0;
}
