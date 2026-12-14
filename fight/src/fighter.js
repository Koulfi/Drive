import { Sprite, POSES, lerpPose } from './sprite.js';
import { NORMALS, THROW } from './data.js';

export const GRAVITY = 0.42;
const FREE = { idle: 1, walk: 1, crouch: 1 };
const P = POSES;

export class Fighter {
  constructor(ch, idx, alt) {
    this.ch = ch; this.idx = idx;
    this.look = { scale: ch.scale, bulk: ch.bulk, style: ch.style, mat: alt ? ch.mat2 : ch.mat };
    this.sprite = new Sprite();
    this.meter = 0; this.wins = 0;
    this.reset(0, 1);
  }

  reset(x, facing) {
    Object.assign(this, {
      x, y: 0, vx: 0, vy: 0, kvx: 0, facing, hp: this.ch.hp, redHp: this.ch.hp, state: 'idle', f: 0, move: null,
      stun: 0, invul: 0, combo: 0, comboT: 0, juggle: 0, flash: 0, buf: [], btn: null, prev: {}, tapT: 0, tapDir: 0,
      lastRel: 0, crouching: false, hitPose: 'hitHi', proj: null, bounced: false, drawFlip: 1, armor: 0, time: 0, landT: 0,
    });
  }

  get airborne() { return this.y > 0; }
  get free() { return !!FREE[this.state]; }
  get total() { const m = this.move; return m.s + (m.a || 0) + m.r; }
  set(state) { this.state = state; this.f = 0; }

  // ---------- Entrées ----------
  has(seq, win, recent = 9) {
    const b = this.buf;
    let k = seq.length - 1;
    for (let i = b.length - 1; i >= 0 && i >= b.length - win; i--) {
      if (b[i] === seq[k]) { if (k === seq.length - 1 && b.length - 1 - i > recent) return false; if (--k < 0) return true; }
    }
    return false;
  }

  motions() {
    const end3 = this.buf.slice(-4).includes(3);
    return {
      super: this.has([2, 6, 2, 6], 44, 10),
      dp: end3 && (this.has([6, 2, 3], 20, 4) || this.has([6, 3], 12, 4)) && !this.has([2, 3, 6], 10, 2),
      qcf: this.has([2, 3, 6], 18) || this.has([2, 6], 12),
      qcb: this.has([2, 1, 4], 18) || this.has([2, 4], 12),
    };
  }

  /** Choisit et lance une attaque d'après le bouton en mémoire. cancel : uniquement annulations. */
  tryAttack(opp, game, cancel = false) {
    const cmd = this.inp.cmd, k = cmd ? cmd.k : this.btn && this.btn.k;
    if (!k) return false;
    const strong = k === 'b' || k === 'd' ? 1 : 0, kind = k === 'a' || k === 'b' ? 'p' : 'k';
    const ch = this.ch;
    if (!this.airborne) {
      const mo = cmd ? {} : this.motions();
      for (const sp of [ch.super, ...ch.specials]) {
        const want = cmd ? cmd.sp === sp : mo[sp.motion] && sp.btn === kind;
        if (!want) continue;
        if (sp === ch.super && this.meter < 100) continue;
        if (sp.type === 'proj' && this.proj) continue;
        if (cancel && this.move === sp) continue;
        return this.start(sp, strong, game);
      }
      if (!cancel && (cmd ? cmd.throw : k === 'b' && this.lastRel !== 0) && opp.throwable && Math.abs(opp.x - this.x) < THROW.range * ch.scale + 6)
        return this.start(THROW, 1, game);
      if (cmd && (cmd.sp || cmd.throw)) return false;
    }
    if (cancel) {
      const m = this.move;
      if (!(m.chain && (k === 'a' || k === 'c') && this.f >= m.s + m.a)) return false;
    }
    const id = this.airborne ? 'j' + k : this.inp.down ? 'c' + k : k;
    return this.start(NORMALS[id], strong, game);
  }

