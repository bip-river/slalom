// Slalom: a skier heads down a snowy slope, steered left and right by a thumb, through
// gates of flags and around trees and rocks. This file is the screen: the game that runs a
// run, its cards and menus. The rules touch nothing on the screen (so Node can test them) and
// live in slalomhill.js (the courses and the things on them), slalomski.js (a run, frame by
// frame, and the hint line) and slalomscore.js (medals, goals, saves, ghosts). This file
// re-exports them all, so tests and the other Slalom files can import from here.
//
// Three kinds of run:
//   course  set courses, always the same, in runs of six (Green, Blue, Black, Double black;
//           Backcountry and Spring after Blue). The clock runs from the first push to the
//           finish; a missed gate adds PENALTY seconds. Best time and a medal per course.
//   daily   Today's course: new each day and the same all day.
//   open    the Open hill: never ends, climbs to Double black. A missed gate or a fall uses up one
//           of CHANCES; the score is the number of gates made. Free ride keeps no score.
//
// Jack asked for a skier on snow "like SkiFree" (2026-12-07). This is that kind of game,
// with its own drawings, hazards and layout. After playing it he asked for more courses
// and more interesting challenges, and picked (2026-12-08): terrain, jumps, new kinds of
// gate, medals and a ghost; twelve courses and one of the day; one new thing per course.

import { el, fmtNum, clamp, randomSeed, reducedMotion } from '../core/util.js';
import { store, stats } from '../core/store.js';
import { sound } from '../core/sound.js';
import { music } from '../core/music.js';
import { play as sfx, carveAt, load as sfxLoad, setPanFlip } from '../core/sfx.js';
import { actionSound, surfaceOf, placeSound } from './slalomsfx.js';
import { trackFor } from './slalommusic.js';
import { haptics } from '../core/haptics.js';
import { feelOf } from '../core/feel.js';
import { realtime, tapToGo } from '../core/realtime.js';
import { drawScene, warmCourse, SKIER_AT } from './slalomart.js';
import { companyOn, companyStep } from './slalomcompany.js';
export { NIGHT_SEE, NIGHT_SEE_V1, setNightSee, GUST_LOOK, GUST_LOOK_V1, setGustLook, BANK_LOOK, setBankLook } from './slalomart.js';
export { VARIETY, setVariety } from './slalomtrees.js';
export { GROUND, setGround } from './slalomsnow.js';
import { LIFE, breathHard, stopOf, stopAt, stopCard, setFalling } from './slalomlife.js';
export { LIFE, LIFE_V1, LIFE_READ, LIFE_PICK, setLife, lifeOn, WEATHERS, WEATHER_OF, weatherOf, snowKind, snowAmount, gustNow, snowCount, breathPuffs, FALLING, setFalling, stopOf, stopAt, stopCard } from './slalomlife.js';
import * as CARD from './slalomcards.js';
import { TIDY, say as tell, tidyClasses } from './slalomtidy.js';
import { FLOW, FLOW_V1, RACE, cueOf, makeHud, readSecs, setFlow } from './slalomflow.js';
import { loadFont } from './slalomtitle.js';
import { POINTS, pointsRows, stackOf, bestPoints, pointsOn, pointsStep, pointsEnd, keepPoints, seasonTotal, ptsText } from './slalompoints.js';
import { pickIsV1, pickSheet, pickWords } from './slalompractice.js';
import { runMark, trailMap } from './slalommap.js';
import {
  BANKS, BANKS_MORE, CHANCES, DAILY, DLEN, FEATURES, PENALTY, POND, RUNS, SIGS, SKIM, STEER, WIDE, allRuns, coursesOf,
  dayOf, freeOn, freeKey, freePace, FREE, FREE_CLIMB, FREE_RIDE, REMIX, lastCourse, likeOf, newCourse, newDaily, newRun, onFlat, onSlush, onWall,
  openScore, openStarts, passed, runOf, sigOf, timed, weekdayName
} from './slalomhill.js';
import { HINT, line, skied, steer, step, total } from './slalomski.js';
import { WILD, fogAt } from './slalomwild.js';
import { afterFrame } from './slalomwork.js';
import { sharpness, frame as sharpFrame, pause as sharpPause, settle as sharpSettle } from './slalomsharp.js';
import { wildLoad, wildSound } from './slalomwildsound.js';
import {
  CLEAN, GAPS, GHOST_STEP, GHOST_TAIL, HINTS, HOME_TIP, MAP, MEDALS, PACE_MODES, QUICK, SPOT_THING, TRIES,
  VIBE, VIEW, assistSpeed, atOf, before, challengeDone, challengeOf, medalTime, count, countPace, courseKey, courseName, dailyLine,
  dailyStats, dateOf, feelsOf, flowOf, fmtRun, gapShows, gateIndexAt, ghostKeyOf, ghostPlace,
  ghostShown, ghostTimeAt, goalChips, goalsMet, keyOf, ladderOf, lastOfLine, listOf, lockWhy,
  mapSigns, medal, nameOf, nextCourse, nextGoal, openGoalMet, openGoals, paceGhost, paceMode,
  practiceRun, progress, runKey, runOpen, runWord, sameDaily, speedShare, spotsOf, statsOf,
  hintLine, stripOf, thingY, upgradeSaves, topItems, topMedal, troubleGate, valid, warmMedals,
  BANK_COUNT, challengeSlips, ticksOn, remixOpen, remixWords, remixName
} from './slalomscore.js';
import { par as parOf } from './slalomscore.js';
import { stats as statsStore } from '../core/store.js';
import { LINE, SPLITS, beatsLine, closeWords, keepStretches, lineBeaten, lineOf, lineShows, lineTime, markBeaten, runStretches, splitsOf, stretchGate, stretchTimes, warmLine } from './slalomline.js';
import { shelf, startSeason, switchSeason, canPlay, question as seasonQuestion, switchQuestion, seasonName, seasonDates, seasonRows, lastGhost, past as pastSeasons, current as seasonNow } from './slalomseason.js';

export * from './slalomhill.js';
export * from './slalomski.js';
export * from './slalomscore.js';
export * from './slalomwild.js';
export * from './slalomvisits.js';
export * from './slalomtidy.js';
export * from './slalomline.js';
import { QLINE, attachQuick, markFound, quickFound, quickTotal } from './slalomquick.js';
export * from './slalomquick.js';
export * from './slalomimpact.js';
export * from './slalomreal.js';
export { BEND_LOOK } from './slalomart.js';
export * from './slalompractice.js';

// The start card's Go: the shared banner says "Tap to go" in small type; Slalom turns that
// line into a big red GO button with a play arrow (css/theme.css .sl-go). The whole card
// still starts the run, as before; the button only shows where to tap.
// The edges biting on a hard turn (Jack's sound picks, 2026-12-16): a turn this many times sharper
// than the run's usual (its average over `avg` s), past `floor`, held `hold` s, at `speed` or more;
// then `rest` s before the next. Measured on ten courses' good runs: about one bite every 1.5 to 20 s.
export const EDGE_BITE = { k: 2.5, floor: 120, hold: 0.1, rest: 3, avg: 4, speed: 20, turn: 0.15, vary: 0.06, soft: 0.15 };

// dusk and night courses: the frame and the start card go dark
export const darkOf = S => !!S && (/^(dusk|night|nightfall)$/.test(S.light || '') || (S.light === 'cycle' && S.dark >= 0.25));
const X_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';

// TIDY.fin 'short': the finish card's title on one line, a size smaller at a time until it fits
function fitTitle(node) {
  const h = node && node.closest && node.closest('.dialog') && node.closest('.dialog').querySelector('h2');
  if (!h) return;
  for (let px = parseFloat(getComputedStyle(h).fontSize); h.scrollWidth > h.clientWidth && px > 12; px -= 0.5) h.style.fontSize = px - 0.5 + 'px';
}

export function goButton(node) {
  const i = node && node.querySelector('i');
  if (!i || i.classList.contains('sl-go')) return i;
  i.className = 'sl-go';
  i.setAttribute('aria-label', 'Go');
  i.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg><span>GO</span>';
  return i;
}

// TIDY.ladder 'next': only your run and the next medal you don't hold (or, holding them all, the top one)
// The fastest line as a rung above Diamond (slalomline.js), once Diamond is yours there.
function withLine(S, L, have, beaten) {
  const t = L.you.time, lt = lineTime(S), next = have >= topMedal() && !beaten;
  const need = !next ? '' : (S.missed || S.falls) && t <= lt ? 'The same, with every gate and no falls' : t > lt ? `${(Math.max(0.01, Math.round((t - lt) * 100) / 100)).toFixed(2)} s faster` : '';
  L.rungs.unshift({ m: 5, name: LINE.name, time: lt, held: beaten, next, need, note: '' });
  let at = L.rungs.findIndex(q => q.time >= t);
  L.you.at = at < 0 ? L.rungs.length : at;
}
function nextRungs(L) {
  let k = L.rungs.findIndex(q => q.next);
  if (k < 0) k = 0;
  const one = [L.rungs[k]];
  return [one, { ...L.you, at: L.you.at <= k ? 0 : 1 }];
}
// TIDY.toolbar 'tabs': the bottom buttons as a tab bar, an icon over each word (hidden otherwise)
const TOOL_FACE = {
  retry: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12a7 7 0 1 0 2.1-5"/><path d="M5 4.5V8h3.5"/></g></svg>',
  hint: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="7" cy="5" r="1.6"/><circle cx="9.5" cy="9" r="1.6"/><circle cx="13" cy="12.5" r="1.6"/><circle cx="15" cy="16.5" r="1.6"/><circle cx="14" cy="20.5" r="1.6"/></g></svg>',
  courses: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M2.5 19.5 9 8l3.5 6 2.5-3.5 6.5 9z"/><path d="M7.4 10.8 9 12l1.6-1.4"/></g></svg>',
};
const PRAC_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/></g><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>';

// FLOW.teach 'slow': the run slows to `to` of full speed, easing in over `in` s and out over `out` s
// (hold: extra seconds slow, past reading time, to look at the thing; Jack, 2026-12-19)
const SLOW = { in: 0.3, out: 0.7, hold: 1.5, get to() { return FLOW.slowTo; } };
// FLOW.look 'race': how far below the finish line the scoreboard stands, in hill units
const RACE_DOWN = 72;
// REMIX: the start picture gives up this much height to Course | Remix, so the card still fits
const REMIX_ROOM = 46;

// The Open hill's two ways to ski, and what each means, on its cards (Jack, 2026-12-18)
const OPEN_MODES = [
  [false, 'Scored', n => `Make as many gates as you can. ${n === 3 ? 'Three' : n} misses or falls end your run.`],
  [true, 'Free ride', () => 'No score. Ski as long as you like.'],
];
// TIDY.open 'short' (Jack's 1a, 2026-12-18: the Open hill card was too busy): one short line a tile
const OPEN_SHORT = { false: n => `${n === 3 ? 'Three' : n} misses or falls end it.`, true: () => 'No score, no end.' };

// What's just ahead, in words: what the next gate asks of you (Hint's words; FLOW's cues too)
export function aheadWords(S, out = null) {
  const g = S.gates[S.next], after = S.gates[S.next + 1];
  const between = o => o.y > S.y && g && o.y < g.y;
  const patch = (S.patches || []).find(p => between(p) && p.kind !== 'berm');
  let say, at = g ? { x: g.x, y: g.y } : null;
  const band = o => { const y = Math.max(S.y, o.y0), p = S.gates[S.next - 1] || { x: S.x, y: S.y }, k = g && g.y > p.y ? clamp((y - p.y) / (g.y - p.y), 0, 1) : 1; return { x: g ? p.x + (g.x - p.x) * k : S.x, y }; }, pt = o => ({ x: o.x != null ? o.x : o.x0 != null ? (o.x0 + o.x1) / 2 : g.x, y: o.y != null ? o.y : o.y0 != null ? (o.y0 + o.y1) / 2 : g.y });
  if (!g) say = 'Straight to the finish. Don’t turn and you won’t lose speed.';
  else if (g.kind === 'closed') say = `A sideways gate: its flags stand one above the other. Cross between them from ${g.in.x < g.x ? 'left to right' : 'right to left'}, then swing back for the next.`;
  else if ((S.gusts || []).some(b => b.y1 > S.y && b.y0 < g.y)) { const b = S.gusts.find(q => q.y1 > S.y && q.y0 < g.y); at = band(b); say = `A squall: the blowing snow ahead is a gust that pushes you ${b.dir > 0 ? 'right' : 'left'}. Aim into the wind, a little ${b.dir > 0 ? 'left' : 'right'} of the gate, and keep steering until it passes.`; }
  else if (g.delay) say = 'The next gate is far across the hill. Start your turn early and make one big round arc.';
  else if ((S.ponds || []).some(w => w.y0 > S.y - 2 && w.y0 < g.y)) { at = band(S.ponds.find(w => w.y0 > S.y - 2 && w.y0 < g.y)); say = SKIM.grip < 1 ? 'A pond: on the water your skis keep going the way they were, so be on your line to the gate before you reach it. Come in slow and you sink.' : 'A pond: finish your turn before the water, then hold your thumb still until you’re across. Turning on the water slows you, and too slow, you sink.'; }
  else if (onSlush(S, g.y - 1)) say = 'Slush: heavy wet snow. Steer smoothly: a sudden yank of your thumb makes it grab your skis. Start the turn early and keep it round.';
  else if (onFlat(S, g.y - 1)) say = 'A flat: it stops you. Skate: flick your thumb a little one way, then the other, about three times a second.';
  else if (onWall(S, g.y - 1)) say = 'The wall: a steep drop. You speed up fast and the gates sit far across, so start each turn early and make it round.';
  else if ((S.patches || []).some(p => p.kind === 'camber' && Math.abs(p.y - g.y) < 14)) say = 'An off-camber turn: the slope tilts away and your skis slide out. Come in high and turn early.';
  else if ((S.creeks || []).some(c => !c.used && c.y > S.y && c.y < g.y)) { at = { x: g.x, y: S.creeks.find(c => !c.used && c.y > S.y && c.y < g.y).y }; say = 'A creek: cross on a snow bridge. The narrow one is on the line; the wide one is safer but longer. Ski straight across it.'; }
  else if ((S.ramps || []).some(r => !r.used && !r.zone && between(r))) { at = pt(S.ramps.find(r => !r.used && !r.zone && between(r))); say = 'Line up with the ramp before you reach it. It carries you over the log, and you can’t steer in the air.'; }
  else if ((S.cornices || []).some(c => !c.used && between(c))) { at = pt(S.cornices.find(c => !c.used && between(c))); say = 'A cornice is coming. You fly wherever you cross it, so point at the next gate before the edge.'; }
  else if ((S.ridges || []).some(r => r.y1 > S.y && r.y0 < g.y)) { const r = S.ridges.find(q => q.y1 > S.y && q.y0 < g.y); at = { x: r.y0 > S.y ? r.x0 : (r.x0 + r.x1) / 2, y: Math.max(S.y + 4, r.y0) }; say = 'A ridge: keep to the middle of the raised lane, and steer gently. Off the edge is a fall.'; }
  else if (g.alt2) say = 'A three-way fork. The narrow middle way is quickest; the wider ones are safer.';
  else if (S.obs.some(o => o.kind === 'tower' && between(o))) { at = pt(S.obs.find(o => o.kind === 'tower' && between(o))); say = 'Swing wide round the lift tower, then cut back for the gate.'; }
  else if (patch && patch.kind === 'ice') { at = pt(patch); say = 'On the ice your skis slide wide after each turn. Start each turn early and steer back against the slide.'; }
  else if (patch && patch.kind === 'deep') { at = pt(patch); say = 'The straight way clips deep snow. Going around it is longer but quicker.'; }
  else if ((S.ramps || []).some(r => !r.used && r.zone && r.tan && r.y > S.y && r.y < g.y + 80)) { at = pt(S.ramps.find(r => !r.used && r.zone && r.tan && r.y > S.y && r.y < g.y + 80)); say = 'This ramp is angled. Come out of the gate above already going the way it points, and hold that line off the lip. You land the way it points.'; }
  else if ((S.ramps || []).some(r => !r.used && r.zone && r.y > S.y && r.y < g.y + 80)) { at = pt(S.ramps.find(r => !r.used && r.zone && r.y > S.y && r.y < g.y + 80)); say = 'Go straight at the ramp without turning, so you keep your speed and land in the zone.'; }
  else if ((S.crests || []).some(c => c.y > S.y && c.y < g.y)) { at = pt(S.crests.find(c => c.y > S.y && c.y < g.y)); const c = S.crests.find(q => q.y > S.y && q.y < g.y); say = `There’s a crest before the next gate. Its sign points ${c.side < 0 ? 'left' : 'right'}, to the gate, so drift that way before the top. Your skis go light over it.`; }
  else if (S.obs.some(o => o.lane && between(o))) say = 'A narrow lane through the trees. Stay in the middle and steer gently.';
  else if (patch && patch.kind === 'moguls') { at = pt(patch); say = 'Moguls ahead. Turn in the dips, not on the bumps, and start your turn early.'; }
  else if (g.alt) say = `The next gate is split by trees. The narrow side is quicker; the wide side on the ${g.alt.x < g.x ? 'left' : 'right'} is safer.`;
  else if ((S.patches || []).some(p => p.kind === 'berm' && Math.abs(p.y - g.y) < 8)) say = BANKS_MORE.chop < 1 ? 'Swing wide onto the smooth band of the bank round the next gate. It turns you and speeds you out. Cut inside it and you skid through chopped snow.' : BANKS.band ? 'Swing wide onto the smooth band of the bank round the next gate. It turns you and speeds you out. Too low does nothing, and over the top slows you.' : 'Swing a little wide onto the banked snow round the next gate. The higher you ride it, the faster you come out.';
  else if (after && after.y - g.y < 22) say = 'Gates stacked straight down. Keep your turns small and quick, close to the middle.';
  else if (g.kind === 'single') say = `Pass the next flag on its ${g.pass < 0 ? 'left' : 'right'}, the side its flag points to. Stay close to it.`;
  else if (after && after.y - g.y < 40) say = 'Two gates close together. Go through the first already heading for the second.';
  else if (after && Math.abs(after.x - g.x) > 6) say = `Pass the next gate near its ${after.x < g.x ? 'left' : 'right'} flag. The gate after it is on that side, so your turn starts sooner.`;
  else say = 'The next two gates line up. Go through the middle and keep your speed.';
  if (out) out.at = at;
  return say;
}

