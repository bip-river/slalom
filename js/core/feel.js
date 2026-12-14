// What each game event feels like, for every game, in one table (Jack, 2026-12-10, "8a":
// "one table now, used by both"). Each sound a game plays (core/sound.js) can name a feel.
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

// Shared by most games: the end of a game, and a refused move.
const ENDS = { win: app('success'), over: app('error'), invalid: app('warning') };
const CARDS = { ...ENDS, deal: app('soft') };

export const FEEL = {
  klondike: { ...CARDS, card: tap('light'), home: tap('medium'), flip: tap('light'), draw: tap('light'), gather: tap('soft'), water: tap('soft') },
  freecell: { ...CARDS, card: tap('light'), home: tap('medium') },
  pyramid: { ...CARDS, pair: tap('medium'), single: tap('medium'), draw: tap('light'), gather: tap('soft') },
  golf: { ...CARDS, chain: tap('light'), draw: tap('light') },
  spider: { ...CARDS, card: tap('light'), flip: tap('light'), draw: tap('light'), clear: app('success') },
  mines: { ...ENDS, dig: tap('light'), clear: tap('medium'), boom: tap('heavy'), flag: tap('rigid'), unflag: tap('soft') },
  2048: { ...ENDS, slide: app('light'), merge: app('medium') },
  mahjong: { ...CARDS, match: tap('medium') },
  pipes: { ...ENDS, lay: tap('light'), flow: app('soft'), clear: app('success') },
  blocks: { ...ENDS, turn: tap('select'), land: app('medium'), rows: app('heavy'), level: app('success') },
  labyrinth: { ...ENDS, roll: app('select'), knock: app('rigid'), drop: app('heavy') },
  pinball: { ...ENDS, plunge: tap('medium'), bumper: app('rigid'), sling: app('light'), target: app('medium'), bank: app('success'), climb: app('medium'), loop: app('medium'), drain: app('heavy'), tilt: app('error'), saved: app('soft'), chart: app('success') },
  tictactoe: { ...ENDS, mark: tap('medium'), reply: app('soft') },
  catmouse: { ...ENDS, scurry: app('select'), push: tap('medium'), pen: tap('heavy') },
  slide: { ...ENDS, shift: app('light') },
  sudoku: { ...ENDS, digit: tap('light') },
  nonogram: { ...ENDS, stitch: tap('light'), tack: tap('soft') },
  bubbles: { ...ENDS, shoot: tap('light'), pop: app('medium'), clear: app('success') },
  chimes: { ...ENDS, chime: app('light'), paddle: app('soft'), miss: app('heavy'), encore: app('success'), extra: app('medium') },
  slalom: { ...ENDS, gate: app('light'), skijump: app('medium'), spill: app('heavy') },
  walls: { ...ENDS, set: app('light'), fence: app('medium'), crack: app('warning'), cleared: app('success') },
  powder: { ...ENDS, carve: app('soft'), close: app('rigid'), milepost: app('medium') },
  marblerun: { ...ENDS, stud: app('select'), bump: app('rigid'), ring: app('medium'), clear: app('success') },
  escape: { ...ENDS, key: app('light'), door: app('medium'), lever: app('soft'), locked: app('warning'), stairs: app('success') },
  dominoes: { ...ENDS, deal: app('soft'), domino: tap('medium'), draw: tap('light') },
  checkers: { ...ENDS, step: tap('light'), jump: tap('medium'), crown: tap('heavy') },
  liarsdice: { ...ENDS, deal: tap('medium'), draw: tap('light') },
  hearts: { ...CARDS, trick: tap('light'), take: app('soft'), gather: app('soft') },
  chess: { ...ENDS, chess: tap('medium') },
  reversi: { ...ENDS, reversi: tap('medium') },
  go: { ...ENDS, stone: tap('medium') },
  backgammon: { ...ENDS, move: tap('light'), bear: tap('medium'), dice: app('rigid') },
  // A music toy plays no game sounds; laying a bell bar ticks by itself (haptics.tick()).
  belldrops: {},
  blueribbon: { ...ENDS, card: app('light'), home: app('medium') },
};

// The sounds felt today in a game: the ones a web page can tick for.
export const tapped = game => Object.keys(FEEL[game] || {}).filter(k => FEEL[game][k][1] === 'tap');
// The feel an App Store build would play for a game's sound, or ''.
export const feelOf = (game, name) => ((FEEL[game] || {})[name] || [''])[0];
