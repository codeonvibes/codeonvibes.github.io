import { copyText } from './common.js';
import { track } from './track.js';
import { readDone, readPhrases, readChapter } from './progress.js';
import { stateOf } from './hub-state.js';
import './hub-scenes.js';

const root = document.querySelector('[data-hub]');
let cfg = null;
try { cfg = JSON.parse(root?.dataset.hub || 'null'); } catch (e) { cfg = null; }

function apply() {
  const ch = cfg.chapters.find((c) => c.id === cfg.chapter);
  if (!ch) return;
  const done = readDone(), progress = readChapter(ch.id);
  const s = stateOf(cfg, { done, progress }), T = cfg.st[s.name];
  const box = root.querySelector('[data-hub-cta]'), btn = box.querySelector('[data-hub-btn]'), quiet = box.querySelector('[data-hub-quiet]');
  const line = box.querySelector('[data-hub-line]'), bar = box.querySelector('[data-hub-bar]');
  const start = ch.href + '#s-' + ch.start;
  box.dataset.state = s.name;
  if (s.name !== 'new') {
    btn.innerHTML = T.btn.replace('{num}', s.next?.num ?? '').replace('{title}', s.next?.title ?? '');
    btn.href = s.name === 'started' ? ch.href + '#s-' + s.screen : s.name === 'next' ? s.next.href + '#s-' + s.next.start : s.name === 'allDone' ? T.href : start;
    btn.dataset.go = s.name === 'started' ? 'resume' : 'main';
    if (s.name === 'allDone') delete btn.dataset.go;
    line.textContent = T.line.replace('{k}', s.k).replace('{m}', s.m);
    line.hidden = !T.line;
    bar.hidden = !T.bar;
    if (T.bar) bar.querySelector('[data-hub-bar-fill]').style.width = `${Math.round(100 * s.k / s.m)}%`;
    quiet.innerHTML = T.quiet;
    if (s.name === 'started' || s.name === 'next' || s.name === 'allDone') {
      quiet.href = start;
      quiet.removeAttribute('data-save-tg');
      quiet.dataset.go = 'main';
      quiet.dataset.restart = ch.id;
    }
    if (s.name === 'started') {
      track('resume_shown', { screen: s.screen });
      btn.addEventListener('click', () => track('resume_click', { screen: s.screen }));
    }
  }
  for (const c of cfg.chapters) {
    const pr = c.id === ch.id ? progress : readChapter(c.id);
    const started = !done[c.id] && pr && pr.contentRev === c.rev && c.ids.includes(pr.screenId);
    const seg = root.querySelector(`[data-seg="${c.id}"]`);
    if (seg) seg.classList.add(done[c.id] ? 'seg-done' : started ? 'seg-started' : 'seg-x');
    const card = root.querySelector(`[data-ch-card="${c.id}"]`);
    const link = card?.querySelector('[data-ch-link]'), title = card?.querySelector('[data-ch-title]');
    if (!link) continue;
    if (done[c.id]) { link.innerHTML = cfg.card.again; link.dataset.restart = c.id; card.querySelector('[data-ch-done]').hidden = false; }
    else if (started) { link.innerHTML = cfg.card.cont; link.href = title.href = c.href + '#s-' + pr.screenId; }
  }
  phrases();
}

function phrases() {
  const sec = root.querySelector('[data-phrases]'), list = sec.querySelector('[data-ph-list]');
  const items = readPhrases().map((p) => sec.querySelector(`template[data-ph-tpl="${p.ch}"]`)).filter(Boolean);
  if (!items.length) return;
  for (const tpl of items) list.append(tpl.content.cloneNode(true));
  list.hidden = false;
  sec.querySelector('[data-ph-empty]').hidden = true;
  root.classList.add('has-phrases');
  list.querySelectorAll('.ph').forEach((li) => {
    const text = li.querySelector('[data-phrase]'), more = li.querySelector('[data-ph-more]');
    requestAnimationFrame(() => { more.hidden = text.scrollHeight <= text.clientHeight + 1; });
    more.addEventListener('click', () => { const open = li.classList.toggle('open'); more.setAttribute('aria-expanded', String(open)); });
    li.querySelector('[data-ph-copy]').addEventListener('click', async () => {
      const out = li.querySelector('[data-copy-out]');
      const ok = await copyText(text.textContent, text);
      out.textContent = ok ? out.dataset.ok : matchMedia('(pointer: coarse)').matches ? out.dataset.failPhone : out.dataset.failDesk;
      track('copy_phrase', { ok });
    });
  });
}

if (root && cfg) { try { apply(); } catch (e) { /* хаб без JS-состояния: остаётся "new" из HTML */ } }

document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a');
  if (!a || !root?.contains(a)) return;
  if (a.dataset.restart) { try { sessionStorage.setItem('gt:restart', `gt:v1:${a.dataset.restart}`); } catch (err) { /* приватный режим */ } }
  if (a.dataset.go) track('hub_go', { place: a.dataset.go });
});
document.querySelectorAll('[data-save-tg]').forEach((a) => a.addEventListener('click', () => { if (a.hasAttribute('data-save-tg')) track('save_tg', { place: 'hub' }); }));
