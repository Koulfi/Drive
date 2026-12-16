import {clips} from './vocal-clips.js';

// Unvoiced breaths, accented strikes, techniques, finishers, hits, KOs, victories.
// Keep each role within a single recording session so its timbre stays consistent.
export const cues=['effort','strike','special','fury','hurt','ko','win'];
const takes={
 baggo:[[6,7,18,1,14],[0,2,3,10,12,22],[9,4,15,20],[16,9,4],[17,13,23,21],[16,13,2],[4,12,9]],
 batec:[[1,2,4,5,12],[0,3,7,8,11],[6,9,14,15],[18,6,16],[19,20,21,17],[18,10,8],[6,14,13]],
 halgrimm:[[7,5,4],[1,2,4],[3,0,2],[6,0],[4,5,7],[3,6],[0,2]],
 bosch:[[20,21,11,29],[12,15,23,24,32],[13,16,19,25,33],[14,17,28,34],[5,22,31,38],[35,36,39,40],[3,4,6,7,18,41]],
 martian:[[0,1,3,5],[2,6,11],[4,7,8],[8,4],[0,2,5],[7,4],[6,8]],
 volonda:[[5,8,10,20,30],[4,7,11,12,21],[9,13,14,15,22],[25,29,9],[18,19,23,24],[25,13,29],[31,32,34]],
 ame:[[1,4,5,9,19],[0,13,15,16,25],[3,14,21,24],[2,6,17],[22,23,25,13],[14,6,2],[3,21,24]],
 sky:[[0,1,3],[2,5,1],[2,4],[4,5],[0,3,5],[4,2],[5,1]]
};
// Performer, playback ratio, presence in dB. Small changes preserve natural diction.
export const voices={
 akio:['baggo',1,1],shen:['halgrimm',.98,-1],jules:['batec',.94,1],deon:['bosch',.92,-2],
 kage:['bosch',.97,1],aran:['halgrimm',1.045,1],victor:['baggo',.925,-2],nova:['batec',1.055,2],
 orion:['baggo',.97,-3],elise:['sky',1,1],ace:['volonda',1.03,1],iris:['ame',.955,-1],
 volt:['batec',1.02,1],pip:['bosch',1.095,2],razor:['baggo',.95,2],zeta:['martian',1.12,2],
 kick:['baggo',1.055,1],riley:['sky',1.04,1],maya:['martian',.975,0],lyra:['volonda',.995,1],
 nyx:['volonda',.91,2],scarlet:['ame',.98,1],diya:['sky',1.025,-1],amina:['volonda',.935,-1],
 pixel:['martian',1.055,1],ada:['ame',1,0],verse:['bosch',.94,1],skye:['sky',1.075,2],
 morrigan:['ame',.895,-2],nora:['martian',.935,-1],chiron:['halgrimm',.88,-1],bront:['bosch',.795,-3]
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
