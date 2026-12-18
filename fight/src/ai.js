/** Adversaire contrôlé par l'ordinateur : lit la situation et produit les mêmes entrées qu'un joueur. */
export class CPU {
  constructor(level = 1) { this.level = level; this.plan = null; this.wait = 20; this.threat = null; this.jumpSeen = false; }

  read(me, opp, game) {
    const o = { left: false, right: false, up: false, down: false, a: false, b: false, c: false, d: false, cmd: null };
    const lv = this.level, react = [0.3, 0.55, 0.85][lv], aggr = [0.4, 0.6, 0.8][lv];
    const d = Math.abs(opp.x - me.x), toward = opp.x > me.x ? 'right' : 'left', away = opp.x > me.x ? 'left' : 'right';
    const R = Math.random;
    if(me.state==='taunt')return o;
    if(game.phase==='fight'&&opp.state==='down'&&opp.f===2&&me.free&&!me.tauntT&&
       !me.invul&&d>75&&!game.proj.length&&R()<[.14,.24,.31][lv]){
      o.taunt=true;this.plan=null;this.route=null;return o;
    }
    if(me.state==='held'){
      if(me.f===2&&!game.frozen&&R()<[.04,.12,.23][lv])o.b=true;
      this.plan=null;this.route=null;return o;
    }
    if(me.riposteT===9&&!game.frozen&&R()<react){o.a=true;this.plan=null;return o;}
    const sp = (...tags) => { const l = me.ch.specials.filter((s) => tags.includes(s.ai) && !s.air && (!s.cost||s.cost<=me.meter) && (!s.heal||me.hp<me.ch.hp*.6)); return l[(R() * l.length) | 0] || null; };
    const sup = () => (R() < 0.5 ? me.ch.super : me.ch.super2);

    // Défense : décide une fois par menace s'il faut bloquer
    const pr = game.proj.find((p) => p.o === opp && Math.abs(p.x - me.x) < 60 && Math.sign(p.vx) === Math.sign(me.x - p.x));
    const atk = opp.state === 'attack' && opp.move && !opp.move.throw && d < 90 ? opp.move : null;
    const key = pr || atk;
    if(pr&&me.free&&me.meter>=20&&!me.dodgeCooldown&&Math.abs(pr.x-me.x)<44&&R()<[.005,.018,.035][lv]){o.dodge=true;o[toward]=true;this.plan=null;return o;}
    if (key !== this.threat) { this.threat = key; this.guard = key && R() < react; }
    if (key && this.guard && (me.canBlock || me.state === 'dash')) {
      o[away] = true;
      const m = pr ? pr.m : atk;
      if (m.lvl === 'low' || (m.lvl !== 'high' && (opp.crouching || R() < 0.3))) o.down = true;
      this.plan = null;
      return o;
    }
    // Anti-aérien
    if (!opp.airborne) this.jumpSeen = false;
    else if (!this.jumpSeen && opp.state === 'jump' && opp.vy < 2 && d < 78 && me.free) {
      this.jumpSeen = true;
      if (R() < react) { o.cmd = R() < 0.7 ? { k: 'b', sp: sp('aa') } : null; if (!o.cmd) { o.down = true; o.b = true; } return o; }
    }
    // A CPU also needs a fresh input and a confirmed hit at each link.
    if(this.route){
      if(me.ch.id!==this.route.owner||!me.sequence||me.sequence===3||me.confirm&&!me.confirmHit)this.route=null;
      else{
        if(me.canLink(opp)&&!me.btn)o[this.route.keys[me.sequence]]=true;
        return o;
      }
    }
    // Enchaînement : annule un coup qui touche en coup spécial
    if (me.state === 'attack' && me.confirm && me.move.cancel && !me.move.type && R() < react * 0.2) {
      const s = me.meter >= 100 && R() < 0.6 ? sup() : R() < 0.5 ? sp('rush', 'close') : sp('aa', 'close');
      o.cmd = { k: R() < 0.5 ? 'b' : 'd', sp: s };
      return o;
    }
    // Coup sauté déclenché en fin de saut
    if (me.state === 'jump' && this.airHit && me.vy < 1 && d < 110) {
      const as = me.ch.specials.find((s) => s.air);
      if (as && R() < 0.45 && (d > 40 || as.type === 'dive')) { this.airHit = false; o.cmd = { k: R() < 0.5 ? 'a' : 'b', sp: as }; return o; }
      if (d < 70) { this.airHit = false; o[R() < 0.5 ? 'd' : 'b'] = true; return o; }
    }

    const p = this.plan;
    if (p && p.t-- > 0) { for (const k of p.hold) o[k] = true; if (p.press) { o[p.press] = true; p.press = null; } if (p.cmd) { o.cmd = p.cmd; p.cmd = null; } return o; }
    this.plan = null;
    if (!me.free) return o;
    if (this.wait-- > 0) return o;
    this.wait = [16, 8, 3][lv] + ((R() * 10) | 0);

    const go = (hold, t, press, cmd) => { this.plan = { hold, t, press, cmd }; };
    const heal=me.ch.specials.find(s=>s.heal&&s.cost<=me.meter);
    if(heal&&me.hp<me.ch.hp*.5&&d>145){go([],2,null,{k:'b',sp:heal});return o;}
    const recovery=opp.state==='attack'&&opp.move&&opp.f>opp.move.s+(opp.move.a||opp.move.dur?.[opp.strong]||12)+[10,7,4][lv];
    if(recovery&&d<80&&R()<react){go(d>50?[toward]:[],3,d<50?'b':'d');return o;}
    const r = R();
    if (me.meter >= 100 && d < 150 && r < 0.12 * aggr) return go([], 2, null, { k: 'b', sp: d < 60 || R() < 0.5 ? sup() : me.ch.super }), o;
    if (d > 130) {
      const fb = sp('zone', 'trap');
      if (fb && !fb.ground && !me.proj && r < 0.3 + 0.2 * aggr) go([], 2, null, { k: R() < 0.5 ? 'a' : 'b', sp: fb });
      else if (r < 0.8) go([toward], 18 + ((R() * 24) | 0));
      else if (r < 0.9) { go([toward, 'up'], 4); this.airHit = true; }
      else go([], 12);
    } else if (d > 58) {
      if (r < 0.34 * aggr + 0.1) go([toward], 10 + ((R() * 16) | 0));
      else if (r < 0.5) { go([toward, 'up'], 4); this.airHit = true; }
      else if (r < 0.62 && d < 82) go([], 2, 'd');
      else if (r < 0.74) { const s = sp('zone', 'trap', 'tele'); if (s && !(s.type === 'proj' && me.proj) && (!s.ground || d < 100)) go([], 2, null, { k: R() < 0.5 ? 'a' : 'b', sp: s }); else go([toward], 12); }
      else if (r < 0.84 && d < 110) go([], 2, null, { k: 'd', sp: sp('rush') });
      else if (r < 0.92) go([away], 14);
      else go([], 10);
    } else {
      if(d<44&&R()<[.14,.28,.45][lv]){
        this.route={owner:me.ch.id,keys:me.style.combos[R()<.5?0:1].keys};
        o[this.route.keys[0]]=true;
      }
      else if (r < 0.24) go([], 2, 'a');
      else if (r < 0.44) go(['down'], 3, 'c');
      else if (r < 0.58) go([], 2, 'b');
      else if (r < 0.68 && d < 40) go([], 2, null, { k: 'b', throw: true, reverse:R()<.38 });
      else if (r < 0.78) go(['down'], 3, 'd');
      else if (r < 0.8) go([], 2, null, { k: 'a', sp: sp('aa') });
      else if (r < 0.88) go([], 2, null, { k: 'b', sp: sp('close', 'grab', 'escape', 'tele') || sp('aa') });
      else if (r < 0.94) go([away], 16);
      else go([away, 'up'], 4);
    }
    return o;
  }
}
