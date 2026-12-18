// Slalom's scoring and progress: medals, goals and challenges, the top bar and card data, saved
// stats, which runs are open, the map's signs, ghosts and practice. Rules only, apart from
// reading saved stats. (Split from slalom.js, 2026-12-15.)
import { say } from './slalomtidy.js';
import { IMPACT, feelOfHit } from './slalomimpact.js';
import { REAL, PITCH_SEEDS } from './slalomreal.js';
import { fmtNum, clamp } from '../core/util.js';
import { store, stats } from '../core/store.js';
import {
  BANKS, BANKS_MORE, BERM, CHANCES, REMIX, CTUNE, DAILY, DLEN, FLATS, GHOST_V, ICE, ICY, LANDED, PENALTY, POND, RUNS, SETTER, SIGS,
  SKIM, SLUSH, TIGHT, WALL, WIDE, allRuns, chancesLeft, coursesOf, dayOf, grade, inPatch, lastCourse,
  layoutTag, likeOf, newCourse, newDaily, onFlat, openScore, passed, runOf, sigOf, specOf, timed,
  weekdayName, REMIX_AT, remixLight, remixHarder
} from './slalomhill.js';
import { follow, steer, step, total, under } from './slalomski.js';
import { job, need } from './slalomwork.js';

// ---------- scoring (element 20; Jack's picks) ----------
// (Jack's picks, 2026-12-12, all on.) There are four medals: Diamond past gold. The finish card
// names your nearest next goal. Retry starts a course over with one tap (no question asked; the
// Open hill still asks). Each course has a fourth goal of its own, a challenge. The Open hill has
// three goals at a time, a new set each time all three are done. The first two courses give
// medals more easily, and the hint line shows itself on your first run.
// What a run did, for challenges and goals: counted as it goes (tally below).
export function tally(S, ev, dt) {
  const T = S.tally || (S.tally = { touch: 0, wobble: 0, hard: 0, land: 0, zone: 0, hop: 0, edge: 0, stumble: 0, deep: 0, berms: [], forks: 0, narrow: 0, jumps: 0 });
  // (COUNT: where each slip happened, for Practice: T.at[kind] = [[x, y], ...]; and a tick said
  // as each thing a challenge counts is done, so the game can mark it as it happens)
  const at = k => ((T.at || (T.at = {}))[k] || (T.at[k] = [])).push([Math.round(S.x * 10) / 10, Math.round(S.y * 10) / 10]);
  const ticks = [];
  for (const e of ev) {
    if (e.pole) { T.touch++; at('touch'); }
    if (e.wobble) { T.wobble++; if (!e.grab) at('bump'); if (e.mogul && Math.abs(e.vx) < MOGUL_HIT.straight) { T.square = (T.square || 0) + 1; at('square'); } }
    if (e.grab) { T.grab = (T.grab || 0) + 1; at('grab'); }
    if (e.sink) { T.sink = (T.sink || 0) + 1; if (e.fall && e.fall.y0 != null) (T.sankIn || (T.sankIn = [])).push(e.fall.y0); }
    if (e.stumble) { T.stumble++; at('tree'); }
    if (e.edge) { T.edge++; at('edge'); }
    if (e.bridge) { T.bridges = (T.bridges || 0) + 1; if (e.narrow) { T.narrowBr = (T.narrowBr || 0) + 1; ticks.push('bridge'); } else at('wide'); }
    if (e.jump) { T.jumps++; if (e.crest) { T.hop++; (T.hopY || (T.hopY = [])).push(e.jump.y); ticks.push('crest'); } }
    if (e.land) { T.land++; if (e.zone) { T.zone++; ticks.push('zone'); } if (e.hard) { T.hard++; at('hard'); } }
    if (e.gate && e.made && e.gate.alt) {
      const ways = [e.gate, e.gate.alt, e.gate.alt2].filter(Boolean), nar = ways.reduce((a, b) => (b.w < a.w ? b : a));
      T.forks++; if (Math.abs(S.x - nar.x) <= nar.w / 2) { T.narrow++; ticks.push('fork'); } else at('fork');
    }
  }
  // a pond left behind: skimmed, unless she sank in it
  for (const p of S.ponds || []) {
    if (S.y <= p.y1 || (T.ponds || (T.ponds = [])).includes(p.y0)) continue;
    T.ponds.push(p.y0);
    if (!(T.sankIn || []).includes(p.y0)) { T.skim = (T.skim || 0) + 1; ticks.push('pond'); }
  }
  for (const k of ticks) ev.push({ tick: k });
  if (!(S.air > 0) && !S.down) {
    const on = under(S);
    if (on === 'deep') { T.deep += dt; if (!T.inDeep) at('deep'); }
    T.inDeep = on === 'deep';
    if (on === 'berm') {
      const p = S.patches.find(q => q.kind === 'berm' && inPatch(q, S.x, S.y));
      // (a bank counted: said once, so the game can mark it as it happens: BANK_COUNT.tick)
      if (p && !T.berms.includes(p.y)) { T.berms.push(p.y); ev.push({ bank: { x: p.x, y: p.y, side: p.side }, n: T.berms.length }); }
    }
  }
}
// Each course's own challenge: what it asks, and whether a finished run did it.
// COUNT (below) adds to each what a finished run can say about it:
//   every   the challenge asks for every one of something: { tick, count(S, T) -> [got, of],
//           said(n, of), slips(S, T) -> [{ k, x, y }] } (the ones missed, for Practice)
//   limits  it asks you not to do something: { said(S, T) -> a sentence or '', slips(S, T) }
export const count = (S, k) => (S[k] || []).length;
const zones = S => (S.ramps || []).filter(r => r.zone).length;
const berms = S => (S.patches || []).filter(p => p.kind === 'berm').length;
const forkGates = S => (S.gates || []).filter(g => g.alt).length;
const passedBy = (S, y) => y < S.y;
// Mogul Field (Jack, 2026-12-18, "Straight hits only, allow one"): "never hit a bump head on" was
// mostly luck at a thumb's scale (a found clean line, followed with a very steady thumb, won 1 run
// in 30). Now a hit counts only with the skis pointing nearly straight down the hill (sideways
// speed under `straight`), as real mogul skiers turn in the troughs rather than point it, and
// `allow` such hits are allowed. Measured on 0.28.0's moguls (60 runs each, thumb a quarter second
// late): a steady copy of the hint line 54 pass (6 before), a wobbly one 57 (14), one that keeps
// turning 60 (40); the hint line passes. V1 = every head-on hit counts and none is allowed.
export const MOGUL_HIT = { straight: 10, allow: 1 };
export const MOGUL_HIT_V1 = { straight: Infinity, allow: 0 };
export const setMogulHit = o => Object.assign(MOGUL_HIT, o);
const squareOf = T => (MOGUL_HIT.straight < Infinity ? T.square || 0 : T.wobble || 0);
const times = (n, one, many) => (n === 1 ? one : many.replace('#', n));
const spots = (T, k) => ((T.at && T.at[k]) || []).map(([x, y]) => ({ k, x, y }));
// the don't-do sentences, each only when that part went wrong
const TOUCHED = (S, T) => (T.touch ? `You touched ${times(T.touch, 'a flag', '# flags')}.` : '');
const FELL = (S) => (S.falls ? `You fell ${times(S.falls, 'once', '# times')}.` : '');
const touchy = (text, ok) => ({ text, ok, limits: { said: TOUCHED, slips: (S, T) => spots(T, 'touch') } });
const NO_TOUCH = touchy('Touch no flag', (S, T) => !T.touch);
const EVERY_BANK = {
  text: 'Ride every bank', ok: (S, T) => T.berms.length >= berms(S), banks: true,
  every: { tick: 'bank', count: (S, T) => [T.berms.length, berms(S)], said: (n, of) => say('bankCount', n, of),
    slips: S => missedBanks(S).map(p => ({ k: 'bank', x: p.x + p.side * p.rx * 0.45, y: p.y })) },
};
const EVERY_ZONE = {
  text: 'Land in every zone', ok: (S, T) => T.zone >= zones(S),
  every: { tick: 'zone', count: (S, T) => [T.zone, zones(S)], said: (n, of) => `You landed in ${n} of ${of}.`,
    slips: S => (S.ramps || []).filter(r => r.zone && passedBy(S, r.zone.y) && !r.zone.got).map(r => ({ k: 'zone', x: r.zone.x, y: r.zone.y })) },
};
export const CHALLENGES = {
  open: touchy('No gate missed, no flag touched', (S, T) => !S.missed && !T.touch),
  birch: NO_TOUCH,
  rhythm: touchy('Every gate, no flag touched', (S, T) => !S.missed && !T.touch),
  lift: NO_TOUCH,
  giant: { text: 'Touch no flag, no falls', ok: (S, T) => !T.touch && !S.falls, limits: { said: (S, T) => [TOUCHED(S, T), FELL(S)].filter(Boolean).join(' '), slips: (S, T) => spots(T, 'touch') } },
  narrowing: NO_TOUCH,
  single: { text: 'Every flag passed on its side', ok: (S, T) => !S.missed },
  deep: { text: 'Stay out of deep snow (half a second at most)', ok: (S, T) => T.deep < 0.5, limits: { said: (S, T) => (T.deep >= 0.5 ? `You were in it ${T.deep.toFixed(1)} s.` : ''), slips: (S, T) => spots(T, 'deep') } },
  lake: NO_TOUCH,
  tight: NO_TOUCH,
  jump: { text: 'Land every jump without crashing down', ok: (S, T) => !T.hard && !S.falls, limits: { said: (S, T) => [T.hard ? `You came down hard ${times(T.hard, 'once', '# times')}.` : '', FELL(S)].filter(Boolean).join(' '), slips: (S, T) => spots(T, 'hard') } },
  dawn: { text: 'Stay out of deep snow (half a second at most)', ok: (S, T) => T.deep < 0.5, limits: { said: (S, T) => (T.deep >= 0.5 ? `You were in it ${T.deep.toFixed(1)} s.` : ''), slips: (S, T) => spots(T, 'deep') } },
  field: { get text() { return MOGUL_HIT.allow ? 'Hit no more than one bump head on' : 'Never hit a bump head on'; }, ok: (S, T) => squareOf(T) <= MOGUL_HIT.allow, limits: { said: (S, T) => (squareOf(T) > MOGUL_HIT.allow ? `You hit ${times(squareOf(T), 'one', '# bumps')} head on.` : ''), slips: (S, T) => (MOGUL_HIT.straight < Infinity ? spots(T, 'square').map(q => ({ ...q, k: 'bump' })) : spots(T, 'bump')) } },
  alley: NO_TOUCH,
  fork3: {
    text: 'Take every narrow way', ok: (S, T) => T.forks > 0 && T.narrow === T.forks,
    every: { tick: 'fork', count: (S, T) => [T.narrow, forkGates(S)], said: (n, of) => `You took ${n} of ${of}.`, slips: (S, T) => spots(T, 'fork') },
  },
  rollers: {
    text: 'Fly off every crest', ok: (S, T) => T.hop >= count(S, 'crests'),
    every: { tick: 'crest', count: (S, T) => [T.hop, count(S, 'crests')], said: (n, of) => `You flew off ${n} of ${of}.`,
      slips: (S, T) => (S.crests || []).filter(c => passedBy(S, c.y) && !(T.hopY || []).includes(c.y)).map(c => ({ k: 'crest', x: c.x, y: c.y })) },
  },
  gully: EVERY_BANK,
  cornice: EVERY_BANK,
  narrows: { text: 'Brush no tree', ok: (S, T) => !T.stumble && !S.falls, limits: { said: (S, T) => [T.stumble ? `You brushed ${times(T.stumble, 'a tree', '# trees')}.` : '', FELL(S)].filter(Boolean).join(' '), slips: (S, T) => spots(T, 'tree') } },
  kickers: EVERY_ZONE,
  lamp: NO_TOUCH,
  ridge: { text: 'Touch the crumbling edge 3 times at most', ok: (S, T) => T.edge <= 3 && !S.falls, limits: { said: (S, T) => [T.edge > 3 ? `You touched it ${T.edge} times.` : '', FELL(S)].filter(Boolean).join(' '), slips: (S, T) => spots(T, 'edge') } },
  superg: EVERY_ZONE,
  summit: { text: 'Every gate, no falls, no flag touched', ok: (S, T) => !S.missed && !S.falls && !T.touch, limits: { said: (S, T) => [TOUCHED(S, T), FELL(S)].filter(Boolean).join(' '), slips: (S, T) => spots(T, 'touch') } },
  delay: touchy('Every gate, no flag touched', (S, T) => !S.missed && !T.touch),
  camber: touchy('Every gate, no flag touched', (S, T) => !S.missed && !T.touch),
  wall: { text: 'Every gate, no falls', ok: (S, T) => !S.missed && !S.falls },
  gust: touchy('Every gate, no flag touched', (S, T) => !S.missed && !T.touch),
  flat: touchy('Every gate, no flag touched', (S, T) => !S.missed && !T.touch),
  slush: { text: 'Every gate, and the slush never grabs you', ok: (S, T) => !S.missed && !S.falls && !T.grab, limits: { said: (S, T) => (T.grab ? `It grabbed you ${times(T.grab, 'once', '# times')}.` : ''), slips: (S, T) => spots(T, 'grab') } },
  pond: {
    text: 'Every gate, and skim every pond without sinking', ok: (S, T) => !S.missed && !T.sink,
    every: { tick: 'pond', count: (S, T) => [T.skim || 0, (S.ponds || []).length], said: (n, of) => `You skimmed ${n} of ${of} ponds.`, slips: () => [] },
  },
  bridge: {
    text: 'Cross every creek on its narrow bridge', ok: (S, T) => (T.narrowBr || 0) >= (S.creekCount || 0) && !S.falls,
    every: { tick: 'bridge', count: (S, T) => [T.narrowBr || 0, S.creekCount || 0], said: (n, of) => `You took ${n} of ${of}.`, slips: (S, T) => spots(T, 'wide') },
  },
};
export const challengeOf = S => (S.mode === 'course' && (!S.remix || REMIX.chal) ? CHALLENGES[S.sig] || null : null);
// The count (Jack, 2026-12-18). First The Gully's "Ride every bank": "may not be possible for a
// human player". Measured: it is (a simulated player a quarter second late rode all 22 in 28 of 30
// runs, when it swung as wide as the hint line), and reaction time hardly matters: how wide you
// swing does. What was missing was any way to see it: a run that rode 21 banks looked like one
// that rode 5. His pick: show the count. Then (same morning) for every challenge, his pick of my
// read: the "every one of" challenges (banks, narrow ways, crests, zones, bridges, ponds) get a
// tick as each counts, but only until that course's challenge is won, so the slope goes clean;
// the "don't do" ones (flags, bumps, trees, the crumbling edge, deep snow, slush, hard landings)
// show nothing new on the snow, since the slip already shows itself, but the finish card says how
// many and Practice offers the places.
//   tick      'every' ticks for every "every one of" challenge; 'banks' only The Gully and The
//             Cornice (and an Open hill banks goal); 'off' as through 0.26.0
//   until     'won' ticks stop once you've won the course's challenge; 'always'
//   card      the finish card says how close you came: "You rode 21 of 22." / "You touched 2 flags."
//   practice  the ones missed, and where you slipped, are spots in Practice
//   which     'all' every challenge counts on the card and in Practice; 'banks' only banks
//   cue       how a thing counted shows in the run: any of 'badge' (a tick badge pops up beside
//             her), 'spray' (a burst of snow off the bank's lip), 'bar' (its notch under the strip
//             at the top fills blue; hollow once passed without it)
// (Jack, 2026-12-18 9:12 AM MT, on the tick badge: "only needed for banks and nothing else. Also,
// they are somewhat intrusive and distracting." Now banks only, and no badge: marks under the
// strip you can glance up at, and a burst of snow off the wall, as real carving throws.)
export const BANK_COUNT_V1 = { tick: 'off', until: 'always', card: false, practice: false, which: 'banks', cue: [] };
export const BANK_COUNT_BANKS = { tick: 'banks', until: 'always', card: true, practice: true, which: 'banks', cue: ['badge'] };
export const BANK_COUNT_EVERY = { tick: 'every', until: 'won', card: true, practice: true, which: 'all', cue: ['badge'] };
export const BANK_COUNT_READ = { tick: 'banks', until: 'won', card: true, practice: true, which: 'all', cue: ['bar', 'spray'] };
export const BANK_COUNT = { ...BANK_COUNT_READ, cue: [...BANK_COUNT_READ.cue] };
export const setBankCount = o => Object.assign(BANK_COUNT, o);
// which of a challenge's counts are on (BANK_COUNT.which)
const counts = c => !!c && (BANK_COUNT.which === 'all' || !!c.banks);
// whether this run marks each thing as it counts. S.chalWon: the app, when the course's challenge
// was already won before this run; S.goalBanks: the app, for an Open hill banks goal.
export function ticksOn(S, k) {
  if (BANK_COUNT.tick === 'off') return false;
  if (S.goalBanks && k === 'bank') return true;
  const c = challengeOf(S);
  if (!c || !c.every || c.every.tick !== k) return false;
  if (BANK_COUNT.tick === 'banks' && !c.banks) return false;
  return !(BANK_COUNT.until === 'won' && S.chalWon);
}
export const ticksBanks = S => ticksOn(S, 'bank');
// The banks passed but never ridden, top to bottom, on a course whose challenge counts them.
export function missedBanks(S) {
  if (!BANK_COUNT.practice || S.practice) return [];
  const c = challengeOf(S);
  if (!c || !c.banks) return [];
  const got = (S.tally && S.tally.berms) || [];
  return (S.patches || []).filter(p => p.kind === 'berm' && !got.includes(p.y) && p.y + p.ry < S.y).sort((a, b) => a.y - b.y);
}
// Where this run fell short of its course's challenge, for Practice: [{ k, x, y }], top to bottom.
// (none once the challenge is done, this run or before)
export function challengeSlips(S) {
  if (!BANK_COUNT.practice || S.practice || S.chalWon) return [];
  const c = challengeOf(S), T = S.tally || { berms: [] };
  if (!counts(c) || c.ok(S, T)) return [];
  const part = c.every || c.limits;
  return part ? part.slips(S, T).sort((a, b) => a.y - b.y) : [];
}
// "Next: ride every bank. You rode 21 of 22." / "Next: touch no flag. You touched 2 flags."
const counted = (S, c) => {
  if (!BANK_COUNT.card || !counts(c)) return '';
  const T = S.tally || { berms: [] };
  if (c.every) { const [n, of] = c.every.count(S, T); return n < of ? ' ' + c.every.said(n, of) : ''; }
  if (c.limits) { const w = c.limits.said(S, T); return w ? ' ' + w : ''; }
  return '';
};
export const challengeDone = S => { const c = challengeOf(S); return !!(c && S.ended && c.ok(S, S.tally || {})); };
// The nearest next goal after a run, in one line.
export function nextGoal(S, s, ladder = false) {
  if (!timed(S)) return '';
  if (ladder) {                    // the ladder shows the medals: say only what it doesn't
    const c = challengeOf(S);
    if (c && !s.challenge && !c.ok(S, S.tally || {})) return say('challengeNext', c.text.toLowerCase()) + counted(S, c);
    return (s.medal || 0) >= topMedal() ? say('allDone') : '';
  }
  const t = total(S), have = s.medal || 0, top = topMedal();
  if (S.missed && have < 3 && missedOut(S, 3) && t <= medalTime(S, 3)) return say('nextGoldClean');
  if (S.missed) return say('nextGates', S.missed, S.missed * PENALTY);
  if (S.falls && !s.noFalls) return say('nextNoFalls');
  if (have === 3 && top === 4 && slowed(S) && !dirty(S) && t <= medalTime(S, 4)) return 'Next: Diamond. You were fast enough: now at full game speed (Settings).';
  if (have === 3 && top === 4 && dirty(S) && t <= medalTime(S, 4)) return 'Next: Diamond. You were fast enough, so do it again with every gate and no falls.';
  if (have < top) {
    const m = have + 1, gap = Math.round((t - medalTime(S, m)) * 10) / 10;
    if (gap > 0 && gap <= 3) return say('nextClose', MEDALS[m], gap.toFixed(1));
  }
  const c = challengeOf(S);
  if (c && !s.challenge && !c.ok(S, S.tally || {})) return `Next: ${c.text.toLowerCase()}.` + counted(S, c);
  if (have < top) return `Next: ${MEDALS[have + 1].toLowerCase()} at ${fmtRun(medalTime(S, have + 1))}.`;
  return say('allDone');
}
// Open hill goals: three at a time, each a little harder at each level.
const OPEN_GOALS = [
  { id: 'gates', text: L => `Pass ${15 + 10 * L} gates in one run`, ok: (S, T, L) => S.made >= 15 + 10 * L },
  { id: 'row', text: L => `${8 + 4 * L} gates in a row`, ok: (S, T, L) => S.bestStreak >= 8 + 4 * L },
  { id: 'clean', text: L => `${10 + 5 * L} gates before your first miss or fall`, ok: (S, T, L) => (S.firstSlip == null ? S.made : S.firstSlip) >= 10 + 5 * L },
  { id: 'touch', text: L => `${10 + 5 * L} gates without touching a flag`, ok: (S, T, L) => (S.firstTouch == null ? S.made : S.firstTouch) >= 10 + 5 * L },
  { id: 'jumps', text: L => `Fly ${1 + L} times in one run`, ok: (S, T, L) => T.jumps >= 1 + L, from: 3 },
  { id: 'banks', text: L => `Ride ${1 + L} banks in one run`, ok: (S, T, L) => T.berms.length >= 1 + L, from: 2 },
];
export function openGoals(level) {
  const pool = OPEN_GOALS.filter(g => !(g.from > level));
  return [0, 1, 2].map(i => pool[(level + i) % pool.length]).map(g => ({ id: g.id, text: g.text(level) }));
}
export const openGoalMet = (S, id, level) => { const g = OPEN_GOALS.find(q => q.id === id); return !!g && g.ok(S, S.tally || { berms: [] }, level); };

