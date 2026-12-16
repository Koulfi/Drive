import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {CHARS} from '../src/chars.js';
import {Score,THEMES} from '../src/music.js';
import {readFile} from 'node:fs/promises';
import {voices,cues,variants,VocalBank,loadVoice} from '../src/voices.js';
import {clips} from '../src/vocal-clips.js';

const owners=new Map(),fingerprints=new Set(),profiles=new Set(),themes=new Set(),used=new Set();
let count=0;
const bank=new VocalBank();
globalThis.fetch=async url=>{
 const data=await readFile(url);
 return {ok:true,arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)};
};
for(const {id} of CHARS){
 assert.ok(voices[id],id);
 profiles.add(voices[id].join('/'));
 const pcm=await loadVoice(id),pack=voices[id][0];
 assert.ok(!owners.has(pack),id+' shares a voice with '+owners.get(pack));
 owners.set(pack,id);
 for(const kind of cues){
  const pool=variants(id,kind);
  assert.ok(new Set(pool).size>=2);
  assert.notEqual(bank.choose(id,kind,1),bank.choose(id,kind,1));
  for(const take of pool){
   const [start,n]=clips[pack][take],samples=pcm.subarray(start,start+n);
   assert.equal(samples.length,n);
   assert.ok(n>2400&&n<28800);
   assert.equal(samples[0],0);
   assert.equal(samples.at(-1),0);
   if(used.has(pack+take))continue;
   used.add(pack+take);
   const hash=createHash('sha256').update(samples).digest('hex');
   assert.ok(!fingerprints.has(hash),'Repeated PCM in '+pack);
   fingerprints.add(hash);
   assert.ok(samples.every(x=>Math.abs(x)<32767));
   const rms=Math.sqrt(samples.reduce((sum,v)=>sum+(v/32768)**2,0)/n);
   assert.ok(rms>.065&&rms<.16,pack+' '+take);
  }
  count++;
 }
}
assert.equal(profiles.size,CHARS.length);
assert.equal(owners.size,32);
assert.equal(fingerprints.size,487);
assert.equal(used.size,Object.values(clips).reduce((n,p)=>n+Object.keys(p).length,0));
console.log('✓',used.size,'prises humaines sans écrêtage, avec variantes pour chaque réaction');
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
