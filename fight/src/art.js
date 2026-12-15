import { posePlan, drawMorphed, mixedBones } from './motion-art.js';
import { NEW_FIGHTERS } from './content.js';
/** Illustrated atlases: 4×4 poses, shared scale and grounded registration. */
const sheets = new Map();
export const stageArt = new Map();
const ids = ['akio','shen','jules','deon','kage','aran','victor','nova',...NEW_FIGHTERS.map(f=>f.id)];
function load(src) { return new Promise((resolve,reject) => { const i = new Image(); i.onload = () => resolve(i); let fallback=false; i.onerror = () => { if(fallback){reject(new Error(src));return;} fallback=true;i.src=new URL(src,import.meta.url).href; }; i.src = new URL(src.replace(/\.png$/,'.webp'), import.meta.url).href; }); }
function stageBitmap(image){const scale=Math.min(1,1536/image.width,768/image.height);if(scale===1)return image;const c=document.createElement('canvas');c.width=Math.round(image.width*scale);c.height=Math.round(image.height*scale);c.getContext('2d').drawImage(image,0,0,c.width,c.height);return c;}
export async function loadArt() {
 const jobs=[...ids.map(id=>async()=>{if(!sheets.has(id))sheets.set(id,prepare(await load(`../assets/fighters/${id}.png`)));}),...['temple','rooftop','docks',...NEW_FIGHTERS.map(f=>f.stage)].map(id=>async()=>{if(!stageArt.has(id))stageArt.set(id,stageBitmap(await load(`../assets/stages/${id}.png`)));})];
 let cursor=0,done=0;
 await Promise.all(Array.from({length:4},async()=>{while(cursor<jobs.length){const index=cursor++;try{await jobs[index]();}catch(e){console.warn('Illustration indisponible',index,String(e));}done++;const status=document.getElementById('status');if(status)status.textContent=`PREPARATION DU TOURNOI : ${done} / ${jobs.length}`;}}));
}

function prepare(image) {
  const sw=Math.floor(image.width/4),sh=Math.floor(image.height/4),ratio=Math.min(1,224/Math.max(sw,sh)),cw=Math.round(sw*ratio),ch=Math.round(sh*ratio);
  const frames = [];
  for(let n=0;n<16;n++) {
    const c = document.createElement('canvas'); c.width=cw; c.height=ch;
    const g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(image,Math.round((n%4)*image.width/4),Math.round(Math.floor(n/4)*image.height/4),sw,sh,0,0,cw,ch);
    const pixels=g.getImageData(0,0,cw,ch), d=pixels.data;
    let x0=cw,y0=ch,x1=0,y1=0;
    for(let y=0;y<ch;y++) for(let x=0;x<cw;x++) {
      const a=(y*cw+x)*4+3;
      if(d[a]<100) { d[a]=0; continue; }
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
    }
    g.putImageData(pixels,0,0);
    frames.push({c,x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1});
  }
  return {frames,scale:92/frames[0].h};
}
export function renderIllustrated(sprite,ch,mat,p,o) {
  const sheet=sheets.get(ch.id); if(!sheet) return false;
  let [ia,ib,k]=posePlan(o);
  const now=(o.time||0)+(o.alpha||0),key=o.state||'portrait';
  if(sprite.artState!==key){sprite.artTransition=now;sprite.artFrom=sprite.artPose??0;sprite.artState=key;}
  const transition=Math.min(1,(now-(sprite.artTransition??now))/5);
  if(transition<1&&o.state!=='hit'&&o.state!=='airhit'&&o.state!=='attack'){ia=sprite.artFrom;ib=k>.5?ib:ia===ib?ib:ib;k=transition;}
  sprite.artPose=k>.5?ib:ia;
  const a=sheet.frames[ia],b=sheet.frames[ib],g=sprite.ctx,scale=sheet.scale*ch.scale*2;
  g.clearRect(0,0,sprite.canvas.width,sprite.canvas.height);g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  if(mat===ch.mat2)g.filter='hue-rotate(155deg) saturate(.8)';if(o.flash)g.filter='brightness(2) saturate(.25)';
  const breath=(!o.state||o.state==='idle')?Math.sin(now*.075)*1.3:0;
  const w=(a.w+(b.w-a.w)*k)*scale,h=(a.h+(b.h-a.h)*k)*scale;
  const shift=(ia===7||ib===7||ia===9||ib===9)?8*ch.scale*2*Math.sin(Math.PI*k):0;
  const rect={x:224-w/2+shift,y:384-h-breath,w,h:h+breath},bones=mixedBones(ia,ib,k);
  const organic=ch.id!=='chiron'&&ia!==ib&&k>.005&&k<.995;
  if(ia===ib||k<.005)drawMorphed(g,a,ia,bones,rect,1,false);
  else if(k>.995)drawMorphed(g,b,ib,bones,rect,1,false);
  else{g.globalCompositeOperation='lighter';drawMorphed(g,a,ia,bones,rect,1-k,organic);drawMorphed(g,b,ib,bones,rect,k,organic);}
  g.restore();
  sprite.joints.hf=[42*ch.scale,-56*ch.scale]; sprite.joints.hb=[25*ch.scale,-52*ch.scale];
  sprite.joints.ff=[45*ch.scale,-42*ch.scale]; sprite.joints.fb=[32*ch.scale,-38*ch.scale];
  return true;
}

export function artReport() {
 return {fighters:[...sheets].map(([id,s])=>({id,frames:s.frames.length,valid:s.frames.every(f=>f.w>0&&f.h>0)})),stages:[...stageArt.keys()]};
}
