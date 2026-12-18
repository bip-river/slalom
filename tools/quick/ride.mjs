import * as M from '../../js/games/slalom.js';
import { LINE_BASES } from '../../js/games/slalomline.js';
import { STILLS, stillAim } from '../../js/games/slalomscore.js';
import { stripX } from '../../js/games/slalomquick.js';
export const LEAD = 14, LOOK = 6;
// p: line policy or null (hint); quick: strips; ride: steer onto the strips
export function run(c, p, quick, ride = false) {
  const T = M.newCourse(c); T.noDodge = true; if (quick) T.quick = quick;
  const base = p ? LINE_BASES[p.b] : 'line', off = p ? p.off || [] : [];
  if (base === 'tight') T.tight = true; else if (base !== 'line') T.stillHow = STILLS[base];
  const xs = [];
  for (let i = 0; i < 60 * 300 && !T.ended; i++) {
    const yi = Math.round(T.y); if (xs[yi] == null) xs[yi] = T.x;
    let tx = (base === 'line' || base === 'tight' ? M.follow(T) : stillAim(T)) + (off[T.next] || 0);
    if (ride && quick) for (const q of quick) if (T.y > q.y0 - LEAD && T.y < q.y1 - 2) {
      const y = Math.max(q.y0, Math.min(q.y1 - 1, T.y + LOOK));
      const sx = M.follow.length >= 0 ? stripX(q, y) : null;
      if (sx != null) { const k = Math.min(1, (T.y - (q.y0 - LEAD)) / LEAD); tx = tx + (sx - tx) * k; }
    }
    M.steer(T, tx); M.step(T, 1 / 60);
  }
  for (let y = 1; y < xs.length; y++) if (xs[y] == null) { let k = y + 1; while (k < xs.length && xs[k] == null) k++; if (k < xs.length && xs[y - 1] != null) for (let j = y; j < k; j++) xs[j] = xs[y - 1] + (xs[k] - xs[y - 1]) * (j - y + 1) / (k - y + 1); }
  return { time: M.total(T), clean: !!(T.ended && !T.missed && !T.falls), xs };
}
