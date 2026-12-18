// Slalom's skier, how the thumb steers, and how each kind of thing on the hill plays.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SKIER, GRACE, setGrace, skierStep, skierState, drawSkier } from '../js/games/slalomskier.js';
import * as M from '../js/games/slalom.js';
const { STEER, STEERED, TUNE, TUNED, newCourse, step, steer, follow, total, lastCourse } = M;

// ski a run on the hint line (or on aim), at 60 frames a second
const ski = (S, aim = follow, secs = 300) => { for (let i = 0; i < 60 * secs && !S.ended; i++) { steer(S, aim(S)); step(S, 1 / 60); } return S; };
// a drawing context that takes every call
const pen = () => new Proxy({}, { get: (t, k) => ['createLinearGradient', 'createRadialGradient'].includes(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : t[k] || (() => {}), set: (t, k, v) => { t[k] = v; return true; } });
// a thumb that drifts late, then yanks back onto the line when it's 3 off
const yanker = (lag = 0.3, off = 3) => { let tx = null, cool = 0; return S => { const f = follow(S); if (tx == null) tx = S.x; tx += (f - tx) / 60 / lag; if (Math.abs(f - tx) > off && S.time > cool) { tx = f; cool = S.time + 0.6; } return tx; }; };
// the course each thing is first met on (the runs climb, so these are not the courses' first numbers)
const ON = { berm: 13, crest: 15, moguls: 16, fork: 17, mixed: 18, chute: 20, landing: 21, ridge: 23, all: 24 };
// mechanics at every setting, on the shapes as through 0.15.0 (the natural shapes at the game's
// own settings: tests/slalomnature.test.mjs)
// (as through 0.15.0's shapes, and 0.26.0's physics: REAL, slalomreal.js)
const old = fn => { M.setNature({ on: false }); const r = JSON.parse(JSON.stringify(M.REAL)); M.resetReal(M.REAL_V1); try { return fn(); } finally { M.setNature({ on: true }); M.resetReal(r); } };
// try fn with some dials changed, then put them back
const withDials = (o, dials, fn) => { const keep = { ...o }; Object.assign(o, dials); try { return fn(); } finally { for (const k of Object.keys(o)) delete o[k]; Object.assign(o, keep); } };

test('the skier and steering are as Jack picked', () => {
  assert.deepEqual(SKIER, { jacket: '#5e3557', helmet: '#c9a55b', size: 1, heading: 1, counter: 0.5, lean: 0.35, shoulders: 1.95, hips: 1.5 });
  assert.equal(STEER.mode, 'move');
  assert.equal(STEER.ratio, 1.4);
  assert.deepEqual(STEERED, STEER);
  // the feel is unchanged, so medal times are too
  assert.deepEqual({ follow: TUNE.follow, carve: TUNE.carve, maxv: TUNE.maxv, scrub: TUNE.scrub }, { follow: 7, carve: 300, maxv: 70, scrub: 0.22 });
  assert.deepEqual(TUNE, TUNED);
});

test('each thing is on the course named for it', () => {
  const S = c => newCourse(c);
  assert.ok(S(ON.berm).patches.some(p => p.kind === 'berm'));
  assert.ok(S(ON.crest).crests.length >= 8);
  assert.ok(S(ON.moguls).patches.some(p => p.kind === 'moguls'));
  assert.ok(S(ON.fork).gates.filter(g => g.alt).length >= 8);
  assert.ok(S(ON.chute).obs.some(o => o.lane === 2), 'a chute has a second row behind');
  assert.ok(S(ON.landing).ramps.filter(r => r.zone).length >= 10);
  assert.ok(S(ON.ridge).ridges.length >= 8);
});

test('every course is clean on the hint line: no falls, no misses, no flag touched', () => {
  assert.equal(lastCourse(), 32);
  for (let c = 1; c <= lastCourse(); c++) {
    const S = ski(newCourse(c));
    assert.ok(S.ended, 'course ' + c + ' finishes');
    assert.equal(S.falls + S.missed, 0, 'course ' + c + ' clean on the hint line');
  }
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


test('the skier draws without error, standing, down, tucked and between', () => {
  const st = skierState();
  for (const down of [false, true]) for (const mix of [0, 0.5, 1]) {
    st.mix = mix; st.side = 1; st.plant = { side: 1, at: 0 };
    drawSkier(pen(), 5, { vx: 12, speed: 30, down, lift: 0.3, time: 0.1, st, fall: down ? { hard: true, dx: 1 } : null, p: 0.3, back: { x: 0, y: -4 } });
  }
});

test('the drawing dials are as tuned', async () => {
  const { GATES, FLAG, WOODS, LIFT, LIGHT, LIFE } = await import('../js/games/slalomart.js');
  const { GROUND } = await import('../js/games/slalomsnow.js');
  assert.deepEqual(GATES, { size: 1.35, after: 0.45 });
  assert.deepEqual(FLAG, { wind: 1 });
  assert.deepEqual(WOODS, { spread: 1.5 });
  assert.deepEqual(LIFT, { riders: 0.65, gap: 70, speed: 4, pad: '#d9822b', scale: 2.8 });
  assert.deepEqual(GROUND, { light: 0.5, sparkle: 0.3, depth: 0.6, relief: 1 });   // (relief: round 3 of nature's shapes)
  assert.deepEqual(LIGHT, { reach: 1, lantern: 1.2, dark: 1, res: 1 });
  assert.equal(LIFE.sprayAmt, 1);
});

test('a bigger drawn pine is bigger to hit', () => {
  const rs = [0, 7, 13, 21, 33, 48].map(x => M.hitRadius({ kind: 'tree', x, y: 100, r: 3.2 }));
  assert.ok(Math.max(...rs) > 3.4 && Math.min(...rs) < 3.0, rs.join(' '));
});

test('lift line: towers evenly spaced and each passed out wide', () => {
  const S = newCourse(4), ys = S.obs.filter(o => o.kind === 'tower').map(o => o.y);
  assert.ok(ys.length >= 8);
  const gaps = ys.slice(1).map((y, i) => y - ys[i]);
  assert.ok(Math.max(...gaps) - Math.min(...gaps) < 0.3, 'even spacing');
  for (const y of ys) {
    const g = S.gates.find(g => Math.abs(g.y - y) < 0.2);
    assert.ok(g && Math.abs(g.x - 50) - g.w / 2 > 7, 'the gate level with each tower swings out wide');
  }
  assert.equal(M.GHOST_V[4], 3, 'course 4 relaid, so its ghost starts over');
});

test('snow: tracks smear only where the turn is sharp, and the ground draws', async () => {
  const { tracks, ground } = await import('../js/games/slalomsnow.js');
  const widths = [];
  const g = new Proxy({}, { get: (t, k) => k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : t[k] || (() => {}), set: (t, k, v) => { if (k === 'lineWidth') widths.push(v); t[k] = v; return true; } });
  const id = v => v;
  const straight = Array.from({ length: 20 }, (_, i) => ({ x: 50, y: i * 1.5 }));
  widths.length = 0; tracks(g, 1, straight, { x: 50, y: 30 }, 0, id, id);
  assert.ok(widths.every(w => w < 1), 'carving: thin lines only');
  const zig = Array.from({ length: 20 }, (_, i) => ({ x: 50 + (i % 4 < 2 ? 0 : 3), y: i * 1.5 }));
  widths.length = 0; tracks(g, 1, zig, { x: 50, y: 30 }, 0, id, id);
  assert.ok(widths.some(w => w > 2), 'skidding: a broad band');
  ground(g, { w: 390, h: 700 }, 100, 280, x => x * 3.9, y => (y - 100) * 3.9, 3.9, 2, () => 0.5);
});

test('every course draws: lit, deep snow, ice, moguls, the far areas', async () => {
  const { drawScene } = await import('../js/games/slalomart.js');
  assert.deepEqual([TUNE.deepCarve, TUNE.iceCarve, TUNE.iceFast, TUNE.deep], [0.7, 0.45, 1.16, 0.55]);
  for (let c = 1; c <= lastCourse(); c++) {
    const S = newCourse(c);
    for (let i = 0; i < 60 * 200 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); if (i % 300 === 90) drawScene(pen(), { w: 390, h: 700, dpr: 1, unit: 3.9 }, S, { x: S.x, y: S.y, trail: [{ x: S.x, y: S.y - 3 }, { x: S.x + 1, y: S.y - 1.5 }] }); }
  }
});

test('moguls: a field has gaps to turn in, the hint goes through them, and moguls cost time', () => {
  const { MOGULS, bumpAt, heightAt, line } = M;
  assert.deepEqual(MOGULS, { size: 14, turn: 0.35, push: 400, jolt: 18, flow: 0.12, offline: 3, wobble: 0.12, build: 0.5 });
  // (the stamped rows, as through 0.15.0; NATURE bends them: tests/slalomnature.test.mjs)
  M.setNature({ on: false });
  assert.ok(bumpAt(50, 7) > 0.99, 'a mound top at the middle of an even row');
  assert.ok(bumpAt(57, 7) < 0.2, 'a gap beside it');
  assert.ok(bumpAt(57, 21) > 0.99, 'the next row is staggered by half');
  M.setNature({ on: true });
  const run = () => { const S = newCourse(ON.moguls); let turns = 0, dir = 0, flows = 0; for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); for (const e of step(S, 1 / 60)) if (e.flow) flows++; const d = Math.abs(S.vx) > 8 ? Math.sign(S.vx) : 0; if (d && d !== dir) { if (dir) turns++; dir = d; } } return { t: S.time, turns, flows, gates: S.gates.length }; };
  const flat = withDials(MOGULS, { push: 0, jolt: 0 }, run), g = run();
  assert.ok(g.t > flat.t + 0.5, `moguls cost time (${(g.t - flat.t).toFixed(2)} s)`);
  assert.ok(g.turns <= g.gates + 4, 'the way through turns at the gates, not at every mound (a thumb can follow it)');
  assert.ok(g.flows >= 1, 'the hint line reaches flow in the long field');
  const S = newCourse(ON.moguls); S.y = 400; S.next = S.gates.findIndex(g => g.y > 400); S.x = S.gates[S.next - 1].x;
  assert.ok(line(S, 2).length >= 4, 'the hint line bends through the field');
  // gates on a mound, and fields that build
  assert.equal(withDials(MOGULS, { offline: 0 }, () => newCourse(ON.moguls).gates.filter(g => g.mound).length), 0, 'no gate on a mound when off');
  const S13 = newCourse(ON.moguls);
  assert.ok(S13.gates.filter(g => g.mound).length >= 3, 'every third gate in the field sits on a mound');
  M.setNature({ on: false });
  const f = S13.patches.find(p => p.kind === 'moguls'), even = y => 28 * Math.round((y - 7) / 28) + 7;   // a row with a mound top at x 50
  const top = heightAt(S13, 50, even(f.y - f.ry + 20)), bottom = heightAt(S13, 50, even(f.y + f.ry - 20));
  M.setNature({ on: true });
  assert.ok(top < 0.65 && bottom > 0.9, 'mounds small at the top of a field, full size at the bottom');
});

