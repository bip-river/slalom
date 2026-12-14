// Slalom's trees, painted (Jack, 2026-12-14: "The trees, logs, rocks, etc. need a lot more
// refinement, polish, and variety (though still immediately recognizable)").
//
// The same hand as the painted terrain: cut paper lifted off the snow, one low sun from the upper
// left (lit boughs on the left, blue shade on the right), snow lying ON the boughs rather than
// set on top of them. Variety with a reason: the kinds of tree follow the place (tall firs and
// lodgepoles by the lodge, spruce and fir on Blue and Black, wind-bent subalpine spruce, snow
// ghosts and dead snags up high, old snags in the backcountry, thin snow in spring), and every
// tree is its own: its own silhouette, lean, bough lengths and snow.
//
// What you see is what you hit: every kind is hit exactly as before (the hollow in the snow at
// its foot is the hit size), so none of this changes how a course plays.
//
// Each kind and variant is painted once into a small canvas (with its shadow, a flat silhouette)
// the first time it's needed; a run just copies them. So 900 trees on The Narrows cost no more
// than they did.

// look: 'paint', or 'today' (the earlier pines and birches). mix: 'place' (the kinds follow the
// course), 'random' (every kind everywhere), 'one' (spruce only, each one different). snow:
// 'weather' (follows the course) or 'same'. load: snow on the boughs (1 a dusting to 5 buried;
// 3 natural). variety: how different trees of one kind are (1 to 5; 3 clear but calm).
export const TREES_V1 = { look: 'today', mix: 'one', snow: 'same', load: 3, variety: 3, shadow: 'ellipse' };
export const TREES = { look: 'paint', mix: 'place', snow: 'weather', load: 3, variety: 3, shadow: 'shape' };
export const setTrees = o => { Object.assign(TREES, o); SPR.clear(); GEN.n++; };
const GEN = { n: 0 };

const fract = v => v - Math.floor(v);
const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
// a small seeded random stream
function rng(seed) {
  let a = (Math.floor(seed * 2654435761) ^ 0x9e3779b9) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hex = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));

// ---------- which tree where ----------

// The place a course is, for its trees: 'lodge' (Green), 'mid' (Blue), 'high' (Black), 'summit'
// (Double black), 'back' (Backcountry), 'spring' (Spring), or 'mid' on the Open hill.
const BACK = [25, 26, 27, 28, 32], SPRING = [29, 30, 31];
export function placeOf(S) {
  if (!S || S.mode !== 'course' || !S.course) return 'mid';
  const c = S.course;
  if (BACK.includes(c)) return 'back';
  if (SPRING.includes(c)) return 'spring';
  return ['lodge', 'mid', 'high', 'summit'][Math.min(3, Math.floor((c - 1) / 6))];
}
// Share of each kind by place. Dense woods (a chute's walls) keep to the dark, plain kinds, so a
// lane reads at a glance; pale ghosts and grey snags stand only in the open.
const MIX = {
  lodge: { fir: 0.36, lodgepole: 0.3, spruce: 0.24, sapling: 0.1 },
  mid: { spruce: 0.4, fir: 0.34, lodgepole: 0.16, sapling: 0.1 },
  high: { spruce: 0.46, fir: 0.28, subalpine: 0.12, lodgepole: 0.05, sapling: 0.04, snag: 0.05 },
  summit: { spruce: 0.34, subalpine: 0.3, ghost: 0.14, fir: 0.12, snag: 0.1 },
  back: { spruce: 0.36, fir: 0.3, lodgepole: 0.12, snag: 0.12, sapling: 0.1 },
  spring: { lodgepole: 0.34, fir: 0.26, spruce: 0.26, sapling: 0.14 },
};
const PLAIN = ['spruce', 'fir', 'lodgepole', 'subalpine', 'sapling'];
export const KINDS = ['spruce', 'fir', 'lodgepole', 'subalpine', 'sapling', 'snag', 'ghost'];
// The kind of the tree numbered n (from where it stands) in place p. dense: in a thick wood.
export function kindOf(n, p, dense = false) {
  if (TREES.mix === 'one') return 'spruce';
  let w = TREES.mix === 'random' ? Object.fromEntries(KINDS.map(k => [k, 1])) : MIX[p] || MIX.mid;
  if (dense) w = Object.fromEntries(Object.entries(w).filter(([k]) => PLAIN.includes(k) && k !== 'sapling'));
  const sum = Object.values(w).reduce((a, b) => a + b, 0);
  let r = hash(n * 0.731 + 5.3) * sum;
  for (const [k, v] of Object.entries(w)) { r -= v; if (r <= 0) return k; }
  return 'spruce';
}
// How much snow lies on the boughs in place p (0 bare to about 1.4 buried).
export function loadOf(p) {
  const base = TREES.snow === 'same' ? 0.65 : { lodge: 0.6, mid: 0.7, high: 0.8, summit: 0.95, back: 0.95, spring: 0.22 }[p] ?? 0.7;
  return base * (0.4 + TREES.load * 0.2);
}
// How tall each kind stands (units, before the scene's scale), for the shadow and the shade.
export const TALL = { spruce: 12.6, fir: 11.2, lodgepole: 14.2, subalpine: 8.4, sapling: 8.2, snag: 11.5, ghost: 10.5, birch: 9.6 };

