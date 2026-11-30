// Интерактив главы (v2). Текст уже в HTML; здесь: показ одного экрана по #s-<id>, ставка, ходы, шаги, плитки,
// перерисовка сцены из состояния движка, реакции героев, прогресс и "прошёл сам".
// Правила (qa/QA-ПЛАН.md): addEventListener, а не onclick; интерактивные элементы не пересоздаются (innerHTML только у SVG сцены,
// фокус возвращается); состояние экрана собирается из данных главы, а не из истории ходов; pushState на экран, replaceState на шаг.
import { worldStrip, laptop, siteOf } from '../ds/scene.js';
import { isWin, erased, outcomeFor } from './rules.js';
import { track, hit } from './track.js';
import { store, initTheme, initMenu, initBanner, copyText } from './common.js';
import { markDone } from './progress.js';

const D = JSON.parse(document.getElementById('gt-data').textContent);
const t = (id) => (id in D.strings ? D.strings[id] : id);
const SC = new Map(D.screens.map((s) => [s.id, s]));
const ORDER = D.screens.map((s) => s.id);
// свой якорь экрана (proverka: #proverka); #s-<id> работает для всех экранов
const ANCHOR = Object.fromEntries(D.screens.filter((s) => s.anchor).map((s) => [s.id, s.anchor]));
const BY_ANCHOR = Object.fromEntries(Object.entries(ANCHOR).map(([id, a]) => [a, id]));
const hashOf = (id) => '#' + (ANCHOR[id] || 's-' + id);
const KEY = `gt:v1:${D.id}`;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const memo = {};
let cur = null, busy = null, blinkTimer = 0, idleTimer = 0;

// ---------- прогресс: gt:v1:ch01 = {schema, contentRev, screenId, bet, clean, grid, short, ask, check, own} ----------
// check - первый ответ на proverka (A/B/C), own - первый ответ "Своими словами" на финале; оба - чтобы check_answer ушёл один раз
let P = store.get(KEY);
if (!P || typeof P !== 'object' || Array.isArray(P) || P.schema !== 1 || P.contentRev !== D.contentRev) P = { schema: 1, contentRev: D.contentRev, screenId: null, bet: null, clean: null, grid: '', short: null, ask: null, check: null, own: null, grids: {} };
// "Начать сначала" с хаба (плейтест 29.11): хаб ставит метку в sessionStorage, а не стирает прогресс. Глава стартует с чистого P в памяти,
// но в localStorage пишет только после первого действия человека: промах пальцем и "назад" на хаб не теряют место в главе.
let hold = false;
try { if (sessionStorage.getItem('gt:restart') === KEY) { sessionStorage.removeItem('gt:restart'); hold = true; P = { schema: 1, contentRev: D.contentRev, screenId: null, bet: null, clean: null, grid: '', short: null, ask: null, check: null, own: null, grids: {} }; } } catch (e) { /* приватный режим */ }
if (hold) { const go = (e) => { if (e.type === 'keydown' && !['Enter', ' '].includes(e.key)) return; hold = false; store.set(KEY, P); removeEventListener('click', go, true); removeEventListener('keydown', go, true); }; addEventListener('click', go, true); addEventListener('keydown', go, true); }
const save = () => { if (!hold) store.set(KEY, P); };
const BET = D.screens.find((s) => s.mode === 'bet');   // экран ставки главы (01: stavka, 03: gotovo)
const betLabel = (b) => { const o = BET?.options.find((x) => x.id === b); return o ? t(o.label) : ''; };

// ---------- состояние экрана ----------
function fresh(sc) {
  const worlds = {};
  for (const w of sc.scene?.worlds || []) worlds[w.id] = { ...w };
  return { worlds, done: [], step: 0, hint: 0, hintList: sc.hints || [], fill: [], stack: [], outcome: null, fails: 0, solved: false };
}
const M = (id) => (memo[id] ||= fresh(SC.get(id)));
const sectionOf = (id) => document.getElementById('s-' + id);

