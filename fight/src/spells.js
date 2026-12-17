import { contactLight, officeTechnique, signatureProjectile } from './signatures.js';
import { turnAt, attackFrame } from './technique-motion.js';
import { drawAegis } from './aegis.js';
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
 const x=p.x-cam,y=floor-p.y,s=p.m.size||1,t=p.t,d=Math.sign(p.vx)||p.dir||p.o.facing,c=p.o.ch.fx,e=p.m.effect;
 g.save();g.translate(x,y);g.scale(d,1);g.globalCompositeOperation='screen';g.lineCap='round';
 if(signatureProjectile(g,p,low())){g.restore();return;}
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
 }else if(e==='tennis'||e==='ball'){
  orb(g,0,0,14*s,c);g.globalCompositeOperation='source-over';
  if(cinema.props)prop(g,e==='tennis'?6:5,0,0,21*s,t*.21);
  else{g.fillStyle=c[1];g.beginPath();g.arc(0,0,8*s,0,Math.PI*2);g.fill();}
 }else if(e==='earth'&&cinema.vortex){
  element(g,1,1.65+1.15*Math.sin(t*.19),-3,p.m.ground?p.y:17*s,49*s,44*s,1,true,cinema.vortex);
 }else if(e==='earth'){
  g.globalCompositeOperation='source-over';for(let i=0;i<6;i++){const h=(12+Math.sin(t*.3+i)*8+i%2*9)*s;g.fillStyle=i%2?'#d8ac69':'#795133';g.beginPath();g.moveTo(5-i*8,9);g.lineTo(12-i*8,-h);g.lineTo(20-i*8,9);g.fill();}g.globalCompositeOperation='screen';g.strokeStyle=c[1];g.lineWidth=1.5;g.beginPath();g.ellipse(-10,6,35*s,6*s,0,0,Math.PI*2);g.stroke();
 }else if(e==='shield'){
  drawAegis(g,p,low());
 }else{
  orb(g,0,0,18*s,c);for(let i=0;i<3;i++){g.strokeStyle=i%2?c[0]:c[1];g.globalAlpha=.5;g.lineWidth=1.2;g.beginPath();g.ellipse(-i*8,0,(10+i*2)*s,(5+i*3)*s,t*.15+i,0,Math.PI*2);g.stroke();}
 }
 g.restore();
}
/** One effect pass, only while the corresponding limb/technique is active. */
export function drawTechnique(g,f,cam,floor,t,alpha=1){
 const m=f.move;if(f.state!=='attack'||!m||f.hidden||f.phase===2)return;
 const frame=attackFrame(f.f,alpha,m.s),age=frame-m.s-(m.type==='tele'?m.gone:0);
 const active=m.a||m.dur?.[f.strong||0]||(m.type==='buff'?m.r:m.type==='rise'?18:10);
 const office=f.ch.id==='maya'&&!!m.type;
 const charging=m.type==='proj'&&(office||['fire','plasma','lightning','beam','spirit'].includes(m.effect));
 if((age<0&&!charging)||age>active||(m.type==='proj'&&age>3))return;
 const worldX=(f.prevX??f.x)+(f.x-(f.prevX??f.x))*alpha,worldY=(f.prevY??f.y)+(f.y-(f.prevY??f.y))*alpha;
 const x=worldX-cam,y=floor-worldY-45*f.ch.scale,c=f.ch.fx,envelope=Math.min(1,age/2)*Math.min(1,(active-age)/3);
 g.save();g.translate(x,y);g.scale(f.facing,1);g.globalCompositeOperation='screen';g.globalAlpha=Math.max(0,envelope);
 if(office){
  if(m.type!=='proj'||f.f<m.s)officeTechnique(g,m,t,age,f.ch.scale);
 }
 else if(m.type==='proj'){
  if(charging&&age<=0){
   const u=Math.max(0,Math.min(1,frame/Math.max(1,m.s))),r=u*(m.fury?28:16);
   g.globalAlpha=u*.9;
   // Follow the moving wrist or boot, then detach at the projectile's origin.
   const hot=m.effect==='fire',s=f.ch.scale,detach=u**5;
   const hand=f.contact,releaseY=m.ground?9:(m.air?38:m.arc?70:50)*1.15*s;
   const cx=(hand?.x??(8+u*u*26))*(1-detach)+34.5*s*detach;
   const cy=45*s+(hand?.y??(-54*s))*(1-detach)-releaseY*detach;
   if(r>0)castLight(g,cx,cy,r*1.65,hot?burns:ion,.75);
   if(r>0)element(g,hot?1:3,t*.19,cx,cy+(hot?6:0),r*1.3,r*1.4);
  }
 }else if(m.effect==='cyclone'||m.signature==='spin'){
  const r=(m.fury?119:99)*f.ch.scale;
  g.translate(0,-14*(f.style?.motion.sweep||0)*f.ch.scale);
  if(cinema.vortex){
   const u=turnAt(m,age,active);
   g.rotate(Math.sin(u)*.19);
   element(g,0,1.8+1.15*Math.cos(u),3,1,r,r*.68,.76,true,cinema.vortex);
   // The leading edge follows the heel across the near and far arcs.
   for(let i=0;i<12;i++){
    const a=u-.093*i,b=a-.12;
    g.globalAlpha=envelope*(1-i/12)*(.53+.27*Math.sin(a));
    g.strokeStyle=i<3?'#fffbd7':c[1];g.lineWidth=2.2-i*.144;
    g.beginPath();g.moveTo(Math.cos(a)*r*.44,Math.sin(a)*r*.1-4);
    g.lineTo(Math.cos(b)*r*.44,Math.sin(b)*r*.1-4);g.stroke();
   }
   g.globalAlpha=envelope;
   if(m.fury)element(g,0,1.6+Math.sin(u),4,16,r*.82,r*.64,.7,true,cinema.vortex);
  }else{
   g.strokeStyle=c[1];g.lineWidth=1.5;g.beginPath();g.ellipse(6,5,r*.41,r*.16,-.2,age*.4,age*.4+3);g.stroke();
  }
 }else if(m.effect==='fire'){
  const u=Math.min(1,age/Math.max(1,active)),dy=m.type==='rise'?-25-18*u:0;
  const fx=f.contact?.x??23,fy=f.contact?f.contact.y+45*f.ch.scale:dy;
  castLight(g,fx,fy,27,burns,.55);
  element(g,1,t*.23,fx+1,fy+12,30,39);
 }else if(['speed','gravity','comet'].includes(m.effect)){
  if(m.effect==='comet')g.rotate(.85);
  const trail=g.createLinearGradient(-59,0,23,0);
  trail.addColorStop(0,color(c[2],'00'));trail.addColorStop(.58,color(c[1],'8a'));trail.addColorStop(1,color(c[0],'00'));
  g.fillStyle=trail;
  for(let i=0;i<5;i++){
   const h=-23+i*10+Math.sin(age*.31+i)*3.2;
   g.globalAlpha=envelope*(.86-.09*i);
   g.beginPath();g.moveTo(-59,h*1.35);g.quadraticCurveTo(-3,h+7,27,h*.66);
   g.quadraticCurveTo(-9,h,-59,h*1.35);g.fill();
  }
 }else if(m.type){
  contactLight(g,m,c,t,age,active,f.ch.scale);
 }else if(m.trail&&f.contact){
  // The actual animated wrist or ankle anchors the ribbon. A low sweep
  // therefore stays near the ground, regardless of the character's build.
  const kick=m.limb.startsWith('f'),low=m.lvl==='low',upper=m.crouch&&!kick;
  const length=(low?26:kick?21:17)*f.ch.scale,bend=low?-3:upper?8:kick?5:1.6;
  g.translate(f.contact.x,f.contact.y+45*f.ch.scale);
  g.rotate(low?.025:upper?-1.03:m.air?.52:kick?-.38:-.08);
  const trail=g.createLinearGradient(-length,0,4,0);
  trail.addColorStop(0,'#ffefe000');trail.addColorStop(.8,'#ffedced4');trail.addColorStop(1,'#ffffff00');
  g.fillStyle=trail;g.globalAlpha=envelope*.85;
  g.beginPath();g.moveTo(-length,bend);
  g.quadraticCurveTo(-length*.4,-3.1,4,0);
  g.quadraticCurveTo(-length*.36,1.3,-length,bend);g.fill();
 }
 g.restore();
}
