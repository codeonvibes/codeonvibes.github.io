import { hit, track } from './track.js';
const root = document.querySelector('.plan');
if (root) {
  const box = root.querySelector('[data-tracks]'), btns = [...root.querySelectorAll('[data-track-btn]')];
  const pick = (k, user) => {
    root.dataset.track = k;
    btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.trackBtn === k)));
    if (user) track('hook_pick', { card: 'plan:' + k });
  };
  btns.forEach((b) => b.addEventListener('click', () => pick(b.dataset.trackBtn, true)));
  if (box) { box.hidden = false; pick('a'); }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window);
  const steps = [...root.querySelectorAll('.pl-step')];
  if (!still) {
    root.classList.add('plan-anim');
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); io.unobserve(e.target);
      hit(location.pathname + '#s-' + e.target.dataset.step);
    }), { rootMargin: '0px 0px -12% 0px' });
    steps.forEach((s) => io.observe(s));
  }
  const arts = [...root.querySelectorAll('[data-art]')];
  if ('IntersectionObserver' in window) {
    const io2 = new IntersectionObserver((es) => es.forEach((e) => {
      e.target.classList.toggle('offscreen', !e.isIntersecting);
      if (e.isIntersecting && !still) e.target.querySelectorAll('.hero').forEach((g) => g.classList.add('go'));
    }));
    arts.forEach((a) => io2.observe(a));
  }
}
