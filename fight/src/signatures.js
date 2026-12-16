/** Solid props are lit in source-over. Only light and atmospheric trails
 * are additive, so paper, vinyl and cloth keep their depth in bright arenas. */
const tau=2*Math.PI;
function tint(c,a){return (c.length===4?'#'+[...c.slice(1)].map(k=>k+k).join(''):c)+a;}
function grad(g,x1,y1,x2,y2,colors){
 const fill=g.createLinearGradient(x1,y1,x2,y2);
 colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));
 return fill;
}
function glow(g,x,y,w,h,c,alpha=1){
 g.save();g.translate(x,y);g.scale(w,h);g.globalCompositeOperation='screen';g.globalAlpha*=alpha;
 const f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,c);f.addColorStop(.31,tint(c,'92'));f.addColorStop(1,tint(c,'00'));
 g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
}
function polygon(g,points,fill){
 g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fillStyle=fill;g.fill();
}
function glint(g,x,y,r,c){
 g.save();g.translate(x,y);g.rotate(.26);
 polygon(g,[[0,-r],[.14*r,-.16*r],[.83*r,0],[.12*r,.1*r],[0,r],[-.12*r,.09*r],[-r,0],[-.14*r,-.15*r]],c);
 g.restore();
}
function sheet(g,x,y,angle,u,size=1,stamp=false){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(size,size*(.18+.82*Math.abs(Math.cos(u))));
 const wave=2.1*Math.sin(u);
 g.globalCompositeOperation='source-over';g.lineJoin='round';
 g.beginPath();g.moveTo(-7,-5);g.quadraticCurveTo(-1,-5+wave,5,-5);
 g.lineTo(7,-3);g.lineTo(7,5);g.quadraticCurveTo(0,5+wave,-7,5);g.closePath();
 g.fillStyle=grad(g,-6,-2,7,3,['#b1b8c2','#f8f0db','#fffdf0','#ded5c0']);g.fill();
 g.lineWidth=.24;g.strokeStyle='#7c6342';g.stroke();
 polygon(g,[[5,-5],[5,-2.8],[7,-3]],'#b79e75');
 g.strokeStyle='#485169bc';g.lineWidth=.34;
 for(let j=0;j<4;j++){
  const y=-2.8+j*1.35;
  g.beginPath();g.moveTo(-5,y);g.quadraticCurveTo(-2,y+wave*.57,j===2?3:1,y+wave*.41);g.stroke();
 }
 if(stamp){
  g.strokeStyle='#c3392e';g.lineWidth=.5;g.beginPath();g.arc(3.2,2.1,1.56,0,tau);g.stroke();
  glint(g,3.2,2.1,1.3,'#b52e28');
 }
 g.restore();
}
function folder(g,t){
 g.save();g.rotate(-.27+.24*Math.sin(t*.19));
 g.globalCompositeOperation='source-over';
 polygon(g,[[-11,-6],[-9,-9],[-3,-9],[-1,-7],[10,-7],[11,7],[-10,7]],
   grad(g,-10,-6,7,7,['#fff3b7','#d68732','#80401b']));
 g.fillStyle='#b72922';g.fillRect(-8.5,-8.6,4.8,1.5);
 sheet(g,0,-1.7,-.08,.22,1.28,true);sheet(g,1,-1.6,.12,.12,1.18,true);
 const flap=.7*Math.sin(t*.31);
 polygon(g,[[-11,.8+flap],[10,-1+flap],[11,7],[-10,7]],grad(g,0,-2,2,7,['#fae097','#e9a443','#98521f']));
 g.strokeStyle='#fff4c4';g.lineWidth=.55;g.beginPath();g.moveTo(-11,.8+flap);g.lineTo(10,-1+flap);g.stroke();
 g.fillStyle='#fff2ca';g.fillRect(-8,2,7,2.3);g.fillStyle='#784c2a';g.fillRect(-7,2.7,5,.55);
 g.restore();
}
function clockFace(g,t,r){
 g.save();g.globalCompositeOperation='source-over';g.scale(r/10,r/10);
 g.beginPath();g.arc(0,0,10,0,tau);
 g.fillStyle=grad(g,-7,-8,7,10,['#513327','#f9de8d','#d17b2c','#fff7ce','#754120']);g.fill();
 g.beginPath();g.arc(0,0,8.35,0,tau);g.fillStyle=grad(g,-4,-8,5,8,['#594245','#291c2c','#694530']);g.fill();
 g.lineCap='round';g.strokeStyle='#ffe2a0';
 for(let i=0;i<12;i++){
  g.rotate(tau/12);g.lineWidth=i%3?.38:.84;
  g.beginPath();g.moveTo(0,-7.3);g.lineTo(0,i%3?-6.5:-5.5);g.stroke();
 }
 for(const [a,len,c] of [[t*.08,4.4,'#ffe0a2'],[t*.38,6,'#ff815e']]){
  g.strokeStyle=c;g.lineWidth=.78;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*len,Math.sin(a)*len);g.stroke();
 }
 glint(g,-5,-8,3.3,'#fff8dd');g.restore();
}
function card(g,t){
 g.save();g.globalCompositeOperation='source-over';g.rotate(t*.125);g.scale(.25+.75*Math.abs(Math.cos(t*.19)),1);
 g.fillStyle=grad(g,-9,-6,8,7,['#b37c41','#fff0bc','#9e7235']);g.beginPath();g.roundRect(-7,-10,14,20,1.4);g.fill();
 g.fillStyle='#1f2234';g.fillRect(-6,-9,12,18);g.strokeStyle='#d5a866';g.lineWidth=.4;g.strokeRect(-5,-8,10,16);
 glint(g,0,0,4.5,'#ffda80');glint(g,4,-6,1.2,'#fff3be');glint(g,-4,6,1.2,'#fff3be');g.restore();
}
function vinyl(g,t,c){
 g.save();g.rotate(.28*Math.sin(t*.21));g.scale(1,.38+.23*(1+Math.cos(t*.15)));
 g.globalCompositeOperation='source-over';g.fillStyle='#0c1020';g.beginPath();g.arc(0,0,12,0,tau);g.fill();
 for(let i=5;i<=12;i++){
  g.strokeStyle=i===12?c[1]:'#93a0c070';g.lineWidth=i===12?.8:.26;g.beginPath();g.arc(0,0,i,0,tau);g.stroke();
 }
 g.rotate(t*.23);g.fillStyle=c[2];g.beginPath();g.arc(0,0,4,0,tau);g.fill();
 for(let i=0;i<2;i++){
  g.rotate(Math.PI);g.fillStyle=grad(g,0,-12,4,-2,['#fff4cfae','#adbded14']);
  g.beginPath();g.arc(0,0,11.5,-1.65,-1.18);g.lineTo(0,0);g.fill();
 }
 g.fillStyle='#f9ffff';g.beginPath();g.arc(0,0,1.3,0,tau);g.fill();g.restore();
}
// Tangents and surface normals sampled along a travelling silk wave.
function silk(g,t,c){
 let last;
 for(let i=0;i<=36;i++){
  const a=i/36,phase=t*.26+i*.29,x=9-60*a,y=Math.sin(phase)*(4+a*7);
  const half=(.2+Math.abs(Math.cos(phase*.74))*3.4)*(1-a*.85);
  if(last){
   const shine=.5+.5*Math.sin(phase*.74);
   polygon(g,[last[0],last[1],[x,y+half],[x,y-half]],tint(shine>.76?c[0]:shine>.35?c[1]:c[2],'da'));
  }
  last=[[x,y-half],[x,y+half]];
 }
}
export function signatureProjectile(g,p,reduced){
 const {m,t}=p,c=p.o.ch.fx,e=m.effect,maya=p.o.ch.id==='maya';
 if(!['paper','disc','blade','ribbon','sound','petal','confetti','pixel','star'].includes(e)&&!(maya&&m.trap))return false;
 const s=Math.sqrt(m.size||1);
 g.save();g.scale(s,s);
 const light=maya?'#ffb93d':c[1];
 if(!reduced){
  glow(g,0,p.y/s,25,4,light,.4);
  glow(g,-6,0,33,13,light,.46);
  g.strokeStyle=grad(g,-39,0,6,0,[tint(light,'00'),tint(light,'5c'),'#fffde3']);g.lineWidth=1.1;
  for(let i=-1;i<=1;i+=2){
   g.beginPath();g.moveTo(-39,9*i);g.quadraticCurveTo(-17,i*(2+3*Math.sin(t*.22)),1,2*i);g.stroke();
  }
 }
 if(maya&&m.trap){
  for(let i=0;i<4;i++){const a=i*tau/4+t*.1;sheet(g,14*Math.cos(a),12*Math.sin(a),a,t*.13+i,.55);}
  clockFace(g,t,10);
 }else if(e==='paper'&&maya){
  if(!reduced)for(let i=0;i<5;i++){
   const a=(t*.09+i*.2)%1;
   g.save();g.globalAlpha*=1-a*a;sheet(g,-7-35*a,Math.sin(t*.22+i*3.7)*a*13,.16+Math.sin(t*.2+i)*.86,t*.19+i,.9-.38*a,i%2===0);g.restore();
  }
  folder(g,t);
 }else if(e==='paper')card(g,t);
 else if(e==='disc')vinyl(g,t,c);
 else if(e==='ribbon'){silk(g,t,c);glow(g,2,0,10,9,c[0],.78);}
 else if(e==='sound'){
  for(let j=0;j<4;j++){
   const u=(t*.054+j*.25)%1,r=4+u*19;
   g.save();g.translate(5-u*28,0);g.scale(.63,1);g.globalAlpha*=(1-u*u);
   g.lineWidth=2.7-u;g.strokeStyle=grad(g,0,-r,0,r,[tint(c[2],'00'),c[1],c[0],c[1],tint(c[2],'00')]);
   g.beginPath();g.arc(0,0,r,-1.49,1.49);g.stroke();g.restore();
  }
  glow(g,4,0,8,13,c[1]);
 }else if(e==='blade'){
  g.rotate(Math.atan2(-p.vy||0,Math.abs(p.vx)||1));
  polygon(g,[[-16,-3],[17,0],[-9,1]],grad(g,-16,0,17,0,[tint(c[2],'00'),c[1],'#fff']));
  polygon(g,[[-15,4],[17,0],[-7,-1]],grad(g,-15,0,17,0,[tint(c[2],'00'),c[0],c[1]]));
  glint(g,11,0,3.8,c[0]);glow(g,10,0,12,5,c[1]);
 }else{
  const count=reduced?6:15;
  for(let i=0;i<count;i++){
   const a=(t*.039+i/count)%1,theta=i*2.39+t*.11;
   const x=6-a*33,y=Math.sin(theta)*(5+11*a);
   g.save();g.translate(x,y);g.rotate(theta*1.31);g.globalAlpha*=1-a*a;
   const hue=e==='confetti'?['#ff5b73','#72e9ff','#ffe061','#ab7aff'][i%4]:c[i%3];
   if(e==='star')glint(g,0,0,2+4*(1-a),hue);
   else if(e==='pixel'){
    g.globalCompositeOperation='source-over';g.fillStyle=hue;g.fillRect(-2,-2,4,4);
    polygon(g,[[-2,-2],[0,-4],[4,-4],[2,-2]],'#ddffff');polygon(g,[[2,-2],[4,-4],[4,0],[2,2]],c[2]);
   }else if(e==='petal'){
    g.globalCompositeOperation='source-over';g.fillStyle=grad(g,-4,-2,4,2,['#932e64',hue,'#fff4fb']);
    g.beginPath();g.moveTo(-4,0);g.bezierCurveTo(0,-5,6,-3,3,1);g.quadraticCurveTo(0,4,-4,0);g.fill();
   }else{
    polygon(g,[[-3,0],[2,-2],[3,1],[-1,2]],hue);polygon(g,[[-3,0],[-1,2],[-2,3]],'#fffac9');
   }
   g.restore();
  }
  glow(g,2,0,13,12,c[1],.96);glint(g,2,0,7,c[0]);
 }
 g.restore();return true;
}
export function officeTechnique(g,m,t,age,scale){
 if(m.type==='buff'){
  glow(g,11,-11,28,30,'#ffbd62',.62);clockFace(g,t,13);
 }else if(m.type==='rise'||m.type==='rush'){
  for(let i=0;i<8;i++){
   const u=(Math.max(0,age)*.068+i/8)%1;
   g.save();g.globalAlpha*=1-u*u;
   sheet(g,-4-u*35,Math.sin(i*3+t*.15)*21+(m.type==='rise'?u*23:0),t*.13+i,t*.18+i,.8-u*.3,i%3===0);g.restore();
  }
 }else if(m.type==='proj'&&age<0){
  // The actual projectile is drawn from its spawn point on the release
  // tick. End the hand-held prop there without drawing a second copy.
  const u=Math.min(1,Math.max(0,(m.s+age)/(m.s-1)));
  const k=u*u*(3-2*u),endY=(45-(m.air?38:50)*1.15)*scale;
  const size=.53+(Math.sqrt(m.size||1)-.53)*k;
  g.globalAlpha=u;g.translate(10+(34.5*scale-10)*k,-9+(endY+9)*k);
  g.scale(size,size);
  if(m.trap)clockFace(g,t,9);else folder(g,t);
 }
}
export function paperImpact(g,e,cam,floor){
 const u=e.t/e.max;
 g.save();g.translate(e.x-cam,floor-e.y);g.globalAlpha=1-u*u;
 for(let i=0;i<9;i++){
  const a=i*2.4,r=(12+i%4*7)*(1-(1-u)**3);
  sheet(g,Math.cos(a)*r,Math.sin(a)*r+u*u*18,a+u*4,i+u*6,.69-.21*u,i%3===0);
 }
 g.restore();
}

