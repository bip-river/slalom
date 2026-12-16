// Slalom's guide pictures, filmed by the game itself (Jack's picks, 2026-12-14: pictures filmed
// by the game, four in How to play, six words or fewer under each and no fine print, a field
// guide that fills as you meet things, Strategy in three levels with a good line beside a bad
// one, the thumb shown where steering matters). Each picture is the real rules and the real
// drawing (slalomart's drawScene) run on a small canvas, so the pictures never drift from
// the game.
//
// Only one picture plays at a time (Jack's rule for guide pictures): they take turns, each
// playing once through and handing on to the next one on screen (see focus, below). Captions sit one on
// top of another in a space as tall as the tallest, so nothing moves when they change.
import { newCourse, follow, steer, step, humanRun, total, WIDE, MEDALS } from './slalom.js';
import { drawScene } from './slalomart.js';
import { medalSvg, planShot, stepDy, SHOTS } from './slalomcards.js';
import { reducedMotion as reduced } from '../core/util.js';

const DT = 1 / 60;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

// ---- focus: the pictures take turns (Jack's pick, 2026-12-14) ----
// One picture plays at a time. The first picture at least half in view gets the turn and
// plays once through, then hands it to the next picture on screen (top to bottom, and round
// again), so the last pictures of a list get their turn even when the page can't scroll any
// further. Tapping a picture gives it the turn at once. Scrolling the playing picture out of
// view gives the turn to the first one in view. The playing picture shows a thin red line
// filling under it; the waiting ones show a Play mark.
const units = new Map();               // node -> { ratio, restart }
let io = null, turn = null;
const inView = () => [...units.keys()]
  .filter(n => n.isConnected && units.get(n).ratio >= 0.5)
  .sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1));
