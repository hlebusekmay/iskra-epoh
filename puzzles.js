/* ===================== ГОЛОВОЛОМКИ (виртуальный экран 720×440) ===================== */
const PV = { W: 720, H: 440 };
const FONT = 'ComicG, "Comic Sans MS", sans-serif';
function txt(g, s, x, y, size = 18, col = '#fff', al = 'center', bold = true) {
  g.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle';
  g.fillStyle = col; g.fillText(s, x, y);
}
function pBg(g, pal, t) {
  const gr = g.createLinearGradient(0, 0, 0, PV.H); gr.addColorStop(0, pal[0]); gr.addColorStop(1, pal[1]);
  g.fillStyle = gr; g.fillRect(0, 0, PV.W, PV.H);
  g.strokeStyle = 'rgba(255,255,255,.045)'; g.lineWidth = 1;
  for (let x = 0; x < PV.W; x += 36) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, PV.H); g.stroke(); }
  for (let y = 0; y < PV.H; y += 36) { g.beginPath(); g.moveTo(0, y); g.lineTo(PV.W, y); g.stroke(); }
}
function pbtn(g, r, label, down, col = '#e0a23a', fs = 20, dis = false) {
  const off = down ? 3 : 0;
  g.save();
  if (!down) rrect(g, r[0] + 3, r[1] + 4, r[2], r[3], 12, 'rgba(0,0,0,.55)', 0);
  rrect(g, r[0] + off, r[1] + off, r[2], r[3], 12, dis ? '#555' : (down ? light(col, .3) : col), 3);
  txt(g, label, r[0] + off + r[2] / 2, r[1] + off + r[3] / 2 + 1, fs, dis ? '#999' : '#22160f');
  g.restore();
}
const inR = (x, y, r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
const rotMask = (m, k) => { for (let i = 0; i < ((k % 4) + 4) % 4; i++) m = ((m << 1) | (m >> 3)) & 15; return m; };
const wrapPi = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

class Puzzle {
  constructor(o = {}) {
    this.rounds = o.rounds || 1; this.round = 0; this.mistakes = 0; this.time = 0;
    this.ptrs = new Map(); this.msg = ''; this.msgT = 0; this.msgCol = '#fff';
    this.pal = o.pal || ['#1d1712', '#2c211a']; this.done = false; this.flash = 0; this.shake = 0;
    this.roundDelay = 0; this.pendingNext = false; this.quiet = o.quiet;
  }
  say(m, col = '#fff', d = 2.2) { this.msg = m; this.msgT = d; this.msgCol = col; }
  held(r) { for (const p of this.ptrs.values()) if (inR(p.x, p.y, r)) return true; return false; }
  key(...k) { return k.some(c => keys.has(c)); }
  bad(m) { this.mistakes++; this.say(m, '#ff9a8a', 2.6); SFX.play('bad'); this.shake = .35; this.flash = .25; }
  good(m) { this.say(m, '#9af0a8'); SFX.play('ok'); }
  next() { /* переход к следующему раунду */
    this.round++;
    if (this.round >= this.rounds) { this.done = true; SFX.play('win'); return; }
    this.roundDelay = 1.3; this.pendingNext = true;
  }
  tick(dt) {
    this.time += dt; if (this.msgT > 0) this.msgT -= dt; if (this.flash > 0) this.flash -= dt; if (this.shake > 0) this.shake -= dt;
    if (this.pendingNext) { this.roundDelay -= dt; if (this.roundDelay <= 0) { this.pendingNext = false; this.init(); } return false; }
    return !this.done;
  }
  down(x, y, id) { this.ptrs.set(id, { x, y }); if (!this.pendingNext) this.tap(x, y, id); }
  move(x, y, id) { if (this.ptrs.has(id)) { this.ptrs.set(id, { x, y }); this.drag && this.drag(x, y, id); } }
  up(id) { this.ptrs.delete(id); this.release && this.release(id); }
  tap() {}
  score() { return Math.max(3, Math.round(10 - this.mistakes * 1.4)); }
  frame(g) {
    g.save();
    if (this.shake > 0) g.translate((Math.random() - .5) * 8, (Math.random() - .5) * 8);
    this.render(g);
    g.restore();
    if (this.flash > 0) { g.fillStyle = `rgba(255,80,60,${this.flash * .8})`; g.fillRect(0, 0, PV.W, PV.H); }
    if (this.rounds > 1) {
      rrect(g, 12, 10, 140, 30, 15, 'rgba(0,0,0,.55)', 0);
      txt(g, `Раунд ${Math.min(this.round + 1, this.rounds)} из ${this.rounds}`, 82, 26, 15, '#ffe3a0');
    }
    if (this.msgT > 0) {
      g.font = `bold 20px ${FONT}`; const w = g.measureText(this.msg).width + 40;
      rrect(g, PV.W / 2 - w / 2, 56, w, 38, 19, 'rgba(10,8,6,.86)', 0);
      txt(g, this.msg, PV.W / 2, 76, 20, this.msgCol);
    }
    if (this.pendingNext) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, PV.W, PV.H); txt(g, '✓ Раунд пройден', PV.W / 2, PV.H / 2, 40, '#ffe58a'); }
  }
}

