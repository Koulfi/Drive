/** Original nonverbal battle cries. No speech engine, downloads or permissions.
 * Each profile sets pitch, vocal tract scale, roughness and vowel onset. */
export const voices={
 akio:[152,1,.21,1],shen:[118,.94,.13,2],jules:[132,1.02,.27,0],deon:[106,.89,.24,2],
 kage:[128,.97,.34,1],aran:[141,.99,.14,0],victor:[112,.92,.16,2],nova:[174,1.05,.11,1],
 orion:[135,.93,.14,2],elise:[254,1.17,.05,1],ace:[230,1.12,.14,0],iris:[215,1.09,.08,2],
 volt:[185,1.04,.34,0],pip:[201,1.11,.22,1],razor:[126,.96,.41,0],zeta:[296,1.24,.2,2],
 kick:[163,1.03,.22,1],riley:[234,1.14,.18,0],maya:[211,1.12,.1,1],lyra:[201,1.07,.19,2],
 nyx:[188,1.04,.36,0],scarlet:[224,1.1,.12,1],diya:[244,1.13,.15,2],amina:[183,1,.2,0],
 pixel:[271,1.21,.09,1],ada:[239,1.17,.07,2],verse:[115,.9,.29,0],skye:[264,1.19,.12,1],
 morrigan:[194,1.05,.19,2],nora:[221,1.15,.06,0],chiron:[96,.85,.31,0],bront:[78,.79,.52,2]
};
const vowels=[
 [580,1770,2460,3390],[330,2160,2830,3600],[390,810,2200,3150],
 [840,1260,2620,3480],[580,940,2420,3300],[470,1460,2310,3080]
];
const calls={
 effort:[.145,1.43,1.02,5,4],strike:[.232,1.61,1.03,0,3],
 special:[.375,1.75,1.13,null,3],fury:[.59,1.93,1.16,null,3],
 hurt:[.21,1.24,.74,3,5],ko:[.64,1.52,.62,3,4],win:[.43,1.58,1.36,2,0]
};
const tau=Math.PI*2;
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
export const voiceRate=24000;
export function vocalSample(id,kind){
 const [pitch,scale,grit,onset]=voices[id]||voices.akio;
 const [duration,top,end,from,to]=calls[kind];
 const pain=kind==='hurt'||kind==='ko',long=duration>.3;
 const samples=new Float32Array(Math.round(voiceRate*duration));
 const f0=vowels[from??onset],f1=vowels[to],count=samples.length;
 // Four parallel, damped resonances. Update the coefficients at sub-millisecond
 // intervals as the mouth opens, rather than holding a static oscillator chord.
 const filters=[95,125,190,275].map((bw,i)=>{
  const r=Math.exp(-Math.PI*bw/voiceRate);
  return {x:0,y:0,a:0,b:r*r,r,gain:(1-r)*[1,.68,.39,.2][i]};
 });
 let phase=0,cycle=0,pressure=0,previous=0,peak=.001,seed=Math.round(pitch*643+count);
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)/2147483648);
 for(let i=0;i<count;i++){
  const u=i/count,t=i/voiceRate;
  const open=smooth((u-(long?.08:0))/(pain?.71:long?.31:.28));
  if(!(i%16))for(let j=0;j<4;j++){
   const f=filters[j],hz=(f0[j]+(f1[j]-f0[j])*open)*scale*(1-.09*smooth((u-.71)/.29));
   const omega=tau*hz/voiceRate;f.a=2*f.r*Math.cos(omega);f.level=f.gain*Math.sin(omega);
  }
  const swell=smooth(u/(pain?.04:.2)),fall=smooth((u-(long?.36:.2))/(long?.64:.8));
  const hz=pitch*((.91+(top-.91)*swell)*(1-fall)+end*fall);
  phase+=hz*(1+.022*Math.sin(t*37)+.012*Math.sin(161*t)+pressure)/voiceRate;
  if(phase>=1){phase-=1;cycle++;pressure=noise()*(.022+grit*.12);}
  const air=noise(),voice=smooth(t/(pain?.009:.031))*(1-smooth((u-.77)/.23));
  const flow=phase<.4?.5-.5*Math.cos(Math.PI*phase/.4):phase<.63?Math.cos((phase-.4)*Math.PI/.46):0;
  const glottis=(flow-previous)*voiceRate/(hz*5);previous=flow;
  const pulse=glottis*voice*(1+(cycle%2?grit:-grit)+air*.08);
  const input=pulse+air*(.09+grit*.18+.64*(1-voice));
  let sample=0;
  for(let j=0;j<4;j++){
   const f=filters[j],y=f.a*f.x-f.b*f.y+input*f.level;
   f.y=f.x;f.x=y;sample+=y;
  }
  const env=smooth(t/.009)*(1-smooth((u-(pain?.54:.68))/(pain?.46:.32)));
  const rasp=1+grit*.45*Math.sin(205*t)+.06*Math.sin(59*t);
  samples[i]=Math.tanh(sample*3.1)*env*rasp;
  peak=Math.max(peak,Math.abs(samples[i]));
 }
 for(let i=0;i<count;i++)samples[i]*=.85/peak;
 return samples;
}
export class VocalBank{
 constructor(){this.cache=new Map();this.active=new Map();this.next=0;}
 buffer(c,id,kind){
  const key=id+kind;
  if(!this.cache.has(key)){
   const data=vocalSample(id,kind),b=c.createBuffer(1,data.length,voiceRate);
   b.getChannelData(0).set(data);this.cache.set(key,b);
   if(this.cache.size>56)this.cache.delete(this.cache.keys().next().value);
  }
  return this.cache.get(key);
 }
 play(c,out,id,kind,side){
  const t=c.currentTime,previous=this.active.get(side);
  if(previous&&t<previous.until&&kind!=='ko'&&kind!=='fury')return;
  const source=c.createBufferSource(),gain=c.createGain(),pan=c.createStereoPanner?.()||c.createGain();
  if(pan.pan)pan.pan.value=side*.29;
  source.buffer=this.buffer(c,id,kind);
  source.playbackRate.value=[1.015,.954,1.048,.99][this.next++%4];
  gain.gain.value=kind==='effort'?.44:kind==='hurt'?.55:.81;
  source.connect(gain).connect(pan).connect(out);
  const entry={source,until:t+Math.max(.275,source.buffer.duration*.91)};
  if(previous){try{previous.source.stop(t+.008);}catch{}}
  this.active.set(side,entry);
  source.onended=()=>{
   if(this.active.get(side)===entry)this.active.delete(side);
   source.disconnect();gain.disconnect();pan.disconnect();
  };
  source.start(t);
 }
}