// ---------- painting ----------

const GREEN = {
  spruce: { dark: [22, 62, 58], mid: [34, 86, 74], lit: [70, 124, 96], shade: [20, 48, 60] },
  fir: { dark: [26, 72, 54], mid: [40, 98, 68], lit: [86, 140, 92], shade: [22, 54, 54] },
  lodgepole: { dark: [40, 78, 50], mid: [58, 104, 60], lit: [112, 150, 86], shade: [34, 60, 52] },
  subalpine: { dark: [24, 60, 60], mid: [36, 82, 76], lit: [72, 118, 100], shade: [20, 46, 60] },
};
GREEN.sapling = GREEN.fir; GREEN.ghost = GREEN.spruce;
const SNOW = [251, 250, 245], SNOW_SH = [204, 218, 234], SNOW_DEEP = [176, 194, 216];
const BARK = [92, 64, 40], BARK_LIT = [138, 104, 70];
const LIFT = 'rgba(30,50,80,.22)';

// A conifer: whorls of boughs from the bottom up, each a left and a right bough that droops (or
// lifts) to a ragged, needled tip, lit on the left and shaded on the right; then snow lying along
// the top of each bough. rnd: its own random stream. o: its shape.
function conifer(g, kind, rnd, load, o) {
  const C = GREEN[kind] || GREEN.spruce, V = 0.5 + TREES.variety * 0.17;
  const H = o.H * (1 + (rnd() - 0.5) * 0.14 * V), W0 = o.W * (1 + (rnd() - 0.5) * 0.2 * V);
  const N = o.N + Math.floor(rnd() * 2 * V), clear = o.clear || 0;     // clear: bare trunk at the foot (share of H)
  const lean = (rnd() - 0.5) * 0.06 * V + (o.lean || 0);
  const y0 = -0.5 - clear * H, span = H - 0.5 - clear * H;
  // the trunk, under everything
  g.fillStyle = hex(BARK); g.beginPath(); g.moveTo(-0.38, 0.4); g.lineTo(-0.2, y0 - span * 0.5); g.lineTo(0.2, y0 - span * 0.5); g.lineTo(0.38, 0.4); g.closePath(); g.fill();
  g.fillStyle = hex(BARK_LIT, 0.6); g.beginPath(); g.moveTo(-0.38, 0.4); g.lineTo(-0.2, y0 - span * 0.3); g.lineTo(-0.05, y0 - span * 0.3); g.lineTo(-0.1, 0.4); g.closePath(); g.fill();
  const boughs = [];
  for (let i = 0; i < N; i++) {
    const f = i / N, f1 = (i + 1) / N;
    const y = y0 - span * f * 0.94 - (rnd() - 0.5) * span / N * 0.3;          // where it leaves the trunk
    const reach = o.shape(f) * W0, xLean = lean * (y0 - y);                   // the tree leans from the foot
    for (const side of [-1, 1]) {
      const sidek = o.side ? o.side(side, f) : 1;
      const len = Math.max(0.35, reach * sidek * (0.82 + rnd() * 0.36 * V));
      const droop = o.droop * len * (0.8 + rnd() * 0.4), thick = Math.max(0.5, span / N * (o.thick || 1.25)) * (0.85 + rnd() * 0.3);
      boughs.push({ i, f, f1, side, y, x0: xLean, len, droop, thick, j: rnd() * 1000 });
    }
  }
  // bottom whorls first: from above, a higher bough is nearer and covers the one under it
  const edge = (b, top) => {
    // the bough's outline: along its top from the trunk to the tip, then back along its underside
    const { side: s, y, x0, len, droop, thick } = b, pts = [];
    const r = rng(b.j);
    const K = Math.max(4, Math.round(len * 2.2));
    for (let k = 0; k <= K; k++) {
      const t = k / K, x = x0 + s * len * t, yy = y - thick * (1 - t) * 0.9 + droop * t * t;
      pts.push([x, yy - (k && k < K ? (r() - 0.3) * 0.32 : 0)]);
      if (k && k < K) pts.push([x - s * len / K * 0.45, yy + 0.18]);      // a needled notch
    }
    const tip = [x0 + s * len * 1.04, y + droop * 1.08 + 0.15];
    pts.push(tip);
    for (let k = K; k >= 0; k--) { const t = k / K, x = x0 + s * len * t * 0.96, yy = y + droop * t * t * 0.95 + 0.42 + (k % 2) * 0.16; pts.push([x, yy]); }
    if (top) return pts.slice(0, 2 * K);
    return pts;
  };
  const path = pts => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); };
  for (const b of boughs.sort((a, c) => a.i - c.i || a.side - c.side)) {
    const pts = edge(b), lit = b.side < 0, k = b.f;
    // body: lit left, shaded right; higher whorls catch a little more light
    g.fillStyle = hex(lit ? mix(C.mid, C.lit, 0.25 + k * 0.35) : mix(C.shade, C.dark, 0.4 + k * 0.3)); path(pts); g.fill();
    // the dark under-fold of the bough
    g.save(); path(pts); g.clip();
    g.fillStyle = hex(lit ? C.dark : C.shade, lit ? 0.55 : 0.7);
    g.beginPath(); g.moveTo(b.x0, b.y + 0.2); g.lineTo(b.x0 + b.side * b.len * 1.1, b.y + b.droop * 1.1 + 0.2); g.lineTo(b.x0 + b.side * b.len * 1.1, b.y + b.droop + 2); g.lineTo(b.x0, b.y + 2); g.closePath(); g.fill();
    // a few needle strokes, lighter on the lit side
    g.strokeStyle = hex(lit ? C.lit : C.mid, 0.55); g.lineWidth = 0.09; g.lineCap = 'round';
    const r = rng(b.j + 7);
    g.beginPath();
    for (let q = 0; q < Math.round(b.len * 2); q++) { const t = 0.2 + r() * 0.75, x = b.x0 + b.side * b.len * t, yy = b.y - b.thick * (1 - t) * 0.5 + b.droop * t * t; g.moveTo(x, yy); g.lineTo(x + b.side * 0.35, yy + 0.25); }
    g.stroke();
    g.restore();
    // snow lying along the top of the bough: thick near the trunk, thinning to the tip
    const sn = load * (o.snowk || 1) * (lit ? 1 : 0.85) * (0.7 + rng(b.j + 3)() * 0.6);
    if (sn > 0.08) {
      const top = edge(b, true), K = top.length, depth = Math.min(o.cap || 1.1, 0.25 + sn * 0.55);
      const reach = Math.min(K, Math.max(3, Math.round(K * Math.min(1, 0.45 + sn * 0.5))));
      g.beginPath();
      g.moveTo(top[0][0], top[0][1] - depth * 0.35);
      for (let q = 0; q < reach; q += 2) g.lineTo(top[q][0], top[q][1] - depth * 0.35 * (1 - q / K));
      for (let q = reach - 1; q >= 0; q -= 2) { const t = q / K; g.lineTo(top[q][0], top[q][1] + depth * (1 - t) * (0.5 + 0.5 * (q % 4 ? 1 : 0.7))); }
      g.closePath();
      g.fillStyle = hex(lit ? SNOW : SNOW_SH); g.fill();
      // its shaded underside, a thin blue line
      g.strokeStyle = hex(SNOW_DEEP, lit ? 0.5 : 0.8); g.lineWidth = 0.1; g.stroke();
    }
  }
  // the leader at the very top
  const ty = y0 - span - 0.3, tx = lean * (y0 - ty);
  g.fillStyle = hex(C.mid); g.beginPath(); g.moveTo(tx - 0.35, ty + 1.4); g.lineTo(tx + 0.02, ty - 0.5); g.lineTo(tx + 0.32, ty + 1.4); g.closePath(); g.fill();
  if (load > 0.3) { g.fillStyle = hex(SNOW); g.beginPath(); g.ellipse(tx - 0.05, ty + 0.5, 0.28, 0.42 * Math.min(1.4, load), 0, 0, 7); g.fill(); }
  return { H, W0 };
}

