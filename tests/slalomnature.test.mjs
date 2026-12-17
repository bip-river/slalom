// Nature's shapes (Jack, 2026-12-17: deep snow "too round", cliff edges "straight lines", ice,
// moguls, slush and squalls "near perfectly round shapes or straight lines", moguls "stamped on";
// not every run groomed), the skis' aim carried over a pond (the "quick turn" after crossing one),
// and a Free ride that climbs. One outline per feature, read by the rules and the drawing alike.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';

afterEach(() => { M.setNature(M.NATURE_READ); M.setPondCarry({ on: true }); });
const ski = (S, aim = M.follow) => { S.grabs = 0; S.sinks = 0; for (let i = 0; i < 60 * 300 && !S.ended; i++) { M.steer(S, aim(S)); for (const e of M.step(S, 1 / 60)) { if (e.grab) S.grabs++; if (e.sink) S.sinks++; } } return S; };

test('nature: my read is the default, and off is as 0.15.0', () => {
  assert.deepEqual(M.NATURE, M.NATURE_READ);
  assert.equal(M.NATURE.on, true);
  M.setNature({ on: false });
  const p = { kind: 'deep', x: 50, y: 100, rx: 10, ry: 6 };
  assert.ok(M.inPatch(p, 59.9, 100) && !M.inPatch(p, 50, 106.1), 'off: an ellipse');
  assert.equal(M.bumpAt(50, 7) > 0.99, true, 'off: the stamped rows');
});

test('nature: every course is clean on the hint line, slush never grabs it, no pond sinks it', () => {
  for (let n = 1; n <= M.lastCourse(); n++) {
    const S = ski(M.newCourse(n));
    assert.equal(S.missed + S.falls + (S.touched || 0) + S.grabs + S.sinks, 0, `course ${n}: missed ${S.missed} falls ${S.falls} touched ${S.touched || 0} grabs ${S.grabs} sinks ${S.sinks}`);
  }
});

test('nature: drifts, ice and sidehills each have their own lobed outline, read by the rules', () => {
  const S = M.newCourse(8), ds = S.patches.filter(p => p.kind === 'deep');
  const spans = ds.map(p => { const r = []; for (let a = 0; a < 6.28; a += 0.1) r.push(M.blobR(p, a)); return Math.max(...r) / Math.min(...r); });
  assert.ok(spans.every(k => k > 1.2), `no drift is near round: ${spans.map(k => k.toFixed(2))}`);
  assert.ok(new Set(spans.map(k => k.toFixed(2))).size === spans.length, 'each its own');
  // the drawn rim is the rules' edge
  for (const p of ds) for (const [x, y] of M.blobPts(p, 24)) {
    assert.ok(M.inPatch(p, p.x + x * 0.98, p.y + y * 0.98), 'just inside the drawn rim is deep snow');
    assert.ok(!M.inPatch(p, p.x + x * 1.03, p.y + y * 1.03), 'just outside is not');
  }
});

test('nature: shores, slush and flats wander in bays, and never past where the band was', () => {
  const S = M.newCourse(31), w = S.ponds[1];
  const tops = [], bots = [];
  for (let x = 0; x <= 100; x += 2) { tops.push(M.bandTop(w, 'pond', x)); bots.push(M.bandBot(w, 'pond', x)); }
  assert.ok(Math.max(...tops) - Math.min(...tops) > 4, 'the near shore wanders');
  assert.ok(Math.max(...bots) - Math.min(...bots) > 4, 'the far shore wanders');
  assert.ok(tops.every(y => y >= w.y0) && bots.every(y => y <= w.y1), 'inside the old band');
  assert.ok(tops.every((y, i) => bots[i] - y > (w.y1 - w.y0) * 0.4), 'always water to cross');
  // back to back, slush is one band: no dry seam between
  const T = M.newCourse(30), sl = T.slush;
  const k = sl.findIndex((q, i) => i && sl[i - 1].y1 >= q.y0 - 0.5);
  if (k > 0) for (let x = 0; x <= 100; x += 5) assert.ok(M.onSlush(T, sl[k].y0 + 0.1, x), 'no seam at ' + x);
});

