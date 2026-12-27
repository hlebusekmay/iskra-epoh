/* ===================== ДВИЖОК ИГРЫ ===================== */
const $ = id => document.getElementById(id);
const keys = new Set();
const cv = $('c'), g = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, S = 1, Q = 1, V = { w: 0, h: 0, gy: 0 };
const GH = 118;
const MAXQ = Object.values(QUIZ).reduce((a, b) => a + b.length, 0);
const MAXSCORE = LEVELS.length * 10 + MAXQ * 3;

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
  S = Math.max(.3, Math.min(H / 640, W / 760)); Q = Math.round(clamp(S * dpr, .6, 1.4) * 4) / 4;
  fitPuzzle();
}
addEventListener('resize', resize);

/* ---------- состояние ---------- */
const G = { li: 0, scores: {}, quiz: {}, inv: [], maxLi: 0 };
let L = LEVELS[0], R = {}, P = { x: 140, face: 1, ph: 0, mode: 'idle' }, DOG = { x: 60, face: 1, ph: 0, mode: 'sit', bark: 0 };
let mode = 'loading', T = 0, cam = 0, D = null, PZ = null, PZres = false, interacts = [], near = null;


const total = () => Object.values(G.scores).reduce((a, b) => a + b, 0) + Object.values(G.quiz).reduce((a, b) => a + b, 0);

/* ---------- иконки-инвентарь ---------- */
const ICONS = {};
function iconURL(kind) {
  if (!ICONS[kind]) { const c = mkCanvas(56, 56), x = c.getContext('2d'); drawIcon(x, kind, 28, 28, 44); ICONS[kind] = c.toDataURL(); }
  return ICONS[kind];
}
function toast(msg, ms = 3200) {
  const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), ms);
}

/* ---------- загрузка уровня ---------- */
function loadLevel(i) {
  L = LEVELS[i]; G.li = i; G.maxLi = Math.max(G.maxLi, i);
  P = { x: 150, face: 1, ph: 0, mode: 'idle', vx: 0 }; DOG = { x: 70, face: 1, ph: 0, mode: 'sit', bark: 0 };
  R = { met: false, got: {}, talked: {}, puzDone: false, boardsRead: {} }; cam = 0; D = null; PZ = null;
  interacts = [];
  L.npcs.forEach((n, k) => interacts.push({ x: n.x, type: 'npc', ref: n, k, r: 105 }));
  L.items.forEach((n, k) => interacts.push({ x: n.x, type: 'item', ref: n, k, r: 100 }));
  L.boards.forEach((n, k) => interacts.push({ x: n.x, type: 'board', ref: n, k, r: 100 }));
  interacts.push({ x: L.station.x, type: 'station', ref: L.station, r: 120 });
  interacts.push({ x: L.W - 150, type: 'exit', ref: null, r: 110 });
  SFX.setStage(L.stage);
  getLayers(L.theme, Q);
  saveGame(); updateHud();
}
function startLevel(i) {
  mode = 'loading'; showModal('<div class="ld">Загрузка…</div>');
  setTimeout(() => { loadLevel(i); openChapterCard(); }, 40);
}

/* ---------- HUD ---------- */
function objective() {
  if (R.puzDone) return 'Путь свободен — иди вправо →';
  const fn = L.npcs.find(n => n.first), nm = NAMES[fn.look][0];
  if (!R.met) return `Поговори с: ${nm}`;
  const miss = L.items.filter((_, k) => !R.got[k]);
  if (miss.length) return 'Найди: ' + miss.map(m => m.name).join(', ');
  return `Иди к: ${L.station.label}`;
}
function updateHud() {
  const st = STAGES[L.stage];
  $('hudStage').textContent = st.roman + ' · ' + L.id; $('hudTitle').textContent = L.title;
  $('hudObj').textContent = objective(); $('hudScore').textContent = total();
  $('inv').innerHTML = G.inv.slice(-8).map(it => `<span class="chip"><img src="${iconURL(it.icon)}"><b>${it.name}</b></span>`).join('');
}
function showHud(on) { for (const id of ['hud', 'inv']) $(id).classList.toggle('hide', !on); $('touch').classList.toggle('hide', !on || !IS_TOUCH); }
const IS_TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

/* ---------- модальные окна ---------- */
function showModal(html, cls = '') { $('toast').classList.remove('on'); $('card').className = cls; $('card').innerHTML = html; $('modal').classList.remove('hide'); showHud(false); }
function hideModal() { $('modal').classList.add('hide'); }
function bannerHTML(w = 560, h = 190) { return `<canvas class="banner" width="${w * 2}" height="${h * 2}" data-w="${w}" data-h="${h}"></canvas>`; }
function paintBanner(theme, looks, t = 0) {
  const c = document.querySelector('#card canvas.banner'); if (!c) return;
  const w = +c.dataset.w, h = +c.dataset.h, x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0);
  const sc = h / 400, q = .5;
  x.save(); x.scale(sc, sc);
  const vv = { w: w / sc, h: h / sc, gy: h / sc - 40 };
  x.beginPath(); x.rect(0, 0, vv.w, vv.h); x.clip();
  drawScenery(x, theme, q, 300, t, vv);
  x.fillStyle = THEMES[theme].ground; x.fillRect(0, vv.gy, vv.w, 60); x.fillStyle = THEMES[theme].top; x.fillRect(0, vv.gy, vv.w, 8);
  looks.forEach((lk, i) => drawPerson(x, vv.w * (.3 + i * .12), vv.gy + 22, lk, { t, noShadow: false }));
  x.restore();
}

