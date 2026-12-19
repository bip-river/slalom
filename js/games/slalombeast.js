// Slalom's animals drawn in detail, from above (Jack, 2026-12-17: the Zen sketch's animals in Free
// ride, and the game's own animals redrawn in the same detail everywhere: fur, gaits and all).
//
// A four-legged body is a spine of points, head to rump, with a width at each; it bends through a
// turn because each point follows the one ahead (slalomcompany.js moves them so), or lies straight
// when the caller only knows where it is and how far it has walked (poseOf). Over the body: a light
// down the back, short strokes of fur swept back along it, shadowed on the far side; legs stepping
// in the gait of the kind; a tail with its own sway; a head that looks about, with ears, eyes, a
// nose, and antlers on a bull. A bird is wings, a tail fan and a body, its wings opening with each
// beat. The sun from the upper left, shadows down and to the right, as for everything on the hill.
//
// Sizes: each kind in its own units, drawn U px to the unit: the Free ride company in hill units
// (slalomcompany.js), the game's own animals in metres (slalomfauna.js). d: the size of the fine
// detail (fur strokes, eyes, whiskers) against the company's, so a moose's fur is as fine as a fox's.

const TAU = Math.PI * 2;
const lerp = (a, b, f) => a + (b - a) * f;

export const BEASTS = {
  // ---- the Free ride company (hill units; the skier is about 3 across) ----
  fox: { label: 'Arctic fox', seg: 0.6, widths: [0.7, 1.25, 1.55, 1.5, 1.45, 1.4, 1.1], body: '#fdfcf9', shade: '#bccbdc', dark: '#2a2f38', line: 1,
    head: [1.3, 1.15], ears: [0.4, 0.36, 'round'], earIn: 'rgba(205,196,200,.85)', leg: [1.05, 0.22], tufted: 1, ruff: 1, whiskers: 1, sway: 0.35,
    tail: { n: 7, seg: 0.55, w: [0.85, 1.2, 1.45, 1.6, 1.55, 1.3, 0.8], color: '#ffffff', tip: '#f1f5fa' }, gaits: { walk: 4, trot: 14, gallop: 44 } },
  hare: { label: 'Snowshoe hare', seg: 0.55, widths: [0.6, 0.95, 1.15, 1.3, 1.35], body: '#f8f7f3', shade: '#c2cbd6', dark: '#3b3330', line: 1,
    head: [0.95, 0.85], ears: [1.15, 0.36, 'long'], leg: [1.1, 0.24], hindBig: 1.6, whiskers: 1, furC: ['rgba(150,160,175,.35)', 'rgba(255,255,255,.75)'], fur: [5, 0.35],
    tail: { n: 2, seg: 0.25, w: [0.5, 0.35], color: '#ffffff', tip: '#ffffff' }, gaits: { walk: 3, bound: 10 } },
  caribou: { label: 'Caribou', seg: 0.95, widths: [0.7, 1.2, 1.6, 1.62, 1.4, 1.5, 1.15], body: '#857463', shade: '#5c4f42', dark: '#2a231d',
    head: [1.7, 0.8], ears: [0.45, 0.22, 'point'], leg: [1.9, 0.26], legLow: ['#eee8dc', 0.72, 0.9], hoofC: '#2a231d', nod: 0.08, lookK: 0.5,
    back: 'rgba(62,48,36,.4)', rim: 'rgba(226,216,198,.6)', furC: ['rgba(50,38,28,.35)', 'rgba(190,172,148,.4)'], fur: [7, 0.45],
    pale: '#eee8dc', faceC: 'rgba(64,50,38,.5)', muzzleC: 'rgba(232,224,210,.85)', antlers: 'caribou', always: 1,
    tail: { n: 2, seg: 0.3, w: [0.45, 0.3], color: '#efe8da', tip: '#efe8da' }, gaits: { walk: 6, trot: 18 } },

  // the game's red fox (Scored), in the company's units and shape (life-like: slalomcompany.js foxLife)
  redfoxH: { label: 'Red fox', seg: 0.6, widths: [0.62, 1.05, 1.3, 1.28, 1.22, 1.15, 0.9], body: '#d8702f', shade: '#9c431b', dark: '#1d1512',
    head: [1.3, 1.05], ears: [0.42, 0.3, 'point'], earC: '#1d1512', earIn: 'rgba(240,226,206,.5)', leg: [1.05, 0.2], legC: '#1d1512', hoofC: '#1d1512', whiskers: 1, cheeks: '#f7f2e8',
    back: 'rgba(255,196,140,.45)', furC: ['rgba(110,40,12,.35)', 'rgba(255,214,170,.5)'], fur: [6, 0.35], sway: 0.35,
    tail: { n: 7, seg: 0.55, w: [0.7, 1.0, 1.2, 1.3, 1.25, 1.05, 0.7], color: '#cc6226', tip: '#f4efe6', tipN: 1 }, gaits: { walk: 4, trot: 14, gallop: 44 } },
  // the one fox you come to know (slalomheart.js): a cross fox, a red fox with a dark cross over its
  // shoulders and down its back, dark legs and a darker brush, its tip white as any red fox's
  crossfoxH: { label: 'Cross fox', seg: 0.6, widths: [0.62, 1.05, 1.3, 1.28, 1.22, 1.15, 0.9], body: '#c8682c', shade: '#7e3a1a', dark: '#1d1512',
    head: [1.3, 1.05], ears: [0.42, 0.3, 'point'], earC: '#1d1512', earIn: 'rgba(240,226,206,.5)', leg: [1.05, 0.2], legC: '#1d1512', hoofC: '#1d1512', whiskers: 1, cheeks: '#efe6d6',
    back: 'rgba(255,190,130,.3)', cross: 'rgba(42,26,18,.78)', furC: ['rgba(80,30,10,.4)', 'rgba(255,210,160,.4)'], fur: [6, 0.35], sway: 0.35,
    tail: { n: 7, seg: 0.55, w: [0.7, 1.0, 1.2, 1.3, 1.25, 1.05, 0.7], color: '#8c4a24', tip: '#f4efe6', tipN: 1 }, gaits: { walk: 4, trot: 14, gallop: 44 } },
  // ---- the game's own (metres; slalomfauna.js scales them up as the skier is) ----
  // a moose: near black-brown, the hump over its shoulders, long pale-grey legs, a long heavy head
  // with its overhanging nose, broad palmed antlers on a bull
  moose: { label: 'Moose', d: 0.36, seg: 0.4, widths: [0.34, 0.6, 0.96, 0.86, 0.6, 0.8, 0.56], body: '#5a4130', shade: '#2c1f15', dark: '#160f0a',
    head: [0.82, 0.48], snout: 0.36, ears: [0.34, 0.12, 'point'], earAng: 1.25, earC: '#3c2b1f', leg: [0.75, 0.15], splay: 0.42, legC: '#4a3526', legLow: ['#a39682', 0.45, 1], hoofC: '#2a211b',
    nod: 0.04, back: 'rgba(150,118,86,.32)', hump: 'rgba(176,146,110,.4)', furC: ['rgba(20,12,6,.4)', 'rgba(170,138,100,.32)'], fur: [7, 0.4],
    faceC: 'rgba(30,20,12,.45)', muzzleC: 'rgba(110,84,60,.55)', antlers: 'moose', sway: 0.1, breath: 1,
    tail: { n: 2, seg: 0.1, w: [0.1, 0.07], color: '#4a3526', tip: '#4a3526' }, gaits: { walk: 1, trot: 3 } },
  // an elk: tan, its dark brown mane over the neck and shoulders, a pale rump patch, dark legs, a
  // bull's antlers sweeping back with their tines forward
  elk: { label: 'Elk', d: 0.36, seg: 0.38, widths: [0.3, 0.52, 0.76, 0.68, 0.52, 0.68, 0.52], body: '#b08a58', shade: '#6e4c2c', dark: '#2a1c10',
    head: [0.72, 0.4], snout: 0.2, ears: [0.3, 0.11, 'point'], earAng: 1.15, earC: '#6b4a2e', leg: [0.7, 0.12], splay: 0.42, legC: '#4a3322', hoofC: '#1e1712',
    nod: 0.04, back: 'rgba(240,214,170,.3)', furC: ['rgba(60,38,20,.35)', 'rgba(244,222,180,.35)'], fur: [7, 0.4],
    mane: '#5d3f27', patch: '#efe2c4', faceC: 'rgba(70,46,28,.55)', muzzleC: 'rgba(52,34,20,.5)', antlers: 'elk', sway: 0.1, breath: 1,
    tail: { n: 2, seg: 0.1, w: [0.12, 0.08], color: '#d9c6a0', tip: '#d9c6a0' }, gaits: { walk: 1, trot: 3 } },
  // a red fox: rusty orange, black socks and ear backs, white cheeks, its brush tipped white
  redfox: { label: 'Red fox', d: 0.21, seg: 0.125, widths: [0.12, 0.18, 0.22, 0.22, 0.21, 0.2, 0.15], body: '#d8702f', shade: '#9c431b', dark: '#1d1512',
    head: [0.27, 0.22], ears: [0.085, 0.06, 'point'], earC: '#1d1512', earIn: 'rgba(240,226,206,.5)', leg: [0.22, 0.045], splay: 0.4, legC: '#1d1512', whiskers: 1, cheeks: '#f7f2e8',
    back: 'rgba(255,196,140,.45)', furC: ['rgba(110,40,12,.35)', 'rgba(255,214,170,.5)'], fur: [6, 0.35], sway: 0.35,
    tail: { n: 6, seg: 0.1, w: [0.1, 0.14, 0.17, 0.18, 0.16, 0.11], color: '#cc6226', tip: '#f4efe6', tipN: 1 }, gaits: { walk: 1, trot: 2, gallop: 4 } },
};
// birds: len (beak to tail), wide (the body), span (wingtip to wingtip, spread)
export const BIRDS = {
  owl: { label: 'Snowy owl', len: 2.4, wide: 1.5, span: 7.5, body: '#fbfbf8', shade: '#c4ccd6', line: 1, dark: '#3a3530', bars: 'rgba(92,80,68,.55)', round: 1, eyes: '#f3c623' },
  // the game's ptarmigan (metres): white, a black tail fan, a cock's black eye stripe and red comb
  ptarmigan: { label: 'Ptarmigan', d: 0.3, len: 0.42, wide: 0.25, span: 0.95, body: '#fbfbf9', shade: '#c6cfda', line: 1, dark: '#1e1f24', tailC: '#202228', round: 1, stripe: 1, scallop: 'rgba(170,182,200,.5)' },
};

