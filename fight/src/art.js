import { posePlan, exposure, bodyMotion } from './motion-art.js';
import { NEW_FIGHTERS } from './content.js';
/** Illustrated atlases: 4×4 poses, shared scale and grounded registration. */
const sheets = new Map();
export const stageArt = new Map();
const ids = ['akio','shen','jules','deon','kage','aran','victor','nova',...NEW_FIGHTERS.map(f=>f.id)];
function load(src) { return new Promise((resolve,reject) => { const i = new Image(); i.onload = () => resolve(i); let fallback=false; i.onerror = () => { if(fallback){reject(new Error(src));return;} fallback=true;i.src=new URL(src,import.meta.url).href; }; i.src = new URL(src.replace(/\.png$/,'.webp'), import.meta.url).href; }); }
const lowMemory=()=>matchMedia('(pointer: coarse)').matches||(navigator.deviceMemory&&navigator.deviceMemory<=4);
function stageBitmap(image){const scale=Math.min(1,(lowMemory()?1024:1536)/image.width,(lowMemory()?512:768)/image.height);if(scale===1)return image;const c=document.createElement('canvas');c.width=Math.round(image.width*scale);c.height=Math.round(image.height*scale);c.getContext('2d').drawImage(image,0,0,c.width,c.height);return c;}
export async function loadArt() {
 const jobs=[...ids.map(id=>async()=>{if(!sheets.has(id))sheets.set(id,prepare(await load(`../assets/fighters-v2/${id}.png`)));}),...['temple','rooftop','docks',...NEW_FIGHTERS.map(f=>f.stage)].map(id=>async()=>{if(!stageArt.has(id))stageArt.set(id,stageBitmap(await load(`../assets/stages/${id}.png`)));})];
 let cursor=0,done=0;
 await Promise.all(Array.from({length:4},async()=>{while(cursor<jobs.length){const index=cursor++;try{await jobs[index]();}catch(e){console.warn('Illustration indisponible',index,String(e));}done++;const status=document.getElementById('status');if(status)status.textContent=`PREPARATION DU TOURNOI : ${done} / ${jobs.length}`;}}));
}

/** Remove low-alpha matte and disconnected flecks before they ever reach the renderer. */
export function cleanFrame(d,w,h) {
 const border=[];for(let x=0;x<w;x++){border.push(d[x*4+3],d[((h-1)*w+x)*4+3]);}for(let y=0;y<h;y++){border.push(d[(y*w)*4+3],d[(y*w+w-1)*4+3]);}border.sort((a,b)=>a-b);
 const coreCut=Math.min(245,Math.max(220,border[Math.floor(border.length*.9)]+12)),edgeCut=Math.max(90,coreCut-20);
 const n=w*h,seen=new Uint8Array(n),keep=new Uint8Array(n),queue=new Int32Array(n);let largest=[];
 for(let start=0;start<n;start++){
  if(seen[start]||d[start*4+3]<coreCut)continue;
  let head=0,tail=1;queue[0]=start;seen[start]=1;
  while(head<tail){const p=queue[head++],x=p%w,y=Math.floor(p/w);for(const q of [x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1])if(q>=0&&!seen[q]&&d[q*4+3]>=coreCut){seen[q]=1;queue[tail++]=q;}}
  if(tail>largest.length)largest=Array.from(queue.subarray(0,tail));
 }
 for(const p of largest)keep[p]=1;
 // A one-pixel fringe keeps hair/cloth edges soft, but cannot carry a diffuse matte.
 const core=keep.slice();for(const p of largest){const x=p%w,y=Math.floor(p/w);for(const q of [x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1])if(q>=0&&d[q*4+3]>=edgeCut)keep[q]=1;}
 let removed=0;
 for(let i=0;i<n;i++){const a=i*4+3;if(!keep[i]){if(d[a])removed++;d[a]=0;d[a-1]=d[a-2]=d[a-3]=0;}else d[a]=core[i]?255:Math.max(0,Math.min(255,Math.round((d[a]-edgeCut)*255/Math.max(1,coreCut-edgeCut))));}
 return removed;
}
function prepare(image) {
 const columns=6,rows=4,sw=Math.floor(image.width/columns),sh=Math.floor(image.height/rows),ratio=Math.min(1,(lowMemory()?192:256)/Math.max(sw,sh)),cw=Math.round(sw*ratio),ch=Math.round(sh*ratio),frames=[];
 let removed=0;
 for(let n=0;n<24;n++){
  const c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,(n%columns)*sw,Math.floor(n/columns)*sh,sw,sh,0,0,cw,ch);
  const pixels=g.getImageData(0,0,cw,ch),d=pixels.data;removed+=cleanFrame(d,cw,ch);
  let x0=cw,y0=ch,x1=-1,y1=-1,occupied=0;
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(d[(y*cw+x)*4+3]>16){occupied++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  g.putImageData(pixels,0,0);frames.push({c,x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1,coverage:occupied/(cw*ch)});
 }
 return {frames,scale:92/frames[0].h,cw,ch,removed};
}
export function renderIllustrated(sprite,ch,mat,p,o) {
 const sheet=sheets.get(ch.id);if(!sheet)return false;
 let [ia,ib,k]=o.state==='atlas'?[o.poseIndex,o.poseIndex,0]:posePlan(o);[ia,ib,k]=exposure(ia,ib,k);
 const g=sprite.ctx,scale=sheet.scale*ch.scale*2,motion=bodyMotion(o);
 g.clearRect(0,0,sprite.canvas.width,sprite.canvas.height);g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(mat===ch.mat2)g.filter='hue-rotate(155deg) saturate(.8)';if(o.flash)g.filter='brightness(1.45) saturate(.6)';
 g.translate(224+motion.x*2,384+motion.y*2);g.rotate(motion.angle);
 const paint=(i,alpha)=>{const a=sheet.frames[i];g.globalAlpha=alpha;g.drawImage(a.c,a.x0,a.y0,a.w,a.h,(a.x0-sheet.cw/2)*scale,-a.h*scale,a.w*scale,a.h*scale);};
 if(ia===ib)paint(ia,1);else{g.globalCompositeOperation='lighter';paint(ia,1-k);paint(ib,k);}
 g.restore();
 sprite.joints.hf=[40*ch.scale,-59*ch.scale];sprite.joints.hb=[33*ch.scale,-56*ch.scale];sprite.joints.ff=[48*ch.scale,-43*ch.scale];sprite.joints.fb=[46*ch.scale,-42*ch.scale];
 return true;
}

export function artReport() {
 return {fighters:[...sheets].map(([id,s])=>({id,frames:s.frames.length,removedMattePixels:s.removed,valid:s.frames.every(f=>f.w>0&&f.h>0&&f.coverage<.8)})),stages:[...stageArt.keys()]};
}
