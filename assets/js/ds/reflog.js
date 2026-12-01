import { esc } from './svg.js';
import { laptop, siteOf } from './scene.js';
import * as G from '../engine/git-sim.js';

export function reflogRows(state, ref = 'HEAD') {
  return state ? G.reflog(state, ref).entries.map((e, n) => ({ n, hash: e.hash, text: `${e.hash} ${ref}@{${n}}: ${e.msg}` })) : [];
}
export function reflogView(spec, state, t, opt = {}) {
  const R = spec.reflog, marks = spec.marks || {}, taps = R.taps || {}, notes = R.notes || {};
  const rows = reflogRows(state, R.ref).slice(0, R.lines ?? undefined);
  const needle = R.find ? t(R.find) : null;
  const found = new Set(needle ? rows.filter((r) => Object.values(state.commits[r.hash]?.tree || {}).some((v) => v.includes(needle))).map((r) => r.n) : []);
  const hlN = R.hl ?? (R.hlTap && marks.hl ? +Object.keys(taps).find((k) => taps[k] === R.hlTap) : null);
  let mini = null;
  const items = rows.map((r) => {
    const on = r.n === hlN || found.has(r.n), tap = taps[r.n];
    if (on && mini == null) mini = r.hash;
    const cls = `rlog-line${on ? ' hl' : ''}${tap && marks[tap] ? ' picked' : ''}${R.anim ? ' ev fade' : ''}`;
    const style = R.anim ? ` style="animation-delay:${r.n * 150}ms"` : '';
    const body = `<span class="mono rlog-t">${esc(r.text)}</span>${notes[r.n] ? `<span class="rlog-note">${esc(t(notes[r.n]))}</span>` : ''}`;
    return tap ? `<li${style}><button type="button" class="${cls}${marks[tap] ? '' : ' pulse'}" data-tap="${tap}" aria-pressed="${!!marks[tap]}">${body}</button></li>`
      : `<li class="${cls}"${style}>${body}</li>`;
  }).join('');
  const none = needle && !found.size ? `<p class="rlog-none ev fade">${esc(t(R.none || 'scene.reflog.none'))}</p>` : '';
  const pic = R.mini && mini ? `<svg class="rlog-mini ev fade" viewBox="-30 0 260 150" role="img" aria-label="${esc(t('scene.commit'))}">${laptop(0, 6, siteOf(state.commits[mini].tree))}</svg>` : '';
  return `<div class="rlog sk" role="group" aria-label="${esc(opt.aria || t('scene.reflog.aria'))}"><p class="rlog-h mono">git reflog</p><ol class="rlog-l">${items}</ol>${none}${pic}</div>`;
}