// ---------- сцена ----------
function drawWorld(sec, w, react = false) {
  const fig = $(`[data-world="${w.id}"]`, sec);
  if (!fig) return;
  fig.hidden = !!w.hidden;          // и у строки-мира: она может появиться после хода (03.5)
  if (w.lineOnly) return;
  const line = $('.line', fig);
  if (line) { line.hidden = !w.line; if (w.line) line.textContent = t(w.line); }
  const st = D.states[w.state];
  const focused = fig.contains(document.activeElement) ? document.activeElement.dataset?.tap : null;
  const svg = worldStrip({ ...w, labels: D.labels, word: w.word ? t(w.word) : '' }, st, t, { focus: w.focus, aria: w.title ? t(w.title) : '', states: D.states });
  $('.strip', fig).outerHTML = svg; // svg.strip или div.strip (diff строками - HTML)
  if (focused) $(`[data-tap="${focused}"]`, fig)?.focus();
  if (react && !reduced()) requestAnimationFrame(() => $$('.hero[data-react]:not([data-react=""]), .ev', fig).forEach((h) => h.classList.add('go')));
}
function applySet(sec, m, set, react = true) {
  for (const [wid, over] of Object.entries(set || {})) {
    if (!m.worlds[wid]) continue;
    const prev = m.worlds[wid];
    m.worlds[wid] = { ...prev, ...over, tap: { ...(prev.tap || {}), ...(over.tap || {}) }, marks: { ...(prev.marks || {}), ...(over.marks || {}) } };
    drawWorld(sec, m.worlds[wid], react);
  }
  syncN(sec, m);
}
// сетка сцены по числу видимых миров: скрытый мир не держит пустую колонку (01.2 до тапа, proverka до ответа)
function syncN(sec, m) {
  const scn = $('.scene', sec);
  if (scn) scn.className = scn.className.replace(/\bn\d\b/, 'n' + Object.values(m.worlds).filter((w) => !w.hidden && !w.lineOnly && !w.duo && !w.wide).length);
}
const redrawAll = (sec, m) => { Object.values(m.worlds).forEach((w) => drawWorld(sec, w)); syncN(sec, m); };

// ---------- адрес: #s-<id> или #s-<id>&b=<ставка друга> ----------
function parseHash(h) {
  const a = /^#([a-z0-9-]+)$/.exec(h || '');
  if (a && BY_ANCHOR[a[1]]) return { id: BY_ANCHOR[a[1]], friend: null };
  const m = /^#s-([a-z0-9-]+)(?:&b=([ABC]))?$/.exec(h || '');
  return m && SC.has(m[1]) ? { id: m[1], friend: m[2] || null } : null;
}
let friend = null;
function show(id, { push = false, focus = true } = {}) {
  if (!SC.has(id)) id = D.start;
  finish();
  closePop();
  clearTimeout(idleTimer);
  if (push) history.pushState({ s: id }, '', hashOf(id));
  $$('.screen').forEach((s) => { const on = s.dataset.screen === id; s.classList.toggle('on', on); s.classList.toggle('live', on); s.classList.toggle('offscreen', !on); });
  cur = id;
  const sc = SC.get(id), sec = sectionOf(id);
  // вход на 01.9 (и перезагрузка): отметка и сетка ходов считаются заново с этого экрана; "прошёл сам" появится только после первой фразы
  // "прошёл сам" по фразе считается только в главе со словом вечера (01); в главе 03 его ставят ходы 03.5 и 03.7 (screen.clean)
  if (sc.mode === 'tiles' && !memo[id]) { if (D.eveningWord) P.clean = null; P.grid = ''; P.short = null; save(); }
  if (sc.grid && !memo[id]) { (P.grids ||= {})[sc.grid.key] = ''; save(); } // сетка экрана (03.5 "Строка") считается заново с входа
  const m = M(id);
  enter(sc, sec, m);
  const i = ORDER.indexOf(id);
  const pct = Math.round((i / (ORDER.length - 1)) * 100);
  const bar = $('.frame .bar');
  if (bar) { bar.setAttribute('aria-valuenow', pct); bar.firstElementChild.style.setProperty('--p', pct + '%'); }
  const back = $('[data-back]'), prev = i > 0 ? ORDER[i - 1] : null;
  if (back) { back.setAttribute('aria-disabled', String(!prev)); back.href = prev ? hashOf(prev) : '#'; }
  P.screenId = id; save();
  window.scrollTo(0, 0);
  if (focus) $('h2', sec)?.focus({ preventScroll: true });
  blink(sec);
  hit(location.pathname + '#s-' + id);
}

function enter(sc, sec, m) {
  // тексты по ставке
  $$('[data-bettext]', sec).forEach((p) => {
    const k = p.dataset.bettext;
    p.hidden = !(k === 'none' ? !P.bet || (sc.betText.A && P.bet !== 'A') : k === 'bet' ? !!P.bet : P.bet === k);
  });
  $$('[data-fill="bet"]', sec).forEach((s) => { s.textContent = betLabel(P.bet); });
  $$('[data-utm]', sec).forEach((p) => { p.hidden = new URLSearchParams(location.search).get('utm_source') !== p.dataset.utm; });
  $$('[data-entry]', sec).forEach((p) => { const [k, v] = p.dataset.entry.split('='); p.hidden = new URLSearchParams(location.search).get(k) !== v; });
  if (sc.mode === 'bet' && P.bet) { if (!m.done.includes('bet')) m.done.push('bet'); markBet(sec); }
  if (sc.mode === 'final') {
    $$('[data-pass]', sec).forEach((p) => { p.hidden = p.dataset.pass !== P.clean; });
    markDone(D.id); // gt:v1:done и gt:v1:phrases: отдельные ключи, переживают сброс прогресса главы при новой contentRev
  }
  if (sc.mode === 'result') fillResult(sc, sec);
  // proverka: первый ответ лежит в прогрессе - экран собирается отвеченным (событие повторно не шлётся)
  if (sc.mode === 'check' && P.check && !m.done.length) answer(sc, sec, m, 'check', P.check, { silent: true });
  const anchor = $('[data-sc-anchor]', sec);
  if (anchor) requestAnimationFrame(() => { const b = $('[data-sc-right] [data-act]', sec); anchor.hidden = !b || m.done.length > 0 || b.getBoundingClientRect().top < innerHeight - 40; });
  if (sc.idleHint && !m.done.length) {
    idleTimer = setTimeout(() => { if (cur === sc.id && !m.done.length) $('[data-idle]', sec).hidden = false; }, sc.idleHint.ms);
  }
  redrawAll(sec, m);
  if (sc.mode === 'steps') setStep(sc, sec, m, m.step, { silent: true });
  syncService(sc, sec, m);
}

