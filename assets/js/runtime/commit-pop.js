import { fillVars } from './rules.js';

const cmpC = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
export function popLines(spec, tree, hash, t, world) {
  const out = [{ text: fillVars(t(spec.files), { files: Object.keys(tree).sort(cmpC).join(', ') }) }];
  const body = spec.file ? tree[spec.file] : undefined;
  if (body != null) {
    const km = world?.keyMark, revoked = !!(km?.revoked && body.includes(t(km.secret)));
    out.push({ text: body.replace(/\n$/, ''), cls: 'mono pop-key' + (revoked ? ' revoked' : '') });
    if (revoked) out.push({ text: t(km.note || 'scene.key.revoked'), cls: 'note' });
  }
  if (hash) out.push({ text: hash, cls: 'chip-n' });
  return out;
}
