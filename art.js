/* ===================== РИСОВАЛЬНЫЕ ПРИМИТИВЫ ===================== */
const INK = '#221813';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
function RNG(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
}
function hexRgb(h) {
  h = h.replace('#', '');
  return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16));
}
function mix(a, b, t) {
  const x = hexRgb(a), y = hexRgb(b);
  return '#' + x.map((v, i) => Math.round(lerp(v, y[i], t)).toString(16).padStart(2, '0')).join('');
}
function alpha(h, a) { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; }
const shade = (c, t = .28) => mix(c, '#1a0f14', t);
const light = (c, t = .25) => mix(c, '#fff3d6', t);

/* Многоугольник с лёгкой «рукописной» неровностью */
function wobPath(g, pts, j = 1.6, seed = 7, close = true) {
  const r = RNG(seed * 977 + 13);
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  const n = close ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const mx = (a[0] + b[0]) / 2 + (r() - .5) * j * 2;
    const my = (a[1] + b[1]) / 2 + (r() - .5) * j * 2;
    g.quadraticCurveTo(mx, my, b[0], b[1]);
  }
  if (close) g.closePath();
}
function ink(g, pts, fill, lw = 2.6, seed = 7, j = 1.6) {
  wobPath(g, pts, j, seed);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw > 0) { g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); }
}
const box = (g, x, y, w, h, fill, lw = 2.6, seed = (x * 3 + y * 7) | 0, j = 1.4) =>
  ink(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, lw, seed, j);
function rrect(g, x, y, w, h, r, fill, lw = 2.6) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw > 0) { g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); }
}
function circle(g, x, y, r, fill, lw = 2.6) {
  g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw > 0) { g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); }
}
function ellipse(g, x, y, rx, ry, fill, lw = 2.6, rot = 0) {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw > 0) { g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); }
}
function line(g, x1, y1, x2, y2, col = INK, lw = 2.6) {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.stroke();
}
/* Толстая конечность с контуром */
function limb(g, pts, w, col) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.strokeStyle = INK; g.lineWidth = w + 5; g.stroke();
  g.strokeStyle = col; g.lineWidth = w; g.stroke();
}
function glow(g, x, y, r, col, a = .8) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, alpha(col, a));
  gr.addColorStop(.4, alpha(col, a * .4));
  gr.addColorStop(1, alpha(col, 0));
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
/* Акварельные пятна внутри текущей заливки */
function blotches(g, x, y, w, h, col, n, seed, rmax = 40, a = .08) {
  const r = RNG(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = alpha(col, a * (.4 + r()));
    g.beginPath();
    g.ellipse(x + r() * w, y + r() * h, 6 + r() * rmax, 4 + r() * rmax * .6, r() * 3, 0, TAU);
    g.fill();
  }
}
function cloud(g, x, y, s, col, a = .8) {
  // Horizontal drift and camera movement must preserve the silhouette.
  const r = RNG(Math.imul(Math.round(y), 2654435761) ^ Math.round(s * 100));
  g.fillStyle = alpha(col, a);
  g.beginPath();
  for (let i = 0; i < 7; i++) {
    const cx = x + (i - 3) * 26 * s, cr = (18 + r() * 20) * s * (1 - Math.abs(i - 3) * .12);
    g.moveTo(cx + cr, y - cr * .35);
    g.arc(cx, y - cr * .35, cr, 0, TAU);
  }
  g.rect(x - 90 * s, y - 12 * s, 180 * s, 16 * s);
  g.fill();
}

/* Бумажное зерно поверх кадра */
let PAPER = null;
function makePaper() {
  const c = mkCanvas(384, 384), g = c.getContext('2d'), r = RNG(99);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 384, 384);
  for (let i = 0; i < 9000; i++) {
    const v = r() < .5 ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${.05 + r() * .12})`;
    g.fillRect(r() * 384, r() * 384, 1 + r() * 1.6, 1 + r() * 1.6);
  }
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},.08)`;
    g.lineWidth = .7;
    const x = r() * 384, y = r() * 384;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + r() * 16 - 8, y + r() * 16 - 8, x + r() * 30 - 15, y + r() * 30 - 15);
    g.stroke();
  }
  PAPER = c;
}

