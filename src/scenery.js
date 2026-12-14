import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { terrainHeight } from './terrain.js';
import { HALF_W } from './track.js';

// Générateur pseudo-aléatoire déterministe (le décor est identique à chaque partie)
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildSky(scene, renderer) {
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(58), THREE.MathUtils.degToRad(215));
  const sky = new Sky();
  sky.scale.setScalar(20000);
  const u = sky.material.uniforms;
  u.turbidity.value = 3.2; u.rayleigh.value = 1.1; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.82;
  u.sunPosition.value.copy(sunDir);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(sky);
  scene.environment = pmrem.fromScene(envScene, 0, 1, 30000).texture;
  scene.environmentIntensity = 0.32;
  scene.add(sky);
  scene.fog = new THREE.Fog(0xb7cbdd, 300, 5200);

  scene.add(new THREE.HemisphereLight(0xcfe2ff, 0x4a5a35, 0.55));
  const sun = new THREE.DirectionalLight(0xfff1dc, 3.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const c = sun.shadow.camera;
  c.left = c.bottom = -55; c.right = c.top = 55; c.near = 10; c.far = 420;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);
  return { sun, sunDir };
}

function label(text, w, h, bg, fg) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.font = `italic 900 ${h * 0.62}px system-ui, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + h * 0.03);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function crowdTexture(rand) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#3a3d45'; g.fillRect(0, 0, 256, 64);
  const cols = ['#d94b3d', '#e8e2d0', '#3d6fd9', '#e0b43a', '#2d2d33', '#4fa36b', '#c9c9cf'];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 64; x++) {
    if (rand() < 0.2) continue;
    g.fillStyle = cols[(rand() * cols.length) | 0];
    g.fillRect(x * 4 + 0.5, y * 8 + 1, 3, 5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildScenery(scene, track) {
  const rand = rng(1234);
  const place = (obj, i, lat, lift = 0, turn = 0) => {
    const p = track.pose(i, lat);
    obj.position.set(p.x, p.y + lift, p.z);
    obj.rotation.y = p.yaw + turn;
    scene.add(obj);
    return obj;
  };
  const steel = new THREE.MeshStandardMaterial({ color: 0x8d9299, metalness: 0.8, roughness: 0.4 });
  const concrete = new THREE.MeshStandardMaterial({ color: 0x9a9a96, roughness: 0.95 });

  // --- Portique de départ ---
  const gantry = new THREE.Group();
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7.5, 0.5), steel);
    post.position.set(sx * (HALF_W + 2.2), 3.75, 0);
    post.castShadow = true;
    gantry.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(HALF_W * 2 + 5, 1.5, 0.6),
    [steel, steel, steel, steel,
      new THREE.MeshStandardMaterial({ map: label('DRIVE  ·  VAL D’AZUR', 1024, 96, '#101318', '#f4f4f4'), roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ map: label('DÉPART / ARRIVÉE', 1024, 96, '#b3161b', '#ffffff'), roughness: 0.6 })]);
  beam.position.y = 7;
  beam.castShadow = true;
  gantry.add(beam);
  place(gantry, 0, 0);

  // --- Tribunes le long de la ligne droite ---
  const crowd = new THREE.MeshStandardMaterial({ map: crowdTexture(rand), roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xe8e8ea, roughness: 0.5, side: THREE.DoubleSide });
  const stand = () => {
    const g = new THREE.Group();
    for (let s = 0; s < 6; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(44, 1.1, 1.8), [concrete, concrete, concrete, concrete, crowd, crowd]);
      step.position.set(0, 0.55 + s * 1.1, -s * 1.8);
      step.castShadow = step.receiveShadow = true;
      g.add(step);
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(44, 10.5, 0.4), concrete);
    back.position.set(0, 5.25, -10.4); back.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(44, 0.25, 12), roofMat);
    roof.position.set(0, 10.6, -5); roof.rotation.x = 0.08; roof.castShadow = true;
    g.add(back, roof);
    return g;
  };
  const stepI = Math.round(50 / track.ds);
  for (const k of [-1, 0, 1, 2]) place(stand(), k * stepI + 6, HALF_W + 16, 0, -Math.PI / 2);

  // --- Panneaux publicitaires ---
  const brands = [['VELOCE', '#0c3f8f', '#fff'], ['AZUR OIL', '#f0c020', '#111'], ['NORDWIND', '#b3161b', '#fff'],
    ['KOBALT', '#111', '#49c5ff'], ['PNEUS RIVA', '#f4f4f4', '#b3161b'], ['SOLARIS', '#0f6b4a', '#fff']];
  const boardGeo = new THREE.BoxGeometry(12, 1.3, 0.2);
  const boardMats = brands.map(([t, bg, fg]) => new THREE.MeshStandardMaterial({ map: label(t, 512, 56, bg, fg), roughness: 0.7 }));
  let b = 0;
  for (let i = 30; i < track.N - 30; i += Math.round(15 / track.ds)) {
    const straight = Math.abs(track.curv[i]) < 0.0015;
    const side = track.curv[i] > 0 ? -1 : 1; // extérieur du virage
    if (!straight && !track.kerb[i]) continue;
    if (straight && (i % 7 > 2)) continue;
    const m = boardMats[b++ % boardMats.length];
    const mesh = new THREE.Mesh(boardGeo, [concrete, concrete, concrete, concrete, m, m]);
    mesh.castShadow = true;
    place(mesh, i, straight ? -(HALF_W + 7) : side * (HALF_W + 11), 0.75, Math.PI / 2);
  }

  // --- Arbres (instanciés) ---
  const standC = track.pose(6 + Math.round(stepI / 2), HALF_W + 20);
  const COUNT = 2600;
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 1, 6);
  trunkGeo.translate(0, 0.5, 0);
  const pineGeo = new THREE.ConeGeometry(1, 1, 8);
  pineGeo.translate(0, 0.5, 0);
  const leafGeo = new THREE.IcosahedronGeometry(1, 1);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 1 }), COUNT);
  const pines = new THREE.InstancedMesh(pineGeo, new THREE.MeshStandardMaterial({ roughness: 0.95 }), COUNT * 2);
  const leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), COUNT);
  const d = new THREE.Object3D(), col = new THREE.Color();
  let n = 0, np = 0, nl = 0, guard = 0;
  while (n < COUNT && guard++ < 60000) {
    // Bosquets : densité modulée par un bruit basse fréquence
    const x = (rand() - 0.5) * 1900, z = (rand() - 0.5) * 1900;
    const dens = 0.5 + 0.5 * Math.sin(x * 0.011 + 1.7) * Math.cos(z * 0.013 - 0.6);
    const dist = track.nearDist(x, z);
    if (dist < HALF_W + 13) continue;
    if (dist < 48 && Math.hypot(x - standC.x, z - standC.z) < 135) continue; // pas d'arbres dans les tribunes
    if (rand() > (dist < 60 ? 0.3 : 0.12) + dens * 0.75) continue;
    const y = terrainHeight(x, z);
    if (y > 210) continue;
    const h = 7 + rand() * 9, pine = rand() < 0.55 + (y > 30 ? 0.4 : 0);
    d.position.set(x, y - 0.2, z); d.rotation.set(0, rand() * 6.28, 0);
    d.scale.set(1 + rand(), pine ? h * 0.35 : h * 0.5, 1 + rand()); d.updateMatrix();
    trunks.setMatrixAt(n++, d.matrix);
    if (pine) {
      for (let k = 0; k < 2; k++) {
        d.position.set(x, y + h * (0.22 + k * 0.3), z);
        const w = h * (0.26 - k * 0.07);
        d.scale.set(w, h * (0.55 - k * 0.1), w); d.updateMatrix();
        pines.setMatrixAt(np, d.matrix);
        pines.setColorAt(np++, col.setHSL(0.33 + rand() * 0.05, 0.42, 0.16 + rand() * 0.07));
      }
    } else {
      d.position.set(x, y + h * 0.66, z);
      const w = h * (0.3 + rand() * 0.1);
      d.scale.set(w, h * 0.38, w); d.updateMatrix();
      leaves.setMatrixAt(nl, d.matrix);
      leaves.setColorAt(nl++, col.setHSL(0.24 + rand() * 0.09, 0.5, 0.2 + rand() * 0.1));
    }
  }
  trunks.count = n; pines.count = np; leaves.count = nl;
  for (const m of [trunks, pines, leaves]) { m.castShadow = true; m.frustumCulled = false; scene.add(m); }
}
