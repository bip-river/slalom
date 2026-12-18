// A headless run for placing quick lines (place.mjs): the hint line (p null) or a fastest-line
// policy p, on course c with strips `quick` laid, easing onto them as the game's fastest line
// does when `ride` (rideAim). Returns { time, clean, xs: x at each whole unit down }.
import * as M from '../../js/games/slalom.js';
import { LINE_BASES } from '../../js/games/slalomline.js';
import { STILLS, stillAim } from '../../js/games/slalomscore.js';
import { rideAim } from '../../js/games/slalomquick.js';
export function run(c, p, quick, ride = false) {
  const T = M.newCourse(c); T.noDodge = true; if (quick && quick.length) T.quick = quick;
  const base = p ? LINE_BASES[p.b] : 'line', off = p ? p.off || [] : [];
  if (base === 'tight') T.tight = true; else if (base !== 'line') T.stillHow = STILLS[base];
  const xs = [];
  for (let i = 0; i < 60 * 300 && !T.ended; i++) {
    const yi = Math.round(T.y); if (xs[yi] == null) xs[yi] = T.x;
    let tx = (base === 'line' || base === 'tight' ? M.follow(T) : stillAim(T)) + (off[T.next] || 0);
    if (ride) tx = rideAim(T, tx);
    M.steer(T, tx); M.step(T, 1 / 60);
  }
  // (a fast frame can skip a whole unit: filled in between)
  for (let y = 1; y < xs.length; y++) if (xs[y] == null) { let k = y + 1; while (k < xs.length && xs[k] == null) k++; if (k < xs.length && xs[y - 1] != null) for (let j = y; j < k; j++) xs[j] = xs[y - 1] + (xs[k] - xs[y - 1]) * (j - y + 1) / (k - y + 1); }
  return { time: M.total(T), clean: !!(T.ended && !T.missed && !T.falls), xs };
}