// The shapes: how far boughs reach at each height (f, 0 at the foot to 1 at the top).
const SHAPES = {
  spruce: { H: 12.6, W: 4.1, N: 9, droop: 0.42, thick: 1.4, shape: f => Math.pow(1 - f, 0.95) * 0.95 + 0.08 },
  fir: { H: 11.2, W: 4.3, N: 7, droop: 0.12, thick: 1.15, snowk: 1.2, shape: f => Math.pow(1 - f, 0.75) * Math.min(1, 0.75 + f * 1.6) },
  lodgepole: { H: 14.2, W: 2.4, N: 10, droop: -0.08, thick: 0.95, clear: 0.34, snowk: 0.8, shape: f => (0.5 + 0.4 * (1 - f)) * (f > 0.8 ? 0.25 + 0.75 * (1 - f) / 0.2 : 1) },
  subalpine: { H: 8.8, W: 3.8, N: 7, droop: 0.2, thick: 1.4, lean: 0.035, snowk: 1.25, shape: f => Math.pow(1 - f, 1.1) + 0.1, side: (s, f) => (s > 0 ? 1.15 : 0.45 + 0.3 * (1 - f)) },
  sapling: { H: 8.4, W: 3.3, N: 6, droop: 0.3, thick: 1.4, shape: f => Math.pow(1 - f, 0.9) * 0.95 + 0.1 },
};