// The time the line above takes on a course: the yardstick for its medals.
// (performance, 2026-12-18: finding par and the fastest line skis the course eight times over,
// up to half a second on a phone, and it was done the moment a medal time was first wanted: at
// the finish line, or as Next opened a course. Now each is also a job worked a little at a time
// between frames (warmMedals, slalomwork.js), started while you ski and while a finish card is
// up, so the times are ready before they're wanted. Asked for sooner, they're found at once, as
// before; the answers are the same either way.)
const pars = new Map();
// a remix's medal times and ghosts are its own, and follow its dials
export const remixTag = S => (S && S.remix ? 'r' + JSON.stringify([REMIX.mirror, REMIX.layout, REMIX.wide, REMIX.fast, REMIX.by, REMIX.cap, REMIX.light, REMIX.byRun]) : '');
const parKey = S => S.mode + ':' + (S.mode === 'daily' ? S.day + JSON.stringify(DLEN) : S.course) + remixTag(S) + JSON.stringify([CTUNE[S.course] || 0, WALL, FLATS, SLUSH, POND, SETTER, ICE, BANKS, LANDED, BANKS_MORE, BERM, ICY, SKIM, REAL.pitch, REAL.skid, PITCH_SEEDS[S.course] || 0]);
const PIECE = 240;    // steps of the skier between pauses, worked between frames
// The same run again from the start (a remix stays a remix).
export const again = S => (S.mode === 'daily' ? newDaily(S.day) : newCourse(S.course, !!S.remix));
const freshOf = again;
function* parSteps(S) {
  const key = parKey(S);
  if (pars.has(key)) return pars.get(key);
  const T = freshOf(S);
  T.noDodge = true;   // medal times stay on the straight line (DODGE: "medals held")
  for (let i = 0; i < 60 * 300 && !T.ended; i++) { steer(T, follow(T)); step(T, 1 / 60); if (i % PIECE === PIECE - 1) yield; }
  pars.set(key, total(T));
  return pars.get(key);
}
const finish = it => { let r; do r = it.next(); while (!r.done); return r.value; };
export function par(S) {
  const key = parKey(S);
  if (!pars.has(key)) finish(parSteps(S));
  return pars.get(key);
}
// A thumb that holds still and moves only when the next gate's window no longer holds its line,
// then jumps to a spot inside as many gates ahead at once as it can: the laziest way down, and
// often the quickest, since a straight run scrubs no speed. Through flushes and on flats it skis
// the line. Steps of 1/60 s.
export const STILL = { marg: 1.2, lead: 0.55, tau: 0.18 };
// the thumbs fastest() tries: [marg, lead, tau]; a lazier one can be quicker, being smoother
export const STILLS = [[1.2, 0.55, 0.18], [1.8, 0.45, 0.25], [1.5, 0.5, 0.22], [1.2, 0.4, 0.3], [1.0, 0.6, 0.15], [0.8, 0.65, 0.12], [0.6, 0.7, 0.1]];
export function stillAim(S) {
  const g = S.gates[S.next], p0 = S.gates[S.next - 1], st = S.still || (S.still = { tx: S.x, at: S.x });
  if (!g || g.kind === 'closed' || (p0 && p0.kind === 'closed') || (S.flats && S.flats.length && onFlat(S, S.y + S.speed * 0.3))) { st.tx = st.at = follow(S); return st.at; }
  const P = S.stillHow || [STILL.marg, STILL.lead, STILL.tau], m = P[0], win = q => q.kind === 'closed' ? null : q.kind === 'single' ? (q.pass > 0 ? [q.pole + 1 + m, WIDE] : [0, q.pole - 1 - m]) : [q.x - q.w / 2 + m, q.x + q.w / 2 - m];
  const [a, b] = win(g), ahead = (g.y - S.y) / Math.max(10, S.speed);
  if ((st.tx < a || st.tx > b) && ahead < P[1] + 0.6) {
    let lo = -1e9, hi = 1e9;
    for (let i = S.next; i < S.gates.length; i++) {
      const w = win(S.gates[i]); if (!w) break;
      const L = Math.max(lo, w[0]), H = Math.min(hi, w[1]); if (L > H) break; lo = L; hi = H;
    }
    st.tx = clamp(st.tx, lo, hi);
  }
  st.at += (st.tx - st.at) * Math.min(1, (1 / 60) / P[2]);
  return st.at;
}
// The fastest line the game finds (for Diamond): the same skier, taking each gate at
// its edge, the string pulled tight. Only a clean run counts; else the line's own time.
const fasts = new Map();
const fastKey = S => S.mode + ':' + (S.mode === 'daily' ? S.day + JSON.stringify(DLEN) : S.course) + remixTag(S) + JSON.stringify([CTUNE[S.course] || 0, WALL, FLATS, SLUSH, POND, SETTER, TIGHT, STILLS, ICE, BANKS, LANDED, BANKS_MORE, BERM, ICY, SKIM, REAL.pitch, REAL.skid, PITCH_SEEDS[S.course] || 0]);
function* fastSteps(S) {
  const key = fastKey(S);
  if (fasts.has(key)) return fasts.get(key);
  let best = yield* parSteps(S);
  for (const how of ['tight', ...STILLS]) {
    const T = freshOf(S);
    if (how === 'tight') T.tight = true; else T.stillHow = how;
    T.noDodge = true;   // (Diamond held too: DODGE)
    for (let i = 0; i < 60 * 300 && !T.ended; i++) { steer(T, how === 'tight' ? follow(T) : stillAim(T)); step(T, 1 / 60); if (i % PIECE === PIECE - 1) yield; }
    if (T.ended && !T.missed && !T.falls) best = Math.min(best, total(T));
  }
  fasts.set(key, best);
  return best;
}
export function fastest(S) {
  const key = fastKey(S);
  if (!fasts.has(key)) { need('medals:' + key); if (!fasts.has(key)) finish(fastSteps(S)); }
  return fasts.get(key);
}
// Asks for a course's medal times to be found between frames (pri: lower comes first).
// S: a run, or just { mode, course, day } for one not built yet.
export function warmMedals(S, pri = 1e7) {
  if (!S || !((S.mode === 'course' && S.course >= 1 && S.course <= lastCourse()) || (S.mode === 'daily' && S.day > 0))) return;
  const key = fastKey(S);
  if (!fasts.has(key)) { const T = { mode: S.mode, course: S.course, day: S.day, ...(S.remix ? { remix: true } : {}) }; job('medals:' + key, () => fastSteps(T), pri); }
}
export const MEDALS = ['', 'Bronze', 'Silver', 'Gold', 'Diamond'];
const MARGIN = [0, 8, 3.5, 1];             // seconds over par that still earn bronze, silver, gold
// Gentle start: the first two courses give their medals more easily.
const GENTLE = [0, 14, 7, 2.5];
const marginOf = (S, m) => {
  if (S.mode === 'course' && S.course <= 2 && !S.remix) return GENTLE[m];   // (a remix is never gentle)
  // (Today's course on a weekend wins gold as close to par as the Black and Double black courses do)
  if (S.mode === 'daily' && DLEN.on && DLEN.grow) return dailyMargin(S, m) * Math.max(1, 1 + DLEN.grow * (par(S) / DLEN.ref - 1));
  if (m === 3 && S.mode === 'daily' && S.gold != null) return S.gold;
  return m === 3 && S.mode === 'course' && specOf(S.course).gold != null ? specOf(S.course).gold : MARGIN[m];
};
// (a longer Today's course gives its medals room in step with its length: DLEN.grow)
const dailyMargin = (S, m) => (m === 3 && S.gold != null ? S.gold : MARGIN[m]);
export const topMedal = () => 4;
const diamondAt = S => {
  const gold = par(S) + marginOf(S, 3), f = fastest(S), half = gold - SETTER.dpos * (gold - f);
  return Math.max(f + SETTER.dfloor, Math.min(half, f * (1 + SETTER.dshare), gold - SETTER.dunder));
};
export const medalTime = (S, m) => Math.round((m === 4 ? diamondAt(S) : par(S) + marginOf(S, m)) * 100) / 100;
// a missed gate or a fall rules Diamond out; the other medals go by time alone
const dirty = S => !!(S.missed || S.falls);
// What a missed gate costs (Jack, 2026-12-15, round 2 of the lessons page, my read): a miss still
// adds PENALTY seconds and can still win bronze or silver, but gold and up need every gate, so
// skipping a gate far off the fast line never buys gold. gates: the first medal that needs them all.
export const CLEAN = { gates: 3 };
export const missedOut = (S, m) => m >= CLEAN.gates && S.missed > 0;
export const medal = (S, time) => (time == null ? 0 : [4, 3, 2, 1].filter(m => m <= topMedal() && !(m === 4 && (dirty(S) || slowed(S) || helped(S))) && !missedOut(S, m)).find(m => time <= medalTime(S, m)) || 0);

