const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const shown = (el) => el.getClientRects().length > 0;

export function initLive() {
  $$('.chapter .screen > .cap, .chapter .screen > .act, .chapter .screen > .out').forEach((el) => el.setAttribute('aria-live', 'polite'));
}

const REVEAL = '[data-after].on, [data-outcome].on, [data-learned].on, .steps li.on';
export function reveal(sec, m, quiet) {
  const now = $$(REVEAL, sec).filter(shown);
  const prev = m._shown;
  m._shown = new Set(now);
  if (quiet || !prev) return;
  const el = now.find((x) => !prev.has(x));
  if (!el) return;
  const target = el.matches('p, li') ? el : el.querySelector('.react, .say, p') || el;
  if (!target.matches('.steps li')) {
    if (!target.hasAttribute('tabindex')) { target.setAttribute('tabindex', '-1'); target.classList.add('ux-focus'); }
    target.focus({ preventScroll: true });
  }
  const r = target.getBoundingClientRect(), top = document.querySelector('.frame')?.getBoundingClientRect().bottom || 0;
  if (!(r.top < top || r.bottom > innerHeight)) return;
  const far = () => target.scrollIntoView({ block: r.height > innerHeight * 0.6 ? 'start' : 'center', behavior: reduced() ? 'auto' : 'smooth' });
  const wait = Math.max(0, (playing.get(sec) || 0) - performance.now());
  if (!wait || reduced() || r.top < top) { far(); return; }
  const scn = sec.querySelector('.scene')?.getBoundingClientRect();
  const d = r.bottom - innerHeight + 16;
  if (scn && r.height < innerHeight - top && scn.top - d >= top - 4) { scrollBy({ top: d, behavior: 'smooth' }); return; }
  const id = sec.dataset.screen;
  setTimeout(() => {
    if (!sec.classList.contains('on') || sec.dataset.screen !== id) return;
    const r2 = target.getBoundingClientRect();
    if (r2.bottom > innerHeight || r2.top < top) target.scrollIntoView({ block: r2.height > innerHeight * 0.6 ? 'start' : 'center', behavior: 'smooth' });
  }, wait);
}
const playing = new WeakMap();
export function played(sec, ms) { playing.set(sec, Math.max(playing.get(sec) || 0, performance.now() + ms)); }

export function spent(sec, m, ready) {
  if (ready) m._learned = true;
  $$('.cap > .cap-line', sec).forEach((p) => p.classList.toggle('spent', ready));
  $$('[data-learned]', sec).forEach((p) => p.classList.toggle('on', !!m._learned));
}

const NS = 'http://www.w3.org/2000/svg';
export function marks(fig) {
  for (const g of fig.querySelectorAll('svg .tap.pulse')) {
    if (g.querySelector(':scope > .tap-mark')) continue;
    const vis = [...g.children].filter((c) => !/transparent/.test(c.getAttribute('style') || ''));
    let b = null;
    for (const c of vis) { let x; try { x = c.getBBox(); } catch (e) { continue; } if (!x.width && !x.height) continue;
      const tr = c.transform?.baseVal?.consolidate()?.matrix;
      const pts = [[x.x, x.y], [x.x + x.width, x.y], [x.x, x.y + x.height], [x.x + x.width, x.y + x.height]].map(([px, py]) => (tr ? [tr.a * px + tr.c * py + tr.e, tr.b * px + tr.d * py + tr.f] : [px, py]));
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const bb = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
      b = b ? { x0: Math.min(b.x0, bb.x0), y0: Math.min(b.y0, bb.y0), x1: Math.max(b.x1, bb.x1), y1: Math.max(b.y1, bb.y1) } : bb; }
    if (!b) continue;
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('class', 'tap-mark');
    const pad = 6, padY = b.y1 - b.y0 < 32 ? 2 : pad;
    Object.entries({ x: b.x0 - pad, y: b.y0 - padY, width: b.x1 - b.x0 + 2 * pad, height: b.y1 - b.y0 + 2 * padY, rx: padY < pad ? 6 : 12 }).forEach(([k, v]) => r.setAttribute(k, v.toFixed(1)));
    g.insertBefore(r, g.firstChild);
  }
}

const missTimer = new WeakMap();
export function miss(sec, text) {
  const out = sec.querySelector('[data-miss]');
  if (!out || !text) return;
  out.textContent = text;
  clearTimeout(missTimer.get(out));
  missTimer.set(out, setTimeout(() => { if (out.textContent === text) out.textContent = ''; }, 4000));
  const r = out.getBoundingClientRect();
  if (r.top < 0 || r.bottom > innerHeight) out.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
}

export const phraseWords = (x, d) => (!d.hit || !x ? x : x[0] === '■' ? d.hit : x.includes('■') ? d.later : x.includes('▣') ? d.solved : d.miss);
export function gridWords(s, hit, missW) {
  if (!hit) return s;
  return [...String(s || '')].map((c) => (c === '■' ? hit : c === '□' ? missW : '')).filter(Boolean).join(', ');
}
