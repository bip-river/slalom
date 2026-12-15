// Slalom's skier (Jack's picks, 2026-12-12) and how the thumb steers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SKIER, SKIER_PICK, SKIER_V1, setSkier, skierStep, skierState, drawSkier } from '../js/games/slalomskier.js';
import { STEER, STEERED, TUNE, TUNED } from '../js/games/slalom.js';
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

test('the skier and steering are as Jack picked', () => {
  assert.deepEqual(SKIER, SKIER_PICK);
  assert.equal(SKIER.style, 'auto');
  assert.equal(SKIER.jacket, '#5e3557');
  assert.notEqual(SKIER.jacket, SKIER_V1.jacket, 'not the red of the red gates');
  assert.equal(SKIER.heading, 1);
  assert.equal(SKIER.plant, true);
  assert.equal(STEER.mode, 'move');
  assert.equal(STEER.ratio, 1.4);
  assert.deepEqual(STEERED, STEER);
  // the feel is unchanged, so medal times are too
  assert.deepEqual({ follow: TUNE.follow, carve: TUNE.carve, maxv: TUNE.maxv, scrub: TUNE.scrub }, { follow: 7, carve: 300, maxv: 70, scrub: 0.22 });
  assert.deepEqual(TUNE, TUNED);
});

// a run along a path given as vx(t)
function ride(vxAt, secs, speed = 30) {
  const st = skierState(), S = { time: 0, vx: 0, speed, down: 0, air: 0 }, log = [];
  for (let t = 0; t <= secs; t += 1 / 60) { S.time = t; S.vx = vxAt(t); skierStep(S, st); log.push({ t, tuck: st.tuck, mix: st.mix, plant: st.plant && st.plant.at === t ? st.plant.side : 0 }); }
  return { st, log };
}

test('running straight and fast blends into the tuck; turning comes back up', () => {
  const { log } = ride(t => (t < 1.5 ? 0 : 30 * Math.sin((t - 1.5) * 3)), 3);
  const at = t => log.find(l => l.t >= t);
  assert.equal(at(0.2).tuck, false, 'not at once');
  assert.equal(at(1.2).tuck, true);
  assert.equal(at(1.2).mix, 1);
  assert.ok(log.some(l => l.mix > 0 && l.mix < 1), 'blends, not a jump');
  assert.equal(at(2.6).tuck, false, 'up again in the turns');
  const slow = ride(() => 0, 2, 12).log;
  assert.ok(slow.every(l => !l.tuck), 'no tuck when slow');
});

test('a pole is planted as each turn begins, on the new inside', () => {
  const { log } = ride(t => 30 * Math.sin(t * 2.6), 5);
  const plants = log.filter(l => l.plant);
  assert.ok(plants.length >= 3, 'one at each turn');
  for (let i = 1; i < plants.length; i++) assert.notEqual(plants[i].plant, plants[i - 1].plant, 'alternating sides');
});

test('every way of drawing the skier draws without error', () => {
  const calls = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  const st = skierState();
  for (const style of ['today', 'racer', 'carver', 'auto']) for (const down of [false, true]) for (const mix of [0, 0.5, 1]) {
    setSkier({ ...SKIER_PICK, style });
    st.mix = mix; st.side = 1; st.plant = { side: 1, at: 0 };
    drawSkier(calls, 5, { vx: 12, speed: 30, down, lift: 0.3, time: 0.1, st });
  }
  setSkier(SKIER_PICK);
});

test('gates and flags are as Jack picked', async () => {
  const { GATES, GATES_V1, FLAG, FLAG_V1 } = await import('../js/games/slalomart.js');
  assert.deepEqual(GATES, { ...GATES_V1, next: 'bold', made: 'ring', missed: 'limp' });
  assert.deepEqual(FLAG, { ...FLAG_V1, look: 'paint' });   // painted, 2026-12-14
});

test('the woods are as Jack picked, and every course is still clean on the hint line', async () => {
  const { WOODS, WOODS_V1 } = await import('../js/games/slalompaper.js');
  const { HIT, hitRadius } = await import('../js/games/slalom.js');
  assert.deepEqual(WOODS, { ...WOODS_V1, spread: 1.5, well: true, shadow: true });
  assert.equal(HIT.woods, 'drawn');
  // a bigger drawn pine is bigger to hit
  const rs = [0, 7, 13, 21, 33, 48].map(x => hitRadius({ kind: 'tree', x, y: 100, r: 3.2 }));
  assert.ok(Math.max(...rs) > 3.4 && Math.min(...rs) < 3.0, rs.join(' '));
});

test('lift line: Jack\'s picks, towers evenly spaced and each passed out wide', async () => {
  const { LIFT, LIFT_V1 } = await import('../js/games/slalompaper.js');
  const { newCourse, GHOST_V } = await import('../js/games/slalom.js');
  assert.equal(LIFT_V1.cable, 'tower');
  assert.deepEqual({ cable: LIFT.cable, riders: LIFT.riders, shadows: LIFT.shadows, seats: LIFT.seats, scale: LIFT.scale, gap: LIFT.gap, base: LIFT.base, foot: LIFT.foot }, { cable: 'through', riders: 0.65, shadows: true, seats: 'bench', scale: 2.8, gap: 70, base: 'pad', foot: true });
  const S = newCourse(4), ys = S.obs.filter(o => o.kind === 'tower').map(o => o.y);
  assert.ok(ys.length >= 8);
  const gaps = ys.slice(1).map((y, i) => y - ys[i]);
  assert.ok(Math.max(...gaps) - Math.min(...gaps) < 0.3, 'even spacing');
  for (const y of ys) {
    const g = S.gates.find(g => Math.abs(g.y - y) < 0.2);
    assert.ok(g && Math.abs(g.x - 50) - g.w / 2 > 7, 'the gate level with each tower swings out wide');
  }
  assert.equal(GHOST_V[4], 3, 'course 4 relaid, so its ghost starts over');
});

test('snow: Jack\'s picks; real tracks smear only where the turn is sharp', async () => {
  const { GROUND, GROUND_V1, tracks, ground } = await import('../js/games/slalomsnow.js');
  const { LIFE } = await import('../js/games/slalompaper.js');
  assert.deepEqual(GROUND, { ...GROUND_V1, surface: 'groomed', light: 0.5, sparkle: 0.3, marks: 'tracks', tracks: 'real', depth: 0.6, fade: true }, "Jack's picks");
  assert.equal(LIFE.sprayLook, 'shaded');
  const mine = { ...GROUND };
  const widths = [];
  const g = new Proxy({}, { get: (t, k) => k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : t[k] || (() => {}), set: (t, k, v) => { if (k === 'lineWidth') widths.push(v); t[k] = v; return true; } });
  const id = v => v;
  Object.assign(GROUND, { tracks: 'real' });
  const straight = Array.from({ length: 20 }, (_, i) => ({ x: 50, y: i * 1.5 }));
  widths.length = 0; tracks(g, 1, straight, { x: 50, y: 30 }, 0, id, id);
  assert.ok(widths.every(w => w < 1), 'carving: thin lines only');
  const zig = Array.from({ length: 20 }, (_, i) => ({ x: 50 + (i % 4 < 2 ? 0 : 3), y: i * 1.5 }));
  widths.length = 0; tracks(g, 1, zig, { x: 50, y: 30 }, 0, id, id);
  assert.ok(widths.some(w => w > 2), 'skidding: a broad band');
  for (const surface of ['today', 'groomed', 'powder']) for (const marks of ['today', 'tracks', 'none']) {
    Object.assign(GROUND, { surface, marks, light: 0.5, sparkle: 0.5 });
    ground(g, { w: 390, h: 700 }, 100, 280, x => x * 3.9, y => (y - 100) * 3.9, 3.9, 2, () => 0.5);
  }
  Object.assign(GROUND, mine);
});

