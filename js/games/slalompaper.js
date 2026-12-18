// Slalom's look: cut paper (Jack's pick, 2026-12-11). Everything that stands on the snow is
// made of flat pieces of coloured paper, each lifted off the snow by a hard shadow, and no
// two trees or rocks are alike. Each piece is painted by layer(); kinds 'shade' (a dark
// side, which paper doesn't have) are skipped, so the same drawings could take another
// treatment later.
//
// Every sprite is drawn from where it stands on the snow, (0, 0), up the screen; u is the
// size of a unit, n a number that is the same each time for the same thing (so it keeps
// its shape), t the time in seconds (for the wind).

// Where a ridge's lane is at hill distance y (as ridgeAt in slalom.js, which imports this file).
const ridgeAt = (r, y) => { const u = Math.min(1, Math.max(0, (y - r.y0) / ((r.y1 - r.y0) || 1))); return { x: r.x0 + (r.x1 - r.x0) * u + (r.bow || 0) * Math.sin(Math.PI * u) ** 2, half: r.half * (1 - (r.taper || 0) * u) }; };
export const SNOW = '#fbfaf5';
let dpr = 1;
export const setDpr = d => { dpr = d || 1; };
// Small signs of life (Jack wanted all four): flags in the wind, snow shaken off trees you
// pass close to, spray off the skis in a hard turn, chairs going up the lift.
// plume: powder thrown up behind and to the sides when skiing through deep snow (0: none).
// Each bit casts a soft shadow, so it shows on white snow (Jack's pick, 2026-12-12).
// sprayAmt: how much a hard turn throws.
export const LIFE = { wind: true, shake: true, spray: true, chairs: true, spill: true, puff: 0.7, sprayAmt: 1, plume: 0.6 };
// puff (0 to 1, 0 through 0.50.0; Jack's pick 0.7): a burst of snow where a skier falls, bigger the faster.
// spill (Jack, 2026-12-11: "try it"): ski close to a ridge's edge and crumbs of snow break
// off and tumble down its side; fly off a cornice and a piece of its lip goes with you.
export const setLife = o => Object.assign(LIFE, o);

const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Paints the path that make() traces as one piece of paper, lifted off what is under it.
// kind: 'base', 'shade' (skipped: paper has no shading, only lift), 'snow', 'accent'.
export function layer(g, u, make, kind, color, lift = 1) {
  if (kind === 'shade') return;
  g.beginPath(); make();
  g.save();
  g.shadowColor = 'rgba(30,50,80,.22)'; g.shadowOffsetX = 0.7 * u * dpr * lift; g.shadowOffsetY = 0.9 * u * dpr * lift; g.shadowBlur = 0;
  g.fillStyle = color; g.fill(); g.restore();
}