// A dead snag: a grey trunk broken off at the top, short broken limbs, snow on what's left.
function snag(g, rnd, load) {
  const H = 10 + rnd() * 2.5, lean = (rnd() - 0.5) * 0.08;
  const grey = [96, 84, 74], lit = [156, 144, 128], dk = [58, 50, 44];
  const xAt = y => lean * -y;
  g.lineCap = 'round';
  // limbs first, behind the trunk
  for (let i = 0; i < 12; i++) {
    const y = -2 - rnd() * (H - 3), s = rnd() < 0.5 ? -1 : 1, len = 0.6 + rnd() * 1.9 * (1 + y / H), x = xAt(y);
    g.strokeStyle = hex(s < 0 ? grey : dk); g.lineWidth = 0.28;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * len, y + len * (0.25 + rnd() * 0.5)); g.stroke();
    if (load > 0.25) { g.strokeStyle = hex(SNOW, 0.95); g.lineWidth = 0.16; g.beginPath(); g.moveTo(x + s * 0.2, y - 0.12); g.lineTo(x + s * len * 0.7, y + len * 0.2 - 0.12); g.stroke(); }
  }
  // the trunk, tapering, with a jagged break at the top
  const tw = y => 0.62 - (0.36 * -y) / H;
  g.fillStyle = hex(grey); g.beginPath(); g.moveTo(-0.5, 0.4);
  for (let y = 0; y > -H; y -= 1) g.lineTo(xAt(y) - tw(y), y);
  g.lineTo(xAt(-H) - 0.15, -H - 0.6); g.lineTo(xAt(-H), -H + 0.1); g.lineTo(xAt(-H) + 0.12, -H - 0.9); g.lineTo(xAt(-H) + 0.2, -H);
  for (let y = -H; y <= 0; y += 1) g.lineTo(xAt(y) + tw(y), y);
  g.lineTo(0.5, 0.4); g.closePath(); g.fill();
  // the lit left of the trunk and its split grain
  g.fillStyle = hex(lit, 0.85); g.beginPath(); g.moveTo(-0.48, 0.4); for (let y = 0; y > -H; y -= 1) g.lineTo(xAt(y) - tw(y) * 0.9, y); for (let y = -H; y <= 0; y += 1) g.lineTo(xAt(y) - tw(y) * 0.2, y); g.closePath(); g.fill();
  g.strokeStyle = hex(dk, 0.55); g.lineWidth = 0.06; g.beginPath(); for (const fx of [-0.1, 0.18]) { g.moveTo(fx, 0); g.lineTo(xAt(-H * 0.8) + fx * 0.6, -H * 0.8); } g.stroke();
  return { H, W0: 2 };
}

