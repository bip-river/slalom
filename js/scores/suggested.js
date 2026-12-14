// Which Score a game plays: the player's own choice for that game, else their choice made
// on the launcher, else (when PLAY_SUGGESTED says so) the game's suggested Score, else
// none (the single instrument).
//
// The choice is remembered per game: a Score picked with a game open is kept for that
// game only; a Score picked on the launcher is kept for every game the player has not
// set themselves (and is the only choice there was before per-game Scores). A game's
// own choice of "one instrument" is kept too, as ''.
//
// PLACEHOLDER PAIRINGS. Which Score suits which game is Jack's call (options first); these
// are guesses so the mechanism has something to show. Change them here, nowhere else.
export const SUGGESTED = {
  klondike: 'anthem',
  freecell: 'nocturne',
  pyramid: 'cathedral',
  golf: 'harbour',
  spider: 'parlour',
  mines: 'walnut',
  2048: 'neon',
  mahjong: 'pavilion',
  pipes: 'gardenatdusk',
  blocks: 'stack',
  labyrinth: 'pastorale',
  tictactoe: 'pizzicato',
  catmouse: 'silentpicture',
  slide: 'workshop',
  sudoku: 'blueglaze',
  nonogram: 'parlour',
  bubbles: 'fizz',
  chimes: 'snowfall',
  slalom: 'crisp',           // Slalom's own (one per course later: Jack, 2026-12-13)
  walls: 'rosewindow',
  pinball: 'clockwork',      // a placeholder: Orrery gets its own Score once it plays well
  powder: 'snowfall',
  marblerun: 'clockwork',
  escape: 'lantern',
  dominoes: 'ivory',
  checkers: 'frontporch',
  reversi: 'stillwater',
  liarsdice: 'tavern',
  hearts: 'parlour',          // a placeholder: music comes last, once Hearts plays well
  blueribbon: 'noir',
  chess: 'invention',
  go: 'stillwater',
  backgammon: 'courtyard',
};

// What a game does with its suggestion when the player has picked nothing for it
// (Jack chose 'all' on 2026-12-07, so the launcher choice now stays on the launcher):
//   'mark'  the Sound sheet marks it; nothing plays until it is tapped (0.10.0's rule)
//   'new'   it plays for a player who has never picked a Score anywhere
//   'all'   it plays wherever the player has not picked one for that game, over their
//           launcher choice
export const PLAY_SUGGESTED = 'all';     // Jack, 2026-12-07: "Play it everywhere now"

export const gameKey = game => 'opt:score:' + game;

// `get(key, fallback)` reads a stored option; `known(id)` says whether a Score exists.
export function scoreFor(game, get, known, mode = PLAY_SUGGESTED) {
  const ok = id => (id === '' || known(id) ? id : null);
  if (game) {
    const own = get(gameKey(game), null);
    if (typeof own === 'string' && ok(own) != null) return own;
  }
  const global = get('opt:score', '');
  const picked = typeof global === 'string' && known(global) ? global : '';
  const hint = game && SUGGESTED[game] && known(SUGGESTED[game]) ? SUGGESTED[game] : '';
  if (hint && (mode === 'all' || (mode === 'new' && !picked && !get('opt:scored', false)))) return hint;
  return picked;
}

// Where a choice is kept: with a game open, for that game; on the launcher, for all.
export function keyFor(game) { return game ? gameKey(game) : 'opt:score'; }
