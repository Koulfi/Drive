import { NEW_FIGHTERS } from './content.js';
import { stageArt } from './art.js';
// Décors en pixel art générés par le code, avec plans en parallaxe et détails animés.
import { VIEW_W, VIEW_H, STAGE_W, FLOOR } from './game.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
function layer(w, h = VIEW_H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const hex = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

/** Dégradé vertical par bandes tramées (trame de Bayer), comme sur les consoles de l'époque. */
function dither(g, w, y0, y1, cols) {
  const img = g.createImageData(w, y1 - y0), d = img.data, n = cols.length - 1, rgb = cols.map(hex);
  for (let y = 0; y < y1 - y0; y++)
    for (let x = 0; x < w; x++) {
      const v = (y / (y1 - y0)) * n, i = Math.min(n - 1, Math.floor(v));
      const c = rgb[(v - i) * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? i + 1 : i], o = (y * w + x) * 4;
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
  g.putImageData(img, 0, y0);
}
function disc(g, cx, cy, r, col) { g.fillStyle = col; for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); g.fillRect(cx - w, cy + dy, w * 2, 1); } }
function hills(g, w, base, amp, col, seed, step = 1) {
  const r = rng(seed), p = [r() * 6, r() * 6, r() * 6];
  g.fillStyle = col;
  for (let x = 0; x < w; x += step) {
    const h = amp * (0.5 + 0.3 * Math.sin(x * 0.021 + p[0]) + 0.15 * Math.sin(x * 0.057 + p[1]) + 0.05 * Math.sin(x * 0.19 + p[2]));
    g.fillRect(x, Math.round(base - h), step, VIEW_H);
  }
}
function floor(g, w, top, cols, lineCol, planks) {
  dither(g, w, top, VIEW_H, cols);
  g.fillStyle = lineCol;
  for (let i = 0; i < 7; i++) g.fillRect(0, Math.round(top + 2 + i * i * 1.1), w, 1);        // lignes de fuite horizontales
  if (planks) for (let x = -200; x < w + 200; x += planks)                                    // lames en perspective
    for (let y = top; y < VIEW_H; y++) g.fillRect(Math.round(w / 2 + (x - w / 2) * (0.55 + (y - top) / (VIEW_H - top) * 0.9)), y, 1, 1);
}

class Stage {
  constructor(name, layers, anim) { this.name = name; this.layers = layers; this.anim = anim; }
  draw(ctx, cam, t) {
    for (const [c, f] of this.layers) ctx.drawImage(c, -Math.round(cam * f), 0);
    if (this.anim) this.anim(ctx, cam, t);
  }
}
const W1 = STAGE_W, W5 = VIEW_W + 90, W2 = VIEW_W + 40;
const TOP = FLOOR - 24; // haut de la bande de sol