// A snow ghost: a summit spruce buried in rime and snow, lumps of white with blue in their shade,
// the dark green still showing in the gaps (so it still reads as a tree at speed).
function ghost(g, rnd, load) {
  const r = conifer(g, 'spruce', rnd, 1.6, { ...SHAPES.spruce, H: 10.5, W: 3.8, N: 7, droop: 0.6, snowk: 1.5, cap: 2.1 });
  const H = r.H;
  // rime crusted on the windward (left) tips: small lumps, each a few soft rounds as one shape
  for (let i = 0; i < 9; i++) {
    const f = 0.08 + rnd() * 0.8, y = -0.9 - f * (H - 1.6), w = (1 - f) * r.W0 * 0.9 + 0.3, x = -w * (0.45 + rnd() * 0.5);
    const s = 0.3 + rnd() * 0.25;
    g.fillStyle = hex(SNOW); g.beginPath();
    for (let k = 0; k < 3; k++) { const cx = x + (k - 1) * s * 0.9, cy = y + (k === 1 ? -s * 0.35 : 0); g.moveTo(cx + s, cy); g.arc(cx, cy, s * (k === 1 ? 1.1 : 0.85), 0, 7); }
    g.fill();
    g.fillStyle = hex(SNOW_DEEP, 0.5); g.beginPath(); g.ellipse(x + s * 0.4, y + s * 0.55, s * 1.2, s * 0.28, 0, 0, Math.PI); g.fill();
  }
  return r;
}