function mark() {
  for (const [n, u] of units) {
    n.classList.toggle('slc-turn', n === turn);
    n.classList.toggle('slc-wait', n !== turn && u.ratio > 0 && !reduced());
  }
}
function give(node) {
  if (turn === node) return;
  turn = node;
  if (node) units.get(node).restart();
  mark();
}
function settle() {
  for (const n of [...units.keys()]) if (!n.isConnected) units.delete(n);
  if (turn && units.has(turn) && units.get(turn).ratio >= 0.5) return mark();
  give(inView()[0] || null);
}
// node: the picture (or the pair of pictures) that takes turns; restart: back to its start.
// Returns { live: may it play now?, ended: it has played once through }.
export function watch(node, restart = () => {}) {
  const u = { ratio: 0, restart };
  units.set(node, u);
  node.addEventListener('click', () => { if (turn === node) return; turn = null; give(node); });
  const live = () => turn === node;
  const ended = () => {
    if (turn !== node) return;
    const list = inView(), i = list.indexOf(node);
    const next = list.length ? list[(i + 1) % list.length] : null;
    if (next === node || !next) { restart(); return; }
    give(next);
  };
  if (typeof IntersectionObserver !== 'function') { u.ratio = 1; queueMicrotask(settle); return { live, ended }; }
  if (!io) io = new IntersectionObserver(es => { for (const e of es) { const v = units.get(e.target); if (v) v.ratio = e.isIntersecting ? e.intersectionRatio : 0; } settle(); }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
  io.observe(node);
  return { live, ended };
}
// for tests: who has the turn, and a way to start afresh
export const focusState = { get turn() { return turn; }, reset() { units.clear(); turn = null; if (io) io.disconnect(); io = null; }, settle };

// ---- drivers: what the thumb does ----
// good: a good human's thumb (humanRun, as the start cards use). The faults are what a
// learner does: late (reacts d frames late), jerky (swings g times too far), centre (aims at
// the middle of the next gate only, never past it), tree (aims at a tree, to show a fall).
export const DRIVE = {
  good: () => (S, k, H) => H.thumb[Math.min(k, H.n - 1)],
  late: d => (S, k, H) => H.thumb[Math.max(0, Math.min(H.n - 1, k - d))],
  jerky: g => (S, k, H) => S.x + (H.thumb[Math.min(k, H.n - 1)] - H.xs[Math.min(k, H.xs.length - 1)]) * g,
  centre: () => S => { const g = S.gates[S.next]; return g ? g.x : S.x; },
  // a good run that goes round the outside of gate i, then carries on
  missOne: i => (S, k, H) => {
    if (S.next < i) return H.thumb[Math.min(k, H.n - 1)];
    const g = S.gates[i];
    if (S.next > i || !g || S.y > g.y + 2) return follow(S);
    const side = Math.sign(S.x - g.x) || 1;
    return g.x + side * (g.w / 2 + 9);
  },
  tree: () => {
    let t = null;
    return S => {
      if (!t || t.y < S.y - 2) { const c = S.obs.filter(o => (o.kind === 'tree' || o.kind === 'rock') && o.y > S.y + 10 && o.y < S.y + 45).sort((a, b) => Math.abs(a.x - S.x) - Math.abs(b.x - S.x)); t = c[0] || t; }
      return t ? t.x : S.x;
    };
  },
};

// A shot: course n, from just above gate `from` to just below gate `to`, driven by `drive`.
// Filmed once (the rules are deterministic): the thumb frame by frame, the frames where things
// happen (a gate made or missed, a fall), and the result.
// bare: the lift taken off the hill (towers, cable and chairs), for a lesson that isn't about it
// (Jack, 2026-12-15: "Look two gates ahead" was filmed under the lift, which filled the picture)
export function film({ course, from = 1, to = 4, drive = DRIVE.good(), stopAfterFall = 0, bare = false }) {
  const S = newCourse(course);
  if (bare) { S.lifts = []; S.obs = S.obs.filter(o => o.kind !== 'tower'); S.sig = 'bare'; }
  const y0 = Math.max(0, S.gates[Math.min(from, S.gates.length - 1)].y - 16);
  for (let k = 0; k < 60 * 90 && !S.ended && S.y < y0; k++) { steer(S, follow(S)); step(S, DT); }
  const start = structuredClone(S);
  const yEnd = (S.gates[Math.min(to, S.gates.length - 1)] || { y: S.y + 80 }).y + 12;
  const H = humanRun(start, yEnd);
  H.xs = []; { const X = structuredClone(start); for (let k = 0; k < H.n && !X.ended; k++) { steer(X, H.thumb[k]); step(X, DT); H.xs.push(X.x); } }
  const X = structuredClone(start), thumb = [], marks = [];
  let fellAt = -1;
  for (let k = 0; k < 60 * 30 && !X.ended && X.y < yEnd; k++) {
    const m0 = X.missed, f0 = X.falls, g0 = X.made;
    steer(X, drive(X, k, H)); thumb.push(X.tx); step(X, DT);
    if (X.missed > m0) marks.push({ k, what: 'miss' });
    if (X.made > g0) marks.push({ k, what: 'made' });
    if (X.falls > f0) { marks.push({ k, what: 'fall' }); if (fellAt < 0) fellAt = k; }
    if (stopAfterFall && fellAt >= 0 && k - fellAt > stopAfterFall * 60) break;
  }
  return { start, thumb, n: thumb.length, marks, time: total(X) - total(start), missed: X.missed - start.missed, falls: X.falls - start.falls };
}

// A picture of a filmed shot. opts: w, h, zoom, thumb (show the thumb pad), slow ([k0, k1, rate]
// or null), says ([[k or fn(F), words]]: a caption from that frame on), hold (seconds stopped at
// each caption, for step by step), live (a function: may this play now?), label (a corner tag).
export function player(make, opts = {}) {
  const { w = 280, h = 190, zoom = 1, thumb = false, hold = 0, label = '' } = opts;
  const box = el('div', 'slc');
  const c = el('canvas', 'slc-cv');
  const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  c.style.width = w + 'px'; c.style.aspectRatio = w + ' / ' + h;
  c.setAttribute('aria-hidden', 'true');
  box.append(c);
  const g = c.getContext('2d');
  const ow = w * zoom, off = document.createElement('canvas');
  off.width = Math.round(ow * dpr); off.height = Math.round(h * dpr);
  const og = off.getContext('2d'), view = { w: ow, h, dpr, unit: ow / WIDE };
  let F = null, S, trail, k, held, camx, thumbs, says = [], si, done, onDone = null, acc = 0, last = 0;
  const own = opts.live ? null : watch(box, () => { if (F) reset(); });
  const live = opts.live || own.live;
  const prog = el('i', 'slc-prog'), badge = el('i', 'slc-play');
  prog.setAttribute('aria-hidden', 'true'); badge.setAttribute('aria-hidden', 'true');
  box.append(prog, badge);
  const ready = () => {
    if (F) return;
    F = make();
    if (typeof opts.slow === 'function') opts.slow = opts.slow(F);
    says = (opts.says || []).map(([at, words]) => [typeof at === 'function' ? at(F) : at, words]).sort((a, b) => a[0] - b[0]);
    reset();
  };
  const reset = () => { S = structuredClone(F.start); trail = []; k = 0; held = 0; camx = null; thumbs = []; si = 0; done = false; box.dispatchEvent(new CustomEvent('slc-say', { detail: -1 })); };
  const rate = () => (opts.slow && k >= opts.slow[0] && k <= opts.slow[1] ? opts.slow[2] : 1);
  const draw = dt => {
    drawScene(og, view, S, { x: S.x, y: S.y, trail });
    const want = S.x * view.unit - w / 2;
    camx = camx == null ? want : camx + (want - camx) * Math.min(1, dt * 3);
    const cx = Math.max(0, Math.min(ow - w, camx));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(off, Math.round(cx * dpr), 0, c.width, c.height, 0, 0, c.width, c.height);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (label) tag(g, label);
    else if (opts.slow && rate() < 1 && !done) tag(g, 'Slow motion');
    if (thumb) thumbMark(g, w, h, thumbs.map(x => x * view.unit - cx));
    prog.style.transform = `scaleX(${F && F.n ? Math.min(1, k / F.n).toFixed(3) : 0})`;
  };
  const frame = ts => {
    if (!box.isConnected && last) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, last ? (ts - last) / 1000 : 0); last = ts;
    if (!box.isConnected || c.offsetParent === null) return;
    if (!F) { ready(); draw(1); return; }
    if (!live()) return;
    if (held > 0) { held -= dt; if (held <= 0 && done) { if (onDone) { onDone(); if (done) held = 0.2; } else { reset(); if (own) own.ended(); } } draw(dt); return; }
    acc += dt * rate();
    while (acc >= DT && held <= 0) {
      acc -= DT;
      if (k >= F.n) { done = true; held = opts.end ?? 1.4; box.dispatchEvent(new CustomEvent('slc-end')); break; }
      steer(S, F.thumb[k++]); step(S, DT);
      thumbs.push(S.tx); if (thumbs.length > 24) thumbs.shift();
      const l = trail[trail.length - 1];
      if (S.down === 0 && !(S.air > 0) && (!l || S.y - l.y > 1.4)) trail.push({ x: S.x, y: S.y });
      while (si < says.length && k >= says[si][0]) { box.dispatchEvent(new CustomEvent('slc-say', { detail: si })); si++; if (hold) { held = hold; acc = 0; } }
    }
    draw(dt);
  };
  if (reduced()) { requestAnimationFrame(() => { ready(); for (let j = 0; j < F.n && j < (opts.stillAt ?? F.n * 0.6); j++) { steer(S, F.thumb[j]); step(S, DT); } k = F.n; draw(1); box.dispatchEvent(new CustomEvent('slc-say', { detail: says.length - 1 })); }); }
  else requestAnimationFrame(frame);
  box.restart = () => { if (F) reset(); };
  box.whenDone = f => { onDone = f; };
  box.film = () => { ready(); return F; };
  return box;
}