// Short light ribbons follow the attacking limb. Tail, tip and reflected
// sparks share the same local clock, including during hit-stop.
export function contactLight(g,m,c,t,age,duration,scale){
 const lift=m.type==='rise',slash=m.effect==='blade',palm=m.effect==='spirit';
 const leg=m.limb==='ff'||m.limb==='fb',knee=m.pose?.[1]==='knee';
 const period=m.every||duration,u=lift?Math.min(1,age/12):(age%period)/period;
 const peak=Math.sin(Math.PI*Math.min(1,u*1.35));
 const x=lift?17:slash?38:knee?24:leg?42:31;
 const y=lift?(leg?-11:-22)-17*u:leg?1:-12;
 g.save();g.scale(scale,scale);
 if(m.type==='buff'||m.type==='tele'){
  const healing=m.heal,warp=m.type==='tele',light=healing?'#81ffcd':c[1];
  glow(g,0,0,warp?23:34,52,light,.36);
  for(let i=0;i<14;i++){
   const k=(i/14+t*.024)%1,a=i*2.4+t*.063;
   const xx=Math.sin(a)*(warp?10:21)*(1+.3*Math.cos(k*tau)),yy=42-88*k;
   const r=.45+1.6*Math.sin(k*Math.PI);
   if(warp){g.fillStyle=grad(g,0,yy,0,yy+22,[light,tint(light,'00')]);g.fillRect(xx,yy,r*.54,22);}
   else if(healing&&i%3===0){g.fillStyle='#edfff1';g.fillRect(xx-r,yy-r*.3,2*r,.6*r);g.fillRect(xx-r*.3,yy-r,.6*r,r*2);}
   else glint(g,xx,yy,r,light);
  }
  g.restore();return;
 }
 g.translate(x,y);
 glow(g,0,0,palm?18:13,palm?16:10,c[1],.44+.48*peak);
 if(lift)g.rotate(-1.22);
 if(slash)g.rotate(-.97+1.8*u);
 if(leg&&!lift)g.rotate(-.18);
 const len=lift?47:slash?51:knee?17:24;
 const trail=grad(g,-len,0,4,0,[tint(c[2],'00'),tint(c[1],'82'),c[0]]);
 for(let i=-1;i<=1;i++){
  const h=i*(slash?5:3),bend=(slash?25:lift?13:6)+Math.sin(t*.25+i)*3.2;
  g.fillStyle=trail;g.beginPath();g.moveTo(-len,h-bend*.38);
  g.quadraticCurveTo(-len*.34,h+bend,3,h*.37);
  g.quadraticCurveTo(-len*.34,h+bend-(i?2.3:5),-len,h-bend*.38);g.fill();
 }
 if(palm){
  g.rotate(t*.09);glow(g,0,0,9,9,c[0],.73);
  for(let i=0;i<3;i++){g.rotate(tau/3);g.strokeStyle=c[1];g.lineWidth=.85;g.beginPath();g.arc(0,0,7+2*peak,0,1.53);g.stroke();}
 }
 for(let i=0;i<8;i++){
  const k=(age*.104+i*.381)%1;
  glint(g,3-k*len*.85,Math.sin(i*28+k)*k*16,1.55*(1-k),i%2?c[0]:c[1]);
 }
 g.restore();
}
