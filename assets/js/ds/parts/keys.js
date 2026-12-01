import { K, W2, W3, SK, LN, HT, TX, MT, rr, esc, f1 } from '../svg.js';
import * as G from '../../engine/git-sim.js';
import { wrapHand } from '../book.js';

export const LOOSE_W = 112, SERVICE_W = 300, SPREAD_W = 280;

const keyIcon = (x, y, col) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="6" style="fill:none;stroke:${col};stroke-width:${W2}"/>` +
  LN(`M${f1(x + 6)} ${f1(y)} H${f1(x + 24)} M${f1(x + 18)} ${f1(y)} v6 M${f1(x + 23)} ${f1(y)} v5`, col, W2);

export function keyBadges(cs, gy, spec, state, t) {
  const km = spec.keyMark, secret = km && t(km.secret);
  if (!secret || !state) return '';
  let g = '';
  for (const c of cs) {
    if (c.branch || c.trace || c._x == null) continue;
    const tree = state.commits[c.hash]?.tree || {};
    if (!Object.values(tree).some((v) => v.includes(secret))) continue;
    const x = c._x - 46 > 4 ? c._x - 44 : c._x + 16, y = gy - 18, col = km.revoked ? K.mute : K.ink;
    g += `<g class="ev fade key-badge">${keyIcon(x, y, col)}` +
      (km.revoked ? LN(`M${f1(x - 8)} ${f1(y + 8)} L${f1(x + 28)} ${f1(y - 8)}`, K.bad, W2) + HT(x + 22, y - 16, t(km.note || 'scene.key.revoked'), 24, 'end', K.ink2) : '') + `</g>`;
  }
  return g;
}

export function loose(x, F, spec, state, t) {
  const L = spec.loose || {}, files = (L.files || (state ? G.status(state).ignored : [])).filter((p) => state?.work[p] !== undefined);
  const note = L.note ? wrapHand(t(L.note), LOOSE_W - 6) : [];
  let g = '';
  files.slice(0, 1).forEach((p) => {
    const sx = x + 39, sy = F - 50, top = sy - 10 - 24 * note.length;
    g += `<g class="ev fade">${SK(rr(sx, sy, 34, 42, 3), K.paper, W2)}${LN(`M${sx + 7} ${sy + 12} H${sx + 26} M${sx + 7} ${sy + 21} H${sx + 28} M${sx + 7} ${sy + 30} H${sx + 22}`, K.mute, W3)}` +
      MT(x + LOOSE_W / 2, top - 4, p, 18, 'middle') + note.map((l, i) => HT(x + LOOSE_W / 2, sy - 10 - 24 * (note.length - 1 - i), l, 24, 'middle', K.ink2)).join('') + `</g>`;
  });
  return g;
}

export function service(x, F, spec, t) {
  const S = spec.service || {}, rows = S.rows || [], h = 44 + rows.length * 34, y = F - 6 - h;
  let g = SK(rr(x + 4, y, SERVICE_W - 8, h, 10), K.paper, W2) + LN(`M${x + 4} ${y + 34} H${x + SERVICE_W - 4}`, K.ink, W3) +
    TX(x + 18, y + 24, t(S.title), 18, 'start', K.ink, 'b');
  rows.forEach((r, i) => {
    const ry = y + 34 + 26 + i * 34, key = t(r.key), kw = key.length * 10.8;
    g += MT(x + 18, ry, key, 18, 'start', r.revoked ? K.mute : K.ink) +
      (r.revoked ? `<g class="ev strike">${LN(`M${x + 14} ${ry - 6} H${f1(x + 22 + kw)}`, K.bad, W2)}</g>` : '') +
      HT(x + SERVICE_W - 18, ry + 2, t(r.note), 24, 'end', r.revoked ? K.ink2 : K.ink);
  });
  return g;
}

export function spread(x, F, spec, t) {
  const labels = spec.spread || [], n = labels.length || 1, bw = 84, gap = (SPREAD_W - 40 - n * bw) / Math.max(n - 1, 1);
  let g = '';
  labels.forEach((id, i) => {
    const bx = x + 40 + i * (bw + gap), by = F - 92;
    g += SK(rr(bx, by, bw, 56, 8), K.paper, W2) + LN(`M${bx} ${by + 14} H${bx + bw}`, K.ink, W3) + HT(bx + bw / 2, by + 82, t(id), 24, 'middle');
    const sx = x - 2, sy = F - 60, ex = bx + bw / 2, ey = by - 4;
    g += `<g class="ev grow-arrow">${LN(`M${sx} ${sy} Q${f1((sx + ex) / 2)} ${f1(by - 40)} ${f1(ex)} ${f1(ey)}`, K.ink2, W3, 'stroke-dasharray="4 5"')}` +
      LN(`M${f1(ex - 7)} ${f1(ey - 7)} L${f1(ex)} ${f1(ey)} L${f1(ex + 6)} ${f1(ey - 8)}`, K.ink2, W3) + `</g>`;
  });
  return g;
}

export function inputView(spec, t, opt = {}) {
  return `<div class="strip field sk" role="group" aria-label="${esc(opt.aria || (spec.inputLabel ? t(spec.inputLabel) : ''))}">` +
    (spec.inputLabel ? `<p class="field-h">${esc(t(spec.inputLabel))}</p>` : '') + `<p class="field-t">${esc(t(spec.input))}<span class="field-c" aria-hidden="true"></span></p></div>`;
}
