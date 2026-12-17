// Nature's shapes for Slalom's terrain (Jack, 2026-12-17): "deep snow is too round and looks silly
// and unrealistic... cliff edges are straight lines... ice patches, moguls, slush areas, squalls
// and many other similar features have near perfectly round shapes or straight lines. These should
// all have irregular and varied shapes like nature would have"; "moguls look basically like they
// were stamped on the course... they should look more integrated into the slope".
//
// One place for every feature's outline, read by the rules AND the drawing, so what you see is
// what you ski: a drift's lobes are deep snow to the skis too, a pond's bay is water.
//   blob    patches (deep snow, ice, sidehills, mogul fields): an ellipse no more, but lobed by a
//           few slow waves round its rim (lobes) and roughened by faster small ones (detail), and
//           small ones turned off the fall line (tilt, radians at most), as wind lays drifts
//   shore   bands across the hill (ponds, slush, flats, the wall): each edge wanders in bays and
//           points, by up to this share of the band's length; always inward, so the water or
//           slush is never where the band wasn't (gates and trees round it stay as they were)
//   lip     a cornice's edge wanders down the hill by up to this many units
//   creek   a creek meanders by up to this many units more than its old even wave
//   ridge   wob: a ridge lane's edges wander in and out by up to this many units (each side its
//           own way, never narrower than 2.6 to the middle); top: the drop's top edge, across the
//           hill, comes down in bays by up to this many units
//   moguls  warp: the rows bend (share of a mound's spacing); jitter: each mound off its place;
//           size: mounds big and small (+/- share); wide: wider across the hill than long, as
//           skiers' turns carve them; fade: the last share of the field's radius the mounds
//           shrink into the slope over (the rules feel it too)
// on: false is as through 0.15.0 (ellipses, straight bands, one mound stamped over and over).
export const NATURE = {
  on: true,
  blob: { lobes: 0.24, detail: 0.07, tilt: 0.5 },
  shore: { pond: 0.28, slush: 0.22, flat: 0.05, wall: 0.16 },
  lip: 5, creek: 3.5,
  ridge: { wob: 0.6, top: 9 },
  moguls: { warp: 0.3, jitter: 0.2, size: 0.22, wide: 1.15, fade: 0.3 },
};
export const NATURE_READ = JSON.parse(JSON.stringify(NATURE));
export const NATURE_V1 = { ...JSON.parse(JSON.stringify(NATURE)), on: false };
export const setNature = o => {
  for (const [k, v] of Object.entries(o || {})) {
    if (v && typeof v === 'object' && NATURE[k] && typeof NATURE[k] === 'object') Object.assign(NATURE[k], v);
    else NATURE[k] = v;
  }
  SHAPES.clear();
  GEN.n++;
};
// (bumped by every change, so paintings made with other shapes are painted again)
export const GEN = { n: 0 };

// ---------- noise ----------
const fract = v => v - Math.floor(v);
const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function vn1(x, seed) {
  const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
  const a = hash(i * 1.37 + seed * 17.1), b = hash((i + 1) * 1.37 + seed * 17.1);
  return (a + (b - a) * s) * 2 - 1;
}
export function fbm1(x, seed, oct = 3) {
  let v = 0, amp = 0.55, f = 1;
  for (let k = 0; k < oct; k++) { v += amp * vn1(x * f, seed + k * 9.7); f *= 2.03; amp *= 0.5; }
  return v;
}
function vn2(x, y, seed) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hash(a * 1.31 + b * 7.77 + seed * 13.3);
  const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1);
  return ((a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy) * 2 - 1;
}
export function fbm2(x, y, seed, oct = 2) {
  let v = 0, amp = 0.6, f = 1;
  for (let k = 0; k < oct; k++) { v += amp * vn2(x * f, y * f, seed + k * 5.3); f *= 2.1; amp *= 0.45; }
  return v;
}