/* ===================== ПЕРСОНАЖИ ===================== */
const LOOKS = {
  ilya:    { coat: '#8a5a33', pants: '#4a3b35', hat: 'cap', hatC: '#4d3424', hair: '#b4622c', scarf: '#c23b2b', s: .88 },
  ilya2:   { coat: '#5d4a3c', pants: '#342c29', hat: 'cap', hatC: '#3a2a20', hair: '#a85a2a', mustache: '#8d481f', scarf: '#c23b2b', s: 1 },
  nadya:   { coat: '#6e7b4f', pants: '#4a3a30', hat: 'kerchief', hatC: '#c23b2b', hair: '#8b4a26', female: true, scarf: '#d9b45a', s: .96 },
  anna:    { coat: '#e8e4d6', pants: '#3c4a63', hat: 'none', hair: '#9a4e28', hairStyle: 'bun', female: true, glasses: true, scarf: '#b63a35', s: .97 },
  misha:   { coat: '#2f567a', pants: '#2b2f3a', hat: 'hardhat', hatC: '#f2c230', hair: '#a35a2c', scarf: '#d9483a', s: 1 },
  vera:    { coat: '#eef0f4', pants: '#2c2b50', hat: 'none', hair: '#b4622c', hairStyle: 'tail', female: true, scarf: '#c23b2b', s: .97 },
  arhip:   { coat: '#34434a', pants: '#2b2a2c', hat: 'cylinder', hatC: '#242c33', hair: '#d8d2c4', beard: '#e2ddd0', scarf: '#8a6a3a', s: 1.04, girth: 1.12 },
  prohor:  { coat: '#70503a', pants: '#3b3330', hat: 'cap', hatC: '#2d2622', hair: '#3a2416', mustache: '#3a2416', apron: '#a58a5c', s: 1.02 },
  fyodor:  { coat: '#9a5a2c', pants: '#3d332e', hat: 'none', hair: '#d09a45', hairStyle: 'messy', apron: '#5a4436', scarf: '#3f6d6a', s: .98 },
  pashkov: { coat: '#3c4350', pants: '#262932', hat: 'bowler', hatC: '#1f232c', hair: '#9b9a96', mustache: '#cfccc4', glasses: true, scarf: '#a03d2c', s: 1.06, girth: 1.18 },
  matvey:  { coat: '#8b6b45', pants: '#4b3d30', hat: 'ushanka', hatC: '#5b4330', hair: '#c9c2b2', beard: '#d8d2c4', scarf: '#7a2e24', s: .98, girth: 1.1 },
  agafya:  { coat: '#7c3f4a', pants: '#3a2a30', hat: 'kerchief', hatC: '#d9b45a', hair: '#8c847a', female: true, apron: '#d8c9a8', s: .93, girth: 1.18 },
  egor:    { coat: '#5c6248', pants: '#3a3428', hat: 'cap', hatC: '#40432f', hair: '#241a14', mustache: '#241a14', scarf: '#b83b2e', s: 1.1, girth: 1.14 },
  zina:    { coat: '#4e6478', pants: '#2f3340', hat: 'kerchief', hatC: '#b83b2e', hair: '#d7a85a', female: true, apron: '#6b5a44', s: .95 },
  boris:   { coat: '#d9d4c4', pants: '#4a4038', hat: 'none', hair: '#6c625a', hairStyle: 'short', glasses: true, mustache: '#6c625a', scarf: '#3a4a6a', s: 1.05 },
  lida:    { coat: '#c9d8d2', pants: '#475063', hat: 'cap', hatC: '#e9e6da', hair: '#2a1d18', female: true, s: .94 },
  irina:   { coat: '#38425c', pants: '#22263a', hat: 'none', hair: '#b9b4ae', hairStyle: 'bun', female: true, glasses: true, scarf: '#d9483a', s: 1 },
  timur:   { coat: '#2e8a80', pants: '#31363e', hat: 'hardhat', hatC: '#f4f1e8', hair: '#1c1412', beard: '#2a1c16', scarf: '#8fc14c', s: 1.04 },
  stepan:  { coat: '#5b6470', pants: '#3a3530', hat: 'hardhat', hatC: '#e9742f', hair: '#c8c4bc', mustache: '#e4e0d8', scarf: '#d8a928', s: 1, girth: 1.2 },
  lev:     { coat: '#c8ccd8', pants: '#2b2750', hat: 'none', hair: '#e2e0e8', hairStyle: 'messy', glasses: true, scarf: '#7b56c2', s: 1.05 },
  marina:  { coat: '#bfe0ee', pants: '#27406e', hat: 'ushanka', hatC: '#3a5f8a', hair: '#8e3a1c', female: true, scarf: '#e8784a', s: .97 },
};

