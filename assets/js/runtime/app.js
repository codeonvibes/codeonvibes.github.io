import { worldStrip, laptop, siteOf } from '../ds/scene.js';
import { isWin, erased, outcomeFor } from './rules.js';
import { track, hit } from './track.js';
import { store, initTheme, initMenu, initBanner, copyText } from './common.js';
import { markDone } from './progress.js';
import * as UX from './ux.js';
import { makeEnvelope } from './envelope.js';
import { popLines } from './commit-pop.js';
import * as HB from './habit.js';

const GD = document.getElementById('gt-data');
const D = GD.dataset.src ? await (await fetch(GD.dataset.src)).json() : JSON.parse(GD.textContent);
for (const j of [].concat(D.js || [])) await import(j);
const t = (id) => (id in D.strings ? D.strings[id] : id);
const emit = (d) => document.dispatchEvent(new CustomEvent('gt-hp', { detail: d }));
const SC = new Map(D.screens.map((s) => [s.id, s]));
const ORDER = D.screens.map((s) => s.id);
const ANCHOR = Object.fromEntries(D.screens.filter((s) => s.anchor).map((s) => [s.id, s.anchor]));
const BY_ANCHOR = Object.fromEntries(Object.entries(ANCHOR).map(([id, a]) => [a, id]));
const hashOf = (id) => '#' + (ANCHOR[id] || 's-' + id);
const KEY = `gt:v1:${D.id}`;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const memo = {};
let cur = null, busy = null, blinkTimer = 0, idleTimer = 0;

let P = store.get(KEY);
if (!P || typeof P !== 'object' || Array.isArray(P) || P.schema !== 1 || P.contentRev !== D.contentRev) P = { schema: 1, contentRev: D.contentRev, screenId: null, bet: null, clean: null, grid: '', short: null, ask: null, check: null, own: null, grids: {} };
let hold = false;
try { if (sessionStorage.getItem('gt:restart') === KEY) { sessionStorage.removeItem('gt:restart'); hold = true; P = { schema: 1, contentRev: D.contentRev, screenId: null, bet: null, clean: null, grid: '', short: null, ask: null, check: null, own: null, grids: {} }; } } catch (e) { /* приватный режим */ }
if (hold) { const go = (e) => { if (e.type === 'keydown' && !['Enter', ' '].includes(e.key)) return; hold = false; store.set(KEY, P); removeEventListener('click', go, true); removeEventListener('keydown', go, true); }; addEventListener('click', go, true); addEventListener('keydown', go, true); }
const save = () => { if (!hold) store.set(KEY, P); };
const BET = D.screens.find((s) => s.mode === 'bet');
const betLabel = (b) => { const o = BET?.options.find((x) => x.id === b); return o ? t(o.label) : ''; };
const ENV = makeEnvelope({ D, t, getP: () => P, save: () => save(), track, reduced });

function fresh(sc) {
  const worlds = {};
  for (const w of sc.scene?.worlds || []) worlds[w.id] = { ...w };
  return { worlds, done: [], step: 0, hint: 0, hintList: sc.hints || [], fill: (sc.slots || []).map((s) => (s.fixed ? s.tiles[0].id : null)), stack: [], outcome: null, fails: 0, solved: false };
}
const M = (id) => (memo[id] ||= fresh(SC.get(id)));
const sectionOf = (id) => document.getElementById('s-' + id);