test('banked turns: the hint line rides them', () => {
  assert.deepEqual(M.BERM, { bank: 60, sling: 0.5 });
  assert.equal(M.BANK.ride, 6);
  const S = newCourse(ON.berm); let on = 0;
  for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); if (M.under(S) === 'berm') on += 1 / 60; }
  assert.ok(on > 3, 'on the banks for ' + on.toFixed(1) + ' s');
});

test('forks and chutes: every way is clean and the narrow way is quickest', () => {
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
  for (const c of [ON.fork, ON.mixed, ON.all]) for (const way of ['narrow', 'alt', 'mid']) assert.equal(ride(c, way).bad, 0, `course ${c} the ${way} way is clean`);
  // (course 18's wide way met a rock after a closed gate, and a crest's rock after a fork: fixed 2026-12-15)
  for (const c of [ON.mixed, ON.all]) assert.equal(ride(c, 'wide').bad, 0, `course ${c} the wide way every time is clean`);
  assert.ok(ride(ON.fork, 'narrow').t < ride(ON.fork, 'alt').t, 'the narrow way is quicker than the wide');
});

test('jumps: the hint line lands in every zone, and a still thumb is never pulled back across on landing', () => {
  let zin = 0, hard = 0;
  const S = newCourse(ON.landing);
  for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); for (const e of step(S, 1 / 60)) { if (e.land && e.zone) zin++; if (e.land && e.hard) hard++; } }
  const zall = newCourse(ON.landing).ramps.filter(r => r.zone).length;
  assert.ok(zall >= 10); assert.equal(zin, zall, 'the landings course lands in every zone'); assert.equal(hard, 0);
  // a thumb held still through a jump
  const T = newCourse(ON.landing); let take = null, landT = null, landX = 0, back = 0;
  for (let i = 0; i < 60 * 300 && !T.ended; i++) {
    if (!(T.air > 0) && landT == null) steer(T, follow(T));
    for (const e of step(T, 1 / 60)) { if (e.jump) take = T.vx; if (e.land && take != null) { landT = T.time; landX = T.x; } }
    if (landT != null && T.time - landT >= 0.3) { if (take && Math.sign(T.x - landX) === -Math.sign(take) && Math.abs(T.x - landX) > 1) back++; take = null; landT = null; }
  }
  assert.equal(back, 0, 'drifting with you, it never pulls back');
});

