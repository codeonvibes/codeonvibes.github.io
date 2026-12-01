import * as G from '../engine/git-sim.js';
import { envMessage } from '../ds/envelope.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const cmpC = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const filesOf = (s, h) => { const c = s.commits[h], par = c.parents[0] ? s.commits[c.parents[0]].tree : {}; return [...new Set([...Object.keys(c.tree), ...Object.keys(par)])].filter((p) => c.tree[p] !== par[p]).sort(cmpC); };

export function makeEnvelope({ D, t, getP, save, track, reduced }) {
  const live = (m) => Object.values(m.worlds).find((w) => w.live)?.liveState || null;
  const setLive = (m, s) => { for (const w of Object.values(m.worlds)) if (w.live) w.liveState = s; };
  const commitSet = (s, files, msg) => { let r = G.add(s, files); if (!r.ok) return s; r = G.commit(r.state, { message: msg }); return r.ok ? r.state : s; };
  const startOf = (sc) => {
    const e = sc.envelope, s = D.states[e.from];
    if (!e.fromProgress) return s;
    const P = getP(), files = Array.isArray(P.envelope) && P.envelope.length ? P.envelope : e.default;
    return commitSet(s, files, t(e.message));
  };
  const firstAfter = (sc, s) => {
    const base = new Set(Object.keys(D.states[sc.envelope.from].commits));
    return G.logOf(s, 'HEAD').filter((c) => !base.has(c.hash)).sort((a, b) => a.time - b.time)[0] || null;
  };
  const caseOf = (sc, s) => {
    const first = firstAfter(sc, s);
    if (!first) return null;
    const inFirst = (p) => first.tree[p] === s.work[p] && D.states[sc.envelope.from].commits[G.headHash(D.states[sc.envelope.from])]?.tree[p] !== s.work[p];
    return (sc.envelope.cases || []).find((c) => Object.entries(c.when || {}).every(([p, v]) => inFirst(p) === v)) || null;
  };

  function enter(sc, m) {
    if (!sc.envelope || m.envInit) return;
    m.envInit = true;
    setLive(m, startOf(sc));
  }
  function sync(sc, m) {
    const e = sc.envelope;
    if (!e) return;
    m.done = m.done.filter((k) => !/^env:(ok|c:|fixed:)/.test(k));
    const s = live(m);
    if (!s || (e.after && !m.done.includes(e.after))) return;
    const h = G.headHash(s), tr = h ? s.commits[h].tree : {};
    if (e.need && e.need.every((p) => tr[p] === s.work[p])) m.done.push('env:ok');
    const c = caseOf(sc, s);
    if (c) {
      m.done.push('env:c:' + c.id);
      if (c.fixed && h !== firstAfter(sc, s).hash && m.done.includes('env:ok')) m.done.push('env:fixed:' + c.id);
    }
  }
  function op(sc, m, kind, path) {
    const s = live(m);
    if (!s) return null;
    if (kind === 'add') return G.add(s, [path]);
    if (kind === 'remove') return G.restore(s, [path], { staged: true });
    const w = Object.values(m.worlds).find((x) => x.live && x.env);
    return G.commit(s, { message: t(w ? envMessage(w.env, s) : sc.envelope.message) });
  }
  function tap(sc, sec, m, el, redraw) {
    const [kind, ...rest] = el.dataset.env.split(':'), path = rest.join(':');
    if (Object.values(m.worlds).some((w) => w.live && w.locked)) return;
    const r = op(sc, m, kind, path);
    if (!r || !r.ok) return;
    m.stack.push({ worlds: clone(m.worlds), done: [...m.done], won: !!m.won, env: true });
    setLive(m, r.state);
    const key = kind === 'commit' ? 'env:commit' : `env:${kind}:${path}`;
    if (!m.done.includes(key)) m.done.push(key);
    if (kind === 'commit') {
      m.won = true;
      if (sc.envelope.once) for (const w of Object.values(m.worlds)) if (w.live) w.locked = true;
      const g = sc.envelope.grid;
      if (g) {
        const P = getP(), files = filesOf(r.state, G.headHash(r.state));
        P.envelope = files;
        P.grids ||= {};
        if (!P.grids[g.key]) P.grids[g.key] = files.join() === [...g.right].sort(cmpC).join() ? '■' : '□';
        save();
      }
    }
    const focusKey = el.dataset.env;
    redraw(m);
    (sec.querySelector(`[data-env="${focusKey}"]:not([disabled])`) || sec.querySelector('[data-env="commit"]:not([disabled])') || sec.querySelector('[data-env]:not([disabled])'))?.focus({ preventScroll: true });
    track('move', { screen: sc.id, move: key });
  }
  function back(sc, m) {
    const e = sc.envelope;
    if (!e?.resetBack || m.stack[m.stack.length - 1]?.env) return false;
    const s = live(m), base = D.states[e.from];
    if (!s || G.headHash(s) === G.headHash(base)) return false;
    const r = G.reset(s, 'HEAD~1', 'mixed');
    if (!r.ok) return false;
    setLive(m, r.state);
    track('step_back', { screen: sc.id, reset: true });
    return true;
  }
  function solve(sc, sec, m, fresh, redraw) {
    const e = sc.envelope;
    m.worlds = fresh(sc).worlds; m.done = []; m.stack = []; m.envInit = false;
    enter(sc, m);
    let s = live(m);
    for (const p of e.solution) { const r = G.add(s, [p]); if (r.ok) s = r.state; }
    setLive(m, s);
    for (const p of e.solution) m.done.push('env:add:' + p);
    redraw(m);
    const go = () => { const b = sec.querySelector('[data-env="commit"]'); if (b && !b.disabled) tap(sc, sec, m, b, redraw); };
    if (reduced()) go(); else setTimeout(go, 500);
    track('solution', { screen: sc.id });
  }
  return { enter, sync, tap, back, solve, live };
}
