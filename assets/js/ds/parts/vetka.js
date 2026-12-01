import { K, W2, W3, LN, SK, HT, MT, TX, rr, esc, f1, SQ, POP } from '../svg.js';
import { heroSvg } from '../heroes.js';
import { heroTag } from '../tag.js';
import { bookClosed, bookOpen, BOOK_W, handWidth } from '../book.js';
import { laptop, siteOf, pinShape, changesOf } from '../scene.js';
import { loose, LOOSE_W } from './keys.js';
import * as G from '../../engine/git-sim.js';
import { PARTS } from '../scene.js';

const SW = 420, MONO = 10.8, STEP = 100, X0 = 26, SIDE = { dx: 40, dy: 84 }, GY = 140;
const TAG = { dx: 15, pin: 18, h: 22 };
const BAR = { h: 52, gap: 8 };

function layout(state) {
  const pos = {}, main = state.branches.main ? G.logOf(state, 'main').slice().reverse() : [];
  main.forEach((c, i) => { pos[c.hash] = { x: X0 + i * STEP, y: GY, main: true, c }; });
  const side = [];
  for (const b of Object.keys(state.branches).sort()) {
    if (b === 'main') continue;
    G.logOf(state, b).filter((c) => !pos[c.hash]).reverse().forEach((c) => {
      const par = pos[c.parents[0]], prevSide = par && !par.main;
      pos[c.hash] = { x: (par ? par.x : X0) + (prevSide ? STEP : SIDE.dx), y: prevSide ? par.y : GY - SIDE.dy, main: false, c, parent: par };
      side.push(c.hash);
    });
  }
  const tags = {}, head = state.head.branch;
  for (const [b, h] of Object.entries(state.branches)) (tags[h] ||= []).push(b);
  for (const h of Object.keys(tags)) tags[h].sort((a, b) => (a === head ? -1 : b === head ? 1 : a < b ? -1 : 1));
  return { pos, main, side, tags, head };
}
const tagW = (name, isHead) => (isHead ? TAG.pin : 0) + name.length * MONO;
export function treeWidth(state) {
  if (!state) return 140;
  const { pos, tags, head } = layout(state);
  let r = 140;
  for (const [h, p] of Object.entries(pos)) {
    const names = tags[h] || [];
    const tw = Math.max(0, ...names.map((n) => tagW(n, n === head)));
    r = Math.max(r, p.x + 14, p.x + TAG.dx + tw);
  }
  return Math.ceil(r + 4);
}
export function treeHeight(spec) { return 200 + (spec.bar ? BAR.h + BAR.gap : 0) + (spec.barOpen ? BAR.h + BAR.gap : 0); }

