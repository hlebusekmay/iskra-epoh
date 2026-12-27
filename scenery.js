/* ===================== ДЕКОРАЦИИ И ФОНЫ =====================
   Слои рисуются один раз в «плитки» шириной TW и повторяются с параллаксом.
   Внутри слоя y = LH — это линия земли.                                   */
const TW = 1600, LH = 760;

function tile(q, painter, seed) {
  const c = mkCanvas(TW * q, LH * q), g = c.getContext('2d');
  g.scale(q, q);
  const rnd = RNG(seed);
  /* everywhere: рисует объект и его копию через край, чтобы плитка была бесшовной */
  const wrap = (x, w, fn) => { fn(x); if (x + w > TW) fn(x - TW); if (x - w < 0) fn(x + TW); };
  painter(g, rnd, wrap);
  return c;
}
function haze(g, col, a) {
  g.save(); g.globalCompositeOperation = 'source-atop';
  const gr = g.createLinearGradient(0, 200, 0, LH);
  gr.addColorStop(0, alpha(col, a * .55)); gr.addColorStop(1, alpha(col, a));
  g.fillStyle = gr; g.fillRect(0, 0, TW, LH); g.restore();
}
function grain(g, seed, n = 500, a = .07) {
  g.save(); g.globalCompositeOperation = 'source-atop';
  blotches(g, 0, 0, TW, LH, '#2a1208', n / 2, seed, 34, a);
  blotches(g, 0, 0, TW, LH, '#fff0c8', n / 2, seed + 1, 34, a * .8);
  g.restore();
}
function windows(g, x, y, w, h, cols, rows, lit, rnd, frame = '#3a2a24', glowC = '#ffd978') {
  const ww = w / cols, hh = h / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const on = rnd() < lit;
    const wx = x + i * ww + ww * .24, wy = y + j * hh + hh * .2;
    box(g, wx, wy, ww * .52, hh * .6, on ? glowC : frame, 1.6, (wx + wy) | 0, .6);
    line(g, wx + ww * .26, wy, wx + ww * .26, wy + hh * .6, INK, 1);
  }
}
function house(g, x, base, w, h, col, roof, rnd, lit = .3) {
  box(g, x, base - h, w, h, col, 2.4);
  g.fillStyle = alpha('#180a10', .18); g.fillRect(x, base - h, w * .22, h);
  ink(g, [[x - 8, base - h], [x + 14, base - h - 30], [x + w - 14, base - h - 30], [x + w + 8, base - h]], roof, 2.4, (x | 0) + 3);
  for (let i = 0; i < 2; i++) if (rnd() < .7) box(g, x + 25 + rnd() * (w - 70), base - h - 52, 16, 26, shade(col, .1), 2);
  box(g, x - 4, base - h + 6, w + 8, 8, light(col, .25), 1.6);
  windows(g, x, base - h + 22, w, h - 40, Math.max(2, Math.round(w / 46)), Math.max(1, Math.round(h / 66)), lit, rnd);
}
function pine(g, x, base, h, col) {
  box(g, x - 4, base - h * .22, 8, h * .22, shade(col, .45), 1.5);
  for (let i = 0; i < 4; i++) {
    const y = base - h * .16 - i * h * .2, w = h * .26 * (1 - i * .18);
    ink(g, [[x - w, y], [x, y - h * .32], [x + w, y], [x, y - h * .05]], i % 2 ? col : shade(col, .12), 1.8, (x + i) | 0, 3);
  }
}
function birch(g, x, base, h, rnd) {
  g.save();
  g.translate(x,base);
  g.scale(1,h/240);
  const lean=rnd()*16-8;
  const axis=y=>lean*y/240+3*Math.sin(y/38);
  const width=y=>7-y*.026;
  const bark='#382c31';
  const trunk=(side)=>Array.from({length:24},(_,i)=>[axis(i*10)+side*width(i*10),-i*10]);
  const outline=trunk(-1).concat(trunk(1).reverse());
  g.beginPath();
  for(const [a,b] of outline) g.lineTo(a,b);
  g.closePath(); g.fillStyle='#fff5de'; g.fill();
  g.save(); g.clip();
  for(let y=4;y<216;y+=8+rnd()*10){
    const d=rnd()<.5?-1:1, a=axis(y)+d*width(y);
    line(g,a,-y,a-d*width(y)*(.4+rnd()),-y-1.6,bark,1+rnd()*2);
  }
  g.restore();g.strokeStyle=bark;g.lineWidth=1.6;
  g.beginPath();for(const [a,b] of outline)g.lineTo(a,b);g.closePath();g.stroke();
  const leaves=[];
  for(let i=0;i<10;i++){
    const d=i%2?1:-1, y=88+i*13+rnd()*7;
    const a=axis(y), reach=(52-i*3)*( .78+rnd()*.36);
    const b=a+d*reach, c=-y-34-rnd()*12+i*1.6;
    g.beginPath();g.moveTo(a,-y);g.quadraticCurveTo(a+d*reach*.52,c-5,b,c);
    g.strokeStyle=bark;g.lineWidth=2.3-i*.11;g.stroke();
    for(let j=0;j<3;j++){
      const tx=b-d*j*reach*.26,ty=c+j*j*2;
      const ex=tx+d*(8+rnd()*6),ey=ty+(j===1?-15:13+rnd()*12);
      g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(ex,ty-6,ex,ey);g.lineWidth=1.3;g.stroke();
      leaves.push([ex,(ty+ey)/2]);
    }
  }
  leaves.push([axis(230),-234]);
  for(const [a,b] of leaves){
    ellipse(g,a,b,12,16,'#bd691e',0,.2);
    for(let k=0;k<14;k++){
      const angle=k*2.4,r=Math.sqrt(rnd());
      const dx=Math.cos(angle)*15*r,dy=Math.sin(angle)*20*r;
      ellipse(g,a+dx,b+dy,4+rnd()*3,3+rnd()*2,
        dy+rnd()*12<0?'#ffcd57':rnd()<.55?'#e89b2a':'#d57c22',0,angle);
    }
  }
  g.restore();
}
function izba(g, x, base, s, rnd, lit) {
  const w = 170 * s, h = 92 * s;
  // Paint chimney behind the roof, with enough overlap on both edges.
  rrect(g,x+w*.66,base-h-96*s,18*s,75*s,0,'#91543b',2);
  box(g, x, base - h, w, h, '#7a5034', 2.6);
  for (let i = 1; i < 6; i++) line(g, x, base - h + i * h / 6, x + w, base - h + i * h / 6, '#4e3020', 2);
  for (let i = 0; i < 6; i++) { circle(g, x, base - h + i * h / 6 + h / 12, h / 13, '#a0744c', 1.6); circle(g, x + w, base - h + i * h / 6 + h / 12, h / 13, '#a0744c', 1.6); }
  ink(g, [[x - 18 * s, base - h], [x + w / 2, base - h - 78 * s], [x + w + 18 * s, base - h]], '#5a3a2a', 2.6, x | 0);
  ink(g, [[x - 24 * s, base - h + 3], [x + w / 2, base - h - 90 * s], [x + w + 24 * s, base - h + 3], [x + w + 12 * s, base - h + 3], [x + w / 2, base - h - 76 * s], [x - 12 * s, base - h + 3]], '#e9e6de', 2, (x | 0) + 1);
  circle(g, x + w / 2, base - h - 30 * s, 11 * s, lit ? '#ffd978' : '#2c201c', 2);
  for (const wx of [.14, .58]) {
    const X = x + w * wx, Y = base - h * .76, ww = w * .27, hh = h * .46;
    box(g, X - 6 * s, Y - 6 * s, ww + 12 * s, hh + 12 * s, '#d9e4e6', 2);
    ink(g, [[X - 8 * s, Y - 6 * s], [X + ww / 2, Y - 22 * s], [X + ww + 8 * s, Y - 6 * s]], '#d9e4e6', 2, X | 0);
    box(g, X, Y, ww, hh, lit ? '#ffd978' : '#241a1a', 1.8);
    line(g, X + ww / 2, Y, X + ww / 2, Y + hh, INK, 2); line(g, X, Y + hh * .4, X + ww, Y + hh * .4, INK, 2);
  }
}
function pylon(g, x, base, h, col, lw = 2.4) {
  const w = h * .17;
  line(g, x - w, base, x - 6, base - h, col, lw); line(g, x + w, base, x + 6, base - h, col, lw);
  for (let i = 0; i < 7; i++) {
    const a = i / 7, b = (i + 1) / 7;
    const xa = lerp(w, 6, a), xb = lerp(w, 6, b);
    line(g, x - xa, base - h * a, x + xb, base - h * b, col, lw * .6);
    line(g, x + xa, base - h * a, x - xb, base - h * b, col, lw * .6);
  }
  for (const k of [.78, .9, 1]) { line(g, x - w * 1.5, base - h * k, x + w * 1.5, base - h * k, col, lw); for (const d of [-1, 1]) line(g, x + d * w * 1.5, base - h * k, x + d * w * 1.5, base - h * k + 10, col, lw); }
}
function brickWall(g, col, mortar, y0, rnd) {
  g.fillStyle = col; g.fillRect(0, y0, TW, LH - y0);
  for (let y = y0; y < LH; y += 22) for (let x = ((y / 22) % 2) * 26 - 52; x < TW; x += 52) {
    g.fillStyle = alpha(rnd() < .5 ? '#2a0e08' : '#ffc890', .06 + rnd() * .1);
    g.fillRect(x + 2, y + 2, 48, 18);
    g.strokeStyle = alpha(mortar, .35); g.lineWidth = 1.5; g.strokeRect(x, y, 52, 22);
  }
}
function archWindow(g, x, y, w, h, sky1, sky2) {
  const path = () => { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); };
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, sky1); gr.addColorStop(1, sky2);
  path(); g.fillStyle = gr; g.fill(); g.lineWidth = 9; g.strokeStyle = '#3a2418'; g.stroke(); g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke();
  for (let i = 1; i < 4; i++) line(g, x + i * w / 4, y + 10, x + i * w / 4, y + h, '#3a2418', 4);
  for (let j = y + w / 2; j < y + h; j += 52) line(g, x, j, x + w, j, '#3a2418', 4);
}
function skyline(g, rnd, wrap, col, hmin, hmax, n) {
  for (let i = 0; i < n; i++) {
    const x = i * TW / n + rnd() * 30, w = 60 + rnd() * 80, h = hmin + rnd() * (hmax - hmin);
    const chimney = rnd() < .3, roof = rnd();
    wrap(x, w + 20, X => {
      box(g, X, LH - h, w, h, col, 0);
      if (roof < .4) ink(g, [[X - 4, LH - h + 2], [X + w / 2, LH - h - 28], [X + w + 4, LH - h + 2]], col, 0);
      if (chimney) box(g, X + w * .7, LH - h - 56, 12, 58, col, 0);
      g.fillStyle = 'rgba(255,220,140,.35)';
      for (let k = 0; k < 6; k++) g.fillRect(X + 10 + (k % 3) * (w / 3.4), LH - h + 16 + Math.floor(k / 3) * 26, 6, 10);
    });
  }
}

