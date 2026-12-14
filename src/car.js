import * as THREE from 'three';
import { terrainHeight } from './terrain.js';
import { HALF_W, ROAD_LIFT } from './track.js';

// ---------- Paramètres physiques (coupé sportif propulsion, ~350 ch) ----------
const M = 1300, IZ = 2100, G = 9.81;
const A = 1.25, B = 1.35, L = A + B;      // distances CG -> essieux
const CGH = 0.44, R_WHEEL = 0.33, TRACK_W = 1.6;
const GEARS = [3.2, 2.1, 1.5, 1.15, 0.92, 0.76], REVERSE = 3.0, FINAL = 3.7;
const IDLE = 1000, REDLINE = 7600, SHIFT_UP = 7100;
const CDA = 0.68, CLA = 1.25;
const TIRE_B = 16, TIRE_C = 1.35;
const MU_F = 1.13, MU_R = 1.28, MU_GRASS = 0.55;
const BRAKE_MAX = M * G * 1.3;
export const MAX_RPM = 8000;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function engineTorque(rpm) {
  const x = (rpm - 5200) / 5200;
  return Math.max(0, 430 * (1 - x * x * 0.85));
}

// ---------- Modèle 3D procédural ----------
const tireMat = new THREE.MeshStandardMaterial({ color: 0x111112, roughness: 0.92 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 0.95, roughness: 0.25 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.8 });
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x06090c, metalness: 0.9, roughness: 0.06, clearcoat: 1 });
const lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d0, emissiveIntensity: 1.6 });
let wheelGeo = null;

function makeWheel() {
  if (!wheelGeo) {
    const tire = new THREE.CylinderGeometry(R_WHEEL, R_WHEEL, 0.27, 28);
    tire.rotateZ(Math.PI / 2);
    const rim = new THREE.CylinderGeometry(0.225, 0.225, 0.275, 20);
    rim.rotateZ(Math.PI / 2);
    const spoke = new THREE.BoxGeometry(0.285, 0.42, 0.055);
    wheelGeo = { tire, rim, spoke, hub: new THREE.BoxGeometry(0.28, 0.2, 0.2) };
  }
  const spin = new THREE.Group();
  spin.add(new THREE.Mesh(wheelGeo.tire, tireMat));
  spin.add(new THREE.Mesh(wheelGeo.rim, darkMat));
  for (let k = 0; k < 5; k++) {
    const s = new THREE.Mesh(wheelGeo.spoke, rimMat);
    s.rotation.x = (k / 5) * Math.PI;
    spin.add(s);
  }
  spin.children[0].castShadow = true;
  const steer = new THREE.Group();
  steer.add(spin);
  return { steer, spin };
}

function extrude(shape, width, bevel) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: width - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.7,
    bevelSegments: 4, curveSegments: 14,
  });
  g.translate(0, 0, -(width - 2 * bevel) / 2);
  g.rotateY(-Math.PI / 2);
  return g;
}