test('crests: following the arrow over a blind top is clean, and going straight over meets a rock', async () => {
  const { hideOf } = await import('../js/games/slalomcrest.js');
  // (with real air over the top, following the arrow means heading its way: about 10 units, not 5)
  const blind = way => ski(newCourse(ON.crest), S => { const g = S.gates[S.next], cr = g && S.crests.find(k => k.y > S.y - 2 && k.y < g.y && hideOf(k, S.y) > 0.5); return cr ? (way === 'straight' ? S.x : cr.x + cr.side * way) : follow(S); });
  const a = [8, 9, 10, 11, 12].map(d => blind(d)), s = blind('straight');
  assert.ok(a.every(S => S.falls + S.missed === 0), 'following the arrow blind is clean');
  assert.ok(s.falls > 0, 'straight over the top meets a rock');
});

test('ridges: lanes narrow, and the crumbling edge warns a wandering thumb', () => {
  const r = newCourse(ON.ridge).ridges[0];
  assert.ok(M.ridgeAt(r, r.y1).half < M.ridgeAt(r, r.y0).half, 'narrower at the end');
  const S = newCourse(ON.ridge); let edge = 0;
  for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S) + 3 * Math.sin(S.time * 2 * Math.PI / 1.2)); for (const e of step(S, 1 / 60)) if (e.edge) edge++; }
  assert.ok(edge > 0, 'a wandering thumb feels the edge');
});

