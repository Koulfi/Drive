import * as THREE from 'three';
import { buildTerrain, terrainHeight } from './terrain.js';
import { Track, HALF_W } from './track.js';
import { Car, CAR } from './car.js';
import { Driver } from './ai.js';
import { buildSky, buildScenery } from './scenery.js';
import { Effects } from './effects.js';
import { GameAudio } from './audio.js';
import { Input } from './input.js';
import { Hud, fmtTime } from './hud.js';

const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------- Rendu ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.62;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.4, 12000);
const resize = () => {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
};
addEventListener('resize', resize);
resize();

// ---------- Monde ----------
const track = new Track();
const { sun, sunDir } = buildSky(scene, renderer);
buildTerrain(scene);
track.build(scene);
buildScenery(scene, track);
const effects = new Effects(scene);
const audio = new GameAudio();
const input = new Input();
const hud = new Hud(track);
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');

// ---------- Voitures ----------
const RIVALS = [
  [0x1f4fd1, 'L. Moreau'], [0xf2c21a, 'A. Keller'], [0x18a05a, 'S. Ito'], [0xf4f4f4, 'M. Rossi'],
  [0xff7a1a, 'J. Novak'], [0x7a2fd0, 'E. Lindqvist'], [0x12b5c9, 'P. Almeida'],
];
const player = new Car(track, 0xd3141c, 'Vous', true);
let cars = [], drivers = new Map();
const opts = { laps: 3, rivals: 5, level: 1 };

function setupGrid() {
  for (const c of cars) scene.remove(c.group);
  drivers = new Map();
  const base = [0.8, 0.88, 0.95][opts.level];
  const rivals = RIVALS.slice(0, opts.rivals).map(([color, name], k) => {
    const car = cars.find((c) => c.name === name) || new Car(track, color, name);
    // Les plus rapides partent devant
    drivers.set(car, new Driver(base + 0.05 * (1 - k / Math.max(1, opts.rivals - 1)) , (k % 2 ? -1 : 1) * 1.2));
    return car;
  });
  cars = [...rivals, player];
  drivers.set(player, new Driver(0.9, 0)); // prend le volant après l'arrivée
  cars.forEach((car, k) => {
    car.resetRace(-Math.round((9 + k * 8.5) / track.ds), k % 2 ? -2.7 : 2.7, 0);
    scene.add(car.group);
  });
  effects.clear();
}

// ---------- État de la course ----------
let state = 'menu';       // menu | countdown | race | finished
let paused = false, raceTime = 0, countT = 0, goDelay = 0, camMode = 0, wrongT = 0;
let finishOrder = [];
const camYaw = { v: 0 };
const lights = $('lights');

function show(id) {
  for (const o of ['menu', 'pause', 'finish']) $(o).classList.toggle('show', o === id);
  document.body.classList.toggle('racing', state !== 'menu' && !id);
}

function startRace() {
  audio.start();
  setupGrid();
  state = 'countdown';
  paused = false; raceTime = 0; countT = 0; finishOrder = [];
  goDelay = 0.4 + Math.random() * 1.2;
  lights.style.display = 'flex'; lights.className = '';
  camYaw.v = player.yaw;
  show(null);
}

function toMenu() {
  state = 'menu'; paused = false;
  lights.style.display = 'none';
  show('menu');
}

function ranking() {
  return [...cars].sort((a, b) =>
    a.finished && b.finished ? a.finishTime - b.finishTime : a.finished ? -1 : b.finished ? 1 : b.prog - a.prog);
}

function showResults() {
  const order = ranking(), pos = order.indexOf(player) + 1;
  $('f-title').textContent = pos === 1 ? 'VICTOIRE !' : `ARRIVÉE — ${pos}${pos === 1 ? 'er' : 'e'}`;
  const best = Math.min(...cars.map((c) => c.bestLap || Infinity));
  $('f-table').innerHTML = '<tr><th>#</th><th>Pilote</th><th>Temps</th><th>Meilleur tour</th></tr>' + order.map((c, k) =>
    `<tr class="${c === player ? 'me' : ''}"><td>${k + 1}</td><td><i style="background:#${c.color.toString(16).padStart(6, '0')}"></i>${c.name}</td>` +
    `<td>${c.finished ? fmtTime(c.finishTime) : '…'}</td><td style="${c.bestLap === best ? 'color:#c58bff' : ''}">${fmtTime(c.bestLap)}</td></tr>`).join('');
  show('finish');
}

