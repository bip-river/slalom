// Slalom's terrain, painted (Jack, 2026-12-14: the ice, deep snow, ponds, creeks and the rest
// "look rudimentary and unfinished... make them beautiful, refined, polished, and varied, though
// still immediately recognizable").
//
// One hand for every feature: one low sun from the upper left (raised things are bright on that
// side and blue-shadowed on the other, as the trees already are), natural shapes that differ
// each time from the feature's own seed, soft edges that sink into the snow, and one cue per
// feature that never changes so it reads at a glance at speed (water is always blue, and so on).
//
// The still part of each feature is painted once, into its own small canvas, the first time it
// comes on screen; every frame after that only copies it and draws the few things that move
// (glints, ripples). So the detail costs nothing during a run, on any iPhone or iPad.


import { NATURE, GEN, blobPts, blobReach, blobAt, bandTop, bandBot, runBot, corniceY, ridgeSides, ridgeTop, ridgeBot, bumpNat, mogulFade, pondEndX, leanAt } from './slalomnature.js';

// ---------- small tools ----------

const fract = v => v - Math.floor(v);
export const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
// smooth value noise in one dimension, and a few octaves of it (about -1 to 1)
function vnoise(x, seed) {
  const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
  const a = hash(i * 1.37 + seed * 17.1), b = hash((i + 1) * 1.37 + seed * 17.1);
  return (a + (b - a) * s) * 2 - 1;
}
export function fbm(x, seed, oct = 4) {
  let v = 0, amp = 0.55, f = 1;
  for (let k = 0; k < oct; k++) { v += amp * vnoise(x * f, seed + k * 9.7); f *= 2.03; amp *= 0.5; }
  return v;
}
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));

// A cached painting: key -> canvas. Repainted when the screen's size or scale changes.
// (performance, 2026-12-18: a feature was kept by the object itself, and every Retry, Next or
// start card builds the course afresh, with new objects, so each repainted everything. Now a
// feature is kept by what it is (its numbers, read once when first seen), so the same ice on the
// same course is painted once a session; the oldest go when they pass KEEP_PX pixels in all.
// And a painting is finished when it is made, not left for the first frame that shows it: the
// browser may only note the strokes and do the work the first time it is copied, which stopped
// the run as the feature came into view.)
// A big painting is painted in bands, a few between frames (prepJob), so even the Frozen Lake
// never stops the run; a frame that needs one before it is done finishes it at once.
// A feature's painting (u given) is kept by its size on the hill rather than on one screen: the
// start card's picture and the run share one, painted for the phone's own screen.
const NAMED = new Map(), FP = new WeakMap(), BUSY = new Map(), KEEP_PX = 16e6, BAND_PX = 400 * 400;
let keptPx = 0, collect = null;
const fingerprint = o => {
  let f = FP.get(o);
  if (f === undefined) { try { f = JSON.stringify(o); } catch { f = null; } FP.set(o, f); }
  return f;
};
// Copying one pixel of a painting out makes the browser do the painting it has put off.
let flushC = null;
function finish(c, y) {
  if (!flushC) flushC = scratch(1, 1);
  if (flushC) flushC.getContext('2d').drawImage(c, 0, y, 1, 1, 0, 0, 1, 1);
}
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const screenDpr = () => Math.min(3, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
function sprite(owner, sig, wpx, hpx, dpr, paint, u = 0) {
  sig = `${sig}|n${GEN.n}`;
  const key = (typeof owner === 'object' ? fingerprint(owner) ?? owner : owner);
  // a big one (the Frozen Lake) is kept at a lower resolution: it's soft, and memory is short on a phone
  const want = u ? Math.max(dpr, screenDpr()) : dpr, k = Math.min(want, Math.sqrt(3e6 / Math.max(1, wpx * hpx)));
  const fits = s => s.sig === sig && (!u || (s.dens >= k * u * 0.85 && s.dens <= k * u * 1.8));
  let s = NAMED.get(key);
  if (s && fits(s)) { NAMED.delete(key); NAMED.set(key, s); return s.c; }    // (most recently used last)
  const busy = BUSY.get(key);
  if (busy && fits(busy)) {
    if (collect) return null;                           // (already being painted between frames)
    while (!busy.it.next().done);
    return NAMED.get(key).c;
  }
  if (typeof OffscreenCanvas !== 'function' && typeof document === 'undefined') return null;     // (tests in Node: painted straight on)
  const W = Math.max(1, Math.ceil(wpx * k)), H = Math.max(1, Math.ceil(hpx * k));
  const c = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const job = { sig, dens: k * u, it: null };
  job.it = (function* () {
    const g = c.getContext('2d'), rows = Math.max(64, Math.floor(BAND_PX / W));
    // (a band costs the drawing's own steps again each time: where those cost more than the
    // painting itself, as the moguls' do, the rest is done in one more go)
    for (let y = 0, b = 0; y < H; b++) {
      const t0 = now(), all = b > 0 && job.slow, h = all ? H - y : Math.min(rows, H - y);
      g.save();
      if (h < H) { g.beginPath(); g.rect(0, y, W, h); g.clip(); }
      g.setTransform(k, 0, 0, k, 0, 0);
      paint(g);
      g.restore();
      const t1 = now();
      finish(c, Math.min(H - 1, y));          // (this band painted now, not at its first showing)
      if (b === 0) job.slow = t1 - t0 > 2 * (now() - t1);
      y += h;
      if (y < H) yield;
    }
    BUSY.delete(key);
    const old = NAMED.get(key);
    if (old) { keptPx -= old.px; NAMED.delete(key); }
    NAMED.set(key, { ...job, c, px: W * H, it: null });
    keptPx += W * H;
    for (const [k2, o] of NAMED) { if (keptPx <= KEEP_PX || k2 === key) break; keptPx -= o.px; NAMED.delete(k2); }
  })();
  BUSY.set(key, job);
  if (collect) { collect.push(job.it); return null; }
  while (!job.it.next().done);
  return c;
}
// Runs a prep (below) as a job that paints a band at a time (slalomwork.js).
export function prepJob(fn) {
  const its = collect = [];
  try { fn(); } finally { collect = null; }
  return (function* () { for (const it of its) yield* it; })();
}
// A scratch canvas, or null where there is none (tests in Node)
function scratch(w, h) {
  w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
  if (typeof document !== 'undefined') return Object.assign(document.createElement('canvas'), { width: w, height: h });
  return null;
}
// (NATURE) a patch's own outline in px round (cx, cy), and a soft mask of it: the shape filled
// again and again a little smaller, so its edge sinks into the snow (k: how far in it fades)
const rimPx = (p, u, scale = 1, m = 72) => blobPts(p, m, scale).map(([x, y]) => [x * u, y * u]);
function softIn(g, p, u, cx, cy, W, H, out = 1.1, k = 0.4) {
  const c = scratch(W, H);
  if (!c) return false;
  const m = c.getContext('2d'), steps = 9;
  for (let i = 0; i < steps; i++) { smoothPath(m, rimPx(p, u, out - k * i / (steps - 1)), cx, cy); m.fillStyle = `rgba(0,0,0,${(1 / steps * 1.6).toFixed(3)})`; m.fill(); }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in';
  g.drawImage(c, 0, 0, W, H, 0, 0, g.canvas ? g.canvas.width : W, g.canvas ? g.canvas.height : H); g.restore();
  return true;
}
// a band's edges in a sprite's px: its top and bottom at screen x X (px), y measured from its top
// shore's old line (y0, hill units) plus pad. first/last: the first and last bands of a run.
function bandEdges(kind, first, last, u, pad, detail, n) {
  const y0 = first.y0, wob = X => detail * u * fbm(X / (1.6 * u), n + 31);
  return {
    top: X => pad + (bandTop(first, kind, X / u) - y0) * u + wob(X),
    bot: X => pad + (runBot(first, last, kind, X / u) - y0) * u - wob(X + 40 * u),
  };
}

// Copy a painting in at (x, y), or, where there is nowhere to keep one, paint it straight on.
function blit(g, c, x, y, w, h, paint) {
  if (c) { g.drawImage(c, x, y, w, h); return; }
  g.save(); g.translate(x, y); paint(g); g.restore();
}

// ---------- meltwater ponds ----------
// The pond crosses the whole run (you have to skim it), so its shape lives in its shores: each
// bank wanders in bays and points, a rim of soaked grey snow sinks into it, shallows go from
// green-blue at the edges to deep blue in the middle, stones show through the shallows, the far
// bank's snow lip shades the water under it, and old ice floats on it in broken plates. Live on
// top: ripples, cat's-paws of wind, and glints that slide as you pass.
const SHALLOW = [196, 234, 236], SHELF = [150, 214, 224], MIDW = [72, 178, 204], DEEP = [30, 120, 164], WET = [168, 186, 198];

// where each shore is, in the sprite's own coordinates (u = one hill unit in px)
function shores(n, u, h, pad, pond) {
  if (NATURE.on && pond) return bandEdges('pond', pond, pond, u, pad, 0.35, n);
  const top = x => pad + u * (1.5 * fbm(x / (11 * u), n) + 0.4 * fbm(x / (2.6 * u), n + 3));
  const bot = x => pad + h + u * (1.5 * fbm(x / (11 * u), n + 11) + 0.4 * fbm(x / (2.6 * u), n + 14));
  return { top, bot };
}

function paintPond(g, u, w, h, pad, n, pond) {
  const { top, bot } = shores(n, u, h, pad, pond);
  const X0 = -2 * u, X1 = w + 2 * u, step = Math.max(2, u * 0.5);
  const band = (dTop, dBot, rough = 0, seed = 0) => {
    g.beginPath();
    for (let x = X0; x <= X1; x += step) { const r = rough ? rough * u * fbm(x / (1.6 * u), n + seed) : 0; const y = top(x) + dTop + r; x === X0 ? g.moveTo(x, y) : g.lineTo(x, y); }
    for (let x = X1; x >= X0; x -= step) { const r = rough ? rough * u * fbm(x / (1.6 * u), n + seed + 5) : 0; g.lineTo(x, bot(x) + dBot - r); }
    g.closePath();
  };
  // 1. the soaked rim: grey-blue sunk snow, blotchy, fading out into dry snow
  for (let k = 8; k >= 1; k--) {
    const d = k * 0.5 * u;
    band(-d, d, 1.4, k * 3); g.fillStyle = rgba(WET, (0.045 + 0.028 * (8 - k)).toFixed(3)); g.fill();
  }
  // meltwater running down into the pond from above: thin channels that branch and widen as they come
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < Math.max(2, Math.round(w / (14 * u))); i++) {
    let x = X0 + (i + 0.3 + 0.4 * hash(n + i * 4.1)) * (X1 - X0) / Math.max(2, Math.round(w / (14 * u)));
    const end = top(x) + 0.3 * u, len = (6 + 4 * hash(n + i * 7.7)) * u;
    const pts = [];
    for (let k = 0; k <= 12; k++) { const q = k / 12; pts.push([x + 2.2 * u * fbm(q * 2.2, n + i * 5), end - len * (1 - q)]); }
    for (const [lw, col] of [[1.3, 'rgba(150,176,194,.20)'], [0.6, 'rgba(120,196,214,.55)'], [0.16, 'rgba(235,250,252,.7)']]) {
      // narrow at the top, widening toward the pond
      for (let k = 1; k < pts.length; k++) { g.beginPath(); g.moveTo(...pts[k - 1]); g.lineTo(...pts[k]); g.strokeStyle = col; g.lineWidth = lw * u * (0.35 + 0.65 * k / pts.length); g.stroke(); }
    }
  }
  // melt pits in the rim: small soft dimples
  for (let i = 0; i < w / (1.1 * u); i++) {
    const x = X0 + hash(n + i * 2.17) * (X1 - X0), side = hash(n + i * 4.3) < 0.5;
    const y = side ? top(x) - (0.4 + 2 * hash(n + i * 6.1)) * u : bot(x) + (0.4 + 2 * hash(n + i * 6.1)) * u;
    const r = (0.18 + 0.3 * hash(n + i * 8.9)) * u;
    g.fillStyle = 'rgba(120,146,166,.22)'; g.beginPath(); g.ellipse(x, y, r * 1.5, r, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x - r * 0.4, y - r * 0.4, r * 0.7, r * 0.45, 0, 0, 7); g.fill();
  }
  // 2. the water, shallow at each shore and deep in the middle
  // a shelf of drowned snow along each shore, pale aqua, then a crisp drop-off to the deep water
  band(0, 0); g.fillStyle = rgba(SHALLOW, 1); g.fill();
  band(0.5 * u, -0.5 * u, 0.5, 19); g.fillStyle = rgba(SHELF, 1); g.fill();
  const shelf = Math.min(h * 0.3, 1.6 * u);
  const steps = 12;
  for (let k = 0; k <= steps; k++) {
    const q = k / steps, d = shelf + q * Math.min(h * 0.5 - shelf, 5 * u);
    const col = mix(MIDW, DEEP, Math.min(1, q * 1.2));
    band(d, -d, 0.9, 20 + k); g.fillStyle = rgba(col, k ? 0.45 : 1); g.fill();
  }
  // the drop-off's edge: a thin bright line where the shelf ends
  band(shelf, -shelf, 0.9, 20); g.strokeStyle = 'rgba(225,248,250,.55)'; g.lineWidth = 0.14 * u; g.stroke();
  g.save(); band(0, 0); g.clip();
  // deeper pools and paler bars, so the depth isn't the same all along
  for (let i = 0; i < w / (3 * u); i++) {
    const x = X0 + hash(n + i * 1.31) * (X1 - X0), y = pad + h * (0.2 + 0.6 * hash(n + i * 2.41)), r = (3.5 + 4 * hash(n + i * 3.7)) * u;
    const deep = hash(n + i * 6.6) < 0.6, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, deep ? 'rgba(20,70,118,.13)' : 'rgba(160,215,218,.12)'); gr.addColorStop(1, deep ? 'rgba(20,70,118,0)' : 'rgba(160,215,218,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.8, r * 0.7, 0, 0, 7); g.fill();
  }
  // the surface: fine painted strokes across the water, light and dark
  for (let i = 0; i < w * h / (5 * u * u); i++) {
    const x = X0 + hash(n + i * 0.73) * (X1 - X0), y = pad - u + hash(n + i * 1.91) * (h + 2 * u), l = (0.8 + 2.2 * hash(n + i * 2.3)) * u;
    g.strokeStyle = hash(n + i * 3.9) < 0.5 ? 'rgba(220,240,250,.10)' : 'rgba(12,46,80,.10)'; g.lineWidth = 0.12 * u;
    g.beginPath(); g.moveTo(x - l / 2, y); g.quadraticCurveTo(x, y - 0.12 * u, x + l / 2, y); g.stroke();
  }
  // stones under the shallows
  for (let i = 0; i < w / (2.2 * u); i++) {
    const x = X0 + hash(n + i * 3.71) * (X1 - X0), near = hash(n + i * 5.9) < 0.55;
    const y = near ? top(x) + (0.6 + 1.6 * hash(n + i * 1.3)) * u : bot(x) - (0.6 + 1.6 * hash(n + i * 1.3)) * u;
    const r = (0.3 + 0.55 * hash(n + i * 7.7)) * u, a = hash(n + i) * 3;
    g.fillStyle = 'rgba(52,96,104,.28)'; g.beginPath(); g.ellipse(x, y, r * 1.3, r, a, 0, 7); g.fill();
    g.fillStyle = 'rgba(200,232,226,.18)'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.7, r * 0.45, a, 0, 7); g.fill();
  }
  // the sky lying on the water: a broad soft brightness from the upper left
  const sky = g.createLinearGradient(0, pad, w, pad + h);
  sky.addColorStop(0, 'rgba(235,246,252,.30)'); sky.addColorStop(0.45, 'rgba(235,246,252,.06)'); sky.addColorStop(1, 'rgba(235,246,252,.14)');
  g.fillStyle = sky; g.fillRect(X0, 0, X1 - X0, h + 2 * pad);
  // the far bank's shadow on the water (the sun is behind it, upper left)
  for (let k = 0; k < 5; k++) {
    g.beginPath();
    for (let x = X0; x <= X1; x += step) { const y = top(x) + (0.15 + k * 0.28) * u + 0.3 * u * fbm(x / (3 * u), n + 40); x === X0 ? g.moveTo(x, y) : g.lineTo(x, y); }
    for (let x = X1; x >= X0; x -= step) g.lineTo(x, top(x) - u);
    g.closePath(); g.fillStyle = 'rgba(16,48,84,.07)'; g.fill();
  }
  // old ice floating in broken plates, each with its pale skirt under the water and its shadow
  const plates = Math.max(2, Math.round(w / (11 * u)));
  for (let i = 0; i < plates; i++) {
    const cx = X0 + (i + 0.2 + 0.6 * hash(n + i * 9.1)) * (X1 - X0) / plates, cy = pad + h * (0.25 + 0.5 * hash(n + i * 2.9));
    const R = (1.1 + 1.9 * hash(n + i * 6.3)) * u, m = 7 + Math.floor(hash(n + i) * 5), rot = hash(n + i * 3.3) * 6.28;
    const pts = Array.from({ length: m }, (_, j) => { const a = rot + j / m * 6.283 + (hash(n + i * 11 + j) - 0.5) * 0.7, r = R * (0.65 + 0.45 * hash(n + i * 13 + j * 1.7)); return [cx + Math.cos(a) * r * 1.35, cy + Math.sin(a) * r * 0.8]; });
    const poly = (dx, dy, s = 1) => { g.beginPath(); pts.forEach(([x, y], j) => { const X = cx + (x - cx) * s + dx, Y = cy + (y - cy) * s + dy; j ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); };
    poly(0, 0.15 * u, 1.35); g.fillStyle = 'rgba(190,232,240,.30)'; g.fill();      // under the water
    poly(0.35 * u, 0.4 * u); g.fillStyle = 'rgba(14,50,86,.30)'; g.fill();          // shadow, down and right
    poly(0, 0); g.fillStyle = '#eef5f8'; g.fill();
    poly(-0.12 * u, -0.12 * u, 0.82); g.fillStyle = '#fbfdfe'; g.fill();            // lit face
    poly(0, 0); g.strokeStyle = 'rgba(120,170,200,.55)'; g.lineWidth = 0.1 * u; g.stroke();
    // candled ice: a few fine cracks across the plate
    g.save(); poly(0, 0); g.clip(); g.strokeStyle = 'rgba(150,190,212,.45)'; g.lineWidth = 0.06 * u;
    for (let j = 0; j < 3; j++) { const a = hash(n + i * 17 + j) * 3.14; g.beginPath(); g.moveTo(cx - Math.cos(a) * R * 1.6, cy - Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * R * 0.3, cy + Math.sin(a) * R * 0.2); g.lineTo(cx + Math.cos(a + 0.4) * R * 1.6, cy + Math.sin(a + 0.4) * R); g.stroke(); }
    g.restore();
    // a small piece broken off beside it
    if (hash(n + i * 21) < 0.6) { const bx = cx + R * (1.6 + hash(n + i) * 0.6) * (hash(n + i * 5) < 0.5 ? -1 : 1), by = cy + (hash(n + i * 8) - 0.5) * R, br = R * 0.3;
      g.fillStyle = 'rgba(14,50,86,.28)'; g.beginPath(); g.ellipse(bx + 0.2 * u, by + 0.25 * u, br * 1.3, br * 0.8, rot, 0, 7); g.fill();
      g.fillStyle = '#f2f7fa'; g.beginPath(); g.moveTo(bx - br, by); g.lineTo(bx - br * 0.2, by - br * 0.8); g.lineTo(bx + br * 1.1, by - br * 0.2); g.lineTo(bx + br * 0.4, by + br * 0.7); g.closePath(); g.fill(); }
  }
  g.restore();
  // 3. the banks: the far bank's snow lip (lit on top, a thin dark undercut), the near bank's
  // wet edge catching the light
  g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (f, dy, style, lw) => { g.beginPath(); for (let x = X0; x <= X1; x += step) { const y = f(x) + dy; x === X0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.strokeStyle = style; g.lineWidth = lw; g.stroke(); };
  line(top, -0.1 * u, 'rgba(255,255,255,.95)', 0.45 * u);
  line(top, 0.22 * u, 'rgba(28,66,96,.35)', 0.18 * u);
  line(bot, 0.05 * u, 'rgba(240,250,255,.9)', 0.22 * u);
  line(bot, -0.22 * u, 'rgba(30,80,110,.25)', 0.3 * u);
  // spring willows on the shore: red-brown twigs in clumps, with their shadows
  for (let i = 0; i < Math.max(1, Math.round(w / (16 * u))); i++) {
    const x = X0 + (i + hash(n + i * 31)) * (X1 - X0) / Math.max(1, Math.round(w / (16 * u))), up = hash(n + i * 37) < 0.6;
    const y = up ? top(x) - (1.4 + hash(n + i) * 1.2) * u : bot(x) + (1.4 + hash(n + i) * 1.2) * u;
    for (let j = 0; j < 9; j++) {
      const a = -Math.PI / 2 + (j / 8 - 0.5) * 1.9 + (hash(n + i * 7 + j) - 0.5) * 0.3, l = (1.9 + 1.5 * hash(n + i * 9 + j)) * u;
      const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l * 0.75;
      g.strokeStyle = 'rgba(40,60,90,.16)'; g.lineWidth = 0.14 * u; g.beginPath(); g.moveTo(x + 0.2 * u, y + 0.2 * u); g.lineTo(ex + 0.9 * u, ey + 1.1 * u); g.stroke();
      g.strokeStyle = j % 3 ? '#9a4a34' : '#c0683f'; g.lineWidth = 0.16 * u; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + ex) / 2 + 0.2 * u, (y + ey) / 2, ex, ey); g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(x, y + 0.1 * u, 0.6 * u, 0.3 * u, 0, 0, 7); g.fill();
  }
  // a few stones on the shore, snow on their tops, and dry grass poking through the wet snow
  for (let i = 0; i < w / (6 * u); i++) {
    const x = X0 + hash(n + i * 12.7) * (X1 - X0), up = hash(n + i * 4.4) < 0.5;
    const y = up ? top(x) - 0.4 * u : bot(x) + 0.4 * u, r = (0.4 + 0.5 * hash(n + i * 2.2)) * u;
    if (hash(n + i * 9.9) < 0.45) {
      g.fillStyle = 'rgba(40,60,80,.25)'; g.beginPath(); g.ellipse(x + 0.25 * r, y + 0.3 * r, r * 1.2, r * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = '#7d858b'; g.beginPath(); g.ellipse(x, y, r * 1.15, r * 0.75, 0.3, 0, 7); g.fill();
      g.fillStyle = '#f6f9fb'; g.beginPath(); g.ellipse(x - 0.2 * r, y - 0.25 * r, r * 0.8, r * 0.4, 0.3, 0, 7); g.fill();
    } else {
      g.strokeStyle = 'rgba(150,128,84,.75)'; g.lineWidth = 0.08 * u;
      for (let j = 0; j < 6; j++) { const a = -1.9 + j * 0.16 + (hash(n + i + j) - 0.5) * 0.3, l = (0.6 + 0.6 * hash(n + i * 3 + j)) * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.5); g.stroke(); }
    }
  }
}

