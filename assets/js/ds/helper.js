import { K, W1, W2, W3, P, PN, H, CI, FI, rr, SK } from './svg.js';
import { arm, brows, mouth } from './heroes.js';

const SL = [-34, -40], SR = [34, -40];
const REST = [[SL, [-46, -22], [-24, -12]], [SR, [46, -22], [24, -12]]];
export const HELPER_POSES = {
  rest: { l: [-3, -2] },
  look: { l: [3, 1], b: 'raise' },
  blink: { e: 'shut', l: [-3, -2] },
  mug: { a: [0, [SR, [48, -20], [30, -26]]], p: 'mug', l: [-2, -1] },
  sip: { a: [0, [SR, [42, -46], [16, -58]]], p: 'sip', e: 'calm', h: -7, m: 'none' },
  book: { a: [[SL, [-44, -22], [-24, -28]], [SR, [44, -22], [24, -28]]], p: 'book', l: [0, 4], b: 'soft' },
  page: { a: [[SL, [-44, -22], [-24, -28]], [SR, [44, -20], [16, -36]]], p: 'page', l: [2, 4], b: 'soft' },
  stretch: { a: [[SL, [-50, -78], [-34, -110]], [SR, [50, -78], [34, -110]]], e: 'shut', m: 'yawn', h: -5 },
  yawn: { a: [0, [SR, [44, -50], [14, -64]]], e: 'shut', m: 'yawn', h: -4 },
  scratch: { a: [0, [SR, [54, -76], [24, -108]]], b: 'raise', m: 'side', l: [-4, -3], p: 'q' },
  scratch2: { a: [0, [SR, [56, -80], [30, -112]]], b: 'raise', m: 'side', l: [-4, -3], h: 3, p: 'q' },
  specsUp: { a: [0, [SR, [44, -56], [20, -84]]], m: 'flat' },
  wipe: { a: [[SL, [-42, -22], [-12, -34]], [SR, [42, -22], [12, -30]]], g: 0, e: 'calm', p: 'specs', m: 'flat', l: [0, 3] },
  wipe2: { a: [[SL, [-42, -20], [-16, -30]], [SR, [42, -24], [8, -36]]], g: 0, e: 'calm', p: 'specs', m: 'tiny', l: [0, 3] },
  type: { a: [[SL, [-44, -26], [-18, -38]], [SR, [44, -24], [16, -40]]], p: 'laptop', l: [0, 4], b: 'focus', m: 'flat' },
  type2: { a: [[SL, [-44, -22], [-18, -34]], [SR, [44, -28], [16, -44]]], p: 'laptop', l: [1, 4], b: 'focus', m: 'flat' },
  wave: { a: [0, [SR, [62, -60], [64, -96]]], m: 'wide', b: 'up', h: -4 },
  wave2: { a: [0, [SR, [58, -64], [48, -100]]], m: 'wide', b: 'up', h: -2 },
  happy: { a: [[SL, [-58, -66], [-56, -100]], [SR, [58, -66], [56, -100]]], e: 'happy', m: 'grin', b: 'up', h: -4 },
  shrug: { a: [[SL, [-58, -34], [-64, -54]], [SR, [58, -34], [64, -54]]], m: 'wavy', b: 'worried', h: 7 },
  point: { a: [[SL, [-58, -62], [-80, -92]], 0], l: [-5, -4], b: 'up', m: 'smile', h: -6 },
  read: { a: [0, [SR, [36, -54], [12, -62]]], l: [-5, -4], b: 'raise', m: 'side', h: -3 },
  doze: { e: 'calm', m: 'o', h: 13, p: 'zzz' },
  wake: { m: 'o', b: 'up', h: -3, l: [0, -2] },
  clap: { a: [[SL, [-46, -30], [-6, -50]], [SR, [46, -30], [6, -50]]], e: 'happy', m: 'grin', b: 'up' },
  clap2: { a: [[SL, [-50, -34], [-26, -56]], [SR, [50, -34], [26, -56]]], e: 'happy', m: 'grin', b: 'up', h: -3 },
  nod: { e: 'happy', m: 'smile', h: 9 },
};