input.onAction = (a) => {
  if (a === 'start' && (state === 'menu' || state === 'finished')) startRace();
  else if (a === 'pause' && (state === 'race' || state === 'countdown')) { paused = !paused; show(paused ? 'pause' : null); }
  else if (a === 'camera') camMode = (camMode + 1) % 3;
  else if (a === 'mute') hud.message(audio.toggleMute() ? 'Son coupé' : 'Son activé', 1.2);
  else if (a === 'reset' && state === 'race' && !player.finished) resetToTrack(player);
};
$('b-start').onclick = $('b-again').onclick = startRace;
$('b-resume').onclick = () => { paused = false; show(null); };
$('b-quit').onclick = $('b-menu').onclick = toMenu;
for (const seg of document.querySelectorAll('.seg'))
  seg.onclick = (e) => {
    if (!e.target.dataset.v) return;
    for (const b of seg.children) b.classList.toggle('sel', b === e.target);
    opts[seg.dataset.opt] = +e.target.dataset.v;
    if (state === 'menu') setupGrid();
  };

function resetToTrack(car) {
  const laps = car.lapsDone, t = { s: car.lapStart, l: car.lastLap, b: car.bestLap }, prog = car.prog;
  car.place(Math.round(prog), 0, 0);
  car.prog = prog; car.lapsDone = laps; car.lapStart = t.s; car.lastLap = t.l; car.bestLap = t.b;
  car.loc.i = ((Math.round(prog) % track.N) + track.N) % track.N;
}

// ---------- Collisions entre voitures (deux cercles par voiture) ----------
const RAD = 1.02, OFFS = [1.15, -1.15];
function collide() {
  for (let a = 0; a < cars.length; a++)
    for (let b = a + 1; b < cars.length; b++) {
      const A = cars[a], B = cars[b];
      if ((A.x - B.x) ** 2 + (A.z - B.z) ** 2 > 30) continue;
      for (const oa of OFFS) for (const ob of OFFS) {
        const pax = Math.sin(A.yaw) * oa, paz = Math.cos(A.yaw) * oa;
        const pbx = Math.sin(B.yaw) * ob, pbz = Math.cos(B.yaw) * ob;
        const dx = A.x + pax - B.x - pbx, dz = A.z + paz - B.z - pbz;
        const d = Math.hypot(dx, dz);
        if (d >= 2 * RAD || d < 1e-4) continue;
        const nx = dx / d, nz = dz / d, pen = (2 * RAD - d) / 2;
        A.x += nx * pen; A.z += nz * pen; B.x -= nx * pen; B.z -= nz * pen;
        const vr = (A.vx - B.vx) * nx + (A.vz - B.vz) * nz;
        if (vr >= 0) continue;
        const j = -1.25 * vr / 2;
        A.vx += nx * j; A.vz += nz * j; B.vx -= nx * j; B.vz -= nz * j;
        const k = 0.3 * CAR.M / CAR.IZ;
        A.r += (paz * nx - pax * nz) * j * k;
        B.r -= (pbz * nx - pbx * nz) * j * k;
      }
    }
}

