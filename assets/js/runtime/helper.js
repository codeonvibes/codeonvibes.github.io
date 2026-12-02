import { helperPose } from '../ds/helper.js';
import { initLate } from './late.js';

const MODES = ['move', 'bet', 'tiles', 'steps'];
const ST = {
  look: 'look 1500 blink 140', blink: 'blink 140 rest 1600 blink 140',
  coffee: 'mug 700 sip 1100 mug 600', book: 'book 900 page 450 book 700 page 450 book 800',
  yawn: 'stretch 1000 yawn 800 blink 160', scratch: 'scratch 260 scratch2 260 scratch 260 scratch2 260 scratch 500',
  glasses: 'specsUp 400 wipe 350 wipe2 350 wipe 350 wipe2 350 specsUp 400', typing: 'type 220 type2 220 type 220 type2 220 type 220 type2 220 type 600',
  wave: 'wave 280 wave2 280 wave 280 wave2 280 wave 400', happy: 'happy 1000', shrug: 'shrug 1300', nod: 'nod 260 rest 120 nod 360',
  clap: 'clap 180 clap2 180 clap 180 clap2 180 clap 180 happy 800', wake: 'wake 700',
  point: 'point 1300 read', doze: 'blink 400 doze', read: 'read',
};
const BODY = { happy: 'jump', wake: 'fright', shrug: 'sink', clap: 'hop' };
const IDLE = ['look', 'blink', 'coffee', 'book', 'yawn', 'scratch', 'glasses', 'typing'];

