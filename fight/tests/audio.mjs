import assert from 'node:assert/strict';
import {Sound,bindSound} from '../src/audio.js';

class Target {
 constructor(){this.handlers={};this.dataset={};this.attrs={};}
 addEventListener(name,fn){this.handlers[name]=fn;}
 send(type,extra={}){this.handlers[type]({type,target:this,...extra});}
 setAttribute(k,v){this.attrs[k]=v;}
 getAttribute(k){return this.attrs[k];}
 contains(node){return this===node;}
}
let allow=false,tries=0,primed=0;
class PhoneContext {
 constructor(){this.state='suspended';this.sampleRate=64;}
 stateTo(state){this.state=state;this.onstatechange();}
 createGain(){return {gain:{},connect(){}};}
 createBuffer(ch,n){return {getChannelData:()=>new Float32Array(n)};}
 createBufferSource(){return {connect(){},disconnect(){},start(){primed++;}};}
 resume(){
  tries++;
  if(!allow)return Promise.reject(new Error('activation required'));
  this.stateTo('running');return Promise.resolve();
 }
}
globalThis.window=new Target();globalThis.document=new Target();
const audio=new Sound(),desktop=new Target(),mobile=new Target();
let starts=0,stops=0,chimes=0;
audio.play=()=>chimes++;
audio.score.start=function(i){assert.equal(i,audio.track);assert.ok(!this.running);this.running=true;starts++;};
audio.score.stop=function(){if(this.running)stops++;this.running=false;};
bindSound(audio,desktop,mobile);
audio.music(true,2);
assert.ok(audio.score.theme.bpm);
window.send('touchend');
assert.equal(mobile.dataset.sound,'blocked');
window.webkitAudioContext=PhoneContext;
window.send('pointerdown',{pointerType:'touch'});
assert.equal(tries,0);
window.send('pointerup');await Promise.resolve();
assert.equal(tries,1);assert.equal(starts,0);
allow=true;window.send('touchend');window.send('click');await Promise.resolve();
assert.equal(starts,1);assert.equal(primed,2);
assert.equal(desktop.dataset.sound,'playing');assert.equal(mobile.dataset.sound,'playing');
console.log('✓ Thème disponible sans Web Audio, activation tactile après un premier refus');
const c=audio.ctx;
c.stateTo('interrupted');assert.equal(stops,1);
document.hidden=true;document.send('visibilitychange');assert.equal(starts,1);
document.hidden=false;document.send('visibilitychange');window.send('focus');window.send('pageshow');
assert.equal(starts,2);
window.send('pointerup',{target:mobile});mobile.onclick();
assert.equal(audio.muted,true);assert.equal(audio.out.gain.value,0);
c.stateTo('suspended');window.send('touchend');window.send('focus');assert.equal(starts,2);
assert.equal(mobile.dataset.sound,'muted');
desktop.onclick();assert.equal(starts,3);assert.equal(chimes,1);
assert.equal(audio.out.gain.value,.5);
c.stateTo('closed');window.send('touchend');
assert.notEqual(audio.ctx,c);assert.equal(starts,4);
c.stateTo('interrupted');assert.equal(stops,3);
audio.music(false);window.send('pageshow');await Promise.resolve();
assert.equal(stops,4);assert.equal(starts,4);
console.log('✓ Interruption, reprise, mode muet et remplacement du contexte fermé sans piste en double');
