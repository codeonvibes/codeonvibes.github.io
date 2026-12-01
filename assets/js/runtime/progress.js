export const DONE = 'gt:v1:done', PHRASES = 'gt:v1:phrases';
const ID = /^[a-z0-9_-]{1,40}$/;
const raw = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const parse = (s) => { if (s == null) return undefined; try { return JSON.parse(s); } catch (e) { return undefined; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function readDone() {
  const v = parse(raw(DONE));
  if (!isObj(v)) return {};
  const out = {};
  for (const [k, x] of Object.entries(v)) if (ID.test(k) && isObj(x)) out[k] = x;
  return out;
}
export function readPhrases() {
  const v = parse(raw(PHRASES));
  if (!Array.isArray(v)) return [];
  const seen = new Map();
  for (const x of v) if (isObj(x) && typeof x.ch === 'string' && ID.test(x.ch)) seen.set(x.ch, x);
  return [...seen.values()];
}
const today = () => new Date().toISOString().slice(0, 10);
export function markDone(ch, at = today()) {
  if (!ID.test(ch)) return false;
  const cur = parse(raw(DONE));
  const done = isObj(cur) ? cur : {};
  if (!isObj(done[ch])) done[ch] = { at };
  const okDone = put(DONE, done);
  const list = parse(raw(PHRASES));
  const items = Array.isArray(list) ? list : [];
  if (!items.some((x) => isObj(x) && x.ch === ch)) items.push({ ch, at });
  return put(PHRASES, items) && okDone;
}
export function readChapter(id) {
  const v = parse(raw(`gt:v1:${id}`));
  return isObj(v) && v.schema === 1 && typeof v.screenId === 'string' ? v : null;
}