// Trees and rocks (painted in slalomtrees.js and slalomthings.js) each stand in a soft hollow in
// the snow, as big as what you'd hit, and cast a soft shadow (Jack's picks, 2026-12-12).
// spread: how much their sizes differ (1: as they were first drawn).
export const WOODS = { spread: 1.5 };
// How big a tree or rock is drawn, around 1 (n: its number, from where it stands).
export const sizeOf = (kind, n) => (kind === 'rock' ? 1.075 + (hash(n) - 0.5) * 0.45 : kind === 'birch' ? 1.05 + (hash(n) - 0.5) * 0.3 : 1.05 + (hash(n) - 0.5) * 0.4) * 1;
export const drawnSize = (kind, n) => { const s = sizeOf(kind, n), mid = kind === 'rock' ? 1.075 : 1.05; return mid + (s - mid) * WOODS.spread; };
// The day sun, from the upper left (by dawn, dusk and night slalomart casts shadows its own way).
export const SUN = { a: 0.55, k: 1, alpha: 1 };
// A tree's shadow and the hollow round its foot, drawn flat on the snow before anything stands.
// sh: where the shadow falls ({ a: radians from straight down, toward the right; k: length;
// alpha }), or a list of them (one per light); by default light from the upper left.
export function foot(g, u, r, tall, sh = SUN) {
  for (const d of Array.isArray(sh) ? sh : [sh]) {
    if (!d || d.alpha < 0.02) continue;
    // a long soft shadow cast away from the light
    g.save(); g.rotate(-d.a);
    g.fillStyle = `rgba(110,135,165,${(0.24 * d.alpha).toFixed(3)})`;
    g.beginPath(); g.ellipse(0, (tall * 0.42 * d.k) * u, r * 0.75 * u, tall * 0.5 * d.k * u, 0, 0, 7); g.fill();
    g.restore();
  }
  // the hollow is a true circle on the slope, exactly what the rules count as the trunk or rock
  const gr = g.createRadialGradient(0, 0, r * 0.3 * u, 0, 0, r * u);
  gr.addColorStop(0, 'rgba(120,145,172,.40)'); gr.addColorStop(0.85, 'rgba(120,145,172,.24)'); gr.addColorStop(1, 'rgba(120,145,172,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * u, 0, 7); g.fill();
}

// One pole of a gate, standing from where it is planted, with its flag. tilt: how a hit has
// tipped it (poleTilt), or null. t: time, for the wind. tall: a single flag. flap: how hard
// its cloth is flapping after a skier went under it.
//
// The flags: a tapering pennant on a shaded pole with a plastic hinge, snow kicked up round its
// foot, folds in the cloth (painted, 2026-12-14). wind: how much the cloth ripples.
export const FLAG = { wind: 1 };
// the run's one wind across the slope this frame (REAL.wind; null: off), set by drawScene
export const BLOW = { x: null };
export function pole(g, u, color, dir, fade, t = 0, n = 0, tilt = null, tall = false, flap = 0, limp = 0) {
  g.globalAlpha = fade;
  const H = tall ? 7.4 : 5.6, F = tall ? 5.2 : 3.4;
  // snow kicked up round its foot: a shaded hollow, a packed collar, a few clumps thrown downhill
  g.fillStyle = 'rgba(110,135,165,.3)'; g.beginPath(); g.ellipse(0.3 * u, 0.3 * u, 1.2 * u, 0.5 * u, 0, 0, 7); g.fill();
  g.fillStyle = SNOW; g.beginPath(); g.ellipse(0, 0.12 * u, 0.85 * u, 0.36 * u, 0, 0, 7); g.fill();
  for (let i = 0; i < 3; i++) {
    const x = (hash(n + i * 1.7) - 0.5) * 2.4 * u, y = (0.5 + hash(n + i * 2.9) * 0.9) * u, r = (0.14 + 0.14 * hash(n + i)) * u;
    g.fillStyle = 'rgba(150,170,195,.55)'; g.beginPath(); g.arc(x + r * 0.4, y + r * 0.4, r, 0, 7); g.fill();
    g.fillStyle = SNOW; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // Where the top of the pole is: tipped to the side it moves across the screen; tipped down
  // the hill it leans toward the bottom of the screen and looks shorter, as seen from above.
  const ax = tilt ? tilt.ax : 0, ay = tilt ? tilt.ay : 0;
  const tx = Math.sin(ax), ty = Math.sin(ay) * Math.cos(ax) - Math.cos(ax) * Math.cos(ay);
  const along = Math.max(0.12, Math.hypot(tx, ty));
  g.save(); g.rotate(Math.atan2(tx, -ty)); g.scale(1, along);
  g.lineCap = 'round';
  g.strokeStyle = '#1c1917'; g.lineWidth = 0.5 * u;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -H * u); g.stroke();
  // the light down its left side, and a black plastic hinge with a grey collar
  g.strokeStyle = 'rgba(255,255,255,.32)'; g.lineWidth = 0.12 * u;
  g.beginPath(); g.moveTo(-0.12 * u, -1.2 * u); g.lineTo(-0.12 * u, -H * u + 0.2 * u); g.stroke();
  layer(g, u, () => g.roundRect(-0.42 * u, -1.15 * u, 0.84 * u, 0.65 * u, 0.2 * u), 'accent', '#3a3f47', 0.5);
  g.fillStyle = '#8a929c'; g.fillRect(-0.42 * u, -1.15 * u, 0.84 * u, 0.16 * u);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-0.3 * u, -1.0 * u, 0.14 * u, 0.4 * u);
  // folds in the cloth: soft bands across it that move with the wave
  const folds = (cloth, len) => {
    g.save(); g.beginPath(); cloth(); g.clip();
    // soft light and dark across the cloth, drifting a little with the wave
    const sh = Math.sin(t * 5 + n) * 0.06 * len * u, gr = g.createLinearGradient(sh, 0, dir * len * u + sh, 0);
    gr.addColorStop(0, 'rgba(255,255,255,.14)'); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(0.48, 'rgba(0,0,0,.15)');
    gr.addColorStop(0.66, 'rgba(255,255,255,.08)'); gr.addColorStop(0.85, 'rgba(0,0,0,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.04)');
    g.fillStyle = gr; g.fillRect(-len * u, -H * u - u, 2 * len * u, 5 * u);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(-u * 3 * len, -H * u - u, 6 * len * u, 1.1 * u);   // light along the top edge
    g.restore();
  };
  // the flag: a panel of cloth, rippling when there's wind
  // flap: 1 just after a skier went under the cloth, falling to 0
  // limp: 0 to 1, the cloth hanging slack down the pole (a missed gate)
  // (BLOW.x: the run's one wind across the slope, REAL.wind: stronger, it ripples faster and
  // a flag streaming downwind reaches out further than one held against it)
  const bl = BLOW.x, bk = bl == null ? 1 : 0.45 + 0.65 * Math.min(1.6, Math.abs(bl)), fq = bl == null ? 7 : 5 + 3.5 * Math.min(1.6, Math.abs(bl));
  const wind = (LIFE.wind ? FLAG.wind * bk : 0) * (1 - limp), wave = wind * Math.sin(t * fq + n) * 0.45 + flap * Math.sin(t * 24) * 1.3, wave2 = wind * Math.sin(t * fq + n + 1.7) * 0.35 + flap * Math.sin(t * 24 + 1.4) * 1.1;
  const reach = (1 - limp * 0.8) * (bl == null ? 1 : 1 + 0.14 * Math.max(-1.2, Math.min(1.2, bl * dir)) * (1 - limp)), sag = limp * 3.2;
  const cloth = () => {
    g.moveTo(0, -H * u);
    g.quadraticCurveTo(dir * F * 0.5 * reach * u, (-H - 0.3 + wave + sag * 0.5) * u, dir * F * reach * u, (-H + 0.9 + wave2 + sag) * u);
    g.lineTo(dir * F * 0.95 * reach * u, (-H + 1.9 + wave2 * 0.8 + sag) * u);
    g.quadraticCurveTo(dir * F * 0.5 * reach * u, (-H + 2.2 + wave + sag * 0.5) * u, 0, (-H + 2.3) * u);
    g.closePath();
  };
  layer(g, u, cloth, 'accent', color); folds(cloth, F * reach);
  g.restore();
  g.globalAlpha = 1;
}