// How far along the run is, for the music: down the course, or toward forty gates.
export const progress = S => clamp(timed(S) ? S.y / S.finish : openScore(S) / 40, 0, 1);
// How fast, for the music: 0 standing, about 0.75 at a Blue course's cruising speed, 1 on the wall.
export const flowOf = v => clamp((v - 8) / 74, 0, 1);

export function valid(S) {
  return !!S && (S.mode === 'open' || (S.mode === 'daily' && S.day > 0 && S.finish > 0) || (S.mode === 'course' && S.course >= 1 && S.course <= lastCourse() && S.finish > 0)) &&
    Array.isArray(S.gates) && Array.isArray(S.obs) && !!S.gen && Number.isFinite(S.x) && Number.isFinite(S.y) && Number.isFinite(S.time);
}

// 0:31.42
// ---------- the top bar (element 21; Jack's picks) ----------
// (Jack's picks, 2026-12-13.) Gate, Time, and the next medal you haven't won on this course with
// its time, as "For gold 0:24.5" (your best once you've won them all). A miss adds its seconds to
// the Time, and for a moment the Time reads "+3 s" in red, so the jump in the clock is explained.
// A thin strip across the top of the slope shows how far down you are, each gate made (brass) or
// missed (red), and a notch where the medal pace you're racing is now. On the Open hill the
// chances show as dots, filled for each left.
export const FLASH_FOR = 1.2;      // seconds a miss shows as "+3 s" in the Time
// How a missed gate shows (Jack, 2026-12-14: "a missed gate needs to be a bit more visually
// obvious"; before, its flags only went slack and grey as it slid away behind you): a red
// "Missed +3 s" pill pops up by the skier and rises away; the gate's line (where you should
// have gone) flashes red; and the top bar's "+3 s" shows red.
export const MISS_FOR = 1.5;       // seconds the chip shows
// The top bar's items for a run: [label, value] pairs. s: the course's stats; missAt: when the
// last gate was missed (on the run's clock); best: the Open hill's best score.
export function topItems(S, s = {}, missAt = null, best = 0) {
  if (!timed(S) && S.free) {
    const m = Math.floor(S.time / 60), sec = Math.floor(S.time % 60);
    return [['Free ride', ''], ['Time', `${m}:${String(sec).padStart(2, '0')}`], ['Gates', fmtNum(S.made)]];
  }
  if (!timed(S)) {
    const left = chancesLeft(S);
    return [['Gates', fmtNum(openScore(S))], ['Chances', '\u25cf'.repeat(left) + '\u25cb'.repeat(Math.max(0, CHANCES - left))], ['Best', fmtNum(Math.max(openScore(S), best || 0))]];
  }
  const gate = ['Gate', `${Math.min(passed(S) + (S.ended ? 0 : 1), S.gates.length)} of ${S.gates.length}`];
  const t = total(S);
  let time = fmtRun(Math.floor(t * 10) / 10).slice(0, -1);
  const flash = missAt != null && !S.ended && S.time - missAt < FLASH_FOR;
  if (flash) time = `+${PENALTY} s`;
  const clock = flash ? ['Time', time, 'sl-miss'] : ['Time', time];
  if (S.practice) return [gate, clock, ['Practice', 'no medal']];
  const have = (s && s.medal) || 0;
  const goal = have < topMedal() ? [`For ${have + 1 === 4 ? MEDALS[4] : MEDALS[have + 1].toLowerCase()}`, fmtRun(medalTime(S, have + 1)).slice(0, -1)] : ['Best', s && s.bestTime != null ? fmtRun(s.bestTime).slice(0, -1) : '\u2013'];
  return [gate, clock, goal];
}
// The strip across the top of the slope: progress down the course, each gate's
// state, and where the pace ghost is (a distance down the hill), or null.
export function stripOf(S, paceY = null) {
  if (!timed(S) || !(S.finish > 0)) return null;
  return {
    at: clamp(S.y / S.finish, 0, 1), gates: S.gates.map(g => [g.y / S.finish, g.state || 0]), pace: paceY != null ? clamp(paceY / S.finish, 0, 1) : null,
    ...(BANK_COUNT.cue.includes('bar') && ticksOn(S, 'bank') ? { banks: bankMarks(S) } : {}),
  };
}
// each bank under the strip: [where, 1 ridden | 2 passed without riding it | 0 still to come]
function bankMarks(S) {
  const rode = (S.tally && S.tally.berms) || [];
  return (S.patches || []).filter(p => p.kind === 'berm').map(p => [p.y / S.finish, rode.includes(p.y) ? 1 : S.y > p.y + p.ry ? 2 : 0]);
}

