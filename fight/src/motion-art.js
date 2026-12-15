/** Continuous pose blending with a deformable texture mesh, rather than hard atlas swaps. */
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
// Head, shoulders, hands, pelvis, knees and ankles, in each pose's local frame.
const BONES=[
 [[.52,.11],[.49,.27],[.72,.35],[.38,.36],[.48,.57],[.31,.75],[.69,.75],[.19,.97],[.82,.97]],
 [[.52,.11],[.49,.27],[.73,.34],[.39,.35],[.49,.57],[.32,.75],[.68,.75],[.19,.97],[.82,.97]],
 [[.47,.11],[.46,.27],[.68,.37],[.36,.40],[.47,.56],[.62,.75],[.32,.77],[.90,.97],[.13,.97]],
 [[.50,.11],[.51,.27],[.76,.39],[.37,.35],[.52,.56],[.62,.74],[.45,.75],[.66,.97],[.44,.95]],
 [[.53,.16],[.51,.37],[.76,.47],[.39,.50],[.48,.71],[.70,.67],[.29,.72],[.72,.97],[.20,.96]],
 [[.50,.14],[.46,.33],[.75,.46],[.35,.46],[.47,.63],[.71,.62],[.35,.69],[.45,.92],[.32,.94]],
 [[.54,.12],[.50,.29],[.76,.42],[.25,.41],[.49,.59],[.28,.77],[.71,.78],[.12,.97],[.87,.97]],
 [[.43,.14],[.44,.29],[.96,.28],[.28,.45],[.43,.59],[.27,.79],[.66,.78],[.10,.97],[.83,.97]],
 [[.45,.11],[.44,.28],[.66,.34],[.31,.39],[.44,.53],[.68,.48],[.40,.74],[.62,.66],[.40,.97]],
 [[.28,.12],[.28,.30],[.57,.37],[.20,.40],[.33,.55],[.66,.37],[.29,.76],[.97,.30],[.21,.97]],
 [[.48,.25],[.47,.37],[.67,.04],[.31,.49],[.47,.65],[.28,.81],[.70,.81],[.12,.97],[.85,.97]],
 [[.40,.14],[.41,.30],[.95,.36],[.88,.41],[.43,.59],[.26,.79],[.72,.80],[.09,.97],[.89,.97]],
 [[.40,.11],[.43,.30],[.71,.46],[.34,.40],[.56,.59],[.54,.80],[.76,.77],[.39,.97],[.88,.97]],
 [[.12,.46],[.26,.56],[.43,.63],[.30,.72],[.52,.61],[.71,.58],[.72,.76],[.95,.64],[.96,.85]],
 [[.47,.27],[.47,.41],[.57,.04],[.71,.55],[.47,.68],[.34,.82],[.64,.82],[.22,.97],[.77,.97]],
 [[.45,.13],[.45,.31],[.59,.18],[.67,.20],[.46,.60],[.30,.78],[.69,.78],[.17,.97],[.84,.97]]
];
export function posePlan(o={}) {
 const t=(o.time||0)+(o.alpha||0),f=(o.frame||0)+(o.alpha||0),s=o.state,m=o.move;
 if(!s||s==='idle'){const k=.5+.5*Math.sin(t*.075);return [0,1,k];}
 if(s==='walk'||s==='dash'||s==='backdash'){const cycle=(o.walkPhase??t*.04)*4,frames=[0,2,0,3];const i=Math.floor(cycle),k=smooth(cycle-i);return [frames[((i%4)+4)%4],frames[((i+1)%4+4)%4],k];}
 if(s==='crouch'||s==='prejump')return [0,4,smooth(f/(s==='prejump'?3:7))];
 if(s==='jump')return [5,8,.12+.12*Math.sin(t*.1)];
 if(s==='blockstun')return [0,15,smooth(f/3)];
 if(s==='hit'||s==='airhit')return [12,12,0];
 if(s==='down'||s==='ko')return [13,13,0];
 if(s==='getup')return f<9?[13,4,smooth(f/9)]:[4,0,smooth((f-9)/12)];
 if(s==='win')return [0,14,smooth(f/18)];
 if(s==='attack'&&m){
  if(m.type==='buff')return [0,m.heal?14:15,smooth(f/Math.max(1,m.s))];
  const kick=m.limb==='ff'||m.limb==='fb'||m.btn==='k';
  const wind=kick?8:6,strike=m.type==='proj'||m.type==='tele'||m.throw?11:m.type==='rise'?10:kick?9:7;
  if(o.phase===2)return [strike,0,smooth((o.landProgress??.5))];
  if(f<m.s*.55)return [o.crouching?4:0,wind,smooth(f/Math.max(1,m.s*.55))];
  if(f<m.s+2)return [wind,strike,smooth((f-m.s*.55)/Math.max(1,m.s*.45+2))];
  const active=m.a||m.dur?.[o.strong||0]||10;
  if(f>=m.s+active)return [strike,o.crouching?4:0,smooth((f-m.s-active)/Math.max(1,m.r))];
  return [strike,strike,0];
 }
 return [0,0,0];
}
function triangle(g,img,src,dst) {
 const [a,b,c]=src,[p,q,r]=dst,den=a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]);
 if(Math.abs(den)<.001)return;
 const coeff=v=>[(v[0]*(b[1]-c[1])+v[1]*(c[1]-a[1])+v[2]*(a[1]-b[1]))/den,(v[0]*(c[0]-b[0])+v[1]*(a[0]-c[0])+v[2]*(b[0]-a[0]))/den,(v[0]*(b[0]*c[1]-c[0]*b[1])+v[1]*(c[0]*a[1]-a[0]*c[1])+v[2]*(a[0]*b[1]-b[0]*a[1]))/den];
 const x=coeff([p[0],q[0],r[0]]),y=coeff([p[1],q[1],r[1]]);
 g.save();g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.lineTo(r[0],r[1]);g.closePath();g.clip();g.transform(x[0],y[0],x[1],y[1],x[2],y[2]);g.drawImage(img,0,0);g.restore();
}
export function drawMorphed(g,frame,index,target,rect,opacity=1,organic=true) {
 if(opacity<.004)return;
 g.save();g.globalAlpha*=opacity;
 if(!organic){g.drawImage(frame.c,frame.x0,frame.y0,frame.w,frame.h,rect.x,rect.y,rect.w,rect.h);g.restore();return;}
 const anchors=BONES[index],nx=5,ny=8,points=[];
 for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
  const u=x/nx,v=y/ny;let dx=0,dy=0,weight=0;
  for(let i=0;i<anchors.length;i++){const a=anchors[i],w=Math.exp(-((u-a[0])**2+(v-a[1])**2)/.042);dx+=(target[i][0]-a[0])*w;dy+=(target[i][1]-a[1])*w;weight+=w;}
  points.push({s:[frame.x0+u*frame.w,frame.y0+v*frame.h],d:[rect.x+(u+dx/Math.max(.15,weight))*rect.w,rect.y+(v+dy/Math.max(.15,weight))*rect.h]});
 }
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=points[y*(nx+1)+x],b=points[y*(nx+1)+x+1],c=points[(y+1)*(nx+1)+x],d=points[(y+1)*(nx+1)+x+1];triangle(g,frame.c,[a.s,b.s,c.s],[a.d,b.d,c.d]);triangle(g,frame.c,[b.s,d.s,c.s],[b.d,d.d,c.d]);}
 g.restore();
}
export function mixedBones(a,b,k){return BONES[a].map((p,i)=>[p[0]+(BONES[b][i][0]-p[0])*k,p[1]+(BONES[b][i][1]-p[1])*k]);}
