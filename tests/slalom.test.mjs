// Slalom's rules: the courses are fixed and can be run clean, gates and falls are judged
// as the game says, the open hill ends after three chances, and a saved run carries on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newCourse, newRun, newDaily, step, steer, follow, line, total, passed, chancesLeft, progress, valid, fmtRun, gatesIn, featuresOf,
  under, par, medal, medalTime, dayOf, FEATURES, COURSES, PENALTY, CHANCES, WIDE } from '../js/games/slalom.js';
import { COURSE as COURSE_SET, COURSE_V1 as COURSE_SET_V1, SCORE as SCORE_SET, SCORE_V1 as SCORE_SET_V1, EXTRA as EXTRA_SET, EXTRA_V1 as EXTRA_SET_V1 } from '../js/games/slalom.js';
// These tests were written for the course layouts before element 19 (order, length, shape,
// Today's course), so they run on those; the courses test checks Jack's picks themselves.
const COURSE_PICKED = { ...COURSE_SET };
Object.assign(COURSE_SET, COURSE_SET_V1);
// and scoring as before element 20 (the scoring test checks Jack's picks)
const SCORE_PICKED = { ...SCORE_SET };
Object.assign(SCORE_SET, SCORE_SET_V1);
// and without the side areas (their test checks Jack's picks)
const EXTRA_PICKED = { ...EXTRA_SET };
Object.assign(EXTRA_SET, EXTRA_SET_V1);
// and with the course setter as before (2026-12-13; tests/slalomsetter.test.mjs checks Jack's picks)
import { setSetter as setSetterForTests, SETTER_V1 as SETTER_FOR_TESTS } from '../js/games/slalom.js';
setSetterForTests(SETTER_FOR_TESTS);

const DT = 1 / 60;
// Skis a run the way the hint line goes. Stops after `limit` seconds.
function ski(S, limit = 600, aim = follow) {
  for (let i = 0; i < limit * 60 && !S.ended; i++) { steer(S, aim(S)); step(S, DT); }
  return S;
}

test('a course is the same every time', () => {
  for (let n = 1; n <= COURSES; n++) {
    const a = newCourse(n), b = newCourse(n);
    assert.deepEqual(a, b);
    assert.equal(a.gates.length, gatesIn(n));
    assert.ok(a.finish > a.gates[a.gates.length - 1].y);
  }
});

test('every gate and everything in the way is on the slope, and nothing stands in a gate', () => {
  for (let n = 1; n <= COURSES; n++) {
    const S = newCourse(n);
    for (const g of S.gates) assert.ok(g.x - g.w / 2 > 3 && g.x + g.w / 2 < WIDE - 3, `course ${n} gate ${g.n}`);
    for (const o of S.obs.filter(o => o.kind !== 'log')) {
      assert.ok(o.x >= 3 && o.x <= 97 && o.y >= 28);
      for (const g of S.gates) assert.ok(Math.hypot(o.x - g.x, o.y - g.y) > g.w / 2 + 4, `course ${n}: something stands in gate ${g.n}`);
    }
  }
});

test('every course can be run clean along the hint line, and harder courses ask for more', () => {
  const times = [];
  for (let n = 1; n <= COURSES; n++) {
    const S = ski(newCourse(n));
    assert.ok(S.ended, `course ${n} finishes`);
    assert.equal(S.missed, 0, `course ${n} missed`);
    assert.equal(S.falls, 0, `course ${n} falls`);
    assert.equal(S.made, gatesIn(n));
    assert.equal(total(S), Math.round((S.time - (S.bonus || 0)) * 100) / 100);
    assert.ok(S.time > 15 && S.time < 60, `course ${n} takes ${S.time}`);
    times.push(S.time);
  }
  const first = newCourse(1), last = newCourse(COURSES);
  assert.ok(last.gates[0].w < first.gates[0].w);
});

test('going straight down misses gates, and each miss adds the penalty', () => {
  const S = ski(newCourse(3), 600, () => WIDE / 2);
  assert.ok(S.ended);
  assert.ok(S.missed > 0);
  assert.equal(S.made + S.missed, gatesIn(3));
  assert.equal(total(S), Math.round((S.time + S.missed * PENALTY) * 100) / 100);
});