// ---------- patches (blobs) ----------
const BLOBS = new Set(['deep', 'ice', 'camber', 'moguls']);
const SHAPES = new Map();
// a patch's own shape: its waves round the rim and its turn, from where it lies (so a copy of it
// with a smaller rx, as the setter makes, keeps the same shape)
function shapeOf(p) {
  const key = `${p.kind}|${p.x}|${p.y}|${p.ns || 0}`;
  let s = SHAPES.get(key);
  if (s) return s;
  const B = NATURE.blob, seed = p.x * 7.13 + p.y * 0.517 + (p.kind === 'ice' ? 3 : p.kind === 'camber' ? 6 : p.kind === 'moguls' ? 9 : 0) + (p.ns || 0) * 41.7;
  // big ones (the Frozen Lake, a mogul field, Powder Bowl's lip) keep their place and size:
  // gentler lobes, the detail as big as on a small one, and never turned
  // (a sidehill's tilt is the hill's own lie: gentler, and never turned)
  const big = Math.min(p.ry, p.rx) > 18, narrow = p.at === 'fork' || p.kind === 'camber';
  const lobes = B.lobes * (big ? 0.45 : narrow ? 0.35 : 1), detail = B.detail * (big ? 0.3 : 1);
  const waves = [];
  for (let k = 2; k <= 7; k++) waves.push([k, (k <= 3 ? lobes : detail * 3 / k) * (0.45 + 0.75 * hash(seed + k * 1.7)), hash(seed + k * 3.9) * 6.283]);
  // (one lobe pushed out further on most, as a drift's tail or a patch's spill)
  if (hash(seed + 0.4) < 0.7) waves.push([1, lobes * 0.5 * hash(seed + 0.9), hash(seed + 2.2) * 6.283]);
  const tilt = big || narrow ? 0 : (hash(seed + 5.5) - 0.5) * 2 * B.tilt;
  const sum = waves.reduce((t, w) => t + w[1], 0);
  s = { waves, tilt, c: Math.cos(tilt), s: Math.sin(tilt), out: 1 + sum, lift: 0 };
  if (SHAPES.size > 800) SHAPES.clear();
  SHAPES.set(key, s);
  return s;
}
// Set courses are fixed, and every one must stay clean on the hint line (Jack's rule), so a course
// whose natural shapes made the hint line miss or brush a flag takes the shapes of another seed:
// the first one, counted up from 0, that skis clean (found by tools/nature/fit.mjs).
export const SHAPE_SEEDS = { 9: 2 };
const isBlob = p => NATURE.on && BLOBS.has(p.kind);
// how far out the rim is at angle a (round the patch's own axes), as a share of its ellipse
export function blobR(p, a) {
  if (!isBlob(p)) return 1;
  const sh = shapeOf(p);
  let r = 1 + sh.lift;
  for (const [k, amp, ph] of sh.waves) r += amp * Math.cos(k * a + ph);
  return Math.max(sh.lift ? 1 : 0.45, r);
}
// where (x, y) is in a patch: its angle round it and how far out, as a share of the rim there
export function blobAt(p, x, y) {
  let dx = x - p.x, dy = y - p.y;
  if (isBlob(p)) { const sh = shapeOf(p); [dx, dy] = [dx * sh.c + dy * sh.s, -dx * sh.s + dy * sh.c]; }
  const nx = dx / p.rx, ny = dy / p.ry, a = Math.atan2(ny, nx);
  return { a, q: Math.hypot(nx, ny) / blobR(p, a) };
}
export const blobIn = (p, x, y) => blobAt(p, x, y).q <= 1;
// how far up and down (and across) from its middle a patch can reach
export function blobReach(p) {
  if (!isBlob(p)) return { x: p.rx, y: p.ry };
  const sh = shapeOf(p), m = Math.max(p.rx, p.ry) * sh.out;
  return sh.tilt ? { x: m, y: m } : { x: p.rx * sh.out, y: p.ry * sh.out };
}
// the rim, as points round it in hill units from its middle (for the drawing)
export function blobPts(p, m = 72, scale = 1) {
  const pts = [], sh = isBlob(p) ? shapeOf(p) : { c: 1, s: 0 };
  for (let i = 0; i < m; i++) {
    const a = i / m * 6.283, r = blobR(p, a) * scale, x = Math.cos(a) * p.rx * r, y = Math.sin(a) * p.ry * r;
    pts.push([x * sh.c - y * sh.s, x * sh.s + y * sh.c]);
  }
  return pts;
}

