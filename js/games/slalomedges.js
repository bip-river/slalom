// Slalom's raised lanes (ridges) and drop-offs (cornices), in cut paper. Which way they are
// drawn is still Jack's pick (options, 2026-12-11: "too rudimentary"), so the choices are
// switchable here until he picks:
//   ridge    'strata' (the lane's sides as stacked paper layers stepping down),
//            'rock' (a snow lane on a spine of faceted rock),
//            'flat' (as before: a white strip over flat blue-grey)
//   cornice  'curl' (a lip of snow curling over, layered shadow under it),
//            'rock' (a band of rock under a snow lip),
//            'flat' (as before)
//   depth    'trees' (small, faded trees far below the drop), 'mist' (bands that pale with
//            depth), 'none'
//   poles    true: orange and black marker poles along every edge, with a rope between,
//            as real ski areas mark a drop
//   wall     how tall the sides look, 0.5 to 1.6
import { layer } from './slalompaper.js';
import { KIT, ropeLine } from './slalomkit.js';

export const EDGES = { ridge: 'strata', cornice: 'curl', depth: 'trees', poles: true, wall: 1 };
export const setEdges = o => Object.assign(EDGES, o);

const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const LOW = '#c4d2df', LOWER = '#aebfd0', ROCK = ['#6f6a62', '#857f75', '#5d5850'];

// The ground below a drop, from x0 to x1 across and y0 to y1 down (screen pixels).
function below(g, u, x0, x1, y0, y1, n, edge = null) {
  if (x1 - x0 < 1 || y1 - y0 < 1) return;
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  g.fillStyle = LOW; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (EDGES.depth === 'mist' && edge) {
    // the further from the edge, the deeper and paler: bands that follow the edge
    const [ax, ay, bx, by, side] = edge;
    for (let k = 1; k <= 3; k++) {
      const d = k * 7 * u;
      g.fillStyle = `rgba(242,246,250,${0.2 + k * 0.1})`;
      g.beginPath(); g.moveTo(ax + side * d, ay); g.lineTo(bx + side * d, by); g.lineTo(side > 0 ? x1 + 9 : x0 - 9, by); g.lineTo(side > 0 ? x1 + 9 : x0 - 9, ay); g.closePath(); g.fill();
    }
  } else if (EDGES.depth === 'trees') {
    // small trees far below: seen from high up, smaller and paler than those on the slope
    for (let k = 0; k < 26; k++) {
      const x = x0 + hash(n + k) * (x1 - x0), y = y0 + hash(n + k + 0.5) * (y1 - y0), s = u * (0.45 + hash(n + k + 0.25) * 0.2);
      g.fillStyle = 'rgba(126,150,172,.35)'; g.beginPath(); g.ellipse(x + s, y + 0.6 * s, 1.6 * s, 0.5 * s, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(70,112,100,.55)';
      g.beginPath(); g.moveTo(x, y - 4.2 * s); g.lineTo(x + 1.6 * s, y); g.lineTo(x - 1.6 * s, y); g.closePath(); g.fill();
    }
  }
  g.restore();
}

// The side of a raised lane, from (ax, ay) to (bx, by) along its top edge, facing out to
// side -1 (left) or 1 (right).
function wall(g, u, ax, ay, bx, by, side, n) {
  const hgt = 3.4 * EDGES.wall * u;
  if (EDGES.ridge === 'rock') {
    // faceted rock: shards that alternate in tone, snow streaks across their tops
    const len = Math.hypot(bx - ax, by - ay), k = Math.max(2, Math.round(len / (2.6 * u)));
    for (let i = 0; i < k; i++) {
      const f0 = i / k, f1 = (i + 1) / k, x0 = ax + (bx - ax) * f0, y0 = ay + (by - ay) * f0, x1 = ax + (bx - ax) * f1, y1 = ay + (by - ay) * f1;
      const out = hgt * (0.8 + hash(n + i) * 0.5);
      g.fillStyle = ROCK[i % 3];
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x1 + side * out * 0.8, y1 + out * 0.45); g.lineTo(x0 + side * out * (0.6 + hash(n + i + 3) * 0.4), y0 + out * 0.5); g.closePath(); g.fill();
      g.fillStyle = 'rgba(251,250,245,.9)';
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x1 + side * out * 0.25, y1 + out * 0.14); g.lineTo(x0 + side * out * 0.3, y0 + out * 0.18); g.closePath(); g.fill();
    }
    return;
  }
  // stacked paper: three layers stepping out and down, each a shade deeper; the face on
  // the right, away from the light, is the darker and shows more
  const tones = side > 0 ? ['#d3dee8', '#b6c7d6', '#94abc0'] : ['#eef3f7', '#dbe5ed', '#c6d4e1'];
  const reach = side > 0 ? 1.25 : 0.8;
  for (let i = 2; i >= 0; i--) {
    const o = (hgt * (i + 1)) / 3 * reach;
    layer(g, u, () => {
      g.moveTo(ax, ay); g.lineTo(bx, by);
      g.lineTo(bx + side * o, by + o * 0.4); g.lineTo(ax + side * o, ay + o * 0.4); g.closePath();
    }, 'base', tones[2 - i], 0.35);
  }
}

