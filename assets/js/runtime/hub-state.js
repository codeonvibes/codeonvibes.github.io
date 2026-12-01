export function stateOf(cfg, { done = {}, progress = null } = {}) {
  const chs = cfg.chapters || [], ch = chs.find((c) => c.id === cfg.chapter);
  if (!ch) return { name: 'new' };
  if (done[ch.id]) {
    const next = chs.find((c) => c.id !== ch.id && !done[c.id]);
    return next ? { name: 'next', next } : { name: 'allDone' };
  }
  if (progress && typeof progress.screenId === 'string') {
    if (progress.contentRev !== ch.rev) return { name: 'updated' };
    const i = ch.ids.indexOf(progress.screenId);
    if (i >= 0) return { name: 'started', k: i + 1, m: ch.ids.length, screen: progress.screenId };
    return { name: 'updated' };
  }
  return { name: 'new' };
}