test('light: Jack\'s picks; options draw on every lit course', async () => {
  const { LIGHT, LIGHT_V1, drawScene } = await import('../js/games/slalomart.js');
  const { newCourse, step } = await import('../js/games/slalom.js');
  assert.deepEqual(LIGHT, { ...LIGHT_V1, lamp: 'beam', lantern: 1.2, shadows: 'true', dawn: 'golden' });
  const mine = { ...LIGHT };
  const g = new Proxy({}, { get: (t, k) => ['createLinearGradient', 'createRadialGradient'].includes(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : t[k] || (() => {}), set: (t, k, v) => { t[k] = v; return true; } });
  for (const c of [12, 18, 21, 24]) for (const set of [LIGHT_V1, { lamp: 'beam', lantern: 1.2, moon: true, shadows: 'true', dawn: 'golden' }]) {
    Object.assign(LIGHT, set);
    const S = newCourse(c); for (let i = 0; i < 90; i++) step(S, 1 / 60);
    drawScene(g, { w: 390, h: 700, dpr: 1, unit: 3.9 }, S, { x: S.x, y: S.y, trail: [] });
  }
  Object.assign(LIGHT, mine);
});

test('deep snow and ice: Jack\'s picks; the hint line stays clean', async () => {
  const { SURF, SURF_V1, drawScene } = await import('../js/games/slalomart.js');
  const { TUNE, TUNED, newCourse, step, steer, follow } = await import('../js/games/slalom.js');
  assert.deepEqual(SURF, { ...SURF_V1, deep: 'pillow', ice: 'glazed', sink: true, marks: true });
  assert.deepEqual([TUNE.deepCarve, TUNE.iceCarve, TUNE.iceFast, TUNE.deep], [0.7, 0.45, 1.16, 0.55]);
  const mine = { ...SURF };
  const g = new Proxy({}, { get: (t, k) => ['createLinearGradient', 'createRadialGradient'].includes(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : t[k] || (() => {}), set: (t, k, v) => { t[k] = v; return true; } });
  Object.assign(SURF, { deep: 'pillow', ice: 'glazed', sink: true, marks: true });
  TUNE.deepCarve = 0.7;
  for (const c of [8, 9, 12, 23, 24]) {
    const S = newCourse(c);
    for (let i = 0; i < 60 * 200 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); if (i % 120 === 0) drawScene(g, { w: 390, h: 700, dpr: 1, unit: 3.9 }, S, { x: S.x, y: S.y, trail: [{ x: S.x, y: S.y - 3 }, { x: S.x + 1, y: S.y - 1.5 }] }); }
    assert.equal(S.falls + S.missed, 0, 'course ' + c + ' clean on the hint line');
  }
  Object.assign(SURF, mine); TUNE.deepCarve = TUNED.deepCarve;
});

test('moguls: Jack\'s picks; a field has gaps to turn in, the hint goes through them, and going straight costs', async () => {
  const { MOGULS, MOGULS_V1, bumpAt, newCourse, step, steer, follow, line } = await import('../js/games/slalom.js');
  const mine = { ...MOGULS };
  assert.deepEqual(MOGULS, { ...MOGULS_V1, layout: 'field', size: 14, look: 'shaded', zipper: true, push: 400, jolt: 18, hint: 'gaps', turn: 0.35, flow: 0.12, offline: 3, wobble: 0.12, build: 0.5 });
  Object.assign(MOGULS, MOGULS_V1);
  assert.ok(Math.abs(bumpAt(10, 3) - bumpAt(60, 3)) < 1e-9, 'rows: across the hill makes no difference');
  Object.assign(MOGULS, mine);
  assert.ok(bumpAt(50, 7) > 0.99, 'a mound top at the middle of an even row');
  assert.ok(bumpAt(57, 7) < 0.2, 'a gap beside it');
  assert.ok(bumpAt(57, 21) > 0.99, 'the next row is staggered by half');
  for (const c of [13, 18, 24]) {
    const S = newCourse(c);
    for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); }
    assert.equal(S.falls + S.missed, 0, 'course ' + c + ' clean on the hint line');
  }
  const run = hint => { MOGULS.hint = hint; const S = newCourse(13); let turns = 0, dir = 0; for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); const d = Math.abs(S.vx) > 8 ? Math.sign(S.vx) : 0; if (d && d !== dir) { if (dir) turns++; dir = d; } } return { t: S.time, turns, gates: S.gates.length }; };
  const flat = (() => { const m = { ...MOGULS }; Object.assign(MOGULS, { push: 0, jolt: 0 }); const r = run('straight'); Object.assign(MOGULS, m); return r; })();
  const g = run('gaps'), st = run('straight');
  assert.ok(st.t > flat.t + 2 && g.t > flat.t + 1, 'moguls cost time');
  assert.ok(g.turns <= g.gates + 4, 'the way through turns at the gates, not at every mound (a thumb can follow it)');
  MOGULS.hint = 'gaps';
  const S = newCourse(13); S.y = 400; S.next = S.gates.findIndex(g => g.y > 400); S.x = S.gates[S.next - 1].x;
  assert.ok(line(S, 2).length >= 4, 'the hint line bends through the field');
  Object.assign(MOGULS, mine);
});

test('moguls round 4: flow, gates on a mound, wobble and fields that build (Jack\'s picks)', async () => {
  const { MOGULS, MOGULS_V1, heightAt, newCourse, step, steer, follow, COURSES } = await import('../js/games/slalom.js');
  const mine = { ...MOGULS };
  for (const k of ['flow', 'offline', 'wobble', 'build']) assert.equal(MOGULS_V1[k], 0, k + ' off before');
  MOGULS.offline = 0;
  assert.equal(newCourse(13).gates.filter(g => g.mound).length, 0, 'no gate on a mound when off');
  Object.assign(MOGULS, mine);
  const S13 = newCourse(13);
  assert.ok(S13.gates.filter(g => g.mound).length >= 3, 'every third gate in the field sits on a mound');
  const f = S13.patches.find(p => p.kind === 'moguls'), even = y => 28 * Math.round((y - 7) / 28) + 7;   // a row with a mound top at x 50
  const top = heightAt(S13, 50, even(f.y - f.ry + 20)), bottom = heightAt(S13, 50, even(f.y + f.ry - 20));
  assert.ok(top < 0.65 && bottom > 0.9, 'mounds small at the top of a field, full size at the bottom');
  let flows = 0;
  for (let c = 1; c <= COURSES; c++) {
    const S = newCourse(c);
    for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); for (const e of step(S, 1 / 60)) if (e.flow && c === 13) flows++; }
    assert.equal(S.falls + S.missed, 0, 'course ' + c + ' clean on the hint line with all four on');
  }
  assert.ok(flows >= 1, 'the hint line reaches flow in the long field');
  Object.assign(MOGULS, mine);
});

test('banked turns: Jack\'s picks; placed on the line they are ridden, faster, and every course stays clean', async () => {
  const { BERM, BERM_V1, BANK, under, newCourse, step, steer, follow, total, COURSES } = await import('../js/games/slalom.js');
  const mine = { ...BERM };
  assert.deepEqual(BERM, { ...BERM_V1, place: 'line', bank: 60, sling: 0.3, hint: 'bank', look: 'wall', marks: true });
  assert.equal(BANK.ride, 6);
  const run = c => { const S = newCourse(c); let on = 0; for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); if (under(S) === 'berm') on += 1 / 60; } return { t: total(S), on, bad: S.missed + S.falls }; };
  Object.assign(BERM, BERM_V1);
  assert.equal(run(17).on, 0, 'before, the hint line never touched a bank');
  Object.assign(BERM, mine, { hint: 'straight' });
  const off = run(17);
  BERM.hint = 'bank';
  const ride = run(17);
  // (with the band to ride, 2026-12-13, the low part of the wall gives nothing, so the hint
  // line's gain is smaller; a late thumb that skips the banks misses the hairpins after them)
  assert.ok(ride.on > 3 && ride.t < off.t - 0.1, 'riding the banks is the fast way');
  for (let c = 1; c <= COURSES; c++) assert.equal(run(c).bad, 0, 'course ' + c + ' clean');
  Object.assign(BERM, mine);
});