function buildModel(color) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const paint = new THREE.MeshPhysicalMaterial({
    color, metalness: 0.25, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.08,
  });

  // Caisse : profil latéral extrudé, avec passages de roues
  const s = new THREE.Shape();
  s.moveTo(-2.06, 0.3);
  s.lineTo(-1.84, 0.25); s.lineTo(-1.84, 0.36);
  s.absarc(-B, 0.36, 0.49, Math.PI, 0, true);
  s.lineTo(-0.86, 0.25); s.lineTo(0.76, 0.25); s.lineTo(0.76, 0.36);
  s.absarc(A, 0.36, 0.49, Math.PI, 0, true);
  s.lineTo(1.74, 0.25); s.lineTo(2.05, 0.27);
  s.quadraticCurveTo(2.24, 0.3, 2.2, 0.46);
  s.quadraticCurveTo(2.14, 0.6, 1.7, 0.69);
  s.quadraticCurveTo(1.2, 0.77, 0.8, 0.81);
  s.lineTo(-1.45, 0.87);
  s.quadraticCurveTo(-1.9, 0.89, -2.16, 0.82);
  s.quadraticCurveTo(-2.2, 0.6, -2.06, 0.3);
  const body = new THREE.Mesh(extrude(s, 1.9, 0.11), paint);
  body.castShadow = true;
  group.add(body);

  // Habitacle vitré + toit
  const c = new THREE.Shape();
  c.moveTo(0.95, 0.78);
  c.quadraticCurveTo(0.45, 1.16, 0.1, 1.2);
  c.lineTo(-0.65, 1.19);
  c.quadraticCurveTo(-1.1, 1.1, -1.6, 0.84);
  c.lineTo(0.95, 0.78);
  const cabin = new THREE.Mesh(extrude(c, 1.5, 0.09), glassMat);
  cabin.castShadow = true;
  group.add(cabin);
  const r = new THREE.Shape();
  r.moveTo(0.22, 1.17);
  r.quadraticCurveTo(0.15, 1.215, 0.05, 1.22);
  r.lineTo(-0.62, 1.21);
  r.quadraticCurveTo(-0.85, 1.19, -0.95, 1.14);
  r.lineTo(0.22, 1.17);
  group.add(new THREE.Mesh(extrude(r, 1.36, 0.04), paint));

  const box = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  box(1.3, 0.56, 4.0, 0, 0.46, 0, darkMat);            // soubassement
  box(1.84, 0.03, 0.34, 0, 0.17, 2.02, darkMat);       // lame avant
  box(1.6, 0.16, 0.1, 0, 0.36, -2.2, darkMat);         // diffuseur
  box(1.1, 0.12, 0.06, 0, 0.4, 2.27, darkMat);         // calandre
  for (const sx of [-1, 1]) {
    const hl = box(0.42, 0.09, 0.1, sx * 0.62, 0.62, 2.2, lampMat);
    hl.rotation.x = -0.9;
    box(0.06, 0.2, 0.05, sx * 0.55, 0.98, -1.92, darkMat);   // supports d'aileron
    box(0.16, 0.09, 0.07, sx * 1.0, 0.9, 0.62, paint);       // rétroviseurs
    box(0.1, 0.1, 0.12, sx * 0.4, 0.36, -2.24, rimMat);       // échappements
  }
  box(1.72, 0.035, 0.34, 0, 1.09, -1.95, paint);       // aileron
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1010, emissiveIntensity: 0.5 });
  for (const sx of [-1, 1]) box(0.6, 0.085, 0.06, sx * 0.52, 0.7, -2.275, brakeMat);

  const wheels = [];
  for (const [x, z] of [[TRACK_W / 2, A], [-TRACK_W / 2, A], [TRACK_W / 2, -B], [-TRACK_W / 2, -B]]) {
    const w = makeWheel();
    w.steer.position.set(x, R_WHEEL, z);
    group.add(w.steer);
    wheels.push(w);
  }
  return { group, wheels, brakeMat };
}

// ---------- Voiture ----------
export class Car {
  constructor(track, color, name, isPlayer = false) {
    this.track = track;
    this.name = name;
    this.color = color;
    this.isPlayer = isPlayer;
    const m = buildModel(color);
    this.group = m.group; this.wheels = m.wheels; this.brakeMat = m.brakeMat;
    this.input = { throttle: 0, brake: 0, steer: 0, handbrake: false };
    this.loc = { i: 0, lat: 0, along: 0, d: 0 };
    this.tcBias = isPlayer ? 0.9 : 1.0;
    this.escGain = isPlayer ? 1.12 : 1.02;
    this.place(0, 0, 0);
  }