// ---------- блокировка на время прогона агента ----------
function run(sec, end, ms) {
  finish();
  if (reduced()) { end(); return; }
  sec.classList.add('busy');
  busy = { end, timer: setTimeout(finish, ms) };
}
function finish() { // "Шаг назад" посреди анимации - сразу конечный кадр
  if (!busy) return;
  const b = busy; busy = null; clearTimeout(b.timer);
  $$('.screen.busy').forEach((s) => s.classList.remove('busy'));
  b.end();
}

// ---------- что видно после хода; служебные кнопки по шагу ----------
function isReady(sc, m) {
  if (sc.mode === 'bet') return m.done.includes('bet');
  if (sc.mode === 'steps') return m.step >= sc.steps.length - 1;
  if (sc.mode === 'tiles') return !!(m.outcome && m.outcome.win);
  if (sc.mode === 'check') return m.done.includes('exit');
  if (sc.mode === 'move') {
    if (sc.done === 'some') return sc.doneKeys ? sc.doneKeys.some((k) => m.done.includes(k)) : sc.doneActs.some((a) => m.done.includes('act:' + a));
    const need = [...(sc.acts || []).map((a) => 'act:' + a.id), ...(sc.taps || []).map((x) => 'tap:' + x.id)];
    return sc.done === 'all' ? need.every((k) => m.done.includes(k)) : need.some((k) => m.done.includes(k));
  }
  return true;
}
function syncService(sc, sec, m) {
  const moved = m.done.length > 0 || m.step > 0 || m.fill.some(Boolean) || !!m.outcome;
  $('[data-svc="back"]', sec)?.classList.toggle('on', moved);
  const hb = $('[data-svc="hint"]', sec);
  if (hb) {
    const n = m.hintList.length;
    hb.classList.toggle('on', m.hint < n);   // после 3 из 3 гаснет
    hb.textContent = t('ui.hint').replace('{n}', String(Math.min(m.hint + 1, n))).replace('{m}', String(n));
  }
  if (sc.solution && (m.hint >= 2 || m.fails >= 2)) m.solveShown = true;   // показали один раз - остаётся до победы
  $('[data-svc="solve"]', sec)?.classList.toggle('on', !!sc.solution && !!m.solveShown && !(m.outcome && m.outcome.win) && !m.won);
  const ready = isReady(sc, m);
  $$('[data-teaser]', sec).forEach((a) => a.classList.toggle('wait', !ready));
  $$('[data-skip]', sec).forEach((a) => a.classList.toggle('on', !ready));
  // lastReact (06.2): видна реакция только последнего хода, новая заменяет прежнюю; afterAll - вывод после всех ходов списка
  const moves = m.done.filter((k) => /^(tap|act):/.test(k)), last = moves[moves.length - 1];
  $$('[data-after]', sec).forEach((el) => {
    const k = el.dataset.after;
    let on = k === 'any' ? (sc.afterAny?.acts || []).some((a) => m.done.includes('act:' + a)) : k === 'all' ? (sc.afterAll?.keys || []).every((x) => m.done.includes(x)) : m.done.includes(k);
    if (sc.lastReact && on && /^(tap|act):/.test(k) && k !== last && !(last || '').startsWith(k + ':')) on = false;
    el.classList.toggle('on', on);
  });
  if (sc.sc) { // 01.3: правая панель после Commit - из состояния B: строк нет, "изменений нет", поле сообщения пустое (перерисовка на месте)
    const done = m.done.includes('act:commit'), right = $('[data-sc-right]', sec);
    if (right) {
      $$('[data-sc-row]', right).forEach((r) => { r.hidden = done; });
      $('[data-sc-none]', right).hidden = !done;
      const msg = $('[data-sc-msg]', right); msg.textContent = done ? '' : msg.dataset.text;
    }
  }
  $$('[data-act]', sec).forEach((b) => {
    const def = (sc.acts || []).find((a) => a.id === b.dataset.act);
    if (!def) return;
    if (def.once) b.disabled = m.done.includes('act:' + def.id);
    if (sc.exclusive) b.disabled = m.done.some((k) => k.startsWith('act:')); // 03.7: один ход из трёх, другой - после "Шаг назад"
    if (b.classList.contains('say-line')) b.classList.toggle('on', m.done.includes('act:' + def.id));
  });
}

