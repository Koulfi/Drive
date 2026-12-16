/** Original 32-bar arrangements. Audio-clock scheduling, distinct instruments and room bus. */
const hz=n=>440*2**((n-69)/12);
const THEMES=[
 {bpm:132,root:50,chords:[0,8,3,10],lead:[0,7,10,12,14,12,10,7,5,7,3,5,7,10,7,2],title:'Moonlit Resolve'},
 {bpm:148,root:45,chords:[0,8,5,7],lead:[12,10,7,3,0,7,10,14,12,7,5,3,7,10,14,15],title:'Neon Breaker'},
 {bpm:138,root:40,chords:[0,3,8,7],lead:[7,12,14,15,14,12,10,7,3,7,10,12,10,7,5,3],title:'Ember Horizon'}
];
export class Score {
 constructor(sound) { this.sound=sound; this.nodes=new Set(); this.intensity=0; this.volume=.7; }
 select(index){this.theme=THEMES[index%THEMES.length];this.step=60/this.theme.bpm/4;}
 start(index=0,offset=0) {
  this.stop(); const c=this.sound.ctx; if(!c) return;
  this.c=c;this.select(index);
  this.bus=c.createGain(); this.bus.gain.value=this.volume*.8;
  const comp=c.createDynamicsCompressor(); comp.threshold.value=-16;comp.ratio.value=4;
  this.bus.connect(comp).connect(this.sound.out);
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
  const th=this.theme,s=i%16,bar=Math.floor(i/16)%32,section=Math.floor(bar/8),root=th.root+th.chords[Math.floor(bar/2)%4];
  const full=section>0,bridge=section===2,climax=section===3||this.intensity>.5;
  if(s===0||s===8||(full&&[6,11].includes(s))||(climax&&s===14))this.drum('kick',t);
  if(s===4||s===12)this.drum('snare',t);
  if(s%2===0||climax)this.drum('hat',t,s%4===0?.8:.45);
  if(bar%8===0&&s===0)this.drum('crash',t);
  if(bar%8===7&&s>=13)this.drum('snare',t,.35+(s-13)*.17);
  // Driving picked bass with octave answers, independent from the lead line.
  if(s%2===0||[3,11].includes(s)) {
   const note=root-12+([6,14].includes(s)?7:[3,11].includes(s)?12:0);
   this.osc('sawtooth',note,t,this.step*.65,.105,{cut:850,release:.045});
   this.osc('sine',note,t,this.step*.8,.12,{cut:1200,release:.06});
  }
  // Wide sustained harmony: slow attack and release avoid the old chip-like plink.
  if(s===0&&bar%2===0) for(const [j,n] of [0,3,7,14].entries()) {
   this.osc('triangle',root+12+n,t,this.step*28,.035,{pan:(j-1.5)*.5,attack:.22,release:.5,cut:3600,detune:j%2?7:-7,delay:true});
  }
  if(full&&s%4===2) for(const [j,n] of [0,7,12].entries())this.osc('sawtooth',root+n,t,.08,.037,{cut:1700,release:.08,pan:j%2?.6:-.6});
  // A/B melody with call/response, bridge arpeggios, and doubled final chorus.
  if(bridge) {
   if(s%2===0)this.osc('triangle',root+24+[0,7,10,14][(s/2)%4],t,.09,.08,{cut:6000,pan:Math.sin(i)*.6,delay:true,release:.25});
  } else if((full||bar>=4)&&s%2===0&&s!==14) {
   const motif=th.lead[(s/2+(bar%2)*8)%16],note=th.root+12+motif+(section===3?12:0);
   this.osc('sawtooth',note,t,this.step*1.35,.055,{cut:4200,release:.12,delay:true,detune:-5});
   this.osc('triangle',note,t,this.step*1.4,.07,{cut:6500,release:.15,delay:true,detune:5});
   if(climax)this.osc('triangle',note+7,t,this.step*1.1,.025,{pan:.4,delay:true});
  }
 }
}