/* ---------- 1. Дуговая лампа: удержи зазор между углями ---------- */
class ArcPuzzle extends Puzzle {
  constructor(o) { super({ rounds: 3, pal: ['#14100e', '#2a1c14'], ...o }); this.bL = [30, 366, 220, 58]; this.bR = [470, 366, 220, 58]; this.init(); }
  init() { this.gap = 52; this.prog = 0; this.zone = [26, 22, 18][this.round]; this.t0 = this.time; this.need = 4.5; this.last = ''; }
  update(dt) {
    if (!this.tick(dt)) return;
    const L = this.held(this.bL) || this.key('ArrowLeft', 'KeyA'), R = this.held(this.bR) || this.key('ArrowRight', 'KeyD');
    const k = this.round + 1, t = this.time;
    const wob = 5 * k * (Math.sin(t * 1.9) + .6 * Math.sin(t * 3.7 + 2));
    this.gap += (6 + k * 2 + wob) * dt + ((R ? 1 : 0) - (L ? 1 : 0)) * 42 * dt;
    const inZone = Math.abs(this.gap - 50) < this.zone / 2;
    this.inZone = inZone;
    if (inZone) this.prog += dt; else this.prog = Math.max(0, this.prog - dt * .6);
    if (this.gap < 8) { this.gap = 40; this.prog = 0; this.bad('Короткое замыкание! Угли слиплись'); SFX.play('zap'); }
    else if (this.gap > 94) { this.gap = 48; this.prog = 0; this.bad('Дуга погасла — зазор слишком велик'); }
    if (this.prog >= this.need) { this.good('Ровный «русский свет»!'); this.next(); }
  }
  render(g) {
    pBg(g, this.pal);
    const cx = 340, cy = 190, gp = 14 + this.gap * 1.7, on = this.gap < 94 && this.gap > 8, lit = this.inZone;
    if (on) glow(g, cx, cy, lit ? 190 : 100, lit ? '#ffe9a0' : '#ff7a3a', lit ? .75 : .5);
    for (const s of [-1, 1]) {
      const x0 = cx + s * gp / 2;
      g.save(); g.translate(x0, cy); g.scale(s, 1);
      ink(g, [[0, -11], [-8, -9], [-170, -13], [-170, 13], [-8, 9], [0, 11], [6, 0]], '#4c4c56', 2.8, 4 + (s > 0), .6);
      line(g, -150, -5, -10, -5, '#8a8a98', 3); box(g, -190, -16, 26, 32, '#a07a3c', 2.6);
      g.restore();
    }
    if (on) {
      g.save(); g.globalCompositeOperation = 'lighter';
      const r = RNG(Math.floor(this.time * 24) + 7);
      for (let k = 0; k < (lit ? 3 : 2); k++) {
        g.beginPath(); g.moveTo(cx - gp / 2, cy);
        for (let i = 1; i < 8; i++) g.lineTo(cx - gp / 2 + gp * i / 8, cy + (r() - .5) * (lit ? 18 : 34));
        g.lineTo(cx + gp / 2, cy); g.strokeStyle = lit ? '#fff6c8' : '#ff9a5a'; g.lineWidth = lit ? 4 : 2.4; g.stroke();
      }
      g.restore();
    }
    /* шкала зазора */
    const bx = 640, y0 = 70, y1 = 330;
    rrect(g, bx - 18, y0 - 8, 36, y1 - y0 + 16, 10, '#120d0a', 2.6);
    const zy = v => y1 - v / 100 * (y1 - y0);
    g.fillStyle = 'rgba(80,220,120,.8)'; g.fillRect(bx - 14, zy(50 + this.zone / 2), 28, zy(50 - this.zone / 2) - zy(50 + this.zone / 2));
    const my = zy(clamp(this.gap, 0, 100)); ink(g, [[bx - 26, my - 9], [bx - 8, my], [bx - 26, my + 9]], '#fff', 2, 3, .3);
    txt(g, 'зазор', bx, y1 + 28, 15, '#ffd9a0');
    /* прогресс */
    rrect(g, 160, 18, 400, 20, 10, '#120d0a', 2.4);
    if (this.prog > 0) rrect(g, 162, 20, Math.max(8, 396 * this.prog / this.need), 16, 8, lit ? '#7be08a' : '#e0a23a', 0);
    txt(g, 'устойчивое горение', 360, 28, 12, '#22160f');
    pbtn(g, this.bL, '◀ Сблизить угли', this.held(this.bL) || this.key('ArrowLeft', 'KeyA'), '#d8a24a', 19);
    pbtn(g, this.bR, 'Раздвинуть ▶', this.held(this.bR) || this.key('ArrowRight', 'KeyD'), '#d8a24a', 19);
    txt(g, 'Угли выгорают — зазор растёт сам. Держи стрелку в зелёной зоне', 360, 335, 14, '#c9b49a', 'center', false);
  }
}

/* ---------- 2. Провода: повернуть звенья так, чтобы свет дошёл до всех ламп ---------- */
function oldMeter(g,x,y,r,label,power){
  g.save();g.translate(x,y);g.scale(r/40,r/40);
  circle(g,0,0,40,'#302421',2);
  circle(g,0,0,36,'#c49350',1.8);
  circle(g,0,0,32,'#f8e6bf',2);
  for(let i=-5;i<=5;i++){
    const a=i*.215,b=i%5?24:20;
    line(g,Math.sin(a)*28,4-Math.cos(a)*28,Math.sin(a)*b,4-Math.cos(a)*b,i>3?'#ac3920':'#352520',1.8);
  }
  const a=power*1.93-1.05;
  line(g,0,4,Math.sin(a)*25,4-Math.cos(a)*25,'#912f1f',2.4);
  circle(g,0,4,3,'#211b18',0);
  txt(g,label,0,17,15,'#352820');
  g.restore();
}
function knifeSwitch(g,x,y,on){
  rrect(g,x-13,y-23,26,46,5,'#edd9af',2);
  for(const d of [-14,14])circle(g,x,y+d,5,'#c48b45',1.7);
  const a=x+(on?0:14),b=y+(on?-18:-8);
  line(g,x,y+14,a,b,'#38241a',7);
  line(g,x,y+14,a,b,'#e1ae5e',4);
  line(g,a-5,b,a+5,b,'#311d1c',8);
  line(g,a-4,b-1,a+4,b-1,'#a64429',3);
}
function antiqueStation(g,x,y,on){
  g.save();g.translate(x,y);
  for(const d of [-53,53])box(g,d-6,-37,12,37,'#51311d',2);
  rrect(g,-76,-173,152,152,5,'#824426',3);
  rrect(g,-68,-165,136,136,3,'#31403c',2);
  rrect(g,-57,-159,114,19,3,'#ebc584',2);
  txt(g,'КАШИНО • 1920',0,-149,12,'#36231a');
  oldMeter(g,-32,-110,25,'V',on?.79:0);
  oldMeter(g,32,-110,25,'A',on?.63:0);
  for(const d of [-43,0,43])knifeSwitch(g,d,-58,on);
  if(on)glow(g,0,-148,53,'#ffce67',.42);
  g.restore();
}
function antiquePanel(g,w){
  g.save();
  g.fillStyle='#65341f';g.fillRect(0,0,720,440);
  for(let i=0;i<440;i+=24){
    line(g,0,i,720,i,'#432419',2);
    line(g,0,i+2,720,i+2,'#925531',1);
  }
  rrect(g,10,8,700,424,12,'#c58b4a',3);
  rrect(g,16,14,688,412,8,'#243331',2);
  for(const x of [28,692])for(const y of [26,210,413]){
    circle(g,x,y,6,'#d7ad6d',1.5);line(g,x-3,y+2,x+3,y-2,'#52321c',1.6);
  }
  rrect(g,200,26,320,40,4,'#e3bd7a',2);
  txt(g,'КАШИНО  •  1920',360,47,22,'#38231b');
  const power=[...w.lamps].filter(i=>w.lit.has(i)).length/w.lamps.size;
  for(const x of [100,620]){
    oldMeter(g,x,159,55,x===100?'V':'A',x===100?.78:power);
    txt(g,x===100?'НАПРЯЖЕНИЕ':'ТОК',x,237,14,'#f7d599');
    g.save();g.translate(x,306);g.scale(1.35,1.35);
    knifeSwitch(g,0,0,x===100||power===1);g.restore();
  }
  rrect(g,w.ox-9,w.oy-9,w.w*w.cs+18,w.h*w.cs+18,7,'#ad7740',3);
  g.restore();
}