// ---------- the outline of a spine of points ----------
const sideOf = (pts, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1; return { fx: dx / d, fy: dy / d, nx: -dy / d, ny: dx / d }; };
function outline(g, pts, widths, X, Y) {
  const L = [], R = [];
  pts.forEach((p, i) => { const s = sideOf(pts, i), w = widths[i] / 2; L.push([X(p.x) + s.nx * w, Y(p.y) + s.ny * w]); R.push([X(p.x) - s.nx * w, Y(p.y) - s.ny * w]); });
  // round ends
  const f = sideOf(pts, 0), b = sideOf(pts, pts.length - 1), w0 = widths[0] / 2, w1 = widths[widths.length - 1] / 2;
  const P = [[X(pts[0].x) + f.fx * w0, Y(pts[0].y) + f.fy * w0], ...L, [X(pts[pts.length - 1].x) - b.fx * w1, Y(pts[pts.length - 1].y) - b.fy * w1], ...R.reverse()];
  g.beginPath(); g.moveTo((P[0][0] + P[P.length - 1][0]) / 2, (P[0][1] + P[P.length - 1][1]) / 2);
  for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; g.quadraticCurveTo(a[0], a[1], (a[0] + c[0]) / 2, (a[1] + c[1]) / 2); }
  g.closePath();
}
// fixed scatter for fur strokes, so they don't flicker from frame to frame
const FUR = Array.from({ length: 97 }, (_, i) => { const r = n => { const x = Math.sin((i + 1) * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }; return { j: r(1) * 2 - 1, l: r(2), b: r(3) * 2 - 1 }; });
// short strokes of fur swept back along the body: shadowed on the far side, catching the light on
// the near. ws: widths in px; D: px of fine detail.
export function fur(g, pts, ws, X, Y, D, dark, light, per = 6, len = 0.4, from = 1, to = null) {
  const n = pts.length, end = to ?? n - 1;
  g.lineCap = 'round';
  for (let i = from; i < end; i++) {
    const p = pts[i], s = sideOf(pts, i), half = ws[i] / 2;
    for (let m = 0; m < per; m++) {
      const r = FUR[(i * 13 + m * 7) % FUR.length], t = (m + 0.5) / per * 2 - 1, off = (t + r.j * 0.12) * half * 0.92;
      const x0 = X(p.x) + s.nx * off - s.fx * r.b * 0.2 * D, y0 = Y(p.y) + s.ny * off - s.fy * r.b * 0.2 * D;
      const L = (len + 0.25 * r.l) * D, out = Math.sign(off) * (0.2 + 0.25 * Math.abs(t));
      g.strokeStyle = off < 0 ? dark : light; g.lineWidth = Math.max(0.6, (0.05 + 0.03 * r.l) * D);
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 - s.fx * L * 0.6, y0 - s.fy * L * 0.6, x0 - s.fx * L + s.nx * out * L, y0 - s.fy * L + s.ny * out * L); g.stroke();
    }
  }
}
// soft tufts along an outline (an arctic fox's winter coat): little flames of fur pointing back and out
function tufts(g, pts, ws, X, Y, D, color, size = 0.5) {
  g.fillStyle = color;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], s = sideOf(pts, i), half = ws[i] / 2;
    for (const side of [-1, 1]) {
      const r = FUR[(i * 5 + (side + 1) * 3) % FUR.length], z = (size + 0.3 * r.l) * D;
      const bx = X(p.x) + s.nx * side * half * 0.92, by = Y(p.y) + s.ny * side * half * 0.92;
      const tx = bx + s.nx * side * z * 0.45 - s.fx * z * 0.8, ty = by + s.ny * side * z * 0.45 - s.fy * z * 0.8;
      g.beginPath(); g.moveTo(bx + s.fx * z * 0.45, by + s.fy * z * 0.45);
      g.quadraticCurveTo(bx + s.nx * side * z * 0.75 + s.fx * z * 0.1, by + s.ny * side * z * 0.75 + s.fy * z * 0.1, tx, ty);
      g.quadraticCurveTo(bx - s.nx * side * z * 0.1 - s.fx * z * 0.2, by - s.ny * side * z * 0.1 - s.fy * z * 0.2, bx - s.fx * z * 0.5, by - s.fy * z * 0.5);
      g.closePath(); g.fill();
    }
  }
}

