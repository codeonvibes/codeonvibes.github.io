import { K, W2, W3, SK, LN, TX, MT, rr, esc } from './svg.js';
import * as G from '../engine/git-sim.js';

export const TAB_W = 150;
export function editorTab(x, F, spec, t) {
  const tb = spec.tab || {}, y = F - 118, w = TAB_W - 6;
  let g = SK(`M${x + 2} ${y + 28} V${y + 6} Q${x + 2} ${y} ${x + 8} ${y} H${x + 138} Q${x + 144} ${y} ${x + 144} ${y + 6} V${y + 28}`, K.paper, W2) +
    MT(x + 12, y + 21, tb.file || '', 18);
  if (tb.dirty) g += `<g class="ev fade"><circle cx="${x + 130}" cy="${y + 14}" r="6" style="fill:${K.ink}"/></g>`;
  g += SK(rr(x + 2, y + 28, w, 82, 6), K.paper, W2) +
    LN(`M${x + 12} ${y + 48} H${x + 112} M${x + 12} ${y + 66} H${x + 126} M${x + 12} ${y + 84} H${x + 96}`, K.mute, W3);
  if (tb.dirty) g += LN(`M${x + 12} ${y + 100} H${x + 120}`, K.ink, W2);
  return g;
}

export const KONV_W = 112;
export function envelopeIcon(x, F, state) {
  const n = state ? G.status(state).sc.staged.length : 0, ex = x + 8, ey = F - 66, w = 96, h = 58;
  let g = '';
  for (let i = 0; i < Math.min(n, 3); i++) {
    const sx = ex + 16 + i * 20, sy = ey - 22 + i * 3;
    g += `<g class="ev fade">${SK(rr(sx, sy, 34, 40, 3), K.paper, W2)}${LN(`M${sx + 7} ${sy + 11} H${sx + 26} M${sx + 7} ${sy + 20} H${sx + 28}`, K.mute, W3)}</g>`;
  }
  g += SK(rr(ex, ey, w, h, 4), K.paper, W2) + LN(`M${ex + 2} ${ey + 3} L${ex + w / 2} ${ey + h * .55} L${ex + w - 2} ${ey + 3}`, K.ink, W2);
  return g;
}

const ICON = {
  add: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.2 H16 M10.1 4 V16"/></svg>',
  remove: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.2 H16"/></svg>',
};
export function missingOf(state, need = []) {
  const h = G.headHash(state), tr = h ? state.commits[h].tree : {};
  return need.filter((p) => tr[p] !== state.work[p]);
}
export function envMessage(e, state) {
  const miss = missingOf(state, e.need).join(',');
  return (e.msgIfMissing && e.msgIfMissing[miss]) || e.commit;
}
export function envelopeView(spec, state, t, opt = {}) {
  const e = spec.env || {}, sc = state ? G.status(state).sc : { staged: [], changes: [] }, labels = spec.rowLabels || {}, lock = !!spec.locked;
  const hl = e.hl === 'missing' ? missingOf(state, e.need) : e.hl || [];
  const desc = (p) => (labels[p] ? t(labels[p]).split(' - ').slice(1).join(' - ') : '');
  const row = (r, act) => {
    const yellow = act === 'add' && hl.includes(r.path) && !lock;
    const d = desc(r.path);
    return `<li class="env-r"><b class="env-c${r.code === 'D' ? ' bad' : ''}">${esc(r.code)}</b><span class="env-n"><span class="mono env-p">${esc(r.path)}</span>${d ? ` <span class="env-d">- ${esc(d)}</span>` : ''}</span>` +
      (act ? `<button type="button" class="env-b${yellow ? ' primary pulse' : ''}" data-env="${act}:${esc(r.path)}" aria-label="${esc(t('scene.env.' + act).replace('{path}', r.path))}"${lock ? ' disabled' : ''}>${ICON[act]}</button>` : '') + `</li>`;
  };
  const list = (rows, act) => (rows.length ? `<ul class="env-l">${rows.map((r) => row(r, act)).join('')}</ul>` : `<p class="env-none">${esc(t('scene.files.none'))}</p>`);
  let h = `<p class="env-h">Source Control</p>`;
  if (e.commit) {
    const empty = !sc.staged.length;
    h += `<div class="env-commit"><p class="env-msg">${esc(t(envMessage(e, state)))}</p><button type="button" class="btn sk${empty || lock ? '' : ' primary'}" data-env="commit"${empty || lock ? ' disabled' : ''}>Commit</button></div>` +
      (empty && !lock ? `<p class="env-empty">${esc(t(e.empty || 'scene.env.empty'))}</p>` : '');
  }
  h += `<p class="env-s">Changes</p>${list(sc.changes, 'add')}`;
  h += `<p class="env-s">${esc(t(e.staged || 'scene.env.staged'))}</p>${list(sc.staged, e.minus === false ? '' : 'remove')}`;
  if (sc.staged.some((r) => r.code === 'A')) h += `<p class="env-legend">${esc(t('scene.files.A'))}</p>`;
  return `<div class="strip env sk" role="group" aria-label="${esc(opt.aria || 'Source Control')}">${h}</div>`;
}

const cmpC = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const commitFiles = (st, h) => { const c = st.commits[h], par = c.parents[0] ? st.commits[c.parents[0]].tree : {}; return [...new Set([...Object.keys(c.tree), ...Object.keys(par)])].filter((p) => c.tree[p] !== par[p]).sort(cmpC); };
export function snapView(spec, state, t, { laptop, siteOf, wrapText }, opt = {}) {
  const s = spec.snap, h = state ? G.headHash(state) : null, tree = h ? state.commits[h].tree : {};
  const files = s.files === 'tree' ? Object.keys(tree).sort(cmpC) : h ? commitFiles(state, h) : [];
  let low = 0;
  const cap = (x, y, text) => { const ls = wrapText(text, 196); low = Math.max(low, y + (ls.length - 1) * 22); return ls.map((l, i) => TX(x, y + i * 22, l, 18, 'start', K.ink)).join(''); };
  let g = (h ? MT(12, 20, h, 18, 'start', K.ink2) : '') + laptop(12, 30, siteOf(tree), { w: 176, h: 100 }) + cap(12, 170, t(s.commit).replace('{files}', files.join(', ')));
  if (s.folder) g += laptop(232, 30, siteOf(state?.work || {}), { w: 176, h: 100 }) + cap(232, 170, t(s.folder));
  if (s.desk) {
    const rows = state ? G.status(state).sc.changes : [];
    rows.slice(0, 2).forEach((r, i) => {
      const y = 46 + i * 34;
      g += SK(rr(236, y, 24, 24, 5), K.paper, W2) + TX(248, y + 18, r.code, 18, 'middle', K.ink, 'b') + MT(268, y + 18, r.path, 18);
    });
    if (rows.length) g += cap(236, 130, t(s.desk));
  }
  const H = low + 12;
  return `<svg class="strip" viewBox="0 0 420 ${H}" ${g.includes('data-tap') ? 'role="group"' : 'role="img"'} aria-label="${esc(opt.aria || t(s.commit).replace('{files}', files.join(', ')))}">${g}</svg>`;
}
