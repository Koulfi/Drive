/** Additive impact light, expanding shockwaves and energy ribbons at gameplay coordinates. */
export function drawImpact(ctx,e,cam,floor) {
 const k=e.t/e.max,x=e.x-cam,y=floor-e.y,col=e.col||['#fff','#ffdb83','#ff7639'];
 ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='screen';ctx.globalAlpha=(1-k)*.9;
 const radius=(e.type==='relay'?45:28)*(e.big?1.35:1);
 const glow=ctx.createRadialGradient(0,0,0,0,0,radius);glow.addColorStop(0,col[0]);glow.addColorStop(.15,col[1]);glow.addColorStop(.45,col[2]+'66');glow.addColorStop(1,col[2]+'00');ctx.fillStyle=glow;ctx.fillRect(-radius,-radius,radius*2,radius*2);
 ctx.strokeStyle=col[1];ctx.lineWidth=(1-k)*1.6;ctx.beginPath();ctx.ellipse(0,0,4+k*radius*1.5,4+k*radius*(e.type==='relay'?1.8:1),0,0,Math.PI*2);ctx.stroke();
 const count=e.big?14:9;
 for(let i=0;i<count;i++){const angle=i*Math.PI*2/count+.31,dist=5+k*radius*(1+(i%3)*.25),tail=dist*(.45+k*.3);ctx.strokeStyle=i%2?col[0]:col[1];ctx.lineWidth=(1-k)*(i%3? .8:1.6);ctx.beginPath();ctx.moveTo(Math.cos(angle)*tail,Math.sin(angle)*tail);ctx.lineTo(Math.cos(angle)*dist,Math.sin(angle)*dist+k*k*7);ctx.stroke();}
 ctx.restore();
}
export function drawProjectileLight(ctx,p,cam,floor) {
 const x=p.x-cam,y=floor-p.y,c=p.o.ch.fx.map(c=>c.length===4?'#'+c.slice(1).split('').map(v=>v+v).join(''):c);ctx.save();ctx.globalCompositeOperation='screen';
 const r=18*p.m.size,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c[0]+'bb');g.addColorStop(.2,c[1]+'88');g.addColorStop(1,c[2]+'00');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
 ctx.lineCap='round';for(let i=0;i<3;i++){ctx.globalAlpha=.22-i*.05;ctx.strokeStyle=c[1];ctx.lineWidth=(6-i*1.5)*p.m.size;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x-p.vx*8,y+Math.sin(p.t*.25+i)*7,x-p.vx*(14+i*4),y);ctx.stroke();}ctx.restore();
}
export function drawAura(ctx,f,cam,floor,t) {
 if(f.meter<100||f.hp<=0)return;const x=f.x-cam,y=floor-f.y;ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=.18+.07*Math.sin(t*.09);ctx.strokeStyle=f.ch.fx[1];ctx.lineWidth=.8;
 for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(x,y-2,20+i*3,3+i*.8,Math.sin(t*.01)*.1,0,Math.PI*2);ctx.stroke();}
 for(let i=0;i<7;i++){const h=(t*.7+i*13)%82;ctx.globalAlpha=.45*(1-h/82);ctx.fillStyle=f.ch.fx[1];ctx.beginPath();ctx.arc(x+Math.sin(i*9+t*.025)*17,y-h,.7,0,Math.PI*2);ctx.fill();}ctx.restore();
}
