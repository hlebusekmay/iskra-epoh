/* ===================== ЗВУК (WebAudio, без файлов) ===================== */
const SFX = {
  ctx: null, muted: false, master: null, mus: null, delay: null, stage: 1, step: 0, timer: null, next: 0,
  init() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 1; this.master.connect(this.ctx.destination);
        this.mus = this.ctx.createGain(); this.mus.gain.value = .55; this.mus.connect(this.master);
        this.delay = this.ctx.createDelay(1); this.delay.delayTime.value = .36;
        const fb = this.ctx.createGain(); fb.gain.value = .34;
        const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
        this.delay.connect(lp); lp.connect(fb); fb.connect(this.delay); lp.connect(this.master);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) {}
  },
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, .05); },
  tone(f, d, type = 'sine', v = .08, when = 0, slide = 0, dest) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(dest || this.master); o.start(t); o.stop(t + d + .03);
  },
  noise(d, v = .05, f = 1200, when = 0, q = .8) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + when, n = Math.floor(c.sampleRate * d);
    const b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(); s.buffer = b;
    const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
    const g = c.createGain(); g.gain.value = v;
    s.connect(fl); fl.connect(g); g.connect(this.master); s.start(t);
  },
  play(k) {
    if (!this.ctx) this.init();
    switch (k) {
      case 'step': this.noise(.05, .05, 260 + Math.random() * 90, 0, 1.5); break;
      case 'click': this.tone(660, .06, 'square', .035); this.noise(.03, .04, 2500); break;
      case 'talk': this.tone(300 + Math.random() * 160, .06, 'triangle', .035); break;
      case 'pick': [784, 1175, 1568].forEach((f, i) => this.tone(f, .3, 'sine', .07, i * .07)); break;
      case 'ok': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .4, 'triangle', .07, i * .09)); break;
      case 'win': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, .6, 'triangle', .07, i * .11)); break;
      case 'bad': this.tone(190, .32, 'sawtooth', .06, 0, 90); break;
      case 'zap': this.noise(.22, .09, 3200, 0, .5); this.tone(120, .2, 'sawtooth', .05, 0, 50); break;
      case 'relay': this.tone(900, .04, 'square', .05, 0, 200); this.noise(.04, .06, 1800); break;
      case 'bark': this.noise(.1, .1, 700, 0, 2); this.tone(420, .12, 'sawtooth', .04, 0, 250); this.noise(.08, .08, 800, .16, 2); this.tone(400, .1, 'sawtooth', .035, .16, 240); break;
      case 'lamp': this.noise(.1, .05, 2000); [440, 660, 880].forEach((f, i) => this.tone(f, .5, 'sine', .05, .05 + i * .05)); break;
      case 'note0': case 'note1': case 'note2': case 'note3': case 'note4':
        this.tone([262, 330, 392, 494, 587][+k[4]], .35, 'triangle', .08); break;
    }
  },
  /* ---- музыка: меланхоличные арпеджио, у каждого этапа свой лад ---- */
  PROG: {
    1: { bpm: 66, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67], [52, 56, 59, 64]], pad: 'triangle' },
    2: { bpm: 78, chords: [[59, 62, 66, 69], [57, 60, 64, 69], [55, 59, 62, 67], [54, 57, 62, 66]], pad: 'sine' },
    3: { bpm: 58, chords: [[50, 57, 62, 65], [46, 53, 58, 65], [48, 55, 60, 64], [43, 50, 55, 62]], pad: 'sine' },
  },
  setStage(n) { this.stage = n; this.step = 0; if (!this.timer && this.ctx) this.startMusic(); },
  startMusic() {
    if (!this.ctx || this.timer) return;
    this.next = this.ctx.currentTime + .2;
    this.timer = setInterval(() => this.schedule(), 120);
  },
  schedule() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    const P = this.PROG[this.stage], beat = 60 / P.bpm / 2;
    while (this.next < c.currentTime + .4) {
      const s = this.step, ch = P.chords[Math.floor(s / 8) % P.chords.length];
      const pat = [0, 1, 2, 3, 2, 1, 3, 2][s % 8];
      const note = ch[pat] + (s % 8 === 0 ? 0 : 12);
      const f = 440 * Math.pow(2, (note - 69) / 12), t = this.next;
      if (!this.muted) {
        for (const [ff, ty, v] of [[f, 'triangle', .05], [f * 2, 'sine', .016]]) {
          const o = c.createOscillator(), g = c.createGain();
          o.type = ty; o.frequency.value = ff;
          g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + 1.5);
          o.connect(g); g.connect(this.mus); g.connect(this.delay); o.start(t); o.stop(t + 1.6);
        }
        if (s % 8 === 0) {
          const bf = 440 * Math.pow(2, (ch[0] - 12 - 69) / 12);
          const o = c.createOscillator(), g = c.createGain();
          o.type = P.pad; o.frequency.value = bf;
          g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.07, t + .3); g.gain.linearRampToValueAtTime(.0001, t + beat * 8);
          o.connect(g); g.connect(this.mus); o.start(t); o.stop(t + beat * 8 + .1);
        }
      }
      this.next += beat; this.step++;
    }
  },
};
