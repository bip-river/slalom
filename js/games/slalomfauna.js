// The Open hill's animals, each on its own legs with its own gait: moose and elk walking across,
// the fox loping beside you, ptarmigan sitting tight and bursting up. (Jack, round 3 of the wild
// Open hill: "need more refined and polished appearance, movement, and behavior"; round 4: seen
// from above, as the skier and the grizzly are, the fox turned to run down the hill.)

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const SHADOW = 'rgba(110,135,165,';

// a foot's place through its cycle p (0..1): back along the snow while it bears weight (stance:
// the first `duty` of the cycle), then lifted and swung forward
function footAt(p, stride, lift, duty) {
  p = ((p % 1) + 1) % 1;
  if (p < duty) return [stride * (0.5 - p / duty), 0];
  const q = (p - duty) / (1 - duty);
  return [stride * (q - 0.5), -lift * Math.sin(q * Math.PI)];
}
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
  moose: { coat: '#4a3526', dark: '#241911', lit: '#86684c', leg: '#9c8f7b', hoof: '#2a211b', rump: -1.15, hip: 0.4, waist: 0.34, sh: 0.44, shX: 0.62, neck: 1.0, head: 0.8, headW: 0.24, stride: 0.5 },
  elk: { coat: '#a7804f', dark: '#5a3b22', lit: '#d2b083', leg: '#4a3322', hoof: '#1e1712', mane: '#5d3f27', patch: '#efe2c4', rump: -1.0, hip: 0.34, waist: 0.29, sh: 0.36, shX: 0.62, neck: 1.0, head: 0.7, headW: 0.21, stride: 0.46 },
};
// o: { kind, bull, calf, ph (gait cycles), calm, time, i }
export function drawDeerAbove(g, k, o) {
  const P = ABOVE[o.kind], elk = o.kind === 'elk';
  if (o.calf) k *= 0.68;
  const ph = o.calm ? 0.12 : o.ph;
  shadowAbove(g, k, 1.5, 0.5, 0.45, 0.6, 0.26);
  // legs: a walk, each foot in turn; they show past her flanks as they swing
  const legs = [[-0.82, -1, 0, true], [P.shX - 0.05, -1, 0.25], [-0.82, 1, 0.5, true], [P.shX - 0.05, 1, 0.75]];
  for (const [jx, sd, q, hind] of legs) {
    const f = footAt(ph + q, P.stride, 0.2, 0.62), lifted = f[1] < -0.02;
    legAbove(g, k, [jx, sd * (hind ? P.hip : P.sh) * 0.7], [jx + f[0] + (hind ? -0.04 : 0.04), sd * ((hind ? P.hip : P.sh) + 0.14 - f[1] * 0.4)], 0.17, 0.1, sd < 0 ? P.coat : P.dark, P.hoof, lifted);
  }
  // the body: haunches, a waist, the wide shoulders (and a moose's hump), lit along its upper flank
  const R = P.rump, body = () => {
    g.beginPath();
    g.moveTo(R * k, 0);
    g.bezierCurveTo(R * k, -P.hip * 1.1 * k, (R + 0.3) * k, -P.hip * k, -0.55 * k, -P.waist * k);
    g.bezierCurveTo(0 * k, -P.waist * 0.98 * k, 0.2 * k, -P.sh * k, P.shX * k, -P.sh * 0.95 * k);
    g.bezierCurveTo((P.shX + 0.3) * k, -P.sh * 0.85 * k, (P.shX + 0.4) * k, -0.2 * k, (P.shX + 0.42) * k, 0);
    g.bezierCurveTo((P.shX + 0.4) * k, 0.2 * k, (P.shX + 0.3) * k, P.sh * 0.85 * k, P.shX * k, P.sh * 0.95 * k);
    g.bezierCurveTo(0.2 * k, P.sh * k, 0 * k, P.waist * 0.98 * k, -0.55 * k, P.waist * k);
    g.bezierCurveTo((R + 0.3) * k, P.hip * k, R * k, P.hip * 1.1 * k, R * k, 0);
    g.closePath();
  };
  const bg = g.createLinearGradient(0, -P.sh * k, 0, P.sh * k);
  bg.addColorStop(0, P.lit); bg.addColorStop(0.45, P.coat); bg.addColorStop(1, P.dark);
  g.fillStyle = bg; body(); g.fill();
  g.save(); body(); g.clip();
  if (elk) {
    // the pale rump patch, the dark mane over the shoulders
    const rg = g.createRadialGradient((R + 0.08) * k, 0, 0, (R + 0.08) * k, 0, 0.3 * k);
    rg.addColorStop(0, P.patch); rg.addColorStop(0.6, P.patch); rg.addColorStop(1, 'rgba(239,226,196,0)');
    g.fillStyle = rg; g.fillRect((R - 0.1) * k, -0.5 * k, 0.7 * k, k);
    const mg = g.createLinearGradient(0.1 * k, 0, (P.shX + 0.4) * k, 0); mg.addColorStop(0, 'rgba(93,63,39,0)'); mg.addColorStop(0.5, P.mane); mg.addColorStop(1, P.mane);
    g.fillStyle = mg; g.fillRect(0.1 * k, -0.5 * k, 1.1 * k, k);
  } else {
    // the hump over the withers, a sheen on it
    const hg = g.createRadialGradient(0.45 * k, -0.08 * k, 0, 0.45 * k, 0, 0.45 * k);
    hg.addColorStop(0, 'rgba(170,140,105,.45)'); hg.addColorStop(1, 'rgba(170,140,105,0)');
    g.fillStyle = hg; g.fillRect(-0.1 * k, -0.5 * k, 1.1 * k, k);
  }
  // the spine, a faint lit ridge
  g.strokeStyle = 'rgba(255,235,205,.14)'; g.lineWidth = 0.06 * k; g.beginPath(); g.moveTo((R + 0.15) * k, -0.04 * k); g.quadraticCurveTo(0, -0.07 * k, (P.shX + 0.25) * k, -0.05 * k); g.stroke();
  g.restore();
  g.fillStyle = elk ? '#d9c6a0' : P.dark; g.beginPath(); g.ellipse((R - 0.04) * k, 0, 0.08 * k, 0.06 * k, 0, 0, TAU); g.fill();   // the tail
  // neck and head, nodding forward and back with each step
  const nod = o.calm ? 0 : Math.sin(ph * TAU * 2) * 0.04, hx = P.shX + 0.3 + nod;
  const ng = g.createLinearGradient(0, -0.2 * k, 0, 0.2 * k); ng.addColorStop(0, elk ? '#7a5637' : P.lit); ng.addColorStop(1, elk ? P.mane : P.dark);
  g.fillStyle = ng; g.beginPath(); g.ellipse((hx + 0.18) * k, 0, 0.3 * k, (elk ? 0.17 : 0.2) * k, 0, 0, TAU); g.fill();
  g.save(); g.translate((hx + 0.35) * k, 0);
  const L = P.head, W = P.headW;
  // ears, out to each side, flicking now and then
  for (const sd of [-1, 1]) {
    const fl = o.calm ? 0 : Math.max(0, Math.sin((o.time || 0) * 1.3 + (o.i || 0) * 2 + sd)) ** 10 * 0.5;
    g.save(); g.translate(0.08 * k, sd * W * 0.8 * k); g.rotate(sd * (1.9 - fl));
    g.fillStyle = elk ? '#6b4a2e' : '#3c2b1f'; g.beginPath(); g.ellipse(0.13 * k, 0, 0.15 * k, 0.055 * k, 0, 0, TAU); g.fill();
    g.restore();
  }
  // the head: broad at the brow, the long muzzle (a moose's heavy, overhanging nose)
  const hg = g.createLinearGradient(0, -W * k, 0, W * k); hg.addColorStop(0, elk ? '#8a6542' : '#6a5038'); hg.addColorStop(1, elk ? '#4a321f' : '#22170f');
  g.fillStyle = hg; g.beginPath();
  g.moveTo(-0.05 * k, -W * k); g.quadraticCurveTo(L * 0.6 * k, -W * 0.95 * k, L * k, -W * (elk ? 0.45 : 0.75) * k);
  g.quadraticCurveTo((L + 0.07) * k, 0, L * k, W * (elk ? 0.45 : 0.75) * k);
  g.quadraticCurveTo(L * 0.6 * k, W * 0.95 * k, -0.05 * k, W * k); g.quadraticCurveTo(-0.12 * k, 0, -0.05 * k, -W * k); g.fill();
  g.fillStyle = 'rgba(255,240,215,.16)'; g.beginPath(); g.ellipse(0.2 * k, -W * 0.45 * k, 0.22 * k, 0.05 * k, 0, 0, TAU); g.fill();
  g.fillStyle = '#100b08'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(0.18 * k, sd * W * 0.85 * k, 0.03 * k, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(20,14,10,.8)'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse((L - 0.03) * k, sd * W * 0.3 * k, 0.03 * k, 0.02 * k, 0, 0, TAU); g.fill(); }
  if (o.bull) antlersAbove(g, k, elk);
  g.restore();
  // breath in the cold, ahead of the nose
  if (!o.calm) { const b = ((o.time || 0) * 0.55 + (o.i || 0) * 0.37) % 1; g.fillStyle = `rgba(244,247,252,${0.5 * (1 - b) * Math.min(1, b * 6)})`; g.beginPath(); g.arc((hx + 0.35 + L + 0.15 + b * 0.5) * k, 0, (0.08 + b * 0.22) * k, 0, TAU); g.fill(); }
}
function antlersAbove(g, k, elk) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const sd of [-1, 1]) {
    if (elk) {
      // the beams sweep up and back over the neck, out a little to each side, tines forward
      g.strokeStyle = '#e4d6b8'; g.lineWidth = 0.06 * k;
      g.beginPath(); g.moveTo(0.05 * k, sd * 0.1 * k); g.quadraticCurveTo(-0.15 * k, sd * 0.5 * k, -0.85 * k, sd * 0.42 * k); g.stroke();
      g.lineWidth = 0.04 * k; g.beginPath();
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
      g.strokeStyle = 'rgba(255,250,235,.55)'; g.lineWidth = 0.02 * k; g.beginPath(); g.moveTo(0.02 * k, sd * 0.3 * k); g.lineTo(-0.3 * k, sd * 0.66 * k); g.stroke();
    }
  }
}

