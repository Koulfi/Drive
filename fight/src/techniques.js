import {proj,airProj,rise,rush,dive,grab,tele} from './data.js';
import {mobilityFor} from './mobility.js';
const P={
 akio:['fire','spin','flame','dragon','wave','airfire'],shen:['spirit','palms','blink','dragon','lotus','airspirit'],jules:['disc','skate','boomerang','upper','trap','airdisc'],deon:['ball','charge','dribble','dunk','lob','airball'],kage:['kunai','slash','blink','flip','shadowtrap','airkunai'],aran:['elbow','knee','teep','upper','quake','dive'],victor:['card','charge','grab','upper','mine','aircard'],nova:['beam','flight','shock','rise','flame','dive'],
 orion:['plasma','jet','blink','gravity','orbit','airplasma'],elise:['ribbon','spin','backstep','rise','petal','dive'],ace:['tennis','charge','boomerang','smash','lob','airtennis'],iris:['acid','charge','shield','upper','trap','airacid'],volt:['lightning','charge','blink','rise','mine','airlightning'],pip:['confetti','spin','grab','rise','balloon','airconfetti'],razor:['sound','charge','counter','upper','quake','dive'],zeta:['homing','flight','blink','antigrav','spore','airhoming'],kick:['disc','skate','slide','flip','grind','airdisc'],riley:['boomerang','spin','slide','flip','trap','airdisc'],maya:['paper','charge','counter','upper','mine','airpaper'],lyra:['sound','spin','slide','knee','quake','dive'],
 nyx:['flame','spin','counter','upper','sound','dive'],scarlet:['flash','charge','backstep','upper','spotlight','airflash'],diya:['fire','spin','blink','dragon','flame','airfire'],amina:['earth','charge','grab','knee','quake','dive'],pixel:['pixel','flight','blink','flip','trap','airpixel'],ada:['homing','charge','shield','gravity','orbit','airhoming'],verse:['sound','charge','echo','upper','sonic','airsound'],skye:['confetti','spin','backstep','flip','sonic','dive'],morrigan:['shadow','flight','blink','rise','trap','airshadow'],nora:['needle','charge','heal','upper','shield','airneedle'],chiron:['arrow','charge','hoof','horseRise','quake','dive'],bront:['lava','charge','grab','upper','flame','dive']
};
function recipe(key) {
 if(key.startsWith('air')&&key!=='arrow'){const base=recipe(key.slice(3));return airProj({...base,air:1,ai:'air',s:8,r:10,pose:['jumpUp','jp'],speed:[2.8,4],fall:2.6,ground:0,arc:0,trap:0});}
 const make=(o={})=>proj({effect:key,s:12,r:22,...o});
 switch(key){
  case 'spin':return rush({effect:'cyclone',spin:1,hop:1.8,vx:2.7,dur:[26,36],every:7,dmg:3.3,box:[-9,24,64,34]});
  case 'flame':return make({effect:'fire',ground:1,life:65,speed:[2.1,2.8],size:1.4,dmg:9,lvl:'low',hits:2});
  case 'fire':case 'lava':return make({effect:'fire',speed:[2.4,3.8],size:key==='lava'?1.5:1,dmg:key==='lava'?12:9,s:key==='lava'?20:12,r:key==='lava'?30:22});
  case 'dragon':case 'upper':case 'rise':case 'flip':case 'horseRise':case 'antigrav':case 'smash':case 'dunk':case 'gravity':return rise({effect:key==='dragon'?'fire':key==='antigrav'||key==='gravity'?'gravity':'upper',flip:key==='flip'?1:0,limb:['flip','dunk','horseRise'].includes(key)?'ff':'hf',vy:key==='gravity'?[9,10]:[6.5,8],vx:key==='dunk'?3:1.6,hitOn:key==='dunk'?'down':undefined,pose:key==='dunk'?['riseW','splash']:['riseW','rise']});
  case 'knee':return rush({effect:'impact',limb:'ff',pose:['lkW','knee'],spin:0,hop:3,vx:4,dur:[12,18],every:30,dmg:12,box:[0,28,40,40]});
  case 'elbow':return make({type:'rush',effect:'impact',limb:'hf',pose:['hpW','elbow'],spin:0,s:6,dur:[7,7],every:30,vx:1.2,dmg:13,box:[0,30,40,40],last:{kd:1,launch:[3,5]}});
  case 'palms':return rush({effect:'spirit',limb:'hf',pose:['lpW','lp'],alt:['hpW','hp'],spin:0,ai:'close',vx:.8,dur:[24,36],every:4,dmg:2.5,box:[4,28,44,40]});
  case 'teep':case 'hoof':return rush({effect:'impact',limb:'ff',pose:['lkW','lk'],spin:0,s:7,vx:1.2,dur:[6,6],every:30,dmg:14,box:[8,24,key==='hoof'?78:52,30],last:{kd:1,launch:[5,4]}});
  case 'charge':case 'skate':case 'jet':case 'flight':case 'grind':case 'slash':return rush({effect:key==='jet'?'fire':key==='slash'?'blade':key==='flight'?'gravity':'speed',spin:0,limb:key==='slash'?'hf':'ff',pose:key==='flight'?['hpW','fly']:['hpW','rush'],s:9,vx:key==='jet'?5:key==='skate'?4.4:3.7,dur:[14,21],every:20,dmg:11,armor:key==='charge'?1:0,hop:key==='flight'?3.5:0,box:[0,24,52,40]});
  case 'slide':return rush({effect:'speed',spin:0,pose:['crouch','slide'],s:6,vx:3.7,dur:[16,22],every:30,lvl:'low',dmg:9,box:[0,0,58,18]});
  case 'blink':case 'backstep':return tele({effect:'shadow',gone:key==='backstep'?5:12,s:6,r:12});
  case 'grab':return grab({effect:'impact',dmg:21,s:6,range:43});
  case 'counter':return {type:'buff',effect:'shield',ai:'escape',s:4,r:25,cost:20,invul:24,pose:['blockS','blockS']};
  case 'heal':return {type:'buff',effect:'heal',ai:'escape',s:28,r:35,cost:45,heal:10,pose:['tele','win']};
  case 'shield':return make({effect:'shield',ai:'trap',speed:[0,0],life:90,hits:3,size:1.6,s:14,r:24,dmg:5});
  case 'wave':case 'quake':case 'shock':case 'earth':return make({effect:'earth',ground:1,s:18,life:85,speed:[2.9,3.5],dmg:12,lvl:'low',size:1.4,last:{kd:1,launch:[1,6]}});
  case 'mine':case 'trap':case 'shadowtrap':case 'spore':case 'lotus':return make({effect:key==='shadowtrap'?'shadow':key==='spore'?'acid':key==='lotus'?'petal':'plasma',ai:'trap',speed:[.15,.3],life:180,hits:2,size:1.3,s:18,r:25,dmg:7,trap:1});
  case 'boomerang':return make({effect:'disc',returning:1,speed:[3.8,4.6],life:140,size:1,dmg:8});
  case 'homing':return make({effect:'spirit',homing:1,speed:[2.2,2.7],life:160,size:1.1,dmg:7,s:18,r:25});
  case 'lob':case 'balloon':return make({effect:key==='lob'?'ball':'confetti',arc:5.8,grav:.12,speed:[1.6,2.3],life:180,kind:'ball',size:1.2,dmg:10});
  case 'orbit':return make({effect:'plasma',orbit:1,speed:[0,0],life:120,hits:3,size:.9,ai:'trap',s:16,r:24,dmg:5});
  case 'dribble':return make({effect:'ball',ground:1,speed:[3,4],life:100,kind:'ball',dmg:8,lvl:'low'});
  case 'lightning':return make({effect:'lightning',speed:[5.5,7],life:65,dmg:7,size:.8,s:9,r:25});
  case 'needle':case 'kunai':case 'arrow':return make({effect:'blade',kind:key==='needle'?'needle':'kunai',speed:[5,6.5],size:key==='arrow'?1.2:.75,life:100,dmg:7,s:8,r:19});
  case 'beam':return make({effect:'beam',kind:'beam',speed:[5,6],size:1.6,hits:2,dmg:6,s:18,r:29});
  case 'echo':case 'sonic':return make({effect:'sound',speed:[2.7,3.3],shots:3,interval:7,hits:1,dmg:4,s:10,r:32,size:1.1});
  case 'petal':case 'confetti':return make({effect:key,shots:3,interval:5,speed:[2.7,3.8],dmg:4,size:1,s:12,r:30});
  case 'dive':return dive({effect:'comet'});
  default:return make({effect:key==='tennis'?'tennis':key==='card'||key==='paper'?'paper':key==='flash'||key==='spotlight'?'star':key,kind:key==='ball'?'ball':key==='disc'?'disc':undefined,speed:[2.6,4],dmg:8});
 }
}
export function diversify(ch) {
 const profile=P[ch.id];if(!profile)return;
 ch.jump=mobilityFor(ch.id).impulse;
 const old=ch.specials,slots=['n','f','b','d','u','air'];
 ch.specials=profile.map((key,i)=>({...recipe(key),name:old.find(m=>m.easy===slots[i])?.name||old[i]?.name||ch.name+' '+i,easy:slots[i],motion:i===3?'dp':i===2||i===4?'qcb':'qcf',btn:i===1||i===4?'k':'p',air:i===5?1:0,signature:key}));
 const n=recipe(profile[0]);ch.super={...n,name:ch.super.name,motion:'super',btn:'p',air:0,s:10,r:38,size:2.2,hits:5,shots:profile[0]==='beam'?1:3,interval:8,dmg:4.7,fury:1,cost:0,last:{kd:1,launch:[3.5,7]}};
 if(ch.super.type!=='proj')Object.assign(ch.super,{dur:[46,46],every:5,vx:2.8,dmg:5});
 const f=recipe(profile[1]);ch.super2={...f,name:ch.super2.name,motion:'super2',btn:'k',air:0,s:7,r:24,dur:[42,42],every:6,dmg:4.8,invul:16,armor:1,fury:1,cost:0,last:{kd:1,launch:[4,8]}};
 if(ch.id==='chiron'){ch.build={...ch.build,bulk:1.75};ch.hp=125;ch.walk=2.1;ch.scale=1.03;}
 if(ch.id==='bront'){ch.build={...ch.build,bulk:1.45};ch.hp=130;ch.walk=1.3;ch.power=1.18;ch.scale=1.16;}
}
