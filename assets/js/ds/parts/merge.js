import { K, W2, W3, SK, LN, HT, TX, MT, rr, esc, f1, SQ, POP } from '../svg.js';
import { heroSvg } from '../heroes.js';
import { wrapHand, handWidth } from '../book.js';
import * as G from '../../engine/git-sim.js';
import { PARTS, pinShape } from '../scene.js';

const W = 420;
const subj = (m) => String(m || '').split('\n')[0];
const tapG = (id, used, label, body, hit, extra = '') => `<g class="tap${used ? ' used' : extra === null ? '' : ' pulse'}" data-tap="${id}"${extra || ''} role="button" tabindex="0" aria-label="${esc(label)}">${body}${hit}</g>`;

export function mgraphLayout(spec, state, t) {
  const M = spec.mgraph || {}, labels = spec.labels || {};
  const tips = Object.values(state.branches).filter(Boolean);
  if (state.op?.type === 'merge') tips.push(state.op.theirs);
  const all = new Set(tips.flatMap((h) => [...G.ancestors(state, h)]));
  const sinceMsg = M.since ? t(M.since) : null;
  let since = sinceMsg && [...all].find((h) => subj(state.commits[h].message) === sinceMsg);
  if (since && M.sinceParent) since = state.commits[since].parents[0];
  let list = [...all].map((h) => ({ hash: h, ...state.commits[h] })).sort((a, b) => a.time - b.time);
  if (since) list = list.filter((c) => G.isAncestor(state, since, c.hash));
  const top = new Set((M.top || []).map((k) => t(k)));
  const lane = {};
  for (const c of list) {
    const p = c.parents[0];
    lane[c.hash] = top.has(subj(c.message)) ? 1 : p in lane ? lane[p] : 0;
  }
  const x0 = M.hero ? 128 : 40, x1 = W - (M.desk ? 120 : 64), n = list.length;
  const step = n > 1 ? Math.min(M.step || 96, (x1 - x0) / (n - 1)) : 0;
  const Y = [124, 52];
  list.forEach((c, i) => { c._x = x0 + i * step; c._y = Y[lane[c.hash]]; c.lane = lane[c.hash]; c.merge = c.parents.length > 1; });
  const label = (c) => { const id = labels[subj(c.message)] || (c.merge && labels['@merge']); return id ? t(id) : ''; };
  return { list, label, step };
}
export function mgraphView(spec, state, t, opt = {}) {
  const H = 172, F = H - 8;
  let g = LN(`M0 ${F} Q${W / 2} ${F - 3} ${W} ${F + 1}`, K.ink, W3);
  if (!state) return `<svg class="strip" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.aria || '')}">${g}</svg>`;
  const M = spec.mgraph || {}, tap = spec.tap || {}, marks = spec.marks || {};
  const { list, label } = mgraphLayout(spec, state, t);
  const byHash = Object.fromEntries(list.map((c) => [c.hash, c]));
  const base = spec.base ? new Set(spec.base.hashes) : null;
  const col = (c) => (c.lane ? K.agent : K.main);
  if (M.hero) g += `<g transform="translate(52 ${F}) scale(.6)">${heroSvg(spec.hero || M.hero)}</g>`;
  let edges = '', dots = '';
  const grew = !!base && list.some((c) => !base.has(c.hash)), sq = (i) => SQ(grew, i);
  for (const c of list) {
    c.parents.forEach((p, k) => {
      const a = byHash[p]; if (!a) return;
      const fresh = base && !base.has(c.hash);
      const d = a._y === c._y ? `M${f1(a._x + 11)} ${a._y} H${f1(c._x - 11)}` : `M${f1(a._x + 8)} ${a._y + (c._y < a._y ? -8 : 8)} C${f1(a._x + 30)} ${c._y} ${f1(c._x - 34)} ${c._y} ${f1(c._x - 11)} ${c._y}`;
      edges += (fresh ? `<g class="ev draw">` : '') + LN(d, k ? col(a) : col(c), W3, fresh ? 'pathLength="1"' : '') + (fresh ? '</g>' : '');
    });
  }
  const head = G.headHash(state);
  if (state.op?.type === 'merge' && byHash[state.op.theirs] && byHash[head]) {
    const a = byHash[state.op.theirs], b = byHash[head];
    edges += `<g class="ev ${a._x <= b._x ? 'wipe-r' : 'wipe-l'}">${LN(`M${f1(a._x + 10)} ${a._y + 6} C${f1(a._x + 40)} ${a._y + 20} ${f1(b._x + 40)} ${b._y - 20} ${f1(b._x + 12)} ${b._y - 4}`, K.mute, W2, 'stroke-dasharray="5 6"')}</g>`;
  }
  const hl = new Set(Object.keys(marks).filter((k) => marks[k] && /^commit\./.test(k)).map((k) => t(k)));
  const dotTap = {}; for (const [k, id] of Object.entries(tap.dots || {})) dotTap[t(k)] = id;
  for (const c of list) {
    const isHead = c.hash === head, fresh = base && !base.has(c.hash);
    let inner = (hl.has(subj(c.message)) ? SK(rr(c._x - 19, c._y - 19, 38, 38, 19), K.pinf, W3) : '') +
      `<circle cx="${f1(c._x)}" cy="${c._y}" r="11" style="fill:${isHead ? K.mainf : K.paper};stroke:${col(c)};stroke-width:${W2}"/>` +
      (c.merge ? `<circle cx="${f1(c._x)}" cy="${c._y}" r="4" style="fill:${col(c)}"/>` : '');
    const lab = label(c);
    if (lab) inner += HT(c._x, c._y + (c.lane ? 32 : 36), lab, 24, 'middle', K.ink);
    const id = dotTap[subj(c.message)], aria = t('ui.dotAria').replace('{label}', lab || subj(c.message)), hit = `<circle cx="${f1(c._x)}" cy="${c._y}" r="28" style="fill:transparent"/>`;
    if (id) inner = tapG(id, marks[id], aria, inner, hit);
    else if (tap.graph) inner = `<g class="tap" data-tap="commit" data-commit="${c.hash}" role="button" tabindex="0" aria-label="${esc(aria)}">${inner}${hit}</g>`;
    dots += `<g data-key="c:${c.hash}">${fresh ? POP(f1(c._x), c._y, inner) : inner}</g>`;
  }
  const refs = {};
  for (const [b, h] of Object.entries(state.branches)) if (byHash[h]) (refs[h] ||= []).push(b);
  let names = '';
  for (const [h, bs] of Object.entries(refs)) {
    const c = byHash[h], s = bs.sort((a, b) => (a === 'main' ? -1 : b === 'main' ? 1 : a < b ? -1 : 1)).join(', ');
    names += `<g class="ev fade${sq(1)}" data-key="n:${esc(bs[0])}">${MT(c._x + 16, c._y + (c.lane ? 6 : -14), s, 18, 'start', c.lane ? K.agent : K.main)}</g>`;
  }
  let pin = '';
  if (byHash[head]) pin = `<g class="ev pin${sq(2)}" data-key="pin" aria-hidden="true">${pinShape(byHash[head]._x, byHash[head]._y - 13)}</g>`;
  let desk = '';
  const rows = state.op ? [] : G.status(state).entries.filter((e) => !e.conflict);
  if (M.desk && rows.length) {
    const sx = W - 76, sy = F - 58, d = M.desk;
    const body = `<g transform="rotate(-4 ${sx + 22} ${sy + 27})">${SK(rr(sx, sy, 44, 54, 3), K.paper, W2)}${LN(`M${sx + 9} ${sy + 30} H${sx + 33} M${sx + 9} ${sy + 41} H${sx + 28}`, K.mute, W3)}</g>` +
      SK(rr(sx + 10, sy + 4, 24, 22, 5), K.paper, W2) + TX(sx + 22, sy + 21, rows[0].y.trim() || rows[0].x, 18, 'middle', K.ink, 'b') + MT(sx + 22, sy - 10, rows[0].path, 18, 'middle');
    desk = d.tap ? tapG(d.tap, marks[d.tap], d.label ? t(d.label) : rows[0].path, body, `<rect x="${sx - 14}" y="${sy - 30}" width="72" height="84" style="fill:transparent"/>`) : body;
  }
  return `<svg class="strip" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.aria || '')}">${g}${edges}${dots}${names}${pin}${desk}</svg>`;
}