// the fox from above, heading +x: a slim body stretching and gathering at a lope, black legs
// reaching and pushing, the brush streaming behind and swaying, ears pricked. o: { ph, calm }
export function drawFoxAbove(g, k, o) {
  const ph = o.calm ? 0.3 : o.ph, p = ((ph % 1) + 1) % 1, st = Math.sin(p * TAU) * 0.05;
  const C = { coat: '#d4692b', lit: '#f09a5c', dark: '#a0441a', sock: '#1d1512', white: '#f7f2e8' };
  shadowAbove(g, k, 0.6, 0.16, 0.12, 0.16, 0.24);
  for (const [jx, sd, q, hind] of [[-0.25, -1, 0, true], [-0.25, 1, 0.1, true], [0.28, -1, 0.45], [0.28, 1, 0.55]]) {
    const f = footAt(p + q, 0.36, 0.12, 0.42), lifted = f[1] < -0.02;
    legAbove(g, k, [jx, sd * 0.06], [jx + f[0] * (1 + Math.abs(st) * 4), sd * (0.11 - f[1] * 0.2)], 0.055, 0.035, C.sock, C.sock, lifted);
  }
  // the brush
  const sw = o.calm ? 0 : Math.sin(p * TAU * 0.5 + 0.3) * 0.12;
  g.save(); g.translate(-0.34 * k, 0); g.rotate(sw);
  const tg = g.createLinearGradient(0, 0, -0.55 * k, 0); tg.addColorStop(0, C.coat); tg.addColorStop(0.72, '#c25a22'); tg.addColorStop(0.75, C.white); tg.addColorStop(1, C.white);
  g.fillStyle = tg; g.beginPath(); g.moveTo(0.04 * k, -0.05 * k); g.bezierCurveTo(-0.2 * k, -0.13 * k, -0.5 * k, -0.1 * k, -0.6 * k, 0); g.bezierCurveTo(-0.5 * k, 0.1 * k, -0.2 * k, 0.13 * k, 0.04 * k, 0.05 * k); g.closePath(); g.fill();
  g.restore();
  // body
  const L = 0.36 + st;
  const bg = g.createLinearGradient(0, -0.12 * k, 0, 0.12 * k); bg.addColorStop(0, C.lit); bg.addColorStop(0.5, C.coat); bg.addColorStop(1, C.dark);
  g.fillStyle = bg; g.beginPath(); g.ellipse(0, 0, L * k, 0.11 * k, 0, 0, TAU); g.fill();
  // head: a wedge, white cheeks, black-backed ears, dark nose
  g.save(); g.translate((L + 0.02) * k, 0);
  g.fillStyle = C.coat; g.beginPath(); g.moveTo(-0.04 * k, -0.1 * k); g.quadraticCurveTo(0.12 * k, -0.09 * k, 0.26 * k, 0); g.quadraticCurveTo(0.12 * k, 0.09 * k, -0.04 * k, 0.1 * k); g.closePath(); g.fill();
  g.fillStyle = C.white; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(0.1 * k, sd * 0.065 * k, 0.07 * k, 0.025 * k, sd * 0.25, 0, TAU); g.fill(); }
  g.fillStyle = C.sock; g.beginPath(); g.arc(0.26 * k, 0, 0.018 * k, 0, TAU); g.fill();
  for (const sd of [-1, 1]) { g.fillStyle = C.sock; g.beginPath(); g.moveTo(0.0, sd * 0.05 * k); g.lineTo(-0.05 * k, sd * 0.15 * k); g.lineTo(0.05 * k, sd * 0.08 * k); g.closePath(); g.fill(); }
  g.restore();
}