// A birch, or a clump of two or three: white papery trunks with dark marks that fork, and fork
// again, into fine purple-brown twigs; a little snow in the forks.
function birch(g, rnd, load) {
  const n = rnd() < 0.55 ? 1 : rnd() < 0.75 ? 2 : 3, H = 9.4 * (0.9 + rnd() * 0.2);
  const stems = Array.from({ length: n }, (_, i) => ({ x: n === 1 ? 0 : (i - (n - 1) / 2) * 0.55, a: n === 1 ? (rnd() - 0.5) * 0.1 : (i - (n - 1) / 2) * 0.16 + (rnd() - 0.5) * 0.06, h: H * (i === 0 ? 1 : 0.8 + rnd() * 0.15) }));
  g.lineCap = 'round'; g.lineJoin = 'round';
  // the crown: branches, drawn from each trunk's fork upward
  const twig = (x, y, a, len, w, d) => {
    const x1 = x + Math.sin(a) * len, y1 = y - Math.cos(a) * len;
    g.strokeStyle = d > 2 ? 'rgba(112,84,96,.9)' : '#6e5662'; g.lineWidth = w;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke();
    if (d >= 5 || len < 0.45) return;
    const k = 2 + (rnd() < 0.35 ? 1 : 0);
    for (let i = 0; i < k; i++) twig(x1, y1, a * 0.85 + (i - (k - 1) / 2) * (0.36 + rnd() * 0.22) + (rnd() - 0.5) * 0.2, len * (0.6 + rnd() * 0.16), w * 0.62, d + 1);
  };
  for (const s of stems) {
    const fy = -s.h * (0.42 + rnd() * 0.1), fx = s.x + Math.sin(s.a) * -fy;
    for (let i = 0; i < 3; i++) twig(fx, fy, s.a + (i - 1) * (0.26 + rnd() * 0.14), s.h * 0.23, 0.3, 1);
  }
  for (const s of stems) {
    const top = -s.h * 0.62, tx = s.x + Math.sin(s.a) * -top;
    const trunk = () => { g.beginPath(); g.moveTo(s.x - 0.42, 0.4); g.lineTo(tx - 0.2, top); g.lineTo(tx + 0.2, top); g.lineTo(s.x + 0.42, 0.4); g.closePath(); };
    g.fillStyle = '#f4f1ea'; trunk(); g.fill();
    g.save(); trunk(); g.clip();
    g.fillStyle = 'rgba(120,132,156,.42)'; g.fillRect(s.x + 0.06 + Math.sin(s.a) * 3, top, 0.4, -top + 0.5);
    // dark lenticels and the black "eyes" under old branches
    g.fillStyle = '#24201c';
    for (let k = 0; k < 7; k++) { const y = -0.3 - rnd() * (-top - 0.4), x = s.x + Math.sin(s.a) * -y + (rnd() - 0.5) * 0.4, w = 0.12 + rnd() * 0.3; g.fillRect(x - w / 2, y, w, 0.1 + rnd() * 0.08); }
    g.beginPath(); g.ellipse(s.x + Math.sin(s.a) * 3.2, -3.2 - rnd() * 1.5, 0.22, 0.1, 0.4, 0, 7); g.fill();
    g.restore();
    if (load > 0.2) { g.fillStyle = hex(SNOW); g.beginPath(); g.ellipse(tx - 0.05, top + 0.05, 0.4, 0.16, -0.2, 0, 7); g.fill(); }
  }
  return { H, W0: 3 };
}

// Paint tree kind (variant v, snow load) into g at 1 unit = 1, its foot at (0, 0).
function paintTree(g, kind, v, load) {
  const rnd = rng(v * 97.13 + KINDS.indexOf(kind) * 13.7 + 1);
  if (kind === 'snag') return snag(g, rnd, load);
  if (kind === 'ghost') return ghost(g, rnd, load);
  if (kind === 'birch') return birch(g, rnd, load);
  return conifer(g, kind, rnd, kind === 'lodgepole' ? load * 0.8 : load, SHAPES[kind] || SHAPES.spruce);
}

// ---------- the cache ----------