function drawWorld(sec, w, react = false) {
  const fig = $(`[data-world="${w.id}"]`, sec);
  if (!fig) return;
  fig.hidden = !!w.hidden;
  if (w.lineOnly) return;
  const line = $('.line', fig);
  if (line) { line.hidden = !w.line; if (w.line) line.textContent = t(w.line); }
  const st = w.liveState || D.states[w.state];
  const focused = fig.contains(document.activeElement) ? document.activeElement.dataset?.tap : null;
  const svg = worldStrip({ ...w, labels: D.labels, word: w.word ? t(w.word) : '' }, st, t, { focus: w.focus, aria: w.title ? t(w.title) : '', states: D.states });
  const was = react && !reduced() ? snap(fig) : null;
  $('.strip', fig).outerHTML = svg;
  if (was) settle(fig, was, w);
  if (focused) ($(`[data-tap="${focused}"]`, fig) || $('h2', sec))?.focus();
  if (!fig.hidden) UX.marks(fig);
  if (react && !reduced()) { UX.played(sec, CHOREO); requestAnimationFrame(() => go(fig)); }
}
function go(fig) {
  const ev = $$('.ev:not(.still)', fig);
  ev.forEach((e) => e.classList.add('go'));
  $$('.ev.still.shrug', fig).forEach((e) => e.classList.add('go'));
  $$('.hero[data-react]:not([data-react=""])', fig).forEach((h) => { h.style.setProperty('--hd', ev.length ? '660ms' : '0ms'); h.classList.add('go'); });
}
const CHOREO = 1000;
const sig = (e) => e.innerHTML.replace(/<rect class="tap-mark"[^>]*>(<\/rect>)?/g, '').replace(/ (go|still|used|shrug|bump|pulse)(?=[ "])/g, '').replace(/--[a-z]+: ?[^;"]*;?/g, '');
function keyed(fig) {
  const svg = $('svg', fig), out = new Map();
  if (!svg || !svg.viewBox.baseVal?.width) return out;
  const r0 = svg.getBoundingClientRect(), k = svg.viewBox.baseVal.width / (r0.width || 1);
  if (!r0.width) return out;
  for (const e of $$('[data-key]', svg)) { const r = e.getBoundingClientRect(); if (r.width || r.height) out.set(e.dataset.key, { e, x: (r.left - r0.left) * k, y: (r.top - r0.top) * k, s: sig(e) }); }
  return out;
}
function snap(fig) { return { keys: keyed(fig), site: $$('.strip .site-box', fig).map((s) => s.dataset.sig) }; }
function settle(fig, was, w) {
  const now = keyed(fig), svg = $('svg', fig), d = new Map();
  for (const [k, n] of now) {
    const o = was.keys.get(k);
    if (!o) continue;
    const dx = o.x - n.x, dy = o.y - n.y, moved = Math.abs(dx) > 1 || Math.abs(dy) > 1;
    if (moved) d.set(n.e, [dx, dy]);
    else if (o.s === n.s) { [n.e, ...$$('.ev', n.e)].forEach((e) => e.classList.add('still')); if (k === 'pin' && w.shrug) n.e.classList.add('shrug'); }
    else { ghost(svg, o.e); n.e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' }); }
  }
  for (const [e, [dx, dy]] of d) {
    const up = e.parentElement.closest('[data-key]'), p = up && d.get(up), x = dx - (p ? p[0] : 0), y = dy - (p ? p[1] : 0);
    [e, ...$$('.ev', e)].forEach((c) => c.classList.add('still'));
    if (Math.abs(x) > 1 || Math.abs(y) > 1) e.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 480, delay: /^(pin|hn)$/.test(e.dataset.key) ? 400 : 0, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' });
  }
  for (const [k, o] of was.keys) if (!now.has(k)) ghost(svg, o.e);
  $$('.strip .site-box', fig).forEach((s, i) => { if (was.site[i] != null && s.dataset.sig !== was.site[i]) s.classList.add('ev', 'bump'); });
}
function ghost(svg, old) {
  if (!svg) return;
  const g = old.cloneNode(true);
  g.removeAttribute('data-key'); g.setAttribute('aria-hidden', 'true'); g.style.pointerEvents = 'none';
  $$('[data-key], [data-tap], [tabindex], .ev', g).concat(g).forEach((e) => { e.removeAttribute('data-key'); e.removeAttribute('data-tap'); e.removeAttribute('tabindex'); e.removeAttribute('role'); e.classList.remove('ev', 'go', 'tap', 'pulse'); });
  $$('path, circle', g).forEach((p) => p.setAttribute('stroke-dasharray', '4 5'));
  svg.appendChild(g);
  g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-out', fill: 'forwards' }).onfinish = () => g.remove();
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
function syncN(sec, m) {
  const scn = $('.scene', sec);
  if (scn) scn.className = scn.className.replace(/\bn\d\b/, 'n' + Object.values(m.worlds).filter((w) => !w.hidden && !w.lineOnly && !w.duo && !w.wide).length);
}
const redrawAll = (sec, m, react) => { Object.values(m.worlds).forEach((w) => drawWorld(sec, w, react)); syncN(sec, m); };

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
  if (sc.mode === 'tiles' && !memo[id]) { if (D.eveningWord || sc.cleanReset) P.clean = null; P.grid = ''; P.short = null; P.won = false; save(); }
  if (sc.grid && !memo[id]) { (P.grids ||= {})[sc.grid.key] = ''; save(); }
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
  emit(0);
}

function enter(sc, sec, m) {
  m._quiet = true;
  $$('[data-bettext]', sec).forEach((p) => {
    const k = p.dataset.bettext, bv = P[sc.betOf || 'bet'];
    const bt = sc.betText || {};
    p.hidden = !(k === 'none' ? !bv || (!(bv in bt) && !('bet' in bt)) : k === 'bet' ? !!bv : bv === k);
  });
  $$('[data-fill="bet"]', sec).forEach((s) => { s.textContent = betLabel(P.bet); });
  $$('[data-utm]', sec).forEach((p) => { p.hidden = new URLSearchParams(location.search).get('utm_source') !== p.dataset.utm; });
  $$('[data-entry]', sec).forEach((p) => { const [k, v] = p.dataset.entry.split('='); p.hidden = new URLSearchParams(location.search).get(k) !== v; });
  if (sc.mode === 'bet' && P[sc.betKey || 'bet']) { if (!m.done.includes('bet')) m.done.push('bet'); markBet(sec, sc.betKey); }
  ENV.enter(sc, m);
  if (sc.mode === 'final') {
    const pk = sc.pass?.none && !P.won ? 'none' : P.clean;
    $$('[data-pass]', sec).forEach((p) => { p.hidden = p.dataset.pass !== pk; });
    markDone(D.id);
  }
  if (sc.mode === 'result') fillResult(sc, sec);
  if (sc.habit || sc.card?.habit) HB.sync(sec);
  if (sc.mode === 'check' && P.check && !m.done.length) answer(sc, sec, m, 'check', P.check, { silent: true });
  const anchor = $('[data-sc-anchor]', sec);
  if (anchor) requestAnimationFrame(() => { const b = $('[data-sc-right] [data-act]', sec); anchor.hidden = !b || m.done.length > 0 || b.getBoundingClientRect().top < innerHeight - 40; });
  if (sc.idleHint && !m.done.length) {
    idleTimer = setTimeout(() => { if (cur === sc.id && !m.done.length) $('[data-idle]', sec).hidden = false; }, sc.idleHint.ms);
  }
  redrawAll(sec, m);
  if (sc.mode === 'steps') setStep(sc, sec, m, m.step, { silent: true });
  syncService(sc, sec, m);
  m._quiet = false;
}

function run(sec, end, ms) {
  finish();
  if (reduced()) { end(); return; }
  sec.classList.add('busy');
  busy = { end, timer: setTimeout(finish, ms) };
}
function finish() {
  if (!busy) return;
  const b = busy; busy = null; clearTimeout(b.timer);
  $$('.screen.busy').forEach((s) => s.classList.remove('busy'));
  b.end();
}

const afterAllOn = (sc, m) => !!sc.afterAll && sc.afterAll.keys.filter((x) => m.done.includes(x)).length >= (sc.afterAll.min || sc.afterAll.keys.length);
function isReady(sc, m) {
  if (sc.done === 'afterAll') return afterAllOn(sc, m);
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
  ENV.sync(sc, m);
  const moved = m.done.length > 0 || m.step > 0 || m.fill.some(Boolean) || !!m.outcome;
  $('[data-svc="back"]', sec)?.classList.toggle('on', moved);
  const hb = $('[data-svc="hint"]', sec);
  if (hb) {
    const n = m.hintList.length;
    hb.classList.toggle('on', m.hint < n && !isReady(sc, m));
    hb.textContent = t('ui.hint').replace('{n}', String(Math.min(m.hint + 1, n))).replace('{m}', String(n));
  }
  if (sc.solution && (m.hint >= 2 || m.fails >= 2)) m.solveShown = true;
  $('[data-svc="solve"]', sec)?.classList.toggle('on', !!sc.solution && !!m.solveShown && !(m.outcome && m.outcome.win) && !m.won);
  const ready = isReady(sc, m);
  $$('[data-teaser]', sec).forEach((a) => a.classList.toggle('wait', !ready));
  $$('[data-skip]', sec).forEach((a) => a.classList.toggle('on', !ready));
  const moves = m.done.filter((k) => /^(tap|act):/.test(k)), last = moves[moves.length - 1];
  $$('[data-after]', sec).forEach((el) => {
    const k = el.dataset.after;
    let on = k === 'any' ? (sc.afterAny?.acts || []).some((a) => m.done.includes('act:' + a)) || (sc.afterAny?.taps || []).some((a) => m.done.includes('tap:' + a)) : k === 'all' ? afterAllOn(sc, m) : m.done.includes(k);
    if (sc.lastReact && on && /^(tap|act):/.test(k) && k !== last && !(last || '').startsWith(k + ':')) on = false;
    if (on && el.dataset.betOnly && el.dataset.betOnly !== P[sc.betOf || 'bet']) on = false;
    if (on && el.dataset.until && m.done.includes(el.dataset.until)) on = false;
    el.classList.toggle('on', on);
  });
  $$('[data-until]', sec).forEach((el) => { el.hidden = m.done.includes(el.dataset.until); });
  if (sc.sc) {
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
    if (sc.exclusive) b.disabled = m.done.some((k) => k.startsWith('act:'));
    if (sc.exclusive) b.classList.toggle('chosen', m.done.includes('act:' + def.id));
    if (def.requires && !b.classList.contains('say-line')) { b.disabled = b.disabled || !m.done.includes('act:' + def.requires); if (b.dataset.kindLater) b.classList.toggle(b.dataset.kindLater, !b.disabled); if (def.hideUntil) b.hidden = b.disabled; }
    if (b.classList.contains('say-line')) b.classList.toggle('on', m.done.includes('act:' + def.id));
    if (def.once) b.classList.toggle('done', m.done.includes('act:' + def.id));
    else if (!def.kind && !b.classList.contains('say-line')) b.setAttribute('aria-pressed', String(m.done.includes('act:' + def.id)));
  });
  UX.spent(sec, m, ready || !!m.outcome?.win || !!m.won);
  UX.reveal(sec, m, m._quiet);
}

function doMove(sc, sec, m, key, def0, { solved = false } = {}) {
  if (def0?.again && m.done.includes(key) && !m.done.includes(key + ':2')) { key += ':2'; def0 = { ...def0, ...def0.again, id: def0.id }; }
  if (busy || m.done.includes(key)) return;
  if (def0?.requires && !m.done.includes('act:' + def0.requires)) return;
  let def = def0, ck = null;
  if (def0?.cases) {
    const mk = m.worlds[def0.marksWorld]?.marks || {};
    const c = def0.cases.find((x) => Object.entries(x.when || {}).every(([k, v]) => !!mk[k] === v));
    if (!c) { if (def0.noCase || sc.miss) UX.miss(sec, t(def0.noCase || sc.miss)); return; }
    def = { ...def0, ...c, id: def0.id }; ck = key + ':' + c.id;
  }
  m.stack.push({ worlds: JSON.parse(JSON.stringify(m.worlds)), done: [...m.done], won: !!m.won });
  m.done.push(key);
  if (ck) m.done.push(ck);
  if (sc.clean) {
    if (P.clean == null) P.clean = 'self';
    if (def?.erase) P.clean = 'erased';
    else if (solved && P.clean !== 'erased') P.clean = 'solved';
    save();
  }
  if (sc.grid && def?.grid && !(sc.grid.first && (P.grids || {})[sc.grid.key]) && (sc.grid.first || key === sc.grid.stop || !m.done.includes(sc.grid.stop))) { (P.grids ||= {})[sc.grid.key] = (P.grids[sc.grid.key] || '') + def.grid; save(); }
  if (typeof sc.solution === 'string') { if (key === sc.solution || def?.win) m.won = true; else if (!solved) m.fails++; }
  clearTimeout(idleTimer); $('[data-idle]', sec)?.setAttribute('hidden', '');
  if (sc.betKey && def0?.id) { P[sc.betKey] = def0.id; save(); }
  const said = (def?.say || def?.says) && !ck;
  const world = () => { applySet(sec, m, def?.set); if (def?.pop) popCommit(sec, m, def); };
  if (said || ck) {
    const ag = Object.values(m.worlds).filter((w) => w.agent && !w.hidden);
    if (!reduced()) ag.forEach((w) => drawWorld(sec, { ...w, agent: 'agent:typing' }));
    run(sec, () => { ag.forEach((w) => drawWorld(sec, m.worlds[w.id])); world(); syncService(sc, sec, m); }, 700);
  } else { world(); syncService(sc, sec, m); }
  if (said && busy) $$(`[data-after="${key}"]`, sec).forEach((el) => el.classList.remove('on'));
  if (ck && busy) $$(`[data-after="${ck}"]`, sec).forEach((el) => el.classList.remove('on'));
  if (def?.pulseIfAlone && !def.pulseIfAlone.some((a) => m.done.includes('act:' + a))) {
    def.pulseIfAlone.forEach((a) => { const b = $(`[data-act="${a}"]`, sec); if (b) { b.classList.remove('pulse-once'); void b.offsetWidth; b.classList.add('pulse-once'); } });
  }
  $$(`.tap[data-tap="${key.split(':')[1]}"]`, sec).forEach((el) => el.classList.add('used'));
  emit({ ok: !def?.erase && null, win: m.won });
  track('move', { screen: sc.id, move: key });
}
function stepBack(sc, sec, m) {
  finish();
  if (sc.mode === 'steps') { if (m.step > 0) setStep(sc, sec, m, m.step - 1); return; }
  if (sc.mode === 'tiles') { tilesBack(sc, sec, m); return; }
  if (ENV.back(sc, m)) { redrawAll(sec, m); syncService(sc, sec, m); return; }
  const prev = m.stack.pop();
  if (!prev) return;
  m.worlds = prev.worlds; m.done = prev.done; m.won = prev.won;
  redrawAll(sec, m); syncService(sc, sec, m);
  track('step_back', { screen: sc.id });
}

function markBet(sec, key = 'bet') {
  $$('[data-bet]', sec).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bet === P[key])));
  const f = $('[data-friend]', sec);
  if (f && friend) { f.hidden = false; $('[data-fill="friend"]', f).textContent = betLabel(friend); }
}
function pickBet(sc, sec, m, id) {
  P[sc.betKey || 'bet'] = id; save();
  if (sc.grid?.right) { (P.grids ||= {})[sc.grid.key] = id === sc.grid.right ? '■' : '□'; save(); }
  if (!m.done.includes('bet')) m.done.push('bet');
  markBet(sec, sc.betKey); syncService(sc, sec, m); emit({});
  track('bet_pick', { screen: sc.id, option: id, friend });
}

