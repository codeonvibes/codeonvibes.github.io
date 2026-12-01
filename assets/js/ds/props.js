import { K, W2, W3, SK, LN, MT, HT, rr, esc } from './svg.js';

export const NOTE_W = 110, PROP_W = 70;

export function noteSheet(x, F, spec, t) {
  const file = spec.noteFile || 'CLAUDE.md', open = !!spec.open, w = open ? 96 : 76, h = open ? 104 : 86;
  const sx = x + (NOTE_W - w) / 2, sy = F - 8 - h;
  let g = MT(x + NOTE_W / 2, sy - 10, file, 18, 'middle');
  g += SK(rr(sx, sy, w, h, 4), K.paper, W2);
  const lines = open ? [18, 30, 42, 54, 66, 78, 90] : [18, 32, 46, 60];
  lines.forEach((dy, i) => { g += LN(`M${sx + 10} ${sy + dy} H${sx + w - (i % 3 === 1 ? 22 : 12)}`, K.mute, W3); });
  if (open) g = `<g class="ev paper-open">${g}${SK(rr(sx + 5, sy + 36, w - 10, 26, 5), K.pinf, W3)}${LN(`M${sx + 10} ${sy + 42} H${sx + w - 14} M${sx + 10} ${sy + 54} H${sx + w - 24}`, K.ink, W3)}</g>`;
  const tap = spec.tap?.note;
  if (tap) g = `<g class="tap${open ? ' used' : ' pulse'}" data-tap="${tap}" role="button" tabindex="0" aria-label="${esc(file)}">${g}<rect x="${x}" y="${sy - 30}" width="${NOTE_W}" height="${h + 34}" style="fill:transparent"/></g>`;
  return g;
}

export function propSvg(x, F, kind) {
  const cx = x + PROP_W / 2;
  if (kind === 'calendar') {
    const y = F - 98;
    return `<g class="ev fade">${SK(rr(cx - 26, y, 52, 56, 5), K.paper, W2)}${LN(`M${cx - 26} ${y + 16} H${cx + 26}`, K.ink, W3)}` +
      `${LN(`M${cx - 14} ${y - 4} V${y + 6} M${cx + 14} ${y - 4} V${y + 6}`, K.ink, W2)}${HT(cx, y + 46, '45', 24, 'middle')}</g>`;
  }
  if (kind === 'laptop2') {
    const y = F - 70;
    return `<g class="ev fade">${SK(rr(cx - 28, y, 56, 40, 5), K.paper, W2)}${SK(`M${cx - 34} ${y + 40} H${cx + 34} L${cx + 38} ${y + 48} H${cx - 38} Z`, K.fill, W2)}</g>`;
  }
  if (kind === 'tag') {
    const y = F - 92;
    return `<g class="ev fade">${SK(`M${cx - 28} ${y} H${cx + 6} L${cx + 1} ${y + 7} L${cx + 7} ${y + 14} L${cx + 2} ${y + 22} H${cx - 28} Z`, K.paper, W2, K.branch)}` +
      `<g transform="rotate(18 ${cx + 20} ${y + 30})">${SK(`M${cx + 10} ${y + 18} L${cx + 15} ${y + 25} L${cx + 9} ${y + 32} L${cx + 14} ${y + 40} H${cx + 30} V${y + 18} Z`, K.paper, W2, K.branch)}</g></g>`;
  }
  return '';
}