test('a gate is made between its flags and missed outside them', () => {
  const at = off => {
    const S = newCourse(1), g = S.gates[0];
    S.obs = [];
    let ev = [];
    while (!ev.length) { steer(S, g.x + off); ev = step(S, DT); }
    return ev[0];
  };
  const w = newCourse(1).gates[0].w;
  assert.equal(at(0).made, true);
  assert.equal(at(w / 2 - 1).made, true);
  assert.equal(at(w / 2 + 2).made, false);
  assert.equal(at(-w / 2 - 2).made, false);
});

test('hitting a tree is a fall: the skier slides to a stop, gets up, and the tree is not hit twice', () => {
  const S = newCourse(1);
  S.obs = [{ x: 50, y: 30, r: 3.2, kind: 'tree' }];
  let fell = null;
  for (let i = 0; i < 600 && !fell; i++) fell = step(S, DT).find(e => e.fall);
  assert.ok(fell);
  assert.equal(S.falls, 1);
  assert.equal(S.speed, 0);
  assert.ok(S.down > 0);
  // slides on (Jack's pick, 2026-12-12), then lies still until up
  for (let i = 0; i < 60 * S.fall.t + 2; i++) step(S, DT);
  const y = S.y;
  assert.ok(S.down > 0);
  step(S, DT);
  assert.equal(S.y, y, 'still once the slide stops');
  for (let i = 0; i < 240; i++) step(S, DT);
  assert.equal(S.falls, 1);
  assert.ok(S.y > y + 20, 'skiing again');
});

test('turning costs speed', () => {
  const a = newCourse(1), b = newCourse(1);
  a.obs = []; b.obs = [];
  for (let i = 0; i < 180; i++) { step(a, DT); steer(b, i % 40 < 20 ? 20 : 80); step(b, DT); }
  assert.ok(a.y > b.y + 5);
});

test('the open hill goes on, gets faster, and ends after three chances', () => {
  const S = ski(newRun('open', 0, 12345), 240);
  assert.ok(!S.ended, 'the line keeps a run alive: ' + JSON.stringify({ made: S.made, missed: S.missed, falls: S.falls }));
  assert.ok(S.made > 150);
  assert.ok(S.speed > 60);
  assert.ok(S.gates.length < 30 && S.obs.length < 120, 'what is behind is forgotten');
  const T = ski(newRun('open', 0, 99), 600, () => WIDE / 2);
  assert.ok(T.ended);
  assert.equal(T.missed + T.falls, CHANCES);
  assert.equal(chancesLeft(T), 0);
});

test('many open hills can be skied clean a long way', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const S = ski(newRun('open', 0, seed * 7717), 120);
    assert.equal(S.missed + S.falls, 0, `seed ${seed * 7717}: ${S.missed} missed, ${S.falls} falls after ${S.made}`);
  }
});

test('a saved run carries on exactly', () => {
  for (const make of [() => newCourse(4), () => newRun('open', 0, 4242)]) {
    const a = make();
    ski(a, 6);
    const b = JSON.parse(JSON.stringify(a));
    assert.ok(valid(b));
    ski(a, 8); ski(b, 8);
    assert.deepEqual(b, a);
  }
  assert.ok(!valid(null) && !valid({ mode: 'course', course: 9 }));
});

test('the hint line starts at the skier and passes inside each gate', () => {
  const S = newCourse(5);
  const pts = line(S, 4);
  assert.equal(pts.length, 5);
  assert.deepEqual(pts[0], { x: S.x, y: S.y });
  pts.slice(1).forEach((p, i) => assert.ok(Math.abs(p.x - S.gates[i].x) <= S.gates[i].w / 2 - 3));
});

test('progress and times read as they should', () => {
  const S = newCourse(2);
  assert.equal(progress(S), 0);
  ski(S);
  assert.equal(progress(S), 1);
  assert.equal(passed(S), gatesIn(2));
  assert.equal(fmtRun(31.416), '0:31.42');
  assert.equal(fmtRun(75.5), '1:15.50');
  assert.equal(fmtRun(null), '–');
});

// ----- the new things (courses 7 to 12 and the course of the day) -----

