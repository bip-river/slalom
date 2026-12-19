// Slalom's trail map: the whole mountain as one painted picture in cut paper and race-morning
// light, seen at two distances (Jack, 2026-12-14: the runs must not climb a spire, Green belongs
// on gentle slopes, more polish and detail; then his pick: two levels, the whole mountain and in).
//
// The land tells each run's difficulty, the way a real trail map does. Double black drops down
// chutes between rock under the summit. Black falls down the steep face of the west peak and
// Blue rolls down the east shoulder; both end at mid-mountain. Green sweeps from side to side
// across the wide, gentle apron down to the lodge. Backcountry wanders outside the ropes on the
// far west side; Spring is the meadow by the lodge. Below the treeline the runs are white ribbons
// cut through forest; chairlifts climb beside them; and each course has its own place on the
// mountain (Frozen Lake's lake, Twin Pines' two tall pines, Big Air's kicker, Lift Line under
// the base chair...).
//
// Zoom (Jack, 2026-12-14, after trying two fixed sizes: a pinch must follow the fingers, any size
// between the ends, on every iPhone and iPad). The map opens on the whole mountain, fitted to the
// screen, with each run's name and a small mark for each course, then glides in to where you are.
// A pinch scales the map live under the fingers and settles where they lift; it stops at twice a
// phone's width ("not too much"). A tap steps in a little where you tapped; a two-finger tap or
// "Whole mountain" steps out. A little way in, each course's name shows beside its sign wherever
// there is room, more of them the closer you come. A run that isn't open yet lies under cloud, a padlock
// on its name.
//
// List shows the same signs run by run. The map knows nothing of the rules: the game hands it a
// list of signs.
import { reducedMotion } from '../core/util.js';

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

export const VW = 400, VH = 620, ZOOM = 2;
const STEP = 1.6;                   // a tap steps in this much
const NAMES_AT = 0.3;               // the courses' names show once you are this far in
const ART_EDGE = 80;                // how far the art runs on past the page's edges
// Each run's trail from its top to its foot, in map units.
export const TRAILS = [
  /* Green  */ [[262, 352], [222, 372], [170, 384], [140, 404], [168, 426], [240, 440], [314, 452], [344, 474], [318, 496], [250, 508], [206, 524], [202, 552]],
  /* Blue   */ [[318, 136], [314, 154], [338, 180], [304, 206], [334, 234], [298, 262], [326, 292], [290, 320], [262, 352]],
  /* Black  */ [[116, 158], [124, 174], [102, 198], [132, 222], [106, 248], [140, 274], [114, 302], [146, 328], [168, 356]],
  /* Double */ [[214, 92], [206, 112], [188, 130], [210, 152], [186, 176], [208, 200], [190, 224], [204, 246], [214, 262]],
  /* Back   */ [[66, 194], [40, 228], [64, 258], [28, 290], [58, 324], [26, 356], [56, 390], [38, 420], [66, 448]],
  /* Spring */ [[66, 448], [116, 472], [66, 498], [118, 526], [186, 556]],
];
// the stretch of each trail its signs sit on (fractions of its length, top to foot)
const SPANS = [[0.07, 0.93], [0.1, 0.92], [0.1, 0.92], [0.1, 0.92], [0.08, 0.86], [0.12, 0.8]];
export const LODGE = { x: 200, y: 590 }, SUMMIT = { x: 258, y: 168 }, BOWL = SUMMIT;
export function along(t, f) {
  const len = [0];
  for (let i = 1; i < t.length; i++) len.push(len[i - 1] + Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]));
  const want = f * len[len.length - 1];
  let i = 1; while (i < t.length - 1 && len[i] < want) i++;
  const g = (want - len[i - 1]) / (len[i] - len[i - 1] || 1);
  return { x: t[i - 1][0] + (t[i][0] - t[i - 1][0]) * g, y: t[i - 1][1] + (t[i][1] - t[i - 1][1]) * g };
}
// Where sign k of run r's n signs sits, the first lowest.
export function spot(r, k, n) { const [a, b] = SPANS[r]; return along(TRAILS[r], n < 2 ? (a + b) / 2 : b - (b - a) * k / (n - 1)); }
const posOf = s => (s.run === 'daily' ? LODGE : s.run === 'open' ? SUMMIT : spot(s.run, s.k, s.n));
// where each run's name sits on the whole mountain, and the point a tap on it steps in to
// Where a run's name sits on the whole mountain: the first of these spots, or the nearest place to
// one, that is clear of every plate and of the other names (placeRuns).
const RUN_AT = [[[250, 480], [270, 536]], [[358, 250], [352, 300]], [[182, 306], [186, 252]], [[130, 104], [300, 98]], [[62, 172], [62, 146], [70, 428]], [[92, 562], [150, 580]]];
const RUN_STEPS = [0, -8, 8, -16, 16, -24, 24, -32, 32].flatMap(dy => [0, -12, 12, -24, 24, -36, 36].map(dx => [dx, dy])).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
export const runChipSize = name => ({ w: 30 + 7.8 * name.length, h: 20 });
// names: a name per run (or none); W: the whole mountain's width in px; plates: [{ x, y (map units), r (px) }];
// top: px kept clear under the page's top edge. Gives each named run its chip's centre, in map units.
export function placeRuns(names, W, plates, top = 0) {
  const k = W / VW, H = W * VH / VW, out = [], boxes = [];
  const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const discs = plates.map(p => [p.x * k - p.r - 1, p.y * k - p.r - 1, p.x * k + p.r + 1, p.y * k + p.r + 1]);
  for (const r of [4, 3, 2, 1, 0, 5]) {
    if (!names[r]) continue;
    const { w, h } = runChipSize(names[r]);
    let got = null, first = null;
    for (const [ax, ay] of RUN_AT[r]) {
      for (const [dx, dy] of RUN_STEPS) {
        const cx = Math.max(4 + w / 2, Math.min(W - 4 - w / 2, (ax + dx) * k)), cy = Math.max(top + h / 2, Math.min(H - 4 - h / 2, (ay + dy) * k));
        const box = [cx - w / 2 - 2, cy - h / 2 - 2, cx + w / 2 + 2, cy + h / 2 + 2];
        if (!first) first = box;
        if (discs.some(d => hit(box, d)) || boxes.some(b => hit(box, b))) continue;
        got = box; break;
      }
      if (got) break;
    }
    got = got || first;
    boxes.push(got);
    out[r] = { x: (got[0] + got[2]) / 2 / k, y: (got[1] + got[3]) / 2 / k };
  }
  return out;
}

export const RUN_LOOK = [
  { color: '#2f8a4a', mark: 'circle' },
  { color: '#2459a8', mark: 'square' },
  { color: '#1d2027', mark: 'diamond' },
  { color: '#1d2027', mark: 'double' },
  { color: '#a5542c', mark: 'triangle' },
  { color: '#3d9a9c', mark: 'wave' },
];
const MEDAL_COL = ['', '#c9874f', '#aeb8c1', '#e6b94a', '#7fcbe3'];

// ---- flags: each name goes beside its plate where it touches nothing ----
export const PLATE = 12;          // a plate's radius in px; its goal pips hang 6 px under it
// a flag's size estimated from its name (a little wide for Jost semibold), for tests
export const flagSize = (name, fs) => ({ w: name.length * fs * 0.58 + 18, h: Math.round(fs * 1.25 + 8) });
// items: [{ x, y, w, h }] in page px (plate centres, flag sizes); fixed: boxes that are already
// there ({ x0, y0, x1, y1 }, e.g. the chips on clouded runs). Returns each flag's offset from its
// plate ({ dx, dy } to its top left) and how many could not be placed clear of everything.
// Greedy, top of the page down; any that collide go first next round, up to 40 rounds.
export function place(items, W, H, fixed = []) {
  const g = PLATE + 4;
  const cands = (w, h) => [[g, -h / 2], [-g - w, -h / 2], [g - 4, -h - 5], [g - 4, 5], [4 - g - w, -h - 5], [4 - g - w, 5], [-w / 2, -h - PLATE - 3], [-w / 2, PLATE + 9]];
  let order = items.map((_, i) => i).filter(i => items[i].w).sort((a, b) => items[a].y - items[b].y);
  let best = null;
  for (let round = 0; round < 40; round++) {
    const boxes = [...fixed], at = [], fails = [];
    const hit = (b, self) => {
      let n = 0;
      items.forEach((q, j) => { if (j !== self && !q.chip && b.x0 < q.x + PLATE + 2 && b.x1 > q.x - PLATE - 2 && b.y0 < q.y + PLATE + 7 && b.y1 > q.y - PLATE - 2) n++; });
      for (const q of boxes) if (b.x0 < q.x1 + 2 && b.x1 > q.x0 - 2 && b.y0 < q.y1 + 2 && b.y1 > q.y0 - 2) n++;
      return n;
    };
    for (const i of order) {
      const { x, y, w, h } = items[i];
      let pick = null, cost = Infinity;
      cands(w, h).forEach(([dx, dy], c) => {
        const b = { x0: x + dx, y0: y + dy, x1: x + dx + w, y1: y + dy + h };
        const k = hit(b, i) * 100 + (b.x0 < 3 || b.x1 > W - 3 || b.y0 < 2 || b.y1 > H - 2 ? 100 : 0) + c;
        if (k < cost) { cost = k; pick = { dx, dy, b }; }
      });
      at[i] = { dx: pick.dx, dy: pick.dy };
      if (cost >= 100) fails.push(i);                 // no room: it is left out, and blocks no one
      else boxes.push(pick.b);
    }
    if (!best || fails.length < best.fails.length) best = { at, fails };
    if (!fails.length) break;
    order = [...fails, ...order.filter(i => !fails.includes(i))];
  }
  return { at: best.at, overlaps: best.fails.length, hits: best.fails };
}