// y0, y1: the pond's shores on screen (px); w: the screen's width (px); pond: its own object.
// A pond that stops short (NATURE.pondEnd; the rules' pondEndX): the water ends in a rounded
// shore, a soaked rim round it fading into the snow, and dry snow beyond.
const endsOf = pond => NATURE.on && pond && (pond.xa != null || pond.xb != null);
function endCurve(pond, u, pad, out = 0) {
  const pts = [], sd = pond.xa != null ? -1 : 1;
  for (let i = 0; i <= 40; i++) { const y = pond.y0 + (pond.y1 - pond.y0) * i / 40; pts.push([pondEndX(pond, y) * u + sd * out, pad + (y - pond.y0) * u]); }
  return { pts, sd };
}
function pondEnds(g, u, w, h, pad, n, pond) {
  const X0 = -3 * u, X1 = w + 3 * u, far = pts => { const { sd } = pts; return sd < 0 ? X0 : X1; };
  const dry = (out, ext) => { const c = endCurve(pond, u, pad, out), F = far(c); g.beginPath(); g.moveTo(F, c.pts[0][1] - ext); g.lineTo(c.pts[0][0], c.pts[0][1] - ext); for (const [x, y] of c.pts) g.lineTo(x + c.sd * 0.4 * u * fbm(y / (1.5 * u), n + 33), y); g.lineTo(c.pts[40][0], c.pts[40][1] + ext); g.lineTo(F, c.pts[40][1] + ext); g.closePath(); };
  // the dry side: erased, softly at its edge
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < 5; k++) { dry(k * 0.35 * u, pad); g.fillStyle = 'rgba(0,0,0,.4)'; g.fill(); }
  g.restore();
  // the soaked rim round the end, fading out into dry snow
  for (let k = 7; k >= 1; k--) { const c = endCurve(pond, u, pad, k * 0.5 * u); g.beginPath(); for (const [x, y] of c.pts) g.lineTo(x + 1.2 * u * fbm(y / (1.6 * u), n + k * 3), y); g.strokeStyle = rgba(WET, (0.05 + 0.03 * (7 - k)).toFixed(3)); g.lineWidth = 1.1 * u; g.lineCap = 'round'; g.stroke(); }
  // the shore's snow lip, lit
  const c = endCurve(pond, u, pad, 0.15 * u);
  g.beginPath(); for (const [x, y] of c.pts) g.lineTo(x, y); g.strokeStyle = 'rgba(250,252,253,.85)'; g.lineWidth = 0.3 * u; g.stroke();
}
function pondSprite(u, w, h, pond, dpr) {
  const n = (pond.y0 || 0) * 0.37 + (pond.ph || 0) * 3.1, pad = 5 * u;
  const paint = sg => { paintPond(sg, u, w, h, pad, n, pond); if (endsOf(pond)) pondEnds(sg, u, w, h, pad, n, pond); };
  return { n, pad, paint, c: sprite(pond, `${w}|${u}|${dpr}|${Math.round(h)}`, w, h + 2 * pad, dpr, paint) };
}
export function drawPond(g, u, w, y0, y1, pond, t, dpr = 1) {
  const h = y1 - y0, { n, pad, paint, c } = pondSprite(u, w, h, pond, dpr);
  blit(g, c, 0, y0 - pad, w, h + 2 * pad, paint);
  // what moves: ripples drifting with the wind, cat's-paws, and glints that slide as you pass
  const { top, bot } = shores(n, u, h, pad, pond);
  g.save();
  g.beginPath(); g.moveTo(-2 * u, top(-2 * u) + y0 - pad);
  for (let x = 0; x <= w + 2 * u; x += u) g.lineTo(x, top(x) + y0 - pad);
  for (let x = w + 2 * u; x >= -2 * u; x -= u) g.lineTo(x, bot(x) + y0 - pad);
  g.closePath(); g.clip();
  if (endsOf(pond)) {
    // (and only on the water side of a pond's end)
    const c = endCurve(pond, u, pad), F = c.sd < 0 ? w + 3 * u : -3 * u;
    g.beginPath(); g.moveTo(F, y0 - pad - 4 * u); g.lineTo(c.pts[0][0], y0 - pad - 4 * u); for (const [x, y] of c.pts) g.lineTo(x, y + y0 - pad); g.lineTo(c.pts[40][0], y1 + pad + 4 * u); g.lineTo(F, y1 + pad + 4 * u); g.closePath(); g.clip();
  }
  g.lineCap = 'round';
  const nr = Math.round(w * h / (90 * u * u));
  for (let i = 0; i < nr; i++) {
    const x = ((hash(n + i * 1.9) * w + t * 1.6 * u * (0.5 + hash(n + i))) % (w + 4 * u)) - 2 * u;
    const y = y0 + 1.8 * u + hash(n + i * 3.3) * (h - 3.6 * u), r = (0.8 + hash(n + i * 2.7) * 1.3) * u;
    const life = 0.5 + 0.5 * Math.sin(t * 0.9 + i * 2.1);
    g.strokeStyle = `rgba(235,248,255,${(0.18 + 0.3 * life).toFixed(2)})`; g.lineWidth = 0.16 * u;
    g.beginPath(); g.ellipse(x, y, r, r * 0.28, 0, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  }
  // a cat's-paw: a patch of wind-roughened water, a little darker, crossing slowly
  for (let i = 0; i < 2; i++) {
    const x = ((hash(n + i * 7.3) * w + t * 3 * u) % (w + 16 * u)) - 8 * u, y = y0 + h * (0.35 + 0.3 * hash(n + i * 5.1));
    const gr = g.createRadialGradient(x, y, 0, x, y, 6 * u);
    gr.addColorStop(0, 'rgba(18,58,96,.16)'); gr.addColorStop(1, 'rgba(18,58,96,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 6 * u, 1.8 * u, 0, 0, 7); g.fill();
  }
  // glints: tied to the screen, not the water, so they slide over it as you ski down
  for (let i = 0; i < Math.round(w / (7 * u)); i++) {
    const x = hash(i * 3.1) * w, yy = y0 - pad + ((hash(i * 5.7) * 40 * u - y0 * 0.35) % (h + 2 * pad) + h + 2 * pad) % (h + 2 * pad);
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
    if (tw < 0.35) continue;
    const r = (0.25 + 0.35 * tw) * u;
    g.fillStyle = `rgba(255,255,255,${(0.55 * tw).toFixed(2)})`;
    g.beginPath(); g.moveTo(x - r * 1.8, yy); g.lineTo(x, yy - r * 0.35); g.lineTo(x + r * 1.8, yy); g.lineTo(x, yy + r * 0.35); g.closePath(); g.fill();
  }
  g.restore();
}

// ---------- ice ----------
// Hardpack scraped to glass: grey-blue with darker clear patches and frosted pale ones, long
// scrapes down the fall line where edges have skidded, snow dust blown across it, the snow's
// edge feathering over it, and a lip of snow shading its upper-left rim. A big one (the Frozen
// Lake) also has drifts on its shores, cracks, and bubbles caught in the ice. Live on top: a
// glare that slides across as you pass. Its outline stays close to the ellipse the skis feel.
const ICE_HI = [222, 234, 242], ICE_MID = [176, 202, 220], ICE_DK = [120, 156, 184];
function iceOutline(p, u, n) {
  if (NATURE.on) return rimPx(p, u, 1, 64);
  const pts = [], m = 48, rx = p.rx * u, ry = p.ry * u;
  for (let i = 0; i < m; i++) {
    const a = i / m * 6.283, r = 1 + 0.05 * fbm(a * 1.6, n) + 0.02 * fbm(a * 6, n + 4);
    pts.push([Math.cos(a) * rx * r, Math.sin(a) * ry * r]);
  }
  return pts;
}
function smoothPath(g, pts, ox = 0, oy = 0, s = 1) {
  const P = pts.map(([x, y]) => [x * s + ox, y * s + oy]), m = P.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.beginPath(); let q = mid(P[m - 1], P[0]); g.moveTo(q[0], q[1]);
  for (let i = 0; i < m; i++) { const b = P[i], c = mid(b, P[(i + 1) % m]); g.quadraticCurveTo(b[0], b[1], c[0], c[1]); }
  g.closePath();
}
function paintIce(g, p, u, n, cx, cy) {
  const pts = iceOutline(p, u, n), rx = p.rx * u, ry = p.ry * u, big = p.rx * p.ry > 180;
  const shape = (s = 1, dx = 0, dy = 0) => smoothPath(g, pts, cx + dx, cy + dy, s);
  const nat = NATURE.on;
  if (nat) {
    // (Jack, round 1: ice should look like it belongs, where the ground pools water that freezes):
    // a hollow in the snow. Its upper bank shades it, more and further on the uphill side; its
    // lower bank rises back to the light. The snow slopes down into the ice all round.
    for (let k = 12; k >= 1; k--) { shape(1 + k * 0.03, 0, -k * 0.16 * u); g.fillStyle = `rgba(132,156,182,${(0.026 + 0.004 * (12 - k)).toFixed(3)})`; g.fill(); }
    shape(1.07, 0.2 * u, 0.9 * u); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill();
    for (let k = 5; k >= 1; k--) { shape(1 + k * 0.012); g.fillStyle = 'rgba(170,190,208,.12)'; g.fill(); }
    // the ice: deeper water froze dark and clear in the middle, the shallows froze pale and frosty
    shape(); g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
    const deep = g.createRadialGradient(-rx * 0.08, -rx * 0.1, 0, 0, 0, rx * 1.05);
    deep.addColorStop(0, rgba([92, 132, 162], 1)); deep.addColorStop(0.5, rgba(mix(ICE_DK, ICE_MID, 0.35), 1)); deep.addColorStop(0.8, rgba(ICE_MID, 1)); deep.addColorStop(1, rgba(mix(ICE_HI, [240, 246, 250], 0.5), 1));
    g.fillStyle = deep; g.restore(); g.fill();
    g.save(); shape(); g.clip();
    // the shore's shallows: frosted rings that follow the outline, broken up
    for (let k = 1; k <= 7; k++) {
      shape(1.02); const sc = 1 - k * 0.03 - 0.02 * hash(n + k), P = pts.map(([x, y], i) => { const w = 1 + 0.04 * fbm(i / 5, n + k * 3); return [cx + x * sc * w, cy + y * sc * w]; });
      g.moveTo(P[0][0], P[0][1]); for (let i = P.length - 1; i >= 0; i--) g.lineTo(P[i][0], P[i][1]); g.closePath();
      g.fillStyle = 'rgba(244,249,252,.075)'; g.fill();
    }
    g.restore();
  } else {
  // the snow round it, thinned to a grey film where it meets the ice
  for (let k = 4; k >= 1; k--) { shape(1 + k * 0.025, 0, 0); g.fillStyle = `rgba(196,212,226,${(0.1 + 0.05 * (4 - k)).toFixed(2)})`; g.fill(); }
  shape();
  const base = g.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  base.addColorStop(0, rgba(ICE_HI, 1)); base.addColorStop(0.5, rgba(ICE_MID, 1)); base.addColorStop(1, rgba(mix(ICE_MID, ICE_HI, 0.5), 1));
  g.fillStyle = base; g.fill();
  }
  g.save(); shape(); g.clip();
  // clear dark patches (old water frozen hard) and frosted pale ones
  const area = rx * ry / (u * u);
  for (let i = 0; i < Math.max(4, area / 18); i++) {
    const a = hash(n + i * 1.7) * 6.283, d = Math.sqrt(hash(n + i * 2.9)), x = cx + Math.cos(a) * rx * d * 0.9, y = cy + Math.sin(a) * ry * d * 0.9;
    const r = (1.5 + 3.5 * hash(n + i * 4.1)) * u * (big ? 1.6 : 1), dark = hash(n + i * 6.7) < (nat ? 0.8 : 0.55);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, dark ? rgba(ICE_DK, 0.45) : 'rgba(245,250,252,.5)'); gr.addColorStop(1, dark ? rgba(ICE_DK, 0) : 'rgba(245,250,252,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.3, r * 0.9, hash(n + i) * 3, 0, 7); g.fill();
  }
  if (big) {
    // bubbles caught in the ice, in little strings
    for (let i = 0; i < area / 10; i++) {
      const x = cx + (hash(n + i * 3.3) - 0.5) * rx * 1.7, y = cy + (hash(n + i * 5.1) - 0.5) * ry * 1.7;
      for (let j = 0; j < 4; j++) {
        const r = (0.12 + 0.18 * hash(n + i * 7 + j)) * u;
        g.fillStyle = 'rgba(250,253,255,.75)'; g.beginPath(); g.ellipse(x + j * 0.5 * u, y + j * 0.3 * u, r * 1.4, r, 0.4, 0, 7); g.fill();
      }
    }
    // cracks: long white lines that branch, with a faint blue shadow beside them
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < Math.max(3, area / 70); i++) {
      let x = cx + (hash(n + i * 9.1) - 0.5) * rx * 1.6, y = cy + (hash(n + i * 4.7) - 0.5) * ry * 1.6, a = hash(n + i * 2.2) * 6.283;
      const seg = [[x, y]];
      for (let k = 0; k < 9; k++) { a += (hash(n + i * 13 + k) - 0.5) * 1.1; x += Math.cos(a) * 1.6 * u; y += Math.sin(a) * 1.6 * u; seg.push([x, y]); }
      for (const [dx, col, lw] of [[0.12 * u, 'rgba(70,110,150,.35)', 0.2], [0, 'rgba(255,255,255,.85)', 0.12]]) {
        g.beginPath(); seg.forEach(([sx, sy], k) => (k ? g.lineTo(sx + dx, sy + dx) : g.moveTo(sx + dx, sy + dx))); g.strokeStyle = col; g.lineWidth = lw * u; g.stroke();
      }
    }
  }
  // scrapes down the fall line: pairs of fine white lines where edges skidded
  g.lineCap = 'round';
  for (let i = 0; i < Math.max(6, rx / (1.1 * u)) * (nat ? 0.4 : 1); i++) {
    const x = cx + (hash(n + i * 2.13) - 0.5) * rx * 1.8, len = (0.4 + 0.6 * hash(n + i * 3.1)) * ry * 2, y = cy - ry + hash(n + i * 4.9) * (ry * 2 - len * 0.5);
    const bend = (hash(n + i * 5.3) - 0.5) * 3 * u, a = 0.18 + 0.3 * hash(n + i * 8.3);
    for (const off of [0, 0.35 * u]) {
      g.strokeStyle = `rgba(255,255,255,${a.toFixed(2)})`; g.lineWidth = 0.09 * u;
      g.beginPath(); g.moveTo(x + off, y); g.quadraticCurveTo(x + bend + off, y + len / 2, x - bend * 0.4 + off, y + len); g.stroke();
    }
  }
  // snow dust blown across it in long diagonal wisps
  for (let i = 0; i < Math.max(3, area / 25) * (nat ? 0.5 : 1); i++) {
    const x = cx + (hash(n + i * 6.1) - 0.5) * rx * 1.8, y = cy + (hash(n + i * 7.9) - 0.5) * ry * 1.8, l = (3 + 5 * hash(n + i * 1.1)) * u;
    const gr = g.createLinearGradient(x - l, y - l * 0.3, x + l, y + l * 0.3);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, l, 0.35 * u, 0.32, 0, 7); g.fill();
  }
  // the snow's lip shades the upper-left rim; the lower-right rim catches the light
  g.save(); shape(); g.clip(); shape(1, 0.55 * u, 0.65 * u); g.rect(cx - rx * 3, cy - ry * 3, rx * 6, ry * 6); g.fillStyle = nat ? 'rgba(60,96,130,.2)' : 'rgba(60,96,130,.14)'; g.fill('evenodd'); g.restore();
  g.restore();
  if (nat) {
    // the edge: snow drifted out over the ice in tongues from the uphill side, the wind's way,
    // and a dusting of loose snow thinning out toward the middle
    g.save(); shape(1.02); g.clip();
    const m = pts.length;
    for (let i = 0; i < m * (big ? 0.5 : 0.35); i++) {
      const j = Math.floor(hash(n + i * 1.9) * m), [px, py] = pts[j], [qx, qy] = pts[(j + 2) % m];
      if (py > ry * 0.35 && hash(n + i * 8.1) < 0.7) continue;            // (mostly on the upper shore)
      const tx = qx - px, ty = qy - py, tl = Math.hypot(tx, ty) || 1, l = (1.2 + 2.6 * hash(n + i * 3.7)) * u * (big ? 1.6 : 1), wd = (0.35 + 0.5 * hash(n + i * 5.5)) * u;
      const x = cx + px * 0.97, y = cy + py * 0.97, a = Math.atan2(ty, tx) + (hash(n + i * 2.9) - 0.5) * 0.5;
      const gr = g.createRadialGradient(x, y, 0, x, y, l);
      gr.addColorStop(0, 'rgba(250,252,253,.85)'); gr.addColorStop(0.6, 'rgba(250,252,253,.45)'); gr.addColorStop(1, 'rgba(250,252,253,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, l, wd, a, 0, 7); g.fill();
    }
    for (let i = 0; i < m * (big ? 3 : 1.6); i++) {
      const [px, py] = pts[Math.floor(hash(n + i * 4.3) * m)], k = 1 - 0.28 * hash(n + i * 6.1) ** 2, r = (0.08 + 0.14 * hash(n + i * 7.7)) * u;
      g.fillStyle = `rgba(252,253,255,${(0.35 + 0.4 * hash(n + i * 9.9)).toFixed(2)})`; g.beginPath(); g.arc(cx + px * k, cy + py * k, r, 0, 7); g.fill();
    }
    g.restore();
  } else
  // the edge: the snow feathering out over the ice in small tufts
  for (let i = 0; i < pts.length * (big ? 1.2 : 0.7); i++) {
    const [px, py] = pts[Math.floor(hash(n + i * 1.9) * pts.length)], k = 0.97 + 0.05 * hash(n + i * 3.7);
    const x = cx + px * k, y = cy + py * k, r = (0.8 + 1.4 * hash(n + i * 5.5)) * u * (big ? 1.5 : 1);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(250,252,253,.75)'); gr.addColorStop(1, 'rgba(250,252,253,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  if (big) {
    // dry reeds poking through the snow on the shore
    g.strokeStyle = 'rgba(150,126,80,.8)'; g.lineWidth = 0.09 * u;
    for (let i = 0; i < 12; i++) {
      const [px, py] = pts[Math.floor(hash(n + i * 7.3) * pts.length)], x = cx + px * 1.06, y = cy + py * 1.04;
      for (let j = 0; j < 5; j++) { const a = -1.57 + (j - 2) * 0.22 + (hash(n + i * 3 + j) - 0.5) * 0.2, l = (0.9 + 0.9 * hash(n + i + j * 1.3)) * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.6); g.stroke(); }
    }
  }
}
// The ice patch's still painting, copied in; then the glare that slides as you pass.
function iceSprite(u, p, dpr) {
  const R = blobReach(p), n = p.x * 7.1 + p.y * 0.73, pad = (NATURE.on ? 5 : 3) * u, f = NATURE.on ? 1.4 : 1.12, W = (R.x * 2 * f) * u + 2 * pad, H = (R.y * 2 * f) * u + 2 * pad;
  const paint = sg => paintIce(sg, p, u, n, W / 2, H / 2);
  return { n, W, H, paint, c: sprite(p, 'ice', W, H, dpr, paint, u) };
}
export function drawIce(g, u, p, sx, sy, t, dpr = 1) {
  const { n, W, H, paint, c } = iceSprite(u, p, dpr), X = sx(p.x), Y = sy(p.y);
  blit(g, c, X - W / 2, Y - H / 2, W, H, paint);
  // glare: a soft bright band tied to the screen, so it slides down the ice as you ski
  const pts = iceOutline(p, u, n);
  g.save(); smoothPath(g, pts, X, Y); g.clip();
  const gy = (Y * 0.45) % (H * 1.4), gr = g.createLinearGradient(X - p.rx * u, Y - p.ry * u + gy - H * 0.2, X + p.rx * u, Y - p.ry * u + gy + H * 0.1);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.38)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(X - W / 2, Y - H / 2, W, H);
  g.restore();
}

// ---------- slush ----------
// Wet spring snow across the hill: warm grey with a blue wet sheen, pitted all over with sun
// cups (each hollow shaded on its upper-left wall and lit on the lower right), small puddles that
// hold the sky, grit from the trees, earlier skiers' ruts with their wet spray, and a soaked edge
// that fades into the dry snow. It crosses the run (you must cross it), so its shape is in its
// edges.
const SLUSH = [228, 226, 216], SLUSH_DK = [150, 156, 158], SLUSH_WET = [182, 200, 212];
function paintSlush(g, u, w, h, pad, n, r) {
  const E = NATURE.on && r ? bandEdges('slush', r.first || r, r.last || r, u, pad, 0.4, n) : null;
  const top = E ? E.top : x => pad + u * (1.2 * fbm(x / (8 * u), n) + 0.4 * fbm(x / (2.2 * u), n + 3));
  const bot = E ? E.bot : x => pad + h + u * (1.2 * fbm(x / (8 * u), n + 11) + 0.4 * fbm(x / (2.2 * u), n + 14));
  const X0 = -2 * u, X1 = w + 2 * u, step = Math.max(2, u * 0.5);
  const band = (dT, dB, rough = 0, seed = 0) => {
    g.beginPath();
    for (let x = X0; x <= X1; x += step) { const y = top(x) + dT + (rough ? rough * u * fbm(x / (1.5 * u), n + seed) : 0); x === X0 ? g.moveTo(x, y) : g.lineTo(x, y); }
    for (let x = X1; x >= X0; x -= step) g.lineTo(x, bot(x) + dB - (rough ? rough * u * fbm(x / (1.5 * u), n + seed + 5) : 0));
    g.closePath();
  };
  // soaked edge fading out (round 2, Jack: "needs to look more natural, like it belongs there":
  // a wider, raggeder fringe, stray wet spots out beyond it, and a body that thins to the snow
  // under it in places instead of a solid sheet)
  const nat = !!E;
  for (let k = nat ? 9 : 6; k >= 1; k--) { band(-k * (nat ? 0.6 : 0.45) * u, k * (nat ? 0.6 : 0.45) * u, nat ? 2.4 : 1.2, k); g.fillStyle = rgba(SLUSH, (nat ? 0.03 + 0.03 * (9 - k) : 0.05 + 0.04 * (6 - k)).toFixed(2)); g.fill(); }
  if (nat) {
    for (let i = 0; i < w / (2.2 * u); i++) {
      const x = X0 + hash(n + i * 2.3) * (X1 - X0), up = hash(n + i * 4.1) < 0.5, y = (up ? top(x) - (1 + 4 * hash(n + i * 5.3)) * u : bot(x) + (1 + 4 * hash(n + i * 5.3)) * u), r = (0.6 + 1.6 * hash(n + i * 6.7)) * u;
      const m = 8, pts = Array.from({ length: m }, (_, j) => { const a = j / m * 6.283, q = 1 + 0.5 * (hash(n + i * 9 + j) - 0.5); return [Math.cos(a) * r * 1.5 * q, Math.sin(a) * r * 0.7 * q]; });
      smoothPath(g, pts, x, y); g.fillStyle = rgba(SLUSH, (0.2 + 0.3 * hash(n + i)).toFixed(2)); g.fill();
    }
  }
  band(0, 0, nat ? 1.4 : 0.6, 9); g.fillStyle = rgba(SLUSH, 1); g.fill();
  if (nat) {
    // the body thins to the snow under it here and there: drier lobes reaching in from the edges
    g.save(); band(0, 0, 1.4, 9); g.clip(); g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < w * h / (70 * u * u); i++) {
      const x = X0 + hash(n + i * 3.7) * (X1 - X0), f = hash(n + i * 8.3), yt = top(x), yb = bot(x), y = yt + (yb - yt) * (f < 0.5 ? f * 0.5 : 1 - (1 - f) * 0.5), r = (2 + 5 * hash(n + i * 1.1)) * u;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.5, r * 0.75, (hash(n + i) - 0.5) * 0.8, 0, 7); g.fill();
    }
    g.restore();
  }
  g.save(); band(0, 0, nat ? 1.4 : 0.6, 9); g.clip();
  // wetter and drier patches
  for (let i = 0; i < w * h / (60 * u * u); i++) {
    const x = X0 + hash(n + i * 1.3) * (X1 - X0), y = pad + hash(n + i * 2.7) * h, r = (3 + 6 * hash(n + i * 3.1)) * u;
    const gr = g.createRadialGradient(x, y, 0, x, y, r), wet = hash(n + i * 4.9) < 0.5;
    gr.addColorStop(0, wet ? rgba(SLUSH_WET, 0.3) : 'rgba(250,249,244,.5)'); gr.addColorStop(1, wet ? rgba(SLUSH_WET, 0) : 'rgba(250,249,244,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.4, r * 0.8, 0, 0, 7); g.fill();
  }
  // sun cups: a jittered grid of hollows
  const cell = 4.4 * u;
  for (let gy = -1; gy * cell < h + 2 * pad; gy++) for (let gx = -1; gx * cell < w + 2 * u; gx++) {
    const k = gx * 131 + gy * 17 + n, x = gx * cell + (hash(k) - 0.5) * cell * 0.8 + (gy % 2) * cell * 0.5, y = gy * cell + (hash(k + 1.3) - 0.5) * cell * 0.8;
    if (hash(k + 9.1) < (nat ? 0.35 + 0.45 * (0.5 + 0.5 * fbm(x / (9 * u), n + 17)) : 0.5)) continue;
    const r = cell * (nat ? 0.2 + 0.45 * hash(k + 2.1) : 0.3 + 0.25 * hash(k + 2.1)), sq = 0.55 + 0.2 * hash(k + 3.3);
    g.fillStyle = rgba(SLUSH_DK, 0.1); g.beginPath(); g.ellipse(x - 0.16 * r, y - 0.16 * r, r, r * sq, 0, 0, 7); g.fill();
    g.fillStyle = rgba(SLUSH, 0.9); g.beginPath(); g.ellipse(x + 0.1 * r, y + 0.12 * r, r * 0.85, r * sq * 0.82, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(252,251,247,.55)'; g.beginPath(); g.ellipse(x + 0.45 * r, y + 0.42 * r * sq, r * 0.55, r * sq * 0.25, 0.3, 0, 7); g.fill();
  }
  // grit: needles and bits of bark, a fine warm speckle
  for (let i = 0; i < w * h / (40 * u * u); i++) {
    const x = X0 + hash(n + i * 0.91) * (X1 - X0), y = pad + hash(n + i * 1.77) * h;
    g.fillStyle = hash(n + i * 2.5) < 0.6 ? 'rgba(110,92,66,.16)' : 'rgba(90,100,80,.12)';
    g.fillRect(x, y, 0.12 * u, 0.12 * u * (1 + 2 * hash(n + i)));
  }
  // earlier skiers' ruts: a pair of wet grooves with spray piled on the outside of each turn
  g.lineCap = 'round';
  for (let i = 0; i < Math.max(1, Math.round(w / (22 * u))); i++) {
    const x0 = X0 + (i + 0.5) * (X1 - X0) / Math.max(1, Math.round(w / (22 * u))) + (hash(n + i) - 0.5) * 6 * u, A = (2 + 2 * hash(n + i * 3)) * u, ph = hash(n + i * 5) * 6;
    const xAt = nat ? y => x0 + A * Math.sin(y / ((4 + 2 * hash(n + i * 7)) * u) + ph + 0.8 * fbm(y / (6 * u), n + i)) + 1.5 * u * fbm(y / (11 * u), n + i * 2) : y => x0 + A * Math.sin(y / (4.5 * u) + ph);
    for (const [off, col, lw] of [[0, 'rgba(130,142,148,.28)', 0.32], [0.55 * u, 'rgba(130,142,148,.28)', 0.32], [0.2 * u, 'rgba(250,248,242,.35)', 0.12]]) {
      g.beginPath(); for (let y = -pad; y <= h + 3 * pad; y += u * 0.5) { const x = xAt(y) + off; y <= -pad ? g.moveTo(x, y) : g.lineTo(x, y); } g.strokeStyle = col; g.lineWidth = lw * u; g.stroke();
    }
  }
  // puddles in the hollows, holding the sky
  for (let i = 0; i < w * h / (520 * u * u); i++) {
    const x = X0 + hash(n + i * 7.7) * (X1 - X0), y = pad + (0.1 + 0.8 * hash(n + i * 3.9)) * h, r = (1.1 + 1.6 * hash(n + i * 6.1)) * u;
    const m = 9, pts = Array.from({ length: m }, (_, j) => { const a = j / m * 6.283, q = 1 + 0.35 * (hash(n + i * 11 + j) - 0.5); return [x + Math.cos(a) * r * 1.6 * q, y + Math.sin(a) * r * 0.75 * q]; });
    smoothPath(g, pts.map(([a, b]) => [a - x, b - y]), x + 0.15 * u, y + 0.2 * u); g.fillStyle = 'rgba(110,124,132,.22)'; g.fill();
    smoothPath(g, pts.map(([a, b]) => [a - x, b - y]), x, y); g.fillStyle = 'rgba(164,196,214,.75)'; g.fill();
    smoothPath(g, pts.map(([a, b]) => [(a - x) * 0.6, (b - y) * 0.4]), x - 0.3 * r, y - 0.15 * r); g.fillStyle = 'rgba(236,246,252,.55)'; g.fill();
  }
  g.restore();
  // a soft darker line where the wet starts, on its lower edge (natural: broken and faint)
  g.beginPath(); let on = false;
  for (let x = X0; x <= X1; x += step) { if (nat && fbm(x / (4 * u), n + 29) < -0.1) { on = false; continue; } const y = bot(x); on ? g.lineTo(x, y) : g.moveTo(x, y); on = true; }
  g.strokeStyle = nat ? 'rgba(140,134,116,.18)' : 'rgba(140,134,116,.35)'; g.lineWidth = 0.3 * u; g.stroke();
}
function slushSprite(u, w, h, r, dpr) {
  const n = (r.y0 || 0) * 0.53 + 2.2, pad = (NATURE.on ? 7 : 4) * u;
  const paint = sg => paintSlush(sg, u, w, h, pad, n, r);
  return { pad, paint, c: sprite(`slush:${r.y0}:${r.y1}`, `${w}|${u}|${dpr}|${Math.round(h)}`, w, h + 2 * pad, dpr, paint) };
}
export function drawSlush(g, u, w, y0, y1, r, dpr = 1) {
  const h = y1 - y0, { pad, paint, c } = slushSprite(u, w, h, r, dpr);
  blit(g, c, 0, y0 - pad, w, h + 2 * pad, paint);
}

// ---------- creeks and snow bridges ----------
// A creek cut into the snow: overhanging snow lips on both banks, the far bank's wall lit by the
// sun, the near bank's lip shading the water under it, dark clear water paler over the gravel at
// its edges, stones with snow caps, and snow bridges spanning it as arches, thinning blue in the
// middle, with their shadows on the water. Live: riffles below the stones and glints on the flow.
function creekGeom(c, u, w, yAt) {
  const xs = [];
  for (let x = -3; x <= w / u + 3; x += 0.5) xs.push(x);
  const ys = xs.map(yAt), lo = Math.min(...ys) - c.h - 5, hi = Math.max(...ys) + c.h + 5;
  return { xs, ys, lo, hi };
}
function paintCreek(g, c, u, w, yAt, G) {
  const { xs, ys, lo } = G, h = c.h, n = c.y * 0.61 + 3;
  const X = x => x * u, Y = y => (y - lo) * u;
  const edge = (i, side, k) => ys[i] + side * (h + 0.45 * fbm(xs[i] / 3.2, n + k) + 0.18 * fbm(xs[i] / 0.9, n + k + 2));
  const band = (a, b, ka = 0, kb = 20) => {
    g.beginPath(); xs.forEach((x, i) => (i ? g.lineTo(X(x), Y(edge(i, -1, ka) + a)) : g.moveTo(X(x), Y(edge(i, -1, ka) + a))));
    for (let i = xs.length - 1; i >= 0; i--) g.lineTo(X(xs[i]), Y(edge(i, 1, kb) + b));
    g.closePath();
  };
  // the cut: the far (downhill) bank's wall, lit, seen from above
  band(-0.2, 0.9); g.fillStyle = '#c7d6e2'; g.fill();
  band(0.2, 0.2); g.fillStyle = '#a8bfd0'; g.fill();
  // the water: pale over the gravel at its edges, dark down the middle
  band(0.45, -0.15); g.fillStyle = '#6f97ad'; g.fill();
  band(0.9, -0.6); g.fillStyle = '#41677f'; g.fill();
  band(h * 0.55, -h * 0.5); g.fillStyle = '#2e5168'; g.fill();
  g.save(); band(0.45, -0.15); g.clip();
  // gravel under the shallows
  for (let i = 0; i < xs.length * 1.5; i++) {
    const j = Math.floor(hash(n + i * 1.3) * xs.length), side = hash(n + i * 2.1) < 0.5 ? -1 : 1, y = ys[j] + side * h * (0.55 + 0.35 * hash(n + i * 3.7));
    g.fillStyle = hash(n + i * 5.3) < 0.5 ? 'rgba(150,140,120,.35)' : 'rgba(90,110,120,.35)';
    g.beginPath(); g.ellipse(X(xs[j]), Y(y), (0.12 + 0.18 * hash(n + i)) * u, (0.09 + 0.1 * hash(n + i * 7)) * u, hash(n + i * 9) * 3, 0, 7); g.fill();
  }
  // the near bank's lip shades the water under it
  band(0.2, -h * 2 + 1.6); g.fillStyle = 'rgba(14,34,52,.28)'; g.fill();
  g.restore();
  // stones in the stream, snow-capped, each with a soft dark side
  for (let i = 0; i < w / (4 * u); i++) {
    const j = Math.floor(hash(n + i * 4.7) * xs.length), y = ys[j] + (hash(n + i * 6.1) - 0.5) * h * 1.1, x = xs[j], r = (0.35 + 0.45 * hash(n + i * 8.3)) * u;
    g.fillStyle = 'rgba(12,30,46,.35)'; g.beginPath(); g.ellipse(X(x) + 0.2 * r, Y(y) + 0.3 * r, r * 1.2, r * 0.85, 0, 0, 7); g.fill();
    g.fillStyle = '#6d7880'; g.beginPath(); g.ellipse(X(x), Y(y), r * 1.15, r * 0.8, 0.3, 0, 7); g.fill();
    g.fillStyle = 'rgba(247,250,251,.85)'; g.beginPath(); g.ellipse(X(x) - 0.3 * r, Y(y) - 0.3 * r, r * 0.55, r * 0.3, 0.3, 0, 7); g.fill();
  }
  // the bridges: snow arches, thinning blue in the middle, their shadows on the water
  for (const b of c.bridges) {
    const a = b.x - b.half, z = b.x + b.half, ya = yAt(a), yz = yAt(z), ym = yAt(b.x), pin = Math.min(0.6, b.half * 0.18);
    // shadow: down and right of the span, on the water
    g.fillStyle = 'rgba(10,26,40,.45)';
    g.beginPath(); g.moveTo(X(z), Y(yz - h + 0.6)); g.quadraticCurveTo(X(z + 1.6), Y(ym), X(z + 1.2), Y(yz + h - 0.2)); g.lineTo(X(z - 0.2), Y(yz + h - 0.2)); g.closePath(); g.fill();
    const span = () => {
      g.beginPath(); g.moveTo(X(a - 0.7), Y(ya - h - 0.9));
      g.quadraticCurveTo(X(a + pin), Y(ym), X(a - 0.7), Y(ya + h + 0.9));
      g.lineTo(X(z + 0.7), Y(yz + h + 0.9));
      g.quadraticCurveTo(X(z - pin), Y(ym), X(z + 0.7), Y(yz - h - 0.9)); g.closePath();
    };
    span(); g.fillStyle = '#fbfcfd'; g.fill();
    g.save(); span(); g.clip();
    // thinning over the water: a blue sag down the middle, and the lit left edge
    const gr = g.createRadialGradient(X(b.x), Y(ym), 0, X(b.x), Y(ym), (b.half + h) * u * 0.8);
    gr.addColorStop(0, 'rgba(150,182,206,.45)'); gr.addColorStop(1, 'rgba(150,182,206,0)');
    g.fillStyle = gr; g.fillRect(X(a - 2), Y(ym - h - 3), (z - a + 4) * u, (2 * h + 6) * u);
    g.fillStyle = 'rgba(80,112,140,.25)'; g.fillRect(X(z - 0.35), Y(ym - h - 3), 0.5 * u, (2 * h + 6) * u);
    g.restore();
    g.strokeStyle = 'rgba(110,140,166,.6)'; g.lineWidth = 0.13 * u; g.beginPath();
    g.moveTo(X(a - 0.7), Y(ya - h - 0.9)); g.quadraticCurveTo(X(a + pin), Y(ym), X(a - 0.7), Y(ya + h + 0.9));
    g.moveTo(X(z + 0.7), Y(yz - h - 0.9)); g.quadraticCurveTo(X(z - pin), Y(ym), X(z + 0.7), Y(yz + h + 0.9)); g.stroke();
    if (b.line) {
      g.strokeStyle = 'rgba(150,172,193,.55)'; g.lineWidth = 0.14 * u; g.beginPath();
      for (const f of [-0.3, 0.3]) { const x = X(b.x + f * b.half); g.moveTo(x, Y(ym - h - 1.8)); g.lineTo(x, Y(ym + h + 1.8)); }
      g.stroke();
    }
  }
  // the snow lips, overhanging a little, lit on top, each with a crisp blue undercut
  for (const side of [-1, 1]) {
    g.beginPath();
    xs.forEach((x, i) => { const y = Y(edge(i, side, side < 0 ? 0 : 20) + side * -0.05); i ? g.lineTo(X(x), y) : g.moveTo(X(x), y); });
    for (let i = xs.length - 1; i >= 0; i--) g.lineTo(X(xs[i]), Y(ys[i] + side * (h + 3.2)));
    g.closePath(); g.fillStyle = '#fbfcfd'; g.fill();
    g.beginPath(); xs.forEach((x, i) => { const y = Y(edge(i, side, side < 0 ? 0 : 20)); i ? g.lineTo(X(x), y) : g.moveTo(X(x), y); });
    g.strokeStyle = side < 0 ? 'rgba(70,104,134,.55)' : 'rgba(150,176,198,.7)'; g.lineWidth = (side < 0 ? 0.22 : 0.14) * u; g.stroke();
    // little icicle teeth under the near lip
    if (side < 0) for (let i = 0; i < xs.length; i += 2) if (hash(n + i * 1.7) < 0.35) { const x = X(xs[i]), y = Y(edge(i, -1, 0)); g.fillStyle = 'rgba(220,238,248,.85)'; g.beginPath(); g.moveTo(x - 0.12 * u, y); g.lineTo(x, y + (0.25 + 0.35 * hash(n + i)) * u); g.lineTo(x + 0.12 * u, y); g.fill(); }
  }
  // soft snow mounded along each bank, with its shadow on the downhill side
  for (const side of [-1, 1]) for (let i = 0; i < xs.length; i += 3) {
    if (hash(n + i * 2.9 + side) < 0.5) continue;
    const x = X(xs[i]), y = Y(ys[i] + side * (h + 1.3 + 0.8 * hash(n + i))), r = (0.8 + 1.2 * hash(n + i * 3.1)) * u;
    g.fillStyle = 'rgba(120,150,180,.14)'; g.beginPath(); g.ellipse(x + 0.3 * u, y + 0.45 * u, r * 1.6, r * 0.6, 0, 0, 7); g.fill();
    g.fillStyle = '#fdfefe'; g.beginPath(); g.ellipse(x, y, r * 1.6, r * 0.6, 0, 0, 7); g.fill();
  }
  // the wands go on top of the snow
  for (const b of c.bridges) {
    const a = b.x - b.half, z = b.x + b.half;
    // bamboo wands at the near corners, orange tape at the top, with shadows on the snow
    for (const x of [a - 0.4, z + 0.4]) {
      const y0 = Y(yAt(x) - h - 1.3);
      g.strokeStyle = 'rgba(60,90,120,.25)'; g.lineWidth = 0.18 * u; g.beginPath(); g.moveTo(X(x), y0); g.lineTo(X(x) + 1.6 * u, y0 + 1.2 * u); g.stroke();
      g.strokeStyle = '#a07c46'; g.lineWidth = 0.2 * u; g.beginPath(); g.moveTo(X(x), y0); g.lineTo(X(x), y0 - 2.3 * u); g.stroke();
      g.fillStyle = '#e8641c'; g.beginPath(); g.moveTo(X(x), y0 - 2.4 * u); g.lineTo(X(x) + 0.9 * u, y0 - 2.2 * u); g.lineTo(X(x), y0 - 1.8 * u); g.closePath(); g.fill();
    }
  }
}
function creekSprite(u, c, w, yAt, dpr) {
  const G = creekGeom(c, u, w, yAt), H = (G.hi - G.lo) * u;
  const paint = sg => paintCreek(sg, c, u, w, yAt, G);
  return { G, H, paint, c: sprite(c, `${w}|${u}|${dpr}`, w, H, dpr, paint) };
}
export function drawCreek(g, u, c, sx, sy, w, yAt, t = 0, dpr = 1) {
  const { G, H, paint, c: cv } = creekSprite(u, c, w, yAt, dpr);
  blit(g, cv, 0, sy(G.lo), w, H, paint);
  // riffles: short bright strokes drifting down the stream, and a few glints
  const n = c.y * 0.61 + 3, h = c.h;
  g.save(); g.lineCap = 'round';
  for (let k = 0; k < Math.round(w / (2.6 * u)); k++) {
    const span = w / u + 6, x = ((hash(n + k) * span + t * (1.8 + 1.4 * hash(n + k + 2))) % span) - 3, y = yAt(x) + (hash(n + k + 4) - 0.5) * h * 1.1;
    const life = Math.sin(((t * 0.7 + hash(n + k * 3)) % 1) * Math.PI);
    g.strokeStyle = `rgba(226,240,248,${(0.65 * life).toFixed(2)})`; g.lineWidth = 0.14 * u;
    g.beginPath(); g.moveTo(sx(x), sy(y)); g.quadraticCurveTo(sx(x + 0.6), sy(y - 0.12), sx(x + 1.3), sy(yAt(x + 1.3) + (hash(n + k + 4) - 0.5) * h * 1.1)); g.stroke();
  }
  g.restore();
}

// ---------- moguls ----------
// A field of mounds where the rules put them. Each mound is its own shape, lit on its upper-left
// shoulder and falling into blue shade on its lower right, with the scraped, icier face on its
// downhill side where skiers check their speed and a little spray of chunks below it. The
// troughs between are a shade deeper, the zipper line worn through them is a darker groove with
// a glassy scraped floor, and the field's edge sinks softly into the snow round it.
function paintMoguls(g, p, u, M, wide, cx, cy) {
  const B = M.size, R = 0.62 * B, rx = p.rx * u, ry = p.ry * u, n = p.x * 3.7 + p.y * 0.91;
  // the troughs: cool shade, a little deeper toward the middle of the field
  g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
  const base = g.createRadialGradient(0, 0, 0, 0, 0, rx * 1.05);
  base.addColorStop(0, 'rgba(160,184,210,.6)'); base.addColorStop(0.8, 'rgba(178,198,220,.5)'); base.addColorStop(1, 'rgba(192,208,226,0)');
  g.fillStyle = base; g.beginPath(); g.arc(0, 0, rx * 1.05, 0, 7); g.fill();
  g.restore();
  const k0 = Math.floor((p.y - p.ry) / B) - 1, k1 = Math.ceil((p.y + p.ry) / B) + 1, mounds = [];
  for (let k = k0; k <= k1; k++) {
    const off = ((k % 2) + 2) % 2 ? B / 2 : 0, y = (k * B + B / 2 - p.y) * u;
    const big = 1 - (M.build || 0) * (1 - Math.max(0, Math.min(1, (k * B + B / 2 - (p.y - p.ry)) / (2 * p.ry))));
    const i0 = Math.floor((p.x - p.rx - wide / 2 - off) / B) - 1, i1 = Math.ceil((p.x + p.rx - wide / 2 - off) / B) + 1;
    for (let i = i0; i <= i1; i++) {
      const x = (wide / 2 + off + i * B - p.x) * u;
      if ((x / rx) ** 2 + (y / ry) ** 2 > 1.25) continue;
      const q = k * 7 + i, sz = 0.9 + hash(q) * 0.2, r = R * 0.7 * sz * u * (0.5 + 0.5 * big);
      mounds.push({ x: cx + x, y: cy + y, r, big, q, rot: (off ? 0.32 : -0.32) + (hash(k * 3 + i * 5) - 0.5) * 0.25 });
    }
  }
  // the zipper: the line skiers have worn through the gaps, a groove with a scraped glassy floor
  const pts = [];
  for (let k = k0; k <= k1; k++) {
    const off = ((k % 2) + 2) % 2 ? B / 2 : 0, gx = wide / 2 + off + B / 2 + Math.round((p.x - wide / 2 - off - B / 2) / B) * B;
    pts.push([cx + (gx - p.x) * u, cy + (k * B + B / 2 - p.y) * u]);
  }
  const line = (lw, col, dx = 0, dy = 0) => {
    g.beginPath(); g.moveTo(pts[0][0] + dx, pts[0][1] + dy);
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; g.quadraticCurveTo(a[0] + dx, (a[1] + b[1]) / 2 + dy, (a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + dy); g.quadraticCurveTo(b[0] + dx, (a[1] + b[1]) / 2 + dy, b[0] + dx, b[1] + dy); }
    g.strokeStyle = col; g.lineWidth = lw; g.stroke();
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  line(0.36 * B * u, 'rgba(146,170,198,.22)');
  line(0.16 * B * u, 'rgba(128,156,188,.2)', 0.1 * u, 0.15 * u);
  line(0.05 * B * u, 'rgba(230,240,248,.55)', -0.1 * u, -0.1 * u);
  // the mounds, top of the hill first so each one's shade falls over the trough below it
  mounds.sort((a, b) => a.y - b.y);
  for (const m of mounds) {
    const { x, y, r, big, q, rot } = m, w = r * 1.2, hg = r * 0.74, c = Math.cos(rot), sn = Math.sin(rot);
    const out = (s = 1, dx = 0, dy = 0) => {
      const pts = [];
      for (let j = 0; j < 16; j++) {
        const a = j / 16 * 6.283, k = 1 + 0.09 * fbm(a * 1.3, q * 1.7) , ex = Math.cos(a) * w * k * s, ey = Math.sin(a) * hg * k * s;
        pts.push([ex * c - ey * sn, ex * sn + ey * c]);
      }
      smoothPath(g, pts, x + dx, y + dy);
    };
    // its shade, soft, falling down and right
    out(1.12, r * 0.2, r * 0.36); g.fillStyle = `rgba(96,124,160,${(0.2 * big + 0.08).toFixed(3)})`; g.fill();
    out(1.0, r * 0.14, r * 0.26); g.fillStyle = `rgba(84,112,150,${(0.26 * big + 0.08).toFixed(3)})`; g.fill();
    // the mound, lit from the upper left
    const gr = g.createRadialGradient(x - w * 0.38, y - hg * 0.42, 0, x, y, w * 1.05);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#f7f9fb'); gr.addColorStop(0.8, '#dfe7f0'); gr.addColorStop(1, '#c8d6e4');
    out(); g.fillStyle = gr; g.fill();
    // its scraped downhill face: a glassy crescent where edges have checked
    g.save(); out(); g.clip();
    g.strokeStyle = 'rgba(150,178,204,.42)'; g.lineWidth = 0.22 * r; g.lineCap = 'round';
    g.beginPath(); g.ellipse(x + r * 0.08, y + r * 0.12, w * 0.92, hg * 0.86, rot, 0.25, 2.6); g.stroke();
    g.strokeStyle = 'rgba(236,244,250,.7)'; g.lineWidth = 0.05 * r;
    for (let j = 0; j < 3; j++) { g.beginPath(); g.ellipse(x, y + r * 0.05 * j, w * (0.7 + 0.08 * j), hg * (0.62 + 0.08 * j), rot, 0.5 + 0.2 * hash(q + j), 2.2 + 0.3 * hash(q + j + 1)); g.stroke(); }
    g.restore();
    // the light catching its crown
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(x - w * 0.3, y - hg * 0.36, w * 0.36, hg * 0.2, rot - 0.2, 0, 7); g.fill();
    // spray: a few chunks thrown into the trough below
    for (let j = 0; j < 3; j++) {
      if (hash(q * 1.3 + j) < 0.35) continue;
      const a = 0.6 + 1.9 * hash(q + j * 2.3), d = 1.1 + 0.35 * hash(q + j * 3.1), cxj = x + Math.cos(a) * w * d, cyj = y + Math.sin(a) * hg * d, rr = (0.18 + 0.2 * hash(q + j)) * u;
      g.fillStyle = 'rgba(110,138,170,.3)'; g.beginPath(); g.ellipse(cxj + rr * 0.4, cyj + rr * 0.5, rr * 1.2, rr * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = '#fbfcfd'; g.beginPath(); g.ellipse(cxj, cyj, rr * 1.2, rr * 0.8, 0, 0, 7); g.fill();
    }
  }
  // the field's edge sinks softly into the snow round it
  g.save(); g.globalCompositeOperation = 'destination-in'; g.translate(cx, cy); g.scale(1, ry / rx);
  const fe = g.createRadialGradient(0, 0, 0, 0, 0, rx * 1.06);
  fe.addColorStop(0, '#000'); fe.addColorStop(0.84, '#000'); fe.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fe; g.fillRect(-rx * 2, -rx * 2, rx * 4, rx * 4);
  g.restore();
}
// (NATURE, Jack 2026-12-17: "moguls look basically like they were stamped on the course... they
// should look more integrated into the slope") The field as the snow itself: no mound is drawn
// on top of the slope; the slope's own height there (the same one the skis ride, heightAt) is
// lit by the low sun from the upper left, so each mound is only light on its sunny shoulder and
// blue shade on its far side, over the same snow as round it. The rows bend, each mound is its
// own size and sits a little off its place, wider across than long; the troughs are packed a
// shade cooler and the downhill faces, where skiers check, a little glassy; and the mounds
// shrink into the slope toward the field's edge, so there is no edge at all.
// (performance, 2026-12-18: the field's light and its spray are worked out on the hill, not the
// screen, so they are kept per field (SHADES) and shared by every size and every band of its
// painting; and worked out a few rows at a time between frames (shadeSteps): a long field is
// millions of samples.)
const SHADES = new Map();
const shadeKey = (p, M, wide) => `${p.x}|${p.y}|${p.rx}|${p.ry}|${p.ns || 0}|${M.size}|${M.build}|${wide}|${GEN.n}`;
function* shadeSteps(p, M, wide) {
  const key = shadeKey(p, M, wide);
  if (SHADES.has(key)) return SHADES.get(key);
  const res = 4, B = M.size;   // shading samples per hill unit (smooth: it's scaled up softly)
  const R = blobReach(p), Wu = R.x * 2.14 + 8, Hu = R.y * 2.14 + 8;     // (the sprite's size in hill units, as mogulSprite's)
  const gw = Math.ceil(Wu * res) + 2, gh = Math.ceil(Hu * res) + 2;
  const c = scratch(gw, gh);
  if (!c) return null;
  const x0 = p.x - Wu / 2, y0 = p.y - Hu / 2, hs = new Float32Array(gw * gh), fades = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) {
    for (let i = 0; i < gw; i++) {
      const x = x0 + (i - 1) / res, y = y0 + (j - 1) / res, { q } = blobAt(p, x, y);
      if (q > 1) continue;
      const build = 1 - (M.build || 0) * (1 - Math.max(0, Math.min(1, (y - (p.y - p.ry)) / (2 * p.ry)))), f = mogulFade(p, x, y);
      hs[j * gw + i] = bumpNat(x, y, B, wide) * build * f; fades[j * gw + i] = Math.min(1, (1 - q) / 0.12);
    }
    if (j % 8 === 7) yield;
  }
  const m = c.getContext('2d'), img = m.createImageData(gw, gh), d = img.data;
  const L = [-0.55, -0.66, 0.5], ln = Math.hypot(...L), lx = L[0] / ln, ly = L[1] / ln, lz = L[2] / ln, A = 3.2;
  for (let j = 1; j < gh - 1; j++) {
    for (let i = 1; i < gw - 1; i++) {
      const k = j * gw + i, fd = fades[k];
      if (!fd) continue;
      const hx = (hs[k + 1] - hs[k - 1]) * res / 2 * A, hy = (hs[k + gw] - hs[k - gw]) * res / 2 * A;
      const nl = Math.hypot(hx, hy, 1), lit = (-hx * lx - hy * ly + lz) / nl - lz, h = hs[k];
      let r, gg, b, a;
      if (lit > 0) { r = 255; gg = 255; b = 255; a = Math.min(0.9, lit * 3); }
      else { r = 84; gg = 112; b = 152; a = Math.min(0.5, -lit * 1.6); }
      // the troughs packed a little cooler, the checked downhill faces a little glassy
      const trough = (1 - h) * 0.07, glass = hy < 0 ? Math.min(0.14, -hy * 0.18) : 0;
      const extra = trough + glass;
      if (extra > 0 && lit <= 0.02) { const t = extra / (a + extra); r = r * (1 - t) + 150 * t; gg = gg * (1 - t) + 178 * t; b = b * (1 - t) + 206 * t; a += extra; }
      d[k * 4] = r; d[k * 4 + 1] = gg; d[k * 4 + 2] = b; d[k * 4 + 3] = Math.round(255 * Math.min(1, a) * fd);
    }
    if (j % 64 === 63) yield;
  }
  m.putImageData(img, 0, 0);
  // a little spray thrown below the steepest faces: where each lies on the hill
  const n = p.x * 3.7 + p.y * 0.91, area = p.rx * p.ry, spray = [];
  for (let i = 0; i < area / 9; i++) {
    const x = p.x + (hash(n + i * 1.3) - 0.5) * p.rx * 1.8, y = p.y + (hash(n + i * 2.9) - 0.5) * p.ry * 1.8;
    if (blobAt(p, x, y).q > 0.85) continue;
    const e = 0.4, hy = bumpNat(x, y + e, B, wide) - bumpNat(x, y - e, B, wide);
    if (hy > -0.25) continue;
    spray.push([x, y, 0.14 + 0.16 * hash(n + i)]);
    if (i % 200 === 199) yield;
  }
  const s = { c, gw, gh, res, spray };
  if (SHADES.size > 6) SHADES.delete(SHADES.keys().next().value);
  SHADES.set(key, s);
  return s;
}
function shadeOf(p, M, wide) {
  const key = shadeKey(p, M, wide);
  if (SHADES.has(key)) return SHADES.get(key);
  const it = shadeSteps(p, M, wide);
  let r; do r = it.next(); while (!r.done);
  return r.value;
}
function paintMogulsNat(g, p, u, M, wide, cx, cy, W, H) {
  const sh = shadeOf(p, M, wide);
  if (!sh) return;
  const { c, gw, gh, res } = sh;
  g.save(); g.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in g) g.imageSmoothingQuality = 'high';
  g.drawImage(c, 1, 1, gw - 2, gh - 2, 0, 0, (gw - 2) / res * u, (gh - 2) / res * u);
  g.restore();
  for (const [x, y, rs] of sh.spray) {
    const X = cx + (x - p.x) * u, Y = cy + (y - p.y + 1.2) * u, rr = rs * u;
    g.fillStyle = 'rgba(96,124,160,.28)'; g.beginPath(); g.ellipse(X + rr * 0.4, Y + rr * 0.5, rr * 1.2, rr * 0.8, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(252,253,254,.95)'; g.beginPath(); g.ellipse(X, Y, rr * 1.2, rr * 0.8, 0, 0, 7); g.fill();
  }
}
function mogulSprite(u, p, dpr, M, wide) {
  const R = NATURE.on ? blobReach(p) : { x: p.rx, y: p.ry };
  const pad = 4 * u, W = R.x * 2.14 * u + 2 * pad, H = R.y * 2.14 * u + 2 * pad;
  const paint = sg => (NATURE.on ? paintMogulsNat(sg, p, u, M, wide, W / 2, H / 2, W, H) : paintMoguls(sg, p, u, M, wide, W / 2, H / 2));
  return { W, H, paint, c: sprite(p, `moguls|${M.size}|${M.build}`, W, H, dpr, paint, u) };
}
export function drawMoguls(g, u, p, sx, sy, dpr, M, wide) {
  const { W, H, paint, c } = mogulSprite(u, p, dpr, M, wide);
  blit(g, c, sx(p.x) - W / 2, sy(p.y) - H / 2, W, H, paint);
}

// ---------- deep snow ----------
// Unbroken powder, a little raised: a pillow whose upper-left shoulder catches the sun and whose
// lower-right edge rolls into soft blue shade, rippled all one way by the wind (each ripple a
// shaded trough with a lit crest), its edge feathering out over the packed snow in soft tufts.
function paintDeep(g, p, u, n, cx, cy) {
  const rx = p.rx * u, ry = p.ry * u, pts = NATURE.on ? rimPx(p, u, 1, 64) : [];
  for (let i = 0; i < (NATURE.on ? 0 : 56); i++) {
    // a drift's outline: lobed, never a circle
    const a = i / 56 * 6.283, r = 1 + 0.11 * fbm(a * 1.2, n + 2) + 0.04 * fbm(a * 4, n + 6);
    pts.push([Math.cos(a) * rx * r, Math.sin(a) * ry * r]);
  }
  const shape = (s = 1, dx = 0, dy = 0) => smoothPath(g, pts, cx + dx, cy + dy, s);
  const nat = NATURE.on, body = g.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  body.addColorStop(0, '#ffffff'); body.addColorStop(0.55, '#fbfcfd'); body.addColorStop(1, '#eef3f8');
  if (nat) {
    // (Jack, round 1: "more irregularity and variation and more blending into the slope, though
    // still recognizable"): the powder thins out into the slope over a wide ragged fringe, its
    // shade spread soft and far, and the drift is a few pillows heaped together, not one
    for (let k = 9; k >= 1; k--) { shape(1 + k * 0.028, k * 0.3 * u, k * 0.42 * u); g.fillStyle = 'rgba(112,140,178,.034)'; g.fill(); }
    for (let k = 0; k < 9; k++) {
      const sc = 1.2 - k * 0.028, j = 0.5 * u * (1 - k / 9);
      shape(sc, (hash(n + k * 3.1) - 0.5) * j * 2, (hash(n + k * 4.7) - 0.5) * j * 2); g.fillStyle = body; g.globalAlpha = k < 8 ? 0.16 : 0.9; g.fill();
    }
    g.globalAlpha = 1;
    g.save(); shape(1.08); g.clip();
    const area0 = rx * ry / (u * u), np = Math.max(2, Math.min(7, Math.round(area0 / 14)));
    for (let i = 0; i < np; i++) {
      const a = hash(n + i * 2.1) * 6.283, d = Math.sqrt(hash(n + i * 3.9)) * 0.62, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
      const r = (0.32 + 0.3 * hash(n + i * 5.3)) * Math.min(rx, ry) * 1.3;
      const sh = g.createRadialGradient(x + r * 0.35, y + r * 0.45, r * 0.2, x + r * 0.2, y + r * 0.3, r * 1.15);
      sh.addColorStop(0, 'rgba(138,164,196,0)'); sh.addColorStop(0.7, 'rgba(138,164,196,.13)'); sh.addColorStop(1, 'rgba(138,164,196,0)');
      g.fillStyle = sh; g.beginPath(); g.ellipse(x + r * 0.2, y + r * 0.3, r * 1.2, r * 0.95, hash(n + i) * 3, 0, 7); g.fill();
      const lit = g.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x - r * 0.2, y - r * 0.25, r);
      lit.addColorStop(0, 'rgba(255,255,255,.95)'); lit.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lit; g.beginPath(); g.ellipse(x - r * 0.2, y - r * 0.25, r, r * 0.8, hash(n + i) * 3, 0, 7); g.fill();
    }
    shape(1, -0.9 * u, -1.1 * u); g.rect(cx - rx * 3, cy - ry * 3, rx * 6, ry * 6); g.fillStyle = 'rgba(138,164,196,.1)'; g.fill('evenodd');
  } else {
  // the pillow's shade on the packed snow, down and to the right
  for (let k = 4; k >= 1; k--) { shape(1 + k * 0.012, k * 0.35 * u, k * 0.5 * u); g.fillStyle = 'rgba(112,140,178,.08)'; g.fill(); }
  // the pillow
  shape(); g.fillStyle = body; g.fill();
  g.save(); shape(); g.clip();
  // its far edge rolling over into shade
  shape(1, -0.9 * u, -1.1 * u); g.rect(cx - rx * 3, cy - ry * 3, rx * 6, ry * 6); g.fillStyle = 'rgba(138,164,196,.2)'; g.fill('evenodd');
  shape(1, -0.45 * u, -0.55 * u); g.rect(cx - rx * 3, cy - ry * 3, rx * 6, ry * 6); g.fillStyle = 'rgba(138,164,196,.12)'; g.fill('evenodd');
  }
  // wind ripples: long gentle waves all running one way
  const wind = (hash(n + 0.5) - 0.5) * 0.5, area = rx * ry / (u * u);
  g.lineCap = 'round';
  for (let i = 0; i < Math.max(3, area / 18); i++) {
    const x = cx + (hash(n + i * 2.3) - 0.5) * rx * 1.8, y = cy + (hash(n + i * 3.7) - 0.5) * ry * 1.8, l = (Math.min(rx, 4 * u) * 0.5 + 3 * hash(n + i * 1.9) * u);
    const a = wind + (hash(n + i * 5.3) - 0.5) * 0.25, dx = Math.cos(a) * l, dy = Math.sin(a) * l, bow = (0.5 + 0.5 * hash(n + i)) * u;
    g.strokeStyle = 'rgba(150,174,204,.2)'; g.lineWidth = 0.3 * u;
    g.beginPath(); g.moveTo(x - dx, y - dy + 0.2 * u); g.quadraticCurveTo(x, y - bow + 0.2 * u, x + dx, y + dy + 0.2 * u); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 0.16 * u;
    g.beginPath(); g.moveTo(x - dx * 0.9, y - dy * 0.9 - 0.12 * u); g.quadraticCurveTo(x, y - bow - 0.12 * u, x + dx * 0.9, y + dy * 0.9 - 0.12 * u); g.stroke();
  }
  // a few sparkles where the sun catches the crystals
  for (let i = 0; i < Math.max(3, area / 22); i++) {
    const x = cx + (hash(n + i * 7.1) - 0.5) * rx * 1.5, y = cy + (hash(n + i * 4.3) - 0.5) * ry * 1.5, r = (0.18 + 0.2 * hash(n + i)) * u;
    g.fillStyle = 'rgba(176,206,236,.55)'; g.beginPath(); g.moveTo(x - r * 2, y); g.lineTo(x, y - r * 0.4); g.lineTo(x + r * 2, y); g.lineTo(x, y + r * 0.4); g.closePath(); g.fill();
  }
  g.restore();
  // the edge: tufts of powder feathering out over the packed snow
  for (let i = 0; i < pts.length * (nat ? 2 : 1.4); i++) {
    const [px, py] = pts[Math.floor(hash(n + i * 1.7) * pts.length)], k = nat ? 0.96 + 0.22 * hash(n + i * 2.9) ** 1.5 : 0.99 + 0.03 * hash(n + i * 2.9);
    const x = cx + px * k, y = cy + py * k, r = (0.5 + 0.7 * hash(n + i * 4.1)) * u * (nat ? 1 + 0.6 * hash(n + i * 6.6) : 1);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
}
function deepSprite(u, p, dpr) {
  const R = blobReach(p), n = p.x * 5.3 + p.y * 0.67, pad = (NATURE.on ? 5 : 3) * u, f = NATURE.on ? 2.7 : 2.3, W = R.x * f * u + 2 * pad, H = R.y * f * u + 2 * pad;
  const paint = sg => paintDeep(sg, p, u, n, W / 2, H / 2);
  return { W, H, paint, c: sprite(p, 'deep', W, H, dpr, paint, u) };
}
export function drawDeep(g, u, p, sx, sy, dpr) {
  const { W, H, paint, c } = deepSprite(u, p, dpr);
  blit(g, c, sx(p.x) - W / 2, sy(p.y) - H / 2, W, H, paint);
}

// ---------- ridges ----------
// A raised lane with the ground fallen away on both sides. The lane's top is groomed snow
// (fine corduroy down its length) with a soft overhanging lip; its sun-side wall (left) is
// bright, the other in blue shade, both fluted by little runnels with rock showing here and
// there; the lane throws its shadow onto the low ground on its right; and the low ground far
// below is paler with distance, with small trees seen from high above.
function ridgeGeom(r, u, w, pad) {
  const K = NATURE.on ? 48 : 16, L = [], R = [], sy = y => (y - r.y0) * u + pad;
  for (let i = 0; i <= K; i++) {
    const f = i / K, y = r.y0 + (r.y1 - r.y0) * f, x = r.x0 + (r.x1 - r.x0) * f + (r.bow || 0) * Math.sin(Math.PI * f) ** 2, h = r.half * (1 - (r.taper || 0) * f);
    const sd = ridgeSides(r, y, h);   // (NATURE: each edge wanders, as the rules have it)
    L.push([(x - sd.l) * u, sy(y)]); R.push([(x + sd.r) * u, sy(y)]);
  }
  return { K, L, R, top: sy(r.y0), bot: sy(r.y1) };
}
function paintRidge(g, r, u, w, pad) {
  const n = r.y0 * 1.3 + 7, { K, L, R, top, bot } = ridgeGeom(r, u, w, pad), hgt = 3.4 * u;
  const lane = () => { g.beginPath(); g.moveTo(L[0][0], L[0][1]); for (const p of L) g.lineTo(p[0], p[1]); for (let i = K; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); g.closePath(); };
  // the low ground: paler and bluer with depth, darker close under the walls
  // (NATURE: the drop's top edge comes down in bays across the hill, as the rules have it)
  const topAt = X => (NATURE.on ? (ridgeTop(r, X / u) - r.y0) * u : 0) + top;
  // (round 2: its bottom edge too, leaning and in bays, as the rules have it)
  const botAt = X => (NATURE.on ? (ridgeBot(r, X / u) - r.y1) * u : 0) + bot;
  const zone = (e = 0) => { g.beginPath(); g.moveTo(-2 * u, topAt(-2 * u) - e); for (let X = -2 * u; X <= w + 2 * u; X += 0.5 * u) g.lineTo(X, topAt(X) - e); for (let X = w + 2 * u; X >= -2 * u; X -= 0.5 * u) g.lineTo(X, botAt(X) + e); g.closePath(); };
  g.save(); if (NATURE.on) zone(); else { g.beginPath(); g.moveTo(-2 * u, topAt(-2 * u)); for (let X = -2 * u; X <= w + 2 * u; X += 0.5 * u) g.lineTo(X, topAt(X)); g.lineTo(w + 2 * u, bot); g.lineTo(-2 * u, bot); g.closePath(); } g.clip();
  g.fillStyle = '#d3dee8'; g.fillRect(-2 * u, top, w + 4 * u, bot - top);
  for (const [pts, sd] of [[L, -1], [R, 1]]) {
    // haze toward the edges of the screen (further below), shade near the wall
    const x0 = pts[Math.floor(K / 2)][0], far = sd < 0 ? -2 * u : w + 2 * u;
    const gr = g.createLinearGradient(x0, 0, far, 0);
    gr.addColorStop(0, 'rgba(150,172,198,.55)'); gr.addColorStop(0.25, 'rgba(184,202,220,.3)'); gr.addColorStop(1, 'rgba(236,242,248,.5)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(far, top); for (const p of pts) g.lineTo(p[0], p[1]); g.lineTo(far, bot); g.closePath(); g.fill();
  }
  // the lane's shadow, cast down and right onto the low ground
  g.beginPath(); g.moveTo(R[0][0], R[0][1]); for (const p of R) g.lineTo(p[0] + hgt * 2.2, p[1] + hgt * 0.9); for (let i = K; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); g.closePath();
  g.fillStyle = 'rgba(92,118,152,.2)'; g.fill();
  // wind lines on the low ground
  g.lineCap = 'round';
  for (let i = 0; i < w * (bot - top) / (40 * u * u); i++) {
    const x = hash(n + i * 1.7) * w, y = top + hash(n + i * 2.9) * (bot - top), l = (2 + 3 * hash(n + i)) * u;
    g.strokeStyle = 'rgba(244,248,251,.55)'; g.lineWidth = 0.18 * u;
    g.beginPath(); g.moveTo(x - l, y); g.quadraticCurveTo(x, y - 0.5 * u, x + l, y + 0.2 * u); g.stroke();
  }
  // small trees far below, in loose clumps, with their shadows
  const trees = [];
  for (let c = 0; c < Math.max(3, w * (bot - top) / (260 * u * u)); c++) {
    const cxp = hash(n + c * 5.1) * w, cyp = top + hash(n + c * 3.3) * (bot - top), m = 2 + Math.floor(hash(n + c) * 5);
    for (let j = 0; j < m; j++) trees.push([cxp + (hash(n + c * 9 + j) - 0.5) * 6 * u, cyp + (hash(n + c * 7 + j) - 0.5) * 4 * u, (0.4 + 0.25 * hash(n + c + j * 1.3)) * u]);
  }
  trees.sort((a, b) => a[1] - b[1]);
  for (const [x, y, sz] of trees) {
    g.fillStyle = 'rgba(110,136,168,.28)'; g.beginPath(); g.ellipse(x + 1.6 * sz, y + 0.5 * sz, 2 * sz, 0.55 * sz, 0.25, 0, 7); g.fill();
    g.fillStyle = 'rgba(64,108,98,.55)'; g.beginPath(); g.moveTo(x, y - 4 * sz); g.lineTo(x + 1.5 * sz, y); g.lineTo(x - 1.5 * sz, y); g.closePath(); g.fill();
    g.fillStyle = 'rgba(244,248,250,.6)'; g.beginPath(); g.moveTo(x, y - 4 * sz); g.lineTo(x - 0.7 * sz, y - 2.1 * sz); g.lineTo(x, y - 2.5 * sz); g.closePath(); g.fill();
  }
  // the walls: a face between the lane's edge and a ragged foot, fluted by runnels
  for (const [pts, sd] of [[L, -1], [R, 1]]) {
    const reach = sd > 0 ? 1.35 : 0.9;
    const foot = pts.map(([x, y], i) => { const o = hgt * reach * (0.85 + 0.35 * (0.5 + 0.5 * fbm(i * 0.7, n + (sd > 0 ? 9 : 3)))); return [x + sd * o, y + o * 0.35]; });
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); for (let i = K; i >= 0; i--) g.lineTo(foot[i][0], foot[i][1]); g.closePath();
    const mid = pts[Math.floor(K / 2)], fm = foot[Math.floor(K / 2)], gr = g.createLinearGradient(mid[0], 0, fm[0], 0);
    if (sd < 0) { gr.addColorStop(0, '#f6f9fb'); gr.addColorStop(1, '#dde7ef'); } else { gr.addColorStop(0, '#a9bdd0'); gr.addColorStop(0.6, '#b8c9d9'); gr.addColorStop(1, '#c9d7e4'); }
    g.fillStyle = gr; g.fill();
    // runnels down the face, and rock showing through
    const len = Math.hypot(pts[K][0] - pts[0][0], pts[K][1] - pts[0][1]), m = Math.round(len / (1.3 * u));
    for (let i = 0; i < m; i++) {
      const f = (i + hash(n + i * 2.2 + sd)) / m, t = f * K, a = Math.min(K - 1, Math.floor(t)), q = t - a;
      const x0 = pts[a][0] + (pts[a + 1][0] - pts[a][0]) * q, y0 = pts[a][1] + (pts[a + 1][1] - pts[a][1]) * q;
      const x1 = foot[a][0] + (foot[a + 1][0] - foot[a][0]) * q, y1 = foot[a][1] + (foot[a + 1][1] - foot[a][1]) * q;
      const k = 0.55 + 0.4 * hash(n + i * 4.4 + sd);
      g.strokeStyle = sd < 0 ? 'rgba(170,192,214,.45)' : 'rgba(118,142,170,.4)'; g.lineWidth = 0.16 * u;
      g.beginPath(); g.moveTo(x0, y0 + 0.2 * u); g.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); g.stroke();
      if (hash(n + i * 6.1 + sd) < 0.1) {
        const rx = x0 + (x1 - x0) * 0.5, ry = y0 + (y1 - y0) * 0.5, rs = (0.6 + 0.6 * hash(n + i)) * u;
        g.fillStyle = sd < 0 ? '#857f75' : '#5d5850'; g.beginPath(); g.moveTo(rx - rs, ry + rs * 0.4); g.lineTo(rx - rs * 0.2, ry - rs * 0.6); g.lineTo(rx + rs, ry - rs * 0.1); g.lineTo(rx + rs * 0.6, ry + rs * 0.6); g.closePath(); g.fill();
        g.fillStyle = 'rgba(252,252,250,.95)'; g.beginPath(); g.moveTo(rx - rs, ry + rs * 0.4); g.lineTo(rx - rs * 0.2, ry - rs * 0.6); g.lineTo(rx + rs, ry - rs * 0.1); g.lineTo(rx, ry - rs * 0.1); g.closePath(); g.fill();
      }
    }
    // a soft line where the foot meets the low ground
    g.beginPath(); for (let i = 0; i <= K; i++) i ? g.lineTo(foot[i][0], foot[i][1]) : g.moveTo(foot[i][0], foot[i][1]);
    g.strokeStyle = 'rgba(120,146,176,.3)'; g.lineWidth = 0.3 * u; g.stroke();
  }
  g.restore();
  // the top: the slope above ends in a snow lip, its shade falling on the drop below
  if (NATURE.on) {
    // its shade: a band under the lip, following its bays
    g.beginPath(); for (let X = -2 * u; X <= w + 2 * u; X += 0.5 * u) X === -2 * u ? g.moveTo(X, topAt(X)) : g.lineTo(X, topAt(X));
    for (let X = w + 2 * u; X >= -2 * u; X -= 0.5 * u) g.lineTo(X, topAt(X) + (2.2 + 1.2 * (0.5 + 0.5 * fbm(X / (3 * u), n + 4))) * u);
    g.closePath(); g.fillStyle = 'rgba(84,110,146,.26)'; g.fill();
  } else {
    const sh = g.createLinearGradient(0, top, 0, top + 3 * u);
    sh.addColorStop(0, 'rgba(84,110,146,.42)'); sh.addColorStop(1, 'rgba(84,110,146,0)');
    g.fillStyle = sh; g.fillRect(-2 * u, top, w + 4 * u, 3 * u);
  }
  if (NATURE.on) {
    // (round 2: no band of white above it; just the lip's own bright rim on the slope's snow)
    g.beginPath(); g.moveTo(-2 * u, topAt(-2 * u) - 0.7 * u);
    for (let x = -2 * u; x <= w + 2 * u; x += 0.5 * u) g.lineTo(x, topAt(x) + (0.35 + 0.35 * fbm(x / (2.5 * u), n + 21)) * u);
    for (let x = w + 2 * u; x >= -2 * u; x -= 0.5 * u) g.lineTo(x, topAt(x) - (0.5 + 0.3 * fbm(x / (2 * u), n + 23)) * u);
    g.closePath(); g.fillStyle = '#fbfcfd'; g.fill();
  } else {
    g.beginPath(); g.moveTo(-2 * u, topAt(-2 * u) - 0.6 * u);
    for (let x = -2 * u; x <= w + 2 * u; x += 0.5 * u) g.lineTo(x, topAt(x) + (0.35 + 0.35 * fbm(x / (2.5 * u), n + 21)) * u);
    g.lineTo(w + 2 * u, topAt(w + 2 * u) - 0.6 * u); g.lineTo(w + 2 * u, top - 0.6 * u); g.lineTo(-2 * u, top - 0.6 * u); g.closePath(); g.fillStyle = '#fbfcfd'; g.fill();
  }
  // the bottom: the low ground rises back to the slope, softly (along its own edge)
  g.save(); g.globalCompositeOperation = 'destination-out';
  if (NATURE.on) {
    g.lineJoin = 'round';
    for (let k = 0; k < 6; k++) {
      g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = (6 - k) * 0.9 * u;
      g.beginPath(); for (let X = -2 * u; X <= w + 2 * u; X += 0.5 * u) X === -2 * u ? g.moveTo(X, botAt(X)) : g.lineTo(X, botAt(X)); g.stroke();
    }
  } else {
    const fo = g.createLinearGradient(0, bot - 3 * u, 0, bot + 0.5 * u);
    fo.addColorStop(0, 'rgba(0,0,0,0)'); fo.addColorStop(1, '#000');
    g.fillStyle = fo; g.fillRect(-2 * u, bot - 3 * u, w + 4 * u, 4 * u);
  }
  g.restore();
  // (the lane rises out of the slope where the drop starts and sinks back where it ends)
  g.save(); if (NATURE.on) { zone(0.4 * u); g.clip(); }
  // the lane: groomed snow, lit across from the left, corduroy down its length
  const lg = g.createLinearGradient(L[Math.floor(K / 2)][0], 0, R[Math.floor(K / 2)][0], 0);
  lg.addColorStop(0, '#ffffff'); lg.addColorStop(1, '#f1f5f8');
  lane(); g.fillStyle = lg; g.fill();
  g.save(); lane(); g.clip();
  for (let j = 1; j < 14; j++) {
    const f = j / 14;
    g.strokeStyle = j % 2 ? 'rgba(196,210,224,.4)' : 'rgba(255,255,255,.9)'; g.lineWidth = 0.1 * u;
    g.beginPath(); for (let i = 0; i <= K; i++) { const x = L[i][0] + (R[i][0] - L[i][0]) * f, y = L[i][1]; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  }
  g.restore();
  // the overhanging lip along each edge: small scallops of snow, shade under them
  for (const [pts, sd] of [[L, -1], [R, 1]]) {
    for (let i = 0; i < K; i++) for (let j = 0; j < 3; j++) {
      const q = (j + hash(n + i * 3 + j + sd)) / 3, x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q, rr = (0.45 + 0.35 * hash(n + i + j * 1.7)) * u;
      g.fillStyle = sd > 0 ? 'rgba(92,118,152,.3)' : 'rgba(150,172,196,.25)'; g.beginPath(); g.ellipse(x + sd * rr * 0.6, y + rr * 0.35, rr * 1.1, rr * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = sd > 0 ? '#f3f6f9' : '#ffffff'; g.beginPath(); g.ellipse(x + sd * rr * 0.25, y, rr, rr * 0.75, 0, 0, 7); g.fill();
    }
  }
  if (r.edge) {
    // the crumbling edge just inside each side: broken snow, a warning before the drop
    const e = r.edge * u;
    for (const [pts, sd] of [[L, 1], [R, -1]]) for (let i = 0; i < 26; i++) {
      const f = (i + 0.5) / 26, t = f * K, a = Math.min(K - 1, Math.floor(t)), q = t - a, h = hash(n + i * 1.3 + (sd > 0 ? 0 : 40));
      const x = pts[a][0] + (pts[a + 1][0] - pts[a][0]) * q + sd * e * (0.25 + 0.5 * h), y = pts[a][1] + (pts[a + 1][1] - pts[a][1]) * q;
      g.fillStyle = 'rgba(120,146,176,.3)'; g.beginPath(); g.ellipse(x + 0.15 * u, y + 0.2 * u, e * (0.22 + 0.22 * h), 0.75 * u, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(250,251,252,.95)'; g.beginPath(); g.ellipse(x, y, e * (0.2 + 0.2 * h), 0.65 * u, 0, 0, 7); g.fill();
    }
  }
  g.restore();
}
function ridgeSprite(u, r, w, dpr) {
  const pad = 1.5 * u, H = (r.y1 - r.y0) * u + 2 * pad;
  const paint = sg => paintRidge(sg, r, u, w, pad);
  return { pad, H, paint, c: sprite(r, `${w}|${u}|${dpr}`, w, H, dpr, paint) };
}
export function drawRidge(g, u, r, sx, sy, w, dpr) {
  const { pad, H, paint, c } = ridgeSprite(u, r, w, dpr);
  blit(g, c, 0, sy(r.y0) - pad, w, H, paint);
}

// ---------- the wall ----------
// A steep pitch right across the hill. At the top the slope breaks over a torn snow lip that
// throws a hard shadow down the face; the face turns away from the sun into blue shade, fluted
// by runnels down the fall line, with rock showing near the top here and there; little fans of
// sluff have run out at its foot, and the runout below is bright again.
function paintWall(g, u, w, h, pad, n, run) {
  const y0 = pad, y1 = pad + h, X0 = -2 * u, X1 = w + 2 * u;
  const E = NATURE.on && run ? bandEdges('wall', run.first || run, run.last || run, u, pad, 0.3, n) : null;
  const lip = E ? x => E.top(x) + u * 0.25 * fbm(x / (1.4 * u), n + 3) : x => y0 + u * (0.5 * fbm(x / (5 * u), n) + 0.25 * fbm(x / (1.4 * u), n + 3));
  // the face in shade, deepest just under the lip, easing over the runout
  const body = g.createLinearGradient(0, y0, 0, y1 + 2 * u);
  body.addColorStop(0, 'rgba(78,104,140,.5)'); body.addColorStop(0.12, 'rgba(96,122,158,.38)'); body.addColorStop(0.6, 'rgba(126,150,180,.24)'); body.addColorStop(1, 'rgba(160,180,204,0)');
  g.fillStyle = body;
  // (round 2: its foot leans and wanders with the band's bottom edge, as the rules have it)
  const foot = E ? x => E.bot(x) : () => y1;
  if (E) { g.beginPath(); g.moveTo(X0, lip(X0)); for (let x = X0; x <= X1; x += 0.5 * u) g.lineTo(x, lip(x)); for (let x = X1; x >= X0; x -= 0.5 * u) g.lineTo(x, foot(x) + 1.2 * u); g.closePath(); g.fill(); }
  else g.fillRect(X0, y0, X1 - X0, h + 2 * u);
  // runnels: soft grooves down the fall line, each a shaded line beside a lit one
  g.lineCap = 'round';
  const m = Math.round(w / (3.2 * u));
  for (let i = 0; i < m; i++) {
    const x = (i + hash(n + i * 1.3)) * w / m, l = h * (0.2 + 0.7 * hash(n + i * 2.1) ** 2), t = lip(x) + 0.8 * u, bend = (hash(n + i * 3.7) - 0.5) * 3 * u;
    const a = 0.8 - 0.5 * hash(n + i * 4.9);
    const fade = (c, al) => { const gr = g.createLinearGradient(0, t, 0, t + l); gr.addColorStop(0, `rgba(${c},${al})`); gr.addColorStop(1, `rgba(${c},0)`); return gr; };
    g.strokeStyle = fade('70,96,132', (0.24 * a).toFixed(3)); g.lineWidth = (0.35 + 0.35 * hash(n + i)) * u;
    g.beginPath(); g.moveTo(x, t); g.quadraticCurveTo(x + bend, t + l / 2, x + bend * 0.4, t + l); g.stroke();
    g.strokeStyle = fade('236,242,248', (0.45 * a).toFixed(3)); g.lineWidth = 0.16 * u;
    g.beginPath(); g.moveTo(x - 0.45 * u, t); g.quadraticCurveTo(x + bend - 0.45 * u, t + l / 2, x + bend * 0.4 - 0.45 * u, t + l); g.stroke();
  }
  // rock showing through near the top
  for (let i = 0; i < Math.max(1, Math.round(w / (11 * u))); i++) {
    if (hash(n + i * 8.3) < 0.3) continue;
    const x = (i + 0.2 + 0.6 * hash(n + i * 5.5)) * 11 * u, y = lip(x) + (1.6 + 2.5 * hash(n + i)) * u, rs = (1.1 + 1.1 * hash(n + i * 2.2)) * u;
    g.fillStyle = 'rgba(70,96,132,.3)'; g.beginPath(); g.ellipse(x + rs * 0.5, y + rs * 0.7, rs * 1.3, rs * 0.5, 0.2, 0, 7); g.fill();
    g.fillStyle = '#6a655d'; g.beginPath(); g.moveTo(x - rs, y + rs * 0.5); g.lineTo(x - rs * 0.4, y - rs * 0.5); g.lineTo(x + rs * 0.6, y - rs * 0.4); g.lineTo(x + rs, y + rs * 0.5); g.closePath(); g.fill();
    g.fillStyle = '#fbfcfd'; g.beginPath(); g.moveTo(x - rs, y + rs * 0.1); g.lineTo(x - rs * 0.4, y - rs * 0.5); g.lineTo(x + rs * 0.6, y - rs * 0.4); g.lineTo(x + rs * 0.2, y - rs * 0.05); g.closePath(); g.fill();
  }
  // sluff fans at the foot, each with a few chunks
  for (let i = 0; i < Math.round(w / (6 * u)); i++) {
    const x = (i + hash(n + i * 6.6)) * 6 * u, y = foot(x) - (0.5 + 1.5 * hash(n + i * 1.9)) * u, fw = (1.2 + 1.4 * hash(n + i * 3.3)) * u, fl = (1.6 + 1.4 * hash(n + i)) * u;
    // a low fan, narrow where the sluff came down, spread wide where it stopped
    const fan = (dx, dy, k) => { g.beginPath(); g.moveTo(x + dx - 0.3 * u, y + dy - fl * 1.3); g.lineTo(x + dx + 0.3 * u, y + dy - fl * 1.3); g.quadraticCurveTo(x + dx + fw * 2 * k, y + dy - 0.2 * u, x + dx + fw * 1.6 * k, y + dy + 0.3 * u); g.quadraticCurveTo(x + dx, y + dy + 0.9 * u * k, x + dx - fw * 1.6 * k, y + dy + 0.3 * u); g.quadraticCurveTo(x + dx - fw * 2 * k, y + dy - 0.2 * u, x + dx - 0.3 * u, y + dy - fl * 1.3); g.closePath(); };
    fan(0.3 * u, 0.35 * u, 1); g.fillStyle = 'rgba(96,122,158,.14)'; g.fill();
    fan(0, 0, 0.92); g.fillStyle = 'rgba(244,247,250,.5)'; g.fill();
    for (let j = 0; j < 3; j++) { const cxj = x + (hash(n + i * 3 + j) - 0.5) * fw * 2, cyj = y + 0.4 * u + hash(n + i + j * 2.7) * u, rr = (0.15 + 0.18 * hash(n + i * 7 + j)) * u;
      g.fillStyle = 'rgba(96,122,158,.3)'; g.beginPath(); g.arc(cxj + rr * 0.4, cyj + rr * 0.4, rr, 0, 7); g.fill();
      g.fillStyle = '#fcfdfe'; g.beginPath(); g.arc(cxj, cyj, rr, 0, 7); g.fill(); }
  }
  // the lip's hard shadow down the top of the face
  g.beginPath(); g.moveTo(X0, lip(X0)); for (let x = X0; x <= X1; x += 0.5 * u) g.lineTo(x, lip(x));
  for (let x = X1; x >= X0; x -= 0.5 * u) g.lineTo(x, lip(x) + (0.9 + 0.6 * (0.5 + 0.5 * fbm(x / (2 * u), n + 7))) * u);
  g.closePath(); g.fillStyle = 'rgba(58,84,120,.38)'; g.fill();
  // the lip itself: torn white snow, lit along its top
  if (E) {
    // (round 2: the torn white lip hangs along the edge however it leans, no band above it)
    for (const [d0, d1, col] of [[2.3, 1.5, 'rgba(255,255,255,.35)'], [1.5, 0.7, 'rgba(255,255,255,.8)'], [0.7, 0, '#f4f7fa']]) {
      g.beginPath(); for (let x = X0; x <= X1; x += 0.5 * u) x === X0 ? g.moveTo(x, lip(x) - d0 * u) : g.lineTo(x, lip(x) - d0 * u); for (let x = X1; x >= X0; x -= 0.5 * u) g.lineTo(x, lip(x) - d1 * u); g.closePath(); g.fillStyle = col; g.fill();
    }
  } else {
  g.beginPath(); g.moveTo(X0, y0 - 1.5 * u); for (let x = X0; x <= X1; x += 0.5 * u) g.lineTo(x, lip(x)); g.lineTo(X1, y0 - 1.5 * u); g.closePath();
  const lg = g.createLinearGradient(0, y0 - 1.5 * u, 0, y0 + 0.8 * u);
  lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.45, '#ffffff'); lg.addColorStop(1, '#eef3f8');
  g.fillStyle = lg; g.fill();
  }
  g.beginPath(); for (let x = X0; x <= X1; x += 0.5 * u) { const y = lip(x) - 0.15 * u; x === X0 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.strokeStyle = 'rgba(200,214,228,.8)'; g.lineWidth = 0.12 * u; g.stroke();
  // the runout, lit again
  if (E) {
    // (the face's shade eases out along its own foot, and the runout's light follows it)
    g.save(); g.globalCompositeOperation = 'destination-out'; g.lineJoin = 'round';
    for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(0,0,0,.26)'; g.lineWidth = (6 - k) * 0.8 * u; g.beginPath(); for (let x = X0; x <= X1; x += 0.5 * u) x === X0 ? g.moveTo(x, foot(x) + 1.2 * u) : g.lineTo(x, foot(x) + 1.2 * u); g.stroke(); }
    g.restore();
    for (let k = 0; k < 3; k++) { g.strokeStyle = 'rgba(255,255,252,.12)'; g.lineWidth = (3 - k) * 1.3 * u; g.beginPath(); for (let x = X0; x <= X1; x += 0.5 * u) x === X0 ? g.moveTo(x, foot(x) + 0.4 * u) : g.lineTo(x, foot(x) + 0.4 * u); g.stroke(); }
    return;
  }
  const ro = g.createLinearGradient(0, y1 - 3 * u, 0, y1 + 2 * u);
  ro.addColorStop(0, 'rgba(255,255,252,0)'); ro.addColorStop(0.6, 'rgba(255,255,252,.45)'); ro.addColorStop(1, 'rgba(255,255,252,0)');
  g.fillStyle = ro; g.fillRect(X0, y1 - 3 * u, X1 - X0, 5 * u);
}
function wallSprite(u, w, h, y0, dpr, run) {
  const pad = 3 * u, n = y0 * 0.71 + 5;
  const paint = sg => paintWall(sg, u, w, h, pad, n, run);
  return { pad, paint, c: sprite(`wall:${y0}:${Math.round(h)}`, `${w}|${u}|${dpr}`, w, h + 2 * pad, dpr, paint) };
}
export function drawWall(g, u, w, y0px, y1px, y0, dpr, run = null) {
  const h = y1px - y0px, { pad, paint, c } = wallSprite(u, w, h, y0, dpr, run);
  blit(g, c, 0, y0px - pad, w, h + 2 * pad, paint);
}

// ---------- off-camber ----------
// The slope tilts away to one side (p.side): the high side catches the sun, the surface rolls
// into blue shade toward the low side, contours run down the hill bunching toward the low side
// where it is steepest, loose snow has slid down the tilt and piled at its foot, and the whole
// tilt sinks softly into the slope round it.
function paintCamber(g, p, u, n, cx, cy, W, H) {
  const rx = p.rx * u, ry = p.ry * u, sd = p.side;
  // the tilt: light on the high side, shade deepening toward the low side
  const gr = g.createLinearGradient(cx - sd * rx, cy, cx + sd * rx, cy);
  // (firmer since Jack, Dec 15: things that push you sideways were hard to see)
  gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(0.35, 'rgba(226,236,244,.5)'); gr.addColorStop(0.7, 'rgba(140,168,200,.56)'); gr.addColorStop(1, 'rgba(106,136,174,.72)');
  if (NATURE.on) smoothPath(g, rimPx(p, u, 1.3), cx, cy);
  else { g.save(); g.translate(cx, cy); g.scale(1, ry / rx); g.beginPath(); g.arc(0, 0, rx * 1.1, 0, 7); g.restore(); }
  g.fillStyle = gr; g.fill();
  // contours down the hill, bunching toward the low side
  g.lineCap = 'round';
  for (let k = 0; k < 7; k++) {
    const f = (k / 6) ** 0.7, x0 = cx + sd * rx * (-0.85 + 1.7 * f), len = ry * (1 - 0.5 * Math.abs(f - 0.5)), bend = sd * rx * (0.08 + 0.1 * f);
    const fade = (c, a) => { const q = g.createLinearGradient(0, cy - len, 0, cy + len); q.addColorStop(0, `rgba(${c},0)`); q.addColorStop(0.5, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); return q; };
    const path = o => { g.beginPath(); g.moveTo(x0 - bend + o, cy - len); g.bezierCurveTo(x0 + bend * 1.4 + o, cy - len * 0.3, x0 + bend * 1.4 + o, cy + len * 0.3, x0 - bend + o, cy + len); };
    g.strokeStyle = fade('96,124,160', (0.26 + 0.34 * f).toFixed(2)); g.lineWidth = (0.16 + 0.14 * f) * u; path(0); g.stroke();
    g.strokeStyle = fade('255,255,255', 0.8); g.lineWidth = 0.12 * u; path(-sd * 0.35 * u); g.stroke();
  }
  // snow that has slid down the tilt: streaks, each ending in a small clump, piling at the foot
  for (let k = 0; k < 14; k++) {
    const a = hash(n + k * 2.1) * 6.283, d = Math.sqrt(hash(n + k + 0.6)) * 0.8, x = cx + Math.cos(a) * rx * d * 0.7 - sd * rx * 0.15, y = cy + Math.sin(a) * ry * d, len = (1.4 + hash(n + k + 0.3) * 2) * u;
    const ex = x + sd * len, ey = y + len * 0.3, rr = (0.3 + 0.25 * hash(n + k)) * u;
    g.strokeStyle = 'rgba(130,156,186,.3)'; g.lineWidth = 0.14 * u;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + sd * len * 0.5, y + len * 0.05, ex, ey); g.stroke();
    g.fillStyle = 'rgba(100,128,164,.3)'; g.beginPath(); g.ellipse(ex + rr * 0.4, ey + rr * 0.5, rr * 1.3, rr * 0.8, 0, 0, 7); g.fill();
    g.fillStyle = '#fbfcfd'; g.beginPath(); g.ellipse(ex, ey, rr * 1.3, rr * 0.8, 0, 0, 7); g.fill();
  }
  if (NATURE.on) {
    // (Jack, round 1: "it's not obvious to me that these are sidehills"): earlier skiers' tracks
    // come down the fall line and get pushed out sideways, smearing into a sideslip toward the
    // low side and ending in a spray; and the slid snow lies heaped along the low side's foot
    g.lineCap = 'round'; g.lineJoin = 'round';
    const nt = 3 + Math.round(2 * hash(n + 9.9));
    for (let k = 0; k < nt; k++) {
      const xs = cx - sd * rx * (0.55 - 0.5 * k / nt) + (hash(n + k * 3.7) - 0.5) * rx * 0.25, ys = cy - ry * (0.95 - 0.15 * hash(n + k * 1.3)), L = ry * (1.5 + 0.3 * hash(n + k * 5.1));
      const pts = [];
      for (let q = 0; q <= 16; q++) { const f = q / 16; pts.push([xs + sd * rx * 0.75 * f ** 2.2 + Math.sin(f * 5 + k) * 0.3 * u, ys + L * f]); }
      // the smear widens as the skis slip
      for (let q = 8; q < pts.length; q++) {
        const f = q / 16, wd = (f - 0.45) * 2.6 * u;
        g.strokeStyle = `rgba(140,164,194,${(0.2 + 0.14 * f).toFixed(3)})`; g.lineWidth = wd; g.beginPath(); g.moveTo(...pts[q - 1]); g.lineTo(...pts[q]); g.stroke();
      }
      for (const o of [-0.32, 0.32]) {
        g.strokeStyle = 'rgba(100,128,162,.6)'; g.lineWidth = 0.18 * u;
        g.beginPath(); pts.forEach(([x, y], q) => { const f = q / 16, oo = o * u * (1 + f * 1.8); q ? g.lineTo(x + oo, y) : g.moveTo(x + oo, y); }); g.stroke();
      }
      const [ex, ey] = pts[pts.length - 1];
      for (let j = 0; j < 7; j++) {
        const r = (0.18 + 0.22 * hash(n + k * 11 + j)) * u, X = ex + sd * (0.4 + 1.8 * hash(n + k * 7 + j)) * u, Y = ey + (hash(n + k * 5 + j) - 0.6) * 1.6 * u;
        g.fillStyle = 'rgba(100,128,164,.3)'; g.beginPath(); g.arc(X + r * 0.4, Y + r * 0.5, r, 0, 7); g.fill();
        g.fillStyle = '#fbfcfd'; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill();
      }
    }
    // a soft berm of slid snow along the low side
    for (let k = 0; k < 26; k++) {
      if (hash(n + k * 4.4) < 0.3) continue;
      const q = hash(n + k * 1.7), yy = cy + ry * (-0.85 + 1.7 * q), bow = 1 - (2 * q - 1) ** 2;
      const xx = cx + sd * rx * (0.55 + 0.3 * bow + 0.12 * fbm(q * 4, n + 3)), r = (0.35 + 0.65 * hash(n + k * 2.9) ** 2) * u;
      g.fillStyle = 'rgba(100,128,164,.18)'; g.beginPath(); g.ellipse(xx + sd * r * 0.5, yy + r * 0.45, r * 1.3, r, 0.3, 0, 7); g.fill();
      g.fillStyle = 'rgba(252,253,255,.8)'; g.beginPath(); g.ellipse(xx, yy, r * 1.25, r * 0.95, 0.3, 0, 7); g.fill();
    }
  }
  // the edge sinks into the slope (its own outline, NATURE)
  if (NATURE.on && softIn(g, p, u, cx, cy, W, H, 1.3, 0.45)) return;
  g.save(); g.globalCompositeOperation = 'destination-in'; g.translate(cx, cy); g.scale(1, ry / rx);
  const fe = g.createRadialGradient(0, 0, 0, 0, 0, rx * 1.1);
  fe.addColorStop(0, '#000'); fe.addColorStop(0.6, '#000'); fe.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fe; g.fillRect(-rx * 2, -rx * 2, rx * 4, rx * 4);
  g.restore();
}
function camberSprite(u, p, dpr) {
  const R = blobReach(p), n = p.x * 4.1 + p.y * 0.59, pad = 2 * u, f = NATURE.on ? 2.75 : 2.3, W = R.x * f * u + 2 * pad, H = R.y * f * u + 2 * pad;
  const paint = sg => paintCamber(sg, p, u, n, W / 2, H / 2, W, H);
  return { W, H, paint, c: sprite(p, 'camber', W, H, dpr, paint, u) };
}
export function drawCamber(g, u, p, sx, sy, dpr) {
  const { W, H, paint, c } = camberSprite(u, p, dpr);
  blit(g, c, sx(p.x) - W / 2, sy(p.y) - H / 2, W, H, paint);
}

// ---------- cornices ----------
// The slope ends in an overhanging lip right across the hill. The lip curls over in soft
// scallops, lit on top, with blue shade tucked under its curl; below, the drop is in its deep
// shadow, which pales as the slope falls away; blocks broken off the lip lie scattered under
// it with their own shadows, and sluff has run down from it in streaks. Wind has carved soft
// lines on the snow just above the edge. The edge's line matches the one the poles stand on.
function paintCornice(g, c, u, w, hgt, pad) {
  const n = c.y * 1.7 + 3, y = pad, sxu = x => x * u;
  const edge = NATURE.on ? x => y + (corniceY(c, x) - c.y) * u + 0.3 * u * fbm(x / 1.3, n + 2) : x => y + Math.sin(x * 0.37 + c.y) * 0.7 * u;   // x in hill units
  const lipAt = X => edge(X / u) + (0.8 + 0.7 * (0.5 + 0.5 * fbm(X / (2.2 * u), n))) * u;   // the scalloped underside, X in px
  const X0 = -2 * u, X1 = w + 2 * u;
  // the drop in shade, deepest under the lip
  if (NATURE.on) {
    // (round 2: the shade hangs from the edge wherever it leans, fading out in its own soft line)
    const STOPS = [[0, [70, 96, 134], 0.62], [0.18, [98, 124, 160], 0.46], [0.55, [160, 182, 206], 0.28], [1, [200, 214, 228], 0]], K = 14;
    const at = f => { let i = 0; while (i < STOPS.length - 2 && f > STOPS[i + 1][0]) i++; const [fa, ca, aa] = STOPS[i], [fb, cb, ab] = STOPS[i + 1], q = (f - fa) / (fb - fa); return [mix(ca, cb, q), aa + (ab - aa) * q]; };
    const tail = X => hgt * 3.2 * (0.8 + 0.4 * (0.5 + 0.5 * fbm(X / (9 * u), n + 13)));
    for (let k = 0; k < K; k++) {
      const f0 = k / K, f1 = (k + 1) / K, [c0, a0] = at((f0 + f1) / 2);
      g.beginPath(); for (let X = X0; X <= X1; X += 0.5 * u) g.lineTo(X, edge(X / u) + tail(X) * f0); for (let X = X1; X >= X0; X -= 0.5 * u) g.lineTo(X, edge(X / u) + tail(X) * f1 + 0.3 * u);
      g.closePath(); g.fillStyle = rgba(c0, a0.toFixed(3)); g.fill();
    }
  } else {
    const dg = g.createLinearGradient(0, y, 0, y + hgt * 3.2);
    dg.addColorStop(0, 'rgba(70,96,134,.62)'); dg.addColorStop(0.18, 'rgba(98,124,160,.46)'); dg.addColorStop(0.55, 'rgba(160,182,206,.28)'); dg.addColorStop(1, 'rgba(200,214,228,0)');
    g.fillStyle = dg; g.beginPath(); g.moveTo(X0, edge(X0 / u)); for (let X = X0; X <= X1; X += 0.5 * u) g.lineTo(X, edge(X / u)); g.lineTo(X1, y + hgt * 3.2); g.lineTo(X0, y + hgt * 3.2); g.closePath(); g.fill();
  }
  // the lip's cast shadow, with a soft scalloped edge
  g.beginPath(); g.moveTo(X0, edge(X0 / u));
  for (let X = X0; X <= X1; X += 0.5 * u) g.lineTo(X, edge(X / u));
  for (let X = X1; X >= X0; X -= 0.5 * u) g.lineTo(X, lipAt(X) + hgt * (0.55 + 0.25 * (0.5 + 0.5 * fbm(X / (3 * u), n + 5))));
  g.closePath(); g.fillStyle = 'rgba(56,82,120,.3)'; g.fill();
  // sluff streaks down the drop
  g.lineCap = 'round';
  for (let i = 0; i < Math.round(w / (2.4 * u)); i++) {
    const X = (i + hash(n + i)) * 2.4 * u, t = lipAt(X) + 0.4 * u, l = hgt * (0.6 + 1.6 * hash(n + i * 2.3));
    const gr = g.createLinearGradient(0, t, 0, t + l); gr.addColorStop(0, 'rgba(236,242,248,.5)'); gr.addColorStop(1, 'rgba(236,242,248,0)');
    g.strokeStyle = gr; g.lineWidth = (0.14 + 0.12 * hash(n + i * 3.1)) * u;
    g.beginPath(); g.moveTo(X, t); g.quadraticCurveTo(X + (hash(n + i * 4.4) - 0.5) * 1.5 * u, t + l / 2, X + (hash(n + i * 5.5) - 0.5) * u, t + l); g.stroke();
  }
  // blocks broken off the lip, lying below it
  for (let i = 0; i < Math.round(w / (5 * u)); i++) {
    if (hash(n + i * 7.7) < 0.3) continue;
    const X = (i + hash(n + i * 1.9)) * 5 * u, Y = lipAt(X) + hgt * (0.9 + 1.3 * hash(n + i * 3.7)), r = (0.35 + 0.55 * hash(n + i * 6.1)) * u, rot = hash(n + i) * 3;
    g.fillStyle = 'rgba(70,96,134,.3)'; g.beginPath(); g.ellipse(X + r * 0.6, Y + r * 0.6, r * 1.3, r * 0.75, rot, 0, 7); g.fill();
    const bg = g.createLinearGradient(X - r, Y - r, X + r, Y + r); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#d2deea');
    g.fillStyle = bg; g.beginPath(); g.ellipse(X, Y, r * 1.2, r * 0.8, rot, 0, 7); g.fill();
  }
  // the lip: white, curling over in scallops, with shade tucked under the curl
  const lip = () => { g.beginPath(); g.moveTo(X0, y - 4 * u); g.lineTo(X1, y - 4 * u); for (let X = X1; X >= X0; X -= 0.5 * u) g.lineTo(X, lipAt(X)); g.closePath(); };
  lip(); g.fillStyle = '#ffffff'; g.fill();
  g.save(); lip(); g.clip();
  g.beginPath(); for (let X = X0; X <= X1; X += 0.5 * u) g.lineTo(X, lipAt(X) - 0.65 * u); for (let X = X1; X >= X0; X -= 0.5 * u) g.lineTo(X, lipAt(X) + 0.1 * u); g.closePath();
  const cg = g.createLinearGradient(0, y, 0, y + 1.6 * u); cg.addColorStop(0, 'rgba(176,196,218,.0)'); cg.addColorStop(1, 'rgba(150,174,202,.85)');
  g.fillStyle = cg; g.fill();
  // a lit band along the top of the curl, and wind lines on the snow above the edge
  g.strokeStyle = 'rgba(214,226,238,.9)'; g.lineWidth = 0.12 * u;
  g.beginPath(); for (let X = X0; X <= X1; X += 0.5 * u) { const yy = edge(X / u) - 0.2 * u; X === X0 ? g.moveTo(X, yy) : g.lineTo(X, yy); } g.stroke();
  for (const [d, a] of [[1.3, 0.3], [2.6, 0.18]]) {
    g.strokeStyle = `rgba(150,174,200,${a})`; g.lineWidth = 0.2 * u; g.beginPath();
    let on = false;
    for (let X = X0; X <= X1; X += 0.5 * u) { if (fbm(X / (4 * u), n + d * 9) < -0.2) { on = false; continue; } const yy = edge(X / u) - d * u + 0.3 * u * fbm(X / (6 * u), n + d); on ? g.lineTo(X, yy) : g.moveTo(X, yy); on = true; }
    g.stroke();
  }
  g.restore();
  // the snow above fading in, so the band has no hard top
  g.save(); g.globalCompositeOperation = 'destination-out';
  const fo = g.createLinearGradient(0, y - 4 * u, 0, y - 2.2 * u); fo.addColorStop(0, '#000'); fo.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fo; g.fillRect(X0, y - 4 * u, X1 - X0, 1.8 * u);
  g.restore();
}
function corniceSprite(u, c, w, hgt, dpr) {
  const pad = 4.2 * u, H = pad + hgt * 4 + (NATURE.on ? (NATURE.lip + ((NATURE.lean && NATURE.lean.cornice) || 0)) * u : 0);
  const paint = sg => paintCornice(sg, c, u, w, hgt, pad);
  return { pad, H, paint, c: sprite(c, `${w}|${u}|${dpr}|${Math.round(hgt)}`, w, H, dpr, paint) };
}
// hgt: how tall the drop looks (px).
export function drawCornice(g, u, c, sx, sy, w, hgt, dpr) {
  const { pad, H, paint, c: cv } = corniceSprite(u, c, w, hgt, dpr);
  blit(g, cv, 0, sy(c.y) - pad, w, H, paint);
}

// ---------- flats ----------
// The hill levels out and the snow, lying full in the sun, has gone warm and soft: a cream band
// with a cool bend where the slope eases into it, soft warmer and cooler patches, a few gentle
// level lines, sparkles of surface hoar, and the skate marks of earlier skiers who had to push
// across it (the one cue that says "flat: skate"). A bright rollover where the slope picks up.
function paintFlat(g, u, w, h, pad, n, run) {
  const y0 = pad, y1 = pad + h, X0 = -2 * u, X1 = w + 2 * u;
  const E = NATURE.on && run ? bandEdges('flat', run.first || run, run.last || run, u, pad, 0.4, n) : null;
  if (E) {
    // the warm band, its edges wandering as the rules have them, each fading softly into the slope
    const band = (dT, dB) => { g.beginPath(); for (let x = X0; x <= X1; x += 0.5 * u) x === X0 ? g.moveTo(x, E.top(x) + dT) : g.lineTo(x, E.top(x) + dT); for (let x = X1; x >= X0; x -= 0.5 * u) g.lineTo(x, E.bot(x) + dB); g.closePath(); };
    for (let k = 5; k >= 0; k--) { band((1.2 - k * 0.6) * u, (k * 0.6 - 1.2) * u); g.fillStyle = `rgba(255,236,196,${k ? 0.06 : 0.16})`; g.fill(); }
    g.save(); band(-2 * u, 2 * u); g.clip();
  } else {
    const warm = g.createLinearGradient(0, y0 - 2 * u, 0, y1 + 2 * u);
    warm.addColorStop(0, 'rgba(255,236,196,0)'); warm.addColorStop(0.14, 'rgba(255,236,196,.46)'); warm.addColorStop(0.86, 'rgba(255,236,196,.46)'); warm.addColorStop(1, 'rgba(255,236,196,0)');
    g.fillStyle = warm; g.fillRect(X0, y0 - 2 * u, X1 - X0, h + 4 * u);
  }
  // warmer and cooler patches
  for (let i = 0; i < w * h / (90 * u * u); i++) {
    const x = hash(n + i * 1.3) * w, y = y0 + (0.15 + 0.7 * hash(n + i * 2.7)) * h, r = (4 + 6 * hash(n + i * 3.1)) * u, hot = hash(n + i * 4.9) < 0.55;
    const c = hot ? '255,226,176' : '236,242,248', gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${c},${hot ? 0.35 : 0.4})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.6, r * 0.7, 0, 0, 7); g.fill();
  }
  // the bend into the flat: a cool band, fading down
  if (E) {
    for (let k = 0; k < 4; k++) { g.beginPath(); for (let x = X0; x <= X1; x += 0.5 * u) x === X0 ? g.moveTo(x, E.top(x) - u + k * 0.5 * u) : g.lineTo(x, E.top(x) - u + k * 0.5 * u); for (let x = X1; x >= X0; x -= 0.5 * u) g.lineTo(x, E.top(x) + (3.5 - k * 0.6) * u); g.closePath(); g.fillStyle = 'rgba(150,172,198,.07)'; g.fill(); }
  } else {
    const bend = g.createLinearGradient(0, y0 - 2 * u, 0, y0 + 4 * u);
    bend.addColorStop(0, 'rgba(150,172,198,0)'); bend.addColorStop(0.35, 'rgba(150,172,198,.28)'); bend.addColorStop(1, 'rgba(150,172,198,0)');
    g.fillStyle = bend; g.fillRect(X0, y0 - 2 * u, X1 - X0, 6 * u);
  }
  // a few gentle level lines, broken (round 2: lying along the flat, the way its edges lean)
  g.lineCap = 'round';
  const levelY = E ? (x, f) => E.top(x) + (E.bot(x) - E.top(x)) * f : (x, f) => y0 + h * f;
  const nl = Math.max(1, Math.floor((h - 9 * u) / (8 * u)));
  for (let i = 0; i < nl; i++) {
    const f = (i + 1) / (nl + 1);
    for (const [dy, col, lw] of [[0, 'rgba(184,158,118,.22)', 0.26], [-0.22 * u, 'rgba(255,252,242,.8)', 0.12]]) {
      g.strokeStyle = col; g.lineWidth = lw * u; g.beginPath(); let on = false;
      for (let x = X0; x <= X1; x += u) { if (fbm(x / (5 * u), n + i * 3) < -0.25) { on = false; continue; } const yy = levelY(x, f) + dy + Math.sin(x / (9 * u) + n + i * 1.7) * 0.6 * u; on ? g.lineTo(x, yy) : g.moveTo(x, yy); on = true; }
      g.stroke();
    }
  }
  // skate marks: earlier skiers skating across (Jack, round 1: "it's not obvious to me that these
  // are flats ... nor what I should do"): the V of a skater's strides, each ski pushed out to
  // its side in turn, clear and dark enough to read at a glance, top to bottom of the flat
  // (round 2: two or three skaters, each on their own curving line down through the flat, not columns)
  const sets = Math.max(2, Math.min(3, Math.round(w / (40 * u))));
  for (let k = 0; k < sets; k++) {
    const x0 = (k + 0.2 + 0.6 * hash(n + k * 7)) * w / sets, slope = (hash(n + k * 3.3) - 0.5) * 0.7, amp = (3 + 4 * hash(n + k * 5.9)) * u;
    const t0 = E ? E.top(x0) : y0, t1 = E ? E.bot(x0) : y1;
    const at = y => x0 + slope * (y - t0) + amp * fbm((y - t0) / (14 * u), n + k * 19);
    const step = (2.5 + 0.5 * hash(n + k * 2.2)) * u;
    for (let y = t0 + 0.8 * u, j = 0; y < t1 - 2.6 * u; y += step, j++) {
      if (hash(n + k * 17 + j * 1.3) < 0.07) continue;
      const x = at(y), dx = at(y + u) - x, len = Math.hypot(dx, u), tx = dx / len, ty = u / len;
      const sd = j % 2 ? 1 : -1, l = 3.6 * u, nx = ty * sd, ny = -tx * sd;   // pushed out to its side
      const ex = x + (tx * 0.85 + nx * 0.55) * l, ey = y + (ty * 0.85 + ny * 0.55) * l;
      const cx = x + (tx * 0.55 + nx * 0.12) * l, cy = y + (ty * 0.55 + ny * 0.12) * l;
      for (const [ox, oy, col, lw] of [[0.16 * u, 0.14 * u, 'rgba(140,112,74,.55)', 0.42], [0, 0, 'rgba(255,253,246,.95)', 0.16]]) {
        g.strokeStyle = col; g.lineWidth = lw * u;
        g.beginPath(); g.moveTo(x + nx * 0.3 * u + ox, y + ny * 0.3 * u + oy); g.quadraticCurveTo(cx + ox, cy + oy, ex + ox, ey + oy); g.stroke();
      }
    }
  }
  // sparkles of surface hoar
  for (let i = 0; i < w * h / (30 * u * u); i++) {
    const x = hash(n + i * 6.1) * w, y = y0 + hash(n + i * 7.3) * h, r = (0.15 + 0.2 * hash(n + i)) * u;
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(x - r * 2, y); g.lineTo(x, y - r * 0.4); g.lineTo(x + r * 2, y); g.lineTo(x, y + r * 0.4); g.closePath(); g.fill();
  }
  if (E) {
    g.restore();
    // where the slope picks up again below: a bright rollover along its edge
    for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = X0; x <= X1; x += 0.5 * u) x === X0 ? g.moveTo(x, E.bot(x) - (1.2 - k * 0.4) * u) : g.lineTo(x, E.bot(x) - (1.2 - k * 0.4) * u); for (let x = X1; x >= X0; x -= 0.5 * u) g.lineTo(x, E.bot(x) + (1.5 - k * 0.5) * u); g.closePath(); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill(); }
    return;
  }
  // where the slope picks up again below: a bright rollover
  const roll = g.createLinearGradient(0, y1 - 1.5 * u, 0, y1 + 2 * u);
  roll.addColorStop(0, 'rgba(255,255,255,0)'); roll.addColorStop(0.45, 'rgba(255,255,255,.75)'); roll.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = roll; g.fillRect(X0, y1 - 1.5 * u, X1 - X0, 3.5 * u);
}
function flatSprite(u, w, h, y0, dpr, run) {
  const pad = 3 * u, n = y0 * 0.83 + 9;
  const paint = sg => paintFlat(sg, u, w, h, pad, n, run);
  return { pad, paint, c: sprite(`flat:${y0}:${Math.round(h)}`, `${w}|${u}|${dpr}`, w, h + 2 * pad, dpr, paint) };
}
export function drawFlat(g, u, w, y0px, y1px, y0, dpr, run = null) {
  const h = y1px - y0px, { pad, paint, c } = flatSprite(u, w, h, y0, dpr, run);
  blit(g, c, 0, y0px - pad, w, h + 2 * pad, paint);
}