test('courses 7, 8, 10, 11 and 12 are exactly the courses they were (Jack chose new ideas for 1 to 6 and 9)', () => {
  const was = {"7": [20, 59, 14297.3, 36285, 1265.8], "8": [20, 47, 14318.6, 34241.2, 1251.9], "9": [22, 63, 17300.6, 48970.3, 1428.1], "10": [22, 73, 15703.3, 49746.1, 1234.1], "11": [22, 81, 19430.4, 66435.1, 1714.7], "12": [28, 139, 29288.2, 147352.8, 1903.8]};
  for (const n of [7, 8, 10, 11, 12]) {
    const S = newCourse(n);
    assert.deepEqual([S.gates.length, S.obs.length, +S.gates.reduce((a, g) => a + g.x + g.y + g.w, 0).toFixed(1), +S.obs.reduce((a, o) => a + o.x + o.y, 0).toFixed(1), S.finish], was[n], 'course ' + n);
    assert.equal(S.crests.length + S.gates.filter(g => g.alt).length + S.patches.filter(p => p.kind === 'moguls' || p.kind === 'berm').length, 0);
  }
});

test('the open hill brings in the new things the deeper you go', async () => {
  const { openFeatures } = await import('../js/games/slalom.js');
  assert.deepEqual(openFeatures(20), []);
  assert.deepEqual(openFeatures(25), ['single']);
  assert.equal(openFeatures(400).length, Object.keys(FEATURES).length - 8, 'every thing but the side areas\' (those come with them)');
  const S = ski(newRun('open', 0, 4242), 400);
  assert.ok(S.made > 200, 'a long run: ' + S.made);
});

test('every course has its own idea, and each idea is on the slope', async () => {
  const { SIGS, sigOf, lightOf } = await import('../js/games/slalom.js');
  const sigs = Array.from({ length: COURSES }, (_, i) => sigOf(i + 1));
  assert.equal(new Set(sigs).size, COURSES, 'no two courses share an idea');
  for (const s of sigs) assert.ok(SIGS[s] && SIGS[s].name && SIGS[s].how, s);
  const S = n => newCourse(n);
  const kinds = (n, k) => S(n).obs.filter(o => o.kind === k).length;
  assert.ok(S(1).gates[0].w > S(2).gates[0].w + 4 && S(1).obs.some(o => o.big), 'wide open, with a lone pine');
  assert.ok(kinds(2, 'birch') > 30, 'birch glade');
  const r = S(3).gates.slice(1), gaps = r.slice(1).map((g, i) => g.y - r[i].y);
  assert.ok(Math.max(...gaps) - Math.min(...gaps) < 0.2 && r.every(g => Math.abs(Math.abs(g.x - 50) - r[0].x + 50) < 0.2 || Math.abs(Math.abs(g.x - 50) - Math.abs(r[0].x - 50)) < 0.2), 'even rhythm');
  assert.ok(kinds(4, 'tower') >= 8, 'lift line');
  const gap = n => { const g = S(n).gates; return (g[g.length - 1].y - g[0].y) / (g.length - 1); };
  assert.ok(S(5).gates.length < 16 && gap(5) > gap(4) * 1.4, 'giant slalom: fewer gates, far apart');
  const six = S(6).gates; assert.ok(six[six.length - 1].w < six[0].w * 0.7, 'narrowing');
  assert.ok(S(9).patches.some(p => p.kind === 'ice' && p.ry > 100), 'frozen lake');
  assert.equal(lightOf(12), 'dawn');
  assert.ok(S(13).patches.some(p => p.kind === 'moguls' && p.rx > 50 && p.ry > 300), 'mogul field');
  assert.ok(S(14).gates.filter((g, i) => i && g.y - S(14).gates[i - 1].y <= 21).length > 12, 'hairpin alley');
  assert.ok(S(15).gates.some(g => g.alt && g.alt2), 'three-way forks');
  assert.ok(S(16).crests.length >= 8 && S(16).crests.every(c => c.far), 'rollers');
  assert.ok(S(17).patches.filter(p => p.kind === 'berm').length >= 18, 'gully');
  assert.ok(S(18).cornices.length >= 1 && lightOf(18) === 'dusk', 'cornice at dusk');
  const n19 = S(19).gates; assert.ok(S(19).obs.filter(o => o.lane).length > 100 && n19[n19.length - 1].w < n19[0].w * 0.75, 'the narrows');
  assert.ok(S(20).ramps.filter(r => r.zone).length >= 10 && S(20).ramps.some(r => r.zone.rx < 7), 'kicker line');
  assert.equal(lightOf(21), 'night');
  assert.ok(S(22).ridges.length >= 10, 'the ridge');
  assert.ok(S(23).gates.length <= 18 && S(23).patches.some(p => p.kind === 'ice'), 'super-G');
  assert.ok(S(24).cornices.length + S(24).ridges.length >= 2 && lightOf(24) === 'nightfall', 'the summit');
  assert.ok(S(23).crests.length >= 1 && S(23).ramps.some(r => r.zone) && S(23).patches.some(p => p.kind === 'berm'), 'Super-G has terrain between its gates');
});

