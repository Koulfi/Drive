import { NEW_FIGHTERS } from './content.js';
/** Illustrated atlases: 4×4 poses, shared scale and grounded registration. */
const sheets = new Map();
export const stageArt = new Map();
const ids = ['akio','shen','jules','deon','kage','aran','victor','nova',...NEW_FIGHTERS.map(f=>f.id)];
function load(src) { return new Promise((resolve,reject) => { const i = new Image(); i.onload = () => resolve(i); let fallback=false; i.onerror = () => { if(fallback){reject(new Error(src));return;} fallback=true;i.src=new URL(src,import.meta.url).href; }; i.src = new URL(src.replace(/\.png$/,'.webp'), import.meta.url).href; }); }
export async function loadArt() {
  const results = await Promise.allSettled([
    ...ids.map(async id => { const image = await load(`../assets/fighters/${id}.png`); sheets.set(id, prepare(image)); }),
    ...['temple','rooftop','docks',...NEW_FIGHTERS.map(f=>f.stage)].map(async id => stageArt.set(id, await load(`../assets/stages/${id}.png`)))
  ]);
  results.forEach((r,i) => { if(r.status === 'rejected') console.warn('Asset unavailable:', i); });
}
function prepare(image) {
  const cw = Math.floor(image.width/4), ch = Math.floor(image.height/4);
  const frames = [];
  for(let n=0;n<16;n++) {
    const c = document.createElement('canvas'); c.width=cw; c.height=ch;
    const g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(image,Math.round((n%4)*image.width/4),Math.round(Math.floor(n/4)*image.height/4),cw,ch,0,0,cw,ch);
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
function frameFor(o) {
  const s=o.state, t=o.time||0, m=o.move;
  if(!s || s==='idle') return Math.floor(t/18)%2;
  if(s==='walk'||s==='dash'||s==='backdash') return 2+Math.floor(t/(s==='walk'?8:4))%2;
  if(s==='crouch'||s==='prejump'||s==='getup') return 4;
  if(s==='jump') return 5;
  if(s==='blockstun') return 15;
  if(s==='hit'||s==='airhit') return 12;
  if(s==='down'||s==='ko') return 13;
  if(s==='win') return 14;
  if(s==='attack' && m) {
    const f=o.frame||0, wind=f<m.s, recovery=o.phase===2 || f>=m.s+(m.a||m.dur?.[o.strong||0]||12);
    if(recovery) return 6;
    if(m.type==='proj'||m.type==='tele'||m.throw) return wind?6:11;
    if(m.type==='rise') return wind?8:10;
    const kick=m.limb==='ff'||m.limb==='fb'||m.btn==='k'||m.pose?.some(p=>/^(lk|hk|jk|knee|axe|slide)/.test(p));
    return kick?(wind?8:9):(wind?6:7);
  }
  return 0;
}
export function renderIllustrated(sprite,ch,mat,p,o) {
  const sheet=sheets.get(ch.id); if(!sheet) return false;
  const frame=sheet.frames[frameFor(o)], g=sprite.ctx;
  const scale=sheet.scale*ch.scale*2;
  g.clearRect(0,0,sprite.canvas.width,sprite.canvas.height);
  g.save(); g.imageSmoothingEnabled=true; g.imageSmoothingQuality='high';
  const alt=mat===ch.mat2;
  if(alt) g.filter='hue-rotate(155deg) saturate(.8)';
  if(o.flash) g.filter='brightness(2.4) saturate(.2)';
  const idle=!o.state||o.state==='idle', breath=idle?Math.sin((o.time||0)*.085)*.8:0;
  // Atlas frames share a scale; crouches and knockdowns retain their natural height.
  const width=frame.w*scale, height=frame.h*scale;
  const shift=frameFor(o)===7||frameFor(o)===9 ? 10*ch.scale*2 : 0;
  g.drawImage(frame.c,frame.x0,frame.y0,frame.w,frame.h,224-width/2+shift,384-height-breath,width,height+breath);
  g.restore();
  sprite.joints.hf=[42*ch.scale,-56*ch.scale]; sprite.joints.hb=[25*ch.scale,-52*ch.scale];
  sprite.joints.ff=[45*ch.scale,-42*ch.scale]; sprite.joints.fb=[32*ch.scale,-38*ch.scale];
  return true;
}

export function artReport() {
 return {fighters:[...sheets].map(([id,s])=>({id,frames:s.frames.length,valid:s.frames.every(f=>f.w>0&&f.h>0)})),stages:[...stageArt.keys()]};
}
