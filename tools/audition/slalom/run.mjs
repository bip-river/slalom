// Made-up Slalom runs for the auditions (element 23, 2026-12-13), skied on the game's own rules
// (js/games/slalom.js) by a thumb that follows the hint line a little late and wanders, and now
// and then looks away. Each run is a list of [seconds, name, options, progress] with the names the
// game reports to core/sound.js:
//   deal, gate { streak, last, side }, gatemiss, brush { side } (a flag touched, a stumble, a
//   wobble, the ridge edge), spill (a fall), skijump, zone (a landing in the zone), glow (slush
//   skied smooth), win / over (the finish), and flow { f } four times a second: how fast, 0 to 1
//   (the speed report Powder added, 2026-12-13; flowOf in js/games/slalom.js).
//   node tools/audition/slalom/run.mjs blue|wall|open   prints a summary
import { newRun, step, steer, follow, progress, timed, flowOf, WIDE } from '../../../js/games/slalom.js';

const DT = 1 / 120;

export function ski({ mode = 'course', course = 10, seed = null, tau = 0.22, amp = 1.2, slips = [], cap = 120 } = {}) {
  const S = newRun(mode, course, seed ?? 7919 * course + 101), out = [[0, 'deal', {}, 0]];
  let tx = S.x, lastFlow = -1, si = 0, slipUntil = -1, slipTo = 0;
  while (!S.ended && S.time < cap) {
    if (si < slips.length && S.time >= slips[si]) { si++; slipUntil = S.time + 0.7; slipTo = S.x < WIDE / 2 ? WIDE - 8 : 8; }
    const want = S.time < slipUntil ? slipTo : follow(S) + amp * Math.sin(S.time * 2 * Math.PI / 1.7);
    tx += (want - tx) * Math.min(1, DT / tau);
    steer(S, tx);
    for (const e of step(S, DT)) {
      const p = progress(S), side = x => (x < WIDE / 2 ? -1 : 1);
      if (e.up) tx = S.x;
      if (e.gate) out.push(e.made ? [S.time, 'gate', { streak: e.streak, last: e.last, side: side(e.gate.x) }, p] : [S.time, 'gatemiss', {}, p]);
      if (e.jump) out.push([S.time, 'skijump', {}, p]);
      if (e.land && e.zone) out.push([S.time, 'zone', {}, p]);
      if (e.pole) out.push([S.time, 'brush', { side: side(e.pole.hit.x), pole: true }, p]);
      if (e.stumble || e.wobble) out.push([S.time, 'brush', { side: side(S.x) }, p]);
      if (e.edge) out.push([S.time, 'brush', { side: e.side, edge: true }, p]);
      if (e.fall) out.push([S.time, 'spill', {}, p]);
      if (e.flow) out.push([S.time, 'glow', {}, p]);
      if (e.finish || e.out) S.ended = true;
    }
    if (S.time - lastFlow >= 0.25) { lastFlow = S.time; out.push([S.time, 'flow', { f: +flowOf(S.speed).toFixed(3) }, progress(S)]); }
  }
  out.push([S.time + 0.25, timed(S) ? 'win' : 'over', {}, progress(S)]);
  return { events: out, S };
}

export const SESSIONS = {
  // a Blue course, a late thumb, one look away (a gate missed)
  blue: () => ski({ course: 10, tau: 0.2, amp: 1.0, slips: [14] }),
  // the wall (Backcountry): steep, fast, a fall
  wall: () => ski({ course: 28, tau: 0.24, amp: 1.4, slips: [9] }),
  // the open hill, until the third chance goes
  open: () => ski({ mode: 'open', course: 0, seed: 23, tau: 0.25, amp: 1.6, slips: [10, 19, 28, 37, 46, 55], cap: 80 }),
};

if (process.argv[1] && process.argv[1].endsWith('run.mjs')) {
  const { events, S } = SESSIONS[process.argv[2] || 'blue']();
  const count = {}; let fs = 0, fn = 0;
  for (const e of events) { count[e[1]] = (count[e[1]] || 0) + 1; if (e[1] === 'flow') { fs += e[2].f; fn++; } }
  console.log(process.argv[2] || 'blue', S.time.toFixed(1) + ' s', 'made', S.made, 'missed', S.missed, 'falls', S.falls, 'flow avg', (fs / fn).toFixed(2), JSON.stringify(count));
}