function openTitle() {
  mode = 'title'; showHud(false);
  const sv = loadGame();
  showModal(`${bannerHTML(600, 200)}
    <div class="eyebrow">Интерактивная историческая новелла</div>
    <h1>ИСКРА ЭПОХ</h1><div class="sub">От лампочки до Солнца</div>
    <p>Три эпохи российской энергетики, шесть коротких смен, одна собака по имени Искра. Идите вправо, говорите с людьми, собирайте предметы и решайте инженерные задачи. Игра занимает около десяти минут.</p>
    <div class="btns"><button class="btn big" id="bNew">▶ Новая игра</button>${sv ? '<button class="btn" id="bCont">Продолжить (смена ' + LEVELS[sv.li].id + ')</button>' : ''}<button class="btn ghost" id="bHelp">Управление</button></div>`, 'title');
  paintBanner('petersburg', ['ilya', 'prohor', 'arhip']);
  $('bNew').onclick = () => { SFX.init(); G.li = 0; G.scores = {}; G.quiz = {}; G.inv = []; G.maxLi = 0; startLevel(0); };
  if (sv) $('bCont').onclick = () => { SFX.init(); Object.assign(G, sv); startLevel(sv.li); };
  $('bHelp').onclick = openHelp;
}
function openHelp() {
  showModal(`<h2>Управление</h2>
  <div class="help"><div><b>◀ ▶</b> или <b>A D</b> — идти</div><div><b>E</b>, <b>Пробел</b> или <b>Enter</b> — действие, говорить, взять предмет, дальше в диалоге</div><div><b>Esc</b> — меню глав</div>
  <div>На телефоне: кнопки внизу экрана. В головоломках — касайся экрана или удерживай кнопки.</div>
  <div>Искра лает у важного предмета: следуй за ней.</div></div><div class="btns"><button class="btn big" id="bBack">Назад</button></div>`);
  $('bBack').onclick = openTitle;
}
function openChapterCard() {
  mode = 'card'; const st = STAGES[L.stage], first = LEVELS.findIndex(l => l.stage === L.stage) === G.li;
  showModal(`${bannerHTML(560, 170)}
    ${first ? `<div class="stageTag" style="background:${st.col}">${st.roman} · ${st.period}</div><div class="frame">${st.frame}</div><hr>` : ''}
    <div class="eyebrow">Смена ${L.id} · ${L.year}</div><h2>«${L.title}»</h2><p class="intro">${L.intro}</p>
    <div class="btns"><button class="btn big" id="bGo">Начать смену ➔</button></div>`, 'chapter');
  paintBanner(L.theme, [L.hero, L.npcs[0].look]);
  $('bGo').onclick = () => { SFX.init(); SFX.setStage(L.stage); SFX.play('talk'); hideModal(); mode = 'play'; showHud(true); updateHud(); if (!R.shown) { R.shown = 1; } };
  if (first) SFX.init();
}
function openMenu() {
  if (mode !== 'play') return;
  const prev = mode; mode = 'menu';
  showModal(`<h2>Хроника глав</h2><div class="list">${LEVELS.map((l, i) => `<button class="chap ${i <= G.maxLi ? '' : 'lock'}" data-i="${i}" ${i <= G.maxLi ? '' : 'disabled'}>
    <span><small>${STAGES[l.stage].roman} · ${l.year}</small><b>${l.id} ${l.title}</b></span><em>${G.scores[l.id] != null ? G.scores[l.id] + '/10' : (i <= G.maxLi ? 'открыто' : '🔒')}</em></button>`).join('')}</div>
    <div class="btns"><button class="btn big" id="bRes">Продолжить</button><button class="btn ghost" id="bTitle">В начало</button></div>`);
  $('bRes').onclick = () => { hideModal(); mode = 'play'; showHud(true); };
  $('bTitle').onclick = openTitle;
  document.querySelectorAll('.chap:not(.lock)').forEach(b => b.onclick = () => startLevel(+b.dataset.i));
}

/* ---------- диалоги ---------- */
function parseLine(s, npc) {
  let who = 'npc', text = s; const m = /^@(\w+)\s+([\s\S]*)$/.exec(s);
  if (m) { who = m[1]; text = m[2]; }
  let look, name, role;
  if (who === 'npc') { look = npc ? npc.look : 'board'; }
  else if (who === 'me') look = L.hero; else look = who;
  if (who === 'dog') { name = 'Искра'; role = 'лайка'; }
  else if (who === 'board') { name = npc.title; role = 'заметка'; }
  else if (who === 'me') { name = HERO[L.hero]; role = 'это вы'; }
  else { const nn = NAMES[look] || ['?', '']; name = nn[0]; role = nn[1]; }
  return { who, look, name, role, text };
}
function say(lines, npc, cb) {
  D = { lines: lines.map(s => parseLine(s, npc)), i: 0, npc, cb, ch: 0, tick: 0 };
  mode = 'dialog'; $('dlg').classList.remove('hide'); $('touch').classList.add('hide'); renderDlg();
}
function renderDlg() {
  const l = D.lines[D.i]; D.ch = 0;
  $('dlgName').textContent = l.name; $('dlgRole').textContent = l.role; $('dlgStep').textContent = (D.i + 1) + ' / ' + D.lines.length;
  $('dlgNext').textContent = D.i === D.lines.length - 1 ? 'Готово ✓' : 'Далее ➔';
  $('dlgBox').classList.toggle('me', l.who === 'me');
  portrait(l, 0);
}
function portrait(l, t) {
  const c = $('dlgPort'), x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 96, 96);
  const th = THEMES[L.theme], gr = x.createLinearGradient(0, 0, 0, 96); gr.addColorStop(0, th.sky[1]); gr.addColorStop(1, th.sky[th.sky.length - 1]);
  x.fillStyle = gr; x.fillRect(0, 0, 96, 96);
  x.save(); x.translate(44, 158); x.scale(1.2, 1.2);
  if (l.who === 'dog') { x.restore(); x.save(); x.translate(40, 98); x.scale(1.6, 1.6); drawDog(x, 0, 0, { mode: 'sit', t, facing: 1 }); }
  else if (l.who === 'board') { x.restore(); x.save(); x.translate(48, 52); x.font = '54px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('📜', 0, 0); }
  else drawPerson(x, 0, 0, l.look, { mode: D && D.ch < l.text.length ? 'talk' : 'idle', t, noShadow: true });
  x.restore();
}
function advanceDialog() {
  if (!D) return; const l = D.lines[D.i];
  if (D.ch < l.text.length) { D.ch = l.text.length; $('dlgText').textContent = l.text; return; }
  SFX.play('click');
  if (D.i < D.lines.length - 1) { D.i++; renderDlg(); }
  else { const cb = D.cb; D = null; $('dlg').classList.add('hide'); mode = 'play'; if (IS_TOUCH) $('touch').classList.remove('hide'); if (cb) cb(); }
}