// Marker poles along an edge from (ax, ay) to (bx, by), every `every` units, with a rope.
function poles(g, u, ax, ay, bx, by, every, n) {
  const len = Math.hypot(bx - ax, by - ay), k = Math.max(1, Math.floor(len / (every * u)));
  const pts = [];
  for (let i = 0; i <= k; i++) pts.push([ax + (bx - ax) * i / k, ay + (by - ay) * i / k]);
  if (KIT.ropes === 'paint') { ropeLine(g, u, pts, n); return; }
  g.strokeStyle = 'rgba(28,25,23,.55)'; g.lineWidth = 0.14 * u;
  g.beginPath();
  pts.forEach(([x, y], i) => { const top = y - 2.6 * u; if (!i) g.moveTo(x, top); else { const [px, py] = pts[i - 1]; g.quadraticCurveTo((px + x) / 2, (py + y) / 2 - 2.6 * u + 0.7 * u, x, top); } });
  g.stroke();
  for (const [x, y] of pts) {
    layer(g, u, () => g.rect(x - 0.22 * u, y - 3.6 * u, 0.44 * u, 3.7 * u), 'base', '#e86a1c', 0.5);
    g.fillStyle = '#1c1917';
    for (const t of [-1.1, -2.6]) g.fillRect(x - 0.22 * u, y + t * u, 0.44 * u, 0.5 * u);
  }
}

