// Slalom's How to play and Strategy, filmed by the game itself (Jack's picks, 2026-12-14):
// every picture is the real rules and drawing running on a small canvas (js/games/slalomclip.js).
// How to play is four pictures with six words or fewer under each and no fine print. Strategy
// is three levels of tips, each a good line beside a bad one on the same stretch of hill, and a
// field guide of the new things on the hill that fills in as you meet them.

import { clip, pair, fieldClip, medalRow, DRIVE } from '../games/slalomclip.js';
import { sigOf, lastCourse, courseName, courseKey, FEATURES, PENALTY } from '../games/slalom.js';
import { stats } from '../core/store.js';
import { everPlayed, everOpen } from '../games/slalomseason.js';
import { drawSpecimen } from '../games/slalomvisitart.js';
import * as BR from '../games/slalomwildart.js';
import * as TR from '../games/slalomtrees.js';

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const words = n => ['zero', 'one', 'two', 'three', 'four', 'five'][n] || String(n);

// The frame where the run first misses a gate, or falls.
const markAt = what => F => { const m = F.marks.find(q => q.what === what); return m ? Math.max(0, m.k - 20) : F.n - 1; };

export const howto = () => ({
  title: 'Slalom',
  panels: [
    { head: 'Steer', node: () => clip({ course: 1, from: 1, to: 3 }, { thumb: true, say: 'Slide your thumb. The skier follows.', alt: 'A thumb slides left and right along the bottom, and the skier follows it down through the gates.' }) },
    { head: 'Gates', node: () => clip({ course: 1, from: 1, to: 4, drive: DRIVE.missOne(2) }, {
      says: [[0, 'Ski between the two flags.'], [markAt('miss'), `Miss one: ${words(PENALTY)} seconds added.`]],
      alt: 'The skier passes between two flags, then goes round the outside of the next gate.' }) },
    { head: 'Trees and rocks', node: () => clip({ course: 1, from: 1, to: 6, drive: DRIVE.tree(), stopAfterFall: 1.6 }, {
      says: [[0, 'Steer around trees and rocks.'], [markAt('fall'), 'Hit one and you fall.']],
      alt: 'The skier heads into a tree and falls.' }) },
    { head: 'Medals', node: () => { const f = medalRow(); f.append(el('p', 'slc-say', 'Faster runs win better medals.')); return f; } },
  ],
});

// Each tip is its own picture: the same stretch skied well, and with the mistake.
const tip = (head, shot, bad, badName, o = {}) => ({ head, node: () => pair(shot, bad, badName, o) });

// The field guide: each new thing, on the course that brings it in, with its start card's shot.
const FIELD = [
  ['single', 'single', ['One flag, pointing one way.', 'Pass on the side it points.']],
  ['deep', 'deep', ['Deep snow slows you. Go around.']],
  ['lake', 'ice', ['Turn early. Skis slide on ice.']],
  ['tight', 'tight', ['Two close gates: one line through both.']],
  ['jump', 'jump', ['Hit the ramp. Clear the log.']],
  ['field', 'moguls', ['Turn in the dips, not bumps.']],
  ['alley', 'flush', ['Come in above the first flag.', 'Cross between the two flags.', 'Out below, on to the next.']],
  ['fork3', 'fork', ['Narrow, middle or wide way.', 'The narrow way is quickest.']],
  ['rollers', 'crest', ['Over the top, trust the arrow.', 'Head its way before you fly.']],
  ['gully', 'berm', ['Ride the bank. Inside is chopped.']],
  ['cornice', 'cornice', ['Line up before the edge.']],
  ['narrows', 'chute', ['Stay mid-lane through the trees.', 'It closes in. Small moves.']],
  ['kickers', 'landing', ['Keep speed. Land in the zone.', 'Angled ramp? Ski off the way it points.']],
  ['ridge', 'ridge', ['Small moves. Stay on top.']],
  ['delay', 'delay', ['The next gate is far across.', 'Start the turn early.']],
  ['bridge', 'bridge', ['A creek crosses the hill.', 'Cross on the narrow bridge.']],
  ['camber', 'camber', ['Aim high. The skis slide out.']],
  ['wall', 'wall', ['Steep and fast. Turn early.']],
  ['flat', 'flat', ['It flattens out and slows you.', 'Flick your thumb side to side.']],
  ['slush', 'slush', ['Smooth, round turns. No yanking.']],
  ['pond', 'pond', ['Be on your line first.', 'Skis can’t turn on water.', 'Out on the far side.']],
  ['gust', 'gust', ['Blowing snow? Aim into the wind.']],
];
const courseOf = sig => { for (let n = 1; n <= lastCourse(); n++) if (sigOf(n) === sig) return n; return null; };
// Met: the course that brings it in has been skied at least once.
// (any season: what you've seen stays in the guide when a new season starts)
const met = n => { const s = stats.get(courseKey(n)); return s.played > 0 || s.won > 0 || s.bestTime != null || (typeof localStorage !== 'undefined' && everPlayed(localStorage, n)); };
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const fieldTips = () => FIELD.map(([sig, f, say]) => ({ sig, f, say, n: courseOf(sig) })).filter(e => e.n != null)
  .sort((a, b) => a.n - b.n)
  .map(e => ({
    head: cap(FEATURES[e.f].name),
    node: () => (met(e.n) ? fieldClip(e.n, e.sig, e.say, { alt: FEATURES[e.f].how }) : el('div', 'slc-locked', `You’ll see this on ${courseName(e.n)}.`)),
  }));