function temple() {
  const [sky, s] = layer(W2);
  dither(s, W2, 0, 150, [0x1a1040, 0x4a1a5a, 0x9a2a5a, 0xe0502a, 0xf8a030, 0xffe070]);
  disc(s, 210, 128, 34, '#fff2a8'); disc(s, 210, 128, 30, '#ffe070');
  s.fillStyle = '#e0502a'; for (const y of [118, 126, 133, 139]) s.fillRect(176, y, 68, 1);
  hills(s, W2, 150, 60, '#5a2460', 11); hills(s, W2, 160, 36, '#3a1848', 23);
  const [mid, m] = layer(W5);
  hills(m, W5, 172, 26, '#24102e', 5);
  // Pagode
  m.fillStyle = '#1a0c22';
  for (let i = 0; i < 4; i++) { const w = 74 - i * 14, y = 150 - i * 24; m.fillRect(250 - w / 2, y, w, 4); m.fillRect(250 - w / 2 - 5, y + 3, w + 10, 2); m.fillRect(250 - (w - 22) / 2, y - 20, w - 22, 20); }
  m.fillRect(248, 44, 4, 16);
  m.fillStyle = '#ffb040'; for (let i = 0; i < 3; i++) for (const dx of [-8, 4]) m.fillRect(250 + dx, 138 - i * 24, 4, 7);
  // Torii
  m.fillStyle = '#b0241c'; m.fillRect(70, 96, 7, 80); m.fillRect(123, 96, 7, 80); m.fillRect(58, 90, 84, 6); m.fillRect(64, 106, 72, 4);
  m.fillStyle = '#e04a30'; m.fillRect(58, 88, 84, 2); m.fillStyle = '#701410'; m.fillRect(75, 96, 2, 80); m.fillRect(128, 96, 2, 80);
  const [near, n] = layer(W1);
  floor(n, W1, TOP, [0x7a4a2a, 0x935a30, 0xb8783c], '#5a3420', 34);
  n.fillStyle = '#3a2016'; n.fillRect(0, TOP - 3, W1, 3);
  for (let x = 20; x < W1; x += 88) { // balustrade et lanternes
    n.fillStyle = '#4a2a1a'; n.fillRect(x, TOP - 30, 5, 30); n.fillStyle = '#6a3c22'; n.fillRect(x, TOP - 30, 2, 30);
    n.fillStyle = '#4a2a1a'; n.fillRect(x - 3, TOP - 33, 11, 3);
  }
  n.fillStyle = '#4a2a1a'; n.fillRect(0, TOP - 22, W1, 3); n.fillStyle = '#6a3c22'; n.fillRect(0, TOP - 22, W1, 1);
  return new Stage('TEMPLE DU CREPUSCULE', [[sky, 0.25], [mid, 0.56], [near, 1]], (ctx, cam, t) => {
    for (let x = 20; x < W1; x += 88) {
      const sx = x - cam + 2, fl = (Math.sin(t * 0.2 + x) > 0.3) ? 1 : 0;
      ctx.fillStyle = '#701410'; ctx.fillRect(sx - 4, TOP - 47, 9, 13);
      ctx.fillStyle = fl ? '#ffe070' : '#ffb040'; ctx.fillRect(sx - 3, TOP - 45, 7, 9);
      ctx.fillStyle = '#fff2a8'; ctx.fillRect(sx - 1, TOP - 43 + fl, 3, 4);
    }
  });
}

