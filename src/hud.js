import { MAX_RPM } from './car.js';

const $ = (id) => document.getElementById(id);

export function fmtTime(t) {
  if (!t) return '–';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

export class Hud {
  constructor(track) {
    this.track = track;
    this.g = $('gauge').getContext('2d');
    this.m = $('map').getContext('2d');
    this.el = { pos: $('p-pos'), tot: $('p-tot'), lap: $('p-lap'), cur: $('t-cur'), last: $('t-last'), best: $('t-best'), msg: $('msg') };
    this.msgT = 0;

    // Fond de la mini-carte, dessiné une seule fois
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < track.N; i++) {
      minX = Math.min(minX, track.px[i]); maxX = Math.max(maxX, track.px[i]);
      minZ = Math.min(minZ, track.pz[i]); maxZ = Math.max(maxZ, track.pz[i]);
    }
    const S = 380, pad = 26, sc = (S - 2 * pad) / Math.max(maxX - minX, maxZ - minZ);
    // Nord en haut, x vers la droite (z inversé pour respecter l'orientation vue de dessus)
    this.toMap = (x, z) => [S / 2 - (x - (minX + maxX) / 2) * sc, S / 2 - (z - (minZ + maxZ) / 2) * sc];
    const bg = (this.mapBg = document.createElement('canvas'));
    bg.width = bg.height = S;
    const b = bg.getContext('2d');
    b.lineJoin = b.lineCap = 'round';
    const path = () => {
      b.beginPath();
      for (let i = 0; i < track.N; i += 2) { const [x, y] = this.toMap(track.px[i], track.pz[i]); i ? b.lineTo(x, y) : b.moveTo(x, y); }
      b.closePath();
    };
    path(); b.strokeStyle = 'rgba(10,12,16,0.75)'; b.lineWidth = 15; b.stroke();
    path(); b.strokeStyle = '#f2f2f2'; b.lineWidth = 6; b.stroke();
    const [sx, sy] = this.toMap(track.px[0], track.pz[0]);
    b.fillStyle = '#e0262d'; b.fillRect(sx - 3, sy - 10, 6, 20);
  }

  message(text, seconds = 2, warn = false) {
    this.el.msg.textContent = text;
    this.el.msg.classList.toggle('warn', warn);
    this.msgT = seconds;
  }

  update(dt, player, cars, order, raceTime, totalLaps) {
    const e = this.el;
    if (this.msgT > 0 && (this.msgT -= dt) <= 0) e.msg.textContent = '';
    e.pos.textContent = order.indexOf(player) + 1;
    e.tot.textContent = '/' + cars.length;
    e.lap.textContent = `${Math.min(player.lapsDone + 1, totalLaps)}/${totalLaps}`;
    e.cur.textContent = fmtTime(Math.max(0.001, raceTime - player.lapStart));
    e.last.textContent = fmtTime(player.lastLap);
    e.best.textContent = fmtTime(player.bestLap);
    this.drawGauge(player);
    this.drawMap(player, cars);
  }

  drawGauge(car) {
    const g = this.g, C = 250, R = 205;
    g.clearRect(0, 0, 500, 500);
    g.beginPath(); g.arc(C, C, 236, 0, 7); g.fillStyle = 'rgba(12,14,18,0.74)'; g.fill();
    const a0 = Math.PI * 0.75, span = Math.PI * 1.5;
    const ang = (rpm) => a0 + (rpm / MAX_RPM) * span;
    g.lineWidth = 16; g.lineCap = 'butt';
    g.beginPath(); g.arc(C, C, R, a0, ang(6800)); g.strokeStyle = 'rgba(255,255,255,0.16)'; g.stroke();
    g.beginPath(); g.arc(C, C, R, ang(6800), ang(MAX_RPM)); g.strokeStyle = 'rgba(224,38,45,0.55)'; g.stroke();
    g.beginPath(); g.arc(C, C, R, a0, ang(Math.min(car.rpm, MAX_RPM)));
    g.strokeStyle = car.rpm > 6800 ? '#ff3b42' : '#ffffff'; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 22px system-ui';
    for (let k = 0; k <= 8; k++) {
      const a = ang(k * 1000), c = Math.cos(a), s = Math.sin(a);
      g.fillRect(C + c * (R - 22) - 1.5, C + s * (R - 22) - 1.5, 3, 3);
      g.globalAlpha = 0.75; g.fillText(k, C + c * (R - 44), C + s * (R - 44)); g.globalAlpha = 1;
    }
    g.font = 'italic 900 112px system-ui';
    g.fillText(Math.round(Math.abs(car.speed) * 3.6), C, C - 6);
    g.font = '600 20px system-ui'; g.globalAlpha = 0.6; g.fillText('km/h', C, C + 58); g.globalAlpha = 1;
    g.font = 'italic 900 58px system-ui'; g.fillStyle = car.rpm > 6800 ? '#ff3b42' : '#ffcf33';
    g.fillText(car.gear < 0 ? 'R' : car.speed < 0.3 && !car.throttleOut ? 'N' : car.gear, C, C + 128);
  }

  drawMap(player, cars) {
    const m = this.m;
    m.clearRect(0, 0, 380, 380);
    m.drawImage(this.mapBg, 0, 0);
    for (const c of [...cars].sort((a) => (a === player ? 1 : -1))) {
      const [x, y] = this.toMap(c.x, c.z);
      m.beginPath(); m.arc(x, y, c === player ? 10 : 7, 0, 7);
      m.fillStyle = '#' + c.color.toString(16).padStart(6, '0'); m.fill();
      m.lineWidth = 3; m.strokeStyle = c === player ? '#fff' : 'rgba(0,0,0,0.7)'; m.stroke();
    }
  }
}
