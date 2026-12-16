/** Ada's astrolabe. All geometry is in the local plane of the barrier. */
const tau=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
let outline;
function makeOutline(){return new Path2D('M -1 -26 C 2 -22 8 -20 11 -20 Q 12 -8 10 2 C 9 13 3 22 -1 26 C -7 21 -12 12 -13 1 Q -14 -9 -12 -20 Q -6 -21 -1 -26 Z');}
const stars=[[-10,-10],[-8,-15],[-3,-13],[1,-19],[6,-13],[4,-9],[8,-6],[5,7],[1,11],[-3,9],[-8,14],[-9,6]];
function gradient(g,stops){
 for(const [x,c] of stops)g.addColorStop(x,c);
 return g;
}
function glow(g,x,y,w,h,c,alpha){
 g.save();g.translate(x,y);g.scale(w,h);g.globalAlpha*=alpha;
 const light=gradient(g.createRadialGradient(0,0,0,0,0,1),[[0,'#ffffff'],[.18,c+'de'],[.47,c+'60'],[1,c+'00']]);
 g.fillStyle=light;g.fillRect(-1,-1,2,2);g.restore();
}
function star(g,x,y,r,color){
 g.beginPath();g.moveTo(x,y-r);g.lineTo(x+.18*r,y-.16*r);g.lineTo(x+.74*r,y);
 g.lineTo(x+.18*r,y+.16*r);g.lineTo(x,y+r);g.lineTo(x-.18*r,y+.16*r);
 g.lineTo(x-.74*r,y);g.lineTo(x-.18*r,y-.16*r);g.closePath();g.fillStyle=color;g.fill();
}
function ring(g,rx,ry,angle,start,end,color,width){
 g.beginPath();g.ellipse(0,0,rx,ry,angle,start,end);g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
function rim(g,scale,color,width){
 g.save();g.scale(scale,scale);g.strokeStyle=color;g.lineWidth=width;g.stroke(outline);g.restore();
}
function lattice(g,t,hit,c){
 // Curve the hexagonal field around the vertical axis of the glass.
 const radius=2.86,dy=Math.sqrt(3)*radius;
 for(let i=-3;i<=3;i++)for(let j=-5;j<=5;j++){
  const x=i*radius*1.5,y=(j+(i&1)*.5)*dy;
  const light=(.5+.5*Math.cos(t*.16+y*.25+x*.31))**6;
  const impact=hit<12?Math.max(0,1-Math.abs(Math.hypot(x-10,y)-hit*3.1)/5):0;
  g.beginPath();
  for(let k=0;k<6;k++){
   const a=k*tau/6,px=x+Math.cos(a)*radius,py=y+Math.sin(a)*radius;
   g.lineTo(13.4*Math.sin(px/14)+1.2-py*py*.004,py);
  }
  g.closePath();g.lineWidth=.135;g.strokeStyle=c+'55';g.stroke();
  if(light>.12||impact>0){
   g.save();g.globalAlpha*=.06+.22*light+.6*impact;g.fillStyle=c;g.fill();g.restore();
  }
 }
}
export function drawAegis(g,p,reduced){
 outline??=makeOutline();
 const t=p.t,ada=p.o.ch.id==='ada',ice=ada?'#87f6ff':p.o.ch.fx[1],gold=ada?'#ffd593':'#e5ffff';
 const size=p.m.size||1.6,hit=p.contactT===undefined?(p.cool?7-p.cool:100):t-p.contactT;
 const flash=1-ease(hit/10),rise=ease((t+.2)/9),fade=ease((p.life??90)/10);
 const pulse=Math.sin(t*.125),alpha=g.globalAlpha*fade*(.16+.84*rise);
 g.save();g.globalAlpha=alpha;g.lineJoin='round';
 if(!reduced)glow(g,0,p.y,25*size,3.8*size,ice,.46+.28*flash);
 g.translate(-1.5,Math.min(6,p.y-27*size));g.scale(size*(.53+.47*rise)*(.83+.17*fade),size*(.35+.65*rise));
 g.transform(1,.08,-.045,1,0,0);
 if(!reduced){
  glow(g,1,0,24,36,'#476fff',.45+.12*pulse);
  glow(g,10,-3,6,25,ice,.38+flash*.4);
 }
 // Shadow side of the glass, then the polished edge and deep translucent face.
 g.save();g.translate(-1.5,.4);g.globalCompositeOperation='source-over';
 g.fillStyle='#182951ac';g.fill(outline);rim(g,1,'#768addbb',.57);g.restore();
 g.globalCompositeOperation='source-over';
 g.fillStyle=gradient(g.createLinearGradient(-13,-6,12,4),[
  [0,'#9b93ffbb'],[.14,'#555cd2a2'],[.48,'#18276498'],[.74,'#124890be'],[1,'#48dcffd9']
 ]);g.fill(outline);g.globalCompositeOperation='screen';
 g.save();g.clip(outline);
 if(!reduced)lattice(g,t,hit,ice);
 const sweep=(t*1.1)%75-36;
 g.fillStyle=gradient(g.createLinearGradient(-9,sweep-8,8,sweep+9),[[0,'#96edff00'],[.42,'#9ee3ff08'],[.5,'#c7f5ff49'],[.63,'#adbfff16'],[1,'#afffff00']]);
 g.fillRect(-15,-27,30,54);
 if(ada){
  // Constellations move independently of the rotating brass instrument.
  g.save();g.translate(.6*Math.sin(t*.07),.53*Math.cos(t*.08));
  for(let i=0;i<stars.length;i++){
   const [x,y]=stars[i];if(i>0&&i!==7){
    g.beginPath();g.moveTo(...stars[i-1]);g.lineTo(x,y);g.strokeStyle='#d5efff88';g.lineWidth=.15;g.stroke();
   }
   star(g,x,y,.35+.48*(.5+.5*Math.sin(i*3+t*.22)),'#fff6cf');
  }
  g.restore();
 }
 g.restore();
 const edge=gradient(g.createLinearGradient(0,-26,0,26),[[0,'#fff7e2'],[.16,ice],[.38,'#9a9cff'],[.62,'#edffff'],[.85,ice],[1,gold]]);
 rim(g,1,ice+'50',2.1);rim(g,1,edge,.64);rim(g,.933,gold+'c0',.26);
 g.save();g.translate(-.4,-1);g.scale(.73,1);
 ring(g,9.3,9.3,0,0,tau,'#bdeeff88',.18);
 for(let i=0;i<4;i++)ring(g,8.35,8.35,t*.028+i*tau/4,.14,1.34,gold,.46);
 if(ada){
  for(let i=0;i<3;i++){
   const theta=t*.022+i*Math.PI/3,orbit=t*.094+i*2.15;
   ring(g,3.45,10.8,theta,0,tau,i===1?ice:gold+'cc',.24);
   const x=3.45*Math.cos(orbit),y=10.8*Math.sin(orbit);
   g.save();g.rotate(theta);star(g,x,y,.93,'#fffadc');g.restore();
  }
 }
 glow(g,0,0,6,6,ice,.8);star(g,0,0,4+.36*pulse,gold);star(g,0,0,2.4,'#ffffff');
 g.restore();
 for(let i=0;i<3;i++)star(g,(i-1)*2.8-1,15.2+1.6*(i%2),1.25,i<(p.hits??3)?gold:'#736c96');
 if(!reduced){
  for(const [x,y] of [[-1,-26],[10,-17],[-12,3],[-1,26]]){
   const f=.5+.5*Math.cos(t*.19+y);
   glow(g,x,y,3.5,4,ice,.45+.37*f);star(g,x,y,1+f*1.4,'#ebffff');
  }
 }
 if(flash>0)glow(g,9,0,7+hit,8+hit*2,'#b6faff',flash);
 g.restore();
}