function rooftop() {
  const r = rng(77);
  const [sky, s] = layer(W2);
  dither(s, W2, 0, 170, [0x050818, 0x0a1030, 0x16205a, 0x2a2a7a, 0x5a3a8a]);
  s.fillStyle = '#fff'; for (let i = 0; i < 70; i++) s.fillRect((r() * W2) | 0, (r() * 110) | 0, 1, 1);
  disc(s, 70, 44, 17, '#f4f0d8'); disc(s, 76, 40, 15, '#0a1030');
  const tower = (g, x, w, h, body, win, base) => {
    g.fillStyle = body; g.fillRect(x, base - h, w, h + 60);
    for (let yy = base - h + 4; yy < base - 2; yy += 6) for (let xx = x + 3; xx < x + w - 3; xx += 5) if (r() < 0.42) { g.fillStyle = win[(r() * win.length) | 0]; g.fillRect(xx, yy, 2, 3); }
  };
  for (let x = 0; x < W2; x += 22 + ((r() * 14) | 0)) tower(s, x, 18 + ((r() * 14) | 0), 40 + ((r() * 60) | 0), '#141a44', ['#ffd86a', '#6ad8ff', '#3a4a8a'], 172);
  const [mid, m] = layer(W5);
  for (let x = -6; x < W5; x += 46 + ((r() * 26) | 0)) tower(m, x, 38 + ((r() * 18) | 0), 60 + ((r() * 70) | 0), '#0a0e26', ['#ffb040', '#ff5aa8', '#283060'], 178);
  const [near, n] = layer(W1);
  floor(n, W1, TOP, [0x2a2e48, 0x3a3f5e, 0x545a7c], '#1a1c30', 40);
  n.fillStyle = '#1a1c30'; n.fillRect(0, TOP - 14, W1, 14);
  n.fillStyle = '#3a3f5e'; n.fillRect(0, TOP - 14, W1, 2);
  for (let x = 10; x < W1; x += 60) { n.fillStyle = '#0e1020'; n.fillRect(x, TOP - 12, 1, 12); }
  // Château d'eau, climatiseurs, antenne
  n.fillStyle = '#12142a'; n.fillRect(52, TOP - 70, 34, 34); n.fillRect(56, TOP - 36, 3, 24); n.fillRect(79, TOP - 36, 3, 24); n.fillRect(48, TOP - 74, 42, 4);
  n.fillStyle = '#22264a'; n.fillRect(52, TOP - 70, 4, 34);
  for (const x of [200, 372]) { n.fillStyle = '#1c2040'; n.fillRect(x, TOP - 30, 30, 18); n.fillStyle = '#0e1020'; n.fillRect(x + 4, TOP - 26, 22, 3); n.fillRect(x + 4, TOP - 20, 22, 3); }
  n.fillStyle = '#12142a'; n.fillRect(430, TOP - 96, 2, 84); n.fillRect(420, TOP - 84, 22, 1); n.fillRect(424, TOP - 72, 14, 1);
  return new Stage('TOITS DE NEON', [[sky, 0.2], [mid, 0.5], [near, 1]], (ctx, cam, t) => {
    // Enseignes au néon clignotantes
    const signs = [[150, 70, 46, 14, '#ff3a9a', '#ffc0e0', 0], [300, 52, 14, 44, '#30e8ff', '#d0fbff', 40], [40, 96, 36, 10, '#ffd23a', '#fff6c0', 90]];
    for (const [x, y, w, h, c1, c2, ph] of signs) {
      const on = ((t + ph) % 150) > 12 && !(((t + ph) % 150) > 20 && ((t + ph) % 150) < 26), sx = Math.round(x - cam * 0.5);
      ctx.fillStyle = '#0a0e26'; ctx.fillRect(sx - 2, y - 2, w + 4, h + 4);
      ctx.fillStyle = on ? c1 : '#2a2040'; ctx.fillRect(sx, y, w, h);
      ctx.fillStyle = on ? c2 : '#3a3050';
      if (w > h) for (let i = 0; i < 4; i++) ctx.fillRect(sx + 4 + i * 10, y + 3, 6, h - 6); else for (let i = 0; i < 4; i++) ctx.fillRect(sx + 3, y + 4 + i * 10, w - 6, 6);
    }
    if ((t >> 5) & 1) { ctx.fillStyle = '#ff3030'; ctx.fillRect(430 - cam, TOP - 98, 2, 2); }
  });
}

