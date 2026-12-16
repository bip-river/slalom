// Which track of the music set plays for a run (Jack's picks, 2026-12-15; core/music.js plays it).
//   a course   its run's track: Green, Blue, Black, Double black, Backcountry, Spring; the courses
//              with their own light take the remixes: First Light the Dawn remix, The Cornice the
//              Dusk remix, Moonless and The Summit the Night remix
//   Today's    the track of the run it plays like (or its light's remix)
//   Open hill  its own track, the whole run: the music never changes within a run, not for the
//              day turning nor for the climb (Jack, 2026-12-15)
// Pure: game state in, a track's name out, so it can be tested in Node.
import { runOf, likeOf } from './slalomhill.js';

export const RUN_TRACKS = ['green', 'blue', 'black', 'double', 'back', 'spring'];
const LIGHT = { dawn: 'dawn', dusk: 'dusk', night: 'night', nightfall: 'night' };

export function trackFor(S) {
  if (!S) return 'lodge';
  if (S.mode === 'open') return 'open';
  if (LIGHT[S.light]) return LIGHT[S.light];
  const r = S.mode === 'daily' ? likeOf(S.day) : runOf(S.course);
  return RUN_TRACKS[r] || 'green';
}
