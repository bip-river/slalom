// Which track of the music set plays for a run (Jack's picks, 2026-12-15; core/music.js plays it).
//   a course   its run's track: Green, Blue, Black, Double black, Backcountry, Spring; the courses
//              with their own light take the remixes: First Light the Dawn remix, The Cornice the
//              Dusk remix, Moonless and The Summit the Night remix
//   Today's    the track of the run it plays like (or its light's remix)
//   Open hill  follows the day as you ski: the Dawn remix at first light, its own track by day,
//              then the Dusk and Night remixes, and the Dawn remix again as the night thins
// Pure: game state in, a track's name out, so it can be tested in Node.
import { OPEN_DAY, runOf, likeOf } from './slalomhill.js';

export const RUN_TRACKS = ['green', 'blue', 'black', 'double', 'back', 'spring'];
const LIGHT = { dawn: 'dawn', dusk: 'dusk', night: 'night', nightfall: 'night' };

// The Open hill's track at gate n (the day's parts as slalomhill.js lightOpen() has them).
export function openTrack(n) {
  if (!OPEN_DAY.on) return 'open';
  const D = OPEN_DAY, len = D.glow + D.day + D.dusk + D.night + D.predawn;
  let p = ((n % len) + len) % len;
  if (p < D.glow) return 'dawn';
  p -= D.glow; if (p < D.day) return 'open';
  p -= D.day; if (p < D.dusk) return 'dusk';
  p -= D.dusk; if (p < D.night) return 'night';
  p -= D.night; return p < D.predawn / 2 ? 'night' : 'dawn';
}

export function trackFor(S) {
  if (!S) return 'lodge';
  if (S.mode === 'open') return openTrack((S.from || 0) + (S.made || 0) + (S.missed || 0));
  if (LIGHT[S.light]) return LIGHT[S.light];
  const r = S.mode === 'daily' ? likeOf(S.day) : runOf(S.course);
  return RUN_TRACKS[r] || 'green';
}
