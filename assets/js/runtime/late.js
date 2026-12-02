import { marks } from './ux.js';
import { copyText } from './common.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initLate({ t, SC, M, cur }) {
  $$('[data-copy-link]').forEach((a) => a.addEventListener('click', async (e) => { e.preventDefault(); await copyText(location.href); a.textContent = t('ui.menu.copied'); }));
  const back = $('[data-back]');
  if (back) back.dataset.l = back.getAttribute('aria-label');
  const sync = () => {
    const id = cur(), sc = SC.get(id), sec = document.getElementById('s-' + id);
    if (!sc || !sec) return;
    if (back) { const first = back.getAttribute('aria-disabled') === 'true'; if (first) { back.setAttribute('aria-disabled', 'false'); back.href = back.dataset.hub; } back.setAttribute('aria-label', first || back.getAttribute('href') === back.dataset.hub ? back.dataset.hubL : back.dataset.l); }
    $$('.scene', sec).forEach((s) => marks(s));
    if (sc.mode === 'steps' && sc.taps?.length) { const m = M(id); $('[data-next]', sec)?.classList.toggle('primary', sc.taps.every((tp) => m.done.includes('tap:' + tp.id))); }
    let ask = null; try { ask = JSON.parse(localStorage.getItem('gt:v1:' + $('main.chapter')?.dataset.chapter))?.ask; } catch (e) { /* приватный режим */ }
    $$('[data-ask]', sec).forEach((b) => b.setAttribute('aria-pressed', String(ask != null && +b.dataset.ask === ask)));
  };
  let bt = 0;
  const blink = () => { clearTimeout(bt); bt = setTimeout(() => { const sec = document.getElementById('s-' + cur()); if (!document.hidden && !reduced() && sec) { const ey = $$('.eyes', sec), e = ey[Math.floor(Math.random() * ey.length)]; if (e) { e.classList.add('blink'); setTimeout(() => e.classList.remove('blink'), 120); } } blink(); }, 2000 + Math.random() * 4000); };
  document.addEventListener('gt-hp', (e) => { requestAnimationFrame(sync); if (!e.detail) blink(); });
  sync(); blink();
  document.addEventListener('click', (e) => {
    const nb = e.target.closest?.('.screen.on [data-next]');
    if (nb) { const y0 = nb.getBoundingClientRect().top, fix = () => { if (nb.hidden) return; const d = nb.getBoundingClientRect().top - y0; if (Math.abs(d) > 2) scrollBy(0, d); }; requestAnimationFrame(fix); setTimeout(fix, 500); }
    if (e.target.closest?.('[data-pick^="own:"]')) setTimeout(() => $('.screen.on .know')?.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }), 60);
    const a = e.target.closest?.('[data-ask]');
    if (a) $$('[data-ask]', a.parentElement).forEach((b) => b.setAttribute('aria-pressed', String(b === a)));
  }, true);
}
