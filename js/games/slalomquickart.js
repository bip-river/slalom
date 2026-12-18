// How a hidden quick line looks on the snow (QLINE, slalomquick.js). Three looks, each as plain
// to see as QLINE.show (0 hidden, 1 plain):
//   rut    a polished racers' groove: a strip of smoother, slightly darker packed snow with the
//          two fine ski grooves of everyone who held it before you
//   crust  wind-polished snow: a pale satin sheen with little wind ripples across it and glints
//   ice    a glazed seam: a long thin streak of blue-white ice with bright highlights
// The ends fade in and out over FADE units, so a strip never starts with a hard edge.
import { QLINE, stripX } from './slalomquick.js';

const FADE = 9;
export function drawQuick(g, u, S, sx, sy, top, bottom, dark = 0) {
  if (!S.quick || !(QLINE.show > 0)) return;
  for (const q of S.quick) {
    if (q.y1 < top - 2 || q.y0 > bottom + 2) continue;
    const y0 = Math.max(q.y0, Math.floor(top) - 2), y1 = Math.min(q.y1 - 1, Math.ceil(bottom) + 2);
    if (y1 <= y0) continue;
    g.save();
    g.lineCap = 'butt'; g.lineJoin = 'round';
    // drawn in short pieces, each as strong as its place along the strip allows (the fading ends)
    const piece = (y, fn) => { const a = Math.min(1, (y - q.y0) / FADE, (q.y1 - y) / FADE); if (a > 0) fn(a); };
    const path = (ya, yb, dx) => { g.beginPath(); for (let y = ya; y <= yb + 0.6 + 1e-6; y = y + 1 > yb + 0.6 && y < yb + 0.6 ? yb + 0.6 : y + 1) { const x = stripX(q, Math.min(y, q.y1 - 0.01)); if (x == null) continue; const X = sx(x + dx), Y = sy(y); y === ya ? g.moveTo(X, Y) : g.lineTo(X, Y); } };
    const k = Math.min(1, QLINE.show * 1.5) * (dark > 0.5 ? 0.7 : 1);
    for (let y = y0; y < y1; y += 3) {
      const yb = Math.min(y1, y + 3);
      piece(y + 1.5, a => {
        const A = a * k;
        if (q.look === 'ice') {
          g.strokeStyle = `rgba(176,212,238,${0.75 * A})`; g.lineWidth = q.half * 1.8 * u; path(y, yb, 0); g.stroke();
          g.strokeStyle = `rgba(232,246,255,${0.9 * A})`; g.lineWidth = q.half * 0.7 * u; path(y, yb, -0.25); g.stroke();
          g.strokeStyle = `rgba(120,165,205,${0.5 * A})`; g.lineWidth = Math.max(0.6, 0.12 * u); path(y, yb, q.half * 0.85); g.stroke();
        } else if (q.look === 'crust') {
          g.strokeStyle = `rgba(250,252,255,${0.85 * A})`; g.lineWidth = q.half * 2 * u; path(y, yb, 0); g.stroke();
          g.strokeStyle = `rgba(186,202,224,${0.7 * A})`; g.lineWidth = q.half * 2.3 * u; g.globalCompositeOperation = 'destination-over'; path(y, yb, 0); g.stroke(); g.globalCompositeOperation = 'source-over';
          // wind ripples across it
          g.strokeStyle = `rgba(140,160,190,${0.7 * A})`; g.lineWidth = Math.max(0.5, 0.1 * u);
          g.beginPath();
          for (let yy = Math.ceil(y); yy < yb; yy += 1) { const x = stripX(q, yy); if (x == null) continue; const w = q.half * (0.55 + 0.35 * Math.sin(yy * 1.7)); g.moveTo(sx(x - w), sy(yy)); g.quadraticCurveTo(sx(x), sy(yy - 0.45), sx(x + w), sy(yy + 0.1)); }
          g.stroke();
        } else {
          // rut: packed and polished, a touch darker and bluer than the snow round it
          g.strokeStyle = `rgba(168,188,214,${0.75 * A})`; g.lineWidth = q.half * 2 * u; path(y, yb, 0); g.stroke();
          g.strokeStyle = `rgba(236,243,251,${0.6 * A})`; g.lineWidth = q.half * 0.8 * u; path(y, yb, -0.3); g.stroke();
          // the two fine grooves of the skis that held it
          g.strokeStyle = `rgba(96,122,158,${0.75 * A})`; g.lineWidth = Math.max(0.7, 0.13 * u);
          for (const d of [-0.38, 0.38]) { path(y, yb, d); g.stroke(); }
        }
      });
    }
    // glints on ice and crust, fixed to the snow
    if (q.look !== 'rut') {
      g.fillStyle = `rgba(255,255,255,${0.9 * k})`;
      for (let y = Math.ceil(y0 / 4) * 4; y < y1; y += 4) {
        const a = Math.min(1, (y - q.y0) / FADE, (q.y1 - y) / FADE); if (a <= 0) continue;
        const h = Math.sin(y * 12.9898 + q.y0) * 43758.5453, f = h - Math.floor(h), x = stripX(q, y);
        if (x == null || f < 0.45) continue;
        g.globalAlpha = a; g.beginPath(); g.arc(sx(x + (f - 0.7) * q.half * 2), sy(y + f), Math.max(0.6, 0.16 * u), 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
    g.restore();
  }
}