class WirePuzzle extends Puzzle {
  constructor(o) { super({ rounds: 3, pal: ['#171a26', '#232a3a'], ...o }); this.sizes = [[3, 3], [4, 3], [4, 4]]; this.init(); }
  init() {
    const [w, h] = this.sizes[this.round]; this.w = w; this.h = h; this.cs = 78;
    const r = RNG((Date.now() & 0xffff) + this.round * 17);
    let masks;
    for (;;) {
      masks = new Array(w * h).fill(0);
      const seen = new Set([0]), st = [0];
      while (st.length) {
        const c = st[st.length - 1], x = c % w, y = (c / w) | 0;
        const nb = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]].filter(([dx, dy]) => x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h && !seen.has((y + dy) * w + x + dx));
        if (!nb.length) { st.pop(); continue; }
        const [dx, dy, a, b] = nb[Math.floor(r() * nb.length)], n = (y + dy) * w + x + dx;
        masks[c] |= a; masks[n] |= b; seen.add(n); st.push(n);
      }
      const leaves = masks.map((m, i) => i && [1, 2, 4, 8].includes(m) ? i : -1).filter(i => i >= 0);
      if (leaves.length >= 2 && leaves.length <= 6) { this.lamps = new Set(leaves); break; }
    }
    this.turning = new Set(); this.base = masks;
    this.tgt = masks.map((_,i) => this.fixed(i) ? 0 : Math.floor(r()*4));
    this.ox = (PV.W - w * this.cs) / 2; this.oy = (PV.H - h * this.cs) / 2 + 14;
    this.lit = this.calc();
    if (this.solved()) {
      const k = masks.findIndex((m,i)=> !this.fixed(i) && m!==15);
      this.tgt[k] = (this.tgt[k]+1)%4;
      this.lit = this.calc();
    }
    this.ang = this.tgt.map(v=>v*Math.PI/2);
  }
  fixed(i) { return this.base[i]===15; }
  mask(i) { return this.turning?.has(i) ? 0 : rotMask(this.base[i],this.tgt[i]); }
  calc() {
    const w = this.w, h = this.h, seen = new Set([0]), q = [0];
    while (q.length) {
      const c = q.shift(), x = c % w, y = (c / w) | 0, m = this.mask(c);
      for (const [dx, dy, a, b] of [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const n = ny * w + nx; if (!seen.has(n) && (m & a) && (this.mask(n) & b)) { seen.add(n); q.push(n); }
      }
    }
    return seen;
  }
  solved() { for (const l of this.lamps) if (!this.lit.has(l)) return false; return true; }
  tap(x, y) {
    const cx = Math.floor((x - this.ox) / this.cs), cy = Math.floor((y - this.oy) / this.cs);
    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) return;
    const i = cy*this.w + cx;
    if (this.fixed(i) || this.done || this.pendingNext) return;
    this.tgt[i]++;
    this.turning.add(i);
    this.lit = this.calc();
    SFX.play('click');
  }
  update(dt) {
    if (!this.tick(dt)) return;
    let changed = false;
    for (const i of this.turning) {
      const goal = this.tgt[i]*Math.PI/2;
      this.ang[i] = Math.min(goal,this.ang[i]+dt*16);
      if (this.ang[i]===goal) {
        this.turning.delete(i);
        changed = true;
      }
    }
    if (!changed) return;
    this.lit = this.calc();
    if (!this.turning.size && this.solved()) {
      SFX.play('lamp'); this.good('Все лампы горят!'); this.next();
    }
  }
  render(g) {
    antiquePanel(g,this);
    const cs = this.cs;
    for(let i=0;i<this.base.length;i++){
      const x=this.ox+i%this.w*cs, y=this.oy+Math.floor(i/this.w)*cs;
      rrect(g,x+3,y+3,cs-6,cs-6,9,this.lit.has(i)?'#53371d':'#312727',2.4);
    }
    for (let i=0;i<this.base.length;i++) {
      const x=this.ox+i%this.w*cs, y=this.oy+Math.floor(i/this.w)*cs, lit=this.lit.has(i);
      g.save(); g.translate(x + cs / 2, y + cs / 2); g.rotate(this.ang[i] - 0);
      const m = this.base[i];
      g.lineCap='butt';
      for(const [width,color] of [[16,'#100f18'],[11,lit?'#ffcd45':'#bb8151'],[3,lit?'#fff5b0':'#efb77d']]){
        g.beginPath();
        for(const [bit,dx,dy] of [[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]]) if(m&bit){
          g.moveTo(0,0); g.lineTo(dx*(cs/2+.4),dy*(cs/2+.4));
        }
        g.strokeStyle=color; g.lineWidth=width; g.stroke();
      }
      circle(g, 0, 0, 8, lit ? '#ffe9a0' : '#7a5230', 2.4);
      g.restore();
      if (i === 0) {
        circle(g, x + cs / 2, y + cs / 2, 20, '#6a8ab0', 3);
        txt(g, '⚡', x + cs / 2, y + cs / 2 + 1, 22, '#fff');
      }
      if (this.lamps.has(i)) {
        const bx = x + cs / 2, by = y + cs / 2;
        if (lit) glow(g, bx, by, 70, '#ffe08a', .9);
        circle(g, bx, by, 15, lit ? '#fff2b0' : '#4a4a52', 3);
        rrect(g, bx - 6, by + 12, 12, 8, 2, '#6a5a44', 2);
      }
    }
    txt(g, 'Поворачивай звенья, лампы и динамо ⚡, чтобы замкнуть цепь.', 360, 405, 14, '#c9b49a', 'center', false);
  }
}

