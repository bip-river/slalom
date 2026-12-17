// Slalom's rocks and logs, painted (Jack, 2026-12-14: "The trees, logs, rocks, etc. need a lot
// more refinement, polish, and variety (though still immediately recognizable)"; his picks: all
// my reads). Batch 2 of the things that stand on the snow; the trees are slalomtrees.js.
//
// The same hand as the trees and the terrain: cut paper lifted off the snow, the sun from the
// upper left, snow lying where snow would lie. Every rock and log its own, and the kinds follow
// the place: rounded granite boulders and slabs low down, split and jagged rock up high, dark wet
// rock with little snow in spring. Each is hit exactly as before.

import { sprite, baked } from './slalomtrees.js';
import { placeOf, VARIETY } from './slalomtrees.js';


const fract = v => v - Math.floor(v);
const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
function rng(seed) {
  let a = (Math.floor(seed * 2654435761) ^ 0x9e3779b9) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hex = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const SNOW = [251, 250, 245], SNOW_SH = [206, 219, 234], SNOW_DEEP = [176, 194, 216];

// ---------- rocks ----------

// Granite by the lodge and on Blue, darker schist and split blocks up high, wet dark rock in spring.
const STONE = {
  granite: { lit: [178, 172, 160], mid: [132, 126, 118], dark: [84, 86, 96] },
  schist: { lit: [160, 152, 146], mid: [116, 110, 108], dark: [70, 70, 80] },
  wet: { lit: [140, 132, 122], mid: [98, 92, 88], dark: [58, 58, 66] },
  // (round 3, VARIETY) pale granite, iron-stained rock, dark basalt, greenish lichen-covered
  pale: { lit: [204, 198, 186], mid: [158, 152, 142], dark: [98, 100, 108] },
  rust: { lit: [184, 156, 128], mid: [138, 108, 86], dark: [82, 70, 72] },
  basalt: { lit: [126, 124, 124], mid: [84, 82, 86], dark: [46, 46, 54] },
  lichen: { lit: [170, 172, 144], mid: [122, 126, 106], dark: [74, 80, 82] },
};
// which stones each place has, and how often (VARIETY)
const STONES = {
  lodge: { granite: 0.5, pale: 0.3, lichen: 0.2 }, mid: { granite: 0.45, pale: 0.2, lichen: 0.2, rust: 0.15 },
  high: { schist: 0.4, rust: 0.2, basalt: 0.2, granite: 0.2 }, summit: { schist: 0.4, basalt: 0.35, rust: 0.25 },
  back: { granite: 0.3, schist: 0.2, lichen: 0.25, rust: 0.15, basalt: 0.1 }, spring: { wet: 0.7, rust: 0.15, lichen: 0.15 },
};
const ROCKS = {
  lodge: { boulder: 0.6, slab: 0.25, pair: 0.15 },
  mid: { boulder: 0.5, slab: 0.25, split: 0.1, pair: 0.15 },
  high: { boulder: 0.3, slab: 0.2, split: 0.25, crag: 0.15, pair: 0.1 },
  summit: { crag: 0.35, split: 0.3, boulder: 0.2, slab: 0.15 },
  back: { boulder: 0.4, split: 0.2, slab: 0.2, pair: 0.2 },
  spring: { boulder: 0.5, slab: 0.3, pair: 0.2 },
};
const ROCKS_NEW = {
  lodge: { boulder: 0.4, slab: 0.2, pair: 0.12, cluster: 0.14, erratic: 0.14 },
  mid: { boulder: 0.34, slab: 0.18, split: 0.1, pair: 0.12, cluster: 0.14, erratic: 0.12 },
  high: { boulder: 0.2, slab: 0.15, split: 0.2, crag: 0.15, pair: 0.08, cluster: 0.12, erratic: 0.1 },
  summit: { crag: 0.3, split: 0.25, boulder: 0.15, slab: 0.1, cluster: 0.12, erratic: 0.08 },
  back: { boulder: 0.3, split: 0.15, slab: 0.15, pair: 0.14, cluster: 0.14, erratic: 0.12 },
  spring: { boulder: 0.4, slab: 0.25, pair: 0.15, cluster: 0.2 },
};
function pick(w, r) { const sum = Object.values(w).reduce((a, b) => a + b, 0); let x = r * sum; for (const [k, v] of Object.entries(w)) { x -= v; if (x <= 0) return k; } return Object.keys(w)[0]; }

// An outline round (0, 0): k points, w wide and h tall above the snow line, bumpy by seed.
function outline(rnd, w, h, k, flat = 0) {
  const pts = [];
  for (let i = 0; i < k; i++) {
    const a = Math.PI + (Math.PI * i) / (k - 1), rr = 0.78 + rnd() * 0.36;
    const x = Math.cos(a) * w * rr, y = Math.sin(a) * h * rr * (1 - flat * Math.abs(Math.cos(a)) * 0.6);
    pts.push([x, Math.min(0.2, y)]);
  }
  return pts;
}
function shape(g, pts) { g.beginPath(); g.moveTo(pts[0][0], 0.6); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(pts[pts.length - 1][0], 0.6); g.closePath(); }

// One rock: its faces (lit top-left, mid, a blue-dark right side), cracks, speckle and lichen,
// snow on its top and caught on ledges, and the snow it sits down in.
function rockBody(g, rnd, pts, C, load, crag = false) {
  shape(g, pts); g.fillStyle = hex(C.mid); g.fill();
  g.save(); shape(g, pts); g.clip();
  // the lit face: everything left of a broken ridge line from the top down to the foot
  const top = pts.reduce((a, p) => (p[1] < a[1] ? p : a), pts[0]);
  const rx = top[0] + 0.3, mid = rx + (rnd() - 0.2) * 0.8;
  g.fillStyle = hex(C.lit);
  g.beginPath(); g.moveTo(-9, -9); g.lineTo(rx, -9); g.lineTo(rx, top[1]); g.lineTo(mid, top[1] * 0.45); g.lineTo(mid + 0.5 + rnd() * 0.5, 0.8); g.lineTo(-9, 0.8); g.closePath(); g.fill();
  // a second, flatter facet across the top
  g.fillStyle = hex(mix(C.lit, [230, 226, 216], 0.25), 0.8);
  g.beginPath(); g.moveTo(-9, top[1] - 1); g.lineTo(rx + 2.2, top[1] - 1); g.lineTo(rx + 1.4, top[1] * 0.75); g.lineTo(-9, top[1] * 0.62); g.closePath(); g.fill();
  // the shaded right side, blue
  g.fillStyle = hex(C.dark);
  const dx = mid + 0.9 + rnd() * 0.8;
  g.beginPath(); g.moveTo(dx + 0.6, top[1] * 0.6); g.lineTo(9, top[1] * 0.4 - 1); g.lineTo(9, 1); g.lineTo(dx, 1); g.closePath(); g.fill();
  // speckle (granite) and lichen
  for (let i = 0; i < 40; i++) { const x = (rnd() - 0.5) * 7, y = -rnd() * 4; g.fillStyle = rnd() < 0.5 ? 'rgba(40,36,34,.28)' : 'rgba(255,250,240,.32)'; g.fillRect(x, y, 0.09, 0.09); }
  for (let i = 0; i < 3; i++) { if (rnd() < 0.4) continue; const x = (rnd() - 0.7) * 3, y = -rnd() * 2 - 0.4; g.fillStyle = rnd() < 0.5 ? 'rgba(186,170,80,.45)' : 'rgba(200,120,60,.35)'; g.beginPath(); g.ellipse(x, y, 0.25 + rnd() * 0.3, 0.14 + rnd() * 0.12, rnd(), 0, 7); g.fill(); }
  // cracks
  g.strokeStyle = hex(C.dark, 0.85); g.lineWidth = 0.09; g.lineCap = 'round';
  for (let i = 0; i < (crag ? 4 : 2); i++) {
    let x = (rnd() - 0.5) * 4, y = top[1] * (0.2 + rnd() * 0.3);
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 0.9; y += 0.4 + rnd() * 0.5; g.lineTo(x, y); }
    g.stroke();
  }
  g.restore();
  // snow on the top: following the outline a little inside it, lumpy underneath
  if (load > 0.08) {
    const capPts = pts.filter(p => p[1] < top[1] * (0.55 - Math.min(0.35, load * 0.25)));
    if (capPts.length >= 2) {
      const th = 0.35 + load * 0.45;
      g.beginPath();
      g.moveTo(capPts[0][0] * 0.98, capPts[0][1] + 0.1);
      for (const [x, y] of capPts) g.lineTo(x * 0.97, y - 0.14);
      for (let i = capPts.length - 1; i >= 0; i--) { const [x, y] = capPts[i]; g.lineTo(x * 0.86, y + th * (0.6 + rnd() * 0.8)); }
      g.closePath();
      g.fillStyle = hex(SNOW); g.fill();
      g.strokeStyle = hex(SNOW_DEEP, 0.6); g.lineWidth = 0.08; g.stroke();
      // the right half of the cap in shade
      g.save(); g.clip(); g.fillStyle = hex(SNOW_SH); g.fillRect(top[0] + 1.2, -9, 9, 12); g.restore();
    }
  }
}
// The snow it sits down in: a soft lip over its foot (lumpy, white on the lit side).
function sunk(g, rnd, w, wet) {
  // small drifts banked against its sides, the lit one brighter (no band: it sits IN the snow)
  for (const side of [-1, 1]) {
    if (rnd() < 0.25) continue;
    const x = side * w * (0.78 + rnd() * 0.2), rx = w * (0.16 + rnd() * 0.14), ry = 0.22 + rnd() * 0.16;
    g.fillStyle = hex(side < 0 ? SNOW : SNOW_SH);
    g.beginPath(); g.ellipse(x, 0.55 - ry * 0.4, rx, ry, side * 0.15, Math.PI, 0); g.lineTo(x + rx, 0.7); g.lineTo(x - rx, 0.7); g.closePath(); g.fill();
  }
}
// The dark where it meets the snow, under everything (wet and darker in spring).
function contact(g, w, wet) {
  g.fillStyle = wet ? 'rgba(62,74,90,.45)' : 'rgba(110,130,160,.4)';
  g.beginPath(); g.ellipse(0.25, 0.45, w * 1.05, 0.45, 0, 0, 7); g.fill();
}
function paintRock(g, kind, v, place, stone = null) {
  const rnd = rng(v * 71.3 + kind.length * 9.1 + 3), wet = place === 'spring';
  const C = stone ? STONE[stone] : wet ? STONE.wet : place === 'high' || place === 'summit' ? STONE.schist : STONE.granite;
  const load = wet ? 0.1 : place === 'summit' || place === 'back' ? 0.95 : 0.65;
  const cw = kind === 'slab' ? 3.6 : kind === 'pair' ? 3.4 : 3.1;
  contact(g, cw, wet);
  if (kind === 'pair') {
    // a big one and a small one beside it (the small one well inside what you'd hit)
    const s2 = 0.45 + rnd() * 0.15, ox = (rnd() < 0.5 ? -1 : 1) * 2.2;
    g.save(); g.translate(ox, 0.3); rockBody(g, rnd, outline(rnd, 1.9 * s2 * 2, 1.6 * s2 * 2, 6), C, load); sunk(g, rnd, 1.9 * s2 * 2, wet); g.restore();
    const w = 2.6, pts = outline(rnd, w, 2.3, 7);
    rockBody(g, rnd, pts, C, load); sunk(g, rnd, w, wet);
    return;
  }
  if (kind === 'cluster') {
    // three or four smaller stones together, the biggest in the middle (all inside what you'd hit)
    const n = 3 + (rnd() < 0.5 ? 1 : 0);
    const spots = [[0, 0, 1]].concat(Array.from({ length: n - 1 }, (_, i) => [(i % 2 ? 1 : -1) * (1.5 + rnd() * 0.7), 0.2 + rnd() * 0.5, 0.45 + rnd() * 0.25]));
    spots.sort((a, b) => a[1] - b[1]);
    for (const [x, y, k] of spots) { g.save(); g.translate(x, y); const w = 1.8 * k, pts = outline(rnd, w, 1.7 * k, 6, rnd() * 0.4); rockBody(g, rnd, pts, C, load); sunk(g, rnd, w, wet); g.restore(); }
    return;
  }
  if (kind === 'erratic') {
    // a big rounded boulder the glacier left, taller than wide, a snow cap on its crown
    const w = 2.5, pts = outline(rnd, w, 3.4, 9);
    rockBody(g, rnd, pts, C, load * 1.2); sunk(g, rnd, w, wet);
    return;
  }
  if (kind === 'split') {
    // a block split in two, a dark gap between, snow in the crack
    const w = 3.1, pts = outline(rnd, w, 2.6, 8, 0.4), gap = -0.3 + rnd() * 0.6;
    rockBody(g, rnd, pts, C, load, true);
    g.save(); shape(g, pts); g.clip();
    g.fillStyle = hex(C.dark, 0.9); g.beginPath(); g.moveTo(gap - 0.06, -1.6); g.lineTo(gap + 0.12, -1.7); g.lineTo(gap + 0.05, -0.9); g.lineTo(gap + 0.2 + rnd() * 0.2, 0.8); g.lineTo(gap - 0.18, 0.8); g.lineTo(gap - 0.1, -0.6); g.closePath(); g.fill();
        g.restore();
    sunk(g, rnd, w, wet);
    return;
  }
  const dims = { boulder: [3.1, 2.8, 8, 0], slab: [3.6, 1.9, 6, 0.7], crag: [2.8, 3.8, 7, 0] }[kind] || [3.1, 2.8, 8, 0];
  const pts = outline(rnd, dims[0], dims[1], dims[2], dims[3]);
  if (kind === 'crag') for (const p of pts) p[1] *= 0.8 + rnd() * 0.45;          // jagged
  rockBody(g, rnd, pts, C, load, kind === 'crag');
  sunk(g, rnd, dims[0], wet);
}

