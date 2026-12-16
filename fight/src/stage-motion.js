import {sceneDetails} from './scene-details.js';
/** Overlays share the camera transform of the photographed environment. */
export const ARENA_MOTION={
 temple:['petals','mist','sun'],rooftop:['rain','neon','mist'],docks:['mist','sea','sun'],
 orbital:['stars','beacon','cool'],opera:['dust','spotlights','warm'],tennis:['camera','sun','pollen'],
 laboratory:['cool','steam','dust'],reactor:['steam','beacon','sparks'],circus:['warm','confetti','spotlights'],
 punkclub:['camera','spotlights','neon'],xenoworld:['spores','mist','stars'],skatepark:['sun','pollen','dust'],
 boardwalk:['sun','sea','mist'],office:['cool','dust','glint'],streetdance:['mist','dust','neon'],
 riotstreet:['rain','mist','neon'],filmset:['camera','spotlights','dust'],jaipur:['petals','sun','mist'],
 sahel:['dust','sun','embers'],arcade:['dust','neon','cool'],observatory:['stars','beacon','cool'],
 concert:['camera','spotlights','confetti'],stadium:['camera','confetti','cool'],cathedral:['warm','dust','mist'],
 hospital:['cool','dust','glint'],olympus:['sun','embers','mist'],forge:['warm','embers','steam']
};
const TAU=Math.PI*2,mod=(a,b)=>(a%b+b)%b;
function glow(g,x,y,w,h,tint,alpha) {
 g.save();g.translate(x,y);g.scale(w,h);g.globalAlpha=alpha;
 const l=g.createRadialGradient(0,0,0,0,0,1);l.addColorStop(0,tint);l.addColorStop(1,tint+'00');
 g.fillStyle=l;g.fillRect(-1,-1,2,2);g.restore();
}
export function animateArena(g,id,t,view){
 const {x,y,w,h,width}=view;
 if(document.body.classList.contains('reduced-fx'))return;
 sceneDetails(g,id,t,view);
 const px=u=>x+u*w,py=v=>y+v*h;
 for(const effect of ARENA_MOTION[id]||[]){
  if(effect==='sea'||effect==='spotlights')continue;
  g.save();g.globalCompositeOperation='screen';g.lineCap='round';
  if(effect==='rain'){
   g.strokeStyle='#c1ddff';g.globalAlpha=.27;g.lineWidth=.36;g.beginPath();
   for(let i=0;i<Math.ceil(width/3.5);i++){const xx=mod(i*43-t*.65,width+15)-5,yy=mod(i*37+t*(2.2+i%4*.34),230);g.moveTo(xx,yy);g.lineTo(xx-1.6,yy+5+i%4);}g.stroke();
   for(let i=0;i<Math.ceil(width/32);i++){const r=mod(t*.12+i*3,7);g.globalAlpha=.23*(1-r/7);g.beginPath();g.ellipse(mod(i*43+17,width),181+i%7*6,r,r*.18,0,0,TAU);g.stroke();}
  }else if(effect==='mist'||effect==='steam'){
   const jet=effect==='steam';
   for(let i=0;i<7;i++){
    const u=mod(t*(jet?.004:.001)+i*.173,1);
    glow(g,jet?px(i%2?.28:.72)+Math.sin(u*6+i)*7:px(1.45*u-.24),py(jet?.73-u*.29:.64+Math.sin(i*37+t*.008)*.046),jet?6+u*24:96,jet?4+u*19:14,'#adc7dc',Math.sin(u*Math.PI)*.14);
   }
  }else if(effect==='camera'||effect==='stars'){
   const stars=effect==='stars';
   for(let i=0;i<76;i++){
    const v=Math.sin(t*(stars?.028:.096)+i*7.9);
    if(v<(stars?.58:.965))continue;
    const xx=px(mod(i*.377,1)),yy=py((stars?.035:.3)+mod(i*.073,stars?.37:.32));
    glow(g,xx,yy,stars?1.1:3.9,stars?1.1:3.5,'#c2eaff',v**14);
   }
  }else if(['neon','beacon','warm','sun','cool','glint'].includes(effect)){
   const tint={neon:'#cf4cc7',beacon:'#ff594b',warm:'#ed8934',sun:'#ffcd8b',cool:'#5abaff',glint:'#cef9ff'}[effect];
   const pulse=.5+.5*Math.sin(t*(effect==='beacon'?.067:.018));
   for(const side of [.25,.75])glow(g,px(side+.025*Math.cos(t*.012)),py(.3),w*.26,h*.72,tint,.035+pulse*.11);
   if(effect==='glint'||effect==='neon')glow(g,px(.5+Math.sin(t*.009)*.31),py(.87),w*.16,7,tint,.04+pulse*.1);
  }else{
   const down=['petals','confetti','dust','pollen'].includes(effect),large=['petals','confetti'].includes(effect);
   for(let i=0;i<32;i++){
    const u=mod(i*.271+t*(down?.00105:-.0022)*(1+i%4*.18),1);
    const xx=mod(i*71+t*.075+Math.sin(u*8+i*12)*10+x*.2,width+16)-8,yy=u*193;
    const tint=effect==='confetti'?['#ffe271','#fff','#71adff'][i%3]:effect==='petals'?'#ffbbcf':down?'#ffe9bd':effect==='spores'?'#7feaf2':'#ff9640';
    g.globalAlpha=Math.sin(u*Math.PI)*(large?.74:down?.46:.85);
    g.save();g.translate(xx,yy);g.rotate(t*.025+i);
    g.fillStyle=tint;g.beginPath();g.ellipse(0,0,large?1.65:effect==='sparks'?1.3:.52,large?.18+.53*Math.abs(Math.cos(i+t*.042)):.36,0,0,TAU);g.fill();g.restore();
   }
  }
  g.restore();
 }
}
