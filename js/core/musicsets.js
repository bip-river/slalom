// The music sets (Jack, 2026-12-15): recorded Scores made in Suno, one track for each place in
// the game. Made by tools from the WAVs on Jack's Mac (thread "Add Snow Pop music to Slalom"):
// each track is its intro, played once, then a loop with no gap: [loopStart, loopEnd, bpm, a beat],
// in seconds into the file, the join smoothed over 80 ms (tools/music/ cuts them). Medals have
// no music of their own (Jack, 2026-12-15: the stings and the Summit finale went).
//   lodge   as the app opens, until the first run (menus and pages only turn the run's track down)
//   green, blue, black, double, back, spring   each run's courses, whatever their light
//           (Today's course: the run it's like)
//   open    the Open hill, the whole run (the dawn, dusk and night remixes went, 2026-12-15)
// key: how far the game's own notes (the single instrument's five, D major) move to sit in the
// track's key, in semitones (a minor key takes its relative major's five notes).
export const TRACKS = ['lodge', 'green', 'blue', 'black', 'double', 'back', 'spring', 'open'];
// One set now (Jack, 2026-12-19: one music; Alpine Jet Set went).
export const SETS = {
  snowpop: {
    name: 'Snow Pop', hint: 'Bright electro-pop',
    loops: { lodge: [45.07, 144.24, 96.83, 45.07], green: [38.27, 137.14, 116.46, 38.27], blue: [35.67, 127.04, 126.09, 35.67], black: [34.5513, 105.134, 136.01, 34.5513], double: [30.221, 109.4771, 144.88, 30.0678], back: [98.847, 158.1267, 100.53, 99.1099], spring: [37.175, 138.8548, 113.27, 37.3295], open: [36.0142, 83.9985, 120.02, 36.0142] },
    key: { lodge: 5, green: 5, blue: -5, black: -4, double: -2, back: 5, spring: 3, open: 5 },
  },
};
export const DEFAULT_SET = 'snowpop';