const ROCK_BOX = { x0: -5.5, x1: 5.5, y0: -6, y1: 1.6 };
// The kind of the rock numbered n in place p.
export const rockKindOf = (n, p) => pick((VARIETY.on ? ROCKS_NEW : ROCKS)[p] || ROCKS.mid, hash(n * 0.913 + 1.7));
const KNOWN = new WeakMap();
function rockOf(S, t) {
  const was = KNOWN.get(t);
  if (was && was.p === S) return was;
  const n = t.x * 3 + t.y, place = placeOf(S);
  const R = { p: S, kind: rockKindOf(n, place), v: Math.floor(hash(n * 1.37 + 4.4) * 8), place, stone: VARIETY.on ? pick(STONES[place] || STONES.mid, hash(n * 2.71 + 0.3)) : null };
  KNOWN.set(t, R);
  return R;
}
// (for the specimen sheet: make rock t a given kind)
export const _force = (S, t, kind) => { rockOf(S, t).kind = kind; };
const spriteFor = (R, U, dpr) => {
  if (R.sp && R.U === U && R.dpr === dpr) return R.sp;
  R.sp = sprite(`rock|${R.kind}|${R.v}|${R.place}|${R.stone}`, U, dpr, g => paintRock(g, R.kind, R.v, R.place, R.stone), ROCK_BOX, 0.5); R.U = U; R.dpr = dpr;
  return R.sp;
};
// Draw rock t at the origin. k: its size in the scene (1.25 times the old rock's own size).
export function drawRock(g, u, S, t, k, dpr = 1) {
  const R = rockOf(S, t), U = u * k, sp = spriteFor(R, U, dpr);
  if (!sp) { g.save(); g.scale(U, U); paintRock(g, R.kind, R.v, R.place, R.stone); g.restore(); return; }
  g.drawImage(sp.pic, sp.ox, sp.oy, sp.W, sp.H);
}
// Its shadow: its own silhouette laid down away from the light (one light: baked).
export function drawRockShadow(g, u, S, t, k, sh, dpr = 1) {
  const R = rockOf(S, t), U = u * k, sp = spriteFor(R, U, dpr);
  if (!sp) return;
  for (const d of Array.isArray(sh) ? sh : [sh]) {
    if (!d || d.alpha < 0.02) continue;
    const b = baked(sp, U, { a: d.a, k: d.k * 1.6 }, dpr);
    if (!b) continue;
    g.save(); g.globalAlpha = Math.min(1, 0.32 * d.alpha); g.drawImage(b.c, b.x, b.y, b.w, b.h); g.restore();
  }
}