// The Open hill's wild things: each drawn by the game's own painter, still, with a line or two.
// They open once you've skied the Open hill.
const WILD_FIELD = [
  ['den', 'Grizzly den', ['A soft drift on your line can be a den.']],
  ['bear', 'Grizzly', ['She wakes as you pass.', 'Turn hard just as she leaps.']],
  ['moose', 'Moose', ['They walk across. Go round behind.']],
  ['elk', 'Elk', ['A few at a time. Go round behind.']],
  ['cat', 'Groomer', ['At night, on one side. Its corduroy is fast.', 'Don’t hit the groomer.']],
  ['hut', 'Warming hut', ['Ski through its yard.', 'You get back a chance you lost.']],
  ['stash', 'Powder stash', ['Go in at the top, behind the trees.', 'Gold gates add to your score.']],
  ['birds', 'Ptarmigan', ['They fly up as you pass. Just to see.']],
  ['fox', 'Fox', ['Ski well and one may run with you.']],
];
const STILL = { birds: 1.3, bear: 0.4, fox: 0.3 };
function specimenFig(kind, say, alt) {
  const fig = el('figure', 'slc-fig');
  fig.setAttribute('role', 'img'); fig.setAttribute('aria-label', alt);
  const W = 280, H = 160, dpr = Math.min(3, (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1);
  const c = el('canvas'); c.width = W * dpr; c.height = H * dpr; c.style.width = '100%'; c.style.maxWidth = W + 'px'; c.style.borderRadius = '12px'; c.style.display = 'block';
  const g = c.getContext('2d');
  if (g) { g.scale(dpr, dpr); drawSpecimen(g, W, H, kind, STILL[kind] ?? 1, false, BR, TR); }
  fig.append(c);
  for (const line of say) fig.append(el('p', 'slc-say', line));
  return fig;
}
const wildTips = () => {
  const open = (stats.get('slalom-open') || {}).played > 0 || (typeof localStorage !== 'undefined' && everOpen(localStorage));
  return WILD_FIELD.map(([kind, head, say]) => ({ head, node: () => (open ? specimenFig(kind, say, `${head}: ${say.join(' ')}`) : el('div', 'slc-locked', 'You’ll see this out on the Open hill.')) }));
};

// Three levels (Jack's pick 14a) and the field guide as a fourth tab. No puzzles.
const levels = () => [
  { name: 'Beginner', tips: [
    tip('Look two gates ahead.', { course: 4, from: 1, to: 5, bare: true }, DRIVE.centre(), 'Next gate only'),
    tip('Slide gently. Big swings cost.', { course: 3, from: 1, to: 4 }, DRIVE.jerky(3), 'Big swings', { thumb: true }),
  ] },
  { name: 'Intermediate', tips: [
    tip('Turn before the gate.', { course: 5, from: 1, to: 4 }, DRIVE.late(30), 'Late'),
    tip('Tight pair? One line through both.', { course: 10, from: 1, to: 5 }, DRIVE.late(20), 'Late'),
  ] },
  { name: 'Advanced', tips: [
    tip('On ice, turn a gate early.', { course: 9, from: 1, to: 4 }, DRIVE.late(20), 'Late', { thumb: true }),
    tip('On moguls, turn in the dips.', { course: 16, from: 1, to: 4 }, DRIVE.late(20), 'Late'),
    tip('On the wall, turn early and round.', { course: 28, from: 2, to: 5 }, DRIVE.late(20), 'Late'),
  ] },
  { name: 'Field guide', mark: '❄', tips: [...fieldTips(), ...wildTips()] },
];

export const guide = {
  game: 'slalom',
  title: 'Skiing Slalom well',
  get levels() { return levels(); },
  get tips() { return this.levels.flatMap(L => L.tips); },
};