function setStep(sc, sec, m, i, { silent = false } = {}) {
  m.step = i;
  m.worlds = fresh(sc).worlds;
  for (let k = 0; k <= i; k++) for (const [wid, over] of Object.entries(sc.steps[k].set || {})) m.worlds[wid] = { ...m.worlds[wid], ...over };
  if (!silent) run(sec, () => { }, 450);
  redrawAll(sec, m, !silent);
  $$('[data-step]', sec).forEach((li) => li.classList.toggle('on', sc.stepsReplace ? +li.dataset.step === i : +li.dataset.step <= i));
  $$('[data-betline]', sec).forEach((s) => { s.hidden = s.dataset.betline !== P[sc.betOf || 'bet']; });
  const says = $('[data-says]', sec);
  if (says) says.hidden = i < +(says.dataset.fromStep || 0);
  const nb = $('[data-next]', sec);
  const off = sc.stepsLabelOffset || 0;
  if (nb) { nb.hidden = i >= sc.steps.length - 1; nb.textContent = t('ui.next').replace('{n}', String(i + 2 - off)).replace('{m}', String(sc.steps.length - off)); }
  if (!silent) history.replaceState({ s: sc.id, step: i }, '', location.pathname + location.search + hashOf(sc.id));
  syncService(sc, sec, m);
  if (!silent) emit({});
}