// ---------- ход ----------
function doMove(sc, sec, m, key, def0, { solved = false } = {}) {
  if (busy || m.done.includes(key)) return;
  if (def0?.requires && !m.done.includes('act:' + def0.requires)) return;
  // cases (06.8): исход хода по отметкам мира (какие строки плана остановлены) - первый подходящий случай
  let def = def0, ck = null;
  if (def0?.cases) {
    const mk = m.worlds[def0.marksWorld]?.marks || {};
    const c = def0.cases.find((x) => Object.entries(x.when || {}).every(([k, v]) => !!mk[k] === v));
    if (!c) return;
    def = { ...def0, ...c, id: def0.id }; ck = key + ':' + c.id;
  }
  m.stack.push({ worlds: JSON.parse(JSON.stringify(m.worlds)), done: [...m.done], won: !!m.won });
  m.done.push(key);
  if (ck) m.done.push(ck);
  // "прошёл сам" на ходах (глава 03): первый ход экрана с clean ставит отметку; ход erase (в коммит ушло без нужной строки) её снимает,
  // "Шаг назад" её не возвращает; решение от тренажёра - "подсказал тренажёр"
  if (sc.clean) {
    if (P.clean == null) P.clean = 'self';
    if (def?.erase) P.clean = 'erased';
    else if (solved && P.clean !== 'erased') P.clean = 'solved';
    save();
  }
  // сетка экрана (03.5): каждый тап-цель до находки дописывает свой знак; после находки не считается
  // grid.first (06): у экрана один знак - за первый ход
  if (sc.grid && def?.grid && !(sc.grid.first && (P.grids || {})[sc.grid.key]) && (sc.grid.first || key === sc.grid.stop || !m.done.includes(sc.grid.stop))) { (P.grids ||= {})[sc.grid.key] = (P.grids[sc.grid.key] || '') + def.grid; save(); }
  if (typeof sc.solution === 'string') { if (key === sc.solution || def?.win) m.won = true; else if (!solved) m.fails++; }
  clearTimeout(idleTimer); $('[data-idle]', sec)?.setAttribute('hidden', '');
  applySet(sec, m, def?.set);
  const said = def?.say && !ck;
  if (said || ck) run(sec, () => syncService(sc, sec, m), 700);
  else syncService(sc, sec, m);
  if (said) $$(`[data-after="${key}"]`, sec).forEach((el) => el.classList.remove('on'));
  if (ck) $$(`[data-after="${ck}"]`, sec).forEach((el) => el.classList.remove('on'));
  // 01.7: нажата только В - вывода нет, А и Б пульсируют раз
  if (def?.pulseIfAlone && !def.pulseIfAlone.some((a) => m.done.includes('act:' + a))) {
    def.pulseIfAlone.forEach((a) => { const b = $(`[data-act="${a}"]`, sec); if (b) { b.classList.remove('pulse-once'); void b.offsetWidth; b.classList.add('pulse-once'); } });
  }
  $$(`.tap[data-tap="${key.split(':')[1]}"]`, sec).forEach((el) => el.classList.add('used'));
  track('move', { screen: sc.id, move: key });
}
function stepBack(sc, sec, m) {
  finish();
  if (sc.mode === 'steps') { if (m.step > 0) setStep(sc, sec, m, m.step - 1); return; }
  if (sc.mode === 'tiles') { tilesBack(sc, sec, m); return; }
  const prev = m.stack.pop();
  if (!prev) return;
  m.worlds = prev.worlds; m.done = prev.done; m.won = prev.won;
  redrawAll(sec, m); syncService(sc, sec, m);
  track('step_back', { screen: sc.id });
}

// ---------- ставка ----------
function markBet(sec) {
  $$('[data-bet]', sec).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bet === P.bet)));
  const f = $('[data-friend]', sec);
  if (f && friend) { f.hidden = false; $('[data-fill="friend"]', f).textContent = betLabel(friend); }
}
function pickBet(sc, sec, m, id) {
  P.bet = id; save();
  if (!m.done.includes('bet')) m.done.push('bet');
  markBet(sec); syncService(sc, sec, m);
  track('bet_pick', { screen: sc.id, option: id, friend });
}

// ---------- шаги ----------
function setStep(sc, sec, m, i, { silent = false } = {}) {
  m.step = i;
  m.worlds = fresh(sc).worlds;
  for (let k = 0; k <= i; k++) for (const [wid, over] of Object.entries(sc.steps[k].set || {})) m.worlds[wid] = { ...m.worlds[wid], ...over };
  if (!silent) run(sec, () => { }, 450);
  redrawAll(sec, m);
  if (!silent && !reduced()) requestAnimationFrame(() => $$('.hero[data-react]:not([data-react=""])', sec).forEach((h) => h.classList.add('go')));
  $$('[data-step]', sec).forEach((li) => li.classList.toggle('on', +li.dataset.step <= i));
  $$('[data-betline]', sec).forEach((s) => { s.hidden = s.dataset.betline !== P.bet; });
  const says = $('[data-says]', sec);
  if (says) says.hidden = i < +(says.dataset.fromStep || 0);
  const nb = $('[data-next]', sec);
  if (nb) { nb.hidden = i >= sc.steps.length - 1; nb.textContent = t('ui.next').replace('{n}', String(i + 2)).replace('{m}', String(sc.steps.length)); }
  if (!silent) history.replaceState({ s: sc.id, step: i }, '', location.pathname + location.search + hashOf(sc.id));
  syncService(sc, sec, m);
}

