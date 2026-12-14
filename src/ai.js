import { HALF_W } from './track.js';
import { CAR } from './car.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Pilote automatique : poursuite pure sur la trajectoire + profil de vitesse. */
export class Driver {
  constructor(skill, lane) {
    this.skill = skill;
    this.lane = lane;
    this.avoid = 0;
  }

  control(car, cars, dt) {
    const tr = car.track, N = tr.N, out = car.input;
    const v = car.speed, i = car.loc.i;
    const sin = Math.sin(car.yaw), cos = Math.cos(car.yaw);

    // Évitement / dépassement
    let want = 0, blockV = Infinity;
    for (const o of cars) {
      if (o === car) continue;
      const dx = o.x - car.x, dz = o.z - car.z;
      const du = dx * sin + dz * cos, dl = dx * cos - dz * sin;
      if (du > 0 && du < 12 + v * 0.35 && Math.abs(dl) < 2.6 && o.speed < v + 3) {
        want = dl >= 0 ? -1 : 1;
        if (du < 8 && Math.abs(dl) < 2.1) blockV = Math.min(blockV, o.speed);
      }
    }
    this.avoid += clamp(want * 3.0 - this.avoid, -2.5 * dt, 2.5 * dt);

    // Point visé
    const look = 7 + v * 0.42;
    const j = (i + Math.round(look / tr.ds)) % N;
    const lim = HALF_W - 1.4;
    const off = clamp(tr.line[j] + this.lane + this.avoid, -lim, lim);
    const tx = tr.px[j] + tr.lx[j] * off - car.x, tz = tr.pz[j] + tr.lz[j] * off - car.z;
    const tu = tx * sin + tz * cos, tl = tx * cos - tz * sin;
    const dist = Math.hypot(tu, tl);
    const delta = Math.atan2(2 * (CAR.A + CAR.B) * (tl / dist), dist);
    out.steer = clamp(delta / car.maxSteer(), -1, 1);

    // Vitesse cible
    const ahead = (i + 1 + Math.round((v * 0.12) / tr.ds)) % N;
    let vt = Math.min(tr.vTarget[ahead] * this.skill, blockV);
    if (car.finished) vt = Math.min(vt, 30);
    if (tu < 0) vt = 8; // à contresens : manœuvrer doucement
    out.handbrake = false;
    if (v < vt - 0.5) { out.throttle = car.slide > 0.4 ? 0.4 : 1; out.brake = 0; }
    else if (v > vt + 1.2) { out.throttle = 0; out.brake = clamp((v - vt) / 5, 0.15, 1); }
    else { out.throttle = 0.35; out.brake = 0; }
  }
}
