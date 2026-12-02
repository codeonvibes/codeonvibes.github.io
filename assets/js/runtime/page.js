import { initTheme, initMenu, initBanner, copyText } from './common.js';
import { hit, track } from './track.js';
initTheme(); initMenu(); initBanner();
document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const wrap = b.closest('[data-copy-wrap]') || b.closest('main'), el = wrap.querySelector('[data-phrase]'), out = wrap.querySelector('[data-copy-out]');
  const ok = await copyText(el.textContent, el);
  out.textContent = ok ? out.dataset.ok : matchMedia('(pointer: coarse)').matches ? out.dataset.failPhone : out.dataset.failDesk;
  track('copy_phrase', { ok, screen: wrap.dataset.copyWrap });
}));
document.querySelectorAll('[data-hook]').forEach((a) => a.addEventListener('click', () => track('hook_pick', { card: a.dataset.hook })));
hit(location.pathname);
document.querySelectorAll('[data-clear-all]').forEach((b) => b.addEventListener('click', () => {
  try { for (const st of [localStorage, sessionStorage]) Object.keys(st).filter((k) => k.startsWith('gt:')).forEach((k) => st.removeItem(k)); } catch (e) { /* хранилище недоступно - стирать нечего */ }
  const out = document.querySelector('[data-clear-out]'); if (out) out.textContent = out.dataset.ok;
}));
