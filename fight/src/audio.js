import { Score } from './music.js';
import { VocalBank } from './voices.js';
/** Bruitages et musique synthétisés (Web Audio), dans l'esprit des puces sonores d'arcade. */
export class Sound {
  constructor() {
    this.ctx=null; this.muted=false; this.musicOn=false; this.score=new Score(this);
    this.track=0; this.onChange=()=>{}; this.requestedAt=0; this.offset=0;
    this.levels={fx:.8,voice:.85};this.voices=new VocalBank();
  }
  get ready(){return this.ctx?.state==='running';}
  setVolume(name,value){
    if(name==='music')this.score.volume=value;
    else this.levels[name]=value;
    const channel=name==='music'?this.score.bus:this.channels?.[name];
    if(channel&&this.ctx){
      const target=value*(name==='music'?.8:1);
      channel.gain.setTargetAtTime(target,this.ctx.currentTime,.015);
    }
  }
  voice(ch,kind,side=0){
    if(this.muted||!this.levels.voice)return;
    if(!this.ready){
      if(this.ctx)this.pending={ch,kind,side,at:performance.now()};
      return;
    }
    const ctx=this.ctx;
    this.voices.play(ctx,this.channels.voice,ch.id,kind,side).then(entry=>{
      if(!entry||ctx!==this.ctx||!this.musicOn||kind==='effort'||kind==='hurt')return;
      // Briefly clear space for the attack without changing the saved volume.
      const level=this.musicOut.gain,t=ctx.currentTime;
      level.cancelScheduledValues(t);
      level.setTargetAtTime(kind==='fury'||kind==='ko'?.68:.82,t,.02);
      level.setTargetAtTime(1,t+Math.min(.53,entry.source.buffer.duration*.68),.105);
    }).catch(e=>console.warn('Lecture vocale indisponible',e.message));
  }

  // Keep the user's choice and the desired music independent of Web Audio's
  // lifecycle. A phone may interrupt, suspend or discard the graph at any time.
  sync(){
    if(this.ready&&this.musicOn&&!this.muted){
      if(!this.score.running){
        const position=this.offset+Math.max(0,performance.now()-this.requestedAt)/1000;
        this.score.start(this.track,position<.04?0:position);
      }
    }else if(this.score.running)this.score.stop();
    if(this.ready&&this.pending){
      const {ch,kind,side,at}=this.pending;this.pending=null;
      if(performance.now()-at<300)this.voice(ch,kind,side);
    }
    this.onChange();
  }

  init(gesture=true){
    if(this.muted||(!gesture&&!this.ctx))return;
    if(this.ready){this.sync();return;}
    try{
      // This must happen synchronously in the input handler, before requesting
      // fullscreen, loading art or waiting for the next animation frame.
      if(gesture){
        try{if(globalThis.navigator?.audioSession)navigator.audioSession.type='playback';}catch{}
      }
      if(!this.ctx||this.ctx.state==='closed'){
        const AC=window.AudioContext||window.webkitAudioContext;
        if(!AC){this.onChange();return;}
        this.score.stop();
        const c=new AC(),out=c.createGain();out.gain.value=.5;out.connect(c.destination);
        const noise=c.createBuffer(1,c.sampleRate,c.sampleRate),d=noise.getChannelData(0);
        for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
        this.out=out;this.noiseBuf=noise;this.ctx=c;
        this.musicOut=c.createGain();this.musicOut.connect(out);
        this.voices=new VocalBank();this.channels={};
        for(const [name,value] of Object.entries(this.levels)){
          const gain=c.createGain();gain.gain.value=value;gain.connect(out);this.channels[name]=gain;
        }
        c.onstatechange=()=>{if(c===this.ctx)this.sync();};
      }
      const c=this.ctx;
      // Do not await resume. A pending promise from an earlier, disallowed
      // pointer event must never prevent the next touchend from trying again.
      const resumed=c.state==='running'?null:c.resume();
      if(gesture){
        const priming=c.createBufferSource();
        priming.buffer=c.createBuffer(1,1,c.sampleRate);priming.connect(this.out);
        priming.onended=()=>priming.disconnect();priming.start(0);
      }
      const refresh=()=>{if(c===this.ctx)this.sync();};
      if(resumed)resumed.then(refresh,refresh);
      this.sync();
    }catch{this.onChange();}
  }

  toggleMute(){
    this.muted=!this.muted;
    if(this.out)this.out.gain.value=this.muted?0:.5;
    if(!this.muted)this.init();
    this.sync();
    return this.muted;
  }

