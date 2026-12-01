import { K, W2, W3, SK, LN, HT, TX, MT, H as HATCH, rr, esc, f1 } from '../svg.js';
import { heroSvg } from '../heroes.js';
import { handWidth, wrapHand } from '../book.js';
import * as G from '../../engine/git-sim.js';
import { PARTS } from '../scene.js';

const W = 420, LW = 160, X0 = 196, STEP = 66, GAP = 10, HAND = 24;
const monoW = (s) => String(s).length * 0.6 * 18;
const subj = (m) => String(m || '').split('\n')[0];

export function aheadBehind(s, branch = 'main') {
  const L = s?.branches?.[branch], R = s?.remoteRefs?.['origin/' + branch];
  if (!L || !R) return { up: 0, down: 0 };
  const a = G.ancestors(s, L), b = G.ancestors(s, R);
  return { up: [...a].filter((h) => !b.has(h)).length, down: [...b].filter((h) => !a.has(h)).length };
}

function rowSet(st, kind) {
  const reach = new Set();
  for (const h of Object.values(st.branches || {})) for (const x of G.ancestors(st, h)) reach.add(x);
  const pale = [];
  if (kind === 'gh') { for (const h of Object.keys(st.commits)) if (!reach.has(h)) pale.push(h); }
  else {
    const rem = new Set();
    for (const h of Object.values(st.remoteRefs || {})) for (const x of G.ancestors(st, h)) rem.add(x);
    const seen = new Set((st.reflog?.HEAD || []).flatMap((e) => [e.old, e.hash]));
    for (const h of Object.keys(st.commits)) if (!reach.has(h) && !rem.has(h) && seen.has(h)) pale.push(h);
  }
  return { reach, pale: new Set(pale) };
}
function gens(rows) {
  const all = {}; for (const r of rows) Object.assign(all, r.st.commits);
  const g = {};
  const gen = (h) => { if (h in g) return g[h]; const c = all[h]; g[h] = 0; g[h] = c && c.parents.length ? 1 + Math.max(...c.parents.map(gen)) : 0; return g[h]; };
  Object.keys(all).forEach(gen);
  return g;
}
const firstParentChain = (st, tip) => { const out = new Set(); let h = tip; while (h && st.commits[h]) { out.add(h); h = st.commits[h].parents[0]; } return out; };

function miniLaptop(x, y, files, { drowned = false, w = 148 } = {}) {
  const html = files?.['index.html'] || '';
  const title = (html.match(/<h1[^>]*>(.*?)<\/h1>/) || [])[1] || '';
  const btn = (html.match(/<button[^>]*>(.*?)<\/button>/) || [])[1] || '';
  const foot = ((html.match(/<footer>(.*?)<\/footer>/) || [])[1] || '').match(/\d{4}/)?.[0] || '';
  const tl = title ? wrapHand(title, w - 14) : [];
  const h = drowned ? 104 : 18 + 30 + (tl.length - 1) * 24 + (btn ? 42 : 0) + (foot ? 24 : 0) + 4;
  let g = SK(rr(x, y, w, h, 10), K.paper, W2) + LN(`M${x} ${y + 18} H${x + w}`, K.ink, W3) +
    [10, 20, 30].map((d) => `<circle cx="${x + d}" cy="${y + 9}" r="2.6" style="fill:none;stroke:${K.ink};stroke-width:${W3}"/>`).join('');
  const cx = x + w / 2;
  if (drowned) g += HATCH(`M${x + 4} ${y + 22} H${x + w - 4} V${y + h - 4} H${x + 4} Z`);
  else {
    let yy = y + 18 + 26;
    tl.forEach((l, i) => { g += HT(cx, yy + i * 24, l, HAND, 'middle'); });
    yy += (tl.length - 1) * 24 + 8;
    if (btn) { const bw = Math.min(w - 16, Math.max(90, handWidth(btn) + 26)); g += SK(rr(cx - bw / 2, yy, bw, 32, 8), K.site, W2) + HT(cx, yy + 23, btn, HAND, 'middle', K.siteInk); yy += 42; }
    if (foot) g += TX(cx, yy + 16, foot, 18, 'middle', K.ink2);
  }
  g += SK(`M${x - 10} ${y + h} H${x + w + 10} L${x + w + 20} ${y + h + 10} H${x - 20} Z`, K.fill, W2);
  if (drowned) g += SK(`M${x - 14} ${y + h + 22} C${x + 10} ${y + h + 12} ${x + w - 30} ${y + h + 14} ${x + w + 24} ${y + h + 22} C${x + w - 10} ${y + h + 32} ${x + 20} ${y + h + 32} ${x - 14} ${y + h + 22} Z`, K.fill, W2);
  return { g, h: h + (drowned ? 34 : 12) };
}