test('ghost: a medal-pace ghost skis the hint line and finishes on that medal time', () => {
  const { paceGhost, ghostPlace, medalTime, GHOST_STEP } = M;
  for (const c of [1, ON.moguls, ON.landing, 19]) {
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

test('hint: the skied path, 4 gates ahead, is the line the medals come from', () => {
  const { skied, line, passed } = M;
  assert.deepEqual(M.HINT, { reach: 4 });
  for (const c of [1, ON.moguls, ON.berm, ON.ridge, ON.all]) {
    const S = newCourse(c), DT = 1 / 60;
    for (let i = 0; i < 90; i++) { steer(S, follow(S)); step(S, DT); }
    const before = { x: S.x, y: S.y, t: S.time, made: S.made };
    const P = skied(S, 4);
    assert.deepEqual({ x: S.x, y: S.y, t: S.time, made: S.made }, before, 'working it out leaves the run alone');
    assert.ok(P.length > 20 && P.every((p, i) => !i || (p.y >= P[i - 1].y && p.t > P[i - 1].t)));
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

test('courses: each run climbs, lengths are even, and Today\'s course is the same all day', () => {
  const { courseKey, sourceOf, LENGTH, newDaily } = M;
  assert.deepEqual([13, 14, 15, 16, 17, 18].map(sourceOf), [17, 14, 16, 13, 15, 18], 'Black climbs, its mixed course last');
  assert.equal(sourceOf(24), 24); assert.equal(sourceOf(5), 5);
  assert.equal(courseKey(13), 'slalom-c13olq', 'the layout tag keeps saved bests with their layout');
  assert.equal(courseKey(1), 'slalom-c1lq');
  for (let n = 1; n <= 24; n++) {
    const want = [25, 27, 27, 29][Math.floor((n - 1) / 6)] + (n % 6 === 0 ? 3 : 0), t = total(ski(newCourse(n)));
    // (within 3 s: the hill's own steeps and rollovers, REAL.pitch, put The Summit 2.6 s over)
    assert.ok(Math.abs(t - want) < 3, `course ${n} lasts about ${want} s (${t})`);
    assert.equal(newCourse(n).gates.length, LENGTH[n]);
  }
  for (let d = 7; d <= 20; d++) {
    const day = 20261200 + d, S = newDaily(day);
    assert.deepEqual(newDaily(day).gates, S.gates, 'the same day, the same course');
    assert.ok(!ski(S).falls && !S.missed, `${day} clean`);
  }
  const old = { 'slalom-c7': { won: 1 }, 'slalom-c8': { won: 1 }, 'slalom-c9': { won: 1 }, 'slalom-c10': { won: 1 }, 'slalom-c11': { won: 1 }, 'slalom-c12': { won: 1 } };
  assert.ok(M.runOpen(2, n => ({}), n => old['slalom-c' + n] || {}), 'a run opened under the old layout stays open');
  assert.ok(!M.runOpen(2, n => ({}), n => ({})));
});

test('scoring: every course challenge can be done, the hint line wins gold, a gentle start, goals', () => {
  const { medal, medalTime, challengeOf, challengeDone, nextGoal, openGoals, openGoalMet } = M;
  assert.equal(M.topMedal(), 4);
  // a line that keeps out of deep snow: the challenge on deep-snow courses asks for one
  // (round each drift's own outline: NATURE lobes and turns them)
  const span = (p, y) => { let lo = null, hi = null; for (let x = p.x - p.rx * 2; x <= p.x + p.rx * 2; x += 0.5) if (M.inPatch(p, x, y)) { if (lo == null) lo = x; hi = x; } return lo == null ? null : [lo - 3, hi + 3]; };
  const avoid = S => { let tx = follow(S); for (const ah of [3, 6, 9, 12]) for (const p of S.patches.filter(q => q.kind === 'deep')) { const y = S.y + ah, sp = span(p, y); if (!sp || tx < sp[0] || tx > sp[1]) continue; tx = tx - sp[0] < sp[1] - tx ? sp[0] : sp[1]; } return tx; };
  for (let n = 1; n <= 24; n++) {
    const S = ski(newCourse(n)), c = challengeOf(S);
    assert.ok(c && c.text, `course ${n} has a challenge`);
    // by the hint line, a line round deep snow, or one of a dozen late, wandering thumbs
    const late = (tau, amp, sd) => { const T = newCourse(n); let tx = T.x; for (let i = 0; i < 60 * 300 && !T.ended; i++) { tx += (follow(T) + amp * Math.sin(T.time * 2 * Math.PI / 1.3 + sd * 1.7) - tx) * Math.min(1, (1 / 60) / tau); steer(T, tx); for (const e of step(T, 1 / 60)) if (e.up) tx = T.x; } return T; };
    const people = () => [[0.18, 0], [0.18, 1.5], [0.24, 0], [0.24, 1.5], [0.3, 0], [0.3, 1.5]].some(([t, a]) => [1, 2].some(sd => challengeDone(late(t, a, sd))));
    assert.ok(challengeDone(S) || challengeDone(ski(newCourse(n), avoid)) || people(), `course ${n}: "${c.text}" can be done`);
    // (Diamond is the setter's fastest line, sometimes quicker than the hint line: tests/slalomsetter.test.mjs)
    assert.ok(medal(S, total(S)) >= 3, `course ${n}: the hint line's own time earns gold or better`);
    assert.ok(medalTime(S, 4) < medalTime(S, 3));
  }
  const S = ski(newCourse(1));
  assert.ok(Math.abs(medalTime(S, 1) - medalTime(S, 3) - 11.5) < 0.01, 'a gentle start on course 1');
  assert.match(nextGoal(S, { medal: 3, noFalls: true }), /from Diamond|You’ve won everything/);
  S.missed = 2; assert.match(nextGoal(S, {}), /every gate/);
  const g0 = openGoals(0); assert.equal(g0.length, 3); assert.equal(new Set(g0.map(g => g.id)).size, 3);
  assert.notDeepEqual(openGoals(1).map(g => g.text), g0.map(g => g.text), 'the next set is new');
  const O = ski(M.newRun('open', 0, 12345));
  assert.ok(g0.some(g => openGoalMet(O, g.id, 0)), 'the hint line meets a first-level goal on the open hill');
});

test('Backcountry and Spring: their courses, how they open, delay gates far across', () => {
  const { DELAY, runOf, runOpen, coursesOf, allRuns, openFeatures, newDaily } = M;
  assert.deepEqual(allRuns(), ['Green', 'Blue', 'Black', 'Double black', 'Backcountry', 'Spring']);
  assert.deepEqual(coursesOf(4), [25, 26, 27, 28, 32]); assert.deepEqual(coursesOf(5), [29, 30, 31]);
  assert.equal(runOf(25), 4); assert.equal(runOf(31), 5);
  const blue = { 'slalom-c7': 1, 'slalom-c8': 1, 'slalom-c9': 1, 'slalom-c10': 1, 'slalom-c11': 1, 'slalom-c12': 1 };
  assert.ok(runOpen(4, n => ({ won: blue['slalom-c' + n] || 0, medal: blue['slalom-c' + n] || 0 }), () => ({})), 'Backcountry opens once Blue is won');
  assert.ok(!runOpen(4, () => ({}), () => ({})));
  for (const f of ['delay', 'bridge', 'camber', 'wall', 'flat', 'slush', 'pond']) assert.ok(openFeatures(400).includes(f), f + ' on the Open hill');
  assert.deepEqual(DELAY, { across: 1.8, gap: 1.15 });
  for (const across of [1.6, 1.8, 2.0]) withDials(DELAY, { across }, () => {
    const S = ski(newCourse(25)), d = S.gates.filter(g => g.delay);
    assert.ok(!S.falls && !S.missed, `course 25 clean at across ${across}`);
    assert.ok(d.length >= 6, 'delay gates on course 25');
    const dx = g => Math.abs(g.x - S.gates[g.n - 2].x), mean = a => a.reduce((n, g) => n + dx(g), 0) / a.length;
    const plain = S.gates.filter(g => !g.delay && g.n > 2);
    assert.ok(mean(d) > 1.3 * mean(plain), `delay gates sit further across than the rest (${mean(d).toFixed(1)} vs ${mean(plain).toFixed(1)})`);
  });
  let seen = false; for (let d = 1; d <= 28 && !seen; d++) seen = newDaily(20270100 + d).feat.includes('delay'); assert.ok(seen, 'Today\'s course can bring delay gates');
});

test('snow bridges (course 26): clean on the hint line at every setting; a miss is a fall out onto the far bank', () => {
  const { BRIDGE, creekY } = M;
  assert.deepEqual(BRIDGE, { count: 2, narrow: 2, wide: 4.5, off: 16, soft: 0.4 });
  for (const count of [1, 2, 3]) for (const narrow of [1.6, 2, 3]) for (const off of [12, 18, 22]) withDials(BRIDGE, { count, narrow, off }, () => {
    const S = ski(newCourse(26));
    assert.ok(!S.falls && !S.missed, `course 26 clean (count ${count}, narrow ${narrow}, off ${off})`);
    assert.ok(S.creekCount >= 5, 'creeks on course 26');
    assert.ok(M.challengeDone(S), 'the hint line takes every narrow bridge');
  });
  // straight down beside a bridge, never steering: into a creek, then out on its far bank
  const S = newCourse(26), c = S.creeks[0];
  let fell = null;
  for (let i = 0; i < 60 * 30 && !fell; i++) { S.x = S.tx = c.bridges[0].x + 6; S.vx = 0; for (const e of step(S, 1 / 60)) if (e.creek) fell = e; }
  assert.ok(fell, 'off the bridge is a fall');
  for (let i = 0; i < 60 * 3 && S.down > 0; i++) step(S, 1 / 60);
  assert.ok(S.y > creekY(c, S.x) + c.h, 'up on the far bank');
});

test('off-camber turns (course 27): clean on the hint line at every setting, and the tilt slides the skier out', () => old(() => {
  const { CAMBER } = M;
  assert.deepEqual(CAMBER, { slip: 50, grip: 0.6, size: 1, width: 0.75 });
  for (const slip of [0, 30, 50]) for (const grip of [0.6, 1]) for (const size of [0.8, 1.3]) for (const width of [0.65, 1]) withDials(CAMBER, { slip, grip, size, width }, () => {
    const S = ski(newCourse(27));
    assert.ok(!S.falls && !S.missed, `course 27 clean (slip ${slip}, grip ${grip}, size ${size}, width ${width})`);
    assert.ok(S.patches.filter(p => p.kind === 'camber').length >= 8, 'tilts on course 27');
  });
  // holding still on a tilt: the skis slide out, toward its low side
  const S = newCourse(27), p = S.patches.find(q => q.kind === 'camber');
  Object.assign(S, { x: p.x, y: p.y - 2, tx: p.x, vx: 0, next: S.gates.findIndex(g => g.y > p.y) });
  S.speed = 30; const x0 = S.x;
  for (let i = 0; i < 12; i++) step(S, 1 / 60);
  assert.ok((S.x - x0) * p.side > 1, 'slid out toward the low side');
}));

test('the wall (course 28): clean on the hint line at every setting, and faster on the pitch', () => {
  const { WALL, onWall } = M;
  assert.deepEqual(WALL, { steep: 1.6, scrub: 0.5, swing: 1.4, width: 0.9, gap: 1, wind: 1 });
  const run = () => { const S = newCourse(28); let top = 0; for (let i = 0; i < 60 * 300 && !S.ended; i++) { steer(S, follow(S)); step(S, 1 / 60); if (onWall(S)) top = Math.max(top, S.speed); } return Object.assign(S, { top }); };
  for (const scrub of [0.5, 0.8]) for (const swing of [1, 1.4]) for (const width of [0.9, 1]) {
    const base = withDials(WALL, { steep: 1, scrub, swing, width }, run).top;
    for (const steep of [1.35, 1.6]) withDials(WALL, { steep, scrub, swing, width }, () => {
      const S = run();
      assert.ok(!S.falls && !S.missed, `course 28 clean (steep ${steep}, scrub ${scrub}, swing ${swing}, width ${width})`);
      assert.ok(S.walls.length >= 8, 'walls on course 28');
      assert.ok(S.top > base * 1.05, 'faster on the wall');
    });
  }
});

test('flats (course 29): clean on the hint line at every setting, and you finish only by skating', () => old(() => {
  const { FLATS, onFlat } = M;
  assert.deepEqual(FLATS, { slow: 0, bleed: 6, drag: 0.15, scrub: 0.6, line: 0.35, kick: 7, cap: 0.85, flick: 3.5 });
  for (const bleed of [4, 6, 8]) for (const line of [0.2, 0.5]) for (const kick of [6, 8]) withDials(FLATS, { bleed, line, kick }, () => {
    const S = ski(newCourse(29));
    assert.ok(!S.falls && !S.missed, `course 29 clean (bleed ${bleed}, line ${line}, kick ${kick})`);
    assert.ok(S.flats.length >= 6, 'flats on course 29');
  });
  assert.ok(total(ski(newCourse(29))) < 40, 'skating, the line finishes in good time');
  // the line, but a thumb held still on each flat (no skating)
  let held = null;
  const glide = S => { const v = follow(S); if (!onFlat(S)) { held = null; return v; } if (held == null) held = S.x; return held; };
  const S = newCourse(29); let slowest = 99;
  for (let i = 0; i < 60 * 120 && !S.ended; i++) { steer(S, glide(S)); step(S, 1 / 60); if (onFlat(S)) slowest = Math.min(slowest, S.speed); }
  assert.ok(!S.ended && slowest === 0, 'without skating a flat stops you: no finish');
  assert.ok((S.skates || []).length <= 3, 'holding still never skates by accident');
}));

test('slush (course 30): clean on the hint line without a grab, and a yanking thumb gets grabbed', () => old(() => {
  const { SLUSH } = M;
  assert.deepEqual(SLUSH, { drag: 0.85, push: 0.35, grab: 40, fall: 1.2, again: 1.2, loss: 0.35, swing: 1.1 });
  const run = (f = follow) => { const S = newCourse(30); let grabs = 0; for (let i = 0; i < 60 * 120 && !S.ended; i++) { steer(S, f(S)); for (const e of step(S, 1 / 60)) if (e.grab) grabs++; } return Object.assign(S, { grabs }); };
  for (const grab of [40, 44, 50]) for (const swing of [1, 1.1]) withDials(SLUSH, { grab, swing }, () => {
    const S = run();
    assert.ok(!S.falls && !S.missed && !S.grabs, `course 30 clean, no grab (grab ${grab}, swing ${swing})`);
    assert.ok(S.slush.length >= 6, 'slush on course 30');
  });
  assert.ok(run(yanker()).grabs >= 3, 'yanking gets grabbed');
}));

test('slush: getting up after a fall, it leaves you alone for a moment (no fall again at once)', () => old(() => {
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
}));

test('pond skim (course 31): clean on the hint line at every setting; a still thumb skims; a turning thumb sinks and wades out to the far bank', () => old(() => {
  const { POND, POND_AIM, onPond } = M;
  assert.deepEqual(POND, { len: 0.55, drag: 30, edge: 0.4, sink: 28, wade: 1.2, line: 0.25, help: 2 });
  const run = (f = follow) => { const S = newCourse(31), out = []; let sinks = 0, w = null; for (let i = 0; i < 60 * 120 && !S.ended; i++) { steer(S, f(S)); for (const e of step(S, 1 / 60)) { if (e.sink) { sinks++; w = e.fall; } if (e.up && w) { out.push(S.y >= w.y1); w = null; } } } return Object.assign(S, { sinks, out }); };
  for (const len of [0.5, 0.55, 0.6]) for (const edge of [0.3, 0.4, 0.5]) withDials(POND, { len, edge }, () => {
    const S = run();
    assert.ok(!S.falls && !S.missed && !S.sinks, `course 31 clean, no sinking (len ${len}, edge ${edge})`);
    assert.ok(S.ponds.length >= 6 && S.ponds.some(w => w.finale), 'ponds on course 31, and one before the finish');
  });
  try {
    POND_AIM.on = false;   // (the thumb steers for the gate, not the hint's line)
    // the way the game teaches: a late thumb that, on the water, just holds still
    for (const lag of [0.15, 0.2, 0.25]) {
      let t = null, held = null;
      const still = S => { const f = follow(S); if (t == null) t = S.x; if (onPond(S) && !S.down) { if (held == null) held = t; t = held; } else { held = null; t += (f - t) / 60 / lag; } return t; };
      const S = run(still);
      assert.ok(!S.sinks, `a still thumb on the water skims every pond (lag ${lag})`);
      // (from Pond Skim's level half the ponds are crossed at an angle, SKIM: a thumb a quarter second
      // late isn't on the line yet when the water comes, and misses the odd angled gate; that's the point)
      assert.ok(lag > 0.2 ? S.missed <= 2 : !S.missed, `a still thumb makes every gate (lag ${lag}): missed ${S.missed}`);
    }
    // (skis that can't turn on the water, SKIM.grip 0: you sink by coming onto it slow, here zigzagging
    // hard for a while before each pond (40 down the hill: from 10, the zigzag barely slowed her, and
    // she only sank after an earlier fall changed her line); skis that can: by turning on it, gates further across)
    const brake = U => ((U.ponds || []).some(w => w.y0 > U.y && w.y0 - U.y < 40) ? (Math.floor(U.time * 6) % 2 ? 5 : 95) : follow(U));
    const S = M.SKIM.grip < 1 ? run(brake) : withDials(POND, { line: 0.5 }, () => run(yanker()));
    assert.ok(S.sinks >= 2, 'coming onto the water slow (or turning on it) sinks you');
    assert.ok(S.out.length && S.out.every(Boolean), 'and you get up on the far bank');
    assert.ok(S.pondHelp != null && S.sunk === S.sinks, 'after a sink, the lane of floats shows the way across');
  } finally { POND_AIM.on = true; }
}));

test('top bar: the goal names the next medal, a miss flashes +3 s, dots for chances, the strip', () => {
  const { topItems, stripOf, newRun, medalTime, fmtRun } = M;
  const S = newCourse(1);
  for (let i = 0; i < 60 * 3; i++) { steer(S, follow(S)); step(S, 1 / 60); }
  const goal = topItems(S, { medal: 1 });
  assert.deepEqual(goal.map(i => i[0]), ['Gate', 'Time', 'For silver']);
  assert.equal(goal[2][1], fmtRun(medalTime(S, 2)).slice(0, -1));
  assert.equal(topItems(S, { medal: M.topMedal() - 1 })[2][0], 'For Diamond', 'the last medal still to win');
  assert.equal(topItems(S, { medal: M.topMedal(), bestTime: 21.37 })[2][1], '0:21.3');
  assert.equal(topItems(S, {}, S.time - 0.5)[1][1], `+${M.PENALTY} s`, 'a miss shows as +3 s for a moment');
  assert.notEqual(topItems(S, {}, S.time - 2)[1][1], `+${M.PENALTY} s`);
  assert.equal(topItems(newRun('open', 0, 3), {}, null, 12)[1][1], '●●●');
  const st = stripOf(S, S.y + 5);
  assert.ok(st.at > 0 && st.at < 1 && st.gates.length === S.gates.length && st.pace > st.at);
});

test('start and finish cards: the medal moment, the ladder, goal chips, where the new thing is', () => {
  const { goalChips, thingY, medalTime, fmtRun, atOf } = M;
  const lands = [1, 2, 3, 4].map(m => atOf(m).medal), rings = [1, 2, 3, 4].map(m => atOf(m).chips);
  for (let m = 1; m < 4; m++) { assert.ok(lands[m] >= lands[m - 1], 'a better medal never lands sooner'); assert.ok(rings[m] > rings[m - 1], 'and holds the stage longer before the goals ring'); }
  // the ladder: Diamond on top, your run in its place, the next medal you don't hold ringed
  const T = newCourse(5), g = medalTime(T, 3), sv = medalTime(T, 2);
  T.ended = true; T.time = (g + sv) / 2; T.missed = 0; T.falls = 0; T.bonus = 0;
  const L = M.ladderOf(T, { medal: 2 });
  assert.deepEqual(L.rungs.map(q => q.m), [4, 3, 2, 1]);
  assert.deepEqual(L.rungs.map(q => q.held), [false, false, true, true]);
  assert.deepEqual(L.rungs.map(q => q.next), [false, true, false, false]);
  assert.equal(L.you.at, 2, 'between gold and silver');
  assert.match(L.rungs[1].need, /^\d+\.\d\d s away$/);
  T.time = medalTime(T, 4) - 0.2; T.falls = 1;
  const D = M.ladderOf(T, { medal: 3 });
  assert.equal(D.you.at, 0, 'faster than Diamond');
  assert.equal(D.rungs[0].need, 'Fast enough! Now every gate, no falls');
  assert.equal(D.you.note, '1 fall');
  const S = newCourse(ON.moguls);
  const c = goalChips(S, { allGates: true, medal: 2 });
  assert.deepEqual(c.slice(0, 3).map(q => q.done), [true, false, false]);
  assert.equal(c[2].text, 'Gold ' + fmtRun(medalTime(S, 3)).slice(0, -1));
  for (const n of [13, 20, 26, 29, 31]) { const T = newCourse(n), y = thingY(T); assert.ok(y > 20 && y < T.finish, `course ${n}: its new thing is on the course (${y})`); }
});

test('grace: it glides, swings, folds and flows', () => {
  assert.deepEqual(GRACE, { swift: 0.12, rise: 0.5, len: 1 });
  const keep = { ...GRACE };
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
    // the braid streams out behind (uphill) at speed, and droops shorter when slow
    const end = st.rope[st.rope.length - 1], root = st.rope[0];
    assert.ok(end[1] < root[1] - 3, 'trails up the hill, behind the skier');
    const reach = () => Math.hypot(st.rope.at(-1)[0] - st.rope[0][0], st.rope.at(-1)[1] - st.rope[0][1]);
    const fast = reach();
    S.speed = 4; S.vx = 0;
    for (let t = 0; t < 2; t += 1 / 60) { S.time += 1 / 60; S.y += S.speed / 60; skierStep(S, st); }
    assert.ok(reach() < fast * 0.7, 'droops when slow');
    for (const len of [0.6, 1, 1.4]) { setGrace({ ...keep, len }); drawSkier(pen(), 5, { vx: 12, speed: 30, down: false, lift: 0.3, time: S.time, st }); }
  } finally { setGrace(keep); }
});