// ---- the art: one SVG, back to front ----
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const f1 = v => (Math.round(v * 10) / 10).toString();
const P = pts => pts.map((p, i) => (i ? 'L' : 'M') + f1(p[0]) + ',' + f1(p[1])).join('');
function smooth(ps) {
  let d = `M${f1(ps[0][0])},${f1(ps[0][1])}`;
  for (let i = 0; i < ps.length - 1; i++) {
    const p0 = ps[i - 1] || ps[i], p1 = ps[i], p2 = ps[i + 1], p3 = ps[i + 2] || p2;
    d += ` C${f1(p1[0] + (p2[0] - p0[0]) / 6)},${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)},${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])},${f1(p2[1])}`;
  }
  return d;
}
// a smooth trail sampled to points (for keeping trees and rock off it)
function sample(ps, step = 4) {
  const out = [];
  for (let i = 0; i < ps.length - 1; i++) {
    const p0 = ps[i - 1] || ps[i], p1 = ps[i], p2 = ps[i + 1], p3 = ps[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let j = 0; j < n; j++) { const t = j / n, u = 1 - t; out.push([u * u * u * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p2[0], u * u * u * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p2[1]]); }
  }
  out.push(ps[ps.length - 1]);
  return out;
}
const C = {
  sky0: '#86bde8', sky1: '#dcecf9', far: '#c9d9ea', farLit: '#dde8f3',
  snow: '#ffffff', snow2: '#f1f6fb', shade: '#c3d4e8', deep: '#9db5d1',
  rock: '#5b6b80', rockLit: '#8a98ab', rockDeep: '#44546a',
  fDark: '#2a5c48', fMid: '#40805f', fLit: '#5c9a78',
  meadow: '#d9e6c0', ice: '#d4eaf7', iceEdge: '#9cc5df', water: '#8fc3e0',
  wood: '#8a5a3a', woodDark: '#5e3a22', roof: '#f7f9fb', lamp: '#ffd98a', red: '#c8322a', navy: '#16263a',
};
// ---- the lie of the land ----
const PEAK = [214, 84], WEST = [112, 146], EAST = [322, 124];
const RIDGE = [[-80, 330], [-40, 296], [-10, 272], [10, 252], [28, 236], [44, 214], [58, 200], [70, 188], [84, 176], [98, 160], WEST, [124, 158], [134, 166], [146, 164], [156, 172], [170, 152], [184, 134], [194, 118], [202, 104], PEAK, [224, 98], [232, 108], [242, 116], [250, 126], [262, 132], [276, 140], [290, 136], [302, 130], [312, 130], EAST, [334, 136], [346, 150], [358, 164], [372, 182], [390, 200], [410, 224], [440, 262], [480, 300]];
// spurs: ridges running down from the peaks; the sun is on the right, so each casts shade to its left
const SPURS = [
  { pts: [PEAK, [200, 122], [186, 150], [172, 186], [162, 226], [158, 270], [160, 312]], w: 34 },
  { pts: [PEAK, [230, 118], [246, 146], [258, 186], [268, 226], [274, 268], [272, 308]], w: 22 },
  { pts: [WEST, [96, 176], [84, 210], [78, 250], [76, 292], [80, 334]], w: 40 },
  { pts: [WEST, [132, 170], [150, 196], [158, 232]], w: 14 },
  { pts: [EAST, [300, 150], [286, 182], [278, 222]], w: 30 },
  { pts: [EAST, [344, 160], [358, 200], [366, 246], [368, 296]], w: 26 },
];
const MID_W = [168, 356], MID_E = [262, 352], FORK = [214, 262], HUT = [200, 566];
const LIFTS = [
  { a: [212, 556], b: [258, 356] },            // the base chair, over Lift Line
  { a: [176, 352], b: [122, 164] },            // the west chair, up the Black face
  { a: [270, 348], b: [324, 138] },            // the east chair, up Blue
  { a: [244, 262], b: [220, 94], tram: true }, // the summit tram
];
const LINES = TRAILS.map((t, r) => sample(r === 3 ? [...t] : t));
const LINKS = [sample([FORK, [186, 268], [150, 276], [140, 274]]), sample([FORK, [246, 264], [282, 262], [298, 262]]), sample([MID_W, [190, 372], [222, 372]])];
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const distTo = (p, line) => { let m = 1e9; for (let i = 1; i < line.length; i++) m = Math.min(m, segD(p, line[i - 1], line[i])); return m; };
const nearTrail = (p, d) => [...LINES, ...LINKS].some(l => distTo(p, l) < d);
const nearLift = (p, d) => LIFTS.some(l => segD(p, l.a, l.b) < d);
// value noise, for glades in the forest
function noise(seed) {
  const r = rng(seed), g = []; for (let i = 0; i < 400; i++) g.push(r());
  const at = (x, y) => g[((x % 20) + 20) % 20 + (((y % 20) + 20) % 20) * 20];
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx) * (1 - sy) + (at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx) * sy; };
}
const ridgeY = x => { for (let i = 1; i < RIDGE.length; i++) if (x <= RIDGE[i][0]) { const a = RIDGE[i - 1], b = RIDGE[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); } return 230; };
const treeline = x => 292 + 14 * Math.sin(x / 37 + 1) + 10 * Math.sin(x / 13) + Math.max(0, 60 - x) * 0.5 + Math.max(0, x - 340) * 0.5 - (x < 90 ? 34 : 0) * Math.min(1, (90 - x) / 40);