// A small medal for the score screen when the run wins one (Jack, 2026-12-19: "show a small medal on
// the finish screen (when a medal is won)"): a ribbon in the course's red and navy, a disc of the
// medal's metal with a lit rim and a snowflake struck in it. Diamond is a cut stone; beating the
// fastest line, a red star.
const MEDAL_ART = { 1: ['#e0a66f', '#a8683a', '#7a4824'], 2: ['#eef2f5', '#b4bfc9', '#7d8a96'], 3: ['#ffe08a', '#e1ad32', '#a57414'], 4: ['#e8f8ff', '#8fd3f0', '#3f8fb8'], 5: ['#ff8a7c', '#c8322a', '#83160f'] };
function medalArt(m) {
  const [hi, mid, lo] = MEDAL_ART[m] || MEDAL_ART[3], id = 'slm' + m;
  const flake = '<g stroke="' + lo + '" stroke-width="1.3" stroke-linecap="round" opacity=".75">' + [0, 60, 120].map(a => `<path d="M24 31.5v13" transform="rotate(${a} 24 38)"/>`).join('') + '</g>';
  const face = m === 4
    ? `<path d="M15 33l9-6 9 6-9 15z" fill="url(#${id})" stroke="${lo}" stroke-width="1.2" stroke-linejoin="round"/><path d="M15 33h18M24 27l-4 6 4 15 4-15z" fill="none" stroke="${lo}" stroke-width=".9" opacity=".7"/>`
    : m === 5
      ? `<circle cx="24" cy="38" r="10.5" fill="url(#${id})" stroke="${lo}" stroke-width="1.2"/><path d="M24 31.6l1.9 4 4.3.4-3.3 2.8 1 4.2-3.9-2.3-3.9 2.3 1-4.2-3.3-2.8 4.3-.4z" fill="#fff" opacity=".9"/>`
      : `<circle cx="24" cy="38" r="10.5" fill="url(#${id})" stroke="${lo}" stroke-width="1.2"/><circle cx="24" cy="38" r="8" fill="none" stroke="${hi}" stroke-width=".9" opacity=".8"/>${flake}`;
  const n = el('span', { class: 'sl-sc-medal', role: 'img', 'aria-label': m === 5 ? 'Fastest line beaten' : MEDALS[m] + ' medal' });
  n.innerHTML = `<svg viewBox="0 0 48 52" width="42" height="46" aria-hidden="true"><defs><radialGradient id="${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${hi}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient></defs>`
    + `<path d="M14 2h8l5 22h-8z" fill="#2d4a6e"/><path d="M26 2h8l-5 22h-8z" fill="#c8322a"/><path d="M22 2h4l-1 6h-2z" fill="#16263a" opacity=".25"/>${face}</svg>`;
  return n;
}

// the score screen's row marks (FLOW.details 'score'): thin line drawings, 20 × 20
const SCORE_ICONS = {
  gates: '<path d="M5 17V4l5 2.5L5 9"/><path d="M15 17V4l-5 2.5L15 9"/>',
  air: '<path d="M3 15c3-7 11-7 14 0"/><path d="M2 17h16"/>',
  bank: '<path d="M4 17c0-7 5-12 12-12"/><path d="M8 17c0-4.5 3.5-8 8-8"/>',
  skim: '<path d="M2 12c2-2 4-2 6 0s4 2 6 0 3-1.5 4-1"/><path d="M2 16c2-2 4-2 6 0s4 2 6 0 3-1.5 4-1"/><path d="M10 3v5"/>',
  quick: '<path d="M3 6h7"/><path d="M6 10h11"/><path d="M3 14h7"/><path d="M14 7l3 3-3 3"/>',
  narrow: '<path d="M5 3c3 5 3 9 0 14"/><path d="M15 3c-3 5-3 9 0 14"/>',
  zone: '<circle cx="10" cy="10" r="7"/><circle cx="10" cy="10" r="3"/>',
  chains: '<path d="M8.5 11.5l3-3"/><path d="M7 9l-2 2a3 3 0 0 0 4 4l2-2"/><path d="M13 11l2-2a3 3 0 0 0-4-4L9 7"/>',
  speed: '<path d="M4 5l5 5-5 5"/><path d="M11 5l5 5-5 5"/>',
};