// ---------- start and finish cards (element 22; Jack's picks) ----------
// (Jack's picks, 2026-12-13 and 12-14.) The start card shows the course's new thing in a little
// moving picture, the hint line skiing through it (the real drawing, from the course itself), and
// the four goals as a row of chips, ticked when done. The finish card: your time big, how it
// compares with your best, the medal, the medal ladder, the goals as quiet marks, and only the
// rows that matter. ("The gate by gate against the hint line is not helpful in the finish screen.
// Remove it.")
// A calm finish card (Jack, 2026-12-14 8:47 PM MT, "busy and unrefined"; my read, built on his
// card pick): each thing said once (misses and falls only on Your run; no Falls row; no "Next:"
// line the ladder already says), one line per medal, the goals as small quiet marks, Practice as
// one quiet line that opens its own sheet, red only for what's next.
// The finish card's medal ladder (Jack, 2026-12-14): every medal with its time, your
// run in its place, the next medal you don't hold here ringed with what it takes. s: the course's
// statistics after this run.
export function ladderOf(S, s) {
  const t = total(S), have = s.medal || 0, top = topMedal(), next = have < top ? have + 1 : 0;
  const gap = m => Math.max(0.01, Math.round((t - medalTime(S, m)) * 100) / 100);
  const need = m => {
    const slow = t > medalTime(S, m), clean = m === 4 && dirty(S), gates = m < 4 && missedOut(S, m);
    if (!slow && m === 4 && !clean && slowed(S)) return say('fastEnoughSpeed');
    if (!slow) return clean ? say('fastEnoughClean') : gates ? say('fastEnough') : '';
    return say('away', gap(m).toFixed(2)) + (m === 4 ? ', with every gate and no falls' : m >= CLEAN.gates && S.missed ? ', with every gate' : '');
  };
  const rungs = [];
  for (let m = top; m >= 1; m--) rungs.push({ m, time: medalTime(S, m), held: have >= m, next: m === next, need: m === next ? need(m) : '', note: '' });
  const slips = [S.missed ? `${S.missed} missed (+${S.missed * PENALTY} s)` : '', S.falls ? `${S.falls} fall${S.falls === 1 ? '' : 's'}` : ''].filter(Boolean).join(', ');
  // rungs run fastest first: your run stands just above the first medal time it beats
  let at = rungs.findIndex(q => q.time >= t);
  if (at < 0) at = rungs.length;
  return { rungs, you: { time: t, note: slips, at } };
}
// The medal moment on the finish card (Jack, 2026-12-13: "make the medal obtained more prominent
// and beautiful; really reward the player, visually and with sound, for medals and other
// accomplishments"; round 2: "each medal's reward more visually stunning and pleasing to hear than
// the one before, graduated from bronze to Diamond; Diamond incredibly sophisticated, sparkly,
// refined, polished, elite"; his picks, all my read). A medal won this run arrives as a real medal
// on its ribbon, big, at the top of the card: it falls in, swings and settles, light sweeps across
// it, and snow and gold sparkles and soft rays burst from behind it as it lands, each medal a step
// up (bigger, longer, more light, more music; bronze modest, silver bright, gold grand). Diamond
// comes in a jewel box: a midnight-velvet case opens, a platinum medal set with a brilliant-cut
// stone descends slowly into it and settles with no bounce, fire flashes in the facets. A fanfare
// in the Score grows with the medal (Diamond's ends in a crystal coda), timed with the card. Goals
// won this run light up one by one, each with a rising bell. A medal you already had shows smaller,
// with no ceremony.
// The courses menu (element 25; Jack, 2026-12-14, "a for all"; polish page 2026-12-14): a
// panorama trail map of the mountain, with the lists still a tap away. Courses opens to the map
// the first time (after that to whichever you used last), runs not open yet lie under cloud, each
// sign shows its medal, best time and goals, a sign opens a card with the course's picture, best,
// goals and Go, the ≡ menu has "Next course", and the map opens on the course you're on. text: the
// signs' name size in px. Tidy (Jack's screenshots, 2026-12-14): no dark "Bronze on every … to
// open" pills over the mountain (the clouds say shut; a tap on a shut sign says what opens it), a
// padlock on a shut run's name, Whole mountain as a small round button, the list says it once per
// run in quiet ink, and the status line and buttons under the map step away while it is open.
export const MAP = { text: 13 };
// when (seconds after the card opens) the medal lands and the first goal chip rings, and the
// time between chips: the drawing and the music both keep to these
export const CEREMONY_AT = { medal: 0.36, chips: 1.5, gap: 0.3 };
// the same for a medal m on the graded ladder: a better medal takes longer to arrive and holds the
// stage longer before the goals ring (Diamond, descending slowly, lands at almost a second)
export const atOf = m => {
  if (!m) return CEREMONY_AT;
  return { medal: m === 4 ? 0.95 : [0, 0.36, 0.4, 0.46, 0.5][m], chips: [0, 1.6, 2.2, 2.8, 3.9][m], gap: m >= 3 ? 0.34 : 0.3 };
};
// Element 24, vibration (2026-12-13). What a run feels like under the thumb. On an iPhone a web
// page has one tick, one strength; Slalom gets it while the thumb steers through a switch kept
// under the thumb (core/dragtick.js), so a tick plays on the thumb's next movement. On Android
// each feel has its own weight (navigator.vibrate); an App Store build would use the iPhone's
// full set (core/feel.js). Jack's picks (2026-12-13, all my read): tick while steering on an
// iPhone; every gate made, a pole hit, a fall (and sinking, a creek, the ridge), a landing (in
// the zone, or a hard one), hard bumps (a stumble, the ridge's edge), each skating stroke on the
// flats, the start tap and crossing the line. wait: how long a tick may wait for the thumb to
// move, in seconds (later, it is dropped).
export const VIBE = { wait: 0.15 };
export const setVibe = o => Object.assign(VIBE, o);
// What one step's events are felt as: a list of feels (core/feel.js names), strongest first.
// One a step at most is played (a tick cannot be told from two at once).
// With IMPACT (slalomimpact.js) feel 'scaled', a hit is felt as how hard it was: a pattern
// { feel, pattern } in place of the feel's name (haptics.run plays either).
export function feelsOf(events) {
  const out = [];
  if (IMPACT.on && IMPACT.feel === 'scaled') {
    const hits = events.filter(e => e.hit);
    if (hits.length) {
      const rankOf = h => ['fall', 'stumble', 'wobble', 'bend', 'glance'].indexOf(h.outcome);
      const h = hits.map(e => e.hit).sort((a, b) => rankOf(a) - rankOf(b))[0];
      const pattern = feelOfHit(h);
      if (pattern) return [{ feel: h.outcome === 'fall' ? 'heavy' : h.outcome === 'stumble' ? 'rigid' : h.outcome === 'wobble' ? 'medium' : 'light', pattern }];
    }
  }
  for (const e of events) {
    if (e.gate && e.made) out.push(e.last ? 'success' : e.streak && e.streak % 5 === 0 ? 'medium' : 'light');
    if (e.fall) out.push('heavy');
    else if (e.pole) out.push('rigid');
    if (e.land && (e.zone || e.hard)) out.push(e.hard ? 'heavy' : 'medium');
    if (e.stumble || e.edge) out.push('rigid');
    if (e.skate) out.push('select');
    if (e.finish) out.push('success');
  }
  const rank = ['heavy', 'success', 'rigid', 'medium', 'warning', 'light', 'soft', 'select'];
  return out.sort((a, b) => rank.indexOf(a.feel || a) - rank.indexOf(b.feel || b));
}
// The four goals of a course as chips: { text, done }.
export function goalChips(S, s = {}) {
  if (!timed(S)) return [];
  const met = goalsMet(s), gold = fmtRun(medalTime(S, 3)).slice(0, -1);
  const out = [{ text: 'Every gate', done: met[0] }, { text: 'No falls', done: met[1] }, { text: 'Gold ' + gold, done: met[2] }];
  const c = challengeOf(S);
  if (c) out.push({ text: 'Challenge', done: !!met[3], long: c.text });
  return out;
}
// Where down the course its new thing first comes (for the start card's picture), or null.
export function thingY(S) {
  const ys = [];
  const add = (arr, f) => { for (const q of arr || []) { const y = f(q); if (y != null && y > 20) { ys.push(y); break; } } };
  add(S.patches, p => p.y - p.ry); add(S.ramps, r => r.y - 8); add(S.crests, c => c.y); add(S.cornices, c => c.y);
  add(S.ridges, r => r.y0); add(S.creeks, c => c.y); add(S.walls, w => w.y0); add(S.flats, w => w.y0);
  add(S.slush, w => w.y0); add(S.ponds, w => w.y0); add(S.gusts, b => b.y0);
  add(S.gates, g => (g.delay || g.alt || g.kind === 'single' || g.mound ? g.y - 20 : null));
  add(S.obs, o => (o.kind === 'tower' || o.lane ? o.y - 10 : null));
  return ys.length ? Math.min(...ys) : null;
}
export function fmtRun(t) {
  if (t == null) return '–';
  const c = Math.round(t * 100), m = Math.floor(c / 6000), s = Math.floor(c / 100) % 60, h = c % 100;
  return `${m}:${String(s).padStart(2, '0')}.${String(h).padStart(2, '0')}`;
}