test('forks and chutes: Jack\'s picks; with every way clear and the wide way outside, every way is clean and the narrow way is quickest', async () => {
  const { FORKS, FORKS_V1, CHUTE, CHUTE_V1, newCourse, step, steer, follow, total, COURSES } = await import('../js/games/slalom.js');
  assert.deepEqual(FORKS, { ...FORKS_V1, clear: 'all', order: 'out', split: 'grove', signs: true, narrow: 0.85, ice: true });
  assert.deepEqual(CHUTE, { ...CHUTE_V1, look: 'woods', floor: true, exit: 8, from: 0.3, soft: 0.4, bow: 6 });
  const mine = [{ ...FORKS }, { ...CHUTE }];
  const ride = (c, way) => {
    const S = newCourse(c); let last = { x: 50, y: 0 }, k = 0, pick = null;
    for (let i = 0; i < 60 * 300 && !S.ended; i++) {
      const g = S.gates[S.next]; let x = follow(S);
      if (g && g.alt && (!pick || pick.g !== g)) { k++; pick = { g, a: way === 'wide' || (way === 'alt' && k % 2) ? g.alt : way === 'mid' ? g.alt2 || g : g }; }
      if (g && (g.alt || last.alt)) { const a = g.alt ? pick.a : g; const u = Math.min(1, Math.max(0, (S.y + S.speed * 0.16 - last.y) / (g.y - last.y))); const on = last.x + (a.x - last.x) * u; x = on + (on - S.x) * 0.6; }
      steer(S, x);
      for (const e of step(S, 1 / 60)) if (e.gate) last = { x: S.x, y: e.gate.y, alt: !!e.gate.alt };
    }
    return { t: total(S), bad: S.falls + S.missed };
  };
  for (const c of [15, 18, 24]) for (const way of ['narrow', 'alt', 'mid']) assert.equal(ride(c, way).bad, 0, `course ${c} the ${way} way is clean`);
  for (const c of [18, 24]) assert.equal(ride(c, 'wide').bad, 0, `course ${c} the wide way every time is clean`);
  assert.ok(ride(15, 'narrow').t < ride(15, 'alt').t, 'the narrow way is quicker than the wide');
  for (let c = 1; c <= COURSES; c++) { const S = newCourse(c); for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); } assert.equal(S.falls + S.missed + (S.touched || 0), 0, 'course ' + c + ' clean on the hint line'); }
  assert.ok(newCourse(19).obs.some(o => o.lane === 2), 'a chute has a second row behind');
  Object.assign(FORKS, mine[0]); Object.assign(CHUTE, mine[1]);
});

test('jumps: Jack\'s picks; with flights by speed and a longer run-in every course stays clean and the hint line lands in every zone', async () => {
  const { JUMPS, JUMPS_V1, LANDED, newCourse, step, steer, follow, total, COURSES } = await import('../js/games/slalom.js');
  const mine = { ...JUMPS }, place = LANDED.place;
  assert.deepEqual(mine, { ...JUMPS_V1, air: 'speed', runin: 24, knuckle: 0.12, rise: 3, land: 'puff', zone: 'lines', ramp: 'kicker', aim: 'drift', commit: true });
  const ski = c => { const S = newCourse(c); let zin = 0, hard = 0; for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); for (const e of step(S, 1 / 60)) { if (e.land && e.zone) zin++; if (e.land && e.hard) hard++; } } return { S, zin, hard, zall: newCourse(c).ramps.filter(r => r.zone).length }; };
  try {
    for (let c = 1; c <= COURSES; c++) { const { S } = ski(c); assert.equal(S.falls + S.missed + (S.touched || 0), 0, 'course ' + c + ' clean on the hint line'); }
    const r = ski(20); assert.ok(r.zall >= 10); assert.equal(r.zin, r.zall, 'course 20 lands in every zone'); assert.equal(r.hard, 0);
    // a thumb held still through a jump: on landing the skier is never pulled back across
    // (zones on the line toward the next gate, so the jumps go sideways)
    LANDED.place = 'line';
    for (const aim of ['thumb', 'drift']) {
      JUMPS.aim = aim; let back = 0;
      const S = newCourse(20); let take = null, landT = null, landX = 0;
      for (let i = 0; i < 60 * 300 && !S.ended; i++) {
        if (!(S.air > 0) && landT == null) steer(S, follow(S));
        for (const e of step(S, 1 / 60)) { if (e.jump) take = S.vx; if (e.land && take != null) { landT = S.time; landX = S.x; } }
        if (landT != null && S.time - landT >= 0.3) { if (take && Math.sign(S.x - landX) === -Math.sign(take) && Math.abs(S.x - landX) > 1) back++; take = null; landT = null; }
      }
      if (aim === 'thumb') assert.ok(back > 8, 'held at the old spot, it pulls back (' + back + ')'); else assert.equal(back, 0, 'drifting with you, it never pulls back');
    }
  } finally { Object.assign(JUMPS, mine); LANDED.place = place; }
});

test('cornices: Jack\'s picks; with flights by speed, a bigger drop, powder under the lip and roll-ins, every course stays clean and every roll-in can be taken', async () => {
  const { CORNICE, CORNICE_V1, newCourse, step, steer, follow, COURSES } = await import('../js/games/slalom.js');
  const mine = { ...CORNICE };
  assert.deepEqual(mine, { ...CORNICE_V1, air: 'speed', size: 1.3, below: 'powder' });
  Object.assign(CORNICE, { notch: true });
  try {
    for (let c = 1; c <= COURSES; c++) { const S = newCourse(c); for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); } assert.equal(S.falls + S.missed + (S.touched || 0), 0, 'course ' + c + ' clean on the hint line'); }
    for (const c of [18, 24]) {
      const S = newCourse(c); let roll = 0, fly = 0;
      for (let i = 0; i < 60 * 300 && !S.ended; i++) {
        let x = follow(S); const k = S.cornices.find(k => !k.used && k.notch && k.y > S.y - 1 && k.y - S.y < 28); if (k) x = k.notch.x;
        steer(S, x); for (const e of step(S, 1 / 60)) { if (e.rollin) roll++; if (e.jump && e.cornice) fly++; }
      }
      assert.equal(fly, 0, 'course ' + c + ': every roll-in taken'); assert.ok(roll >= 2); assert.equal(S.falls + S.missed, 0);
    }
  } finally { Object.assign(CORNICE, mine); }
});

test('crests: Jack\'s picks; light skis, a hop and a rock away from the arrow keep every course clean on the hint line, and going straight over costs', async () => {
  const { CRESTS, CRESTS_V1, newCourse, step, steer, follow, COURSES } = await import('../js/games/slalom.js');
  const { hideOf } = await import('../js/games/slalomcrest.js');
  const mine = { ...CRESTS };
  assert.deepEqual(mine, { ...CRESTS_V1, light: 0.6, hop: 0.45, hazard: true, air: 'speed', from: 0.6, rock: 'land' });
  try {
    for (let c = 1; c <= COURSES; c++) { const S = newCourse(c); for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); } assert.equal(S.falls + S.missed + (S.touched || 0), 0, 'course ' + c + ' clean on the hint line'); }
    // (2026-12-14: with real air over the top, following the arrow means heading its way: 10 units, not 5)
    const blind = way => { const S = newCourse(16); for (let i = 0; i < 60 * 300 && !S.ended; i++) { const g = S.gates[S.next], cr = g && S.crests.find(k => k.y > S.y - 2 && k.y < g.y && hideOf(k, S.y) > 0.5); steer(S, cr ? (way === 'arrow' ? cr.x + cr.side * 10 : S.x) : follow(S)); step(S, 1 / 60); } return S; };
    const a = blind('arrow'), s = blind('straight');
    assert.equal(a.falls + a.missed, 0, 'following the arrow blind is clean');
    assert.ok(s.falls > 0, 'straight over the top meets a rock');
  } finally { Object.assign(CRESTS, mine); }
});