function lineRow(row, G0, top, spec, t, opt) {
  const { st, kind } = row, P = spec.places, step = P.step || STEP;
  const { reach, pale } = rowSet(st, kind);
  const tip = st.branches?.main || G.headHash(st);
  const chain = tip ? firstParentChain(st, tip) : new Set();
  const shown = [...reach, ...pale].filter((h) => st.commits[h]).sort((a, b) => G0[a] - G0[b]);
  const upper = shown.some((h) => !chain.has(h));
  const y = top + (upper ? 70 : 36), yU = y - 34;
  const pos = {};
  for (const h of shown) pos[h] = { x: X0 + G0[h] * step, y: chain.has(h) ? y : yU };
  const labels = spec.labels || {};
  const labOf = (h) => { const c = st.commits[h]; if (c.parents.length > 1 && P.mergeLabel) return t(P.mergeLabel); const k = labels[subj(c.message)]; return k ? t(k) : ''; };
  let lines = '', dots = '', words = '';
  const onMain = (h) => !!st.branches?.main && G.isAncestor(st, h, st.branches.main);
  const R = W - 14;
  for (const h of shown) {
    const c = st.commits[h], b = pos[h], isPale = pale.has(h);
    const col = isPale ? K.mute : onMain(h) ? K.main : K.branch;
    for (const p of c.parents) {
      const a = pos[p]; if (!a) continue;
      const d = a.y === b.y ? `M${a.x + 11} ${a.y} H${b.x - 11}` : `M${a.x + 9} ${a.y + (b.y < a.y ? -6 : 6)} C${a.x + 34} ${a.y} ${b.x - 34} ${b.y} ${b.x - 11} ${b.y}`;
      lines += LN(d, col, W3, isPale ? 'stroke-dasharray="4 6"' : '');
    }
  }
  if (shown.length) { const f = pos[shown[0]]; lines = LN(`M${f.x - 24} ${f.y} H${f.x - 11}`, K.main, W3) + lines; }
  let prevEnd = { 0: -1e9, 1: -1e9 }, maxLab = 0;
  const headTip = G.headHash(st);
  for (const h of shown) {
    const { x, y: py } = pos[h], isPale = pale.has(h), lab = labOf(h), lw = handWidth(lab);
    const fill = isPale ? 'none' : h === headTip || (kind === 'gh' && h === tip) ? K.mainf : K.paper;
    const stroke = isPale ? K.mute : onMain(h) ? K.main : K.branch;
    let dot = `<circle cx="${x}" cy="${py}" r="11" style="fill:${fill};stroke:${stroke};stroke-width:${W2}"${isPale ? ' stroke-dasharray="4 4"' : ''}/>`;
    let wd = '';
    if (py === y) {
      const cx = Math.max(LW + lw / 2, Math.min(R - lw / 2, x));
      const lvl = cx - lw / 2 < prevEnd[0] + 8 ? 1 : 0;
      prevEnd[lvl] = cx + lw / 2;
      const ly = y + 32 + lvl * 24;
      if (lab) wd += HT(cx, ly, lab, HAND, 'middle', isPale ? K.mute : K.ink);
      let bottom = ly + 6;
      if (P.hashes) { wd += MT(x, ly + 22, h, 18, 'middle', K.ink2); bottom = ly + 26; }
      maxLab = Math.max(maxLab, bottom - top);
    } else {
      const cx = Math.max(LW + lw / 2, Math.min(R - lw / 2, x));
      if (lab) wd += HT(cx, py - 18, lab, HAND, 'middle', isPale ? K.mute : K.ink);
      for (const [n, bt] of Object.entries(st.branches || {})) if (n !== 'main' && bt === h) wd += MT(x + 16, py + 6, n, 18, 'start', K.branch);
    }
    if (P.tapDots && !isPale) dot = `<g class="tap" data-tap="commit" data-commit="${h}" data-state="${esc(row.name)}" role="button" tabindex="0" aria-label="${esc(subj(st.commits[h].message))}">${dot}<circle cx="${x}" cy="${py}" r="26" style="fill:transparent"/></g>`;
    const cls = row.fresh?.has(h) ? row.freshCls : isPale && row.newPale?.has(h) ? 'ev fade' : '';
    const grp = dot + wd;
    if (cls) dots += `<g class="${cls}"${row.dy?.(h) ? ` style="--dy:${f1(row.dy(h))}px"` : ''}>${grp}</g>`;
    else dots += grp;
  }
  if (P.mainName && tip && pos[tip]) words += MT(pos[tip].x, pos[tip].y - 18, 'main', 18, 'middle', K.main);
  return { g: lines + dots + words, y, h: Math.max(maxLab + 4, upper ? 84 : 52), pos };
}

