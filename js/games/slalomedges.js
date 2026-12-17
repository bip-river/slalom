// The marker poles and ropes along Slalom's raised lanes (ridges) and drop-offs (cornices), and a
// cornice's roll-in. The ground itself (the lane's sides, the drop) is painted in slalomterrain.js.
//   poles    orange and black marker poles along every edge, with a rope between,
//            as real ski areas mark a drop (Jack's pick, 2026-12-11)
//   wall     how tall the sides look, 0.5 to 1.6 (the painted cornice's height)
import { layer } from './slalompaper.js';
import { ropeLine } from './slalomkit.js';
import { NATURE, corniceY, ridgeSides } from './slalomnature.js';

export const EDGES = { poles: true, wall: 1 };
export const setEdges = o => Object.assign(EDGES, o);

// Marker poles along an edge from (ax, ay) to (bx, by), every `every` units, with a rope (slalomkit.js).
function poles(g, u, ax, ay, bx, by, every, n) {
  const len = Math.hypot(bx - ax, by - ay), k = Math.max(1, Math.floor(len / (every * u)));
  const pts = [];
  for (let i = 0; i <= k; i++) pts.push([ax + (bx - ax) * i / k, ay + (by - ay) * i / k]);
  ropeLine(g, u, pts, n);
}

// The marker poles along both edges of a ridge.
export function ridgePoles(g, u, r, sx, sy) {
  const n = r.y0, K = NATURE.on ? 24 : r.bow || r.taper ? 12 : 1, L = [], R = [];
  for (let i = 0; i <= K; i++) {
    const f = i / K, y = r.y0 + (r.y1 - r.y0) * f, x = r.x0 + (r.x1 - r.x0) * f + (r.bow || 0) * Math.sin(Math.PI * f) ** 2, h = r.half * (1 - (r.taper || 0) * f);
    const sd = ridgeSides(r, y, h);   // (the edges wander: NATURE)
    L.push({ x: sx(x - sd.l), y: sy(y) }); R.push({ x: sx(x + sd.r), y: sy(y) });
  }
  if (K === 1) { poles(g, u, L[0].x, L[0].y, L[1].x, L[1].y, 7, n); poles(g, u, R[0].x, R[0].y, R[1].x, R[1].y, 7, n + 3); }
  else for (let i = 0; i < K; i += 2) { const j = Math.min(K, i + 2); poles(g, u, L[i].x, L[i].y, L[j].x, L[j].y, 7, n + i); poles(g, u, R[i].x, R[i].y, R[j].x, R[j].y, 7, n + 3 + i); }
}

// A cornice: the slope ends in an edge right across it at hill distance c.y; everything
// below it is lower, and whoever crosses it flies. The drop itself is painted
// (slalomterrain.js); these are the marker poles along the edge, drawn in order with the
// things that stand.
export function cornice(g, u, c, sx, sy) {
  const y = sy(c.y), n = c.y;
  const edge = NATURE.on ? x => sy(corniceY(c, x)) : x => y + Math.sin(x * 0.37 + c.y) * 0.7 * u;
  if (EDGES.poles) {
    // bamboo poles with small red flags along the edge, and red chevron boards saying "jump"
    for (let x = 6 + (n % 5); x < 100; x += 18) {
      layer(g, u, () => g.rect(sx(x) - 0.22 * u, edge(x) - 4.4 * u, 0.44 * u, 3.6 * u), 'base', '#e86a1c', 0.5);
      g.fillStyle = '#1c1917'; g.fillRect(sx(x) - 0.22 * u, edge(x) - 2.6 * u, 0.44 * u, 0.5 * u);
      layer(g, u, () => { g.moveTo(sx(x) + 0.2 * u, edge(x) - 4.4 * u); g.lineTo(sx(x) + 2.2 * u, edge(x) - 3.8 * u); g.lineTo(sx(x) + 0.2 * u, edge(x) - 3.2 * u); g.closePath(); }, 'accent', '#a52a21', 0.4);
    }
  }
}