test('ridges: Jack\'s picks; a crumbling edge and lanes that narrow keep every course clean on the hint line, and the edge warns a wandering thumb', async () => {
  const { RIDGES, RIDGES_V1, ridgeAt, newCourse, step, steer, follow, COURSES } = await import('../js/games/slalom.js');
  const mine = { ...RIDGES };
  assert.deepEqual(mine, { ...RIDGES_V1, taper: 0.3, edge: 1.2 });
  try {
    for (let c = 1; c <= COURSES; c++) { const S = newCourse(c); for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); } assert.equal(S.falls + S.missed + (S.touched || 0), 0, 'course ' + c + ' clean on the hint line'); }
    const r = newCourse(22).ridges[0];
    assert.ok(ridgeAt(r, r.y1).half < ridgeAt(r, r.y0).half, 'narrower at the end');
    const S = newCourse(22); let edge = 0;
    for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S) + 3 * Math.sin(S.time * 2 * Math.PI / 1.2)); for (const e of step(S, 1 / 60)) if (e.edge) edge++; }
    assert.ok(edge > 0, 'a wandering thumb feels the edge');
  } finally { Object.assign(RIDGES, mine); }
});

test('ghost: Jack\'s pick (next medal); a medal-pace ghost skis the hint line and finishes on that medal time', async () => {
  const { GHOSTS, GHOSTS_V1, paceGhost, ghostPlace, medalTime, newCourse, GHOST_STEP } = await import('../js/games/slalom.js');
  assert.deepEqual(GHOSTS, { ...GHOSTS_V1, target: 'next' });
  for (const c of [1, 13, 20, 23]) {
    const S = newCourse(c);
    for (const m of [1, 2, 3]) {
      const G = paceGhost(S, m);
      assert.equal(G.time, medalTime(S, m)); assert.equal(G.pace, m);
      assert.ok(G.x.length === G.y.length && G.x.length > 50);
      assert.ok(ghostPlace(G, 1) && ghostPlace(G, G.x.length * GHOST_STEP + 1) === null);
    }
    assert.ok(paceGhost(S, 1).x.length > paceGhost(S, 3).x.length, 'bronze pace is slower than gold');
  }
});

test('hint: Jack\'s picks (skied line, beads, 4 gates); the skied path is the line the medals come from', async () => {
  const { HINT, HINT_V1, skied, newCourse, follow, steer, step, line, passed } = await import('../js/games/slalom.js');
  assert.deepEqual(HINT, { ...HINT_V1, path: 'skied', look: 'beads' });
  for (const c of [1, 13, 17, 22, 24]) {
    const S = newCourse(c), DT = 1 / 60;
    for (let i = 0; i < 90; i++) { steer(S, follow(S)); step(S, DT); }
    const before = { x: S.x, y: S.y, t: S.time, made: S.made };
    const P = skied(S, 4);
    assert.deepEqual({ x: S.x, y: S.y, t: S.time, made: S.made }, before, 'working it out leaves the run alone');
    assert.ok(P.length > 20 && P.every((p, i) => !i || (p.y >= P[i - 1].y && p.t > P[i - 1].t)));
    // ski the line itself and compare
    let k = 0, off = 0;
    for (let i = 0; i < 60 * 30 && k < P.length; i++) {
      steer(S, follow(S)); step(S, DT);
      while (k < P.length && P[k].t <= S.time + 1e-6) { if (Math.abs(P[k].t - S.time) < 1e-6) off = Math.max(off, Math.hypot(P[k].x - S.x, P[k].y - S.y)); k++; }
    }
    assert.ok(off < 0.1, `course ${c}: skied path is the followed line (off ${off.toFixed(3)})`);
    assert.ok(!S.fall, `course ${c}: no falls on it`);
    assert.ok(line(S, 4).length > 1 && passed(S) >= 4);
  }
});

test('courses: Jack\'s picks (climb, even, build, by weekday); every order, length and shape skis clean on the hint line', async () => {
  const M = await import('../js/games/slalom.js');
  const { COURSE, COURSE_V1, newCourse, newDaily, follow, steer, step, total, courseKey, sourceOf, LENGTH_EVEN } = M;
  assert.deepEqual(COURSE_PICKED, { ...COURSE_V1, order: 'climb', length: 'even', shape: 'build', daily: 'week' });
  assert.equal(courseKey(13), 'slalom-c13');
  const ski = S => { for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); } return S; };
  try {
    for (const order of ['today', 'climb']) for (const length of ['today', 'even']) for (const shape of ['even', 'build']) {
      Object.assign(COURSE, { order, length, shape });
      for (let n = 1; n <= 24; n++) { const S = ski(newCourse(n)); assert.ok(!S.falls && !S.missed, `${order}/${length}/${shape}: course ${n} clean`); }
    }
    Object.assign(COURSE, COURSE_V1, { order: 'climb' });
    assert.deepEqual([13, 14, 15, 16, 17, 18].map(sourceOf), [17, 14, 16, 13, 15, 18], 'Black climbs, its mixed course last');
    assert.equal(sourceOf(24), 24); assert.equal(sourceOf(5), 5);
    assert.equal(courseKey(13), 'slalom-c13o', 'a new layout keeps its own best');
    Object.assign(COURSE, COURSE_V1, { length: 'even' });
    for (let n = 1; n <= 24; n++) {
      const want = [25, 27, 27, 29][Math.floor((n - 1) / 6)] + (n % 6 === 0 ? 3 : 0), t = total(ski(newCourse(n)));
      assert.ok(Math.abs(t - want) < 2, `course ${n} lasts about ${want} s (${t})`);
      assert.equal(newCourse(n).gates.length, LENGTH_EVEN.today[n]);
    }
    Object.assign(COURSE, COURSE_V1, { daily: 'week' });
    for (let d = 7; d <= 20; d++) {
      const day = 20261200 + d, S = newDaily(day);
      assert.deepEqual(newDaily(day).gates, S.gates, 'the same day, the same course');
      assert.ok(!ski(S).falls && !S.missed, `${day} clean`);
      if (M.weekdayOf(day) >= 1 && M.weekdayOf(day) <= 4) assert.ok(S.feat.every(f => ['single', 'deep', 'ice', 'tight', 'jump', 'delay'].includes(f)), 'weekdays: Green and Blue things (and gates far across) only');
    }
    // Jack's picks together: still clean, and a run opened under the old layout stays open
    Object.assign(COURSE, COURSE_PICKED);
    for (let n = 1; n <= 24; n++) { const S = ski(newCourse(n)); assert.ok(!S.falls && !S.missed, `picks: course ${n} clean`); }
    const old = { 'slalom-c7': { won: 1 }, 'slalom-c8': { won: 1 }, 'slalom-c9': { won: 1 }, 'slalom-c10': { won: 1 }, 'slalom-c11': { won: 1 }, 'slalom-c12': { won: 1 } };
    assert.ok(M.runOpen(2, n => ({}), n => old['slalom-c' + n] || {}), 'Black stays open');
    assert.ok(!M.runOpen(2, n => ({}), n => ({})));
  } finally { Object.assign(COURSE, COURSE_V1); }
});