// Paint a course's water ahead of time: each of these paints one piece into the cache (slalomart's
// warmWater makes each a job between frames, slalomwork.js).
export const prep = {
  pond: (u, w, h, pond, dpr) => pondSprite(u, w, h, pond, dpr),
  ice: (u, p, dpr) => iceSprite(u, p, dpr),
  slush: (u, w, h, r, dpr) => slushSprite(u, w, h, r, dpr),
  creek: (u, c, w, yAt, dpr) => creekSprite(u, c, w, yAt, dpr),
  moguls: (u, p, dpr, M, wide) => mogulSprite(u, p, dpr, M, wide),
  mogulShade: (p, M, wide) => (NATURE.on ? shadeSteps(p, M, wide) : null),
  deep: (u, p, dpr) => deepSprite(u, p, dpr),
  ridge: (u, r, w, dpr) => ridgeSprite(u, r, w, dpr),
  wall: (u, w, h, y0, dpr, run) => wallSprite(u, w, h, y0, dpr, run),
  camber: (u, p, dpr) => camberSprite(u, p, dpr),
  cornice: (u, c, w, hgt, dpr) => corniceSprite(u, c, w, hgt, dpr),
  flat: (u, w, h, y0, dpr, run) => flatSprite(u, w, h, y0, dpr, run),
};