export function init({ t, SC, M, sectionOf, isReady, cur: at }) {
  initLate({ t, SC, M, cur: at });
  const now = () => { const sc = SC.get(at()), m = M(at()); return { sc, m, sec: sectionOf(at()), ready: isReady(sc, m) }; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-width: 760px)');
  const box = document.createElement('div');
  box.className = 'hp'; box.hidden = true;
  box.innerHTML = `<p class="hp-say" id="hp-say" role="status" hidden></p><span class="hp-tag" aria-hidden="true">${t('ui.helper.tag')}</span>` +
    `<button class="hp-btn" type="button" aria-label="${t('ui.helper')}" aria-expanded="false" aria-controls="hp-say"><svg viewBox="-58 -146 116 146" aria-hidden="true"><g class="hp-body"></g></svg></button>`;
  document.body.append(box);
  document.documentElement.classList.add('has-hp');
  const say = box.querySelector('.hp-say'), btn = box.querySelector('.hp-btn'), body = box.querySelector('.hp-body'), svg = btn.firstChild, tag = box.querySelector('.hp-tag');
  const mini = () => { const on = phone.matches && say.hidden; box.classList.toggle('mini', on); svg.setAttribute('viewBox', on ? '-36 -128 72 72' : '-58 -146 116 146'); };
  phone.addEventListener?.('change', mini);
  let timer = 0, tagT = 0, idleT = 0, dozeT = 0, cur = '', last = '', list = [], i = 0, seen = false, wasReady = false;

  const draw = (pose) => { body.innerHTML = helperPose(pose); };
  function play(name) {
    clearTimeout(timer);
    if (reduced.matches) { draw('rest'); cur = ''; return; }
    cur = name;
    const seq = ST[name].split(' ');
    body.classList.remove('go', 'jump', 'fright', 'sink', 'hop');
    if (BODY[name]) { void body.getBoundingClientRect(); body.classList.add('go', BODY[name]); }
    let k = 0;
    const step = () => {
      draw(seq[k]);
      const ms = +seq[k + 1];
      k += 2;
      if (!ms) return;
      timer = setTimeout(k < seq.length ? step : () => { draw('rest'); cur = ''; }, ms);
    };
    step();
  }
  function idle() {
    clearTimeout(idleT);
    idleT = setTimeout(() => {
      if (!box.hidden && !document.hidden && say.hidden && !cur) {
        let n; do n = IDLE[Math.floor(Math.random() * IDLE.length)]; while (n === last);
        last = n; play(n);
      }
      idle();
    }, 15000 + Math.random() * 15000);
  }
  function awake() {
    clearTimeout(dozeT);
    if (cur === 'doze') play('wake');
    dozeT = setTimeout(() => { if (!box.hidden && say.hidden && !document.hidden) play('doze'); }, 60000);
  }

  function lines() {
    const { sc, m, sec, ready } = now();
    if (ready) return [t('ui.helper.ready')];
    const err = m.fails > 0 || (m.outcome && !m.outcome.win);
    const keys = [...(err ? m.hintList : []), sc.idleHint?.text, sc.miss, ...(sc.hints || []), ...(err ? [] : m.hintList), sc.sendMissText];
    const out = [...new Set(keys.filter(Boolean).map(t))];
    if (out.length) return out;
    if (sc.mode === 'bet') return [t('ui.helper.bet')];
    const b = [...sec.querySelectorAll('[data-act]:not([disabled]):not([hidden]), [data-next]:not([hidden]), [data-tap]:not(.used), [data-give]:not([hidden])')].find((x) => x.getClientRects().length);
    const x = b && (b.getAttribute('aria-label') || b.textContent).trim().replace(/\s+/g, ' ');
    return x ? [t('ui.helper.try').replace('{x}', x)] : [t('ui.helper.ready')];
  }
  function open() {
    say.textContent = list[i]; say.hidden = false; btn.setAttribute('aria-expanded', 'true'); mini();
    box.classList.add('said');
    play(i === 0 ? 'point' : 'read');
  }
  function close() {
    if (say.hidden) return;
    say.hidden = true; btn.setAttribute('aria-expanded', 'false'); mini();
    if (cur === 'read' || cur === 'point') play('nod');
  }
  btn.addEventListener('click', () => {
    awake();
    if (say.hidden) { if (!list.length) { list = lines(); i = 0; } open(); return; }
    if (i < list.length - 1) { i++; open(); } else { close(); i = 0; list = []; }
  });
  document.addEventListener('click', (e) => { if (!e.composedPath().includes(box)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  for (const ev of ['pointerdown', 'keydown', 'scroll']) addEventListener(ev, awake, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); });
  reduced.addEventListener?.('change', () => play('rest'));

  function screen() {
    const { sc, ready } = now();
    const on = MODES.includes(sc.mode) && sc.type !== 'cover';
    close(); list = []; i = 0; wasReady = ready;
    box.classList.remove('said');
    if (!on) { box.hidden = true; clearTimeout(timer); return; }
    const was = box.hidden;
    box.hidden = false;
    if (was || !seen) play('wave'); else play('look');
    mini();
    clearTimeout(tagT); tagT = setTimeout(() => box.classList.add('said'), phone.matches ? 3000 : 8000);
    requestAnimationFrame(() => { const r = tag.getBoundingClientRect(); if ([[r.left + 4, r.top + 4], [r.right - 4, r.bottom - 4], [r.left + 4, r.bottom - 4], [r.right - 4, r.top + 4], [(r.left + r.right) / 2, (r.top + r.bottom) / 2]].some(([x, y]) => document.elementsFromPoint(x, y).some((el) => !box.contains(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())))) box.classList.add('said'); });
    seen = true;
  }
  function move(d) {
    if (box.hidden) return;
    const { ready } = now();
    list = []; i = 0; box.classList.add('said');
    if (!say.hidden) close();
    if (d.win) play(now().sc.mode === 'tiles' ? 'clap' : 'happy');
    else if (d.ok === false) play('shrug');
    else if (ready && !wasReady) play('happy');
    else play('nod');
    wasReady = ready;
  }
  document.addEventListener('gt-hp', (e) => (e.detail ? move(e.detail) : screen()));
  document.addEventListener('gt-hp', (e) => { if (!e.detail) return; setTimeout(() => { const g = document.querySelector('.screen.on .tap.pulse:not(.used)'); if (!g) return; const r = g.getBoundingClientRect(); if (r.bottom < 60 || r.top > innerHeight - 40) g.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, 1400); });
  for (const el of document.querySelectorAll('[data-miss]:not([data-gridline])')) new MutationObserver(() => { if (el.textContent.trim() && el.closest('.screen.on')) move({ ok: false }); }).observe(el, { childList: true, characterData: true, subtree: true });
  screen(); idle(); awake();
}