test('scoring: Jack\'s picks (Diamond at the line\'s time, next goal, retry, challenges, goal sets, gentle start); every course challenge can be done, the medal past gold is the line\'s own time', async () => {
  const M = await import('../js/games/slalom.js');
  const { SCORE, SCORE_V1, newCourse, follow, steer, step, total, medal, medalTime, topMedal, challengeOf, challengeDone, nextGoal, openGoals, openGoalMet, COURSE } = M;
  assert.deepEqual(SCORE_PICKED, { ...SCORE_V1, past: 0, next: true, retry: true, challenge: true, goals: true, gentle: true });
  assert.equal(topMedal(), 3, 'before element 20: gold is the top');
  const ski = (S, aim = follow) => { for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, aim(S)); step(S, 1 / 60); } return S; };
  // a line that keeps out of deep snow: the challenge on deep-snow courses asks for one
  const inP = (p, x, y) => Math.abs(y - p.y) <= p.ry;
  const avoid = S => { let tx = follow(S); for (const ah of [3, 6, 9, 12]) for (const p of S.patches.filter(q => q.kind === 'deep')) { const y = S.y + ah; if (!inP(p, tx, y)) continue; const h = p.rx * Math.sqrt(Math.max(0, 1 - ((y - p.y) / p.ry) ** 2)) + 3; if (Math.abs(tx - p.x) < h) tx = tx < p.x ? p.x - h : p.x + h; } return tx; };
  const saved = { ...COURSE };
  try {
    Object.assign(SCORE, { past: 0, next: true, retry: true, challenge: true, goals: true, gentle: true });
    Object.assign(COURSE, { order: 'climb', length: 'even', shape: 'build', daily: 'week' });
    for (let n = 1; n <= 24; n++) {
      const S = ski(newCourse(n)), c = challengeOf(S);
      assert.ok(c && c.text, `course ${n} has a challenge`);
      // by the hint line, a line round deep snow, or one of a dozen late, wandering thumbs
      const late = (tau, amp, sd) => { const T = newCourse(n); let tx = T.x; for (let i = 0; i < 60 * 300 && !T.ended; i++) { tx += (follow(T) + amp * Math.sin(T.time * 2 * Math.PI / 1.3 + sd * 1.7) - tx) * Math.min(1, (1 / 60) / tau); steer(T, tx); for (const e of step(T, 1 / 60)) if (e.up) tx = T.x; } return T; };
      const people = () => [[0.18, 0], [0.18, 1.5], [0.24, 0], [0.24, 1.5], [0.3, 0], [0.3, 1.5]].some(([t, a]) => [1, 2].some(sd => challengeDone(late(t, a, sd))));
      assert.ok(challengeDone(S) || challengeDone(ski(newCourse(n), avoid)) || people(), `course ${n}: "${c.text}" can be done`);
      assert.equal(medal(S, total(S)), 4, `course ${n}: the hint line's own time earns the medal past gold`);
      assert.ok(medalTime(S, 4) < medalTime(S, 3));
    }
    const S = ski(newCourse(1));
    assert.ok(Math.abs(medalTime(S, 1) - medalTime(S, 3) - 11.5) < 0.01, 'a gentle start on course 1');
    assert.match(nextGoal(S, { medal: 3, noFalls: true }), /Next: diamond|Everything/);
    S.missed = 2; assert.match(nextGoal(S, {}), /every gate/);
    const g0 = openGoals(0); assert.equal(g0.length, 3); assert.equal(new Set(g0.map(g => g.id)).size, 3);
    assert.notDeepEqual(openGoals(1).map(g => g.text), g0.map(g => g.text), 'the next set is new');
    const O = M.newRun('open', 0, 12345); ski(O, follow);
    assert.ok(g0.some(g => openGoalMet(O, g.id, 0)), 'the hint line meets a first-level goal on the open hill');
  } finally { Object.assign(SCORE, SCORE_V1); Object.assign(COURSE, saved); }
});

test('side areas and delay gates: Jack\'s picks (on, plain, Open hill and Today\'s course too); course 25 is clean on the hint line, its delay gates far across', async () => {
  const M = await import('../js/games/slalom.js');
  const { EXTRA, EXTRA_V1, DELAY, newCourse, follow, steer, step, lastCourse, runOf, runOpen, coursesOf, allRuns, openFeatures, newDaily } = M;
  assert.deepEqual(EXTRA_PICKED, { ...EXTRA_V1, on: true });
  assert.equal(lastCourse(), 24, 'without the areas: 24 courses'); assert.equal(allRuns().length, 4);
  const ski = S => { for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); } return S; };
  try {
    EXTRA.on = true;
    M.BRIDGE.on = false; M.CAMBER.on = false; M.WALL.on = false; M.FLATS.on = false; M.SLUSH.on = false; M.POND.on = false; M.GUST.on = false;
    assert.equal(lastCourse(), 25); assert.deepEqual(allRuns().slice(4), ['Backcountry', 'Spring']);
    assert.equal(runOf(25), 4); assert.deepEqual(coursesOf(4), [25]);
    const blue = { 'slalom-c7': 1, 'slalom-c8': 1, 'slalom-c9': 1, 'slalom-c10': 1, 'slalom-c11': 1, 'slalom-c12': 1 };
    assert.ok(runOpen(4, n => ({ won: blue['slalom-c' + n] || 0, medal: blue['slalom-c' + n] || 0 }), () => ({})), 'Backcountry opens once Blue is won');
    assert.ok(!runOpen(4, () => ({}), () => ({})));
    for (const across of [1.6, 1.8, 2.0]) {
      DELAY.across = across;
      const S = ski(newCourse(25)), d = S.gates.filter(g => g.delay);
      assert.ok(!S.falls && !S.missed, `course 25 clean at across ${across}`);
      assert.ok(d.length >= 6, 'delay gates on course 25');
      const dx = g => Math.abs(g.x - S.gates[g.n - 2].x), mean = a => a.reduce((n, g) => n + dx(g), 0) / a.length;
      const plain = S.gates.filter(g => !g.delay && g.n > 2);
      assert.ok(mean(d) > 1.3 * mean(plain), `delay gates sit further across than the rest (${mean(d).toFixed(1)} vs ${mean(plain).toFixed(1)})`);
    }
    assert.ok(openFeatures(400).includes('delay'));
    let seen = false; for (let d = 1; d <= 28 && !seen; d++) seen = newDaily(20270100 + d).feat.includes('delay'); assert.ok(seen, 'Today\'s course can bring delay gates');
  } finally { Object.assign(EXTRA, EXTRA_V1); Object.assign(DELAY, M.DELAY_V1); M.BRIDGE.on = true; M.CAMBER.on = true; M.WALL.on = true; M.FLATS.on = true; M.SLUSH.on = true; M.POND.on = true; M.GUST.on = true; }
});

test('snow bridges (course 26): Jack\'s picks (on, as built); off keeps it out; on, course 26 is in Backcountry, clean on the hint line at every setting, a miss is a fall out onto the far bank', async () => {
  const M = await import('../js/games/slalom.js');
  const { EXTRA, EXTRA_V1, BRIDGE, BRIDGE_V1, COURSE, newCourse, follow, steer, step, coursesOf, lastCourse, openFeatures, creekY } = M;
  const ski = S => { for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); } return S; };
  const saved = { ...COURSE };
  try {
    EXTRA.on = true;
    assert.deepEqual({ ...BRIDGE }, { ...BRIDGE_V1, on: true }, 'Jack\'s picks');
    BRIDGE.on = false; M.CAMBER.on = false; M.WALL.on = false; M.FLATS.on = false; M.SLUSH.on = false; M.POND.on = false; M.GUST.on = false;
    assert.deepEqual(coursesOf(4), [25]); assert.ok(!openFeatures(400).includes('bridge'));
    BRIDGE.on = true;
    assert.deepEqual(coursesOf(4), [25, 26]); assert.equal(lastCourse(), 26); assert.ok(openFeatures(400).includes('bridge'));
    for (const count of [1, 2, 3]) for (const narrow of [1.6, 2, 3]) for (const off of [12, 18, 22]) for (const shape of ['even', 'build']) {
      Object.assign(BRIDGE, BRIDGE_V1, { on: true, count, narrow, off }); COURSE.shape = shape;
      const S = ski(newCourse(26));
      assert.ok(!S.falls && !S.missed, `course 26 clean (count ${count}, narrow ${narrow}, off ${off}, ${shape})`);
      assert.ok(S.creekCount >= 5, 'creeks on course 26');
      assert.ok(M.challengeDone(S) || !M.SCORE.challenge, 'the hint line takes every narrow bridge');
    }
    // straight down the middle, never steering: into a creek, then out on its far bank
    Object.assign(BRIDGE, BRIDGE_V1, { on: true });
    const S = newCourse(26), c = S.creeks[0];
    S.x = S.tx = c.bridges[0].x + 6;
    let fell = null;
    for (let i = 0; i < 60 * 30 && !fell; i++) { S.x = S.tx = c.bridges[0].x + 6; S.vx = 0; for (const e of step(S, 1 / 60)) if (e.creek) fell = e; }
    assert.ok(fell, 'off the bridge is a fall');
    for (let i = 0; i < 60 * 3 && S.down > 0; i++) step(S, 1 / 60);
    assert.ok(S.y > creekY(c, S.x) + c.h, 'up on the far bank');
  } finally { Object.assign(EXTRA, EXTRA_V1); Object.assign(BRIDGE, BRIDGE_V1, { on: true }); M.CAMBER.on = true; M.WALL.on = true; M.FLATS.on = true; M.SLUSH.on = true; M.POND.on = true; M.GUST.on = true; Object.assign(COURSE, saved); }
});

