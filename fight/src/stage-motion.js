/** Scene-space animation: props stay attached to the panorama as the camera travels. */
export const ARENA_MOTION={
 temple:['waterfall','petals','lanterns'],rooftop:['train','rain','neon'],docks:['sea','birds','steam'],
 orbital:['shuttle','stars','scanner'],opera:['curtains','chandelier','spotlights'],tennis:['crowd','flags','birds'],
 laboratory:['bubbles','monitors','steam'],reactor:['arcs','bubbles','steam'],circus:['curtains','bulbs','acrobat'],
 punkclub:['crowd','spotlights','neon'],xenoworld:['spores','vines','stars'],skatepark:['skater','birds','flags'],
 boardwalk:['sea','wheel','flags'],office:['fan','monitors','traffic'],streetdance:['train','crowd','neon'],
 riotstreet:['rain','traffic','neon'],filmset:['camera','spotlights','steam'],jaipur:['flags','fountain','birds'],
 sahel:['flags','birds','embers'],arcade:['monitors','neon','scanner'],observatory:['stars','orrery','scanner'],
 concert:['crowd','spotlights','bulbs'],cabaret:['curtains','chandelier','spotlights'],cathedral:['candles','bats','mist'],
 hospital:['monitors','scanner','fan'],olympus:['flags','embers','birds'],forge:['lava','embers','steam']
};
const TAU=Math.PI*2,mod=(a,b)=>(a%b+b)%b;
function ellipse(g,x,y,w,h,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,TAU);g.fill();}
function path(g,points,color,width=1){g.strokeStyle=color;g.lineWidth=width;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();}
function flame(g,x,y,t,s=1){g.save();g.translate(x,y);g.scale(s,s);g.globalCompositeOperation='screen';const h=5+Math.sin(t*.23+x)*1.3;g.fillStyle='#ff9f3c';g.beginPath();g.moveTo(-2,0);g.quadraticCurveTo(-3,-h*.5,Math.sin(t*.17+x),-h);g.quadraticCurveTo(3,-h*.4,2,0);g.fill();ellipse(g,0,-1.7,.8,2,'#fff5ba');g.restore();}
export function animateArena(g,id,t,view){
 const motifs=ARENA_MOTION[id]||[],{x,y,w,h,width,image}=view;
 if(document.body.classList.contains('reduced-fx'))return;
 const px=u=>x+u*w,py=v=>y+v*h;
 g.save();g.lineCap='round';
 for(const motif of motifs){
  g.save();
  if(motif==='rain'){
   g.strokeStyle='#c1ddff';g.globalAlpha=.22;g.lineWidth=.4;g.beginPath();
   for(let i=0;i<Math.ceil(width/5);i++){const xx=mod(i*43-t*.65,width+15)-5,yy=mod(i*37+t*2.7,230);g.moveTo(xx,yy);g.lineTo(xx-2.2,yy+7);}g.stroke();
   for(let i=0;i<Math.ceil(width/38);i++){const r=mod(t*.1+i*3,8);g.globalAlpha=.18*(1-r/8);g.beginPath();g.ellipse(mod(i*43+17,width),186+i%3*4,r,r*.18,0,0,TAU);g.stroke();}
  }else if(motif==='waterfall'){
   g.save();g.beginPath();g.moveTo(px(.75),py(.28));g.lineTo(px(.79),py(.28));g.lineTo(px(.85),py(.68));g.lineTo(px(.77),py(.68));g.clip();g.globalCompositeOperation='screen';
   for(let i=0;i<28;i++){const xx=px(.75+i*.0035),yy=py(.28+mod(i*.073+t*.005,.4));path(g,[[xx,yy],[xx+Math.sin(t*.025+i)*1.5,yy+8]],'#c5e1f3',.35+i%3*.15);}g.restore();
  }else if(motif==='sea'||motif==='lava'){
   const lava=motif==='lava';g.globalCompositeOperation='screen';
   for(let i=0;i<45;i++){const xx=px(mod(i*.071+Math.sin(t*.009+i)*.008,1)),yy=py(.59+mod(i*.037,.13));g.globalAlpha=(lava?.22:.18)*(.5+.5*Math.sin(t*.035+i));path(g,[[xx,yy],[xx+2+i%4*2,yy]],lava?'#ff8b38':'#ffedd1',.4+i%2*.25);}
  }else if(motif==='train'||motif==='traffic'||motif==='shuttle'){
   const space=motif==='shuttle',traffic=motif==='traffic',xx=px(mod(t*(space?.00048:.0011)+(traffic?.3:0),1.3)-.15),yy=py(space?.19:traffic?.55:.49),n=space?1:traffic?2:5;
   g.globalAlpha=space?.85:.65;
   for(let i=0;i<n;i++){const dx=xx-i*(traffic?26:19);if(space){g.fillStyle='#b9d1df';g.beginPath();g.moveTo(dx+9,yy);g.lineTo(dx-6,yy-3);g.lineTo(dx-3,yy);g.lineTo(dx-7,yy+3);g.closePath();g.fill();ellipse(g,dx-6,yy,2,.6,'#82e8ff');}else{g.fillStyle='#1c293c';g.fillRect(dx,yy,traffic?15:18,4);g.fillStyle=traffic?'#ffedb9':'#8cdae3';for(let j=0;j<4;j++)g.fillRect(dx+2+j*3,yy+1,1.3,1);}}
  }else if(motif==='birds'||motif==='bats'){
   for(let i=0;i<4;i++){const xx=px(mod(t*.00065+i*.23,1.3)-.15),yy=py(.16+i%2*.035+Math.sin(t*.009+i)*.015),wing=Math.sin(t*.22+i)*2;path(g,[[xx-3,yy-wing],[xx,yy],[xx+3,yy-wing]],motif==='bats'?'#18132d':'#dcd3bd',.65);}
  }else if(motif==='flags'){
   for(const u of [.14,.86]){const xx=px(u),yy=py(.29);path(g,[[xx,yy-2],[xx,yy+24]],'#574d48',.7);g.fillStyle=['jaipur','sahel','olympus'].includes(id)?'#d8a55e':'#8cb8c0';g.beginPath();g.moveTo(xx,yy);for(let i=1;i<=12;i++)g.lineTo(xx+i,yy+Math.sin(t*.045-i*.4)*i*.12);for(let i=12;i>=0;i--)g.lineTo(xx+i,yy+7+Math.sin(t*.045-i*.4)*i*.12);g.closePath();g.fill();}
  }else if(motif==='curtains'||motif==='vines'){
   // Re-sample the original hanging fabric/foliage, never a flattened whole-scene wobble.
   for(const u of [0,.9]){const sx=image.width*u,sw=image.width*.1;g.save();g.beginPath();g.rect(px(u),py(.08),w*.1,h*.64);g.clip();for(let i=0;i<18;i++){const v=.08+i*.64/18,dy=Math.sin(t*.023+i*.15+u)*.5*(i/18);g.drawImage(image,sx,image.height*v,sw,image.height*.64/18,px(u)+dy,py(v),w*.1,h*.64/18+.2);}g.restore();}
  }else if(motif==='stars'||motif==='spores'||motif==='petals'||motif==='embers'){
   const ember=motif==='embers',petal=motif==='petals';g.globalCompositeOperation='screen';
   for(let i=0;i<28;i++){const xx=mod(i*71+t*(ember?.07:petal?.18:.025),width+20)-10,yy=mod(i*37+t*(ember?-.31:petal?.17:-.04),ember?198:180);g.globalAlpha=.18+.35*Math.sin(t*.025+i)**2;g.fillStyle=ember?'#ffb35b':petal?'#ffc9df':'#b0e8ed';g.save();g.translate(xx,yy);g.rotate(t*.018+i);g.beginPath();g.ellipse(0,0,petal?1.5:.6,petal?.6:.6,0,0,TAU);g.fill();g.restore();}
  }else if(motif==='monitors'){
   g.globalCompositeOperation='screen';for(const u of [.12,.78]){const xx=px(u),yy=py(.42);g.save();g.beginPath();g.rect(xx,yy,23,11);g.clip();g.globalAlpha=.8;const points=[];for(let i=0;i<=30;i++){const q=mod(i-t*.5,30),v=q>12&&q<17?Math.sin((q-12)*Math.PI/2)*3:Math.sin(q*.4)*.3;points.push([xx+i*.8,yy+6-v]);}path(g,points,'#80e7bc',.5);g.restore();}
  }else if(motif==='scanner'||motif==='neon'||motif==='bulbs'||motif==='lanterns'){
   g.globalCompositeOperation='screen';for(let i=0;i<8;i++){const xx=px(.08+i*.12),yy=py(motif==='lanterns'?.53:.23),r=motif==='scanner'?3:1.6;g.globalAlpha=.15+.22*Math.sin(t*.035+i*.6)**2;const grad=g.createRadialGradient(xx,yy,0,xx,yy,r*4);grad.addColorStop(0,motif==='lanterns'?'#ffd88a':'#90dcff');grad.addColorStop(1,'#ffffff00');g.fillStyle=grad;g.fillRect(xx-r*4,yy-r*4,r*8,r*8);}
  }else if(motif==='bubbles'){
   g.globalCompositeOperation='screen';for(let i=0;i<20;i++){const xx=px(i%2?.13:.84)+Math.sin(i+t*.025)*3,yy=py(.62-mod(i*.031+t*.0015,.33));g.globalAlpha=.3;g.strokeStyle='#a5ffe9';g.lineWidth=.4;g.beginPath();g.arc(xx,yy,.6+i%3*.35,0,TAU);g.stroke();}
  }else if(motif==='steam'||motif==='mist'){
   for(let i=0;i<5;i++){const age=mod(t*.009+i*.21,1);g.globalAlpha=Math.sin(age*Math.PI)*.07;ellipse(g,px(i%2?.85:.16)+Math.sin(t*.01+i)*5,py(.69-age*.18),3+age*10,1+age*5,'#c6d6de');}
  }else if(motif==='spotlights'){
   g.globalCompositeOperation='screen';for(let i=0;i<3;i++){const xx=px(.15+i*.35),yy=py(.09),sway=Math.sin(t*.012+i*2)*35;const grad=g.createLinearGradient(xx,yy,xx+sway,175);grad.addColorStop(0,'#e1baeb30');grad.addColorStop(1,'#b4d9fa00');g.fillStyle=grad;g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+sway-25,178);g.lineTo(xx+sway+25,178);g.closePath();g.fill();}
  }else if(motif==='crowd'){
   for(let i=0;i<32;i++){const xx=px(.08+i*.027),yy=py(.65)+Math.sin(t*.08+i*2)*.7;g.globalAlpha=.45;ellipse(g,xx,yy,1.05,1.3,'#211d34');g.fillStyle='#211d34';g.fillRect(xx-1.6,yy+1,3.2,4);if(i%5===0)path(g,[[xx-1,yy+2],[xx-3,yy-2+Math.sin(t*.1+i)*2]],'#211d34',.9);}
  }else if(motif==='fountain'){
   g.globalAlpha=.35;g.strokeStyle='#b2e8ef';g.lineWidth=.45;for(let i=0;i<8;i++){const xx=px(.5),yy=py(.66),spread=(i-3.5)*1.5;g.beginPath();g.moveTo(xx,yy);g.quadraticCurveTo(xx+spread*.5,yy-14,xx+spread,yy+2);g.stroke();const age=mod(t*.04+i*.2,1);ellipse(g,xx+spread*age,yy-24*age*(1-age),.5,.7,'#e1faff');}
  }else if(motif==='candles'){
   for(let i=0;i<12;i++)flame(g,px(i<6?.09+i*.014:.78+(i-6)*.014),py(.67),t+i*7,.6);
  }else if(motif==='arcs'){
   const cycle=t%137;if(cycle<15){g.globalCompositeOperation='screen';g.globalAlpha=Math.sin(cycle/15*Math.PI)*.8;const points=[];for(let i=0;i<21;i++)points.push([px(.18+i*.032),py(.3)+Math.sin(i*12+t*.3)*4]);path(g,points,'#c2bbff',.7);}
  }else if(motif==='wheel'||motif==='fan'||motif==='orrery'){
   const wheel=motif==='wheel',fan=motif==='fan',cx=px(wheel?.76:fan?.29:.5),cy=py(wheel?.32:fan?.17:.28),r=wheel?16:fan?8:13,ang=t*(wheel?.003:fan?.16:.008);g.globalAlpha=.45;
   g.strokeStyle='#a6adb9';g.lineWidth=.5;g.beginPath();g.arc(cx,cy,r,0,TAU);g.stroke();for(let i=0;i<(fan?3:8);i++){const a=ang+i*TAU/(fan?3:8);path(g,[[cx,cy],[cx+Math.cos(a)*r,cy+Math.sin(a)*r]],'#b8b2a1',fan?1.8:.4);if(!fan)ellipse(g,cx+Math.cos(a)*r,cy+Math.sin(a)*r,1.1,1.4,'#e1b06b');}
  }else if(motif==='skater'||motif==='acrobat'||motif==='camera'){
   const xx=px(motif==='camera'?.2:mod(t*.001+.1,.9)+.05),yy=py(motif==='acrobat'?.34:.69);g.globalAlpha=.6;ellipse(g,xx,yy-7,1.3,1.3,'#303342');path(g,[[xx,yy-6],[xx+Math.sin(t*.08)*.7,yy-2],[xx+3,yy]],'#303342',1.8);path(g,[[xx,yy-2],[xx-2,yy]],'#303342',1.3);path(g,[[xx-4,yy+1],[xx+5,yy+1]],'#303342',.8);
  }else if(motif==='chandelier'){
   const cx=px(.5)+Math.sin(t*.012)*1.1,cy=py(.18);g.globalCompositeOperation='screen';g.globalAlpha=.3+.1*Math.sin(t*.019);for(let i=0;i<7;i++)ellipse(g,cx+(i-3)*2.8,cy+Math.abs(i-3)*1.7,.6,.85,'#ffe9b7');
  }
  g.restore();
 }
 g.restore();
}
