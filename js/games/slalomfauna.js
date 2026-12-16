// The Open hill's animals, drawn standing up as the trees and the flags are (seen from the side,
// a little from above), each on its own legs with its own gait: moose and elk walking across, the
// fox loping beside you, ptarmigan sitting tight and bursting up. (Jack, round 3 of the wild Open
// hill: "need more refined and polished appearance, movement, and behavior.")
//
// Every animal is drawn about (0, 0), the point on the snow under its middle, facing +x (the
// caller flips it), in metres times k (px per metre). Light comes from the upper left, as for the
// trees: backs and the tops of heads catch it, bellies and the far legs sit in shade, and each casts
// a soft shadow down and to the right.

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const SHADOW = 'rgba(110,135,165,';

// One leg: from its joint J (on the body) to its foot F, bending at the knee to the side `bend`
// (+1: the knee ahead of the line, as a hind leg's stifle; -1: behind it, as a foreleg folds).
function knee(jx, jy, fx, fy, a, b, bend) {
  const dx = fx - jx, dy = fy - jy, d = Math.min(Math.hypot(dx, dy), (a + b) * 0.999), base = Math.atan2(dy, dx);
  const off = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d || 1))));
  // pick the knee whose x lies to the `bend` side of the leg's line
  const k1 = [jx + a * Math.cos(base + off), jy + a * Math.sin(base + off)], k2 = [jx + a * Math.cos(base - off), jy + a * Math.sin(base - off)];
  const side = p => (p[0] - jx) * dy - (p[1] - jy) * dx;
  return (side(k1) < 0) === (bend > 0) ? k1 : k2;
}
function limb(g, k, J, K, F, w1, w2, w3, c1, c2, foot) {
  // a tapered leg: thick at the joint it hangs from, narrowing to the knee and on to the foot,
  // its outline smooth through the knee; the lower leg its own colour from just above the knee
  const side = (A, B, w) => { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; return [-dy / l * w / 2, dx / l * w / 2]; };
  const seg = (A, B, wa, wb, c) => {
    const na = side(A, B, wa), nb = side(A, B, wb);
    g.fillStyle = c; g.beginPath();
    g.moveTo((A[0] + na[0]) * k, (A[1] + na[1]) * k); g.lineTo((B[0] + nb[0]) * k, (B[1] + nb[1]) * k);
    g.lineTo((B[0] - nb[0]) * k, (B[1] - nb[1]) * k); g.lineTo((A[0] - na[0]) * k, (A[1] - na[1]) * k); g.closePath(); g.fill();
    g.beginPath(); g.arc(A[0] * k, A[1] * k, wa / 2 * k, 0, TAU); g.fill();
    g.beginPath(); g.arc(B[0] * k, B[1] * k, wb / 2 * k, 0, TAU); g.fill();
  };
  seg(J, K, w1, w2 * 1.15, c1);
  seg(K, F, w2, w3, c2);
  if (foot) {
    // the hoof (or paw): a little wedge on the snow, toe ahead
    g.fillStyle = foot; g.beginPath();
    g.moveTo((F[0] - w3 * 0.55) * k, (F[1] - w3 * 0.5) * k); g.lineTo((F[0] + w3 * 0.45) * k, (F[1] - w3 * 0.35) * k);
    g.lineTo((F[0] + w3 * 0.95) * k, (F[1] + w3 * 0.35) * k); g.lineTo((F[0] - w3 * 0.55) * k, (F[1] + w3 * 0.35) * k); g.closePath(); g.fill();
  }
}
// a foot's place through its cycle p (0..1): back along the snow while it bears weight (stance:
// the first `duty` of the cycle), then lifted and swung forward
function footAt(p, stride, lift, duty) {
  p = ((p % 1) + 1) % 1;
  if (p < duty) return [stride * (0.5 - p / duty), 0];
  const q = (p - duty) / (1 - duty);
  return [stride * (q - 0.5), -lift * Math.sin(q * Math.PI)];
}
// colour helpers: a hex darkened (the far side's legs) or lightened (the lit back)
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255, to = f < 0 ? 0 : 255, t = Math.abs(f);
  return `rgb(${Math.round(mix(r, to, t))},${Math.round(mix(gg, to, t))},${Math.round(mix(b, to, t))})`;
}
function groundShadow(g, k, x0, x1, a = 0.3) {
  const cx = (x0 + x1) / 2 + 0.35, rx = (x1 - x0) / 2 + 0.25;
  const sg = g.createRadialGradient(cx * k, 0.12 * k, 0, cx * k, 0.12 * k, rx * k);
  sg.addColorStop(0, SHADOW + a + ')'); sg.addColorStop(0.7, SHADOW + a * 0.6 + ')'); sg.addColorStop(1, SHADOW + '0)');
  g.save(); g.scale(1, 0.28); g.fillStyle = sg; g.beginPath(); g.arc(cx * k, 0.12 * k / 0.28, rx * k, 0, TAU); g.fill(); g.restore();
}

