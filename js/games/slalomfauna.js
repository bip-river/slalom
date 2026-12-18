// The Open hill's animals, each on its own legs with its own gait: moose and elk walking across,
// the fox loping beside you, ptarmigan sitting tight and bursting up. (Jack, round 3 of the wild
// Open hill: "need more refined and polished appearance, movement, and behavior"; round 4: seen
// from above, as the skier and the grizzly are, the fox turned to run down the hill. 2026-12-17:
// redrawn in the Zen sketch's detail, everywhere: slalombeast.js draws them, fur, gaits and all.)

import { BIRDS, poseOf, drawQuad, drawBird, antlersAbove, fur } from './slalombeast.js';

const TAU = Math.PI * 2;
const SHADOW = 'rgba(110,135,165,';

// gait cycles a deer walks covering `d` metres (its feet planted while they bear weight: .62 of a
// cycle, so a cycle covers stride / .62)
export const deerCycles = (kind, d) => d / (ABOVE[kind].stride / 0.62);

// ---------- seen from above (Jack, round 4: "back to from above", as the skier and grizzly are) ----------
// Drawn about (0, 0), heading +x (the caller turns or flips it), in metres times k. The sun from
// the upper left: the near-the-top flank lit, the far one in shade, the shadow down and right.

// a soft shadow of a body shape, thrown down and to the right (taller things throw it further)
function shadowAbove(g, k, len, wid, dx, dy, a = 0.28) {
  g.fillStyle = SHADOW + a + ')';
  g.beginPath(); g.ellipse(dx * k, dy * k, len * k, wid * k, 0, 0, TAU); g.fill();
}
// one leg seen from above: from its joint J out to the hoof or paw, tapering, the foot a dark
// oval (a lifted foot drawn a little smaller and further from the body)
function legAbove(g, k, J, F, w1, w2, c, foot, lifted) {
  g.strokeStyle = c; g.lineCap = 'round';
  g.lineWidth = w1 * k; g.beginPath(); g.moveTo(J[0] * k, J[1] * k); g.lineTo(((J[0] + F[0]) / 2) * k, ((J[1] + F[1]) / 2) * k); g.stroke();
  g.lineWidth = w2 * k; g.beginPath(); g.moveTo(((J[0] + F[0]) / 2) * k, ((J[1] + F[1]) / 2) * k); g.lineTo(F[0] * k, F[1] * k); g.stroke();
  g.fillStyle = foot; g.beginPath(); g.ellipse(F[0] * k, F[1] * k, w2 * 0.8 * k * (lifted ? 0.85 : 1), w2 * 0.6 * k, 0, 0, TAU); g.fill();
}
const ABOVE = {
  moose: { coat: '#5a4130', dark: '#2c1f15', lit: '#86684c', leg: '#9c8f7b', hoof: '#2a211b', rump: -1.15, hip: 0.4, waist: 0.34, sh: 0.44, shX: 0.62, neck: 1.0, head: 0.8, headW: 0.24, stride: 0.5 },
  elk: { coat: '#b08a58', dark: '#5a3b22', lit: '#d2b083', leg: '#4a3322', hoof: '#1e1712', mane: '#5d3f27', patch: '#efe2c4', rump: -1.0, hip: 0.34, waist: 0.29, sh: 0.36, shX: 0.62, neck: 1.0, head: 0.7, headW: 0.21, stride: 0.46 },
};
// o: { kind, bull, calf, ph (gait cycles), calm, time, i }. Heading +x, its head's joint where
// it was drawn through 0.24.0 (so a herd's spacing and its footprint in slalomvisits.js still fit).
const AT = { moose: 1.27, elk: 1.27 };
export function drawDeerAbove(g, k, o) {
  if (o.calf) k *= 0.68;
  const ph = o.calm ? 0.12 : o.ph, t = o.calm ? 0 : o.time || 0;
  // it looks about as it walks, now one way, now the other
  const look = o.calm ? 0 : 0.2 * Math.sin(t * 0.37 + (o.i || 0) * 1.7) * Math.max(0, Math.sin(t * 0.21 + (o.i || 0)));
  const a = poseOf(o.kind, AT[o.kind], ph, 'walk', { bull: o.bull, look, time: t, i: o.i, breath: !o.calm });
  drawQuad(g, a, x => x * k, y => y * k, k);
}

// the fox from above, heading +x: loping, her body stretching and gathering, black legs reaching
// and pushing, the brush streaming behind and swaying, ears pricked. o: { ph, calm, time }
export function drawFoxAbove(g, k, o) {
  const ph = o.calm ? 0.3 : o.ph;
  const a = poseOf('redfox', 0.38, ph, 'gallop', { time: o.calm ? 0 : o.time || 0 });
  drawQuad(g, a, x => x * k, y => y * k, k);
}