test('Black and Double black are faster and narrower than Green and Blue, and climb', () => {
  const speed = n => { const T = ski(newCourse(n)); return T.y / T.time; };
  assert.ok(speed(14) > speed(6) && speed(17) > speed(6) && speed(20) > speed(14) && speed(24) > speed(18), 'faster run by run (moguls, on 13, slow anyone)');
  assert.ok(newCourse(13).gates[2].w < newCourse(6).gates[2].w && newCourse(22).gates[2].w < newCourse(13).gates[2].w, 'narrower run by run');
});

test('a single flag is made on the side its pennant points to', () => {
  const pass = off => {
    const S = newCourse(7), i = S.gates.findIndex(g => g.kind === 'single'), g = S.gates[i];
    S.obs = [];
    S.next = i; S.y = g.y - 30; S.x = g.pole + off; steer(S, S.x);
    let ev = [];
    while (!ev.length) ev = step(S, 1 / 60);
    return { made: ev[0].made, side: g.pass };
  };
  const { side } = pass(0);
  assert.equal(pass(side * 4).made, true);
  assert.equal(pass(side * 25).made, true, 'wide of it still counts');
  assert.equal(pass(-side * 4).made, false);
  assert.equal(pass(0).made, false, 'over the flag is a miss');
});

test('deep snow slows the skier; ice is quick and hardly turns', () => {
  const across = kind => {
    const S = newCourse(1);
    S.obs = []; S.gates.forEach(g => { g.y += 5000; });
    S.patches = kind ? [{ kind, x: 50, y: 120, rx: 45, ry: 60 }] : [];
    let sawOn = false;
    for (let i = 0; i < 60 * 10; i++) { if (S.y > 100) steer(S, 90); step(S, 1 / 60); if (under(S) === kind) sawOn = true; if (S.y > 125) break; }
    return { S, sawOn };
  };
  const plain = across(null).S, deep = across('deep'), ice = across('ice');
  assert.ok(deep.sawOn && ice.sawOn);
  assert.ok(deep.S.speed < plain.speed * 0.7, 'deep snow is slow');
  assert.ok(deep.S.time > plain.time);
  assert.ok(ice.S.x < plain.x - 5, `ice turns less: ${ice.S.x} against ${plain.x}`);
  assert.ok(ice.S.time < plain.time, 'ice is quick');
});

test('a ramp carries the skier over the log; missing the ramp means hitting it', () => {
  const S = newCourse(11), r = S.ramps[0], log = S.obs.find(o => o.kind === 'log');
  assert.ok(log.y > r.y && log.y < r.y + 25 && Math.abs(log.x - r.x) < log.half);
  const run = off => {
    const T = newCourse(11), ev = [];
    T.obs = T.obs.filter(o => o.kind === 'log');
    while (T.y < log.y + 30 && !T.falls) { steer(T, T.y < r.y - 40 ? follow(T) : r.x + off); ev.push(...step(T, 1 / 60)); if (T.air > 0) { const vx = T.vx; steer(T, 5); step(T, 1 / 60); assert.equal(T.vx, vx, 'no steering in the air'); } }
    return { T, ev };
  };
  const over = run(0);
  assert.equal(over.T.falls, 0);
  assert.ok(over.ev.some(e => e.jump) && over.ev.some(e => e.land));
  const beside = run((log.x < r.x ? -1 : 1) * 7.5);
  assert.equal(beside.T.falls, 1, 'beside the ramp, into the log');
  assert.ok(!beside.ev.some(e => e.jump));
});