// ---------- bands across the hill ----------
// 0 to 1 along x: a shore's bays and points (big slow ones, and small ones on them)
export function edgeN(seed, x) {
  const v = 0.72 * fbm1(x / 24, seed, 2) + 0.28 * fbm1(x / 6.5, seed + 5, 2);
  return clamp(0.5 + 1.15 * v, 0, 1);
}
const shoreAmp = (w, kind) => (NATURE.on && NATURE.shore[kind] ? NATURE.shore[kind] * (w.y1 - w.y0) : 0);
const seedOf = w => w.y0 * 0.37 + (w.ph || 0) * 3.1 + (w.ns || 0) * 23.9;
export const bandTop = (w, kind, x) => w.y0 + shoreAmp(w, kind) * edgeN(seedOf(w) + 1, x);
// (a flat or the wall is a step in the hill: its bottom edge follows its top, so it's as long
// to cross wherever you cross it; a pond or slush lies in a hollow, its far shore its own)
const PARALLEL = new Set(['flat', 'wall']);
export const bandBot = (w, kind, x) => w.y1 - shoreAmp(w, kind) * (PARALLEL.has(kind) ? 1 - edgeN(seedOf(w) + 1, x) : edgeN(seedOf(w) + 11, x));
// a run's bottom edge (first and last band of it; the same band for one on its own)
export const runBot = (first, last, kind, x) => (PARALLEL.has(kind) ? last.y1 - shoreAmp(first, kind) * (1 - edgeN(seedOf(first) + 1, x)) : bandBot(last, kind, x));
export const inBand = (w, kind, x, y) => y >= bandTop(w, kind, x) && y < bandBot(w, kind, x);
// Bands back to back are one long one (the drawing paints them so): only the run's top edge and
// its bottom edge wander. The band of `list` (sorted down the hill) that (x, y) is in, or null.
export function inRun(list, kind, x, y) {
  const i = list.findIndex(w => y >= w.y0 && y < w.y1);
  if (i < 0) return null;
  if (!NATURE.on) return list[i];
  let a = i, b = i;
  while (a > 0 && list[a - 1].y1 >= list[a].y0 - 0.5) a--;
  while (b < list.length - 1 && list[b + 1].y0 <= list[b].y1 + 0.5) b++;
  return y >= bandTop(list[a], kind, x) && y < runBot(list[a], list[b], kind, x) ? list[i] : null;
}

// a cornice's edge at x (it only ever comes down the hill from where it was)
export const corniceY = (c, x) => c.y + (NATURE.on ? NATURE.lip * edgeN(c.y * 0.53 + 3, x) : 0);
// a creek's extra meander at x (none where its narrow bridge is)
export const creekBend = (c, x) => (NATURE.on ? NATURE.creek * (fbm1(x / 17, c.y * 0.29) - fbm1(c.x / 17, c.y * 0.29)) : 0);
// a ridge lane's edges at y: how far each sits from its middle, given its half width there
export function ridgeSides(r, y, half) {
  if (!NATURE.on || !NATURE.ridge.wob) return { l: half, r: half };
  const k = clamp(Math.min(y - r.y0, r.y1 - y) / 6, 0, 1), W = NATURE.ridge.wob * k;
  return { l: Math.max(2.6, half + W * fbm1(y / 8.5, r.y0 * 0.41 + 1)), r: Math.max(2.6, half + W * fbm1(y / 8.5, r.y0 * 0.41 + 7)) };
}
// where the drop below a ridge's lane starts at x: its top edge, in bays down the hill
export const ridgeTop = (r, x) => r.y0 + (NATURE.on ? NATURE.ridge.top * edgeN(r.y0 * 0.61 + 2, x) : 0);