const nextSlot = (m, n) => { for (let i = 0; i < n; i++) if (!m.fill[i]) return i; return -1; };
function drawSlots(sc, sec, m) {
  const ns = nextSlot(m, sc.slots.length), locked = !!busy || !!m.outcome?.win;
  const STATES = ['is-filled', 'is-active', 'is-empty'];
  $$('[data-slot-li]', sec).forEach((li) => {
    const i = +li.dataset.slotLi, f = m.fill[i];
    const tile = f ? sc.slots[i].tiles.find((x) => x.id === f) : null;
    const st = f ? 'is-filled' : i === ns && !locked ? 'is-active' : 'is-empty';
    STATES.forEach((c) => li.classList.toggle(c, c === st));
    const box = $('[data-slot-box]', li);
    box.textContent = tile ? t(tile.label) : t('ui.slotEmpty');
    box.disabled = !f || locked || !!sc.slots[i].fixed;
    box.setAttribute('aria-label', `${t('ui.slotPart').replace('{n}', i + 1).replace('{m}', sc.slots.length)}: ${box.textContent}`);
    const tl = $('[data-slot]', li); if (tl) tl.hidden = st !== 'is-active';
  });
  const sw = $('[data-slot-swap]', sec); if (sw) sw.hidden = ns >= 0 || locked || sc.slots.every((s) => s.fixed);
  $('[data-slots]', sec)?.classList.toggle('is-busy', !!busy);
  const give = $('[data-give]', sec);
  if (give) { give.hidden = (ns >= 0 && !sc.sendMissText) || !!m.outcome; give.setAttribute('aria-disabled', String(ns >= 0)); }
  $$('[data-outcome]', sec).forEach((el) => el.classList.toggle('on', !!m.outcome && el.dataset.outcome === m.outcome.id && !busy));
  $$('[data-outcome]', sec).forEach((el) => el.classList.toggle('second-done', !!m.outcome?.second && el.dataset.outcome === m.outcome.id));
  $$('[data-second]', sec).forEach((b) => { const live = !!m.outcome && !m.outcome.second && !busy && (!b.dataset.needs || !!m.outcome.opened); b.classList.toggle('primary', live); b.disabled = !live; });
  const grid = $('[data-grid]', sec); if (grid) grid.textContent = P.grid ? `${t('s.rezultat.gridPhrase')}: ${UX.gridWords(P.grid, D.strings['ui.grid.hit'], D.strings['ui.grid.miss']) || P.grid}` : '';
  syncService(sc, sec, m);
  if (ns >= 0 && sec.contains(document.activeElement) && document.activeElement.matches('[data-tile]')) $(`[data-slot="${ns}"] [data-tile]`, sec)?.focus();
}
function putTile(sc, sec, m, id) {
  if (busy || m.outcome) return;
  const i = nextSlot(m, sc.slots.length);
  if (i < 0 || !sc.slots[i].tiles.some((x) => x.id === id)) return;
  m.fill[i] = id;
  drawSlots(sc, sec, m);
  track('tile', { screen: sc.id, slot: i, tile: id });
}
function clearFrom(sc, sec, m, i) {
  if (busy || m.outcome?.win || sc.slots[i].fixed) return;
  if (m.outcome) { m.outcome = null; m.worlds = fresh(sc).worlds; redrawAll(sec, m); }
  m.fill[i] = null;
  drawSlots(sc, sec, m);
}
function tilesBack(sc, sec, m) {
  if (m.outcome) {
    m.outcome = null;
    m.worlds = fresh(sc).worlds;
    redrawAll(sec, m); drawSlots(sc, sec, m);
    return;
  }
  let last = -1; m.fill.forEach((f, i) => { if (f && !sc.slots[i].fixed) last = i; });
  if (last >= 0) { m.fill[last] = null; drawSlots(sc, sec, m); }
}
function give(sc, sec, m, { solved = false } = {}) {
  if (busy || m.outcome || nextSlot(m, sc.slots.length) >= 0) return;
  const oc = outcomeFor(sc.outcomes, m.fill);
  if (!oc) return;
  const end = D.states[oc.state];
  const win = 'win' in oc ? !!oc.win : isWin(end, sc.win);
  m.outcome = { id: oc.id, win };
  if (sc.clean) {
    if (P.clean == null) P.clean = 'self';
    if (oc.erase) P.clean = typeof oc.erase === 'string' && P.clean !== 'erasedBoth' ? oc.erase : P.clean === 'erasedBoth' ? 'erasedBoth' : 'erased';
    else if (solved && !/^erased/.test(P.clean)) P.clean = 'solved';
  }
  if (D.eveningWord) {
    if (P.clean == null) P.clean = 'self';
    if (erased(end, D.eveningWord)) P.clean = 'erased';
    else if (solved && P.clean !== 'erased') P.clean = 'solved';
  }
  if (!win && !solved && !oc.second) m.fails++;
  if (!oc.second) P.grid = (P.grid || '') + (win ? '■' : '□');
  if (win && !oc.second) P.won = true;
  if (win) P.short = m.fill.map((f, i) => t(sc.slots[i].tiles.find((x) => x.id === f).label)).join(' ');
  save();
  m.hintList = oc.hint ? [oc.hint, sc.hints[1], sc.hints[2]] : sc.hints;
  $('[data-hint-out]', sec).textContent = !win && oc.hint ? t(oc.hint) : '';
  if (!win && oc.hint) m.hint = Math.max(m.hint, 1);
  const R = sc.run || { hero: 'without', type: 'nosave', worlds: ['without', 'site'] };
  const hero = `coder:${oc.reaction === 'straighten' ? 'straight' : oc.reaction === 'squash' ? 'squash' : 'think'}:${R.type}`;
  const set = Object.fromEntries(R.worlds.map((w) => [w, w === R.hero ? { state: oc.state, hero } : { state: oc.state }]));
  drawSlots(sc, sec, m);
  $$('[data-outcome]', sec).forEach((el) => el.classList.remove('on'));
  run(sec, () => { applySet(sec, m, set); if (oc.set) applySet(sec, m, oc.set); drawSlots(sc, sec, m); if (solved && oc.second) secondMove(sc, sec, m, { solved }); const oe = $(`[data-outcome="${oc.id}"]`, sec); if (oe) oe.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); }, 1200); /* 01.12 плейтест: ответ агента - в поле зрения */
  emit({ ok: win, win: win && !oc.second });
  track('give', { screen: sc.id, outcome: oc.id, win, solved });
}
function secondMove(sc, sec, m, { solved = false } = {}) {
  if (busy || !m.outcome || m.outcome.second) return;
  const oc = sc.outcomes.find((o) => o.id === m.outcome.id);
  if (!oc?.second) return;
  if (oc.second.needs && !m.outcome.opened && !solved) return;
  const end = D.states[oc.second.state], win = isWin(end, sc.win);
  m.outcome = { id: oc.id, win, second: true };
  if (D.eveningWord && erased(end, D.eveningWord)) P.clean = 'erased';
  P.grid = (P.grid || '') + (win ? '■' : '□');
  if (win) P.won = true;
  if (win) P.short = m.fill.map((f, i) => t(sc.slots[i].tiles.find((x) => x.id === f).label)).join(' ');
  save();
  const R = sc.run || { hero: 'without', type: 'nosave', worlds: ['without', 'site'] };
  const set = Object.fromEntries(R.worlds.map((w) => [w, w === R.hero ? { state: oc.second.state, hero: `coder:${win ? 'straight' : 'think'}:${R.type}` } : { state: oc.second.state }]));
  drawSlots(sc, sec, m);
  run(sec, () => { applySet(sec, m, set); if (oc.second.set) applySet(sec, m, oc.second.set); drawSlots(sc, sec, m); }, 1200);
  emit({ ok: win, win });
  track('give', { screen: sc.id, outcome: oc.id + ':2', win, solved });
}