const lumOf = (hex) => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim()); if (!m) return null;
  const s = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  const [r, gg, b] = [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * gg + 0.0722 * b;
};
const ruleOf = (css, sel, prop) => ((css.match(new RegExp(`(^|\\n)${sel}\\s*\\{([^}]*)\\}`)) || [])[2] || '').match(new RegExp(`(^|;|\\s)${prop}:\\s*([^;]+);`))?.[2]?.trim() || '';
export function pageOf(files) {
  const html = files?.['index.html'] || '', css = /<link[^>]+href="style\.css"/.test(html) ? files?.['style.css'] || '' : '';
  const titles = [...html.matchAll(/<h1[^>]*>(.*?)<\/h1>/g)].map((m) => m[1]);
  const label = (html.match(/<button[^>]*>(.*?)<\/button>/) || [])[1] || '';
  const bg = lumOf(ruleOf(css, 'body', 'background')), fg = lumOf(ruleOf(css, 'h1', 'color') || ruleOf(css, 'body', 'color'));
  const dark = bg != null && bg < 0.2;
  const ratio = bg != null && fg != null ? (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05) : 21;
  return { titles, label, dark, hidden: ratio < 1.5, empty: !html };
}
export const PAGE_W = 260;
export function pageView(spec, state, t, opt = {}) {
  const P = spec.pagemini || {}, tap = spec.tap?.page, site = pageOf(state?.work);
  const w = PAGE_W, x = (W - w) / 2;
  const lines = site.titles.flatMap((s) => wrapHand(s, w - 36).map((l, i, a) => ({ l, last: i === a.length - 1 })));
  const sh = Math.max(96, 30 + lines.length * 26 + 52), y = 12, H = y + sh + 22 + 14;
  const F = H - 8;
  let g = LN(`M0 ${F} Q${W / 2} ${F - 3} ${W} ${F + 1}`, K.ink, W3);
  if (spec.hero) g += `<g transform="translate(42 ${F}) scale(.5)">${heroSvg(spec.hero + (opt.focus ? ':boil' : ''))}</g>`;
  if (spec.agent) g += `<g transform="translate(${W - 34} ${F}) scale(.45)">${heroSvg(spec.agent)}</g>`;
  const closed = P.closed || site.empty;
  let scr = SK(rr(x, y, w, sh, 10), K.paper, W2) + LN(`M${x} ${y + 18} H${x + w}`, K.ink, W3) +
    [10, 20, 30].map((d) => `<circle cx="${x + d}" cy="${y + 9}" r="2.6" style="fill:none;stroke:${K.ink};stroke-width:${W3}"/>`).join('');
  if (closed) {
    scr += `<rect x="${x + 6}" y="${y + 24}" width="${w - 12}" height="${sh - 30}" rx="6" style="fill:${tap ? K.pinf : K.fill};stroke:none"/>` + HT(x + w / 2, y + sh / 2 + 14, t(P.label || 'scene.page.open'), 24, 'middle', K.ink);
  } else {
    const ink = site.dark ? 'var(--term-fg)' : K.ink;
    if (site.dark) scr += `<rect class="ev fade" x="${x + 4}" y="${y + 20}" width="${w - 8}" height="${sh - 24}" rx="6" style="fill:var(--term-bg);stroke:none"/>`;
    let ly = y + 48;
    for (const { l } of lines) {
      scr += site.hidden ? HT(x + w / 2, ly, l, 24, 'middle', 'var(--term-bg)', 'pg-gone') : HT(x + w / 2, ly, l, 24, 'middle', ink);
      ly += 26;
    }
    if (site.hidden && lines.length) { const cy = y + 48 - 8 + (lines.length - 1) * 13; scr += `<g class="ev fade">${LN(`M${x + w / 2 - 14} ${cy - 14} L${x + w / 2 + 14} ${cy + 14} M${x + w / 2 + 14} ${cy - 14} L${x + w / 2 - 14} ${cy + 14}`, K.bad, W2)}</g>`; }
    const bw = Math.max(110, handWidth(site.label) + 36), by = ly - 6;
    scr += SK(rr(x + w / 2 - bw / 2, by, bw, 34, 9), K.site, W2) + HT(x + w / 2, by + 25, site.label, 24, 'middle', K.siteInk);
  }
  scr += SK(`M${x - 12} ${y + sh} H${x + w + 12} L${x + w + 24} ${y + sh + 12} H${x - 24} Z`, K.fill, W2);
  g += tap ? tapG(tap, false, t(P.label || 'scene.page.open'), scr, `<rect x="${x - 6}" y="${y - 4}" width="${w + 12}" height="${sh + 18}" style="fill:transparent"/>`) : `<g class="${closed ? '' : 'ev fade'}">${scr}</g>`;
  return `<svg class="strip" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.aria || '')}">${g}</svg>`;
}