/* x,y — точка под ногами. a: {mode, t, phase, facing, carry} */
function drawPerson(g, x, y, look, a = {}) {
  const L = typeof look === 'string' ? LOOKS[look] : look;
  const mode = a.mode || 'idle', t = a.t || 0, ph = a.phase || 0, f = a.facing || 1;
  const walking = mode === 'walk' || mode === 'push';
  const breathe = Math.sin(t * 2.1) * 1.1;
  const bob = walking ? Math.abs(Math.cos(ph)) * 3.5 : breathe * .6;
  const s = L.s || 1, gw = L.girth || 1, skin = '#eab894';
  g.save();
  g.translate(x, y);
  if (!a.noShadow) ellipse(g, 0, 1, 27 * s, 6, 'rgba(20,10,5,.28)', 0);
  g.scale(f * s, s);
  if (mode === 'push') { g.translate(4, 0); g.rotate(.14); }

  const hipY = -46 - bob, shY = -87 - bob;
  const leg = (off, col, hx) => {
    let fx = hx, fy = 0, kx = hx + 1, ky = -23;
    if (walking) {
      const p = ph + off;
      fx = hx + Math.sin(p) * 19; fy = -Math.max(0, Math.cos(p)) * 11;
      kx = hx + Math.sin(p) * 9 + 5 + Math.max(0, Math.cos(p)) * 5; ky = -23 + fy * .5;
    } else if (mode === 'climb') {
      const p = ph + off;
      fx = hx + 3; fy = -Math.max(0, Math.sin(p)) * 17; kx = hx + 9; ky = -25 + fy * .6;
    } else if (mode === 'jump') {
      fx = hx + (off ? -12 : 8); fy = off ? -8 : -18; kx = hx + (off ? -1 : 14); ky = -30;
    }
    limb(g, [[hx, hipY], [kx, ky], [fx, fy - 7]], 11, col);
    ink(g, [[fx - 8, fy - 12], [fx + 5, fy - 12], [fx + 15, fy - 6], [fx + 15, fy], [fx - 8, fy]], '#3a2620', 2.6, 3, .8);
  };
  const arm = (off, col, sx) => {
    let ex = sx + 1, ey = shY + 22, hx = sx + 3, hy = shY + 41 + breathe * .4;
    if (walking && mode !== 'push') {
      const sw = Math.sin(ph + off);
      ex = sx + sw * 9; hx = sx + sw * 19 + 3; hy = shY + 40 - Math.abs(sw) * 5; ey = shY + 21;
    }
    if (mode === 'push') { ex = sx + 14; ey = shY + 17; hx = sx + 29; hy = shY + 19 + off; }
    if (mode === 'climb') { const p = Math.sin(ph + off); ex = sx + 15; ey = shY + 1; hx = sx + 18; hy = shY - 22 + p * 12; }
    if (mode === 'jump') { ex = sx + 13; ey = shY + 8; hx = sx + 23; hy = shY - 10; }
    if (mode === 'talk' && off) { ex = sx + 16; ey = shY + 17; hx = sx + 30; hy = shY + 6 + Math.sin(t * 7) * 5; }
    if (mode === 'cheer') { ex = sx + (off ? 14 : -13); ey = shY - 4; hx = sx + (off ? 20 : -18); hy = shY - 29 + Math.sin(t * 9 + off) * 4; }
    if (a.carry && off) { ex = sx + 9; ey = shY + 22; hx = sx + 24; hy = shY + 22; }
    limb(g, [[sx, shY + 4], [ex, ey], [hx, hy]], 10, col);
    circle(g, hx + 1, hy + 2, 6.4, skin, 2.4);
  };

  arm(0, shade(L.coat, .34), -7 * gw);
  leg(Math.PI, shade(L.pants, .3), -6);
  leg(0, L.pants, 7);

  /* хвост/коса за спиной */
  const headX = 3, headY = -106 - bob;
  if (L.hairStyle === 'tail') ink(g, [[headX - 13, headY - 4], [headX - 31, headY + 4 + breathe], [headX - 34, headY + 27], [headX - 23, headY + 16], [headX - 12, headY + 10]], L.hair, 2.4, 5);

  /* туловище */
  const hem = L.female ? -24 - bob : -35 - bob;
  const w = 17 * gw;
  const coatPts = [[-w + 3, shY - 2], [w - 3, shY - 2], [w + 3, shY + 24], [w + (L.female ? 11 : 6), hem], [-w - (L.female ? 9 : 3), hem], [-w - 2, shY + 22]];
  ink(g, coatPts, L.coat, 2.8, 11);
  g.save(); wobPath(g, coatPts, 1.6, 11); g.clip();
  g.fillStyle = alpha('#1a0f20', .22); g.fillRect(-w - 14, shY - 8, w * .9 + 8, 90);
  g.fillStyle = 'rgba(255,236,190,.14)'; g.fillRect(w * .35, shY - 4, w, 70);
  g.restore();
  if (L.apron) ink(g, [[-6, shY + 20], [w - 1, shY + 20], [w + 3, hem + 6], [-9, hem + 6]], L.apron, 2.2, 4);
  line(g, -w - 1, shY + 30, w + 4, shY + 30, shade(L.coat, .5), 4);
  circle(g, w * .45, shY + 14, 2, '#e6c36b', 1);
  circle(g, w * .45, shY + 23, 2, '#e6c36b', 1);

  /* голова */
  if (L.female && L.hairStyle !== 'bun' && L.hairStyle !== 'tail') ellipse(g, headX - 6, headY + 5, 17, 20, L.hair, 2.4);
  if (L.hairStyle === 'bun') circle(g, headX - 17, headY - 5, 10, L.hair);
  ink(g, [[headX - 15, headY - 12], [headX + 1, headY - 18], [headX + 15, headY - 9], [headX + 16, headY + 6], [headX + 7, headY + 17], [headX - 8, headY + 15], [headX - 16, headY + 3]], skin, 2.8, 21, 2.6);
  ellipse(g, headX - 6, headY + 2, 3.6, 5, shade(skin, .1), 1.8);
  /* нос */
  g.beginPath(); g.moveTo(headX + 13, headY - 4);
  g.quadraticCurveTo(headX + 29, headY + 5, headX + 14, headY + 8);
  g.fillStyle = light(skin, .06); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke();
  circle(g, headX + 9, headY - 3, (t % 4.3 > 4.15) ? .6 : 2.2, INK, 0);
  line(g, headX + 5, headY - 9, headX + 13, headY - 8, INK, 2);
  if (L.glasses) { circle(g, headX + 9, headY - 2, 6, 'rgba(190,230,240,.3)', 1.8); line(g, headX + 3, headY - 3, headX - 6, headY - 1, INK, 1.6); }
  const talk = mode === 'talk' ? Math.abs(Math.sin(t * 11)) * 2.4 : 0;
  if (L.beard) ink(g, [[headX - 10, headY + 3], [headX + 8, headY + 7], [headX + 17, headY + 8], [headX + 12, headY + 24 + talk], [headX, headY + 30 + talk], [headX - 10, headY + 18]], L.beard, 2.4, 9, 3);
  else { line(g, headX + 6, headY + 10, headX + 12, headY + 10 + talk * .5, INK, 2); if (talk > 1) ellipse(g, headX + 9, headY + 11, 3, talk, '#5a2a22', 1); }
  if (L.mustache) ink(g, [[headX + 3, headY + 7], [headX + 14, headY + 5], [headX + 24, headY + 11], [headX + 13, headY + 10], [headX + 2, headY + 13]], L.mustache, 2, 8, 1);

  /* волосы и головные уборы */
  const hc = L.hatC;
  if (L.hat === 'none') {
    const mess = L.hairStyle === 'messy';
    ink(g, [[headX - 18, headY + 5], [headX - 20, headY - 13], [headX - (mess ? 9 : 8), headY - (mess ? 27 : 22)], [headX + 2, headY - (mess ? 21 : 22)], [headX + 12, headY - (mess ? 25 : 20)], [headX + 17, headY - 9], [headX + 5, headY - 12], [headX - 6, headY - 8], [headX - 9, headY + 1]], L.hair, 2.6, 15, mess ? 5 : 2);
  } else {
    ink(g, [[headX - 17, headY - 8], [headX - 9, headY - 9], [headX - 10, headY + 6], [headX - 17, headY + 4]], L.hair, 2, 2);
    if (L.hat === 'cap') {
      ink(g, [[headX - 19, headY - 10], [headX - 15, headY - 24], [headX + 4, headY - 28], [headX + 18, headY - 18], [headX + 15, headY - 11]], hc, 2.8, 31, 2.4);
      ink(g, [[headX + 6, headY - 13], [headX + 27, headY - 10], [headX + 24, headY - 6], [headX + 8, headY - 8]], shade(hc, .25), 2.4, 32, 1);
    } else if (L.hat === 'cylinder') {
      box(g, headX - 13, headY - 39, 26, 27, hc);
      box(g, headX - 13, headY - 20, 26, 6, '#a08046', 2);
      ellipse(g, headX + 1, headY - 12, 22, 4.5, hc);
    } else if (L.hat === 'bowler') {
      g.beginPath(); g.ellipse(headX, headY - 13, 16, 19, 0, Math.PI, TAU); g.closePath();
      g.fillStyle = hc; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.8; g.stroke();
      ellipse(g, headX + 1, headY - 12, 23, 4.5, hc);
    } else if (L.hat === 'hardhat') {
      g.beginPath(); g.ellipse(headX, headY - 11, 19, 19, 0, Math.PI, TAU); g.closePath();
      g.fillStyle = hc; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.8; g.stroke();
      line(g, headX - 2, headY - 29, headX - 2, headY - 13, shade(hc, .2), 4);
      rrect(g, headX - 20, headY - 14, 47, 6, 3, hc);
    } else if (L.hat === 'ushanka') {
      ink(g, [[headX - 19, headY - 6], [headX - 16, headY - 25], [headX + 4, headY - 29], [headX + 18, headY - 20], [headX + 17, headY - 10]], hc, 2.8, 33, 3);
      ink(g, [[headX - 20, headY - 13], [headX - 9, headY - 13], [headX - 8, headY + 13], [headX - 20, headY + 11]], shade(hc, .15), 2.4, 34, 2);
      box(g, headX + 2, headY - 21, 16, 10, light(hc, .18), 2.2);
    } else if (L.hat === 'kerchief') {
      ink(g, [[headX - 19, headY + 4], [headX - 18, headY - 18], [headX - 2, headY - 25], [headX + 15, headY - 17], [headX + 16, headY - 9], [headX + 2, headY - 14], [headX - 10, headY - 6], [headX - 9, headY + 13]], hc, 2.8, 35, 2);
      ink(g, [[headX - 16, headY + 2], [headX - 29, headY + 13 + breathe], [headX - 20, headY + 16], [headX - 11, headY + 9]], hc, 2.2, 36, 1);
    }
  }
  /* шарф */
  if (L.scarf) {
    const sw = walking ? Math.sin(ph * 2) * 4 - 6 : breathe;
    ink(g, [[-9, shY - 2], [-24 + sw, shY + 9], [-20 + sw, shY + 17], [-5, shY + 6]], L.scarf, 2.2, 41, 1);
    rrect(g, -w + 3, shY - 6, w * 2 - 5, 9, 4, L.scarf, 2.4);
  }
  arm(Math.PI, L.coat, 6 * gw);
  g.restore();
}