// Captions under a picture, all in one place so the page holds still as they change.
function captions(list, node) {
  const say = el('p', 'slc-say');
  const lines = list.map(t => { const l = el('span', 'slc-line', t); l.setAttribute('aria-hidden', 'true'); say.append(l); return l; });
  const show = i => lines.forEach((l, j) => { const on = j === Math.max(0, i); l.classList.toggle('on', on); l.setAttribute('aria-hidden', String(!on)); });
  show(0);
  node.addEventListener('slc-say', e => show(e.detail));
  return say;
}

// A picture with its caption(s). say: one caption, or a list shown in turn ([[frame, words]]).
export function clip(shot, opts = {}) {
  const fig = el('figure', 'slc-fig');
  const p = player(() => film(shot), opts);
  fig.setAttribute('role', 'img');
  if (opts.alt) fig.setAttribute('aria-label', opts.alt);
  fig.append(p);
  if (opts.say) fig.append(captions([opts.say], p));
  else if (opts.says) fig.append(captions(opts.says.map(q => q[1]), p));
  return fig;
}

// A good line beside a bad one (Jack's pick 15a): the same stretch of the same course, the
// good human on the left and the mistake on the right, started together; when both are down,
// each shows its time and the faster is ticked.
export function pair(shot, badDrive, badName, opts = {}) {
  const fig = el('figure', 'slc-pair');
  fig.setAttribute('role', 'img');
  if (opts.alt) fig.setAttribute('aria-label', opts.alt);
  const unit = watch(fig, () => restartBoth()), live = unit.live;
  const side = (drive, name, cls) => {
    const col = el('div', 'slc-side ' + cls);
    const p = player(() => film({ ...shot, drive }), { w: 150, h: 210, zoom: opts.zoom || 1.3, thumb: !!opts.thumb, live, end: 2.2 });
    const res = el('p', 'slc-res');
    res.append(el('b', null, name), el('span', 'slc-t', ' '));
    col.append(p, res);
    return { col, p, res };
  };
  const a = side(DRIVE.good(), 'Good', 'good'), b = side(badDrive, badName, 'bad');
  const both = el('div', 'slc-both');
  both.append(a.col, b.col);
  fig.append(both);
  const show = (s, F, faster) => {
    const t = s.res.querySelector('.slc-t');
    t.textContent = `${F.time.toFixed(1)} s` + (F.missed ? ` · ${F.missed} missed` : '') + (F.falls ? ` · fell` : '');
    s.res.classList.toggle('win', faster);
  };
  const clear = () => { for (const s of [a, b]) { s.res.querySelector('.slc-t').textContent = ' '; s.res.classList.remove('win'); } };
  // the two sides start together: the first down waits at its end; when the second is down
  // too, both show their times, and the second's pause sets both going again
  const fin = new Set();
  let lastSide = null;
  for (const s of [a, b]) {
    s.p.addEventListener('slc-end', () => {
      if (fin.has(s)) return;
      fin.add(s);
      if (fin.size < 2) return;
      lastSide = s;
      const FA = a.p.film(), FB = b.p.film();
      show(a, FA, FA.time <= FB.time); show(b, FB, FB.time < FA.time);
    });
    s.p.whenDone(() => { if (fin.size === 2 && lastSide === s) { restartBoth(); unit.ended(); } });
  }
  function restartBoth() { fin.clear(); lastSide = null; clear(); a.p.restart(); b.p.restart(); }
  return fig;
}

