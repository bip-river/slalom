// The music sets (Jack, 2026-12-15): recorded Scores made in Suno, one track for each place in
// the game. Made by tools from the WAVs on Jack's Mac (thread "Add Snow Pop music to Slalom"):
// each track is its intro, played once, then a loop with no gap: [loopStart, loopEnd, bpm, a beat],
// in seconds into the file, the join smoothed over 80 ms (tools/music/ cuts them). Stings are the last bars of the Summit
// finale, one for each medal (1 bronze to 4 Diamond); the whole finale plays once.
//   lodge   menus, the trail map, Settings, guides, stats
//   green, blue, black, double, back, spring   each run's courses (Today's course: the run it's like)
//   open    the Open hill by day; dawn, dusk, night its remixes, which also play on First Light,
//           The Cornice, Moonless and The Summit
// key: how far the game's own notes (the single instrument's five, D major) move to sit in the
// track's key, in semitones (a minor key takes its relative major's five notes).
export const TRACKS = ['lodge', 'green', 'blue', 'black', 'double', 'back', 'spring', 'open', 'dawn', 'dusk', 'night'];
export const SETS = {
  snowpop: {
    name: 'Snow Pop', hint: 'Bright electro-pop',
    loops: { lodge: [45.07, 144.24, 96.83, 45.07], green: [38.27, 137.14, 116.46, 38.27], blue: [35.67, 127.04, 126.09, 35.67], black: [34.5513, 105.134, 136.01, 34.5513], double: [30.221, 109.4771, 144.88, 30.0678], back: [98.847, 158.1267, 100.53, 99.1099], spring: [37.175, 138.8548, 113.27, 37.3295], open: [36.0142, 83.9985, 120.02, 36.0142], dawn: [42.0049, 133.3191, 126.13, 42.0049], dusk: [34.9925, 105.5769, 136.05, 34.9925], night: [30.221, 109.4771, 144.88, 30.0678] }, // night.mp4 is Double black's loop until a new Night remix take
    key: { lodge: 5, green: 5, blue: -5, black: -4, double: -2, back: 5, spring: 3, open: 5, dawn: -5, dusk: -4, night: -2 },
    stings: { 1: 3.17, 2: 5.5, 3: 7.82, 4: 14.79 },
    finale: 56,
  },
  // A stand-in (Jack's pick 7a): round 1's takes, all in G, until the new Alpine Jet Set round
  // arrives. Then these files are replaced and it becomes the default (DEFAULT_SET).
  jetset: {
    name: 'Alpine Jet Set', hint: '1960s ski-film jazz-pop', draft: true,
    loops: { lodge: [11.54, 106.0373, 91.43, 11.54], green: [13.79, 121.0493, 89.47, 13.79], blue: [43.37, 133.2913, 128.14, 43.37], black: [42.79, 155.9027, 135.81, 42.79], double: [71.77, 171.8307, 91.2, 71.77], back: [57.49, 169.054, 94.62, 57.49], spring: [12.54, 100.3567, 109.34, 12.54], open: [48.72, 148.5547, 125.05, 48.72], dawn: [29.74, 127.2527, 128.0, 29.74], dusk: [23.17, 151.6, 134.58, 23.17], night: [23.96, 147.118, 81.88, 23.96] },
    key: { lodge: 5, green: 5, blue: 5, black: 5, double: 5, back: 5, spring: 5, open: 5, dawn: 5, dusk: 5, night: 5 },
    stings: { 1: 2.7, 2: 4.68, 3: 7.65, 4: 13.82 },
    finale: 72.6,
  },
};
export const DEFAULT_SET = 'snowpop';