  /** Place la voiture à l'arrêt sur la piste. */
  place(index, lat, back) {
    const p = this.track.pose(index, lat, back);
    this.x = p.x; this.z = p.z; this.yaw = p.yaw;
    this.vx = this.vz = this.r = 0;
    this.steer = 0; this.gear = 1; this.rpm = IDLE; this.shiftT = 0; this.shiftCool = 0;
    this.axS = this.ayS = 0; this.slopeU = this.slopeV = 0;
    this.speed = 0; this.vu = 0; this.slide = 0; this.onRoad = true;
    this.wheelRot = 0; this.pitch = this.roll = 0;
    this.track.locate(this.x, this.z, -1, this.loc);
    this.syncVisual(0);
  }

  resetRace(gridIndex, lat, back) {
    this.place(gridIndex, lat, back);
    const N = this.track.N;
    let i = this.loc.i; if (i > N / 2) i -= N;
    this.prog = i;            // avancement validé, en échantillons (négatif avant la ligne)
    this.lapsDone = 0; this.lapStart = 0; this.lastLap = 0; this.bestLap = 0;
    this.finished = false; this.finishTime = 0; this.stuckT = 0; this.offCourse = false;
  }

  maxSteer() { return 0.58 / (1 + (this.vu * this.vu) / 900); }