// ---------- a body that only knows how far it has walked ----------
// Its spine laid straight from the head (at x = at) back along -x, heading +x, as slalomfauna.js
// draws the game's animals: ph, gait cycles walked; gait: walk, trot, gallop; stretch: a gallop's
// reach. o: { bull, look, time, i, breath }.
export function poseOf(kind, at, ph, gait = 'walk', o = {}) {
  const K = BEASTS[kind], n = K.widths.length, flex = gait === 'gallop' ? 0.12 : 0, st = 1 + flex * Math.sin(ph * TAU);
  const spine = [], tail = [];
  for (let i = 0; i < n; i++) spine.push({ x: at - K.seg * st * i, y: 0 });
  const last = spine[n - 1], sw = (K.sway || 0.15) * Math.sin(ph * TAU * 0.5 + 0.3);
  for (let i = 1; i <= K.tail.n; i++) tail.push({ x: last.x - K.tail.seg * i * Math.cos(sw * i / K.tail.n), y: K.tail.seg * i * Math.sin(sw * i / K.tail.n) });
  return { kind, K, spine, tail, phase: ((ph % 1) + 1) % 1, gait, look: o.look || 0, sitting: 0, z: 0, alpha: 1, bull: o.bull, time: o.time || 0, i: o.i || 0, breath: o.breath };
}

