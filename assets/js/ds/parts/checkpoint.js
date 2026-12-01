import { K, W2, W3, f1, P, SK, LN, HT, TX, MT, rr, esc } from '../svg.js';

export function ccView(spec, state, t, opt = {}) {
  const c = spec.cc, cp = state?.cp || { msgs: [], gone: [] };
  const li = (m, cls) => `<li class="plan-line${cls}"><span class="plan-n">&gt;</span><span class="plan-t">${esc(m.text)}</span></li>`;
  const list = (spec.ccEmpty ?? c.empty) ? `<li class="plan-line cc-none" aria-hidden="true"><span class="plan-n"></span><span class="plan-t"></span></li>`
    : cp.msgs.map((m) => li(m, m.id === c.pick ? ' cc-pick' : '')).join('') + (cp.gone || []).map((m) => li(m, ' struck cc-gone')).join('');
  const btn = c.btn && !spec.ccDone ? `<button type="button" class="btn sk primary cc-btn" data-act="${esc(c.btn.act)}">${esc(t(c.btn.label))}</button>` : '';
  const note = c.note ? `<p class="note">${esc(t(c.note))}</p>` : '';
  return `<div class="strip plan cc sk" role="group" aria-label="${esc(opt.aria || 'Claude Code /rewind')}"><p class="plan-h mono">Claude Code · /rewind</p><ol class="plan-l">${list}</ol>${btn}${note}</div>`;
}

export function authorIcon(x, y, who) {
  const top = y - 20;
  if (who === 'agent') return P(`M${x + 3} ${top + 19} L${x + 6} ${top + 11} L${x + 17} ${top} L${x + 22} ${top + 5} L${x + 11} ${top + 16} Z M${x + 6} ${top + 11} L${x + 11} ${top + 16}`, K.paper, K.agent, W2);
  if (who === 'cmd') return SK(rr(x, top, 24, 20, 4), K.paper, W2) + P(`M${x + 5} ${top + 7} l5 3 l-5 3 M${x + 12} ${top + 15} h6`, 'none', K.ink, W3);
  return P(`M${x + 4} ${top + 20} C${x + 1} ${top + 14} ${x + 2} ${top + 10} ${x + 5} ${top + 10} V${top + 3} a2 2 0 0 1 4 0 V${top + 9} V${top + 1} a2 2 0 0 1 4 0 V${top + 9} V${top + 3} a2 2 0 0 1 4 0 V${top + 12} C${x + 18} ${top + 16} ${x + 16} ${top + 20} ${x + 14} ${top + 20} Z`, K.paper, K.ink, W2);
}
export function authorMark(x, y, who, text, anchor = 'start') {
  const tw = String(text).length * 11.5;
  const ix = anchor === 'end' ? x - tw - 28 : anchor === 'middle' ? x - (tw + 28) / 2 : x;
  return `<g class="by">${authorIcon(ix, y, who)}${HT(ix + 28, y, text, 24, 'start', K.ink2)}</g>`;
}

export function discardBtn(x, ry, { tap, off, label, used } = {}) {
  const icon = (col) => P(`M${x + 14} ${ry + 16} a7 7 0 1 0 -3 6 M${x + 14} ${ry + 16} l-1 -7 M${x + 14} ${ry + 16} l-7 1`, 'none', col, W2);
  if (off) return `<g class="tap" data-tap="${esc(off.tap)}" role="button" tabindex="0" aria-label="${esc(label)}">${SK(rr(x - 2, ry - 2, 30, 28, 6), K.fill, W3, K.mute)}${icon(K.mute)}` +
    `${HT(x - 8, ry + 20, off.text, 24, 'end', K.ink2)}<rect x="${x - 14}" y="${ry - 14}" width="54" height="54" style="fill:transparent"/></g>`;
  return `<g class="tap${used ? ' used' : ' pulse'}" data-tap="${esc(tap)}" role="button" tabindex="0" aria-label="${esc(label)}">${SK(rr(x - 2, ry - 2, 30, 28, 6), used ? K.paper : K.pinf, W2)}${icon(K.ink)}` +
    `<rect x="${x - 14}" y="${ry - 14}" width="54" height="54" style="fill:transparent"/></g>`;
}

export const PHOTOS_W = 150;
export function photos(x, F, spec, state, t) {
  const dir = spec.photosDir || 'img', files = Object.keys(state?.work || {}).filter((p) => p.startsWith(dir + '/')).sort();
  const y = F - 96, w = PHOTOS_W - 12;
  const [name, ...rest] = (spec.photosGone && !files.length ? t(spec.photosGone) : dir + '/').split(' - ');
  let g = MT(x + 6, y - 8, name, 18);
  if (!files.length) {
    g += `<rect x="${x + 6}" y="${y}" width="${w}" height="84" rx="6" style="fill:none;stroke:${K.mute};stroke-width:${W2}" stroke-dasharray="6 6"/>`;
    if (rest.length) g += TX(x + 6 + w / 2, y + 48, rest.join(' - '), 18, 'middle', K.ink2);
    return g;
  }
  let body = SK(`M${x + 6} ${y + 6} h40 l6 -6 h${w - 46} v84 h-${w} Z`, K.fill, W2);
  files.slice(0, 6).forEach((_, i) => {
    const px = x + 14 + (i % 3) * 42, py = y + 12 + Math.floor(i / 3) * 36;
    body += SK(rr(px, py, 36, 30, 3), K.paper, W3) + P(`M${px + 4} ${py + 25} l9 -10 l7 7 l5 -5 l7 8`, 'none', K.ink2, W3) + `<circle cx="${px + 27}" cy="${py + 8}" r="3" style="fill:none;stroke:${K.ink2};stroke-width:${W3}"/>`;
  });
  return g + (spec.photosBack ? `<g class="ev css-back">${body}</g>` : body);
}

export const NOTE_W = 196;
export function noteSheet(x, F, spec, state, t, wrap) {
  const n = spec.note, body = state?.work?.[n.file] ?? '';
  const lines = body.split('\n').filter((l) => l && !(n.heads === false && l.startsWith('# '))).flatMap((l) => wrap(l, NOTE_W - 30, 18)).slice(0, 5);
  const h = 36 + lines.length * 21, y = F - 6 - h, sx = x + 4;
  let g = SK(rr(sx, y, NOTE_W - 8, h, 4), K.paper, W2) + MT(sx + 12, y + 22, n.file, 18, 'start', K.ink2);
  lines.forEach((l, i) => { g += TX(sx + 12, y + 44 + i * 21, l, 18, 'start', K.ink); });
  if (spec.noteBy && state?.cp?.by?.[n.file]) g += authorMark(sx + NOTE_W - 16, y - 8, state.cp.by[n.file], t(spec.noteBy[state.cp.by[n.file]] || ''), 'end');
  return g;
}
export { f1, LN };

import { CP, WIDTH } from '../scene.js';
Object.assign(CP, { ccView, authorMark, discardBtn, photos, noteText: noteSheet, NOTE_W });
WIDTH.photos = PHOTOS_W;