// a paper cloud: flat-bottomed, three or four bumps on top
function cloud(x, y, w, seed, fill = '#fff', op = 1) {
  const r = rng(seed), n = 3 + Math.floor(r() * 2), h = w * 0.26;
  let d = `M${f1(x - w / 2)},${f1(y)}`;
  for (let i = 0; i < n; i++) { const x0 = x - w / 2 + (w * i) / n, x1 = x - w / 2 + (w * (i + 1)) / n, hh = h * (0.55 + r() * 0.6) * (i === 0 || i === n - 1 ? 0.7 : 1); d += ` C${f1(x0)},${f1(y - hh * 1.3)} ${f1(x1)},${f1(y - hh * 1.3)} ${f1(x1)},${f1(y)}`; }
  return `<path d="${d} Q${f1(x)},${f1(y + h * 0.28)} ${f1(x - w / 2)},${f1(y)}Z" fill="${fill}" opacity="${op}"/>`;
}
// a strip of cloud: long and low, a few soft bumps along its top, tapering to a point at each end
function mist(x, y, w, h, seed) {
  const r = rng(seed), n = 4 + Math.floor(r() * 3), x0 = x - w / 2;
  let d = `M${f1(x0)},${f1(y)}`;
  for (let i = 0; i < n; i++) { const a = x0 + (w * i) / n, b = x0 + (w * (i + 1)) / n, env = Math.sin(Math.PI * (i + .5) / n), hh = h * (0.5 + r() * 0.5) * (0.35 + 0.65 * env); d += ` Q${f1((a + b) / 2)},${f1(y - hh * 2)} ${f1(b)},${f1(y - (i === n - 1 ? 0 : hh * 0.25))}`; }
  return `<path d="${d} Q${f1(x + w * .2)},${f1(y + h * .55)} ${f1(x)},${f1(y + h * .45)} Q${f1(x - w * .25)},${f1(y + h * .5)} ${f1(x0)},${f1(y)}Z" fill="#fff"/>`;
}
// rock: a jagged band with a lit right side and a snow cap
function rock(cx, cy, w, h, seed) {
  const r = rng(seed), top = [], n = 4 + Math.floor(w / 9);
  for (let i = 0; i <= n; i++) top.push([cx - w / 2 + (w * i) / n, cy - h * (0.35 + r() * 0.65) * Math.sin(Math.PI * (0.12 + 0.76 * i / n))]);
  const base = [[cx + w / 2 + 1, cy + h * 0.2 * r()], [cx + w * 0.2, cy + h * (0.25 + r() * 0.2)], [cx - w * 0.15, cy + h * (0.15 + r() * 0.25)], [cx - w / 2 - 1, cy + h * 0.1]];
  const all = [...top, ...base], mid = Math.floor(top.length * 0.55);
  const lit = [...top.slice(mid), base[0], base[1]];
  const cap = top.map(p => [p[0], p[1]]).concat(top.slice().reverse().map((p, i) => [p[0], p[1] + h * (0.16 + 0.12 * ((i * 7) % 3) / 2)]));
  return `<g filter="url(#smPaperS)"><path d="${P(all)}Z" fill="${C.rock}"/><path d="${P(lit)}Z" fill="${C.rockLit}"/><path d="${P(cap)}Z" fill="#fff" opacity=".92"/></g>`;
}
const pineD = (x, y, s) => `M${f1(x)},${f1(y - 2.5 * s)}L${f1(x + s)},${f1(y)}L${f1(x - s)},${f1(y)}Z`;
const pineLit = (x, y, s) => `M${f1(x)},${f1(y - 2.5 * s)}L${f1(x + s)},${f1(y)}L${f1(x)},${f1(y)}Z`;
const pineCap = (x, y, s) => `M${f1(x)},${f1(y - 2.5 * s)}L${f1(x + s * .36)},${f1(y - 1.6 * s)}L${f1(x - s * .36)},${f1(y - 1.6 * s)}Z`;
function bigPine(x, y, s) { return `<path d="${pineD(x + .6, y + .5, s)}" fill="${C.navy}" opacity=".18"/><path d="${pineD(x, y, s)}" fill="${C.fDark}"/><path d="${pineLit(x, y, s)}" fill="${C.fMid}"/><path d="${pineCap(x, y, s)}" fill="#fff" opacity=".9"/>`; }
function house(x, y, w, opts = {}) {
  const h = w * 0.42, rh = w * 0.38;
  return `<g transform="translate(${f1(x)},${f1(y)})" filter="url(#smPaperS)"><rect x="${f1(-w / 2)}" y="${f1(-h)}" width="${f1(w)}" height="${f1(h)}" fill="${C.wood}"/><rect x="${f1(-w / 2)}" y="${f1(-h * .3)}" width="${f1(w)}" height="${f1(h * .3)}" fill="${C.woodDark}" opacity=".5"/><path d="M${f1(-w / 2 - 2)},${f1(-h)}L0,${f1(-h - rh)}L${f1(w / 2 + 2)},${f1(-h)}Z" fill="${C.roof}" stroke="${C.wood}" stroke-width=".7" stroke-linejoin="round"/>${[-0.3, 0.3].concat(opts.wide ? [0] : []).map(k => `<rect x="${f1(w * k - w * .07)}" y="${f1(-h * .78)}" width="${f1(w * .14)}" height="${f1(h * .36)}" fill="${C.lamp}"/>`).join('')}${opts.chimney ? `<rect x="${f1(w * .22)}" y="${f1(-h - rh * .8)}" width="${f1(w * .09)}" height="${f1(rh * .5)}" fill="${C.woodDark}"/>` : ''}</g>`;
}

