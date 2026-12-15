const color=(c,a='ff')=>(c.length===4?'#'+c.slice(1).split('').map(x=>x+x).join(''):c)+a;
function orb(g,x,y,r,colors){const grad=g.createRadialGradient(x-r*.2,y-r*.2,0,x,y,r);grad.addColorStop(0,colors[0]);grad.addColorStop(.3,colors[1]);grad.addColorStop(.72,color(colors[2],'99'));grad.addColorStop(1,color(colors[2],'00'));g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);}
export function drawSpell(g,p,cam,floor){
 const x=p.x-cam,y=floor-p.y,s=p.m.size||1,t=p.t,d=Math.sign(p.vx)||p.o.facing,c=p.o.ch.fx,e=p.m.effect;
 g.save();g.translate(x,y);g.scale(d,1);g.globalCompositeOperation='screen';g.lineCap='round';
 if(e==='fire'){
  const flame=['#fff9d6','#ffc04d','#ef4b20'],ground=p.m.ground;
  orb(g,0,0,(ground?24:23)*s,flame);
  for(let i=0;i<8;i++){const dy=(i-3.5)*2.8*s,tail=(24+i%3*9)*s,w=(6-i%3)*s;g.globalAlpha=.35+(i%3)*.17;g.fillStyle=i%2?flame[1]:flame[2];g.beginPath();g.moveTo(6*s,dy);g.bezierCurveTo(-8*s,dy-w,-tail*.4,dy+Math.sin(t*.3+i)*8,-tail,dy+Math.sin(t*.25+i)*9);g.bezierCurveTo(-tail*.45,dy+Math.sin(t*.2+i)*6,-8*s,dy+w,6*s,dy);g.fill();}
  g.globalAlpha=1;orb(g,3*s,0,9*s,flame);
  if(ground){for(let i=0;i<5;i++){const h=(20+9*Math.sin(t*.3+i))*s;g.fillStyle=i%2?'#ffde79':'#ff7939';g.globalAlpha=.55;g.beginPath();g.moveTo(-22+i*10,8);g.quadraticCurveTo(-23+i*10,-h*.5,-16+i*10,-h);g.quadraticCurveTo(-10+i*10,-h*.4,-12+i*10,8);g.fill();}}
  for(let i=0;i<12;i++){const age=(t+i*7)%28;g.globalAlpha=(1-age/28)*.8;g.fillStyle='#ffce69';g.beginPath();g.arc(-age*2.1,(i-5)*2+Math.sin(age*.2+i)*6,Math.max(.3,1.7-age*.04),0,Math.PI*2);g.fill();}
 }else if(e==='lightning'||e==='beam'){
  for(let j=0;j<3;j++){g.strokeStyle=j?'#e4faff':c[1];g.lineWidth=j?1.2:5*s;g.globalAlpha=j?.8:.35;g.beginPath();g.moveTo(7,0);for(let i=1;i<10;i++)g.lineTo(-i*(e==='beam'?10:6)*s,Math.sin(t*.8+i*12+j)*5*s);g.stroke();}orb(g,2,0,12*s,c);
 }else if(e==='sound'||e==='ribbon'){
  for(let i=0;i<5;i++){const r=(6+i*5+Math.sin(t*.15+i)*2)*s;g.strokeStyle=i%2?c[0]:c[1];g.globalAlpha=1-i*.15;g.lineWidth=(i===0?2.5:1)*s;g.beginPath();if(e==='sound')g.arc(-i*7,0,r,-1.2,1.2);else{g.moveTo(4,0);for(let j=0;j<32;j++)g.lineTo(4-j*2,Math.sin(j*.23+t*.22+i)*r);}g.stroke();}
 }else if(e==='tennis'||e==='ball'){
  g.globalCompositeOperation='source-over';g.fillStyle=e==='tennis'?'#d8ff68':'#ed9539';g.beginPath();g.arc(0,0,8*s,0,Math.PI*2);g.fill();g.rotate(t*.2);g.strokeStyle=e==='tennis'?'#fffbd7':'#6c351d';g.lineWidth=1.1;g.beginPath();g.ellipse(-6*s,0,6*s,8*s,0,-1.4,1.4);g.stroke();g.beginPath();g.ellipse(6*s,0,6*s,8*s,0,1.7,4.6);g.stroke();
 }else if(e==='blade'){
  g.fillStyle=c[1];g.beginPath();g.moveTo(17*s,0);g.lineTo(-9*s,-3*s);g.lineTo(-5*s,0);g.lineTo(-9*s,3*s);g.closePath();g.fill();g.strokeStyle='#fff';g.lineWidth=.8;g.beginPath();g.moveTo(-10*s,0);g.lineTo(16*s,0);g.stroke();
 }else if(e==='paper'||e==='disc'){
  for(let i=2;i>=0;i--){g.save();g.translate(-i*11,Math.sin(t*.2+i)*4);g.rotate(e==='paper'?Math.sin(t*.2+i)*.6:0);g.globalAlpha=1-i*.25;g.fillStyle=e==='paper'?'#e1fff0':c[1];if(e==='paper'){g.fillRect(-6,-4,12,8);g.fillStyle=c[2];g.fillRect(-3,-2,6,1);}else{g.strokeStyle=c[0];g.lineWidth=2;g.beginPath();g.ellipse(0,0,10*s,4*s,Math.sin(t*.2)*.3,0,Math.PI*2);g.stroke();}g.restore();}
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
 if(age<0||age>active||(m.type==='proj'&&age>3))return;
 const worldX=(f.prevX??f.x)+(f.x-(f.prevX??f.x))*alpha,worldY=(f.prevY??f.y)+(f.y-(f.prevY??f.y))*alpha;
 const x=worldX-cam,y=floor-worldY-45*f.ch.scale,c=f.ch.fx,envelope=Math.min(1,age/2)*Math.min(1,(active-age)/3);
 g.save();g.translate(x,y);g.scale(f.facing,1);g.globalCompositeOperation='screen';g.globalAlpha=Math.max(0,envelope);
 if(m.type==='proj'){
  const r=(1-age/4)*4*f.ch.scale;if(r>0)orb(g,35,-7,r,c);
 }else if(m.effect==='cyclone'||m.effect==='blade'||m.signature==='spin'){
  for(let i=0;i<3;i++){const phase=age*.32+i*.5,r=(31+i*3)*f.ch.scale;g.strokeStyle=i?c[1]:c[0];g.globalAlpha=envelope*(.5-i*.1);g.lineWidth=(i?1:2.5)*f.ch.scale;g.beginPath();g.ellipse(6,5,r,r*.44,Math.sin(age*.13)*.15,phase,phase+2.2);g.stroke();}
 }else if(m.effect==='fire'){
  for(let i=0;i<6;i++){const q=(age*.14+i*.18)%1;g.globalAlpha=envelope*(1-q)*.65;g.fillStyle=i%2?'#ffbf5d':'#ff7635';g.beginPath();g.ellipse(28-q*24,4+Math.sin(i*2+age*.2)*9,5-q*3,2,-.3,0,Math.PI*2);g.fill();}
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