// ---------- плитки 01.9 ----------
const nextSlot = (m, n) => { for (let i = 0; i < n; i++) if (!m.fill[i]) return i; return -1; };
function drawSlots(sc, sec, m) {
  const ns = nextSlot(m, sc.slots.length), locked = !!m.outcome || !!busy;
  const STATES = ['is-filled', 'is-active', 'is-empty'];
  $$('[data-slot-li]', sec).forEach((li) => {
    const i = +li.dataset.slotLi, f = m.fill[i];
    const tile = f ? sc.slots[i].tiles.find((x) => x.id === f) : null;
    const st = f ? 'is-filled' : i === ns && !locked ? 'is-active' : 'is-empty';
    STATES.forEach((c) => li.classList.toggle(c, c === st));
    const box = $('[data-slot-box]', li);
    box.textContent = tile ? t(tile.label) : t('ui.slotEmpty');
    box.disabled = !f || locked;   // тап по заполненному слоту возвращает плитку
    const tl = $('[data-slot]', li); if (tl) tl.hidden = st !== 'is-active';
  });
  $('[data-slots]', sec)?.classList.toggle('is-busy', !!busy);
  const give = $('[data-give]', sec);
  if (give) give.hidden = ns >= 0 || !!m.outcome;
  $$('[data-outcome]', sec).forEach((el) => el.classList.toggle('on', !!m.outcome && el.dataset.outcome === m.outcome.id && !busy));
  const grid = $('[data-grid]', sec); if (grid) grid.textContent = P.grid ? `${t('s.rezultat.gridPhrase')} ${P.grid}` : '';
  syncService(sc, sec, m);
  if (ns >= 0 && sec.contains(document.activeElement) && document.activeElement.matches('[data-tile]')) $(`[data-slot="${ns}"] [data-tile]`, sec)?.focus();
}
function putTile(sc, sec, m, id) {
  if (busy || m.outcome) return;
  const i = nextSlot(m, sc.slots.length);    // плитка мимо слота встаёт в активный сама
  if (i < 0 || !sc.slots[i].tiles.some((x) => x.id === id)) return;
  m.fill[i] = id;
  drawSlots(sc, sec, m);
  track('tile', { screen: sc.id, slot: i, tile: id });
}
function clearFrom(sc, sec, m, i) { // тап по заполненному слоту: плитку вернуть, следующие очистить
  if (busy || m.outcome) return;
  for (let k = i; k < sc.slots.length; k++) m.fill[k] = null;
  drawSlots(sc, sec, m);
}
function tilesBack(sc, sec, m) {
  if (m.outcome) { // после прогона - проект на минуту назад, фраза остаётся
    m.outcome = null;
    m.worlds = fresh(sc).worlds;
    redrawAll(sec, m); drawSlots(sc, sec, m);
    return;
  }
  let last = -1; m.fill.forEach((f, i) => { if (f) last = i; });
  if (last >= 0) { m.fill[last] = null; drawSlots(sc, sec, m); }
}
function give(sc, sec, m, { solved = false } = {}) {
  if (busy || m.outcome || nextSlot(m, sc.slots.length) >= 0) return;  // двойной тап не шлёт дважды
  const oc = outcomeFor(sc.outcomes, m.fill);
  if (!oc) return;
  const end = D.states[oc.state];
  const win = 'win' in oc ? !!oc.win : isWin(end, sc.win); // глава 03: победа объявлена в исходе (сборка сверила её с ответом)
  m.outcome = { id: oc.id, win };
  if (sc.clean) {                                                     // глава 06: "прошёл сам" на фразе - исход erase (стёр черновик) снимает
    if (P.clean == null) P.clean = 'self';
    if (oc.erase) P.clean = 'erased';
    else if (solved && P.clean !== 'erased') P.clean = 'solved';
  }
  if (D.eveningWord) {                                                // глава 03: экран фразы на "прошёл сам" не влияет
    if (P.clean == null) P.clean = 'self';                            // первая фраза экрана: отметка появляется только с неё
    if (erased(end, D.eveningWord)) P.clean = 'erased';               // фраза стёрла вечер - "прошёл сам" снимается
    else if (solved && P.clean !== 'erased') P.clean = 'solved';      // "Показать решение" -> "вечер цел"
  }
  if (!win && !solved) m.fails++;
  P.grid = (P.grid || '') + (win ? '■' : '□');
  if (win) P.short = m.fill.map((f, i) => t(sc.slots[i].tiles.find((x) => x.id === f).label)).join(' ');
  save();
  // подсказка 1 после исхода говорит про его ошибку; уже взятые подсказки не сбрасываются (счётчик не возвращается к "1 из 3")
  m.hintList = oc.hint ? [oc.hint, sc.hints[1], sc.hints[2]] : sc.hints;
  $('[data-hint-out]', sec).textContent = '';
  // sc.run: какие миры получают состояние исхода и чей герой реагирует (по умолчанию - мир без коммита, как 01.9)
  const R = sc.run || { hero: 'without', type: 'nosave', worlds: ['without', 'site'] };
  const hero = `coder:${oc.reaction === 'straighten' ? 'straight' : oc.reaction === 'squash' ? 'squash' : 'think'}:${R.type}`;
  const set = Object.fromEntries(R.worlds.map((w) => [w, w === R.hero ? { state: oc.state, hero } : { state: oc.state }]));
  drawSlots(sc, sec, m);
  $$('[data-outcome]', sec).forEach((el) => el.classList.remove('on'));
  run(sec, () => { applySet(sec, m, set); drawSlots(sc, sec, m); }, 1200);
  track('give', { screen: sc.id, outcome: oc.id, win, solved });
}