  start(m, strong, game) {
    this.move = m; this.strong = strong; this.set('attack');
    this.hitId = -1; this.confirm = false; this.btn = null; this.phase = 0; this.drawFlip = 1;
    if (!m.air) this.vx = 0;
    this.crouching = !!m.crouch;
    this.armor = m.armor ? 1 : 0;
    if (m.type) this.gain(5);
    if (m === this.ch.super) { this.meter = 0; game.superFlash(this); }
    else game.sfx(m.type ? 'special' : 'whoosh');
    return true;
  }

  gain(v) { this.meter = Math.min(100, this.meter + v); }

  // ---------- Mise à jour ----------
  update(inp, opp, game) {
    this.inp = inp; this.time++; this.f++;
    if (this.flash > 0) this.flash--;
    if (this.invul > 0) this.invul--;
    if (this.comboT > 0 && --this.comboT === 0) this.combo = 0;
    const ch = this.ch;
    if (this.free && !this.airborne) this.facing = opp.x >= this.x ? 1 : -1;
    const hx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), rel = hx * this.facing;
    this.buf.push(5 + rel + (inp.down ? -3 : inp.up ? 3 : 0));
    if (this.buf.length > 60) this.buf.shift();
    for (const k of ['a', 'b', 'c', 'd']) if (inp[k] && !this.prev[k]) this.btn = { k, t: 9 };
    this.prev = { a: inp.a, b: inp.b, c: inp.c, d: inp.d };
    if (this.btn && --this.btn.t < 0) this.btn = null;
    // Double appui : course avant / esquive arrière
    let dash = 0;
    if (this.tapT > 0) this.tapT--;
    if (rel !== 0 && this.lastRel !== rel && !inp.down && !inp.up) { if (this.tapT > 0 && this.tapDir === rel) dash = rel; this.tapT = 12; this.tapDir = rel; }
    this.lastRel = rel;
    this.holdBack = rel < 0; this.holdDown = !!inp.down;

    switch (this.state) {
      case 'idle': case 'walk': case 'crouch':
        this.crouching = false;
        if (this.tryAttack(opp, game)) break;
        if (dash) { this.set(dash > 0 ? 'dash' : 'backdash'); if (dash < 0) this.invul = 7; game.dust(this.x, 0); break; }
        if (inp.up) { this.set('prejump'); this.jumpHx = hx; this.vx = 0; }
        else if (inp.down) { if (this.state !== 'crouch') this.set('crouch'); this.vx = 0; this.crouching = true; }
        else if (rel) { if (this.state !== 'walk') this.set('walk'); this.vx = hx * ch.walk * (rel > 0 ? 1 : 0.78); }
        else { if (this.state !== 'idle') this.set('idle'); this.vx = 0; }
        break;
      case 'prejump':
        if (this.f >= 3) { this.set('jump'); this.vy = ch.jump; this.vx = this.jumpHx * 1.95; this.y = 0.01; this.airAtk = false; }
        break;
      case 'jump':
        if (!this.airAtk && (this.btn || inp.cmd) && this.tryAttack(opp, game)) this.airAtk = true;
        break;
      case 'dash':
        this.vx = this.facing * 4.2;
        if (this.f > 2 && this.tryAttack(opp, game)) break;
        if (this.f >= 12) { this.set('idle'); this.vx = 0; }
        break;
      case 'backdash':
        this.vx = -this.facing * 3.8 * (this.f < 11 ? 1 : 0.3);
        if (this.f >= 15) { this.set('idle'); this.vx = 0; }
        break;
      case 'attack': this.updateAttack(opp, game); break;
      case 'hit': case 'blockstun':
        this.vx = 0;
        if (--this.stun <= 0) { this.set(this.holdDown ? 'crouch' : 'idle'); this.crouching = this.holdDown; }
        break;
      case 'down': if (this.f > 22) { this.set('getup'); this.invul = 16; } break;
      case 'getup': if (this.f > 14) { this.set('idle'); this.juggle = 0; } break;
    }

