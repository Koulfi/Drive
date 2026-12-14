import * as THREE from 'three';
import { terrainHeight } from './terrain.js';

// Points de contrôle du circuit (x, z) en mètres. Sens de parcours = ordre des points.
const CONTROL = [
  [-150, -212], [80, -220], [300, -200], [430, -120], [440, 30], [330, 110],
  [200, 60], [90, 120], [60, 260], [170, 360], [130, 470], [-20, 480],
  [-110, 380], [-150, 240], [-280, 200], [-420, 280], [-520, 180],
  [-480, 20], [-430, -120], [-330, -195],
];
const Z_SHIFT = -130;

export const ROAD_WIDTH = 13;
export const HALF_W = ROAD_WIDTH / 2;
export const ROAD_LIFT = 0.04;
const CELL = 64;

function asphaltTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#3b3c40';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) {
    const v = 35 + Math.random() * 60;
    g.fillStyle = `rgba(${v},${v},${v + 3},0.5)`;
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
  }
  // Trace de gomme sur la trajectoire
  const grad = g.createLinearGradient(120, 0, 392, 0);
  grad.addColorStop(0, 'rgba(15,15,17,0)');
  grad.addColorStop(0.5, 'rgba(15,15,17,0.38)');
  grad.addColorStop(1, 'rgba(15,15,17,0)');
  g.fillStyle = grad;
  g.fillRect(120, 0, 272, 512);
  // Lignes de bord
  g.fillStyle = '#e9e9e4';
  g.fillRect(12, 0, 8, 512);
  g.fillRect(492, 0, 8, 512);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

export class Track {
  constructor() {
    const curve = new THREE.CatmullRomCurve3(
      CONTROL.map(([x, z]) => new THREE.Vector3(x, 0, z + Z_SHIFT)), true, 'centripetal');
    curve.arcLengthDivisions = 6000;
    this.length = curve.getLength();
    const N = (this.N = Math.round(this.length / 2.5));
    this.ds = this.length / N;
    const pts = curve.getSpacedPoints(N);

    const px = (this.px = new Float32Array(N)), pz = (this.pz = new Float32Array(N));
    const tx = (this.tx = new Float32Array(N)), tz = (this.tz = new Float32Array(N));
    const lx = (this.lx = new Float32Array(N)), lz = (this.lz = new Float32Array(N));
    for (let i = 0; i < N; i++) { px[i] = pts[i].x; pz[i] = pts[i].z; }
    for (let i = 0; i < N; i++) {
      const a = (i + N - 1) % N, b = (i + 1) % N;
      const dx = px[b] - px[a], dz = pz[b] - pz[a], l = Math.hypot(dx, dz);
      tx[i] = dx / l; tz[i] = dz / l;
      lx[i] = tz[i]; lz[i] = -tx[i]; // normale gauche
    }
    // Courbure signée (positive = virage à gauche)
    const raw = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = (i + N - 1) % N, b = (i + 1) % N;
      let d = Math.atan2(tx[b], tz[b]) - Math.atan2(tx[a], tz[a]);
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      raw[i] = d / (2 * this.ds);
    }
    this.curv = this.blur(raw, 3);

    // Trajectoire de course approximative : à l'intérieur au point de corde
    const wide = this.blur(this.blur(raw, 22), 22);
    this.line = new Float32Array(N);
    for (let i = 0; i < N; i++) this.line[i] = Math.max(-3.6, Math.min(3.6, wide[i] * 650));

    // Profil de vitesse cible pour l'IA
    const v = (this.vTarget = new Float32Array(N));
    for (let i = 0; i < N; i++) v[i] = Math.min(88, Math.sqrt(11.5 / Math.max(1e-4, Math.abs(this.curv[i]))));
    for (let pass = 0; pass < 2; pass++)
      for (let i = N - 1; i >= 0; i--) {
        const n = (i + 1) % N;
        v[i] = Math.min(v[i], Math.sqrt(v[n] * v[n] + 2 * 8.5 * this.ds));
      }