// ---------- moose and elk ----------
// The body plans, in metres (x ahead, y up as negative): the back from rump to withers, the belly,
// the joints the legs hang from, the neck and head. A moose stands tall and short-bodied, its
// withers a hump, its legs long and pale, a heavy overhanging muzzle and a bell under the throat;
// an elk is longer and finer, tan with a dark neck and mane and a pale rump, its legs dark.
const DEER_PLAN = {
  moose: {
    coat: '#4a3526', dark: '#271b13', lit: '#7d6047', leg: '#b3a48d', legDark: '#7c705f', hoof: '#2a211b',
    rump: [-1.05, -1.6], withers: [0.45, -2.08], chest: [0.98, -1.4], belly: [-0.15, -1.02],
    hind: [-0.72, -1.12], fore: [0.6, -1.1], legA: 0.56, legB: 0.62, foreA: 0.52, foreB: 0.6, stride: 0.44, lift: 0.18,
    neck: [0.92, -1.78], head: [1.42, -1.66], tilt: 0.72, headLen: 0.8,
  },
  elk: {
    coat: '#a7804f', dark: '#5a3b22', lit: '#cfab7e', leg: '#4a3322', legDark: '#33231a', hoof: '#1e1712', rumpPatch: '#eedfc0', mane: '#5d3f27',
    rump: [-0.98, -1.42], withers: [0.55, -1.56], chest: [0.98, -1.12], belly: [-0.15, -0.86],
    hind: [-0.68, -0.95], fore: [0.65, -0.92], legA: 0.48, legB: 0.52, foreA: 0.44, foreB: 0.5, stride: 0.42, lift: 0.15,
    neck: [0.98, -1.42], head: [1.38, -1.84], tilt: 0.8, headLen: 0.6,
  },
};

