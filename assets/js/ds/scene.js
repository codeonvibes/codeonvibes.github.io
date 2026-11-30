// Сцена: предметы мира и сборка полосы мира из состояния движка git-sim.
// Полоса мира - viewBox 420x160 (пол на y=152). На телефоне 358 px ширины = масштаб .85:
// рукописный от 24 единиц (20 px), Golos и Mono от 18 единиц (15 px). Гейт fontsize меряет это в Chrome.
// Всё, что видно словами, приходит через t(id) из строк локали.
import { K, W1, W2, W3, f1, P, SK, LN, H, HT, TX, MT, CI, rr, esc } from './svg.js';
import { heroSvg } from './heroes.js';
import { bookClosed, bookOpen, BOOK_W, handWidth, wrapHand } from './book.js';
import { branchGrow, sheetsPending, sheetsFade, stampHit, NAME_DX } from './branch.js';
import { heroTag } from './tag.js';
import * as G from '../engine/git-sim.js';

export const STRIP = { w: 420, h: 160, floor: 152 };
export const SIZE = { hand: 24, text: 18, mono: 18 };

// ---------- что показывает сайт: из index.html рабочей папки или коммита ----------
export function siteOf(files) {
  const html = files?.['index.html'] || '';
  const h = html.match(/<h1([^>]*)>(.*?)<\/h1>/) || [];
  const m = html.match(/<button([^>]*)>(.*?)<\/button>/);
  return { title: h[2] || '', bigTitle: /font-size/.test(h[1] || ''), label: m ? m[2] : '', huge: !!(m && /font-size/.test(m[1])), empty: !html, viewport: /<meta name="viewport"/.test(html) };
}

// ---------- ноутбук "Мой сайт" с одной кнопкой ----------
export function laptop(x, y, site, opt = {}) {
  const w = opt.w || 176, h = opt.h || 112;
  let g = SK(rr(x, y, w, h, 10), K.paper, W2) + LN(`M${x} ${y + 18} H${x + w}`, K.ink, W3) +
    [10, 20, 30].map((d) => `<circle cx="${x + d}" cy="${y + 9}" r="2.6" style="fill:none;stroke:${K.ink};stroke-width:${W3}"/>`).join('');
  const cx = x + w / 2;
  if (site.empty) return g + SK(`M${x - 12} ${y + h} H${x + w + 12} L${x + w + 24} ${y + h + 12} H${x - 24} Z`, K.fill, W2);
  const ts = site.bigTitle ? 40 : 28; // огромный заголовок (06.2): кегль больше обычного
  let btnBox;
  if (site.huge) {
    // огромная кнопка узнаётся по двум приметам: заголовок торчит из-под неё верхом букв, а сама она шире экрана
    g += HT(cx, y + 50 + (site.bigTitle ? 4 : 0), site.title, ts, 'middle');
    const by = site.bigTitle ? y + 62 : y + 43, bh = h - (site.bigTitle ? 66 : 47); // огромный заголовок виден целиком над огромной кнопкой
    g += `<g class="ev site-grow">${SK(rr(x - 10, by, w + 20, bh, 12), K.site, W2)}${HT(cx, by + bh / 2 + 11, site.label, 34, 'middle', K.siteInk)}</g>`;
    btnBox = [x - 10, y + 58, w + 20, h - 50];   // цель не меньше 52 единиц (44 px на телефоне)
  } else {
    g += HT(cx, y + 48 + (site.bigTitle ? 4 : 0), site.title, ts, 'middle');
    const bw = Math.max(96, site.label.length * 11 + 28);
    g += `<g class="ev site-btn">${SK(rr(cx - bw / 2, y + 62, bw, 36, 9), K.site, W2)}${HT(cx, y + 88, site.label, SIZE.hand, 'middle', K.siteInk)}</g>`;
    btnBox = [cx - bw / 2 - 6, y + 58, bw + 12, 56];
  }
  // opt.taps {title, btn}: места на миниатюре - цели тапа; opt.marks {title, btn}: тапнутое обведено от руки
  const T = opt.taps, M = opt.marks || {};
  if (T) {
    const tb = [x + 8, y + 4, w - 16, 54];
    if (T.title) g += `<g class="tap${M.title ? ' used' : ' pulse'}" data-tap="${T.title}" role="button" tabindex="0" aria-label="${esc(site.title)}"><rect x="${tb[0]}" y="${tb[1]}" width="${tb[2]}" height="${tb[3]}" style="fill:transparent"/></g>`;
    if (T.btn) g += `<g class="tap${M.btn ? ' used' : ' pulse'}" data-tap="${T.btn}" role="button" tabindex="0" aria-label="${esc(site.label)}"><rect x="${btnBox[0]}" y="${btnBox[1]}" width="${btnBox[2]}" height="${btnBox[3]}" style="fill:transparent"/></g>`;
    if (M.title) g += ring(cx, y + 38, w / 2 - 14, 16);
    if (M.btn) g += ring(btnBox[0] + btnBox[2] / 2, btnBox[1] + btnBox[3] / 2, btnBox[2] / 2 + 4, btnBox[3] / 2 + 2);
  }
  return g + SK(`M${x - 12} ${y + h} H${x + w + 12} L${x + w + 24} ${y + h + 12} H${x - 24} Z`, K.fill, W2);
}

// ---------- листы на столе: незакоммиченные правки, по листу на файл ----------
export function sheets(x, floor, n, opt = {}) {
  let g = '';
  for (let i = 0; i < n; i++) {
    const sx = x + 6 + i * 16, sy = floor - 46 - i * 6, r = i % 2 ? 5 : -4;
    g += `<g transform="rotate(${r} ${sx + 20} ${sy + 24})">${SK(rr(sx, sy, 40, 48, 3), K.paper, W2)}${LN(`M${sx + 8} ${sy + 14} H${sx + 30} M${sx + 8} ${sy + 24} H${sx + 33} M${sx + 8} ${sy + 34} H${sx + 26}`, K.mute, W3)}</g>`;
  }
  if (opt.tap && n) g = `<g class="tap pulse" data-tap="${opt.tap}" role="button" tabindex="0" aria-label="${esc(opt.label || '')}">${g}<rect x="${x}" y="${floor - 80}" width="${40 + n * 16}" height="80" style="fill:transparent"/></g>`;
  return g;
}

