// Простые страницы (хаб, /stop/, 404, "Что сайт хранит", стайлгайд): тема, меню, плашка языка, копирование фразы.
import { initTheme, initMenu, initBanner, copyText } from './common.js';
import { hit, track } from './track.js';
initTheme(); initMenu(); initBanner();
document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const wrap = b.closest('main'), el = wrap.querySelector('[data-phrase]'), out = wrap.querySelector('[data-copy-out]');
  const ok = await copyText(el.textContent, el);
  out.textContent = ok ? out.dataset.ok : matchMedia('(pointer: coarse)').matches ? out.dataset.failPhone : out.dataset.failDesk;
  track('copy_phrase', { ok, page: location.pathname });
}));
// карточки хаба "Было такое?" и чипы случаев /stop/: какую беду узнали (data-hook - короткий токен [a-z0-9:_.-])
document.querySelectorAll('[data-hook]').forEach((a) => a.addEventListener('click', () => track('hook_pick', { card: a.dataset.hook })));
hit(location.pathname);
