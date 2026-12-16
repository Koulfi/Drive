import assert from 'node:assert/strict';
import {CHARS} from '../src/chars.js';
import {posePlan} from '../src/motion-art.js';
import {stepAt} from '../src/footwork.js';
assert.equal(CHARS.length,32);
const profiles=new Set(CHARS.map(c=>c.specials.map(s=>s.signature).join(',')));assert.equal(profiles.size,32);
for(const ch of CHARS){assert.equal(ch.specials.length,6);assert.deepEqual(new Set(ch.specials.map(m=>m.easy)),new Set(['n','f','b','d','u','air']));assert.ok(ch.specials[5].air);for(const move of [...ch.specials,ch.super,ch.super2]){if(move.type==='proj')assert.ok(move.speed&&move.life&&move.size);if(move.type==='rush')assert.ok(move.box&&move.dur&&move.every);if(move.type==='rise')assert.ok(move.vy&&move.box);}}
console.log('✓ 32 palettes de techniques distinctes, 6 commandes spéciales et 2 furies par personnage');
for(let f=0;f<=30;f+=.1){const p=posePlan({state:'attack',move:CHARS[0].specials[1],frame:f,alpha:.5});assert.ok(p.every(Number.isFinite));assert.ok(p[2]>=0&&p[2]<=1);}
const walk=[];for(let i=0;i<120;i++)walk.push(stepAt(i/120,29));assert.ok(new Set(walk.map(p=>p.x.toFixed(3))).size>90);
console.log('✓ Poses intermédiaires continues entre les images clés');
assert.ok(CHARS.find(c=>c.id==='chiron').build.bulk>1.5);assert.ok(CHARS.find(c=>c.id==='bront').hp>=125);
console.log('✓ Gabarits et caractéristiques du centaure et du cyclope');