// Medals, still: the four, each a step up, and the words.
export function medalRow() {
  const fig = el('figure', 'slc-medals');
  fig.setAttribute('role', 'img');
  fig.setAttribute('aria-label', 'The four medals: bronze, silver, gold and Diamond.');
  const row = el('div', 'slc-mrow');
  for (let m = 1; m <= 4; m++) {
    const cell = el('div', 'slc-medal m' + m);
    cell.innerHTML = medalSvg(m, 46);
    cell.append(el('span', null, MEDALS[m]));
    row.append(cell);
  }
  fig.append(row);
  return fig;
}

// a small label in the picture's top left corner
function tag(g, text) {
  g.font = '600 11px system-ui, sans-serif';
  const tw = g.measureText(text).width;
  g.fillStyle = 'rgba(20,28,40,.62)'; round(g, 6, 6, tw + 12, 18, 9); g.fill();
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(text, 12, 15);
}
function round(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// the thumb: a faint pad along the bottom, the thumb on it, and where it has just been
function thumbMark(g, w, h, xs) {
  const y = h - 13;
  g.fillStyle = 'rgba(20,28,40,.18)'; round(g, 8, y - 7, w - 16, 14, 7); g.fill();
  for (let j = 0; j < xs.length - 1; j++) {
    g.fillStyle = `rgba(255,255,255,${((j / xs.length) * 0.35).toFixed(3)})`; g.beginPath(); g.arc(Math.max(14, Math.min(w - 14, xs[j])), y, 5, 0, 7); g.fill();
  }
  const x = Math.max(14, Math.min(w - 14, xs[xs.length - 1] ?? w / 2));
  g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = 'rgba(20,28,40,.55)'; g.lineWidth = 1.5;
  g.beginPath(); g.ellipse(x, y, 7, 8.5, 0, 0, 7); g.fill(); g.stroke();
}

// A field guide entry (Jack's pick 13a): a course's new thing, the same shot its start card
// plays (slalomcards SHOTS: where, how close, slow motion or step by step, the thumb), with
// short words of its own under it.
export function fieldClip(course, sig, words, opts = {}) {
  const sh = SHOTS[sig] || { mode: 'real', zoom: 1 };
  const make = () => {
    const P = planShot(newCourse(course), sig, false), n = P.run.n;
    const X = structuredClone(P.start), dy = [];
    for (let k = 0; k < n && !X.ended; k++) { steer(X, P.run.thumb[k]); step(X, DT); dy.push(X.y - P.at); }
    return { start: P.start, thumb: P.run.thumb.slice(0, n), n, dy, slow: P.sh.slow, steps: P.sh.steps || [], at0: P.start };
  };
  const frameAt = (F, d) => { const i = F.dy.findIndex(v => v >= d); return i < 0 ? F.n - 1 : i; };
  const steps = sh.mode === 'steps';
  const says = steps ? words.map((w, i) => [F => frameAt(F, stepDy(F.steps[Math.min(i, F.steps.length - 1)], F.at0)), w]) : null;
  const fig = el('figure', 'slc-fig');
  fig.setAttribute('role', 'img');
  if (opts.alt) fig.setAttribute('aria-label', opts.alt);
  const p = player(make, {
    w: opts.w || 280, h: opts.h || 190, zoom: sh.zoom || 1, thumb: !!sh.thumb, hold: steps ? 2.1 : 0,
    slow: sh.mode === 'slow' ? F => (F.slow ? [frameAt(F, F.slow[0]), frameAt(F, F.slow[1]), F.slow[2]] : null) : null,
    says: says || undefined,
  });
  fig.append(p, captions(steps ? words : [words[0]], p));
  return fig;
}