// A ridge: a raised lane from (x0, y0) to (x1, y1) in hill units, half wide `half`; it may
// narrow along its length (taper) and bend (bow), so it is drawn as a run of short pieces.
export function ridge(g, u, r, sx, sy, w) {
  const n = r.y0, K = r.bow || r.taper ? 12 : 1, L = [], R = [];
  for (let i = 0; i <= K; i++) {
    const f = i / K, y = r.y0 + (r.y1 - r.y0) * f, x = r.x0 + (r.x1 - r.x0) * f + (r.bow || 0) * Math.sin(Math.PI * f) ** 2, h = r.half * (1 - (r.taper || 0) * f);
    L.push({ x: sx(x - h), y: sy(y) }); R.push({ x: sx(x + h), y: sy(y) });
  }
  const a = L[0], b = L[K], top = a.y, bot = b.y;
  const side = (pts, edgeX) => { g.beginPath(); g.moveTo(edgeX, top); for (const p of pts) g.lineTo(p.x, p.y); g.lineTo(edgeX, bot); g.closePath(); };
  if (EDGES.ridge === 'flat') {
    g.fillStyle = 'rgba(96,122,148,.4)';
    side(L, 0); g.fill(); side(R, w); g.fill();
  } else {
    // the low ground on each side, then the lane's walls
    g.save(); side(L, 0); g.clip();
    below(g, u, 0, Math.max(...R.map(p => p.x)), top, bot, n, [L[0].x, top, L[K].x, bot, -1]); g.restore();
    g.save(); side(R, w); g.clip();
    below(g, u, Math.min(...L.map(p => p.x)), w, top, bot, n + 50, [R[0].x, top, R[K].x, bot, 1]); g.restore();
    g.save(); g.beginPath(); g.rect(0, top, w, bot - top); g.clip();
    for (let i = 0; i < K; i++) { wall(g, u, L[i].x, L[i].y, L[i + 1].x, L[i + 1].y, -1, n + i * 3); wall(g, u, R[i].x, R[i].y, R[i + 1].x, R[i + 1].y, 1, n + 9 + i * 3); }
    g.restore();
  }
  // the lane itself, its edges a little ragged where the snow overhangs
  const k = 10, at = (pts, f) => { const t = f * K, i = Math.min(K - 1, Math.floor(t)), q = t - i; return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * q, y: pts[i].y + (pts[i + 1].y - pts[i].y) * q }; };
  layer(g, u, () => {
    g.moveTo(L[0].x, L[0].y);
    for (let i = 1; i <= k; i++) { const p = at(L, i / k); g.lineTo(p.x - (EDGES.ridge === 'flat' ? 0 : hash(n + i) * 0.5 * u), p.y); }
    g.lineTo(R[K].x, R[K].y);
    for (let i = k - 1; i >= 0; i--) { const p = at(R, i / k); g.lineTo(p.x + (EDGES.ridge === 'flat' ? 0 : hash(n + i + 20) * 0.5 * u), p.y); }
    g.closePath();
  }, 'snow', '#fdfcf8', EDGES.ridge === 'flat' ? 1.3 : 0.5);
  if (EDGES.ridge !== 'flat') {
    // tracks of groomed snow down the lane
    g.strokeStyle = 'rgba(169,188,205,.45)'; g.lineWidth = 0.14 * u;
    g.beginPath();
    for (const f of [0.275, 0.5, 0.725]) for (let i = 0; i <= K; i++) { const x = L[i].x + (R[i].x - L[i].x) * f, y = L[i].y + (i === 0 ? 1.5 * u : i === K ? -1.5 * u : 0); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  if (r.edge) {
    // the crumbling edge: broken snow just inside each side, a warning before the drop
    const e = r.edge * u;
    for (const [pts, sd] of [[L, 1], [R, -1]]) for (let i = 0; i < 22; i++) {
      const f = (i + 0.5) / 22, p = at(pts, f), q = hash(n + i * 1.3 + (sd > 0 ? 0 : 40));
      g.fillStyle = q < 0.5 ? 'rgba(150,172,195,.42)' : 'rgba(186,202,218,.5)';
      g.beginPath(); g.ellipse(p.x + sd * e * (0.25 + 0.5 * q), p.y, e * (0.25 + 0.25 * q), 0.9 * u, 0, 0, 7); g.fill();
    }
  }
  if (EDGES.poles) ridgePoles(g, u, r, sx, sy);
}
// The marker poles along both edges of a ridge.
export function ridgePoles(g, u, r, sx, sy) {
  const n = r.y0, K = r.bow || r.taper ? 12 : 1, L = [], R = [];
  for (let i = 0; i <= K; i++) {
    const f = i / K, y = r.y0 + (r.y1 - r.y0) * f, x = r.x0 + (r.x1 - r.x0) * f + (r.bow || 0) * Math.sin(Math.PI * f) ** 2, h = r.half * (1 - (r.taper || 0) * f);
    L.push({ x: sx(x - h), y: sy(y) }); R.push({ x: sx(x + h), y: sy(y) });
  }
  {
    if (K === 1) { poles(g, u, L[0].x, L[0].y, L[1].x, L[1].y, 7, n); poles(g, u, R[0].x, R[0].y, R[1].x, R[1].y, 7, n + 3); }
    else for (let i = 0; i < K; i += 2) { const j = Math.min(K, i + 2); poles(g, u, L[i].x, L[i].y, L[j].x, L[j].y, 7, n + i); poles(g, u, R[i].x, R[i].y, R[j].x, R[j].y, 7, n + 3 + i); }
  }
}

// A cornice: the slope ends in an edge right across it at hill distance c.y; everything
// below it is lower, and whoever crosses it flies.
// part: 'ground' (the drop and its lip, drawn under everything standing on the snow),
// 'poles' (the marker poles along the edge, drawn in order with the things that stand), or
// both when left out.
export function cornice(g, u, c, sx, sy, w, part = null) {
  const y = sy(c.y), n = c.y, nt = c.notch;
  const edge = x => y + Math.sin(x * 0.37 + c.y) * 0.7 * u;
  if (part === 'rollin') { if (nt) rollIn(); return; }   // (the painted cornice draws the rest)
  if (part !== 'poles') {
    if (nt) {
      // the drop everywhere but the roll-in
      g.save(); g.beginPath(); g.rect(0, y - 8 * u, sx(nt.x - nt.half), 40 * u); g.rect(sx(nt.x + nt.half), y - 8 * u, w, 40 * u); g.clip();
      ground(); g.restore(); rollIn();
    } else ground();
  }
  if (part !== 'ground' && nt) {
    // two green poles either side of the roll-in
    for (const x of [nt.x - nt.half - 0.6, nt.x + nt.half + 0.6]) {
      layer(g, u, () => g.rect(sx(x) - 0.22 * u, edge(x) - 4.4 * u, 0.44 * u, 3.6 * u), 'base', '#2f7d4a', 0.5);
      layer(g, u, () => g.arc(sx(x), edge(x) - 4.6 * u, 0.7 * u, 0, 7), 'accent', '#2f7d4a', 0.3);
    }
  }
  if (part !== 'ground' && EDGES.poles) {
    // bamboo poles with small red flags along the edge, and red chevron boards saying "jump"
    for (let x = 6 + (n % 5); x < 100; x += 18) {
      if (nt && Math.abs(x - nt.x) < nt.half + 3) continue;
      layer(g, u, () => g.rect(sx(x) - 0.22 * u, edge(x) - 4.4 * u, 0.44 * u, 3.6 * u), 'base', '#e86a1c', 0.5);
      g.fillStyle = '#1c1917'; g.fillRect(sx(x) - 0.22 * u, edge(x) - 2.6 * u, 0.44 * u, 0.5 * u);
      layer(g, u, () => { g.moveTo(sx(x) + 0.2 * u, edge(x) - 4.4 * u); g.lineTo(sx(x) + 2.2 * u, edge(x) - 3.8 * u); g.lineTo(sx(x) + 0.2 * u, edge(x) - 3.2 * u); g.closePath(); }, 'accent', '#a52a21', 0.4);
    }
  }
  // the roll-in: the lip broken down into a short steep ramp of packed snow, with a skier's tracks
  function rollIn() {
    const a = sx(nt.x - nt.half), b = sx(nt.x + nt.half), d = 5 * EDGES.wall * (c.size || 1) * u * 1.6;
    const gr = g.createLinearGradient(0, y - 3 * u, 0, y + d);
    gr.addColorStop(0, '#f4f7fa'); gr.addColorStop(1, '#d5e0ea');
    g.fillStyle = gr; g.beginPath(); g.moveTo(a - 0.8 * u, y - 3.6 * u); g.lineTo(b + 0.8 * u, y - 3.6 * u); g.lineTo(b + 1.6 * u, y + d); g.lineTo(a - 1.6 * u, y + d); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(120,146,172,.45)'; g.lineWidth = 0.25 * u;
    for (const f of [-0.35, 0.05, 0.4]) { g.beginPath(); g.moveTo(sx(nt.x + f * nt.half * 2), y - 3.4 * u); g.lineTo(sx(nt.x + f * nt.half * 2.3), y + d); g.stroke(); }
    // the broken ends of the lip either side
    g.fillStyle = '#ffffff';
    for (const [x0, k] of [[a, -1], [b, 1]]) { g.beginPath(); g.moveTo(x0, y - 3.6 * u); g.lineTo(x0 - k * 0.2 * u, y + 1.8 * u); g.lineTo(x0 + k * 1.4 * u, y + 0.6 * u); g.closePath(); g.fill(); }
  }
  function ground() {
  if (EDGES.cornice === 'flat') {
    g.fillStyle = 'rgba(110,134,158,.42)'; g.fillRect(0, y, w, 3.2 * u);
    g.fillStyle = 'rgba(110,134,158,.2)'; g.fillRect(0, y + 3.2 * u, w, 4.2 * u);
    layer(g, u, () => { g.moveTo(0, y - 2.4 * u); for (let x = 0; x <= 100; x += 4) g.lineTo(sx(x), edge(x)); g.lineTo(w, y - 2.4 * u); g.closePath(); }, 'snow', '#ffffff', 1.2);
  } else {
    const hgt = 5 * EDGES.wall * (c.size || 1) * u;
    // the lower slope just below the edge: in the shadow of the drop, paling as it falls away
    g.fillStyle = LOWER; g.fillRect(0, y, w, hgt * 1.2);
    g.fillStyle = LOW; g.fillRect(0, y + hgt * 1.2, w, hgt * 1.6);
    if (EDGES.depth === 'mist') { g.fillStyle = 'rgba(240,244,248,.35)'; g.fillRect(0, y + hgt * 2.8, w, hgt * 1.5); }
    if (EDGES.cornice === 'rock') {
      // a band of rock faces under the lip
      for (let x = -2, i = 0; x < 102; x += 3 + hash(n + i) * 3, i++) {
        const d = (1 + hash(n + i + 5) * 0.6) * hgt;
        g.fillStyle = ROCK[i % 3];
        g.beginPath(); g.moveTo(sx(x), edge(x)); g.lineTo(sx(x + 5), edge(x + 5)); g.lineTo(sx(x + 4.2), edge(x + 5) + d); g.lineTo(sx(x + 0.6), edge(x) + d * 0.8); g.closePath(); g.fill();
      }
    } else {
      // layered shadow under the curl: three steps of paper, deepest at the lip
      for (const [k, tone] of [[1, '#b3c4d4'], [0.66, '#9fb3c6'], [0.33, '#8aa1b7']]) {
        g.fillStyle = tone;
        g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= 100; x += 4) g.lineTo(sx(x), edge(x) + hgt * k * (0.85 + 0.3 * hash(n + x)));
        g.lineTo(w, y); g.closePath(); g.fill();
      }
    }
    // the lip: white snow, its lower edge curling over in scallops
    layer(g, u, () => {
      g.moveTo(0, y - 3.6 * u);
      g.lineTo(w, y - 3.6 * u);
      for (let x = 100; x > 0; x -= 5) g.quadraticCurveTo(sx(x - 2.5), edge(x - 2.5) + (EDGES.cornice === 'curl' ? 2.2 : 0.8) * u, sx(x - 5), edge(x - 5));
      g.closePath();
    }, 'snow', '#ffffff', 0.8);
    if (EDGES.cornice === 'curl') {
      g.strokeStyle = 'rgba(169,188,205,.7)'; g.lineWidth = 0.16 * u;
      g.beginPath(); for (let x = 0; x < 100; x += 5) { g.moveTo(sx(x + 0.8), edge(x) + 0.3 * u); g.quadraticCurveTo(sx(x + 2.5), edge(x + 2.5) + 1.4 * u, sx(x + 4.2), edge(x + 5) + 0.3 * u); } g.stroke();
    }
  }
  }
}