// ---------- drawing a four-legged body ----------
const LEGS = { walk: [0, 0.5, 0.25, 0.75], trot: [0, 0.5, 0.5, 0], gallop: [0.55, 0.65, 0.05, 0.15], bound: [0.55, 0.6, 0.05, 0.1], stand: [0, 0, 0, 0] };
// How the legs look from above (Jack, 2026-12-18: "the moose, elk and caribou legs look
// ridiculous"). legs 'out': each leg a stick out to the side from under the body (as through
// 0.29.0: from above that reads as an insect's). 'under': as a real animal is seen from above:
// the legs straight down under the body, hidden by it but for the feet reaching out ahead of the
// chest and behind the rump as it strides; what shows them walking is their shadows, thrown long
// across the snow from each hoof (as a low winter sun does). sun: the shadow's way ({ a, k } as
// slalompaper.SUN: a 0 straight down the hill, + toward the right; k how long), set by the
// drawing each frame from the hour (slalomart.js).
export const BEAST_LOOK_V1 = { legs: 'out', sun: null };
export const BEAST_LOOK = { legs: 'under', sun: null };
export const setBeastLook = o => Object.assign(BEAST_LOOK, o);
// a: { K, spine, tail, phase, gait, look, sitting, z, alpha, dive, bull, graze, paw } (slalomcompany.js
// or poseOf); X, Y: its units to px; U: px to its unit; light: { night, glow, noShadow }
export function drawQuad(g, a, X, Y, U, light = {}) {
  const K = a.K, z = a.z || 0, sc = 1 + z * 0.06 / (a.sc || 1), sp = a.spine, n = sp.length, D = U * (K.d || 1);
  const W = K.widths.map(w => w * U), under = BEAST_LOOK.legs === 'under';
  g.save(); g.globalAlpha *= a.alpha == null ? 1 : a.alpha;
  // where each foot is: under the body, swinging along the way it faces
  const ph = LEGS[a.gait] || LEGS.walk, stride = ({ stand: 0, walk: 0.35, trot: 0.55, gallop: 0.8, bound: 0.85 }[a.gait] || 0.35) * K.leg[0] * U;
  const hipI = n - 2, shI = 1;
  const legs = [[shI, -1, ph[2]], [shI, 1, ph[3]], [hipI, -1, ph[0]], [hipI, 1, ph[1]]].map(([i, side, off], j) => {
    const p = sp[i], s = sideOf(sp, i);
    let c = Math.sin((a.phase + off) * TAU), lift = Math.max(0, Math.cos((a.phase + off) * TAU));
    // pawing the snow (an elk or a caribou digging for grass or lichen): one forefoot scrapes back and forth
    if (a.paw && j === 1) { c = Math.sin((a.time || 0) * 7.5) * 0.9; lift = Math.max(0, Math.cos((a.time || 0) * 7.5)) * 0.6; }
    const hind = i === hipI, len = K.leg[0] * U * (hind && K.hindBig ? K.hindBig : 1) * (a.sitting ? 0.5 : 1);
    const rootK = under ? (hind ? 0.2 : 0.16) : 0.3;
    const rx = X(p.x) + s.nx * side * W[i] * rootK, ry = Y(p.y) + s.ny * side * W[i] * rootK;
    const reach = hind ? -0.25 * len : 0.3 * len;   // front feet land under the chin, hind ones under the hips
    const swing = reach + c * (a.paw && j === 1 ? 0.35 * len : stride * 1.35 * (hind && K.hindBig ? 1.3 : 1)) + (hind && a.sitting ? 0.5 * len : 0);
    const out = under ? (hind && K.hindBig ? 0.12 : 0.03) : hind && K.hindBig ? 0.22 : K.splay || 0.1;
    const fx = rx + s.fx * swing + s.nx * side * len * out, fy = ry + s.fy * swing + s.ny * side * len * out;
    return { rx, ry, fx, fy, lift, hind, len, s };
  });
  // the shadow, a little off to the side, further when off the snow
  if (under && !light.noShadow && !a.dive) shadowUnder(g, a, X, Y, U, D, W, legs, light, z);
  else {
    const so = (0.5 + z * 0.9) * (K.d ? D * 2.6 : U);
    g.save(); if (light.noShadow) g.globalAlpha = 0; g.translate(so * 0.9, so * 0.55); g.fillStyle = light.night ? 'rgba(10,20,40,.25)' : 'rgba(70,95,130,.2)';
    outline(g, sp, W, X, Y); g.fill();
    if (!a.dive) { outline(g, a.tail, K.tail.w.map(w => w * U), X, Y); g.fill(); }
    g.restore();
  }
  if (a.dive > 0.5) { drawDive(g, a, X, Y, U, light.T || 0); g.restore(); return; }
  const soft = on => { if (on && K.line && !light.glow) { g.shadowColor = 'rgba(80,100,135,.45)'; g.shadowBlur = Math.max(2, 0.45 * D); g.shadowOffsetX = 0.08 * D; g.shadowOffsetY = 0.12 * D; } else { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = g.shadowOffsetY = 0; } };
  const cx = X(sp[0].x), cy = Y(sp[0].y);
  g.translate(cx, cy); g.scale(sc, sc); g.translate(-cx, -cy);
  // legs: under the body (it covers them but for what reaches past it)
  const legC = K.legC || K.shade, hoof = K.hoofC || K.shade;
  for (const L of legs) {
    const { rx, ry, fx, fy, lift, hind, s } = L;
    g.strokeStyle = legC; g.lineWidth = K.leg[1] * U * (1 - 0.3 * lift) * (under ? 0.85 : 1); g.lineCap = 'round';
    g.beginPath(); g.moveTo(rx, ry); g.lineTo(fx, fy); g.stroke();
    if (K.legLow) { const [lc, f0, f1] = K.legLow; g.strokeStyle = lc; g.lineWidth = K.leg[1] * U * 0.8 * (under ? 0.85 : 1); g.beginPath(); g.moveTo(rx + (fx - rx) * f0, ry + (fy - ry) * f0); g.lineTo(rx + (fx - rx) * f1, ry + (fy - ry) * f1); g.stroke(); }
    const hk = (K.splay ? 0.8 : 1) * (under ? 0.85 : 1); g.fillStyle = hoof; g.beginPath(); g.ellipse(fx, fy, K.leg[1] * U * 0.55 * hk, K.leg[1] * U * (hind && K.hindBig ? 1.3 : 0.75) * hk, -Math.atan2(s.fx, s.fy), 0, TAU); g.fill();
  }
  // snow flicked up by a pawing forefoot
  if (a.paw && legs[1]) {
    const L = legs[1], T = a.time || 0;
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (let k = 0; k < 4; k++) { const e = (T * 1.9 + k / 4) % 1; g.beginPath(); g.arc(L.fx - L.s.fx * e * L.len * 0.9 + L.s.nx * (k - 1.5) * 0.12 * L.len, L.fy - L.s.fy * e * L.len * 0.9 + L.s.ny * (k - 1.5) * 0.12 * L.len, Math.max(0.6, (0.09 + 0.06 * (1 - e)) * L.len), 0, TAU); g.fill(); }
  }
  // the tail, behind the body
  if (K.tail.n > 2) {
    const tpts = [sp[n - 2], ...a.tail], tw = [K.tail.w[0] * 0.9, ...K.tail.w], TW = tw.map(w => w * U);
    soft(1); outline(g, tpts, TW, X, Y);
    const end = a.tail[a.tail.length - 1], tg = g.createLinearGradient(X(sp[n - 1].x), Y(sp[n - 1].y), X(end.x), Y(end.y));
    tg.addColorStop(0, K.tail.color); tg.addColorStop(0.75, K.tail.color); tg.addColorStop(1, K.tail.tip);
    g.fillStyle = tg; g.fill(); soft(0);
    if (K.tail.tipN) { const tp = a.tail.slice(-K.tail.tipN - 1); outline(g, tp, K.tail.w.slice(-tp.length).map(w => w * U * 0.95), X, Y); g.fillStyle = K.tail.tip; g.fill(); }
    if (K.tufted) tufts(g, tpts, TW, X, Y, D, K.tail.color, 0.26);
    // the fur catches the light along its middle and is shaded on its far side
    g.save(); outline(g, tpts, TW, X, Y); g.clip();
    fur(g, tpts, TW, X, Y, D, K.tufted ? 'rgba(150,168,196,.32)' : (K.furC || [])[0] || 'rgba(0,0,0,.25)', K.tufted ? 'rgba(255,255,255,.7)' : (K.furC || [])[1] || 'rgba(255,255,255,.4)', 5, 0.5);
    g.restore();
    if (K.tufted) {
      outline(g, a.tail.slice(1), K.tail.w.slice(1).map(w => w * U * 0.45), X, Y); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill();
      g.save(); outline(g, tpts, TW, X, Y); g.clip(); g.translate(0.35 * D, 0.3 * D); g.lineWidth = 0.6 * D; g.strokeStyle = 'rgba(150,170,200,.22)'; outline(g, tpts, TW, X, Y); g.stroke(); g.restore();
    }
  }
  // the body: lit along the spine, shaded on its far side
  outline(g, sp, W, X, Y);
  const s0 = sideOf(sp, 2), mid = sp[Math.floor(n / 2)], wM = W[Math.floor(n / 2)];
  const bg = g.createLinearGradient(X(mid.x) + s0.nx * wM, Y(mid.y) + s0.ny * wM, X(mid.x) - s0.nx * wM, Y(mid.y) - s0.ny * wM);
  bg.addColorStop(0, K.body); bg.addColorStop(0.55, K.body); bg.addColorStop(1, K.shade);
  soft(1); g.fillStyle = bg; g.fill(); soft(0);
  if (K.tufted) { tufts(g, sp, W, X, Y, D, K.body, 0.22); outline(g, sp, W, X, Y); g.fillStyle = bg; g.fill(); }
  // an elk's dark mane over its neck and shoulders, a moose's hump catching the light
  if (K.mane) { g.save(); outline(g, sp, W, X, Y); g.clip(); outline(g, sp.slice(0, 4), W.slice(0, 4).map(w => w * 1.1), X, Y); const e = sp[3], f = sp[0], mg = g.createLinearGradient(X(e.x), Y(e.y), X(f.x), Y(f.y)); mg.addColorStop(0, 'rgba(93,63,39,0)'); mg.addColorStop(0.45, K.mane); mg.addColorStop(1, K.mane); g.fillStyle = mg; g.fill(); g.restore(); }
  if (K.hump) { const h = sp[2], hs = sideOf(sp, 2), hg = g.createRadialGradient(X(h.x) + hs.nx * W[2] * 0.15, Y(h.y) + hs.ny * W[2] * 0.15, 0, X(h.x), Y(h.y), W[2] * 0.7); hg.addColorStop(0, K.hump); hg.addColorStop(1, 'rgba(176,146,110,0)'); g.fillStyle = hg; g.beginPath(); g.arc(X(h.x), Y(h.y), W[2] * 0.7, 0, TAU); g.fill(); }
  // a soft light down the back (a caribou's back is darker instead)
  outline(g, sp.slice(1, n - 1), W.slice(1, n - 1).map(w => w * 0.38), X, Y); g.fillStyle = K.back || 'rgba(255,255,255,.75)'; g.fill();
  // a cross fox's dark stripe down the back and the bar across its shoulders (slalomheart.js: the one
  // fox you come to know, told from any other by it even from above)
  if (K.cross) {
    g.save(); outline(g, sp, W, X, Y); g.clip();
    outline(g, sp.slice(0, n - 1), W.slice(0, n - 1).map(w => w * 0.34), X, Y); g.fillStyle = K.cross; g.fill();
    const c = sp[1], cs = sideOf(sp, 1), wc = W[1] * 1.2, bw = W[1] * 0.5;
    g.beginPath(); g.moveTo(X(c.x) + cs.nx * wc + cs.fx * bw * 0.5, Y(c.y) + cs.ny * wc + cs.fy * bw * 0.5); g.lineTo(X(c.x) - cs.nx * wc + cs.fx * bw * 0.5, Y(c.y) - cs.ny * wc + cs.fy * bw * 0.5);
    g.lineTo(X(c.x) - cs.nx * wc - cs.fx * bw * 0.5, Y(c.y) - cs.ny * wc - cs.fy * bw * 0.5); g.lineTo(X(c.x) + cs.nx * wc - cs.fx * bw * 0.5, Y(c.y) + cs.ny * wc - cs.fy * bw * 0.5); g.closePath(); g.fill();
    g.restore();
  }
  // fur, and a caribou's pale rim along its flanks
  g.save(); outline(g, sp, W, X, Y); g.clip();
  if (K.rim) { g.strokeStyle = K.rim; g.lineWidth = 0.3 * D; outline(g, sp, W, X, Y); g.stroke(); }
  const FC = K.furC || ['rgba(150,168,196,.32)', 'rgba(255,255,255,.75)'], FP = K.fur || [6, 0.35];
  fur(g, sp, W, X, Y, D, FC[0], FC[1], FP[0], FP[1]);
  g.restore();
  // an elk's pale rump: a soft patch over the rump (from above it shows as a paler end, not a disc)
  if (K.patch) { const r = sp[n - 1], q = sp[n - 2], cxp = X(r.x) * 0.8 + X(q.x) * 0.2, cyp = Y(r.y) * 0.8 + Y(q.y) * 0.2, R = W[n - 1] * (under ? 0.4 : 0.55), pg = g.createRadialGradient(cxp, cyp, 0, cxp, cyp, R); pg.addColorStop(0, K.patch); pg.addColorStop(under ? 0.35 : 0.65, K.patch); pg.addColorStop(1, 'rgba(239,226,196,0)'); g.fillStyle = pg; g.beginPath(); g.arc(cxp, cyp, R, 0, TAU); g.fill(); }
  if (K.pale) { // a caribou's pale shaggy mane and its white rump
    g.fillStyle = K.pale; g.beginPath(); g.ellipse(X(sp[0].x), Y(sp[0].y), W[0] * 0.62, W[0] * 0.62, 0, 0, TAU); g.fill();
    tufts(g, sp.slice(0, 3), W.slice(0, 3).map(w => w * 0.7), X, Y, D, K.pale, 0.38);
    fur(g, sp.slice(0, 3), W.slice(0, 3).map(w => w * 0.9), X, Y, D, 'rgba(170,156,134,.5)', 'rgba(255,252,244,.6)', 6, 0.45, 0, 2);
    g.beginPath(); g.ellipse(X(sp[n - 1].x), Y(sp[n - 1].y), W[n - 1] * 0.42, W[n - 1] * 0.42, 0, 0, TAU); g.fill();
  }
  if (K.tail.n <= 2) { const tp = a.tail[0]; g.fillStyle = K.tail.color; g.beginPath(); g.arc(X(tp.x), Y(tp.y), K.tail.w[0] * U * 0.6, 0, TAU); g.fill(); }
  drawHead(g, a, X, Y, U, D);
  g.restore();
}
// Its shadow from above with the legs 'under': thrown away from the sun (BEAST_LOOK.sun) as far as
// it stands tall, body, head and tail; and each leg's own shadow, from its hoof on the snow out to
// the body's shadow, so the stride shows on the snow as it walks.
function shadowUnder(g, a, X, Y, U, D, W, legs, light, z) {
  const K = a.K, sp = a.spine, sun = BEAST_LOOK.sun || { a: 0.55, k: 1 };
  const tall = K.leg[0] * U * 0.95 + W[Math.floor(sp.length / 2)] * 0.25 + z * U * 0.9;
  const k = Math.min(2.2, Math.max(0.6, sun.k)) * 1.05, ox = Math.sin(sun.a) * tall * k, oy = Math.cos(sun.a) * tall * k;
  g.save();
  g.fillStyle = light.night ? 'rgba(10,20,40,.25)' : 'rgba(70,95,130,.2)'; g.strokeStyle = g.fillStyle; g.lineCap = 'round';
  // the legs' shadows first (under the body's, so one shade where they meet: drawn into one path)
  g.beginPath();
  for (const L of legs) { g.moveTo(L.fx, L.fy); g.lineTo(L.rx + ox * 0.92, L.ry + oy * 0.92); }
  g.lineWidth = K.leg[1] * U * 0.8; g.stroke();
  g.translate(ox, oy);
  outline(g, sp, W, X, Y); g.fill();
  outline(g, a.tail, K.tail.w.map(w => w * U), X, Y); g.fill();
  const hs = sideOf(sp, 0), [hl, hw] = K.head;
  g.beginPath(); g.ellipse(X(sp[0].x) + hs.fx * hl * U * 0.45, Y(sp[0].y) + hs.fy * hl * U * 0.45, hw * U * 0.42, hl * U * 0.5, -Math.atan2(hs.fx, hs.fy), 0, TAU); g.fill();
  g.restore();
}
// the head: turned a little to look about; ears, eyes, a dark nose; whiskers, a ruff, antlers
function drawHead(g, a, X, Y, U, D) {
  const K = a.K, sp = a.spine, hs = sideOf(sp, 0), hd = Math.atan2(hs.fx, hs.fy) + (a.look || 0) * (K.lookK || 1);
  const [hl, hw] = K.head, L = hl * U, H = hw * U;
  g.save(); g.translate(X(sp[0].x), Y(sp[0].y)); g.rotate(-hd);
  // head down to the snow (grazing, or nosing for a scent): reaching on ahead, and seen end on, shorter
  if (a.graze > 0) { g.translate(0, a.graze * L * 0.32); g.scale(1 - 0.06 * a.graze, 1 - 0.2 * a.graze); }
  // (in this frame +y is the way the head points; a deer's head nods with each step)
  if (K.nod && a.gait !== 'stand') g.translate(0, Math.sin(a.phase * TAU * 2) * K.nod * U);
  // antlers swept back over the neck go under the head (moose palms and elk beams); a caribou's over
  if (a.bull && (K.antlers === 'moose' || K.antlers === 'elk')) { g.save(); g.rotate(Math.PI / 2); antlersAbove(g, U, K.antlers === 'elk'); g.restore(); }
  const ew = K.ears[1] * U, el = K.ears[0] * U, shape = K.ears[2];
  const flick = a.time ? Math.max(0, Math.sin(a.time * 1.3 + (a.i || 0) * 2)) ** 10 * 0.5 : 0;
  for (const side of [-1, 1]) {
    g.save(); g.translate(side * H * 0.35, -L * 0.05);
    g.rotate(side * ((K.earAng ?? (shape === 'long' ? 0.25 : 0.55)) - flick * 0.6) + (a.sitting && shape === 'long' ? -side * 0.2 : 0));
    g.fillStyle = K.earC || K.shade; g.beginPath();
    if (shape === 'long') g.ellipse(0, -el * 0.55, ew * 0.55, el * 0.6, 0, 0, TAU);
    else { g.moveTo(-ew, 0); g.quadraticCurveTo(0, -el * (shape === 'round' ? 1.4 : 1.8), ew, 0); }
    g.fill();
    if (K.earIn) { g.fillStyle = K.earIn; g.beginPath(); g.moveTo(-ew * 0.5, -el * 0.05); g.quadraticCurveTo(0, -el * 0.95, ew * 0.5, -el * 0.05); g.fill(); }
    if (shape === 'long') { g.fillStyle = 'rgba(235,215,215,.9)'; g.beginPath(); g.ellipse(0, -el * 0.55, ew * 0.28, el * 0.45, 0, 0, TAU); g.fill(); g.fillStyle = K.dark; g.beginPath(); g.ellipse(0, -el * 1.08, ew * 0.38, el * 0.1, 0, 0, TAU); g.fill(); }
    g.restore();
  }
  // an arctic fox's cheek ruff
  if (K.ruff) for (const side of [-1, 1]) { g.fillStyle = K.body; g.beginPath(); g.moveTo(side * H * 0.3, L * 0.5); g.quadraticCurveTo(side * H * 0.85, L * 0.35, side * H * 0.78, -L * 0.2); g.quadraticCurveTo(side * H * 0.5, 0, side * H * 0.2, L * 0.1); g.fill(); }
  // the skull: a wedge to the nose; a moose's and an elk's long muzzle, a moose's wide at the nose
  const hgr = g.createLinearGradient(-H * 0.6, 0, H * 0.6, 0); hgr.addColorStop(0, lighten(K.body)); hgr.addColorStop(0.5, K.body); hgr.addColorStop(1, K.shade);
  g.fillStyle = K.snout ? hgr : K.body; g.beginPath();
  if (K.snout) {
    const sn = K.snout * H;
    g.moveTo(0, L * 1.02); g.quadraticCurveTo(sn * 1.05, L * 1.0, sn, L * 0.88); g.quadraticCurveTo(H * 0.26, L * 0.55, H * 0.36, L * 0.25);
    g.quadraticCurveTo(H * 0.52, L * 0.02, H * 0.4, -L * 0.18); g.quadraticCurveTo(0, -L * 0.3, -H * 0.4, -L * 0.18);
    g.quadraticCurveTo(-H * 0.52, L * 0.02, -H * 0.36, L * 0.25); g.quadraticCurveTo(-H * 0.26, L * 0.55, -sn, L * 0.88); g.quadraticCurveTo(-sn * 1.05, L * 1.0, 0, L * 1.02);
  } else {
    g.moveTo(0, L); g.bezierCurveTo(H * 0.45, L * 0.75, H * 0.62, L * 0.1, H * 0.42, -L * 0.15);
    g.quadraticCurveTo(0, -L * 0.32, -H * 0.42, -L * 0.15); g.bezierCurveTo(-H * 0.62, L * 0.1, -H * 0.45, L * 0.75, 0, L);
  }
  g.fill();
  // a red fox's white cheeks
  if (K.cheeks) { g.fillStyle = K.cheeks; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * H * 0.3, L * 0.55, H * 0.14, L * 0.2, s * 0.25, 0, TAU); g.fill(); } }
  // a darker face and a paler (or darker) muzzle
  if (K.faceC) { g.fillStyle = K.faceC; g.beginPath(); g.ellipse(0, L * 0.55, H * 0.3, L * 0.38, 0, 0, TAU); g.fill(); }
  if (K.muzzleC) { g.fillStyle = K.muzzleC; g.beginPath(); g.ellipse(0, L * 0.88, H * (K.snout ? K.snout * 0.85 : 0.22), L * 0.12, 0, 0, TAU); g.fill(); }
  // a soft light along the bridge of the nose
  if (K.snout) { g.fillStyle = 'rgba(255,240,215,.14)'; g.beginPath(); g.ellipse(-H * 0.12, L * 0.45, H * 0.07, L * 0.3, 0, 0, TAU); g.fill(); }
  g.fillStyle = K.dark;
  if (K.snout) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * K.snout * H * 0.45, L * 0.97, Math.max(0.04 * D, H * 0.06), Math.max(0.03 * D, L * 0.025), 0, 0, TAU); g.fill(); }
  else { g.beginPath(); g.arc(0, L * 0.97, Math.max(0.06 * D, H * 0.1), 0, TAU); g.fill(); }
  // eyes, a glint in each
  const ey = K.snout ? 0.18 : 0.45, ex = K.snout ? 0.44 : 0.3;
  g.fillStyle = K.snout ? '#100b08' : K.dark;
  for (const side of [-1, 1]) { g.beginPath(); g.arc(side * H * ex, L * ey, Math.max(0.05 * D, H * 0.07), 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.85)';
  for (const side of [-1, 1]) { g.beginPath(); g.arc(side * H * ex + 0.02 * D, L * ey + 0.03 * D, Math.max(0.02 * D, H * 0.025), 0, TAU); g.fill(); }
  if (K.whiskers) {
    g.strokeStyle = 'rgba(110,122,145,.45)'; g.lineWidth = Math.max(0.4, 0.025 * D);
    for (const side of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(side * H * 0.12, L * 0.88); g.quadraticCurveTo(side * H * 0.5, L * (0.95 + k * 0.06), side * H * (0.7 + k * 0.06), L * (0.82 + k * 0.1)); g.stroke(); }
  }
  if (K.antlers === 'caribou') {
    g.strokeStyle = '#d8ccb4'; g.lineCap = 'round';
    for (const side of [-1, 1]) {
      g.lineWidth = 0.17 * U;
      g.beginPath(); g.moveTo(side * H * 0.22, L * 0.05); g.bezierCurveTo(side * 1.5 * U, -0.2 * U, side * 2.1 * U, -1.6 * U, side * 1.3 * U, -2.6 * U); g.stroke();
      g.lineWidth = 0.1 * U; g.beginPath();
      g.moveTo(side * 0.55 * U, 0.05 * U); g.quadraticCurveTo(side * 0.5 * U, 0.6 * U, side * 0.25 * U, 0.95 * U);           // the brow tine, forward over the face
      g.moveTo(side * 1.55 * U, -0.75 * U); g.lineTo(side * 2.3 * U, -0.8 * U);
      g.moveTo(side * 1.85 * U, -1.5 * U); g.lineTo(side * 2.45 * U, -1.85 * U);
      g.moveTo(side * 1.6 * U, -2.2 * U); g.lineTo(side * 2.05 * U, -2.7 * U); g.stroke();
    }
  }
  // breath in the cold, ahead of the nose
  if (a.breath && a.time) { const b = (a.time * 0.55 + (a.i || 0) * 0.37) % 1; g.fillStyle = `rgba(244,247,252,${0.5 * (1 - b) * Math.min(1, b * 6)})`; g.beginPath(); g.arc(0, L * 1.1 + b * 0.5 * U, (0.08 + b * 0.22) * U, 0, TAU); g.fill(); }
  g.restore();
}
const lighten = c => { const v = parseInt(c.slice(1), 16), f = x => Math.min(255, Math.round(x + (255 - x) * 0.22)); return `rgb(${f(v >> 16)},${f((v >> 8) & 255)},${f(v & 255)})`; };
// a moose's palms or an elk's beams, from above, in metres, the head pointing +x (as they were
// drawn through 0.24.0)
export function antlersAbove(g, k, elk) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const sd of [-1, 1]) {
    if (elk) {
      // the beams sweep up and back over the neck, out a little to each side, tines forward
      g.strokeStyle = '#e4d6b8'; g.lineWidth = 0.06 * k;
      g.beginPath(); g.moveTo(0.05 * k, sd * 0.1 * k); g.quadraticCurveTo(-0.15 * k, sd * 0.5 * k, -0.85 * k, sd * 0.42 * k); g.stroke();
      g.strokeStyle = 'rgba(120,96,64,.5)'; g.lineWidth = 0.02 * k;
      g.beginPath(); g.moveTo(0.04 * k, sd * 0.13 * k); g.quadraticCurveTo(-0.15 * k, sd * 0.53 * k, -0.84 * k, sd * 0.45 * k); g.stroke();
      g.strokeStyle = '#e4d6b8'; g.lineWidth = 0.04 * k; g.beginPath();
      for (const t of [0.15, 0.38, 0.6, 0.82]) {
        const x = 0.05 + (-0.9) * t, y = sd * (0.1 + 0.5 * Math.sin(t * Math.PI * 0.9) * 0.85);
        g.moveTo(x * k, y * k); g.lineTo((x + 0.22) * k, (y + sd * 0.12) * k);
      }
      g.stroke();
    } else {
      // the palms: broad, out to each side and a little back, fingered round the rim
      const ag = g.createLinearGradient(0, 0, 0, sd * 0.8 * k); ag.addColorStop(0, '#c9b48c'); ag.addColorStop(1, '#efe2c3');
      g.fillStyle = ag; g.strokeStyle = 'rgba(120,96,64,.55)'; g.lineWidth = 0.02 * k;
      g.beginPath(); g.moveTo(0.08 * k, sd * 0.12 * k);
      g.quadraticCurveTo(0.05 * k, sd * 0.35 * k, 0.12 * k, sd * 0.5 * k);
      const pts = [[0.16, 0.62], [0.06, 0.66], [0.06, 0.8], [-0.06, 0.76], [-0.1, 0.88], [-0.22, 0.8], [-0.3, 0.88], [-0.38, 0.76], [-0.46, 0.8], [-0.48, 0.62]];
      for (const [x, y] of pts) g.lineTo(x * k, sd * y * k);
      g.quadraticCurveTo(-0.3 * k, sd * 0.36 * k, -0.02 * k, sd * 0.14 * k); g.closePath(); g.fill(); g.stroke();
      // the grain of the palm, and a lit edge
      g.strokeStyle = 'rgba(150,124,86,.35)'; g.lineWidth = 0.012 * k; g.beginPath();
      for (const t of [0.25, 0.5, 0.75]) { g.moveTo(0.04 * k, sd * 0.2 * k); g.quadraticCurveTo(lerp(0.1, -0.4, t) * k, sd * 0.45 * k, lerp(0.1, -0.44, t) * k, sd * 0.74 * k); }
      g.stroke();
      g.strokeStyle = 'rgba(255,250,235,.55)'; g.lineWidth = 0.02 * k; g.beginPath(); g.moveTo(0.02 * k, sd * 0.3 * k); g.lineTo(-0.3 * k, sd * 0.66 * k); g.stroke();
    }
  }
}
// head-down in the snow after a pounce: only the hind legs and the tail show, the tail waving
function drawDive(g, a, X, Y, U, T) {
  const K = a.K, sp = a.spine, n = sp.length, tip = sp[n - 1];
  g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(X(sp[1].x), Y(sp[1].y), 1.3 * U, 1.0 * U, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(170,190,215,.6)'; g.lineWidth = 0.12 * U; g.stroke();
  outline(g, sp.slice(Math.floor(n / 2)), K.widths.slice(Math.floor(n / 2)).map(w => w * U * 0.85), X, Y); g.fillStyle = K.body; g.fill();
  // the tail straight up, seen from above: short, waving side to side
  const w = Math.sin(T * 9) * 0.5 * U;
  g.fillStyle = K.tail.color; g.strokeStyle = K.shade; g.lineWidth = 0.08 * U;
  g.beginPath(); g.ellipse(X(tip.x) + w, Y(tip.y) - 0.6 * U, 0.75 * U, 1.1 * U, w / U * 0.6, 0, TAU); g.fill(); g.stroke();
}
// its prints in the snow behind it, one per footfall (a hare's in pairs)
export function drawPrints(g, a, X, Y, U, light = {}) {
  if (!a.prints || !a.prints.length) return;
  const K = a.K, r = Math.max(0.12, K.leg[1] * 0.75) * U;
  g.save();
  g.fillStyle = light.night ? 'rgba(170,210,255,.22)' : 'rgba(110,135,170,.3)';
  for (const p of a.prints) {
    if (p.pair) { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(X(p.x + Math.cos(p.h) * s * 0.25 * a.sc), Y(p.y - Math.sin(p.h) * s * 0.25 * a.sc), r, r * 1.3, -p.h, 0, TAU); g.fill(); } }
    else { g.beginPath(); g.ellipse(X(p.x), Y(p.y), r, r * 1.25, -p.h, 0, TAU); g.fill(); }
  }
  g.restore();
}