/* ---------- 3. Синхроноскоп: включить генератор в сеть, когда стрелка вверху ---------- */
class SyncPuzzle extends Puzzle {
  constructor(o) { super({ rounds: o.rounds || 3, pal: ['#10201e', '#1c3430'], ...o }); this.lbl = o.lbl || ['Меньше воды', 'Больше воды', 'ВКЛЮЧИТЬ В СЕТЬ']; this.bD = [30, 372, 190, 54]; this.bU = [230, 372, 190, 54]; this.bGo = [470, 366, 226, 64]; this.init(); }
  init() { this.th = Math.PI * (Math.random() < .5 ? .6 : -.6); this.w = (Math.random() < .5 ? -1 : 1) * (1.8 + this.round * .3); this.zone = [.4, .3, .22][Math.min(2, this.round)]; }
  update(dt) {
    if (!this.tick(dt)) return;
    const U = this.held(this.bU) || this.key('ArrowUp', 'KeyW'), D = this.held(this.bD) || this.key('ArrowDown', 'KeyS');
    this.w += ((U ? 1 : 0) - (D ? 1 : 0)) * 1.5 * dt; this.th = wrapPi(this.th + this.w * dt);
    if (this.key('Space', 'Enter') && !this.sp) { this.sp = 1; this.fire(); } if (!this.key('Space', 'Enter')) this.sp = 0;
  }
  tap(x, y) { if (inR(x, y, this.bGo)) this.fire(); }
  fire() {
    SFX.play('relay');
    if (Math.abs(this.th) < this.zone && Math.abs(this.w) < .8) { this.good('Синхронно! Генератор принял нагрузку'); this.next(); }
    else if (Math.abs(this.w) >= .8) { this.bad('Слишком быстрое вращение — бросок тока!'); this.init(); }
    else { this.bad('Противофаза! Сработала защита'); this.init(); }
  }
  render(g) {
    pBg(g, this.pal);
    const cx = 300, cy = 200, R = 140;
    circle(g, cx, cy, R + 14, '#d9cfb4', 4); circle(g, cx, cy, R, '#15201e', 3);
    for (let i = 0; i < 36; i++) { const a = i * TAU / 36; line(g, cx + Math.sin(a) * (R - (i % 3 ? 8 : 16)), cy - Math.cos(a) * (R - (i % 3 ? 8 : 16)), cx + Math.sin(a) * (R - 2), cy - Math.cos(a) * (R - 2), '#9ab', 2); }
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R - 4, -Math.PI / 2 - this.zone, -Math.PI / 2 + this.zone); g.closePath(); g.fillStyle = 'rgba(90,230,130,.5)'; g.fill();
    const a = this.th, ok = Math.abs(this.th) < this.zone;
    g.save(); g.translate(cx, cy); g.rotate(a); ink(g, [[-6, 12], [0, -R + 14], [6, 12]], ok ? '#7bf09a' : '#ff6a4a', 2.6, 9, .3); circle(g, 0, 0, 12, '#d9cfb4', 3); g.restore();
    txt(g, 'ФАЗЫ СОВПАДАЮТ', cx, cy - R * .55, 12, '#8fd', 'center'); txt(g, 'быстрее ↻   ↺ медленнее', cx, cy + R * .55, 12, '#8aa');
    /* скорость */
    rrect(g, 490, 60, 190, 26, 13, '#0c1412', 2.4);
    const sp = clamp(Math.abs(this.w) / 3, 0, 1); rrect(g, 492, 62, Math.max(8, 186 * sp), 22, 11, Math.abs(this.w) < .8 ? '#6be08a' : '#e0763a', 0);
    txt(g, `вращение: ${Math.abs(this.w).toFixed(1)}`, 585, 74, 13, '#fff');
    txt(g, 'Подбери скорость почти до нуля — стрелка должна\nплыть медленно. Включай, когда она вверху', 585, 130, 14, '#c9d9d0', 'center', false);
    g.fillStyle = '#c9d9d0';
    pbtn(g, this.bD, '▼ ' + this.lbl[0], this.held(this.bD) || this.key('ArrowDown', 'KeyS'), '#7ab0a0', 17);
    pbtn(g, this.bU, '▲ ' + this.lbl[1], this.held(this.bU) || this.key('ArrowUp', 'KeyW'), '#7ab0a0', 17);
    pbtn(g, this.bGo, this.lbl[2], this.held(this.bGo), '#e0a23a', 19);
  }
}

/* ---------- 4. Порядок пуска: запомнить и повторить ---------- */
class SimonPuzzle extends Puzzle {
  constructor(o) { super({ rounds: o.lens.length, pal: ['#1a1d12', '#2a3020'], ...o }); this.lens = o.lens; this.items = o.items; this.init(); }
  init() {
    const n = this.items.length, r = [];
    for (let i = 0; i < this.lens[this.round]; i++) { let v; do v = Math.floor(Math.random() * n); while (v === r[i - 1]); r.push(v); }
    this.seq = r; this.inp = []; this.show = -1; this.showT = 1.1; this.phase = 'show'; this.lit = -1; this.litT = 0;
  }
  rect(i) { const n = this.items.length, w = 118, gap = 12, x0 = (PV.W - (n * w + (n - 1) * gap)) / 2; return [x0 + i * (w + gap), 160, w, 150]; }
  update(dt) {
    if (!this.tick(dt)) return;
    if (this.litT > 0) { this.litT -= dt; if (this.litT <= 0) this.lit = -1; }
    if (this.phase === 'show') {
      this.showT -= dt;
      if (this.showT <= 0) {
        this.show++;
        if (this.show >= this.seq.length) { this.phase = 'input'; this.say('Теперь повтори порядок!', '#ffe58a'); }
        else { this.lit = this.seq[this.show]; this.litT = .5; this.showT = .78; SFX.play('note' + this.lit); }
      }
    }
  }
  tap(x, y) {
    if (inR(x, y, [PV.W / 2 - 80, 360, 160, 46]) && this.phase === 'input') { this.inp = []; this.show = -1; this.showT = .6; this.phase = 'show'; return; }
    if (this.phase !== 'input') return;
    for (let i = 0; i < this.items.length; i++) if (inR(x, y, this.rect(i))) {
      this.lit = i; this.litT = .25; SFX.play('note' + i);
      if (this.seq[this.inp.length] === i) { this.inp.push(i); if (this.inp.length === this.seq.length) { this.phase = 'done'; this.good('Верно! Установка в режиме'); this.next(); } }
      else { this.bad('Нарушен порядок пуска! Смотри ещё раз'); this.inp = []; this.show = -1; this.showT = 1; this.phase = 'show'; }
      return;
    }
  }
  render(g) {
    pBg(g, this.pal);
    txt(g, this.phase === 'show' ? 'Смотри на порядок включения…' : 'Включай в том же порядке', 360, 100, 22, '#ffe3a0');
    for (let i = 0; i < this.items.length; i++) {
      const r = this.rect(i), on = this.lit === i, it = this.items[i];
      if (on) glow(g, r[0] + r[2] / 2, r[1] + 70, 120, it.col, .8);
      rrect(g, r[0] + 3, r[1] + 5, r[2], r[3], 14, 'rgba(0,0,0,.5)', 0);
      rrect(g, r[0], r[1], r[2], r[3], 14, on ? light(it.col, .4) : mix('#2a2a2a', it.col, .25), 3);
      drawIcon(g, it.icon, r[0] + r[2] / 2, r[1] + 56, 56);
      g.font = `bold 15px ${FONT}`; txt(g, it.label, r[0] + r[2] / 2, r[1] + 120, 15, on ? '#22160f' : '#f4e8d0');
      txt(g, i + 1, r[0] + 14, r[1] + 16, 14, on ? '#22160f' : '#c9b49a');
    }
    for (let i = 0; i < this.seq.length; i++) circle(g, 360 + (i - (this.seq.length - 1) / 2) * 26, 135, 8, i < this.inp.length ? '#7be08a' : '#40382c', 2);
    if (this.phase === 'input') pbtn(g, [PV.W / 2 - 80, 360, 160, 46], '↻ Показать ещё', false, '#8a9a6a', 16);
  }
}