function docks() {
  const r = rng(303);
  const [sky, s] = layer(W2);
  dither(s, W2, 0, 132, [0x1a3a6a, 0x2a6a9a, 0x5ab0b8, 0xf0c8a0, 0xffa07a]);
  disc(s, 250, 126, 20, '#fff0c8');
  s.fillStyle = '#ffffff'; for (const [x, y, w] of [[40, 40, 50], [58, 36, 30], [180, 58, 64], [200, 54, 30], [300, 30, 40]]) s.fillRect(x, y, w, 4);
  dither(s, W2, 132, 180, [0x2a6a9a, 0x1a4a7a, 0x12305a]);
  const [mid, m] = layer(W5);
  // Cargo et grues
  m.fillStyle = '#1a2438'; m.fillRect(40, 138, 150, 16); m.fillRect(60, 124, 40, 14); m.fillRect(150, 110, 22, 28); m.fillRect(156, 100, 6, 10);
  m.fillStyle = '#a8301c'; m.fillRect(40, 148, 150, 6);
  m.fillStyle = '#ffd86a'; for (let x = 64; x < 96; x += 6) m.fillRect(x, 128, 3, 3);
  for (const x of [250, 340]) {
    m.fillStyle = '#28324a'; m.fillRect(x, 70, 5, 110); m.fillRect(x + 26, 70, 5, 110); m.fillRect(x - 30, 66, 100, 5); m.fillRect(x + 12, 48, 6, 20);
    for (let y = 80; y < 170; y += 18) { m.fillRect(x, y, 30, 2); }
    m.fillStyle = '#e0a020'; m.fillRect(x - 30, 66, 100, 1); m.fillStyle = '#28324a'; m.fillRect(x - 22, 71, 1, 30); m.fillRect(x - 26, 100, 9, 6);
  }
  const [near, n] = layer(W1);
  floor(n, W1, TOP, [0x4a4e58, 0x62666e, 0x868a90], '#3a3d46', 0);
  // Conteneurs empilés
  const cols = [['#b83a24', '#7a2416'], ['#2a6aa8', '#1a4470'], ['#d0a020', '#8a6a10'], ['#2a8a5a', '#1a5a3a']];
  for (let x = -10, k = 0; x < W1; x += 64, k++)
    for (let j = 0; j < 1 + ((r() * 2.4) | 0); j++) {
      const [c1, c2] = cols[(k + j * 3) % 4], y = TOP - 26 - j * 26;
      n.fillStyle = c1; n.fillRect(x, y, 60, 25); n.fillStyle = c2; for (let i = 3; i < 60; i += 5) n.fillRect(x + i, y + 2, 2, 21);
      n.fillStyle = '#12161e'; n.fillRect(x, y + 24, 60, 2);
    }
  n.fillStyle = '#e8c020'; for (let x = 0; x < W1; x += 16) n.fillRect(x, TOP + 3, 9, 2);
  for (const x of [120, 330]) { n.fillStyle = '#20242c'; n.fillRect(x, TOP - 9, 10, 10); n.fillRect(x - 2, TOP - 11, 14, 3); n.fillStyle = '#4a4e58'; n.fillRect(x, TOP - 9, 2, 10); }
  return new Stage("QUAIS A L'AUBE", [[sky, 0.2], [mid, 0.45], [near, 1]], (ctx, cam, t) => {
    ctx.fillStyle = '#d8f4ff'; // scintillement de la mer
    for (let i = 0; i < 26; i++) { const x = (i * 47 + ((t >> 3) * 5) * (i % 3 + 1)) % VIEW_W, y = 136 + (i * 13) % 36; if ((i + (t >> 4)) % 3) ctx.fillRect(x, y, 5 - (i % 3), 1); }
    ctx.fillStyle = '#fff'; const gx = (t * 0.4) % (VIEW_W + 40) - 20, gy = 58 + Math.round(Math.sin(t * 0.05) * 4); // mouette
    ctx.fillRect(gx, gy, 3, 1); ctx.fillRect(gx + 4, gy, 3, 1); ctx.fillRect(gx + 3, gy + ((t >> 3) & 1), 1, 1);
  });
}


