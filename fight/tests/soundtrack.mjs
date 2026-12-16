import assert from 'node:assert/strict';
import {CHARS} from '../src/chars.js';
import {Score,THEMES} from '../src/music.js';
import {voices,vocalSample,voiceRate} from '../src/voices.js';

const profiles=new Set(),themes=new Set();
let count=0;
for(const {id} of CHARS){
 assert.ok(voices[id],id);
 profiles.add(voices[id].join('/'));
 for(const kind of ['effort','strike','special','fury','hurt','ko','win']){
  const data=vocalSample(id,kind);
  assert.ok(data.length>voiceRate*.1&&data.length<voiceRate);
  assert.ok(Math.abs(data[0])+Math.abs(data.at(-1))<.001);
  let peak=0,energy=0;
  for(const sample of data){
   peak=Math.max(peak,Math.abs(sample));
   energy+=sample*sample;
  }
  assert.ok(peak>.8&&peak<.9&&energy/data.length>.001,id+' '+kind);
  count++;
 }
}
assert.equal(profiles.size,CHARS.length);
const score=new Score({});
for(let i=0;i<27;i++){
 score.select(i);
 if(themes.has(score.theme))continue;
 themes.add(score.theme);
 let notes=0,beats=0;
 score.osc=(wave,note,t,dur,gain)=>{
  assert.ok([t,note,dur,gain].every(Number.isFinite)&&dur>0&&note>0&&gain>0,wave);
  notes++;
 };
 score.drum=(name,t,gain)=>{
  assert.ok(Number.isFinite(t)&&gain>0,name);
  beats++;
 };
 for(const intensity of [0,1]){
  score.intensity=intensity;
  for(let n=0;n<512;n++)score.tick(n,score.step*n);
 }
 assert.ok(notes>500&&beats>300,score.theme.title);
}
assert.equal(themes.size,9);
assert.equal(themes.size,THEMES.length);
console.log('✓',count,'vocalisations,',themes.size,'thèmes de 32 mesures à deux intensités pour 27 arènes');