/* ---------- 5. Диспетчер: свести баланс ---------- */
class BalancePuzzle extends Puzzle {
  constructor(o) {
    super({ rounds: 3, pal: ['#0d1a2c', '#17283f'], ...o });
    this.cfg = [
      { D: 151.2, name: 'Утренний подъём', cap: [130, 48, 32], min: [60, 10, 27], note: 'Будни, −12 °C. Спрос растёт.' },
      { D: 163.8, name: 'Вечерний пик', cap: [130, 48, 32], min: [60, 10, 28], note: 'Народ вернулся домой и включил чайники.' },
      { D: 171.9, name: 'Рекорд января 2026', cap: [130, 38, 32], min: [60, 10, 29], note: 'Лёд на реках: гидроагрегаты ограничены 38 ГВт.' },
    ];
    if (o && o.rounds === 2) this.cfg = [this.cfg[1], this.cfg[2]];
    this.init();
  }
  init() {
    const c = this.cfg[this.round]; this.val = [95, 25, 29.5].map((v, i) => clamp(v, c.min[i], c.cap[i])); this.dragI = -1; this.ok = 0;
    this.bOK = [470, 372, 230, 52];
  }
  tot() { return this.val[0] + this.val[1] + this.val[2]; }
  col(i) { return 90 + i * 110; }
  setFromY(i, y) { const c = this.cfg[this.round], t = clamp((372 - y) / 250, 0, 1); this.val[i] = clamp(Math.round((c.min[i] + (c.cap[i] === 130 ? 0 : 0) + t * (c.cap[i] - 0)) * 2) / 2, c.min[i], c.cap[i]); }
  tap(x, y, id) {
    if (inR(x, y, this.bOK)) return this.submit();
    for (let i = 0; i < 3; i++) if (Math.abs(x - this.col(i)) < 46 && y > 90 && y < 400) { this.drag3 = this.drag3 || {}; this.drag3[id] = i; this.setFromY(i, y); }
  }
  drag(x, y, id) { if (this.drag3 && this.drag3[id] != null) this.setFromY(this.drag3[id], y); }
  release(id) { if (this.drag3) delete this.drag3[id]; }
  update(dt) { this.tick(dt); }
  submit() {
    const c = this.cfg[Math.min(this.round, this.cfg.length - 1)], d = this.tot() - c.D;
    if (Math.abs(d) <= 1.5) { this.good('Частота 50,00 Гц — баланс удержан!'); this.next(); }
    else this.bad(d < 0 ? `Дефицит ${(-d).toFixed(1)} ГВт — частота падает!` : `Избыток ${d.toFixed(1)} ГВт — частота растёт!`);
  }
  render(g) {
    pBg(g, this.pal);
    const c = this.cfg[Math.min(this.round, this.cfg.length - 1)], labs = [['ТЭС', '🔥', '#e0763a'], ['ГЭС', '💧', '#4ab0e0'], ['АЭС', '⚛', '#8a7be0']];
    txt(g, c.name, 460, 62, 22, '#ffe3a0'); txt(g, c.note, 460, 90, 14, '#9ab', 'center', false);
    for (let i = 0; i < 3; i++) {
      const x = this.col(i), top = 122, bot = 372, cap = c.cap[i], mn = c.min[i];
      rrect(g, x - 16, top - 6, 32, bot - top + 12, 12, '#0a121e', 2.6);
      const y = v => bot - (v / cap) * (bot - top);
      g.fillStyle = 'rgba(255,60,60,.25)'; g.fillRect(x - 13, y(mn), 26, bot - y(mn));
      g.fillStyle = labs[i][2]; g.fillRect(x - 13, y(this.val[i]), 26, bot - y(this.val[i]));
      ink(g, [[x - 28, y(this.val[i]) - 10], [x + 28, y(this.val[i]) - 10], [x + 28, y(this.val[i]) + 10], [x - 28, y(this.val[i]) + 10]], '#f4ead0', 2.6, i + 3, .4);
      txt(g, this.val[i].toFixed(1), x, y(this.val[i]), 13, '#22160f');
      txt(g, labs[i][0], x, 106, 17, labs[i][2]); txt(g, `до ${cap}`, x, 392, 12, '#8aa', 'center', false);
    }
    /* итоги */
    const D = c.D, T = this.tot(), dev = T - D, f = 50 + dev * .05;
    rrect(g, 380, 118, 300, 96, 12, '#0a121e', 2.6);
    txt(g, `Спрос: ${D.toFixed(1)} ГВт`, 530, 142, 18, '#cfe0f0'); txt(g, `Выработка: ${T.toFixed(1)} ГВт`, 530, 170, 18, Math.abs(dev) <= 1.5 ? '#7bf09a' : '#ffd05a');
    txt(g, `Частота: ${f.toFixed(2)} Гц`, 530, 198, 18, Math.abs(dev) <= 1.5 ? '#7bf09a' : '#ff8a6a');
    const mx = 530 + clamp(dev / 12, -1, 1) * 130;
    rrect(g, 390, 244, 280, 14, 7, '#0a121e', 2.2); g.fillStyle = 'rgba(90,230,130,.5)'; g.fillRect(530 - 12, 246, 24, 10);
    ink(g, [[mx - 7, 236], [mx + 7, 236], [mx, 250]], '#fff', 2, 2, .2);
    txt(g, '← дефицит        норма        избыток →', 530, 276, 12, '#8aa', 'center', false);
    txt(g, 'Тяни ползунки вверх-вниз.', 530, 318, 14, '#9ab', 'center', false); txt(g, 'Красная зона — минимум агрегатов.', 530, 338, 14, '#9ab', 'center', false);
    pbtn(g, this.bOK, '📋 Утвердить режим', false, '#5ab0e0', 19);
  }
}

