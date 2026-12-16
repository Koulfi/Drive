import { headshot } from './art.js';

function label(g,value,x,y,size,color,align='center',limit=300) {
 g.font='italic 800 '+size+'px Tour, system-ui, sans-serif';
 g.textAlign=align;g.fillStyle=color;g.fillText(value,x,y,limit);
}
export function versus(g,width,t,cast,indices,stage,caption) {
 const mid=width/2, travel=1-Math.min(1,t/19), v=travel**3;
 g.save();g.fillStyle='#0c101c';g.fillRect(0,0,width,224);
 for(let i=0;i<2;i++){
  const right=i===1, x=right?width:0, edge=right?-1:1, index=indices[i],ch=cast[index];
  const accent=right?'#78d8ff':'#ffb151', align=right?'right':'left';
  g.save();g.beginPath();g.moveTo(x,0);g.lineTo(mid+16,0);g.lineTo(mid-16,224);g.lineTo(x,224);g.clip();
  const panel=Math.max(mid+18,207), origin=(right?width-panel:0)-edge*v*mid;
  if(!headshot(g,index,origin,0,panel,217,right,right&&indices[0]===index)) {
   g.fillStyle=ch.fx[2];g.fillRect(origin,0,panel,224);
  }
  const shade=g.createLinearGradient(0,0,0,224);
  for(const [at,color] of [[0,'#080d19c0'],[.18,'#090d1900'],[.56,'#080d1900'],[.87,'#070a13ed'],[1,'#060912']])shade.addColorStop(at,color);
  g.fillStyle=shade;g.fillRect(0,0,width,224);
  g.fillStyle=accent;g.fillRect(x+edge*14,154,edge*29,1.4);
  label(g,ch.name,x+edge*13,181,27,'#fff',align,mid-38);
  label(g,ch.title,x+edge*15,193,7.3,accent,align,mid-39);
  g.restore();
 }
 const beam=g.createLinearGradient(0,0,0,224);beam.addColorStop(0,'#fe782800');beam.addColorStop(.5,'#ffecbb');beam.addColorStop(1,'#fe782800');
 g.strokeStyle=beam;g.shadowColor='#ff882d';g.shadowBlur=10;g.lineWidth=1.15;
 g.beginPath();g.moveTo(mid+16,0);g.lineTo(mid-16,224);g.stroke();
 g.shadowBlur=0;g.textBaseline='alphabetic';
 if(t>9){g.save();g.translate(mid,109);const k=1+Math.max(0,1-(t-9)/9)**2;g.scale(k,k);
 g.shadowColor='#07070d';g.shadowBlur=14;label(g,'VS',-2,12,35,'#130f14');
 label(g,'VS',-2,10,35,'#ffb143');label(g,'VS',-2,9,35,'#fff5cd');g.restore();}
 g.fillStyle='#080b14de';g.fillRect(0,201,width,23);
 label(g,stage.name,mid,215,8.1,'#ffe7b5','center',width-18);
 label(g,caption,mid,13,7.4,'#fff','center',width-16);
 g.restore();
}