const SPR = new Map(), VARIANTS = 10;
const BOX = { x0: -6.5, x1: 7.5, y0: -17, y1: 1.6 };     // a sprite's extent, in units from the foot
// A tree's picture and its silhouette (for the shadow), painted at U px a unit.
function spriteOf(kind, v, load, U, dpr) {
  return sprite(`${kind}|${v}|${load.toFixed(2)}`, U, dpr, f => paintTree(f, kind, v, load));
}
// A painted thing, cached: paint(g) paints it at 1 unit = 1 with its foot at (0, 0), inside box
// (units from the foot). Trimmed to what was painted, lifted like cut paper, with a softened
// silhouette for its shadow. Shared with slalomthings.js (rocks, logs, the ski area's kit).
export function sprite(name, U, dpr, paint, box = BOX, lift = 0.6) {
  const key = `${name}|${U.toFixed(2)}|${dpr}`;
  let s = SPR.get(key);
  if (s) return s;
  if (typeof OffscreenCanvas !== 'function' && typeof document === 'undefined') return null;
  const canvas = (W, H) => (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H }));
  const FW = Math.ceil((box.x1 - box.x0) * U * dpr), FH = Math.ceil((box.y1 - box.y0) * U * dpr);
  // the thing, once into a scratch
  const flat = canvas(FW, FH), f = flat.getContext('2d', { willReadFrequently: true });
  f.setTransform(U * dpr, 0, 0, U * dpr, -box.x0 * U * dpr, -box.y0 * U * dpr);
  paint(f);
  // trimmed to what was painted (plus room for the lift and the soft shadow): less to copy each frame
  let x0 = FW, y0 = FH, x1 = 0, y1 = 0;
  const px = f.getImageData(0, 0, FW, FH).data;
  for (let y = 0; y < FH; y += 2) for (let x = 0; x < FW; x += 2) if (px[(y * FW + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) { x0 = 0; y0 = 0; x1 = FW - 1; y1 = FH - 1; }
  const m = Math.ceil(0.75 * U * dpr);
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(FW, x1 + m + 2); y1 = Math.min(FH, y1 + m + 2);
  const W = x1 - x0, H = y1 - y0;
  // lifted off the snow like cut paper
  const pic = canvas(W, H), g = pic.getContext('2d');
  g.shadowColor = LIFT; g.shadowOffsetX = 0.7 * lift * U * dpr; g.shadowOffsetY = 0.9 * lift * U * dpr; g.drawImage(flat, -x0, -y0);
  // the silhouette, flat blue, for the shadow on the snow, softened once here (a few offset
  // copies) so the needles don't print as hatching
  const sil = canvas(W, H), h = sil.getContext('2d');
  const R = 0.45 * U * dpr;
  for (const [dx, dy] of [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R], [R * 0.7, R * 0.7], [-R * 0.7, R * 0.7], [R * 0.7, -R * 0.7], [-R * 0.7, -R * 0.7]]) { h.globalAlpha = 0.3; h.drawImage(flat, dx - x0, dy - y0); }
  h.globalAlpha = 1; h.globalCompositeOperation = 'source-in'; h.fillStyle = 'rgb(110,135,165)'; h.fillRect(0, 0, W, H);
  // ox, oy: where its top left sits from the foot, in px
  s = { pic, sil, W: W / dpr, H: H / dpr, ox: box.x0 * U + x0 / dpr, oy: box.y0 * U + y0 / dpr };
  if (SPR.size > 260) SPR.delete(SPR.keys().next().value);
  SPR.set(key, s);
  return s;
}

// ---------- drawing ----------

