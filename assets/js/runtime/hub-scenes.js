const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const scenes = [...document.querySelectorAll('[data-scene]')];

function play(el) {
  el.classList.remove('play', 'hold');
  void el.getBoundingClientRect();
  el.classList.add('play');
}

function cycle(el) {
  for (const tp of el.querySelectorAll('template')) tp.replaceWith(tp.content);
  const sq = [...el.querySelectorAll('svg.sq')];
  let i = 0, seen = false;
  const show = (k) => {
    i = k % sq.length;
    sq.forEach((s, j) => { s.classList.remove('play'); s.classList.toggle('on', j === i); });
    void el.offsetWidth;
    sq[i].classList.add('play');
  };
  const hold = () => el.classList.toggle('hold', !seen || document.hidden);
  for (const s of sq) s.addEventListener('animationend', (e) => { if (e.target === s && e.animationName === 'sq-clock') show(i + 1); });
  el.classList.add('cyc');
  hold();
  show(0);
  document.addEventListener('visibilitychange', hold);
  return { next: () => show(i + 1), see: (v) => { seen = v; hold(); } };
}

if (!reduced.matches && scenes.length) {
  const ctl = new Map();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((list) => {
    for (const e of list) {
      const c = ctl.get(e.target);
      if (c) c.see(e.isIntersecting);
      else if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.remove('hold'); }
    }
  }, { threshold: .6 }) : null;
  for (const el of scenes) {
    const c = el.hasAttribute('data-cycle') ? cycle(el) : null;
    if (c) ctl.set(el, c); else el.classList.add('play', 'hold');
    el.removeAttribute('aria-hidden');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', el.dataset.scene);
    el.tabIndex = 0;
    const go = () => (c ? c.next() : play(el));
    el.addEventListener('click', go);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    if (io) io.observe(el); else if (c) c.see(true); else el.classList.remove('hold');
  }
}