export function pairView(spec, t, opt = {}) {
  const P = spec.pair || {}, H = 214, F = H - 8;
  let g = LN(`M0 ${F} Q${W / 2} ${F - 3} ${W} ${F + 1}`, K.ink, W3);
  const bub = (bx, text, tailX, anchorLeft) => {
    const bw = Math.ceil(handWidth(text) + 32), x = anchorLeft ? bx : bx - bw, y = 34;
    return SK(rr(x, y, bw, 40, 14), K.paper, W2) + SK(`M${tailX - 6} ${y + 40} L${tailX} ${y + 58} L${tailX + 10} ${y + 40}`, K.paper, W2) +
      `<path d="M${tailX - 4} ${y + 40} H${tailX + 8}" style="stroke:${K.paper};stroke-width:var(--w-hero)"/>` + HT(x + bw / 2, y + 28, text, 24, 'middle');
  };
  [['left', 52, false], ['right', W - 52, true]].forEach(([k, ax, flip]) => {
    const a = P[k]; if (!a) return;
    g += `<g transform="translate(${ax} ${F}) scale(${flip ? '-.55' : '.55'} .55)">${heroSvg(spec.agent || 'agent:done')}</g>`;
    g += TX(flip ? W - 4 : 4, 20, t(a.label), 18, flip ? 'end' : 'start', K.ink2);
    if (a.say) g += `<g class="ev fade">${bub(flip ? W - 8 : 8, t(a.say), ax + (flip ? 8 : -8), !flip)}</g>`;
  });
  if (spec.hero) g += `<g transform="translate(${W / 2} ${F}) scale(.6)">${heroSvg(spec.hero + (opt.focus ? ':boil' : ''))}</g>`;
  return `<svg class="strip" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.aria || '')}">${g}</svg>`;
}