// The lift (Jack's picks, 2026-12-12; painted chairs 2026-12-14): both cables run the whole way
// with their shadows on the snow, two-seat chairs, towers in a padded wrap (pad: its colour) with
// a hollow at their foot. riders: share of chairs with someone on. gap: units between chairs.
// speed: units a second. scale: the chairs' and cross-arms' size.
export const LIFT = { riders: 0.65, gap: 70, speed: 4, pad: '#d9822b', scale: 2.8 };
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k)));
  return '#' + ((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0');
};
const RIDERS = [['#a52a21', '#c9a55b'], ['#2f5d46', '#f3f1ea'], ['#c98a1b', '#1c1917'], ['#213a5c', '#f3f1ea'], ['#5e3557', '#c9a55b']];
// Chairs going up the lift line (up on the left cable, down on the right), drawn over the
// whole screen where towers stand: xs are the two cables, in hill units.
export function chairs(g, u, sx, sy, top, bottom, t, xs, kind) {
  // kind (an Open hill lift's): { seats } (2, 3, 4 or 6 across; a double when not given)
  const L = LIFT, u0 = u;
  // the cables, and their shadows on the snow below and to the right
  const y0 = sy(top - 10), y1 = sy(bottom + 10);
  g.strokeStyle = 'rgba(110,135,165,.22)'; g.lineWidth = 0.16 * u;
  g.beginPath(); for (const x of xs) { g.moveTo(sx(x) + 3 * u, y0); g.lineTo(sx(x) + 3 * u, y1); } g.stroke();
  g.strokeStyle = 'rgba(74,79,87,.55)'; g.lineWidth = 0.18 * u;
  g.beginPath(); for (const x of xs) { g.moveTo(sx(x), y0); g.lineTo(sx(x), y1); } g.stroke();
  if (!LIFE.chairs) return;
  const gap = L.gap;
  for (const [x, d] of kind && kind.up > 0 ? [[xs[1], -1], [xs[0], 1]] : [[xs[0], -1], [xs[1], 1]]) {
    for (let y = Math.floor(top / gap) * gap - gap; y < bottom + gap; y += gap) {
      const shift = d * t * L.speed, cy = y + (shift % gap + gap) % gap;
      // which chair this is follows the chair as it moves, so its riders stay on it
      const id = (Math.round(y / gap) - Math.floor(shift / gap)) * 2 + (d > 0 ? 1 : 0);
      let who = hash(id * 1.7) < L.riders ? [RIDERS[Math.floor(hash(id + 3) * 5)], hash(id + 5) < 0.5 ? RIDERS[Math.floor(hash(id + 7) * 5)] : null] : [];
      // a wider chair: a few more riders spread along it, some seats empty
      if (kind && kind.seats > 2 && who.length) who = Array.from({ length: kind.seats }, (_, i) => (i === 0 || hash(id * 2.9 + i * 1.3) < 0.5 ? RIDERS[Math.floor(hash(id + 3 + i * 4) * 5)] : null));
      const X = sx(x), Y = sy(cy);
      u = u0 * L.scale;   // the chair, its riders and its shadow at the lift's own scale
      g.strokeStyle = '#4a4f57'; g.lineWidth = 0.25 * u;
      g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y + 2.2 * u); g.stroke();
      const seats = kind ? kind.seats : 2, w = seats === 2 ? 3.8 : 1.1 + seats * 1.15;
      g.fillStyle = 'rgba(126,150,172,.3)'; g.beginPath(); g.ellipse(X + 3 * u, Y + 6 * u, w / 2 * u, 0.7 * u, 0, 0, 7); g.fill();   // its shadow on the snow
      // the grip on the cable, the hanger bending out to the seat, the seat's back and its
      // cushion (lit on the left), the arms at its ends, snow on an empty one
      g.fillStyle = '#2b3038'; g.fillRect(X - 0.45 * u, Y - 0.3 * u, 0.9 * u, 0.6 * u);
      g.strokeStyle = '#4a4f57'; g.lineWidth = 0.28 * u; g.lineCap = 'round';
      g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + 0.25 * u, Y + 1.2 * u, X, Y + 2.2 * u); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 0.08 * u; g.beginPath(); g.moveTo(X - 0.08 * u, Y + 0.3 * u); g.quadraticCurveTo(X + 0.15 * u, Y + 1.2 * u, X - 0.08 * u, Y + 2.0 * u); g.stroke();
      layer(g, u, () => g.roundRect(X - w / 2 * u, Y + 2.0 * u, w * u, 0.75 * u, 0.3 * u), 'accent', '#1f3550');
      const cg = g.createLinearGradient(X - w / 2 * u, 0, X + w / 2 * u, 0);
      cg.addColorStop(0, '#46698f'); cg.addColorStop(0.5, '#2c4a6e'); cg.addColorStop(1, '#22394f');
      layer(g, u, () => g.roundRect(X - w / 2 * u, Y + 2.6 * u, w * u, 1.2 * u, 0.4 * u), 'accent', cg, 0.4);
      g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(X - w / 2 * u + 0.3 * u, Y + 2.7 * u, (w - 0.6) * u, 0.18 * u);
      g.fillStyle = '#4a4f57'; for (const s of [-1, 1]) g.fillRect(X + s * (w / 2 + 0.05) * u - 0.15 * u, Y + 2.1 * u, 0.3 * u, 1.9 * u);
      if (!who.length) {
        // a lumpy pillow of snow on the cushion, shaded underneath
        for (const [c, dy] of [['rgba(190,206,224,.95)', 0.12], [SNOW, 0]]) {
          g.fillStyle = c; g.beginPath(); g.moveTo(X - (w / 2 - 0.25) * u, Y + (3.2 + dy) * u);
          for (let j = 1; j <= 3; j++) { const xx = X + (-w / 2 + 0.25 + (w - 0.5) * j / 3) * u; g.quadraticCurveTo(xx - (w - 0.5) / 6 * u, Y + (2.35 + dy - 0.3 * hash(id * 1.3 + j)) * u, xx, Y + (2.8 + dy - 0.1 * hash(id + j)) * u); }
          g.lineTo(X + (w / 2 - 0.25) * u, Y + (3.2 + dy) * u); g.closePath(); g.fill();
        }
      }
      who.forEach((c, i) => {
        if (!c) return;
        const px = X + (who.length > 2 ? -w / 2 + w * (i + 0.5) / who.length : (i ? 1 : -1) * w * 0.24) * u, py = Y + 2.9 * u;
        // skis hanging below the chair, tips forward (down the hill on the way down, up on the way up)
        g.strokeStyle = '#1c1917'; g.lineWidth = 0.2 * u; g.lineCap = 'round';
        g.beginPath(); for (const o of [-0.32, 0.32]) { g.moveTo(px + o * u, py + d * 0.6 * u); g.lineTo(px + o * u * 1.15, py + d * 3.2 * u); } g.stroke();
        // shoulders and arms in the jacket, then the helmet with its goggle band, as the skier is drawn
        layer(g, u, () => g.ellipse(px, py, 0.85 * u, 0.62 * u, 0, 0, 7), 'base', c[0], 0.3);
        for (const o of [-0.78, 0.78]) layer(g, u, () => g.arc(px + o * u, py + 0.15 * u, 0.22 * u, 0, 7), 'accent', shade(c[0], 0.6), 0.1);
        layer(g, u, () => g.arc(px, py - d * 0.12 * u, 0.42 * u, 0, 7), 'accent', c[1], 0.2);
      });
    }
  }
}