/* ---------- 6. Накопитель: выровнять скачки ВИЭ ---------- */
class StoragePuzzle extends Puzzle {
  constructor(o) { super({ rounds: 3, pal: ['#0c2a2c', '#134a42'], ...o }); this.stage = 'choice'; this.bC = [30, 372, 200, 54]; this.bD = [250, 372, 200, 54]; this.bGo = [490, 372, 200, 54]; this.init(); }
  init() { this.t = 0; this.soc = 50; this.hist = []; this.run = false; this.inb = 0; this.tt = 0; this.amp = [11, 16, 22][this.round]; }
  gen(t) { return 55 + this.amp * (Math.sin(t * 1.2) * .7 + Math.sin(t * 2.9 + 1) * .5 + Math.sin(t * .5) * .3); }
  update(dt) {
    if (!this.tick(dt) || this.stage === 'choice' || !this.run) return;
    const C = this.held(this.bC) || this.key('ArrowLeft', 'KeyA'), Dd = this.held(this.bD) || this.key('ArrowRight', 'KeyD');
    let u = 0; if (Dd && this.soc > 0) u = 18; if (C && this.soc < 100) u = -18; if (C && Dd) u = 0;
    this.soc = clamp(this.soc - u * dt * 1.2, 0, 100); this.t += dt; this.tt += dt;
    const net = this.gen(this.t) + u; this.net = net; if (net >= 44 && net <= 66) this.inb += dt;
    this.hist.push([this.gen(this.t), net]); if (this.hist.length > 140) this.hist.shift();
    if (this.t >= 12) {
      this.run = false; const p = this.inb / this.t;
      if (p >= .65) { this.good(`В норме ${Math.round(p * 100)}% времени!`); this.next(); } else this.bad(`Только ${Math.round(p * 100)}% в норме — ещё раз`);
      this.hist = [];
    }
  }
  tap(x, y) {
    if (this.stage === 'choice') {
      const opts = [0, 1, 2];
      for (const i of opts) if (inR(x, y, [60, 130 + i * 78, 600, 62])) {
        if (i === 0) { this.stage = 'run'; this.good('Верно: на общей шине!'); }
        else this.bad(i === 1 ? 'Тогда буфер не видит солнце: сглаживать нечего' : 'За нагрузкой уже поздно: сеть качает без буфера');
      }
      return;
    }
    if (!this.run && inR(x, y, this.bGo)) { this.run = true; this.t = 0; this.inb = 0; this.hist = []; this.soc = 50; SFX.play('relay'); }
  }
  render(g) {
    pBg(g, this.pal);
    if (this.stage === 'choice') {
      txt(g, 'Где поставить систему накопления энергии (СНЭ)?', 360, 64, 22, '#ffe3a0');
      txt(g, 'Ветер и солнце дают скачущую мощность — нужен буфер.', 360, 98, 14, '#9cd', 'center', false);
      ['На общей шине между ВЭС+СЭС и сетью', 'Только в начале — у самих ветряков', 'В конце линии — на стороне города'].forEach((s, i) => {
        rrect(g, 60, 130 + i * 78, 600, 62, 14, '#14403c', 3); txt(g, s, 360, 161 + i * 78, 20, '#f4ead0');
      });
      return;
    }
    const L = 30, T = 70, W = 480, H = 240;
    rrect(g, L, T, W, H, 12, '#07181a', 2.6);
    const y = v => T + H - clamp(v / 100, 0, 1) * H;
    g.fillStyle = 'rgba(90,230,130,.2)'; g.fillRect(L, y(66), W, y(44) - y(66));
    g.strokeStyle = '#4ad48a'; g.setLineDash([6, 6]); g.lineWidth = 1.6; for (const v of [44, 66]) { g.beginPath(); g.moveTo(L, y(v)); g.lineTo(L + W, y(v)); g.stroke(); } g.setLineDash([]);
    const plot = (idx, col, lw) => { g.beginPath(); this.hist.forEach((p, i) => { const px = L + i / 140 * W; i ? g.lineTo(px, y(p[idx])) : g.moveTo(px, y(p[idx])); }); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); };
    plot(0, 'rgba(255,200,90,.7)', 2); plot(1, this.net >= 44 && this.net <= 66 ? '#7bf09a' : '#ff6a5a', 4);
    txt(g, 'жёлтая — ветер+солнце,  цветная — то, что уходит в сеть', L + W / 2, T + H + 18, 13, '#9cd', 'center', false);
    rrect(g, 540, 80, 140, 230, 16, '#07181a', 3); rrect(g, 596, 70, 28, 14, 4, '#07181a', 2.4);
    g.fillStyle = this.soc > 25 ? '#4ad48a' : '#ff8a5a'; g.fillRect(548, 302 - this.soc * 2.1, 124, this.soc * 2.1 - 4);
    txt(g, `заряд ${Math.round(this.soc)}%`, 610, 195, 17, '#fff');
    txt(g, `${Math.max(0, 12 - this.t).toFixed(1)} с`, 610, 335, 18, '#ffe3a0');
    pbtn(g, this.bC, '⇩ Заряжать', this.run && this.held(this.bC), '#6ab0e0', 18, !this.run);
    pbtn(g, this.bD, 'Отдавать ⇧', this.run && this.held(this.bD), '#e0a23a', 18, !this.run);
    if (!this.run) pbtn(g, this.bGo, '▶ Запуск цикла', false, '#7be08a', 18);
  }
}

/* ---------- 7. Релейная защита: селективность ---------- */
class RelayPuzzle extends Puzzle {
  constructor(o) { super({ rounds: 3, pal: ['#1a1620', '#2a2230'], ...o }); this.opts = [.2, .5, .8, 1.1, 1.4]; this.ns = [3, 4, 5]; this.init(); }
  init() { const n = this.ns[this.round]; this.n = n; this.del = []; for (let i = 0; i < n; i++) this.del.push([2, 0, 1, 3, 4][i % 5] % 5); this.sim = null; this.bGo = [PV.W / 2 - 120, 360, 240, 54]; if (this.del.every((v, i, a) => !i || v < a[i - 1])) this.del.reverse(); }
  rect(i) { const x0 = 70, step = (PV.W - 140) / this.n; return [x0 + i * step + step / 2 - 44, 170, 88, 76]; }
  tap(x, y) {
    if (this.sim) return;
    for (let i = 0; i < this.n; i++) if (inR(x, y, this.rect(i))) { this.del[i] = (this.del[i] + 1) % this.opts.length; SFX.play('click'); return; }
    if (inR(x, y, this.bGo)) {
      const k = Math.floor(Math.random() * this.n); let first = 0, best = 99;
      for (let i = 0; i <= k; i++) if (this.opts[this.del[i]] < best - 1e-9) { best = this.opts[this.del[i]]; first = i; }
      this.sim = { k, first, t: 0 }; SFX.play('zap');
    }
  }
  update(dt) {
    if (!this.tick(dt)) return;
    if (this.sim) {
      this.sim.t += dt;
      if (this.sim.t > this.opts[this.del[this.sim.first]] + .3 && !this.sim.shown) {
        this.sim.shown = true; SFX.play('relay');
        if (this.sim.first === this.sim.k) { this.good('Отключился только повреждённый участок!'); this.sim.ok = 1; }
        else this.bad(this.sim.first < this.sim.k ? `Реле ${this.sim.first + 1} сработало раньше — выбило лишние участки` : 'Лишнее отключение');
      }
      if (this.sim.t > this.opts[this.del[this.sim.first]] + 1.6) { const ok = this.sim.ok; this.sim = null; if (ok) this.next(); }
    }
  }
  render(g) {
    pBg(g, this.pal);
    txt(g, 'Расставь выдержки времени реле. Нажимай на реле, чтобы менять.', 360, 70, 17, '#ffe3a0');
    txt(g, 'При КЗ должен отключиться только участок с аварией — ближайшее к нему реле', 360, 96, 14, '#b9a', 'center', false);
    txt(g, 'должно сработать первым.', 360, 116, 14, '#b9a', 'center', false);
    const sim = this.sim, step = (PV.W - 140) / this.n;
    circle(g, 38, 208, 22, '#6a8ab0', 3); txt(g, '⚡', 38, 209, 20);
    line(g, 60, 208, PV.W - 36, 208, '#c9b49a', 6);
    for (let i = 0; i < this.n; i++) {
      const r = this.rect(i), sx = 70 + i * step + step / 2 + 44, ex = sx + step - 88;
      let dark = false;
      if (sim && sim.shown) { dark = i >= sim.first; }
      const faultHere = sim && sim.k === i, tr = sim && sim.shown && sim.first === i;
      if (dark) line(g, sx - 4, 208, ex + 4, 208, '#3a3236', 8);
      rrect(g, r[0], r[1], r[2], r[3], 12, tr ? '#e0463a' : '#3a3250', 3);
      txt(g, 'Реле ' + (i + 1), r[0] + r[2] / 2, r[1] + 20, 14, '#f4ead0'); txt(g, this.opts[this.del[i]].toFixed(1) + ' с', r[0] + r[2] / 2, r[1] + 48, 22, '#ffd05a');
      txt(g, 'участок ' + (i + 1), (sx + ex) / 2 + 2, 268, 12, dark ? '#7a6a6a' : '#9ab', 'center', false);
      if (i === this.n - 1) { circle(g, ex + 26, 208, 18, dark ? '#3a3236' : '#ffe08a', 3); if (!dark) glow(g, ex + 26, 208, 50, '#ffe08a', .6); }
      if (faultHere && sim.t < 4) { const r2 = RNG(Math.floor(this.time * 20)); g.beginPath(); g.moveTo((sx + ex) / 2, 150); for (let k = 1; k < 5; k++) g.lineTo((sx + ex) / 2 + (r2() - .5) * 30, 150 + k * 14); g.strokeStyle = '#fff6a0'; g.lineWidth = 4; g.stroke(); glow(g, (sx + ex) / 2, 190, 60, '#ffd05a', .6); }
    }
    pbtn(g, this.bGo, '⚡ Короткое замыкание!', !!sim, '#e0463a', 19, !!sim);
    txt(g, 'каждое испытание — случайный участок', 360, 425, 12, '#8a7a8a', 'center', false);
  }
}