export function artSvg(open = [true, true, true, true, true, true]) {
  const W = VW, H = VH, M = ART_EDGE, s = [], r = rng(7);
  const sp = (rr, k, n = 6) => { const q = spot(rr, k, n); return [q.x, q.y]; };
  s.push(`<defs>
<linearGradient id="smSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky0}"/><stop offset=".42" stop-color="${C.sky1}"/></linearGradient>
<radialGradient id="smSun" cx=".9" cy=".05" r=".55"><stop offset="0" stop-color="#fff3cf" stop-opacity=".95"/><stop offset=".25" stop-color="#fff3cf" stop-opacity=".45"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>
<linearGradient id="smBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.snow}"/><stop offset="1" stop-color="${C.snow2}"/></linearGradient>
<linearGradient id="smShade" gradientUnits="userSpaceOnUse" x1="0" y1="90" x2="0" y2="330"><stop offset="0" stop-color="${C.deep}" stop-opacity=".9"/><stop offset=".5" stop-color="${C.shade}" stop-opacity=".75"/><stop offset="1" stop-color="${C.shade}" stop-opacity="0"/></linearGradient>
<linearGradient id="smBase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e9f0e6"/></linearGradient>
<filter id="smPaper" x="-5%" y="-5%" width="110%" height="115%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.5" flood-color="#0b1d33" flood-opacity=".22"/></filter>
<filter id="smPaperS" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx=".3" dy=".7" stdDeviation=".6" flood-color="#0b1d33" flood-opacity=".3"/></filter>
<pattern id="smGrain" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="1.5" r=".3" fill="#0b1d33" opacity=".05"/><circle cx="3.5" cy="4" r=".25" fill="#0b1d33" opacity=".04"/><circle cx="4" cy="1" r=".22" fill="#fff" opacity=".5"/></pattern>
</defs>`);
  // sky, sun, two paper clouds
  s.push(`<rect x="${-M}" y="-300" width="${W + 2 * M}" height="${H + 300}" fill="${C.sky0}"/><rect x="${-M}" width="${W + 2 * M}" height="${H}" fill="url(#smSky)"/><rect width="${W}" height="300" fill="url(#smSun)"/><circle cx="352" cy="34" r="9" fill="#fffbe8" opacity=".95"/>`);
  s.push(`<g filter="url(#smPaperS)">${cloud(70, 52, 54, 3)}${cloud(300, 74, 36, 9, '#fff', .95)}${cloud(150, 30, 28, 5, '#fff', .9)}</g>`);
  // far ranges
  const far1 = [[-80, 210], [-50, 160], [-24, 176], [16, 150], [34, 162], [58, 118], [80, 140], [104, 104], [128, 132], [160, 96], [186, 124], [250, 110], [276, 84], [296, 108], [330, 78], [352, 104], [376, 88], [410, 126], [436, 100], [462, 134], [480, 120], [480, 320], [-80, 320]];
  s.push(`<path d="${P(far1)}Z" fill="${C.far}" filter="url(#smPaper)"/>`);
  for (const [px, py, w] of [[58, 118, 16], [104, 104, 18], [160, 96, 16], [276, 84, 18], [330, 78, 20], [376, 88, 14]]) s.push(`<path d="M${px},${py}L${px + w},${py + w * 1.5}L${px + 2},${py + w * 1.9}Z" fill="${C.farLit}"/>`);
  // the mountain's body
  s.push(`<path d="${P(RIDGE)}L480,${H}L-80,${H}Z" fill="url(#smBody)" filter="url(#smPaper)"/>`);
  // shade to the left of each spur, a bright edge to its right
  for (const { pts, w } of SPURS) {
    const n = pts.length, left = pts.map((p, i) => [p[0] - w * (0.25 + 0.75 * i / (n - 1)), p[1] + 6 + i * 3]).reverse();
    s.push(`<path d="${P(pts)}${P(left).replace('M', 'L')}Z" fill="url(#smShade)"/>`);
    s.push(`<path d="${P(pts)}" fill="none" stroke="#fff" stroke-width="1.1" stroke-linejoin="round" opacity=".9"/>`);
  }
  // the west faces under the skyline, in shade
  for (const [a, b, c] of [[[28, 236], [84, 176], [70, 250]], [[156, 172], [194, 118], [176, 190]], [[262, 132], [276, 140], [266, 178]]]) s.push(`<path d="${P([a, b, c])}Z" fill="${C.shade}" opacity=".45"/>`);
  // rock: cliffs under the summit either side of the chutes, the west peak's crown, the wall in the backcountry
  const rocks = [[196, 108, 12, 12, 1], [229, 112, 12, 11, 2], [176, 148, 16, 12, 3], [246, 142, 16, 11, 4], [224, 172, 12, 8, 5], [166, 196, 14, 9, 6], [262, 196, 13, 9, 7],
    [100, 164, 14, 10, 8], [128, 170, 10, 8, 9], [84, 204, 13, 9, 10], [306, 142, 12, 8, 11], [336, 146, 12, 9, 12], [352, 186, 14, 9, 13], [284, 172, 10, 7, 14], [150, 212, 10, 7, 15]];
  for (const [x, y, w, h, sd] of rocks) if (!nearTrail([x, y], 7)) s.push(rock(x, y, w, h, sd));
  // the benches: the mid mountain, the lower apron, the valley floor, each a sheet of paper
  s.push(`<path d="M-80,340 L-10,330 L40,318 L96,330 L150,340 L206,334 L262,340 L318,326 L372,318 L410,326 L480,318 L480,${H} L-80,${H}Z" fill="#fff" filter="url(#smPaper)"/>`);
  s.push(`<path d="M-80,462 L-10,470 L60,452 L130,462 L210,470 L290,466 L350,474 L410,462 L480,470 L480,${H} L-80,${H}Z" fill="#fbfdff" filter="url(#smPaper)"/>`);
  s.push(`<path d="M-80,544 L-10,548 L80,540 L170,546 L250,544 L330,540 L410,548 L480,542 L480,${H} L-80,${H}Z" fill="url(#smBase)" filter="url(#smPaper)"/><rect x="${-M}" y="${H - 1}" width="${W + 2 * M}" height="300" fill="#e9f0e6"/>
<path d="${smooth([[-80, 604], [-20, 600], [50, 607], [120, 602], [176, 608], [236, 603], [300, 608], [360, 602], [420, 607], [480, 602]])}" fill="none" stroke="${C.ice}" stroke-width="5" stroke-linecap="round"/><path d="${smooth([[-80, 604], [-20, 600], [50, 607], [120, 602], [176, 608], [236, 603], [300, 608], [360, 602], [420, 607], [480, 602]])}" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="7 9" opacity=".8"/>`);
  // the Spring meadow: grass showing through the snow, and the pond
  const pond = sp(5, 2, 3), lake = sp(1, 2);
  s.push(`<path d="M34,478 Q60,456 100,462 Q140,470 146,498 Q150,528 116,540 Q70,550 42,530 Q20,506 34,478Z" fill="#f4f7ea"/>`);
  for (let i = 0; i < 14; i++) {
    const x = 44 + r() * 92, y = 470 + r() * 62;
    if (nearTrail([x, y], 5) || ((x - 88) / 56) ** 2 + ((y - 502) / 38) ** 2 > 1) continue;
    const a = 4 + r() * 7, b = 1.4 + r() * 2;
    s.push(`<path d="M${f1(x - a)},${f1(y)} q${f1(a * .5)},${f1(-b * 1.6)} ${f1(a)},${f1(-b * .4)} q${f1(a * .7)},${f1(b * .2)} ${f1(a)},${f1(b * .5)} q${f1(-a * .8)},${f1(b * 1.4)} ${f1(-a * 2)},${f1(-.1)}Z" fill="${C.meadow}"/>`);
  }
  const POND = [pond[0] + 20, pond[1] + 12], LAKE = [lake[0] - 46, lake[1] + 20];
  s.push(`<ellipse cx="${f1(POND[0])}" cy="${f1(POND[1])}" rx="11" ry="4.2" fill="${C.water}" stroke="#6fa9c9" stroke-width=".5"/><path d="M${f1(POND[0] - 6)},${f1(POND[1] - .5)} h5 M${f1(POND[0] + 1)},${f1(POND[1] + 1.4)} h6" stroke="#fff" stroke-width=".6" opacity=".8"/>`);
  s.push(`<path d="M${f1(LAKE[0] - 15)},${f1(LAKE[1])} q4,-6 15,-5.5 q12,.5 14,5 q-2,6 -14,6.5 q-12,0 -15,-6Z" fill="${C.ice}" stroke="${C.iceEdge}" stroke-width=".6"/><path d="M${f1(LAKE[0] - 9)},${f1(LAKE[1] - 1)} l7,-1.4 M${f1(LAKE[0] - 2)},${f1(LAKE[1] + 2.4)} l9,-1.6 M${f1(LAKE[0] + 3)},${f1(LAKE[1] - 2)} l5,-.8" stroke="#fff" stroke-width=".7" opacity=".95"/>`);
  // the creek in the backcountry
  const creek = sp(4, 1, 5);
  s.push(`<path d="${smooth([[creek[0] - 26, creek[1] - 30], [creek[0] - 12, creek[1] - 12], [creek[0] + 4, creek[1] + 5], [creek[0] + 10, creek[1] + 26], [creek[0] + 30, creek[1] + 44], [creek[0] + 36, creek[1] + 70]])}" fill="none" stroke="${C.water}" stroke-width="1.5" stroke-linecap="round"/>`);
  // forest: rows of pines below the treeline, with the runs, lifts, meadow and village cut out of it
  const gl = noise(5), keep = [[POND[0], POND[1], 14], [LAKE[0], LAKE[1], 18], [HUT[0], HUT[1] - 6, 40], [298, 584, 20], [104, 586, 14]];
  const inMeadow = p => ((p[0] - 88) / 60) ** 2 + ((p[1] - 502) / 42) ** 2 < 1;
  const signPts = TRAILS.flatMap((_, rr) => { const n = [6, 6, 6, 6, 5, 3][rr]; return Array.from({ length: n }, (_, k) => sp(rr, k, n)); });
  let y = 268;
  while (y < 598) {
    const t = Math.max(0, Math.min(1, (y - 280) / 290)), sz = 1.6 + t * 1.5, dx = sz * 3.3, dy = sz * 2.9;   // (Jack: too busy; fewer trees, in stands)
    let dark = '', lit = '', dark2 = '', lit2 = '', cap = '';
    for (let x = -M + (Math.round(y / dy) % 2) * dx / 2; x < W + M; x += dx) {
      const px = x + (r() - .5) * dx * .5, py = y + (r() - .5) * dy * .4, p = [px, py];
      const tl = treeline(px);
      if (py < tl - 30) continue;
      if (py < tl + 30 && r() > 0.12 + 0.88 * Math.max(0, (py - tl + 30) / 60) ** 1.6) continue;   // thinning out towards the treeline
      if (py < ridgeY(px) + 22) continue;
      const g = gl(px / 58, py / 40) * 0.8 + gl(px / 22 + 7, py / 17 + 3) * 0.2;
      if (g > 0.5 && py > tl + 8) continue;                                // wide clearings between the stands
      if (py > 548 && r() > 0.12) continue;                                 // the valley floor is open
      if (nearTrail(p, 5.2 + t * 2.2) || nearLift(p, 2.4) || inMeadow(p) || keep.some(k => Math.hypot(px - k[0], (py - k[1]) * 1.6) < k[2])) continue;
      if (signPts.some(q => Math.hypot(q[0] - px, q[1] - py) < 6.5)) continue;
      const ss = sz * (0.8 + r() * 0.45);
      if (gl(px / 30 + 3, py / 24) > 0.7) { dark2 += pineD(px, py, ss); lit2 += pineLit(px, py, ss); } else { dark += pineD(px, py, ss); lit += pineLit(px, py, ss); }
      if (r() < 0.25) cap += pineCap(px, py, ss);
    }
    if (dark || dark2) s.push(`<path d="${dark}" fill="${C.fDark}"/><path d="${lit}" fill="${C.fMid}"/><path d="${dark2}" fill="${C.fMid}"/><path d="${lit2}" fill="${C.fLit}"/><path d="${cap}" fill="#fff" opacity=".7"/>`);
    y += dy;
  }
  // the runs: a groomed white ribbon, its edge in soft shade, the run's colour down the middle
  const ribbon = (d, w) => `<path d="${d}" fill="none" stroke="#b7c9de" stroke-width="${w + 1.1}" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const openAny = (...rs) => rs.some(q => open[q] !== false);
  if (openAny(2, 3)) s.push(ribbon(smooth([FORK, [186, 268], [150, 276], [140, 274]]), 4));
  if (openAny(1, 3)) s.push(ribbon(smooth([FORK, [246, 264], [282, 262], [298, 262]]), 4));
  if (openAny(0, 2)) s.push(ribbon(smooth([MID_W, [190, 372], [222, 372]]), 4.4));
  TRAILS.forEach((t, i) => { if (open[i] !== false) s.push(ribbon(smooth(t), i === 0 ? 8.5 : i === 4 ? 3.4 : i === 5 ? 6.5 : 5.4)); });
  TRAILS.forEach((t, i) => {
    if (open[i] === false) return;
    const d = smooth(t), col = RUN_LOOK[i].color;
    s.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" ${i === 4 ? 'stroke-dasharray="2.2 2.4"' : ''}/>`);
    if (i === 3) s.push(`<path d="${d}" fill="none" stroke="#fff" stroke-width=".45" stroke-dasharray="3 2.4"/>`);
  });
  // lifts: a cable, towers, a station at each end
  s.push('<g class="sm-lift">');
  for (const L of LIFTS) {
    const [a, b] = [L.a, L.b], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    s.push(`<path d="M${a[0]},${a[1]}L${b[0]},${b[1]}" stroke="${C.navy}" stroke-width="${L.tram ? .7 : .55}" opacity=".7"/>`);
    let tw = '';
    for (let q = 14; q < len - 8; q += L.tram ? 60 : 22) { const x = a[0] + ux * q, y2 = a[1] + uy * q; tw += `M${f1(x)},${f1(y2)}l0,3.2M${f1(x - 1.3)},${f1(y2)}l2.6,0`; }
    s.push(`<path d="${tw}" stroke="${C.navy}" stroke-width=".6" opacity=".75"/>`);
    if (L.tram) { const x = a[0] + ux * len * .55, y2 = a[1] + uy * len * .55; s.push(`<rect x="${f1(x - 2)}" y="${f1(y2 + .4)}" width="4" height="3" rx=".6" fill="${C.red}"/>`); }
    else for (let q = 8; q < len - 4; q += 11) { const x = a[0] + ux * q, y2 = a[1] + uy * q; s.push(`<path d="M${f1(x)},${f1(y2)}l0,1.5m-.9,0l1.8,0" stroke="${C.navy}" stroke-width=".5" opacity=".8"/>`); }
    for (const p of [a, b]) s.push(`<g filter="url(#smPaperS)"><rect x="${f1(p[0] - 3)}" y="${f1(p[1] - 1.6)}" width="6" height="3.2" fill="${C.woodDark}"/><path d="M${f1(p[0] - 3.8)},${f1(p[1] - 1.6)}l3.8,-2.2l3.8,2.2Z" fill="${C.roof}" stroke="${C.woodDark}" stroke-width=".4"/></g>`);
  }
  s.push('</g>');
  // ---- each course's own place ----
  s.push('<g class="sm-marks">');
  const twin = sp(1, 3), logs = sp(1, 4), bowl = sp(1, 1), penn = sp(1, 0), mog = sp(2, 3), gully = sp(2, 0), corn = sp(2, 5), air = sp(3, 2), narrow = sp(3, 1), birch = sp(0, 1), gates = sp(0, 4), wall = sp(4, 3, 5), squall = sp(4, 4, 5), forks = sp(2, 4);
  if (open[1] !== false) {
    s.push(bigPine(twin[0] - 9, twin[1] + 6, 2.9) + bigPine(twin[0] - 14, twin[1] + 8, 3.3));
    s.push(`<g stroke="${C.woodDark}" stroke-width="1.5" stroke-linecap="round"><path d="M${f1(logs[0] + 6)},${f1(logs[1] + 7)}l7,-1.6"/><path d="M${f1(logs[0] + 8)},${f1(logs[1] + 10.5)}l6,-1.2"/></g>`);
    s.push(`<path d="M${f1(bowl[0] - 26)},${f1(bowl[1] - 10)} Q${f1(bowl[0] - 8)},${f1(bowl[1] + 16)} ${f1(bowl[0] + 22)},${f1(bowl[1] - 6)} Q${f1(bowl[0] - 6)},${f1(bowl[1] + 6)} ${f1(bowl[0] - 26)},${f1(bowl[1] - 10)}Z" fill="${C.shade}" opacity=".6"/>`);
    let pn = `<path d="M${f1(penn[0] - 12)},${f1(penn[1] + 8)} q12,4 24,0" stroke="${C.navy}" stroke-width=".4" fill="none"/>`;
    for (let i = 0; i < 6; i++) { const x = penn[0] - 10 + i * 4, yy = penn[1] + 8.6 + Math.sin((i + .5) / 6 * Math.PI) * 1.6; pn += `<path d="M${f1(x)},${f1(yy)}l2,0l-1,2.6Z" fill="${i % 2 ? C.navy : C.red}"/>`; }
    s.push(pn);
  }
  if (open[2] !== false) {
    let m = '', ms = '';
    for (let i = 0; i < 14; i++) { const x = mog[0] - 17 + (i % 4) * 3.6 + ((i >> 2) % 2) * 1.8, yy = mog[1] + 4 + (i >> 2) * 3; m += `M${f1(x - 1.3)},${f1(yy)}a1.3,1.1 0 0 1 2.6,0Z`; ms += `M${f1(x - 1.3)},${f1(yy)}a1.3,.6 0 0 0 2.6,0Z`; }
    s.push(`<path d="${ms}" fill="${C.deep}" opacity=".8"/><path d="${m}" fill="#fff" stroke="${C.shade}" stroke-width=".25"/>`);
    s.push(`<path d="M${f1(gully[0] - 9)},${f1(gully[1] - 16)} L${f1(gully[0] - 3)},${f1(gully[1] + 4)} L${f1(gully[0] + 8)},${f1(gully[1] + 18)} L${f1(gully[0] - 1)},${f1(gully[1] + 8)} L${f1(gully[0] - 12)},${f1(gully[1] - 8)}Z" fill="${C.shade}" opacity=".7"/>`);
    s.push(`<g filter="url(#smPaperS)"><path d="M${f1(corn[0] - 16)},${f1(corn[1] - 9)} l12,-3 l10,1 l-3,3.4 l-9,.2 l-6,2.2Z" fill="#fff"/><path d="M${f1(corn[0] - 12)},${f1(corn[1] - 6.6)} l6,-1.8 l9,-.2 l-2,2.6 l-8,1.2Z" fill="${C.deep}" opacity=".7"/></g>`);
    s.push(bigPine(forks[0] + 1, forks[1] + 12, 2));
  }
  if (open[3] !== false) {
    s.push(`<g filter="url(#smPaperS)"><path d="M${f1(air[0] + 5)},${f1(air[1] + 9)} l9,-5 l1,5Z" fill="#fff"/><path d="M${f1(air[0] + 14)},${f1(air[1] + 4)} l1,5 l2.4,-.4Z" fill="${C.deep}"/></g>`);
    s.push(rock(narrow[0] - 11, narrow[1] + 2, 9, 9, 31) + rock(narrow[0] + 11, narrow[1] + 4, 9, 9, 32));
  }
  if (open[0] !== false) {
    let b = ''; for (let i = 0; i < 9; i++) { const x = birch[0] - 20 + r() * 40, yy = birch[1] + 7 + r() * 9; if (nearTrail([x, yy], 4.5)) continue; b += `<path d="M${f1(x)},${f1(yy)}l0,-6.5" stroke="#f4f1e6" stroke-width=".9"/><path d="M${f1(x - .5)},${f1(yy - 2)}l1,0m-1,-2l1,0" stroke="${C.navy}" stroke-width=".35"/><path d="M${f1(x)},${f1(yy - 5)}l-2,-2.4m2,2.4l1.8,-2.8m-1.8,1.4l-1.2,-3" stroke="#b9a98f" stroke-width=".35" fill="none"/>`; }
    s.push(b);
    let g = ''; for (let i = 0; i < 4; i++) { const q = along(TRAILS[0], SPANS[0][1] - (SPANS[0][1] - SPANS[0][0]) * 4 / 5 + 0.03 + i * 0.022); const side = i % 2 ? 2.4 : -2.4; g += `<path d="M${f1(q.x + side)},${f1(q.y + 1.5)}l0,-3.4l2,.9l-2,.9" stroke="${i % 2 ? C.navy : C.red}" stroke-width=".5" fill="${i % 2 ? C.navy : C.red}"/>`; }
    s.push(g);
  }
  if (open[4] !== false) {
    s.push(rock(wall[0] + 16, wall[1] - 2, 20, 14, 41));
    let fl = ''; for (let i = 0; i < 7; i++) fl += `<circle cx="${f1(squall[0] - 25 + i * 3 + (i % 2))}" cy="${f1(squall[1] - 9 + (i % 3) * 2.4)}" r=".7" fill="#fff" stroke="#9fb0c4" stroke-width=".2"/>`;
    s.push(`<g filter="url(#smPaperS)">${cloud(squall[0] - 16, squall[1] - 12, 24, 17, '#9fb0c4', 1)}</g>${fl}`);
  }
  s.push('</g>');
  // the summit: a cairn and the flag
  s.push(`<path d="M${PEAK[0]},${PEAK[1]}l0,-9" stroke="${C.navy}" stroke-width=".7"/><path d="M${PEAK[0]},${PEAK[1] - 9}l6,2l-6,2Z" fill="${C.red}"/>`);
  // the base village
  s.push('<g class="sm-village">');
  s.push(bigPine(162, 574, 3.4) + bigPine(170, 578, 2.6) + bigPine(240, 576, 3.2) + bigPine(248, 572, 2.4));
  s.push(house(178, 570, 12) + house(226, 571, 11) + house(292, 586, 10) + house(306, 590, 8) + house(104, 588, 9) + house(HUT[0], HUT[1] + 4, 26, { wide: true, chimney: true }));
  s.push(bigPine(282, 590, 2.6) + bigPine(316, 592, 2.2) + bigPine(94, 592, 2.4));
  s.push(`<path d="M${HUT[0] + 6.6},${HUT[1] - 17} q-3,-4 0,-7 q3,-3 0,-6" stroke="#fff" stroke-width="1.2" fill="none" opacity=".8" stroke-linecap="round"/>`);
  s.push('</g>');
  // runs not open yet: long strips of paper cloud lie across them, the mountain showing between
  TRAILS.forEach((t, i) => {
    if (open[i] !== false) return;
    const n = [6, 6, 6, 6, 5, 3][i], pts = Array.from({ length: n }, (_, k) => sp(i, k, n));
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const rr = rng(50 + i), cx = (x0 + x1) / 2, w0 = Math.max(64, x1 - x0 + 46), rows = Math.max(3, Math.round((y1 - y0 + 20) / 24));
    let c = '';
    for (let k = 0; k < rows; k++) {
      const yy = y0 - 6 + (y1 - y0 + 16) * (k + .5) / rows + (rr() - .5) * 5, w = w0 * (0.8 + rr() * 0.45), x = cx + (k % 2 ? 1 : -1) * (6 + rr() * 12);
      c += mist(x, yy, w, 4.5 + rr() * 2.5, 70 + i * 13 + k);
    }
    s.push(`<g class="sm-mist" opacity=".93" filter="url(#smPaperS)">${c}</g>`);
  });
  s.push(`<rect width="${W}" height="${H}" fill="url(#smGrain)"/>`);
  return s.join('\n');
}