export function conflictView(spec, state, t, opt = {}) {
  const C = spec.conflict, file = C.file, text = state?.work?.[file] ?? '', marks = spec.marks || {};
  const rows = text.replace(/\n$/, '').split('\n');
  let zone = 'ctx', body = '';
  const tag = (id) => (id ? `<span class="cf-tag hw">${esc(t(id))}</span>` : '');
  for (const r of rows) {
    let cls = zone, after = '';
    if (r.startsWith('<<<<<<< ')) { cls = 'mk'; zone = 'cur'; after = tag(C.tags?.cur); }
    else if (r === '=======') { cls = 'mk'; zone = 'inc'; }
    else if (r.startsWith('>>>>>>> ')) { cls = 'mk'; zone = 'ctx'; after = tag(C.tags?.inc); }
    const note = cls === 'ctx' && (C.notes || []).find((n) => r.includes(n.match));
    if (note) after = tag(note.text);
    body += `<span class="cf-l cf-${cls}"><code>${esc(r)}</code>${after}</span>`;
  }
  const acc = C.accept ? `<div class="cf-acc" role="group" aria-label="${esc(t('scene.cf.aria'))}">${C.accept.map((a) =>
    `<button type="button" class="cf-b${marks[a.tap] ? ' found' : ' pulse'}" data-tap="${a.tap}">${esc(t(a.label))}<small>${esc(t(a.sub))}</small></button>`).join('')}</div>` : '';
  return `<div class="strip cf sk" role="group" aria-label="${esc(opt.aria || file)}"><p class="dv-h mono">${esc(C.title ? t(C.title) : file)}</p>${acc}<div class="cf-body ev cf-push">${body}</div></div>`;
}
export function mergeFiles(spec, state, t, opt = {}) {
  const sc = state ? G.status(state).sc : { conflicts: [], staged: [] };
  const rows = [...sc.conflicts.map((e) => ({ path: e.path, code: 'U', hot: true })), ...sc.staged.map((e) => ({ path: e.path, code: e.code || 'M' }))];
  const L = spec.mfiles?.rows || {};
  const li = rows.map((r) => { const [f, ...rest] = (L[r.path] ? t(L[r.path]) : r.path).split(' - ');
    return `<li class="mf${r.hot ? ' hot' : ''}"><b class="mf-c">${esc(r.code)}</b><code>${esc(f)}</code>${rest.length ? ` <span>- ${esc(rest.join(' - '))}</span>` : ''}</li>`; }).join('');
  const lg = spec.mfiles?.legend ? `<p class="mf-lg">${esc(t(spec.mfiles.legend))}</p>` : '';
  return `<div class="strip mfl sk" role="group" aria-label="${esc(opt.aria || '')}"><ul>${li}</ul>${lg}</div>`;
}

Object.assign(PARTS, { mgraph: mgraphView, pagemini: pageView, pair: (s, st, t, o) => pairView(s, t, o), conflict: conflictView, mfiles: mergeFiles });