/* ---------- 8. Плазма: удержать шнур в центре ---------- */
class PlasmaPuzzle extends Puzzle {
  constructor(o) { super({ rounds: o.rounds || 3, pal: ['#0b0820', '#1b1245'], ...o }); this.kk = o.kk || [.9, 1.3, 1.7]; this.need = o.need || 5; this.init(); }
  init() { this.p = [.35, -.2]; this.v = [0, 0]; this.prog = 0; this.k = this.kk[Math.min(this.round, this.kk.length - 1)]; this.zone = [.34, .3, .26][Math.min(this.round, 2)];
    this.btn = { L: [26, 360, 78, 64], R: [116, 360, 78, 64], U: [530, 340, 78, 54], D: [530, 400, 78, 36] }; this.btn.U = [530, 334, 78, 52]; this.btn.D = [530, 390, 78, 46]; }
  update(dt) {
    if (!this.tick(dt)) return;
    const b = this.btn, X = (this.held(b.R) || this.key('ArrowRight', 'KeyD') ? 1 : 0) - (this.held(b.L) || this.key('ArrowLeft', 'KeyA') ? 1 : 0);
    const Y = (this.held(b.D) || this.key('ArrowDown', 'KeyS') ? 1 : 0) - (this.held(b.U) || this.key('ArrowUp', 'KeyW') ? 1 : 0);
    const t = this.time, nz = [Math.sin(t * 2.3) + Math.sin(t * 4.1 + 2) * .7, Math.cos(t * 1.9 + 1) + Math.sin(t * 3.7) * .7];
    this.v[0] += (this.k * this.p[0] + nz[0] * .6 * this.k + X * 3.8) * dt; this.v[1] += (this.k * this.p[1] + nz[1] * .6 * this.k + Y * 3.8) * dt;
    this.v[0] *= 1 - dt * 1.6; this.v[1] *= 1 - dt * 1.6;
    this.p[0] += this.v[0] * dt; this.p[1] += this.v[1] * dt;
    const r = Math.hypot(this.p[0], this.p[1]); this.r = r;
    if (r < this.zone) this.prog += dt; else this.prog = Math.max(0, this.prog - dt * .7);
    if (r > .92) { this.p = [.3, .1]; this.v = [0, 0]; this.prog = 0; this.bad('Касание стенки! Срыв плазмы'); }
    if (this.prog >= this.need) { this.good('Шнур устойчив!'); this.next(); }
  }
  render(g) {
    pBg(g, this.pal);
    const cx = 360, cy = 190, rx = 190, ry = 150;
    glow(g, cx, cy, 260, '#6a3aff', .25);
    ellipse(g, cx, cy, rx + 14, ry + 14, '#3a2e78', 4); ellipse(g, cx, cy, rx, ry, '#07051a', 3);
    ellipse(g, cx, cy, rx * this.zone, ry * this.zone, null, 0); g.strokeStyle = 'rgba(90,240,140,.8)'; g.setLineDash([7, 6]); g.lineWidth = 2.4; g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 14; i++) { const a = i * TAU / 14; g.save(); g.translate(cx + Math.cos(a) * (rx + 30), cy + Math.sin(a) * (ry + 30)); g.rotate(a + Math.PI / 2); rrect(g, -14, -7, 28, 14, 4, i % 2 ? '#b86a3a' : '#d0884a', 2.2); g.restore(); }
    const px = cx + this.p[0] * rx, py = cy + this.p[1] * ry, ok = this.r < this.zone;
    g.save(); g.globalCompositeOperation = 'lighter';
    glow(g, px, py, 70, ok ? '#ffb070' : '#ff5a5a', 1); glow(g, px, py, 24, '#fff6e0', 1); g.restore();
    circle(g, px, py, 11, '#fff2d0', 0);
    rrect(g, 160, 18, 400, 18, 9, '#0c0a1a', 2.4); if (this.prog > 0) rrect(g, 162, 20, Math.max(8, 396 * this.prog / this.need), 14, 7, ok ? '#7be08a' : '#e0a23a', 0);
    txt(g, `удержание: ${Math.min(this.need, this.prog).toFixed(1)} / ${this.need} с`, 360, 27, 11, '#22160f');
    const b = this.btn;
    pbtn(g, b.L, '◀', this.held(b.L) || this.key('ArrowLeft', 'KeyA'), '#9a8ae0', 28); pbtn(g, b.R, '▶', this.held(b.R) || this.key('ArrowRight', 'KeyD'), '#9a8ae0', 28);
    pbtn(g, b.U, '▲', this.held(b.U) || this.key('ArrowUp', 'KeyW'), '#9a8ae0', 24); pbtn(g, b.D, '▼', this.held(b.D) || this.key('ArrowDown', 'KeyS'), '#9a8ae0', 24);
    txt(g, 'Катушки толкают шнур. Он норовит уплыть — возвращай в центр', 360, 424, 13, '#b9a9e0', 'center', false);
  }
}