/* ---------- взаимодействия ---------- */
function findNear() {
  let best = null, bd = 1e9;
  for (const it of interacts) { const d = Math.abs(P.x - it.x); if (d < it.r && d < bd) { bd = d; best = it; } }
  if (best && best.type === 'item' && R.got[best.k]) return null;
  return best;
}
function labelOf(it) {
  if (!it) return '';
  switch (it.type) {
    case 'npc': return 'Говорить: ' + NAMES[it.ref.look][0].split(' ')[0];
    case 'item': return 'Взять: ' + it.ref.name;
    case 'board': return 'Читать';
    case 'station': return L.station.label;
    case 'exit': return R.puzDone ? 'Дальше ➔' : 'Выход';
  }
}
function act() {
  if (mode === 'dialog') return advanceDialog();
  if (mode !== 'play') return;
  const it = findNear();
  if (!it) { SFX.play('bark'); DOG.bark = 1.2; return; }
  if (it.type === 'npc') {
    const n = it.ref, first = !R.talked[it.k]; R.talked[it.k] = true;
    say(first ? n.lines : [n.hint], n, () => {
      if (n.first && !R.met) { R.met = true; toast('Задача получена. Искра поможет искать'); updateHud(); }
      if (R.puzDone && first) { }
    });
  } else if (it.type === 'item') {
    R.got[it.k] = true; G.inv.push({ icon: it.ref.kind, name: it.ref.name }); SFX.play('pick'); updateHud();
    say(['@board ' + it.ref.fact], { title: it.ref.name }, () => {
      const left = L.items.filter((_, k) => !R.got[k]).length;
      if (!left) toast(R.met ? 'Всё найдено. Теперь — к станции: ' + L.station.label : 'Всё найдено, но сначала поговори с ' + NAMES[L.npcs.find(n => n.first).look][0]);
    });
  } else if (it.type === 'board') {
    say(['@board ' + it.ref.text], it.ref);
  } else if (it.type === 'station') {
    const fn = L.npcs.find(n => n.first), miss = L.items.filter((_, k) => !R.got[k]);
    if (R.puzDone) return say(['@me Здесь всё готово. Пора идти дальше.']);
    if (!R.met) return say([`@me Надо сначала поговорить: ${NAMES[fn.look][0]} знает, что здесь делать.`]);
    if (miss.length) return say([`@me Пока не хватает: ${miss.map(m => m.name).join(', ')}.`]);
    openPuzzle();
  } else if (it.type === 'exit') {
    if (!R.puzDone) return say(['@me Сначала нужно закончить дело на станции.']);
    finishLevel();
  }
}

/* ---------- головоломка ---------- */
const pcv = $('pcv'), pg = pcv.getContext('2d'); let ppr = 1;
function fitPuzzle() {
  ppr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(280, Math.min(innerWidth - 20, (innerHeight - (innerHeight < 500 ? 88 : 150)) * PV.W / PV.H, 880));
  pcv.style.width = w + 'px'; pcv.style.height = (w * PV.H / PV.W) + 'px'; pcv.width = Math.round(PV.W * ppr); pcv.height = Math.round(PV.H * ppr);
}
function openPuzzle() {
  $('toast').classList.remove('on'); PZ = PUZ[L.station.puz](); PZres = false; mode = 'puzzle'; fitPuzzle();
  $('puz').classList.remove('hide'); $('puzRes').classList.add('hide'); $('puzTitle').textContent = L.station.title;
  $('puzHint').textContent = L.station.hint; $('touch').classList.add('hide'); showHud(false);
  $('puzWrap').classList.remove('hide');
}
function closePuzzle() { PZ = null; $('puz').classList.add('hide'); mode = 'play'; showHud(true); updateHud(); }
function puzResult() {
  PZres = true; const sc = PZ.score(), id = L.id;
  G.scores[id] = Math.max(G.scores[id] || 0, sc); R.puzDone = true; saveGame();
  const stars = sc >= 9 ? 3 : sc >= 6 ? 2 : 1;
  $('puzRes').innerHTML = `<div class="rc"><div class="eyebrow">Испытание пройдено</div><div class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></div>
    <h3>+${sc} из 10 очков</h3><p>${PZ.mistakes < 1 ? 'Безупречно!' : 'Ошибок: ' + Math.round(PZ.mistakes)}</p>
    <div class="btns"><button class="btn ghost" id="pRetry">↻ Повторить</button><button class="btn big" id="pNext">Продолжить ➔</button></div></div>`;
  $('puzRes').classList.remove('hide');
  $('pRetry').onclick = () => { PZ = PUZ[L.station.puz](); PZres = false; $('puzRes').classList.add('hide'); };
  $('pNext').onclick = () => {
    closePuzzle(); G.inv.push({ icon: L.reward.kind, name: L.reward.name }); SFX.play('pick'); updateHud();
    say(L.done, L.npcs[0], () => toast('Получено: ' + L.reward.name + '. Выход справа →', 3800));
  };
}
function pzPos(e) { const r = pcv.getBoundingClientRect(); return [(e.clientX - r.left) * PV.W / r.width, (e.clientY - r.top) * PV.H / r.height]; }
pcv.addEventListener('pointerdown', e => { e.preventDefault(); SFX.init(); try { pcv.setPointerCapture(e.pointerId); } catch (_) {} if (PZ && !PZres) { const [x, y] = pzPos(e); PZ.down(x, y, e.pointerId); } });
pcv.addEventListener('pointermove', e => { if (PZ && !PZres) { const [x, y] = pzPos(e); PZ.move(x, y, e.pointerId); } });
for (const ev of ['pointerup', 'pointercancel']) pcv.addEventListener(ev, e => { if (PZ) PZ.up(e.pointerId); });
$('puzClose').onclick = () => { if (!PZres) closePuzzle(); };

