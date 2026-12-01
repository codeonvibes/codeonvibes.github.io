function tour() {
  const T = document.querySelector('.tour[data-next-labels]');
  const sec = T?.closest('.screen'), nb = sec?.querySelector('[data-next]');
  if (!T || !nb) return;
  let labels; try { labels = JSON.parse(T.dataset.nextLabels); } catch { return; }
  const step = () => Math.max(0, ...[...T.querySelectorAll('[data-step].on')].map((r) => +r.dataset.step));
  const label = () => { const l = labels[step()]; if (l && nb.textContent !== l) nb.textContent = l; };
  let seen = step();
  new MutationObserver(label).observe(nb, { childList: true, characterData: true, subtree: true });
  new MutationObserver(() => {
    label();
    const s = step();
    if (s > seen) {
      const first = T.querySelector(`[data-step="${s}"]`);
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (first) setTimeout(() => first.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' }), 80);
    }
    seen = s;
  }).observe(T, { attributes: true, subtree: true, attributeFilter: ['class'] });
  label();
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tour); else tour();
}
