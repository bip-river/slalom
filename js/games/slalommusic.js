// Which track of the music set plays for a run (Jack's picks, 2026-12-15; core/music.js plays it).
//   a course   its run's track: Green, Blue, Black, Double black, Backcountry, Spring, whatever
//              its light (Jack took the dawn, dusk and night remixes out, 2026-12-15)
//   Today's    the track of the run it plays like
//   Open hill  its own track, the whole run: the music never changes within a run, not for the
//              day turning nor for the climb (Jack, 2026-12-15)
// Pure: game state in, a track's name out, so it can be tested in Node.
import { runOf, likeOf } from './slalomhill.js';

export const RUN_TRACKS = ['green', 'blue', 'black', 'double', 'back', 'spring'];

export function trackFor(S) {
  if (!S) return 'lodge';
  if (S.mode === 'open') return 'open';
  const r = S.mode === 'daily' ? likeOf(S.day) : runOf(S.course);
  return RUN_TRACKS[r] || 'green';
}