// ---------- варианты с реакцией: "Своими словами" (финал) и вопрос proverka ----------
// Реакция одна: новая заменяет прежнюю. check_answer - только на первый ответ (первый в прогрессе; в памяти - если localStorage недоступен).
function answer(sc, sec, m, group, id, { silent = false } = {}) {
  const spec = group === 'own' ? sc.own : sc.check;
  if (!spec || !spec.options.some((o) => o.id === id)) return;
  m.done = m.done.filter((k) => !k.startsWith(group + ':'));
  m.done.push(group + ':' + id);
  $$(`[data-pick^="${group}:"]`, sec).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === group + ':' + id)));
  if (group === 'check') {
    const first = !m.done.includes('answer');
    if (first) { // до ответа один мир, после - оба (как 01.1); подпись левого мира появляется вместе с правым
      m.done.push('answer');
      if (!m.done.includes('exit')) m.done.push('exit');
      applySet(sec, m, sc.answered, !silent);
      $$('[data-title-later]', sec).forEach((h) => { h.hidden = false; });
    }
  }
  syncService(sc, sec, m);
  if (silent) return;
  const key = group === 'own' ? 'own' : 'check';
  if (P[key] == null && !m[key + 'Sent']) {
    m[key + 'Sent'] = true;
    P[key] = id; save();
    track('check_answer', { screen: sc.id, ok: id === spec.right });
  }
}

// ---------- результат ----------
function fillResult(sc, sec) {
  $$('[data-irony]', sec).forEach((p) => { p.hidden = p.dataset.irony !== P.bet; });
  const right = [].concat(sc.card.rightBet);   // глава 03: ■ дают и Б, и В
  const gb = $('[data-grid-bet]', sec); if (gb) gb.textContent = P.bet ? (right.includes(P.bet) ? '■' : '□') : '';
  $$('[data-gridx]', sec).forEach((b) => { const v = b.dataset.gridx.split(',').map((k) => (P.grids || {})[k] || '').join(''); b.textContent = v; b.closest('[data-gridx-wrap]').hidden = !v; }); // строка сетки из нескольких экранов (06: "Откат" = 06.3 + 06.4)
  const gp = $('[data-grid-phrase]', sec); if (gp) gp.textContent = P.grid || '';
  const short = $('[data-short]', sec); if (short) { short.textContent = P.short || ''; short.hidden = !P.short; }
  const gl = $('[data-gridline]', sec); if (gl) gl.hidden = !P.bet && !P.grid && !Object.values(P.grids || {}).some(Boolean);
  const gbw = $('[data-gridbet-wrap]', sec); if (gbw) gbw.hidden = !P.bet;
  const gpw = $('[data-gridphrase-wrap]', sec); if (gpw) gpw.hidden = !P.grid;
  const cap = $('[data-pic-caption]', sec); if (cap && !matchMedia('(pointer: coarse)').matches) cap.textContent = cap.dataset.desk; // компьютер: правый клик
  const box = $('[data-challenge]', sec);
  if (box && P.bet) {
    const url = box.dataset.challenge + '&b=' + P.bet;
    box.dataset.url = url;
    $$('[data-share-tg]', box).forEach((a) => { a.href = a.href.replace(/url=[^&]+/, 'url=' + encodeURIComponent(url)); });
    $$('[data-share-vk]', box).forEach((a) => { a.href = a.href.replace(/url=[^&]+/, 'url=' + encodeURIComponent(url)); });
  }
  // свой тизер "Проверь, вернёшь ли ты вечер" ведёт без &b=: &b= только в кнопках "поделиться" и "Скопировать"
  const nat = $('[data-share]', sec); if (nat && !navigator.share) nat.hidden = true;
  const img = $('img.card-img', sec); if (img) img.src = P.clean === 'self' ? img.dataset.cardSelf : img.dataset.cardPlain; // картинка "прошёл сам"
  if (P.ask != null) $('[data-ask-react]', sec).hidden = false;
}

