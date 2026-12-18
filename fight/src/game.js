import {entryTicks} from './presence.js';
import {holdPlan,holdAt} from './grappling.js';
import { paperImpact } from './signatures.js';
import { drawSpell, drawTechnique, thermalImpact } from './spells.js';
import { drawImpact, drawDust, drawGuard } from './vfx.js';
import { Fighter, GRAVITY } from './fighter.js';
import { THROW } from './data.js';
import { text, FIRE, ICE } from './font.js';
import { keyboard,symbols } from './styles.js';

export const VIEW_W = 320, VIEW_H = 224, STAGE_W = 1200, FLOOR = 198;
const NONE = {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const overlap = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

function disc(ctx, cx, cy, r, color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(cx,cy,Math.max(0,r),0,Math.PI*2);ctx.fill();
}

// The collision rectangle remains authoritative for gameplay. When the
// striking limb is visible, place the spark on its first contact with the
// opponent. Leave the effect there after the limb starts coming back.
export function locateImpact(e,f){
 if(!f?.contact||f.time!==e.anchor?.tick||f.hidden||f.state!=='attack')return;
 const {x,y}=f.contact,{cx,cy}=e.anchor;
 const reach=f.x+f.facing*x,level=f.y-y;
 e.x=clamp(reach,cx-9,cx+9);
 e.y=clamp(level,cy-17,cy+17);
}

export class Match {
  constructor({ chars, stage, audio, onEnd, roundTime = 99, viewWidth = 400, width = STAGE_W }) {
    this.stage = stage; this.audio = audio; this.onEnd = onEnd; this.roundTime = roundTime; this.viewW=viewWidth; this.width=width;
    this.f = [new Fighter(chars[0], 0, false), new Fighter(chars[1], 1, chars[0] === chars[1])];
    this.round = 1; this.t = 0;
    this.newRound();
  }

  newRound() {
    this.f[0].reset(this.width / 2 - 60, 1); this.f[1].reset(this.width / 2 + 60, -1);
    for(const f of this.f)f.meter=Math.max(20,f.meter);
    this.clinch=null;this.proj = []; this.fx = []; this.calls = [null, null];
    this.camX = (this.width - this.viewW) / 2;
    this.prevCamX=this.camX;
    this.phase = 'intro'; this.phaseT = 0; this.timer = this.roundTime * 60;
    this.hitstop = 0; this.frozen=false; this.shakeT = 0; this.superT = 0; this.flashT = 0; this.banner = null; this.winner = null;
  }

  sfx(name) { this.audio.play(name); }
  vocal(f,kind){this.audio.voice?.(f.ch,kind,f.idx===0?-1:1);}
  shake(n) { this.shakeT = Math.max(this.shakeT, n); }
  dust(x, y) { this.fx.push({ type: 'dust', x, y, t: 0, max: 14 }); }
  superFlash(f, m) { this.superT = 28; this.superBy = f; this.superMove = m; this.sfx('super'); }
  callout(f, m) { this.calls[f.idx] = { name: m.name, t: 54 }; }
  burst(x, y, col, big = 0) { this.fx.push({ type: 'spark', x, y, t: 0, max: big ? 16 : 10, big, col }); }

  spawn(o, m, strong) {
    const s = o.ch.scale * 1.15;
    const p = { o, m, dir:o.facing, x: o.x + o.facing * 30 * s, y: m.ground ? 9 : m.air ? o.y + 38 * s : (m.arc ? 70 : 50) * s, vx: o.facing * m.speed[strong], vy: m.arc || (m.air ? -m.fall : 0), g: m.grav || 0, hits: m.hits || 1, life: m.life, t: 0, cool: 0 };
    o.proj = p; this.proj.push(p);
    this.sfx(m.effect==='paper'?'paper':m.effect==='fire'?'fireball':m.effect==='tennis'?'hitL':'whoosh');
  }

  // ---------- Simulation ----------
  update(in1, in2) {
    this.t++;
    // During the KO slow motion keep the same two simulation samples for
    // all three display ticks. Overwriting them repeatedly caused a stutter.
    if(this.phase!=='ko'||this.phaseT>=50||(this.phaseT+1)%3===0){
      this.prevCamX=this.camX;
      for(const f of this.f){f.prevX=f.x;f.prevY=f.y;}
    }
    if (this.superT > 0) {
      this.f[0].bufferInput(in1);this.f[1].bufferInput(in2);
      this.superT--;return;
    }
    this.phaseT++;
    const [a, b] = this.f;
    for (const f of this.f) if (f.redHp > f.hp) f.redHp = Math.max(f.hp, f.redHp - 0.35);

    if (this.phase === 'intro') {
      if (this.phaseT === 1) {
        for(const f of this.f)if(!f.hidden)f.set('entrance',0);
        this.banner = { text: `MANCHE ${this.round}`, t: 0, max: 62 }; this.sfx('round'); }
      if (this.phaseT > entryTicks) {
        // The start cue and the first controllable frame must coincide.
        this.banner={text:'COMBAT !',t:0,max:32,pal:ICE};
        this.sfx('fight');
        this.phase='fight';
      } else this.step(NONE,NONE);
    }
    if (this.phase === 'fight') {
      if (!this.training&&this.timer>0) this.timer--;
      this.step(in1, in2);
      if (this.training) { for (const f of this.f) { f.meter = 100; if (f.hp < f.ch.hp && (f.free || f.state === 'ko') && !f.airborne) { f.hp = f.redHp = f.ch.hp; if (f.state === 'ko') f.reset(f.x, f.facing); } } }
      else if (a.hp <= 0 || b.hp <= 0) this.endRound(a.hp <= 0 && b.hp <= 0 ? null : a.hp > 0 ? a : b, 'K.O.');
      else if (this.timer <= 0&&!this.clinch) {
        const ra = a.hp / a.ch.hp, rb = b.hp / b.ch.hp;
        this.endRound(ra === rb ? null : ra > rb ? a : b, 'TEMPS ECOULE');
      }
    } else if (this.phase === 'ko') {
      if (this.phaseT > 50 || this.phaseT % 3 === 0) this.step(NONE, NONE); // ralenti
      const settled = this.f.every((f) => !f.airborne && (f.hp <= 0 ? f.state === 'ko' : f.free));
      if ((this.phaseT > 110 && settled) || this.phaseT > 260) {
        this.phase = 'win'; this.phaseT = 0;
        const w = this.winner;
        if (w) {
          w.wins++; w.set('win', 8); w.vx = 0;
          this.banner = { text: `${w.ch.name} GAGNE`, t: 0, max: 150, sub: w.hp >= w.ch.hp ? 'PARFAIT !' : null };
          this.sfx('win');this.vocal(w,'win');
        } else this.banner = { text: 'EGALITE', t: 0, max: 150 };
      }
    } else if (this.phase === 'win') {
      this.updateFx();
      a.update(NONE, b, this); b.update(NONE, a, this);
      if (this.phaseT > 160) {
        const w = this.f.find((f) => f.wins >= 2);
        if (w) { this.phase = 'over'; this.onEnd(w.idx); }
        else { this.round++; this.newRound(); }
      }
    }
    if (this.banner && ++this.banner.t > this.banner.max) this.banner = null;
  }

  endRound(winner, label) {
    this.phase = 'ko'; this.phaseT = 0; this.winner = winner;
    this.banner = { text: label, t: 0, max: 100, big: 1 };
    this.flashT = 5; this.sfx('ko'); this.shake(10);
  }

  step(in1, in2) {
    this.prevCamX=this.camX;for(const f of this.f){f.prevX=f.x;f.prevY=f.y;}
    if (this.shakeT > 0) this.shakeT--;
    if (this.flashT > 0) this.flashT--;
    this.frozen=this.hitstop>0;
    if (this.frozen) { this.f[0].bufferInput(in1);this.f[1].bufferInput(in2);this.hitstop--; this.updateFx(); return; }
    const [a, b] = this.f;
    const paired=!!this.clinch;
    a.update(in1, b, this); b.update(in2, a, this);
    if(paired)this.advanceClinch();

    // At close range a forward evade can slip past the other fighter.
    // Restore separation as the feet come down, without pushing a wall of air.
    const wa = 11.5 * a.ch.scale * a.ch.build.bulk, wb = 11.5 * b.ch.scale * b.ch.build.bulk;
    const dx = b.x - a.x, min = wa + wb;
    const crossing=[a,b].some(f=>f.state==='roll'&&f.rollDir>0&&f.f<20);
    if (!paired && !crossing && Math.abs(dx) < min && Math.abs(a.y - b.y) < 46 && a.state !== 'ko' && b.state !== 'ko' && !a.hidden && !b.hidden) {
      const push = (min - Math.abs(dx)) / 2, sgn = dx === 0 ? 1 : Math.sign(dx);
      a.x -= sgn * push; b.x += sgn * push;
    }
    for (const f of this.f) f.x = clamp(f.x, 14, this.width - 14);
    const target = clamp((a.x + b.x) / 2 - this.viewW / 2, 0, this.width - this.viewW);
    this.camX += (target - this.camX) * 0.2;
    for (const f of this.f) f.x = clamp(f.x, this.camX + 12, this.camX + this.viewW - 12);

    for(const f of this.f)f.settleFootwork();

    // Projections
    for (const [att, def] of [[a, b], [b, a]]) {
      const m = att.move;
      if (att.state === 'attack' && m && m.throw && att.f === m.s && def.throwable && Math.abs(def.x - att.x) < m.range * att.ch.scale * 1.15 + 10) {
        if(!m.type&&def.throwTechT>0)this.breakClinch(att,def);
        else this.catchFighter(att,def,m);
        break;
      }
    }
    // Coups (résolus simultanément : les échanges de coups sont possibles)
    const hits = [];
    for (const [att, def] of [[a, b], [b, a]]) {
      const hb = att.hitbox(), hu = def.hurtbox();
      if (!hb || !hu || hb.id === att.hitId || def.invul > 0 || !overlap(hb.box, hu)) continue;
      if (def.state === 'airhit' && def.juggle >= 3) continue;
      hits.push([att, def, hb, (Math.max(hb.box[0], hu[0]) + Math.min(hb.box[2], hu[2])) / 2, (Math.max(hb.box[1], hu[1]) + Math.min(hb.box[3], hu[3])) / 2]);
    }
    for (const [att, def, hb, x, y] of hits) {
      att.hitId = hb.id; att.confirm = true;
      const blocked = this.hit(att, def, hb.h, x, y, false);att.confirmHit=!blocked;
      const m = att.move;
      if (blocked && m && m.type === 'rush' && m.every >= 30) att.f = m.s + m.dur[att.strong];
      if (m && m.type === 'dive') { att.releaseMotion(att.f); att.move = null; att.set('jump', 4); att.vy = 4.8; att.vx = -att.facing * 1.5; att.airAtk = true; att.jumpRel = 0; } // rebond
    }

    // Projectiles
    for (const p of this.proj) {
      p.prevX=p.x;p.prevY=p.y;p.t++; p.life--; if (p.cool > 0) p.cool--;
      const target=this.f[1-p.o.idx];
      if(p.m.homing)p.vy+=(Math.max(-2.2,Math.min(2.2,(target.y+48-p.y)*.055))-p.vy)*.055;
      if(p.m.returning&&p.t===55)p.vx*=-1;
      if(p.m.orbit){const angle=p.t*.13;p.x=p.o.x+Math.cos(angle)*39;p.y=p.o.y+44+Math.sin(angle)*27;}
      if(p.m.returning&&p.t>60&&Math.abs(p.x-p.o.x)<18){p.dead=true;}
      p.x += p.vx * (p.cool > 0 ? 0.25 : 1); p.y += p.vy; p.vy -= p.g;
      if (p.vy < 0 && (p.m.air || p.m.arc) && p.y < 8) { p.dead = true; this.dust(p.x, 0); }
      const r = 8 * p.m.size, box = [p.x - r, p.y - r, p.x + r, p.y + r];
      const def = this.f[1 - p.o.idx], hu = def.hurtbox();
      if (hu && p.cool <= 0 && def.invul <= 0 && overlap(box, hu) && !(def.state === 'airhit' && def.juggle >= 3 && p.hits > 1)) {
        const h = p.hits === 1 && p.m.last ? { ...p.m, ...p.m.last } : p.m;
        this.hit(p.o, def, h, clamp(p.x, hu[0], hu[2]), clamp(p.y, hu[1] + 4, hu[3] - 4), true, Math.sign(p.vx));
        p.hits--; p.cool = 7; p.contactT=p.t;
      }
      for (const q of this.proj) if (q.o !== p.o && q.hits > 0 && p.hits > 0 && Math.abs(q.x - p.x) < r + 8 * q.m.size && Math.abs(q.y - p.y) < 26) {
        p.contactT=p.t;q.contactT=q.t;
        const n = Math.min(p.hits, q.hits); p.hits -= n; q.hits -= n;
        this.fx.push({ type: 'spark', x: (p.x + q.x) / 2, y: p.y, t: 0, max: 12, big: 1, col: p.o.ch.fx });
        this.sfx('block');
      }
      if (p.hits <= 0 || p.life <= 0 || p.x < this.camX - 50 || p.x > this.camX + this.viewW + 50) p.dead = true;
    }
    for (const p of this.proj) if (p.dead) { if (p.o.proj === p) p.o.proj = null; if(p.m.effect!=='fire')this.fx.push({ type: 'spark', x: p.x, y: p.y, t: 0, max: 8, col: p.o.ch.fx }); }
    this.proj = this.proj.filter((p) => !p.dead);
    for (const c of this.calls) if (c) c.t--;
    this.updateFx();
  }

  catchFighter(att,def,m){
    const plan=holdPlan(att.style.grapple,m),dir=att.x<=def.x?1:-1;
    plan.targetScale=def.ch.scale;plan.startGap=Math.abs(def.x-att.x);
    this.clinch={att,def,m,plan,dir,start:att.x,gap:plan.startGap};
    att.grabbed=true;att.facing=dir;def.facing=-dir;
    def.set('held',3);def.move=null;def.armor=0;def.takeoff=false;
    for(const f of [att,def]){
      f.grip=plan;f.kvx=f.vx=f.vy=0;f.crouching=false;
      f.btn=null;f.spDir=null;f.queuedSpecial=null;f.queuedJump=null;
      f.dodgeT=f.spb=f.fub=f.tapT=f.throwTechT=0;
      f.buf.length=0;
    }
    this.callout(att,plan);this.sfx('block');
  }

  breakClinch(att,def){
    for(const f of [att,def]){
      if(f.state==='attack')f.releaseMotion(f.f);
      f.grip=null;f.move=null;f.grabbed=false;f.armor=0;
      f.vx=f.vy=f.y=0;f.set('idle',3);f.invul=12;f.throwTechT=0;f.btn=null;
    }
    this.clinch=null;
    const d=att.x<def.x?1:-1;att.kvx=-d*3;def.kvx=d*3;
    this.calls[def.idx]={name:'DEGAGEMENT !',t:48};
    this.fx.push({type:'block',x:(att.x+def.x)/2,y:48,t:0,max:12});this.sfx('block');
  }

  advanceClinch(){
    const {att,def,m,dir,plan,start,gap}=this.clinch;
    if(!m.type&&def.f<=4&&def.throwTechT>0)return this.breakClinch(att,def);
    const q=holdAt(plan,def.f/plan.duration);
    const x=start+dir*q.entry,other=x+dir*(gap+(q.span-gap)*q.catchUp);
    // Translate the pair as a unit at either edge. Clamping each body
    // independently would trap the defender inside the attacker.
    const left=Math.max(14,this.camX+12),right=Math.min(this.width-14,this.camX+this.viewW-12);
    const slide=Math.max(0,left-Math.min(x,other))+Math.min(0,right-Math.max(x,other));
    att.x=x+slide;def.x=other+slide;def.y=q.height;
    att.facing=dir*(q.span<0?-1:1);def.facing=-att.facing;
    if(def.f===Math.floor(plan.duration*.44)){this.dust(att.x,0);this.sfx('whoosh');}
    if(def.f<plan.duration)return;
    att.grip=def.grip=this.clinch=null;
    const h={...m,kd:1,lvl:'throw',launch:plan.launch};
    this.hit(att,def,h,def.x,def.y+43*def.ch.scale,false,att.facing);
    def.throwExit=plan;def.carryAir=false;
    def.fallEntry=plan.low?.52:plan.wheel?.54:plan.high?.33:.44;
    if(m.quake){this.shake(10);this.sfx('thud');}
  }

  updateFx() { for (const e of this.fx) e.t++; this.fx = this.fx.filter((e) => e.t < e.max); }

  /** Applique un coup. Renvoie true s'il est bloqué. */
  hit(att, def, h, x, y, isProj, pdir) {
    const dir = pdir || (att.x <= def.x ? 1 : -1);
    if (h.push === undefined) h = { ...h, push: 2.8 };
    const special = !!h.type, heavy = h.sfx === 'h' || special;
    const guard = h.lvl === 'mid' || (h.lvl === 'low' && def.holdDown) || (h.lvl === 'high' && !def.holdDown);
    const atWall = def.x <= this.camX + 14 || def.x >= this.camX + this.viewW - 14;
    const dmgBase = (Array.isArray(h.dmg) ? h.dmg[att.strong] : h.dmg) * att.ch.power;
    const blocked=!!(def.canBlock && def.holdBack && guard && h.lvl !== 'throw');
    const beat={at:this.t,heavy,blocked};
    const anchor=!special&&!isProj&&!h.throw&&att.move?
      {index:att.idx,tick:att.time,cx:x,cy:y}:null;
    def.hardHit=heavy;def.impactDir=-dir*def.facing;
    def.hitPose=def.crouching?'hitC':h.lvl==='low'||y-def.y<46*def.ch.scale?'hitLo':'hitHi';
    def.contactBeat={...beat,receiving:true};
    if(!isProj && !(att.contactBeat?.at===this.t && att.contactBeat.receiving))
      att.contactBeat={...beat,receiving:false};
    if (blocked) {
      const perfect=def.guardAge<5;
      def.set('blockstun', 2); def.stun = perfect?Math.max(3,Math.floor(h.bs*.55)):h.bs;def.guardAge=99; def.crouching = def.holdDown; def.kvx = dir * (h.push + 0.6);
      if (special&&!perfect) def.hp = Math.max(1, def.hp - dmgBase * 0.12);
      if (atWall && !isProj && !att.airborne) att.kvx = -dir * h.push;
      att.gain(2); def.gain(1.5);
      this.fx.push({ type: 'block', x, y, anchor, t: 0, max: 10,perfect });
      if(perfect){
        def.gain(6);
        const close=!isProj&&!att.airborne&&Math.abs(att.x-def.x)<=66;
        if(close)def.riposteT=11;
        this.calls[def.idx]={name:close?'GARDE PARFAITE · P':'GARDE PARFAITE',t:44};
      }
      this.sfx('block'); this.hitstop = 2;
      return true;
    }
    const counter = def.state === 'attack'&&def.f<def.move?.s;
    const punish=def.state==='attack'&&def.move&&def.f>=def.move.s+(def.move.a||def.move.dur?.[def.strong]||10);
    const inCombo = def.state === 'hit' || def.state === 'airhit';
    const scale = Math.max(0.4, 1 - 0.1 * (inCombo ? att.combo : 0));
    att.combo = inCombo ? att.combo + 1 : 1; att.comboT = 80;
    const dmg = dmgBase * scale*(counter?1.1:1);att.comboDamage=(inCombo?att.comboDamage||0:0)+dmg;att.confirmHit=true;
    def.hp = Math.max(0, def.hp - dmg);
    att.gain(dmg * 0.75); def.gain(dmg * 0.45);
    def.flash = 3;
    const ko = def.hp <= 0;
    if (def.armor > 0 && def.state === 'attack' && !ko && h.lvl !== 'throw') def.armor--; // encaisse sans broncher
    else if (def.airborne || h.kd || ko) {
      const l = ko ? [2.8, 6.4] : h.launch || h.launchAir || [1.7, 4.8];
      def.set('airhit', 2); def.move = null; def.spinA = 0; def.hidden = false; def.vx = dir * l[0]; def.vy = l[1]; def.kvx = 0;
      def.tumble = 0; def.spinKO = l[1] >= 6.3; def.airF = 0;
      def.y = Math.max(def.y, 0.01);
      // Semi-implicit Euler: y(n) = y0 + n*v0 - g*n*(n+1)/2.
      const rise=def.vy/GRAVITY-.5;
      def.flightTicks=Math.max(1,Math.ceil(rise+Math.sqrt(rise*rise+2*def.y/GRAVITY)));
      def.juggle++; def.bounced = false; def.crouching = false;
    } else {
      def.set('hit', 0); def.move = null; def.spinA = 0; def.hidden = false; def.stun = h.hs+(counter?2:0); def.kvx = dir * h.push; def.vx = 0;
      if (atWall && !isProj && !att.airborne) att.kvx = -dir * h.push;
    }
    this.fx.push({type:'impact',anchor,paper:att.ch.id==='maya'&&!!h.type,effect:h.effect,x,y,t:0,max:h.effect==='fire'?21:heavy?16:11,big:heavy,col:att.ch.fx});
    if(h.signature||h.reply)this.callout(att,h);
    else if(counter||punish)this.calls[att.idx]={name:counter?'CONTRE !':'PUNITION !',t:52};
    this.sfx(heavy ? 'hitH' : 'hitL');
    if(def.hp<=0||heavy||def.comboT===0)this.vocal(def,def.hp<=0?'ko':'hurt');
    this.hitstop = Math.min(h.hitstop||5,h.fury?8:heavy?5:2);
    if (heavy) this.shake(5);
    return false;
  }

  // ---------- Rendu ----------
  draw(ctx, alpha=1, hud=true) {
    const sx = this.shakeT>0 ? Math.sin((this.t+alpha)*1.46)*(this.shakeT+1-alpha)*.32 : 0;
    const slow=this.phase==='ko'&&this.phaseT<=50;
    const blend=this.frozen||this.superT>0||slow&&this.phaseT<3?1:
      slow?(this.phaseT%3+alpha)/3:alpha;
    const cam = (this.prevCamX??this.camX)+(this.camX-(this.prevCamX??this.camX))*blend+sx;
    this.stage.draw(ctx, cam, this.t+alpha, this.viewW);
    if (this.superT > 0) this.drawSuperBg(ctx, cam);
    const order = this.f[0].state === 'attack' || this.f[1].state === 'hit' ? [1, 0] : [0, 1];
    const effects=!document.body.classList.contains('reduced-fx');
    for (const i of order) this.f[i].draw(ctx, cam, FLOOR, blend,this.t+alpha);
    if(effects)for(const f of this.f)drawTechnique(ctx,f,cam,FLOOR,this.t+alpha,blend);
    for (const p of this.proj) { const shown={...p,x:(p.prevX??p.x)+(p.x-(p.prevX??p.x))*blend,y:(p.prevY??p.y)+(p.y-(p.prevY??p.y))*blend,t:p.t+blend};this.drawProj(ctx,shown,cam); }
    for (const e of this.fx) this.drawFx(ctx, e, cam);
    if (this.flashT > 0) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(0, 0, this.viewW, VIEW_H); }
    if(hud)this.drawHud(ctx);
  }

  drawSuperBg(ctx, cam) {
    const f=this.superBy,k=this.superT/28,cx=f.x-cam,cy=FLOOR-f.y-52,col=f.ch.fx;
    ctx.fillStyle='rgba(6,5,20,.78)';ctx.fillRect(0,0,this.viewW,VIEW_H);
    ctx.save();ctx.globalCompositeOperation='screen';
    const light=ctx.createRadialGradient(cx,cy,1,cx,cy,150);light.addColorStop(0,col[0]);light.addColorStop(.12,col[1]);light.addColorStop(.4,col[2]+'55');light.addColorStop(1,col[2]+'00');ctx.globalAlpha=.6*k;ctx.fillStyle=light;ctx.fillRect(0,0,this.viewW,VIEW_H);
    for(let i=0;i<34;i++){const angle=i*Math.PI*2/34,d=45+(i*29+this.t*17)%230;ctx.globalAlpha=.18+(i%3)*.1;ctx.strokeStyle=i%3?col[1]:col[0];ctx.lineWidth=i%4?1:2.5;ctx.beginPath();ctx.moveTo(cx+Math.cos(angle)*d*.55,cy+Math.sin(angle)*d*.55);ctx.lineTo(cx+Math.cos(angle)*d,cy+Math.sin(angle)*d);ctx.stroke();}
    ctx.globalAlpha=.8*k;ctx.lineWidth=1.5;ctx.strokeStyle=col[0];ctx.beginPath();ctx.arc(cx,cy,18+(1-k)*100,0,Math.PI*2);ctx.stroke();ctx.restore();
    text(ctx,this.superMove.name,this.viewW/2,174,{scale:2,color:FIRE,outline:'#151225',align:'center'});
  }

  drawProj(ctx,p,cam){drawSpell(ctx,p.m.effect?p:{...p,m:{...p.m,effect:p.m.kind||'plasma'}},cam,FLOOR);}

  drawFx(ctx,e,cam){
    if(e.anchor)locateImpact(e,this.f[e.anchor.index]);
    const reduced=document.body.classList.contains('reduced-fx');
    if(e.type==='dust'){if(!reduced)drawDust(ctx,e,cam,FLOOR);return;}
    if(e.type==='block'){drawGuard(ctx,e,cam,FLOOR);return;}
    if(!reduced&&e.paper)paperImpact(ctx,e,cam,FLOOR);
    if(!reduced&&e.effect==='fire'&&thermalImpact(ctx,e,cam,FLOOR))return;
    if(!reduced)drawImpact(ctx,e,cam,FLOOR);
  }

  drawHud(ctx) {
    const compact=document.body.classList.contains('touch')&&document.body.classList.contains('immersive')&&!document.body.classList.contains('phone-portrait');
    const inset=compact?Math.min(96,this.viewW*.22):14;
    const BW = compact?Math.min(128,this.viewW/2-76):128;
    this.f.forEach((f, i) => {
      const x0 = i ? this.viewW / 2 + 18 : this.viewW / 2 - 18 - BW;
      ctx.fillStyle = '#0a0a14'; ctx.fillRect(x0 - 2, 11, BW + 4, 12);
      ctx.fillStyle = '#f4f4f4'; ctx.fillRect(x0 - 1, 12, BW + 2, 10);
      ctx.fillStyle = '#3a0c10'; ctx.fillRect(x0, 13, BW, 8);
      const w = Math.round(BW * f.hp / f.ch.hp), wr = Math.round(BW * f.redHp / f.ch.hp);
      const low = f.hp / f.ch.hp < 0.25 && (this.t & 8);
      const bar = (wd, c1, c2) => { const x = i ? x0 : x0 + BW - wd; ctx.fillStyle = c1; ctx.fillRect(x, 13, wd, 4); ctx.fillStyle = c2; ctx.fillRect(x, 17, wd, 4); };
      bar(wr, '#e83a20', '#b01c14');
      bar(w, low ? '#ffffff' : '#fff06a', low ? '#ffd0a0' : '#f0a81e');
      text(ctx, f.ch.name, i ? x0 + BW : x0, 26, { color: '#fff', shadow: '#0a0a14', align: i ? 'right' : 'left' });
      for (let k = 0; k < 2; k++) {
        const mx = i ? this.viewW / 2 + 19 + k * 9 : this.viewW / 2 - 25 - k * 9;
        ctx.fillStyle = '#0a0a14'; ctx.fillRect(mx - 1, 25, 8, 8);
        ctx.fillStyle = f.wins > k ? '#ffd23a' : '#4a4a5a'; ctx.fillRect(mx, 26, 6, 6);
      }
      if(this.training&&f.comboDamage>0)text(ctx,'DMG '+Math.round(f.comboDamage),i?this.viewW-12:12,72,{color:'#d8e6e9',shadow:'#101424',align:i?'right':'left'});
      // Jauge de puissance
      const MW = Math.min(84,this.viewW/2-inset-41), mx = i ? this.viewW - inset - MW : inset, full = f.meter >= 100;
      ctx.fillStyle = '#0a0a14'; ctx.fillRect(mx - 2, 209, MW + 4, 9);
      ctx.fillStyle = '#f4f4f4'; ctx.fillRect(mx - 1, 210, MW + 2, 7);
      ctx.fillStyle = '#101830'; ctx.fillRect(mx, 211, MW, 5);
      const mw = Math.round(MW * f.meter / 100);
      ctx.fillStyle = full ? ((this.t & 4) ? '#ffffff' : '#ffd23a') : '#38c8ff';
      ctx.fillRect(i ? mx + MW - mw : mx, 211, mw, 5);
      const mark=mx+MW*(i?.8:.2);
      ctx.fillStyle=f.meter>=20&&!f.dodgeCooldown?'#8bffcc':'#0c1826';
      ctx.fillRect(mark-.55,210,1.1,7);
      text(ctx, full ? 'MAX !' : 'POW', i ? mx - 5 : mx + MW + 5, 210, { color: full ? FIRE : '#9ad8ff', shadow: '#0a0a14', align: i ? 'right' : 'left' });
      const call = this.calls[i];
      if(!compact&&this.phase==='fight'&&(!call||call.t<=0)){
        const status=f.dodgeStatus;
        const label=f.dodgeCooldown&&f.meter>=20?'RECHARGE '+status:'ESQUIVE · '+status;
        text(ctx,label.toUpperCase(),i?mx+MW:mx,199,{scale:.88,color:status==='Prête'?'#a1ffe3':'#e6e9f1',outline:'#090c12',align:i?'right':'left'});
      }
      if (call && call.t > 0 && (call.t > 8 || (call.t & 1))) text(ctx, call.name, i ? this.viewW - inset : inset, 198, { color: f.ch.fx[1], outline: '#0a0a14', align: i ? 'right' : 'left' });
      if (f.combo >= 2 && f.comboT > 0) {
        text(ctx, `${f.combo} COUPS`, i ? this.viewW - inset : inset, 54, { scale: 2, color: FIRE, outline: '#1a0a2a', align: i ? 'right' : 'left' });
      }
    });
    // Chrono
    const secs = this.training ? '--' : String(Math.max(0, Math.ceil(this.timer / 60))).padStart(2, '0');
    ctx.fillStyle = '#0a0a14'; ctx.fillRect(this.viewW / 2 - 15, 6, 30, 19);
    text(ctx, secs, this.viewW / 2 + 1, 9, { scale: 2, color: this.timer < 600 && (this.t & 16) ? ['#fff', '#fff', '#fbb', '#f88', '#f55', '#f33', '#d11'] : FIRE, align: 'center' });

    if(this.training&&this.phase==='fight'&&!this.banner){
      const p=this.f[0],[hand,foot]=p.style.combos;
      const labels=document.body.classList.contains('touch')?symbols:keyboard;
      const progress=p.sequence?(p.sequence-1+(p.confirmHit?1:0)):0;
      const row=[labels[hand.keys[0]],labels[hand.keys[1]],
        progress===3?labels[p.move.signature[2]]:labels[hand.keys[2]]+' / '+labels[foot.keys[2]]];
      const start=this.viewW/2-39;
      ctx.fillStyle='#0a101ddd';ctx.fillRect(start,36,78,13);
      for(let j=0;j<3;j++){
        const x=start+j*21;
        if(j<progress){ctx.fillStyle='#ff995c';ctx.fillRect(x+1,37,j===2?34:19,11);}
        text(ctx,row[j],x+(j===2?18:10),39,{align:'center',color:j<progress?'#14131c':'#fff',scale:.94});
      }
    }
    const b = this.banner;
    if (b) {
      const s = b.big ? 5 : 3, pop = b.t < 6 ? 1 + (6 - b.t) * 0.0 : 1;
      if (b.t > b.max - 8 && (b.t & 1)) return;
      const yy = this.phase==='intro'?54:b.big?78:86;
      text(ctx, b.text, this.viewW / 2, yy * pop, { scale: b.t < 4 ? s + 1 : s, color: b.pal || FIRE, outline: '#1a0a2a', align: 'center' });
      if (b.sub && b.t > 30) text(ctx, b.sub, this.viewW / 2, yy + 34, { scale: 2, color: ICE, outline: '#1a0a2a', align: 'center' });
    }
  }
}