test('nature: cliff edges wander (cornices, the ridge\'s drop), and the ridge lane\'s edges do too', () => {
  const C = M.newCourse(18).cornices[0], ys = [];
  for (let x = 0; x <= 100; x += 2) ys.push(M.corniceY(C, x));
  assert.ok(Math.max(...ys) - Math.min(...ys) > 2.5 && Math.min(...ys) >= C.y, 'a cornice edge in bays, only ever down the hill');
  const R = M.newCourse(23).ridges[0], tops = [];
  for (let x = 0; x <= 100; x += 2) tops.push(M.ridgeTop(R, x));
  assert.ok(Math.max(...tops) - Math.min(...tops) > 3, 'the drop\'s top edge in bays');
  const ls = [];
  for (let y = R.y0 + 8; y < R.y1 - 8; y += 1) { const a = M.ridgeAt(R, y); ls.push(a.left - a.half); assert.ok(a.left >= 2.6 && a.right >= 2.6, 'never too narrow'); }
  assert.ok(Math.max(...ls) - Math.min(...ls) > 0.4, 'the lane\'s edge wanders');
});

test('nature: moguls in bending rows, each mound its own, shrinking into the slope at the edge', () => {
  const tops = [];
  for (let k = 2; k < 8; k++) for (let j = -2; j <= 2; j++) {
    // the highest point near each old place
    let best = 0, at = null;
    for (let dx = -5; dx <= 5; dx += 0.5) for (let dy = -5; dy <= 5; dy += 0.5) { const h = M.bumpAt(50 + j * 14 + dx, k * 14 + 7 + dy); if (h > best) { best = h; at = [dx, dy]; } }
    tops.push({ best, at });
  }
  assert.ok(new Set(tops.map(t => t.best.toFixed(2))).size > 10, 'mounds of different heights');
  assert.ok(tops.filter(t => Math.hypot(...t.at) > 1).length > 10, 'most sit off the old stamped places');
  const S = M.newCourse(16), f = S.patches.find(p => p.kind === 'moguls');
  const mid = M.heightAt(S, f.x, f.y) + M.heightAt(S, f.x + 7, f.y + 7) + M.heightAt(S, f.x - 7, f.y + 7);
  assert.ok(mid > 0.5, 'full mounds in the middle');
  // at the very rim nothing is left of them
  const [rx, ry] = M.blobPts(f, 8)[2];
  assert.ok(M.heightAt(S, f.x + rx * 0.99, f.y + ry * 0.99) < 0.05, 'nothing at the edge');
});

test('pond: with the thumb held still on the water, no turn at the far bank (Jack, Dec 17)', () => {
  // a player: holds the thumb still from the bank to a third of a second after the far bank
  const swerve = () => {
    const S = M.newCourse(31); let onW = false, out = -1, vx0 = 0, worst = 0;
    for (let i = 0; i < 60 * 150 && !S.ended; i++) {
      const w = M.pondAt(S) && S.down === 0;
      if (!w && onW) { out = S.time; vx0 = S.vx; }
      onW = w;
      const still = w || (out >= 0 && S.time - out < 0.3);
      if (!still) { out = -1; M.steer(S, M.follow(S)); } else if (out >= 0) worst = Math.max(worst, Math.abs(S.vx - vx0));
      M.step(S, 1 / 60);
    }
    return { worst, missed: S.missed };
  };
  M.setPondCarry(M.POND_CARRY_V1);
  const before = swerve();
  M.setPondCarry({ on: true });
  const now = swerve();
  assert.ok(before.worst > 40 && before.missed > 0, `through 0.15.0 the skis snapped back (${before.worst.toFixed(0)})`);
  assert.ok(now.worst < 35 && now.worst < before.worst / 2, `now they carry on (${now.worst.toFixed(0)} vs ${before.worst.toFixed(0)})`);
  assert.equal(now.missed, 0, 'and every gate is made');
});

test('groomed: which runs are groomed, mixed or natural (look only)', () => {
  const G = M.GROOM.courses, kinds = Object.values(G);
  assert.ok(kinds.includes('groomed') && kinds.includes('natural') && kinds.includes('mixed'));
  for (const n of [25, 26, 27, 28, 32]) assert.equal(G[n], 'natural', 'Backcountry is never groomed');
  assert.equal(G[16], 'natural', 'moguls grow where no groomer goes');
  const O = M.newRun('open', 0, 5);
  assert.equal(M.groomAt(O, O.gates[0].y), 1, 'the Open hill starts groomed');
});