const variantOf = n => Math.floor(hash(n * 1.913 + 2.1) * VARIANTS);
// What tree t is in run S: its kind, variant and size. Kept (off the run, which gets copied)
// after the first look.
const KNOWN = new WeakMap();
export function treeOf(S, t) {
  const was = KNOWN.get(t);
  if (was && was.p === S && was.gen === GEN.n) return was;
  const n = t.x * 3 + t.y, p = placeOf(S);
  const dense = (S.chutes && S.chutes.some(c => t.y > c.y0 - 4 && t.y < c.y1 + 4)) || false;
  const kind = t.kind === 'birch' ? 'birch' : kindOf(n, p, dense);
  const s = 1 + (hash(n + 0.37) - 0.5) * 0.3 * (0.5 + TREES.variety * 0.17);
  const T = { p: S, gen: GEN.n, kind, v: variantOf(n), s, load: loadOf(p) };
  KNOWN.set(t, T);
  return T;
}
// Draw tree t standing at the current origin. u: px a unit; k: the scene's size for it (1.3, or
// 1.75 for a big one); shake: 0 to 0.5 after a brush.
function spriteFor(T, U, dpr) {
  if (T.sp && T.U === U && T.dpr === dpr) return T.sp;
  T.sp = spriteOf(T.kind, T.v, T.load, U, dpr); T.U = U; T.dpr = dpr;
  return T.sp;
}
export function drawTree(g, u, S, t, k, shake = 0, dpr = 1, sway = 0) {
  const T = treeOf(S, t), U = u * k * 1.15, sp = spriteFor(T, U, dpr), sc = T.s / 1.15;
  if (!sp) { g.save(); g.scale(u * k * T.s, u * k * T.s); paintTree(g, T.kind, T.v, T.load); g.restore(); return; }
  g.save();
  if (shake || sway) g.rotate(shake * Math.sin(shake * 40) * 0.06 + sway * (T.kind === 'snag' ? 0.3 : 1));
  g.scale(sc, sc);
  g.drawImage(sp.pic, sp.ox, sp.oy, sp.W, sp.H);
  g.restore();
}
// Its shadow on the snow: the tree's own silhouette laid down away from each light.
// sh: { a, k, alpha } or a list of them (as the old round shadows took).
export function drawShadow(g, u, S, t, k, sh, dpr = 1) {
  const T = treeOf(S, t), U = u * k * 1.15, sp = spriteFor(T, U, dpr), sc = T.s / 1.15;
  if (!sp) return;
  const list = Array.isArray(sh) ? sh : [sh];
  if (list.length === 1 && list[0] && list[0].alpha >= 0.02) {
    // one steady light (the sun, by day, dawn or dusk): the shadow is baked, already laid down,
    // so each frame only copies it straight
    const d = list[0], b = baked(sp, U, d, dpr);
    if (b) { g.save(); g.globalAlpha = Math.min(1, 0.3 * d.alpha); g.drawImage(b.c, b.x * sc, b.y * sc, b.w * sc, b.h * sc); g.restore(); return; }
  }
  for (const d of list) {
    if (!d || d.alpha < 0.02) continue;
    g.save();
    g.globalAlpha = Math.min(1, 0.3 * d.alpha);
    // laid down away from the light: the top of the tree falls furthest
    const [c, e] = shear(d);
    g.scale(sc, sc); g.transform(1, 0, c, e, 0, 0);
    g.drawImage(sp.sil, sp.ox, sp.oy, sp.W, sp.H);
    g.restore();
  }
}
// A sprite's shadow laid down away from light d, baked into its own canvas (kept on the sprite).
// The shear that lays a standing thing's silhouette down on the snow away from light d
// ({ a: radians from straight down toward the right, k: length }): a point h up lands h * k / 2
// along that way.
const shear = d => [-0.5 * d.k * Math.sin(d.a), -0.5 * d.k * Math.cos(d.a)];
export function baked(sp, U, d, dpr) {
  const key = `${d.a.toFixed(3)}|${d.k.toFixed(3)}`;
  sp.sh = sp.sh || new Map();
  let b = sp.sh.get(key);
  if (b) return b;
  // a shadow is the thing's height sheared along the snow away from the light: its foot stays put
  const [sx, sy] = shear(d);
  const at = (x, y) => [x + sx * y, sy * y];
  const xs = [], ys = [];
  for (const x of [sp.ox, sp.ox + sp.W]) for (const y of [sp.oy, sp.oy + sp.H]) { const [X, Y] = at(x, y); xs.push(X); ys.push(Y); }
  const x0 = Math.floor(Math.min(...xs)), y0 = Math.floor(Math.min(...ys)), w = Math.ceil(Math.max(...xs)) - x0, h = Math.ceil(Math.max(...ys)) - y0;
  const W = Math.max(1, Math.ceil(w * dpr)), H = Math.max(1, Math.ceil(h * dpr));
  const c = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
  g.transform(1, 0, sx, sy, 0, 0);
  g.drawImage(sp.sil, sp.ox, sp.oy, sp.W, sp.H);
  b = { c, x: x0, y: y0, w, h };
  if (sp.sh.size > 6) sp.sh.delete(sp.sh.keys().next().value);
  sp.sh.set(key, b);
  return b;
}

// For tests and the guide pages: paint kind into g at u px a unit, foot at the origin.
export function paintSample(g, u, kind, v = 0, load = 0.7) { g.save(); g.scale(u, u); paintTree(g, kind, v, load); g.restore(); }