// ptarmigan from above: one sitting tight (a round white back, the black of its tail, a dark eye
// each side); one flying (white wings spread and beating, the tail fanned black)
export function drawGrouseSittingAbove(g, k, o) {
  shadowAbove(g, k, 0.17, 0.11, 0.06, 0.05, 0.2);
  const bg = g.createRadialGradient(-0.04 * k, -0.04 * k, 0, 0, 0, 0.2 * k); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#dfe6ef');
  g.fillStyle = bg; g.beginPath(); g.ellipse(0, 0, 0.18 * k, 0.12 * k, 0, 0, TAU); g.fill();
  g.fillStyle = '#1a1a1a'; g.beginPath(); g.ellipse(-0.175 * k, 0, 0.022 * k, 0.045 * k, 0, 0, TAU); g.fill();
  const t = o.calm ? 0 : o.time + o.i * 1.3, turn = Math.sin(t * 0.7) > 0.6 ? 0.25 : 0;
  g.save(); g.translate(0.15 * k, 0); g.rotate(turn);
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 0.075 * k, 0, TAU); g.fill();
  g.fillStyle = '#121212'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(0.03 * k, sd * 0.055 * k, 0.009 * k, 0, TAU); g.fill(); }
  if (!o.calm && (t % 5) < 0.6) { g.fillStyle = '#d8322a'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(0.02 * k, sd * 0.062 * k, 0.025 * k, 0.01 * k, 0, 0, TAU); g.fill(); } }
  g.fillStyle = '#2a2a2a'; g.beginPath(); g.moveTo(0.07 * k, -0.015 * k); g.lineTo(0.1 * k, 0); g.lineTo(0.07 * k, 0.015 * k); g.fill();
  g.restore();
}
export function drawGrouseFlyingAbove(g, k, o) {
  const f = o.flap, open = 0.25 + 0.75 * Math.abs(Math.cos(f * TAU));   // (wings seen spread, then swept down past the body)
  g.fillStyle = '#1b1b1b'; g.beginPath(); g.moveTo(-0.16 * k, 0); g.lineTo(-0.3 * k, -0.08 * k); g.quadraticCurveTo(-0.34 * k, 0, -0.3 * k, 0.08 * k); g.closePath(); g.fill();
  for (const sd of [-1, 1]) {
    const span = 0.42 * open;
    g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(120,135,160,.5)'; g.lineWidth = 0.01 * k;
    g.beginPath(); g.moveTo(0.06 * k, sd * 0.05 * k);
    g.quadraticCurveTo(0.12 * k, sd * (0.05 + span * 0.7) * k, 0.0 * k, sd * (0.05 + span) * k);
    for (let i = 0; i < 4; i++) g.lineTo((-0.04 - i * 0.035) * k, sd * (0.05 + span - (i % 2 ? 0.03 : 0) - i * 0.02) * k);
    g.quadraticCurveTo(-0.14 * k, sd * (0.05 + span * 0.35) * k, -0.08 * k, sd * 0.05 * k); g.closePath(); g.fill(); g.stroke();
  }
  const bg = g.createLinearGradient(0, -0.08 * k, 0, 0.08 * k); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#d9e1ec');
  g.fillStyle = bg; g.beginPath(); g.ellipse(0, 0, 0.18 * k, 0.075 * k, 0, 0, TAU); g.fill();
  g.beginPath(); g.arc(0.17 * k, 0, 0.06 * k, 0, TAU); g.fill();
  g.fillStyle = '#121212'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(0.19 * k, sd * 0.04 * k, 0.011 * k, 0, TAU); g.fill(); }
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
  if (o.kind === 'elk') { g.fillStyle = P.patch; g.beginPath(); g.ellipse((R + 0.12) * k, 0, 0.16 * k, 0.24 * k, 0, 0, TAU); g.fill(); }
  // neck and head laid out on the snow, ahead and a little to its leg side
  g.fillStyle = P.coat; g.beginPath(); g.ellipse((P.shX + 0.55) * k, ls * 0.12 * k, 0.32 * k, 0.17 * k, ls * 0.3, 0, TAU); g.fill();
  g.save(); g.translate((P.shX + 0.85) * k, ls * 0.25 * k); g.rotate(ls * 0.4 + Math.sin(t * 3) * 0.08 * kick);
  g.fillStyle = o.kind === 'elk' ? '#6b4a2e' : '#2e2118'; g.beginPath(); g.ellipse(0.32 * k, 0, 0.38 * k, P.headW * 0.9 * k, 0, 0, TAU); g.fill();
  if (o.bull) { g.save(); g.scale(0.9, 0.7); antlersAbove(g, k, o.kind === 'elk'); g.restore(); }
  g.restore();
}