// ---------- moguls ----------
// How high the snow is at (x, y) on a natural mogul field: 0 in a trough, 1 on top of a mound.
// The same rows as the stamped field (size B, every other row set half a mound over), but the
// rows bend, each mound sits a little off its place, is its own size, and is wider than long.
export function bumpNat(x, y, B, wideHill) {
  const M = NATURE.moguls;
  const wx = x + M.warp * B * fbm2(x / (2.4 * B), y / (2.4 * B), 3.1), wy = y + M.warp * B * 0.6 * fbm2(x / (2.4 * B) + 9, y / (2.4 * B), 8.3);
  const k0 = Math.floor(wy / B);
  let h = 0;
  for (let k = k0 - 1; k <= k0 + 1; k++) {
    const off = ((k % 2) + 2) % 2 ? B / 2 : 0, i = Math.round((wx - wideHill / 2 - off) / B);
    for (let j = i - 1; j <= i + 1; j++) {
      const q = k * 7.13 + j * 3.31;
      const cx = wideHill / 2 + off + j * B + (hash(q) - 0.5) * M.jitter * B, cy = k * B + B / 2 + (hash(q + 1.7) - 0.5) * M.jitter * B;
      const R = 0.62 * B * (1 + M.size * (hash(q + 4.1) - 0.5) * 2);
      const d = Math.hypot((wx - cx) / (R * M.wide), (wy - cy) / (R / M.wide));
      if (d < 1) h = Math.max(h, (0.5 + 0.5 * Math.cos(Math.PI * d)) * (0.82 + 0.18 * hash(q + 6.6)));
    }
  }
  return h;
}
// how much of a mound's height a field keeps at (x, y): all of it inside, shrinking into the
// slope over its outer edge (NATURE.moguls.fade)
export function mogulFade(p, x, y) {
  if (!NATURE.on || !NATURE.moguls.fade) return 1;
  const { q } = blobAt(p, x, y);
  return clamp((1 - q) / NATURE.moguls.fade, 0, 1) ** 0.8;
}

// ---------- the snow itself: groomed or not ----------
// Which runs are groomed (Jack, 2026-12-17: "not every course should have a groomed appearance").
// 'groomed': corduroy wall to wall. 'natural': no machine has been here: wind-carved snow, soft
// drifts, old tracks every which way. 'mixed': a groomed piste down the middle, natural at the
// sides. Look only: the rules never read it.
export const GROOM = {
  on: true,
  courses: {
    1: 'groomed', 2: 'groomed', 3: 'groomed', 4: 'groomed', 5: 'groomed', 6: 'groomed',
    7: 'groomed', 8: 'natural', 9: 'natural', 10: 'groomed', 11: 'groomed', 12: 'groomed',
    13: 'groomed', 14: 'groomed', 15: 'groomed', 16: 'natural', 17: 'mixed', 18: 'natural',
    19: 'groomed', 20: 'natural', 21: 'groomed', 22: 'groomed', 23: 'natural', 24: 'natural',
    25: 'natural', 26: 'natural', 27: 'natural', 28: 'natural', 32: 'natural',
    29: 'natural', 30: 'mixed', 31: 'natural',
  },
  // Today's course by the run it's like (0 Green .. 3 Double black)
  daily: ['groomed', 'groomed', 'mixed', 'natural'],
  // the Open hill, by gate: groomed at the top, then mixed, then natural from here on
  open: [[0, 'groomed'], [90, 'mixed'], [160, 'natural']],
  piste: [18, 82],   // a mixed run's groomed piste, across the hill
  // how many wind ridges (sastrugi) on natural snow, 0..1: kept sparse and faint so a squall's
  // moving streaks always read as wind, not ground
  marks: 0.5,
};
export const GROOM_READ = JSON.parse(JSON.stringify(GROOM));
export const setGroom = o => Object.assign(GROOM, o);
const LEVEL = { groomed: 1, mixed: 0.5, natural: 0 };
// how groomed the snow is at hill distance y on this run: 1 groomed, 0.5 mixed, 0 natural
// (on the Open hill it changes over 40 units round the gate where the next kind starts)
export function groomAt(S, y, like = 1) {
  if (!GROOM.on || !NATURE.on) return 1;
  if (S.mode === 'course') return LEVEL[GROOM.courses[S.course] || 'groomed'];
  if (S.mode === 'daily') return LEVEL[GROOM.daily[like] || 'groomed'];
  if (S.mode !== 'open') return 1;
  const gs = S.gates || [];
  if (!gs.length) return LEVEL[GROOM.open[0][1]];
  // the gate number at y, from the gates either side
  let n = null;
  for (let i = 0; i < gs.length; i++) if (gs[i].y >= y) { const a = gs[i - 1], b = gs[i]; n = a ? a.n + (b.n - a.n) * (y - a.y) / ((b.y - a.y) || 1) : b.n - (b.y - y) / 30; break; }
  if (n == null) { const L = gs[gs.length - 1]; n = L.n + (y - L.y) / 30; }
  let v = LEVEL[GROOM.open[0][1]];
  for (const [at, kind] of GROOM.open) v = v + (LEVEL[kind] - v) * clamp((n - at + 3) / 6, 0, 1);
  return v;
}
