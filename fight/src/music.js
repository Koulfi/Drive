/** Original 32-bar arrangements. Audio-clock scheduling, distinct instruments and room bus. */
const hz=n=>440*2**((n-69)/12);
export const THEMES=[
 {bpm:132,root:50,chords:[0,8,3,10],lead:[0,7,10,12,14,12,10,7,5,7,3,5,7,10,7,2],title:'Moonlit Resolve',style:'pluck'},
 {bpm:148,root:45,chords:[0,3,8,5],lead:[12,10,7,3,0,7,10,12,7,3,7,10,14,12,10,7],title:'Neon Breaker',style:'drive'},
 {bpm:138,root:40,chords:[0,5,8,7],lead:[7,12,14,15,14,12,10,7,3,7,10,12,10,7,5,3],title:'Ember Horizon',style:'rock'},
 {bpm:124,root:47,chords:[0,10,5,8],lead:[19,14,12,7,3,7,14,10,12,7,0,7,2,3,7,10],title:'Orbital Drift',style:'glass'},
 {bpm:144,root:48,chords:[0,5,8,7],lead:[12,14,15,19,20,19,15,14,12,7,8,12,11,8,7,5],title:'Dernier acte',style:'strings'},
 {bpm:116,root:42,chords:[0,8,5,10],lead:[3,7,10,12,7,3,5,6,7,10,7,3,12,10,7,0],title:'After Hours',style:'break'},
 {bpm:156,root:43,chords:[0,3,10,5],lead:[0,0,12,10,7,5,3,5,7,7,12,10,7,3,5,3],title:'Riot Avenue',style:'punk'},
 {bpm:128,root:50,chords:[0,1,7,5],lead:[0,1,4,7,8,7,4,1,7,8,12,13,12,8,7,4],title:'Soleil de cuivre',style:'drums'},
 {bpm:136,root:46,chords:[0,8,10,3],lead:[7,10,12,7,15,14,10,7,5,7,10,12,17,15,14,10],title:'Voltage Club',style:'club'}
];
// Stage order from makeStages(). The tempo selected here also drives Studio rythme.
const tracks=[0,1,2,3,4,8,3,1,4,6,3,5,8,5,5,6,4,7,7,1,3,5,8,4,0,0,2];
const kicks={
 pluck:[0,6,8,11],drive:[0,4,8,12],rock:[0,3,6,8,10],glass:[0,8,11],
 strings:[0,6,8],break:[0,3,7,10,14],punk:[0,2,6,8,10,14],drums:[0,3,6,10,12],club:[0,4,8,12]
};
export class Score {
 constructor(sound) { this.sound=sound; this.nodes=new Set(); this.intensity=0; this.volume=.7; }
 select(index){this.theme=THEMES[tracks[index]??0];this.step=60/this.theme.bpm/4;}
 start(index=0,offset=0) {
  this.stop(); const c=this.sound.ctx; if(!c) return;
  this.c=c;this.select(index);
  this.bus=c.createGain(); this.bus.gain.value=this.volume*.8;
  const comp=c.createDynamicsCompressor(); comp.threshold.value=-16;comp.ratio.value=4;
  this.bus.connect(comp).connect(this.sound.musicOut||this.sound.out);
  this.delay=c.createDelay(.8);this.delay.delayTime.value=60/this.theme.bpm*.75;
  const feedback=c.createGain();feedback.gain.value=.28;
  const wet=c.createGain();wet.gain.value=.18;
  const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=3200;
  this.delay.connect(filter).connect(feedback).connect(this.delay);filter.connect(wet).connect(this.bus);
  this.links=[this.bus,comp,this.delay,feedback,wet,filter];
  this.index=Math.ceil(offset/this.step);this.next=c.currentTime+(offset>0?.01:.08)+this.index*this.step-offset;this.running=true;
  this.timer=setInterval(()=>this.schedule(),35);this.schedule();
 }
 stop() {
  clearInterval(this.timer);this.running=false;
  for(const n of this.nodes) { try{n.stop();}catch{} } this.nodes.clear();
  for(const n of this.links||[]) n.disconnect();this.links=[];
 }
 osc(type,n,t,dur,volume,{cut=5000,pan=0,attack=.005,release=.14,delay=false,detune=0}={}) {
  const c=this.c,o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter(),p=c.createStereoPanner?.()||c.createGain();
  o.type=type;o.frequency.value=hz(n);o.detune.value=detune;f.type='lowpass';f.frequency.setValueAtTime(cut,t);f.frequency.exponentialRampToValueAtTime(Math.max(180,cut*.3),t+dur+release);
  if(p.pan)p.pan.value=pan;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+attack);g.gain.exponentialRampToValueAtTime(Math.max(.001,volume*.55),t+dur);g.gain.exponentialRampToValueAtTime(.0001,t+dur+release);
  o.connect(f).connect(g).connect(p).connect(this.bus);if(delay) p.connect(this.delay);
  this.nodes.add(o);o.onended=()=>{this.nodes.delete(o);o.disconnect();f.disconnect();g.disconnect();p.disconnect();};o.start(t);o.stop(t+dur+release+.02);
 }
 drum(kind,t,v=1) {
  const c=this.c;
  if(kind==='kick') {
   const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);g.gain.setValueAtTime(.6*v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.28);o.connect(g).connect(this.bus);o.start(t);o.stop(t+.3);this.nodes.add(o);o.onended=()=>{this.nodes.delete(o);o.disconnect();g.disconnect();};return;
  }
  const s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter(),p=c.createStereoPanner?.()||c.createGain();s.buffer=this.sound.noiseBuf;
  const sn=kind==='snare',cr=kind==='crash'; const duration=sn?.17:cr?.7:.045;
  f.type=sn?'bandpass':'highpass';f.frequency.value=sn?1900:cr?4800:7800;f.Q.value=sn?.7:.5;if(p.pan)p.pan.value=sn?-.1:.35;
  g.gain.setValueAtTime((sn?.3:cr?.13:.09)*v,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  s.connect(f).connect(g).connect(p).connect(this.bus);s.start(t,.1);s.stop(t+duration+.01);this.nodes.add(s);s.onended=()=>{this.nodes.delete(s);s.disconnect();f.disconnect();g.disconnect();p.disconnect();};
  if(sn) this.osc('triangle',50,t,.035,.15*v,{cut:1800,release:.08});
 }
 schedule() {
  if(!this.running)return;const c=this.c;
  if(this.next<c.currentTime-.3) this.next=c.currentTime+.03;
  while(this.next<c.currentTime+.18) {
   this.tick(this.index++,this.next);this.next+=this.step;
  }
 }
 tick(i,t) {
  const th=this.theme,s=i%16,bar=Math.floor(i/16)%32,section=Math.floor(bar/8);
  const style=th.style,offset=th.chords[Math.floor(bar/2)%4],root=th.root+offset;
  const full=section>0,bridge=section===2,climax=section===3||this.intensity>.55;
  const hard=style==='rock'||style==='punk',soft=style==='glass'||style==='pluck';
  const shuffle=style==='break'||style==='drums',dance=style==='drive'||style==='club';
  const minor=offset===0||offset===5||style==='drums',third=minor?3:4;
  const swing=shuffle&&s%2?this.step*.135:0;
  t+=swing;
  if((!bridge||climax||s%8===0)&&kicks[style].includes(s))this.drum('kick',t,s===0?1.1:.88);
  if(s===4||s===12){
   this.drum('snare',t,bridge?.58:.93);
   if(dance||hard)this.drum('snare',t+.017,.32);
  }
  if(s%2===0||(climax&&s>8))this.drum('hat',t,s%4===2?.76:.36);
  if(bar%8===0&&s===0)this.drum('crash',t,.83);
  if(bar%8===7&&s>=13)this.drum('snare',t,.37+(s-13)*.2);
  if((style==='drums'||style==='pluck')&&[3,7,10,14].includes(s)){
   this.osc('sine',s===7?48:55,t,.04,.16,{pan:s<8?-.34:.34,release:.13});
   this.drum('hat',t+.006,.34);
  }
  // Alternate a syncopated bass response with sustained downbeats.
  const bass=shuffle?[0,3,6,10,13]:dance?[2,6,10,14]:hard?[0,2,4,6,8,10,12,14]:[0,6,8,11,14];
  if(bass.includes(s)){
   const note=root-12+(s===14&&bar%2?7:s===6&&full?12:0);
   const length=this.step*(soft||shuffle?1.65:1.04);
   this.osc(hard?'sawtooth':'triangle',note,t,length,.105,{cut:hard?1200:760,release:.05});
   this.osc('sine',note,t,length,.145,{cut:1100,release:.075});
  }
  if(s===0&&bar%2===0)for(const [j,n] of [0,third,7,14].entries()){
   this.osc(style==='strings'?'sawtooth':'triangle',root+12+n,t,this.step*29,.037,
    {pan:(j-1.5)*.49,attack:.21,release:.52,cut:style==='strings'?1550:3400,detune:j%2?8:-6,delay:true});
  }
  if((hard||dance||climax)&&s%4===2&&!bridge)for(const [j,n] of [0,7,12].entries()){
   this.osc('sawtooth',root+n,t,hard?.133:.068,hard?.058:.032,{cut:hard?2350:1680,release:.08,pan:j%2?.54:-.54,detune:j*5-4});
  }
  if(bridge){
   if(s%2===0)this.osc('triangle',root+24+[0,7,12,14,12,7,third,7][s/2],t,.1,.087,{cut:5100,pan:Math.sin(i)*.56,delay:true,release:.3});
   return;
  }
  // Four distinct rhythmic phrases, with rests between the two lead voices.
  const pattern=shuffle?[0,3,6,7,10,13]:hard?[0,2,4,7,8,10,12]:soft?[0,4,6,10,12]:[0,2,5,6,8,11,12,14];
  const k=pattern.indexOf(s);
  if(k<0||(bar%4===3&&s>=10)||(!full&&bar<2&&s>7))return;
  const note=th.root+12+th.lead[(k+(bar%2)*8+(bar%4>=2?3:0))%16];
  const len=this.step*Math.min(3.8,(pattern[k+1]??16)-s)*(hard?.72:.87);
  const pluck=soft||style==='drums'||shuffle;
  this.osc(pluck?'triangle':'sawtooth',note,t,len,pluck?.097:.063,
    {cut:pluck?5800:2900,attack:style==='strings'?.032:.005,release:pluck?.24:.12,delay:true,detune:-4,pan:-.14});
  this.osc('sine',note+(pluck?12:0),t+.009,len*.83,.067,{cut:5800,release:.18,detune:6,pan:.18});
  if(climax)this.osc('triangle',note+12,t,len,.032,{pan:.38,delay:true});
 }
}