  tone(type, f0, f1, dur, vol, at = 0) {
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.channels.fx); o.start(t); o.stop(t + dur + 0.02);
  }

  noise(type, freq, dur, vol, at = 0, f1) {
    const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.channels.fx); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }

  play(name) {
    if (!this.ready || this.muted) return;
    const T = (...a) => this.tone(...a), N = (...a) => this.noise(...a);
    switch (name) {
      case 'hitL': case 'hitH': {
        const hard=name==='hitH',pitch=.92+Math.random()*.16;
        N('highpass',2400*pitch,.034,.33);
        N('lowpass',hard?3700:2600,hard?.16:.083,.76,.006,310);
        T('sine',pitch*(hard?166:225),hard?45:79,hard?.25:.12,hard?.81:.6,.006);
        T('triangle',294*pitch,93,hard?.096:.062,.21);
        if(hard)N('bandpass',650,.21,.27,.044,175);
        break;
      }
      case 'block': T('triangle',912,427,.064,.22);N('bandpass',3300,.11,.73,0,950);T('sine',225,123,.1,.33);break;
      case 'land': N('lowpass',1250,.125,.43,0,160);T('sine',123,61,.11,.3);break;
      case 'jump': N('bandpass',465,.22,.33,0,3200);T('sine',107,174,.105,.12);break;
      case 'evade': N('bandpass',3900,.23,.47,0,380);N('bandpass',480,.14,.24,.085,1800);break;
      case 'swirl': for(let i=0;i<3;i++)N('bandpass',3300,.16,.44,i*.104,370);break;
      case 'paper': for(let i=0;i<5;i++)N('highpass',3200+i*340,.053,.16,i*.036,7200);break;
      case 'wood': N('bandpass', 990, .18, .64,0,260); T('triangle',168,62,.11,.44); N('highpass',2200,.08,.23,.057);break;
      case 'ice': N('highpass',3500,.21,.45);[2110,3570,2880].forEach((f,i)=>T('sine',f,f*.8,.18,.11,i*.027));break;
      case 'metal': N('highpass',1300,.23,.5);[136,419,654].forEach(f=>T('sine',f,f*.97,.4,.21));break;
      case 'kickDrum': T('sine',165,40,.28,.84);N('lowpass',700,.055,.32);break;
      case 'snareDrum': N('bandpass',1920,.2,.58);T('triangle',210,147,.14,.4);break;
      case 'conga': T('sine',407,221,.21,.62);T('triangle',248,180,.17,.22);break;
      case 'cymbal': N('highpass',5400,.62,.34);N('bandpass',7900,.25,.23);break;
      case 'whoosh': N('bandpass', 500, 0.1, 0.16, 0, 1900); break;
      case 'special': T('triangle',155,440,.17,.18);N('bandpass',650,.19,.38,0,2850);break;
      case 'fireball': T('sine',194,49,.33,.51);N('lowpass',4200,.46,.58,0,210);N('bandpass',800,.33,.36,.038,2550);break;
      case 'super': [220, 277, 330, 440, 554, 660, 880].forEach((f, i) => T('sawtooth', f, f * 1.02, 0.16, 0.16, i * 0.07)); N('lowpass', 400, 0.7, 0.3, 0, 5000); break;
      case 'ko': T('sine', 220, 36, 1.0, 0.8); N('lowpass', 3000, 0.6, 0.6, 0, 200); T('square', 440, 60, 0.7, 0.12); break;
      case 'thud': T('sine', 95, 38, 0.14, 0.7); N('lowpass', 500, 0.08, 0.3); break;
      case 'round': [392, 523, 659].forEach((f, i) => T('square', f, f, 0.12, 0.14, i * 0.12)); break;
      case 'fight': T('square', 784, 784, 0.1, 0.16); T('square', 1047, 1047, 0.3, 0.16, 0.1); break;
      case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => T('square', f, f, 0.13, 0.14, i * 0.11)); break;
      case 'move': T('sine',750,490,.065,.17);N('highpass',4600,.026,.065);break;
      case 'ok': T('triangle',440,440,.14,.19);T('sine',660,660,.22,.16,.055);T('sine',880,880,.19,.1,.087);break;
    }
  }

  /** Original themes selected by arena; the score owns its complete audio graph. */
  music(on, stage = 0, offset = 0) {
    if(on===this.musicOn&&(!on||stage===this.track)){this.sync();return;}
    this.score.stop();
    this.musicOn=on;this.track=stage;this.offset=offset;this.requestedAt=performance.now();
    this.score.select(stage);
    this.sync();
  }
}

/** Gesture recovery is shared by the lobby and the immersive toolbar. */
export function bindSound(audio,desktop,mobile){
  const buttons=[desktop,mobile];
  let confirmSound=false;
  audio.onChange=()=>{
    const active=audio.ready&&!audio.muted;
    if(active&&confirmSound){confirmSound=false;audio.play('ok');}
    const label=audio.muted?'Son : OFF':active?'Son : ON':'Activer le son';
    const caption=desktop.querySelector?.('span');
    if(caption)caption.textContent=audio.muted?'Son coupé':active?'Son activé':label;
    else desktop.textContent=label;
    desktop.setAttribute('aria-label',active?'Couper le son':'Activer le son');
    for(const button of buttons){
      button.setAttribute('aria-pressed',String(active));
      button.dataset.sound=audio.muted?'muted':active?'playing':'blocked';
    }
    mobile.setAttribute('aria-label',active?'Couper le son':'Activer le son');
    mobile.title=mobile.getAttribute('aria-label');
  };
  const toggle=()=>{
    confirmSound=!audio.ready||audio.muted;
    if(audio.ready||audio.muted)audio.toggleMute();else audio.init();
  };
  const gesture=e=>{
    if(audio.ready||audio.muted||buttons.some(b=>b.contains(e.target)))return;
    if(e.type==='keydown'&&(e.repeat||e.code==='F2'))return;
    if(e.type==='pointerdown'&&e.pointerType==='touch')return;
    audio.init();
  };
  for(const name of ['pointerdown','pointerup','touchend','click','keydown']){
    window.addEventListener(name,gesture,{capture:true,passive:true});
  }
  for(const b of buttons)b.onclick=()=>{toggle();b.blur?.();};
  const recover=()=>{if(!document.hidden&&!audio.ready)audio.init(false);};
  window.addEventListener('pageshow',recover);
  window.addEventListener('focus',recover);
  document.addEventListener('visibilitychange',recover);
  audio.onChange();
}
