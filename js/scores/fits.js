// Which Scores each game offers in its Music list (Jack, 2026-12-09): its keepers first, in this
// order, then the rest under a "More" row; the hidden ones are not offered in that game at all, and a
// player's earlier choice of one gives way to the game's suggested Score. Hidden is kept for Scores
// that work against the game (too busy for hard thinking, blurring under fast taps, tiring over a
// long sitting, weak on three counts, rated very low); a weaker match goes under More.
// Worked out by tools/fit (measure.mjs, rate.mjs) and tuned on the review page; to change a game,
// change it here. The launcher offers every Score. A Score not named here for a game goes under More.
export const FITS = {
  2048: {
    keep: ['neon', 'musicbox', 'clockwork', 'stack', 'parlour', 'harbour'],
    hidden: ['cabinet', 'sunday', 'fizz', 'barndance', 'veranda', 'mesa', 'alpine', 'invention', 'ballroom', 'silentpicture', 'processional', 'cathedral', 'stillwater', 'pizzicato', 'pastorale', 'rainyday'],
  },
  klondike: {
    keep: ['anthem', 'parlour', 'gardenatdusk', 'harbour', 'stillwater', 'pond'],
    hidden: ['silentpicture', 'sunday', 'invention', 'veranda', 'cathedral', 'fizz', 'ballroom'],
  },
  freecell: {
    keep: ['nocturne', 'parlour', 'sunday', 'harbour', 'neon'],
    hidden: ['stillwater', 'invention', 'cathedral', 'rainyday', 'veranda', 'island', 'pizzicato', 'cafe', 'alpine', 'starfield', 'ballroom', 'fizz'],
  },
  pyramid: {
    keep: ['cathedral', 'parlour', 'mesa', 'processional', 'silentpicture', 'courtyard'],
    hidden: ['stillwater', 'invention', 'veranda', 'fizz', 'ballroom'],
  },
  golf: {
    keep: ['harbour', 'parlour', 'pizzicato', 'alpine', 'fizz', 'barndance'],
    hidden: ['silentpicture', 'veranda', 'sunday', 'invention', 'processional', 'starfield', 'stillwater', 'snowfall', 'cathedral'],
  },
  spider: {
    keep: ['parlour', 'nocturne', 'harbour', 'sunday', 'gardenatdusk'],
    hidden: ['stillwater', 'invention', 'cathedral', 'veranda', 'pizzicato', 'alpine', 'ballroom', 'fizz'],
  },
  mines: {
    keep: ['walnut', 'stillwater', 'noir', 'gardenatdusk'],
    hidden: ['island', 'tavern', 'alpine', 'rainyday', 'starfield', 'pizzicato', 'fizz', 'cafe', 'ballroom'],
  },
  mahjong: {
    keep: ['pavilion', 'gardenatdusk', 'stillwater', 'invention', 'clockwork'],
    hidden: ['barndance', 'alpine', 'island', 'cafe', 'pizzicato', 'fizz', 'ballroom'],
  },
  pipes: {
    keep: ['gardenatdusk', 'clockwork', 'musicbox', 'harbour', 'stillwater', 'countdown', 'noir'],
    hidden: ['invention', 'island', 'veranda', 'cathedral', 'alpine', 'fizz', 'ballroom', 'cafe', 'snowfall', 'pizzicato', 'rainyday', 'starfield'],
  },
  blocks: {
    keep: ['stack', 'clockwork', 'musicbox', 'neon', 'workshop', 'cabinet', 'frontporch'],
    hidden: ['fizz', 'barndance', 'sunday', 'silentpicture', 'veranda', 'pizzicato', 'alpine', 'invention', 'ballroom', 'stillwater', 'cathedral', 'rainyday'],
  },
  pinball: {
    keep: ['clockwork', 'starfield', 'musicbox', 'workshop', 'nocturne', 'overture'],
    hidden: ['stillwater', 'cathedral', 'veranda', 'ballroom', 'pizzicato'],
  },
  labyrinth: {
    keep: ['pastorale', 'workshop', 'clockwork', 'tavern', 'musicbox', 'overture'],
    hidden: ['ballroom', 'pizzicato'],
  },
  tictactoe: {
    keep: ['pizzicato', 'workshop', 'frontporch', 'silentpicture', 'barndance', 'cabinet'],
    hidden: [],
  },
  catmouse: {
    keep: ['silentpicture', 'stack', 'parlour', 'pizzicato', 'barndance', 'cabinet', 'noir'],
    hidden: ['sunday', 'veranda', 'invention', 'ballroom', 'mesa', 'stillwater', 'processional', 'snowfall', 'pastorale', 'starfield', 'cathedral'],
  },
  sudoku: {
    keep: ['blueglaze', 'stillwater', 'nocturne', 'musicbox', 'cabinet', 'veranda', 'invention'],
    hidden: ['fizz', 'neon', 'barndance', 'ballroom', 'tavern', 'pizzicato'],
  },
  nonogram: {
    keep: ['parlour', 'stillwater', 'sunday', 'musicbox', 'frontporch', 'veranda'],
    hidden: ['fizz', 'neon', 'barndance', 'ballroom', 'countdown', 'alpine'],
  },
  slide: {
    keep: ['workshop', 'invention', 'harbour', 'parlour', 'stillwater', 'frontporch'],
    hidden: ['alpine', 'island', 'fizz', 'pizzicato', 'rainyday', 'starfield', 'cafe', 'ballroom'],
  },
  bubbles: {
    keep: ['fizz', 'musicbox', 'island', 'neon', 'stack', 'clockwork', 'frontporch'],
    hidden: ['veranda', 'invention', 'cathedral', 'mesa', 'stillwater', 'nocturne', 'noir', 'processional', 'pastorale', 'rainyday'],
  },
  chimes: {
    keep: ['snowfall', 'starfield', 'musicbox', 'neon', 'bluehour', 'fizz'],
    hidden: ['ballroom', 'pizzicato', 'barndance', 'tavern'],
  },
  slalom: {
    keep: ['crisp', 'harbour', 'silentpicture', 'snowfall', 'noir', 'pastorale'],
    hidden: ['veranda', 'cathedral', 'invention', 'stillwater', 'alpine'],   // Crisp is Slalom's own; Alpine hidden in Slalom (Jack, 2026-12-13)
  },
  walls: {
    keep: ['rosewindow', 'processional', 'cathedral', 'stillwater', 'mesa', 'workshop', 'snowfall'],   // Starfield to More (Jack, 2026-12-13)
    hidden: ['ballroom', 'pizzicato'],
  },
  powder: {
    keep: ['snowfall', 'alpine', 'overture', 'harbour', 'starfield', 'pastorale'],
    hidden: ['veranda', 'cathedral', 'invention', 'stillwater'],
  },
  marblerun: {
    keep: ['clockwork', 'musicbox', 'tavern', 'workshop', 'barndance', 'cabinet', 'frontporch'],
    hidden: ['veranda', 'ballroom', 'silentpicture', 'sunday', 'invention', 'cathedral', 'stillwater', 'rainyday'],
  },
  escape: {
    keep: ['lantern', 'noir', 'bluehour', 'mesa', 'stillwater', 'cathedral'],
    hidden: ['invention', 'veranda', 'rainyday', 'starfield', 'island', 'alpine', 'cafe', 'pizzicato', 'ballroom', 'fizz'],
  },
  dominoes: {
    keep: ['ivory', 'frontporch', 'invention', 'workshop', 'courtyard', 'veranda'],
    hidden: ['barndance', 'alpine', 'cabinet', 'stack', 'pizzicato', 'ballroom', 'fizz'],
  },
  checkers: {
    keep: ['frontporch', 'invention', 'harbour', 'workshop', 'pastorale', 'stillwater'],
    hidden: ['barndance', 'rainyday', 'island', 'starfield', 'cafe', 'alpine', 'cabinet', 'stack', 'ballroom', 'pizzicato', 'fizz'],
  },
  hearts: {
    keep: ['parlour', 'frontporch', 'cafe', 'tavern', 'courtyard', 'veranda'],
    hidden: ['barndance', 'alpine', 'cabinet', 'stack', 'pizzicato', 'ballroom', 'fizz'],
  },
  liarsdice: {
    keep: ['tavern', 'frontporch', 'workshop', 'parlour', 'noir', 'cafe'],
    hidden: ['barndance', 'alpine', 'cabinet', 'stack', 'pizzicato', 'ballroom', 'fizz'],
  },
  chess: {
    keep: ['invention', 'frontporch', 'gardenatdusk', 'workshop', 'pastorale', 'stillwater'],
    hidden: ['barndance', 'rainyday', 'island', 'starfield', 'cafe', 'alpine', 'cabinet', 'stack', 'ballroom', 'pizzicato', 'fizz'],
  },
  go: {
    keep: ['stillwater', 'invention', 'workshop', 'frontporch', 'pastorale', 'gardenatdusk'],
    hidden: ['starfield', 'barndance', 'rainyday', 'alpine', 'cabinet', 'stack', 'island', 'ballroom', 'cafe', 'pizzicato', 'fizz'],
  },
  reversi: {
    keep: ['stillwater', 'starfield', 'invention', 'workshop', 'pastorale', 'gardenatdusk'],
    hidden: ['barndance', 'rainyday', 'alpine', 'cabinet', 'stack', 'island', 'ballroom', 'cafe', 'pizzicato', 'fizz'],
  },
  backgammon: {
    keep: ['courtyard', 'frontporch', 'workshop', 'invention', 'parlour', 'tavern'],
    hidden: ['veranda', 'stillwater', 'cathedral', 'barndance', 'alpine', 'cabinet', 'stack', 'pizzicato', 'ballroom', 'fizz'],
  },
  blueribbon: {
    keep: ['noir', 'invention', 'harbour', 'gardenatdusk', 'nocturne', 'mesa'],
    hidden: ['rainyday', 'barndance', 'starfield', 'stack', 'cafe', 'cabinet', 'pizzicato', 'island', 'ballroom', 'alpine', 'fizz'],
  },
};

const NONE = { keep: [], hidden: [] };
export const fitsOf = game => FITS[game] || NONE;
// Whether a Score is offered in a game (the launcher, with no game, offers every one).
export const hiddenIn = (id, game) => !!game && fitsOf(game).hidden.includes(id);
// keepers | more | hidden for one Score in one game.
export const tierOf = (id, game) => (!game ? "more" : fitsOf(game).keep.includes(id) ? "keep" : hiddenIn(id, game) ? "hidden" : "more");