test('the course of the day is the same all day, changes with the day, and can be run clean', () => {
  assert.deepEqual(newDaily(20261208), newDaily(20261208));
  assert.notDeepEqual(newDaily(20261208).gates, newDaily(20261209).gates);
  assert.equal(dayOf(new Date(2026, 11, 8)), 20261208);
  const seen = new Set();
  for (let d = 20270101; d <= 20270131; d++) {
    const S = newDaily(d);
    assert.ok(S.feat.length >= 2 && S.feat.length <= 3 && S.gates.length >= 18 && S.gates.length <= 26);
    S.feat.forEach(f => seen.add(f));
    ski(S);
    assert.ok(S.ended && !S.missed && !S.falls, `${d}: ${S.missed} missed, ${S.falls} falls`);
    assert.equal(S.jumps, S.ramps.length + S.cornices.length, `${d}: every ramp and cornice taken`);
    assert.ok(valid(JSON.parse(JSON.stringify(S))));
  }
  assert.equal(seen.size, Object.keys(FEATURES).length - 8, 'a month of days uses every new thing (the side areas\' come with them)');
});

test('medals: the line’s own time is gold, and slower times earn less', () => {
  for (const S of [newCourse(1), newCourse(9), newCourse(12), newDaily(20261208)]) {
    const p = par(S);
    assert.ok(p > 15 && p < 60);
    assert.equal(medal(S, p), 3);
    assert.equal(medal(S, p + 2), 2);
    assert.equal(medal(S, p + 6), 1);
    assert.equal(medal(S, p + 9), 0);
    assert.equal(medal(S, null), 0);
    assert.ok(medalTime(S, 3) < medalTime(S, 2) && medalTime(S, 2) < medalTime(S, 1));
    assert.equal(medal(S, medalTime(S, 1)), 1);
  }
});

test('the ghost is found along its run, shows only when near, and knows when it reached each gate', async () => {
  const { ghostPlace, ghostShown, ghostTimeAt, GHOST_STEP, GHOST_NEAR } = await import('../js/games/slalom.js');
  const G = { time: 2, x: [], y: [] };
  for (let i = 0; i <= 20; i++) { G.x.push(50 + i); G.y.push(i * 10); }       // 10 units every GHOST_STEP
  const p = ghostPlace(G, 0.55);
  assert.ok(Math.abs(p.y - 55) < 1e-9 && Math.abs(p.x - 55.5) < 1e-9);
  assert.equal(ghostPlace(G, 2.5), null, 'nothing once it has finished');
  assert.equal(ghostPlace(null, 1), null);
  assert.equal(ghostShown(p, p.y), 1, 'full when level with the skier');
  assert.equal(ghostShown(p, p.y + GHOST_NEAR), 1, 'full at the edge of near');
  assert.equal(ghostShown(p, p.y - GHOST_NEAR - 20), 0, 'gone when far ahead');
  assert.ok(ghostShown(p, p.y + GHOST_NEAR + 4) > 0 && ghostShown(p, p.y + GHOST_NEAR + 4) < 1, 'fades between');
  assert.ok(Math.abs(ghostTimeAt(G, 125) - 12.5 * GHOST_STEP) < 1e-9);
  assert.equal(ghostTimeAt(G, 500), null);
});

test('a flag hit square bends back, costs 4% of speed, and the gate still counts', async () => {
  const M = await import('../js/games/slalom.js');
  assert.equal(M.FLAG_HIT.mode, 'flex');
  const S = M.newCourse(1), g = S.gates[0], pole = g.x - g.w / 2 + 0.05;
  while (!S.ended && S.next === 0) { M.steer(S, pole); S.x = pole; S.vx = 0; const v = S.speed; const ev = M.step(S, 1 / 60); const e = ev.find(e => e.pole);
    if (e) { assert.ok(Math.abs(S.speed - v * 0.96) < 0.5, 'speed'); assert.ok(ev.find(e => e.gate).made, 'gate counts'); assert.equal(S.touched, 1); assert.equal(S.falls, 0); assert.equal(g.hit.mode, 'flex'); } }
  assert.equal(S.touched, 1);
  // the hint line never brushes a flag on any course
  for (let n = 1; n <= 24; n++) { const T = M.newCourse(n); while (!T.ended && T.time < 300) { M.steer(T, M.follow(T)); M.step(T, 1 / 60); } assert.ok(!T.touched, `course ${n}`); }
});

