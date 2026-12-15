/** Additive impact light, expanding shockwaves and energy ribbons at gameplay coordinates. */
export function drawImpact(ctx,e,cam,floor) {
 const k=e.t/e.max,x=e.x-cam,y=floor-e.y,col=(e.col||['#ffffff','#ffdb83','#ff7639']).map(c=>c.length===4?'#'+c.slice(1).split('').map(v=>v+v).join(''):c);
 ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='screen';ctx.globalAlpha=(1-k)*.9;
 const radius=(e.type==='relay'?45:28)*(e.big?1.35:1);
 const glow=ctx.createRadialGradient(0,0,0,0,0,radius);glow.addColorStop(0,col[0]);glow.addColorStop(.15,col[1]);glow.addColorStop(.45,col[2]+'66');glow.addColorStop(1,col[2]+'00');ctx.fillStyle=glow;ctx.fillRect(-radius,-radius,radius*2,radius*2);
 ctx.strokeStyle=col[1];ctx.lineWidth=(1-k)*1.6;ctx.beginPath();ctx.ellipse(0,0,4+k*radius*1.5,4+k*radius*(e.type==='relay'?1.8:1),0,0,Math.PI*2);ctx.stroke();
 const count=e.big?14:9;
 for(let i=0;i<count;i++){const angle=i*Math.PI*2/count+.31,dist=5+k*radius*(1+(i%3)*.25),tail=dist*(.45+k*.3);ctx.strokeStyle=i%2?col[0]:col[1];ctx.lineWidth=(1-k)*(i%3? .8:1.6);ctx.beginPath();ctx.moveTo(Math.cos(angle)*tail,Math.sin(angle)*tail);ctx.lineTo(Math.cos(angle)*dist,Math.sin(angle)*dist+k*k*7);ctx.stroke();}
 ctx.restore();
}
export function drawDust(g,e,cam,floor){
 const k=e.t/e.max,x=e.x-cam,y=floor-e.y;
 g.save();g.globalAlpha=(1-k)*.15;
 for(let i=0;i<5;i++){const xx=x+(i-2)*(2+k*5),yy=y-1-k*(2+i%2*4),r=1.5+k*3;const grad=g.createRadialGradient(xx,yy,0,xx,yy,r);grad.addColorStop(0,'#e1d7c6');grad.addColorStop(1,'#e1d7c600');g.fillStyle=grad;g.fillRect(xx-r,yy-r,r*2,r*2);}g.restore();
}
export function drawGuard(g,e,cam,floor){
 const k=e.t/e.max,x=e.x-cam,y=floor-e.y,c=e.perfect?'#fff5b4':'#b4e6ff';
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=1-k;g.strokeStyle=c;g.lineWidth=(1-k)*1.8;
 g.beginPath();g.ellipse(x,y,3+k*8,6+k*10,0,-1.7,1.7);g.stroke();
 for(let i=0;i<5;i++){const a=i*1.4,d=4+k*14;g.lineWidth=.6;g.beginPath();g.moveTo(x+Math.cos(a)*d*.6,y+Math.sin(a)*d*.6);g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);g.stroke();}g.restore();
}
