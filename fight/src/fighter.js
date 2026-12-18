import {performanceAt,entryTicks} from './presence.js';
import { techniqueAt, attackFrame, impactAt, motionLink } from './technique-motion.js';
import { drawFighter } from './art.js';
import { strideFor } from './footwork.js';
import { Sprite, POSES, lerpPose, hipHeight } from './sprite.js';
import { NORMALS, THROW } from './data.js';
import { styleFor } from './styles.js';
import { dodgeTicks,dodgeTravel,rushDistance } from './mobility.js';
import { finishMove } from './combinations.js';

export const GRAVITY = 0.42;
const FREE = { idle: 1, walk: 1, crouch: 1 };
const BOX = 1.15; // échelle des boîtes de collision par rapport au gabarit
const KEYS = ['af', 'ab', 'lf', 'lb'];
const c01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const out = (k) => 1 - (1 - c01(k)) ** 3;                 // arrivée amortie
const inn = (k) => c01(k) ** 2;                           // départ lent, fin sèche (frappe)
const io = (k) => { k = c01(k); return k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; };
const smooth = (a, b, x) => { const k = c01((x - a) / (b - a)); return k * k * (3 - 2 * k); };

export class Fighter {
  constructor(ch, idx, alt) {
    this.ch = ch; this.idx = idx;
    this.style=styleFor(ch);
    this.mat = alt ? ch.mat2 : ch.mat;
    this.P = Object.assign(Object.create(POSES), ch.poses || {});
    this.sprite = new Sprite();

    // Ordre de priorité des manipulations : furies, puis « dragon », puis quarts de cercle
    const sp = ch.specials;
    this.moves = [ch.super, ch.super2, ...sp.filter((m) => m.motion === 'dp'), ...sp.filter((m) => m.motion !== 'dp')];
    this.meter = 20; this.wins = 0;
    this.reset(0, 1);
  }

  reset(x, facing) {
    const P = this.P;
    this.sp = null; this.sq = 0;
    Object.assign(this, {
      x, y: 0, vx: 0, vy: 0, kvx: 0, facing, hp: this.ch.hp, redHp: this.ch.hp, state: 'idle', f: 0, move: null,
      stun: 0, invul: 0, combo: 0, comboT: 0, juggle: 0, flash: 0, buf: [], btn: null, prev: {}, tapT: 0, tapDir: 0,
      lastRel: 0, spb: 0, fub: 0, crouching: false, hitPose: 'hitHi', proj: null, bounced: false, armor: 0, time: 0, landT: 0,
      dodgeT: 0, dodgeCooldown: 0, guardAge: 99, wasGuard: false, throwTechT: 0, walkPh: 0, prevWalkPh:0,walkBlend:0,prevWalkBlend:0,link:null,walkBack:false,walkDirection:0,prevWalkDirection:0, shown: P.stance, from: P.stance, blendT: 0, blendN: 0, turn: 0, spinA: 0, tumble: 0, spinKO: false,
      hidden: false, grabbed: false, grip:null,throwExit:null,actExit:null,tauntT:0,tauntEdge:false,riposteT:0,replyPending:false, lastX: x, lastY: 0, drawnAt: -1, startPose: P.stance, airF: 0, jumpHx: 0, landing: 20, takeoff: false, prevVy:0,poseVy:0,prevPoseVy:0,
      low:0,prevLow:0,tail:null,tailStart:-10,spDir:null,queuedSpecial:null,contactBeat:null,
      dodgeDirection:0, chord:false, momentum:0, prevMomentum:0, entryLoad:0,
      sequence:0,queuedFinish:null,guardBlend:0,prevGuardBlend:0,stepIn:0,
      flightTicks:26,fallEntry:0,carryAir:false,impactDir:1,hardHit:false,
      queuedJump:null,landingPower:1,launchDir:0,prevLaunchDir:0,
    });
  }