// A creek across the slope (snow bridges, course 26): dark water between two snow banks,
// the near bank's face lit, the far bank overhanging; and each bridge a white span of snow
// that casts its shadow on the water. yAt(x) is the creek's middle in hill units.
export function creek(g, u, c, sx, sy, w, yAt, t = 0) {
  const step = 2, xs = [];
  for (let x = -2; x <= w / u + 2; x += step) xs.push(x);
  const band = (a, b) => { g.beginPath(); xs.forEach((x, i) => (i ? g.lineTo : g.moveTo).call(g, sx(x), sy(yAt(x) + a))); for (let i = xs.length - 1; i >= 0; i--) g.lineTo(sx(xs[i]), sy(yAt(xs[i]) + b)); g.closePath(); };
  const h = c.h, n = c.y;
  // the near (uphill) bank's face, dropping to the water, lit from above
  g.fillStyle = '#b9cad9'; band(-h - 0.2, -h + 1.1); g.fill();
  // the water, deeper in the middle, with a little light moving down it
  g.fillStyle = '#56758f'; band(-h + 0.9, h - 0.2); g.fill();
  g.fillStyle = '#3a5870'; band(-h * 0.35 + 0.5, h * 0.45); g.fill();
  g.strokeStyle = 'rgba(214,230,242,.55)'; g.lineWidth = 0.18 * u; g.lineCap = 'round';
  g.beginPath();
  for (let k = 0; k < 14; k++) {
    const x = ((hash(n + k) * (w / u) + t * (1.5 + hash(n + k + 2))) % (w / u + 6)) - 3, y = yAt(x) + (hash(n + k + 4) - 0.5) * h;
    g.moveTo(sx(x), sy(y)); g.lineTo(sx(x + 1.2 + hash(n + k + 1)), sy(yAt(x + 1.5) + (hash(n + k + 4) - 0.5) * h));
  }
  g.stroke();
  // the snow lips on each bank, a little ragged where they overhang
  for (const [edge, out, k0] of [[-h - 0.1, -2.4, 0], [h - 0.1, 2.6, 40]]) {
    layer(g, u, () => {
      xs.forEach((x, i) => { const y = sy(yAt(x) + edge + (hash(n + k0 + i) - 0.5) * 0.45); i ? g.lineTo(sx(x), y) : g.moveTo(sx(x), y); });
      for (let i = xs.length - 1; i >= 0; i--) g.lineTo(sx(xs[i]), sy(yAt(xs[i]) + edge + out));
      g.closePath();
    }, 'snow', '#fdfcf8', out > 0 ? 0.25 : 0.5);
  }
  // the bridges: spans of snow, a little pinched in the middle, with a blue sag along them
  for (const b of c.bridges) {
    const a = b.x - b.half, z = b.x + b.half, ya = yAt(a), yz = yAt(z), pin = Math.min(0.5, b.half * 0.15);
    // its shadow on the water, down and to the right
    g.fillStyle = 'rgba(16,30,48,.5)';
    g.beginPath(); g.moveTo(sx(z + 0.2), sy(yz - h + 0.9)); g.lineTo(sx(z + 1.5), sy(yz - h + 1.4)); g.lineTo(sx(z + 1.5), sy(yz + h)); g.lineTo(sx(z + 0.2), sy(yz + h)); g.closePath(); g.fill();
    layer(g, u, () => {
      g.moveTo(sx(a - 0.5), sy(ya - h - 0.6));
      g.quadraticCurveTo(sx(a + pin), sy((ya + yz) / 2), sx(a - 0.5), sy(ya + h + 0.6));
      g.lineTo(sx(z + 0.5), sy(yz + h + 0.6));
      g.quadraticCurveTo(sx(z - pin), sy((ya + yz) / 2), sx(z + 0.5), sy(yz - h - 0.6));
      g.closePath();
    }, 'snow', '#fdfcf8', 1.1);
    // its two edges, crisp over the water, and a blue sag where it thins over the middle
    g.strokeStyle = 'rgba(96,122,148,.75)'; g.lineWidth = 0.2 * u;
    g.beginPath();
    g.moveTo(sx(a - 0.4), sy(ya - h + 0.7)); g.quadraticCurveTo(sx(a + pin), sy((ya + yz) / 2), sx(a - 0.4), sy(ya + h - 0.1));
    g.moveTo(sx(z + 0.4), sy(yz - h + 0.7)); g.quadraticCurveTo(sx(z - pin), sy((ya + yz) / 2), sx(z + 0.4), sy(yz + h - 0.1));
    g.stroke();
    g.fillStyle = 'rgba(150,176,200,.3)';
    g.beginPath(); g.ellipse(sx(b.x), sy(yAt(b.x)), Math.max(0.3, b.half - pin - 0.5) * u, h * 0.5 * u, 0, 0, 7); g.fill();
    // the packed one on the line shows its ski tracks
    if (b.line) {
      g.strokeStyle = 'rgba(150,172,193,.6)'; g.lineWidth = 0.14 * u; g.beginPath();
      for (const f of [-0.3, 0.3]) { const x = sx(b.x + f * b.half); g.moveTo(x, sy(yAt(b.x) - h - 1.5)); g.lineTo(x, sy(yAt(b.x) + h + 1.5)); }
      g.stroke();
    }
    // marker wands at the corners of the near end, as on a real backcountry crossing
    for (const x of [a - 0.3, z + 0.3]) {
      const y = sy(yAt(x) - h - 1.2);
      g.strokeStyle = '#8a6a3c'; g.lineWidth = 0.22 * u;
      g.beginPath(); g.moveTo(sx(x), y); g.lineTo(sx(x), y - 2.4 * u); g.stroke();
      g.fillStyle = '#e86a1c'; g.fillRect(sx(x) - 0.25 * u, y - 2.6 * u, 0.5 * u, 0.8 * u);
    }
  }
}
