import { K, W2, W3, f1, SK, LN, MT, rr } from './svg.js';

const SH = { w: 22, h: 28 };
export const NAME_DX = 26;
function sheet(x, y, r = 0) {
  return `<g transform="rotate(${r} ${f1(x + SH.w / 2)} ${f1(y + SH.h / 2)})">${SK(rr(x, y, SH.w, SH.h, 2), K.paper, W2)}` +
    LN(`M${x + 5} ${y + 8} H${x + 16} M${x + 5} ${y + 14} H${x + 17} M${x + 5} ${y + 20} H${x + 13}`, K.mute, W3) + `</g>`;
}
const pos = (x, y, i) => [x + i * 12, y - i * 4, i % 2 ? 5 : -5];

export function sheetsPending(x, y, n = 2) {
  let g = '';
  for (let i = 0; i < n; i++) { const [sx, sy, r] = pos(x, y, i); g += sheet(sx, sy, r); }
  return g;
}

function deskSheet(sx, sy, r) {
  return `<g transform="rotate(${r} ${sx + 20} ${sy + 24})">${SK(rr(sx, sy, 40, 48, 3), K.paper, W2)}${LN(`M${sx + 8} ${sy + 14} H${sx + 30} M${sx + 8} ${sy + 24} H${sx + 33} M${sx + 8} ${sy + 34} H${sx + 26}`, K.mute, W3)}</g>`;
}
export function sheetsInto(from, to, n = 2, opt = {}) {
  const d0 = opt.delay ?? 450;
  let g = '';
  for (let i = 0; i < n; i++) {
    let sx, sy, r, w, h;
    if (opt.desk) { sx = from[0] + 6 + i * 16; sy = from[1] - 46 - i * 6; r = i % 2 ? 5 : -4; w = 40; h = 48; }
    else { [sx, sy, r] = pos(from[0], from[1], i); w = SH.w; h = SH.h; }
    const dx = to[0] - (sx + w / 2), dy = to[1] - (sy + h / 2);
    const body = opt.desk ? deskSheet(sx, sy, r) : sheet(sx, sy, r);
    g += `<g class="ev sh-fly" style="--dx:${f1(dx)}px;--dy:${f1(dy)}px;animation-delay:${d0 + i * 60}ms">${body}</g>`;
  }
  return g;
}

export function sheetsFade(x, y, n = 2) {
  return `<g class="ev sh-fade">${sheetsPending(x, y, n)}</g>`;
}

export function branchGrow(baseX, baseY, bx, by, name = '', opt = {}) {
  const main = opt.kind === 'main' || by === baseY;
  const col = main ? K.main : K.branch;
  const s0 = [baseX + 9.8, baseY - 4.9];
  const d = main ? `M${baseX + 11} ${baseY} H${bx - 11}` : `M${f1(s0[0])} ${f1(s0[1])} C${baseX + 24} ${baseY - 12} ${bx - 26} ${by} ${bx - 11} ${by}`;
  let g = `<g class="ev bg-line draw${main ? ' flat' : ''}">${LN(d, col, W3, 'pathLength="1"')}</g>`;
  const n = opt.sheets && opt.from ? opt.sheets : 0, sd = opt.sheetsDelay ?? 450, arrive = sd + (n - 1) * 60 + 440;
  g += `<g class="ev bg-dot${n ? '' : ' no-gulp'}"${n ? ` style="animation-delay:300ms,${arrive}ms"` : ''}><circle cx="${f1(bx)}" cy="${f1(by)}" r="11" style="fill:${opt.fill || K.paper};stroke:${col};stroke-width:${W2}"/></g>`;
  if (name) g += `<g class="ev bg-name seq" style="--i:1">${MT(bx + NAME_DX, by + 6, name, 18, 'start', col)}</g>`;
  if (opt.label) g += `<g class="ev bg-name seq" style="--i:3">${opt.label}</g>`;
  if (n) g += sheetsInto(opt.from, [bx, by], n, { delay: sd, desk: opt.desk });
  return g;
}

export function stampHit(x, y) {
  const b = y - 13;
  return `<g class="ev stamp">` +
    SK(`M${x - 13} ${b - 10} H${x + 13} V${b} H${x - 13} Z`, K.ink, W2) +
    SK(`M${x - 4} ${b - 10} V${b - 20} H${x + 4} V${b - 10} Z`, K.paper, W2) +
    `<ellipse cx="${x}" cy="${b - 27}" rx="9" ry="8" style="fill:${K.paper};stroke:${K.ink};stroke-width:${W2}"/>` +
    `</g>`;
}
