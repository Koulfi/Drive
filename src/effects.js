import * as THREE from 'three';
import { CAR } from './car.js';

/** Fumée de pneus (sprites recyclés) et traces de gomme (tampon circulaire de quads). */
export class Effects {
  constructor(scene) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    this.puffs = [];
    for (let i = 0; i < 70; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }));
      s.visible = false;
      scene.add(s);
      this.puffs.push({ s, life: 0, max: 1, vx: 0, vy: 0, vz: 0 });
    }
    this.next = 0; this.emitT = 0;

    this.MAX = 900; this.seg = 0;
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.MAX * 18);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.marks = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: 0x0c0c0d, side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12,
    }));
    this.marks.frustumCulled = false;
    scene.add(this.marks);
    this.last = new Map();
  }

  puff(x, y, z, dust) {
    const p = this.puffs[this.next = (this.next + 1) % this.puffs.length];
    p.s.position.set(x, y + 0.2, z);
    p.life = p.max = 0.7 + Math.random() * 0.6;
    p.vx = (Math.random() - 0.5) * 1.5; p.vz = (Math.random() - 0.5) * 1.5; p.vy = 0.8 + Math.random();
    p.s.material.color.set(dust ? 0x8a7a5a : 0xe6e6e6);
    p.base = dust ? 0.45 : 0.32;
    p.s.visible = true;
  }

  update(dt, cars) {
    this.emitT -= dt;
    const emit = this.emitT <= 0;
    if (emit) this.emitT = 0.035;
    for (const car of cars) {
      const dusty = !car.onRoad && car.speed > 8;
      const sliding = car.slide > 0.3 && car.onRoad;
      const sin = Math.sin(car.yaw), cos = Math.cos(car.yaw);
      for (const side of [-1, 1]) {
        const x = car.x - sin * CAR.B + cos * side * CAR.TRACK_W / 2;
        const z = car.z - cos * CAR.B - sin * side * CAR.TRACK_W / 2;
        const key = car.name + side;
        const prev = this.last.get(key);
        if (emit && (dusty || (sliding && car.slide > 0.5)) && Math.random() < 0.6) this.puff(x, car.y, z, dusty);
        if (sliding) {
          const y = car.y + 0.02;
          if (prev && (prev.x - x) ** 2 + (prev.z - z) ** 2 > 0.25) {
            this.addMark(prev, { x, y, z }, cos, -sin);
            this.last.set(key, { x, y, z });
          } else if (!prev) this.last.set(key, { x, y, z });
        } else if (prev) this.last.delete(key);
      }
    }
    for (const p of this.puffs) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.s.visible = false; continue; }
      const k = 1 - p.life / p.max;
      p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
      p.s.scale.setScalar(1.2 + k * 4.5);
      p.s.material.opacity = p.base * (1 - k) ** 1.5;
    }
  }

  addMark(a, b, lx, lz) {
    const w = 0.13, o = (this.seg++ % this.MAX) * 18, P = this.pos;
    const v = [
      a.x - lx * w, a.y, a.z - lz * w, a.x + lx * w, a.y, a.z + lz * w, b.x - lx * w, b.y, b.z - lz * w,
      a.x + lx * w, a.y, a.z + lz * w, b.x + lx * w, b.y, b.z + lz * w, b.x - lx * w, b.y, b.z - lz * w,
    ];
    for (let i = 0; i < 18; i++) P[o + i] = v[i];
    this.marks.geometry.attributes.position.needsUpdate = true;
  }

  clear() {
    this.pos.fill(0);
    this.marks.geometry.attributes.position.needsUpdate = true;
    this.last.clear();
    for (const p of this.puffs) { p.life = 0; p.s.visible = false; }
  }
}