  step(dt) {
    const inp = this.input;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const fx = sin, fz = cos, lx = cos, lz = -sin;
    const vu = this.vx * fx + this.vz * fz, vv = this.vx * lx + this.vz * lz;
    const speed = Math.hypot(vu, vv);

    // Direction
    const target = clamp(inp.steer, -1, 1) * this.maxSteer();
    this.steer += clamp(target - this.steer, -3.2 * dt, 3.2 * dt);
    const cd = Math.cos(this.steer), sd = Math.sin(this.steer);

    // Boîte automatique + marche arrière
    let thr = inp.throttle, brk = inp.brake;
    const manual = this.isPlayer && !this.finished && !this.auto && !this.hold;
    if (this.hold) { thr = 0; brk = 1; this.gear = 1; } // immobilisée sur la grille
    if (this.gear === -1) {
      if (!manual || (thr > 0.1 && vu > -1)) this.gear = 1; else [thr, brk] = [brk, thr];
    } else if (manual && brk > 0.1 && thr < 0.1 && vu < 0.6) {
      this.gear = -1; [thr, brk] = [brk, thr];
    }
    const ratio = this.gear > 0 ? GEARS[this.gear - 1] * FINAL : -REVERSE * FINAL;
    const wheelRpm = Math.abs((vu / R_WHEEL) * ratio) * 9.5493;
    const launch = IDLE + thr * 2200;                 // patinage d'embrayage au départ
    const rpmT = Math.max(wheelRpm, launch);
    this.rpm += (rpmT - this.rpm) * Math.min(1, dt * 14);
    this.shiftT -= dt; this.shiftCool -= dt;
    if (this.gear > 0 && this.shiftCool <= 0) {
      if (wheelRpm > SHIFT_UP && this.gear < GEARS.length && thr > 0.05) {
        this.gear++; this.shiftT = 0.16; this.shiftCool = 0.45;
      } else if (this.gear > 1 && (wheelRpm * GEARS[this.gear - 2]) / GEARS[this.gear - 1] < 5700) {
        this.gear--; this.shiftT = 0.1; this.shiftCool = 0.3;
      }
    }
    let tq = this.rpm >= REDLINE || this.shiftT > 0 ? 0 : engineTorque(this.rpm) * thr;
    if (thr < 0.02) tq -= 55 * (this.rpm / 7000);     // frein moteur
    let fDrive = (tq * ratio * 0.9) / R_WHEEL;
    if (thr < 0.02 && Math.abs(vu) < 1) fDrive = 0;

    // Charges verticales : transfert de masse + appui aérodynamique
    const q = 0.5 * 1.2 * vu * vu;
    const transfer = (0.5 * M * this.axS * CGH) / L; // atténué : sensibilité des pneus à la charge
    const fzf = Math.max(600, (M * G * B) / L - transfer + q * CLA * 0.45);
    const fzr = Math.max(600, (M * G * A) / L + transfer + q * CLA * 0.55);

    // Adhérence selon la surface
    const off = clamp((Math.abs(this.loc.lat) - HALF_W - 0.8) / 1.5, 0, 1);
    const muF = MU_F + (MU_GRASS - MU_F) * off, muR = MU_R + (MU_GRASS - MU_R) * off;

    // Pneus (Pacejka simplifié)
    const vfy = vv + A * this.r;
    const wx = vu * cd + vfy * sd, wy = -vu * sd + vfy * cd;
    const af = -Math.atan2(wy, Math.abs(wx) + 1);
    const ar = -Math.atan2(vv - B * this.r, Math.abs(vu) + 1);
    const limF = muF * fzf, limR = muR * fzr;
    let fyf = limF * Math.sin(TIRE_C * Math.atan(TIRE_B * af));
    let fyr = limR * Math.sin(TIRE_C * Math.atan(TIRE_B * ar));

    // Freinage réparti selon la charge (EBD) ; cercle d'adhérence avec priorité au latéral (ABS / antipatinage)
    const sgnF = clamp(wx / 0.5, -1, 1), sgnR = clamp(vu / 0.5, -1, 1);
    const brakeF = brk * BRAKE_MAX, share = fzf / (fzf + fzr);
    const room = (lim, fy, bias, floor) => Math.sqrt(Math.max(floor * lim * lim, lim * lim - bias * fy * fy));
    const capF = room(limF, fyf, 0.85, 0.2);
    let fxf = clamp(-sgnF * brakeF * share, -capF, capF);
    let fxr;
    if (inp.handbrake) {
      fxr = -sgnR * limR * 0.9;
      fyr *= 0.45;
    } else {
      const cap = brk > 0.05 ? room(limR, fyr, 0.95, 0.1) : room(limR, fyr, this.tcBias, 0.04);
      fxr = clamp(fDrive - sgnR * brakeF * (1 - share), -cap, cap);
    }
    const roomR = Math.sqrt(Math.max(0, limR * limR - fxr * fxr));
    fyr = Math.sign(fyr) * Math.min(Math.abs(fyr), roomR);
    // Contrôle de stabilité : l'avant ne peut pas faire pivoter la voiture plus que l'arrière ne peut retenir
    let roomF = Math.sqrt(Math.max(0, limF * limF - fxf * fxf));
    if (!inp.handbrake) roomF = Math.min(roomF, (B / A) * Math.max(roomR, 0.6 * limR) * this.escGain);
    fyf = Math.sign(fyf) * Math.min(Math.abs(fyf), roomF);

    // Bilan des forces dans le repère voiture
    const drag = 0.5 * 1.2 * CDA * speed;
    const crr = (0.014 + 0.11 * off) * M * G * clamp(vu / 0.5, -1, 1);
    const fu = fxf * cd - fyf * sd + fxr - drag * vu - crr - this.slopeU;
    const fv = fxf * sd + fyf * cd + fyr - drag * vv - this.slopeV;
    const mz = A * (fxf * sd + fyf * cd) - B * fyr;
    const ax = fu / M, ay = fv / M;

    this.vx += (ax * fx + ay * lx) * dt;
    this.vz += (ax * fz + ay * lz) * dt;
    this.r += (mz / IZ) * dt;

    // Arrêt franc (évite l'oscillation du frein autour de zéro)
    const nvu = this.vx * fx + this.vz * fz;
    if (Math.abs(fDrive) < 1 && nvu * vu < 0) { this.vx -= nvu * fx; this.vz -= nvu * fz; }
    if (thr < 0.02 && Math.hypot(this.vx, this.vz) < 0.3) { this.vx = this.vz = 0; this.r *= 0.8; }

    this.yaw += this.r * dt;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.axS += (ax - this.axS) * Math.min(1, dt * 8);
    this.ayS += (ay - this.ayS) * Math.min(1, dt * 8);
    this.vu = nvu;
    this.speed = Math.hypot(this.vx, this.vz);
    this.braking = brk > 0.05 || inp.handbrake;
    this.throttleOut = thr;

    // Indicateur de glisse (fumée, crissement)
    const slip = Math.max(Math.abs(ar), Math.abs(af) * 0.8) - 0.11;
    let sl = clamp(slip / 0.18, 0, 1) * clamp(speed / 12, 0, 1);
    if (inp.handbrake && speed > 4) sl = Math.max(sl, 0.8);
    if (brk > 0.9 && speed > 25) sl = Math.max(sl, 0.25);
    this.slide += (sl - this.slide) * Math.min(1, dt * 10);
  }