// ---------- миниатюра коммита ----------
let popFor = null; // какая точка открыла поповер (второй тап по ней закрывает)
function popSite(el, files, caption) {
  const pop = $('[data-pop]');
  const key = (el.closest('[data-world]')?.dataset.world || '') + ':' + el.dataset.commit;
  if (!pop.hidden && popFor === key) { closePop(); return; }   // второй тап по той же точке - закрыть
  pop.innerHTML = `<svg viewBox="-30 0 260 150" aria-hidden="true">${laptop(0, 6, siteOf(files))}</svg><p></p>`; // svg из своих функций, текст - textContent
  pop.querySelector('p').textContent = caption;
  // в потоке, сразу под полосой мира с этой точкой: ничего не перекрывает, со скроллом не едет
  const fig = el.closest('[data-world]') || el.closest('.scene');
  fig.appendChild(pop);
  pop.hidden = false;
  popFor = key;
}
function closePop() { const p = $('[data-pop]'); if (p && !p.hidden) { p.hidden = true; popFor = null; } }

// ---------- моргание: в покое только оно, 2-6 с ----------
function blink(sec) {
  clearTimeout(blinkTimer);
  const tick = () => {
    blinkTimer = setTimeout(() => {
      if (!document.hidden && !reduced() && cur && sectionOf(cur) === sec) {
        const eyes = $$('.eyes', sec), e = eyes[Math.floor(Math.random() * eyes.length)];
        if (e) { e.classList.add('blink'); setTimeout(() => e.classList.remove('blink'), 120); }
      }
      tick();
    }, 2000 + Math.random() * 4000);
  };
  tick();
}