export default class Slalom {
  constructor(ctx) {
    this.ctx = ctx;
    this.shell = ctx.shell;
    this.stage = ctx.stage;
    this.S = null;
    this.dead = false;
    setFalling(store.get('opt:slalom:snowfall', true) !== false);   // Settings › Look › Falling snow
    const mode = store.get('opt:slalom:mode', 'course');
    this.mode = mode === 'open' || mode === 'daily' ? mode : 'course';
    this.course = clamp(store.get('opt:slalom:course', 1) | 0, 1, lastCourse());
    this.remix = store.get('opt:slalom:remix', false) === true;   // REMIX: the course's remix is picked
    this.ghostMode = paceMode();
    this.practiceAt = 0;            // PRACTICE: the gate the runs start from, 0 for whole runs
    this.trail = [];
    this.lineTo = 0;               // the hint line shows until this gate has been passed
    this.keys = 0;                 // arrow keys held: -1, 0 or 1
    this.drag = null;
    this.prev = { x: WIDE / 2, y: 0 };
    this.ghost = null;             // the kept run for this course, if there is one
    this.tape = null;              // this run, being kept as it goes
    this.seen = new Set();         // courses started this session (QUICK: their card shows once)
    this.tries = new Map();        // this session's last tries at each course, newest first (TRIES)
    this.falls = [];               // where this run fell (for TRIES)
    this.lift = 0;                 // how far up the screen the skier rides now (VIEW), 0 to 1

    this.wrap = el('div', { class: 'sl-wrap' });
    this.canvas = el('canvas', { class: 'sl-canvas', role: 'img', 'aria-label': 'The slope' });
    // Reduce Motion (iPhone Settings > Accessibility > Motion): no speed streaks, the view
    // doesn't lift at top speed, and trees don't shake. The slope still scrolls: that is the game.
    this.calm = reducedMotion();
    if (typeof matchMedia === 'function') { this.calmQ = matchMedia('(prefers-reduced-motion: reduce)'); this.onCalm = () => { this.calm = this.calmQ.matches; }; this.calmQ.addEventListener && this.calmQ.addEventListener('change', this.onCalm); }
    this.wrap.append(this.canvas);
    this.stage.append(this.wrap);
    this.g = this.canvas.getContext('2d');

    this.loop = realtime({
      tick: dt => this.tick(dt),
      draw: alpha => this.draw(alpha),
      onHold: () => this.held(),
      onGo: () => { if (FLOW.coach) store.set('flow:coached', true); this.banner.hide(); if (this.hud) this.hud.clear(true); this.carded(false); this.hintState(); this.drag = null; haptics.dragging(true); this.wrap.classList.add('sl-going'); },
    });
    this.banner = tapToGo(this.wrap, () => this.go());
    goButton(this.banner.node);
    this.hud = makeHud(this.wrap);    // FLOW: words over the slope in place of the cards
    // (the browser checks of the start and finish cards ask for them: store 'dev:flow' = 'cards')
    if (store.get('dev:flow') === 'cards') setFlow(FLOW_V1);
    this.finTap = null;              // FLOW.finish 'hud': what a touch on the snow does after the finish
    tidyClasses();

    // PAUSE: a button at the top right of the slope while you ski (it keeps its touches: the
    // slope steers from any other)
    // FLOW.chrome 'full' (Jack, 2026-12-19): the only button on screen, always there, see-through:
    // two bars while you ski, three lines otherwise; either way it opens the menu
    const b = el('button', { class: 'sl-pause', type: 'button', 'aria-label': 'Pause', html: '<svg class="sl-pause-bars" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="6.5" y="5" width="3.6" height="14" rx="1.2" fill="currentColor"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2" fill="currentColor"/></svg><svg class="sl-pause-lines" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 7.5h14M5 12h14M5 16.5h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' });
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'touchstart']) b.addEventListener(t, e => e.stopPropagation(), { passive: true });
    b.addEventListener('click', () => {
      if (FLOW.chrome === 'full') { if (this.shell.menu && !this.mapEl) this.shell.menu(); return; }
      if (!this.loop.held) this.loop.hold();
    });
    this.wrap.append(b);
    // and the clock, top left, while you ski (the Open hill: gates and chances)
    this.clock = el('div', { class: 'sl-clock', 'aria-hidden': 'true' });
    this.wrap.append(this.clock);
    // POINTS.show 'stack': your points, small, under the clock, and the chain as plain words
    this.combo = el('div', { class: 'sl-combo', 'aria-hidden': 'true' });
    this.wrap.append(this.combo);
    if (typeof document !== 'undefined') document.documentElement.classList.toggle('sl-full', FLOW.chrome === 'full');
    if (typeof document !== 'undefined') document.documentElement.classList.toggle('sl-bare', FLOW.chrome === 'full' && FLOW.ui === 'bare');
    // (one music only, Snow Pop: Jack, 2026-12-19, "there will only be one type of music")
    if (typeof document !== 'undefined' && FLOW.chrome === 'full' && music.set !== 'snowpop' && music.setSet) music.setSet('snowpop');
    this.wrap.addEventListener('pointerdown', e => this.down(e));
    this.wrap.addEventListener('pointermove', e => this.move(e));
    const up = e => { if (this.drag && this.drag.id === e.pointerId) this.drag = null; };
    this.wrap.addEventListener('pointerup', up);
    this.wrap.addEventListener('pointercancel', up);
    // (haptics.hold: on an iPhone with ticks on, the browser keeps a touch so a tap can tick)
    this.wrap.addEventListener('touchstart', e => haptics.hold(e), { passive: false });
    this.vibe = haptics.drag(this.wrap, { wait: VIBE.wait });
    if (this.vibe) this.vibe.show(false);
    this.keyUp = e => { if (e.key === 'ArrowLeft' && this.keys < 0) this.keys = 0; else if (e.key === 'ArrowRight' && this.keys > 0) this.keys = 0; };
    window.addEventListener('keyup', this.keyUp);

    this.ro = new ResizeObserver(() => { this.fit(); this.draw(0); });
    this.ro.observe(this.stage);
  }

  start() {
    this.shell.tools([
      { id: 'new', label: 'Retry', face: TOOL_FACE.retry, onTap: () => (timed(this.S) ? this.newRun() : this.askNew()) },
      { id: 'hint', label: 'Hint', face: TOOL_FACE.hint, onTap: () => this.showHint() },
      { id: 'runs', label: 'Courses', face: TOOL_FACE.courses, onTap: () => this.pickRun() },
    ]);
    upgradeSaves();
    const saved = store.get('save:slalom');
    if (valid(saved) && !saved.ended && (saved.mode !== 'daily' || saved.day === dayOf())) {
      this.S = saved;
      this.mode = saved.mode;
      if (saved.mode === 'course') { this.course = saved.course; this.remix = !!saved.remix; }
      this.tape = null;            // a run picked up part way is not kept as a ghost
      this.build();
    } else this.newRun();
  }

  destroy() {
    if (this.calmQ && this.calmQ.removeEventListener) this.calmQ.removeEventListener('change', this.onCalm);
    this.dead = true;
    this.stopCount();
    if (this.vibe) this.vibe.remove();
    this.save();
    this.loop.stop();
    clearTimeout(this.endTimer);
    this.ro.disconnect();
    window.removeEventListener('keyup', this.keyUp);
    if (this.mapKey) window.removeEventListener('keydown', this.mapKey);
    if (typeof document !== 'undefined') document.documentElement.classList.remove('sl-full', 'sl-bare', 'sl-scoring');
    this.wrap.remove();
  }

  save() {
    const S = this.S;
    if (!S) return;
    if (S.ended || !S.started) store.del('save:slalom');
    else store.set('save:slalom', S);
  }
  pause() { this.loop.hold('away'); this.save(); }
  // the Home Screen tip, once ever (HOME_TIP)
  homeTip() {
    if (!this.shell || !this.shell.iosTab || store.get('tip:slalom:home', false)) return false;
    store.set('tip:slalom:home', true);
    return true;
  }
  resume() { this.showBanner(); }

  // ----- starting and holding -----

  newRun() {
    const old = this.S;
    if (old && old.started && !old.ended) this.record(old);
    clearTimeout(this.endTimer);
    // TRIES: the run just left joins this session's tries at its course
    if (TRIES.count && old && old.started && timed(old) && !old.practice && this.tape && this.tape.x.length > 4) {
      const k = runKey(old), list = this.tries.get(k) || [];
      list.unshift({ x: this.tape.x, y: this.tape.y, falls: this.falls.slice() });
      this.tries.set(k, list.slice(0, TRIES.count));
    }
    this.loop.hold();
    // FLOW.title 'snow': the app's name on the snow, the first run after the app opens only
    this.title = FLOW.title === 'snow' && FLOW.chrome === 'full' && !this.titled ? { at: null } : null;
    this.titled = true;
    // (the run waits held, drawing nothing new, so the name's fade in draws itself)
    if (this.title && typeof requestAnimationFrame !== 'undefined') {
      const fade = () => { if (!this.title || this.dead) return; if (this.loop.held) this.draw(0); if (this.title && this.title.at != null && performance.now() / 1000 - this.title.at > 1.6) return; requestAnimationFrame(fade); };
      requestAnimationFrame(fade);
    }
    this.closeScore();
    sharpSettle();   // a run left part way still counts toward how sharply the next is drawn
    this.S = this.mode === 'course' ? newCourse(this.course, this.remix && remixOpen(this.course)) : this.mode === 'daily' ? newDaily(dayOf()) : newRun('open', 0, randomSeed(), freeOn() ? { free: true, cap: freePace() } : { from: this.openFrom() });
    if (this.practiceAt && timed(this.S)) this.S = practiceRun(this.S, this.practiceAt);
    attachQuick(this.S);   // hidden quick lines (QLINE, slalomquick.js): only a run in the game has them
    if (this.S.mode === 'open' && freeOn()) this.S.free = true;
    this.S.assist = assistSpeed();
    if (this.S.mode === 'open') wildLoad();   // (the wild things' recordings, ready before they're wanted)
    // QUICK: the same course again, already started this session: counted in, no card
    this.quickNext = !!(old && timed(this.S) && runKey(old) === runKey(this.S) && (this.seen.has(runKey(this.S)) || this.S.practice));
    this.tape = timed(this.S) ? { x: [], y: [] } : null;
    store.del('save:slalom');
    sound.play('deal');
    this.build();
    // this course's medal times, and the next course's, found between frames (slalomwork.js)
    warmMedals(this.S);
    if (this.S.mode === 'course' && nextCourse(this.S.course) != null) warmMedals({ mode: 'course', course: nextCourse(this.S.course) }, 2e7);
    if (this.S.mode === 'course' && !this.S.remix && remixOpen(this.S.course)) warmMedals({ mode: 'course', course: this.S.course, remix: true }, 3e7);
  }

  build() {
    const S = this.S;
    this.finTap = null; this.cued = new Set(); this.cueAt = -1; this.slowT = null; this.reach = null; this.mark = null; if (this.hud) this.hud.unpin();
    if (this.hud) this.hud.clear();
    const race = FLOW.start === 'hud' && FLOW.look === 'race' && !S.practice;
    RACE.start = race && S.mode !== 'open' ? (({ goal, note }) => ({ name: nameOf(S.mode, S.course, S.remix), lines: [goal, note].filter(Boolean) }))(this.startWords(S)) : null;
    RACE.open = race && S.mode === 'open' ? (({ goal, note }) => this.trailhead(S, goal, note))(this.startWords(S)) : null;
    this.finDetails = null;
    // FLOW.look 'race': the finish scoreboard shows the course and your best until you cross
    RACE.fin = FLOW.finish === 'hud' && FLOW.look === 'race' && FLOW.board !== 'off' && timed(S) && !S.practice ? FLOW.chrome === 'full' ? { down: RACE_DOWN, timer: true, lines: [
      { kind: 'label', text: nameOf(S.mode, S.course, S.remix).toUpperCase() + (statsOf(S.mode, S.course, S.remix).bestTime != null ? ' · BEST' : '') },
      { kind: 'time', text: statsOf(S.mode, S.course, S.remix).bestTime != null ? fmtRun(statsOf(S.mode, S.course, S.remix).bestTime) : '–:––.––', color: statsOf(S.mode, S.course, S.remix).bestTime != null ? '#ffffff' : '#5d7493' },
    ] } : { down: RACE_DOWN, lines: [
      { text: nameOf(S.mode, S.course, S.remix).toUpperCase(), size: 2.6, color: '#ffd54a' },
      { text: statsOf(S.mode, S.course, S.remix).bestTime != null ? `BEST ${fmtRun(statsOf(S.mode, S.course, S.remix).bestTime)}` : 'NO TIME YET', size: 3.4, color: '#ffffff' },
    ] } : null;
    this.trail = [];
    this.lineTo = 0;
    this.hintSay = null;
    this.prev = { x: S.x, y: S.y };
    this.ghost = null;
    this.gap = null;               // the last gate's gap to the ghost, while it shows
    this.gapLast = -1; this.gapWas = null;   // where it last showed (GAPS)
    this.missAt = null;            // when the last gate was missed (the top bar flashes "+3 s")
    this.falls = [];
    this.lift = 0; this.viewBottom = null;
    // the Open hill's goals not yet done, for the word as each is done
    const os = S.mode === 'open' && !S.free ? stats.get('slalom-open') : null;
    this.goalsLeft = os ? openGoals(os.goalLevel || 0).filter(g => !(os.goalDone || []).includes(g.id)) : null;
    // (an open banks goal: each bank is marked as it counts, as on The Gully: BANK_COUNT)
    S.goalBanks = !!(this.goalsLeft && this.goalsLeft.some(g => g.id === 'banks'));
    // (a course whose challenge is already won: its ticks stay off, and Practice offers no more of it)
    S.chalWon = S.mode === 'course' && !!statsOf(S.mode, S.course, S.remix).challenge;
    this.pickGhost();
    this.fit();
    this.refresh();
    // the top bar names the course you're on, with its run's mark (Jack, 2026-12-14)
    if (this.shell.title) this.shell.title(nameOf(S.mode, S.course, S.remix), runMark(S.mode === 'course' ? runOf(S.course) : S.mode === 'daily' ? likeOf(S.day) : S.mode));
    this.draw(0);
    this.stopCount();
    if (this.quickNext) { this.quickNext = false; this.countIn(); } else this.showBanner();
    sound.progress(progress(S));
    // a gentle start: on your first run of the first two courses the hint line shows itself.
    // HINTS.card: the line through the first gates shows on the start card and the 3-2-1 too.
    const pick = hintLine();
    if ((S.mode === 'course' && S.course <= 2 && !S.remix && !(statsOf(S.mode, S.course).played > 0)) || (HINTS.card && pick !== 'off') || pick === 'always') this.showHint(true);
    if (pick === 'always') S.helped = true;
  }

  askNew() {
    const S = this.S;
    if (S && S.started && !S.ended && passed(S) >= 3 && !S.free) {
      this.loop.hold();
      this.shell.dialog({
        title: 'Start over?',
        // (an Open hill run left part way still counts its gates toward your best: newRun records it)
        text: S.mode === 'open' ? 'Your gates so far still count toward your best.' : 'This run won’t count.',
        center: true,
        actions: [{ label: 'Keep going' }, { label: 'Start over', primary: true, onTap: () => this.newRun() }],
      });
    } else this.newRun();
  }

  // What the banner says before a run: the course, and what is new on it.
  intro(S = this.S) {
    const s = statsOf(S.mode, S.course, S.remix);
    if (S.mode === 'open') {
      // (the mode tiles on its card say what each way means: Jack, 2026-12-18)
      return '';
    }
    const best = s.bestTime == null ? '' : ` Best ${fmtRun(s.bestTime)}.`;
    const feat = S.feat || [];
    if (S.mode === 'daily') {
      // TIDY.daily 'short' (Jack's 3a, 2026-12-18): the run it plays like and its things; the date is
      // today's, the gates are in the top bar, and yesterday and days skied are in Statistics
      const things = feat.length ? `, with ${listOf(feat.map(f => FEATURES[f].name))}` : '';
      if (TIDY.daily === 'short') return `Plays like ${RUNS[likeOf(S.day)]}${things}.${best}`;
      const more = dailyLine(s, S.day);
      return `${weekdayName(S.day)}, ${dateOf(S.day)}. Plays like ${RUNS[likeOf(S.day)]}: ${S.gates.length} gates, with ${listOf(feat.map(f => FEATURES[f].name))}.${best}${more ? ' ' + more : ''}`;
    }
    // a remix says what it changes (its picture is the course's own)
    if (S.remix) return `${remixWords(S.course)}${best}`.trim();
    const key = sigOf(S.course), sig = SIGS[key], shot = CARD.SHOTS[key];
    // TIDY.count: "16 gates." (the top bar says it); TIDY.words: the course's sentence, or (auto)
    // only when its picture has no words of its own
    const count = TIDY.count === 'cut' ? '' : `${S.gates.length} gates. `;
    const words = TIDY.words === 'cut' || (TIDY.words === 'auto' && shot && (shot.words || shot.steps)) ? '' : sig.how;
    return `${count}${words}${best}`.trim();
  }

  showBanner() {
    const S = this.S;
    if (!S || S.ended || !this.loop.held || this.mapEl) { this.banner.hide(); if (!(S && S.ended) || this.mapEl) this.hud.clear(); this.carded(false); this.hintState(); return; }
    // FLOW.start 'hud': no start card; the course's name, your goal and what to do sit over the slope
    if (!S.started && !S.practice && FLOW.start === 'hud') { this.banner.hide(); this.carded(false); this.hudStart(S); this.hintState(); return; }
    this.hud.clear();
    if (S.started && this.hintSay) this.banner.show('Hint', this.hintSay);
    // FLOW.chrome 'full': paused, no card: the thumb sliding over the slope; a touch goes on, and steers
    // (paused, with the whole screen the slope: no card and nothing over it; the button shows ☰, a swipe goes on)
    else if (S.started && FLOW.chrome === 'full') { this.banner.hide(); this.carded(false); this.hud.clear(true); this.clockShow(S); this.hintState(); return; }
    else if (S.started) this.banner.show('Paused', tell('paused'));
    else if (S.practice) this.banner.show('Practice', tell('practiceCard'));
    else this.banner.show(nameOf(S.mode, S.course, S.remix), this.intro(), this.introMore());
    // (the held Hint's card sits low and small, so the line it's about stays in sight)
    this.banner.node.classList.toggle('sl-hintcard', !!(S.started && this.hintSay));
    this.carded(!S.started);
    this.hintState();
  }
  // FLOW.start 'hud': before a run, over the slope: the name, the one thing to aim for, a word on
  // what kind of run it is when that isn't plain (Today's course, a remix, the Open hill), and how
  // to start. Nothing to tap: a touch anywhere on the snow starts the run.
  hudStart(S) {
    const { goal, note, first } = this.startWords(S);
    // (no words on what to do: Jack, 2026-12-18. The very first course, never skied, shows a thumb
    // sliding side to side instead: FLOW.coach)
    // (once ever: before the first run you ever start, whatever it is. Jack, 2026-12-19: "it only shows
    // up the first time user plays; it must not show up anywhere else". Set as that run starts: onGo.)
    const how = '', coach = FLOW.coach && !store.get('flow:coached', false) && !S.practice;
    // FLOW.look 'race': the name on the start banner, the goal on the board by the start house
    if (FLOW.look === 'race') {
      if (S.mode === 'open') RACE.open = this.trailhead(S, goal, note);
      else RACE.start = { name: nameOf(S.mode, S.course, S.remix), lines: [goal, note].filter(Boolean) };
      this.hud.start({ name: '', goal: '', note: '', how, race: true, coach });
      this.draw(0);
      return;
    }
    this.hud.start({ name: nameOf(S.mode, S.course, S.remix), goal, note, how, coach });
  }
  // FLOW.look 'race': the Open hill's trailhead sign: its name, Scored or Free ride, your best
  trailhead(S, goal, note) {
    return { lines: [
      { text: 'OPEN HILL', size: 3, color: '#fbe9c8' },
      ...(note ? [{ text: note, size: 2.5, color: '#f3dfbd', weight: 500 }] : []),
      ...(goal ? [{ text: goal, size: 2.2, color: '#ffd54a' }] : []),
    ] };
  }
  startWords(S) {
    const s = statsOf(S.mode, S.course, S.remix);
    let note = '';
    if (S.mode === 'daily') note = this.intro(S).replace(/ Best [^.]*\.?$/, '');
    else if (S.remix) note = remixWords(S.course);
    else if (S.mode === 'open') note = S.free ? 'Free ride: no score, no end' : `Scored: ${OPEN_SHORT.false(CHANCES).toLowerCase().replace(/\.$/, '')}`;
    const goal = S.mode === 'open' ? (pointsOn(S) ? (bestPoints('slalom-open') != null ? `Your best: ${fmtNum(bestPoints('slalom-open'))} points` : '') : s.bestScore ? `Your best: ${fmtNum(s.bestScore)} gates` : '') : this.goalLine(S, s);
    return { goal, note, first: !(s.played > 0) };
  }
  // FLOW.teach 'slow': how fast the run goes while a first-time cue is read (1: full speed). It
  // eases down to SLOW.to in SLOW.in s, holds while the words are read, then eases back.
  slowNow() {
    const w = this.slowT;
    if (!w) return 1;
    const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
    if (t < w.until) return Math.max(SLOW.to, 1 - (1 - SLOW.to) * Math.min(1, (t - w.from) / SLOW.in));
    const k = (t - w.until) / SLOW.out;
    if (k >= 1) { this.slowT = null; return 1; }
    return SLOW.to + (1 - SLOW.to) * k * k * (3 - 2 * k);
  }
  // FLOW.cue 'ahead': a short line under the top bar just before something that needs knowing,
  // each kind once a run, on a course you haven't finished FLOW.cueRuns times yet
  cueCheck(S) {
    if (S.time - (this.cueAt ?? -1) < 0.25 && S.time >= (this.cueAt ?? -1)) return;
    this.cueAt = S.time;
    if (S.mode === 'course' && (statsOf(S.mode, S.course, S.remix).won || 0) >= FLOW.cueRuns) return;
    // (FLOW.lead: also what's coming FLOW.lead s of skiing further on, so the sign, and the slow
    // motion the first time, start while there's time to read and act; Jack, 2026-12-19)
    // (never past what's on the screen, less a margin, so the thing the sign is about, its
    // ring and its words are in sight as the slow motion starts; Jack, 2026-12-19: "several
    // teaching moments that lack text": their pins sat below the screen and were dropped)
    const seeTo = this.viewBottom != null && this.unit ? this.viewBottom - (this.h * 0.18) / this.unit : Infinity;
    const out = {};
    let c = cueOf(aheadWords(S, out));
    if ((!c || this.cued.has(c.split(':')[0])) && FLOW.lead > 0 && S.speed > 1) {
      const y = Math.max(S.y, Math.min(S.y + S.speed * FLOW.lead, seeTo));
      let n = S.next;
      while (n < S.gates.length && (S.gates[n].kind === 'closed' ? S.gates[n].y + S.gates[n].h / 2 : S.gates[n].y) <= y) n++;
      const far = n > S.next ? cueOf(aheadWords({ ...S, y, next: n }, out)) : null;
      c = far && !this.cued.has(far.split(':')[0]) ? far : null;
    }
    if (!c || this.cued.has(c.split(':')[0])) return;
    if (out.at && out.at.y > seeTo) return;   // (not in sight yet: a moment later)
    // (FLOW.talk 'special': a sign only the first time ever you meet that kind of thing, with the
    // slow motion; Jack, 2026-12-19: "only do messaging for more special things")
    if (FLOW.talk === 'special' && (FLOW.teach !== 'slow' || store.get('flow:taught', []).includes(c.split(':')[0]))) return;
    if (S.mirror) c = c.replace(/\b(left|right)\b/g, w => (w === 'left' ? 'right' : 'left'));
    const kind = c.split(':')[0];
    this.cued.add(kind);
    // FLOW.teach 'slow': the first time ever you meet this kind of thing, the run slows to read it
    const taught = store.get('flow:taught', []);
    if (FLOW.teach === 'slow' && !taught.includes(kind)) {
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000, secs = readSecs(c) + SLOW.hold;
      this.slowT = { from: now, until: now + secs };
      store.set('flow:taught', [...taught, kind]);
      this.showCue(c, out.at, secs + SLOW.out, true);
    } else this.showCue(c, out.at, readSecs(c), false);
  }
  // A cue: on its trail sign under the clock, or (FLOW.pin 'snow') on the snow by the thing it's
  // about; and (FLOW.point) a ring round that thing, the rest of the slope dimmed while the run
  // goes slow
  showCue(c, at, secs, slow) {
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
    if (at && FLOW.point !== 'none') this.mark = { x: at.x, y: at.y, from: now, until: now + secs, spot: FLOW.point === 'spot' && slow };
    if (at && FLOW.pin === 'snow' && FLOW.chrome === 'full') this.hud.pin(c, 'sign' + (slow ? ' slow' : ''), at, secs);
    else this.hud.cue(c, slow ? secs : 2.8, slow);
  }
  // TIDY.bar / TIDY.tools: while a start card is up, the top bar's zeros and the bottom's Retry and
  // Hint (which do nothing there) step back (css/theme.css html.sl-carded)
  carded(on) {
    if (typeof document !== 'undefined') document.documentElement.classList.toggle('sl-carded', !!on);
  }
  // TIDY.goals 'next': one line on the start card, the one thing to aim for next here
  goalLine(S, s) {
    const have = s.medal || 0, top = topMedal(), c = S.mode === 'course' ? challengeOf(S) : null;
    if (have < top) {
      const m = have + 1, clean = m === 4 ? ', every gate and no falls' : m >= CLEAN.gates ? ', every gate' : '';
      return `${MEDALS[m]}: ${fmtRun(medalTime(S, m))}${clean}`;
    }
    if (c && !s.challenge) return 'Challenge: ' + c.text.charAt(0).toLowerCase() + c.text.slice(1);
    return s.bestTime != null ? `Beat your best: ${fmtRun(s.bestTime)}` : '';
  }
  // The start card's own pieces: the new thing in a moving picture, and the goals.
  introMore(S = this.S, pickRemix = null) {
    if (S.mode === 'open') return this.openCard();
    if (!timed(S)) return null;
    const box = el('div', { class: 'sl-start' });
    // REMIX: Course | Remix sits first once the remix is open, the picture giving up its room so the card still fits
    const rx = S.mode === 'course' && remixOpen(S.course);
    if (rx) box.append(this.remixSwitch(S, pickRemix || undefined));
    // the course's own shot; once it has been finished, just its moment (Jack's pick 5a, 2026-12-14)
    const fresh = structuredClone(S), done = S.mode === 'course' && statsOf(S.mode, S.course, S.remix).won > 0;
    delete fresh.quick;   // (the card's picture never gives a hidden quick line away)
    // as tall as the phone allows: 200 px, less on a short screen, so the whole card fits
    const h = Math.round(clamp((typeof innerHeight === 'number' ? innerHeight : 800) * 0.25, 140, 200)) - (rx ? REMIX_ROOM : 0);
    box.append(CARD.vignette(() => structuredClone(fresh), { h, sig: S.mode === 'course' ? sigOf(S.course) : null, short: done }));
    const s = statsOf(S.mode, S.course, S.remix);
    if (TIDY.goals === 'four') box.append(CARD.chips(goalChips(S, s)));
    else if (TIDY.goals === 'next') {
      const g = this.goalLine(S, s);
      if (g) box.append(el('p', { class: 'sl-goal' }, el('span', { class: 'sl-goal-k', text: 'Your goal' }), el('span', { class: 'sl-goal-v', text: g })));
    }
    return box;
  }
  // OPEN_START: where a Scored run on the Open hill starts (kept), if your best still reaches it
  openFrom() {
    const want = store.get('opt:slalom:openFrom', 0) | 0, best = stats.get('slalom-open').bestScore || 0;
    return openStarts(best).some(([n]) => n === want) ? want : 0;
  }
  setStart(n) {
    store.set('opt:slalom:openFrom', n | 0);
    if (this.mode !== 'open' || (this.S && this.S.started && !this.S.ended)) { this.draw(0); return; }
    this.newRun();
  }
  // a row of buttons on a start card (taps here don't start the run)
  segRow(cls, label, opts, pick) {
    const row = el('div', { class: cls + ' set-speed', role: 'radiogroup', 'aria-label': label });
    for (const [val, name, on] of opts) {
      const b = Array.isArray(name)
        ? el('button', { type: 'button', role: 'radio', 'aria-checked': String(!!on) }, el('b', { text: name[0] }), el('small', { text: name[1] }))
        : el('button', { type: 'button', role: 'radio', 'aria-checked': String(!!on), text: name });
      b.addEventListener('click', e => { e.stopPropagation(); pick(val); });
      row.append(b);
    }
    for (const t of ['pointerdown', 'pointerup', 'touchstart']) row.addEventListener(t, e => e.stopPropagation());
    return row;
  }
  // The Open hill's start card. Jack (2026-12-18): the words read ambiguous and lacked context,
  // and the pieces were hard to tell apart. So each piece says what it is: two mode tiles, each with
  // what it means; a labeled row of settings with a line on what it does; the goals as a checklist
  // under their own heading. v: what's picked (the run's own, by default); act: what a tap does.
  // The trail map's card shows the same pieces (mapOpenBox).
  openCard(v = null, act = null) {
    const S = this.S, box = el('div', { class: 'sl-start sl-opencard' });
    v = v || { free: !!S.free, from: S.from || 0, cap: S.cap || FREE.cap };
    act = act || { free: f => this.setFree(f), start: n => this.setStart(n), pace: n => this.setFreePace(n) };
    const st = stats.get('slalom-open');
    box.append(this.modeTiles(v.free, act.free));
    if (v.free) {
      // FREE: the level it gets harder up to, then holds at
      box.append(this.setting(FREE_CLIMB.on ? 'Gets harder until' : 'Pace', FREE_CLIMB.on ? 'Then it stays that hard.' : '',
        this.segRow('sl-free sl-from', FREE_CLIMB.on ? 'Gets harder until' : 'Pace', FREE.paces.map(([n, name]) => [n, name, v.cap === n]), act.pace)));
      return box;
    }
    if (st.bestScore) box.append(el('p', { class: 'sl-open-best', text: `Your best: ${fmtNum(st.bestScore)} gates` }));
    const starts = openStarts(st.bestScore);
    if (starts.length > 1) {
      // OPEN_START: each start by its gate, and the run it's as hard as
      box.append(this.setting('Start from', 'The gates you skip still count.',
        this.segRow('sl-free sl-from', 'Start from', starts.map(([n, name]) => [n, n ? [`Gate ${n}`, name] : 'Top', v.from === n]), act.start)));
    }
    const L = st.goalLevel || 0, done = st.goalDone || [];
    if (TIDY.open === 'short') {
      // only the next goal you haven't met, as a course's card shows it
      const g = openGoals(L).find(q => !done.includes(q.id));
      if (g) box.append(el('p', { class: 'sl-goal' }, el('span', { class: 'sl-goal-k', text: 'Your goal' }), el('span', { class: 'sl-goal-v', text: g.text })));
      return box;
    }
    const list = el('ul', { class: 'sl-goallist' });
    for (const g of openGoals(L)) {
      const on = done.includes(g.id);
      list.append(el('li', { class: on ? 'done' : '' }, el('span', { class: 'sl-box', 'aria-hidden': 'true', text: on ? '✓' : '' }), el('span', { text: g.text }), on ? el('span', { class: 'sl-vh', text: ' (done)' }) : ''));
    }
    box.append(el('div', { class: 'sl-setting sl-goals' }, el('div', { class: 'sl-from-label', text: 'Goals' }), list));
    return box;
  }
  // a labeled setting on the Open hill's card: its name, its buttons, and a line on what it does
  setting(label, note, row) {
    return el('div', { class: 'sl-setting' }, el('div', { class: 'sl-from-label', text: label }), row, note ? el('p', { class: 'sl-setting-note', text: note }) : '');
  }
  // The trail map's Open hill card: the same pieces, picked right there, so Go starts what you
  // picked (Jack, 2026-12-18: from the map, the pick could only be reached by starting a run and
  // tapping Retry). Taps here only keep the pick; the run behind the map (perhaps a Free ride
  // under way) is left alone until Go.
  mapOpenBox() {
    const box = el('div', { class: 'sl-start sl-mapcard sl-mapopen' });
    const show = () => {
      box.replaceChildren(...this.openCard(
        { free: freeOn(), from: this.openFrom(), cap: freePace() },
        {
          free: f => { store.set('opt:slalom:free', !!f); show(); },
          start: n => { store.set('opt:slalom:openFrom', n | 0); show(); },
          pace: n => { store.set(freeKey(), n | 0); show(); },
        }).childNodes);
    };
    show();
    return box;
  }
  // FREE: the two ways to ski the Open hill, as tiles that say what each means (taps here don't
  // start the run)
  modeTiles(on, pick) {
    const row = el('div', { class: 'sl-modes', role: 'radiogroup', 'aria-label': 'How to ski the Open hill' });
    for (const [free, name, what] of OPEN_MODES) {
      const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(on === free) },
        el('b', { text: name }), el('span', { text: (TIDY.open === 'short' ? OPEN_SHORT[free] : what)(CHANCES) }));
      b.addEventListener('click', e => { e.stopPropagation(); pick(free); });
      row.append(b);
    }
    for (const t of ['pointerdown', 'pointerup', 'touchstart']) row.addEventListener(t, e => e.stopPropagation());
    return row;
  }
  setFreePace(n) {
    store.set(freeKey(), n | 0);
    if (this.mode !== 'open' || (this.S && this.S.started && !this.S.ended)) { this.draw(0); return; }
    this.newRun();
  }
  setFree(free) {
    store.set('opt:slalom:free', !!free);
    if (this.mode !== 'open') return;
    if (this.S && this.S.started && !this.S.ended && !this.S.free && passed(this.S) >= 3) { this.draw(0); return; }   // a scored run under way keeps going; the next one follows the pick
    this.newRun();
  }

  // REMIX: Course | Remix, on a course's start card once its remix is open (taps here don't start
  // the run). On the map's card (pick) a tap only changes the card; on the slope it rebuilds the run.
  remixSwitch(S, pick = rx => this.setRemix(rx)) {
    const row = this.segRow('sl-free sl-remix', 'Course or its remix', [[false, 'Course', !S.remix], [true, 'Remix', !!S.remix]], pick);
    return row;
  }
  setRemix(rx) {
    this.remix = !!rx;
    store.set('opt:slalom:remix', this.remix);
    if (this.mode !== 'course' || !!(this.S && this.S.remix) === this.remix) return;
    if (this.S && this.S.started && !this.S.ended && passed(this.S) >= 3) { this.draw(0); return; }   // a run under way keeps going; the next one follows the pick
    this.practiceAt = 0;
    this.newRun();
  }

  held() { this.wrap.classList.remove('sl-going'); this.drag = null; this.keys = 0; haptics.dragging(false); this.showBanner(); this.save(); this.draw(0); }

  go() {
    sfxLoad();
    const S = this.S;
    if (this.dead || !S || S.ended) return;
    haptics.tick();
    if (timed(S)) this.seen.add(runKey(S));
    this.hintSay = null;           // the held Hint's words go when the run goes on
    const counted = this.counting;
    this.stopCount();
    if (counted) this.countGo();
    this.loop.go();
  }

  // QUICK: 3, 2, 1, GO over the slope below the skier, then the run starts (a tap on the snow
  // starts it at once, with the GO). Each number sits in a ring that empties as it runs out;
  // with music playing the numbers land on its beats. Anything that takes the slope away
  // meanwhile (the map, a menu, leaving the app) brings back the start card instead.
  // The edges bite: |change of sideways speed| per second against a slow average of this run's,
  // EDGE_BITE.k times over it (and over EDGE_BITE.floor: only the hardest turns) for EDGE_BITE.hold s,
  // then a rest of EDGE_BITE.rest s. Each bite varies a little in pitch and loudness (vary, soft).
  edgeBite(S, dt, flying) {
    const B = EDGE_BITE, r = Math.abs(S.vx - (this.vx0 ?? S.vx)) / Math.max(dt, 1e-3);
    this.vx0 = S.vx;
    if (this.biteRun !== S) { this.biteRun = S; this.biteAvg = 20; this.biteHot = 0; this.biteRest = 0; this.turnSm = 0; }
    this.turnSm += (r - this.turnSm) * Math.min(1, dt / B.turn);   // the carve's hiss follows this
    this.biteRest -= dt;
    if (S.speed < B.speed || flying || S.down > 0) { this.biteHot = 0; return; }
    this.biteAvg += (r - this.biteAvg) * dt / B.avg;
    this.biteHot = r > B.k * this.biteAvg && r > B.floor ? this.biteHot + dt : 0;
    if (this.biteHot >= B.hold && this.biteRest <= 0) { this.biteHot = 0; this.biteRest = B.rest; sfx('edge', { pan: Math.sign(S.vx) * 0.3, rate: 1 + (Math.random() * 2 - 1) * B.vary, gain: 1 - Math.random() * B.soft }); }
  }

  countIn() {
    const S = this.S;
    sfxLoad();
    const c = this.countEl();
    this.banner.hide();
    this.hintState();
    this.stopCount();
    const { each, first } = countPace(music.beat);
    let k = 3;
    this.counting = true;
    this.idleLoop();
    const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const start = clock();
    const next = () => {
      if (this.dead || this.S !== S || S.started) { this.stopCount(); return; }
      const away = this.mapEl || (typeof document !== 'undefined' && (document.hidden || document.querySelector('.scrim')));
      if (away) { this.stopCount(); this.showBanner(); return; }
      if (k === 0) { this.go(); return; }
      c.style.setProperty('--each', (k === 3 ? first : each) + 's');
      this.countShow(String(k), false);
      k--;
      this.countT = setTimeout(next, Math.max(0, start + (first + (2 - k) * each) * 1000 - clock()));
    };
    next();
  }
  // While 3, 2, 1 counts, the slope keeps drawing so she can wait as a racer does: shuffling her
  // skis, setting her poles, breathing (LIFE.act.wait, LIFE.breath; slalomlife.js). Only then.
  idleLoop() {
    this.countAt = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;
    if (!(LIFE.act.wait || LIFE.breath.show || LIFE.snow.weather !== 'off') || typeof requestAnimationFrame !== 'function') return;
    const S = this.S;
    const frame = () => {
      if (this.dead || this.S !== S || !this.counting || !this.loop.held || S.started) return;
      this.draw(0);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  countEl() {
    if (!this.counter) {
      this.counter = el('div', { class: 'sl-count', 'aria-hidden': 'true' });
      this.counter.innerHTML = '<svg viewBox="0 0 100 100"><circle class="slc-track" cx="50" cy="50" r="46"/><circle class="slc-arc" cx="50" cy="50" r="46" pathLength="100"/></svg><b></b>';
      this.counter.hidden = true;
      this.wrap.append(this.counter);
    }
    return this.counter;
  }
  // One number (or GO) with its beep and its tick. The classes are taken off and put back so
  // the ring and the number start over each time.
  countShow(text, last) {
    const c = this.countEl();
    clearTimeout(this.countGoT);
    c.querySelector('b').textContent = text;
    c.hidden = false;
    c.classList.remove('sl-tick', 'sl-go');
    void c.offsetWidth;
    c.classList.add(last ? 'sl-go' : 'sl-tick');
    sfx(last ? 'go' : 'beep');
    haptics.run(feelOf('slalom', last ? 'countgo' : 'count'));
  }
  // GO, as the run starts: red, then it fades while the skier is already moving.
  countGo() {
    this.countShow('GO', true);
    this.countGoT = setTimeout(() => { if (this.counter) { this.counter.hidden = true; this.counter.classList.remove('sl-go'); } }, (QUICK.go + 0.4) * 1000);
  }
  stopCount() {
    this.counting = false;
    clearTimeout(this.countT);
    clearTimeout(this.countGoT);
    if (this.counter) { this.counter.hidden = true; this.counter.classList.remove('sl-tick', 'sl-go'); }
  }

  // ----- steering -----

  // The thumb can be anywhere: the skier moves as far across the slope as it does.
  down(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const S = this.S;
    if (S && S.ended && this.finTap && !this.dead) {   // FLOW.finish 'hud'
      // (FLOW.details 'tap', race day: a tap on the scoreboard opens the details; the snow goes on)
      const r = RACE.fin && RACE.fin.rect, c = this.canvas.getBoundingClientRect(), x = e.clientX - c.left, y = e.clientY - c.top;
      if (this.finDetails && r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { this.finDetails(); return; }
      this.finTap(); return;
    }
    if (this.dead || !S || S.ended) return;
    // (the touch that starts a run steers too, from that moment: no lift and touch again. Jack, 2026-12-18)
    if (this.loop.held) { this.go(); if (this.loop.held) return; }
    this.drag = { id: e.pointerId, x0: e.clientX, tx0: S.x, at: e.clientX, off: 0, c0: S.carry || 0 };
    if (STEER.mode === 'point') this.move(e);
    if (this.wrap.setPointerCapture) try { this.wrap.setPointerCapture(e.pointerId); } catch { /* not held */ }
  }
  move(e) {
    const d = this.drag;
    if (!d || d.id !== e.pointerId || this.loop.held) return;
    d.at = e.clientX;
    // in the air the move counts for nothing; steering picks up from here on landing
    if (this.S && this.S.air > 0 && STEER.mode !== 'point') { d.x0 = e.clientX; d.tx0 = this.S.tx; d.off = 0; return; }
    const m = this.S && this.S.mirror ? -1 : 1;   // a mirrored remix: the hill is shown flipped, so the thumb is too
    if (STEER.mode === 'point') { const r = this.canvas.getBoundingClientRect(); steer(this.S, (m > 0 ? e.clientX - r.left : r.right - e.clientX) / this.unit); }
    else if (STEER.mode === 'hold') d.off = m * (e.clientX - d.x0) / this.unit;
    // (plus however far the water has carried the aim since the thumb went down: POND_CARRY)
    else steer(this.S, d.tx0 + ((this.S.carry || 0) - d.c0) + m * (e.clientX - d.x0) / this.unit * STEER.ratio);
  }

  // ----- the run -----

  tick(dt) {
    const S = this.S;
    dt *= S.assist || 1;           // ASSIST: a slower game, on its own clock
    if (this.slowT) dt *= this.slowNow();   // FLOW.teach: slowed while a first cue is read
    if (this.keys && !(S.air > 0)) steer(S, S.tx + (S.mirror ? -1 : 1) * this.keys * 95 * dt);
    else if (this.drag && STEER.mode === 'hold' && !S.hold) steer(S, S.x + this.drag.off * STEER.gain);
    this.prev = { x: S.x, y: S.y };
    const was = S.down > 0, aloft = S.air > 0;
    const events = step(S, dt);
    // POINTS (slalompoints.js): counted from the step's events; a ping for a streak step or a style thing
    for (const n of pointsStep(S, events)) this.say(n.text, n.tone);
    this.comboShow(S);
    if (FLOW.cue === 'ahead' && !S.ended) this.cueCheck(S);
    const flying = S.air > 0;
    // How fast, four times a second: the music follows the speed (and a run counts as playing).
    if (!(S.time - this.flowAt < 0.25 && S.time >= this.flowAt)) { this.flowAt = S.time; sound.flow(flowOf(S.speed)); music.speed(S.down > 0 ? 0 : S.speed); }
    // the skis on the snow (core/sfx.js), and the edges biting on a hard turn: a turn much
    // sharper than this run's usual, held a moment, at speed (EDGE_BITE)
    this.edgeBite(S, dt, flying);
    carveAt(S.speed, !flying && !(S.down > 0) && !S.ended, this.turnSm, surfaceOf(S));
    placeSound(S, dt);   // the wind past her, the finish area's crowd (REAL)
    // in the air the thumb's spot drifts with the skier, so the next move counts from there
    if (aloft && this.drag) this.drag.tx0 += S.x - this.prev.x;
    if (!was && S.down === 0 && S.speed > 4 && !flying) {
      const last = this.trail[this.trail.length - 1];
      if (!last || last.gap || S.y - last.y > 1.4) this.trail.push(S.flow >= 5 ? { x: S.x, y: S.y, glow: 1 } : { x: S.x, y: S.y });
    }
    while (this.trail.length && this.trail[0].y < S.y - 60) this.trail.shift();
    if (this.tape) while (this.tape.x.length * GHOST_STEP <= S.time) { this.tape.x.push(Math.round(S.x * 10) / 10); this.tape.y.push(Math.round(S.y * 10) / 10); }
    const felt = events.length ? feelsOf(events) : [];
    // a Free ride's company (slalomcompany.js): a light tick as an animal comes or the fox comes back
    const met = companyOn(S) && S.started && !S.ended ? companyStep(S, dt).filter(e => (FREE_RIDE.ticks || []).includes(e.tick)) : [];
    if (felt.length) haptics.run(felt[0]);
    else if (met.length) haptics.run(feelOf('slalom', 'animal'));
    for (const e of events) {
      // back on their feet somewhere new: a thumb still down steers from here, not from before
      if (e.up && this.drag) { this.drag.x0 = this.drag.at; this.drag.tx0 = S.x; this.drag.off = 0; }
      // HINTS: the line on its own after a missed gate or once back up from a fall ('slip'), and
      // kept running ahead ('always': worked out again when fewer than two gates are left on it)
      { const pick = hintLine();
        if (pick === 'slip' && ((e.gate && !e.made) || e.up)) this.showHint(true);
        else if (pick === 'always' && (e.up || (e.gate && this.lineTo - passed(S) < 2))) this.showHint(true); }
      if (e.gate) {
        // In a Score: a gate made is a sound of the run on its side (Slalom is not a conductor
        // game), and a course's last gate is a landmark. A miss is its own soft sound.
        if (!e.made) {
          this.missAt = S.time;
          // (FLOW.pin 'snow': the +3 s sits by the gate you missed, and rides up the screen with it)
          if (timed(S) && FLOW.pin === 'snow' && FLOW.chrome === 'full') this.hud.pin(`Missed +${PENALTY} s`, 'lost', { x: e.gate.x, y: e.gate.y }, 2.4);
        }
        sound.progress(progress(S));
        // (a miss shows its own red chip, not a green "ahead" against the ghost)
        if (this.ghostMode !== 'off' && this.ghost && e.made) {
          const t = ghostTimeAt(this.ghost, e.gate.y);
          const v = t != null ? Math.round((S.time - t) * 10) / 10 : null, i = (e.gate.n || S.gates.indexOf(e.gate) + 1) - 1;
          if (v != null && gapShows(i, S.gates.length, v, this.gapLast ?? -1, this.gapWas)) {
            this.gap = { v, at: S.time, vs: this.ghostVs, medal: !!this.ghostMedal }; this.gapLast = i; this.gapWas = v;
          }
        }
      }
      if (e.jump) this.trail.push({ gap: true, x: S.x, y: S.y });
      // a bank ridden, a narrow way taken, a crest flown, a zone landed, a narrow bridge, a pond
      // skimmed: a tick pops up there and snow puffs off the skis (BANK_COUNT, slalomart.js)
      if ((e.bank && ticksOn(S, 'bank')) || (e.tick && ticksOn(S, e.tick))) {
        const T = S.ticks || (S.ticks = []);
        T.push({ x: S.x, y: S.y, side: e.bank ? e.bank.side : 0, at: S.time });
        if (T.length > 40) T.splice(0, T.length - 10);     // (the Open hill never ends)
      }
      // a hidden quick line held: a tick pops up there; the first time on this course it says so
      if (e.quick) {
        const T = S.ticks || (S.ticks = []);
        T.push({ x: S.x, y: S.y, side: 0, at: S.time });
        if (QLINE.found && !S.practice && markFound(S.course, e.quick.i)) this.say('You found a quick line!', 'good', S);
      }
      if (e.fall) { breathHard(S, 1); this.trail.push({ gap: true, x: S.x, y: S.y }); this.falls.push({ x: Math.round(S.x * 10) / 10, y: Math.round(S.y * 10) / 10, at: S.time, f: S.fall ? { ...S.fall } : null }); }
      // what it sounds like: by how fast, how hard and what was hit (slalomsfx.js)
      actionSound(e, S, this.sfxCtx || (this.sfxCtx = { side: x => (x < WIDE / 2 ? -1 : 1) }));
      if (e.sink && e.first && POND.help) {
        // the first time you sink: what to do, and the line to do it on
        if (FLOW.chrome === 'full') { if (FLOW.talk !== 'special') this.say(tell('sank'), 'lost', S); }
        else this.shell.toast(SKIM.grip < 1 ? tell('sank') + ' Finish your turn early and come onto the water fast, already on your line.' : tell('sank') + ' Finish your turn before the water, then hold your thumb still until you’re across.');
        this.showHint(true);
      }
      // the Open hill's wild things (slalomwildsound.js)
      if (e.den) wildSound('burst');
      if (e.bear) {
        if (e.bear === 'roar') wildSound('roar');
        else if (e.bear === 'gather') wildSound('growl');
        else if (e.bear === 'lunge' || e.bear === 'knock' || e.bear === 'miss') wildSound(e.bear);
      }
      if (e.visit) {
        wildSound(e.visit === 'moose' && e.elk ? 'elk' : e.visit);
        if (e.visit === 'warm') this.say('A warm-up at the hut: one chance back!', 'good', S);
        if (e.visit === 'bonus') this.say('Bonus gate!', 'good', S);
      }
      if (e.finish || e.out) this.end();
    }
    if (S.mode === 'open' && !S.ended) this.wildNear(S);
    if (events.length && this.goalsLeft && this.goalsLeft.length) this.goalCheck();
    if (events.length || Math.round(S.time * 10) !== this.shownTenth) this.refresh();
  }

  // the Open hill's sounds that come from being near something, once each: the groomer's
  // engine as it comes into sight, a lift's hum and clack as you pass a station, the wind as a
  // whiteout closes round you (and again while you're in it)
  wildNear(S) {
    const heard = this.heard || (this.heard = new WeakSet());
    for (const it of (S.visits && S.visits.items) || []) {
      if (it.kind === 'cat' && !heard.has(it) && it.y - S.y < 90 && it.y - S.y > -10) { heard.add(it); wildSound('cat'); }
    }
    const ends = this.liftsHeard || (this.liftsHeard = new WeakMap());
    for (const l of S.lifts || []) for (const end of ['top', 'bottom']) {
      const got = ends.get(l) || '';
      if (l[end] == null || got.includes(end) || Math.abs(l[end] - S.y) > 25) continue;
      ends.set(l, got + end); wildSound('lift');
    }
    const fk = S.fogs && S.fogs.length ? fogAt(S, S.y) : 0;
    if (fk > 0.3 && (!(this.fogWas > 0.3) || S.time - (this.windAt || 0) > 4.2)) { this.windAt = S.time; wildSound('wind'); }
    this.fogWas = fk;
  }

  // an Open hill goal done mid-run says so at once (it counts at the run's end)
  goalCheck() {
    const S = this.S, L = stats.get('slalom-open').goalLevel || 0;
    for (const g of this.goalsLeft.slice()) {
      if (!openGoalMet(S, g.id, L)) continue;
      this.goalsLeft = this.goalsLeft.filter(q => q !== g);
      this.say(`Goal done: ${g.text.replace(/^./, c => c.toLowerCase())}!`);
    }
  }

  // POINTS.show 'stack' (Jack's reference, Alto's Adventure: clean, seamless, no boxes): the run's
  // points small under the clock; a chain grows under them line by line, then shows what it banked
  comboShow(S = this.S) {
    const c = this.combo;
    if (!c) return;
    const on = POINTS.show === 'stack' && FLOW.chrome === 'full' && pointsOn(S) && S.started && !S.ended && !this.mapEl;
    const st = on ? stackOf(S) : null, tot = on ? (S.pts && S.pts.total) || 0 : 0;
    const sea = on && FLOW.season === 'play' ? this.seasonLive(S, tot) : null;
    const key = on ? JSON.stringify([tot, st, sea]) : '';
    if (key === this.comboKey) return;
    this.comboKey = key;
    c.hidden = !on;
    if (!on) { c.replaceChildren(); return; }
    const bits = [el('div', { class: 'slx-total', text: tot && timed(S) ? fmtNum(tot) : '' })];
    // FLOW.season 'play' (Jack, 2026-12-19: "total points for the season showing on screen too"):
    // the season's total under the run's, going up as this run passes your best here
    // (above the run's points: Jack, 2026-12-19, "put season running total points above the course points")
    // no word "season" (Jack, 2026-12-19: it takes too much room); its serif tells it apart
    if (sea != null) bits.unshift(el('div', { class: 'slx-season', text: fmtNum(sea) }));
    if (st) {
      const box = el('div', { class: 'slx-stack ' + st.kind });
      for (const t of st.lines) box.append(el('div', { class: 'slx-line', text: t }));
      if (st.lines.length) box.append(el('div', { class: 'slx-rule' }));
      box.append(el('div', { class: 'slx-foot', text: st.foot }));
      bits.push(box);
    }
    c.replaceChildren(...bits);
  }
  // The season's points (FLOW.season): your best points on every course and remix this season and
  // on the Open hill, added up. While you ski, this run counts as soon as it passes your best here.
  seasonKeys() {
    const ks = [];
    for (let c = 1; c <= lastCourse(); c++) ks.push(keyOf('course', c, false), keyOf('course', c, true));
    return [...ks, 'slalom-open'];
  }
  seasonSum() { return seasonTotal(this.seasonKeys()).n; }
  seasonLive(S, tot) {
    if (!this.seasonAt || this.seasonAt.S !== S) {
      const k = S.mode === 'daily' ? null : S.mode === 'open' ? 'slalom-open' : keyOf(S.mode, S.course, S.remix);
      this.seasonAt = { S, base: this.seasonSum(), here: k ? bestPoints(k) || 0 : null };
    }
    const A = this.seasonAt;
    return A.here == null ? A.base : A.base + Math.max(0, tot - A.here);
  }
  // the season's points as words, for Courses (the same number as the score screen's)
  seasonPts() { return seasonTotal(this.seasonKeys()); }
  status() {
    const S = this.S;
    return topItems(S, timed(S) ? statsOf(S.mode, S.course, S.remix) : {}, this.missAt, timed(S) ? 0 : stats.get('slalom-open').bestScore || 0);
  }

  refresh() {
    const S = this.S;
    // dusk and night courses darken the frame too (css/theme.css), so the lamp stays the brightest thing
    if (typeof document !== 'undefined') document.documentElement.classList.toggle('sl-night', darkOf(S));
    this.shownTenth = Math.round(S.time * 10);
    this.shell.status(this.status());
    this.clockShow(S);
    this.hintState();
  }

  // FLOW.chrome 'full': the see-through clock at the top left, only while a run is under way.
  // Courses: the time (a miss flashes +3 s in red). The Open hill: gates, and chances as dots.
  clockShow(S = this.S) {
    const c = this.clock;
    if (!c) return;
    const on = FLOW.chrome === 'full' && !!S && S.started && !S.ended && !this.mapEl;
    c.hidden = !on;
    if (!on) return;
    const items = this.status();
    const pick = timed(S) ? [items[1]] : S.free ? [items[1]] : [items[0], items[1]];
    let txt = pick.map(i => i[1]).join('  ');
    // POINTS: on the Open hill the points are the score, so they take the gates' place in the clock
    if (!timed(S) && !S.free && pointsOn(S) && POINTS.show === 'stack') txt = [fmtNum((S.pts && S.pts.total) || 0), pick[1][1]].join('  ');
    if (POINTS.show === 'total' && pointsOn(S)) txt += '  ' + ptsText((S.pts && S.pts.total) || 0);
    if (c.textContent !== txt) c.textContent = txt;
    c.classList.toggle('sl-miss', pick.some(i => i[2] === 'sl-miss'));
    this.reachCheck(S);
  }
  // Small see-through notes while you ski (Jack, 2026-12-19: "small and subtle out of the way
  // on-screen see-through messages for certain actions/accomplishments during play"): under the
  // clock, a couple of seconds each. Off the slope, or with the bars, the old toast.
  // at: where on the hill it happened (FLOW.pin 'snow': the words sit there, not under the clock)
  say(text, tone = 'good', at = null) {
    const S = this.S;
    if (at && FLOW.pin === 'snow' && FLOW.chrome === 'full' && S && S.started && !S.ended) this.hud.pin(text, tone, { x: at.x, y: at.y }, 2.6);
    else if (FLOW.chrome === 'full' && S && S.started && !S.ended) this.hud.note(text, tone);
    else this.shell.toast(text);
  }
  // The medal you're racing for slipping away: a note once it's out of reach (too slow now, or a
  // missed gate when it needs every gate, or a fall when it needs no falls), and what's still on.
  reachCheck(S) {
    if (FLOW.chrome !== 'full' || FLOW.medals === 'off' || !timed(S) || S.practice || !S.started || S.ended) return;
    const have = statsOf(S.mode, S.course, S.remix).medal || 0, top = Math.min(topMedal(), 4);
    const ok = m => total(S) <= medalTime(S, m) && (m < CLEAN.gates || !S.missed) && (m < 4 || !S.falls);
    if (this.reach == null) this.reach = have < top ? have + 1 : 0;
    if (!this.reach || ok(this.reach)) return;
    const lost = this.reach;
    let alt = lost - 1;
    while (alt > have && !ok(alt)) alt--;
    this.reach = alt > have ? alt : 0;
    this.hud.note(`${MEDALS[lost]} is out of reach` + (this.reach ? `. ${MEDALS[this.reach]} is still on.` : ''), 'lost');
  }

  // Hint points at the next gates, so it's off whenever a card or the map covers the slope
  // (Jack, 2026-12-14: it showed over the start card and the map).
  hintState() {
    const S = this.S;
    // (HINTS.button 'hold': on the Paused card it still works, and shows its words there)
    const pausedOk = HINTS.button === 'hold' && !!S && S.started && this.loop.held;
    this.shell.tool('hint', { disabled: !S || !!S.ended || !!this.mapEl || (this.banner.shown && !pausedOk) });
  }

  // PRACTICE: the named spots as buttons (one tap starts), and "Other spot…" opening a strip of the
  // course (Start to Finish, a tick per gate, your misses and falls in red, the new thing marked)
  // to drag to where you want to start.
  practicePick(S, falls = []) {
    const n = S.gates.length, spots = spotsOf(S, falls);
    const start = k => { for (const sc of document.querySelectorAll('.scrim')) sc.remove(); this.practiceAt = k; this.newRun(); };
    const row = el('div', { class: 'sl-prac-spots' });
    for (const q of spots) {
      const b = el('button', { type: 'button', class: 'sl-prac-spot sl-why-' + q.why, text: q.label });
      b.addEventListener('click', () => start(q.k));
      row.append(b);
    }
    const other = el('button', { type: 'button', class: 'sl-prac-spot sl-prac-other', 'aria-expanded': 'false', text: 'Other spot…' });
    row.append(other);
    // the strip
    const W = 300, H = 34, pad = 14, xAt = f => pad + (W - 2 * pad) * f;
    const fOf = i => (n > 1 ? (i - 1) / (n - 1) : 0);
    const fY = y => { const i = gateIndexAt(S, y); const g = S.gates[i - 1], h = S.gates[i - 2]; if (!g) return 1; if (!h) return 0; return fOf(i - 1) + (fOf(i) - fOf(i - 1)) * clamp((y - h.y) / Math.max(1, g.y - h.y), 0, 1); };
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'sl-strip'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('preserveAspectRatio', 'none');
    const draw = (tag, at) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); svg.append(e); return e; };
    draw('line', { x1: xAt(0), y1: H / 2, x2: xAt(1), y2: H / 2, class: 'sl-strip-line' });
    S.gates.forEach((g, i) => draw('line', { x1: xAt(fOf(i + 1)), x2: xAt(fOf(i + 1)), y1: H / 2 - 6, y2: H / 2 + 6, class: g.state === 2 ? 'sl-strip-miss' : 'sl-strip-gate' }));
    for (const f of falls) draw('circle', { cx: xAt(fY(f.y)), cy: H / 2, r: 4, class: 'sl-strip-fall' });
    const sig = S.mode === 'course' ? sigOf(S.course) : null, ty = sig && SPOT_THING[sig] ? thingY(S) : null;
    if (ty != null) draw('path', { d: `M${xAt(fY(ty))} ${H / 2 - 13} l5 6 h-10 z`, class: 'sl-strip-thing' });
    const range = el('input', { type: 'range', class: 'sl-strip-pick', min: '1', max: String(n), step: '1', value: String(troubleGate(S, falls)), 'aria-label': 'Where to start' });
    const go = el('button', { type: 'button', class: 'sl-prac-go', text: 'Go' });
    go.addEventListener('click', () => start(+range.value));
    const key = el('div', { class: 'sl-strip-key' }, el('span', { text: 'Start' }), el('span', { class: 'sl-strip-say', text: 'Drag to where you want to start' }), el('span', { text: 'Finish' }));
    const strip = el('div', { class: 'sl-strip-box', hidden: true }, el('div', { class: 'sl-strip-wrap' }, svg, range), key, go);
    other.addEventListener('click', () => { strip.hidden = !strip.hidden; other.setAttribute('aria-expanded', String(!strip.hidden)); });
    const box = el('div', { class: 'sl-prac' }, el('div', { class: 'sl-prac-say' }, 'Practice a part', el('small', { text: 'No medal, nothing counts' })), row, strip);
    return box;
  }

  // Practice as one quiet line ("Practice where you missed ›") that opens a sheet with every
  // spot and the course strip, over the card. say: the line's words, else from the first spot.
  practiceLine(S, falls = [], say = null) {
    const first = spotsOf(S, falls)[0], tape = this.tape;
    const words = say || pickWords(S, falls) || (first ? 'Practice ' + first.label.charAt(0).toLowerCase() + first.label.slice(1) : 'Practice a part');
    // TIDY.practice 'button': a real button with a target on it, not a grey line
    const b = TIDY.practice === 'button'
      ? el('button', { type: 'button', class: 'btn sl-prac-btn', html: PRAC_ICON }, words)
      : el('button', { type: 'button', class: 'sl-prac-line' }, words, el('span', { class: 'sl-chev', 'aria-hidden': 'true', text: '›' }));
    b.addEventListener('click', () => {
      if (!pickIsV1()) {
        // PICK (slalompractice.js): pictures of the moment, every slip, the plain course bar
        const start = k => { for (const sc of document.querySelectorAll('.scrim')) sc.remove(); this.practiceAt = k; this.newRun(); };
        this.shell.dialog({ title: 'Practice', text: tell('practicePick'), node: pickSheet(S, tape, falls, start), center: true, shut: true, actions: [] });
        return;
      }
      const pick = this.practicePick(S, falls);
      pick.classList.add('sl-prac-sheet');
      const strip = pick.querySelector('.sl-strip-box'), other = pick.querySelector('.sl-prac-other');
      if (strip) strip.hidden = false;
      if (other) other.remove();
      const head = pick.querySelector('.sl-prac-say');
      if (head) head.remove();
      const say = pick.querySelector('.sl-strip-say');
      if (say) say.textContent = 'Or drag to any spot';
      this.shell.dialog({ title: 'Practice', text: tell('practiceSheet'), node: pick, center: true, shut: true, actions: [] });
    });
    return b;
  }

  // The end of a practice: how it went, practice again, or back to whole runs.
  practiceCard(S) {
    const from = S.practice, n = S.gates.length, of = n - from + 1, made = S.made - (from - 1);
    const clean = !S.missed && !S.falls;
    this.shell.dialog({
      title: clean ? 'Every gate, no falls!' : tell('practiceDone'),
      text: tell('practiceMade', made, of),
      node: this.practiceLine(S, this.falls, 'Practice another part'), nodeFirst: false,
      center: true,
      rows: [
        ['Time', fmtRun(total(S))],
        ...(S.missed ? [['Missed gates', S.missed]] : []),
        ...(S.falls ? [['Falls', S.falls]] : []),
      ],
      shut: true, stick: true,
      actions: [
        { label: 'Full run', onTap: () => { this.practiceAt = 0; this.newRun(); } },
        { label: 'Again', primary: true, onTap: () => this.newRun() },
      ],
    });
  }

  // What the music plays now (core/music.js asks four times a second): the run's track, and how
  // loud: full while you ski or count in, quieter on a start card, turned down while paused,
  // on the trail map and for the finish card. Only a different course changes the track (the
  // map no longer switches to the Lodge: Jack, 2026-12-15). No Lodge as the app opens either: the
  // course on screen plays its own run's track from the start, so nothing switches at the first
  // swipe (Jack, 2026-12-16: "the constant switching of tracks quite annoying while navigating";
  // from draft PR 28).
  musicScene() {
    const S = this.S;
    if (!S) return null;
    const track = trackFor(S);
    if (this.mapEl) return { track, level: 'duck' };
    if (S.ended) return { track, level: 'card' };
    if (!this.loop.held) return { track, level: 'full', moving: true };
    if (this.counting) return { track, level: 'full' };
    return { track, level: S.started ? 'duck' : 'quiet' };
  }
  end() {
    const S = this.S;
    haptics.dragging(false);
    this.loop.hold('ended');
    if (timed(S) && !S.practice) sfx('finish');
    // the hockey stop (LIFE.act.stop, Jack's pick): over the line she skids to a stop in a spray,
    // and the card comes once she has stopped
    const stop = this.stopRun = stopOf(S);
    if (stop) {
      stop.S = S; stop.at = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;
      breathHard(S, 0.85);
      sfx('skid', { gain: 0.35 + 0.45 * Math.min(1, stop.v0 / 60), pan: stop.side * 0.2 });
      this.stopLoop(stop);
    }
    this.banner.hide();
    store.del('save:slalom');
    const nextRun = S.mode === 'course' && S.course <= 24 ? runOf(S.course) + 1 : 0;
    const shut = nextRun > 0 && nextRun < RUNS.length && !runOpen(nextRun);
    const before = timed(S) ? statsOf(S.mode, S.course, S.remix).bestTime : null;   // your best before this run
    const metBefore = timed(S) ? goalsMet(statsOf(S.mode, S.course, S.remix)) : [];
    // the skill ceiling (slalomline.js): your best run as it was before this one, for the
    // stretches; whether the fastest line was beaten before
    const bestTape = S.mode === 'course' && !S.practice ? store.get(ghostKeyOf(S)) : null;
    const hadMedal = timed(S) ? statsOf(S.mode, S.course, S.remix).medal || 0 : 0;
    const remixWas = S.mode === 'course' && !S.remix && !S.practice ? remixOpen(S.course) : true;
    const rec = this.record(S);
    // REMIX: the run that opens a course's remix says so, once, with a button to it
    const remixNew = !remixWas && remixOpen(S.course) ? `Its remix is open: ${remixWords(S.course).replace(/^./, c => c.toLowerCase())}` : '';
    const opened = shut && runOpen(nextRun) ? (nextRun === 2 ? 'Black run, Backcountry and Spring' : RUNS[nextRun] + ' run') : null;
    // still shut: what the next run waits for, said once you've reached the end of this one
    // the last course of a run while the next run is still shut: on to the first course of this
    // run you haven't won a medal on yet, rather than only Retry, and say why (Jack, 2026-12-17)
    const gap = shut && !opened && S.mode === 'course' && !nextCourse(S.course) ? coursesOf(runOf(S.course)).find(n => n !== S.course && !((statsOf('course', n).medal || 0) >= 1)) : null;
    const stillShut = shut && !opened && (gap != null || coursesOf(runOf(S.course)).every(n => statsOf('course', n).won > 0)) ? `${lockWhy(nextRun).replace(/ to open$/, '')} opens the ${RUNS[nextRun]} run.` : '';
    this.refresh();
    this.draw(0);
    sound.progress(progress(S));
    // while the finish card is up: Retry's and Next's start pictures and Next's medal times,
    // worked out between frames so either opens at once (slalomwork.js)
    // how sharply the next run is drawn, judged from this one's frames: fitted now, so the
    // pictures below are painted at the sharpness they'll be drawn at
    if (sharpSettle()) this.fit();
    if (S.mode === 'course' && !S.practice) {
      const view = { w: this.w, h: this.h, dpr: this.dpr, unit: this.unit }, scr = this.h / this.unit;
      const plan = n => {
        const make = () => { const T = newCourse(n); T.assist = assistSpeed(); return T; };
        CARD.planAhead(make, sigOf(n), (statsOf('course', n).won || 0) > 0);
        const T = make(), at = thingY(T);
        warmCourse(T, view, [[0, scr * 1.5], ...(at != null ? [[at - scr, at + scr]] : [])]);
      };
      const after = nextCourse(S.course);
      plan(S.course);
      if (LINE.on) warmLine(S);
      if (after != null) { warmMedals({ mode: 'course', course: after }, 1e7); plan(after); if (LINE.on && (statsOf('course', after).medal || 0) >= 3) warmLine({ mode: 'course', course: after }); }
    }
    // a medal has no music of its own: the run's track keeps going (Jack, 2026-12-15)
    this.endTimer = setTimeout(() => {
      if (this.dead || this.S !== S) return;
      if (S.practice) { this.practiceCard(S); return; }
      if (timed(S)) {
        const clean = !S.missed && !S.falls;
        const after = S.mode === 'course' ? nextCourse(S.course) : null, more = after != null;
        // the end of the line (Jack, 2026-12-14: "perhaps the last one should go to open run")
        const toOpen = !more && S.mode === 'course' && lastOfLine(S.course);

        const have = rec.stats.medal || 0;
        // the card's own pieces: time and medal big, the ladder, the goals, Practice
        const bits = [];
        const goals = S.mode === 'course' ? goalChips(S, rec.stats) : [];
        const fresh = goals.map((q, i) => q.done && !metBefore[i]);            // goals won this run
        bits.push(CARD.bigTime(total(S), before, have, rec.medal > 0, fmtRun, TIDY.fin === 'short'));
        const tNow = total(S), showLine = lineShows(S, have), wasBeaten = showLine && lineBeaten(S);
        const beatNow = showLine && !wasBeaten && beatsLine(S, tNow);
        if (beatNow) markBeaten(S);
        { const L = ladderOf(S, rec.stats); if (showLine) withLine(S, L, have, wasBeaten || beatNow); bits.push(TIDY.ladder === 'next' ? CARD.ladder(...nextRungs(L), fmtRun) : CARD.ladder(L.rungs, L.you, fmtRun)); }
        // how close you came (CLOSE), once the course's Diamond is yours
        { const w = closeWords(S, tNow, have); if (w) bits.push(el('p', { class: 'sl-close', text: w })); }
        // where the time went (SPLITS): each stretch against your best run as it was before this one
        if (SPLITS.on && S.mode === 'course' && this.tape && this.tape.x.length) {
          const mine = runStretches(S, this.tape), best = keepStretches(S, mine);
          const vs = SPLITS.vs === 'line' && showLine ? lineOf(S) : bestTape && Array.isArray(bestTape.x) ? bestTape : null;
          // (a kept run carries its own stretches, penalties in; an older one is read from its tape)
          const theirs = vs ? (Array.isArray(vs.st) && vs.st.length === mine.length ? vs.st : vs.line ? stretchTimes(S, vs) : null) : null;
          const sp = theirs ? splitsOf(S, mine, theirs, SPLITS.sum ? best : null) : null;
          if (sp) {
            const startAt = i => { for (const sc of document.querySelectorAll('.scrim')) sc.remove(); this.practiceAt = Math.max(1, stretchGate(S, i) - 1); this.newRun(); };
            bits.push(CARD.splits(sp, vs.line ? LINE.name.toLowerCase() : 'your best', fmtRun, SPLITS.tap ? startAt : null));
          }
        }
        const at = atOf(rec.medal > 0 ? have : 0);
        // TIDY.marks 'fresh': a goal shows here only the run you win it
        const marks = TIDY.marks === 'fresh' ? goals.map((q, i) => (fresh[i] ? i : -1)).filter(i => i >= 0) : goals.map((q, i) => i);
        if (S.mode === 'course' && marks.length) { const c = CARD.chips(marks.map(i => (/^Gold /.test(goals[i].text) ? { ...goals[i], text: 'Gold' } : goals[i])), false, marks.map(i => fresh[i]), at); c.classList.add('sl-marks'); bits.push(c); }
        // TIDY.practice 'button': after a miss or a fall only (a clean run has nothing to fix)
        // the challenge's count ("Next: ride every bank. You rode 16 of 22.") sits up here, above
        // Practice, not at the foot of the card, where a short screen cut it off (2026-12-18)
        // (past Diamond the ladder's fastest line is what's next, so "you've won everything" is not said)
        const nextLine = showLine && !(wasBeaten || beatNow) && /won everything|Everything here/.test(nextGoal(S, rec.stats, true)) ? '' : nextGoal(S, rec.stats, true), countUp = BANK_COUNT.card && nextLine && !rec.challenge && /\d/.test(nextLine) && /^Next: /.test(nextLine);
        if (countUp) bits.push(el('p', { class: 'sl-next', text: nextLine }));
        const prac = TIDY.practice !== 'button' || S.missed || S.falls || (challengeSlips(S).length && !rec.stats.challenge) ? this.practiceLine(S, this.falls) : null;
        if (prac) bits.push(prac);
        const node = el('div', { class: 'sl-finish' }, ...bits);
        const card = {
          title: beatNow ? `You beat the ${LINE.name.toLowerCase()}!` : (rec.best && !(TIDY.title === 'honest' && before == null)) ? 'New best!' : clean ? 'Every gate, no falls!' : before == null && tell('firstTitle') ? tell('firstTitle') : `${nameOf(S.mode, S.course, S.remix)} finished`,
          node, nodeFirst: true,
          // (TIDY.fin 'short': the ticked Challenge mark says it already)
          text: [rec.challenge && TIDY.fin !== 'short' ? 'Challenge done!' : '', opened ? `The ${opened} ${opened.includes(',') ? 'are' : 'is'} open!` : '', remixNew, stillShut, countUp ? '' : nextLine].filter(Boolean).join(' '),
          center: true,
          rows: [
            ...(S.bonus ? [['Landing bonus', `−${S.bonus} s`]] : []),
          ],
          // (FINISH: Close is a ✕ in the corner, Retry and Next side by side, kept in sight)
          shut: true, stick: true,
          ...(TIDY.tip !== 'cut' && this.homeTip() ? { fine: HOME_TIP } : {}),
          actions: [
            { label: 'Retry', primary: !more && !toOpen && gap == null, onTap: () => this.newRun() },
            ...(remixNew ? [{ label: 'Remix', onTap: () => this.setRun('course', S.course, true) }] : []),
            ...(more ? [{ label: 'Next', primary: true, onTap: () => this.setRun('course', after) }] : []),
            ...(gap != null ? [{ label: courseName(gap), primary: true, onTap: () => this.setRun('course', gap) }] : []),
            ...(toOpen ? [{ label: 'Open hill', primary: true, onTap: () => this.setRun('open') }] : []),
          ],
        };
        // FLOW.finish 'hud': no card. Over the slope: one line of news, the time, how it stands to
        // your best, what's next, and pills; a touch on the snow does what FLOW.after says
        const ptsOn = pointsOn(S), PT = ptsOn ? pointsEnd(S, tNow, parOf(S)) : null;
        const ptsKept = ptsOn ? keepPoints(keyOf(S.mode, S.course, S.remix), PT.final) : {};
        if (FLOW.finish === 'hud') {
          const d = before == null ? null : Math.round((tNow - before) * 100) / 100;
          const won = rec.medal > 0 ? (MEDALS[have] === 'Diamond' ? 'Diamond' : MEDALS[have].toLowerCase()) : '';
          const head = beatNow ? `You beat the ${LINE.name.toLowerCase()}!` : won ? `You won ${won}!` : opened ? `The ${opened} ${opened.includes(',') ? 'are' : 'is'} open!` : remixNew ? 'Its remix is open!' : rec.challenge ? 'Challenge done!' : rec.best && before != null ? 'New best!' : before == null ? 'First run done!' : clean ? 'Every gate, no falls!' : '';
          const news = opened && !/open!$/.test(head) ? `The ${opened} ${opened.includes(',') ? 'are' : 'is'} open!` : '';
          const again = { label: '↺ Again', onTap: () => this.newRun() };
          const fwd = more ? { label: `Next: ${courseName(after)} ›`, onTap: () => this.setRun('course', after) } : gap != null ? { label: `${courseName(gap)} ›`, onTap: () => this.setRun('course', gap) } : toOpen ? { label: 'Open hill ›', onTap: () => this.setRun('open') } : null;
          const wonNew = rec.medal > 0 || beatNow || before == null || !!opened;
          // (which pill is red: the next course once you've won something new, else Again; with
          // FLOW.after 'none' a touch on the snow does nothing, the red pill still says what's likely next)
          const ahead = fwd && (FLOW.after === 'next' || (FLOW.after !== 'same' && (wonNew || gap != null || toOpen)));
          const main = ahead ? fwd : again;
          main.primary = true;
          const list = [again, ...(fwd ? [fwd] : []), ...(remixNew ? [{ label: 'Remix', quiet: true, onTap: () => this.setRun('course', S.course, true) }] : []),
            ...((S.missed || S.falls) && S.mode === 'course' ? [{ label: 'Practice', quiet: true, onTap: () => { const b = this.practiceLine(S, this.falls); if (b && b.click) b.click(); } }] : [])];
          this.finTap = FLOW.after === 'none' ? () => {} : () => { this.finTap = null; main.onTap(); };
          const vsText = d == null ? tell('firstHere') : d < 0 ? `${(-d).toFixed(2)} s faster than your best` : d > 0 ? `${d.toFixed(2)} s slower than your best` : 'Exactly your best';
          // FLOW.details 'lean' (Jack, 2026-12-19: "a lot of unnecessary stuff on there and stuff that
          // just repeats what's already on the course, like retry, next"): only what the slope
          // doesn't show. No title news, big time, goal marks, Practice, Retry or Next (the board
          // and the pills have them): the course's name, the medal ladder with your run's slips,
          // where the time went (tap a stretch to practice it), how close you came, what's next.
          let lean = null;
          const leanCard = () => {
            if (!lean) {
              // ('ladder': the medal ladder and what's next only, no parts or how close)
              const keep = bits.slice(1).filter(n => n !== prac && !n.classList.contains('sl-marks') && !n.classList.contains('sl-next') && !(FLOW.details === 'ladder' && (n.classList.contains('sl-splits') || n.classList.contains('sl-close'))));
              const what = [stillShut, nextLine].filter(Boolean).join(' ');
              const ptsLines = [];
              if (ptsOn) {
                // (a plain breakdown for now: the score screen's look belongs to the UI work)
                const R = pointsRows(S);
                ptsLines.push(el('div', { class: 'sl-ptrows' }, ...R.rows.map(r => el('div', { class: 'sl-ptrow' },
                  el('span', { text: r.label + (r.sub ? ` · ${r.sub}` : '') }), el('span', { text: r.each ? `${fmtNum(r.count)} × ${r.each}` : fmtNum(r.value) }))),
                  el('div', { class: 'sl-ptrow total' }, el('span', { text: 'Points' }), el('span', { text: fmtNum(R.total) })),
                  el('div', { class: 'sl-ptrow best' }, el('span', { text: 'Your best' }), el('span', { text: fmtNum(Math.max(PT.final, ptsKept.was || 0)) }))));
              }
              if ((POINTS.season || FLOW.season !== 'off') && S.mode === 'course') ptsLines.push(el('p', { class: 'sl-next', text: this.seasonPts().text + ' so far.' }));
              lean = {
                title: nameOf(S.mode, S.course, S.remix),
                node: el('div', { class: 'sl-finish sl-lean' }, ...keep, ...ptsLines, ...(what ? [el('p', { class: 'sl-next', text: what })] : [])), nodeFirst: true,
                center: true, rows: card.rows, shut: true, actions: [],
              };
            }
            return lean;
          };
          // FLOW.details 'score': the plain score screen, time and points (Jack, 2026-12-19, 2b 3c)
          const scoreOf = () => {
            const R = ptsOn ? pointsRows(S) : null, miss = S.missed || 0;
            const tSub = [miss ? `${miss} missed gate${miss > 1 ? 's' : ''}, +${miss * PENALTY} s` : '', S.bonus ? `landing bonus −${S.bonus} s` : ''].filter(Boolean).join(' · ')
              || (d == null ? '' : d < 0 ? `${(-d).toFixed(2)} s under your best` : d > 0 ? `${d.toFixed(2)} s off your best` : 'your best, exactly');
            const pBest = ptsOn ? Math.max(PT.final, ptsKept.was || 0) : 0;
            return {
              title: nameOf(S.mode, S.course, S.remix),
              sub: head ? head.replace(/!$/, '') : '',
              rows: R ? R.rows : [],
              totals: [
                // (the medal this run's time earns, new or not: Jack, 2026-12-19, "I'm not seeing a medal")
                { label: 'Time', sub: tSub, text: fmtRun(tNow), medal: beatNow ? 5 : medal(S, tNow) },
                ...(ptsOn ? [{ label: 'Points', cls: 'pts', sub: ptsKept.best && ptsKept.was != null ? 'new best' : ptsKept.was == null ? '' : `your best ${fmtNum(pBest)}`, text: fmtNum(R ? R.total : PT.final) }] : []),
                // (FLOW.season: the season's total, and what this run added to it)
                ...(ptsOn && FLOW.season !== 'off' && S.mode !== 'daily' ? [{ label: 'Season', cls: 'sea', sub: ptsKept.best ? `+${fmtNum(PT.final - (ptsKept.was || 0))} this run` : '', text: fmtNum(this.seasonSum()) }] : []),
              ],
              next: [stillShut, nextLine].filter(Boolean).join(' '),
            };
          };
          const showCard = () => {
            if (FLOW.details === 'score') { this.openScore(scoreOf()); return; }
            if (FLOW.details === 'lean' || FLOW.details === 'ladder') { this.shell.dialog(leanCard()); return; } this.shell.dialog(card); if (TIDY.fin === 'short') fitTitle(node); };
          // FLOW.board 'off' (Jack, 2026-12-19: "get rid of the scoreboard and just show the score
          // screen after finish"): the pills, and the score screen on its own, staying up
          if (FLOW.look === 'race' && FLOW.board === 'off' && FLOW.details === 'score' && !S.practice) {
            this.finDetails = null;
            this.hud.finish({ race: true, how: '', list });
            this.openScore({ ...scoreOf(), stay: true });
            return;
          }
          if (FLOW.look === 'race' && RACE.fin) {
            // (two lines at most: the news, or how it stands to your best, over the time. Jack, 2026-12-19:
            // "too much crap on the scoreboard". The rest is a tap on the board away.)
            const full = FLOW.chrome === 'full';
            const over = head ? { kind: 'label', text: head.replace(/!$/, '').toUpperCase() }
              : d != null ? { kind: 'label', text: (d < 0 ? `${(-d).toFixed(2)} S UNDER YOUR BEST` : d > 0 ? `${d.toFixed(2)} S OFF YOUR BEST` : 'YOUR BEST, EXACTLY'), color: d < 0 ? '#86e2ad' : '#b9cde3' } : null;
            const pl = !ptsOn ? [] : POINTS.course === 'replace'
              ? [{ kind: 'time', text: fmtNum(PT.final) }, { kind: 'label', text: `${fmtRun(tNow)}${ptsKept.best && ptsKept.was != null ? ' · NEW BEST POINTS' : ''}`, color: '#b9cde3' }]
              : [{ kind: 'label', text: `${fmtNum(PT.final)} POINTS${ptsKept.best && ptsKept.was != null ? ' · BEST' : ''}`, color: ptsKept.best && ptsKept.was != null ? '#86e2ad' : '#b9cde3' }];
            RACE.fin = { down: RACE_DOWN, timer: full, medal: rec.medal > 0 ? have : beatNow ? 5 : 0, at: rec.medal > 0 || beatNow ? performance.now() : 0, lines: full ? [
              ...(over ? [over] : []),
              ...(ptsOn && POINTS.course === 'replace' ? pl : [{ kind: 'time', text: fmtRun(tNow) }, ...pl]),
            ] : [
              { text: (head || nameOf(S.mode, S.course, S.remix)).toUpperCase(), size: 3.2, color: '#ffd54a' },
              { text: fmtRun(tNow), size: 8.4, color: '#ffffff' },
              { text: vsText, size: 2.9, color: d != null && d < 0 ? '#7fe0a5' : '#cfe0f2', weight: 600 },
              ...((news || stillShut || nextLine) ? [{ text: news || stillShut || nextLine, size: 2.6, color: '#cfe0f2', weight: 500 }] : []),
              ...(FLOW.details === 'tap' ? [{ text: 'Tap the board for details', size: 1.9, color: '#8fa6bf', weight: 500 }] : []),
            ] };
            this.finDetails = ['tap', 'lean', 'ladder', 'score'].includes(FLOW.details) ? showCard : null;
            this.medalPop();
            this.hud.finish({ race: true, how: '',
              list });
            return;
          }
          this.hud.finish({
            time: fmtRun(tNow), medal: rec.medal > 0 ? have : 0, head,
            vs: vsText,
            vsCls: d == null ? '' : d < 0 ? 'up' : d > 0 ? 'down' : '',
            next: news || stillShut || nextLine,
            how: '',
            list,
            onTime: ['tap', 'lean', 'ladder', 'score'].includes(FLOW.details) ? showCard : null,
          });
          return;
        }
        this.shell.dialog(card);
        if (TIDY.fin === 'short') fitTitle(node);
        return;
      } else {
        // the Open hill's end, calm like a course's: the score big, how it stands
        // to your best, the goals as quiet marks, Retry
        const score = openScore(S), was = rec.was;
        const big = el('div', { class: 'sl-big' }, el('div', { class: 'sl-time', text: `${fmtNum(score)} gates` }),
          el('div', { class: 'sl-vs' + (rec.best ? ' up' : ''), text: was == null ? tell('openFirst') : rec.best ? `${fmtNum(score - was)} more than your best` : `Your best: ${fmtNum(was)} gates` }));
        const bits = [big];
        if (rec.goals && rec.goals.length) { const c = CARD.chips(rec.goals.map(g => ({ text: g.text, done: g.done }))); c.classList.add('sl-marks'); bits.push(c); }
        if (FLOW.finish === 'hud') {
          const again = { label: '↺ Again', primary: true, onTap: () => this.newRun() };
          this.finTap = FLOW.after === 'none' ? () => {} : () => { this.finTap = null; this.newRun(); };
          if (pointsOn(S)) {
            // POINTS: the Open hill's score is its points; gates and the longest streak under them
            const P = pointsEnd(S, 0, 0), k = keepPoints('slalom-open', P.final);
            this.hud.finish({
              time: `${fmtNum(P.final)} points`, head: k.best && k.was != null ? 'New best!' : '',
              vs: k.was == null ? 'Your first score here' : k.best ? `${fmtNum(P.final - k.was)} more than your best` : `Your best: ${fmtNum(k.was)} points`, vsCls: k.best ? 'up' : '',
              next: `${fmtNum(score)} gates · ${fmtNum(P.best)} clean in a row${P.style ? ` · style ${fmtNum(P.style)}` : ''}`,
              how: '', list: [again],
              // FLOW.details 'score': the same plain rows, the points the whole score here
              onTime: FLOW.details === 'score' ? () => this.openScore({
                title: nameOf(S.mode, S.course), sub: k.best && k.was != null ? 'New best' : '',
                rows: (pointsRows(S) || { rows: [] }).rows,
                totals: [{ label: 'Points', cls: 'pts', sub: k.was == null ? '' : k.best ? `${fmtNum(P.final - k.was)} more than your best` : `your best ${fmtNum(k.was)}`, text: fmtNum(P.final) },
                  ...(FLOW.season !== 'off' ? [{ label: 'Season', cls: 'sea', sub: k.best ? `+${fmtNum(P.final - (k.was || 0))} this run` : '', text: fmtNum(this.seasonSum()) }] : [])],
              }) : null,
            });
            return;
          }
          this.hud.finish({
            time: `${fmtNum(score)} gates`, head: rec.best && was != null ? 'New best!' : '',
            vs: was == null ? tell('openFirst') : rec.best ? `${fmtNum(score - was)} more than your best` : `Your best: ${fmtNum(was)} gates`, vsCls: rec.best ? 'up' : '',
            next: rec.level ? 'All three goals done! New goals are set.' : `Most in a row: ${fmtNum(S.bestStreak)}`,
            how: '', list: [again],
          });
          return;
        }
        this.shell.dialog({
          title: rec.best ? 'New best!' : tell('runOver'),
          node: el('div', { class: 'sl-finish' }, ...bits), nodeFirst: true,
          text: rec.level ? `All three goals done! New goals are on the start card.` : '',
          center: true,
          rows: [['Most in a row', fmtNum(S.bestStreak)]],
          shut: true, stick: true,
          actions: [{ label: 'Retry', primary: true, onTap: () => this.newRun() }],
        });
      }
    }, Math.max(900, stopCard(stop) * 1000));
  }
  // FLOW.look 'race': the scoreboard's medal pops in, drawn frame by frame for a moment
  medalPop() {
    if (typeof requestAnimationFrame !== 'function' || !RACE.fin || !RACE.fin.at) return;
    const S = this.S, end = RACE.fin.at + 900;
    const frame = () => { if (this.dead || this.S !== S) return; this.draw(0); if (performance.now() < end) requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
  }
  // Draws the hockey stop as it happens, then a moment of her standing, breathing hard.
  stopLoop(stop) {
    if (typeof requestAnimationFrame !== 'function') return;
    const frame = () => {
      if (this.dead || this.stopRun !== stop || this.S !== stop.S) return;
      this.draw(0);
      if (performance.now() / 1000 - stop.at < stop.T + 1.8) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  // Counts a finished or abandoned run, once. `medal` is set when this run earned a
  // better medal than the course had.
  record(S) {
    const key = keyOf(S.mode, S.course, S.remix);
    const s = S.mode === 'daily' ? dailyStats(S.day) : stats.get(key);
    if (S.recorded || S.practice || S.free) { S.recorded = true; return { best: false, medal: 0, stats: s }; }
    S.recorded = true;
    s.played++;
    s.gates = (s.gates || 0) + S.made;
    let best = false, earned = 0, challenge = false, goals = null, level = 0, was = null;
    if (timed(S) && S.ended) {
      s.won++;
      if (challengeDone(S) && !s.challenge) { s.challenge = true; challenge = true; }
      if (!S.missed && !S.falls) s.clean = (s.clean || 0) + 1;
      if (!S.missed) s.allGates = true;
      if (!S.falls) s.noFalls = true;
      const t = total(S);
      if (S.mode === 'daily' && s.bestTime == null && !s.counted) s.days = (s.days || 0) + 1;
      if (s.bestTime == null || t < s.bestTime) { s.bestTime = t; best = true; }
      const m = medal(S, t);
      if (m > (s.medal || 0)) {
        if (S.mode === 'daily' && !s.medal && !s.medaled) s.medals = (s.medals || 0) + 1;      // days with a medal
        s.medal = m; earned = m;
      }
      // The kept ghost is the best run there is a recording of (whichever ghost this run raced).
      if (this.tape && this.tape.x.length) {
        const kept = store.get(ghostKeyOf(S));
        if (!kept || !Array.isArray(kept.x) || (S.mode === 'daily' && !sameDaily(kept, S)) || t <= kept.time) {
          const run = { time: t, day: S.day || 0, ...(S.mode === 'daily' ? { v: DAILY.v } : {}), st: runStretches(S, this.tape), x: this.tape.x, y: this.tape.y };
          store.set(ghostKeyOf(S), run);   // (no room: store.set says false, and the run still counts)
          if (!this.ghost || (!this.ghost.pace && !this.ghost.line)) this.ghost = run;
        }
      }
    } else if (S.mode === 'open') {
      was = s.bestScore;
      s.bestStreak = Math.max(s.bestStreak || 0, S.bestStreak);
      if (openScore(S) > 0 && stats.better(openScore(S), s.bestScore, false)) { s.bestScore = openScore(S); best = S.ended; }
      // three goals at a time; done ones stay done; all three bring the next level
      const L = s.goalLevel || 0, done = new Set(s.goalDone || []);
      goals = openGoals(L).map(g => { if (openGoalMet(S, g.id, L)) done.add(g.id); return { ...g, done: done.has(g.id) }; });
      if (goals.every(g => g.done)) { s.goalLevel = L + 1; s.goalDone = []; level = L + 1; } else s.goalDone = [...done];
    }
    stats.put(key, s);
    return { best, medal: earned, stats: s, challenge, goals, level, was };
  }

  // ----- drawing -----

  fit() {
    const W = this.stage.clientWidth, H = this.stage.clientHeight;
    if (!W || !H) return;
    const dpr = sharpness();   // the screen's own, or 2× on a phone whose runs came late (slalomsharp.js)
    this.w = Math.min(W, 540);
    this.h = H;
    this.unit = this.w / WIDE;
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = H + 'px';
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.dpr = dpr;
  }

  // The run the pace ghost skis (PACE): a medal's pace until you've won it here, then your best;
  // or, with Your best picked, your best whenever there is one.
  pickGhost() {
    const S = this.S;
    this.ghost = null;
    if (!S || !timed(S) || S.practice) return;
    const kept = store.get(ghostKeyOf(S));
    if (kept && Array.isArray(kept.x) && Array.isArray(kept.y) && kept.x.length === kept.y.length && (S.mode !== 'daily' || sameDaily(kept, S))) this.ghost = kept;
    const won = statsOf(S.mode, S.course, S.remix).medal || 0;
    this.ghostVs = 'your best'; this.ghostMedal = false;
    // a new season (slalomseason.js): last season's you, until you beat that time this season
    const last = S.mode === 'course' ? lastGhost(localStorage, ghostKeyOf(S)) : null, mine = statsOf(S.mode, S.course, S.remix).bestTime;
    if (last && (mine == null || mine > last.time)) { this.ghost = last; this.ghostVs = last.vs; return; }
    if (this.ghostMode === 'best' && this.ghost) return;
    if (won < topMedal()) { this.ghost = paceGhost(S, won + 1); this.ghostMedal = true; this.ghostVs = MEDALS[won + 1] === 'Diamond' ? 'Diamond' : MEDALS[won + 1].toLowerCase(); return; }
    // past Diamond, Medal pace races the fastest line until you beat it (LINE.pace)
    if (LINE.on && LINE.pace && lineShows(S, won) && !lineBeaten(S)) { const g = lineOf(S); if (g) { this.ghost = g; this.ghostMedal = true; this.ghostVs = 'the ' + LINE.name.toLowerCase(); } }
  }

  // Where the kept run was at this moment of its own clock, with its tail and how strongly
  // to show it (by how near it is to the skier).
  ghostAt(time) {
    if (this.ghostMode === 'off') return null;
    const p = ghostPlace(this.ghost, time);
    if (!p) return null;
    p.show = ghostShown(p, this.S ? this.S.y : p.y);
    p.tail = [];
    for (let d = GHOST_TAIL; d > 0.001; d -= 0.05) { const q = ghostPlace(this.ghost, Math.max(0, time - d)); if (q) p.tail.push(q); }
    return p;
  }

  draw(alpha) {
    const S = this.S;
    if (this.dead || !S || !this.w) return;
    if (!!S.mirror !== !!this.mirrored) { this.mirrored = !!S.mirror; this.canvas.classList.toggle('sl-mirror', this.mirrored); setPanFlip(this.mirrored); }
    const moving = !this.loop.held && S.down === 0;
    let x = moving ? this.prev.x + (S.x - this.prev.x) * alpha : S.x;
    let y = moving ? this.prev.y + (S.y - this.prev.y) * alpha : S.y;
    // past the line, sliding to her hockey stop (drawn only: the run is over and scored)
    let stop = null;
    const sr = this.stopRun;
    if (S.ended && sr && sr.S === S) {
      const t = typeof performance !== 'undefined' ? Math.min(sr.T + 1.8, performance.now() / 1000 - sr.at) : sr.T + 1.8;
      const p = stopAt(sr, t);
      // the view follows her only part of the way, so the finish stays in sight as she stops
      stop = { ...p, t, T: sr.T, side: sr.side, v0: sr.v0, vx0: sr.vx0, dx: p.x * 0.65, dy: p.y * 0.65 };
      x += p.x * 0.35; y += p.y * 0.35;
    }
    // VIEW: near top speed the skier rides higher, eased so the slope never jumps
    const now = typeof performance !== 'undefined' ? performance.now() / 1000 : 0, dtv = Math.min(0.1, Math.max(0, now - (this.viewT || now)));
    this.viewT = now;
    const share = S.started && !S.ended && S.down === 0 ? speedShare(S) : 0;
    const want = VIEW.ahead && !this.calm ? clamp((share - VIEW.from) / Math.max(0.05, 1 - VIEW.from), 0, 1) : 0;
    this.lift += (want - this.lift) * (VIEW.ease > 0 ? Math.min(1, dtv / VIEW.ease) : 1);
    // with a grizzly after you, the view drops back so you can see her coming (WILD.view)
    const B = S.bear, chased = !!B && ['wake', 'run', 'gather', 'lunge', 'miss'].includes(B.phase) && S.y - B.y < 90;
    this.back = (this.back || 0) + ((chased ? 1 : 0) - (this.back || 0)) * Math.min(1, dtv / 0.6);
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const lift = (VIEW.ahead ? this.lift * VIEW.ahead : 0) - this.back * (WILD.view || 0);
    drawScene(this.g, { w: this.w, h: this.h, dpr: this.dpr, unit: this.unit }, S, {
      x, y, trail: this.trail, stop,
      at: lift,
      calm: this.calm,
      idle: this.counting && this.countAt != null && typeof performance !== 'undefined' ? performance.now() / 1000 - this.countAt : null,
      rush: VIEW.streaks && !this.calm && S.started && !S.ended ? VIEW.streaks * clamp((share - 0.88) / 0.12, 0, 1) : 0,
      tries: TRIES.count && timed(S) ? (this.tries.get(runKey(S)) || []).slice(0, TRIES.count) : null,
      triesAlpha: TRIES.alpha,
      ghost: S.started && !S.ended ? this.ghostAt(S.time) : null,
      // (FLOW.medals 'off': no gap to a medal's pace; Jack, 2026-12-19: "get rid of the messaging
      // about medals during play". Against your best or last season's you it still shows)
      gap: this.gap && !(FLOW.medals === 'off' && this.gap.medal) && !S.ended && S.time - this.gap.at < GAPS.hold ? { v: this.gap.v, vs: this.gap.vs, fade: clamp((GAPS.hold - (S.time - this.gap.at)) / 0.3, 0, 1) } : null,
      glass: FLOW.chrome === 'full', bare: FLOW.chrome === 'full' && FLOW.ui === 'bare', night: typeof document !== 'undefined' && document.documentElement.classList.contains('sl-night'),
      pins: FLOW.pin === 'snow' && FLOW.chrome === 'full',
      title: this.titleOf(S),
      house: FLOW.house !== 'off',
      strip: FLOW.chrome === 'full' ? null : stripOf(   // (no strip with the whole screen the slope: Jack, 2026-12-19)
        S, this.ghost && this.ghost.pace && S.started && !S.ended ? (ghostPlace(this.ghost, S.time) || {}).y : null),
      line: !S.ended && passed(S) < this.lineTo ? (this.hintPath ? [{ x: S.x, y: S.y, t: S.time }, ...this.hintPath.filter(p => p.y > S.y + 0.5)] : line(S, Math.max(1, this.lineTo - passed(S)))) : null,
    });
    // where a point on the hill is now (as drawScene puts it): the cue's ring, and the pins
    const top = y - (this.h * (SKIER_AT - lift)) / this.unit;
    this.viewBottom = top + this.h / this.unit;   // (cueCheck looks ahead only as far as you can see)
    this.drawMark(S, top);
    if (this.hud) {
      const cr = this.canvas.getBoundingClientRect(), hr = this.hud.root.getBoundingClientRect(), mir = !!S.mirror, u = this.unit, w = this.w, h = this.h;
      this.hud.place((px, py) => {
        const sy = (py - top) * u;
        // (below the screen: held at its foot until the thing comes up into sight)
        return { x: cr.left - hr.left + (mir ? w - px * u : px * u), y: cr.top - hr.top + Math.min(sy, h - 70), w: hr.width, below: sy > h - 70 };
      });
    }
    // the time left before the next frame goes to work done a little at a time (slalomwork.js)
    if (!this.loop.held) { const dt = performance.now() - t0; afterFrame(dt); sharpFrame(t0, dt); } else sharpPause();
  }

  // FLOW.title: where the name lies (half way from the start house to the first gate, across the
  // middle of the hill) and how much of it shows (in over a second as the app opens, out once
  // it's well behind her)
  titleOf(S) {
    const T = this.title;
    if (!T || !S) return null;
    const now = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;
    // (its font loads first: the fade starts once it can be drawn, or after a second regardless)
    if (T.font !== FLOW.titleFont) { T.font = FLOW.titleFont; T.ready = false; T.asked = now; loadFont(FLOW.titleFont).then(() => { T.ready = true; }); }
    if (!T.ready && now - T.asked < 1) return null;
    if (T.at == null) T.at = now;
    const g0 = S.gates && S.gates[0] ? S.gates[0].y : 70, y = Math.max(18, g0 * 0.46);
    const k = Math.min(1, (now - T.at) / 1.4), gone = S.y > y + 60;
    if (gone || S.ended) { this.title = null; return null; }
    return { word: 'Slalom', x: 50, y, alpha: k * k * (3 - 2 * k), font: FLOW.titleFont, look: FLOW.titleLook,
      night: typeof document !== 'undefined' && document.documentElement.classList.contains('sl-night') };
  }

  // FLOW.point: a ring round the thing a cue is about, breathing, and (spot, while the run goes
  // slow the first time) the rest of the slope dimmed, so the eye goes there
  drawMark(S, top) {
    const m = this.mark;
    if (!m || S.ended) return;
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
    if (now > m.until + 0.4) { this.mark = null; return; }
    const k = Math.min(1, (now - m.from) / 0.25) * Math.min(1, (m.until + 0.4 - now) / 0.4);
    const g = this.g, u = this.unit, cx = S.mirror ? this.w - m.x * u : m.x * u, cy = (m.y - top) * u;
    const r = Math.max(30, 7.5 * u) * (1 + 0.06 * Math.sin((now - m.from) * 5));
    g.save();
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (m.spot) {
      const sh = g.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 2.4);
      sh.addColorStop(0, 'rgba(11,21,36,0)');
      sh.addColorStop(1, `rgba(11,21,36,${(0.42 * k).toFixed(3)})`);
      g.fillStyle = sh;
      g.fillRect(0, 0, this.w, this.h);
    }
    g.lineWidth = 2.5;
    g.strokeStyle = `rgba(255,255,255,${(0.95 * k).toFixed(3)})`;
    g.shadowColor = 'rgba(11,21,36,.45)'; g.shadowBlur = 6;
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    g.restore();
  }

  // ----- hint, menu, keys -----

  // Draws the line through the next four gates, and says what matters most about the
  // way to the next one.
  showHint(quiet = false) {
    const S = this.S;
    if (this.dead || !S || S.ended) return;
    // nothing to point at under the map, a card or a menu
    const hold = HINTS.button === 'hold';
    const pausedHere = hold && S.started && this.loop.held && this.banner.shown && !this.mapEl;
    if (!quiet && !pausedHere && (this.mapEl || this.banner.shown || (typeof document !== 'undefined' && document.querySelector('.scrim')))) return;
    // 'always' looks further ahead, so it's worked out less often
    const reach = hintLine() === 'always' ? HINT.reach + 2 : HINT.reach;
    this.lineTo = passed(S) + reach;
    this.hintPath = skied(S, reach);
    if (quiet) { if (this.loop.held) this.draw(0); return; }   // the line only (a start, a slip, always on)
    if (S.started) S.helped = true;    // (HINTS.diamond: asked for help on this run)
    sound.play('select');
    let say = aheadWords(S);
    if (S.mirror) say = say.replace(/\b(left|right)\b/g, w => (w === 'left' ? 'right' : 'left'));   // the hill as you see it
    // HINTS.button 'hold': the run holds, and the words sit on the card until you tap the snow
    if (hold && S.started) {
      this.hintSay = say;
      if (!this.loop.held) this.loop.hold(); else this.showBanner();
      this.draw(0);
      return;
    }
    this.shell.toast(say);
    if (this.loop.held) this.draw(0);
  }

  setRun(mode, course = this.course, remix = false) {
    this.practiceAt = 0;
    this.remix = !!remix;
    store.set('opt:slalom:remix', this.remix);
    this.mode = mode;
    this.course = course;
    store.set('opt:slalom:mode', mode);
    store.set('opt:slalom:course', course);
    this.newRun();
  }

  // The course list: the course of the day, the four runs, the open hill. A run opens its
  // own list of six courses.
  runItems() {
    const on = (mode, course) => this.mode === mode && (mode !== 'course' || this.course === course);
    const d = dailyStats(), o = stats.get('slalom-open');
    const runHint = r => {
      if (!runOpen(r)) return lockWhy(r);
      const ns = coursesOf(r), all = ns.map(n => stats.get(courseKey(n)));
      const done = all.filter(s => s.won > 0).length, goals = all.reduce((n, s) => n + goalsMet(s).filter(Boolean).length, 0), of = all.reduce((n, s) => n + goalsMet(s).length, 0);
      return done ? `${done} of ${ns.length} finished · ${goals} of ${of} goals` : ns.length > 1 ? `${ns.length} courses` : courseName(ns[0]);
    };
    return [
      { label: 'Today’s course', hint: d.bestTime == null ? `${weekdayName(dayOf())}: like ${RUNS[likeOf(dayOf())]}` : fmtRun(d.bestTime) + (d.medal ? ' · ' + MEDALS[d.medal] : ''), checked: on('daily'), onTap: () => this.setRun('daily') },
      ...allRuns().map((name, r) => ({ label: r < RUNS.length ? name + ' run' : name, hint: runHint(r), checked: this.mode === 'course' && runOf(this.course) === r, onTap: () => this.pickCourse(r) })).filter((it, r) => coursesOf(r).length),
      { label: 'Open hill', hint: o.bestScore == null ? 'Never ends' : `${fmtNum(o.bestScore)} gates`, checked: on('open'), onTap: () => this.setRun('open') },
    ];
  }

  courseItems(r) {
    const hintFor = n => {
      const s = stats.get(courseKey(n));
      const met = goalsMet(s).filter(Boolean).length;
      if (s.bestTime != null) return fmtRun(s.bestTime) + (s.medal ? ' · ' + MEDALS[s.medal] : '') + ` · ${met} of ${goalsMet(s).length} goals`;
      return '';
    };
    return coursesOf(r).map(n => ({ label: courseName(n), hint: hintFor(n), checked: this.mode === 'course' && this.course === n, onTap: () => this.setRun('course', n) }));
  }

  pickRun() {
    const back = this.shell.back ? this.shell.back() : null;     // opened from the menu: ‹ Menu goes back to it
    this.loop.hold();
    this.showMap(back); return;
    this.shell.sheet({ title: 'Courses', items: this.runItems() });
  }

  // Courses: every course as a list (Jack, 2026-12-19: the trail map went), a layer over the
  // slope, closed by ✕, Escape, or picking a course. Hint has nothing to show under it.
  // The course's name in the top bar opens it too.
  onTitle() { if (!this.mapEl && !this.dead) this.pickRun(); }

  showMap(back = null) {
    this.closeScore();
    this.closeMap();
    const map = trailMap(mapSigns({ mode: this.mode, course: this.course }), {
      look: { text: MAP.text },
      season: [pastSeasons(localStorage).length ? seasonName(seasonNow(localStorage)) : '', (POINTS.season || FLOW.season !== 'off') ? this.seasonPts().text : ''].filter(Boolean).join(' · ') || null,   // whose medals these are
      runs: allRuns().map((name, r) => (r < RUNS.length ? name + ' run' : name)),
      onPick: s => this.mapPick(s),
      onClose: () => this.closeMap(),
      onBack: back ? () => { this.closeMap(); back(); } : null,
    });
    // the slope steers from any touch: the map keeps its own
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'touchstart']) map.addEventListener(t, e => e.stopPropagation(), { passive: true });
    this.mapKey = e => { if (e.key === 'Escape') this.closeMap(); };
    window.addEventListener('keydown', this.mapKey);
    this.wrap.append(map);
    this.mapEl = map;
    if (typeof document !== 'undefined') document.body.classList.add('sl-mapped');
    this.banner.hide();
    this.shell.tool('hint', { disabled: true });
  }

  // FLOW.details 'score' (Jack, 2026-12-19: "instead of stats, we could just have a simple score
  // screen"; 2b on a tap of the scoreboard, 3c time and points both). Plain rows over the slope,
  // softened behind: what earned points (count × each, faint), then the time and the points.
  // The slope's own pills (Again, Next) stay on top, so nothing here repeats them; a touch
  // anywhere else closes it.
  openScore(o) {
    this.closeScore();
    const icon = id => {
      const d = SCORE_ICONS[id];
      if (!d) return el('span', { class: 'sl-sc-ic' });
      const n = el('span', { class: 'sl-sc-ic' });
      n.innerHTML = `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
      return n;
    };
    const rows = (o.rows || []).map((r, i) => el('div', { class: 'sl-sc-row', style: `--i:${i}` }, icon(r.id),
      el('span', { class: 'sl-sc-lab' }, r.label, ...(r.sub ? [el('small', { text: r.sub })] : [])),
      el('span', { class: 'sl-sc-val', text: r.each ? `${fmtNum(r.count)} × ${fmtNum(r.each)}` : fmtNum(r.value) })));
    const n0 = rows.length;
    const tots = (o.totals || []).map((t, i) => el('div', { class: 'sl-sc-tot' + (t.cls ? ' ' + t.cls : ''), style: `--i:${n0 + i}` },
      el('span', { class: 'sl-sc-lab' }, t.label, ...(t.sub ? [el('small', { text: t.sub })] : [])),
      el('span', { class: 'sl-sc-num' }, t.text, ...(t.medal ? [medalArt(t.medal)] : []))));
    const box = el('div', { class: 'sl-score', role: 'dialog', 'aria-label': o.title },
      el('div', { class: 'sl-sc-in' },
        el('h2', { class: 'sl-sc-title', text: o.title }),
        ...(o.sub ? [el('p', { class: 'sl-sc-sub', text: o.sub })] : []),
        ...(rows.length ? [el('div', { class: 'sl-sc-rows' }, ...rows)] : []),
        el('div', { class: 'sl-sc-tots' }, ...tots),
        ...(o.next ? [el('p', { class: 'sl-sc-next', style: `--i:${n0 + tots.length}`, text: o.next })] : [])));
    // (o.stay: shown on its own as the run ends, with no board to bring it back, so a touch leaves it)
    box.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); if (!o.stay) this.closeScore(); });
    if (o.stay) box.classList.add('stay');
    this.wrap.append(box);
    this.scoreEl = box;
    // (the board itself steps away under it: a dark shape through the blur only muddies the rows)
    if (RACE.fin) { RACE.fin.hide = true; this.draw(0); }
    document.documentElement.classList.add('sl-scoring');
    requestAnimationFrame(() => box.classList.add('on'));
  }
  closeScore() {
    const b = this.scoreEl;
    if (!b) return;
    this.scoreEl = null;
    if (RACE.fin && RACE.fin.hide) { RACE.fin.hide = false; if (this.S) this.draw(0); }
    document.documentElement.classList.remove('sl-scoring');
    b.classList.remove('on');
    setTimeout(() => b.remove(), 220);
  }
  closeMap() {
    this.closeMapCard();
    if (!this.mapEl) return;
    this.mapEl.remove();
    this.mapEl = null;
    if (typeof document !== 'undefined') document.body.classList.remove('sl-mapped');
    window.removeEventListener('keydown', this.mapKey);
    if (!this.dead) { this.refresh(); this.showBanner(); }
  }

  mapPick(s) {
    const mode = s.run === 'daily' ? 'daily' : s.run === 'open' ? 'open' : 'course', n = mode === 'course' ? s.id : this.course;
    if (!s.open) { this.shell.toast(`${lockWhy(s.run).replace(/ to open$/, '')} opens ${runWord(s.run)}.`); return; }
    // (REMIX: the course you're on opens as you left it, course or remix; any other as the course, or its remix if its remix sign was tapped)
    const rx = mode === 'course' && remixOpen(n) && (s.remix != null ? !!s.remix : this.mode === 'course' && this.course === n && this.remix);
    const go = remix => { this.closeMap(); this.setRun(mode, n, !!remix); };
    if (FLOW.chrome === 'full') { go(rx); return; }      // straight onto the slope: Remix, Scored or Free ride are in the menu
    if (TIDY.mapcard === 'start') { this.mapStart(mode, n, s.name, go, rx); return; }
    // the course's card: its picture, best and goals, and Go (which skips the start card: you've just seen it)
    const S = mode === 'course' ? newCourse(n) : mode === 'daily' ? newDaily(dayOf()) : null;
    const st = mode === 'open' ? stats.get('slalom-open') : statsOf(mode, n);
    const box = mode === 'open' ? this.mapOpenBox() : el('div', { class: 'sl-start sl-mapcard' });
    if (S) {
      const fresh = structuredClone(S), h = Math.round(clamp((typeof innerHeight === 'number' ? innerHeight : 800) * 0.25, 140, 200));
      box.append(CARD.vignette(() => structuredClone(fresh), { h, sig: mode === 'course' ? sigOf(n) : null, short: (st.won || 0) > 0 }));
    }
    if (S) box.append(CARD.chips(goalChips(S, st)));
    const best = mode === 'open' ? (st.bestScore == null ? '' : `${fmtNum(st.bestScore)} gates`) : st.bestTime == null ? '' : fmtRun(st.bestTime) + (st.medal ? ' · ' + MEDALS[st.medal] : '');
    this.shell.dialog({
      title: s.name,
      node: box, nodeFirst: true,
      // (the Open hill's words and best are in its box, and change with Scored | Free ride)
      text: mode === 'course' ? SIGS[sigOf(n)].how : mode === 'daily' ? `A new course every day, ${DLEN.on ? 'shortest and easiest on Monday, longest and hardest' : 'easiest on Monday and hardest'} on Sunday. ${weekdayName(dayOf())}’s plays like ${RUNS[likeOf(dayOf())]}.` : null,
      center: true,
      rows: mode === 'open' ? null : [['Best', best || 'Not yet skied']],
      actions: [
        { label: 'Close' },
        { label: 'Go', primary: true, onTap: () => { go(false); if (this.S && !this.S.started) this.go(); } },
      ],
    });
  }

  // TIDY.mapcard 'start' (Jack, 2026-12-18: the Courses card was "too busy, it should look like the
  // other start screens"): a course tapped in Courses gets the very start card the slope shows
  // (its words, its picture, your one next goal, GO), over the map, dark on a night course, with a ✕
  // to keep looking. A tap on the card or GO starts the run there, as on the slope.
  mapStart(mode, n, name, go, remix = false) {
    this.closeMapCard();
    const S = mode === 'course' ? newCourse(n, remix) : mode === 'daily' ? newDaily(dayOf()) : null;
    const card = el('div', { class: 'rt-banner sl-mapstart' + (darkOf(S) ? ' sl-dark' : ''), role: 'button' });
    // (REMIX: Course | Remix on this card swaps the card for the other, without starting anything)
    const text = S ? this.intro(S) : '', more = S ? this.introMore(S, rx => { if (!!rx !== !!remix) this.mapStart(mode, n, name, go, !!rx); }) : this.mapOpenBox();
    card.append(el('b', { text: mode === 'course' ? (remix ? remixName(n) : name) : nameOf(mode, n) }));
    if (text) card.append(el('span', { text }));
    if (more) card.append(el('div', { class: 'rt-more' }, more));
    card.append(el('i', { text: 'Tap to go' }));
    goButton(card);
    const x = el('button', { class: 'sl-mapstart-x', type: 'button', 'aria-label': 'Close', html: X_ICON });
    x.addEventListener('click', e => { e.stopPropagation(); this.closeMapCard(); });
    card.append(x);
    card.addEventListener('click', () => { this.closeMapCard(); go(remix); if (this.S && !this.S.started) this.go(); });
    const scrim = el('div', { class: 'sl-mapscrim' }, card);
    scrim.addEventListener('click', e => { if (e.target === scrim) this.closeMapCard(); });
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'touchstart']) scrim.addEventListener(t, e => e.stopPropagation(), { passive: true });
    this.mapCardKey = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); this.closeMapCard(); } };
    window.addEventListener('keydown', this.mapCardKey, true);
    (this.mapEl || this.wrap).append(scrim);
    this.mapCard = scrim;
  }
  closeMapCard() {
    if (!this.mapCard) return;
    this.mapCard.remove();
    this.mapCard = null;
    window.removeEventListener('keydown', this.mapCardKey, true);
  }

  pickCourse(r) {
    if (!runOpen(r)) {
      this.shell.toast(`${lockWhy(r).replace(/ to open$/, '')} opens ${runWord(r)}.`);
      return;
    }
    this.shell.sheet({ title: r < RUNS.length ? RUNS[r] + ' run' : allRuns()[r], items: this.courseItems(r) });
  }

  // Pace ghost from the menu: Off at once; a new pick of what to race shows from the next run (or
  // now, before GO). Kept as true / false / 'best' so older saves still read.
  setPace(k) {
    this.ghostMode = k;
    store.set('opt:slalom:ghost', k === 'off' ? false : k === 'best' ? 'best' : true);
    if (this.S && !this.S.started && k !== 'off') this.pickGhost();
    this.draw(0);
  }

  menu() {
    this.loop.hold();
    if (FLOW.chrome === 'full') return this.tiers();
    return [
      { label: 'Courses', hint: nameOf(this.mode, this.course, this.S && this.S.remix), onTap: () => this.pickRun() },
      ...(this.mode === 'course' && nextCourse(this.course) != null ? [{ label: 'Next course', hint: courseName(nextCourse(this.course)), onTap: () => this.setRun('course', nextCourse(this.course)) }] : []),
      { label: 'Start over', onTap: () => this.askNew() },
      ...(REMIX.on && this.mode === 'course' && remixOpen(this.course) ? [{ label: courseName(this.course), seg: [[false, 'Course'], [true, 'Remix']].map(([rx, name]) => ({ label: name, checked: () => !!(this.S && this.S.remix) === rx, onTap: () => this.setRemix(rx) })) }] : []),
      ...(this.mode === 'open' ? [{ label: 'Open hill', seg: [[false, 'Scored'], [true, 'Free ride']].map(([free, name]) => ({ label: name, checked: () => freeOn() === free, onTap: () => this.setFree(free) })) }] : []),
      { label: 'Pace ghost', seg: PACE_MODES.map(([k, name]) => ({ label: name, checked: () => this.ghostMode === k, onTap: () => this.setPace(k) })) },
      { label: 'Statistics', onTap: () => this.showStats() },
    ];
  }
  // FLOW.chrome 'full': the menu in tiers (Jack, 2026-12-19, and "let's get rid of How to play and
  // Strategy entirely"; "don't need a Hint in the menu either"). First, big: Resume (mid-run), Start over / Again, Courses, Next course.
  // Under More: the rest. Last: Settings.
  tiers() {
    const S = this.S, live = !!S && S.started && !S.ended, nx = this.mode === 'course' ? nextCourse(this.course) : null;
    const again = () => (timed(S) ? this.newRun() : this.askNew());
    return [
      ...(live ? [{ top: true, pic: 'play', primary: true, label: 'Resume', onTap: () => this.showBanner() }] : []),
      ...(S && (S.started || S.ended) ? [{ top: true, pic: 'restart', label: S.ended ? 'Again' : 'Start over', onTap: again }] : []),
      { top: true, pic: 'courses', label: 'Courses', hint: nameOf(this.mode, this.course, S && S.remix), onTap: () => this.pickRun() },
      ...(nx != null ? [{ top: true, pic: 'next', label: 'Next course', hint: courseName(nx), onTap: () => this.setRun('course', nx) }] : []),
      ...(REMIX.on && this.mode === 'course' && remixOpen(this.course) ? [{ more: true, label: courseName(this.course), seg: [[false, 'Course'], [true, 'Remix']].map(([rx, name]) => ({ label: name, checked: () => !!(this.S && this.S.remix) === rx, onTap: () => this.setRemix(rx) })) }] : []),
      ...(this.mode === 'open' ? [{ more: true, label: 'Open hill', seg: [[false, 'Scored'], [true, 'Free ride']].map(([free, name]) => ({ label: name, checked: () => freeOn() === free, onTap: () => this.setFree(free) })) }] : []),
      ...(S && S.mode === 'course' && S.ended && (S.missed || S.falls) ? [{ more: true, label: 'Practice a part', onTap: () => { const b = this.practiceLine(S, this.falls); if (b && b.click) b.click(); } }] : []),
      { more: true, label: 'Pace ghost', seg: PACE_MODES.map(([k, name]) => ({ label: name, checked: () => this.ghostMode === k, onTap: () => this.setPace(k) })) },
      { more: true, label: 'Statistics', onTap: () => this.showStats() },
      { end: true, label: 'Settings', onTap: () => this.shell.settings() },
    ];
  }

  // A new season (Jack, 2026-12-18): asked first, since this season goes on the shelf and every
  // course starts again. The game closes before the saves change, then the app starts afresh.
  askSeason() {
    const [title, text, go] = seasonQuestion(localStorage);
    this.shell.dialog({ title, text, actions: [{ label: 'Cancel' }, { label: go, primary: true, onTap: () =>
      this.newSeason(() => startSeason(localStorage), n => `Season ${n} starts now. Every course is fresh.`) }] });
  }

  // Going back to a season on the shelf (Jack's pick): asked the same way, one question.
  askSwitch(s) {
    const [title, text, go] = switchQuestion(localStorage, s);
    this.shell.dialog({ title, text, actions: [{ label: 'Cancel' }, { label: go, primary: true, onTap: () =>
      this.newSeason(() => switchSeason(localStorage, s.n), () => `Back in ${seasonName(s)}. Everything is as you left it.`) }] });
  }

  // The saves change with the game closed, then the app starts afresh and says what happened.
  newSeason(change, note) {
    this.destroy();                        // (keeps a run part way down, as leaving does)
    this.S = null;                         // nothing more to save on the way out
    const n = change();                    // null: no room on the phone to keep the season, and nothing changed
    try { sessionStorage.setItem('slalom:note', n == null ? 'There isn’t room on this phone to keep this season. Nothing changed.' : note(n)); } catch { /* the note after is a nicety */ }
    location.replace(location.pathname + location.search);
  }

  // A season on the shelf: its best times, and (switching) the way back to it.
  seasonOpen(s) {
    const back = canPlay(localStorage, s.n);
    this.shell.dialog({ title: seasonName(s), text: seasonDates(s), rows: seasonRows(s),
      actions: back ? [{ label: 'Close' }, { label: `Play ${seasonName(s)}`, primary: true, onTap: () => this.askSwitch(s) }] : [{ label: 'Close', primary: true }] });
  }

  showStats() {
    const open = stats.get('slalom-open'), daily = stats.get('slalom-daily');
    const node = shelf(localStorage, {
      onOpen: s => this.seasonOpen(s),
      onStart: () => this.askSeason(),
    });
    const courses = Array.from({ length: lastCourse() }, (_, i) => stats.get(courseKey(i + 1))).filter((s, i) => i < 24 || runOf(i + 1) >= RUNS.length);
    const count = m => courses.filter(s => (s.medal || 0) >= m).length;
    const remixes = courses.map((s, i) => i + 1).filter(n => remixOpen(n));
    const now = pastSeasons(localStorage).length ? ' this season' : '';
    this.shell.dialog({
      title: 'Statistics',
      node, nodeFirst: true,
      groups: [
        { name: 'Best times' + now, rows: courses.map((s, i) => [courseName(i + 1), fmtRun(s.bestTime) + (s.medal ? ' · ' + MEDALS[s.medal] : '')]) },
        { name: 'Courses' + now, rows: [
          ['Gold medals', `${count(3)} of ${courses.length}`],
          ['Goals met', `${courses.reduce((n, s) => n + goalsMet(s).filter(Boolean).length, 0)} of ${courses.reduce((n, s) => n + goalsMet(s).length, 0)}`],
          ['Any medal', `${count(1)} of ${courses.length}`],
          // (the skill ceiling: once any Diamond is won, how many fastest lines you've beaten)
          ...(QLINE.on && quickFound(courses.length) > 0 ? [['Quick lines found', `${quickFound(courses.length)} of ${quickTotal(courses.length)}`]] : []),
          ...(LINE.on && count(4) > 0 ? [[LINE.name + 's beaten', `${courses.filter((s, i) => lineBeaten({ mode: 'course', course: i + 1 })).length} of ${courses.length}`]] : []),
          ['Finishes', fmtNum(courses.reduce((n, s) => n + s.won, 0))],
          ['Every gate, no falls', fmtNum(courses.reduce((n, s) => n + (s.clean || 0), 0))],
        ] },
        // REMIX: every remix that's open, its best and medal
        ...(REMIX.on && remixes.length ? [{ name: 'Remixes' + now, rows: remixes.map(n => { const r = statsOf('course', n, true); return [remixName(n), fmtRun(r.bestTime) + (r.medal ? ' · ' + MEDALS[r.medal] : '')]; }) }] : []),
        { name: 'Today’s course', rows: [
          ['Days skied', fmtNum(daily.days || 0)],
          ['Days with a medal', fmtNum(daily.medals || 0)],
        ] },
        { name: 'Open hill', rows: [
          ['Times played', fmtNum(open.played)],
          ['Most gates', open.bestScore == null ? '–' : fmtNum(open.bestScore)],
          ['Most in a row', fmtNum(open.bestStreak || 0)],
        ] },
      ],
      actions: [{ label: 'Close', primary: true }],
    });
  }

  onKey(e) {
    const k = e.key.toLowerCase();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      if (this.loop.held) this.go();
      this.keys = e.key === 'ArrowLeft' ? -1 : 1;
    } else if (k === 'n') this.askNew();
    else if (k === 'h') this.showHint();
    else if (k === ' ' && this.loop.held) { e.preventDefault(); this.go(); }
    else if ((k === 'p' || k === ' ' || e.key === 'Escape') && !this.loop.held) { e.preventDefault(); this.loop.hold(); }
  }
}