function sheetM(x, y) {
  return `<g transform="rotate(-5 ${x + 13} ${y + 16})">${SK(rr(x, y, 26, 32, 3), K.paper, W2)}${TX(x + 13, y + 22, 'M', 18, 'middle', K.ink, 'b')}</g>`;
}
function tree(x0, spec, state, t, opt) {
  if (!state) return '';
  const { pos, main, side, tags, head } = layout(state), labels = spec.labels || {}, tap = spec.tap || {};
  const X = (p) => x0 + p.x, dirty = changesOf(state).length > 0;
  let g = '';
  const base = spec.base ? new Set(spec.base.hashes) : null, isNew = (h) => !!base && !base.has(h);
  const grew = side.some(isNew), sq = (i) => SQ(grew, i);
  if (main.length) g += LN(`M${x0 + 6} ${GY} H${X(pos[main[main.length - 1].hash]) + 18}`, K.main, W3);
  for (const h of side) {
    const p = pos[h], par = p.parent;
    if (!par) continue;
    const pl = isNew(h) ? 'pathLength="1"' : '';
    const ln = par.main ? LN(`M${X(par)} ${par.y} C${X(par) + 18} ${par.y - 30} ${X(p) - 22} ${p.y + 6} ${X(p) - 11} ${p.y}`, K.branch, W3, pl) : LN(`M${X(par) + 11} ${p.y} H${X(p) - 11}`, K.branch, W3, pl);
    g += isNew(h) ? `<g class="ev draw">${ln}</g>` : ln;
  }
  const headHash = G.headHash(state);
  for (const [h, p] of Object.entries(pos)) {
    const c = p.c, msg = c.message.split('\n')[0], lab = labels[msg] ? t(labels[msg]) : '';
    const fill = h === headHash ? K.mainf : K.paper, stroke = p.main ? K.main : K.branch;
    let inner = `<circle data-key="c:${h}" cx="${X(p)}" cy="${p.y}" r="11" style="fill:${fill};stroke:${stroke};stroke-width:${W2}"/>`;
    if (lab) inner += p.main ? HT(X(p), p.y + 34, lab, 24, 'middle') : HT(X(p), p.y - 20, lab, 24, 'middle');
    const dotG = tap.graph ? `<g class="tap" data-tap="${tap.graph}" data-commit="${h}" role="button" tabindex="0" aria-label="${esc(t('ui.dotAria').replace('{label}', msg))}">${inner}<circle cx="${X(p)}" cy="${p.y}" r="26" style="fill:transparent"/></g>` : inner;
    g += isNew(h) ? POP(X(p), p.y, dotG) : dotG;
    (tags[h] || []).forEach((name, i) => {
      const isHead = name === head, tx = X(p) + TAG.dx, ty = p.main ? p.y - 12 - (tags[h].length - 1 - i) * TAG.h : p.y + 6 - i * TAG.h;
      let tg = '';
      if (isHead) tg += `<g data-key="pin"><g transform="translate(${tx + 7} ${ty + 3}) scale(.5)">${pinShape(0, 0)}</g></g>`;
      tg += MT(tx + (isHead ? TAG.pin : 0), ty, name, 18, 'start', name === 'main' ? K.main : K.branch);
      if (isHead && dirty) tg += p.main ? sheetM(X(p) - 44, p.y - 60) : sheetM(X(p) - 44, p.y - 16);
      g += isHead ? `<g class="ev pin${sq(2)}" data-key="t:${esc(name)}">${tg}</g>` : isNew(h) ? `<g class="ev fade${sq(1)}" data-key="t:${esc(name)}">${tg}</g>` : `<g data-key="t:${esc(name)}">${tg}</g>`;
    });
  }
  if (!state.head.branch && headHash && pos[headHash]) g += `<g class="ev pin${sq(2)}" data-key="pin">${pinShape(X(pos[headHash]), pos[headHash].y - 14)}</g>`;
  if (spec.bar) g += bar(x0, 200, spec, state, t);
  return g;
}
function bar(x0, y, spec, state, t) {
  const tap = spec.tap || {}, name = state.head.branch || G.headHash(state), open = !!spec.barOpen;
  let g = '';
  let ly = y;
  if (open) {
    let x = x0 + 4;
    for (const b of Object.keys(state.branches).sort((a, c) => (a === 'main' ? -1 : c === 'main' ? 1 : a < c ? -1 : 1))) {
      const w = b.length * MONO + 26, cur = b === state.head.branch;
      const box = SK(rr(x, ly, w, BAR.h, 8), cur ? K.fill : K.paper, W2) + MT(x + 13, ly + 32, b, 18, 'start', b === 'main' ? K.main : K.branch);
      g += `<g class="ev fade tap${cur ? '' : ' pulse'}" data-tap="${esc(b)}" role="button" tabindex="0" aria-label="${esc(b)}">${box}</g>`;
      x += w + 8;
    }
    ly += BAR.h + BAR.gap;
  }
  const w = Math.max(150, name.length * MONO + 54);
  const icon = LN(`M${x0 + 18} ${ly + 14} V${ly + 38} M${x0 + 18} ${ly + 24} C${x0 + 18} ${ly + 18} ${x0 + 30} ${ly + 20} ${x0 + 30} ${ly + 14}`, K.ink, W2) +
    `<circle cx="${x0 + 18}" cy="${ly + 38}" r="3" style="fill:${K.paper};stroke:${K.ink};stroke-width:${W2}"/><circle cx="${x0 + 30}" cy="${ly + 12}" r="3" style="fill:${K.paper};stroke:${K.ink};stroke-width:${W2}"/>`;
  const body = SK(rr(x0 + 4, ly, w, BAR.h, 8), K.paper, W2) + icon + MT(x0 + 42, ly + 32, name, 18, 'start');
  g += tap.bar && !open ? `<g class="tap pulse" data-tap="${tap.bar}" role="button" tabindex="0" aria-label="${esc(t('scene.bar.aria'))}: ${esc(name)}">${SK(rr(x0, ly - 4, w + 8, BAR.h + 8, 10), 'transparent', W2, K.pin)}${body}</g>` : body;
  return g;
}