class IllustratedStage {
  constructor(id,name,fallback) { this.id=id;this.name=name;this.fallback=fallback; }
  draw(ctx,cam,t,width=VIEW_W) {
    const image=stageArt.get(this.id);if(!image){this.fallback.draw(ctx,cam,t);return;}
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    // Overscan permits a subtle camera drift without exposing image edges.
    const margin=100,w=width+margin,progress=Math.max(0,Math.min(1,cam/Math.max(1,STAGE_W-width))),x=-progress*margin;
    // Cover a panoramic viewport without changing the illustration's proportions.
    const scale=Math.max(w/image.width,VIEW_H/image.height),dw=image.width*scale,dh=image.height*scale;
    const py=FLOOR-dh*.88;
    ctx.fillStyle='#111626';ctx.fillRect(0,0,width,VIEW_H);ctx.drawImage(image,x,py,dw,dh);
    const shade=ctx.createLinearGradient(0,0,0,VIEW_H);shade.addColorStop(0,'rgba(4,5,16,.22)');shade.addColorStop(.4,'rgba(4,5,16,0)');shade.addColorStop(1,'rgba(4,5,16,.13)');ctx.fillStyle=shade;ctx.fillRect(0,0,width,VIEW_H);
    if(this.id==='temple') {
      for(let i=0;i<28;i++) {
        const x=(i*67+t*(.12+(i%3)*.07)-cam*.2)%350-15,y=(i*37+t*(.08+(i%4)*.025))%210;
        ctx.save();ctx.translate(x,y);ctx.rotate(t*.018+i);ctx.globalAlpha=.35+(i%3)*.15;ctx.fillStyle=i%2?'#ffc6d9':'#f3a5c1';ctx.beginPath();ctx.ellipse(0,0,1.2,.5,0,0,Math.PI*2);ctx.fill();ctx.restore();
      }
      ctx.fillStyle='rgba(193,189,238,.045)';for(let i=0;i<4;i++){ctx.beginPath();ctx.ellipse(30+i*90+Math.sin(t*.003+i)*16,160+i%2*13,75,7,0,0,Math.PI*2);ctx.fill();}
    } else if(['rooftop','riotstreet'].includes(this.id)) {
      ctx.strokeStyle='rgba(184,216,255,.25)';ctx.lineWidth=.35;ctx.beginPath();
      for(let i=0;i<75;i++){const x=(i*41-t*.55)%360,y=(i*37+t*2.7)%240;ctx.moveTo(x,y);ctx.lineTo(x-2,y+7);}ctx.stroke();
      for(let i=0;i<8;i++){const x=20+i*43,y=181+i%3*8,r=(t*.07+i*3)%9;ctx.strokeStyle=`rgba(180,214,255,${.17*(1-r/9)})`;ctx.beginPath();ctx.ellipse(x,y,r,r*.18,0,0,Math.PI*2);ctx.stroke();}
      if(t%620<3){ctx.fillStyle='rgba(203,221,255,.13)';ctx.fillRect(0,0,width,VIEW_H);}
    } else if(this.id==='docks'||this.id==='boardwalk'||this.id==='skatepark') {
      ctx.globalCompositeOperation='screen';ctx.strokeStyle='rgba(255,215,145,.26)';ctx.lineWidth=.5;
      for(let i=0;i<24;i++){const x=(i*29+Math.sin(t*.02+i)*3)%320,y=126+(i*7)%39;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2+Math.sin(t*.03+i)*2,y);ctx.stroke();}
      ctx.globalCompositeOperation='source-over';
      for(let i=0;i<18;i++){ctx.globalAlpha=.18;ctx.fillStyle='#ffe2a0';const x=(i*31+t*.15)%330,y=(i*17-t*.04+224)%224;ctx.fillRect(x,y,.5,.5);}
    }
    if(['orbital','laboratory','reactor','xenoworld','arcade','observatory','forge'].includes(this.id)) {
      ctx.save();ctx.globalCompositeOperation='screen';
      const col=this.id==='reactor'?'#ba83ff':this.id==='xenoworld'?'#90ffc2':'#80dfff';
      for(let i=0;i<24;i++){const x=(i*47+t*.12)%340-10,y=(i*23-t*.09+250)%224;ctx.globalAlpha=.18+.2*Math.sin(t*.04+i)**2;ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,.4+i%3*.25,0,Math.PI*2);ctx.fill();}
      if(this.id==='reactor'&&t%180<9){ctx.strokeStyle=col;ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(20,35);for(let i=1;i<12;i++)ctx.lineTo(20+i*24,35+Math.sin(i*17+t)*10);ctx.stroke();}
      ctx.restore();
    }
    if(['opera','circus','punkclub','streetdance','office','filmset','concert','cabaret','hospital'].includes(this.id)) {
      ctx.save();ctx.globalCompositeOperation='screen';
      for(let i=0;i<3;i++){const x=40+i*120,sway=Math.sin(t*.007+i)*25;const beam=ctx.createLinearGradient(x,15,x+sway,200);beam.addColorStop(0,'rgba(249,194,228,.12)');beam.addColorStop(1,'rgba(160,206,255,0)');ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(x,10);ctx.lineTo(x+sway-42,198);ctx.lineTo(x+sway+42,198);ctx.closePath();ctx.fill();}
      ctx.restore();
    }
    ctx.restore();
  }
}
export function makeStages() { return [
 new IllustratedStage('temple','SANCTUAIRE DE LA LUNE',temple()),
 new IllustratedStage('rooftop','NEON • MINUIT',rooftop()),
 new IllustratedStage('docks','PORT DES BRAISES',docks()),
 ...NEW_FIGHTERS.map(f=>new IllustratedStage(f.stage,f.stageName,{draw(ctx){ctx.fillStyle='#182038';ctx.fillRect(0,0,320,224);}}))
]; }