test('off-camber turns (course 27): Jack\'s picks (on); off keeps it out; on, course 27 is in Backcountry, clean on the hint line at every setting, and the tilt slides the skier out', async () => {
  const M = await import('../js/games/slalom.js');
  const { EXTRA, EXTRA_V1, CAMBER, CAMBER_V1, COURSE, newCourse, follow, steer, step, coursesOf, openFeatures } = M;
  const ski = S => { for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); } return S; };
  const saved = { ...COURSE };
  try {
    EXTRA.on = true;
    assert.deepEqual({ ...CAMBER }, { ...CAMBER_V1, on: true }, 'Jack\'s picks');
    CAMBER.on = false;
    assert.ok(!coursesOf(4).includes(27)); assert.ok(!openFeatures(400).includes('camber'));
    CAMBER.on = true;
    assert.ok(coursesOf(4).includes(27)); assert.ok(openFeatures(400).includes('camber'));
    for (const slip of [0, 30, 50]) for (const grip of [0.6, 1]) for (const size of [0.8, 1.3]) for (const width of [0.65, 1]) for (const shape of ['even', 'build']) {
      Object.assign(CAMBER, CAMBER_V1, { on: true, slip, grip, size, width }); COURSE.shape = shape;
      const S = ski(newCourse(27));
      assert.ok(!S.falls && !S.missed, `course 27 clean (slip ${slip}, grip ${grip}, size ${size}, width ${width}, ${shape})`);
      assert.ok(S.patches.filter(p => p.kind === 'camber').length >= 8, 'tilts on course 27');
    }
    // holding still on a tilt: the skis slide out, toward its low side
    Object.assign(CAMBER, CAMBER_V1, { on: true });
    const S = newCourse(27), p = S.patches.find(q => q.kind === 'camber');
    Object.assign(S, { x: p.x, y: p.y - 2, tx: p.x, vx: 0, next: S.gates.findIndex(g => g.y > p.y) });
    S.speed = 30; const x0 = S.x;
    for (let i = 0; i < 12; i++) step(S, 1 / 60);
    assert.ok((S.x - x0) * p.side > 1, 'slid out toward the low side');
  } finally { Object.assign(EXTRA, EXTRA_V1); Object.assign(CAMBER, CAMBER_V1, { on: true }); Object.assign(COURSE, saved); }
});

test('the wall (course 28): Jack\'s picks (on, round 2 as built); off keeps it out; on, course 28 is in Backcountry, clean on the hint line at every setting, and faster on the pitch', async () => {
  const M = await import('../js/games/slalom.js');
  const { EXTRA, EXTRA_V1, WALL, WALL_V1, COURSE, newCourse, follow, steer, step, coursesOf, openFeatures, onWall } = M;
  const ski = S => { let top = 0, flat = 0; for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); if (onWall(S)) top = Math.max(top, S.speed); else flat = Math.max(flat, S.speed); } return Object.assign(S, { top, flat }); };
  const saved = { ...COURSE };
  try {
    EXTRA.on = true;
    assert.deepEqual({ ...WALL }, { ...WALL_V1, on: true }, 'Jack\'s picks');
    WALL.on = false;
    assert.ok(!coursesOf(4).includes(28)); assert.ok(!openFeatures(400).includes('wall'));
    WALL.on = true; const base = {};
    assert.ok(coursesOf(4).includes(28)); assert.ok(openFeatures(400).includes('wall'));
    for (const steep of [1, 1.35, 1.6]) for (const scrub of [0.5, 0.8]) for (const swing of [1, 1.4]) for (const width of [0.9, 1]) for (const shape of ['even', 'build']) {
      Object.assign(WALL, WALL_V1, { on: true, steep, scrub, swing, width }); COURSE.shape = shape;
      const S = ski(newCourse(28));
      assert.ok(!S.falls && !S.missed, `course 28 clean (steep ${steep}, scrub ${scrub}, swing ${swing}, width ${width}, ${shape})`);
      assert.ok(S.walls.length >= 8 || S.walls.length === 0, 'walls on course 28');
      if (steep === 1) base[shape + swing + scrub + width] = S.top; else assert.ok(S.top > base[shape + swing + scrub + width] * 1.05, 'faster on the wall');
    }
  } finally { Object.assign(EXTRA, EXTRA_V1); Object.assign(WALL, WALL_V1, { on: true }); Object.assign(COURSE, saved); }
});

test('flats (course 29): Jack\'s picks (on, round 2 as built); off keeps it out; on, course 29 is in Spring, clean on the hint line at every setting, and you finish only by skating', async () => {
  const M = await import('../js/games/slalom.js');
  const { EXTRA, EXTRA_V1, FLATS, FLATS_V1, COURSE, newCourse, follow, steer, step, total, coursesOf, openFeatures, onFlat } = M;
  const ski = (S, f = follow) => { for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, f(S)); step(S, 1 / 60); } return S; };
  const saved = { ...COURSE };
  try {
    EXTRA.on = true;
    assert.deepEqual({ ...FLATS }, { ...FLATS_V1, on: true }, 'Jack\'s picks');
    FLATS.on = false;
    assert.ok(!coursesOf(5).includes(29)); assert.ok(!openFeatures(400).includes('flat'));
    FLATS.on = true;
    assert.ok(coursesOf(5).includes(29)); assert.ok(openFeatures(400).includes('flat'));
    for (const bleed of [4, 6, 8]) for (const line of [0.2, 0.5]) for (const kick of [6, 8]) for (const shape of ['even', 'build']) {
      Object.assign(FLATS, FLATS_V1, { on: true, bleed, line, kick }); COURSE.shape = shape;
      const S = ski(newCourse(29));
      assert.ok(!S.falls && !S.missed, `course 29 clean (bleed ${bleed}, line ${line}, kick ${kick}, ${shape})`);
      assert.ok(S.flats.length >= 6, 'flats on course 29');
    }
    Object.assign(FLATS, FLATS_V1, { on: true }); COURSE.shape = saved.shape;
    const skated = total(ski(newCourse(29)));
    const glide = S => { FLATS.skate = false; const v = follow(S); FLATS.skate = true; return v; };
    assert.ok(skated < 40, 'skating, the line finishes in good time');
    const S = newCourse(29); let slowest = 99;
    for (let i = 0; i < 60 * 120 && !S.ended; i++) { steer(S, glide(S)); step(S, 1 / 60); if (onFlat(S)) slowest = Math.min(slowest, S.speed); }
    assert.ok(!S.ended && slowest === 0, 'without skating a flat stops you: no finish');
    assert.ok((S.skates || []).length <= 3, 'steering alone hardly ever skates by accident');
  } finally { Object.assign(EXTRA, EXTRA_V1); Object.assign(FLATS, FLATS_V1, { on: true }); Object.assign(COURSE, saved); }
});