test('a hit pole swings the way the skier went, springs back past upright, and settles', async () => {
  const P = await import('../js/games/slalompaper.js');
  const hit = { at: 0, ux: 0.3, uy: 0.95, a: 1, mode: 'flex' };
  const at = t => P.poleTilt(hit, t);
  assert.ok(at(0.1).ay > 0.8 && at(0.1).ax > 0, 'knocked down the hill and to the side the skier went');
  assert.ok(at(0.35).ay < 0, 'springs back past upright');
  assert.ok(!at(1.2) || Math.abs(at(1.2).ay) < 0.03, 'settles within about a second');
});

test('after a fall the skier gets up on the clear line and does not fall again in the same spot', async () => {
  const M = await import('../js/games/slalom.js');
  let checked = 0;
  for (const n of [19, 2, 12, 24]) {
    const S = M.newCourse(n);
    // ski the hint line, then swerve into the first tree beside it
    while (!S.ended && S.time < 200 && !S.falls) {
      const near = S.obs.find(o => o.kind !== 'log' && o.y > S.y + 4 && o.y < S.y + 14);
      M.steer(S, near ? near.x : M.follow(S)); M.step(S, 1 / 60);
    }
    if (!S.falls) continue;
    while (S.down > 0) M.step(S, 1 / 60);
    assert.ok(Math.abs(S.x - M.clearX(S)) < 1.5, `course ${n}: up on the clear line`);
    const falls = S.falls, y0 = S.y;
    while (!S.ended && S.y < y0 + 12) M.step(S, 1 / 60);       // no steering: straight on
    assert.equal(S.falls, falls, `course ${n}: no second fall`);
    checked++;
  }
  assert.ok(checked >= 2);
});

test('after falling off a ridge the skier gets up on its lane, held there only for a moment', async () => {
  const M = await import('../js/games/slalom.js');
  const S = M.newCourse(22);
  // ski the hint line to the first ridge, then steer off its side
  while (!S.ended && S.time < 200 && !S.falls) {
    const r = S.ridges.find(r => S.y > r.y0 + 4 && S.y < r.y1 - 10);
    M.steer(S, r ? M.laneX(S, S.y) + 12 : M.follow(S)); M.step(S, 1 / 60);
  }
  assert.equal(S.falls, 1);
  const r = S.ridges.find(r => S.y >= r.y0 && S.y <= r.y1);
  while (S.down > 0) M.step(S, 1 / 60);
  assert.ok(Math.abs(S.x - M.laneX(S, S.y)) < 0.5, 'up in the middle of the lane');
  const t0 = S.time;
  while (S.time < t0 + M.GRACE - 0.05) M.step(S, 1 / 60);    // a moment unsteered: still on the lane
  assert.equal(S.falls, 1, 'no second fall while getting going');
  assert.ok(S.hold, 'held for a moment');
  while (S.time < t0 + M.GRACE + 0.1) M.step(S, 1 / 60);
  assert.equal(S.hold, false, 'then the steering is the player\'s again');
});

// Element 23: Slalom is not a conductor game. Gates are soft notes of the run
// (never the tune), and the game reports its speed so a Score's band can follow.
import { way as slalomWay } from '../js/core/sound.js';
import { flowOf } from '../js/games/slalom.js';

test('slalom sounds: gates are notes of the run, never the tune', () => {
  const [kind, o] = slalomWay('gate', { side: -1 });
  assert.equal(kind, 'flip');
  assert.equal(o.tapped, false);
  assert.equal(o.gate, true);
  assert.ok(o.pan < 0);
  const [lk, lo] = slalomWay('gate', { last: true });
  assert.equal(lk, 'home');
  assert.equal(lo.rank, 6);
  assert.equal(slalomWay('gatemiss')[0], 'invalid');
  assert.equal(slalomWay('gatemiss')[1].miss, true);
  assert.equal(slalomWay('spill')[1].fall, true);
  assert.equal(slalomWay('skijump')[1].jump, true);
  assert.equal(slalomWay('zone')[0], 'home');
  for (const name of ['gate', 'gatemiss', 'brush', 'spill', 'skijump', 'zone', 'glow']) assert.equal(slalomWay(name)[1].tapped, false, name);
});