/* ---------- темы ---------- */
const THEMES = {
  petersburg: {
    sky: ['#3b2a52', '#a2485a', '#e98a4e', '#f7cf86'], sun: { x: .72, y: .36, r: 52, c: '#ffe2a0' },
    clouds: ['#f4a97a', 7], ground: '#5a4a48', top: '#8a7a70', plat: 'wood', fx: 'dust', light: '#ffb060',
    far(g, rnd, wrap) {
      skyline(g, rnd, wrap, '#7a4560', 110, 190, 18);
      const spire = X => { box(g, X - 40, LH - 220, 80, 220, '#6e3c5a', 0); box(g, X - 14, LH - 320, 28, 105, '#6e3c5a', 0); ink(g, [[X - 14, LH - 320], [X, LH - 470], [X + 14, LH - 320]], '#e0a85a', 1.5); line(g, X, LH - 470, X, LH - 492, '#e0a85a', 3); };
      const dome = X => { box(g, X - 90, LH - 230, 180, 230, '#73405c', 0); box(g, X - 46, LH - 300, 92, 75, '#73405c', 0); g.fillStyle = '#d9974e'; g.beginPath(); g.ellipse(X, LH - 298, 52, 64, 0, Math.PI, TAU); g.fill(); box(g, X - 8, LH - 385, 16, 28, '#d9974e', 0); line(g, X, LH - 385, X, LH - 408, '#e0a85a', 3); for (let i = -3; i <= 3; i++) box(g, X + i * 13 - 3, LH - 292, 6, 58, '#a9637a', 0); };
      wrap(330, 140, spire); wrap(1150, 180, dome);
      haze(g, '#e98a4e', .28);
    },
    mid(g, rnd, wrap) {
      const cols = ['#b5654a', '#c9924f', '#8a5a66', '#b08a70', '#9c4f45'];
      let x = 0, i = 0;
      while (x < TW - 120) { const w = 150 + rnd() * 100, h = 180 + rnd() * 110; house(g, x, LH - 75, Math.min(w, TW - x - 20), h, cols[i++ % cols.length], '#4a3440', rnd, .35); x += w + 6 + rnd() * 30; }
      grain(g, 4);
      /* Нева */
      const gr = g.createLinearGradient(0, LH - 78, 0, LH);
      gr.addColorStop(0, '#d98a62'); gr.addColorStop(.4, '#7a5570'); gr.addColorStop(1, '#3d3352');
      g.fillStyle = gr; g.fillRect(0, LH - 76, TW, 76);
      for (let k = 0; k < 160; k++) line(g, rnd() * TW, LH - 70 + rnd() * 64, rnd() * TW * .02 + rnd() * TW, LH - 70 + rnd() * 64, 'rgba(255,220,170,0)', 1);
      for (let k = 0; k < 190; k++) { const lx = rnd() * TW, ly = LH - 70 + rnd() * 64; line(g, lx, ly, lx + 8 + rnd() * 28, ly, alpha('#ffd9a0', .15 + rnd() * .35), 2); }
      box(g, 0, LH - 84, TW, 10, '#6a5358', 2);
    },
    near(g, rnd, wrap) {
      for (let x = 0; x < TW; x += 40) wrap(x, 20, X => { line(g, X, LH - 8, X, LH - 52, '#2a2024', 4); circle(g, X, LH - 30, 7, null, 2.2); });
      line(g, 0, LH - 52, TW, LH - 52, '#2a2024', 7); line(g, 0, LH - 10, TW, LH - 10, '#2a2024', 6);
      for (let x = 120; x < TW; x += 400) wrap(x, 60, X => { box(g, X - 14, LH - 66, 28, 66, '#8a747a', 2.4); line(g, X, LH - 66, X, LH - 200, '#2a2024', 8); line(g, X - 20, LH - 182, X + 20, LH - 182, '#2a2024', 4); circle(g, X, LH - 214, 16, '#ffe9a8', 2.6); ink(g, [[X - 12, LH - 228], [X, LH - 242], [X + 12, LH - 228]], '#2a2024', 2); });
      haze(g, '#5a3050', .14);
    },
  },

  works: {
    indoor: true, sky: ['#23130f', '#3a1f16', '#4a281a', '#5a3020'], ground: '#43302a', top: '#6e5546', plat: 'iron', fx: 'sparks', light: '#ff9a40',
    far(g, rnd, wrap) {
      brickWall(g, '#7a3c2a', '#e0a878', 0, rnd);
      for (let x = 90; x < TW; x += 320) wrap(x, 180, X => archWindow(g, X, LH - 530, 150, 350, '#f7c06a', '#c9603a'));
      for (let x = 30; x < TW; x += 320) wrap(x, 40, X => box(g, X, 0, 30, LH, '#4a2418', 2.4));
      g.fillStyle = 'rgba(30,10,8,.28)'; g.fillRect(0, 0, TW, LH);
      for (let x = 90; x < TW; x += 320) { const gr = g.createLinearGradient(x, LH - 420, x - 130, LH); gr.addColorStop(0, 'rgba(255,200,110,.3)'); gr.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, LH - 440); g.lineTo(x + 150, LH - 440); g.lineTo(x + 40, LH); g.lineTo(x - 180, LH); g.fill(); }
    },
    mid(g, rnd, wrap) {
      for (const y of [LH - 560, LH - 520]) { box(g, 0, y, TW, 14, '#5a4a44', 2.2); for (let x = 60; x < TW; x += 190) box(g, x, y - 4, 14, 22, '#8a7a6a', 1.8); }
      for (let x = 180; x < TW; x += 530) wrap(x, 170, X => {
        box(g, X - 110, LH - 72, 220, 72, '#54403a', 2.6);
        box(g, X - 70, LH - 180, 40, 110, '#6a5248', 2.4);
        rrect(g, X + 10, LH - 150, 130, 78, 34, '#4f6660', 2.8);
        for (let i = 0; i < 5; i++) line(g, X + 30 + i * 22, LH - 146, X + 30 + i * 22, LH - 76, '#2e403c', 4);
      });
      grain(g, 8); haze(g, '#3a1a10', .25);
    },
    near(g, rnd, wrap) {
      for (let x = 60; x < TW; x += 370) wrap(x, 90, X => { line(g, X, 0, X, LH - 370 + rnd() * 40, '#1e1210', 4); ink(g, [[X - 26, LH - 345], [X - 10, LH - 372], [X + 10, LH - 372], [X + 26, LH - 345]], '#3a2a22', 2.6, X | 0); circle(g, X, LH - 338, 9, '#ffe09a', 2); glow(g, X, LH - 335, 110, '#ffc060', .35); });
      for (let x = 0; x < TW; x += 64) wrap(x, 10, X => line(g, X, LH - 44, X, LH, '#2a1a16', 6));
      line(g, 0, LH - 44, TW, LH - 44, '#2a1a16', 7);
    },
    dyn(g, camX, t, V) {
      for (let k = -1; k < 6; k++) {
        const x = k * 640 + 330 - camX * .55; if (x < -200 || x > V.w + 200) continue;
        g.save(); g.translate(x, V.gy - 175); g.rotate(t * (k % 2 ? 1.3 : -1.1));
        circle(g, 0, 0, 100, null, 0); g.strokeStyle = INK; g.lineWidth = 22; g.stroke(); g.strokeStyle = '#6e4a36'; g.lineWidth = 16; g.stroke();
        for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); limb(g, [[0, 0], [94, 0]], 9, '#8a6248'); }
        circle(g, 0, 0, 18, '#c99a52'); g.restore();
        line(g, x, V.gy - 275, x + 270, V.gy - 140, '#2a1a12', 7);
      }
    },
  },

  village: {
    dyn(g,camX,t,V){
      const offset=-((camX*.42)%TW+TW)%TW;
      g.save();
      for(let tile=offset-TW;tile<V.w+TW;tile+=TW){
        for(let house=70;house<TW;house+=390){
          const x=tile+(house+170*.66+9)*(TW+1)/TW;
          if(x<-85||x>V.w+30)continue;
          for(let k=0;k<3;k++){
            const age=(t+house*.013+8-k*.48)%8;
            if(age>3.7)continue;
            const u=age/3.7, r=3+u*13;
            const cx=x+u*u*48+Math.sin(age*3+k)*u*5,cy=V.gy-236-79*u;
            const mist=g.createRadialGradient(cx,cy,0,cx,cy,r);
            mist.addColorStop(0,'rgba(255,244,227,.64)');mist.addColorStop(1,'rgba(245,237,228,0)');
            g.globalAlpha=Math.min(1,u*10)*(1-u*u);
            g.fillStyle=mist;g.fillRect(cx-r,cy-r,r*2,r*2);
          }
        }
      }
      g.restore();
    },
    sky: ['#1c2546', '#4a4a72', '#b7707a', '#efb27c'], sun: { x: .2, y: .55, r: 34, c: '#ffd9a8' },
    clouds: ['#8a6a8c', 6], ground: '#4a3a2e', top: '#e4e0da', plat: 'wood', fx: 'snow', light: '#ffc870',
    far(g, rnd, wrap) {
      g.fillStyle = '#6a5a7a'; g.beginPath(); g.moveTo(0, LH);
      for (let x = 0; x <= TW; x += 40) g.lineTo(x, LH - 130 - Math.sin(x / TW * TAU * 2) * 40);
      g.lineTo(TW, LH); g.fill();
      for (let i = 0; i < 90; i++) { const x = rnd() * TW; wrap(x, 30, X => pine(g, X, LH - 105 - Math.sin(x / TW * TAU * 2) * 40, 50 + rnd() * 40, '#4a3f62')); }
      wrap(1050, 120, X => { box(g, X - 40, LH - 260, 80, 130, '#c9b8b8', 2); box(g, X - 14, LH - 320, 28, 62, '#c9b8b8', 2); ink(g, [[X - 22, LH - 320], [X - 26, LH - 346], [X, LH - 374], [X + 26, LH - 346], [X + 22, LH - 320]], '#4a6a8a', 2); line(g, X, LH - 374, X, LH - 398, '#e8c060', 3); line(g, X - 7, LH - 390, X + 7, LH - 390, '#e8c060', 3); });
      haze(g, '#b7707a', .22);
    },
    mid(g, rnd, wrap) {
      g.fillStyle = '#cfcad6'; g.fillRect(0, LH - 66, TW, 66);
      for (let x = 70; x < TW; x += 390) wrap(x, 220, X => izba(g, X, LH - 48, 1, rnd, false));
      for (let x = 310; x < TW; x += 390) wrap(x, 90, X => {
        birch(g, X, LH - 40, 210 + RNG(x+75)() * 60, RNG(x+2051));
        ellipse(g,X+5,LH-38,29,4,"#aba6b9",0);
        ellipse(g,X-4,LH-40,19,5,"#f6f2ec",0);
        ellipse(g,X+10,LH-40,11,3,"#ebe7ef",0);
      });
      grain(g, 12); haze(g, '#4a3a62', .2);
    },
    near(g, rnd, wrap) {
      for (let x = 0; x < TW; x += 34) wrap(x, 30, X => { if ((X % 530) < 380) ink(g, [[X, LH], [X + 1, LH - 46], [X + 7, LH - 56], [X + 13, LH - 45], [X + 12, LH]], '#6a4a34', 2, X | 0, 2); });
      for (let x = 0; x < TW; x += 530) { line(g, x, LH - 34, x + 390, LH - 34, '#5a3a28', 6); }
    },
  },

  volkhov: {
    sky: ['#4a6a86', '#86a4b0', '#c8c9b8', '#eed9a8'], sun: { x: .8, y: .3, r: 40, c: '#fff0c8' },
    clouds: ['#f0e8da', 8], ground: '#54483a', top: '#8a8a62', plat: 'wood', fx: 'dust', light: '#ffe0a0',
    far(g, rnd, wrap) {
      for (let i = 0; i < 130; i++) { const x = rnd() * TW; wrap(x, 30, X => pine(g, X, LH - 130 + rnd() * 20, 70 + rnd() * 60, '#4a6a5a')); }
      box(g, 0, LH - 140, TW, 140, '#4a6a5a', 0);
      haze(g, '#c8c9b8', .4);
    },
    mid(g, rnd, wrap) {
      /* плотина */
      box(g, 0, LH - 210, TW, 210, '#b6a894', 2.6);
      for (let x = 0; x < TW; x += 100) {
        box(g, x + 4, LH - 232, 26, 232, '#c8bca6', 2.4);
        const gr = g.createLinearGradient(0, LH - 190, 0, LH);
        gr.addColorStop(0, '#d8eef0'); gr.addColorStop(1, '#6a9aa8');
        g.fillStyle = gr; g.fillRect(x + 36, LH - 190, 58, 190);
        for (let k = 0; k < 16; k++) line(g, x + 40 + rnd() * 50, LH - 185 + rnd() * 120, x + 40 + rnd() * 50, LH - 90 + rnd() * 80, 'rgba(255,255,255,.55)', 2);
        box(g, x + 36, LH - 208, 58, 22, '#5a4a40', 2.2);
      }
      box(g, 0, LH - 246, TW, 16, '#8a7a66', 2.4);
      wrap(520, 260, X => { box(g, X, LH - 370, 240, 125, '#b5694a', 2.6); ink(g, [[X - 10, LH - 370], [X + 120, LH - 420], [X + 250, LH - 370]], '#5a4644', 2.4); windows(g, X, LH - 358, 240, 100, 5, 1, .5, rnd); });
      wrap(1200, 180, X => { line(g, X, LH - 246, X, LH - 470, '#4a3a2c', 9); line(g, X - 30, LH - 450, X + 150, LH - 450, '#4a3a2c', 7); line(g, X, LH - 500, X + 150, LH - 450, INK, 2); line(g, X, LH - 500, X, LH - 450, '#4a3a2c', 7); line(g, X + 130, LH - 448, X + 130, LH - 340, INK, 2); box(g, X + 112, LH - 342, 36, 24, '#8a6a44', 2); });
      grain(g, 14); haze(g, '#86a4b0', .18);
    },
    near(g, rnd, wrap) {
      for (let x = 80; x < TW; x += 330) wrap(x, 100, X => { for (let i = 0; i < 3; i++) box(g, X + i * 4, LH - 18 - i * 18, 80 - i * 8, 17, i % 2 ? '#8a6a44' : '#9a7a50', 2.2); line(g, X + 130, LH, X + 130, LH - 170, '#5a4028', 7); ink(g, [[X + 133, LH - 170], [X + 200, LH - 160], [X + 190, LH - 140], [X + 204, LH - 122], [X + 133, LH - 128]], '#b83b2e', 2.4, X | 0, 4); });
    },
    dyn(g, camX, t, V) {
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3;
      for (let k = -1; k < 24; k++) {
        const x = k * 100 + 65 - ((camX * .45) % 100);
        for (let i = 0; i < 4; i++) { const y = V.gy - 180 + ((t * 260 + i * 47 + k * 31) % 160); line(g, x - 16 + i * 10, y, x - 16 + i * 10, y + 18, 'rgba(255,255,255,.55)', 2.5); }
        circle(g, x + Math.sin(t * 3 + k) * 8, V.gy - 6, 17 + Math.sin(t * 5 + k) * 4, 'rgba(240,250,250,.55)', 0);
      }
    },
  },

  obninsk: {
    sky: ['#3d6f9c', '#7aa8c4', '#bcd4cc', '#e8e2c0'], sun: { x: .18, y: .25, r: 36, c: '#fff4cc' },
    clouds: ['#f6f4ea', 9], ground: '#5c5a44', top: '#8da356', plat: 'iron', fx: 'petals', light: '#fff0b0',
    far(g, rnd, wrap) {
      box(g, 0, LH - 120, TW, 120, '#53806a', 0);
      for (let i = 0; i < 170; i++) { const x = rnd() * TW; wrap(x, 30, X => pine(g, X, LH - 100 + rnd() * 30, 80 + rnd() * 80, rnd() < .5 ? '#4a7a62' : '#5a8a66')); }
      haze(g, '#bcd4cc', .35);
    },
    mid(g, rnd, wrap) {
      wrap(250, 520, X => {
        box(g, X, LH - 250, 420, 250, '#e2d3b0', 2.8);
        box(g, X + 30, LH - 320, 190, 72, '#d6c49c', 2.6);
        box(g, X - 8, LH - 258, 436, 14, '#b39a74', 2);
        for (let i = 0; i < 7; i++) box(g, X + 24 + i * 56, LH - 215, 30, 90, '#5a7288', 2.2);
        for (let i = 0; i < 7; i++) line(g, X + 39 + i * 56, LH - 215, X + 39 + i * 56, LH - 125, INK, 1.6);
        box(g, X + 180, LH - 90, 60, 90, '#6a4a36', 2.4);
        ink(g, [[X + 330, LH - 250], [X + 340, LH - 500], [X + 372, LH - 500], [X + 382, LH - 250]], '#b5664c', 2.8, 66);
        for (let i = 0; i < 3; i++) box(g, X + 336 + i, LH - 470 + i * 70, 40 - i * 2, 14, '#e9e2d0', 1.8);
      });
      wrap(1100, 420, X => {
        house(g, X, LH, 300, 170, '#d9b98a', '#7a4a3a', rnd, .2);
        box(g, X + 24, LH - 236, 252, 40, '#b83b2e', 2.4);
        g.fillStyle = '#fff3d0'; g.font = 'bold 22px ComicG'; g.textAlign = 'center'; g.fillText('МИРНЫЙ АТОМ', X + 150, LH - 209);
      });
      grain(g, 16);
    },
    near(g, rnd, wrap) {
      for (let x = 0; x < TW; x += 280) wrap(x + 40, 100, X => { birch(g, X, LH, 170 + RNG(x+95)() * 50, RNG(x+4021)); });
      for (let x = 0; x < TW; x += 18) line(g, x + rnd() * 12, LH, x + rnd() * 20 - 4, LH - 8 - rnd() * 18, '#6a8a44', 3);
    },
  },

  dispatch: {
    indoor: true, sky: ['#0a1220', '#101c30', '#14243a', '#182a42'], ground: '#1d2a3c', top: '#4a6480', plat: 'steel', fx: 'motes', light: '#5ac8ff',
    far(g, rnd, wrap) {
      g.fillStyle = '#16263c'; g.fillRect(0, 0, TW, LH);
      for (let x = 0; x < TW; x += 40) line(g, x, 0, x, LH, 'rgba(130,180,220,.07)', 1);
      for (let y = 0; y < LH; y += 40) line(g, 0, y, TW, y, 'rgba(130,180,220,.07)', 1);
      /* мнемощит */
      wrap(80, 800, X => {
        box(g, X, LH - 500, 760, 330, '#0b1626', 3);
        const pts = []; for (let i = 0; i < 17; i++) pts.push([X + 50 + rnd() * 660, LH - 470 + rnd() * 265]);
        for (let i = 0; i < pts.length - 1; i++) { const c = ['#4ad1ff', '#ffcc4a', '#5ae08a', '#ff6a5a'][i % 4]; line(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i][1], c, 3); line(g, pts[i + 1][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c, 3); }
        for (const p of pts) { circle(g, p[0], p[1], 8, '#e8f4ff', 2); glow(g, p[0], p[1], 30, '#7ad0ff', .45); }
        g.fillStyle = '#cfe8ff'; g.font = 'bold 20px ComicG'; g.textAlign = 'left'; g.fillText('ЕЭС РОССИИ · 50,00 Гц', X + 22, LH - 472);
      });
      /* окно в зимнюю ночь */
      wrap(1000, 520, X => {
        box(g, X, LH - 510, 470, 360, '#0e1c3a', 3);
        for (let i = 0; i < 90; i++) circle(g, X + rnd() * 470, LH - 500 + rnd() * 180, rnd() * 1.6, '#fff', 0);
        for (let i = 0; i < 11; i++) { const bw = 34 + rnd() * 30, bh = 70 + rnd() * 140, bx = X + i * 42; box(g, bx, LH - 150 - bh, Math.min(bw, X + 470 - bx), bh, '#1c2c4c', 0); for (let k = 0; k < 18; k++) if (rnd() < .45) { g.fillStyle = '#ffd87a'; g.fillRect(bx + 5 + (k % 3) * 11, LH - 140 - bh + Math.floor(k / 3) * 17, 5, 8); } }
        for (let i = 1; i < 4; i++) line(g, X + i * 118, LH - 510, X + i * 118, LH - 150, '#31486a', 7);
      });
      box(g, 0, LH - 130, TW, 130, '#1a2a40', 2.6);
      for (let x = 0; x < TW; x += 160) box(g, x + 14, LH - 116, 132, 100, '#21344e', 1.6);
      grain(g, 18, 300, .05);
    },
    mid(g, rnd, wrap) {
      for (let x = 60; x < TW; x += 310) wrap(x, 230, X => {
        box(g, X, LH - 62, 220, 14, '#3a4e6a', 2.4); box(g, X + 16, LH - 48, 12, 48, '#2a3a52', 2); box(g, X + 190, LH - 48, 12, 48, '#2a3a52', 2);
        for (let i = 0; i < 2; i++) { const mx = X + 24 + i * 96; box(g, mx, LH - 128, 80, 54, '#0c1420', 2.6); for (let k = 0; k < 5; k++) line(g, mx + 8, LH - 118 + k * 9, mx + 20 + rnd() * 50, LH - 118 + k * 9, ['#4ad1ff', '#5ae08a', '#ffcc4a'][k % 3], 2.4); line(g, mx + 40, LH - 74, mx + 40, LH - 62, INK, 6); glow(g, mx + 40, LH - 100, 70, '#4ab8ff', .22); }
      });
    },
    near() {},
    dyn(g, camX, t, V) {
      for (let k = -1; k < 4; k++) {
        const x = k * TW + 80 - camX * .2;
        for (let i = 0; i < 9; i++) if (Math.sin(t * 2.3 + i * 2.1 + k) > .2) { const px = x + 60 + (i * 83) % 650, py = V.gy - 470 + (i * 57) % 260; if (px > -20 && px < V.w + 20) glow(g, px, py, 16, i % 3 ? '#6adcff' : '#ffd060', .9); }
      }
    },
  },

  steppe: {
    sky: ['#2a5670', '#5a9a92', '#cbd08a', '#f6c46a'], sun: { x: .64, y: .55, r: 48, c: '#ffe59a' },
    clouds: ['#f4e6c0', 6], ground: '#5a4c30', top: '#b59a3e', plat: 'steel', fx: 'petals', light: '#ffd060',
    far(g, rnd, wrap) {
      for (const [amp, base, col] of [[30, 170, '#7aa070'], [22, 110, '#94a85e']]) {
        g.fillStyle = col; g.beginPath(); g.moveTo(0, LH);
        for (let x = 0; x <= TW; x += 20) g.lineTo(x, LH - base - Math.sin(x / TW * TAU * 3 + base) * amp);
        g.lineTo(TW, LH); g.fill();
      }
      for (let x = 60; x < TW; x += 260) pylon(g, x, LH - 120, 120, '#4a5a58', 1.6);
      haze(g, '#cbd08a', .2);
    },
    mid(g, rnd, wrap) {
      g.fillStyle = '#8a8a44'; g.fillRect(0, LH - 60, TW, 60);
      for (let x = 30; x < TW; x += 200) wrap(x, 170, X => {
        for (let i = 0; i < 2; i++) { const px = X + i * 84; line(g, px + 40, LH - 50, px + 40, LH - 85, '#3a3a38', 5); ink(g, [[px, LH - 70], [px + 20, LH - 128], [px + 92, LH - 128], [px + 72, LH - 70]], '#24466e', 2.4, px | 0, .5); for (let k = 1; k < 4; k++) line(g, px + k * 18, LH - 70, px + 20 + k * 18, LH - 128, '#7ab0e0', 1.4); line(g, px + 10, LH - 99, px + 82, LH - 99, '#7ab0e0', 1.4); }
      });
      grain(g, 20);
    },
    near(g, rnd) {
      for (let i = 0; i < 260; i++) { const x = rnd() * TW; line(g, x, LH, x + rnd() * 22 - 6, LH - 12 - rnd() * 30, rnd() < .5 ? '#c9a844' : '#8a8a3a', 3); }
      for (let i = 0; i < 40; i++) { const x = rnd() * TW, y = LH - 16 - rnd() * 18; line(g, x, LH, x, y, '#6a7a34', 2); circle(g, x, y, 5, rnd() < .5 ? '#f0e8d8' : '#d9583a', 1.4); }
    },
    dyn(g, camX, t, V) {
      for (let k = -1; k < 14; k++) {
        const x = k * 420 + 200 - camX * .3; if (x < -180 || x > V.w + 180) continue;
        const h = 260 + (k % 3) * 46, y = V.gy - 90 - h;
        ink(g, [[x - 9, V.gy - 80], [x - 3, y], [x + 3, y], [x + 9, V.gy - 80]], '#e8ece6', 2, k + 70, .5);
        g.save(); g.translate(x, y); g.rotate(t * 1.3 + k * 1.7);
        for (let b = 0; b < 3; b++) { g.rotate(TAU / 3); ink(g, [[0, -5], [96, -3], [34, 11], [6, 7]], '#f4f6f0', 1.8, b, .6); }
        circle(g, 0, 0, 8, '#c8d0cc', 2); g.restore();
      }
    },
  },

  substation: {
    sky: ['#141726', '#2c2c42', '#584450', '#9a6048'], clouds: ['#2a2638', 14], ground: '#2e2a28', top: '#66605a', plat: 'iron', fx: 'rain', light: '#ff8a50',
    far(g, rnd, wrap) {
      g.fillStyle = '#2e2438'; g.fillRect(0, LH - 90, TW, 90);
      for (let x = 100; x < TW; x += 320) pylon(g, x, LH - 80, 280 + rnd() * 70, '#342a40', 2.4);
      for (let k = 0; k < 3; k++) for (let x = 100; x < TW; x += 320) { g.beginPath(); g.moveTo(x, LH - 300 - k * 30); g.quadraticCurveTo(x + 160, LH - 250 - k * 30, x + 320, LH - 300 - k * 30); g.strokeStyle = '#342a40'; g.lineWidth = 1.5; g.stroke(); }
      haze(g, '#9a6048', .2);
    },
    mid(g, rnd, wrap) {
      for (let x = 40; x < TW; x += 270) wrap(x, 220, X => {
        for (const dx of [0, 180]) { box(g, X + dx, LH - 260, 12, 260, '#54484a', 2.2); }
        box(g, X - 10, LH - 270, 212, 14, '#54484a', 2.2);
        for (let i = 0; i < 3; i++) { const ix = X + 36 + i * 60; line(g, ix, LH - 256, ix, LH - 236, INK, 3); for (let k = 0; k < 4; k++) ellipse(g, ix, LH - 232 + k * 10, 10, 4.5, '#7a9a94', 1.8); }
        rrect(g, X + 40, LH - 130, 110, 110, 8, '#5a5650', 2.6);
        for (let i = 0; i < 6; i++) line(g, X + 52 + i * 17, LH - 118, X + 52 + i * 17, LH - 34, '#34302c', 5);
        for (let i = 0; i < 3; i++) { line(g, X + 56 + i * 38, LH - 130, X + 56 + i * 38, LH - 160, '#a86a44', 8); circle(g, X + 56 + i * 38, LH - 164, 7, '#c99a52', 2); }
        blotches(g, X + 40, LH - 130, 110, 110, '#b5562a', 14, X | 0, 12, .25);
      });
      grain(g, 22); haze(g, '#2c2c42', .18);
    },
    near(g, rnd) {
      for (let x = 0; x < TW; x += 40) { line(g, x, LH, x, LH - 62, '#1a1618', 4); }
      for (let y = 0; y < 3; y++) line(g, 0, LH - 16 - y * 20, TW, LH - 16 - y * 20, '#1a1618', 2.4);
      for (let x = 200; x < TW; x += 520) { box(g, x, LH - 92, 46, 40, '#e6c23a', 2.4); line(g, x + 26, LH - 86, x + 18, LH - 70, INK, 3); line(g, x + 18, LH - 70, x + 30, LH - 72, INK, 3); line(g, x + 30, LH - 72, x + 22, LH - 58, INK, 3); }
    },
  },

  tokamak: {
    indoor: true, sky: ['#0c0820', '#171035', '#221648', '#2c1d58'], ground: '#1c1640', top: '#6a62c8', plat: 'fusion', fx: 'motes', light: '#b070ff',
    far(g, rnd, wrap) {
      g.fillStyle = '#1a1240'; g.fillRect(0, 0, TW, LH);
      for (let x = 0; x < TW; x += 200) { box(g, x + 6, 0, 26, LH, '#241a52', 2); for (let y = 40; y < LH; y += 90) { line(g, x + 32, y, x + 206, y + 60, 'rgba(130,120,220,.18)', 3); line(g, x + 32, y + 60, x + 206, y, 'rgba(130,120,220,.18)', 3); } }
      for (const y of [LH - 540, LH - 470]) box(g, 0, y, TW, 12, '#322468', 2);
      haze(g, '#2c1d58', .25);
    },
    mid(g, rnd, wrap) {
      wrap(520, 640, X => {
        const cx = X + 280, cy = LH - 250;
        glow(g, cx, cy, 340, '#8a5aff', .35);
        ellipse(g, cx, cy, 290, 210, '#453a86', 3);
        ellipse(g, cx, cy, 236, 166, '#2a2262', 3);
        for (let i = 0; i < 18; i++) { const a = i * TAU / 18; g.save(); g.translate(cx + Math.cos(a) * 262, cy + Math.sin(a) * 188); g.rotate(Math.atan2(Math.sin(a) * 290, Math.cos(a) * 210)); rrect(g, -40, -16, 80, 32, 10, i % 2 ? '#b86a3a' : '#d0884a', 2.6); for (let k = -2; k < 3; k++) line(g, k * 13, -15, k * 13, 15, '#6a3420', 3); g.restore(); }
        ellipse(g, cx, cy, 165, 112, '#0e0a26', 3);
        for (let i = 0; i < 8; i++) circle(g, cx - 200 + i * 57, cy + 228, 9, '#8a80d8', 2);
        box(g, cx - 250, LH - 40, 500, 40, '#342a70', 2.6);
      });
      grain(g, 24, 300, .06);
    },
    near(g, rnd, wrap) {
      for (let x = 0; x < TW; x += 90) line(g, x, LH - 40, x, LH, '#0e0a26', 6);
      line(g, 0, LH - 40, TW, LH - 40, '#0e0a26', 7); line(g, 0, LH - 22, TW, LH - 22, '#0e0a26', 3);
    },
    dyn(g, camX, t, V) {
      for (let k = -1; k < 4; k++) {
        const x = k * TW + 800 - camX * .42; if (x < -300 || x > V.w + 300) continue;
        const y = V.gy - 250, p = 1 + Math.sin(t * 5) * .05;
        g.save(); g.globalCompositeOperation = 'lighter';
        for (const [w, c, a] of [[46, '#7a3aff', .22], [24, '#ff6ad0', .35], [8, '#fff0d0', .85]]) {
          g.beginPath(); g.ellipse(x, y, 126 * p, 80 * p, Math.sin(t * 2) * .02, 0, TAU);
          g.strokeStyle = alpha(c, a); g.lineWidth = w; g.stroke();
        }
        glow(g, x, y, 190, '#c060ff', .25 + Math.sin(t * 7) * .05);
        g.restore();
      }
    },
  },

  cryo: {
    indoor: true, sky: ['#061628', '#0c2a46', '#134066', '#1d5a80'], ground: '#1a3048', top: '#bfe8f4', plat: 'fusion', fx: 'snow', light: '#80d8ff',
    far(g, rnd, wrap) {
      g.fillStyle = '#0f2f4c'; g.fillRect(0, 0, TW, LH);
      for (let x = 0; x < TW; x += 160) box(g, x + 3, 0, 154, LH, x % 320 ? '#123652' : '#14405e', 1.4);
      for (let y = 60; y < LH; y += 120) for (let x = 20; x < TW; x += 160) circle(g, x, y, 4, '#2a6488', 1.4);
      haze(g, '#1d5a80', .25);
    },
    mid(g, rnd, wrap) {
      for (let x = 60; x < TW; x += 400) wrap(x, 220, X => {
        rrect(g, X, LH - 400, 150, 380, 70, '#a8cfdc', 3);
        g.fillStyle = 'rgba(20,50,90,.25)'; g.beginPath(); g.roundRect(X + 4, LH - 396, 48, 372, 40); g.fill();
        for (const y of [LH - 320, LH - 200, LH - 90]) box(g, X - 5, y, 160, 14, '#5a8aa4', 2.2);
        box(g, X + 45, LH - 270, 60, 34, '#e8f4f8', 2); g.fillStyle = INK; g.font = 'bold 20px ComicG'; g.textAlign = 'center'; g.fillText('He', X + 75, LH - 246);
        for (let i = 0; i < 22; i++) ellipse(g, X + rnd() * 150, LH - 395 + rnd() * 40, 5 + rnd() * 9, 3 + rnd() * 5, 'rgba(255,255,255,.7)', 0);
      });
      for (const y of [LH - 450, LH - 140]) { limb(g, [[-20, y], [TW + 20, y]], 24, '#7aa8c0'); for (let x = 40; x < TW; x += 130) { box(g, x, y - 18, 16, 36, '#4a7894', 2.2); for (let k = 0; k < 4; k++) line(g, x + 20 + k * 14, y + 14, x + 20 + k * 14, y + 24 + rnd() * 16, '#e0f6ff', 3); } }
      grain(g, 26, 300, .06);
    },
    near(g, rnd, wrap) {
      for (let x = 0; x < TW; x += 260) wrap(x + 30, 60, X => { limb(g, [[X, LH], [X, LH - 90], [X + 60, LH - 90], [X + 60, LH]], 14, '#3a6a8a'); circle(g, X + 30, LH - 90, 15, null, 0); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#d9583a'; g.lineWidth = 3; g.stroke(); });
    },
    dyn(g, camX, t, V) {
      for (let i = 0; i < 16; i++) {
        const x = ((i * 233 - camX * .8) % (V.w + 300) + V.w + 300) % (V.w + 300) - 150;
        const y = V.gy - 10 - Math.sin(t * .7 + i) * 12;
        ellipse(g, x, y, 90 + Math.sin(t + i) * 20, 22, 'rgba(210,240,255,.11)', 0);
      }
    },
  },

  control: {
    indoor: true, sky: ['#0a0718', '#140d2c', '#1c1240', '#2a1850'], ground: '#1a1236', top: '#8a70d8', plat: 'fusion', fx: 'motes', light: '#ff80e0',
    far(g, rnd, wrap) {
      g.fillStyle = '#150f30'; g.fillRect(0, 0, TW, LH);
      wrap(250, 1100, X => {
        rrect(g, X, LH - 520, 980, 350, 40, '#0a0620', 4);
        const cx = X + 490, cy = LH - 345;
        glow(g, cx, cy, 420, '#7a40ff', .4);
        ellipse(g, cx, cy, 390, 140, '#2e2466', 3); ellipse(g, cx, cy, 240, 66, '#0a0620', 3);
        for (let i = 0; i < 14; i++) { const a = i * TAU / 14; ellipse(g, cx + Math.cos(a) * 320, cy + Math.sin(a) * 102, 22, 52, 'rgba(200,120,70,.9)', 2.4, 0); }
        for (let i = 1; i < 5; i++) line(g, X + i * 196, LH - 520, X + i * 196, LH - 170, '#3c2c70', 9);
      });
      for (let x = 0; x < TW; x += 200) box(g, x + 10, LH - 150, 180, 150, '#1e1644', 2);
      grain(g, 28, 250, .05);
    },
    mid(g, rnd, wrap) {
      for (let x = 30; x < TW; x += 270) wrap(x, 200, X => {
        ink(g, [[X, LH], [X + 20, LH - 70], [X + 180, LH - 70], [X + 200, LH]], '#2c2260', 2.6, X | 0);
        for (let i = 0; i < 2; i++) { g.fillStyle = 'rgba(100,220,255,.16)'; g.strokeStyle = 'rgba(140,230,255,.7)'; g.lineWidth = 1.6; g.beginPath(); g.rect(X + 24 + i * 84, LH - 140, 68, 52); g.fill(); g.stroke(); g.beginPath(); for (let k = 0; k <= 8; k++) g.lineTo(X + 30 + i * 84 + k * 7, LH - 112 + Math.sin(k * 1.4 + i) * (6 + rnd() * 8)); g.stroke(); }
        for (let i = 0; i < 6; i++) circle(g, X + 45 + i * 22, LH - 40, 5, ['#5ae08a', '#ffcc4a', '#ff6a8a'][i % 3], 1.6);
      });
    },
    near() {},
    dyn(g, camX, t, V) {
      for (let k = -1; k < 4; k++) {
        const x = k * TW + 740 - camX * .2; if (x < -500 || x > V.w + 500) continue;
        g.save(); g.globalCompositeOperation = 'lighter';
        for (const [w, c, a] of [[40, '#7a3aff', .18], [16, '#ff6ad0', .3], [5, '#fff0d0', .8]]) { g.beginPath(); g.ellipse(x, V.gy - 345, 318, 101, 0, 0, TAU); g.strokeStyle = alpha(c, a * (.85 + Math.sin(t * 6) * .15)); g.lineWidth = w; g.stroke(); }
        g.restore();
      }
    },
  },
};

/* ---------- кэш слоёв ---------- */
const LAYER_CACHE = new Map();
function getLayers(name, q) {
  const key = name + '@' + q;
  if (!LAYER_CACHE.has(key)) {
    const T = THEMES[name];
    if (LAYER_CACHE.size >= 3) LAYER_CACHE.delete(LAYER_CACHE.keys().next().value);
    LAYER_CACHE.set(key, { far: tile(q, T.far, 101), mid: tile(q, T.mid, 202), near: tile(q, T.near, 303) });
  }
  return LAYER_CACHE.get(key);
}

/* V: {w,h,gy} — размер кадра в мировых единицах и экранный уровень земли */
function drawScenery(g, name, q, camX, t, V) {
  const T = THEMES[name], L = getLayers(name, q);
  const top = V.gy - 560;
  const sky = g.createLinearGradient(0, Math.min(0, top), 0, V.gy);
  T.sky.forEach((c, i) => sky.addColorStop(i / (T.sky.length - 1), c));
  g.fillStyle = sky; g.fillRect(0, 0, V.w, V.h);
  if (T.sun) {
    const sx = V.w * T.sun.x, sy = V.gy - 560 * (1 - T.sun.y);
    glow(g, sx, sy, T.sun.r * 5, T.sun.c, .6); circle(g, sx, sy, T.sun.r, T.sun.c, 0);
  }
  if (T.clouds) {
    const [col, n] = T.clouds;
    for (let i = 0; i < n; i++) {
      const span = V.w + 500;
      const x = ((i * 397 + t * (4 + i % 3 * 3) - camX * .05) % span + span) % span - 250;
      cloud(g, x, V.gy - 500 + (i * 83) % 230, .7 + (i % 3) * .35, col, .5);
    }
    for (let y = V.gy - 640, i = 0; y > -40; y -= 150, i++) cloud(g, (i * 311 + t * 5) % (V.w + 200) - 100, y, 1, col, .28);
  }
  if (T.indoor && V.gy > LH) { g.fillStyle = T.sky[0]; g.fillRect(0, 0, V.w, V.gy - LH + 2); }
  const lay = (img, p, dy) => {
    const off = -((camX * p) % TW + TW) % TW;
    for (let x = off; x < V.w; x += TW) g.drawImage(img, x, V.gy - LH + dy, TW + 1, LH);
  };
  lay(L.far, .2, -20);
  if (T.dyn && (name === 'steppe')) T.dyn(g, camX, t, V);
  lay(L.mid, .42, 0);
  if (T.dyn && name !== 'steppe') T.dyn(g, camX, t, V);
  lay(L.near, .72, 4);
}