    // Physique
    this.x += this.vx + this.kvx;
    this.kvx *= 0.84;
    if (Math.abs(this.kvx) < 0.05) this.kvx = 0;
    if (this.airborne) {
      this.vy -= GRAVITY; this.y += this.vy;
      if (this.y <= 0) this.land(game);
    }
  }

  land(game) {
    this.y = 0; this.vy = 0;
    game.dust(this.x, 0);
    if (this.state === 'airhit') {
      if (!this.bounced && this.hp > 0) { this.bounced = true; this.y = 0.01; this.vy = 2.6; this.vx *= 0.5; game.sfx('thud'); return; }
      this.vx = 0; this.kvx = 0; this.bounced = false;
      game.sfx('thud'); game.shake(4);
      this.set(this.hp > 0 ? 'down' : 'ko'); this.invul = 999;
      if (this.hp > 0) this.invul = 40;
    } else if (this.state === 'attack' && this.move.type === 'rise') { this.phase = 2; this.landT = this.move.r; this.vx = 0; }
    else if (this.state === 'attack' && this.move.type === 'rush') { /* reste au sol */ }
    else { this.vx = 0; this.set('idle'); this.move = null; }
  }

  updateAttack(opp, game) {
    const m = this.move, f = this.f;
    if (m.cancel && this.confirm && !this.airborne && this.btn && this.tryAttack(opp, game, true)) return;
    if (!m.type) {
      if (m.air) return;                       // se termine à l'atterrissage
      if (f >= this.total) this.endAttack();
    } else if (m.type === 'proj') {
      if (f === m.s) game.spawn(this, m, this.strong);
      if (f >= m.s + m.r) this.endAttack();
    } else if (m.type === 'rise') {
      if (this.phase === 0 && f >= m.s) { this.phase = 1; this.vy = m.vy[this.strong]; this.vx = m.vx * this.facing; this.y = 0.01; this.invul = m.invul; }
      else if (this.phase === 2 && --this.landT <= 0) this.endAttack();
    } else if (m.type === 'rush') {
      const dur = m.dur[this.strong];
      if (f < m.s) this.vx = 0;
      else if (f < m.s + dur) { this.vx = m.vx * this.facing; if (m.spin) this.drawFlip = Math.floor((f - m.s) / 4) % 2 ? -1 : 1; if (f % 6 === 0) game.dust(this.x, 0); }
      else { this.vx = 0; this.drawFlip = 1; if (f >= m.s + dur + m.r) this.endAttack(); }
    }
  }

  endAttack() { this.move = null; this.armor = 0; this.drawFlip = 1; this.set(this.holdDown ? 'crouch' : 'idle'); this.crouching = this.holdDown; }

  // ---------- Boîtes de collision ----------
  /** Renvoie { id, box:[x0,y0,x1,y1], h } pour le coup actif, sinon null. */
  hitbox() {
    const m = this.move;
    if (this.state !== 'attack' || !m || m.throw || m.type === 'proj') return null;
    const f = this.f;
    let id = 0, h = m;
    if (m.type === 'rise') { if (this.phase !== 1 || this.vy <= 0) return null; h = { ...m, dmg: m.dmg[this.strong] }; }
    else if (m.type === 'rush') {
      const dur = m.dur[this.strong];
      if (f < m.s || f >= m.s + dur) return null;
      id = Math.floor((f - m.s) / m.every);
      if (id >= Math.floor((dur - 1) / m.every)) h = { ...m, ...m.last };
    } else if (f < m.s || (!m.air && f >= m.s + m.a)) return null;
    const s = this.ch.scale, [bx, by, bw, bh] = m.box;
    const x0 = this.facing > 0 ? this.x + bx * s : this.x - (bx + bw) * s;
    return { id, h, box: [x0, this.y + by * s, x0 + bw * s, this.y + (by + bh) * s] };
  }

  hurtbox() {
    if (this.state === 'down' || this.state === 'ko' || this.state === 'getup') return null;
    const s = this.ch.scale, w = 11 * s * this.ch.bulk;
    if (this.airborne) return [this.x - w, this.y + 8 * s, this.x + w, this.y + 70 * s];
    return [this.x - w, 0, this.x + w, (this.crouching ? 58 : 80) * s];
  }

  get throwable() { return !this.airborne && this.invul <= 0 && (this.free || this.state === 'attack' || this.state === 'dash') && this.state !== 'prejump'; }
  get canBlock() { return !this.airborne && (this.free || this.state === 'blockstun'); }

  // ---------- Animation ----------
  pose() {
    const s = this.ch.scale, f = this.f, t = this.time;
    const q = (k) => Math.round(k * 3) / 3; // interpolation « par paliers », façon sprites dessinés
    const base = this.crouching ? P.crouch : P.stance;
    const L = (a, b, k) => lerpPose(a, b, Math.max(0, Math.min(1, k)), s);
    switch (this.state) {
      case 'idle': return L(P.stance, P.idle2, q(0.5 + 0.5 * Math.sin(t * 0.11)));
      case 'walk': { const c = [P.walk1, P.stance, P.walk2, P.stance], i = Math.floor(f / 7) % 4; return L(c[i], c[(i + 1) % 4], q((f % 7) / 7)); }
      case 'crouch': return L(P.stance, P.crouch, f / 4);
      case 'prejump': return L(P.stance, P.crouch, 0.6);
      case 'jump': return L(P.jumpUp, P.jumpFall, q((2 - this.vy) / 5));
      case 'dash': return P.dash;
      case 'backdash': return P.backdash;
      case 'blockstun': return this.crouching ? P.blockC : P.blockS;
      case 'hit': return L(P[this.hitPose], base, 1 - this.stun / 6);
      case 'airhit': return this.vy > -3 ? P.airhit : L(P.airhit, P.lying, q((-this.vy - 3) / 4) * 0.6);
      case 'down': case 'ko': return P.lying;
      case 'getup': return f < 8 ? L(P.lying, P.getup, f / 8) : L(P.getup, P.stance, (f - 8) / 6);
      case 'win': return L(P.stance, P.win, q(f / 14));
      case 'attack': {
        const m = this.move, wind = P[m.pose[0]], hit = P[m.pose[1]];
        const rest = m.air ? P.jumpUp : base;
        if (m.type === 'rise') return this.phase === 0 ? L(rest, wind, f / m.s) : this.phase === 2 ? P.crouch : this.vy > -1 ? hit : P.jumpFall;
        const act = m.type === 'proj' ? 10 : m.type === 'rush' ? m.dur[this.strong] : m.a;
        if (f < m.s) { const k = f / m.s; return k < 0.6 ? L(rest, wind, q(k / 0.6)) : L(wind, hit, q((k - 0.6) / 0.4)); }
        if (f < m.s + act || m.air) return hit;
        return L(hit, rest, q((f - m.s - act) / Math.max(1, (m.type === 'proj' ? m.r - 10 : m.r))));
      }
    }
    return P.stance;
  }

  draw(ctx, camX, floorY) {
    const img = this.sprite.render(this.look, this.pose(), this.flash > 0, this.time);
    const shake = this.state === 'hit' && this.stun > 4 ? ((this.time & 2) ? 1 : -1) : 0;
    const sx = Math.round(this.x - camX) + shake, sy = Math.round(floorY - this.y);
    // Ombre au sol
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    const w = Math.round((17 - Math.min(9, this.y * 0.1)) * this.ch.scale * this.ch.bulk);
    ctx.fillRect(sx - w, floorY - 1, w * 2, 3); ctx.fillRect(sx - w + 3, floorY - 2, w * 2 - 6, 5);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(this.facing * this.drawFlip, 1);
    ctx.drawImage(img, -this.sprite.ox, -this.sprite.oy);
    ctx.restore();
  }
}