/* ===================== СОБАКА ИСКРА (лайка) ===================== */
function drawDog(g, x, y, a = {}) {
  const t = a.t || 0, f = a.facing || 1, mode = a.mode || 'sit', ph = a.phase || 0;
  const body = a.color || '#e9d6b4', patch = a.patch || '#c0703a';
  g.save(); g.translate(x, y);
  ellipse(g, 0, 1, 27, 5, 'rgba(20,10,5,.26)', 0);
  g.scale(f, 1);
  const run = mode === 'run';
  const bob = run ? Math.abs(Math.sin(ph)) * 4 : Math.sin(t * 3) * .7;
  const legL = (lx, off, col) => {
    const sw = run ? Math.sin(ph + off) * 10 : 0, up = run ? Math.max(0, Math.cos(ph + off)) * 7 : 0;
    limb(g, [[lx, -24 - bob], [lx + sw * .5 + 1, -12 - up * .5], [lx + sw + 2, -3 - up]], 6, col);
  };
  const sit = mode === 'sit' || mode === 'bark';
  const wag = Math.sin(t * (sit ? 6 : 12)) * 4;
  /* хвост колечком */
  const tx = sit ? -17 : -22, ty = sit ? -16 : -36 - bob;
  g.beginPath(); g.moveTo(tx, ty);
  g.bezierCurveTo(tx - 18, ty - 6 + wag * .3, tx - 16 + wag, ty - 27, tx + 1 + wag, ty - 20);
  g.strokeStyle = INK; g.lineWidth = 12; g.lineCap = 'round'; g.stroke();
  g.strokeStyle = patch; g.lineWidth = 7; g.stroke();
  if (sit) {
    ellipse(g, -9, -13, 15, 13, shade(body, .12));
    ink(g, [[-15, -18], [1, -42], [17, -41], [17, -16], [8, -4], [-9, -5]], body, 2.6, 51, 4);
    limb(g, [[9, -22], [12, -3]], 6, body);
    limb(g, [[2, -20], [4, -3]], 6, shade(body, .15));
    ellipse(g, -4, -4, 10, 4.5, body, 2.2);
  } else {
    legL(-14, Math.PI, shade(body, .2)); legL(12, 0, shade(body, .2));
    ink(g, [[-25, -36 - bob], [-2, -40 - bob], [18, -38 - bob], [21, -24 - bob], [3, -18 - bob], [-22, -21 - bob]], body, 2.6, 52, 4);
    ink(g, [[-20, -36 - bob], [-2, -39 - bob], [-7, -28 - bob]], patch, 0, 53, 3);
    legL(-19, 0, body); legL(16, Math.PI, body);
  }
  const hx = sit ? 15 : 22, hy = (sit ? -48 : -44) - bob;
  ink(g, [[hx - 10, hy - 4], [hx - 8, hy - 24], [hx + 1, hy - 9]], patch, 2.4, 54, .6);
  circle(g, hx, hy, 12.5, body);
  ink(g, [[hx + 6, hy - 4], [hx + 22, hy + 1], [hx + 20, hy + 7], [hx + 5, hy + 9]], light(body, .3), 2.4, 55, 1);
  if (mode === 'bark' && Math.sin(t * 16) > 0) ink(g, [[hx + 7, hy + 9], [hx + 17, hy + 8], [hx + 12, hy + 15]], '#7a2f2a', 2, 56, .5);
  circle(g, hx + 22, hy + 2, 3, INK, 0);
  circle(g, hx + 5, hy - 3, 2, INK, 0);
  ink(g, [[hx - 3, hy - 9], [hx + 4, hy - 25], [hx + 10, hy - 6]], body, 2.4, 57, .6);
  if (a.collar !== false) line(g, hx - 10, hy + 9, hx + 2, hy + 13, '#c23b2b', 5);
  if (a.carry) drawIcon(g, a.carry, hx + 19, hy + 12, 18);
  g.restore();
}

