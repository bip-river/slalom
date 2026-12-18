// What each game event feels like (Jack, 2026-12-10, "8a": "one table now, used by both").
// Each sound the game plays (core/sound.js) can name a feel.
//
// Two kinds of entry:
//   tap(f)  felt today. On an iPhone a web page has one tick, and only as a finger lifts
//           at the end of a tap (core/haptics.js), so these are the moves made by a tap
//           that set something down. The tick is the same whatever f says.
//   app(f)  felt only in an App Store build, where the phone's full set of haptics is open:
//           drags, swipes, tilt, things that happen by themselves, and the strengths below.
//
// The feels, named after the iPhone's own (UIKit feedback generators), so an App Store
// build can map them one to one:
//   light, medium, heavy, soft, rigid   a knock of that weight
//   select                              the faint click of a choice changing
//   success, warning, error             the three two- or three-pulse notifications
//
// The rules the web ticks follow, kept for the app (decided game by game, 2026-12-08): a
// tick means "that set something down". Picking up, hints and undo stay still, and a move
// that is not allowed stays still on the web; the app gives it a soft "warning".
const tap = f => [f, 'tap'];
const app = f => [f, 'app'];

// The end of a run, a refused move, and Slalom's own moments. (The arcade's table named every
// game; this app keeps only Slalom's.)
const ENDS = { win: app('success'), over: app('error'), invalid: app('warning') };

export const FEEL = {
  // count, countgo: the count-in after Retry (3, 2, 1, then GO; Jack, 2026-12-15). Today they
  // tick only where a phone can vibrate on its own (Android), not on an iPhone with no thumb down.
  slalom: { ...ENDS, gate: app('light'), skijump: app('medium'), spill: app('heavy'), count: app('light'), countgo: app('medium'),
    // animal: a Free ride's company comes, or its fox comes back (Jack, 2026-12-17)
    animal: app('light') },
};

// The sounds felt today in a game: the ones a web page can tick for.
export const tapped = game => Object.keys(FEEL[game] || {}).filter(k => FEEL[game][k][1] === 'tap');
// The feel an App Store build would play for a game's sound, or ''.
export const feelOf = (game, name) => ((FEEL[game] || {})[name] || [''])[0];