// ---------- birds ----------
// A bird at the origin, heading +y: b { K, flap (0..1 through a beat), flapping (0 gliding .. 1),
// ground (sitting or walking, wings folded), bank, bob, z }. U: px to its unit. The caller places
// it, turns it, and throws its shadow (birdShadow).
export function drawBird(g, b, U, light = {}) {
  const K = b.K, D = U * (K.d || 1);
  const beat = b.ground ? 0 : Math.sin(b.flap * TAU) * (b.flapping ?? 1), open = b.ground ? 0.12 : 0.62 + 0.38 * (1 - Math.abs(beat));
  const span = K.span * U * open * (1 + (b.bank || 0) * 0.1), len = K.len * U, wide = K.wide * U;
  const bg = g.createLinearGradient(-span / 2, -len * 0.3, span / 2, len * 0.3); bg.addColorStop(0, K.body); bg.addColorStop(0.5, K.body); bg.addColorStop(1, K.shade);
  if (K.line && !light.glow) { g.shadowColor = 'rgba(80,100,135,.4)'; g.shadowBlur = Math.max(2, 0.4 * D); g.shadowOffsetY = 0.1 * D; }
  g.fillStyle = bg;
  const parts = birdShape(K, span, len, wide, beat, b.ground);
  for (const p of parts) g.fill(p);
  g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
  // the long flight feathers along each wing, a snowy owl's dark bars, a ptarmigan's pale scallops
  g.save(); const clip = new Path2D(); for (const p of parts) clip.addPath(p); g.clip(clip);
  if (!b.ground) for (const s2 of [-1, 1]) {
    g.strokeStyle = K.fingers ? 'rgba(90,100,130,.5)' : 'rgba(140,158,184,.26)'; g.lineWidth = Math.max(0.5, 0.05 * D);
    for (let f = 1; f <= 8; f++) {
      const q = f / 9, x = s2 * (wide * 0.25 + q * (span / 2 - wide * 0.25)), y0 = lerp(len * 0.1, -len * 0.06, q), y1 = lerp(-len * 0.24, -len * 0.16, q) - Math.abs(beat) * len * 0.1 * q;
      g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x - s2 * span * 0.01, (y0 + y1) / 2, x - s2 * span * 0.025, y1); g.stroke();
    }
  }
  if (K.bars) {
    g.strokeStyle = K.bars; g.lineWidth = Math.max(0.6, 0.07 * D); g.lineCap = 'round';
    for (let r = 0; r < 7; r++) for (let c = -7; c <= 7; c++) {
      const F = FUR[(r * 17 + c * 5 + 40) % FUR.length]; if (F.l < 0.35) continue;
      const x = c / 7 * span * 0.45 + F.j * 0.15 * D, y = len * 0.18 - r * len * 0.09 + F.b * 0.05 * D, z = (0.12 + 0.08 * F.l) * D;
      if (Math.abs(x) < wide * 0.3 && y > len * 0.05) continue;
      g.beginPath(); g.moveTo(x - z, y + z * 0.3); g.quadraticCurveTo(x, y - z * 0.4, x + z, y + z * 0.3); g.stroke();
    }
  }
  if (K.scallop) {
    g.strokeStyle = K.scallop; g.lineWidth = Math.max(0.5, 0.05 * D);
    for (let r = 0; r < 3; r++) for (let c = -1; c <= 1; c++) { const x = c * wide * 0.16 + (r % 2) * wide * 0.08, y = len * 0.12 - r * len * 0.11; g.beginPath(); g.arc(x, y, wide * 0.06, 0.3, Math.PI - 0.3); g.stroke(); }
  }
  g.restore();
  if (K.sheen) { g.strokeStyle = K.sheen; g.lineWidth = 0.12 * D; g.beginPath(); g.moveTo(-span * 0.4, -len * 0.05); g.quadraticCurveTo(0, len * 0.25, span * 0.4, -len * 0.05); g.stroke(); }
  if (K.tailC) { g.fillStyle = K.tailC; g.beginPath(); g.ellipse(0, -len * 0.5, wide * 0.24, len * 0.08, 0, 0, TAU); g.fill(); }
  // the head (a walking bird bobs it; one sitting tight turns it now and then)
  const hb = b.ground && b.bob ? Math.sin(b.bob) * 0.12 * D : 0;
  g.save(); g.translate(0, len * 0.42 + hb); g.rotate(b.turn || 0); g.translate(0, -len * 0.42);
  g.fillStyle = K.body; g.beginPath(); g.arc(0, len * 0.42, wide * (K.eyes ? 0.42 : 0.36), 0, TAU); g.fill();
  if (K.eyes) {
    // a snowy owl's round face, gold eyes with black pupils, a beak half hidden in feathers
    g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(0, len * 0.47, wide * 0.32, wide * 0.27, 0, 0, TAU); g.fill();
    for (const s of [-1, 1]) { g.fillStyle = K.eyes; g.beginPath(); g.arc(s * wide * 0.14, len * 0.5, 0.12 * D, 0, TAU); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(s * wide * 0.14, len * 0.505, 0.06 * D, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(s * wide * 0.14 + 0.03 * D, len * 0.51, 0.022 * D, 0, TAU); g.fill(); }
    if (K.bars) { g.fillStyle = K.bars; for (const [x, y] of [[-0.18, 0.3], [0.2, 0.33], [0, 0.27], [-0.08, 0.22], [0.1, 0.2]]) { g.beginPath(); g.arc(x * wide, len * y, 0.06 * D, 0, TAU); g.fill(); } }
  }
  if (K.stripe) {
    // a cock ptarmigan's black eye stripe, and the little red comb above the eye (brighter when he shows it)
    g.strokeStyle = K.dark; g.lineWidth = 0.045 * D; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * wide * 0.04, len * 0.42 + wide * 0.3); g.lineTo(s * wide * 0.2, len * 0.45); g.stroke(); g.fillStyle = b.comb ? '#e0302a' : '#d6453a'; g.beginPath(); g.ellipse(s * wide * 0.17, len * 0.425, (b.comb ? 0.065 : 0.045) * D, (b.comb ? 0.035 : 0.025) * D, s * 0.5, 0, TAU); g.fill(); }
  }
  g.fillStyle = K.dark;
  if (K.fingers) { g.beginPath(); g.moveTo(-0.13 * D, len * 0.55); g.quadraticCurveTo(0, len * 0.42 + wide * 0.62, 0.13 * D, len * 0.55); g.closePath(); g.fill(); }
  else { g.beginPath(); g.arc(0, len * 0.42 + wide * 0.3, 0.08 * D, 0, TAU); g.fill(); }
  g.restore();
}
// its shadow on the snow (drawn at the shadow's place, turned as the bird is)
export function birdShadow(g, b, U, light = {}) {
  const K = b.K, beat = b.ground ? 0 : Math.sin(b.flap * TAU) * (b.flapping ?? 1), open = b.ground ? 0.12 : 0.62 + 0.38 * (1 - Math.abs(beat));
  g.fillStyle = light.night ? 'rgba(10,20,40,.2)' : `rgba(70,95,130,${Math.max(0.08, 0.22 - (b.z || 0) * 0.004)})`;
  for (const p of birdShape(K, K.span * U * open, K.len * U, K.wide * U, beat, b.ground)) g.fill(p);
}
// a bird from above as separate pieces (so each fills cleanly): wings, tail fan, body
function birdShape(K, span, len, wide, beat, ground) {
  const parts = [];
  if (!ground) for (const s of [-1, 1]) {
    const p = new Path2D(), tipX = s * span / 2, tipY = -len * 0.12 - Math.abs(beat) * len * 0.1;
    p.moveTo(s * wide * 0.25, len * 0.2);
    if (K.fingers) {
      p.quadraticCurveTo(s * span * 0.3, len * 0.3, tipX, tipY + len * 0.08);
      for (let f = 1; f < 5; f++) p.lineTo(tipX - s * f * span * 0.03, tipY - len * 0.03 * (f % 2 ? 1 : -0.5) - f * len * 0.05);
      p.quadraticCurveTo(s * span * 0.22, -len * 0.25, s * wide * 0.25, -len * 0.16);
    } else {
      p.bezierCurveTo(s * span * 0.22, len * 0.3, s * span * 0.45, len * 0.12, tipX, tipY);
      p.bezierCurveTo(s * span * 0.4, -len * 0.22, s * span * 0.18, -len * 0.24, s * wide * 0.25, -len * 0.16);
    }
    p.closePath(); parts.push(p);
  }
  const t = new Path2D();
  if (K.fingers) { t.moveTo(-wide * 0.2, -len * 0.38); t.lineTo(-wide * 0.36, -len * 0.62); t.lineTo(0, -len * 0.8); t.lineTo(wide * 0.36, -len * 0.62); t.lineTo(wide * 0.2, -len * 0.38); t.closePath(); }
  else { t.moveTo(-wide * 0.22, -len * 0.38); t.lineTo(-wide * 0.36, -len * 0.62); t.quadraticCurveTo(0, -len * 0.74, wide * 0.36, -len * 0.62); t.lineTo(wide * 0.22, -len * 0.38); t.closePath(); }
  parts.push(t);
  const b = new Path2D(); b.ellipse(0, 0, wide * (ground ? 0.5 : 0.42), len * 0.5, 0, 0, TAU); parts.push(b);
  return parts;
}