export function placesView(spec, state, t, opt = {}) {
  const P = spec.places || {}, S = opt.states || {};
  const aria = esc(opt.aria || '');
  if (P.hero) {
    const m = miniLaptop(232, 24, state?.work, { drowned: !!P.drowned });
    const H = Math.max(190, 24 + m.h + 8), F = H - 8;
    const g = LN(`M0 ${F} Q${W / 2} ${F - 3} ${W} ${F + 1}`, K.ink, W3) + `<g transform="translate(110 ${F}) scale(.6)">${heroSvg(P.hero + (opt.focus ? ':boil' : ''))}</g>` + m.g;
    return `<svg class="strip places" viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">${g}</svg>`;
  }
  const rows = [];
  const gh = P.gh !== false && S[spec.state + '@gh'];
  if (gh) rows.push({ kind: 'gh', st: gh, name: spec.state + '@gh' });
  if (state) rows.push({ kind: 'laptop', st: state, name: spec.state });
  const ag = P.agent && S[P.agent];
  if (ag) rows.push({ kind: 'agent', st: ag, name: P.agent });
  const G0 = gens(rows);
  const freshOf = (st, base) => (base ? new Set(Object.keys(st.commits).filter((h) => !base.commits[h])) : null);
  for (const r of rows) {
    if (r.kind === 'gh') { const b = P.ghFrom && S[P.ghFrom + '@gh']; r.fresh = freshOf(r.st, b); r.freshCls = 'ev rise';
      if (b) { const was = rowSet(b, 'gh').reach; r.newPale = new Set(Object.keys(r.st.commits).filter((h) => was.has(h))); } }
    if (r.kind === 'laptop') { r.fresh = freshOf(r.st, P.lapFrom && S[P.lapFrom]); r.freshCls = 'ev fade'; }
    if (r.kind === 'agent') { r.fresh = freshOf(r.st, P.agFrom && S[P.agFrom]); r.freshCls = 'ev fade'; }
  }
  let y = 4, g = '';
  const out = {};
  if (gh) {
    const r = rows[0], L = lineRow(r, G0, y + 6, spec, t, opt);
    const h = L.h + 12;
    out.gh = { r, L, top: y, h };
    y += h + GAP;
  }
  let lap = null;
  if (state) {
    const r = rows.find((x) => x.kind === 'laptop');
    const m = miniLaptop(8, y + 4, state.work, { drowned: !!P.drowned });
    const L = P.noLine ? { g: '', h: 0, y: y + 40, pos: {} } : lineRow(r, G0, y, spec, t, opt);
    const ab = aheadBehind(state), files = G.status(state).sc.changes;
    const readme = P.readme && files.find((e) => e.path === 'README.md');
    const counter = P.counter && (ab.up || ab.down);
    const top2 = Math.max(y + 4 + m.h, y + L.h) + 4;
    let extra = '';
    if (counter || readme) {
      if (counter) {
        const cx = 14, cy = top2;
        let c = SK(rr(cx, cy, ab.down ? 104 : 60, 40, 10), K.paper, W2);
        const arrow = (ax, up) => LN(up ? `M${ax} ${cy + 32} V${cy + 9} M${ax - 7} ${cy + 16} L${ax} ${cy + 8} L${ax + 7} ${cy + 16}` : `M${ax} ${cy + 8} V${cy + 31} M${ax - 7} ${cy + 24} L${ax} ${cy + 32} L${ax + 7} ${cy + 24}`, K.ink, W2);
        c += arrow(cx + 18, true) + TX(cx + 30, cy + 27, String(ab.up), 18, 'start', K.ink, 'b');
        if (ab.down) c += arrow(cx + 62, false) + TX(cx + 74, cy + 27, String(ab.down), 18, 'start', K.ink, 'b');
        const tapId = typeof P.counter === 'string' ? P.counter : null;
        extra += tapId ? `<g class="tap${spec.marks?.[tapId] ? ' used' : ' pulse'}" data-tap="${tapId}" role="button" tabindex="0" aria-label="${esc(t(P.counterAria || 'scene.counter.aria'))}">${c}<rect x="${cx - 4}" y="${cy - 8}" width="${(ab.down ? 104 : 60) + 8}" height="56" style="fill:transparent"/></g>` : c;
      }
      if (readme) {
        const sx = counter ? 96 : 14, sy = top2 - 2;
        extra += `<g aria-hidden="true">${SK(rr(sx, sy, 32, 40, 3), K.paper, W2)}${LN(`M${sx + 7} ${sy + 12} H${sx + 25} M${sx + 7} ${sy + 21} H${sx + 26} M${sx + 7} ${sy + 30} H${sx + 20}`, K.mute, W3)}` +
          `${SK(rr(sx + 22, sy - 8, 24, 24, 5), K.paper, W2)}${TX(sx + 34, sy + 10, 'M', 18, 'middle', K.ink, 'b')}</g>`;
        const [fname, ...what] = typeof P.readme === 'string' ? t(P.readme).split(' - ') : ['README.md'];
        extra += MT(sx + 54, sy + 14, fname, 18, 'start', K.ink) + (what.length ? TX(sx + 54, sy + 37, what.join(' - '), 18, 'start', K.ink2) : '');
      }
    }
    const h = (counter || readme ? top2 + 44 : Math.max(y + 4 + m.h, y + L.h)) - y;
    lap = { r, L, m, top: y, h, extra };
    y += h + GAP;
  }
  let agr = null;
  if (ag) {
    const r = rows.find((x) => x.kind === 'agent'), L = lineRow(r, G0, y, spec, t, opt);
    const h = Math.max(L.h, 110);
    agr = { r, L, top: y, h };
    y += h + GAP;
  }
  if (out.gh) {
    const ghY = out.gh.L.y;
    out.gh.r.dy = (h) => (agr && agr.L.pos[h] ? agr.L.pos[h].y - ghY : lap && lap.L.pos[h] ? lap.L.pos[h].y - ghY : 40);
    out.gh.L = lineRow(out.gh.r, G0, out.gh.top + 6, spec, t, opt);
    g += SK(rr(4, out.gh.top, W - 8, out.gh.h, 14), K.paper, W2) + HT(LW / 2, out.gh.L.y + 8, t(P.ghLabel || 'scene.github'), HAND, 'middle', K.ink2) + out.gh.L.g;
  }
  if (lap) {
    if (P.bounce && out.gh) { const tip = lap.r.st.branches.main; lap.r.fresh = new Set([tip]); lap.r.freshCls = 'ev bounce'; lap.r.dy = () => -Math.round((lap.L.y - out.gh.L.y) * 0.45); lap.L = lineRow(lap.r, G0, lap.top, spec, t, opt); }
    g += lap.m.g + (P.bounce && out.gh ? `<g class="ev refuse">${lap.L.g}</g>` : lap.L.g) + lap.extra;
  }
  if (agr) {
    g += HT(LW / 2, agr.top + 26, t(P.agentLabel || 'scene.agentCopy'), HAND, 'middle', K.ink2) +
      `<g transform="translate(${LW / 2} ${agr.top + agr.h - 4}) scale(.42)">${heroSvg(P.agentPose || 'agent:typing')}</g>` + agr.L.g;
  }
  return `<svg class="strip places" viewBox="0 0 ${W} ${y}" role="img" aria-label="${aria}">${g}</svg>`;
}

export function termView(spec, state, t, opt = {}) {
  const v = opt.states?.[spec.state + '@gh'];
  const r = v && state ? G.push(state, { url: 'origin', commits: v.commits, branches: v.branches }, { branch: 'main' }) : null;
  const lines = r && !r.ok ? r.output.split('\n').map((l) => l.replace(/ to '[^']*'$/, '')) : [];
  const head = lines.filter((l) => !l.startsWith('hint:')), hint = lines.filter((l) => l.startsWith('hint:'));
  const T = spec.term || {};
  return `<div class="strip term sk" role="group" aria-label="${esc(opt.aria || t(T.note || 'scene.term.aria'))}"><pre class="term-out">${esc(head.join('\n'))}</pre>` +
    (T.note ? `<p class="term-note">${esc(t(T.note))}</p>` : '') +
    (hint.length && T.more ? `<details class="term-more"><summary>${esc(t(T.more))}</summary><pre class="term-out">${esc(hint.join('\n'))}</pre></details>` : '') + `</div>`;
}

Object.assign(PARTS, { places: placesView, term: termView });
