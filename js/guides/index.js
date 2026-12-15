// The strategy guide: this app has one game, Slalom. Its guide module (./slalom.js) exports
// `guide` (a title, `levels` of tips, fine print) and `howto` (How to play, in clips).

export const GUIDES = {
  slalom: { load: () => import('./slalom.js') },
};

// A guide level can be locked, for a paid version some day (Jack, 2026-12-09: build the hook
// now). Nothing is locked: to lock one, add 'game:level' here, such as 'slalom:2' for
// Advanced. A locked level keeps its tab, and says it isn't open yet.
export const LOCKED = new Set();
export const isLocked = (id, level) => LOCKED.has(`${id}:${level}`);

export async function loadGuide(id) {
  const g = GUIDES[id];
  return g ? (await g.load()).guide : null;
}

// The game's How to play: a title, `panels` of { head, node }, and `fine` print.
export async function loadHowto(id, opts = {}) {
  const g = GUIDES[id];
  const h = g ? (await g.load()).howto : null;
  return typeof h === 'function' ? h(opts) : h || null;
}