// ---------- граф коммитов: точки с подписями-словами, пин на HEAD, сломанное крестом ----------
export function pinShape(x, y) {
  return SK(`M${x} ${y} C${x - 10} ${y - 12} ${x - 13} ${y - 18} ${x - 13} ${y - 25} a13 13 0 0 1 26 0 c0 7 -3 13 -13 25 Z`, K.pin, W2) +
    `<circle cx="${x}" cy="${y - 25}" r="4.5" style="fill:${K.paper};stroke:${K.ink};stroke-width:${W2}"/>`;
}
export function dot(x, y, kind = '', r = 11) {
  if (kind === 'bad') return `<circle cx="${x}" cy="${y}" r="${r}" style="fill:${K.badf};stroke:${K.bad};stroke-width:${W2}"/>` + LN(`M${x - 5} ${y - 5} L${x + 5} ${y + 5} M${x + 5} ${y - 5} L${x - 5} ${y + 5}`, K.bad, W2);
  const c = kind === 'branch' ? K.branch : K.main;
  return `<circle cx="${x}" cy="${y}" r="${r}" style="fill:${kind === 'cur' ? K.mainf : K.paper};stroke:${c};stroke-width:${W2}"/>`;
}
// commits: [{hash, label, kind, branch, fresh}] по порядку; head: hash; ghost: подпись пустого места
// opt.refs  - {ветка: hash}: ветки, чья вершина совпала с точкой main (backup сразу после создания) - подпись моно у точки
// opt.sheets - {n, from, desk, delay}: листы съезжают в первую свежую точку (c.fresh), см. branch.js
// opt.stamp - штемпель бьёт по свежей точке main (01.3)
// opt.lineName - имя линии моно над ней, сразу за первой точкой (01.8: слово main видно до плиток 01.9)
// ---------- облако GitHub (глава 06): над точками, которые уже лежат на GitHub (origin/main) ----------
export function cloudShape(x0, x1, top) {
  const w = Math.max(x1 - x0, 60), n = Math.max(2, Math.round(w / 46)), bw = w / n, mid = top + 22, bot = mid + 18;
  let d = `M${f1(x0)} ${bot} C${f1(x0 - 18)} ${bot} ${f1(x0 - 18)} ${mid} ${f1(x0)} ${mid}`;
  for (let i = 0; i < n; i++) d += ` A${f1(bw / 2)} ${f1(Math.min(bw / 2, 22))} 0 0 1 ${f1(x0 + (i + 1) * bw)} ${mid}`;
  d += ` C${f1(x0 + w + 18)} ${mid} ${f1(x0 + w + 18)} ${bot} ${f1(x0 + w)} ${bot} Z`;
  return SK(d, K.paper, W2);
}
// opt.cloud {from, to, label, grew}: облако над точками [from..to]; opt.alt - подписи в две строки (длинные слова);
// c.trace - коммит снят с линии (reset --hard), Git его ещё помнит: бледный пунктир; c.revertOf - точка revert, стрелка назад к отменённой;
// opt.hl - подсвеченные точки (Set номеров); opt.tapDots {номер: id цели} - точка как цель тапа (06.5)
export function graph(x, y, commits, opt = {}) {
  const step = opt.step || 66, main = commits.filter((c) => !c.branch), br = commits.filter((c) => c.branch);
  const n = Math.max(main.length, 1), x0 = x + (opt.pad ?? 30), x1 = x0 + step * (n - 1) + (opt.ghost ? step : 0);
  const sh = opt.sheets && opt.sheets.n ? opt.sheets : null;
  let sheetsUsed = false;
  const sheetOpt = () => { if (!sh || sheetsUsed) return {}; sheetsUsed = true; return { sheets: sh.n, from: sh.from, desk: sh.desk, sheetsDelay: sh.delay }; };
  const firstFresh = main.findIndex((c) => c.fresh);
  const firstTrace = main.findIndex((c) => c.trace);
  const lineEnd = firstFresh > 0 ? x0 + step * (firstFresh - 1) + 11 : firstTrace > 0 ? x0 + step * (firstTrace - 1) + 11 : x1 + 20;
  let g = LN(`M${x0 - 20} ${y} H${lineEnd}`, K.main, W3);
  if (firstTrace > 0) g += `<g class="ev fade">${LN(`M${lineEnd} ${y} H${x0 + step * (main.length - 1)}`, K.mute, W3, 'stroke-dasharray="4 6"')}</g>`;
  if (opt.cloud) {
    const xs0 = x0 + step * opt.cloud.from, xs1 = x0 + step * opt.cloud.to, cx0 = Math.min(xs0 - 22, (xs0 + xs1) / 2 - 40), cx1 = Math.max(xs1 + 22, (xs0 + xs1) / 2 + 40);
    g += `<g class="cloud">${cloudShape(cx0, cx1, y - 98)}${HT((cx0 + cx1) / 2, y - 62, opt.cloud.label || 'GitHub', SIZE.hand, 'middle', K.ink2)}</g>`;
    // стрелка отправки: от свежей точки вверх в облако (push после хода)
    if (opt.cloud.grew) g += `<g class="ev fade">${LN(`M${xs1 + 16} ${y - 12} Q${xs1 + 24} ${y - 36} ${xs1 + 12} ${y - 54}`, K.ink, W2)}${LN(`M${xs1 + 6} ${y - 48} L${xs1 + 12} ${y - 55} L${xs1 + 19} ${y - 50}`, K.ink, W2)}</g>`;
  }
  if (opt.ghost) g += `<circle cx="${x1}" cy="${y}" r="10" style="fill:none;stroke:${K.mute};stroke-width:${W3}" stroke-dasharray="4 5"/>` + HT(x1, y + 38, opt.ghost, SIZE.hand, 'middle', K.mute);
  main.forEach((c, i) => {
    const cx = x0 + i * step, isHead = c.hash === opt.head;
    const ly = opt.alt ? y + 42 + (i % 2) * 24 : y + 38;
    const words = (c.label ? HT(cx, ly, c.label, SIZE.hand, 'middle', c.kind === 'bad' ? K.bad : c.trace ? K.mute : K.ink) : '') +
      (c.hashLabel ? MT(cx, y + 64, c.hashLabel, SIZE.mono, 'middle', K.ink2) : '');
    let inner;
    if (opt.hl?.has(c.hash)) g += `<g class="ev fade">${SK(rr(cx - 19, y - 19, 38, 38, 19), K.pinf, W3)}</g>`;
    if (c.trace) inner = `<g class="ev fade"><circle cx="${cx}" cy="${y}" r="10" style="fill:none;stroke:${K.mute};stroke-width:${W3}" stroke-dasharray="4 5"/>${words}</g>`;
    else if (c.fresh && i > 0) {
      const last = i === main.length - 1;
      inner = branchGrow(cx - step, y, cx, y, '', { kind: 'main', fill: isHead ? K.mainf : K.paper, label: words, ...sheetOpt() }) +
        (last ? `<g class="ev bg-name">${LN(`M${cx + 11} ${y} H${cx + 20}`, K.main, W3)}</g>` : LN(`M${cx + 11} ${y} H${cx + step - 11}`, K.main, W3)) +
        (opt.stamp ? stampHit(cx, y) : '');
    } else inner = dot(cx, y, c.kind || (isHead ? 'cur' : '')) + words;
    const dotTap = opt.tapDots?.[c.hash];
    g += dotTap ? `<g class="tap${opt.tapUsed?.[dotTap] ? ' used' : ' pulse'}" data-tap="${dotTap}" role="button" tabindex="0" aria-label="${esc(c.message || c.label || c.hash)}">${inner}<circle cx="${cx}" cy="${y}" r="28" style="fill:transparent"/></g>`
      : opt.tap ? `<g class="tap" data-tap="commit" data-commit="${c.hash}" role="button" tabindex="0" aria-label="${esc(c.label || c.hash)}">${inner}<circle cx="${cx}" cy="${y}" r="28" style="fill:transparent"/></g>` : inner;
    c._x = cx;
  });
  // revert: пунктирная стрелка под линией от новой точки назад к отменённому коммиту (тот остаётся на месте)
  for (const c of main) {
    const tgt = c.revertOf && main.find((m) => m.hash === c.revertOf);
    if (!tgt || c.trace) continue;
    const a = c._x - 8, b = tgt._x + 8, my = y + 24;
    g += `<g class="ev fade">${LN(`M${a} ${y + 12} Q${(a + b) / 2} ${my + 8} ${b} ${y + 12}`, K.ink2, W3, 'stroke-dasharray="4 5"')}${LN(`M${b + 2} ${y + 21} L${b} ${y + 12} L${b + 9} ${y + 14}`, K.ink2, W3)}</g>`;
  }
  if (opt.lineName && main.length) g += `<g class="line-name">${MT(x0 + 18, y - 9, opt.lineName, SIZE.mono, 'start', K.main)}</g>`;
  for (const [name, hash] of Object.entries(opt.refs || {})) {
    const c = main.find((m) => m.hash === hash);
    if (c) g += `<g class="ev fade">${MT(c._x + 16, y - 16, name, SIZE.mono, 'start', K.branch)}</g>`;
  }
  br.forEach((c, i) => {
    const base = main.find((m) => m.hash === c.parent) || main[main.length - 1];
    const b0 = base?._x ?? x0, bx = b0 + step * (i + 1), by = y - 46;
    if (c.fresh) g += branchGrow(b0, y, bx, by, c.branch, sheetOpt());
    else {
      g += LN(`M${b0} ${y} C${b0 + 20} ${y - 10} ${bx - 24} ${by} ${bx} ${by}`, K.branch, W3) + dot(bx, by, 'branch');
      g += MT(bx + NAME_DX, by + 6, c.branch, SIZE.mono, 'start', K.branch);
    }
    c._x = bx; c._y = by;
  });
  const head = commits.find((c) => c.hash === opt.head);
  if (head && opt.pin !== false) g += `<g class="ev pin" aria-hidden="true">${pinShape(head._x, (head._y ?? y) - 14)}</g>`;
  return g;
}
export function graphWidth(nMain, opt = {}) { return 60 + (opt.step || 66) * (Math.max(nMain, 1) - 1 + (opt.ghost ? 1 : 0)) + (opt.branches ? 90 : 0); }