function folder(x, F, spec, state, t) {
  const files = Object.keys(state?.work || {}).filter((p) => !p.startsWith('.')).sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1);
  const fy = F - 96, icon = (ix, iy, s = 1) => SK(`M${ix} ${iy + 10 * s} h${24 * s} l${6 * s} ${-8 * s} h${30 * s} v${56 * s} h${-60 * s} Z`, K.fill, W2);
  let g = icon(x + 30, fy) + HT(x + 60, F - 6, t('scene.folder'), 24, 'middle', K.ink2);
  if (spec.open) {
    files.forEach((p, i) => {
      const ry = fy + 4 + i * 34;
      g += `<g class="ev fade">${SK(rr(x + 128, ry, 22, 28, 3), K.paper, W2)}${MT(x + 160, ry + 21, p, 18)}</g>`;
    });
    return g;
  }
  const tp = spec.tap?.folder;
  return tp ? `<g class="tap pulse" data-tap="${tp}" role="button" tabindex="0" aria-label="${esc(t('scene.folder.aria'))}">${g}<rect x="${x + 10}" y="${fy - 14}" width="104" height="${F - fy + 14}" style="fill:transparent"/></g>` : g;
}

function pair(x, spec, state, t, opt) {
  const st2 = opt.states?.[spec.state2] || null, labs = spec.pair || [];
  return [[x + 26, state, labs[0]], [x + 218, st2, labs[1]]].map(([lx, st, lab]) =>
    (lab ? HT(lx + 88, 22, t(lab), 24, 'middle', K.ink2) : '') + laptop(lx, 34, st ? siteOf(st.work) : { empty: true })).join('');
}

function termView(spec, t, opt) {
  const T = spec.term, text = t(T.text);
  return `<div class="strip term-win sk" role="group" aria-label="${esc(t('scene.err.aria'))}"><pre class="term-t">${esc(text)}</pre>` +
    (T.copy ? `<button type="button" class="btn sk term-copy" data-copy-text="${esc(text)}"${T.done ? ` data-copy-done="${esc(t(T.done))}"` : ''}>${esc(t(T.copy))}</button>` : '') + `</div>`;
}

export function vetkaStrip(spec, state, t, opt = {}) {
  if (spec.term) return termView(spec, t, opt);
  const parts = spec.show || [];
  const width = (k) => k === 'hero' ? 100 : k === 'tree' ? treeWidth(state) : k === 'book' ? (spec.bookLines ? (spec.bookWide ? BOOK_W.wide : BOOK_W.open) : BOOK_W.closed)
    : k === 'loose' ? LOOSE_W : k === 'folder' ? 300 : k === 'pair' ? SW : 0;
  const total = parts.reduce((s, k) => s + width(k), 0) + 8 * (parts.length - 1);
  if (total > SW) throw new Error(`полоса мира vetka шире ${SW}: ${parts.join('+')} = ${total}`);
  const oy = spec.tag && parts.includes('tree') ? 34 : 0;
  const H = Math.max(parts.includes('tree') ? treeHeight(spec) + oy : 160, parts.includes('pair') ? 176 : 160);
  const F = H - 8, tap = spec.tap || {};
  const xs = {}; parts.reduce((x, k) => { xs[k] = x; return x + width(k) + 8; }, parts.length === 1 ? Math.max(0, (SW - total) / 2) : 0);
  let g = parts.includes('pair') ? '' : LN(`M0 ${F} Q${SW / 2} ${F - 3} ${SW} ${F + 1}`, K.ink, W3);
  for (const k of parts) {
    const x = xs[k];
    if (k === 'hero' && spec.hero) g += `<g transform="translate(${x + 50} ${F}) scale(.6)">${heroSvg(spec.hero + (opt.focus ? ':boil' : ''))}</g>`;
    if (k === 'tree') g += oy ? `<g transform="translate(0 ${oy})">${tree(x, spec, state, t, opt)}</g>` : tree(x, spec, state, t, opt);
    if (k === 'folder') g += folder(x, F, spec, state, t);
    if (k === 'pair') g += pair(x, spec, state, t, opt);
    if (k === 'loose') g += loose(x, F, spec, state, t);
    if (k === 'book') {
      const w = width('book');
      g += spec.bookLines
        ? bookOpen(spec.bookWide ? x : x + 10, F, { w: spec.bookWide ? w : w - 10, lines: (spec.bookRules || [spec.bookRule]).map(t), write: spec.bookWrite ? (spec.bookWriteAt ?? 0) : -1, open: !!spec.bookWrite, primary: !!spec.bookPrimary })
        : bookClosed(x + 8, F, 0, { tap: tap.book, label: t('scene.book.aria'), primary: spec.bookPrimary });
    }
  }
  if (spec.tag && parts.includes('hero')) g += heroTag(xs.hero + 50, F - 120, t(spec.tag), { appear: true });
  return `<svg class="strip" viewBox="0 0 ${SW} ${H}" role="img" aria-label="${esc(opt.aria || '')}">${g}</svg>`;
}

Object.assign(PARTS, { vetka: vetkaStrip });