// ---------- saves, runs that open, the map's signs, ghosts ----------

export const courseKey = n => 'slalom-c' + n + layoutTag(n);
export const keyOf = (mode, course, remix = false) => (mode === 'course' ? courseKey(course) + (remix ? 'r' : '') : mode === 'daily' ? 'slalom-daily' : 'slalom-open');
export const courseName = course => SIGS[sigOf(course)].name;
export const remixName = course => courseName(course) + ' remix';
export const nameOf = (mode, course, remix = false) => (mode === 'course' ? (remix ? remixName(course) : courseName(course)) : mode === 'daily' ? 'Today’s course' : 'Open hill');
const cap = t => t[0].toUpperCase() + t.slice(1);
// "Every gate ✓  No falls ✓  Gold –"
export const listOf = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
export const dateOf = day => new Date(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
// Today's statistics for the course of the day: yesterday's best is not today's, and nor are
// yesterday's goals (before 0.7, "Every gate" and "No falls" stayed ticked from any day before).
// What carries over: the days skied, the days with a medal, and the last day's result (prev).
export function dailyStats(day = dayOf()) {
  const s = stats.get('slalom-daily');
  if (s.day === day && (s.v || 1) === DAILY.v) return s;
  const same = s.day === day;        // today, from an older version of the daily courses
  const prev = !same && s.day && s.bestTime != null ? { day: s.day, time: s.bestTime, medal: s.medal || 0 } : s.prev || null;
  return { played: 0, won: 0, streak: 0, bestStreak: 0, bestTime: null, bestScore: null, day, v: DAILY.v, days: s.days || 0, medals: s.medals || 0,
    ...(prev ? { prev } : {}), ...(same && s.bestTime != null ? { counted: true } : {}), ...(same && s.medal ? { medaled: true } : {}) };
}
export const dailyStatsOf = dailyStats;   // for tests
// the day before a date, as a date number
const dayBefore = day => { const d = new Date(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100); d.setDate(d.getDate() - 1); return dayOf(d); };
// "Yesterday: 0:27.9, silver. Days skied: 12.", or ''
export function dailyLine(s, day = dayOf()) {
  const y = s.prev && s.prev.day === dayBefore(day) ? `Yesterday: ${fmtRun(s.prev.time).slice(0, -1)}${s.prev.medal ? ', ' + MEDALS[s.prev.medal].toLowerCase() : ''}.` : '';
  const d = (s.days || 0) >= 2 ? `Days skied: ${fmtNum(s.days)}.` : '';
  return [y, d].filter(Boolean).join(' ');
}
export const statsOf = (mode, course, remix = false) => (mode === 'daily' ? dailyStats() : stats.get(keyOf(mode, course, remix)));
// A course's remix opens with REMIX.unlock on the course itself (its medal, this season).
export const remixOpen = n => REMIX.on && n >= 1 && n <= lastCourse() && (REMIX.unlock === 'open' || (stats.get(courseKey(n)).medal || 0) >= (REMIX_AT[REMIX.unlock] || 3));
// what a course's remix changes, in plain words: "Mirrored, at night, with tighter gates, a touch faster."
const LIGHT_WORDS = { night: 'at night', dusk: 'at dusk', dawn: 'at first light', nightfall: 'into the night' };
export function remixWords(n) {
  const own = specOf(n).light || null, light = remixLight(n), h = remixHarder(n), out = [];
  if (REMIX.mirror) out.push('mirrored');
  if (light !== own) out.push(light ? LIGHT_WORDS[light] || 'in other light' : 'by day');
  if (REMIX.layout === 'new') out.push('new gates');
  if (h.wide < 0.97) out.push('tighter gates'); else if (h.wide > 1.03) out.push('wider gates');
  if (h.fast >= 0.5) out.push('a touch faster');
  const t = listOf(out);
  return t ? t[0].toUpperCase() + t.slice(1) + '.' : 'The same course.';
}
// A course's three goals (Jack's picks, 2026-12-11): every gate, no falls, gold. A clean run
// from before there were goals counts for the first two.
export const GOALS = ['Every gate', 'No falls', 'Gold'];
export const goalsMet = s => [!!(s.allGates || s.clean), !!(s.noFalls || s.clean), (s.medal || 0) >= 3, !!s.challenge];
// A run is open when every course of the run before has a bronze or better (Jack, 2026-12-14:
// "require at least bronze on every course in a run before the next run will unlock"), or when
// one of its own courses already has been played (so no one loses a course they have skied).
// Next after The Summit goes on to Backcountry, then Spring (Jack: "no option in the finish screen
// to continue on to backcountry and so on"), and after the last course of the line the finish card
// offers the Open hill instead of Next (Jack's note on his picks).
export const before = r => (r >= RUNS.length ? 1 : r - 1);          // a side area opens once Blue is won
const doneBy = (s, w) => (s.medal || 0) >= 1 || (w.won || 0) > 0;
const wasOf = n => (courseKey(n) === 'slalom-c' + n ? {} : stats.get('slalom-c' + n));
// A run open when a new season began stays open that season, where the season keeps runs open
// (slalomseason.js, runs 'open': the list is in season:runs).
const seasonKeeps = r => { const k = store.get('season:runs', []); return Array.isArray(k) && k.includes(r); };
export function runOpen(r, get = n => stats.get(courseKey(n)), was = wasOf) {
  if (r <= 0 || seasonKeeps(r)) return true;
  // a run opened under an earlier layout of the courses stays open
  const done = n => doneBy(get(n), was(n));
  return coursesOf(before(r)).every(done) || coursesOf(r).some(n => (get(n).played || 0) > 0 || (was(n).played || 0) > 0);
}
// the last course of the line Next follows: nothing after it in its run or any run after
export const lastOfLine = n => { const r = runOf(n), list = coursesOf(r); if (list[list.length - 1] !== n) return false; for (let q = r + 1; q < allRuns().length; q++) if (coursesOf(q).length) return false; return r >= RUNS.length - 1; };
// What a shut run waits for, in a few words: "Bronze on 2 more Blue courses".
export function lockWhy(r, get = n => stats.get(courseKey(n)), was = wasOf) {
  const b = before(r), name = RUNS[b];
  const left = coursesOf(b).filter(n => !doneBy(get(n), was(n))).length;
  return left >= coursesOf(b).length ? `Bronze on every ${name} course to open` : `Bronze on ${left} more ${name} course${left === 1 ? '' : 's'} to open`;
}
export const runWord = r => (r < RUNS.length ? 'the ' + RUNS[r] + ' run' : allRuns()[r]);
// The course after n, when there is one and its run is open: the next of the six, or of the
// side area. The last of Double black goes on to the first open side area, and Backcountry's
// last to Spring; after Spring the line ends.
export function nextCourse(n) {
  if (!(n >= 1)) return null;
  const r = runOf(n), list = coursesOf(r), i = list.indexOf(n);
  let after = n < 24 ? n + 1 : i >= 0 && i < list.length - 1 ? list[i + 1] : null;
  if (after == null && r >= RUNS.length - 1) {
    for (let q = r + 1; q < allRuns().length && after == null; q++) if (coursesOf(q).length && runOpen(q)) after = coursesOf(q)[0];
  }
  return after != null && after <= lastCourse() && runOpen(runOf(after)) ? after : null;
}
// The trail map's signs: every course on its run, Today's course at the lodge, the Open hill.
export function mapSigns(here = {}) {
  const out = [];
  allRuns().forEach((runName, r) => {
    const ns = coursesOf(r);
    if (!ns.length) return;
    const open = runOpen(r), why = open ? '' : lockWhy(r);
    ns.forEach((n, k) => {
      const s = stats.get(courseKey(n)), met = goalsMet(s);
      // (REMIX: an open remix's own medal and best ride along on its course's sign)
      const x = remixOpen(n) ? stats.get(keyOf('course', n, true)) : null;
      out.push({ id: n, run: r, k, n: ns.length, name: courseName(n), runName: r < RUNS.length ? runName + ' run' : runName, open, why,
        medal: s.medal || 0, goals: s.won > 0 ? [met.filter(Boolean).length, met.length] : null, best: s.bestTime != null ? fmtRun(s.bestTime) : '',
        here: here.mode === 'course' && here.course === n,
        ...(x ? { rx: { medal: x.medal || 0, best: x.bestTime != null ? fmtRun(x.bestTime) : '' } } : {}) });
    });
  });
  const d = dailyStats(), o = stats.get('slalom-open');
  const today = dayOf(), like = likeOf(today);
  out.push({ id: 'daily', run: 'daily', name: 'Today’s course', runName: like != null ? `${weekdayName(today)}: like ${RUNS[like]}` : dateOf(today), open: true, medal: d.medal || 0, goals: null,
    best: d.bestTime == null ? (like != null ? `Like ${RUNS[like]}` : dateOf(today)) : fmtRun(d.bestTime), here: here.mode === 'daily', ...(like != null ? { like } : {}) });
  out.push({ id: 'open', run: 'open', name: 'Open hill', runName: 'Never ends', open: true, medal: 0, goals: null,
    best: o.bestScore == null ? 'Never ends' : `${fmtNum(o.bestScore)} gates`, here: here.mode === 'open' });
  return out;
}
// The run kept to ski beside: { time, x: [...], y: [...] }, one place every GHOST_STEP seconds.
// Jack found a second skier too distracting (2026-12-11), so the ghost is drawn as a soft
// light with a short tail, shown only when it is within GHOST_NEAR of the skier, and each
// gate shows how far ahead or behind the ghost you are.
export const GHOST_STEP = 0.1;
export const GHOST_NEAR = 20;      // down-the-hill distance within which the ghost shows
const GHOST_FADE = 8;              // and over which it fades in and out
export const GHOST_TAIL = 0.7;            // seconds of tail behind it
// The finish card's buttons (Jack, 2026-12-14: "I don't like having to scroll down to see the
// buttons"): Retry and Next side by side, pinned to the card's foot, Close a ✕ at the top.
// How to pause while skiing (Jack, 2026-12-14: "How should user pause while playing?"): a ‖ at
// the top right of the slope while you ski (and P, Space or Escape on a keyboard).
// In Safari on an iPhone or iPad: once, after the first finish, a small line on the finish card
// (Safari's bars take about 190 px of the slope). Replaces the toast at every launch.
export const HOME_TIP = 'Tip: add Slalom to your Home Screen for a bigger slope. Tap Share, then Add to Home Screen.';
// Lessons from the most-loved games (Jack's picks, 2026-12-15: "quick wins first").
// QUICK (Super Meat Boy, Trials, Trackmania: back in play at once): once you've skied a course
// this session, Retry skips its start card and counts you in: 3, 2, 1, GO.
// Jack's picks (2026-12-15, "too fast and unrefined" at 0.3 s a number): big numbers in a ring
// that empties, then a red GO; start beeps; a light tick a number, a firmer one on GO.
//   each   seconds a number shows with no music
//   least  with music the count lands on its beats: the whole number of beats nearest `each`,
//          but never under `least` seconds (so a quick track counts in two beats a number)
//   go     seconds GO stays before it fades (the run is already going)
export const QUICK = { each: 0.75, least: 0.55, go: 0.28 };

// How fast the count goes: `each` seconds a number, and `first` for the 3, which shows at once
// and lasts until a beat of the music (so 2, 1 and GO land on beats), never under `least`.
// `beat` is sound.beat ({eighth, since, count}, null with no music playing).
export function countPace(beat) {
  if (!beat || !(beat.eighth > 0)) return { each: QUICK.each, first: QUICK.each };
  const q = beat.eighth * 2;
  let n = Math.max(1, Math.round(QUICK.each / q));
  if (n * q < QUICK.least) n++;
  const into = (((beat.count % 2) + 2) % 2) * beat.eighth + beat.since;   // time since the last beat
  let wait = q - into;
  if (wait >= q - 0.005 || wait < 0) wait = 0;
  return { each: n * q, first: wait >= QUICK.least ? wait : wait + n * q };
}

// The start beeps (a race start's clock): a short high one on each number, a longer, higher
// one on GO. A soft triangle tone, samples at `rate` for sound.noise().
export function countBeep(last) {
  const f = last ? 1320 : 880, dur = last ? 0.42 : 0.14;
  return rate => {
    const n = Math.ceil((dur + 0.02) * rate), out = new Float32Array(n), a = 0.008;
    for (let i = 0; i < n; i++) {
      const t = i / rate, ph = (t * f) % 1;
      const tri = 4 * Math.abs(((ph + 0.75) % 1) - 0.5) - 1;   // starts at 0, rising
      const env = t < a ? t / a : Math.max(0, Math.exp(Math.log(0.0036) * (t - a) / (dur - a)));
      out[i] = tri * env;
    }
    return out;
  };
}
// TRIES (Lonely Mountains: Snow Riders leaves your earlier tracks in the snow): your last few
// tries at this course this session, as faint lines on the snow, with a scuff where you fell.
// count: how many (0 = none); alpha: how strong the newest is (older ones fainter).
export const TRIES = { count: 3, alpha: 0.3 };
// ASSIST (Celeste's Assist Mode): the game runs slower, picked in Settings. The clock counts the
// run's own time, so medals up to gold count as ever; Diamond needs full speed.
export const ASSIST = { speeds: [1, 0.9, 0.8, 0.7] };
export const assistSpeed = () => { const v = +store.get('opt:slalom:speed', 1); return ASSIST.speeds.includes(v) ? v : 1; };
export const slowed = S => (S.assist || 1) < 1;
// HINTS (Jack, 2026-12-18: "too difficult to click the hint button and maintain control during
// active play"). The line used to come only from the Hint button in the bottom bar, so asking for it
// meant lifting the steering thumb at speed, and its words came as a 20-35 word toast nobody can
// read on the move. Now:
//   line: the Settings pick (Play > Hint line), stored at opt:slalom:hint: 'off' (only when you
//     ask), 'slip' (on by itself for the next gates after a missed gate or a fall) or 'always'.
//   button: 'hold' (Hint holds the run: the line and its words show, tap the snow to go on) or
//     'line' (as through 0.23.0: the line plus a toast while you keep skiing).
//   card: true shows the line through the first gates on the start card and the 3-2-1 (and the
//     start of a practice), unless the pick is 'off'.
//   diamond: true means a run with the line always on, or Hint pressed, can't win Diamond (like
//     Game speed under 100%). The line that comes by itself after a slip or at the start never
//     counts: a slip already keeps Diamond out of reach.
export const HINTS_V1 = { line: 'off', button: 'line', card: false, diamond: false };
export const HINTS = { line: 'slip', button: 'hold', card: true, diamond: false };
export const setHints = o => Object.assign(HINTS, o);
export const HINT_LINES = ['off', 'slip', 'always'];
export const hintLine = () => { const v = store.get('opt:slalom:hint', HINTS.line); return HINT_LINES.includes(v) ? v : HINTS.line; };
export const helped = S => !!(HINTS.diamond && S && S.helped);
// VIEW (racing games show more road the faster you go): near the course's top speed the skier
// rides higher on the screen, so more slope shows ahead. ahead: how much higher, as a share of
// the screen (.06 = about 8% more slope ahead); from: the share of top speed where it starts;
// ease: seconds to settle; streaks: faint lines rushing past at the very top (0 = none).
export const VIEW = { ahead: 0.06, from: 0.7, ease: 0.6, streaks: 0.6 };
export const setView = o => Object.assign(VIEW, o);
// How near the course's top speed the skier is now, 0 to 1 (for the view and the streaks).
export const speedShare = S => { const gr = S && S.gates && S.gates.length ? grade(S, S.mode === 'open' ? (S.from || 0) + passed(S) : Math.min(passed(S), S.gates.length - 1)) : null; return gr && gr.speed ? clamp(S.speed / gr.speed, 0, 1.2) : 0; };
// How often the gap to the pace ghost shows (Jack, 2026-12-14: "too frequent"): at about a
// quarter, half and three quarters of the way down, and when you go from ahead to behind (or
// back), no closer than flip gates after the last one. hold: seconds it shows.
export const GAPS = { flip: 3, hold: 2.2 };
// Which gates show the gap: i is the gate's place (0 first) of n; last = the gate it last showed
// at (-1 for none), was = the gap then (s, + behind).
export function gapShows(i, n, v, last, was, G = GAPS) {
  if (n < 4) return i === n - 1;
  const marks = [0.25, 0.5, 0.75].map(f => Math.round(f * n) - 1);
  if (marks.includes(i)) return true;
  return G.flip > 0 && last >= 0 && was != null && i - last >= G.flip && Math.abs(v) >= 0.1 && Math.sign(v) !== Math.sign(was) && Math.abs(was) >= 0.1;
}

// Which ghost to ski beside (Jack's pick, 2026-12-12): the pace of the next medal you haven't won
// there, bronze, then silver, then gold, then Diamond: the hint line slowed to that time; once
// you have them all, your best. What it races is the player's choice in the menu (Jack,
// 2026-12-15, round 2 of the lessons page, my read): Medal (the default), Best, or Off. With no
// best run kept yet, Best races the next medal until there is one.
export const PACE_MODES = [['next', 'Medal'], ['best', 'Best'], ['off', 'Off']];   // short: fits the menu on the smallest iPhone
export const paceMode = () => {
  const v = store.get('opt:slalom:ghost', true);
  if (v === false || v === 'off') return 'off';
  return v === 'best' ? 'best' : 'next';
};
// The gold pace as a ghost: the hint line's run, its clock stretched to the gold time.
const paces = new Map();
export function paceGhost(S, m = 3) {
  const key = S.mode + ':' + (S.mode === 'daily' ? S.day + JSON.stringify(DLEN) : S.course) + remixTag(S) + ':' + m + JSON.stringify([CTUNE[S.course] || 0, BANKS_MORE, BERM, ICY, SKIM, REAL.pitch, REAL.skid]);
  if (!paces.has(key)) {
    const T = again(S), xs = [], ys = [];
    for (let i = 0; i < 60 * 300 && !T.ended; i++) { if (i % 3 === 0) { xs.push(T.x); ys.push(T.y); } steer(T, follow(T)); step(T, 1 / 60); }
    xs.push(T.x); ys.push(T.y);
    // its own clock runs the hint line's raw time stretched so that, with the same bonuses, it finishes on the medal time
    const time = medalTime(S, m), k = T.time / (time + T.time - total(T)), x = [], y = [];
    // place i of the ghost is where the hint line was at i * GHOST_STEP * k seconds
    for (let i = 0; i * GHOST_STEP * k * 20 < xs.length - 1; i++) {
      const f = i * GHOST_STEP * k * 20, j = Math.floor(f), u = f - j;
      x.push(Math.round((xs[j] + (xs[j + 1] - xs[j]) * u) * 10) / 10); y.push(Math.round((ys[j] + (ys[j + 1] - ys[j]) * u) * 10) / 10);
    }
    paces.set(key, { time, pace: m, day: S.day || 0, x, y });
  }
  return paces.get(key);
}
// Practice from a gate (Jack, 2026-12-14 7:30 PM MT, "proceed with a"; lessons page C3, my read):
// the finish card offers a gate to start from; the hint line skis you there unseen, then you take
// over at its speed after a 3-2-1. Nothing counts: no medal, no times, no ghost, no stats. Retry
// repeats the practice until Full run (or another course).
// PRACTICE_START (Jack, 2026-12-18: "difficult to turn the skier towards the next gate in time"):
// practice drops her in at full speed just past a gate, about a second above the next one, so a
// thumb half a second late missed that gate 27% of the time (measured on courses 1 to 24). lead:
// seconds she holds the hint line on her own after GO, until your thumb moves (a moment only, like
// getting up after a fall, so not steering never skis a course for you). roll: share of her speed
// she starts with (1 = full speed, as skied there). PRACTICE_START_V1 is as through 0.21.0.
export const PRACTICE_START = { lead: 1.2, roll: 1 };
export const PRACTICE_START_V1 = { lead: 0, roll: 1 };
export const setPracticeStart = o => Object.assign(PRACTICE_START, o);
export function practiceRun(S0, k) {
  const T = again(S0);
  k = clamp(k | 0, 1, T.gates.length);
  for (let i = 0; i < 60 * 300 && T.next < k - 1 && !T.ended; i++) { steer(T, follow(T)); step(T, 1 / 60); }
  // the clock starts again at 0, so every moment stamped on the way down moves back with it
  const t0 = T.time, back = o => {
    if (Array.isArray(o)) { for (const q of o) if (q && typeof q === 'object') back(q); return; }
    for (const [key, v] of Object.entries(o)) {
      if (typeof v === 'number' && (key === 'at' || (o === T ? /At$|^faT$/.test(key) : o === T.sk && (key === 't' || key === 'last')))) o[key] = v - t0;
      else if (v && typeof v === 'object' && key !== 'gen') back(v);
    }
  };
  back(T);
  Object.assign(T, { time: 0, made: k - 1, missed: 0, falls: 0, streak: 0, bestStreak: 0, touched: 0, bonus: 0, flow: 0, started: false, ended: false, practice: k });
  delete T.tally;
  if (PRACTICE_START.lead > 0) T.lead = PRACTICE_START.lead;
  if (PRACTICE_START.roll < 1) T.speed *= PRACTICE_START.roll;
  return T;
}
// Where players practice, named the way they think of it (Jack, 2026-12-14 7:54 PM MT, my read D):
// up to three spots that fit the run just skied, a gate before the trouble so you can line up
// (Q2 a); on a clean run, the course's new thing and the last stretch (Q1 a). k: the gate the
// practice starts before (1 = from the top).
export const SPOT_THING = { single: 'single flags', deep: 'deep snow', lake: 'ice', jump: 'jump', field: 'moguls', fork3: 'forks', rollers: 'crests', gully: 'banks', cornice: 'cornice', kickers: 'jumps', ridge: 'ridge', delay: 'long way round', bridge: 'bridge', camber: 'sidehill', wall: 'wall', flat: 'flat', slush: 'slush', pond: 'pond', gust: 'wind', lift: 'towers' };
export const SPOTS = { before: 1, last: 4, most: 3 };
export const gateIndexAt = (S, y) => { const i = S.gates.findIndex(g => g.y >= y); return i < 0 ? S.gates.length : i + 1; };
export function spotsOf(S, falls = []) {
  const n = S.gates.length, out = [], from = g => clamp(g - SPOTS.before, 1, n);
  const add = (label, k, why) => { if (!out.some(q => q.k === k)) out.push({ label, k, why }); };
  const miss = S.gates.findIndex(g => g.state === 2);
  if (miss >= 0) add('Where you missed', from(miss + 1), 'miss');
  if (falls.length) add('Where you fell', from(gateIndexAt(S, falls[0].y)), 'fall');
  const sig = S.mode === 'course' ? sigOf(S.course) : null, ty = sig && SPOT_THING[sig] ? thingY(S) : null;
  if (ty != null) add('The ' + SPOT_THING[sig], from(gateIndexAt(S, ty)), 'thing');
  if (n > SPOTS.last + 2) add('The last stretch', from(n - SPOTS.last + 1), 'last');
  return out.slice(0, SPOTS.most);
}
// Where to start the strip's pointer: the first spot, else halfway.
export const troubleGate = (S, falls = []) => (spotsOf(S, falls)[0] || { k: clamp(Math.ceil(S.gates.length / 2), 1, S.gates.length) }).k;

// Where a kept run was at `time` on its own clock: { x, y, lean }, or null once it has finished.
export function ghostPlace(G, time) {
  if (!G || !G.x || !G.x.length || time < 0) return null;
  const f = time / GHOST_STEP, i = Math.floor(f), n = G.x.length - 1;
  if (i >= n) return null;
  const u = f - i;
  return { x: G.x[i] + (G.x[i + 1] - G.x[i]) * u, y: G.y[i] + (G.y[i + 1] - G.y[i]) * u, lean: (G.x[i + 1] - G.x[i]) / Math.max(0.5, G.y[i + 1] - G.y[i]) };
}
// How strongly to show the ghost, 0 to 1, when the skier is at y: full when near, none far off.
export const ghostShown = (p, y) => (p ? clamp(1 - (Math.abs(p.y - y) - GHOST_NEAR) / GHOST_FADE, 0, 1) : 0);
// When, on its own clock, a kept run came down to y; null if it never did.
export function ghostTimeAt(G, y) {
  if (!G || !G.y) return null;
  for (let i = 1; i < G.y.length; i++) {
    if (G.y[i] >= y) return (i - 1 + clamp((y - G.y[i - 1]) / ((G.y[i] - G.y[i - 1]) || 1), 0, 1)) * GHOST_STEP;
  }
  return null;
}
// One course (or one day's course): what QUICK and TRIES keep things by.
// a kept daily run is today's course only if it was skied on today's version of the daily courses
export const sameDaily = (kept, S) => kept.day === S.day && (kept.v || 1) === DAILY.v;
export const runKey = S => S.mode + ':' + (S.mode === 'daily' ? S.day : S.course) + (S.remix ? 'r' : '');
// where a finished run is kept as a ghost (exported for the sweep's test)
export const ghostKeyOf = S => 'slalom:ghost:' + (S.mode === 'daily' ? 'daily' : 'c' + S.course + (GHOST_V[S.course] ? 'v' + GHOST_V[S.course] : '') + layoutTag(S.course) + (S.remix ? 'r' : ''));
// A course relaid gets a new ghost key (GHOST_V, layoutTag), and its old ghost would stay in
// storage for good. Once a launch, every kept ghost no course can use any more is cleared.
// storage: localStorage, or a stand-in in the tests. Returns the keys cleared.
export function sweepGhosts(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return [];
  const NS = 'slalom:', live = new Set([ghostKeyOf({ mode: 'daily' })]);
  for (let n = 1; n <= lastCourse(); n++) { live.add(ghostKeyOf({ mode: 'course', course: n })); live.add(ghostKeyOf({ mode: 'course', course: n, remix: true })); }
  const gone = [];
  try {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(NS + 'slalom:ghost:') && !live.has(k.slice(NS.length))) gone.push(k);
    }
    for (const k of gone) storage.removeItem(k);
  } catch { /* private browsing or a locked store: nothing to clear */ }
  return gone;
}

// One version for everything Slalom keeps on the phone (cleanup, 2026-12-15), and one place that
// brings older saves up to date when the app starts, step by step. A change that would leave old
// saves wrong or stranded adds a step to UPGRADES and so raises SAVES_V. (Course layouts and
// Today's course still tag their own records: a relaid course keeps its old best apart.)
// Ghosts of relaid courses are swept on every start (sweepGhosts), since a relay is common.
const UPGRADES = [
  // 0 -> 1: the skier pick from when there were two skiers
  st => st.removeItem('slalom:opt:slalom:skier'),
];
export const SAVES_V = UPGRADES.length;
export function upgradeSaves(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return 0;
  try {
    const was = Math.max(0, +storage.getItem('slalom:saves') || 0);
    for (let v = was; v < SAVES_V; v++) UPGRADES[v](storage);
    if (was !== SAVES_V) storage.setItem('slalom:saves', String(SAVES_V));
    sweepGhosts(storage);
    return was;
  } catch { return 0; /* private browsing or a locked store: nothing kept to upgrade */ }
}