// A run's plate mark: its shape in its colour (grey while it's under cloud).
function markSvg(look, size = 24, col) {
  const c = col || look.color;
  const inner = {
    circle: `<circle cx="12" cy="12" r="5.4" fill="${c}"/>`,
    square: `<rect x="7.2" y="7.2" width="9.6" height="9.6" fill="${c}"/>`,
    diamond: `<path d="M12,5.6 L18.4,12 L12,18.4 L5.6,12 Z" fill="${c}"/>`,
    double: `<path d="M8,7 L11.6,12 L8,17 L4.4,12 Z M16,7 L19.6,12 L16,17 L12.4,12 Z" fill="${c}"/>`,
    triangle: `<path d="M12,6 L18,17 L6,17 Z" fill="${c}"/>`,
    wave: `<path d="M5.5,14 q3.25,-5 6.5,0 t6.5,0 M5.5,9.6 q3.25,-5 6.5,0 t6.5,0" stroke="${c}" stroke-width="2.1" fill="none" stroke-linecap="round"/>`,
    flag: `<path d="M8.5,5 L8.5,19 M8.5,5.6 L17.5,8.8 L8.5,12" stroke="#c8322a" stroke-width="1.9" fill="#c8322a" stroke-linejoin="round"/>`,
    bowl: `<path d="M5,10 Q12,22 19,10" stroke="#2459a8" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M12,3.6 l1.4,3 3.2,.35 -2.4,2.1 .7,3.1 -2.9,-1.7 -2.9,1.7 .7,-3.1 -2.4,-2.1 3.2,-.35 Z" fill="#e6b94a"/>`,
  }[look.mark];
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${inner}</svg>`;
}

export const subOf = (s, marks, long) => (!s.open ? s.why : marks === 'full' ? [s.best, s.goals && s.goals[1] ? `${s.goals[0]} of ${s.goals[1]}${long ? ' goals' : ''}` : ''].filter(Boolean).join(' · ') : marks === 'medal' ? s.best || '' : '');
// (Today's course shows the mark of the run it plays like that day, when it's given: s.like)
const lookOf = s => (s.run === 'daily' ? (s.like != null && RUN_LOOK[s.like] ? RUN_LOOK[s.like] : { mark: 'flag' }) : s.run === 'open' ? { mark: 'bowl' } : RUN_LOOK[s.run]);
// A run's mark on its own (the top bar shows it by the course's name): run is 0-5, 'daily' or 'open'.
export const runMark = (run, size = 20) => markSvg(lookOf({ run }), size);
const labelOf = s => [s.name, s.runName, s.open ? '' : s.why, s.medal ? ['', 'bronze', 'silver', 'gold', 'Diamond'][s.medal] + ' medal' : '', s.best, s.goals && s.goals[1] ? `${s.goals[0]} of ${s.goals[1]} goals` : '',
  s.open && s.rx ? 'remix open' + (s.rx.medal ? ', remix ' + ['', 'bronze', 'silver', 'gold', 'Diamond'][s.rx.medal] : '') + (s.rx.best ? ' ' + s.rx.best : '') : ''].filter(Boolean).join(', ');
const RX_SVG = '<svg viewBox="0 0 12 12" width="9" height="9" aria-hidden="true"><path d="M2 4h7.2M7.4 2.2 9.2 4 7.4 5.8M10 8H2.8M4.6 6.2 2.8 8l1.8 1.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// the enamel plate: the run's mark on white, ringed in its medal's metal, goal pips under it
function plateOf(s) {
  const p = el('span', 'sm-plate' + (s.medal ? ' m' + s.medal : ''));
  p.innerHTML = markSvg(lookOf(s), 24, s.open ? null : '#9aa5b1');
  if (s.medal) p.style.setProperty('--sm-ring', MEDAL_COL[s.medal]);
  // REMIX: a small mirrored-arrows badge on the plate's shoulder once the course's remix is open,
  // ringed in the remix's own medal
  if (s.open && s.rx) {
    const b = el('span', 'sm-rx' + (s.rx.medal ? ' m' + s.rx.medal : ''));
    b.innerHTML = RX_SVG;
    if (s.rx.medal) b.style.setProperty('--sm-ring', MEDAL_COL[s.rx.medal]);
    p.append(b);
  }
  if (s.open && s.goals && s.goals[1]) {
    const pips = el('span', 'sm-pips');
    for (let j = 0; j < s.goals[1]; j++) pips.append(el('i', j < s.goals[0] ? 'on' : null));
    p.append(pips);
  }
  return p;
}
const signClass = (base, s) => base + (s.open ? '' : ' locked') + (s.here ? ' here' : '') + (s.medal === 4 ? ' diamond' : '');

// The map view: the art, a name chip for each run (shown on the whole mountain), then a sign per
// course (a button the size of its plate, centred on its spot) with its flag.
const LOCK_SVG = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3" y="7" width="10" height="7.5" rx="1.6" fill="currentColor"/><path d="M5.2 7V5.2a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>';
function mapView(signs, look, pick) {
  const page = el('div', 'sm-page far');
  page.style.aspectRatio = `${VW} / ${VH}`;
  const openRuns = RUN_LOOK.map((_, r) => signs.some(s => s.run === r && s.open) || !signs.some(s => s.run === r));
  const NS = 'http://www.w3.org/2000/svg';
  const art = document.createElementNS(NS, 'svg');
  art.setAttribute('viewBox', `0 0 ${VW} ${VH}`); art.setAttribute('class', 'sm-art'); art.setAttribute('aria-hidden', 'true'); art.setAttribute('preserveAspectRatio', 'none');
  art.innerHTML = artSvg(openRuns);
  page.append(art);
  const at = (n, x, y) => { n.style.left = (x / VW * 100).toFixed(3) + '%'; n.style.top = (y / VH * 100).toFixed(3) + '%'; n.dataset.x = x; n.dataset.y = y; };
  // the whole mountain: each run's name where the run is
  RUN_LOOK.forEach((lk, r) => {
    const first = signs.find(s => s.run === r);
    if (!first) return;
    const chip = el('span', 'sm-run' + (openRuns[r] ? '' : ' locked'));
    const m = el('i'); m.innerHTML = markSvg(lk, 16, openRuns[r] ? null : '#8e99a5');
    chip.append(m, el('b', null, first.runName.replace(/ run$/, '')));
    if (!openRuns[r]) { const k = el('i', 'sm-padlock'); k.innerHTML = LOCK_SVG; chip.append(k); }
    const mid = along(TRAILS[r], 0.5);                     // a tap on the name steps in to the middle of the run
    at(chip, RUN_AT[r][0][0], RUN_AT[r][0][1]); chip.dataset.r = r; chip.dataset.x = mid.x.toFixed(1); chip.dataset.y = mid.y.toFixed(1);
    page.append(chip);
  });
  for (const s of signs) {
    const p = posOf(s);
    const b = el('button', signClass('sm-sign', s));
    b.type = 'button';
    at(b, p.x, p.y);
    b.append(plateOf(s));
    if (s.open) b.append(el('span', 'sm-flag', s.name));
    b.setAttribute('aria-label', labelOf(s));
    b.addEventListener('click', e => { if (page.classList.contains('far') && e.detail) return; pick(s); });   // far off, a tap steps in instead
    page.append(b);
  }
  return page;
}
// Puts every flag beside its plate, clear of the others, for a page W px wide; a flag with no
// room at that size waits (hidden) until you come closer.
export function placeFlags(page, W) {
  const H = W * VH / VW, px = n => ({ x: n.dataset.x / VW * W, y: n.dataset.y / VH * H });
  const signs = [...page.querySelectorAll('.sm-sign')];
  const items = signs.map(b => { const f = b.querySelector('.sm-flag'), p = px(b); return { x: p.x, y: p.y, w: f ? f.offsetWidth : 0, h: f ? f.offsetHeight : 0 }; });
  const { at, hits } = place(items, W, H);
  signs.forEach((b, i) => {
    const f = b.querySelector('.sm-flag');
    if (!f) return;
    f.classList.toggle('sm-off', hits.includes(i) || !at[i]);         // no room yet at this size: it shows closer in
    if (at[i]) { f.style.left = (at[i].dx + 12).toFixed(1) + 'px'; f.style.top = (at[i].dy + 12).toFixed(1) + 'px'; }
  });
}

// Puts each run's name on the whole mountain (W px wide), clear of the plates and of each other.
export function fitRuns(page, W, top = 0) {
  const chips = [...page.querySelectorAll('.sm-run')], names = [];
  for (const c of chips) names[+c.dataset.r] = c.textContent;
  const plates = [...page.querySelectorAll('.sm-sign')].map(b => ({ x: +b.dataset.x, y: +b.dataset.y, r: b.classList.contains('here') ? 10 : 7 }));
  const at = placeRuns(names, W, plates, top);
  for (const c of chips) { const q = at[+c.dataset.r]; if (q) { c.style.left = (q.x / VW * 100).toFixed(3) + '%'; c.style.top = (q.y / VH * 100).toFixed(3) + '%'; } }
}

// The list view: the same signs and plates, run by run, top to bottom.
function listView(signs, look, pick, runNames) {
  const page = el('div', 'sm-list');
  const tag = s => {
    const t = el('span', 'sm-tag');
    t.append(el('b', null, s.name));
    const sub = !s.open ? '' : subOf(s, 'full', true);
    if (sub) t.append(el('small', null, sub));
    if (s.open && s.rx) t.append(el('small', 'sm-rxline', 'Remix' + (s.rx.best ? ': ' + s.rx.best + (s.rx.medal ? ' · ' + ['', 'Bronze', 'Silver', 'Gold', 'Diamond'][s.rx.medal] : '') : ' open')));
    return t;
  };
  const row = s => {
    const b = el('button', signClass('sm-row', s));
    b.type = 'button';
    b.append(plateOf(s), tag(s));
    b.setAttribute('aria-label', labelOf(s));
    b.addEventListener('click', () => pick(s));
    return b;
  };
  const sheet = (head, mark, line, rows, locked) => {
    const sec = el('section', 'sm-sheet' + (locked ? ' locked' : ''));
    const h = el('h3', 'sm-sheeth');
    if (mark) { const m = el('span', 'sm-plate sm-small'); m.innerHTML = markSvg(mark, 20); h.append(m); }
    h.append(el('span', null, head));
    if (line && !locked) h.append(el('small', null, line));
    sec.append(h);
    // what opens a shut run, once, under its name in quiet ink (not red: nothing is wrong)
    if (line && locked) { const p = el('p', 'sm-shut'); p.innerHTML = LOCK_SVG; p.append(el('span', null, line.replace(/ to open$/, '') + ' opens it')); sec.append(p); }
    sec.append(...rows);
    return sec;
  };
  const daily = signs.find(s => s.run === 'daily'), open = signs.find(s => s.run === 'open');
  const single = s => { const sec = el('section', 'sm-sheet'); sec.append(row(s)); return sec; };
  if (daily) page.append(single(daily));
  runNames.forEach((name, r) => {
    const list = signs.filter(s => s.run === r);
    if (!list.length) return;
    const done = list.filter(s => s.best).length;
    page.append(sheet(name, RUN_LOOK[r], !list[0].open ? list[0].why : done ? `${done} of ${list.length} finished` : `${list.length} courses`, list.map(row), !list[0].open));
  });
  if (open) page.append(single(open));
  return page;
}


// signs: [{ id, run (0-5, 'daily', 'open'), k, n, name, runName, open, why, medal, goals: [met, of], best, here }]
// opts: { look: { text: px (the signs' name size) },
//         view: 'map'|'list', runs: run names in order, onPick(sign), onView(view), onClose, title,
//         onBack (when the menu opened it: a ‹ Menu button, and the left-edge swipe goes there) }
export function trailMap(signs, opts = {}) {
  const look = { text: 13, ...(opts.look || {}) };
  const root = el('div', 'sm-map');
  root.style.setProperty('--sm-fs', look.text + 'px');
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', opts.title || 'Courses');
  const bar = el('div', 'sm-bar');
  const seg = el('div', 'sm-seg');
  const bMap = el('button', null, 'Map'), bList = el('button', null, 'List');
  bMap.type = bList.type = 'button';
  seg.append(bMap, bList);
  const close = el('button', 'sm-close', '✕'); close.type = 'button'; close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', () => opts.onClose && opts.onClose());
  if (opts.onBack) {
    const back = el('button', 'sm-back', '‹ Menu'); back.type = 'button';
    back.addEventListener('click', () => opts.onBack());
    bar.append(back);
  }
  const title = el('h2', 'sm-title', opts.title || 'Courses');
  if (opts.season) title.append(el('small', 'sm-season', opts.season));     // whose medals the map shows
  bar.append(title, seg, close);
  root._back = opts.onBack || opts.onClose || null;      // a swipe in from the left edge (js/main.js)
  const scroll = el('div', 'sm-scroll');
  // step back out to the whole mountain; and, far off, what a tap does
  const out = el('button', 'sm-out round'); out.type = 'button'; out.hidden = true;
  out.setAttribute('aria-label', 'Whole mountain');
  out.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M2.5,19.5 L9,7.5 L12.4,13 L15,9.5 L21.5,19.5 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7.2,10.8 L9,7.5 L10.9,10.6 L9.4,11.8 L8.6,10.7 Z" fill="currentColor"/></svg><span>Whole mountain</span>';
  const tip = el('p', 'sm-tip', 'Tap the mountain to look closer'); tip.hidden = true;
  root.append(bar, scroll, out, tip);
  const pick = s => opts.onPick && opts.onPick(s);

  let page = null, cur = 0, lv = 0, busy = 0;      // cur: the page's width now (px); lv: how far in, 0 to 1
  // the two ends: the whole mountain fitted to the screen, and close in
  // (on a wide screen the whole mountain is a card with room round it: the art stops ART_EDGE past the page)
  const widths = () => {
    const cw = scroll.clientWidth, ch = scroll.clientHeight;
    let far = Math.max(Math.min(cw, 240), Math.min(cw, ch * VW / VH, 900));   // (a phone on its side scrolls it)
    const card = (cw - far) / 2 > ART_EDGE / VW * far;
    if (card) far = Math.max(Math.min(cw, 240), Math.min(far, (ch - 28) * VW / VH));
    // close in: twice a phone's width; on an iPad, at least the screen's width and 1.6 times the whole mountain
    return [far, Math.max(ZOOM * Math.min(cw, 520), cw, far * 1.6), card];
  };
  const levelOf = w => { const [a, b] = widths(); return b > a ? Math.max(0, Math.min(1, (w - a) / (b - a))) : 1; };
  const widthAt = t => { const [a, b] = widths(); return a + (b - a) * t; };
  // the names: each run's on the whole mountain; each course's once you are a little way in,
  // wherever there is room for it (more of them as you come closer)
  let placedAt = 0;
  const label = w => {
    const far = levelOf(w) < NAMES_AT;
    page.classList.toggle('far', far);
    if (!far && Math.abs(w - placedAt) > 1) { placeFlags(page, w); placedAt = w; }
  };
  const fitRuns0 = () => {
    const [w1] = widths(), h1 = w1 * VH / VW;
    const tipEnd = 10 + 34 - Math.max(0, (scroll.clientHeight - h1) / 2);   // the names keep clear of the tip at the top
    fitRuns(page, w1, Math.max(0, tipEnd));
    placedAt = 0;
  };
  const sr = () => scroll.getBoundingClientRect();
  // Set the page w px wide with map point (fx, fy) at (vx, vy) on the screen (the middle, unless
  // given), as far as the edges allow. It moves there from where it is now (or from `from`, a
  // rect on the screen), unless animate is false.
  const setWidth = (w, fx, fy, { animate = true, vx = null, vy = null, dur = .35, from = null } = {}) => {
    if (!page) return;
    const [w1, w2, card] = widths(), s = sr();
    w = Math.max(w1, Math.min(w2, w));
    const r0 = from || page.getBoundingClientRect();
    if (vx == null) vx = s.width / 2;
    if (vy == null) vy = s.height / 2;
    cur = w; lv = levelOf(w);
    const whole = w <= w1 + 0.5, h = w * VH / VW;
    page.style.transition = 'none'; page.style.transform = 'none'; page.style.setProperty('--sm-ik', '1');
    page.style.width = w + 'px';
    page.classList.toggle('sm-card', whole && card);
    page.classList.remove('sm-clip');      // the art runs on past the page's edges; once the page fills the screen, that is cut off
    scroll.classList.toggle('sm-pan', !whole);
    out.hidden = lv < 0.02; tip.hidden = lv >= 0.02;
    const ml = Math.max(0, (s.width - w) / 2), mt = Math.max(0, (s.height - h) / 2);
    page.style.marginLeft = ml + 'px'; page.style.marginTop = mt + 'px';
    page.style.marginBottom = whole ? '0' : '64px';          // the foot of the map can come up clear of the button
    scroll.scrollLeft = Math.max(0, ml + fx / VW * w - vx);
    scroll.scrollTop = Math.max(0, mt + fy / VH * h - vy);
    label(w);
    const clip = () => page.classList.toggle('sm-clip', w >= s.width - 0.5);
    const mine = ++busy;
    const r1 = page.getBoundingClientRect();
    const still = Math.abs(r0.left - r1.left) < 0.5 && Math.abs(r0.top - r1.top) < 0.5 && Math.abs(r0.width - r1.width) < 0.5;
    if (!animate || still || reducedMotion()) { clip(); return; }
    page.style.transformOrigin = '0 0';
    page.style.transform = `translate(${(r0.left - r1.left).toFixed(1)}px, ${(r0.top - r1.top).toFixed(1)}px) scale(${(r0.width / r1.width).toFixed(4)})`;
    page.getBoundingClientRect();          // settle the start before the move
    page.style.transition = `transform ${dur}s cubic-bezier(.25, .1, .25, 1)`;
    page.style.transform = 'none';
    setTimeout(() => { if (busy === mine && page) { page.style.transition = 'none'; clip(); } }, dur * 1000 + 40);
  };
  const pointOf = e => { const r = page.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * VW, (e.clientY - r.top) / r.height * VH]; };
  // step in (k > 1) or out, keeping the point under (cx, cy) on the screen where it is
  const step = (k, cx, cy, dur = .3) => {
    if (!page) return;
    const s = sr(), [x, y] = pointOf({ clientX: cx, clientY: cy });
    setWidth(cur * k, x, y, { vx: cx - s.left, vy: cy - s.top, dur });
  };

  // A pinch, live: the page follows the fingers (scaled on the screen; the signs and names keep
  // their size), then settles at that size when they lift. A little give past either end.
  let g = null;
  const gBegin = (mx, my) => {
    if (!page || g) return;
    busy++;
    const rv = page.getBoundingClientRect();              // where it shows now (perhaps part way through a move)
    page.style.transition = 'none'; page.style.transform = 'none';
    const rl = page.getBoundingClientRect();              // where it is laid out
    page.style.transformOrigin = '0 0';
    page.classList.remove('sm-clip');
    scroll.classList.add('sm-hold');                       // no scrolling under the fingers
    tip.hidden = true;
    g = { rv, rl, m0: [mx, my], wv: rv.width };
    gMove(1, mx, my);
  };
  const gMove = (sc, mx, my) => {
    if (!g) return;
    const [w1, w2] = widths();
    let w = g.wv * sc;
    if (w < w1) w = w1 - (w1 - w) * 0.25; else if (w > w2) w = w2 + (w - w2) * 0.25;
    const k = w / g.wv, left = mx - (g.m0[0] - g.rv.left) * k, top = my - (g.m0[1] - g.rv.top) * k;
    g.w = w; g.m = [mx, my];
    page.style.transform = `translate(${(left - g.rl.left).toFixed(1)}px, ${(top - g.rl.top).toFixed(1)}px) scale(${(w / cur).toFixed(4)})`;
    page.style.setProperty('--sm-ik', (cur / w).toFixed(4));
    const far = levelOf(w) < NAMES_AT;
    page.classList.toggle('far', far);
    page.classList.toggle('sm-stale', !far && Math.abs(w - placedAt) / Math.max(1, placedAt) > 0.12);   // names placed for another size wait for the fingers to lift
  };
  const gEnd = () => {
    if (!g) return;
    const rv = page.getBoundingClientRect(), [mx, my] = g.m, s = sr();
    g = null;
    scroll.classList.remove('sm-hold'); page.classList.remove('sm-stale');
    const fx = (mx - rv.left) / rv.width * VW, fy = (my - rv.top) / rv.height * VH;
    setWidth(rv.width, fx, fy, { vx: mx - s.left, vy: my - s.top, from: rv, dur: .25 });
  };
  const show = (view, arrive) => {
    bMap.setAttribute('aria-pressed', String(view === 'map')); bList.setAttribute('aria-pressed', String(view === 'list'));
    page = null; g = null; out.hidden = true; tip.hidden = true; scroll.classList.remove('sm-pan', 'sm-hold');
    if (view === 'list') {
      const list = listView(signs, look, pick, opts.runs || []);
      scroll.replaceChildren(list);
      requestAnimationFrame(() => { const here = list.querySelector('.here'); scroll.scrollTop = here ? Math.max(0, here.offsetTop - scroll.clientHeight * 0.4) : 0; });
      return;
    }
    const pg = mapView(signs, look, pick);
    scroll.replaceChildren(pg);
    // a tap steps in a little where you tapped; a run's name steps in to that run; a sign, once
    // its name shows, opens its course (its own handler)
    pg.addEventListener('click', e => {
      if (!page) return;
      const chip = e.target.closest && e.target.closest('.sm-run'), sign = e.target.closest && e.target.closest('.sm-sign');
      if (sign && (!e.detail || !pg.classList.contains('far'))) return;   // a keyboard or screen reader press, or a named sign: picks the course
      if (chip) { setWidth(Math.max(cur * STEP, widthAt(0.75)), +chip.dataset.x, +chip.dataset.y, { dur: .4 }); return; }
      if (sign) { const s = sr(); setWidth(Math.max(cur * STEP, widthAt(NAMES_AT + 0.25)), +sign.dataset.x, +sign.dataset.y, { vx: e.clientX - s.left, vy: e.clientY - s.top }); return; }
      if (lv < 1) step(STEP, e.clientX, e.clientY);
    });
    requestAnimationFrame(() => {
      page = pg;
      fitRuns0();
      const here = signs.find(s => s.here), p = here ? posOf(here) : null;
      setWidth(0, VW / 2, VH / 2, { animate: false });
      if (!p) return;
      // the whole mountain for a moment, then glide in to where you are
      const [, w2] = widths();
      if (!arrive || reducedMotion()) setWidth(w2, p.x, p.y, { animate: false });
      else setTimeout(() => { if (page === pg && lv === 0 && !g && pg.isConnected) setWidth(w2, p.x, p.y, { dur: .55 }); }, 600);
    });
  };
  out.addEventListener('click', () => { const s = sr(), [x, y] = pointOf({ clientX: s.left + s.width / 2, clientY: s.top + s.height / 2 }); setWidth(0, x, y, { dur: .4 }); });

  // Fingers: two on the map pinch (a quick two-finger tap steps out). Touch events work the same
  // on every iPhone and iPad; Safari's gesture events are kept from zooming the whole page.
  let tp = null;
  const two = e => { const [a, b] = e.touches; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; };
  scroll.addEventListener('touchstart', e => {
    if (!page || e.touches.length !== 2) return;
    if (e.cancelable) e.preventDefault();
    const q = two(e);
    tp = { d0: Math.max(10, q.d), t: performance.now(), moved: false, x: q.x, y: q.y };
    gBegin(q.x, q.y);
  }, { passive: false });
  scroll.addEventListener('touchmove', e => {
    if (!tp || e.touches.length < 2) return;
    if (e.cancelable) e.preventDefault();
    const q = two(e), sc = q.d / tp.d0;
    if (Math.abs(sc - 1) > 0.04 || Math.hypot(q.x - tp.x, q.y - tp.y) > 8) tp.moved = true;
    gMove(sc, q.x, q.y);
  }, { passive: false });
  const lift = e => {
    if (!tp || e.touches.length >= 2) return;
    const tap = !tp.moved && performance.now() - tp.t < 300, { x, y } = tp;
    tp = null;
    gEnd();
    if (tap) step(1 / STEP, x, y);
  };
  scroll.addEventListener('touchend', lift);
  scroll.addEventListener('touchcancel', lift);
  // a trackpad pinch: Safari's gesture events (no touches), or ctrl + wheel elsewhere
  let gs = null;
  scroll.addEventListener('gesturestart', e => { e.preventDefault(); if (tp || !page) return; const s = sr(); gs = { x: e.clientX || s.left + s.width / 2, y: e.clientY || s.top + s.height / 2 }; gBegin(gs.x, gs.y); });
  scroll.addEventListener('gesturechange', e => { e.preventDefault(); if (gs) gMove(e.scale, gs.x, gs.y); });
  scroll.addEventListener('gestureend', e => { e.preventDefault(); if (gs) { gs = null; gEnd(); } });
  let wheel = null;
  scroll.addEventListener('wheel', e => {
    if (!e.ctrlKey || !page) return;
    e.preventDefault();
    if (!wheel) { wheel = { sc: 1, x: e.clientX, y: e.clientY }; gBegin(e.clientX, e.clientY); }
    wheel.sc *= Math.exp(-e.deltaY * 0.01);
    gMove(wheel.sc, wheel.x, wheel.y);
    clearTimeout(wheel.t); wheel.t = setTimeout(() => { wheel = null; gEnd(); }, 160);
  }, { passive: false });
  bMap.addEventListener('click', () => { show('map', false); opts.onView && opts.onView('map'); });
  bList.addEventListener('click', () => { show('list'); opts.onView && opts.onView('list'); });
  if (opts.only) seg.hidden = true;      // one view only (the game's FLOW.chrome 'full': the list)
  show(opts.only || (opts.view === 'list' ? 'list' : 'map'), true);
  // a turned phone or a resized window: fit the ends again, as far in as before
  if (typeof ResizeObserver === 'function') {
    let w = 0, h = 0;
    new ResizeObserver(() => {
      if (!page || (scroll.clientWidth === w && scroll.clientHeight === h)) return;
      const first = !w; w = scroll.clientWidth; h = scroll.clientHeight;
      if (first) return;
      const s = sr(), [x, y] = pointOf({ clientX: s.left + s.width / 2, clientY: s.top + s.height / 2 }), t = lv;
      fitRuns0();
      setWidth(widthAt(t), x, y, { animate: false });
    }).observe(scroll);
  }
  return root;
}
