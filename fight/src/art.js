import { drawFootwork, makeRig } from './footwork.js';
import { posePlan, exposure, bodyMotion } from './motion-art.js';
import { NEW_FIGHTERS } from './content.js';
// The lobby only needs headshots. A match decodes the chosen cast and one panorama.
const sheets = new Map(), pending = new Map(), portraits = [];
export const stageArt = new Map(), cinema = {};
const ids = ['akio','shen','jules','deon','kage','aran','victor','nova',...NEW_FIGHTERS.map(f=>f.id)];
const stageIds=['temple','rooftop','docks',...NEW_FIGHTERS.map(f=>f.stage)];
const lowMemory=()=>matchMedia('(pointer: coarse)').matches||(navigator.deviceMemory&&navigator.deviceMemory<=4);
function load(file) {
 const img = new Image();
 img.src = new URL('../assets/'+file+'.webp', import.meta.url).href;
 return img.decode().then(()=>img);
}
async function request(key,job) {
 if(!pending.has(key))pending.set(key,job().catch(e=>console.warn('Illustration indisponible',key,e)).finally(()=>pending.delete(key)));
 return pending.get(key);
}
async function loadFighter(id){
 if(sheets.has(id))return;
 return request(id,async()=>{
  const [base,extra]=await Promise.all([load(id==='skye'?'cinema/skye':'fighters-v2/'+id),load('cinema/motion-'+id).catch(()=>null)]);
  const sheet=prepare(base,6);
  if(extra){
   const more=prepare(extra,4);
   sheet.removed+=more.removed;
   sheet.frames.push(...more.frames);
   // Chiron attacks forward with his front hooves. His rear kick faces away from the target.
   if(id==='chiron'){sheet.frames[9].strike=34;sheet.frames[20].strike=35;}
  }
  // Finish all readback and joint preparation before the first live frame.
  sheet.frames[0].rig=makeRig(sheet.frames[0],id,sheet.frames[7],sheet.frames[33]);
  sheets.set(id,sheet);
 });
}
async function loadStage(id){
 if(stageArt.has(id))return;
 return request(id,async()=>{
  const img=await load('cinema/arena-'+id).catch(()=>load('stages/'+id));
  stageArt.set(id,img);
 });
}
export async function matchArt(cast,stage){
 const chosen=new Set(cast);
 // Bound the number of decoded canvases kept between arcade rounds.
 for(const id of sheets.keys())if(!chosen.has(id))sheets.delete(id);
 for(const id of stageArt.keys())if(id!==stage&&!stageIds.slice(0,3).includes(id))stageArt.delete(id);
 await Promise.all([loadStage(stage),...[...chosen].map(loadFighter)]);
}
export async function loadArt(lobbyOnly=false) {
 const jobs=[...Array.from({length:8},(_,i)=>async()=>{portraits[i]??=await load('cinema/versus-'+i);}),
  ...['pyro','props','vortex'].map(id=>async()=>{cinema[id]??=await load('cinema/'+id);}),
  ...(lobbyOnly?stageIds.slice(0,3):stageIds).map(id=>()=>loadStage(id)),
  ...(lobbyOnly?[]:ids).map(id=>()=>loadFighter(id))];
 let cursor=0,done=0;
 await Promise.all(Array.from({length:4},async()=>{while(cursor<jobs.length){const index=cursor++;try{await jobs[index]();}catch(e){console.warn('Illustration indisponible',index,String(e));}done++;const status=document.getElementById('status');if(status)status.textContent=`PRÉPARATION DU TOURNOI · ${done} / ${jobs.length}`;}}));
}
export function headshot(g,index,x,y,w,h,flip=false,alt=false){
 const image=portraits[Math.floor(index/4)];if(!image)return false;
 const sw=image.width/2,sh=image.height/2,cell=index%4;
 const width=Math.min(sw,sh*w/h),height=Math.min(sh,sw*h/w);
 g.save();g.translate(x+(flip?w:0),y);if(flip)g.scale(-1,1);
 if(alt)g.filter='hue-rotate(155deg) saturate(.8)';
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 g.drawImage(image,cell%2*sw+(sw-width)/2,Math.floor(cell/2)*sh+(sh-height)*.25,width,height,0,0,w,h);
 g.restore();return true;
}
export function prop(g,cell,x,y,size,angle=0){
 const img=cinema.props;if(!img)return;
 const sw=img.width/4,sh=img.height/4;
 g.save();g.translate(x,y);g.rotate(angle);g.drawImage(img,cell%4*sw,Math.floor(cell/4)*sh,sw,sh,-size/2,-size/2,size,size);g.restore();
}
/** Remove low-alpha matte and disconnected flecks before they ever reach the renderer. */
export function cleanFrame(d,w,h) {
 const border=[];for(let x=0;x<w;x++){border.push(d[x*4+3],d[((h-1)*w+x)*4+3]);}for(let y=0;y<h;y++){border.push(d[(y*w)*4+3],d[(y*w+w-1)*4+3]);}border.sort((a,b)=>a-b);
 const background=border[Math.floor(border.length*.9)];
 // A few source atlases use a variable translucent matte. Use the actual opaque
 // peak of each pose, without cutting darker clothing or throwing away hair.
 const buckets=new Uint32Array(256);
 for(let i=3;i<d.length;i+=4)buckets[d[i]]++;
 let peak=255,area=0;
 while(peak>210&&(area+=buckets[peak])<w*h*.01)peak--;
 const coreCut=Math.min(245,Math.max(220,background+12,background>40?peak-14:220));
 const edgeCut=Math.max(90,coreCut-(background>40?7:38));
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
function prepare(image,columns) {
 const rows=4,sw=Math.floor(image.width/columns),sh=Math.floor(image.height/rows),ratio=Math.min(1,(lowMemory()?192:256)/Math.max(sw,sh)),cw=Math.round(sw*ratio),ch=Math.round(sh*ratio),frames=[];
 let removed=0;
 for(let n=0;n<rows*columns;n++){
  const c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,(n%columns)*sw,Math.floor(n/columns)*sh,sw,sh,0,0,cw,ch);
  const pixels=g.getImageData(0,0,cw,ch),d=pixels.data;removed+=cleanFrame(d,cw,ch);
  let x0=cw,y0=ch,x1=-1,y1=-1,occupied=0;
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(d[(y*cw+x)*4+3]>16){occupied++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  const w=x1-x0+1,h=y1-y0+1;
  c.width=Math.max(1,w);c.height=Math.max(1,h);g.putImageData(pixels,-x0,-y0);
  frames.push({c,offset:x0-cw/2,w,h,coverage:occupied/(cw*ch)});
 }
 // Use a common standing height across sheets. Preserve lower silhouettes on crouch / landing.
 const standing=(columns===6?[0,1,2,3,16,17]:[0,1,2,3]).map(i=>frames[i].h).sort((a,b)=>a-b);
 const ref=Math.max(1,standing[Math.floor(standing.length/2)]);
 for(const [i,f] of frames.entries()){
  const stride=columns===6?[0,1,2,3,16,17].includes(i):i<8;
  f.scale=92/(stride?Math.max(.82*ref,Math.min(1.16*ref,f.h)):ref);
  if(stride)f.offset=-f.w/2;
 }
 return {frames,removed};
}
const continuous=new Set(['idle','walk','dash','backdash','roll','prejump','jump','crouch','hit','blockstun','airhit','down','ko','getup','win','held','entrance','taunt']);
function poseFor(sheet,o){
 if(o.state==='atlas')return [o.poseIndex,o.poseIndex,0];
 if(!o.state||continuous.has(o.state))return [0,0,0];
 let [a,b,k]=exposure(...posePlan({...o,extended:sheet.frames.length===40}));
 a=sheet.frames[a].strike??a;b=sheet.frames[b].strike??b;
 // A long double exposure at full extension looks like an extra hand or foot.
 if(a!==b){
  const first=sheet.frames[a],second=sheet.frames[b];
  if(o.state==='attack'||Math.abs(first.w*first.scale-second.w*second.scale)>12||Math.abs(first.h*first.scale-second.h*second.scale)>12){
   a=b=k<.5?a:b;
  }
 }
 return [a,b,k];
}
function paintPose(g,sheet,ch,mat,o,[ia,ib,k]){
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(mat===ch.mat2)g.filter='hue-rotate(155deg) saturate(.8)';
 if(o.flash)g.filter='brightness(1.45) saturate(.6)';
 const rigged=(!o.state||continuous.has(o.state)||o.state==='attack')&&drawFootwork(g,sheet.frames[0],ch,o,ia);
 if(!rigged){
  const motion=bodyMotion(o);
  g.translate(motion.x*2,motion.y*2);g.rotate(motion.angle);
  const paint=(i,opacity)=>{
   const f=sheet.frames[i]||sheet.frames[0],s=2*ch.scale*f.scale;
   if(f.w<=0||f.h<=0)return;
   g.globalAlpha=opacity;g.drawImage(f.c,f.offset*s,-f.h*s,f.w*s,f.h*s);
  };
  if(ia===ib)paint(ia,1);
  else{g.globalCompositeOperation='lighter';paint(ia,1-k);paint(ib,k);}
 }
 g.restore();
}
// Paint at device resolution, without resampling through an intermediate 184 px fighter.
// Only two-pose exposures need a separate transparent compositing surface.
export function drawFighter(g,ch,mat,o){
 const sheet=sheets.get(ch.id);if(!sheet)return false;
 const pose=poseFor(sheet,o);if(pose[0]!==pose[1])return false;
 g.save();g.scale(.5,.5);paintPose(g,sheet,ch,mat,o,pose);g.restore();return true;
}
export function renderIllustrated(sprite,ch,mat,p,o) {
 const sheet=sheets.get(ch.id);if(!sheet)return false;
 const g=sprite.ctx;
 g.clearRect(0,0,sprite.canvas.width,sprite.canvas.height);g.save();
 g.translate(224,384);paintPose(g,sheet,ch,mat,o,poseFor(sheet,o));g.restore();
 sprite.joints.hf=[40*ch.scale,-59*ch.scale];sprite.joints.hb=[33*ch.scale,-56*ch.scale];sprite.joints.ff=[48*ch.scale,-43*ch.scale];sprite.joints.fb=[46*ch.scale,-42*ch.scale];
 return true;
}

export function artReport() {
 return {portraits:portraits.filter(Boolean).length*4,effects:!!cinema.pyro&&!!cinema.vortex,props:!!cinema.props,fighters:[...sheets].map(([id,s])=>({id,rest:s.frames[0].rig?.rest,frames:s.frames.length,removedMattePixels:s.removed,valid:s.frames.every(f=>f.w>0&&f.h>0&&f.coverage<.8)})),stages:[...stageArt.keys()]};
}
