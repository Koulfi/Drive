import assert from 'node:assert/strict';
import {gameLayout} from '../src/mobile.js';
const cases=[
 [320,568,{}],[360,640,{}],[375,667,{}],[390,844,{top:47,bottom:34}],[430,932,{top:59,bottom:34}],
 [568,320,{}],[667,375,{}],[844,390,{left:47,right:47,bottom:21}],[932,430,{left:59,right:59,bottom:21}],
 [768,1024,{top:24,bottom:20}],[1024,768,{top:24,bottom:20}]
];
for(const [width,height,safe] of cases){
 const r=gameLayout({width,height,safe,touch:true,immersive:true});
 assert.ok(r.width>0&&r.height>0);assert.ok(Math.abs(r.width/r.height-320/224)<.001);
 assert.ok(r.x>=(safe.left||0));assert.ok(r.y>=(safe.top||0)+48);
 assert.ok(r.x+r.width<=width-(safe.right||0));assert.ok(r.y+r.height<=height-(safe.bottom||0));
 if(r.portrait)assert.ok(r.y+r.height<=height-(safe.bottom||0)-218,'portrait controls reserved');
 else {assert.ok(r.x>=(safe.left||0)+140,'left touch controls clear of arena');assert.ok(r.x+r.width<=width-(safe.right||0)-140,'right touch controls clear of arena');}
 console.log('✓',width+'×'+height, 'arène',r.width.toFixed(0)+'×'+r.height.toFixed(0));
}
const desktop=gameLayout({width:1920,height:1080,touch:false,immersive:true});assert.ok(desktop.height>1000&&desktop.width>1400);
console.log('✓ Plein écran bureau : ratio conservé, hauteur utilisée');