  /** Après l'intégration : localisation sur la piste, avancement, pose 3D. */
  postUpdate(dt, raceTime) {
    const tr = this.track, N = tr.N;
    tr.locate(this.x, this.z, this.loc.i, this.loc);
    this.onRoad = Math.abs(this.loc.lat) < HALF_W + 1.4;

    if (this.prog !== undefined) {
      const pi = ((Math.round(this.prog) % N) + N) % N;
      let d = this.loc.i - pi;
      if (d > N / 2) d -= N; else if (d < -N / 2) d += N;
      this.offCourse = Math.abs(d) > 40 || this.loc.d > 60;
      if (Math.abs(d) <= 40) this.prog += d;
      const laps = Math.floor(this.prog / N);
      if (laps > this.lapsDone && !this.finished) {
        this.lapsDone = laps;
        this.lastLap = raceTime - this.lapStart;
        this.lapStart = raceTime;
        if (!this.bestLap || this.lastLap < this.bestLap) { this.bestLap = this.lastLap; this.newBest = true; }
        this.lapEvent = true;
      }
    }
    this.syncVisual(dt);
  }

  groundAt(x, z) {
    return terrainHeight(x, z) + (this.onRoad ? ROAD_LIFT : 0);
  }

  syncVisual(dt) {
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const fx = sin, fz = cos, lx = cos, lz = -sin, hw = TRACK_W / 2;
    const hFL = this.groundAt(this.x + fx * A + lx * hw, this.z + fz * A + lz * hw);
    const hFR = this.groundAt(this.x + fx * A - lx * hw, this.z + fz * A - lz * hw);
    const hRL = this.groundAt(this.x - fx * B + lx * hw, this.z - fz * B + lz * hw);
    const hRR = this.groundAt(this.x - fx * B - lx * hw, this.z - fz * B - lz * hw);
    const dF = (hFL + hFR) / 2 - (hRL + hRR) / 2, dL = (hFL + hRL) / 2 - (hFR + hRR) / 2;
    this.slopeU = (M * G * dF) / L;
    this.slopeV = (M * G * dL) / TRACK_W;
    const k = dt ? Math.min(1, dt * 7) : 1;
    // Assiette : pente du sol + mouvements de caisse (plongée, roulis)
    this.pitch += (-Math.atan(dF / L) - this.axS * 0.0035 - this.pitch) * k;
    this.roll += (Math.atan(dL / TRACK_W) + this.ayS * 0.0045 - this.roll) * k;
    this.y = (hFL + hFR) * (B / L) / 2 + (hRL + hRR) * (A / L) / 2;
    const bump = this.onRoad ? 0 : Math.sin(this.x * 1.7) * Math.cos(this.z * 1.3) * 0.03 * Math.min(1, this.speed / 10);
    this.group.position.set(this.x, this.y + bump, this.z);
    this.group.rotation.set(this.pitch, this.yaw, this.roll);
    this.wheelRot += (this.vu / R_WHEEL) * dt;
    for (let i = 0; i < 4; i++) {
      const locked = this.input.handbrake && i >= 2;
      if (!locked) this.wheels[i].spin.rotation.x = this.wheelRot;
      if (i < 2) this.wheels[i].steer.rotation.y = this.steer;
    }
    this.brakeMat.emissiveIntensity = this.braking ? 4 : 0.5;
  }
}

export const CAR = { A, B, TRACK_W, R_WHEEL, M, IZ };