// ---------- список файлов M/U/D с расшифровкой ----------
export function fileList(x, y, entries, t, opt = {}) {
  let g = '';
  if (!entries.length) return TX(x, y + 20, t('scene.files.none'), SIZE.text, 'start', K.ink2);
  entries.slice(0, 3).forEach((e, i) => {
    const yy = y + i * 32, col = e.code === 'D' ? K.bad : K.ink;
    g += SK(rr(x, yy, 24, 24, 5), K.paper, W2, col) + TX(x + 12, yy + 18, e.code, SIZE.text, 'middle', col, 'b');
    g += MT(x + 32, yy + 18, e.path, SIZE.mono);
  });
  if (opt.legend) g += TX(x, y + Math.min(entries.length, 3) * 32 + 18, t('scene.files.' + entries[0].code), SIZE.text, 'start', K.ink2);
  if (opt.tap) g = `<g class="tap pulse" data-tap="${opt.tap}" role="button" tabindex="0" aria-label="${esc(t('scene.files.aria'))}">${g}<rect x="${x - 4}" y="${y - 4}" width="150" height="${Math.min(entries.length, 3) * 32 + 8}" style="fill:transparent"/></g>`;
  return g;
}

// ---------- лист style.css (экран proverka): шрифт из файла рабочей папки; удалён - пунктир на месте листа ----------
// state.work['style.css'] есть - лист со строкой шрифта; нет, но есть в последнем коммите - пунктир и подпись deleted ("style.css - удалён").
// opt.back: лист возвращается из точки 300 мс без "сока" (motion.css .css-back)
export const CSS_W = 92;
export function cssSheet(x, F, state, t, opt = {}) {
  const file = 'style.css', body = state?.work?.[file];
  const sx = x + 6, sy = F - 92, w = 80, h = 74;
  const [name, ...rest] = (opt.deleted ? t(opt.deleted) : file).split(' - ');
  let g = MT(sx + w / 2, sy - 10, name, SIZE.mono, 'middle');
  if (body == null) {
    g += `<rect x="${sx}" y="${sy}" width="${w}" height="${h}" rx="4" style="fill:none;stroke:${K.mute};stroke-width:${W2}" stroke-dasharray="6 6"/>`;
    if (rest.length) g += TX(sx + w / 2, sy + h / 2 + 6, rest.join(' - '), SIZE.text, 'middle', K.ink2);
    return g;
  }
  const font = ((body.match(/font-family:\s*([^;]+);/) || [])[1] || '').replace(/"/g, '');
  const sheet = SK(rr(sx, sy, w, h, 4), K.paper, W2) + LN(`M${sx + 10} ${sy + 18} H${sx + w - 14} M${sx + 10} ${sy + 30} H${sx + w - 22}`, K.mute, W3) +
    TX(sx + w / 2, sy + 56, font, SIZE.text, 'middle', K.ink);
  return g + (opt.back ? `<g class="ev css-back">${sheet}</g>` : sheet);
}

// ---------- книжка правил: закрытая и открытая - book.js ----------
export { bookClosed as book } from './book.js';

// ---------- окно чата с отмоткой (чекпоинт) ----------
export function chat(x, floor, opt = {}) {
  let g = SK(rr(x, floor - 112, 86, 104, 10), K.paper, W2) +
    SK(rr(x + 8, floor - 100, 52, 14, 6), K.fill, W3) + SK(rr(x + 24, floor - 78, 54, 14, 6), K.paper, W3, K.agent) +
    SK(rr(x + 8, floor - 56, 46, 14, 6), K.fill, W3);
  g += P(`M${x + 66} ${floor - 30} a12 12 0 1 0 -4 9 M${x + 66} ${floor - 30} l-1 -9 M${x + 66} ${floor - 30} l-8 2`, 'none', K.ink, W2);
  if (opt.tap) g = `<g class="tap pulse" data-tap="${opt.tap}" role="button" tabindex="0" aria-label="${esc(opt.label || '')}">${g}</g>`;
  return g;
}

// ---------- пузырь: только реплика до 5 слов, рукописным ----------
export function bubble(x, y, text, tail) {
  const w = Math.max(70, text.length * 11 + 26), h = 40;
  const [tx, ty] = tail || [x + 20, y + h + 16];
  const bx = Math.max(x + 14, Math.min(tx - 8, x + w - 30)); // основание хвоста над тем, на кого он указывает
  return SK(rr(x, y, w, h, 14), K.paper, W2) + SK(`M${bx} ${y + h} L${tx} ${ty} L${bx + 16} ${y + h}`, K.paper, W2) +
    `<path d="M${bx + 2} ${y + h} H${bx + 14}" style="stroke:${K.paper};stroke-width:${W1}"/>` + HT(x + w / 2, y + 28, text, SIZE.hand, 'middle');
}

// ---------- состояние движка -> что рисовать ----------
const revertOf = (m) => (m.match(/^Revert "[^\n]*"\n\nThis reverts commit ([0-9a-f]+)\./) || [])[1];
export function commitsOf(state, opt = {}) {
  const mainTip = state.branches.main;
  const main = mainTip ? G.logOf(state, 'main').slice().reverse() : [];
  const inMain = new Set(main.map((c) => c.hash));
  const out = main.map((c) => ({ hash: c.hash, message: c.message, parent: c.parents[0], revertOf: revertOf(c.message) }));
  // opt.traces: коммиты, которые ушли с линии (reset --hard), а reflog их помнит - бледным пунктиром после линии (06.6)
  if (opt.traces) {
    const reach = new Set(Object.values(state.branches).flatMap((h) => [...G.ancestors(state, h)]));
    const seen = new Set((state.reflog.HEAD || []).flatMap((e) => [e.old, e.hash]));
    Object.entries(state.commits).filter(([h]) => !reach.has(h) && seen.has(h)).sort((a, b) => a[1].time - b[1].time)
      .forEach(([h, c]) => out.push({ hash: h, message: c.message, parent: c.parents[0], trace: true }));
  }
  for (const [b, tip] of Object.entries(state.branches)) {
    if (b === 'main') continue;
    G.logOf(state, b).filter((c) => !inMain.has(c.hash)).reverse().forEach((c) => out.push({ hash: c.hash, message: c.message, parent: c.parents[0], branch: b }));
  }
  return out;
}
// ветки без своих коммитов: вершина совпала с точкой main (01.9, исходы 5-6: "backup создал, она на том же коммите")
export function refsOf(state) {
  if (!state.branches.main) return {};
  const inMain = new Set(G.logOf(state, 'main').map((c) => c.hash));
  return Object.fromEntries(Object.entries(state.branches).filter(([b, tip]) => b !== 'main' && inMain.has(tip)));
}
export function changesOf(state) { // как в Source Control: файл один раз, буква изменения
  const sc = G.status(state).sc, seen = new Map();
  for (const e of [...sc.conflicts, ...sc.changes, ...sc.staged]) if (!seen.has(e.path)) seen.set(e.path, { path: e.path, code: e.code });
  return [...seen.values()];
}
// снимок старта для роста графа (поле мира growFrom, сборка кладёт результат в base): какие коммиты уже были и сколько листов лежало
export const baseOf = (state) => ({ hashes: Object.keys(state.commits), sheets: changesOf(state).length, origin: state.remoteRefs?.['origin/main'] ?? null });

// ---------- текст Golos в сцене: оценка ширины и перенос (0.56 кегля на букву, замер Golos Text 400 в Chrome) ----------
const GW = 0.56;
export const textWidth = (s, size = SIZE.text) => String(s).length * GW * size;
export function wrapText(s, maxW, size = SIZE.text) {
  const out = []; let cur = '';
  for (const w of String(s).split(/ +/)) { const nx = cur ? cur + ' ' + w : w; if (cur && textWidth(nx, size) > maxW) { out.push(cur); cur = w; } else cur = nx; }
  if (cur) out.push(cur);
  return out;
}

// ---------- 01.2: листы с подписями под линией, тапнутый раскрывается diff-ом прямо на сцене ----------
// spec.sheets: [{file, label, old, new, tap}] - id строк; рисуются только файлы, которые движок видит изменёнными.
// spec.open: имя раскрытого файла. Ширина части 312, линия с точкой - сверху (сценарий: "над ними линия с точкой").
const PAPERS = { w: 312, graphY: 56, top: 102 };
function paperLines(d, t, w) {
  const [file, ...rest] = t(d.label).split(' - ');
  const inner = w - 44;
  return { file, desc: rest.join(' - '), old: wrapText(t(d.old), inner), nw: wrapText(t(d.new), inner) };
}
function paperHeight(L) { return 66 + (L.old.length + L.nw.length) * 24 + 6; }
export function papersHeight(spec, state, t) {
  if (!spec.open || !state) return 220;
  const d = (spec.sheets || []).find((x) => x.file === spec.open);
  return d ? Math.max(220, PAPERS.top + paperHeight(paperLines(d, t, PAPERS.w - 8)) + 14) : 220;
}
function papers(x, F, spec, state, t, opt) {
  const changed = new Set(state ? changesOf(state).map((e) => e.path) : []);
  const list = (spec.sheets || []).filter((d) => changed.has(d.file));
  const tap = spec.tap || {};
  const sheet = (sx, sy, r) => `<g transform="rotate(${r} ${sx + 22} ${sy + 27})">${SK(rr(sx, sy, 44, 54, 3), K.paper, W2)}${LN(`M${sx + 9} ${sy + 15} H${sx + 33} M${sx + 9} ${sy + 26} H${sx + 36} M${sx + 9} ${sy + 37} H${sx + 28}`, K.mute, W3)}</g>`;
  const wrap = (d, body, hit) => (d.tap && tap.sheets
    ? `<g class="tap pulse" data-tap="${d.tap}" role="button" tabindex="0" aria-label="${esc(t(d.label))}">${body}${hit}</g>` : body);
  let g = graph(x, PAPERS.graphY, opt.commits, { head: opt.head });
  const openD = list.find((d) => d.file === spec.open);
  if (!openD) {
    list.forEach((d, i) => {
      const cx = x + 80 + i * 152, [file, ...rest] = t(d.label).split(' - ');
      const body = sheet(cx - 22, F - 58, i % 2 ? 3 : -3) + MT(cx, F - 86, file, SIZE.mono, 'middle') + TX(cx, F - 66, rest.join(' - '), SIZE.text, 'middle', K.ink2);
      g += wrap(d, body, `<rect x="${cx - 74}" y="${F - 106}" width="148" height="106" style="fill:transparent"/>`);
    });
    return g;
  }
  // раскрытый лист: во всю ширину части, под линией; второй лист - маленький справа вверху, его тоже можно тапнуть
  list.filter((d) => d !== openD).forEach((d) => {
    g += wrap(d, sheet(x + 250, 30, 4), `<rect x="${x + 240}" y="20" width="64" height="74" style="fill:transparent"/>`);
  });
  const pw = PAPERS.w - 8, L = paperLines(openD, t, pw), ph = paperHeight(L), px = x + 4, py = F - 4 - ph;
  let p = SK(rr(px, py, pw, ph, 4), K.paper, W2) + MT(px + 14, py + 26, L.file, SIZE.mono) + TX(px + 14, py + 50, L.desc, SIZE.text, 'start', K.ink2);
  let yy = py + 78;
  for (const line of L.old) { // стёртое: минус красным, строка серым, зачёркнута красным
    p += LN(`M${px + 14} ${yy - 6} H${px + 24}`, K.bad, W2) + TX(px + 32, yy, line, SIZE.text, 'start', K.ink2) +
      LN(`M${px + 30} ${yy - 6} H${f1(px + 34 + textWidth(line))}`, K.bad, W2);
    yy += 24;
  }
  for (const line of L.nw) { // новое: плюс зелёным, строка чернилами
    p += LN(`M${px + 14} ${yy - 6} H${px + 24} M${px + 19} ${yy - 11} V${yy - 1}`, K.site, W2) + TX(px + 32, yy, line, SIZE.text, 'start', K.ink);
    yy += 24;
  }
  g += `<g class="ev paper-open">${p}</g>`;
  return g;
}

// ---------- пузырь в несколько строк (отчёт агента на сцене, 01.4); последняя строка может быть целью нажатия ----------
// opt.tapLast: {tap, label, on} - строка отчёта пульсирует, после нажатия подсвечена жёлтым (единственное жёлтое на экране)
// TAP_GAP: строка-цель отодвинута от предыдущей, чтобы жёлтая подсветка и рамка фокуса не наезжали на текст выше (плейтест 01.4)
export const TAP_GAP = 12, TAP_PAD = 4; // TAP_PAD - запас под подсветкой до нижнего края облака
export function bubbleLines(cx, y, lines, tail, opt = {}) {
  const gap = opt.tapLast ? TAP_GAP : 0, pad = opt.tapLast ? TAP_PAD : 0;
  const w = Math.ceil(Math.max(...lines.map((l) => handWidth(l))) + 40), h = lines.length * 28 + 14 + gap + pad, x = f1(cx - w / 2);
  const [tx, ty] = tail;
  const bx = Math.max(x + 14, Math.min(tx - 8, x + w - 30));
  let g = SK(rr(x, y, w, h, 14), K.paper, W2) + SK(`M${bx} ${y + h} L${tx} ${ty} L${bx + 16} ${y + h}`, K.paper, W2) +
    `<path d="M${bx + 2} ${y + h} H${bx + 14}" style="stroke:${K.paper};stroke-width:${W1}"/>`;
  lines.forEach((l, i) => {
    const last = i === lines.length - 1, ly = y + 30 + i * 28 + (last ? gap : 0);
    if (last && opt.tapLast) {
      const lw = handWidth(l) + 16, hl = opt.tapLast.on ? SK(rr(f1(cx - lw / 2), ly - 21, f1(lw), 29, 8), K.pinf, W3) : '';
      g += `<g class="tap${opt.tapLast.on ? ' used' : ' pulse'}" data-tap="${opt.tapLast.tap}" role="button" tabindex="0" aria-label="${esc(opt.tapLast.label || l)}">${hl}${HT(cx, ly, l, SIZE.hand)}` +
        `<rect x="${x}" y="${ly - 25}" width="${w}" height="54" style="fill:transparent"/></g>`; // 54 = 46 px на телефоне; верх ниже строки над ней
    } else g += HT(cx, ly, l, SIZE.hand);
  });
  return g;
}

// ---------- агент между мирами (01.4-01.6): вайбкодеры по краям, агент в центре, отчёт или поле ввода над ними ----------
// spec: {duo: true, hero, hero2, agent, say: [id], sayTap: {text, tap}, lineOn, prompt: id, sent}
export function duoHeight(spec) {
  if (spec.say) return Math.max(160, (spec.say.length + (spec.sayTap ? 1 : 0)) * 28 + 14 + (spec.sayTap ? TAP_GAP + TAP_PAD : 0) + 4 + 140);
  if (spec.prompt && !spec.sent) return 232; // после отправки полей нет - полоса сжимается
  return 160;
}
function duo(spec, t, H, opt) {
  const F = H - 8, W = STRIP.w, ax = W / 2;
  let g = LN(`M0 ${F} Q${W / 2} ${F - 3} ${W} ${F + 1}`, K.ink, W3);
  const boil = opt.focus ? ':boil' : '';
  if (spec.hero) g += `<g transform="translate(52 ${F}) scale(.6)">${heroSvg(spec.hero + boil)}</g>`;
  if (spec.hero2) g += `<g transform="translate(${W - 52} ${F}) scale(-.6 .6)">${heroSvg(spec.hero2)}</g>`; // правый смотрит в центр
  if (spec.agent) g += `<g transform="translate(${ax - 8} ${F}) scale(.55)">${heroSvg(spec.agent)}</g>`;
  if (spec.say) {
    const lines = spec.say.flatMap((id) => wrapHand(t(id), 250));
    const all = spec.sayTap ? [...lines, t(spec.sayTap.text)] : lines;
    g += `<g class="ev fade">${bubbleLines(ax, 4, all, [ax - 8, F - 84], spec.sayTap ? { tapLast: { tap: spec.sayTap.tap, on: !!spec.lineOn } } : {})}</g>`;
  }
  if (spec.prompt) { // поле ввода у каждого: фраза набрана; после отправки сообщение летит к агенту 300 мс, поле пустое
    const text = t(spec.prompt), fw = Math.ceil(textWidth(text) + 30), fh = 40;
    [[8, 8, 52], [W - 8 - fw, 58, W - 52]].forEach(([fx, fy, hx]) => {
      const msg = TX(fx + 15, fy + 26, text, SIZE.text, 'start');
      // после отправки пустых полей на сцене нет: остаётся только сообщение, которое улетает к агенту
      if (!spec.sent) g += SK(rr(fx, fy, fw, fh, 10), K.paper, W2) + LN(`M${hx} ${F - 124} L${hx} ${fy + fh + 4}`, K.soft, W3, 'stroke-dasharray="3 5"') +
        msg + `<rect x="${f1(fx + 19 + textWidth(text))}" y="${fy + 11}" width="2" height="19" style="fill:${K.ink}"/>`;
      else {
        const dx = ax - (fx + fw / 2), dy = F - 70 - (fy + fh / 2);
        g += `<g class="ev msg-fly" style="--dx:${f1(dx)}px;--dy:${f1(dy)}px">${SK(rr(fx + 4, fy + 4, fw - 8, fh - 8, 10), K.fill, W3)}${msg}</g>`;
      }
    });
  }
  return g;
}

// ---------- окно Finder со стопкой копий папки (03.2, 03.8): папки - имена как есть (моно), стопка - одна цель тапа ----------
// spec.folders: ['сайт', 'сайт_финал', ...]; tap.finder: id цели; spec.fan: после тапа папки разъезжаются веером 300 мс
export const FINDER_W = 196;
export function finder(x, F, spec, t) {
  const list = spec.folders || [], rowH = 30, h = 26 + list.length * rowH + 8, y = F - 8 - h;
  let g = SK(rr(x + 2, y, FINDER_W - 4, h, 8), K.paper, W2) + LN(`M${x + 2} ${y + 18} H${x + FINDER_W - 2}`, K.ink, W3) +
    [10, 20, 30].map((d) => `<circle cx="${x + 2 + d}" cy="${y + 9}" r="2.6" style="fill:none;stroke:${K.ink};stroke-width:${W3}"/>`).join('');
  list.forEach((name, i) => {
    const ry = y + 26 + i * rowH, dx = spec.fan ? i * 4 : 0;
    const icon = SK(`M${x + 12 + dx} ${ry + 6} h9 l3 3 h11 v14 h-23 Z`, K.fill, W2);
    g += `<g class="${spec.fan ? 'ev fade' : ''}">${icon}${MT(x + 44 + dx, ry + 20, name, SIZE.mono)}</g>`;
  });
  const tap = spec.tap?.finder;
  if (tap) g = `<g class="tap pulse" data-tap="${tap}" role="button" tabindex="0" aria-label="${esc(t('scene.finder.aria'))}">${g}<rect x="${x}" y="${y - 4}" width="${FINDER_W}" height="${h + 8}" style="fill:transparent"/></g>`;
  return g;
}

// ---------- обводка от руки вокруг найденного (03.3): рисуется 300 мс, конечный кадр - замкнутый овал ----------
export function ring(cx, cy, rx, ry) {
  return `<g class="ev ring-in">${P(`M${cx - rx} ${cy} C${cx - rx} ${cy - ry * 1.2} ${cx + rx} ${cy - ry * 1.1} ${cx + rx} ${cy + 2} C${cx + rx} ${cy + ry * 1.2} ${cx - rx * 1.05} ${cy + ry * 1.1} ${cx - rx + 4} ${cy - ry * .5}`, 'none', K.pin, W2, 'pathLength="1" stroke-dasharray="1"')}</g>`;
}

// ---------- две миниатюры сайта рядом, "найди отличия" (03.3): копии папки в браузере компьютера ----------
// spec.copies: [{label, files}] (files кладёт сборка из state копии); tap.copies: цели - кнопка и заголовок последней копии;
// spec.marks: {btn, title} - найденное обведено. Компьютер meta viewport не применяет: обе копии рисуются одинаковой раскладкой.
export const COPIES_W = 420;
export function copies(x, F, spec, t, states = {}) {
  const list = spec.copies || [], w = 176, h = 100, gap = (COPIES_W - list.length * (w + 24)) / Math.max(list.length, 1);
  let g = '';
  list.forEach((c, i) => {
    const lx = x + 12 + gap / 2 + i * (w + 24 + gap), ly = 30, site = siteOf(c.files || states[c.state]?.work || {});
    g += MT(lx + w / 2, 18, c.label, SIZE.mono, 'middle') + laptop(lx, ly, site, { w, h });
    if (i === list.length - 1 && spec.tap?.copies) {
      const cx = lx + w / 2, bw = Math.max(96, site.label.length * 11 + 28), m = spec.marks || {};
      g += `<g class="tap${m.btn ? ' used' : ' pulse'}" data-tap="btn" role="button" tabindex="0" aria-label="${esc(site.label)}"><rect x="${cx - bw / 2 - 6}" y="${ly + 64}" width="${bw + 12}" height="52" style="fill:transparent"/></g>`;
      g += `<g class="tap${m.title ? ' used' : ''}" data-tap="title" role="button" tabindex="0" aria-label="${esc(site.title)}"><rect x="${lx + 10}" y="${ly + 12}" width="${w - 20}" height="52" style="fill:transparent"/></g>`;
      if (m.btn) g += ring(cx, ly + 80, bw / 2 + 10, 24);
      if (m.title) g += ring(cx, ly + 41, 62, 16);
    }
  });
  return g;
}

// ---------- Source Control (03.4, 03.9, proverka): строки из движка (M/U/D), пометки, свёрнутый вид ----------
// spec.rowLabels {путь: id строки "файл - что это"}, spec.scmNotes {путь: id короткой рукописной метки}, spec.legendU - подпись буквы U,
// tap.rows {путь: id цели}, spec.marks {путь: true} - строка открыта (жёлтая подсветка), spec.collapsed - только заголовок со стрелкой.
export const SCM_W = 300;
export function scmPanel(x, F, spec, state, t) {
  const rows = state ? changesOf(state) : [], collapsed = !!spec.collapsed, rowH = 28; // три строки + подпись U укладываются в полосу 160
  const hasU = !collapsed && spec.legendU && rows.some((r) => r.code === 'U');
  const h = collapsed ? 40 : 34 + Math.max(rows.length, 1) * rowH + (hasU ? 24 : 0) + 2, y = F - 4 - h;
  let g = SK(rr(x + 2, y, SCM_W - 4, h, 8), K.paper, W2);
  g += P(collapsed ? `M${x + 14} ${y + 14} l7 6 l-7 6` : `M${x + 12} ${y + 15} l6 7 l6 -7`, 'none', K.ink, W2) + TX(x + 30, y + 26, 'Source Control', SIZE.text, 'start', K.ink, 'b');
  // spec.discard: значок Discard (стрелка назад) у каждой строки и Discard All в заголовке - как в Cursor и VS Code
  const undoIcon = (ix, iy) => P(`M${ix + 14} ${iy + 14} a7 7 0 1 0 -3 6 M${ix + 14} ${iy + 14} l-1 -7 M${ix + 14} ${iy + 14} l-7 1`, 'none', K.ink, W2);
  if (spec.discard && !collapsed && rows.length) g += undoIcon(x + SCM_W - 34, y + 6);
  if (collapsed) return g;
  if (!rows.length) return g + TX(x + 14, y + 34 + 20, t('scene.files.none'), SIZE.text, 'start', K.ink2);
  const tap = spec.tap?.rows || {}, marks = spec.marks || {}, notes = spec.scmNotes || {};
  rows.slice(0, 3).forEach((e, i) => {
    const ry = y + 34 + i * rowH, col = e.code === 'D' ? K.bad : K.ink;
    const [file, ...rest] = spec.rowLabels?.[e.path] ? t(spec.rowLabels[e.path]).split(' - ') : [e.path];
    // строка-цель тапа - единственное жёлтое на экране (03.4), после тапа остаётся подсвеченной: файл открыт
    let row = (marks[e.path] || tap[e.path] ? SK(rr(x + 8, ry - 2, SCM_W - 16, 28, 6), K.pinf, W3) : '') +
      SK(rr(x + 12, ry, 24, 24, 5), K.paper, W2, col) + TX(x + 24, ry + 18, e.code, SIZE.text, 'middle', col, 'b') + MT(x + 44, ry + 18, file, SIZE.mono);
    const fx = x + 44 + file.length * 10.8 + 8;
    if (rest.length) row += TX(fx, ry + 18, '- ' + rest.join(' - '), SIZE.text, 'start', K.ink2);
    if (notes[e.path]) row += HT(x + SCM_W - 16, ry + 20, t(notes[e.path]), SIZE.hand, 'end', K.ink2);
    if (spec.discard) row += undoIcon(x + SCM_W - 34, ry + 2);
    g += tap[e.path] ? `<g class="tap${marks[e.path] ? ' used' : ' pulse'}" data-tap="${tap[e.path]}" role="button" tabindex="0" aria-label="${esc(e.code + ' ' + e.path)}">${row}<rect x="${x + 4}" y="${ry - 12}" width="${SCM_W - 8}" height="52" style="fill:transparent"/></g>` : row;
  });
  if (hasU) g += TX(x + 14, y + 34 + Math.min(rows.length, 3) * rowH + 18, t(spec.legendU), SIZE.text, 'start', K.ink2);
  return g;
}

// ---------- две рамки телефона "до / после" (03.6) ----------
// Страница рисуется по файлу: с meta viewport - по ширине экрана; без неё - браузер телефона раскладывает её на ~980 px и ужимает
// (MDN, Apple; фактчек 28.11): та же страница в углу, в разы мельче. Текста внутри страницы нет: только бруски и кнопка (кегли гейта).
// spec.before - состояние левой рамки, state - правой; spec.open - правая рамка показана (после нажатия), сжатие 400 мс.
export const PHONES_W = 300;
function phonePage(x, y, w, h, site, scale) {
  const s = scale, px = x + 8, py = y + 18;
  const body = SK(rr(px, py, (w - 16) * 1, 12, 3), K.ink2, W3) + SK(rr(px + (w - 16) * .15, py + 26, (w - 16) * .7, 24, 7), K.site, W2) +
    LN(`M${px} ${py + 64} H${px + (w - 16) * .8} M${px} ${py + 76} H${px + (w - 16) * .6}`, K.mute, W3);
  if (s === 1) return body;
  return `<g class="ev ph-shrink" style="transform-origin:${px}px ${py}px"><g transform="translate(${px} ${py}) scale(${s}) translate(${-px} ${-py})">${body}</g></g>`;
}
export function phones(x, F, spec, stBefore, stAfter, t) {
  const w = 74, h = 112, y = F - 34 - h, labels = spec.phoneLabels || [];
  let g = '';
  [[x + 30, stBefore, true], [x + PHONES_W - 30 - w, stAfter, !!spec.open]].forEach(([fx, st, on], i) => {
    g += SK(rr(fx, y, w, h, 14), K.paper, W2) + LN(`M${fx + w / 2 - 10} ${y + 8} H${fx + w / 2 + 10}`, K.ink, W3);
    if (on && st) { const site = siteOf(st.work); g += phonePage(fx, y, w, h, site, site.viewport ? 1 : 0.38); }
    if (labels[i]) g += HT(fx + w / 2, F - 6, t(labels[i]), SIZE.hand, 'middle', K.ink);
  });
  return g;
}

// ---------- diff строками (03.4, 03.5, 03.7): HTML, а не SVG - длинные строки переносятся, каждая группа строк - кнопка ----------
// spec.diff: {file, taps: [{id, match}]} - изменённые строки, где есть match, - одна цель тапа (соседние строки группы - одна кнопка).
// Сравнение - файл в последнем коммите против файла в папке (diffLines движка), с контекстом. spec.marks {id} - найдено (жёлтым).
export function diffRows(state, file, opt = {}) {
  if (!state) return [];
  const h = G.headHash(state);
  // opt.commit: последний коммит против своего родителя (06.5: что поменял revert); иначе последний коммит против папки
  const [a, b] = opt.commit && h ? [state.commits[state.commits[h].parents[0]]?.tree[file], state.commits[h].tree[file]] : [h ? state.commits[h].tree[file] : undefined, state.work[file]];
  return G.diffLines(a ?? '', b ?? '').map((l) => ({ op: l.op, text: l.text.replace(/\n$/, '') }));
}
export function diffView(spec, state, t, opt = {}) {
  const d = spec.diff, rows = diffRows(state, d.file, { commit: d.commit }), taps = d.taps || [], marks = spec.marks || {};
  const changed = rows.some((r) => r.op !== ' ');
  const line = (r) => `<span class="dv-l dv-${r.op === '-' ? 'del' : r.op === '+' ? 'add' : 'ctx'}"><span class="dv-s" aria-hidden="true">${r.op === ' ' ? '' : r.op === '-' ? '-' : '+'}</span><span class="dv-t">${esc(r.text)}</span></span>`;
  let body = '';
  if (!changed) body = `<p class="dv-none">${esc(t('scene.diff.none'))}</p>`;
  else {
    let i = 0;
    while (i < rows.length) {
      const r = rows[i], grp = r.op !== ' ' && taps.find((x) => r.text.includes(x.match));
      if (!grp) { body += line(r); i++; continue; }
      let j = i; const part = [];
      while (j < rows.length && rows[j].op !== ' ' && rows[j].text.includes(grp.match)) part.push(rows[j++]);
      const lab = part.map((p) => (p.op === '-' ? '- ' : '+ ') + p.text).join('; ');
      body += `<button type="button" class="dv-tap${marks[grp.id] ? ' found' : ' pulse'}" data-tap="${grp.id}" aria-label="${esc(lab)}">${part.map(line).join('')}</button>`;
      i = j;
    }
  }
  return `<div class="strip dv sk" role="group" aria-label="${esc(opt.aria || t('scene.diff.aria'))}"><p class="dv-h mono">${esc(d.file)}${d.commit && state ? ` <span class="chip-n">${esc(G.headHash(state))}</span>` : ''}</p><div class="dv-b">${body}</div></div>`;
}

// ---------- окно плана агента (06.6, 06.8, proverka): HTML, строки "команда - что делает"; слова и строки - цели тапа ----------
// spec.plan: {head, foot, lines: [{text, tap?, words?: [{match, tap, pop}]}], hashOf, gray, stop}
// text - "git reset --hard {hash} - вернуть ..."; {hash} - номер коммита с сообщением t(hashOf) в состоянии мира.
// words: подстрока команды - кнопка, после тапа (spec.marks[tap]) под окном раскрывается её пояснение pop (поповер в потоке, кнопки не накрывает).
// tap у строки: строка целиком - кнопка; spec.marks[tap] - строка зачёркнута с пометкой stop ("стоп"), повторный тап снимает (runtime, toggle).
export function planView(spec, state, t, opt = {}) {
  const p = spec.plan, marks = spec.marks || {};
  const hc = p.hashOf && state ? Object.keys(state.commits).find((h) => state.commits[h].message.split('\n')[0] === t(p.hashOf)) : '';
  let pops = '';
  const lines = p.lines.map((l, i) => {
    const full = t(l.text).replace('{hash}', hc || ''), cut = full.indexOf(' - '), cmd = cut < 0 ? full : full.slice(0, cut), desc = cut < 0 ? '' : full.slice(cut);
    let c = esc(cmd);
    for (const w of l.words || []) {
      c = c.replace(esc(w.match), `<button type="button" class="plan-w${marks[w.tap] ? ' found' : ' pulse'}" data-tap="${w.tap}">${esc(w.match)}</button>`);
      pops += `<p class="plan-pop"${marks[w.tap] ? '' : ' hidden'}><b class="mono">${esc(w.match)}</b> ${esc(t(w.pop))}</p>`;
    }
    const body = `<span class="plan-n">${i + 1}.</span><span class="plan-t"><span class="mono">${c}</span>${esc(desc)}</span>`;
    if (l.tap) return `<li><button type="button" class="plan-line${marks[l.tap] ? ' struck' : ' pulse'}" data-tap="${l.tap}" aria-pressed="${!!marks[l.tap]}">${body}${marks[l.tap] ? `<span class="plan-stop">${esc(t(p.stop))}</span>` : ''}</button></li>`;
    return `<li class="plan-line">${body}</li>`;
  }).join('');
  return `<div class="strip plan sk" role="group" aria-label="${esc(opt.aria || t('scene.plan.aria'))}"><p class="plan-h">${esc(t(p.head))}</p><ol class="plan-l">${lines}</ol><p class="plan-f">${esc(t(p.foot))}</p>${pops}</div>`;
}
// ---------- полосы "где лежит правка" (06.9): три строки, место - откат ----------
export function bandsView(spec, t, opt = {}) {
  return `<div class="strip bands sk" role="group" aria-label="${esc(opt.aria || '')}">${spec.bands.map((id, i) => `<p class="band band-${i}">${esc(t(id))}</p>`).join('')}</div>`;
}

// ---------- полоса мира ----------
// spec: {show:[...], hero, agent, labels:{<message>: textId}, legend, tap:{sheets|files|book|graph|chat}, ghost, bubble,
//        word, tag, bookLines, bookWrite, bookRule, bookWide, bookPrimary, base, stamp, sheets, open, duo...}
const WIDTH = { trio: 420, hero: 100, hero2: 100, agent: 78, laptop: 196, desk: 76, files: 168, book: 78, chat: 100, papers: PAPERS.w, css: CSS_W, finder: FINDER_W, copies: COPIES_W, scm: SCM_W, phones: PHONES_W };
export function worldStrip(spec, state, t, opt = {}) {
  if (spec.diff) return diffView(spec, state, t, opt);
  if (spec.plan) return planView(spec, state, t, opt);
  if (spec.bands) return bandsView(spec, t, opt);
  if (spec.duo) {
    const H = duoHeight(spec);
    return `<svg class="strip" viewBox="0 0 ${STRIP.w} ${H}" role="img" aria-label="${esc(opt.aria || '')}">${duo(spec, t, H, opt)}</svg>`;
  }
  const parts = spec.show || [];
  const base = spec.base || null;
  const commits = (state ? commitsOf(state, { traces: spec.traces }) : []).map((c) => ({ ...c, fresh: !c.trace && !!base && !base.hashes.includes(c.hash) }));
  const nMain = commits.filter((c) => !c.branch).length;
  const hasBranch = commits.some((c) => c.branch);
  const step = spec.step || (spec.word ? 80 : 66);        // spec.step - своя ширина шага (proverka 06: граф и список файлов в одной полосе); со словом "коммит" и номером точки шире (01.8)
  const pending = base && !parts.includes('desk') && !spec.growOnly; // листы рисуются у графа, а не на столе (01.9); growOnly (06: revert, push) - точка растёт без листов
  const width = (k) => {
    if (k === 'graph') { const gw = graphWidth(nMain, { ghost: spec.ghost, branches: hasBranch, step }); return pending ? Math.max(gw, 214) : gw; }
    if (k === 'book' && spec.bookLines) return spec.bookWide ? BOOK_W.wide : BOOK_W.open;
    return WIDTH[k];
  };
  const total = parts.reduce((s, k) => s + width(k), 0) + 8 * (parts.length - 1);
  if (total > STRIP.w) throw new Error(`полоса мира шире ${STRIP.w}: ${parts.join('+')} = ${total}`);
  // облако GitHub над графом (06): полоса выше, линия ниже; облако над миниатюрой (06.1) - тоже
  const cloudG = !!spec.cloud && parts.includes('graph'), cloudL = !!spec.cloudTop && parts.includes('laptop');
  const H = parts.includes('papers') ? papersHeight(spec, state, t) : cloudG ? 200 : cloudL ? 214 : STRIP.h;
  const F = H - 8, tap = spec.tap || {};
  const xs = {}; parts.reduce((x, k) => { xs[k] = x; return x + width(k) + 8; }, 0);
  const fresh = commits.some((c) => c.fresh);
  let g = parts.join() === 'trio' ? '' : LN(`M0 ${F} Q${STRIP.w / 2} ${F - 3} ${STRIP.w} ${F + 1}`, K.ink, W3); // у трио земля своя под каждым
  for (const k of parts) {
    const x = xs[k], w = width(k);
    if (k === 'hero') {
      const h = `<g transform="translate(${x + 50} ${F}) scale(.6)">${heroSvg(spec.hero + (opt.focus ? ':boil' : ''))}</g>`;
      g += tap.hero ? `<g class="tap pulse" data-tap="${tap.hero}" role="button" tabindex="0" aria-label="${esc(opt.aria || '')}">${h}<rect x="${x}" y="${F - 140}" width="${w}" height="140" style="fill:transparent"/></g>` : h;
    }
    if (k === 'trio') { // три типажа рядом, тап по каждому - миниатюра его сайта утром (01.9)
      (spec.trio || []).forEach((h, i) => {
        const cx = x + 70 + i * 140, label = t(h.label), lines = label.length > 12 ? label.replace(/ (\S+)$/, '\n$1').split('\n') : [label];
        const gy = F - 30 - (lines.length - 1) * 24;
        const inner = LN(`M${cx - 56} ${gy + 2} Q${cx} ${gy} ${cx + 56} ${gy + 3}`, K.ink, W3) + `<g transform="translate(${cx} ${gy}) scale(.55)">${heroSvg(h.hero)}</g>` +
          lines.map((l, j) => HT(cx, F - 6 - (lines.length - 1 - j) * 24, l, SIZE.hand)).join('');
        g += `<g class="tap" data-tap="peek" data-state="${h.state}" role="button" tabindex="0" aria-label="${esc(label)}">${inner}<rect x="${cx - 68}" y="0" width="136" height="${F}" style="fill:transparent"/></g>`;
      });
    }
    if (k === 'agent') g += `<g transform="translate(${x + 40} ${F}) scale(.55)">${heroSvg(spec.agent)}</g>`;
    if (k === 'hero2') g += `<g transform="translate(${x + 50} ${F}) scale(-.6 .6)">${heroSvg(spec.hero2)}</g>`; // второй герой смотрит влево, к центру
    if (k === 'finder') g += finder(x, F, spec, t);
    if (k === 'copies') g += copies(x, F, spec, t, opt.states);
    if (k === 'scm') g += scmPanel(x, F, spec, state, t);
    if (k === 'phones') g += phones(x, F, spec, opt.states?.[spec.before] || null, state, t);
    if (k === 'laptop') {
      const ly = cloudL ? 72 : 18;
      if (cloudL) g += `<g class="cloud">${cloudShape(x + 40, x + 156, 4)}${HT(x + 98, 40, t(spec.cloudTop === true ? 'scene.github' : spec.cloudTop), SIZE.hand, 'middle', K.ink2)}</g>`;
      g += laptop(x + 10, ly, state ? siteOf(state.work) : { empty: true }, { taps: tap.site, marks: spec.marks });
    }
    if (k === 'desk') g += sheets(x, F, state ? changesOf(state).length : 0, { tap: tap.sheets, label: t('scene.sheets.aria') });
    if (k === 'papers') {
      const labels = spec.labels || {};
      const cs = commits.map((c) => ({ ...c, label: labels[c.message] ? t(labels[c.message]) : '' }));
      g += papers(x, F, spec, state, t, { commits: cs, head: state ? G.headHash(state) : null, tap: true });
    }
    if (k === 'graph') {
      const labels = spec.labels || {};
      // spec.word: на точках слово ("коммит") и номер серым (01.8); иначе подписи-слова утро/вечер
      const labOf = (c) => labels[c.message] || (c.revertOf && labels['@revert']); // revert - общая подпись ("отмена")
      const cs = commits.map((c) => ({ ...c, label: spec.word || (labOf(c) ? t(labOf(c)) : ''), hashLabel: spec.word ? c.hash : '' }));
      // облако: точки линии, которые уже лежат на GitHub (предки origin/main); grew - отправка была этим ходом (base.origin другой)
      let cloud = null;
      const tip = state?.remoteRefs?.['origin/main'];
      if (cloudG && tip) {
        const idx = cs.map((c, i) => (!c.branch && !c.trace && G.isAncestor(state, c.hash, tip) ? i : -1)).filter((i) => i >= 0);
        if (idx.length) cloud = { from: idx[0], to: idx[idx.length - 1], label: t('scene.github'), grew: !!base && base.origin !== undefined && base.origin !== tip && G.isAncestor(state, base.origin || tip, tip) };
      }
      const hl = new Set(Object.keys(spec.marks || {}).filter((k) => spec.marks[k] && /^commit\./.test(k)).map((k) => cs.find((c) => c.message.split('\n')[0] === t(k))?.hash).filter(Boolean));
      const tapDots = {};
      for (const [k, id] of Object.entries(tap.dots || {})) { const c = k === '@head' ? cs.find((x) => x.hash === G.headHash(state)) : cs.find((x) => x.message.split('\n')[0] === t(k)); if (c) tapDots[c.hash] = id; }
      const gx = x, gy = spec.word ? 78 : cloudG ? 108 : 92;
      const nowN = state ? changesOf(state).length : 0, anchor = [gx + 30 + step + 34, gy - 6];
      let sheetsOpt = null;
      if (base && fresh && base.sheets && !spec.growOnly) sheetsOpt = parts.includes('desk') ? { n: base.sheets, from: [xs.desk, F], desk: true, delay: 134 } : { n: base.sheets, from: anchor };
      if (spec.faintGraph) g += '<g class="faint">';
      g += graph(gx, gy, cs, { head: G.headHash(state), ghost: spec.ghost ? t(spec.ghost) : '', tap: tap.graph, step, pad: spec.word ? 38 : 30, refs: refsOf(state), sheets: sheetsOpt, stamp: spec.stamp, lineName: spec.word ? 'main' : '',
        cloud, alt: cloudG, hl, tapDots, tapUsed: spec.marks });
      if (spec.faintGraph) g += '</g>';
      if (pending && nowN) g += sheetsPending(anchor[0], anchor[1], nowN);            // листы ещё на столе
      else if (pending && !fresh && base.sheets) g += sheetsFade(anchor[0], anchor[1], base.sheets); // откат стёр: бледнеют без "сока"
    }
    if (k === 'files') g += fileList(x + 4, 34, state ? changesOf(state) : [], t, { legend: spec.legend, tap: tap.files });
    if (k === 'book') {
      g += spec.bookLines
        ? bookOpen(spec.bookWide ? x : x + 10, F, { w: spec.bookWide ? w : w - 10, lines: [t(spec.bookRule || 's.kommit.rule')], write: spec.bookWrite ? 0 : -1, open: !!spec.bookWrite, primary: !!spec.bookPrimary })
        : bookClosed(x + 8, F, 0, { tap: tap.book, label: t('scene.book.aria'), primary: spec.bookPrimary });
    }
    if (k === 'chat') g += chat(x + 6, F, { tap: tap.chat, label: t('scene.chat.aria') });
    if (k === 'css') g += cssSheet(x, F, state, t, { deleted: spec.cssDeleted, back: spec.cssBack });
  }
  if (spec.tag && parts.includes('hero')) g += heroTag(xs.hero + 50, F - 120, t(spec.tag), { appear: true });
  if (spec.bubble) g += bubble(spec.bubble.x ?? 4, spec.bubble.y ?? 4, t(spec.bubble.text), spec.bubble.tail);
  return `<svg class="strip" viewBox="0 0 ${STRIP.w} ${H}" role="img" aria-label="${esc(opt.aria || '')}">${g}</svg>`;
}

// большая сцена-заставка (хаб, /stop/, стайлгайд): герой крупно.
// opt.table - пустой стол между героями (хаб, /stop/); opt.cursor - на столе окно терминала с курсором, который не мигает (/stop/)
export function heroStage(specs, opt = {}) {
  const w = opt.w || 420, h = opt.h || 240, F = h - 10;
  const gap = w / (specs.length + 1);
  let g = LN(`M0 ${F} Q${w / 2} ${F - 3} ${w} ${F + 1}`, K.ink, W3);
  if (opt.table) {
    const tx = w / 2 - 50, ty = F - 66;
    g += SK(`M${tx} ${ty} L${tx + 100} ${ty - 2} L${tx + 102} ${ty + 8} L${tx - 2} ${ty + 9} Z`, K.paper, W2) +
      LN(`M${tx + 8} ${ty + 9} L${tx + 6} ${F} M${tx + 94} ${ty + 8} L${tx + 97} ${F}`, K.ink, W2);
    if (opt.cursor) {
      const cx = tx + 22, cy = ty - 44;
      g += SK(rr(cx, cy, 58, 42, 6), K.paper, W2) + LN(`M${cx} ${cy + 10} H${cx + 58}`, K.ink, W3) +
        P(`M${cx + 8} ${cy + 22} l6 4 l-6 4`, 'none', K.ink, W2) + `<rect x="${cx + 20}" y="${cy + 20}" width="7" height="13" style="fill:${K.ink}"/>`;
    }
  }
  specs.forEach((s, i) => {
    const sx = opt.at ? opt.at[i] : gap * (i + 1);
    g += `<g transform="translate(${f1(sx)} ${F}) scale(${opt.scale || .9})">${heroSvg(s)}</g>`;
  });
  return `<svg class="stage" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(opt.aria || '')}">${g}</svg>`;
}