// ---------- события ----------
async function copyPhrase(sec) {
  const el = $('[data-phrase]', sec), out = $('[data-copy-out]', sec);
  const ok = await copyText(el.textContent, el);
  out.textContent = ok ? out.dataset.ok : matchMedia('(pointer: coarse)').matches ? out.dataset.failPhone : out.dataset.failDesk;
  if (ok) setTimeout(() => { if (out.textContent === out.dataset.ok) out.textContent = ''; }, 2000);
  track('copy_phrase', { ok });
}
function onClick(e) {
  const a = e.target.closest('a[href^="#"]');
  const h = a ? parseHash(a.getAttribute('href')) : null;
  if (a && (h || a.getAttribute('href').startsWith('#s-'))) {
    if (a.matches('[data-teaser]')) track('teaser', { screen: cur, to: h?.id });
    e.preventDefault(); closePop(); show(h ? h.id : D.start, { push: true }); return;
  }
  if (!cur) return;
  const sc = SC.get(cur), sec = sectionOf(cur), m = M(cur);
  if (!e.target.closest('[data-tap="commit"]')) closePop(); // любой тап мимо точки закрывает поповер
  if (!sec.contains(e.target)) return;
  const pick = e.target.closest('[data-pick]');
  if (pick) { const [g, id] = pick.dataset.pick.split(':'); answer(sc, sec, m, g, id); return; }
  if (e.target.closest('[data-check-skip]') && sc.mode === 'check') { // "пропустить": блок выхода без реакции, событие не шлётся
    if (!m.done.includes('exit')) m.done.push('exit');
    syncService(sc, sec, m); return;
  }
  const bet = e.target.closest('[data-bet]');
  if (bet) { pickBet(sc, sec, m, bet.dataset.bet); return; }
  const act = e.target.closest('[data-act]');
  if (act) { const def = sc.acts.find((x) => x.id === act.dataset.act); if (def) doMove(sc, sec, m, 'act:' + def.id, def); return; }
  const svc = e.target.closest('[data-svc]');
  if (svc) {
    const k = svc.dataset.svc;
    if (k === 'back') stepBack(sc, sec, m);
    if (k === 'hint' && m.hintList.length) {
      const i = Math.min(m.hint, m.hintList.length - 1);  // новая заменяет прежнюю, не по кругу
      $('[data-hint-out]', sec).textContent = t(m.hintList[i]);
      m.hint = Math.min(m.hint + 1, m.hintList.length);
      syncService(sc, sec, m); track('hint', { screen: sc.id, n: i + 1 });
    }
    if (k === 'solve' && sc.solution && sc.mode === 'tiles') {
      finish(); m.outcome = null; m.fill = [...sc.solution]; m.worlds = fresh(sc).worlds;
      give(sc, sec, m, { solved: true }); track('solution', { screen: sc.id });
    }
    if (k === 'solve' && typeof sc.solution === 'string' && sc.mode === 'move') { // ход-решение со старта экрана (03.5: строка подсвечена, 03.7: исход Б)
      finish(); m.worlds = fresh(sc).worlds; m.done = []; m.stack = [];
      const [kind, id] = sc.solution.split(':');
      const def = (kind === 'act' ? sc.acts : sc.taps).find((x) => x.id === id);
      redrawAll(sec, m); doMove(sc, sec, m, sc.solution, def, { solved: true }); track('solution', { screen: sc.id });
    }
    return;
  }
  if (e.target.closest('[data-next]') && sc.mode === 'steps') { if (!busy) setStep(sc, sec, m, Math.min(m.step + 1, sc.steps.length - 1)); return; }
  const tile = e.target.closest('[data-tile]');
  if (tile && sc.mode === 'tiles') { putTile(sc, sec, m, tile.dataset.tile); return; }
  const box = e.target.closest('[data-slot-box]');
  if (box && sc.mode === 'tiles' && m.fill[+box.dataset.slotBox]) { clearFrom(sc, sec, m, +box.dataset.slotBox); return; }
  if (e.target.closest('[data-give]')) { give(sc, sec, m); return; }
  const tap = e.target.closest('[data-tap]');
  if (tap) {
    const wid = tap.closest('[data-world]')?.dataset.world;
    if (tap.dataset.tap === 'commit') {
      const st = D.states[m.worlds[wid].state], c = st.commits[tap.dataset.commit];
      if (c) popSite(tap, c.tree, sc.graphWord ? t(sc.graphWord) + ' ' + tap.dataset.commit : t('scene.commit'));
      return;
    }
    const def = (sc.taps || []).find((x) => x.id === tap.dataset.tap);
    if (def?.toggle) { // 06.8: строка плана - отметка "стоп" ставится и снимается; после ответа агенту - только через "Шаг назад"
      if (busy || m.done.some((k) => k.startsWith('act:'))) return;
      const w = m.worlds[def.world]; w.marks = { ...(w.marks || {}), [def.id]: !(w.marks || {})[def.id] };
      drawWorld(sec, w); syncService(sc, sec, m); track('move', { screen: sc.id, move: 'tap:' + def.id });
      return;
    }
    if (def) doMove(sc, sec, m, 'tap:' + def.id, def);
    return;
  }
  if (e.target.closest('[data-copy]')) { copyPhrase(sec); return; }
  if (e.target.closest('[data-share]')) { const url = $('[data-challenge]', sec).dataset.url || $('[data-challenge]', sec).dataset.challenge; navigator.share?.({ url, title: document.title }).catch(() => { }); track('share', { via: 'native' }); return; }
  if (e.target.closest('[data-copy-challenge]')) {
    const box = $('[data-challenge]', sec);
    copyText(box.dataset.url || box.dataset.challenge).then((ok) => { $('[data-share-out]', sec).textContent = ok ? t('s.final.copied') : box.dataset.url || box.dataset.challenge; });
    track('share', { via: 'copy' }); return;
  }
  const ask = e.target.closest('[data-ask]');
  if (ask) { P.ask = +ask.dataset.ask; save(); $('[data-ask-react]', sec).hidden = false; track('ask', { answer: P.ask }); }
}
function onKey(e) {
  if (e.key === 'Escape') closePop();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('[data-tap]')) { e.preventDefault(); onClick({ target: e.target, preventDefault() { } }); }
}

function boot() {
  initTheme(); initMenu(); initBanner();
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  addEventListener('scroll', () => closePop(), { passive: true });
  const onNav = () => { // назад/вперёд браузера, ручная правка адреса; неизвестный id -> начало главы
    const h = parseHash(location.hash);
    if (h?.friend) friend = h.friend;
    if (!h) history.replaceState({ s: D.start }, '', location.pathname + location.search + hashOf(D.start));
    if ((h ? h.id : D.start) !== cur) show(h ? h.id : D.start, { focus: false });
  };
  window.addEventListener('popstate', onNav);
  window.addEventListener('hashchange', onNav);
  document.addEventListener('visibilitychange', () => { if (cur) sectionOf(cur).classList.toggle('offscreen', document.hidden); });
  $$('.screen h2').forEach((h) => h.setAttribute('tabindex', '-1'));
  $$('details.picks-ans').forEach((d) => { d.open = true; }); // без JS ответы свёрнуты (render.mjs pickHtml)
  $$('[data-copy-link]').forEach((a) => a.addEventListener('click', async (e) => { e.preventDefault(); await copyText(location.href); a.textContent = t('ui.menu.copied'); }));
  // вход: хеш > сохранённый экран той же версии контента > начало главы
  const h = parseHash(location.hash);
  if (h?.friend) friend = h.friend;
  let id = h?.id;
  if (!id && P.screenId && SC.has(P.screenId)) id = P.screenId;
  id = id || D.start;
  history.replaceState({ s: id }, '', location.pathname + location.search + (friend ? '#s-' + id + '&b=' + friend : hashOf(id)));
  show(id, { focus: false });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  addEventListener('load', () => window.scrollTo(0, 0), { once: true });
}
boot();
