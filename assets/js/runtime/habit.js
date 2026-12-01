import { store } from './common.js';
const KEY = 'gt:v1:ch01.habit';
export const get = () => { const v = store.get(KEY) ?? store.get('gt:v1:ch01')?.ask; return Number.isInteger(v) && v >= 0 && v < 4 ? v : null; };
export const save = (v) => { if (Number.isInteger(v)) store.set(KEY, v); };
export function sync(sec) {
  const v = get();
  sec.querySelectorAll('[data-habit-line]').forEach((p) => { p.hidden = +p.dataset.habitLine !== v; });
  sec.querySelectorAll('[data-habit-ask]').forEach((d) => { d.hidden = v != null; });
  sec.querySelectorAll('[data-habit-was]').forEach((p) => { p.hidden = +p.dataset.habitWas !== v; });
}
export function pick(sec, v) { if (get() == null) save(v); sync(sec); }