  get airborne() { return this.y > 0; }
  get free() { return !!FREE[this.state]; }
  get total() { const m = this.move; return m.s + (m.a || 0) + m.r; }
  /** Change d'état ; la pose affichée glisse vers la nouvelle en `blend` images. */
  // Snapshot joint targets only at transitions, never a bitmap of the fighter.
  sampleMotion(frame,height=this.y,age=this.time-this.tailStart) {
    return techniqueAt({state:this.state,move:this.move,frame,phase:this.phase,strong:this.strong,style:this.style,sequence:this.sequence,
      height,vy:this.vy,grabbed:this.grabbed,link:this.link,tail:this.tail,tailAge:age});
  }
  releaseMotion(frame,height=this.y){
    this.tail=this.sampleMotion(frame,height);
    this.tailStart=this.time;
  }
  set(state, blend = 5) {
    if(this.state==='taunt'&&this.f<this.style.presence.duration)
      this.actExit={frame:Math.max(0,this.f-1),at:this.time};
    if(!FREE[state]){this.riposteT=0;this.replyPending=false;}
    if(state==='hit'||state==='airhit'||state==='blockstun'||state==='held'){
      this.throwExit=null;
      this.queuedJump=null;
      this.queuedSpecial=null;
      if(this.state==='attack'&&state!=='airhit')this.releaseMotion(this.f);
      else if(state==='airhit'){
        if(this.state==='attack')this.releaseMotion(this.f);
        this.carryAir=this.airborne&&this.state!=='airhit';
        this.fallEntry=this.state==='airhit'?Math.min(.76,this.f/this.flightTicks):0;
        this.takeoff=false;
      }
    }
    if(state!=='attack'){this.sequence=0;this.queuedFinish=null;this.stepIn=0;}
    this.state = state; this.f = 0; this.from = this.shown; this.blendN = blend; this.blendT = 0; }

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
      super2: this.has([2, 4, 2, 4], 44, 10),
      dp: end3 && (this.has([6, 2, 3], 20, 4) || this.has([6, 3], 12, 4)) && !this.has([2, 3, 6], 10, 2),
      qcf: this.has([2, 3, 6], 18) || this.has([2, 6], 12),
      qcb: this.has([2, 1, 4], 18) || this.has([2, 4], 12),
    };
  }

  /** Choisit et lance une attaque d'après le bouton en mémoire. cancel : uniquement annulations. */
  tryAttack(opp, game, cancel = false) {
    const inp = this.inp, cmd = inp.cmd, k = cmd ? cmd.k : this.btn && this.btn.k;
    const ch = this.ch, air = this.airborne;
    // Commande simplifiée : Spécial + direction ; Spécial + coup fort (ou bouton Furie) pour les furies
    let easy = null;
    if (!cmd && (this.spb > 0 || this.fub > 0)) {
      const kick = k==='d'||(inp.d&&!this.spDir?.chained);
      const punch = k==='b'||(inp.b&&!this.spDir?.chained);
      if (this.meter >= 100 && (this.fub > 0 || kick || punch)) easy = kick || (this.fub > 0 && !punch && (this.holdBack || inp.down)) ? ch.super2 : ch.super;
      else if (this.spb > 0) {
        const direction=this.spDir||inp;
        const rel=((direction.right?1:0)-(direction.left?1:0))*this.facing;
        const fwd=rel>0,slot=air?'air':direction.up||this.state==='prejump'?'u':direction.down?(fwd?'df':'d'):fwd?'f':rel<0?'b':'n';
        easy = ch.specials.find((m) => m.easy === slot) || (slot === 'df' ? ch.specials.find((m) => m.easy === 'd') : null);
      }
    }
    if (!k && !easy) return false;
    const strong = easy || k === 'b' || k === 'd' ? 1 : 0, kind = k === 'a' || k === 'b' ? 'p' : 'k';
    const mo = cmd || easy ? {} : this.motions();
    for (const sp of this.moves) {
      if (!!sp.air !== air) continue;
      const want = easy ? easy === sp : cmd ? cmd.sp === sp : mo[sp.motion] && sp.btn === kind;
      if (!want) continue;
      if ((sp === ch.super || sp === ch.super2) && this.meter < 100) continue;
      if(sp.cost&&this.meter<sp.cost)continue;
      if (sp.type === 'proj' && this.proj) continue;
      if (cancel && (this.move === sp || (this.move?.type && sp!==ch.super && sp!==ch.super2))) continue;
      return this.start(sp, strong, game);
    }
    if (!air && !cancel && (cmd ? cmd.throw : k === 'b' && this.lastRel !== 0) && opp.throwable && Math.abs(opp.x - this.x) < THROW.range * ch.scale * BOX + 6)
      return this.start({...THROW,reverse:cmd?!!cmd.reverse:this.lastRel<0}, 1, game);
    if (easy || (cmd && (cmd.sp || cmd.throw))) return false;
    if(cancel&&!air&&!inp.down&&this.canLink(opp)){
      const routes=this.style.combos;
      if(this.sequence===1&&k===routes[0].keys[1]){
        return this.start(NORMALS[k],strong,game,2);
      }
      const route=routes.find(c=>c.keys[2]===k);
      if(this.sequence===2&&route)return this.start(finishMove(this.style,route),1,game,3);
    }
    if (cancel) {
      const m = this.move;
      const next=NORMALS[this.inp.down?'c'+k:k],rank=v=>(v.sfx==='h'?2:1);
      if(!next||m.type||!this.confirm||rank(next)<=rank(m))return false;
    }
    const id = air ? 'j' + k : this.inp.down ? 'c' + k : k;
    return this.start(NORMALS[id], strong, game);
  }

  canLink(opp){
    return this.state==='attack'&&this.sequence>0&&this.sequence<3&&this.confirmHit&&
      this.f<=this.move.s+this.move.a+5&&opp.state==='hit'&&opp.stun>0;
  }

  start(m, strong, game,sequence=0) {
    this.queuedJump=null;
    this.entryLoad=this.state==='prejump'?smooth(0,2,this.f-1):0;
    const frame=this.f-1,age=this.time-this.tailStart-1;
    const outgoing=this.sampleMotion(frame,this.y,age);
    this.link=motionLink(outgoing,outgoing&&this.state==='attack'&&frame>.5?
      this.sampleMotion(frame-.5,this.y,age-.5):null);
    const opener=NORMALS[this.style.combos[0].keys[0]];
    this.sequence=sequence||(this.state!=='attack'&&m===opener?1:0);
    this.stepIn=m.step||(sequence===2?5:sequence===3?8:0);
    this.riposteT=0;this.replyPending=false;
    const finish=this.queuedFinish;
    this.queuedFinish=null;
    this.tail=null;
    const queued=this.queuedSpecial;
    this.queuedSpecial=null;this.spDir=null;
    this.startPose = this.shown;
    this.move = m; this.strong = strong; this.state = 'attack'; this.f = 0; this.blendN = 0;
    this.hitId = -1; this.confirm = false; this.confirmHit = false; this.btn = null; this.spb = 0; this.fub = 0; this.phase = 0; this.spinA = 0; this.grabbed = false; this.airF = 0;
    if (!this.airborne) {this.vx=0;this.takeoff=false;this.jumpHx=0;this.launchDir=0;}
    if(queued&&(m.cancel||m===NORMALS.d)&&m.sfx==='h'&&!m.type){
      this.spDir=queued.dir;this.spb=m.s+5;
    }else if(sequence===2&&finish)this.btn={k:finish,t:m.s+4};
    this.crouching = !!m.crouch;
    this.armor = m.armor ? 1 : 0;
    if (m.type||m.reply) game.callout(this, m);
    // Match the consonant to the wind-up, and the strongest vowel to contact.
    this.voiceAt=m.fury?0:Math.max(0,m.s-(m.type?6:4));
    this.cue=m.fury?'fury':m.type?'special':m.sfx==='h'?'strike':'effort';
    if(!this.voiceAt)game.vocal?.(this,this.cue);
    if (m === this.ch.super || m === this.ch.super2) { this.meter = 0; game.superFlash(this, m); }
    else { if(m.cost)this.meter=Math.max(0,this.meter-m.cost);game.sfx(m.spin?'swirl':m.type?'special':'whoosh'); }
    return true;
  }

  gain(v) { this.meter = Math.min(100, this.meter + v); }

  /** Inputs are sampled even during hitstop: a short tap must not be lost. */
  bufferInput(inp) {
    const pressed=k=>inp[k]&&(!this.prev[k]||inp.pressed?.includes(k));
    this.tauntEdge=!!pressed('taunt');
    // Keep an upward tap over the last five ticks of a sidestep or landing.
    // Up + special remains an attack and never schedules a second jump.
    if(pressed('up')&&!inp.sp&&(this.state==='roll'&&this.f>=dodgeTicks-5||
       this.airborne&&this.vy<0&&this.y<-5*this.vy&&this.state!=='airhit'||
       this.phase===2&&this.state==='attack'&&this.landT<=5)){
      this.queuedJump={x:Number(!!inp.right)-Number(!!inp.left),t:7};
    }
    for(const k of ['a','b','c','d'])if(pressed(k)){
      if(this.riposteT&&k==='a'&&!inp.c&&!inp.sp&&!inp.dodge)this.replyPending=true;
      const routes=this.style.combos;
      if(this.sequence===1&&this.btn?.k===routes[0].keys[1]&&!inp.down&&
        (this.btn.k===k||!pressed(this.btn.k)) && routes.some(c=>c.keys[2]===k)){
        this.queuedFinish=k;
      }else{
        this.btn={k,t:10};
        this.queuedFinish=null;
      }
      if(k==='b')this.throwTechT=6;
    }
    if(pressed('sp')){
      // A direction tapped during hit-stop can be released before the next
      // simulation tick. Keep it together with its button, in world space.
      const dir={left:inp.left,right:inp.right,up:inp.up,down:inp.down};
      const bufferedHeavy=this.btn?.k==='b'||this.btn?.k==='d';
      const simultaneous=pressed('b')||pressed('d');
      if(this.state==='attack'&&this.move?.chain&&bufferedHeavy&&!simultaneous){
        this.queuedSpecial={dir:{...dir,chained:true},life:10};
      }else{
        this.queuedSpecial=null;this.spDir=dir;this.spb=10;
      }
    }
    if(inp.fury&&!this.prev.fury)this.fub=9;
    const chord=!!(inp.a&&inp.c);
    if((inp.dodge&&!this.prev.dodge)||(chord&&!this.prev.chord)){
      this.dodgeT=13;
      this.dodgeDirection=Number(!!inp.right)-Number(!!inp.left);
      this.chord=chord;
      if(chord){this.btn=null;this.queuedFinish=null;}
    }
    this.prev={a:inp.a,b:inp.b,c:inp.c,d:inp.d,sp:inp.sp,fury:inp.fury,dodge:inp.dodge,up:inp.up};
    this.prev.chord=chord;
    this.prev.taunt=!!inp.taunt;
  }

  get canEvade(){
    // Let two close button presses form one chord before the first jab or
    // kick connects. Never cancel an active hit or hit-stun with a roll.
    const chordStart=this.chord&&this.state==='attack'&&this.f<=3&&this.f<this.move?.s&&
      (this.move===NORMALS.a||this.move===NORMALS.c);
    return !this.airborne&&(this.free||this.state==='dash'||this.state==='backdash'||this.state==='prejump'||chordStart);
  }
  get dodgeStatus(){
    if(this.meter<20)return '20 POW';
    if(this.dodgeCooldown)return (Math.ceil(this.dodgeCooldown/6)/10).toFixed(1).replace('.',',')+' s';
    return this.airborne?'En vol':this.canEvade?'Prête':'En action';
  }
  evade(game){
    if(!this.dodgeT||!this.canEvade)return false;
    if(this.meter<20||this.dodgeCooldown){
      if(this.dodgeT===12)game.callout(this,{name:this.meter<20?'20 POW REQUIS':'RECHARGE'});
      return false;
    }
    this.meter-=20;this.dodgeCooldown=42;this.dodgeT=this.spb=this.fub=this.tapT=0;
    if(this.state==='attack')this.releaseMotion(this.f-1);
    this.queuedJump=null;
    this.btn=null;this.move=null;this.link=null;this.queuedSpecial=null;this.spDir=null;this.crouching=false;this.takeoff=false;
    this.chord=false;this.armor=0;this.tapDir=0;
    this.rollDir=this.dodgeDirection*this.facing<0?-1:1;
    this.vx=0;this.invul=Math.max(this.invul,15);this.set('roll',3);
    game.callout(this,{name:this.style.motion.dodgeName});game.sfx('evade');
    return true;
  }

  // ---------- Mise à jour ----------
  update(inp, opp, game) {
    this.prevVy=this.vy;this.prevPoseVy=this.poseVy;this.landing=Math.min(20,this.landing+1);
    this.prevLaunchDir=this.launchDir;
    if(this.queuedJump&&--this.queuedJump.t<0)this.queuedJump=null;
    this.inp = inp; this.prevWalkPh=this.walkPh;this.prevWalkBlend=this.walkBlend;this.prevWalkDirection=this.walkDirection;this.time++; this.f++;
    if (this.flash > 0) this.flash--;
    if (this.invul > 0) this.invul--;
    if (this.turn > 0) this.turn--;
    if(this.tauntT>0)this.tauntT--;
    if(this.actExit&&this.time-this.actExit.at>7)this.actExit=null;
    if (this.comboT > 0 && --this.comboT === 0) this.combo = 0;
    if(this.grip){
      // Both clocks advance, but the paired trajectory owns position and
      // velocity. A new heavy punch can still break an ordinary hold.
      this.bufferInput(inp);
      this.btn=null;this.dodgeT=this.fub=this.spb=0;this.spDir=null;
      if(this.dodgeCooldown>0)this.dodgeCooldown--;
      if(this.throwTechT>0)this.throwTechT--;
      return;
    }
    const ch = this.ch;
    if (this.free && !this.airborne) {
      const nf = opp.x >= this.x ? 1 : -1;
      if (nf !== this.facing) { this.facing = nf; this.turn = 6; }
    }
    const hx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), rel = hx * this.facing;
    this.buf.push(5 + rel + (inp.down ? -3 : inp.up ? 3 : 0));
    if (this.buf.length > 60) this.buf.shift();
    this.bufferInput(inp);
    if(this.queuedSpecial&&--this.queuedSpecial.life<=0)this.queuedSpecial=null;
    if(this.spb>0&&--this.spb===0)this.spDir=null;
    if(this.fub>0)this.fub--;
    if(this.dodgeT>0)this.dodgeT--;
    if(this.dodgeCooldown>0)this.dodgeCooldown--;if(this.throwTechT>0)this.throwTechT--;
    if (this.btn && --this.btn.t < 0) {this.btn=null;this.queuedFinish=null;}
    // Double appui : course avant / esquive arrière
    let dash = 0;
    if (this.tapT > 0) this.tapT--;
    if (rel !== 0 && this.lastRel !== rel && !inp.down && !inp.up) { if (this.tapT > 0 && this.tapDir === rel) dash = rel; this.tapT = 12; this.tapDir = rel; }
    this.lastRel = rel;
    this.holdBack = rel < 0 || !!inp.guard; this.holdDown = !!inp.down;
    this.guardAge=this.holdBack?(this.wasGuard?this.guardAge+1:0):99;this.wasGuard=this.holdBack;

    // The opening beat commits the player. After it, a step, guard,
    // evade or attack can interrupt the gesture on the same input tick.
    if(this.state==='taunt'&&this.f>=18&&
       (hx||inp.guard||inp.down||inp.up||this.btn||this.spb||this.fub||this.dodgeT||inp.cmd))
      this.set('idle',2);
    const answer=this.riposteT&&this.replyPending&&!this.chord&&!this.dodgeT&&
      (this.free||this.state==='blockstun');
    if(this.riposteT>0)this.riposteT--;
    if(answer){
      this.kvx=0;this.stun=0;
      this.start(this.style.grapple.counter,1,game);
    }else if(!this.evade(game))switch (this.state) {
      case 'idle': case 'walk': case 'crouch':
        this.crouching = false;
        if (this.tryAttack(opp, game)) break;
        if(this.tauntEdge&&!this.tauntT&&!hx&&!inp.down&&!inp.up&&!inp.guard&&!this.invul){
          this.vx=0;this.set('taunt',3);this.tauntT=this.style.presence.duration+36;
          game.callout(this,{name:this.style.presence.taunt});break;
        }
        if (dash) { this.set(dash > 0 ? 'dash' : 'backdash', 3); if (dash < 0) this.invul = 7; game.dust(this.x, 0); break; }
        if (inp.up||this.queuedJump) {
          this.set('prejump',2);this.takeoff=true;
          this.jumpHx=inp.up?hx:this.queuedJump.x;this.queuedJump=null;
          this.launchDir=this.jumpHx*this.facing;
          // Carry a step into the plant only when the jump continues it.
          this.vx=this.vx*this.jumpHx>0?this.vx*.83:0;
        }
        else if (inp.down) { if (this.state !== 'crouch') this.set('crouch', 5); this.vx = 0; this.crouching = true; }
        else if (rel) { if (this.state !== 'walk') this.set('walk', 6); this.vx += (hx * ch.walk * 1.12 * (rel > 0 ? 1 : 0.78)-this.vx)*.53; }
        else { if (this.state !== 'idle') this.set('idle', 7); this.vx *= .5;if(Math.abs(this.vx)<.05)this.vx=0; }
        break;
      case 'entrance':
        if(this.f>=entryTicks)this.set('idle',1);
        break;
      case 'taunt':
        if(this.f===13)game.vocal?.(this,'effort');
        if(this.f>=this.style.presence.duration)this.set('idle',2);
        break;
      case 'prejump':
        if (this.spb > 0 && this.tryAttack(opp, game)) break;   // ↑ + Spécial
        if(this.vx)this.vx+=(this.jumpHx*this.style.motion.speed-this.vx)*.37;
        if (this.f >= 3) { this.set('jump', 3);game.sfx('jump');this.vy = ch.jump; this.vx = this.jumpHx * this.style.motion.speed; this.y = 0.01; this.airAtk = false; this.airF = 0; this.jumpRel = this.jumpHx * this.facing; }
        break;
      case 'jump':
        // Once the feet leave the floor only aerial moves are legal.
        if (!this.airAtk && (this.btn || inp.cmd || this.spb > 0) && this.tryAttack(opp, game)) this.airAtk = true;
        break;
      case 'dash':
        this.vx = this.facing * 4.55;
        if (this.f > 2 && this.tryAttack(opp, game)) break;
        if (this.f >= 12) { this.set('idle', 6); this.vx = 0; }
        break;
      case 'roll':
        this.vx=this.facing*(dodgeTravel(this.style.motion,this.f,this.rollDir)-dodgeTravel(this.style.motion,this.f-1,this.rollDir));
        if(this.f>=dodgeTicks)this.set('idle',4);
        break;
      case 'backdash':
        this.vx = -this.facing * 4.1 * (this.f < 11 ? 1 : 0.3);
        if (this.f >= 15) { this.set('idle', 6); this.vx = 0; }
        break;
      case 'attack': this.updateAttack(opp, game); break;
      case 'hit': case 'blockstun':
        this.vx = 0;
        if (--this.stun <= 0) { this.set(this.holdDown ? 'crouch' : 'idle', 4); this.crouching = this.holdDown; }
        break;
      case 'airhit': this.tumble -= this.spinKO ? 12 : this.tumble > -26 ? 3 : 0; break;
      case 'down': if (this.f > 20) { this.set('getup', 0); this.invul = 22; } break;
      case 'getup': if (this.f > 20) { this.set('idle', 4); this.juggle = 0; } break;
    }

    // Physique
    // Close some of the distance opened by pushback. Plant before impact.
    if(this.stepIn&&this.f>0&&this.f<=this.move.s){
      const s=this.move.s;
      this.x+=this.facing*this.stepIn*(smooth(0,s,this.f)-smooth(0,s,this.f-1));
    }
    this.x += this.vx + this.kvx;
    if(this.state==='roll'||this.state==='prejump')this.walkPh+=this.vx*this.facing/strideFor(this.ch);
    this.kvx *= 0.84;
    if (Math.abs(this.kvx) < 0.05) this.kvx = 0;
    if (this.airborne) {
      this.airF++;
      const naturalArc=this.takeoff&&(this.state==='jump'||this.state==='attack'&&this.move.air&&
        (!this.move.type||this.move.type==='proj'&&this.f<this.move.s));
      this.vy -= naturalArc?this.style.motion.gravity:GRAVITY; this.y += this.vy;
      if (this.y <= (naturalArc?.01001:0)) this.land(game);
    }
    // Limit only the visual reaction of the knees and shoulders. The hitbox
    // and the projectile still change velocity on their exact active tick.
    const recoil=this.state==='attack'&&this.move.air&&this.move.type&&this.airborne;
    this.poseVy=recoil?this.poseVy+Math.max(-1.35,Math.min(1.35,this.vy-this.poseVy)):this.vy;
    // Pose affichée : fondu depuis la pose précédente pour qu'aucun mouvement ne saute
    const target = this.pose();
    const goal = this.blendT < this.blendN ? lerpPose(this.from, target, out(++this.blendT / this.blendN), ch) : target;
    this.shown = this.spring(goal);
    this.sq *= 0.78;
  }

  /** Inertie des articulations : chaque angle suit sa cible comme un ressort amorti (léger dépassement). */
  spring(tg) {
    const snap = this.state === 'attack' || this.state === 'hit' || this.state === 'blockstun';
    const k = snap ? 0.72 : 0.42, d = snap ? 0.26 : 0.5;
    const flat = [tg.t, tg.h, ...tg.af, ...tg.ab, ...tg.lf, ...tg.lb];
    if (!this.sp) this.sp = { x: flat.slice(), v: flat.map(() => 0) };
    const { x, v } = this.sp;
    for (let i = 0; i < 10; i++) { v[i] = v[i] * d + (flat[i] - x[i]) * k; x[i] += v[i]; }
    return {
      t: x[0], h: x[1], af: [x[2], x[3]], ab: [x[4], x[5]], lf: [x[6], x[7]], lb: [x[8], x[9]], rot: tg.rot, air: tg.air, hy: tg.hy,
      hip: tg.hip !== undefined ? tg.hip : tg.air || tg.rot ? hipHeight(tg, this.ch) : undefined,
    };
  }

  land(game) {
    const P = this.P;
    this.takeoff=false;
    const absorb=this.state!=='airhit'&&this.move?.type!=='rush';
    this.landing=absorb?0:20;
    this.landingPower=Math.min(1.23,Math.max(.66,Math.abs(this.vy)/7.5));
    if(absorb&&this.state==='attack')this.releaseMotion(this.f-1,this.prevY);
    if(absorb)game.sfx('land');
    this.y=0;this.vy=0;this.sq=absorb?0:-.09;
    game.dust(this.x, 0);
    const m = this.move;
    if (this.state === 'airhit') {
      if (!this.bounced && this.hp > 0) {
        this.bounced = true; this.y = 0.01;
        this.vy=Math.min(1.87,Math.max(1.18,Math.abs(this.vy)*.25/this.ch.build.bulk));
        this.vx*=.32;this.airF=0;game.sfx('thud');return;
      }
      this.vx = 0; this.kvx = 0; this.bounced = false; this.tumble = 0; this.spinKO = false;
      game.sfx('thud'); game.shake(4);
      this.set(this.hp > 0 ? 'down' : 'ko', 3); this.invul = this.hp > 0 ? 44 : 999;
    } else if (this.state === 'attack' && m.type === 'rush') { /* reste dans son élan */ }
    else if (this.state === 'attack' && m.type) {
      this.phase = 2; this.landT = m.air && m.type === 'proj' ? 6 : m.r; this.vx = 0;
      if (m.hitOn === 'down') { game.shake(6); game.sfx('thud'); }
    } else {
      const direction=Number(!!this.inp.right)-Number(!!this.inp.left);
      const walking=direction*this.vx>0&&this.state==='jump';
      this.vx=walking?direction*Math.min(Math.abs(this.vx),this.ch.walk):0;
      this.move=null;
      this.set('idle', 7); this.from = lerpPose(this.from, P.landing, 0.75, this.ch);
    }
  }

  updateAttack(opp, game) {
    const m = this.move, f = this.f;
    const kickLink=m===NORMALS.d&&this.confirmHit&&f<=m.s+m.a+3&&this.spb>0;
    const furyLink=!m.fury&&m.type&&this.confirmHit&&this.meter>=100&&
      (this.fub>0||(this.spb>0&&(this.inp.b||this.inp.d)));
    const buffered=this.btn||this.spb>0||this.fub>0;
    const routeLink=this.canLink(opp)&&this.btn&&!this.inp.down&&
      this.style.combos.some(c=>c.keys[this.sequence]===this.btn.k);
    if((routeLink||kickLink||m.cancel||furyLink)&&(!m.reply||this.confirmHit)&&this.confirm&&!this.airborne&&buffered&&this.tryAttack(opp,game,true))return;
    if(f===this.voiceAt&&this.phase!==2)game.vocal?.(this,this.cue);
    if (this.phase === 2) { if (--this.landT <= 0) this.endAttack(); return; }
    switch (m.type) {
      case undefined:
        if (!m.air && f >= this.total) this.endAttack();
        break;
      case 'grab':
        if (f >= m.s + m.a + (this.grabbed ? m.r : m.r - 8)) this.endAttack();
        break;
      case 'buff':
        if(f===m.s){if(m.heal)this.hp=Math.min(this.ch.hp,this.hp+m.heal);if(m.invul)this.invul=m.invul;game.burst(this.x,50,this.ch.fx,1);}
        if(f>=m.s+m.r)this.endAttack();
        break;
      case 'proj':
        if (f >= m.s && (f-m.s)%(m.interval||7)===0 && (f-m.s)/(m.interval||7)<(m.shots||1)) {
          game.spawn(this, m, this.strong);
          if (m.air) {
            this.takeoff=false;
            this.vx=-this.facing*(1.7-.58*this.style.motion.weight);
            this.vy=2.6+.7*this.style.motion.upper;
          }
        }
        if (!m.air && f >= m.s + m.r) this.endAttack();
        break;
      case 'rise':
        if (this.phase === 0 && f >= m.s) {
          const {twist,upper}=this.style.motion;
          this.phase=1; this.vy=m.vy[this.strong]*(1+.027*twist);
          this.vx=m.vx*this.facing*(1+.37*upper);
          this.y=.01; this.takeoff=false; this.invul=m.invul;
          this.airF=0; this.airT=2*this.vy/GRAVITY;
        }
        break;
      case 'dive':
        if (f < m.s) {
          this.vx *= .61;
          this.vy = this.vy*.5+.5+GRAVITY;
        } else {
          const {sweep,upper}=this.style.motion;
          const drive=.64+.36*smooth(0,2,f-m.s);
          this.phase=1;
          this.vx=m.vx*this.facing*(1+.2*sweep)*drive;
          this.vy=-m.vy*(1+.2*upper)*drive+GRAVITY;
        }
        break;
      case 'tele': {
        const end = m.s + m.gone;
        this.hidden = f >= m.s && f < end;
        if (f === m.s) { this.invul = m.gone + 4; game.burst(this.x, 58 * this.ch.scale, this.ch.fx); }
        if (f === end) {
          const side = opp.x >= this.x ? 1 : -1;
          this.x = opp.x + (this.strong ? side : -side) * 52 * this.ch.scale;
          this.x = Math.max(16, Math.min(game.width - 16, this.x));this.prevX=this.x;
          this.facing = opp.x >= this.x ? 1 : -1;
          game.burst(this.x, 58 * this.ch.scale, this.ch.fx); game.sfx('special');
        }
        if (f >= end + m.r) this.endAttack();
        break;
      }
      case 'rush': {
        const dur = m.dur[this.strong];
        if (f < m.s) this.vx = 0;
        else if (f < m.s + dur) {
          const age=f-m.s;
          this.vx = this.facing*(rushDistance(this.style.motion,m,age+1,dur)-rushDistance(this.style.motion,m,age,dur));
          if (f === m.s) {
            if (m.hop) { this.y = 0.01; this.vy = m.hop; }
            if (m.burst) game.burst(this.x + this.facing * 44 * this.ch.scale, 60 * this.ch.scale, this.ch.fx, 1);
          }
          if (m.quake && f === m.s + 3) { game.shake(8); game.sfx('thud'); game.dust(this.x + this.facing * 30, 0); game.dust(this.x + this.facing * 46, 0); }
          if (m.spin) this.spinA += 0.42;
          if (f % 6 === 0 && !this.airborne) game.dust(this.x, 0);
        } else { this.vx = 0; this.spinA = 0; if (f >= m.s + dur + m.r) this.endAttack(); }
        break;
      }
    }
  }

  endAttack() {
    if(this.phase!==2)this.releaseMotion(this.f-1);
    this.queuedSpecial=null;
    this.move = null; this.armor = 0; this.spinA = 0; this.hidden = false;
    this.set(this.holdDown ? 'crouch' : 'idle', 5); this.crouching = this.holdDown;
  }

  // ---------- Boîtes de collision ----------
  /** Renvoie { id, box:[x0,y0,x1,y1], h } pour le coup actif, sinon null. */
  hitbox() {
    const m = this.move;
    if (this.state !== 'attack' || !m || m.throw || m.type === 'proj' || m.type === 'buff' || m.type === 'tele' || this.phase === 2) return null;
    const f = this.f;
    let id = 0, h = m;
    if (m.type === 'rise') {
      if (this.phase !== 1 || (m.hitOn === 'down' ? this.vy >= 0 : this.vy <= 0)) return null;
      h = { ...m, dmg: m.dmg[this.strong] };
      if (m.every) { id = Math.floor(this.airF / m.every); if (this.vy < m.every * GRAVITY + 0.3) h = { ...h, ...m.last }; }
    } else if (m.type === 'dive') { if (this.phase !== 1) return null; }
    else if (m.type === 'rush') {
      const dur = m.dur[this.strong];
      if (f < m.s || f >= m.s + dur) return null;
      id = Math.floor((f - m.s) / m.every);
      if (id >= Math.floor((dur - 1) / m.every)) h = { ...m, ...m.last };
    } else if (f < m.s || (!m.air && f >= m.s + m.a)) return null;
    const s = this.ch.scale * BOX, [bx, by, bw, bh] = m.box;
    const x0 = this.facing > 0 ? this.x + bx * s : this.x - (bx + bw) * s;
    return { id, h, box: [x0, this.y + by * s, x0 + bw * s, this.y + (by + bh) * s] };
  }

  hurtbox() {
    if (this.grip || this.hidden || this.state === 'down' || this.state === 'ko' || this.state === 'getup') return null;
    const s = this.ch.scale * BOX, w = 10 * s * this.ch.build.bulk;
    if (this.airborne) return [this.x - w, this.y + 8 * s, this.x + w, this.y + 68 * s];
    return [this.x - w, 0, this.x + w, (this.crouching ? 56 : 78) * s];
  }

  get throwable() { return !this.grip && !this.airborne && !this.hidden && (this.invul <= 0 || this.state==='roll') && (this.free || this.state === 'attack' || this.state === 'dash' || this.state==='roll'||this.state==='taunt') && this.state !== 'prejump'; }
  get canBlock() { return !this.airborne && (this.free || this.state === 'blockstun'); }

  // ---------- Animation (continue, 60 images par seconde) ----------
  pose() {
    const ch = this.ch, P = this.P, f = this.f, t = this.time, S0 = P.stance;
    const L = (a, b, k) => lerpPose(a, b, c01(k), ch), X = (a, b, k) => lerpPose(a, b, k, ch);
    const base = this.crouching ? P.crouch : P.stance;
    switch (this.state) {
      case 'entrance': case 'taunt':
      case 'idle': { // respiration : torse, bras et genoux ondulent avec un léger décalage
        const b = Math.sin(t * 0.085), b2 = Math.sin(t * 0.085 - 0.9), sw = Math.sin(t * 0.031);
        const bo = ch.idle && ch.idle.bounce ? Math.max(0, Math.sin(t * 0.2)) : 0;     // sautillement sur la jambe avant
        return {
          t: S0.t + 1.8 * b + sw, h: S0.h - 1.2 * b - sw * 0.6, af: [S0.af[0] + 3 * b2, S0.af[1] - 5 * b2], ab: [S0.ab[0] + 2.5 * b2, S0.ab[1] - 4 * b2],
          lf: [S0.lf[0] + 3 * b + 16 * bo, S0.lf[1] - 3.5 * b - 30 * bo], lb: [S0.lb[0] - 2 * b, S0.lb[1] - 3.5 * b],
        };
      }
      case 'walk': case 'dash': { // cycle de pas piloté par la distance parcourue (les pieds ne glissent pas)
        const run = this.state === 'dash', a = this.walkPh * Math.PI * 2, s1 = Math.sin(a), c1 = Math.cos(a);
        const A = run ? 44 : 15, K = run ? 52 : 26, B = run ? 22 : 9;
        return {
          t: (run ? 30 : S0.t) + 1.6 * Math.sin(a * 2), h: run ? -18 : S0.h,
          af: run ? [20 - 52 * s1, 100 - 30 * s1] : [S0.af[0] - 8 * s1, S0.af[1] - 6 * s1], ab: run ? [-20 + 52 * s1, 70 + 30 * s1] : [S0.ab[0] + 9 * s1, S0.ab[1] + 7 * s1],
          lf: [22 + A * s1, -8 + B * s1 - K * Math.max(0, c1)], lb: [-10 - A * s1, -30 - B * s1 - K * Math.max(0, -c1)],
        };
      }
      case 'crouch': { const b = Math.sin(t * 0.085) * 2; return L(P.stance, { ...P.crouch, t: 30 + b, af: [40 + b, 130 - b] }, out(f / 5)); }
      case 'prejump': return L(P.stance, P.crouch, 0.3 + f * 0.14);
      case 'jump': {
        const vy = this.vy, v0 = this.ch.jump;
        let p = vy > 3 ? L(P.launch, P.jumpUp, io((v0 - vy) / (v0 - 3))) : L(P.jumpUp, P.jumpFall, io((-1 - vy) / 4));
        if (this.jumpRel && !this.airAtk) { // saut dirigé : salto groupé
          const k = smooth(0.14, 0.86, this.airF / ((2 * v0) / GRAVITY));
          p = { ...L(p, P.tuck, Math.sin(k * Math.PI) * 1.4), rot: this.jumpRel * 360 * k };
        }
        return p;
      }
      case 'backdash': return L(P.backdash, P.stance, (f - 10) / 5);
      case 'blockstun': return X(this.crouching ? P.blockC : P.blockS, this.crouching ? P.hitC : P.hitHi, 0.2 * Math.min(1, this.stun / 8));
      case 'hit': {
        const hp = P[this.hitPose];
        if (f <= 3) return X(base, hp, out(f / 3) * 1.14);
        return this.stun < 9 ? L(hp, base, io(1 - this.stun / 9)) : X(base, hp, 1 + 0.14 * Math.max(0, 1 - (f - 3) / 5));
      }
      case 'held': return P.hitC;
      case 'airhit': return { ...P.airhit, rot: this.tumble };
      case 'down': case 'ko': return P.lying;
      case 'getup': return f < 8 ? L(P.lying, P.kip, io(f / 8)) : f < 15 ? L(P.kip, P.getup, io((f - 8) / 7)) : L(P.getup, P.stance, io((f - 15) / 6));
      case 'win': return f < 16 ? L(P.stance, P.win, out(f / 16)) : L(P.win, P.win2, 0.5 + 0.5 * Math.sin((f - 16) * 0.2));
      case 'attack': return this.attackPose(L, X, base);
    }
    return P.stance;
  }

  attackPose(L, X, base) {
    const P = this.P, m = this.move, f = this.f, wind = P[m.pose[0]], hit = P[m.pose[1]];
    const from = this.startPose, rest = m.air ? P.jumpFall : base;
    // Préparation (amortie) puis frappe (sèche), avec un léger dépassement au moment de l'impact
    const windup = (n) => { const k = f / n; return k < 0.55 ? L(from, wind, out(k / 0.55)) : X(wind, hit, inn((k - 0.55) / 0.45)); };
    const strike = (k) => X(wind, hit, 1 + 0.11 * (1 - c01(k)));
    if (this.phase === 2) return L(P.landing, rest, io(1 - this.landT / Math.max(1, m.r)));
    switch (m.type) {
      case 'rise': {
        if (this.phase === 0) return L(from, wind, out(f / m.s));
        const k = c01(this.airF / this.airT);
        if (m.hitOn === 'down') return this.vy > 0 ? L(wind, P.tuck, out(this.airF / 8)) : L(P.tuck, hit, out(-this.vy / 2.5));
        const p = this.vy > -1.5 || m.flip ? X(wind, hit, 1 + 0.1 * Math.max(0, 1 - this.airF / 6)) : L(hit, P.jumpFall, io((-1.5 - this.vy) / 3));
        return m.flip ? { ...p, rot: m.flip * 360 * smooth(0.05, 0.9, k) } : p;
      }
      case 'dive': return f < m.s ? L(from, wind, out(f / m.s)) : L(wind, hit, out((f - m.s) / 3));
      case 'buff': case 'tele': return L(from, hit, out(f / 5));
      case 'grab': case undefined: if (m.throw) {
        if (f < m.s) return L(from, wind, out(f / m.s));
        if (!this.grabbed && m.type) return L(wind, rest, io((f - m.s - 4) / 14));
        return f < m.s + 9 ? L(wind, P.hamW, out((f - m.s) / 9) * (m.type ? 1 : 0.25)) : f < m.s + 16 ? L(m.type ? P.hamW : wind, P.slam, inn((f - m.s - 9) / 5)) : L(P.slam, rest, io((f - m.s - 18) / 12));
      } break;
      case 'proj':
        if (m.air) return f < m.s ? L(from, hit, inn(f / m.s)) : hit;
        if (f < m.s) return windup(m.s);
        return f < m.s + 10 ? strike((f - m.s) / 10) : L(hit, rest, io((f - m.s - 10) / (m.r - 10)));
      case 'rush': {
        const dur = m.dur[this.strong];
        if (f < m.s) return windup(m.s);
        if (f >= m.s + dur) return L(hit, rest, io((f - m.s - dur) / m.r));
        if (m.alt) { // rafale : alterne deux frappes
          const c = ((f - m.s) % (m.every * 2)) / m.every, B = P[m.alt[1]];
          return c < 1 ? L(B, hit, out(c * 1.6)) : L(hit, B, out((c - 1) * 1.6));
        }
        return strike((f - m.s) / 6);
      }
    }
    if (f < m.s) return windup(m.s);
    if (m.air) return strike((f - m.s) / 5);
    return f < m.s + m.a ? strike((f - m.s) / m.a) : L(hit, rest, io((f - m.s - m.a) / m.r));
  }

  settleFootwork(){
    this.prevGuardBlend=this.guardBlend;
    const blocking=this.holdBack&&this.canBlock;
    this.guardBlend=c01(this.guardBlend+(blocking?.19:-.14));
    this.prevLow=this.low;
    const low=this.crouching||this.state==='crouch';
    this.low=c01(this.low+(low?.24:-.17));
    if(this.time-this.tailStart>6)this.tail=null;
    const dx=this.x-this.prevX;
    const sprint=this.state==='dash'||this.state==='backdash';
    const stepping=sprint||this.state==='walk';
    this.prevMomentum=this.momentum;
    const target=stepping?Math.max(-1.5,Math.min(1.5,dx*this.facing/this.ch.walk)):0;
    this.momentum+=(target-this.momentum)*(stepping?.32:.2);
    if(stepping&&Math.abs(dx)>.01){
      this.walkBack=dx*this.facing<0;
      this.walkDirection+=((this.walkBack?-1:1)-this.walkDirection)*.32;
      this.walkPh+=dx*this.facing/strideFor(this.ch);
      this.walkBlend=Math.min(1,this.walkBlend+.16);
    }else if(stepping||this.state==='idle'||this.state==='roll'){
      if(this.state==='idle')this.walkPh+=dx*this.facing/strideFor(this.ch);
      this.walkBlend=Math.max(0,this.walkBlend-.13);
    }else if(this.state==='prejump'||this.state==='jump')this.walkBlend=Math.max(0,this.walkBlend-.14);
    else if(this.state==='attack')this.walkBlend=Math.max(0,this.walkBlend-1/Math.max(4,Math.min(9,this.move.s)));
    else this.walkBlend=Math.max(0,this.walkBlend-.21);
  }

  draw(ctx, camX, floorY, alpha=1, clock=this.time+alpha) {
    const tick = this.drawnAt !== this.time;
    this.drawnAt = this.time;
    const st = this.state, m = this.move;
    const cl = (v) => Math.max(-8, Math.min(8, v));
    const expr = st === 'attack' && m && this.f >= m.s - 2 ? 1 : st === 'hit' || st === 'airhit' || st === 'down' || st === 'ko' ? 2 : st === 'win' ? 3 : 0;
    const interp=(a,b)=>a+(b-a)*alpha;
    const show=st==='entrance'||st==='taunt'?
      performanceAt(this.style.presence,st==='entrance',Math.max(0,this.f-1+alpha)):
      this.actExit?performanceAt(this.style.presence,false,this.actExit.frame,
       1-smooth(0,st==='attack'?Math.min(5,m.s):6,this.time-this.actExit.at-1+alpha)):null;
    const options = {
      show,style:this.style,sequence:this.sequence,grip:this.grip,grabbed:this.grabbed,throwExit:this.throwExit,guardBlend:io(interp(this.prevGuardBlend,this.guardBlend)),
      low:io(interp(this.prevLow,this.low)),tail:this.tail,tailAge:this.time-this.tailStart-1+alpha,
      hardHit:this.hardHit,impactDir:this.impactDir,flightTicks:this.flightTicks,
      fallEntry:this.fallEntry,carryAir:this.carryAir,bounced:this.bounced,
      hitPose:this.hitPose,stun:this.stun+1-alpha,impact:impactAt(this.contactBeat,clock),
      alpha, vy:interp(this.prevVy,this.vy), link:this.link, backward:this.walkBack,
      height:interp(this.prevY??this.y,this.y), takeoff:this.takeoff,
      airDirection:interp(this.prevLaunchDir,this.launchDir),landingPower:this.landingPower,
      poseVy:interp(this.prevPoseVy,this.poseVy),
      landing:Math.max(0,this.landing-1+alpha),
      momentum:interp(this.prevMomentum,this.momentum),rollDir:this.rollDir,entryLoad:this.entryLoad,
      walkBlend:interp(this.prevWalkBlend,this.walkBlend),
      walkDirection:interp(this.prevWalkDirection,this.walkDirection),
      walkPhase:interp(this.prevWalkPh,this.walkPh),
      crouching:this.crouching, landProgress:1-this.landT/Math.max(1,m?.r||1),
      state:st, move:m, frame:st==='attack'&&m&&this.phase!==2?attackFrame(this.f,alpha,m.s)-alpha:this.f-1,
      phase:this.phase, strong:this.strong,
      flash:this.flash>0, expr, time:Math.max(0,this.time-1), step:tick,
      mx:tick?cl((this.x-this.lastX)*this.facing):0, my:tick?-cl(this.y-this.lastY):0
    };
    this.lastX = this.x; this.lastY = this.y;
    const shake=st==='hit'?-.42*this.impactDir*Math.sin(.82*(this.f+alpha))*Math.max(0,1-(this.f+alpha)/6):0;
    const sx = (this.prevX??this.x)+(this.x-(this.prevX??this.x))*alpha-camX+shake+(show?.approach||0)*this.facing, sy=floorY-(show?.hop||0)-((this.prevY??this.y)+(this.y-(this.prevY??this.y))*alpha), S = this.sprite;
    // Keep a full silhouette: vertical-axis squashing looked like torn limbs on spins.
    const scaleX=this.facing;
    if (this.hidden) return;
    // A small cast shadow stays on the floor and fades with jump height.
    const grounded=st==='ko'||st==='down'?1:st==='getup'?1-smooth(5,18,this.f+alpha):
      st==='airhit'?smooth(.46,1,(this.f-1+alpha)/this.flightTicks):0;
    const w=(19+grounded*16-Math.min(10,options.height*.1))*this.ch.scale*this.ch.build.bulk;
    ctx.save();ctx.translate(sx,floorY+1);ctx.scale(1,.17);ctx.globalAlpha=.32*Math.max(0,1-options.height/160);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,w);shadow.addColorStop(0,'#000');shadow.addColorStop(1,'#0000');ctx.fillStyle=shadow;ctx.beginPath();ctx.arc(0,0,w,0,Math.PI*2);ctx.fill();ctx.restore();
    // Écrasement à la réception, étirement en l'air
    const sy2 = 1 + this.sq*.35;
    ctx.save(); ctx.translate(sx, sy); ctx.scale(scaleX / sy2, sy2);
    if(!drawFighter(ctx,this.ch,this.mat,options)){
      const img=S.render(this.ch,this.mat,this.shown,options);
      ctx.drawImage(img,-S.ox,-S.oy,S.w,S.h);
    }
    ctx.restore();

    this.contact=options.contact;
  }
}