test('slush (course 30): Jack\'s picks (on, round 2 as built); off keeps it out; on, course 30 is in Spring, clean on the hint line without a grab, and a yanking thumb gets grabbed', async () => {
  const M = await import('../js/games/slalom.js');
  const { EXTRA, EXTRA_V1, SLUSH, SLUSH_V1, COURSE, newCourse, follow, steer, step, coursesOf, openFeatures } = M;
  const ski = (S, f = follow) => { let grabs = 0; for (let i = 0; i < 60 * 120 && !S.ended; i++) { steer(S, f(S)); for (const e of step(S, 1 / 60)) if (e.grab) grabs++; } return Object.assign(S, { grabs }); };
  const saved = { ...COURSE };
  try {
    EXTRA.on = true;
    assert.deepEqual({ ...SLUSH }, { ...SLUSH_V1, on: true }, 'Jack\'s picks');
    SLUSH.on = false;
    assert.ok(!coursesOf(5).includes(30)); assert.ok(!openFeatures(400).includes('slush'));
    SLUSH.on = true;
    assert.ok(coursesOf(5).includes(30)); assert.ok(openFeatures(400).includes('slush'));
    for (const grab of [40, 44, 50]) for (const swing of [1, 1.1]) for (const shape of ['even', 'build']) {
      Object.assign(SLUSH, SLUSH_V1, { on: true, grab, swing }); COURSE.shape = shape;
      const S = ski(newCourse(30));
      assert.ok(!S.falls && !S.missed && !S.grabs, `course 30 clean, no grab (grab ${grab}, swing ${swing}, ${shape})`);
      assert.ok(S.slush.length >= 6, 'slush on course 30');
    }
    Object.assign(SLUSH, SLUSH_V1, { on: true }); COURSE.shape = saved.shape;
    // the way the game teaches: a late thumb that, on the water, just holds still
    for (const lag of [0.2, 0.3]) {
      let t = null, held = null;
      M.POND_AIM.on = false;
      const still = S => { const f = follow(S); if (t == null) t = S.x; if (M.onPond(S) && !S.down) { if (held == null) held = t; t = held; } else { held = null; t += (f - t) / 60 / lag; } return t; };
      const S = ski(newCourse(31), S => { const v = still(S); return v; });
      M.POND_AIM.on = true;
      assert.ok(!S.sinks && !S.missed, `a still thumb on the water skims every pond and makes every gate (lag ${lag})`);
    }
    // a thumb that drifts late, then yanks back onto the line when it's 3 off
    let tx = null, cool = 0;
    const yank = S => { const f = follow(S); if (tx == null) tx = S.x; tx += (f - tx) / 60 / 0.3; if (Math.abs(f - tx) > 3 && S.time > cool) { tx = f; cool = S.time + 0.6; } return tx; };
    assert.ok(ski(newCourse(30), yank).grabs >= 3, 'yanking gets grabbed');
  } finally { Object.assign(EXTRA, EXTRA_V1); Object.assign(SLUSH, SLUSH_V1, { on: true }); Object.assign(COURSE, saved); }
});

test('slush: getting up after a fall, it leaves you alone for a moment (no fall again at once)', async () => {
  const M = await import('../js/games/slalom.js');
  const { EXTRA, EXTRA_V1, SLUSH, SLUSH_V1, newCourse, follow, steer, step } = M;
  try {
    EXTRA.on = true; SLUSH.on = true;
    let falls = 0, quick = 0;
    for (const lag of [0.3, 0.4]) for (const off of [3, 5]) {
      const S = newCourse(30); let tx = S.x, cool = 0, upAt = -9;
      for (let i = 0; i < 60 * 120 && !S.ended; i++) {
        const f = follow(S); tx += (f - tx) * Math.min(1, 1 / 60 / lag);
        if (Math.abs(f - tx) > off && S.time > cool) { tx = f; cool = S.time + 0.6; }
        steer(S, tx);
        for (const e of step(S, 1 / 60)) { if (e.up) { tx = S.x; upAt = S.time; } if (e.fall) { falls++; if (S.time - upAt < 2) quick++; } }
      }
    }
    assert.ok(falls >= 4, 'a yanking thumb does fall in slush');
    assert.equal(quick, 0, 'never down again within 2 s of getting up');
  } finally { Object.assign(EXTRA, EXTRA_V1); Object.assign(SLUSH, SLUSH_V1, { on: true }); }
});

test('pond skim (course 31): Jack\'s picks (on, as built); off keeps it out; on, course 31 is in Spring, clean on the hint line at every setting, a turning thumb sinks and wades out to the far bank', async () => {
  const M = await import('../js/games/slalom.js');
  const { EXTRA, EXTRA_V1, POND, POND_V1, COURSE, newCourse, follow, steer, step, coursesOf, openFeatures } = M;
  const ski = (S, f = follow) => { const out = []; let sinks = 0, w = null; for (let i = 0; i < 60 * 120 && !S.ended; i++) { steer(S, f(S)); for (const e of step(S, 1 / 60)) { if (e.sink) { sinks++; w = e.fall; } if (e.up && w) { out.push(S.y >= w.y1); w = null; } } } return Object.assign(S, { sinks, out }); };
  const saved = { ...COURSE };
  try {
    EXTRA.on = true;
    assert.deepEqual({ ...POND }, { ...POND_V1, on: true, line: 0.25 }, 'Jack\'s picks');
    POND.on = false;
    assert.ok(!coursesOf(5).includes(31)); assert.ok(!openFeatures(400).includes('pond'));
    POND.on = true;
    assert.ok(coursesOf(5).includes(31)); assert.ok(openFeatures(400).includes('pond'));
    for (const len of [0.5, 0.55, 0.6]) for (const edge of [0.3, 0.4, 0.5]) for (const line of [0.25]) for (const shape of ['even', 'build']) {
      Object.assign(POND, POND_V1, { on: true, len, edge, line }); COURSE.shape = shape;
      const S = ski(newCourse(31));
      assert.ok(!S.falls && !S.missed && !S.sinks, `course 31 clean, no sinking (len ${len}, edge ${edge}, line ${line}, ${shape})`);
      assert.ok(S.ponds.length >= 6 && S.ponds.some(w => w.finale), 'ponds on course 31, and one before the finish');
    }
    Object.assign(POND, POND_V1, { on: true, finale: false });
    assert.ok(!newCourse(31).ponds.some(w => w.finale), 'finale off: no pond in the runout');
    Object.assign(POND, POND_V1, { on: true, line: 0.25 }); COURSE.shape = saved.shape;
    // a thumb that drifts late, then yanks back onto the line when it's 3 off
    let tx = null, cool = 0;
    const yank = S => { const f = follow(S); if (tx == null) tx = S.x; tx += (f - tx) / 60 / 0.3; if (Math.abs(f - tx) > 3 && S.time > cool) { tx = f; cool = S.time + 0.6; } return tx; };
    M.POND_AIM.on = false;   // (the thumb steers for the gate, not the hint's line)
    POND.line = 0.5;         // (gates further across, so it has to turn on the water)
    const S = ski(newCourse(31), yank);
    assert.ok(S.sinks >= 2, 'turning on the water sinks you');
    assert.ok(S.out.length && S.out.every(Boolean), 'and you get up on the far bank');
    assert.ok(S.pondHelp != null && S.sunk === S.sinks, 'after a sink, the lane of floats shows the way across');
  } finally { M.POND_AIM.on = true; Object.assign(EXTRA, EXTRA_V1); Object.assign(POND, POND_V1, { on: true, line: 0.25 }); Object.assign(COURSE, saved); }
});

test('top bar (element 21): Jack\'s picks (goal, flash, strip with pace, dots); the old bar still works; goal names the next medal, a miss flashes +3 s, seconds clock, dots for chances, the strip', async () => {
  const M = await import('../js/games/slalom.js');
  const { TOPBAR, TOPBAR_V1, topItems, stripOf, newCourse, newRun, step, steer, follow, medalTime, fmtRun } = M;
  try {
    assert.deepEqual({ ...TOPBAR }, { ...TOPBAR_V1, items: 'goal', flash: true, strip: true, pace: true, chances: 'dots' }, 'Jack\'s picks');
    Object.assign(TOPBAR, TOPBAR_V1);
    const S = newCourse(1);
    for (let i = 0; i < 60 * 3; i++) { steer(S, follow(S)); step(S, 1 / 60); }
    const today = topItems(S, {});
    assert.deepEqual(today.map(i => i[0]), ['Gate', 'Missed', 'Time']);
    assert.equal(today[2][1], fmtRun(Math.floor(M.total(S) * 10) / 10).slice(0, -1));
    Object.assign(TOPBAR, { items: 'goal', flash: true, clock: 'seconds' });
    const goal = topItems(S, { medal: 1 });
    assert.deepEqual(goal.map(i => i[0]), ['Gate', 'Time', 'For silver']);   // what the time is for (wording, 2026-12-14)
    assert.equal(goal[2][1], fmtRun(medalTime(S, 2)).slice(0, -1));
    assert.match(goal[1][1], /^\d:\d\d$/, 'whole seconds while running');
    assert.equal(topItems(S, { medal: M.topMedal() - 1 })[2][0], 'For ' + (M.topMedal() === 4 ? 'Diamond' : M.MEDALS[M.topMedal()].toLowerCase()), 'the last medal still to win');
    assert.equal(topItems(S, { medal: M.topMedal(), bestTime: 21.37 })[2][1], '0:21.3');
    assert.equal(topItems(S, {}, S.time - 0.5)[1][1], `+${M.PENALTY} s`, 'a miss shows as +3 s for a moment');
    assert.notEqual(topItems(S, {}, S.time - 2)[1][1], `+${M.PENALTY} s`);
    Object.assign(TOPBAR, { chances: 'dots' });
    const O = newRun('open', 0, 3);
    assert.equal(topItems(O, {}, null, 12)[1][1], '\u25cf\u25cf\u25cf');
    assert.equal(stripOf(S), null, 'no strip unless picked');
    Object.assign(TOPBAR, { strip: true, pace: true });
    const st = stripOf(S, S.y + 5);
    assert.ok(st.at > 0 && st.at < 1 && st.gates.length === S.gates.length && st.pace > st.at);
  } finally { Object.assign(TOPBAR, TOPBAR_V1, { items: 'goal', flash: true, strip: true, pace: true, chances: 'dots' }); }
});

