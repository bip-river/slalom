// Slalom's How to play and Strategy, filmed by the game itself (Jack's picks, 2026-12-14):
// every picture is the real rules and drawing running on a small canvas (js/games/slalomclip.js).
// How to play is four pictures with six words or fewer under each and no fine print. Strategy
// is three levels of tips, each a good line beside a bad one on the same stretch of hill, and a
// field guide of the new things on the hill that fills in as you meet them.

import { clip, pair, fieldClip, medalRow, DRIVE } from '../games/slalomclip.js';
import { sigOf, lastCourse, courseName, courseKey, FEATURES, PENALTY } from '../games/slalom.js';
import { stats } from '../core/store.js';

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
  ['gully', 'berm', ['Ride the bank, low and round.']],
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
  ['pond', 'pond', ['Finish turning before the water.', 'Hold your thumb still.', 'Out on the far side.']],
  ['gust', 'gust', ['Blowing snow? Aim into the wind.']],
];
const courseOf = sig => { for (let n = 1; n <= lastCourse(); n++) if (sigOf(n) === sig) return n; return null; };
// Met: the course that brings it in has been skied at least once.
const met = n => { const s = stats.get(courseKey(n)); return s.played > 0 || s.won > 0 || s.bestTime != null; };
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const fieldTips = () => FIELD.map(([sig, f, say]) => ({ sig, f, say, n: courseOf(sig) })).filter(e => e.n != null)
  .sort((a, b) => a.n - b.n)
  .map(e => ({
    head: cap(FEATURES[e.f].name),
    node: () => (met(e.n) ? fieldClip(e.n, e.sig, e.say, { alt: FEATURES[e.f].how }) : el('div', 'slc-locked', `You’ll see this on ${courseName(e.n)}.`)),
  }));

// Three levels (Jack's pick 14a) and the field guide as a fourth tab. No puzzles.
const levels = () => [
  { name: 'Beginner', tips: [
    tip('Look two gates ahead.', { course: 4, from: 1, to: 5 }, DRIVE.centre(), 'Next gate only'),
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
  { name: 'Field guide', mark: '❄', tips: fieldTips() },
];

export const guide = {
  game: 'slalom',
  title: 'Skiing Slalom well',
  get levels() { return levels().map(L => ({ ...L, puzzles: [] })); },
  get tips() { return this.levels.flatMap(L => L.tips); },
  lessons: [],
};