// ---------- Simulation ----------
function update(dt) {
  if (state === 'countdown') {
    countT += dt;
    const lit = Math.min(5, Math.floor(countT / 0.85));
    [...lights.children].forEach((l, k) => l.classList.toggle('on', k < lit));
    if (countT > 5 * 0.85 + goDelay) {
      state = 'race';
      lights.classList.add('go');
      setTimeout(() => { if (state !== 'countdown') lights.style.display = 'none'; }, 1300);
    }
  }
  const racing = state === 'race' || state === 'finished';
  if (racing) raceTime += dt;

  // Commandes
  player.auto = window.__drive.autopilot;
  for (const car of cars) {
    car.hold = !racing;
    if (!racing) { car.input.throttle = 0; car.input.brake = 1; car.input.steer = 0; car.input.handbrake = false; }
    else if (car === player && !player.finished && !window.__drive.autopilot) input.read(dt, car.input);
    else drivers.get(car).control(car, cars, dt);
  }
  if (state === 'countdown') { input.read(dt, player.input); player.input.brake = 1; player.input.steer = 0; player.input.handbrake = false; player.revving = player.input.throttle; player.input.throttle = 0; }

  // Intégration à pas fins
  const n = Math.ceil(dt / (1 / 240)), h = dt / n;
  for (let s = 0; s < n; s++) {
    for (const car of cars) car.step(h);
    collide();
  }
  if (state === 'countdown') { // régime moteur libre sur la grille
    player.rpm += ((1000 + player.revving * 5200) - player.rpm) * Math.min(1, dt * 6);
    player.throttleOut = player.revving;
  }

  for (const car of cars) {
    car.postUpdate(dt, raceTime);
    if (car.lapEvent) {
      car.lapEvent = false;
      if (car.lapsDone >= opts.laps) {
        car.finished = true; car.finishTime = raceTime; finishOrder.push(car);
        if (car === player) { state = 'finished'; setTimeout(showResults, 1800); hud.message('ARRIVÉE !', 3); }
      } else if (car === player) {
        hud.message(car.newBest && car.lapsDone > 1 ? `Meilleur tour  ${fmtTime(car.lastLap)}` : `Tour ${car.lapsDone + 1}/${opts.laps}  ·  ${fmtTime(car.lastLap)}`, 3);
        if (car.lapsDone === opts.laps - 1) setTimeout(() => hud.message('DERNIER TOUR', 2.5), 3100);
      }
      car.newBest = false;
    }
    // IA bloquée : replacée sur la piste
    if (racing && (car !== player || player.finished)) {
      car.stuckT = car.speed < 1.5 ? car.stuckT + dt : 0;
      if (car.stuckT > 3 || car.loc.d > 40) { resetToTrack(car); car.stuckT = 0; }
    }
  }

  if (state === 'race') {
    const i = player.loc.i;
    const dot = Math.sin(player.yaw) * track.tx[i] + Math.cos(player.yaw) * track.tz[i];
    wrongT = dot < -0.4 && player.vu > 4 ? wrongT + dt : 0;
    if (wrongT > 1) hud.message('CONTRESENS', 0.3, true);
    else if (player.offCourse) hud.message('Hors piste — R pour revenir', 0.3, true);
  }
  effects.update(dt, cars);
}

// ---------- Caméra ----------
const camPos = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.Vector3();
let menuAngle = 0;
function updateCamera(dt) {
  const c = player;
  if (state === 'menu') {
    menuAngle += dt * 0.12;
    const r = 8.5;
    camPos.set(c.x + Math.sin(menuAngle) * r, 0, c.z + Math.cos(menuAngle) * r);
    camPos.y = Math.max(c.y + 1.6, terrainHeight(camPos.x, camPos.z) + 0.8);
    camera.position.copy(camPos);
    camera.fov = 42;
    camera.lookAt(c.x, c.y + 0.75, c.z);
  } else if (camMode === 2) {
    c.group.updateMatrixWorld();
    camera.position.copy(tmp.set(0, 0.98, 1.1)).applyMatrix4(c.group.matrixWorld);
    look.set(0, 0.95, 20).applyMatrix4(c.group.matrixWorld);
    camera.up.set(0, 1, 0).applyQuaternion(c.group.quaternion);
    camera.fov = 72;
    camera.lookAt(look);
    camera.up.set(0, 1, 0);
  } else {
    // Poursuite : suit le cap de la voiture avec un léger retard
    let d = c.yaw - camYaw.v;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    camYaw.v += d * Math.min(1, dt * 5.5);
    const dist = camMode ? 10 : 6.4, hgt = camMode ? 3.6 : 2.15;
    const sx = Math.sin(camYaw.v), cz = Math.cos(camYaw.v);
    camPos.set(c.x - sx * dist, c.y + hgt, c.z - cz * dist);
    camPos.y = Math.max(camPos.y, terrainHeight(camPos.x, camPos.z) + 0.9);
    camera.position.copy(camPos);
    camera.fov = 58 + 17 * clamp(c.speed / 80, 0, 1);
    camera.lookAt(c.x + Math.sin(c.yaw) * 4, c.y + 1.0, c.z + Math.cos(c.yaw) * 4);
  }
  camera.updateProjectionMatrix();
  sun.target.position.set(c.x, c.y, c.z);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 200);
}

// ---------- Boucle ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!paused) update(dt);
  updateCamera(dt);
  if (state !== 'menu') hud.update(paused ? 0 : dt, player, cars, ranking(), raceTime, opts.laps);
  audio.update(player, state !== 'menu' && !paused);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

setupGrid();
show('menu');
$('loading').remove();
requestAnimationFrame(frame);

// Accès console / tests automatisés
window.__drive = {
  autopilot: false, track, player, opts, get cars() { return cars; }, get state() { return state; }, get raceTime() { return raceTime; },
  startRace, simulate(seconds, step = 1 / 60) { for (let t = 0; t < seconds; t += step) update(step); },
};
