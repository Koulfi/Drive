import * as THREE from 'three';

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Hauteur analytique du terrain : vallonné près du circuit, montagneux au loin. */
export function terrainHeight(x, z) {
  let h =
    5.0 * Math.sin(x * 0.006 + 0.8) * Math.cos(z * 0.0052 - 0.4) +
    2.2 * Math.sin(x * 0.017 + z * 0.011 + 2.0) +
    1.2 * Math.cos(x * 0.009 - z * 0.021);
  const r = Math.hypot(x, z);
  if (r > 650) {
    const t = smoothstep(650, 2600, r);
    const m = 0.5 + 0.5 * Math.sin(x * 0.0019 + 1.3) * Math.cos(z * 0.0023 + 0.7);
    const m2 = Math.abs(Math.sin(x * 0.0041 - z * 0.0033 + 0.5));
    h += t * (50 + 380 * m * (0.5 + 0.5 * m2) + 35 * Math.sin(x * 0.011) * Math.cos(z * 0.013));
  }
  return h;
}

function grassTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#d8d8d8';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const v = 150 + Math.random() * 105;
    g.fillStyle = `rgba(${v},${v},${v * 0.92},0.55)`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function colorize(geo, lowerInside) {
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const grassA = new THREE.Color(0x4f7a2c), grassB = new THREE.Color(0x7a8f3a);
  const rock = new THREE.Color(0x77706a), snow = new THREE.Color(0xeef2f6), forest = new THREE.Color(0x2f5a2a);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let y = terrainHeight(x, z);
    const sx = (terrainHeight(x + 2, z) - y) / 2, sz = (terrainHeight(x, z + 2) - y) / 2;
    const slope = Math.hypot(sx, sz);
    const n = 0.5 + 0.5 * Math.sin(x * 0.031 + Math.sin(z * 0.017) * 2) * Math.cos(z * 0.027 + Math.sin(x * 0.013) * 2);
    c.copy(grassA).lerp(grassB, n * 0.8);
    c.lerp(forest, smoothstep(40, 110, y) * 0.8);
    c.lerp(rock, Math.max(smoothstep(0.45, 0.8, slope), smoothstep(150, 230, y)));
    c.lerp(snow, smoothstep(270, 330, y + n * 30));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    if (lowerInside) y += lowerInside(x, z);
    pos.setY(i, y);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
}

export function buildTerrain(scene) {
  const tex = grassTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 1, metalness: 0 });

  // Maillage fin autour du circuit
  const SIZE = 2000, SEG = 400;
  const near = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  near.rotateX(-Math.PI / 2);
  const uv = near.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * SIZE / 7, uv.getY(i) * SIZE / 7);
  colorize(near);
  const nearMesh = new THREE.Mesh(near, mat);
  nearMesh.receiveShadow = true;
  scene.add(nearMesh);

  // Maillage grossier pour les montagnes lointaines
  const FSIZE = 9600, FSEG = 120; // cellules de 80 m, alignées sur le bord du maillage fin
  const far = new THREE.PlaneGeometry(FSIZE, FSIZE, FSEG, FSEG);
  far.rotateX(-Math.PI / 2);
  const fuv = far.attributes.uv;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * FSIZE / 40, fuv.getY(i) * FSIZE / 40);
  const half = SIZE / 2;
  colorize(far, (x, z) => {
    const m = Math.max(Math.abs(x), Math.abs(z));
    return m < half - 1 ? -40 : m < half + 1 ? -3 : 0;
  });
  scene.add(new THREE.Mesh(far, mat));
}
