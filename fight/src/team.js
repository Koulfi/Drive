import { Match, VIEW_W } from './game.js';
import { Fighter } from './fighter.js';
import { text } from './font.js';
/** Two fighters per side, shared match, persistent individual HP and manual/automatic relays. */
export class TeamMatch extends Match {
 constructor({teams,...options}) {
  super({...options,chars:teams.map(t=>t[0]),roundTime:150});
  this.teams=teams.map((team,i)=>[this.f[i],new Fighter(team[1],i,teams[0].includes(team[1]))]);
  this.active=[0,0];this.tagCooldown=[0,0];this.relayT=0;
 }
 total(i) { return this.teams[i].reduce((n,f)=>n+Math.max(0,f.hp)/f.ch.hp,0); }
 tag(i,forced=false) {
  const outgoing=this.f[i],next=1-this.active[i],incoming=this.teams[i][next];
  if(incoming.hp<=0||(!forced&&(this.phase!=='fight'||this.tagCooldown[i]>0||!outgoing.free||outgoing.airborne||this.superT>0||this.hitstop>0)))return false;
  const hp=incoming.hp,meter=incoming.meter,x=outgoing.x;
  incoming.reset(x,i?-1:1);incoming.hp=hp;incoming.redHp=hp;incoming.meter=meter;incoming.invul=forced?24:12;
  this.active[i]=next;this.f[i]=incoming;this.tagCooldown[i]=300;
  this.proj=this.proj.filter(p=>p.o!==outgoing);outgoing.proj=null;
  this.burst(x,40,incoming.ch.fx,1);this.fx.push({type:'relay',x,y:45,t:0,max:32,col:incoming.ch.fx});
  this.calls[i]={name:'RELAIS : '+incoming.ch.name,t:80};this.sfx('special');return true;
 }
 update(a,b) {
  for(let i=0;i<2;i++)this.tagCooldown[i]=Math.max(0,this.tagCooldown[i]-1);
  if(this.phase==='relay') {
   this.t++;this.updateFx();this.relayT--;
   if(this.relayT<=0){for(let i=0;i<2;i++)if(this.f[i].hp<=0)this.tag(i,true);this.phase='fight';this.phaseT=0;this.banner={text:'RELAIS !',t:0,max:40};}
   return;
  }
  if(this.phase==='fight'){if(a.tag)this.tag(0);if(b.tag)this.tag(1);}
  super.update(a,b);
 }
 endRound(winner,label) {
  if(label==='K.O.'&&this.teams&&this.teams.every(team=>team.some(f=>f.hp>0))) {
   this.phase='relay';this.relayT=48;this.banner={text:'RELEVE !',t:0,max:50};this.sfx('ko');this.shake(7);return;
  }
  if(label==='TEMPS ECOULE'&&this.teams){const a=this.total(0),b=this.total(1);winner=a===b?null:this.f[a>b?0:1];}
  if(label==='K.O.' && this.teams && this.total(0)!==this.total(1)) { const side=this.total(0)>this.total(1)?0:1; if(this.f[side].hp<=0)this.tag(side,true);winner=this.f[side]; }
  if(!winner){ // Sudden death resolves a double knockout/draw without reviving an eliminated team.
   this.phase='fight';this.timer=20*60;
   for(let i=0;i<2;i++)if(this.f[i].hp<=0){this.f[i].reset(i?300:180,i?-1:1);this.f[i].hp=this.f[i].redHp=1;}
   this.banner={text:'MORT SUBITE',t:0,max:75};return;
  }
  winner.wins=1;super.endRound(winner,label);
 }
 drawHud(ctx) {
  super.drawHud(ctx);
  if(!this.teams)return;
  for(let i=0;i<2;i++) {
   const reserve=this.teams[i][1-this.active[i]],x=i?this.viewW-104:14;
   ctx.fillStyle='rgba(6,9,22,.75)';ctx.fillRect(x-2,36,94,15);
   text(ctx,reserve.ch.name+(reserve.hp<=0?' K.O.':''),x,37,{color:reserve.hp>0?'#b9d8ef':'#8c6b7b'});
   ctx.fillStyle='#353448';ctx.fillRect(x,46,87,2);ctx.fillStyle=reserve.hp>0?'#72d7c8':'#633647';ctx.fillRect(x,46,87*Math.max(0,reserve.hp)/reserve.ch.hp,2);
   text(ctx,this.tagCooldown[i]>0?'RELAIS '+Math.ceil(this.tagCooldown[i]/60)+'S':i?'Y : RELAIS':'T : RELAIS',x,51,{color:'#cab68e'});
  }
 }
}