// Bits of snow: shaken off trees you pass close to, and sprayed off the skis in a hard turn.
// Kept here, in hill units, and moved on by the run's own clock.
// Each run keeps its own, so two runs drawn side by side don't wipe each other's.
const runs = new WeakMap();
const bitsOf = S => { let r = runs.get(S); if (!r) runs.set(S, r = { bits: [], t: S.time }); return r; };
export function lifeStep(S, near, on = null) {
  const r = bitsOf(S), bits = r.bits, dt = Math.max(0, Math.min(0.1, S.time - r.t));
  r.t = S.time;
  for (const b of bits) { if (b.vd != null) { b.drop += b.vd * dt; b.vd += 22 * dt; } b.x += b.vx * dt; b.y += b.vy * dt; b.z = Math.max(0, b.z + b.vz * dt); b.vz -= 30 * dt; b.life -= dt; }
  for (let i = bits.length - 1; i >= 0; i--) if (bits[i].life <= 0) bits.splice(i, 1);
  // a small tree she's bent over: the snow on its boughs bursts off it
  if (LIFE.puff && S.bent && S.bent.length) {
    for (const t of S.bent) {
      if (!t.bend || t.bend.puffed) continue;   // (a run saved by 0.30.0 can hold a tree that lost its bend)
      t.bend.puffed = true;
      const n = Math.round((6 + 16 * t.bend.size) * LIFE.puff);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 6;
        bits.push({ x: t.x + Math.cos(a) * 1.2, y: t.y - 1 + Math.sin(a) * 1.5, vx: Math.cos(a) * sp + S.vx * 0.2, vy: Math.sin(a) * sp * 0.6 + S.speed * 0.35, z: 1 + Math.random() * 2, vz: 3 + Math.random() * 6, life: 0.6 + Math.random() * 0.6, r: 0.25 + Math.random() * 0.45 });
      }
    }
    S.bent = S.bent.filter(t => t.bend && S.time - t.bend.at < 1);
  }
  if (LIFE.puff && S.fall && !S.fall.puffed && S.time - S.fall.at < 0.2) {
    const f = S.fall, n = Math.round((10 + 22 * Math.min(1, f.v / 30)) * LIFE.puff * (f.how === 'tumble' ? 2 : f.how === 'face' || f.how === 'spin' ? 1.4 : f.how === 'bounce' || f.how === 'sit' ? 0.7 : 1));
    f.puffed = true;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 7 * Math.min(1, f.v / 25);
      bits.push({ x: f.x + Math.cos(a) * 0.8, y: f.y + Math.sin(a) * 0.8, vx: Math.cos(a) * sp + f.dx * f.v * 0.25, vy: Math.sin(a) * sp * 0.6 + f.v * 0.3, z: 0.5 + Math.random(), vz: 5 + Math.random() * 7, life: 0.6 + Math.random() * 0.5, r: 0.3 + Math.random() * 0.45 });
    }
  }
  if (!dt || S.down > 0 || S.air > 0 || S.ended) return;
  if (LIFE.plume && on === 'deep' && S.speed > 6) {
    const k = Math.random() < LIFE.plume * 3 % 1 ? Math.ceil(LIFE.plume * 3) : Math.floor(LIFE.plume * 3);
    for (let i = 0; i < k; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      bits.push({ x: S.x + side * (1 + Math.random() * 1.5), y: S.y + 1 + Math.random() * 2, vx: side * (2 + Math.random() * 5) - S.vx * 0.2, vy: S.speed * (0.35 + Math.random() * 0.3), z: 0.4, vz: 7 + Math.random() * 7, life: 0.5 + Math.random() * 0.5, r: 0.3 + Math.random() * 0.5 });
    }
  }
  if (LIFE.spray && Math.abs(S.vx) > 14 && S.speed > 12) {
    const k = Math.round(Math.min(3, Math.floor(Math.abs(S.vx) / 12)) * LIFE.sprayAmt);
    for (let i = 0; i < k; i++) bits.push({ x: S.x - Math.sign(S.vx) * 1.2 + (Math.random() - 0.5), y: S.y + 1.5, vx: -S.vx * (0.25 + Math.random() * 0.25), vy: S.speed * 0.55, z: 0.3, vz: 6 + Math.random() * 5, life: 0.45 + Math.random() * 0.25, r: 0.25 + Math.random() * 0.3 });
  }
  if (LIFE.spill) {
    for (const r of S.ridges || []) {
      if (S.y < r.y0 + 2 || S.y > r.y1 - 2) continue;
      const { x: cx, half } = ridgeAt(r, S.y), off = S.x - cx;
      if (Math.abs(off) > half - (r.edge || 1.6) && S.speed > 6 && Math.random() < 0.55) {
        const sd = Math.sign(off) || 1;
        bits.push({ x: cx + sd * (half + 0.3), y: S.y + Math.random() * 1.5, vx: sd * (2 + Math.random() * 3), vy: S.speed * 0.15, z: 0, vz: 0, drop: 0, vd: 4 + Math.random() * 4, life: 0.7 + Math.random() * 0.4, r: 0.2 + Math.random() * 0.3 });
      }
      break;
    }
    for (const c of S.cornices || []) {
      if (c.spilt || S.y < c.y - 0.5 || S.y > c.y + 3) continue;
      c.spilt = true;
      for (let i = 0; i < 16; i++) bits.push({ x: S.x + (Math.random() - 0.5) * 6, y: c.y + Math.random(), vx: (Math.random() - 0.5) * 4, vy: S.speed * 0.2, z: 0, vz: 0, drop: 0, vd: 5 + Math.random() * 6, life: 0.8 + Math.random() * 0.5, r: 0.25 + Math.random() * 0.4 });
    }
  }
  if (LIFE.shake) for (const o of near) {
    if (o.shook || (o.kind && o.kind !== 'tree')) continue;
    if (Math.abs(o.y - S.y) < 2 && Math.abs(o.x - S.x) < 7) {
      o.shook = S.time;
      for (let i = 0; i < 14; i++) bits.push({ x: o.x + (Math.random() - 0.5) * 4, y: o.y - 2 + (Math.random() - 0.5) * 2, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 2, z: 4 + Math.random() * 5, vz: -2 - Math.random() * 3, life: 0.9 + Math.random() * 0.5, r: 0.2 + Math.random() * 0.35 });
    }
  }
}
// Snow blown off a tree's boughs in a gust: a few crumbs from (x, y), high up, drifting dir-ward.
export function shed(S, x, y, dir, n = 3) {
  const bits = bitsOf(S).bits;
  for (let i = 0; i < n; i++) bits.push({ x: x + (Math.random() - 0.5) * 3, y: y - 1 + (Math.random() - 0.5) * 2, vx: dir * (5 + Math.random() * 6), vy: (Math.random() - 0.3) * 2, z: 5 + Math.random() * 6, vz: -1 - Math.random() * 2, life: 0.8 + Math.random() * 0.6, r: 0.15 + Math.random() * 0.25 });
}
export function lifeDraw(g, u, sx, sy, S) {
  for (const b of bitsOf(S).bits) {
    // a crumb falling down a drop sinks (drawn lower, smaller) as it goes further down
    const k = b.drop ? 1 / (1 + b.drop * 0.12) : 1;
    if (!b.drop) {
      // its shadow on the snow, further off the higher it flies (light from the upper left)
      g.fillStyle = `rgba(110,135,165,${Math.min(1, b.life * 2.2) * 0.3})`;
      g.beginPath(); g.arc(sx(b.x) + b.z * 0.45 * u, sy(b.y) + b.z * 0.25 * u, b.r * u * 1.1, 0, 7); g.fill();
    }
    g.fillStyle = `rgba(255,255,255,${Math.min(1, b.life * 2.2) * 0.95})`;
    g.beginPath(); g.arc(sx(b.x), sy(b.y) - b.z * u + (b.drop || 0) * 0.6 * u, b.r * u * k, 0, 7); g.fill();
  }
}
// How hard a flag's cloth is flapping after a skier went under it: 1 falling to 0.
export const flapOf = (f, now) => (f ? Math.max(0, Math.exp(-(now - f.at) * 3.5)) : 0);
// How a touched pole is tipped, as { ax, ay } in radians: ax to the side, ay down the hill.
// The pole is hinged at the snow on a spring, so the knock is a damped spring set going by
// one push: it swings the way the skier was going, past upright once or twice, and settles
// in under a second. One knocked flat ('down') goes over and stays.
// spring: rad/s it swings at; damp: how fast the swing dies; knock: how far a hit sends it.
export const POLE_SPRING = { spring: 13, damp: 3.4, knock: 1 };
export function poleTilt(hit, now) {
  if (!hit) return null;
  const d = Math.max(0, now - hit.at);
  const th = hit.mode === 'down' ? 1.45 * Math.min(1, d / 0.18)
    : (hit.a || 1) * 1.45 * POLE_SPRING.knock * Math.exp(-POLE_SPRING.damp * d) * Math.sin(POLE_SPRING.spring * d);
  if (Math.abs(th) < 0.002 && d > 0.2) return null;
  const ux = hit.ux != null ? hit.ux : hit.dir * 0.6, uy = hit.uy != null ? hit.uy : 0.8;
  return { ax: th * ux, ay: th * uy };
}