test('slalom speed: flowOf maps speed into 0..1', () => {
  assert.equal(flowOf(0), 0);
  assert.equal(flowOf(8), 0);
  assert.equal(flowOf(200), 1);
  assert.ok(flowOf(36) > 0.3 && flowOf(36) < 0.45);
  assert.ok(flowOf(64) > flowOf(36));
});

// Element 24: what a run feels like (vibration). One feel a step, the strongest.
import { feelsOf, VIBE_READ, VIBE_READ as VIBE, VIBE as VIBE_NOW, VIBE_V1 } from '../js/games/slalom.js';
test('slalom vibration: what each moment of a run is felt as (Jack\'s picks are the default)', () => {
  assert.deepEqual(VIBE_NOW, VIBE_READ);
  assert.deepEqual(feelsOf([{ gate: {}, made: true, streak: 2 }], VIBE), ['light']);
  assert.deepEqual(feelsOf([{ gate: {}, made: true, streak: 5 }], VIBE), ['medium']);
  assert.deepEqual(feelsOf([{ gate: {}, made: true, streak: 3, last: true }], VIBE), ['success']);
  assert.deepEqual(feelsOf([{ gate: {}, made: false }], VIBE), [], 'a miss is still by default');
  assert.deepEqual(feelsOf([{ fall: {}, pole: true }, { gate: {}, made: true, streak: 1 }], VIBE)[0], 'heavy', 'a fall outranks a gate');
  assert.deepEqual(feelsOf([{ wobble: true }], VIBE), [], 'mogul jolts are still unless asked for');
  assert.deepEqual(feelsOf([{ skate: 1 }], VIBE), ['select']);
  assert.deepEqual(feelsOf([{ gate: {}, made: true, streak: 2 }], { ...VIBE, gate: 'row' }), []);
  assert.deepEqual(feelsOf([{ gate: {}, made: true, streak: 2 }, { fall: {} }, { finish: true }], VIBE_V1), [], 'V1 feels nothing');
});

test('landings: each long jump records where and how it came down (in, short, long, wide)', async () => {
  const { LANDED, LANDED_READ, ICE, ICE_READ } = await import('../js/games/slalom.js');
  assert.deepEqual(LANDED, LANDED_READ);
  assert.deepEqual(ICE, ICE_READ, 'ice: Jack\'s picks');
  const { BANKS, BANKS_READ } = await import('../js/games/slalom.js');
  assert.deepEqual(BANKS, BANKS_READ, 'banks: Jack\'s picks');
  const withZones = Array.from({ length: COURSES }, (_, i) => i + 1).filter(n => newCourse(n).ramps.some(r => r.zone));
  assert.ok(withZones.length >= 2);
  for (const n of withZones) {
    const S = ski(newCourse(n));
    const zoned = S.ramps.filter(r => r.zone);
    assert.equal((S.landings || []).length, zoned.length, `course ${n}: one landing per zone`);
    for (const l of S.landings) { assert.ok(['in', 'short', 'long', 'wide'].includes(l.how)); assert.equal(l.z.got, l.how === 'in'); }
    // zones straight below their ramps: the hint line, straight off each ramp, lands in every one
    assert.ok(S.landings.every(l => l.how === 'in'), `course ${n}: hint line lands in every zone`);
    // (a turned ramp's zone lies off the way it points: ANGLED, 2026-12-14)
    for (const r of zoned) assert.ok(Math.abs(r.zone.x - r.x - (r.tan || 0) * (r.zone.y - r.y)) < 0.2, `course ${n}: zone below its ramp, the way it points`);
  }
});

test('every course shows its own trail name, never a number (Jack, 2026-12-14)', async () => {
  const M = await import('../js/games/slalom.js');
  const names = [];
  for (let n = 1; n <= 32; n++) names.push(M.courseName(n));
  assert.equal(new Set(names).size, 32, 'names are all different: ' + names.join(', '));
  for (const nm of names) assert.ok(nm && !/course|\d/i.test(nm), nm);
  assert.equal(M.courseName(7), 'Pennant Run');
  assert.equal(M.courseName(32), 'Squall');
});