function answer(sc, sec, m, group, id, { silent = false } = {}) {
  const spec = group === 'own' ? sc.own : sc.check;
  if (!spec || !spec.options.some((o) => o.id === id)) return;
  m.done = m.done.filter((k) => !k.startsWith(group + ':'));
  m.done.push(group + ':' + id);
  $$(`[data-pick^="${group}:"]`, sec).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === group + ':' + id)));
  if (group === 'check') {
    const first = !m.done.includes('answer');
    if (first) {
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

function fillResult(sc, sec) {
  $$('[data-irony]', sec).forEach((p) => { p.hidden = p.dataset.irony !== P[sc.card.ironyOf || 'bet']; });
  const right = [].concat(sc.card.rightBet);
  const gl0 = $('[data-gridline]', sec), gw = (x) => UX.gridWords(x, gl0?.dataset.hit, gl0?.dataset.miss);
  $$('[data-summary]', sec).forEach((p) => { p.hidden = $('[data-summary="none"]', sec) ? (p.dataset.summary === 'none') === !!P.won : p.dataset.summary !== 'won'; });
  const bk = sc.card.betKeys || ['bet'];
  const gb = $('[data-grid-bet]', sec); if (gb) gb.textContent = bk.filter((k) => P[k]).map((k) => gw(right.includes(P[k]) ? '■' : '□')).join(' ');
  $$('[data-gridx]', sec).forEach((b) => { const v = b.dataset.gridx.split(',').map((k) => (P.grids || {})[k] || '').join(''); b.textContent = v; b.closest('[data-gridx-wrap]').hidden = !v; });
  const gp = $('[data-grid-phrase]', sec); if (gp) gp.textContent = gw(P.grid || '');
  const short = $('[data-short]', sec); if (short) { short.textContent = P.short || ''; short.hidden = !P.short; }
  $$('[data-betgrid]', sec).forEach((b) => { const [k, r] = b.dataset.betgrid.split(':'); b.textContent = P[k] ? gw(P[k] === r ? '■' : '□') : ''; b.closest('[data-betgrid-wrap]').hidden = !P[k]; });
  const gl = $('[data-gridline]', sec); if (gl) gl.hidden = !P.bet && !P.grid && !Object.values(P.grids || {}).some(Boolean) && !$('[data-betgrid-wrap]:not([hidden])', sec);
  const gbw = $('[data-gridbet-wrap]', sec); if (gbw) gbw.hidden = !bk.some((k) => P[k]);
  const gpw = $('[data-gridphrase-wrap]', sec); if (gpw) gpw.hidden = !P.grid;
  const cap = $('[data-pic-caption]', sec); if (cap && !matchMedia('(pointer: coarse)').matches) cap.textContent = cap.dataset.desk;
  const box = $('[data-challenge]', sec);
  if (box && P.bet) {
    const url = box.dataset.challenge + '&b=' + P.bet;
    box.dataset.url = url;
    $$('[data-share-tg]', box).forEach((a) => { a.href = a.href.replace(/url=[^&]+/, 'url=' + encodeURIComponent(url)); });
    $$('[data-share-vk]', box).forEach((a) => { a.href = a.href.replace(/url=[^&]+/, 'url=' + encodeURIComponent(url)); });
  }
  const nat = $('[data-share]', sec); if (nat && !navigator.share) nat.hidden = true;
  const img = $('img.card-img', sec); if (img) img.src = P.clean === 'self' && (P.won || !$('[data-summary="none"]', sec)) ? img.dataset.cardSelf : img.dataset.cardPlain;
  if (P.ask != null) $('[data-ask-react]', sec) && ($('[data-ask-react]', sec).hidden = false);
}

let popFor = null;
function popCommit(sec, m, def) {
  const w = m.worlds[def.world], st = D.states[w.state], sc = SC.get(cur);
  const h = Object.keys(st.commits).find((x) => st.commits[x].message.split('\n')[0] === t(def.pop));
  const el = $(`[data-world="${def.world}"] [data-tap="${def.id}"]`, sec);
  if (!h || !el) return;
  const L = sc.pop ? popLines(sc.pop, st.commits[h].tree, h, t, w) : null;
  popSite(el, st.commits[h].tree, L ? L[0].text : t('scene.commit'), L ? L.slice(1) : null, true);
}
function popSite(el, files, caption, extra, keep) {
  const pop = $('[data-pop]');
  const key = (el.closest('[data-world]')?.dataset.world || '') + ':' + el.dataset.commit;
  if (!pop.hidden && popFor === key && !keep) { closePop(); return; }
  pop.innerHTML = `<svg viewBox="-30 0 260 150" aria-hidden="true">${laptop(0, 6, siteOf(files))}</svg><p></p>`;
  pop.querySelector('p').textContent = caption;
  for (const x of extra || []) { const p = document.createElement('p'); p.className = x.cls || ''; p.textContent = x.text; pop.appendChild(p); }
  const fig = el.closest('[data-world]') || el.closest('.scene');
  fig.appendChild(pop);
  pop.hidden = false;
  popFor = key;
}
function closePop() { const p = $('[data-pop]'); if (p && !p.hidden) { p.hidden = true; popFor = null; } }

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
  if (!e.target.closest('[data-tap="commit"]')) closePop();
  if (!sec.contains(e.target)) return;
  const off = e.target.closest('[aria-disabled="true"][data-miss-text]');
  if (off) { UX.miss(sec, off.dataset.missText); return; }
  if (e.target.closest('[data-tap], [data-act], [data-bet], [data-pick], [data-give]')) { const mo = sec.querySelector('[data-miss]'); if (mo && !mo.matches('[data-gridline]')) mo.textContent = ''; }
  const pick = e.target.closest('[data-pick]');
  if (pick) { const [g, id] = pick.dataset.pick.split(':'); answer(sc, sec, m, g, id); return; }
  if (e.target.closest('[data-check-skip]') && sc.mode === 'check') {
    if (!m.done.includes('exit')) m.done.push('exit');
    syncService(sc, sec, m); return;
  }
  const envB = e.target.closest('[data-env]');
  if (envB) { if (!busy && !envB.disabled) ENV.tap(sc, sec, m, envB, (mm) => { redrawAll(sec, mm); syncService(sc, sec, mm); }); return; }
  const bet = e.target.closest('[data-bet]');
  if (bet) { pickBet(sc, sec, m, bet.dataset.bet); return; }
  const act = e.target.closest('[data-act]');
  if (act) { const def = sc.acts.find((x) => x.id === act.dataset.act); if (def) doMove(sc, sec, m, 'act:' + def.id, def); return; }
  const svc = e.target.closest('[data-svc]');
  if (svc) {
    const k = svc.dataset.svc;
    if (k === 'back') stepBack(sc, sec, m);
    if (k === 'solve' && sc.envelope?.solution) { finish(); ENV.solve(sc, sec, m, fresh, (mm) => { redrawAll(sec, mm); syncService(sc, sec, mm); }); return; }
    if (k === 'hint' && m.hintList.length) {
      const i = Math.min(m.hint, m.hintList.length - 1);
      $('[data-hint-out]', sec).textContent = t(m.hintList[i]);
      m.hint = Math.min(m.hint + 1, m.hintList.length);
      syncService(sc, sec, m); track('hint', { screen: sc.id, n: i + 1 });
    }
    if (k === 'solve' && sc.solution && sc.mode === 'tiles') {
      finish(); m.outcome = null; m.fill = [...sc.solution]; m.worlds = fresh(sc).worlds;
      give(sc, sec, m, { solved: true }); track('solution', { screen: sc.id });
    }
    if (k === 'solve' && typeof sc.solution === 'string' && sc.mode === 'move') {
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
  if (e.target.closest('[data-give]')) { if (sc.sendMissText && nextSlot(m, sc.slots.length) >= 0) UX.miss(sec, t(sc.sendMissText)); give(sc, sec, m); return; }
  if (e.target.closest('[data-second]') && sc.mode === 'tiles') { secondMove(sc, sec, m); return; }
  const tap = e.target.closest('[data-tap]');
  if (tap) {
    const wid = tap.closest('[data-world]')?.dataset.world;
    if (tap.dataset.tap === 'commit') {
      const st = D.states[tap.dataset.state || m.worlds[wid].state], c = st?.commits[tap.dataset.commit];
      const L = c && sc.pop ? popLines(sc.pop, c.tree, tap.dataset.commit, t, m.worlds[wid]) : null;
      if (c) popSite(tap, c.tree, L ? L[0].text : sc.graphWord ? t(sc.graphWord) + ' ' + tap.dataset.commit : t('scene.commit'), L ? L.slice(1) : null);
      return;
    }
    const def = (sc.taps || []).find((x) => x.id === tap.dataset.tap);
    if (def?.toggle) {
      if (busy || m.done.some((k) => k.startsWith('act:'))) return;
      const w = m.worlds[def.world]; w.marks = { ...(w.marks || {}), [def.id]: !(w.marks || {})[def.id] };
      drawWorld(sec, w); syncService(sc, sec, m); track('move', { screen: sc.id, move: 'tap:' + def.id });
      return;
    }
    if (def && sc.mode === 'tiles') {
      if (busy || !m.outcome || m.outcome.second) return;
      m.outcome.opened = true; applySet(sec, m, def.set); drawSlots(sc, sec, m); track('move', { screen: sc.id, move: 'tap:' + def.id });
      return;
    }
    if (def) doMove(sc, sec, m, 'tap:' + def.id, def);
    return;
  }
  if (sc.miss && e.target.closest('.scene') && !e.target.closest('a, button, summary, [data-tap]') && missPending(sc, m, e.target)) { UX.miss(sec, t(sc.miss)); return; }
  if (e.target.closest('[data-copy]')) { copyPhrase(sec); return; }
  const ct = e.target.closest('[data-copy-text]');
  if (ct) { copyText(ct.dataset.copyText).then((ok) => { if (ok && ct.dataset.copyDone) { const was = ct.textContent; ct.textContent = ct.dataset.copyDone; setTimeout(() => { ct.textContent = was; }, 2000); } }); return; }
  if (e.target.closest('[data-share]')) { const url = $('[data-challenge]', sec).dataset.url || $('[data-challenge]', sec).dataset.challenge; navigator.share?.({ url, title: document.title }).catch(() => { }); track('share', { via: 'native' }); return; }
  if (e.target.closest('[data-copy-challenge]')) {
    const box = $('[data-challenge]', sec);
    copyText(box.dataset.url || box.dataset.challenge).then((ok) => { $('[data-share-out]', sec).textContent = ok ? t('s.final.copied') : box.dataset.url || box.dataset.challenge; });
    track('share', { via: 'copy' }); return;
  }
  const ask = e.target.closest('[data-ask]');
  if (ask) { P.ask = +ask.dataset.ask; save(); if (sc.ask?.habit) HB.save(P.ask); $('[data-ask-react]', sec).hidden = false; track('ask', { answer: P.ask }); return; }
  const hp = e.target.closest('[data-habit-pick]');
  if (hp) { HB.pick(sec, +hp.dataset.habitPick); track('ask', { answer: +hp.dataset.habitPick }); }
}
function missPending(sc, m, el) {
  if (isReady(sc, m)) return false;
  if (sc.sc && el.closest('[data-world]')?.dataset.world === sc.sc.world) return false;
  if (sc.taps?.length) return sc.taps.some((tp) => !m.done.includes('tap:' + tp.id) && (!tp.requires || m.done.includes('act:' + tp.requires)));
  return true;
}
function onKey(e) {
  if (e.key === 'Escape') closePop();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('[data-tap]')) { e.preventDefault(); onClick({ target: e.target, preventDefault() { } }); }
}

function boot() {
  initTheme(); initMenu(); initBanner(); UX.initLive();
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  addEventListener('scroll', () => closePop(), { passive: true });
  const onNav = () => {
    const h = parseHash(location.hash);
    if (!h && location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)))) return;
    if (h?.friend) friend = h.friend;
    if (!h) history.replaceState({ s: D.start }, '', location.pathname + location.search + hashOf(D.start));
    if ((h ? h.id : D.start) !== cur) show(h ? h.id : D.start, { focus: false });
  };
  window.addEventListener('popstate', onNav);
  window.addEventListener('hashchange', onNav);
  document.addEventListener('visibilitychange', () => { if (cur) sectionOf(cur).classList.toggle('offscreen', document.hidden); });
  $$('.screen h2').forEach((h) => h.setAttribute('tabindex', '-1'));
  $$('details.picks-ans').forEach((d) => { d.open = true; });
  $$('[data-copy-link]').forEach((a) => a.addEventListener('click', async (e) => { e.preventDefault(); await copyText(location.href); a.textContent = t('ui.menu.copied'); }));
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
document.documentElement.classList.add('gt-ready');
setTimeout(() => import('./helper.js').then((h) => h.init({ t, SC, M, sectionOf, isReady, cur: () => cur })).catch(() => { }), 400);