test('start and finish cards (element 22): Jack\'s picks; goal chips, where the new thing is, splits', async () => {
  const M = await import('../js/games/slalom.js');
  const { CARDS, CARDS_V1, goalChips, thingY, splitsOf, newCourse, medalTime, fmtRun, CEREMONY, CEREMONY_READ, atOf } = M;
  assert.deepEqual({ ...CEREMONY }, { ...CEREMONY_READ, ladder: 'graded', diamond: 'velvet', dsound: 'crown', dpace: 'still' }, 'the medal moment: Jack\'s picks');
  const lands = [1, 2, 3, 4].map(m => atOf(m).medal), rings = [1, 2, 3, 4].map(m => atOf(m).chips);
  for (let m = 1; m < 4; m++) { assert.ok(lands[m] >= lands[m - 1], 'a better medal never lands sooner'); assert.ok(rings[m] > rings[m - 1], 'and holds the stage longer before the goals ring'); }
  assert.deepEqual({ ...CARDS }, { ...CARDS_V1, start: 'picture', chips: true, finish: 'clean', splits: false, ladder: true }, 'Jack\'s picks (splits taken off again, his ask; the medal ladder, 2026-12-14)');
  // the ladder: Diamond on top, your run in its place, the next medal you don't hold ringed
  M.SCORE.past = 0;
  try {
    const T = newCourse(5), g = medalTime(T, 3), sv = medalTime(T, 2);
    T.ended = true; T.time = (g + sv) / 2; T.missed = 0; T.falls = 0; T.bonus = 0;
    const L = M.ladderOf(T, { medal: 2 });
    assert.deepEqual(L.rungs.map(q => q.m), [4, 3, 2, 1]);
    assert.deepEqual(L.rungs.map(q => q.held), [false, false, true, true]);
    assert.deepEqual(L.rungs.map(q => q.next), [false, true, false, false]);
    assert.equal(L.you.at, 2, 'between gold and silver');
    assert.match(L.rungs[1].need, /^\d+\.\d\d s faster$/);
    T.time = medalTime(T, 4) - 0.2; T.falls = 1;
    const D = M.ladderOf(T, { medal: 3 });
    assert.equal(D.you.at, 0, 'faster than Diamond');
    assert.equal(D.rungs[0].need, 'Fast enough: now every gate, no falls');
    assert.equal(D.you.note, '1 fall');
  } finally { M.SCORE.past = null; }
  const S = newCourse(13);
  const c = goalChips(S, { allGates: true, medal: 2 });
  assert.deepEqual(c.slice(0, 3).map(q => q.done), [true, false, false]);
  assert.equal(c[2].text, 'Gold ' + fmtRun(medalTime(S, 3)).slice(0, -1));
  for (const n of [13, 20, 26, 29, 31]) { const T = newCourse(n), y = thingY(T); assert.ok(y > 20 && y < T.finish, `course ${n}: its new thing is on the course (${y})`); }
  const sp = splitsOf([0.1, 0.3, null, 0.2, 0.9, 1.2, 1.1]);
  assert.deepEqual(sp.d, [0.1, 0.2, null, -0.1, 0.7, 0.3, -0.1]);
  assert.deepEqual(sp.worst, { from: 4, to: 6, lost: 0.9 });
  assert.equal(splitsOf([0.05, 0.1, 0.12]).worst, null, 'no stretch named when little was lost');
});

// Element: a graceful skier (2026-12-13). GRACE_V1 is the skier as through 0.55.0.
test('grace: Jack picked my read; it glides, swings, folds and flows', async () => {
  const { GRACE, GRACE_V1, GRACE_READ, GRACE_PICK, setGrace } = await import('../js/games/slalomskier.js');
  assert.deepEqual(GRACE, { ...GRACE_READ, flow: 'hair' });   // the scarf off (Jack, 2026-12-14)
  assert.deepEqual(GRACE_PICK, GRACE);
  assert.deepEqual({ flow: GRACE.flow, color: GRACE.color, lean: GRACE.lean, poles: GRACE.poles, tuck: GRACE.tuck, rise: GRACE.rise, react: GRACE.react }, { flow: 'hair', color: '#d9822b', lean: 'glide', poles: 'swing', tuck: 'fold', rise: 0.5, react: 'all' });
  assert.equal(GRACE_V1.flow, 'none');
  try {
    // a carving run: the body's lean never jumps from frame to frame, and crosses the middle
    const st = skierState(), S = { time: 0, vx: 0, speed: 50, down: 0, air: 0, x: 50, y: 0 };
    let last = null, most = 0, crossed = 0, tipMove = 0, lastTips = null;
    for (let t = 0; t <= 4; t += 1 / 60) {
      S.time = t; S.vx = 30 * Math.sin(2 * Math.PI * t / 1.6); S.x += S.vx / 60; S.y += S.speed / 60;
      skierStep(S, st);
      if (last != null) { most = Math.max(most, Math.abs(st.ln - last)); if (Math.sign(st.ln) !== Math.sign(last)) crossed++; }
      if (lastTips && st.tips) for (let i = 0; i < 2; i++) tipMove = Math.max(tipMove, Math.hypot(st.tips[i][0] - lastTips[i][0], st.tips[i][1] - lastTips[i][1]));
      last = st.ln; lastTips = st.tips && st.tips.map(p => [...p]);
    }
    assert.ok(most < 0.15, `lean moves at most ${most.toFixed(3)} a frame`);
    assert.ok(crossed >= 4, 'leans one way, then the other');
    assert.ok(tipMove < 2.2, `pole tips glide (at most ${tipMove.toFixed(2)} units a frame)`);
    // the scarf streams out behind (uphill) at speed, and droops shorter when slow
    const end = st.rope[st.rope.length - 1], root = st.rope[0];
    assert.ok(end[1] < root[1] - 3, 'trails up the hill, behind the skier');
    const reach = () => Math.hypot(st.rope.at(-1)[0] - st.rope[0][0], st.rope.at(-1)[1] - st.rope[0][1]);
    const fast = reach();
    S.speed = 4; S.vx = 0;
    for (let t = 0; t < 2; t += 1 / 60) { S.time += 1 / 60; S.y += S.speed / 60; skierStep(S, st); }
    assert.ok(reach() < fast * 0.7, 'droops when slow');
    // every way draws, up or down, folding or fading
    const calls = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
    for (const flow of ['none', 'scarf', 'tassel', 'ponytail', 'braid', 'hair']) for (const tuck of ['fade', 'fold']) for (const down of [false, true]) for (const mix of [0, 0.5, 1]) {
      setGrace({ ...GRACE_READ, flow, tuck }); st.mix = mix;
      drawSkier(calls, 5, { vx: 12, speed: 30, down, lift: 0.3, time: S.time, st, fall: down ? { hard: true, dx: 1 } : null, p: 0.3, back: { x: 0, y: -4 } });
    }
  } finally { setGrace(GRACE_PICK); }
});
