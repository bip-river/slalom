// The strategy guide: this app has one game, Slalom (the arcade's version of this file names
// every game's). The guide itself comes from the arcade.
// The strategy guides, one per game. Each is a module exporting `guide` (see golf.js for
// its shape). `lessons` says how many it has, so the library can say so before loading it.

export const GUIDES = {
  slalom: { load: () => import('./slalom.js'), lessons: 0 },
};

export const hasGuide = id => id in GUIDES;
export const lessonCount = id => (GUIDES[id] ? GUIDES[id].lessons : 0);
// What a menu says beside a game's guide.
export const guideHint = id => (lessonCount(id) ? 'Guide and lessons' : GUIDES[id] && GUIDES[id].puzzles ? 'Guide and puzzles' : 'Guide');

// A guide in levels (Checkers first) can have a level locked, for a paid version some
// day (Jack, 2026-12-09: build the hook now). Nothing is locked: to lock one, add
// 'game:level' here, such as 'checkers:2' for Checkers' Advanced. A locked level keeps its
// tab, and says it isn't open yet.
export const LOCKED = new Set();
export const isLocked = (id, level) => LOCKED.has(`${id}:${level}`);

export async function loadGuide(id) {
  const g = GUIDES[id];
  return g ? (await g.load()).guide : null;
}

// A game's How to play in pictures, where its guide module has one (`howto`: a title,
// `panels` of { head, fig }, and `fine` print); null where it has only words so far.
// Where the rules depend on the game chosen (Dominoes' Draw, Block and Fives), `howto` is a
// function of the game's settings, `opts`.
export async function loadHowto(id, opts = {}) {
  const g = GUIDES[id];
  const h = g ? (await g.load()).howto : null;
  return typeof h === 'function' ? h(opts) : h || null;
}

// A card written as rank and suit, such as "Td" for the 10 of diamonds, as a card id.
const RANKS = 'A23456789TJQK', SUITS = 'cdhs';
export function cardId(code) {
  const r = RANKS.indexOf(code[0]), s = SUITS.indexOf(code[1]);
  if (code.length !== 2 || r < 0 || s < 0) throw new Error('Not a card: ' + code);
  return r * 4 + s;
}
export const cardIds = text => text.trim().split(/\s+/).map(cardId);

// And back: a card value (as js/core/cards.js stores it) written as rank and suit.
export const cardCode = v => RANKS[v >> 3] + SUITS[(v >> 1) & 3];
