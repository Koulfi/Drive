import { cinema, prop } from './art.js';

const burns=['#fff5b4','#ff9c2c','#f44a13'];
const ion=['#ecffff','#74ceff','#3356fc'];
const low=()=>document.body.classList.contains('reduced-fx');
// Black-backed live-action elements use screen blending. Two neighboring exposures
// share the same centre of combustion, so their apparent speed is frame-rate independent.
function element(g,row,phase,x,y,w,h,opacity=1,once=false,img=cinema.pyro){
 if(!img)return;
 const sw=img.width/4,sh=img.height/4,n=Math.floor(phase),u=phase-n,alpha=g.globalAlpha;
 for(let j=0;j<2;j++){
  const i=once?Math.min(3,n+j):(n+j)%4;
  const weight=j?u:1-u;
  if(weight<.003)continue;
  const offset=img===cinema.vortex?(row===2?.715:row===3?.644:.5):row===0?[.713,.746,.786,.806][i]:.5;
  g.globalAlpha=alpha*opacity*weight;
  g.drawImage(img,sw*i+2,sh*row+2,sw-4,sh-4,x-w*offset,y-h*(row===1?.93:.5),w,h);
 }
 g.globalAlpha=alpha;
}
function ash(g,t,s,count=13){
 g.save();g.scale(s,s);g.lineCap='round';
 for(let i=0;i<count;i++){
  const age=(t*.9+i*19.7)%27,drift=age*(1.3+(i%5)*.24);
  const x=-drift,y=(i%2?-1:1)*(2+i%8)+Math.sin(i*31+age*.16)*age*.23-age*age*.011;
  g.globalAlpha=(1-age/27)*.84;g.strokeStyle=i%3?'#ff8b23':'#fff09a';g.lineWidth=.35+(i%3)*.2;
  g.beginPath();g.moveTo(x,y);g.lineTo(x-1-age*.085,y-.4);g.stroke();
 }
 g.restore();
}
export function thermalImpact(g,e,cam,floor){
 if(!cinema.pyro)return false;
 const a=e.t/e.max,r=(e.big?62:42)*(1+a*.78);
 g.save();g.translate(e.x-cam,floor-e.y);g.globalCompositeOperation='screen';
 g.globalAlpha=Math.max(0,1-a*a);element(g,2,Math.min(3,a*4),0,-a*11,r,r,1,true);
 g.restore();return true;
}
function castLight(g,x,y,r,palette,opacity,stretch=1){
 g.save();g.translate(x,y);g.scale(1,stretch);g.globalAlpha*=opacity;
 const grad=g.createRadialGradient(0,0,0,0,0,r);
 grad.addColorStop(0,palette[1]);grad.addColorStop(.42,palette[2]+'70');grad.addColorStop(1,palette[2]+'00');
 g.fillStyle=grad;g.fillRect(-r,-r,r*2,r*2);g.restore();
}
const color=(c,a='ff')=>(c.length===4?'#'+c.slice(1).split('').map(x=>x+x).join(''):c)+a;
function orb(g,x,y,r,colors){const grad=g.createRadialGradient(x-r*.2,y-r*.2,0,x,y,r);grad.addColorStop(0,colors[0]);grad.addColorStop(.3,colors[1]);grad.addColorStop(.72,color(colors[2],'99'));grad.addColorStop(1,color(colors[2],'00'));g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);}
export function drawSpell(g,p,cam,floor){
 const x=p.x-cam,y=floor-p.y,s=p.m.size||1,t=p.t,d=Math.sign(p.vx)||p.o.facing,c=p.o.ch.fx,e=p.m.effect;
 g.save();g.translate(x,y);g.scale(d,1);g.globalCompositeOperation='screen';g.lineCap='round';
 if(e==='fire'){
  const ground=p.m.ground,flicker=1+Math.sin(t*.47)*.035+Math.cos(t*.32)*.024;
  if(!low()){
   castLight(g,0,p.y,45*s,burns,Math.max(0,1-p.y/135)*.68,.16);
   castLight(g,0,0,42*s,burns,.37*flicker);
   ash(g,t,Math.min(1.45,s));
  }
  if(!cinema.pyro)orb(g,0,0,17*s,burns);
  else if(ground){
   element(g,1,t*.20,0,p.y+1,36*s,36*s*flicker);
   if(!low())element(g,1,1.3+t*.23,-19*s,p.y,23*s,19*s*flicker,.65);
  }else{
   g.rotate(Math.atan2(-p.vy||0,Math.abs(p.vx)||1));
   element(g,0,t*.215,0,0,64*s,64*s*flicker);
  }
 }else if(['lightning','beam','plasma','spirit'].includes(e)){
  if(!low())castLight(g,0,p.y,38*s,ion,.36,.15);
  if(e==='beam'||e==='lightning'){
   const len=e==='beam'?75:47;
   const streak=g.createLinearGradient(-len,0,2,0);
   streak.addColorStop(0,'#487cff00');streak.addColorStop(.75,'#559effad');streak.addColorStop(1,'#eaffff');
   for(let j=0;j<3;j++){
    g.strokeStyle=streak;g.lineWidth=j===0?6*s:1;g.globalAlpha=j?.95:.48;
    g.beginPath();g.moveTo(2,0);
    for(let i=1;i<17;i++)g.lineTo(-i*len/16,Math.sin(t*.7+i*2.7+j*3)*Math.sin(i*7.9)*i*.38*s);
    g.stroke();
   }
  }
  if(cinema.pyro){g.rotate(t*.052);element(g,3,t*.21,0,0,37*s,37*s);}
  else orb(g,2,0,12*s,c);
 }else if(cinema.vortex&&['acid','shadow','gravity','wave'].includes(e)){
  const toxic=e==='acid',phase=Math.min(2.42,t*.33)+.45*Math.sin(t*.21);
  const size=(toxic?40:43)*s;
  if(!low())castLight(g,0,p.y,34*s,toxic?['#fff','#acff42','#358300']:['#fff','#af68ff','#7a33eb'],.35,.17);
  element(g,toxic?2:3,Math.max(0,phase),0,0,size,size,1,true,cinema.vortex);
 }else if(e==='sound'||e==='ribbon'){
  for(let i=0;i<5;i++){const r=(6+i*5+Math.sin(t*.15+i)*2)*s;g.strokeStyle=i%2?c[0]:c[1];g.globalAlpha=1-i*.15;g.lineWidth=(i===0?2.5:1)*s;g.beginPath();if(e==='sound')g.arc(-i*7,0,r,-1.2,1.2);else{g.moveTo(4,0);for(let j=0;j<32;j++)g.lineTo(4-j*2,Math.sin(j*.23+t*.22+i)*r);}g.stroke();}
 }else if(e==='tennis'||e==='ball'){
  orb(g,0,0,14*s,c);g.globalCompositeOperation='source-over';
  if(cinema.props)prop(g,e==='tennis'?6:5,0,0,21*s,t*.21);
  else{g.fillStyle=c[1];g.beginPath();g.arc(0,0,8*s,0,Math.PI*2);g.fill();}
 }else if(e==='blade'){
  g.fillStyle=c[1];g.beginPath();g.moveTo(17*s,0);g.lineTo(-9*s,-3*s);g.lineTo(-5*s,0);g.lineTo(-9*s,3*s);g.closePath();g.fill();g.strokeStyle='#fff';g.lineWidth=.8;g.beginPath();g.moveTo(-10*s,0);g.lineTo(16*s,0);g.stroke();
 }else if(e==='paper'||e==='disc'){
  for(let i=2;i>=0;i--){g.save();g.translate(-i*11,Math.sin(t*.2+i)*4);g.rotate(e==='paper'?Math.sin(t*.2+i)*.6:0);g.globalAlpha=1-i*.25;g.fillStyle=e==='paper'?'#e1fff0':c[1];if(e==='paper'){g.fillRect(-6,-4,12,8);g.fillStyle=c[2];g.fillRect(-3,-2,6,1);}else{g.strokeStyle=c[0];g.lineWidth=2;g.beginPath();g.ellipse(0,0,10*s,4*s,Math.sin(t*.2)*.3,0,Math.PI*2);g.stroke();}g.restore();}
 }else if(e==='earth'&&cinema.vortex){
  element(g,1,1.65+1.15*Math.sin(t*.19),-3,p.m.ground?p.y:17*s,49*s,44*s,1,true,cinema.vortex);
 }else if(e==='earth'){
  g.globalCompositeOperation='source-over';for(let i=0;i<6;i++){const h=(12+Math.sin(t*.3+i)*8+i%2*9)*s;g.fillStyle=i%2?'#d8ac69':'#795133';g.beginPath();g.moveTo(5-i*8,9);g.lineTo(12-i*8,-h);g.lineTo(20-i*8,9);g.fill();}g.globalCompositeOperation='screen';g.strokeStyle=c[1];g.lineWidth=1.5;g.beginPath();g.ellipse(-10,6,35*s,6*s,0,0,Math.PI*2);g.stroke();
 }else if(e==='shield'){
  g.strokeStyle=c[1];g.lineWidth=2.2;g.beginPath();g.ellipse(0,0,11*s,28*s,0,-1.8,1.8);g.stroke();g.strokeStyle=c[0];g.lineWidth=.7;g.beginPath();g.ellipse(3,0,13*s,31*s,0,-1.8,1.8);g.stroke();
 }else if(e==='pixel'){
  for(let i=0;i<13;i++){const xx=-i*3,yy=Math.sin(t*.17+i*2)*9;g.globalAlpha=1-i*.055;g.fillStyle=i%2?c[0]:c[1];g.fillRect(xx,yy,3+i%3,3+i%3);}orb(g,0,0,11*s,c);
 }else if(e==='petal'||e==='confetti'||e==='star'){
  for(let i=0;i<12;i++){const a=i*2.4+t*.12,r=(5+i%4*4)*s;g.save();g.translate(-i*2+Math.cos(a)*r,Math.sin(a)*r);g.rotate(a);g.globalAlpha=.5+i%3*.15;g.fillStyle=i%2?c[0]:c[1];g.beginPath();g.ellipse(0,0,3.8,1.3,0,0,Math.PI*2);g.fill();g.restore();}
 }else{
  orb(g,0,0,18*s,c);for(let i=0;i<3;i++){g.strokeStyle=i%2?c[0]:c[1];g.globalAlpha=.5;g.lineWidth=1.2;g.beginPath();g.ellipse(-i*8,0,(10+i*2)*s,(5+i*3)*s,t*.15+i,0,Math.PI*2);g.stroke();}
 }
 g.restore();
}
/** One effect pass, only while the corresponding limb/technique is active. */
export function drawTechnique(g,f,cam,floor,t,alpha=1){
 const m=f.move;if(f.state!=='attack'||!m||f.hidden||f.phase===2)return;
 const frame=f.f+alpha,age=frame-m.s,active=m.a||m.dur?.[f.strong||0]||10;
 const charging=m.type==='proj'&&['fire','plasma','lightning','beam','spirit'].includes(m.effect);
 if((age<0&&!charging)||age>active||(m.type==='proj'&&age>3))return;
 const worldX=(f.prevX??f.x)+(f.x-(f.prevX??f.x))*alpha,worldY=(f.prevY??f.y)+(f.y-(f.prevY??f.y))*alpha;
 const x=worldX-cam,y=floor-worldY-45*f.ch.scale,c=f.ch.fx,envelope=Math.min(1,age/2)*Math.min(1,(active-age)/3);
 g.save();g.translate(x,y);g.scale(f.facing,1);g.globalCompositeOperation='screen';g.globalAlpha=Math.max(0,envelope);
 if(m.type==='proj'){
  if(charging&&age<=0){
   const u=Math.max(0,Math.min(1,frame/Math.max(1,m.s))),r=u*(m.fury?28:16);
   g.globalAlpha=u*.9;
   const hot=m.effect==='fire',cx=8+u*u*26;
   if(r>0)castLight(g,cx,-9,r*1.65,hot?burns:ion,.75);
   if(r>0)element(g,hot?1:3,t*.19,cx,hot?-3:-9,r*1.3,r*1.4);
  }
 }else if(m.effect==='cyclone'||m.effect==='blade'||m.signature==='spin'){
  const r=(m.fury?119:99)*f.ch.scale;
  if(cinema.vortex){
   const u=age/(m.every||8)*Math.PI*2;
   g.rotate(Math.sin(u)*.115);
   element(g,0,1.8+1.15*Math.cos(u),6,1,r,r*.75,.95,true,cinema.vortex);
   if(m.fury)element(g,0,1.6+Math.sin(u),4,16,r*.82,r*.64,.7,true,cinema.vortex);
  }else{
   g.strokeStyle=c[1];g.lineWidth=1.5;g.beginPath();g.ellipse(6,5,r*.41,r*.16,-.2,age*.4,age*.4+3);g.stroke();
  }
 }else if(m.effect==='fire'){
  const u=Math.min(1,age/Math.max(1,active)),dy=m.type==='rise'?-25-18*u:0;
  castLight(g,23,dy,27,burns,.55);
  element(g,1,t*.23,24,dy+12,30,39);
 }else if(['speed','gravity','comet'].includes(m.effect)){
  for(let i=0;i<3;i++){g.globalAlpha=envelope*(.3-i*.06);g.strokeStyle=c[1];g.lineWidth=1.2-i*.2;g.beginPath();g.moveTo(20,-12+i*11);g.quadraticCurveTo(-12,-12+i*11,-38-i*5,-12+i*11);g.stroke();}
 }else if(m.type==='buff'){
  if(m.heal){g.strokeStyle=c[1];g.lineWidth=1.2;g.beginPath();g.moveTo(-4,-5);g.lineTo(4,-5);g.moveTo(0,-9);g.lineTo(0,-1);g.stroke();}
 }else if(m.trail&&m.limb){
  const kick=m.limb==='ff'||m.limb==='fb',phase=Math.min(1,age/Math.max(1,m.a||8)),cy=kick?0:-15;
  g.strokeStyle=m.type?c[1]:'#fff0cd';g.globalAlpha=envelope*.6;g.lineWidth=1.2;g.beginPath();g.ellipse(5,cy,kick?43:35,kick?20:12,-.2,-1+phase*.6,.2+phase*.6);g.stroke();
 }
 g.restore();
}
