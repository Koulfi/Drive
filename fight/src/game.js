import { drawSpell, drawTechnique } from './spells.js';
import { drawImpact, drawProjectileLight, drawAura } from './vfx.js';
import { Fighter } from './fighter.js';
import { THROW } from './data.js';
import { text, FIRE, ICE } from './font.js';

export const VIEW_W = 320, VIEW_H = 224, STAGE_W = 1200, FLOOR = 198;
const NONE = {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const overlap = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

function disc(ctx, cx, cy, r, color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(cx,cy,Math.max(0,r),0,Math.PI*2);ctx.fill();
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
    this.proj = []; this.fx = []; this.calls = [null, null];
    this.camX = (this.width - this.viewW) / 2;
    this.prevCamX=this.camX;
    this.phase = 'intro'; this.phaseT = 0; this.timer = this.roundTime * 60;
    this.hitstop = 0; this.shakeT = 0; this.superT = 0; this.flashT = 0; this.banner = null; this.winner = null;
  }

  sfx(name) { this.audio.play(name); }
  shake(n) { this.shakeT = Math.max(this.shakeT, n); }
  dust(x, y) { this.fx.push({ type: 'dust', x, y, t: 0, max: 14 }); }
  superFlash(f, m) { this.superT = 28; this.superBy = f; this.superMove = m; this.sfx('super'); }
  callout(f, m) { this.calls[f.idx] = { name: m.name, t: 54 }; }
  burst(x, y, col, big = 0) { this.fx.push({ type: 'spark', x, y, t: 0, max: big ? 16 : 10, big, col }); }

  spawn(o, m, strong) {
    const s = o.ch.scale * 1.15;
    const p = { o, m, x: o.x + o.facing * 30 * s, y: m.ground ? 9 : m.air ? o.y + 38 * s : (m.arc ? 70 : 50) * s, vx: o.facing * m.speed[strong], vy: m.arc || (m.air ? -m.fall : 0), g: m.grav || 0, hits: m.hits || 1, life: m.life, t: 0, cool: 0 };
    o.proj = p; this.proj.push(p);
    this.sfx('fireball');
  }

  // ---------- Simulation ----------
  update(in1, in2) {
    this.t++;this.prevCamX=this.camX;for(const f of this.f){f.prevX=f.x;f.prevY=f.y;}
    if (this.superT > 0) { this.superT--; return; }
    this.phaseT++;
    const [a, b] = this.f;
    for (const f of this.f) if (f.redHp > f.hp) f.redHp = Math.max(f.hp, f.redHp - 0.35);

    if (this.phase === 'intro') {
      if (this.phaseT === 1) { this.banner = { text: `MANCHE ${this.round}`, t: 0, max: 62 }; this.sfx('round'); }
      if (this.phaseT === 64) { this.banner = { text: 'COMBAT !', t: 0, max: 40, pal: ICE }; this.sfx('fight'); }
      if (this.phaseT >= 96) this.phase = 'fight';
      this.step(NONE, NONE);
    } else if (this.phase === 'fight') {
      if (!this.training) this.timer--;
      this.step(in1, in2);
      if (this.training) { for (const f of this.f) { f.meter = 100; if (f.hp < f.ch.hp && (f.free || f.state === 'ko') && !f.airborne) { f.hp = f.redHp = f.ch.hp; if (f.state === 'ko') f.reset(f.x, f.facing); } } }
      else if (a.hp <= 0 || b.hp <= 0) this.endRound(a.hp <= 0 && b.hp <= 0 ? null : a.hp > 0 ? a : b, 'K.O.');
      else if (this.timer <= 0) {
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
          this.sfx('win');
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
    if (this.hitstop > 0) { this.hitstop--; this.updateFx(); return; }
    const [a, b] = this.f;
    a.update(in1, b, this); b.update(in2, a, this);

    // Les combattants ne se traversent pas
    const wa = 11.5 * a.ch.scale * a.ch.build.bulk, wb = 11.5 * b.ch.scale * b.ch.build.bulk;
    const dx = b.x - a.x, min = wa + wb;
    if (Math.abs(dx) < min && Math.abs(a.y - b.y) < 46 && a.state !== 'ko' && b.state !== 'ko' && !a.hidden && !b.hidden) {
      const push = (min - Math.abs(dx)) / 2, sgn = dx === 0 ? 1 : Math.sign(dx);
      a.x -= sgn * push; b.x += sgn * push;
    }
    for (const f of this.f) f.x = clamp(f.x, 14, this.width - 14);
    const target = clamp((a.x + b.x) / 2 - this.viewW / 2, 0, this.width - this.viewW);
    this.camX += (target - this.camX) * 0.2;
    for (const f of this.f) f.x = clamp(f.x, this.camX + 12, this.camX + this.viewW - 12);

    // Projections
    for (const [att, def] of [[a, b], [b, a]]) {
      const m = att.move;
      if (att.state === 'attack' && m && m.throw && att.f === m.s && def.throwable && Math.abs(def.x - att.x) < m.range * att.ch.scale * 1.15 + 10) {
        def.facing = -att.facing; att.grabbed = true;
        this.hit(att, def, { ...m, kd: 1, lvl: 'throw' }, def.x, 50, false);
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
      const blocked = this.hit(att, def, hb.h, x, y, false);
      const m = att.move;
      if (blocked && m && m.type === 'rush' && m.every >= 30) att.f = m.s + m.dur[att.strong];
      if (m && m.type === 'dive') { att.move = null; att.set('jump', 4); att.vy = 4.8; att.vx = -att.facing * 1.5; att.airAtk = true; att.jumpRel = 0; } // rebond
    }

    // Projectiles
    for (const p of this.proj) {
      p.t++; p.life--; if (p.cool > 0) p.cool--;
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
        p.hits--; p.cool = 7;
      }
      for (const q of this.proj) if (q.o !== p.o && q.hits > 0 && p.hits > 0 && Math.abs(q.x - p.x) < r + 8 * q.m.size && Math.abs(q.y - p.y) < 26) {
        const n = Math.min(p.hits, q.hits); p.hits -= n; q.hits -= n;
        this.fx.push({ type: 'spark', x: (p.x + q.x) / 2, y: p.y, t: 0, max: 12, big: 1, col: p.o.ch.fx });
        this.sfx('block');
      }
      if (p.hits <= 0 || p.life <= 0 || p.x < this.camX - 50 || p.x > this.camX + this.viewW + 50) p.dead = true;
    }
    for (const p of this.proj) if (p.dead) { if (p.o.proj === p) p.o.proj = null; this.fx.push({ type: 'spark', x: p.x, y: p.y, t: 0, max: 8, col: p.o.ch.fx }); }
    this.proj = this.proj.filter((p) => !p.dead);
    for (const c of this.calls) if (c) c.t--;
    this.updateFx();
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
    if (def.canBlock && def.holdBack && guard && h.lvl !== 'throw') {
      def.set('blockstun', 2); def.stun = h.bs; def.crouching = def.holdDown; def.kvx = dir * (h.push + 0.6);
      if (special) def.hp = Math.max(1, def.hp - dmgBase * 0.12);
      if (atWall && !isProj && !att.airborne) att.kvx = -dir * h.push;
      att.gain(2); def.gain(1.5);
      this.fx.push({ type: 'block', x, y, t: 0, max: 10 });
      this.sfx('block'); this.hitstop = 2;
      return true;
    }
    const counter = def.state === 'attack';
    const inCombo = def.state === 'hit' || def.state === 'airhit';
    const scale = Math.max(0.4, 1 - 0.1 * (inCombo ? att.combo : 0));
    att.combo = inCombo ? att.combo + 1 : 1; att.comboT = 80;
    const dmg = dmgBase * scale;
    def.hp = Math.max(0, def.hp - dmg);
    att.gain(dmg * 0.75); def.gain(dmg * 0.45);
    def.flash = 3;
    const ko = def.hp <= 0;
    if (def.armor > 0 && def.state === 'attack' && !ko && h.lvl !== 'throw') def.armor--; // encaisse sans broncher
    else if (def.airborne || h.kd || ko) {
      const l = ko ? [2.8, 6.4] : h.launch || h.launchAir || [1.7, 4.8];
      def.set('airhit', 2); def.move = null; def.spinA = 0; def.hidden = false; def.vx = dir * l[0]; def.vy = l[1]; def.kvx = 0;
      def.tumble = 0; def.spinKO = l[1] >= 6.3; def.airF = 0;
      def.y = Math.max(def.y, 0.01); def.juggle++; def.bounced = false; def.crouching = false;
    } else {
      def.hitPose = def.crouching ? 'hitC' : y > 46 ? 'hitHi' : 'hitLo';
      def.set('hit', 0); def.move = null; def.spinA = 0; def.hidden = false; def.stun = h.hs; def.kvx = dir * h.push; def.vx = 0;
      if (atWall && !isProj && !att.airborne) att.kvx = -dir * h.push;
    }
    this.fx.push({ type: 'spark', x, y, t: 0, max: heavy ? 14 : 10, big: heavy, col: isProj || special ? att.ch.fx : null });
    this.fx.push({type:'impact',x,y,t:0,max:heavy?24:16,big:heavy,col:att.ch.fx});
    if(counter) this.calls[att.idx]={name:'CONTRE !',t:52};
    this.sfx(heavy ? 'hitH' : 'hitL');
    this.hitstop = Math.min(h.hitstop||5,h.fury?10:heavy?6:3);
    if (heavy) this.shake(5);
    return false;
  }

  // ---------- Rendu ----------
  draw(ctx, alpha=1) {
    const sx = this.shakeT > 0 ? ((this.t & 1) ? 1 : -1) * Math.ceil(this.shakeT / 3) : 0;
    const cam = (this.prevCamX??this.camX)+(this.camX-(this.prevCamX??this.camX))*alpha+sx;
    this.stage.draw(ctx, cam, this.t+alpha, this.viewW);
    if (this.superT > 0) this.drawSuperBg(ctx, cam);
    const order = this.f[0].state === 'attack' || this.f[1].state === 'hit' ? [1, 0] : [0, 1];
    const effects=!document.body.classList.contains('reduced-fx');
    if(effects)for(const f of this.f)drawAura(ctx,f,cam,FLOOR,this.t);
    for (const i of order) this.f[i].draw(ctx, cam, FLOOR, alpha);
    if(effects)for(const f of this.f)drawTechnique(ctx,f,cam,FLOOR,this.t+alpha);
    for (const p of this.proj) { if(effects)drawProjectileLight(ctx,p,cam,FLOOR);this.drawProj(ctx,p,cam); }
    for (const e of this.fx) this.drawFx(ctx, e, cam);
    if (this.flashT > 0) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(0, 0, this.viewW, VIEW_H); }
    this.drawHud(ctx);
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

  drawProj(ctx, p, cam) {
    if(p.m.effect){drawSpell(ctx,p,cam,FLOOR);return;}
    const [c0, c1, c2] = p.o.ch.fx, x = p.x - cam, y = FLOOR - p.y, s = p.m.size, d = Math.sign(p.vx);
    if (p.m.ground) { // onde de choc au sol
      for (let i = 0; i < 5; i++) {
        const h = 6 + ((p.t * 3 + i * 7) % 16);
        ctx.fillStyle = i % 2 ? c1 : c2; ctx.fillRect(Math.round(x - d * i * 6) - 2, FLOOR - h, 5, h);
        ctx.fillStyle = c0; ctx.fillRect(Math.round(x - d * i * 6) - 1, FLOOR - h, 2, 3);
      }
      return;
    }
    const kind = p.m.kind, R = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(a), Math.round(b), w, h); };
    if (kind === 'ball') { // ballon de basket qui tourne
      const r = Math.round(6 * s), a = p.t * 0.35;
      disc(ctx, x, y, r + 1, '#3a1a08'); disc(ctx, x, y, r, '#e8701a'); disc(ctx, x - 1, y - 2, Math.round(r * 0.55), '#ff9a3a');
      for (let k = -r; k <= r; k++) { const q = Math.sqrt(r * r - k * k); R(x + Math.cos(a) * k, y + Math.sin(a) * k, 1, 1, '#3a1a08'); R(x + k, y + Math.round(Math.sin(a) * q * 0.5), 1, 1, '#3a1a08'); }
      return;
    }
    if (kind === 'disc') { // vinyle
      const r = Math.round(7 * s), sq = p.t & 2 ? 0.45 : 0.6;
      for (let dy = -Math.round(r * sq); dy <= Math.round(r * sq); dy++) { const w = Math.round(Math.sqrt(1 - (dy / (r * sq)) ** 2) * r); R(x - w, y + dy, w * 2, 1, dy & 1 ? '#18181c' : '#2c2c34'); }
      R(x - 2 * s, y - 1, Math.round(4 * s), 2, c1); R(x - 1, y, 1, 1, '#18181c'); R(x - r + 2, y - 2, 3, 1, '#ffffff');
      for (let i = 1; i <= 3; i++) R(x - d * (r + i * 4), y + (i & 1 ? 1 : -2), 3, 1, c2);
      return;
    }
    if (kind === 'kunai') { // lame
      const n = Math.max(1, Math.round(s * 1.5));
      for (let q = 0; q < n; q++) {
        const yy = y + (q - (n - 1) / 2) * 7;
        R(x - d * 6 - (d < 0 ? 0 : 0), yy, 12, 1, '#dfe6f2'); R(x + d * 3 - 2, yy - 1, 5, 3, '#aab4c6'); R(x + d * 6, yy, 2, 1, '#ffffff');
        R(x - d * 8 - 1, yy - 1, 3, 3, '#b8202a'); for (let i = 1; i <= 3; i++) R(x - d * (10 + i * 5), yy, 3, 1, c2);
      }
      return;
    }
    if (kind === 'card') { // cartes ou billets qui virevoltent
      const n = Math.max(2, Math.round(s * 2.5));
      for (let q = 0; q < n; q++) {
        const a = p.t * 0.4 + q * 2.1, xx = x - d * q * 5, yy = y + Math.sin(a) * (3 + s * 3), h = Math.max(1, Math.round(Math.abs(Math.cos(a)) * 5));
        R(xx - 4, yy - h / 2 - 1, 9, h + 2, '#1a2a1a'); R(xx - 3, yy - h / 2, 7, h, s > 1.2 ? '#8ae08a' : '#f4f4f0'); R(xx - 1, yy - h / 2 + 1, 3, Math.max(1, h - 2), s > 1.2 ? '#2a8a3c' : '#b01e2e');
      }
      return;
    }
    if (kind === 'beam') { // rayon
      const len = Math.round(34 * Math.max(1, s)), h = Math.round(5 * s), x0 = d > 0 ? x - len : x;
      R(x0, y - h - 1, len, h * 2 + 2, c2); R(x0, y - h + 1, len, h * 2 - 2, c1); R(x0 + (d > 0 ? 6 : 0), y - Math.max(1, h - 3), len - 6, Math.max(2, h * 2 - 6), c0);
      disc(ctx, x, y, h + 3 + (p.t & 2 ? 1 : 0), c1); disc(ctx, x, y, h, c0);
      return;
    }
    const fl = p.t & 2 ? 1 : 0;
    for (let i = 3; i >= 1; i--) disc(ctx, x - d * i * 6 * s, y + (i & 1 ? 1 : -1), Math.round((7 - i * 1.6) * s), i === 1 ? c1 : c2);
    disc(ctx, x, y, Math.round(9 * s) + fl, c2);
    disc(ctx, x + d, y, Math.round(6.5 * s), c1);
    disc(ctx, x + d * 2, y, Math.round(3.5 * s) + fl, c0);
  }

  drawFx(ctx, e, cam) {
    if(e.type==='impact'||e.type==='relay'){if(!document.body.classList.contains('reduced-fx'))drawImpact(ctx,e,cam,FLOOR);return;}
    const x = Math.round(e.x - cam), y = Math.round(FLOOR - e.y), k = e.t / e.max;
    if (e.type === 'dust') {
      ctx.fillStyle = k < 0.5 ? '#e8dcc8' : '#a89880';
      for (const s of [-1, 1]) ctx.fillRect(x + s * Math.round(4 + k * 12) - 2, y - 3 - Math.round(k * 5), 4 - Math.round(k * 2), 3 - Math.round(k * 2));
    } else if (e.type === 'block') {
      ctx.fillStyle = k < 0.4 ? '#ffffff' : '#7ec8ff';
      const r = Math.round(4 + k * 9);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.fillRect(x + Math.round(Math.cos(a) * r) - 1, y + Math.round(Math.sin(a) * r) - 1, 2, 2); }
      if (k < 0.5) disc(ctx, x, y, 3, '#d8f0ff');
    } else {
      const c = e.col || ['#ffffff', '#ffe04a', '#ff7a14'], R = e.big ? 22 : 13;
      if (k < 0.55) { disc(ctx, x, y, Math.round(R * 0.45 * (1 - k)), c[1]); disc(ctx, x, y, Math.round(R * 0.25 * (1 - k)), c[0]); }
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + 0.3, d0 = R * k * 0.6, d1 = R * (0.35 + k * 0.75), sz = e.big ? 3 : 2;
        ctx.fillStyle = c[i % 2 ? 1 : 2];
        for (const d of [d0, (d0 + d1) / 2, d1]) ctx.fillRect(x + Math.round(Math.cos(a) * d) - 1, y + Math.round(Math.sin(a) * d) - 1, sz - (d === d1 ? 1 : 0), sz - (d === d1 ? 1 : 0));
      }
    }
  }

  drawHud(ctx) {
    const BW = 128;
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
      // Jauge de puissance
      const MW = 84, mx = i ? this.viewW - 14 - MW : 14, full = f.meter >= 100;
      ctx.fillStyle = '#0a0a14'; ctx.fillRect(mx - 2, 209, MW + 4, 9);
      ctx.fillStyle = '#f4f4f4'; ctx.fillRect(mx - 1, 210, MW + 2, 7);
      ctx.fillStyle = '#101830'; ctx.fillRect(mx, 211, MW, 5);
      const mw = Math.round(MW * f.meter / 100);
      ctx.fillStyle = full ? ((this.t & 4) ? '#ffffff' : '#ffd23a') : '#38c8ff';
      ctx.fillRect(i ? mx + MW - mw : mx, 211, mw, 5);
      text(ctx, full ? 'MAX !' : 'POW', i ? mx - 5 : mx + MW + 5, 210, { color: full ? FIRE : '#9ad8ff', shadow: '#0a0a14', align: i ? 'right' : 'left' });
      const call = this.calls[i];
      if (call && call.t > 0 && (call.t > 8 || (call.t & 1))) text(ctx, call.name, i ? this.viewW - 14 : 14, 198, { color: f.ch.fx[1], outline: '#0a0a14', align: i ? 'right' : 'left' });
      if (f.combo >= 2 && f.comboT > 0) {
        text(ctx, `${f.combo} COUPS`, i ? this.viewW - 12 : 12, 54, { scale: 2, color: FIRE, outline: '#1a0a2a', align: i ? 'right' : 'left' });
      }
    });
    // Chrono
    const secs = this.training ? '--' : String(Math.max(0, Math.ceil(this.timer / 60))).padStart(2, '0');
    ctx.fillStyle = '#0a0a14'; ctx.fillRect(this.viewW / 2 - 15, 6, 30, 19);
    text(ctx, secs, this.viewW / 2 + 1, 9, { scale: 2, color: this.timer < 600 && (this.t & 16) ? ['#fff', '#fff', '#fbb', '#f88', '#f55', '#f33', '#d11'] : FIRE, align: 'center' });

    const b = this.banner;
    if (b) {
      const s = b.big ? 5 : 3, pop = b.t < 6 ? 1 + (6 - b.t) * 0.0 : 1;
      if (b.t > b.max - 8 && (b.t & 1)) return;
      const yy = b.big ? 78 : 86;
      text(ctx, b.text, this.viewW / 2, yy * pop, { scale: b.t < 4 ? s + 1 : s, color: b.pal || FIRE, outline: '#1a0a2a', align: 'center' });
      if (b.sub && b.t > 30) text(ctx, b.sub, this.viewW / 2, yy + 34, { scale: 2, color: ICE, outline: '#1a0a2a', align: 'center' });
    }
  }
}
