import {clips,takes} from './vocal-clips.js';

export const cues=['effort','strike','special','fury','hurt','ko','win'];
// Dedicated performer, playback ratio and vocal presence in dB.
export const voices={
 akio:["baggo",1,1],
 shen:["halgrimm",0.98,-1],
 jules:["jules",1.015,1],
 deon:["bosch",0.92,-2],
 kage:["kage",0.965,-2],
 aran:["aran",1.025,0],
 victor:["victor",0.92,0],
 nova:["batec",1.055,2],
 orion:["orion",0.96,-1],
 elise:["sky",1,1],
 ace:["ace",0.955,2],
 iris:["iris",0.94,0],
 volt:["volt",1.035,2],
 pip:["pip",1.045,1],
 razor:["razor",0.9,2],
 zeta:["zeta",1.06,2],
 kick:["kick",1.01,2],
 riley:["riley",1.01,1],
 maya:["martian",0.975,0],
 lyra:["lyra",1.015,0],
 nyx:["volonda",0.91,2],
 scarlet:["scarlet",1.01,2],
 diya:["diya",0.94,0],
 amina:["amina",0.9,0],
 pixel:["pixel",1.09,2],
 ada:["ame",1,0],
 verse:["verse",0.935,1],
 skye:["skye",1.04,1],
 morrigan:["morrigan",0.95,-2],
 nora:["nora",1.02,0],
 chiron:["chiron",0.89,-2],
 bront:["bront",0.855,-1],
};
const gainFor={effort:.56,strike:.77,special:.93,fury:1,hurt:.66,ko:.99,win:.91};
const priority={effort:1,strike:2,hurt:3,special:4,fury:5,ko:6,win:5};
const rate=24000;
const banks=new Map();
export function loadVoice(id){
 const pack=voices[id][0];
 if(!banks.has(pack)){
  const loading=fetch(new URL('../assets/voices/'+pack+'.wav',import.meta.url))
   .then(response=>{
    if(!response.ok)throw Error('HTTP '+response.status);
    return response.arrayBuffer();
   }).then(data=>{
    // Packs are canonical mono WAVs. Preserve the exact cut points even on a
    // device that would resample decodeAudioData to 44.1 or 48 kHz.
    const view=new DataView(data);
    if(view.getUint32(24,true)!==rate||view.getUint16(22,true)!==1||
       view.getUint16(34,true)!==16||view.getUint32(40,true)!==data.byteLength-44)throw Error('Format vocal invalide');
    return new Int16Array(data,44);
   }).catch(e=>{banks.delete(pack);console.warn('Voix indisponible',pack,e.message);return null;});
  banks.set(pack,loading);
 }
 return banks.get(pack);
}
export function prepareVoices(ids){return Promise.all([...new Set(ids)].map(loadVoice));}
export function variants(id,kind){
 const pack=voices[id][0];
 return takes[pack][cues.indexOf(kind)];
}
export class VocalBank{
 constructor(){this.cache=new Map();this.active=new Map();this.next=new Map();this.requests=new Map();}
 choose(id,kind,side){
  const pool=variants(id,kind),key=id+side+kind,last=this.active.get(side);
  let i=this.next.get(key)??(Object.keys(voices).indexOf(id)+Math.abs(side))%pool.length;
  if(last?.id===id&&last.take===pool[i])i=(i+1)%pool.length;
  this.next.set(key,(i+1)%pool.length);
  return pool[i];
 }
 buffer(ctx,pack,pcm,take){
  const key=pack+'/'+take;
  if(!this.cache.has(key)){
   const [start,n]=clips[pack][take],buffer=ctx.createBuffer(1,n,rate),out=buffer.getChannelData(0);
   for(let i=0;i<n;i++)out[i]=pcm[start+i]/32768;
   this.cache.set(key,buffer);
   if(this.cache.size>56)this.cache.delete(this.cache.keys().next().value);
  }
  return this.cache.get(key);
 }
 stop(side){
  this.requests.delete(side);
  const old=this.active.get(side);
  if(!old)return;
  this.active.delete(side);
  const t=old.ctx.currentTime;
  old.level.gain.cancelScheduledValues(t);
  old.level.gain.setTargetAtTime(0,t,.006);
  try{old.source.stop(t+.028);}catch{}
 }
 async play(ctx,out,id,kind,side){
  const request={},at=ctx.currentTime;
  const previous=this.active.get(side);
  // One throat per fighter. Allow a confirmed heavy hit to replace a breath,
  // but never interrupt a KO with a weak grunt.
  if(side&&previous&&at<previous.until&&
    (priority[kind]<priority[previous.kind]||kind===previous.kind&&at-previous.at<.16))return;
  this.requests.set(side,request);
  const pcm=await loadVoice(id),t=ctx.currentTime;
  if(!pcm||ctx.state==='closed'||this.requests.get(side)!==request||(side&&t-at>.14))return;
  const [pack,ratio,presence]=voices[id],take=this.choose(id,kind,side);
  this.stop(side);
  const source=ctx.createBufferSource(),level=ctx.createGain(),eq=ctx.createBiquadFilter();
  const pan=ctx.createStereoPanner?.()||ctx.createGain();
  if(pan.pan)pan.pan.value=side*.23;
  source.buffer=this.buffer(ctx,pack,pcm,take);
  source.playbackRate.value=ratio*(.987+Math.random()*.026);
  eq.type='peaking';eq.frequency.value=2450;eq.Q.value=.75;eq.gain.value=presence;
  level.gain.value=gainFor[kind];
  source.connect(eq).connect(level).connect(pan).connect(out);
  const entry={ctx,id,take,source,kind,level,at:t,until:t+.8*source.buffer.duration/source.playbackRate.value};
  this.active.set(side,entry);
  source.onended=()=>{
   if(this.active.get(side)===entry)this.active.delete(side);
   for(const node of [source,eq,level,pan])node.disconnect();
  };
  source.start(t);
  return entry;
 }
}