/* ---------- конец смены, викторина, финал ---------- */
function finishLevel() {
  mode = 'card'; showHud(false); SFX.play('win');
  const sc = G.scores[L.id] || 0, nextI = G.li + 1, last = nextI >= LEVELS.length || LEVELS[nextI].stage !== L.stage;
  showModal(`<div class="eyebrow">Смена ${L.id} · ${L.year}</div><h2>Смена сдана</h2>
    <div class="stars">${'★'.repeat(sc >= 9 ? 3 : sc >= 6 ? 2 : 1)}<span>${'★'.repeat(3 - (sc >= 9 ? 3 : sc >= 6 ? 2 : 1))}</span></div>
    <p class="intro">Очки за смену: <b>${sc} / 10</b> · Всего: <b>${total()}</b> / ${MAXSCORE}</p>
    <div class="got"><img src="${iconURL(L.reward.kind)}"> Получено: <b>${L.reward.name}</b></div>
    <div class="btns"><button class="btn big" id="bNext">${last ? 'К итоговому блицу ➔' : 'Следующая смена ➔'}</button></div>`);
  saveGame();
  $('bNext').onclick = () => { if (last) openQuiz(L.stage, nextI); else startLevel(nextI); };
}
function openQuiz(stage, nextI) {
  mode = 'card'; const qs = QUIZ[stage]; let i = 0, got = 0;
  const draw = () => {
    const q = qs[i];
    showModal(`<div class="stageTag" style="background:${STAGES[stage].col}">❓ Блиц · ${STAGES[stage].roman}</div><div class="qn">Вопрос ${i + 1} из ${qs.length} · +3 очка</div>
      <h3 class="q">${q.q}</h3><div class="opts">${q.o.map((o, k) => `<button class="opt" data-k="${k}">${o}</button>`).join('')}</div><div class="expl" id="expl"></div>`);
    document.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const k = +b.dataset.k, ok = k === q.c; SFX.play(ok ? 'ok' : 'bad'); if (ok) got++;
      document.querySelectorAll('.opt').forEach((x, j) => { x.disabled = true; if (j === q.c) x.classList.add('right'); else if (j === k) x.classList.add('wrong'); });
      $('expl').innerHTML = `<p>${q.e}</p><button class="btn big" id="qn">${i < qs.length - 1 ? 'Дальше ➔' : 'Завершить ➔'}</button>`;
      $('qn').onclick = () => { if (i < qs.length - 1) { i++; draw(); } else { G.quiz[stage] = Math.max(G.quiz[stage] || 0, got * 3); saveGame(); stageOutro(stage, got, nextI); } };
    });
  };
  draw();
}
function stageOutro(stage, got, nextI) {
  const st = STAGES[stage], lines = { 1: 'От свечи Яблочкова до «лампочки Ильича» — чуть больше сорока лет. Электричество вошло в каждый дом страны.', 2: 'Единая энергосистема — одна из самых сложных машин, созданных людьми. И её надо держать в равновесии каждую секунду.', 3: 'Солнце на Земле — пока цель на горизонте. Но сегодня по чертежам и в лабораториях к ней уже идут.' };
  showModal(`<div class="stageTag" style="background:${st.col}">${st.roman} завершён</div><h2>${st.title}</h2>
    <p class="intro">Блиц: <b>${got} из ${QUIZ[stage].length}</b> верно (+${got * 3}).</p><div class="frame">${lines[stage]}</div>
    <div class="btns"><button class="btn big" id="bGo">${nextI >= LEVELS.length ? 'Город 2050 года ➔' : 'Дальше ➔'}</button></div>`);
  $('bGo').onclick = () => nextI >= LEVELS.length ? openFinale() : startLevel(nextI);
}
function openFinale() {
  mode = 'finale'; const tt = total(), pct = tt / MAXSCORE;
  const rank = pct >= .9 ? ['Главный инженер будущего', 'Город 2050 года сияет на полную: вы провели страну от свечи до Солнца без единого блэкаута.']
    : pct >= .72 ? ['Диспетчер энергосистемы', 'Надёжный баланс и уверенное управление сложными сетями всех трёх эпох.']
    : pct >= .5 ? ['Инженер-электрик', 'Крепкая база: основные узлы работают, резервы можно усилить.'] : ['Лампочка на старте', 'Первые искры зажжены, но сети ещё не хватает устойчивости.'];
  const sc = s => LEVELS.filter(l => l.stage === s).reduce((a, l) => a + (G.scores[l.id] || 0), 0) + (G.quiz[s] || 0);
  const mx = s => LEVELS.filter(l => l.stage === s).length * 10 + QUIZ[s].length * 3;
  showModal(`<div class="stageTag" style="background:#7a4ad0">🏆 Финал · Город 2050</div><canvas id="city" width="1160" height="360" class="banner" data-w="580" data-h="180"></canvas>
    <div class="rank"><small>Присвоено звание</small><h2>«${rank[0]}»</h2><p>${rank[1]}</p></div>
    <div class="tri">${[1, 2, 3].map(s => `<div><b style="color:${STAGES[s].col}">${STAGES[s].roman}</b><span>${sc(s)} / ${mx(s)}</span></div>`).join('')}</div>
    <p class="intro">Итого: <b>${tt} / ${MAXSCORE}</b></p>
    <div class="btns"><button class="btn ghost" id="bCh">📖 Выбрать главу</button><button class="btn big" id="bAgain">↻ Сыграть заново</button></div>`);
  const c = $('city'), x = c.getContext('2d'); let a = 0;
  const loop = () => {
    if (mode !== 'finale') return; a += .016; x.setTransform(2, 0, 0, 2, 0, 0);
    const gr = x.createLinearGradient(0, 0, 0, 180); gr.addColorStop(0, '#0a0620'); gr.addColorStop(.6, '#2a1858'); gr.addColorStop(1, '#a8506a'); x.fillStyle = gr; x.fillRect(0, 0, 580, 180);
    const rr = RNG(3); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${.3 + .5 * Math.abs(Math.sin(a * 2 + i))})`; x.fillRect(rr() * 580, rr() * 90, 1.6, 1.6); }
    const bl = [[20, 44, 70], [70, 38, 96], [120, 56, 80], [196, 70, 128], [278, 50, 94], [334, 44, 110], [386, 60, 84], [452, 46, 100], [506, 50, 76]];
    bl.forEach((b, i) => {
      const lit = pct * 1.25 > (i + 1) / bl.length * .85 + .05, tower = i === 3;
      box(x, b[0], 180 - b[2], b[1], b[2], lit ? '#27325a' : '#141a30', 2, i * 7, .6);
      if (lit) for (let wy = 180 - b[2] + 8; wy < 170; wy += 12) for (let wx = b[0] + 7; wx < b[0] + b[1] - 8; wx += 10) { x.fillStyle = (wx * wy) % 7 < 2 ? '#2a3a68' : (tower ? '#ffb070' : '#ffe08a'); x.fillRect(wx, wy, 5, 7); }
    });
    if (pct > .3) { const cx = 231, cy = 40, r = 16 + Math.sin(a * 3) * 2; glow(x, cx, cy, r * 4, '#ff9a5a', .9); x.save(); x.globalCompositeOperation = 'lighter'; circle(x, cx, cy, r * .6, '#fff2d0', 0); x.restore(); x.strokeStyle = 'rgba(170,110,255,.8)'; x.lineWidth = 3; x.beginPath(); x.ellipse(cx, cy, r * 1.6, r * .8, 0, 0, TAU); x.stroke(); }
    x.fillStyle = '#10142a'; x.fillRect(0, 172, 580, 8);
    requestAnimationFrame(loop);
  };
  loop();
  $('bAgain').onclick = () => { G.scores = {}; G.quiz = {}; G.inv = []; G.maxLi = 0; startLevel(0); };
  $('bCh').onclick = () => { mode = 'play'; openMenuFromFinale(); };
}
function openMenuFromFinale() { loadLevel(G.li >= LEVELS.length ? LEVELS.length - 1 : G.li); mode = 'play'; openMenu(); }

/* ---------- ввод ---------- */
const MOVE = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'] };
addEventListener('keydown', e => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  if (!keys.has(e.code)) {
    keys.add(e.code); SFX.init();
    if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') { if (mode === 'play' || mode === 'dialog') act(); }
    if (e.code === 'Escape') { if (mode === 'play') openMenu(); else if (mode === 'menu') { hideModal(); mode = 'play'; showHud(true); } else if (mode === 'puzzle' && !PZres) closePuzzle(); }
  }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
function holdBtn(id, code) {
  const el = $(id), on = e => { e.preventDefault(); SFX.init(); keys.add(code); el.classList.add('on'); }, off = () => { keys.delete(code); el.classList.remove('on'); };
  el.addEventListener('pointerdown', on); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, off);
}
holdBtn('btnL', 'ArrowLeft'); holdBtn('btnR', 'ArrowRight');
$('btnA').addEventListener('pointerdown', e => { e.preventDefault(); SFX.init(); act(); });
$('dlgBox').addEventListener('pointerdown', e => { e.preventDefault(); if (e.target.id !== 'dlgNext') advanceDialog(); });
$('dlgNext').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); advanceDialog(); });
$('hudMenu').addEventListener('pointerdown', e => { e.preventDefault(); SFX.init(); openMenu(); });
$('hudSnd').addEventListener('pointerdown', e => { e.preventDefault(); SFX.init(); SFX.setMuted(!SFX.muted); $('hudSnd').textContent = SFX.muted ? '🔇' : '🔊'; });
document.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- обновление ---------- */
function update(dt) {
  T += dt;
  if (mode === 'play') {
    const l = keys.has('ArrowLeft') || keys.has('KeyA'), r = keys.has('ArrowRight') || keys.has('KeyD');
    const vx = (r ? 1 : 0) - (l ? 1 : 0); P.vx = vx * 300; P.x = clamp(P.x + P.vx * dt, 70, L.W - 70);
    if (vx) { P.face = vx; P.ph += dt * 10; P.mode = 'walk'; P.st = (P.st || 0) + dt; if (P.st > .32) { P.st = 0; SFX.play('step'); } } else { P.mode = 'idle'; P.ph = 0; }
    near = findNear(); $('btnA').textContent = near ? '⚙ ' + labelOf(near).split(':')[0] : '⚙ Действие';
  }
  if (mode === 'play' || mode === 'dialog') {
    cam += (clamp(P.x - V.w * .4, 0, Math.max(0, L.W - V.w)) - cam) * Math.min(1, dt * 6);
    /* собака: идёт к ближайшему ненайденному предмету, лает; иначе следует за игроком */
    let tx = P.x - P.face * 75, spd = 250;
    if (R.met) {
      const it = L.items.map((m, k) => ({ m, k })).filter(o => !R.got[o.k]).sort((a, b) => Math.abs(a.m.x - P.x) - Math.abs(b.m.x - P.x))[0];
      if (it && Math.abs(it.m.x - P.x) < 900 && Math.abs(it.m.x - P.x) > 80) tx = it.m.x - 70;
    }
    const d = tx - DOG.x;
    if (Math.abs(d) > 14) { DOG.x += Math.sign(d) * Math.min(Math.abs(d), spd * dt); DOG.face = Math.sign(d); DOG.mode = 'run'; DOG.ph += dt * 16; }
    else { DOG.mode = 'sit'; if (R.met && Math.abs(tx - P.x) > 120) { DOG.bark -= dt; if (DOG.bark <= 0) { DOG.bark = 3.2; SFX.play('bark'); DOG.barking = .5; } } DOG.face = Math.sign(P.x - DOG.x) || 1; }
    if (DOG.barking > 0) { DOG.barking -= dt; DOG.mode = 'bark'; }
  }
  if (mode === 'dialog' && D) {
    const l = D.lines[D.i];
    if (D.ch < l.text.length) { const o = Math.floor(D.ch); D.ch = Math.min(l.text.length, D.ch + dt * 55); if (Math.floor(D.ch) !== o && Math.floor(D.ch) % 3 === 0 && l.who !== 'board') SFX.play('talk'); $('dlgText').textContent = l.text.slice(0, Math.floor(D.ch)); }
    D.tick += dt; if (D.tick > .12) { D.tick = 0; portrait(l, T); }
  }
  if (mode === 'puzzle' && PZ) {
    if (!PZres) { PZ.update(dt); if (PZ.done) { setTimeout(() => { if (PZ && PZ.done && !PZres) puzResult(); }, 900); PZ.done2 = true; } }
  }
}

/* ---------- отрисовка ---------- */
const GROUND = {};
function groundTile(name) {
  const key = name + '@' + Q; if (GROUND[key]) return GROUND[key];
  const Th = THEMES[name], c = mkCanvas(800 * Q, GH * Q), x = c.getContext('2d'); x.scale(Q, Q); const r = RNG(77);
  x.fillStyle = Th.ground; x.fillRect(0, 0, 800, GH);
  blotches(x, 0, 0, 800, GH, '#000', 40, 3, 40, .14); blotches(x, 0, 0, 800, GH, '#fff4d0', 26, 4, 36, .06);
  x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= 80; i++) x.lineTo(i * 10, 20 + Math.sin(i / 80 * TAU * 3) * 3 + Math.sin(i / 80 * TAU * 11) * 1.4);
  x.lineTo(800, 0); x.closePath(); x.fillStyle = Th.top; x.fill();
  x.beginPath(); for (let i = 0; i <= 80; i++) { const yy = 20 + Math.sin(i / 80 * TAU * 3) * 3 + Math.sin(i / 80 * TAU * 11) * 1.4; i ? x.lineTo(i * 10, yy) : x.moveTo(0, yy); } x.strokeStyle = INK; x.lineWidth = 3; x.stroke();
  if (Th.plat === 'wood') for (let i = 0; i < 10; i++) line(x, i * 80 + 4, 22, i * 80 - 6, GH, 'rgba(20,10,5,.35)', 2.5);
  else if (Th.plat === 'iron' || Th.plat === 'steel') { for (let i = 0; i < 10; i++) { line(x, i * 80, 22, i * 80, GH, 'rgba(0,0,0,.35)', 2.5); circle(x, i * 80 + 12, 34, 3, 'rgba(255,255,255,.28)', 0); circle(x, i * 80 + 68, 34, 3, 'rgba(255,255,255,.28)', 0); } line(x, 0, 74, 800, 74, 'rgba(0,0,0,.3)', 2); }
  else { for (let i = 0; i < 8; i++) { line(x, i * 100, 22, i * 100, GH, 'rgba(120,120,255,.25)', 2); } line(x, 0, 70, 800, 70, 'rgba(120,150,255,.25)', 2); }
  for (let i = 0; i < 26; i++) ellipse(x, r() * 800, 30 + r() * 80, 2 + r() * 5, 1.5 + r() * 2.5, alpha('#000', .22), 0);
  return GROUND[key] = c;
}
function drawFx(kind, t) {
  const r = RNG(11), fw = V.w + 200;
  for (let i = 0; i < 48; i++) {
    const sx = r(), sy = r(), sp = .4 + r(), par = .5 + r() * .6;
    let x = ((sx * fw + t * 14 * sp * (kind === 'petals' ? 3 : kind === 'rain' ? -2 : 1) - cam * par) % fw + fw) % fw - 100, y, col, s = 1.2 + r() * 2.2;
    if (kind === 'snow') { y = ((sy * V.h + t * 40 * sp) % V.h); x += Math.sin(t + i) * 12; col = 'rgba(255,255,255,.75)'; circle(g, x, y, s, col, 0); }
    else if (kind === 'sparks') { y = V.gy - ((t * 50 * sp + sy * V.h) % (V.h * .7)); col = `rgba(255,${150 + Math.floor(r() * 80)},60,${.8 - (V.gy - y) / (V.h * .9)})`; circle(g, x + Math.sin(t * 2 + i) * 8, y, s * .8, col, 0); }
    else if (kind === 'petals') { y = ((sy * V.h + t * 22 * sp) % V.h); g.save(); g.translate(x, y); g.rotate(t * sp + i); ellipse(g, 0, 0, s * 2.2, s, i % 2 ? 'rgba(240,200,90,.8)' : 'rgba(255,245,230,.8)', 0); g.restore(); }
    else if (kind === 'rain') { y = ((sy * V.h + t * 560 * sp) % V.h); line(g, x, y, x - 6, y + 20, 'rgba(180,210,255,.4)', 1.4); }
    else if (kind === 'motes') { y = V.h * .2 + ((sy * V.h * .8 - t * 10 * sp) % (V.h * .8) + V.h * .8) % (V.h * .8); circle(g, x, y, s, `rgba(150,220,255,${.2 + .4 * Math.abs(Math.sin(t + i))})`, 0); }
    else { y = ((sy * V.h * .8 + t * 6 * sp) % (V.h * .8)) + V.h * .1; circle(g, x, y, s, 'rgba(255,230,170,.35)', 0); }
  }
}
function bubble(x, y, text, col = '#fff6d0') {
  g.font = `bold 15px ${FONT}`; const w = g.measureText(text).width + 24;
  g.save(); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.roundRect(x - w / 2 + 2, y - 13, w, 30, 15); g.fill(); g.restore();
  ink(g, [[x - 7, y + 13], [x, y + 24], [x + 7, y + 13]], col, 2.4, 3, .2);
  rrect(g, x - w / 2, y - 16, w, 30, 15, col, 2.6); txt(g, text, x, y, 15, '#22160f');
}
function drawStation(x, y, st, done) {
  if(st.puz==='wires') return antiqueStation(g,x,y,done);
  const Th = THEMES[L.theme];
  if (st.kind === 'lamppost') {
    box(g, x - 26, y - 14, 52, 14, '#4a4a54', 2.6); ink(g, [[x - 8, y - 14], [x - 5, y - 230], [x + 5, y - 230], [x + 8, y - 14]], '#2c2c34', 2.8, 4, .6);
    for (const dy of [-190, -120]) box(g, x - 12, y + dy, 24, 8, '#4a4a54', 2);
    ink(g, [[x - 22, y - 236], [x - 16, y - 276], [x + 16, y - 276], [x + 22, y - 236]], '#2c2c34', 2.8, 5, .6);
    if (done) { glow(g, x, y - 255, 230, '#fff0b0', .9); circle(g, x, y - 255, 14, '#fffbe0', 2.4); } else circle(g, x, y - 255, 12, '#3a3a40', 2.4);
  } else {
    const w = 150, h = 130;
    ink(g, [[x - w / 2 + 6, y - h], [x + w / 2 - 6, y - h], [x + w / 2 + 6, y], [x - w / 2 - 6, y]], mix(Th.top, '#2a1a20', .45), 3, (x | 0), 1.2);
    box(g, x - 54, y - h + 14, 108, 54, done ? '#1d3a2a' : '#0d1620', 2.8);
    g.save(); g.beginPath(); g.rect(x - 54, y - h + 14, 108, 54); g.clip();
    if (done) { for (let i = 0; i < 4; i++) line(g, x - 46, y - h + 26 + i * 11, x - 46 + 30 + (i * 17) % 50, y - h + 26 + i * 11, '#7bf09a', 3); }
    else { g.strokeStyle = Th.light; g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i <= 18; i++) g.lineTo(x - 50 + i * 5.6, y - h + 41 + Math.sin(i * .9 + T * 5) * 12); g.stroke(); }
    g.restore();
    for (let i = 0; i < 5; i++) circle(g, x - 44 + i * 22, y - 38, 5.5, done ? '#5ae08a' : (Math.sin(T * 5 + i * 1.7) > 0 ? '#ffcc4a' : '#8a4a2a'), 2);
    for (let i = 0; i < 3; i++) box(g, x - 40 + i * 30, y - 28 + 12, 18, 8, '#2a2a34', 1.6);
    line(g, x + 52, y - h, x + 60, y - h - 40, '#2a2a34', 4); circle(g, x + 60, y - h - 44, 5, done ? '#5ae08a' : '#ff5a4a', 2);
    if (!done) glow(g, x, y - 60, 140, Th.light, .25);
  }
}
function drawExit(x, y, open) {
  const Th = THEMES[L.theme];
  rrect(g, x - 34, y - 130, 68, 130, 34, open ? alpha('#a8ffc0', .25) : 'rgba(140,150,170,.18)', 3);
  g.strokeStyle = open ? '#7bf09a' : 'rgba(200,200,210,.6)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 34, y - 130, 68, 130, 34); g.stroke();
  txt(g, open ? '➜' : '✕', x, y - 62, 34, open ? '#9affb4' : '#aab');
  if (open) glow(g, x, y - 62, 120, '#7bf09a', .35 + Math.sin(T * 3) * .1);
  txt(g, open ? 'ДАЛЕЕ' : 'ВЫХОД', x, y - 146 + Math.sin(T * 3) * 2, 14, open ? '#caffd8' : '#aab');
}
function drawItemProp(x, y, kind) {
  const b = Math.sin(T * 3 + x) * 5;
  glow(g, x, y - 52 + b, 66, '#ffe9a0', .55);
  ellipse(g, x, y + 1, 22, 5, 'rgba(0,0,0,.25)', 0);
  drawIcon(g, kind, x, y - 48 + b, 46);
  for (let i = 0; i < 3; i++) { const a = T * 2 + i * 2.1; circle(g, x + Math.cos(a) * 30, y - 48 + b + Math.sin(a) * 22, 2.2, '#fff6c0', 0); }
}
function drawBoardProp(x, y, read) {
  limb(g, [[x - 20, y], [x - 20, y - 70]], 8, '#6a4a34'); limb(g, [[x + 20, y], [x + 20, y - 70]], 8, '#6a4a34');
  box(g, x - 36, y - 110, 72, 54, '#d9c9a0', 2.8, (x | 0), 1.2); txt(g, 'i', x, y - 82, 34, '#8a3a2a');
  for (let i = 0; i < 2; i++) line(g, x - 26, y - 100 + i * 7, x + 26, y - 100 + i * 7, '#8a7a5a', 1.5);
}
function render() {
  V = { w: W / S, h: H / S, gy: H / S - GH };
  g.setTransform(dpr * S, 0, 0, dpr * S, 0, 0);
  if (!L || mode === 'loading' || mode === 'title') { const gr = g.createLinearGradient(0, 0, 0, V.h); gr.addColorStop(0, '#2a1a3a'); gr.addColorStop(1, '#a8506a'); g.fillStyle = gr; g.fillRect(0, 0, V.w, V.h); if (mode === 'title') { drawScenery(g, 'petersburg', Q, T * 30, T, V); } return; }
  const Th = THEMES[L.theme];
  drawScenery(g, L.theme, Q, cam, T, V);
  const gt = groundTile(L.theme), off = -((cam % 800) + 800) % 800;
  for (let x = off; x < V.w; x += 800) g.drawImage(gt, x, V.gy, 801, GH);
  const fy = V.gy + 62;
  g.save(); g.translate(-cam, 0);
  /* реквизит */
  const vis = x => x > cam - 260 && x < cam + V.w + 260;
  L.boards.forEach(b => vis(b.x) && drawBoardProp(b.x, fy, false));
  if (vis(L.station.x)) drawStation(L.station.x, fy, L.station, R.puzDone);
  if (vis(L.W - 150)) drawExit(L.W - 150, fy, R.puzDone);
  L.items.forEach((it, k) => { if (!R.got[k] && vis(it.x)) drawItemProp(it.x, fy, it.kind); });
  /* люди */
  L.npcs.forEach((n, k) => {
    if (!vis(n.x)) return; const talking = D && D.npc === n && mode === 'dialog' && D.lines[D.i].who === 'npc';
    drawPerson(g, n.x, fy, n.look, { t: T + k, facing: Math.sign(P.x - n.x) || 1, mode: talking ? 'talk' : 'idle' });
    if (!R.talked[k]) { const by = fy - 150 + Math.sin(T * 3 + k) * 4; ellipse(g, n.x, by, 15, 15, '#ffe27a', 2.6); txt(g, n.first && !R.met ? '!' : '…', n.x, by + 1, 20, '#22160f'); }
  });
  drawDog(g, DOG.x, fy, { t: T, facing: DOG.face, mode: DOG.mode === 'bark' ? 'bark' : DOG.mode, phase: DOG.ph });
  drawPerson(g, P.x, fy, L.hero, { t: T, facing: P.face, phase: P.ph, mode: P.mode });
  if (near && mode === 'play') { const tx = near.x, ty = fy - (near.type === 'station' ? 200 : near.type === 'item' ? 110 : 170); bubble(tx, ty, (IS_TOUCH ? '' : '[E] ') + labelOf(near)); }
  g.restore();
  drawFx(Th.fx, T);
  if (Th.indoor) { const gr = g.createRadialGradient(V.w / 2, V.h / 2, V.h * .3, V.w / 2, V.h / 2, V.h * .95); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(0, 0, V.w, V.h); }
  else { g.fillStyle = alpha(Th.light, .06); g.fillRect(0, 0, V.w, V.h); }
}
function renderPuzzle() { if (mode !== 'puzzle' || !PZ) return; pg.setTransform(ppr, 0, 0, ppr, 0, 0); PZ.frame(pg); if (PZ.titles) $('puzTitle').textContent = L.station.title + ' · ' + PZ.title; }

let last = 0;
function frame(ts) {
  if(paused){last=ts; requestAnimationFrame(frame); return;}
  const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
  try { update(dt); render(); renderPuzzle(); } catch (e) { console.error(e); window.__err = (window.__err || '') + e.stack + '\n'; }
  requestAnimationFrame(frame);
}

/* ---------- запуск ---------- */
async function boot() {
  const ready = connectVK();
  resize();
  try { await Promise.all([document.fonts.load(`bold 20px ComicG`), document.fonts.load(`20px ComicG`), document.fonts.load(`italic 20px LoraI`), document.fonts.load(`bold 20px Bitter`)]); } catch (e) {}
  const pc = makePaperURL(); $('paper').style.backgroundImage = `url(${pc})`;
  await ready; L = LEVELS[0]; openTitle(); $('boot').remove(); requestAnimationFrame(frame);
}
function makePaperURL() { makePaper(); return PAPER.toDataURL('image/png'); }
window.GAME = { G, get L() { return L; }, get R() { return R; }, get P() { return P; }, get PZ() { return PZ; }, get mode() { return mode; }, act, loadLevel, startLevel, openChapterCard, hideModal, finishLevel, openQuiz, openFinale, set mode(v) { mode = v; }, setX(x) { P.x = x; cam = clamp(x - V.w * .4, 0, L.W - V.w); }, say, puzResult, total };
boot();