// o: { kind 'moose'|'elk', bull, calf, ph (gait cycles walked), calm, time, i, breath }
export function drawDeer(g, k, o) {
  const P = DEER_PLAN[o.kind], elk = o.kind === 'elk';
  if (o.calf) k *= 0.68;
  const ph = o.calm ? 0.12 : o.ph, bob = o.calm ? 0 : Math.cos(ph * TAU * 2) * 0.035;
  // (a walk: each foot in turn, hind then fore on one side, then the other)
  const legs = [
    { j: P.hind, p: ph, far: true, hind: true }, { j: P.fore, p: ph + 0.25, far: true },
    { j: P.hind, p: ph + 0.5, hind: true }, { j: P.fore, p: ph + 0.75 },
  ];
  groundShadow(g, k, P.rump[0] - 0.1, P.head[0] + 0.3, 0.32);
  g.save(); g.translate(0, bob * k);
  const leg = (L, near) => {
    const f = footAt(L.p, P.stride, P.lift, 0.62), J = [L.j[0] + (near ? 0 : 0.12), L.j[1]];
    const F = [J[0] + f[0] + (L.hind ? 0.06 : 0), f[1] - bob];
    const K = L.hind ? knee(J[0], J[1], F[0], F[1], P.legA, P.legB, -1) : knee(J[0], J[1], F[0], F[1], P.foreA, P.foreB, 1);
    const c1 = near ? P.coat : shade(P.coat, -0.35), c2 = near ? P.leg : P.legDark;
    limb(g, k, J, K, F, L.hind ? (elk ? 0.3 : 0.34) : (elk ? 0.22 : 0.25), elk ? 0.11 : 0.12, elk ? 0.08 : 0.09, c1, c2, P.hoof);
  };
  for (const L of legs.filter(l => l.far)) leg(L, false);
  // the body
  const [rx, ry] = P.rump, [wx, wy] = P.withers, [cx, cy] = P.chest, [bx, by] = P.belly;
  const bodyPath = () => {
    g.beginPath();
    g.moveTo(rx * k, (ry + 0.08) * k);
    g.bezierCurveTo((rx + 0.12) * k, (ry - 0.1) * k, (wx - 0.7) * k, (wy + 0.2) * k, wx * k, wy * k);   // the back, rising to the withers
    g.bezierCurveTo((wx + 0.3) * k, (wy - 0.04) * k, (cx + 0.05) * k, (cy - 0.35) * k, cx * k, cy * k);   // over the shoulder to the chest
    g.bezierCurveTo((cx - 0.05) * k, (by + 0.02) * k, (bx + 0.6) * k, (by + 0.06) * k, bx * k, by * k);   // under the chest to the belly
    g.bezierCurveTo((bx - 0.5) * k, (by - 0.02) * k, (rx + 0.25) * k, (by - 0.05) * k, (rx + 0.08) * k, (ry + 0.45) * k);   // up the flank
    g.bezierCurveTo((rx - 0.1) * k, (ry + 0.35) * k, (rx - 0.12) * k, (ry + 0.1) * k, rx * k, (ry + 0.08) * k);   // round the rump
    g.closePath();
  };
  const bg = g.createLinearGradient(0, wy * k, 0, by * k);
  bg.addColorStop(0, P.lit); bg.addColorStop(0.35, P.coat); bg.addColorStop(1, P.dark);
  g.fillStyle = bg; bodyPath(); g.fill();
  g.save(); bodyPath(); g.clip();
  if (elk) {
    // the pale rump patch and the dark mane down the neck and shoulders
    const rg = g.createRadialGradient((rx + 0.15) * k, (ry + 0.25) * k, 0, (rx + 0.15) * k, (ry + 0.25) * k, 0.5 * k);
    rg.addColorStop(0, P.rumpPatch); rg.addColorStop(0.6, P.rumpPatch); rg.addColorStop(1, 'rgba(238,223,192,0)');
    g.fillStyle = rg; g.fillRect((rx - 0.2) * k, (ry - 0.3) * k, 0.9 * k, 1.1 * k);
    const mg = g.createLinearGradient((wx - 0.3) * k, 0, (cx + 0.1) * k, 0);
    mg.addColorStop(0, 'rgba(93,63,39,0)'); mg.addColorStop(0.45, P.mane); mg.addColorStop(1, P.mane);
    g.fillStyle = mg; g.fillRect((wx - 0.3) * k, (wy - 0.2) * k, 1.2 * k, 1.2 * k);
  } else {
    // a sheen along the hump, the flank's long shadow
    g.fillStyle = 'rgba(160,130,100,.28)'; g.beginPath(); g.ellipse((wx - 0.35) * k, (wy + 0.16) * k, 0.7 * k, 0.12 * k, -0.15, 0, TAU); g.fill();
  }
  // the near side's ribs in shadow, low; the near haunch's round, lit
  g.fillStyle = 'rgba(0,0,0,.13)'; g.beginPath(); g.ellipse((bx - 0.1) * k, (by - 0.04) * k, 0.8 * k, 0.16 * k, 0, 0, TAU); g.fill();
  g.restore();
  // the tail, a short flick
  g.fillStyle = elk ? '#d9c6a0' : P.dark; g.beginPath(); g.ellipse((rx + 0.01) * k, (ry + 0.16) * k, 0.045 * k, 0.11 * k, 0.25, 0, TAU); g.fill();
  for (const L of legs.filter(l => !l.far)) leg(L, true);
  // the neck, and the head on it, nodding with each step
  const nod = o.calm ? 0 : Math.sin(ph * TAU * 2 + 0.6) * 0.05;
  const [nx, ny] = P.neck;
  g.save(); g.translate(nx * k, ny * k); g.rotate(nod);
  const hx = P.head[0] - nx, hy = P.head[1] - ny;
  // neck: from the withers and chest up to the head
  const ng = g.createLinearGradient(0, -0.3 * k, 0, 0.45 * k); ng.addColorStop(0, elk ? '#6b4a2e' : P.lit); ng.addColorStop(0.5, elk ? P.mane : P.coat); ng.addColorStop(1, P.dark);
  g.fillStyle = ng; g.beginPath();
  g.moveTo((wx - nx - 0.15) * k, (wy - ny + 0.02) * k);
  g.quadraticCurveTo((hx * 0.45) * k, (hy - 0.25) * k, (hx - 0.05) * k, (hy - 0.18) * k);
  g.lineTo((hx + 0.08) * k, (hy + 0.2) * k);
  g.quadraticCurveTo((hx * 0.5) * k, (hy * 0.4 + 0.45) * k, (cx - nx - 0.05) * k, (cy - ny + 0.12) * k);
  g.closePath(); g.fill();
  if (!elk) {
    // the bell: a flap of skin swinging under the throat
    const sw = o.calm ? 0 : Math.sin(ph * TAU * 2) * 0.05;
    g.fillStyle = P.dark; g.beginPath(); g.moveTo((hx - 0.25) * k, (hy + 0.15) * k); g.quadraticCurveTo((hx - 0.3 + sw) * k, (hy + 0.55) * k, (hx - 0.2 + sw) * k, (hy + 0.62) * k); g.quadraticCurveTo((hx - 0.1) * k, (hy + 0.4) * k, (hx + 0.02) * k, (hy + 0.18) * k); g.fill();
  }
  // the head
  g.save(); g.translate(hx * k, hy * k); g.rotate(P.tilt);
  const L = P.headLen, hg = g.createLinearGradient(0, -0.2 * k, 0, 0.2 * k);
  hg.addColorStop(0, elk ? '#7a5637' : '#5c4433'); hg.addColorStop(1, elk ? '#4a321f' : '#2a1d14');
  g.fillStyle = hg; g.beginPath();
  if (elk) {
    g.moveTo(-0.12 * k, -0.17 * k); g.quadraticCurveTo(0.3 * k, -0.2 * k, (L - 0.05) * k, -0.08 * k); g.quadraticCurveTo((L + 0.03) * k, 0, (L - 0.04) * k, 0.07 * k);
    g.quadraticCurveTo(0.35 * k, 0.12 * k, -0.06 * k, 0.17 * k); g.quadraticCurveTo(-0.2 * k, 0, -0.12 * k, -0.17 * k);
  } else {
    // a long head, the muzzle broad and drooping over the chin
    g.moveTo(-0.14 * k, -0.2 * k); g.quadraticCurveTo(0.35 * k, -0.24 * k, (L - 0.12) * k, -0.13 * k); g.quadraticCurveTo((L + 0.08) * k, -0.08 * k, (L + 0.05) * k, 0.1 * k);
    g.quadraticCurveTo((L - 0.02) * k, 0.2 * k, (L - 0.2) * k, 0.14 * k); g.quadraticCurveTo(0.3 * k, 0.15 * k, -0.08 * k, 0.2 * k); g.quadraticCurveTo(-0.24 * k, 0, -0.14 * k, -0.2 * k);
  }
  g.fill();
  g.fillStyle = 'rgba(255,235,210,.14)'; g.beginPath(); g.ellipse(0.25 * k, -0.12 * k, 0.3 * k, 0.05 * k, 0, 0, TAU); g.fill();   // the lit brow
  if (elk) { g.fillStyle = '#2a1d14'; g.beginPath(); g.ellipse((L - 0.04) * k, 0.01 * k, 0.05 * k, 0.04 * k, 0, 0, TAU); g.fill(); }
  else { g.fillStyle = '#1a120d'; g.beginPath(); g.ellipse((L - 0.02) * k, 0.02 * k, 0.05 * k, 0.03 * k, 0.4, 0, TAU); g.fill(); }
  // eye, with a glint
  g.fillStyle = '#0f0b09'; g.beginPath(); g.arc(0.12 * k, -0.07 * k, 0.04 * k, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(0.13 * k, -0.08 * k, 0.012 * k, 0, TAU); g.fill();
  // the ear, flicking now and then
  const fl = o.calm ? 0 : Math.max(0, Math.sin((o.time || 0) * 1.3 + (o.i || 0) * 2)) ** 10 * 0.6;
  g.save(); g.translate(-0.08 * k, -0.17 * k); g.rotate(-1.9 + fl);
  g.fillStyle = elk ? '#6b4a2e' : '#3c2b1f'; g.beginPath(); g.ellipse(0.18 * k, 0, 0.2 * k, 0.065 * k, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(230,205,170,.35)'; g.beginPath(); g.ellipse(0.2 * k, 0.01 * k, 0.12 * k, 0.03 * k, 0, 0, TAU); g.fill();
  g.restore();
  if (o.bull) { g.save(); g.translate(-0.05 * k, -0.18 * k); g.rotate(-P.tilt - nod); antlers(g, k, elk); g.restore(); }
  g.restore();
  g.restore();
  // breath in the cold, from the nose
  if (!o.calm && o.breath !== false) {
    const b = ((o.time || 0) * 0.55 + (o.i || 0) * 0.37) % 1, c = Math.cos(P.tilt + nod), s = Math.sin(P.tilt + nod);
    const ex = P.head[0] + c * P.headLen + 0.1 + b * 0.5, ey = P.head[1] + s * P.headLen + 0.05 - b * 0.12;
    g.fillStyle = `rgba(244,247,252,${0.5 * (1 - b) * Math.min(1, b * 6)})`; g.beginPath(); g.arc(ex * k, ey * k, (0.08 + b * 0.25) * k, 0, TAU); g.fill();
  }
  g.restore();
}
// (drawn from the crown, upright: x ahead, y up as negative)
function antlers(g, k, elk) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (elk) {
    // a long beam sweeping up and back over the shoulders, its tines rising forward off it; the
    // far one a little behind and darker
    for (const far of [true, false]) {
      const o = far ? -0.1 : 0, c = far ? '#a8936e' : '#e4d6b8';
      const B = t => { const q = 1 - t; return [2 * q * t * -0.25 + t * t * (-1.05 + o), 2 * q * t * (-0.6) + t * t * (-0.82)]; };
      g.strokeStyle = c; g.lineWidth = 0.065 * k;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-0.25 * k, -0.6 * k, (-1.05 + o) * k, -0.82 * k); g.stroke();
      g.lineWidth = 0.045 * k; g.beginPath();
      for (const [t, len, up] of [[0.1, 0.34, 0.05], [0.3, 0.4, 0.2], [0.52, 0.36, 0.3], [0.72, 0.3, 0.32], [0.9, 0.22, 0.3]]) {
        const [x, y] = B(t);
        g.moveTo(x * k, y * k); g.quadraticCurveTo((x + len * 0.6) * k, (y - up * 0.2) * k, (x + len * 0.8) * k, (y - up) * k);
      }
      g.stroke();
    }
  } else {
    // the palms: broad scoops rising out to the side and back, fingered along the top; the far
    // palm behind, darker
    for (const far of [true, false]) {
      const o = far ? 0.12 : 0, d = far ? -0.06 : 0;
      const ag = g.createLinearGradient(0, -0.75 * k, 0, 0);
      ag.addColorStop(0, far ? '#a99572' : '#efe2c3'); ag.addColorStop(1, far ? '#8a7656' : '#c4ad84');
      g.fillStyle = ag; g.strokeStyle = far ? 'rgba(90,72,48,.5)' : 'rgba(120,96,64,.55)'; g.lineWidth = 0.022 * k;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo((-0.18 + d) * k, (-0.08 - o) * k, (-0.42 + d) * k, (-0.2 - o) * k);   // the beam, out from the skull
      g.quadraticCurveTo((-0.85 + d) * k, (-0.26 - o) * k, (-0.95 + d) * k, (-0.44 - o) * k);   // the palm's back edge
      // fingers along the top, back to front
      const pts = [[-0.98, -0.6], [-0.86, -0.56], [-0.82, -0.72], [-0.68, -0.6], [-0.6, -0.76], [-0.46, -0.62], [-0.36, -0.74], [-0.24, -0.58], [-0.12, -0.66], [-0.06, -0.46]];
      for (const [x, y] of pts) g.lineTo((x + d) * k, (y - o) * k);
      g.quadraticCurveTo((0.06 + d) * k, (-0.34 - o) * k, (0.1 + d) * k, (-0.24 - o) * k);   // the brow tines, forward
      g.quadraticCurveTo((-0.1 + d) * k, (-0.3 - o) * k, (-0.18 + d) * k, (-0.2 - o) * k);
      g.quadraticCurveTo((-0.08 + d) * k, (-0.06 - o * 0.5) * k, 0, 0);
      g.closePath(); g.fill(); g.stroke();
      if (!far) { g.strokeStyle = 'rgba(255,250,235,.6)'; g.lineWidth = 0.025 * k; g.beginPath(); g.moveTo(-0.86 * k, -0.48 * k); g.quadraticCurveTo(-0.5 * k, -0.58 * k, -0.08 * k, -0.52 * k); g.stroke(); }
    }
  }
}
// gait cycles a deer walks covering `d` metres (its feet planted while they bear weight)
export const deerCycles = (kind, d) => d / (DEER_PLAN[kind].stride / 0.62);   // (stance is .62 of a cycle)