    // Grille spatiale pour les recherches globales
    this.grid = new Map();
    for (let i = 0; i < N; i++) {
      const k = this.key(px[i], pz[i]);
      if (!this.grid.has(k)) this.grid.set(k, []);
      this.grid.get(k).push(i);
    }
  }

  blur(src, r) {
    const N = this.N, out = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += src[(i + k + N) % N];
      out[i] = s / (2 * r + 1);
    }
    return out;
  }

  key(x, z) { return Math.floor(x / CELL) * 4096 + Math.floor(z / CELL); }

  /** Distance approximative au centre de la piste (Infinity si > ~64 m). */
  nearDist(x, z) {
    let best = Infinity;
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const list = this.grid.get((cx + a) * 4096 + cz + b);
        if (!list) continue;
        for (const i of list) {
          const d = (x - this.px[i]) ** 2 + (z - this.pz[i]) ** 2;
          if (d < best) best = d;
        }
      }
    return Math.sqrt(best);
  }

  /** Localise un point : indice le plus proche, écart latéral (gauche +), avancement. */
  locate(x, z, hint, out) {
    const { N, px, pz } = this;
    let best = -1, bd = Infinity;
    if (hint >= 0)
      for (let k = -25; k <= 25; k++) {
        const i = (hint + k + N) % N;
        const d = (x - px[i]) ** 2 + (z - pz[i]) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
    if (bd > 45 * 45)
      for (let i = 0; i < N; i++) {
        const d = (x - px[i]) ** 2 + (z - pz[i]) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
    const dx = x - px[best], dz = z - pz[best];
    out.i = best;
    out.lat = dx * this.lx[best] + dz * this.lz[best];
    out.along = dx * this.tx[best] + dz * this.tz[best];
    out.d = Math.sqrt(bd);
    return out;
  }

  /** Position/orientation monde à un indice et un décalage latéral donnés. */
  pose(i, lat = 0, back = 0) {
    i = ((i % this.N) + this.N) % this.N;
    const x = this.px[i] + this.lx[i] * lat - this.tx[i] * back;
    const z = this.pz[i] + this.lz[i] * lat - this.tz[i] * back;
    return { x, z, y: terrainHeight(x, z), yaw: Math.atan2(this.tx[i], this.tz[i]) };
  }

  build(scene) {
    const { N, px, pz, lx, lz } = this;
    // --- Chaussée ---
    const ACROSS = 4;
    const pos = [], uv = [], idx = [];
    const reps = Math.round(this.length / 12);
    for (let r = 0; r <= N; r++) {
      const i = r % N;
      for (let j = 0; j <= ACROSS; j++) {
        const lat = (j / ACROSS - 0.5) * ROAD_WIDTH;
        const x = px[i] + lx[i] * lat, z = pz[i] + lz[i] * lat;
        pos.push(x, terrainHeight(x, z) + ROAD_LIFT, z);
        uv.push(1 - j / ACROSS, (r / N) * reps);
      }
    }
    for (let r = 0; r < N; r++)
      for (let j = 0; j < ACROSS; j++) {
        const a = r * (ACROSS + 1) + j, b = a + 1, c = a + ACROSS + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const road = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: asphaltTexture(), roughness: 0.86, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    }));
    road.receiveShadow = true;
    scene.add(road);

    // --- Vibreurs dans les virages ---
    const kp = [], kc = [];
    const KW = 1.3;
    const quad = (i, n, side, red) => {
      const e0 = side * HALF_W, e1 = side * (HALF_W + KW);
      const P = (k, e) => {
        const x = px[k] + lx[k] * e, z = pz[k] + lz[k] * e;
        return [x, terrainHeight(x, z) + ROAD_LIFT + (e === e0 ? 0.015 : 0.05), z];
      };
      const a = P(i, e0), b = P(i, e1), c = P(n, e0), d = P(n, e1);
      const tri = side > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c];
      for (const p of tri) { kp.push(...p); kc.push(...(red ? [0.75, 0.06, 0.05] : [0.92, 0.92, 0.9])); }
    };
    this.kerb = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (Math.abs(this.curv[i]) > 0.0045) this.kerb[i] = 1;
    for (let i = 0; i < N; i++)
      if (this.kerb[i]) { quad(i, (i + 1) % N, 1, i % 2 === 0); quad(i, (i + 1) % N, -1, i % 2 === 0); }
    const kgeo = new THREE.BufferGeometry();
    kgeo.setAttribute('position', new THREE.Float32BufferAttribute(kp, 3));
    kgeo.setAttribute('color', new THREE.Float32BufferAttribute(kc, 3));
    kgeo.computeVertexNormals();
    const kerbs = new THREE.Mesh(kgeo, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.7,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
    }));
    kerbs.receiveShadow = true;
    scene.add(kerbs);

    // --- Ligne de départ en damier ---
    const cc = document.createElement('canvas');
    cc.width = 256; cc.height = 32;
    const g = cc.getContext('2d');
    for (let a = 0; a < 16; a++) for (let b = 0; b < 2; b++) {
      g.fillStyle = (a + b) % 2 ? '#111' : '#f2f2f2';
      g.fillRect(a * 16, b * 16, 16, 16);
    }
    const ct = new THREE.CanvasTexture(cc);
    ct.colorSpace = THREE.SRGBColorSpace;
    const lp = [], luv = [], lidx = [];
    for (let r = 0; r < 2; r++)
      for (let j = 0; j <= 8; j++) {
        const lat = (j / 8 - 0.5) * (ROAD_WIDTH - 1), back = r ? -1.6 : 0;
        const p = this.pose(0, lat, back);
        lp.push(p.x, p.y + ROAD_LIFT + 0.01, p.z);
        luv.push(j / 8, r);
      }
    for (let j = 0; j < 8; j++) lidx.push(j, j + 9, j + 1, j + 1, j + 9, j + 10);
    const lgeo = new THREE.BufferGeometry();
    lgeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    lgeo.setAttribute('uv', new THREE.Float32BufferAttribute(luv, 2));
    lgeo.setIndex(lidx);
    lgeo.computeVertexNormals();
    const line = new THREE.Mesh(lgeo, new THREE.MeshStandardMaterial({
      map: ct, roughness: 0.8, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
    }));
    line.receiveShadow = true;
    scene.add(line);
  }
}