/* ===================== ПРЕДМЕТЫ-ЗНАЧКИ ===================== */
function drawIcon(g, kind, x, y, s = 36) {
  g.save(); g.translate(x, y); g.scale(s / 40, s / 40);
  g.lineCap = 'round'; g.lineJoin = 'round';
  switch (kind) {
    case 'rod': for (const dx of [-7, 7]) { rrect(g, dx - 4, -17, 8, 34, 3, '#4a4a52'); line(g, dx - 1, -13, dx - 1, 10, '#80808c', 2); } break;
    case 'kaolin': ink(g, [[-13, 8], [-8, -13], [6, -16], [15, -2], [9, 14], [-6, 15]], '#ece6d8', 3, 2, 3); circle(g, -2, -3, 2, '#bdb4a0', 0); circle(g, 5, 6, 2.4, '#bdb4a0', 0); break;
    case 'clamp': g.beginPath(); g.arc(0, -2, 13, .6, TAU - .6 + 0); g.strokeStyle = INK; g.lineWidth = 11; g.stroke(); g.strokeStyle = '#c99a42'; g.lineWidth = 6; g.stroke(); rrect(g, -5, 8, 10, 11, 2, '#8a6a2e'); break;
    case 'globe': circle(g, 0, -3, 14, '#fdf0b8'); rrect(g, -8, 9, 16, 9, 2, '#6a5a44'); break;
    case 'bus': ink(g, [[-17, 6], [-2, -14], [17, -14], [3, 7]], '#d9813c', 2.8, 3, .6); ink(g, [[-17, 6], [3, 7], [3, 14], [-17, 13]], '#a85a24', 2.8, 4, .6); ink(g, [[3, 7], [17, -14], [17, -7], [3, 14]], '#8a461c', 2.8, 5, .6); break;
    case 'oil': ink(g, [[-11, -6], [9, -6], [11, 15], [-13, 15]], '#8a9aa0', 2.8, 6, .6); line(g, 8, -4, 19, -16, INK, 7); line(g, 8, -4, 19, -16, '#c8d2d6', 3); rrect(g, -8, -13, 12, 7, 2, '#c99a42'); break;
    case 'belt': ellipse(g, 0, 0, 17, 12, null, 0); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#8a5a36'; g.lineWidth = 4; g.stroke(); break;
    case 'insulator': for (let i = 0; i < 3; i++) ellipse(g, 0, -9 + i * 9, 13 - (i === 0 ? 4 : 0), 5.5, '#bfe4df', 2.6); line(g, 0, 13, 0, 19, INK, 4); break;
    case 'wire': for (let i = 0; i < 3; i++) ellipse(g, i * 3 - 3, 0, 13, 15, null, 0), g.strokeStyle = INK, g.lineWidth = 5, g.stroke(), g.strokeStyle = '#d9813c', g.lineWidth = 2.4, g.stroke(); break;
    case 'bulb': circle(g, 0, -5, 12, '#ffe58a'); rrect(g, -6, 6, 12, 11, 2, '#8a7a62'); line(g, -4, -2, 0, -9, '#c4761f', 2); line(g, 0, -9, 4, -2, '#c4761f', 2); break;
    case 'blade': ink(g, [[-6, 16], [-14, -4], [-2, -17], [13, -13], [2, -3], [6, 16]], '#9fb4bc', 2.8, 7, 1.5); break;
    case 'gear': for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); box(g, -4, -18, 8, 8, '#a9a097', 2.4, i); g.restore(); } circle(g, 0, 0, 12, '#a9a097'); circle(g, 0, 0, 4, INK, 0); break;
    case 'wheel': circle(g, 0, 0, 15, null, 0); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#c3402f'; g.lineWidth = 4; g.stroke(); for (let i = 0; i < 4; i++) line(g, 0, 0, Math.cos(i * TAU / 4) * 13, Math.sin(i * TAU / 4) * 13, INK, 3); circle(g, 0, 0, 4, '#c3402f'); break;
    case 'graphite': for (let i = -1; i < 2; i++) rrect(g, i * 10 - 4, -16, 8, 32, 2, '#59606a', 2.4); break;
    case 'key': circle(g, -9, 0, 9, '#e6b844'); circle(g, -9, 0, 3, INK, 0); box(g, -1, -3, 19, 6, '#e6b844', 2.4); box(g, 9, 3, 4, 7, '#e6b844', 2); break;
    case 'pass': box(g, -15, -11, 30, 22, '#e8dcc0'); box(g, -11, -7, 10, 12, '#8a6a52', 1.6); line(g, 3, -4, 11, -4); line(g, 3, 2, 11, 2); break;
    case 'tape': circle(g, -8, 0, 11, '#c9b98e'); circle(g, 9, 2, 8, '#c9b98e'); circle(g, -8, 0, 3, INK, 0); circle(g, 9, 2, 2, INK, 0); break;
    case 'chip': box(g, -12, -12, 24, 24, '#2f6a5a'); box(g, -6, -6, 12, 12, '#1b2a30', 1.8); for (let i = -1; i < 2; i++) { line(g, i * 7, -12, i * 7, -18, INK, 3); line(g, i * 7, 12, i * 7, 18, INK, 3); } break;
    case 'battery': box(g, -13, -13, 26, 29, '#4f9a5a'); box(g, -7, -18, 6, 6, '#c9c9c9', 2); box(g, 3, -18, 6, 6, '#c9c9c9', 2); line(g, -5, 2, 5, 2, '#fff', 3); line(g, 0, -3, 0, 7, '#fff', 3); break;
    case 'fuse': rrect(g, -7, -16, 14, 32, 4, '#eadfc2'); rrect(g, -9, -18, 18, 8, 2, '#b98a3e', 2.4); rrect(g, -9, 10, 18, 8, 2, '#b98a3e', 2.4); break;
    case 'relay': box(g, -14, -14, 28, 28, '#c9c2b0'); circle(g, 0, -2, 8, '#f4f0e4', 2); line(g, 0, -2, 5, -6, '#c23b2b', 2); line(g, -7, 9, 7, 9); break;
    case 'coil': ellipse(g, 0, 0, 17, 13, '#6a5ab0'); ellipse(g, 0, 0, 7, 5, '#241c3a', 2.4); for (let i = -2; i < 3; i++) line(g, i * 6, -12, i * 6 + 2, -5, '#e0a050', 3); break;
    case 'flask': ink(g, [[-6, -17], [6, -17], [6, -8], [14, 4], [12, 16], [-12, 16], [-14, 4], [-6, -8]], '#a9e0f4', 2.8, 8, .8); line(g, -8, 4, 8, 4, '#fff', 2); break;
    case 'sensor': circle(g, 0, 0, 13, '#d8dde4'); circle(g, 0, 0, 6, '#c23b2b', 2.2); line(g, 0, 13, 0, 19, INK, 4); break;
    case 'capsule': rrect(g, -9, -17, 18, 34, 9, '#e8a23a'); box(g, -9, -3, 18, 6, '#fff0c0', 2); break;
    case 'note': ink(g, [[-12, -15], [8, -15], [14, -8], [14, 16], [-12, 16]], '#f6e8c4', 2.8, 9, .8); for (let i = 0; i < 4; i++) line(g, -7, -7 + i * 6, 8, -7 + i * 6, '#8a6a4a', 2); break;
    case 'plan': box(g, -16, -12, 32, 24, '#cfe0ee'); line(g, -10, -5, 10, -5, '#2a5a8a', 2); line(g, -10, 2, 4, 2, '#2a5a8a', 2); circle(g, 8, 4, 4, null, 1.6); break;
    default: circle(g, 0, 0, 12, '#e6b844');
  }
  g.restore();
}