// ---------- logs ----------

const BARK0 = { dark: [70, 46, 28], mid: [108, 74, 46], lit: [150, 112, 74] };
// (round 3, VARIETY) a long-dead silver log with its bark gone, a reddish fir log, a dark wet one
const BARKS = { brown: BARK0, silver: { dark: [96, 92, 88], mid: [148, 142, 132], lit: [200, 194, 182] }, red: { dark: [84, 40, 30], mid: [128, 66, 46], lit: [170, 104, 76] }, dark: { dark: [44, 34, 28], mid: [74, 58, 46], lit: [112, 92, 72] } };
let BARK = BARK0;
const WOOD = { ring: [206, 172, 120], dark: [150, 112, 72], heart: [120, 82, 48] };
// A fallen trunk lying across the line, half units each side of its middle: bark that wraps
// round it (lit on top, dark below), long grooves, knots, broken branch stubs, one end sawn with
// its rings and the other snapped off ragged, snow pillowed along the top.
function paintLog(g, half, v, place, bark = 'brown') {
  BARK = BARKS[bark] || BARK0;
  const rnd = rng(v * 53.7 + half * 3.1 + 7), r = 1.35 + rnd() * 0.35, wet = place === 'spring';
  const L = half, taper = 0.12 + rnd() * 0.12;
  const yTop = x => -r * (1 - taper * (x + L) / (2 * L)) * 1, yBot = x => r * (1 - taper * (x + L) / (2 * L)) * 0.95;
  // its shadow on the snow, down and right
  g.fillStyle = 'rgba(110,135,165,.32)';
  g.beginPath(); g.moveTo(-L + 0.6, yBot(-L) + 0.2); g.lineTo(L + 0.6, yBot(L) + 0.2); g.lineTo(L + 1.3, yBot(L) + 1.3); g.lineTo(-L + 1.3, yBot(-L) + 1.4); g.closePath(); g.fill();
  const body = () => { g.beginPath(); g.moveTo(-L, yTop(-L)); for (let x = -L; x <= L; x += 1) g.lineTo(x, yTop(x) + (rnd() - 0.5) * 0.06); g.lineTo(L, yBot(L)); for (let x = L; x >= -L; x -= 1) g.lineTo(x, yBot(x)); g.closePath(); };
  // branch stubs behind (pointing up the hill) first
  g.lineCap = 'round';
  const stubs = 1 + Math.floor(rnd() * 3);
  for (let i = 0; i < stubs; i++) {
    const x = -L * 0.7 + rnd() * L * 1.4, up = rnd() < 0.6, a = (rnd() - 0.5) * 0.9, len = 0.8 + rnd() * 1.6;
    const y0 = up ? yTop(x) + 0.3 : yBot(x) - 0.3, dy = up ? -1 : 1;
    g.strokeStyle = hex(BARK.dark); g.lineWidth = 0.55;
    g.beginPath(); g.moveTo(x, y0); g.lineTo(x + Math.sin(a) * len, y0 + dy * Math.cos(a) * len); g.stroke();
    g.strokeStyle = hex(WOOD.ring); g.lineWidth = 0.22; g.beginPath(); g.moveTo(x + Math.sin(a) * len - 0.12, y0 + dy * Math.cos(a) * len); g.lineTo(x + Math.sin(a) * len + 0.12, y0 + dy * Math.cos(a) * len); g.stroke();
    if (up && !wet) { g.strokeStyle = hex(SNOW); g.lineWidth = 0.2; g.beginPath(); g.moveTo(x - 0.05, y0 - 0.25); g.lineTo(x + Math.sin(a) * len * 0.8 - 0.1, y0 - Math.cos(a) * len * 0.8 - 0.15); g.stroke(); }
  }
  g.fillStyle = hex(BARK.mid); body(); g.fill();
  g.save(); body(); g.clip();
  // round: a lit band along the top, dark along the bottom
  g.fillStyle = hex(BARK.lit, 0.85); g.fillRect(-L - 1, -r - 1, 2 * L + 2, r * 0.75 + 1);
  g.fillStyle = hex(BARK.dark, 0.9); g.fillRect(-L - 1, r * 0.25, 2 * L + 2, r);
  // grooves along the bark
  g.strokeStyle = hex(BARK.dark, 0.7); g.lineWidth = 0.08;
  for (let i = 0; i < 6; i++) {
    const yy = -r * 0.7 + (i / 5) * r * 1.4; let x = -L;
    g.beginPath(); g.moveTo(x, yy);
    while (x < L) { const step = 1.2 + rnd() * 2.2; x += step; g.lineTo(x, yy + (rnd() - 0.5) * 0.18); if (rnd() < 0.25) { x += 0.6; g.moveTo(x, yy + (rnd() - 0.5) * 0.18); } }
    g.stroke();
  }
  // knots
  for (let i = 0; i < 2 + Math.floor(rnd() * 2); i++) { const x = -L + 1 + rnd() * (2 * L - 2), y = (rnd() - 0.5) * r * 0.8; g.fillStyle = hex(BARK.dark); g.beginPath(); g.ellipse(x, y, 0.28 + rnd() * 0.15, 0.2, 0, 0, 7); g.fill(); g.strokeStyle = hex(BARK.lit, 0.5); g.lineWidth = 0.06; g.beginPath(); g.ellipse(x, y, 0.45, 0.32, 0, 0, 7); g.stroke(); }
  g.restore();
  // the ends: one sawn (rings), one snapped (splinters); which by seed
  const sawnRight = rnd() < 0.6;
  const sawn = x => {
    const ry = yBot(x) - (yBot(x) - yTop(x)) / 2, h = (yBot(x) - yTop(x)) / 2;
    g.fillStyle = hex(BARK.dark); g.beginPath(); g.ellipse(x, ry, h * 0.62, h, 0, 0, 7); g.fill();
    g.fillStyle = hex(WOOD.ring); g.beginPath(); g.ellipse(x, ry, h * 0.52, h * 0.88, 0, 0, 7); g.fill();
    g.strokeStyle = hex(WOOD.dark, 0.7); g.lineWidth = 0.05;
    for (let k = 1; k <= 4; k++) { g.beginPath(); g.ellipse(x - 0.03 * k, ry + 0.02 * k, h * 0.52 * k / 5, h * 0.88 * k / 5, 0, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(x, ry); g.lineTo(x + h * 0.3, ry - h * 0.7); g.stroke();
    g.fillStyle = hex(WOOD.heart); g.beginPath(); g.ellipse(x - 0.1, ry + 0.05, 0.12, 0.16, 0, 0, 7); g.fill();
  };
  const snapped = (x, s) => {
    const t0 = yTop(x), b0 = yBot(x);
    g.fillStyle = hex(WOOD.ring);
    g.beginPath(); g.moveTo(x, t0);
    for (let k = 1; k <= 6; k++) { const y = t0 + (b0 - t0) * k / 6; g.lineTo(x + s * (0.3 + rnd() * 1.1) * (k % 2 ? 1 : 0.3), y - (b0 - t0) / 12); }
    g.lineTo(x, b0); g.closePath(); g.fill();
    g.strokeStyle = hex(WOOD.dark, 0.6); g.lineWidth = 0.06; g.stroke();
  };
  if (sawnRight) { sawn(L); snapped(-L, -1); } else { sawn(-L); snapped(L, 1); }
  // snow pillowed on top, in a few long cushions with gaps
  const load = wet ? 0.25 : place === 'summit' || place === 'back' ? 1.15 : 0.85;
  let x = -L + 0.4 + rnd() * 0.8;
  while (x < L - 1.2) {
    const len = Math.min(L - 0.6 - x, 2 + rnd() * 5), th = (0.35 + rnd() * 0.4) * load;
    if (th > 0.12) {
      g.fillStyle = hex(SNOW); g.beginPath();
      g.moveTo(x, yTop(x) + 0.25);
      for (let k = 0; k <= 6; k++) { const xx = x + len * k / 6; g.quadraticCurveTo(xx - len / 12, yTop(xx) - th * (0.7 + 0.6 * Math.sin(Math.PI * k / 6)), xx, yTop(xx) - th * Math.sin(Math.PI * k / 6) * 0.9); }
      g.lineTo(x + len, yTop(x + len) + 0.3); g.lineTo(x, yTop(x) + 0.3); g.closePath(); g.fill();
      g.strokeStyle = hex(SNOW_DEEP, 0.6); g.lineWidth = 0.07; g.beginPath(); g.moveTo(x + 0.2, yTop(x) + 0.32); g.lineTo(x + len - 0.2, yTop(x + len) + 0.32); g.stroke();
    }
    x += len + 0.4 + rnd() * 1.6;
  }
}
// Draw log t (lying across, half units each side) at the origin, already turned to its angle.
export function drawLog(g, u, S, t, dpr = 1) {
  const n = t.x * 3 + t.y, v = Math.floor(hash(n * 0.77 + 2.2) * (VARIETY.on ? 9 : 6)), place = placeOf(S), half = t.half || 8;
  const r = hash(n * 1.91 + 0.6), bark = !VARIETY.on ? 'brown' : place === 'spring' ? (r < 0.5 ? 'dark' : 'brown') : r < 0.45 ? 'brown' : r < 0.7 ? 'silver' : r < 0.88 ? 'red' : 'dark';
  const box = { x0: -half - 3, x1: half + 3, y0: -5.5, y1: 4.5 };
  const sp = sprite(`log|${v}|${half.toFixed(1)}|${place}|${bark}`, u, dpr, g2 => paintLog(g2, half, v, place, bark), box, 0.4);
  if (!sp) { g.save(); g.scale(u, u); paintLog(g, half, v, place, bark); g.restore(); return; }
  g.drawImage(sp.pic, sp.ox, sp.oy, sp.W, sp.H);
}