// ---------- the fox ----------
// A red fox at a lope: a rocking canter, the brush streaming. o: { ph (cycles), calm, time, run 0..1 }
export function drawFox(g, k, o) {
  const ph = o.calm ? 0.3 : o.ph, p = ((ph % 1) + 1) % 1;
  // (the canter: the body stretches and gathers, rising and dipping once a stride)
  const reach = Math.sin(p * TAU), rise = o.calm ? 0 : Math.max(0, Math.sin(p * TAU + 0.6)) * 0.05;
  const C = { coat: '#d4692b', lit: '#ee9150', dark: '#9c4118', sock: '#211814', white: '#f7f2e8' };
  groundShadow(g, k, -0.75, 0.75, 0.26);
  g.save(); g.translate(0, -rise * k);
  const legs = [
    { j: [-0.38, -0.36], p: p, hind: true, far: true }, { j: [0.36, -0.36], p: p + 0.4, far: true },
    { j: [-0.38, -0.36], p: p + 0.1, hind: true }, { j: [0.36, -0.36], p: p + 0.55 },
  ];
  const leg = L => {
    const f = footAt(L.p, 0.3, 0.11, 0.42), F = [L.j[0] + f[0], f[1] + rise];
    const K = knee(L.j[0], L.j[1], F[0], F[1], 0.21, 0.23, L.hind ? -1 : 1);
    limb(g, k, L.j, K, F, 0.08, 0.045, 0.06, L.far ? shade(C.coat, -0.4) : C.coat, L.far ? '#120d0b' : C.sock, L.far ? '#120d0b' : C.sock);
  };
  for (const L of legs.filter(l => l.far)) leg(L);
  // the brush: long and full, its white tip, streaming out behind and swaying
  const sw = o.calm ? 0 : Math.sin(p * TAU) * 0.08;
  g.save(); g.translate(-0.5 * k, -0.42 * k); g.rotate(0.18 + sw);
  const tg = g.createLinearGradient(0, 0, -0.75 * k, 0); tg.addColorStop(0, C.coat); tg.addColorStop(0.72, '#c25a22'); tg.addColorStop(0.74, C.white); tg.addColorStop(1, C.white);
  g.fillStyle = tg; g.beginPath(); g.moveTo(0.05 * k, -0.06 * k); g.bezierCurveTo(-0.3 * k, -0.2 * k, -0.68 * k, -0.15 * k, -0.8 * k, 0.02 * k); g.bezierCurveTo(-0.66 * k, 0.14 * k, -0.3 * k, 0.12 * k, 0.05 * k, 0.07 * k); g.closePath(); g.fill();
  g.restore();
  // the body: slim, stretching and gathering with the stride
  const L0 = 0.5 + reach * 0.03;
  const bg = g.createLinearGradient(0, -0.6 * k, 0, -0.25 * k); bg.addColorStop(0, C.lit); bg.addColorStop(0.5, C.coat); bg.addColorStop(1, C.dark);
  g.fillStyle = bg; g.beginPath();
  g.moveTo(-L0 * k, -0.44 * k); g.bezierCurveTo(-0.3 * k, -0.6 * k, 0.2 * k, -0.58 * k, (L0 - 0.05) * k, -0.52 * k);
  g.bezierCurveTo((L0 + 0.1) * k, -0.46 * k, (L0 + 0.05) * k, -0.3 * k, (L0 - 0.12) * k, -0.3 * k);
  g.bezierCurveTo(0.1 * k, -0.3 * k, -0.2 * k, -0.33 * k, (-L0 + 0.05) * k, -0.32 * k); g.quadraticCurveTo((-L0 - 0.05) * k, -0.38 * k, -L0 * k, -0.44 * k); g.fill();
  g.fillStyle = C.white; g.beginPath(); g.ellipse((L0 - 0.05) * k, -0.36 * k, 0.1 * k, 0.07 * k, -0.4, 0, TAU); g.fill();   // the white chest
  for (const L of legs.filter(l => !l.far)) leg(L);
  // head: up and forward, ears pricked, white cheeks, dark nose
  g.save(); g.translate((L0 + 0.02) * k, -0.55 * k); g.rotate(o.calm ? 0 : Math.sin(p * TAU + 1) * 0.04);
  g.fillStyle = C.coat; g.beginPath(); g.moveTo(-0.12 * k, 0.04 * k); g.quadraticCurveTo(0.02 * k, -0.1 * k, 0.14 * k, -0.06 * k); g.lineTo(0.34 * k, 0.02 * k); g.quadraticCurveTo(0.35 * k, 0.05 * k, 0.32 * k, 0.06 * k); g.quadraticCurveTo(0.1 * k, 0.1 * k, -0.05 * k, 0.14 * k); g.closePath(); g.fill();
  g.fillStyle = C.white; g.beginPath(); g.moveTo(0.02 * k, 0.07 * k); g.quadraticCurveTo(0.2 * k, 0.04 * k, 0.32 * k, 0.06 * k); g.quadraticCurveTo(0.12 * k, 0.13 * k, -0.02 * k, 0.13 * k); g.closePath(); g.fill();
  g.fillStyle = C.sock; g.beginPath(); g.arc(0.335 * k, 0.03 * k, 0.025 * k, 0, TAU); g.fill();
  for (const [ex, c] of [[-0.06, shade(C.coat, -0.4)], [0.0, C.coat]]) {
    g.fillStyle = c; g.beginPath(); g.moveTo((ex - 0.04) * k, -0.04 * k); g.lineTo((ex + 0.02) * k, -0.22 * k); g.lineTo((ex + 0.08) * k, -0.04 * k); g.closePath(); g.fill();
  }
  g.fillStyle = C.sock; g.beginPath(); g.moveTo(-0.02 * k, -0.12 * k); g.lineTo(0.02 * k, -0.22 * k); g.lineTo(0.05 * k, -0.12 * k); g.closePath(); g.fill();   // black-backed ear tip
  g.fillStyle = '#1a120d'; g.beginPath(); g.ellipse(0.13 * k, -0.01 * k, 0.022 * k, 0.016 * k, -0.3, 0, TAU); g.fill();
  g.restore();
  g.restore();
}