/* ---------- 9. Криоконтур: «лампочки» — охладить все ячейки ---------- */
class LightsPuzzle extends Puzzle {
  constructor(o) { super({ rounds: 3, pal: ['#071a2c', '#0d3050'], ...o }); this.sz = [[3, 3, 3], [4, 3, 4], [4, 4, 5]]; this.init(); }
  init() {
    const [w, h, n] = this.sz[this.round]; this.w = w; this.h = h; this.cs = 74; this.warm = new Array(w * h).fill(0); this.sol = [];
    const cells = [...Array(w * h).keys()].sort(() => Math.random() - .5).slice(0, n); cells.forEach(c => { this.press(c, true); this.sol.push(c); });
    if (this.warm.every(v => !v)) this.press(0, true), this.sol.push(0);
    this.ox = (PV.W - w * this.cs) / 2; this.oy = (PV.H - h * this.cs) / 2 + 10; this.hintI = -1; this.bH = [PV.W - 170, 380, 150, 42];
  }
  press(c, silent) {
    const x = c % this.w, y = (c / this.w) | 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < this.w && ny < this.h) this.warm[ny * this.w + nx] ^= 1; }
  }
  tap(x, y) {
    if (inR(x, y, this.bH)) { const rem = this.sol.filter((c, i, a) => a.indexOf(c) === i); const p = {}; this.sol.forEach(c => p[c] = (p[c] || 0) ^ 1); const left = Object.keys(p).filter(k => p[k]).map(Number); this.hintI = left.length ? left[0] : -1; this.mistakes += .6; this.say('Подсказка: нажми на подсвеченный клапан', '#ffe58a'); return; }
    const cx = Math.floor((x - this.ox) / this.cs), cy = Math.floor((y - this.oy) / this.cs);
    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) return;
    const c = cy * this.w + cx; this.press(c); this.sol.push(c); SFX.play('click'); if (this.hintI === c) this.hintI = -1;
    if (this.warm.every(v => !v)) { this.good('Контур охлаждён до рабочей температуры!'); this.next(); }
  }
  update(dt) { this.tick(dt); }
  render(g) {
    pBg(g, this.pal);
    for (let i = 0; i < this.w * this.h; i++) {
      const x = this.ox + (i % this.w) * this.cs, y = this.oy + ((i / this.w) | 0) * this.cs, w = this.warm[i];
      rrect(g, x + 4, y + 4, this.cs - 8, this.cs - 8, 14, w ? '#d86a3a' : '#4ab6e0', 3);
      if (!w) { glow(g, x + this.cs / 2, y + this.cs / 2, 50, '#bff', .35); }
      txt(g, w ? '🔥' : '❄', x + this.cs / 2, y + this.cs / 2 + 2, 28, '#fff');
      txt(g, w ? '4,9 К' : '4,4 К', x + this.cs / 2, y + this.cs - 14, 11, '#10202e');
      if (this.hintI === i) { g.strokeStyle = '#fff6a0'; g.lineWidth = 5; g.setLineDash([8, 6]); g.beginPath(); g.roundRect(x + 1, y + 1, this.cs - 2, this.cs - 2, 16); g.stroke(); g.setLineDash([]); }
    }
    txt(g, 'Каждый клапан меняет себя и соседей (вверх, вниз, вбок). Охлади всё!', 360, 62, 16, '#ffe3a0');
    pbtn(g, this.bH, '💡 Подсказка', false, '#8abcd8', 16);
  }
}

/* ---------- 10. Выбор (с пояснением) ---------- */
class ChoicePuzzle extends Puzzle {
  constructor(o) { super({ rounds: 1, pal: ['#150f30', '#241a52'], ...o }); this.q = o.q; this.opts = o.opts; this.ok = o.ok; this.expl = o.expl; this.chosen = -1; }
  rect(i) { return [50, 150 + i * 84, 620, 68]; }
  tap(x, y) {
    if (this.chosen >= 0) return;
    for (let i = 0; i < this.opts.length; i++) if (inR(x, y, this.rect(i))) {
      if (this.ok.includes(i)) { this.chosen = i; this.good('Верно!'); this.t2 = 2.8; } else this.bad(this.expl[i] || 'Не то');
    }
  }
  update(dt) { this.tick(dt); if (this.chosen >= 0) { this.t2 -= dt; if (this.t2 <= 0 && !this.done) { this.done = true; } } }
  render(g) {
    pBg(g, this.pal);
    g.font = `bold 21px ${FONT}`; const words = this.q.split(' '); let ln = '', y = 66;
    for (const w of words) { if (g.measureText(ln + w).width > 620) { txt(g, ln, 360, y, 21, '#ffe3a0'); y += 28; ln = ''; } ln += w + ' '; } txt(g, ln, 360, y, 21, '#ffe3a0');
    this.opts.forEach((s, i) => { const r = this.rect(i), c = this.chosen === i; rrect(g, r[0], r[1], r[2], r[3], 14, c ? '#2e7a4e' : '#33286a', 3); g.font = `bold 16px ${FONT}`;
      const parts = s.split('|'); parts.forEach((p, k) => txt(g, p, 360, r[1] + r[3] / 2 + (k - (parts.length - 1) / 2) * 20, 16, '#f4ead0')); });
    if (this.chosen >= 0) { txt(g, this.expl[this.chosen], 360, 410, 14, '#9af0a8', 'center', false); }
  }
}

/* ---------- составная (финал) ---------- */
class SeriesPuzzle extends Puzzle {
  constructor(o) { super({ rounds: 1 }); this.steps = o.steps; this.i = 0; this.cur = this.steps[0](); this.titles = o.titles; this.carry = 0; }
  down(x, y, id) { this.cur.down(x, y, id); } move(x, y, id) { this.cur.move(x, y, id); } up(id) { this.cur.up(id); }
  get title() { return this.titles[this.i]; }
  update(dt) {
    this.cur.update(dt);
    if (this.cur.done) {
      this.carry += this.cur.mistakes; this.i++;
      if (this.i >= this.steps.length) { this.done = true; this.mistakes = this.carry; } else { this.cur = this.steps[this.i](); }
    }
  }
  frame(g) { this.cur.frame(g); txt(g, `Шаг ${Math.min(this.i + 1, this.steps.length)} из ${this.steps.length}`, PV.W - 70, 26, 14, '#ffe3a0'); }
}