function eyes(type, l) {
  const x1 = -11 + l[0], x2 = 12 + l[0], y = -84 + l[1];
  switch (type) {
    case 'shut': return P(`M${x1 - 5} ${y} H${x1 + 5} M${x2 - 5} ${y - 1} H${x2 + 5}`, 'none', K.ink, W2);
    case 'calm': return P(`M${x1 - 5} ${y - 1} Q${x1} ${y + 3} ${x1 + 5} ${y - 1} M${x2 - 5} ${y - 2} Q${x2} ${y + 2} ${x2 + 5} ${y - 2}`, 'none', K.ink, W2);
    case 'happy': return P(`M${x1 - 5} ${y + 1} Q${x1} ${y - 5} ${x1 + 5} ${y + 1} M${x2 - 5} ${y} Q${x2} ${y - 6} ${x2 + 5} ${y}`, 'none', K.ink, W2);
    case 'wide': return CI(x1, y, 5, K.paper, W2) + CI(x2, y - 1, 5.5, K.paper, W2) + `<circle cx="${x1}" cy="${y}" r="1.8" style="fill:${K.ink}"/><circle cx="${x2}" cy="${y - 1}" r="2" style="fill:${K.ink}"/>`;
    default: return `<ellipse cx="${x1}" cy="${y}" rx="2.8" ry="3.6" style="fill:${K.ink}"/><ellipse cx="${x2}" cy="${y - 1}" rx="3" ry="3.9" style="fill:${K.ink}"/>`;
  }
}
const specs = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${CI(-11, 0, 9, 'none', W2)}${CI(12, -1, 9.5, 'none', W2)}${P('M-2 -2 Q.5 -5 2.5 -2 M-20 -1 L-27 -4 M21.5 -2 L28 -5', 'none', K.ink, W2)}</g>`;
const mug = (x, y) => SK(`M${x - 9} ${y - 11} H${x + 9} L${x + 8} ${y + 8} Q${x} ${y + 11} ${x - 8} ${y + 8} Z`, K.paper, W2) + P(`M${x + 9} ${y - 6} q8 0 8 6 q0 6 -8 6`, 'none', K.ink, W2);
const steam = (x, y) => P(`M${x - 3} ${y} q-4 -6 0 -11 M${x + 4} ${y - 2} q-4 -6 0 -11`, 'none', K.mute, W3);
const zz = (x, y, s) => P(`M${x} ${y} h${s} l-${s} ${s} h${s}`, 'none', K.ink, W2);
const PROPS = {
  mug: () => mug(30, -36) + steam(30, -50),
  sip: () => mug(12, -66),
  book: () => SK('M-30 -44 Q-15 -50 0 -44 Q15 -50 30 -44 V-20 Q15 -26 0 -20 Q-15 -26 -30 -20 Z', K.paper, W2) + P('M0 -44 V-20 M-24 -38 H-6 M-24 -32 H-8 M6 -38 H24 M6 -32 H22', 'none', K.ink, W3),
  page: () => SK('M-30 -44 Q-15 -50 0 -44 Q15 -50 30 -44 V-20 Q15 -26 0 -20 Q-15 -26 -30 -20 Z', K.paper, W2) + SK('M0 -44 Q10 -58 22 -54 L20 -32 Q10 -34 0 -20 Z', K.paper, W2) + P('M0 -44 V-20 M-24 -38 H-6 M-24 -32 H-8', 'none', K.ink, W3),
  laptop: () => SK(rr(-32, -44, 64, 40, 5), K.fill, W2) + H(rr(-32, -44, 64, 40, 5)) + SK('M-38 -4 H38 L34 2 H-34 Z', K.paper, W2),
  specs: () => specs(0, -32, .7),
  zzz: () => zz(34, -112, 8) + zz(46, -128, 11) + zz(60, -148, 14),
  q: () => `<g transform="translate(46 -122) scale(.8)">${P('M-8 -14 C-8 -26 10 -27 10 -15 C10 -7 1 -6 1 2', 'none', K.ink, W1)}<circle cx="1" cy="11" r="3" style="fill:${K.ink}"/></g>`,
};

export function helperPose(name = 'rest') {
  const p = { ...HELPER_POSES.rest, ...HELPER_POSES[name] }, l = p.l || [0, 0];
  const [aL, aR] = p.a || [0, 0];
  const body = PN('M-48 2 C-50 -26 -44 -40 -30 -44 Q0 -52 30 -44 C44 -40 50 -26 48 2 Z', K.fill) + H('M22 -46 C40 -40 46 -26 48 2 L30 2 C34 -18 32 -34 22 -46 Z') +
    P('M-15 -52 Q0 -44 15 -52', 'none', K.ink, W2);
  const head = PN('M-1 -116 C18 -117 29 -102 28 -85 C27 -66 15 -57 0 -57 C-16 -57 -28 -67 -28 -86 C-28 -104 -17 -116 -1 -116 Z', K.paper) +
    FI('M-27 -95 C-30 -114 -12 -120 2 -118 C18 -119 30 -108 28 -97 Q22 -106 8 -108 Q-4 -103 -14 -108 Q-22 -104 -27 -95 Z') +
    CI(3, -122, 9, K.ink, W2) + P('M-4 -116 Q3 -112 10 -116', 'none', K.paper, W3);
  const face = eyes(p.e, l) + (p.g === 0 ? '' : specs(l[0] * .3, -84 + l[1] * .3)) + brows(p.b || '', -11 + l[0], 12 + l[0], -99 + l[1] * .5) +
    (p.m === 'none' ? '' : p.m === 'yawn' ? `<ellipse cx="1" cy="-67" rx="5" ry="7" style="fill:${K.ink}"/>` : mouth(p.m || 'tiny', 1 + l[0] * .4, -69));
  const back = aL === 0 ? arm(REST[0]) : '', backR = aR === 0 ? arm(REST[1]) : '';
  const front = (aL ? arm(aL) : '') + (aR ? arm(aR) : '');
  const prop = p.p ? PROPS[p.p]() : '';
  const under = p.p === 'laptop' || p.p === 'specs';
  return `<g filter="url(#r1)">${P('M-66 -1 L66 -3', 'none', K.ink, W2)}${body}${back}${backR}<g transform="rotate(${p.h || 0} 0 -54) translate(0 -54) scale(1.12) translate(0 54)">${head}${face}</g>` +
    (under ? front + prop : prop + front) + `</g>`;
}
