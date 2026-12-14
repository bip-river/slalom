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

export const TERRAIN = { pond: 'paint', ice: 'paint', slush: 'paint', creek: 'paint' };          // 'paint', or 'today' (the earlier flat drawing)
export const setTerrain = o => Object.assign(TERRAIN, o);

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
const SPRITES = new WeakMap(), NAMED = new Map();
function sprite(owner, sig, wpx, hpx, dpr, paint) {
  const store = typeof owner === 'object' ? SPRITES : NAMED;
  let s = store.get(owner);
  if (s && s.sig === sig) return s.c;
  if (typeof OffscreenCanvas !== 'function' && typeof document === 'undefined') return null;     // (tests in Node: painted straight on)
  // a big one (the Frozen Lake) is kept at a lower resolution: it's soft, and memory is short on a phone
  const k = Math.min(dpr, Math.sqrt(3e6 / Math.max(1, wpx * hpx)));
  const W = Math.max(1, Math.ceil(wpx * k)), H = Math.max(1, Math.ceil(hpx * k));
  const c = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d');
  g.setTransform(k, 0, 0, k, 0, 0);
  paint(g);
  if (store === NAMED && NAMED.size > 24) NAMED.delete(NAMED.keys().next().value);
  store.set(owner, { sig, c });
  return c;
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
function shores(n, u, h, pad) {
  const top = x => pad + u * (1.5 * fbm(x / (11 * u), n) + 0.4 * fbm(x / (2.6 * u), n + 3));
  const bot = x => pad + h + u * (1.5 * fbm(x / (11 * u), n + 11) + 0.4 * fbm(x / (2.6 * u), n + 14));
  return { top, bot };
}

function paintPond(g, u, w, h, pad, n) {
  const { top, bot } = shores(n, u, h, pad);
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
function pondSprite(u, w, h, pond, dpr) {
  const n = (pond.y0 || 0) * 0.37 + (pond.ph || 0) * 3.1, pad = 5 * u;
  const paint = sg => paintPond(sg, u, w, h, pad, n);
  return { n, pad, paint, c: sprite(pond, `${w}|${u}|${dpr}|${Math.round(h)}`, w, h + 2 * pad, dpr, paint) };
}
export function drawPond(g, u, w, y0, y1, pond, t, dpr = 1) {
  const h = y1 - y0, { n, pad, paint, c } = pondSprite(u, w, h, pond, dpr);
  blit(g, c, 0, y0 - pad, w, h + 2 * pad, paint);
  // what moves: ripples drifting with the wind, cat's-paws, and glints that slide as you pass
  const { top, bot } = shores(n, u, h, pad);
  g.save();
  g.beginPath(); g.moveTo(-2 * u, top(-2 * u) + y0 - pad);
  for (let x = 0; x <= w + 2 * u; x += u) g.lineTo(x, top(x) + y0 - pad);
  for (let x = w + 2 * u; x >= -2 * u; x -= u) g.lineTo(x, bot(x) + y0 - pad);
  g.closePath(); g.clip();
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
  // the snow round it, thinned to a grey film where it meets the ice
  for (let k = 4; k >= 1; k--) { shape(1 + k * 0.025, 0, 0); g.fillStyle = `rgba(196,212,226,${(0.1 + 0.05 * (4 - k)).toFixed(2)})`; g.fill(); }
  shape();
  const base = g.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  base.addColorStop(0, rgba(ICE_HI, 1)); base.addColorStop(0.5, rgba(ICE_MID, 1)); base.addColorStop(1, rgba(mix(ICE_MID, ICE_HI, 0.5), 1));
  g.fillStyle = base; g.fill();
  g.save(); shape(); g.clip();
  // clear dark patches (old water frozen hard) and frosted pale ones
  const area = rx * ry / (u * u);
  for (let i = 0; i < Math.max(4, area / 18); i++) {
    const a = hash(n + i * 1.7) * 6.283, d = Math.sqrt(hash(n + i * 2.9)), x = cx + Math.cos(a) * rx * d * 0.9, y = cy + Math.sin(a) * ry * d * 0.9;
    const r = (1.5 + 3.5 * hash(n + i * 4.1)) * u * (big ? 1.6 : 1), dark = hash(n + i * 6.7) < 0.55;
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
  for (let i = 0; i < Math.max(6, rx / (1.1 * u)); i++) {
    const x = cx + (hash(n + i * 2.13) - 0.5) * rx * 1.8, len = (0.4 + 0.6 * hash(n + i * 3.1)) * ry * 2, y = cy - ry + hash(n + i * 4.9) * (ry * 2 - len * 0.5);
    const bend = (hash(n + i * 5.3) - 0.5) * 3 * u, a = 0.18 + 0.3 * hash(n + i * 8.3);
    for (const off of [0, 0.35 * u]) {
      g.strokeStyle = `rgba(255,255,255,${a.toFixed(2)})`; g.lineWidth = 0.09 * u;
      g.beginPath(); g.moveTo(x + off, y); g.quadraticCurveTo(x + bend + off, y + len / 2, x - bend * 0.4 + off, y + len); g.stroke();
    }
  }
  // snow dust blown across it in long diagonal wisps
  for (let i = 0; i < Math.max(3, area / 25); i++) {
    const x = cx + (hash(n + i * 6.1) - 0.5) * rx * 1.8, y = cy + (hash(n + i * 7.9) - 0.5) * ry * 1.8, l = (3 + 5 * hash(n + i * 1.1)) * u;
    const gr = g.createLinearGradient(x - l, y - l * 0.3, x + l, y + l * 0.3);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, l, 0.35 * u, 0.32, 0, 7); g.fill();
  }
  // the snow's lip shades the upper-left rim; the lower-right rim catches the light
  shape(1, 0.5 * u, 0.6 * u); g.lineWidth = 1.4 * u; g.strokeStyle = 'rgba(60,96,130,.16)';
  g.save(); shape(); g.clip(); shape(1, 0.55 * u, 0.65 * u); g.rect(cx - rx * 3, cy - ry * 3, rx * 6, ry * 6); g.fillStyle = 'rgba(60,96,130,.14)'; g.fill('evenodd'); g.restore();
  g.restore();
  // the edge: the snow feathering out over the ice in small tufts
  for (let i = 0; i < pts.length * (big ? 1.2 : 0.7); i++) {
    const [px, py] = pts[Math.floor(hash(n + i * 1.9) * pts.length)], k = 0.97 + 0.05 * hash(n + i * 3.7);
    const x = cx + px * k, y = cy + py * k, r = (0.8 + 1.4 * hash(n + i * 5.5)) * u * (big ? 1.5 : 1);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(250,252,253,.75)'); gr.addColorStop(1, 'rgba(250,252,253,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  if (big) {
    // drifts creeping out from the shore, with their shadows
    for (let i = 0; i < 0; i++) {
      const j = Math.floor(hash(n + i * 4.4) * pts.length), [px, py] = pts[j], [qx, qy] = pts[(j + 1) % pts.length], r = (1.6 + 2.4 * hash(n + i * 2.6)) * u;
      const rot = Math.atan2(qy - py, qx - px), x = cx + px * 0.995, y = cy + py * 0.995;
      g.fillStyle = 'rgba(90,126,160,.18)'; g.beginPath(); g.ellipse(x + 0.35 * u, y + 0.45 * u, r * 1.9, r * 0.55, rot, 0, 7); g.fill();
      g.fillStyle = '#fbfcfd'; g.beginPath(); g.ellipse(x, y, r * 1.9, r * 0.55, rot, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.ellipse(x - 0.2 * u, y - 0.2 * u, r * 1.4, r * 0.3, rot, 0, 7); g.fill();
    }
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
  const n = p.x * 7.1 + p.y * 0.73, pad = 3 * u, W = (p.rx * 2 * 1.12) * u + 2 * pad, H = (p.ry * 2 * 1.12) * u + 2 * pad;
  const paint = sg => paintIce(sg, p, u, n, W / 2, H / 2);
  return { n, W, H, paint, c: sprite(p, `${u}|${dpr}`, W, H, dpr, paint) };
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
function paintSlush(g, u, w, h, pad, n) {
  const top = x => pad + u * (1.2 * fbm(x / (8 * u), n) + 0.4 * fbm(x / (2.2 * u), n + 3));
  const bot = x => pad + h + u * (1.2 * fbm(x / (8 * u), n + 11) + 0.4 * fbm(x / (2.2 * u), n + 14));
  const X0 = -2 * u, X1 = w + 2 * u, step = Math.max(2, u * 0.5);
  const band = (dT, dB, rough = 0, seed = 0) => {
    g.beginPath();
    for (let x = X0; x <= X1; x += step) { const y = top(x) + dT + (rough ? rough * u * fbm(x / (1.5 * u), n + seed) : 0); x === X0 ? g.moveTo(x, y) : g.lineTo(x, y); }
    for (let x = X1; x >= X0; x -= step) g.lineTo(x, bot(x) + dB - (rough ? rough * u * fbm(x / (1.5 * u), n + seed + 5) : 0));
    g.closePath();
  };
  // soaked edge fading out
  for (let k = 6; k >= 1; k--) { band(-k * 0.45 * u, k * 0.45 * u, 1.2, k); g.fillStyle = rgba(SLUSH, (0.05 + 0.04 * (6 - k)).toFixed(2)); g.fill(); }
  band(0, 0, 0.6, 9); g.fillStyle = rgba(SLUSH, 1); g.fill();
  g.save(); band(0, 0, 0.6, 9); g.clip();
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
    if (hash(k + 9.1) < 0.5) continue;
    const r = cell * (0.3 + 0.25 * hash(k + 2.1)), sq = 0.55 + 0.2 * hash(k + 3.3);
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
    const xAt = y => x0 + A * Math.sin(y / (4.5 * u) + ph);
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
  // a soft darker line where the wet starts, on its lower edge
  g.beginPath(); for (let x = X0; x <= X1; x += step) { const y = bot(x); x === X0 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.strokeStyle = 'rgba(140,134,116,.35)'; g.lineWidth = 0.3 * u; g.stroke();
}
function slushSprite(u, w, h, r, dpr) {
  const n = (r.y0 || 0) * 0.53 + 2.2, pad = 4 * u;
  const paint = sg => paintSlush(sg, u, w, h, pad, n);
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

// Paint a course's water ahead of time, a piece at a time between frames, so nothing stalls the
// run when it comes into view. jobs: functions that each paint one piece (into the cache).
let queue = [], timer = 0;
export function warm(jobs) {
  queue = jobs.slice();
  if (timer || typeof setTimeout !== 'function' || (typeof OffscreenCanvas !== 'function' && typeof document === 'undefined')) return;
  const step = () => { timer = 0; const job = queue.shift(); if (job) { job(); timer = setTimeout(step, 30); } };
  timer = setTimeout(step, 30);
}
export const prep = {
  pond: (u, w, h, pond, dpr) => pondSprite(u, w, h, pond, dpr),
  ice: (u, p, dpr) => iceSprite(u, p, dpr),
  slush: (u, w, h, r, dpr) => slushSprite(u, w, h, r, dpr),
  creek: (u, c, w, yAt, dpr) => creekSprite(u, c, w, yAt, dpr),
};