// ---------- ptarmigan ----------
// one sitting tight in the snow, white on white: a round body sunk in a little hollow, a dark eye,
// a black tail edge, the red comb over its eye showing now and then. o: { time, i, calm, look }
export function drawGrouseSitting(g, k, o) {
  g.fillStyle = SHADOW + '.18)'; g.beginPath(); g.ellipse(0.08 * k, 0.02 * k, 0.24 * k, 0.06 * k, 0, 0, TAU); g.fill();
  const t = o.calm ? 0 : o.time + o.i * 1.3, turn = Math.sin(t * 0.7) > 0.6 ? 1 : 0;
  const bg = g.createLinearGradient(0, -0.3 * k, 0, 0); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#dfe6ef');
  g.fillStyle = bg; g.beginPath(); g.ellipse(0, -0.12 * k, 0.2 * k, 0.13 * k, 0, 0, TAU); g.fill();
  g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(-0.2 * k, -0.12 * k); g.lineTo(-0.27 * k, -0.08 * k); g.lineTo(-0.19 * k, -0.06 * k); g.closePath(); g.fill();   // the black tail
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc((0.13 + turn * 0.02) * k, -0.24 * k, 0.085 * k, 0, TAU); g.fill();   // the head
  g.fillStyle = '#121212'; g.beginPath(); g.arc((0.16 + turn * 0.02) * k, -0.25 * k, 0.017 * k, 0, TAU); g.fill();
  g.fillStyle = '#2a2a2a'; g.beginPath(); g.moveTo((0.21 + turn * 0.02) * k, -0.25 * k); g.lineTo((0.25 + turn * 0.02) * k, -0.235 * k); g.lineTo((0.21 + turn * 0.02) * k, -0.22 * k); g.fill();
  if (!o.calm && (t % 5) < 0.6) { g.fillStyle = '#d8322a'; g.beginPath(); g.ellipse((0.15 + turn * 0.02) * k, -0.285 * k, 0.035 * k, 0.012 * k, 0, 0, TAU); g.fill(); }
  // snow banked against its breast
  const sb = g.createLinearGradient(0, -0.06 * k, 0, 0.02 * k); sb.addColorStop(0, 'rgba(252,253,255,.95)'); sb.addColorStop(1, 'rgba(252,253,255,0)');
  g.fillStyle = sb; g.beginPath(); g.ellipse(0.02 * k, -0.02 * k, 0.24 * k, 0.045 * k, 0, 0, TAU); g.fill();
}
// one in flight: a burst of whirring white wings, a black tail fanned, seen from the side as it
// goes. o: { flap (0..1 through a beat), bank }
export function drawGrouseFlying(g, k, o) {
  const f = o.flap, up = Math.cos(f * TAU);   // +1 wings up, -1 down
  g.save(); g.rotate(o.bank || 0);
  // the far wing, behind the body
  wing(g, k, up, true);
  // the body, a plump white torpedo; the black tail fanned behind
  g.fillStyle = '#1b1b1b'; g.beginPath(); g.moveTo(-0.18 * k, -0.02 * k); g.lineTo(-0.3 * k, -0.05 * k); g.quadraticCurveTo(-0.33 * k, 0, -0.3 * k, 0.04 * k); g.lineTo(-0.18 * k, 0.02 * k); g.closePath(); g.fill();
  const bg = g.createLinearGradient(0, -0.1 * k, 0, 0.1 * k); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#d9e1ec');
  g.fillStyle = bg; g.beginPath(); g.ellipse(0, 0, 0.22 * k, 0.09 * k, 0, 0, TAU); g.fill();
  g.beginPath(); g.arc(0.2 * k, -0.04 * k, 0.07 * k, 0, TAU); g.fill();
  g.fillStyle = '#121212'; g.beginPath(); g.arc(0.225 * k, -0.05 * k, 0.014 * k, 0, TAU); g.fill();
  g.fillStyle = '#2a2a2a'; g.beginPath(); g.moveTo(0.265 * k, -0.045 * k); g.lineTo(0.3 * k, -0.03 * k); g.lineTo(0.265 * k, -0.02 * k); g.fill();
  wing(g, k, up, false);
  g.restore();
}
function wing(g, k, up, far) {
  // a rounded wing from the shoulder, swept a little back, its primaries fingered at the tip;
  // edge-on at mid-beat it shows short (foreshortened), the far one smaller and greyer
  const ang = -Math.PI / 2 * up - 0.35, L = (far ? 0.26 : 0.36) * (0.35 + 0.65 * Math.abs(up)) + 0.04, w = far ? 0.07 : 0.085;
  g.save(); g.translate(0.03 * k, -0.03 * k); g.rotate(ang);
  g.fillStyle = far ? '#d5dde9' : '#ffffff'; g.strokeStyle = 'rgba(120,135,160,.5)'; g.lineWidth = 0.01 * k;
  g.beginPath(); g.moveTo(0, -w * k);
  g.quadraticCurveTo(L * 0.55 * k, -w * 1.25 * k, L * k, -w * 0.2 * k);   // the leading edge to the tip
  for (let i = 0; i < 4; i++) { const x = L - 0.035 - i * 0.04; g.lineTo((x + 0.012) * k, (w * 0.25 + i * 0.012) * k); g.lineTo(x * k, (w * 0.05 + i * 0.01) * k); }   // the primaries
  g.quadraticCurveTo(L * 0.35 * k, w * 1.15 * k, 0, w * k);   // the trailing edge home
  g.closePath(); g.fill(); g.stroke();
  g.restore();
}