// ptarmigan from above, heading +x: one sitting tight (a round white back, the black of its tail,
// now and then a turn of the head, a cock showing his red comb); one flying (white wings spread
// and beating, the tail fanned black). (slalombeast.js draws a bird heading +y: turned here.)
export function drawGrouseSittingAbove(g, k, o) {
  shadowAbove(g, k, 0.19, 0.12, 0.06, 0.05, 0.2);
  const t = o.calm ? 0 : o.time + o.i * 1.3;
  g.save(); g.rotate(-Math.PI / 2);
  drawBird(g, { K: BIRDS.ptarmigan, ground: true, flap: 0, turn: Math.sin(t * 0.7) > 0.6 ? 0.3 : 0, comb: !o.calm && (t % 5) < 0.6 }, k);
  g.restore();
}
export function drawGrouseFlyingAbove(g, k, o) {
  g.save(); g.rotate(-Math.PI / 2);
  drawBird(g, { K: BIRDS.ptarmigan, ground: false, flap: o.flap, flapping: 1 }, k);
  g.restore();
}

// A moose or elk knocked off its feet (slalomimpact.js), from above: down on its side, its legs
// out straight to one side (ls: +1 or -1 across its body), the flank it's lying on hidden, the
// upper one broad, the head and neck laid along the snow, a churned hollow of snow round it.
// kick: its legs paddling as it gets ready to scramble up (0 still to 1).
export function drawDeerDown(g, k, o) {
  const P = ABOVE[o.kind], ls = o.side || 1, kick = o.kick || 0, t = o.time || 0;
  if (o.calf) k *= 0.68;
  // the hollow it's made in the snow, and snow thrown up round it
  g.fillStyle = 'rgba(160,182,206,.35)'; g.beginPath(); g.ellipse(-0.1 * k, ls * 0.25 * k, 1.75 * k, 0.95 * k, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; g.beginPath(); g.arc(Math.cos(a) * 1.7 * k, (ls * 0.25 + Math.sin(a) * 0.95) * k, (0.09 + 0.05 * Math.sin(i * 2.3)) * k, 0, TAU); g.fill(); }
  // legs: out straight from its underside, a little bent, paddling as it tries to rise
  for (const [jx, q] of [[-0.82, 0], [-0.62, 0.5], [P.shX - 0.05, 0.25], [P.shX + 0.12, 0.75]]) {
    const pad = Math.sin(t * 9 + q * TAU) * 0.16 * kick;
    legAbove(g, k, [jx, ls * P.sh * 0.6], [jx + 0.18 + pad, ls * (P.sh + 0.85)], 0.15, 0.09, P.dark, P.hoof, false);
  }
  // the body, its upper flank toward you: broader than from above, lit along the back
  const R = P.rump, W = P.sh * 1.45;
  const bg = g.createLinearGradient(0, -ls * W * k, 0, ls * W * k);
  bg.addColorStop(0, P.lit); bg.addColorStop(0.55, P.coat); bg.addColorStop(1, P.dark);
  g.fillStyle = bg; g.beginPath();
  g.moveTo(R * k, 0);
  g.bezierCurveTo(R * k, -W * k, (P.shX + 0.3) * k, -W * k, (P.shX + 0.42) * k, 0);
  g.bezierCurveTo((P.shX + 0.3) * k, W * k, R * k, W * k, R * k, 0);
  g.fill();
  // its coat: fur swept back along it (as when it stands: slalombeast.js)
  { const n = 6, pts = Array.from({ length: n }, (_, i) => ({ x: P.shX + 0.3 - (P.shX + 0.3 - R - 0.1) * i / (n - 1), y: 0 })), ws = pts.map((_, i) => 2 * W * k * Math.sin((i + 0.6) / (n + 0.2) * Math.PI));
    g.save(); g.beginPath(); g.moveTo(R * k, 0); g.bezierCurveTo(R * k, -W * k, (P.shX + 0.3) * k, -W * k, (P.shX + 0.42) * k, 0); g.bezierCurveTo((P.shX + 0.3) * k, W * k, R * k, W * k, R * k, 0); g.clip();
    fur(g, pts, ws, x => x * k, y => y * k, k * 0.36, o.kind === 'elk' ? 'rgba(60,38,20,.35)' : 'rgba(20,12,6,.4)', o.kind === 'elk' ? 'rgba(244,222,180,.35)' : 'rgba(170,138,100,.32)', 7, 0.4, 0, n);
    g.restore(); }
  if (o.kind === 'elk') { g.fillStyle = P.patch; g.beginPath(); g.ellipse((R + 0.12) * k, 0, 0.16 * k, 0.24 * k, 0, 0, TAU); g.fill(); }
  // neck and head laid out on the snow, ahead and a little to its leg side
  g.fillStyle = P.coat; g.beginPath(); g.ellipse((P.shX + 0.55) * k, ls * 0.12 * k, 0.32 * k, 0.17 * k, ls * 0.3, 0, TAU); g.fill();
  g.save(); g.translate((P.shX + 0.85) * k, ls * 0.25 * k); g.rotate(ls * 0.4 + Math.sin(t * 3) * 0.08 * kick);
  g.fillStyle = o.kind === 'elk' ? '#6b4a2e' : '#2e2118'; g.beginPath(); g.ellipse(0.32 * k, 0, 0.38 * k, P.headW * 0.9 * k, 0, 0, TAU); g.fill();
  if (o.bull) { g.save(); g.scale(0.9, 0.7); antlersAbove(g, k, o.kind === 'elk'); g.restore(); }
  g.restore();
}
