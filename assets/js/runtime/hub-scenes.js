const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const scenes = [...document.querySelectorAll('[data-scene]')];

function play(el) {
  el.classList.remove('play', 'hold');
  void el.getBoundingClientRect();
  el.classList.add('play');
}

if (!reduced.matches && scenes.length) {
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((list) => {
    for (const e of list) if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.remove('hold'); }
  }, { threshold: .6 }) : null;
  for (const el of scenes) {
    el.classList.add('play', 'hold');
    el.removeAttribute('aria-hidden');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', el.dataset.scene);
    el.tabIndex = 0;
    el.addEventListener('click', () => play(el));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(el); } });
    if (io) io.observe(el); else el.classList.remove('hold');
  }
}
