// The Open hill's wild things, painted (slalomwild.js moves them): the grizzly and her den, a
// whiteout, the northern lights. Seen from above and behind, as the
// skier is: the sun from the upper left, her shadow down and to the right. In hill units (u px each).

const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FUR = { dark: '#4a2f1c', mid: '#74502f', lit: '#9a7148', tip: '#c9ad86', snout: '#b48c62', nose: '#1f1714' };

// A den under the snow: a low drift you'd only see if you looked (a shade darker on its downhill
// side, a thin dark slit where the snow has sagged over the way in, now and then a breath of
// steam). Once broken: the hole, its rim, the chunks thrown out round it.
export function drawDen(g, u, d, time, look = 1) {
  if (d.state === 'sleep') {
    const a = look;   // (the options page can make it easier to see: look > 1)
    const gr = g.createRadialGradient(-1.2 * u, -0.6 * u, 0, 0, 0, 4.6 * u);
    gr.addColorStop(0, `rgba(255,255,255,${0.5 * a})`); gr.addColorStop(0.55, `rgba(236,242,250,${0.2 * a})`); gr.addColorStop(1, 'rgba(236,242,250,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 4.6 * u, 2.1 * u, 0, 0, 7); g.fill();
    const sh = g.createRadialGradient(1.2 * u, 0.9 * u, 0, 1.2 * u, 0.9 * u, 3.6 * u);
    sh.addColorStop(0, `rgba(118,140,172,${0.16 * a})`); sh.addColorStop(1, 'rgba(118,140,172,0)');
    g.fillStyle = sh; g.beginPath(); g.ellipse(1.0 * u, 0.8 * u, 3.6 * u, 1.5 * u, 0, 0, 7); g.fill();
    // the slit, faint
    g.strokeStyle = `rgba(70,82,104,${0.2 * a})`; g.lineWidth = 0.22 * u; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-0.9 * u, 1.05 * u); g.quadraticCurveTo(0, 1.45 * u, 0.9 * u, 1.05 * u); g.stroke();
    // breath, now and then, rising off it
    const ph = (time + hash(d.n) * 4) % 4.2;
    if (ph < 1.1) {
      const k = ph / 1.1;
      for (let i = 0; i < 3; i++) {
        const t = clamp(k * 1.4 - i * 0.2, 0, 1);
        if (t <= 0) continue;
        g.fillStyle = `rgba(245,248,252,${0.28 * (1 - t) * a})`;
        g.beginPath(); g.arc((0.2 + i * 0.3 + t * 0.8) * u, (1.1 - t * 2.4) * u, (0.35 + t * 0.6) * u, 0, 7); g.fill();
      }
    }
    return;
  }
  // broken: the hole and its rim
  const e = time - (d.at || 0);
  g.fillStyle = 'rgba(110,135,165,.25)'; g.beginPath(); g.ellipse(0.3 * u, 0.4 * u, 3.0 * u, 1.6 * u, 0, 0, 7); g.fill();
  const hg = g.createRadialGradient(0, 0.5 * u, 0, 0, 0.3 * u, 2.1 * u);
  hg.addColorStop(0, '#1e1916'); hg.addColorStop(0.7, '#3b3330'); hg.addColorStop(1, '#6a6670');
  g.fillStyle = hg; g.beginPath(); g.ellipse(0, 0.3 * u, 2.0 * u, 1.05 * u, 0, 0, 7); g.fill();
  // the rim: a broken lip of snow, thicker on the uphill side
  g.fillStyle = '#fbfaf5';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3, r = 0.35 + 0.25 * hash(d.n + i);
    g.beginPath(); g.ellipse(Math.cos(a) * 2.1 * u, (0.3 + Math.sin(a) * 1.15) * u - (Math.sin(a) < 0 ? 0.15 * u : 0), r * 1.3 * u, r * 0.8 * u, 0, 0, 7); g.fill();
  }
  // the chunks: thrown out as it broke, then lying round it
  for (let i = 0; i < 14; i++) {
    const a = hash(d.n * 3 + i) * Math.PI * 2, R = 2.6 + 3.6 * hash(d.n + i * 1.7), s = 0.25 + 0.4 * hash(d.n * 1.3 + i);
    const t = clamp(e / 0.55, 0, 1), z = Math.sin(t * Math.PI) * (1.5 + 2 * hash(i)) ;
    const x = Math.cos(a) * R * (0.25 + 0.75 * t), y = Math.sin(a) * R * 0.55 * (0.25 + 0.75 * t) - z;
    g.fillStyle = 'rgba(126,150,178,.35)'; g.beginPath(); g.ellipse(x * u + 0.2 * u, (Math.sin(a) * R * 0.55 * (0.25 + 0.75 * t) + 0.2) * u, s * 1.2 * u, s * 0.6 * u, 0, 0, 7); g.fill();
    g.fillStyle = '#fbfaf5'; g.beginPath(); g.ellipse(x * u, y * u, s * 1.2 * u, s * 0.8 * u, a, 0, 7); g.fill();
  }
}

// A limb from above: from the joint J to the paw P through an elbow pushed out to the side,
// tapering; the paw a broad pad, its claws (long and pale on the forepaws: a grizzly's) splayed
// when `spread`. In hill units, facing +y.
function limb(g, u, J, P, out, w, front, spread = 0, tone = FUR.dark) {
  const E = [(J[0] + P[0]) / 2 + out, (J[1] + P[1]) / 2];
  g.strokeStyle = tone; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = w * u; g.beginPath(); g.moveTo(J[0] * u, J[1] * u); g.lineTo(E[0] * u, E[1] * u); g.stroke();
  g.lineWidth = w * 0.78 * u; g.beginPath(); g.moveTo(E[0] * u, E[1] * u); g.lineTo(P[0] * u, P[1] * u); g.stroke();
  const a = Math.atan2(P[0] - E[0], P[1] - E[1]);
  g.save(); g.translate(P[0] * u, P[1] * u); g.rotate(-a);
  g.fillStyle = '#35210f'; g.beginPath(); g.ellipse(0, 0.1 * u, w * 0.62 * u, w * 0.5 * u, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(160,120,80,.35)'; g.beginPath(); g.ellipse(-0.1 * u, 0, w * 0.35 * u, w * 0.22 * u, 0, 0, 7); g.fill();
  g.strokeStyle = '#ece3cf'; g.lineWidth = 0.09 * u;
  const L = front ? 0.5 + 0.25 * spread : 0.22;
  g.beginPath();
  for (let i = 0; i < 5; i++) { const o = (i - 2) * (0.17 + 0.07 * spread); g.moveTo(o * u, (0.3) * u); g.lineTo((o * (1 + spread * 0.6)) * u, (0.3 + L) * u); }
  g.stroke();
  g.restore();
}
// The head from above, facing +y: round ears set wide, a broad dished brow grizzled pale, the
// long muzzle, the nose. roar: 0..1 the jaw dropped open; ears: 0 up .. 1 laid back (crouching).
function head(g, u, y, roar, tilt = 0, ears = 0) {
  g.save(); g.translate(0, y * u); g.rotate(tilt); u *= 1.15;   // (a grizzly's head is big)
  for (const s of [-1, 1]) {
    const ex = s * (0.95 - 0.15 * ears), ey = -0.45 - 0.35 * ears;
    g.fillStyle = FUR.dark; g.beginPath(); g.ellipse(ex * u, ey * u, 0.42 * u, (0.38 - 0.1 * ears) * u, s * 0.4, 0, 7); g.fill();
    g.fillStyle = '#5a3a24'; g.beginPath(); g.ellipse(ex * u, (ey + 0.05) * u, 0.2 * u, 0.16 * u, 0, 0, 7); g.fill();
  }
  // the skull: broad at the brow, narrowing to the muzzle
  const hg = g.createRadialGradient(-0.35 * u, -0.25 * u, 0.1 * u, 0, 0.2 * u, 1.6 * u);
  hg.addColorStop(0, FUR.tip); hg.addColorStop(0.35, FUR.lit); hg.addColorStop(1, FUR.dark);
  g.fillStyle = hg; g.beginPath();
  g.moveTo(0, -0.95 * u);
  g.bezierCurveTo(0.9 * u, -0.95 * u, 1.35 * u, -0.3 * u, 1.15 * u, 0.35 * u);
  g.bezierCurveTo(1.0 * u, 0.8 * u, 0.7 * u, 1.0 * u, 0.55 * u, 1.2 * u);
  g.lineTo(-0.55 * u, 1.2 * u);
  g.bezierCurveTo(-0.7 * u, 1.0 * u, -1.0 * u, 0.8 * u, -1.15 * u, 0.35 * u);
  g.bezierCurveTo(-1.35 * u, -0.3 * u, -0.9 * u, -0.95 * u, 0, -0.95 * u);
  g.fill();
  if (roar > 0) {
    g.fillStyle = '#4e1a16'; g.beginPath(); g.ellipse(0, 1.75 * u, 0.55 * u, (0.35 + 0.5 * roar) * u, 0, 0, 7); g.fill();
    g.fillStyle = '#f1ead8'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.38 * u, 1.45 * u); g.lineTo(s * 0.3 * u, (1.72 + 0.12 * roar) * u); g.lineTo(s * 0.2 * u, 1.45 * u); g.fill(); }
  }
  // the muzzle, paler, and the nose at its end
  const mg = g.createLinearGradient(0, 0.6 * u, 0, 2.0 * u); mg.addColorStop(0, FUR.mid); mg.addColorStop(0.4, FUR.snout); mg.addColorStop(1, '#9a7650');
  g.fillStyle = mg; g.beginPath(); g.moveTo(-0.62 * u, 0.7 * u); g.quadraticCurveTo(-0.6 * u, 1.85 * u, 0, 1.98 * u); g.quadraticCurveTo(0.6 * u, 1.85 * u, 0.62 * u, 0.7 * u); g.closePath(); g.fill();
  g.fillStyle = FUR.nose; g.beginPath(); g.ellipse(0, 1.86 * u, 0.3 * u, 0.2 * u, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(-0.08 * u, 1.8 * u, 0.1 * u, 0.05 * u, 0, 0, 7); g.fill();
  // small dark eyes under the brow
  g.fillStyle = '#120d0b'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.5 * u, 0.42 * u, 0.12 * u, 0.09 * u, 0, 0, 7); g.fill(); }
  g.restore();
}
// The body from above, facing +y (rump at about -3.8, shoulders at +1.4), drawn along a stretch:
// sy scales its length (long in a leap, short in a crouch), hump: how high the shoulder hump
// stands (a crouch bunches it). Her fur: soft strokes along her, silver-tipped over the hump.
function torso(g, u, sy, hump, seed) {
  const Y = v => v * sy * u, X = v => v * u;
  const path = () => {
    g.beginPath();
    g.moveTo(X(0), Y(-3.95));
    g.bezierCurveTo(X(1.5), Y(-3.95), X(2.0), Y(-3.1), X(1.95), Y(-2.3));   // round haunch
    g.bezierCurveTo(X(1.9), Y(-1.4), X(1.55), Y(-0.9), X(1.6), Y(-0.2));    // the waist
    g.bezierCurveTo(X(1.65), Y(0.6), X(2.15 + hump * 0.15), Y(0.9), X(2.0 + hump * 0.1), Y(1.6));     // the shoulder, wide
    g.bezierCurveTo(X(1.85), Y(2.4), X(1.2), Y(2.7), X(0.95), Y(3.1));      // into the neck
    g.lineTo(X(-0.95), Y(3.1));
    g.bezierCurveTo(X(-1.2), Y(2.7), X(-1.85), Y(2.4), X(-2.0 - hump * 0.1), Y(1.6));
    g.bezierCurveTo(X(-2.15 - hump * 0.15), Y(0.9), X(-1.65), Y(0.6), X(-1.6), Y(-0.2));
    g.bezierCurveTo(X(-1.55), Y(-0.9), X(-1.9), Y(-1.4), X(-1.95), Y(-2.3));
    g.bezierCurveTo(X(-2.0), Y(-3.1), X(-1.5), Y(-3.95), X(0), Y(-3.95));
    g.closePath();
  };
  const bg = g.createLinearGradient(X(-2.2), 0, X(2.2), 0);
  bg.addColorStop(0, FUR.lit); bg.addColorStop(0.45, FUR.mid); bg.addColorStop(1, FUR.dark);
  g.fillStyle = bg; path(); g.fill();
  g.save(); path(); g.clip();
  // the spine's ridge, catching the light, and the hump over the shoulders, silver-tipped
  const hg = g.createRadialGradient(X(-0.3), Y(1.1), 0, X(0), Y(1.1), (1.8 + hump * 0.5) * u);
  hg.addColorStop(0, FUR.tip); hg.addColorStop(0.45, 'rgba(201,173,134,.55)'); hg.addColorStop(1, 'rgba(201,173,134,0)');
  g.fillStyle = hg; g.fillRect(X(-2.4), Y(-1), X(4.8), Y(4.4));
  const rg = g.createLinearGradient(X(-0.6), 0, X(0.6), 0); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(0.4, 'rgba(255,230,190,.12)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(X(-0.6), Y(-3.9), X(1.2), Y(6.8));
  // fur: strokes along her, from rump to shoulder
  g.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const x = (hash(seed + i) - 0.5) * 3.6, y = -3.6 + hash(seed * 2 + i) * 6.4, l = 0.45 + 0.35 * hash(i * 1.7);
    const near = Math.max(0, 1 - Math.hypot(x * 0.8, y - 1.1) / 2.2);
    g.strokeStyle = near > 0.25 && hash(seed + i * 3) < 0.75 ? `rgba(226,206,170,${0.25 + 0.4 * near})` : x > 0.6 ? 'rgba(30,18,10,.32)' : 'rgba(60,38,22,.28)';
    g.lineWidth = (0.1 + 0.05 * hash(i)) * u;
    const bend = (x > 0 ? 1 : -1) * 0.12;
    g.beginPath(); g.moveTo(X(x), Y(y)); g.quadraticCurveTo(X(x + bend), Y(y + l * 0.5), X(x + bend * 1.6), Y(y + l)); g.stroke();
  }
  // shade down her right flank (away from the sun)
  const sg = g.createLinearGradient(X(0.8), 0, X(2.1), 0); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(20,10,4,.35)');
  g.fillStyle = sg; g.fillRect(X(0.8), Y(-4), X(1.5), Y(7.2));
  g.restore();
  // the stubby tail
  g.fillStyle = FUR.dark; g.beginPath(); g.ellipse(0, Y(-3.95), 0.32 * u, 0.26 * u, 0, 0, 7); g.fill();
}

// The bear, at the origin, as she is now: B from slalomwild.js (phase, face, gait), wake 0..1,
// crouch 0..1 (gathering to spring), leap 0..1 (in the air).
export function drawBear(g, u, B, time, wake, calm = false, crouch = 0, leap = 0) {
  const run = B.phase !== 'wake';
  const air = B.phase === 'lunge' ? Math.sin(leap * Math.PI) : 0;
  // her shadow on the snow, down and to the right (further off, and smaller, while she's in the air)
  if (wake > 0.17) { g.fillStyle = `rgba(110,135,165,${0.28 - 0.1 * air})`; g.beginPath(); g.ellipse((1.3 + 2.6 * air) * u, (1.1 + 2.2 * air) * u, (2.6 - 0.6 * air) * u, (4.0 - 0.8 * air) * u, -B.face, 0, 7); g.fill(); }
  g.save();
  g.rotate(-(run ? B.face : 0));
  if (!run) {
    // waking: her head out of the hole, a shake of snow off it, then up on her feet with a roar
    if (wake < 0.17) { g.restore(); return; }
    if (wake < 0.5) {
      const k = (wake - 0.17) / 0.33;
      g.save(); g.scale(0.55 + 0.45 * k, 0.55 + 0.45 * k);
      // snow still on her head
      head(g, u, 0.6, 0);
      g.fillStyle = 'rgba(251,250,245,.9)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse((hash(i) - 0.5) * 1.6 * u, (0.2 + hash(i + 4) * 0.6) * u, 0.45 * u, 0.3 * u, 0, 0, 7); g.fill(); }
      g.restore(); g.restore(); return;
    }
    const shake = wake < 0.72 ? (calm ? 0 : Math.sin(time * 38) * 0.35 * (1 - (wake - 0.5) / 0.22)) : 0;
    const up = wake < 0.72 ? 0.85 : 0.85 + 0.15 * (wake - 0.72) / 0.28;
    g.scale(up, up);
    const sy0 = body(g, u, B, { stand: true });
    head(g, u, 3.1 * sy0 + 0.9, wake >= 0.72 ? Math.sin(clamp((wake - 0.72) / 0.28, 0, 1) * Math.PI) : 0, shake);
    if (wake < 0.72 && !calm) {
      // the snow she shakes off, flung out round her
      g.fillStyle = 'rgba(251,250,245,.85)';
      for (let i = 0; i < 10; i++) { const a = hash(i * 1.9) * Math.PI * 2, r = 2.2 + ((time * 9 + i) % 3); g.beginPath(); g.arc(Math.cos(a) * r * u, (2.4 + Math.sin(a) * r * 0.7) * u, 0.22 * u, 0, 7); g.fill(); }
    }
    if (wake >= 0.72) breath(g, u, (wake - 0.72) / 0.28, 6, 0.45);
    g.restore(); return;
  }
  const lunge = B.phase === 'lunge', miss = B.phase === 'miss', gather = B.phase === 'gather', got = B.phase === 'got', leave = B.phase === 'leave';
  // snow kicked up behind her (a burst as she springs; a spray as she skids)
  if (!calm && !got) {
    const n = miss ? 9 : gather ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const t = (B.gait * (miss ? 1.2 : 0.5) + i / n) % 1, side = miss ? (hash(i) - 0.5) * 7 : (hash(i) - 0.5) * 2.5;
      g.fillStyle = `rgba(250,250,246,${(miss ? 0.75 : 0.55) * (1 - t)})`; g.beginPath(); g.arc(side * u, (miss ? 2.5 + t * 3 : -4 - t * 3) * u, (0.3 + t * (miss ? 1 : 0.6)) * u, 0, 7); g.fill();
    }
  }
  g.save();
  if (gather) g.scale(1 + 0.05 * crouch, 1);       // bunched up (body() shortens her)
  if (lunge) g.scale(1 + 0.16 * air, 1 + 0.16 * air);              // in the air, nearer you
  if (miss) g.rotate(Math.sin(Math.min(1, B.gait) * 3) * 0.35);    // slewing round in the skid
  const sy = body(g, u, B, { stretch: lunge ? 0.4 + 0.6 * air : 0, crouch: gather ? crouch : 0, skid: miss, stand: got || leave && B.got });
  // the head: low and forward with the ears laid back as she gathers; thrown out ahead in the
  // leap, jaws open; shaking as she skids; swinging over you when she has you
  head(g, u, 3.1 * sy + 0.9 + (lunge ? 0.4 * air : 0) - (gather ? 0.25 * crouch : 0) + (got ? 0.2 : 0), lunge ? 0.6 + 0.4 * air : gather ? 0.3 * crouch : 0, miss ? Math.sin(time * 20) * 0.15 : got ? Math.sin(time * 2.2) * 0.25 : 0, gather ? crouch : lunge ? 0.7 : 0);
  g.restore();
  // her breath in the cold: a growl as she gathers, a huff standing over you
  if (gather && !calm) breath(g, u, crouch, 5.2, 0.5);
  if (got && !calm) breath(g, u, (time * 0.8) % 1, 5, 0.4);
  g.restore();
}
// puffs of breath ahead of her muzzle, k 0..1 through one breath
function breath(g, u, k, at, a) {
  for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(244,247,252,${a * (1 - k)})`; g.beginPath(); g.arc((hash(i) - 0.5) * 1.6 * u, (at + k * 3 + i * 0.7) * u, (0.6 + k + i * 0.2) * u, 0, 7); g.fill(); }
}
// legs, then the body over them, then nothing else (the head is drawn by the caller): pose
// { stretch: 1 a leap's reach, crouch: 0..1 gathered to spring, skid: a slewing stop, stand:
// standing four-square }. A gallop: the forepaws in turn, then the hind paws in turn.
function body(g, u, B, pose) {
  const p = (B.gait || 0) * 0.35, cyc = q => Math.cos((p + q) * Math.PI * 2);
  const st = pose.stretch || 0, cr = pose.crouch || 0, sk = pose.skid || 0, stand = pose.stand;
  const sy = 1 + 0.16 * st - 0.14 * cr;
  const fy = 1.5 * sy, hy = -2.6 * sy;
  for (const sd of [-1, 1]) {
    const q = sd < 0 ? 0 : 0.12;
    // forelegs: reaching ahead and pulling back; in a leap both thrown out ahead, claws spread;
    // gathered, planted a little ahead; skidding, splayed wide
    const fr = stand ? 0.5 : st > 0 ? 3.6 * st : cr > 0 ? 0.9 : sk ? 1.2 : 1.6 * cyc(q) + 0.4;
    const fx = sd * (1.9 + (sk ? 1.2 : 0) + (st > 0 ? 0.8 * st : 0));
    limb(g, u, [sd * 1.45, fy], [fx, fy + fr], sd * 0.35, 1.0, true, st > 0 ? st : sk ? 0.6 : 0);
    // hind legs: pushing off behind; gathered, drawn up under her; in a leap trailing back
    const hr = stand ? -0.4 : st > 0 ? -2.4 * st : cr > 0 ? 1.6 * cr : sk ? -1.4 : 1.5 * cyc(q + 0.5) - 0.4;
    const hx = sd * (1.55 + (sk ? 1.0 : 0) + (cr > 0 ? 0.3 * cr : 0));
    limb(g, u, [sd * 1.35, hy], [hx, hy + hr], sd * 0.45, 1.15, false, 0, '#3e2716');
  }
  torso(g, u, sy, cr + (stand ? 0.3 : 0), B.seed || 1);
  return sy;
}

// She's behind you, off the top of the screen: a warning at the top edge where she is, closer
// the brighter. x: across, in px; k: 0 far .. 1 near.
// alarm: she's crouching to spring (or in the air): the glow goes red and quickens.
export function drawBehind(g, u, x, k, time, alarm = false) {
  const r = (2.2 + 1.2 * k + (alarm ? 0.8 : 0)) * u, a = 0.35 + 0.5 * k, pulse = 0.85 + 0.15 * Math.sin(time * (alarm ? 22 : 9));
  const gr = g.createRadialGradient(x, 0, 0, x, 0, r * 2.4), c = alarm ? '196,52,32' : '122,62,30';
  gr.addColorStop(0, `rgba(${c},${(alarm ? 0.7 : 0.45) * a * pulse})`); gr.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = gr; g.beginPath(); g.ellipse(x, 0, r * 2.4, r * 1.6, 0, 0, Math.PI); g.fill();
  // a paw print, pointing down at you
  g.fillStyle = `rgba(60,34,20,${a})`;
  g.beginPath(); g.ellipse(x, r * 0.75, r * 0.42, r * 0.34, 0, 0, 7); g.fill();
  for (let i = 0; i < 5; i++) { const t = (i - 2) / 2; g.beginPath(); g.arc(x + t * r * 0.48, r * (1.25 - 0.08 * Math.abs(t) * 0) + Math.abs(t) * r * -0.12, r * 0.13, 0, 7); g.fill(); }
}

// A whiteout: the hill fades to white ahead of you, thick from `see` units below you on. k: how
// thick here (fogAt), yAt: the skier's height on the screen in px; see: in units.
export function drawFog(g, w, h, u, yAt, k, see, time) {
  if (k <= 0.01) return;
  // the white, thin round you, thick ahead (and behind, a little)
  const gr = g.createLinearGradient(0, 0, 0, h);
  const at = clamp(yAt / h, 0, 1), near = clamp((yAt + see * u * 0.35) / h, 0, 1), far = clamp((yAt + see * u) / h, 0, 1);
  gr.addColorStop(0, `rgba(242,245,249,${k * 0.8})`);
  gr.addColorStop(Math.max(0, at - 0.12), `rgba(242,245,249,${k * 0.45})`);
  gr.addColorStop(at, `rgba(242,245,249,${k * 0.18})`);
  gr.addColorStop(Math.max(at, near), `rgba(242,245,249,${k * 0.4})`);
  gr.addColorStop(Math.max(at, far), `rgba(242,245,249,${k})`);
  gr.addColorStop(1, `rgba(242,245,249,${k})`);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // the cloud drifting through: soft banks of brighter white moving across
  for (let i = 0; i < 5; i++) {
    const x = ((time * (6 + i * 2) * u + i * 211) % (w + 300)) - 150, y = (0.2 + 0.16 * i) * h;
    const c = g.createRadialGradient(x, y, 0, x, y, 120 + 30 * i);
    c.addColorStop(0, `rgba(255,255,255,${0.22 * k})`); c.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = c; g.fillRect(x - 160, y - 160, 320, 320);
  }
  // snow blowing through it, sideways on the wind: near flakes big and quick, far ones fine
  g.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const near = hash(i * 1.7) , sp = (40 + 70 * near) * u * 0.25, len = (2 + 6 * near) * (u / 4);
    const x = ((hash(i) * (w + 80) + time * sp) % (w + 80)) - 40, y = ((hash(i * 3.1) * h + time * (8 + 10 * near) * u * 0.25 + Math.sin(time * 2 + i) * 6) % h);
    g.strokeStyle = near > 0.6 ? `rgba(255,255,255,${0.75 * k})` : `rgba(206,216,230,${0.5 * k})`;
    g.lineWidth = 0.6 + 1.4 * near;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - len, y - len * 0.25); g.stroke();
  }
}
// In a whiteout the course crews' markers still show: the next gate's flag tops, a dot of its
// colour on each, through the white (so you've something to steer by)
export function drawFogMarks(g, u, pts, color, k, time) {
  if (k <= 0.05) return;
  for (const [x, y] of pts) {
    const pulse = 0.75 + 0.25 * Math.sin(time * 3);
    g.fillStyle = color; g.globalAlpha = Math.min(1, k * 0.8) * pulse;
    g.beginPath(); g.moveTo(x, y - 0.9 * u); g.lineTo(x + 0.7 * u, y); g.lineTo(x, y + 0.9 * u); g.lineTo(x - 0.7 * u, y); g.closePath(); g.fill();
    g.globalAlpha = 1;
  }
}

// The northern lights over the hill at night (slalomwild.js auroraOf says which, how bright, how
// lively): drawn as real aurora looks. Each curtain has a sharp lower edge, its light fading
// upward; its folds travel slowly along it; fine rays stand in it, shimmering and drifting. Green
// (the oxygen line) through most of it, a yellow-green at its brightest foot; a storm's lower edge
// pink and its tops red, a band's tops a faint violet. Worked out on a small grid each frame and
// drawn up soft, with its light on the snow. a: how much of the night it is (0..1). D: the display.
const AUR = { w: 96, h: 60, top: 0.44 };   // (the grid; how far down the screen the sky's light reaches)
const LOOKS = {
  // n curtains; foot: where the lowest edge sits (0 top .. 1 bottom of the grid); tall: their height;
  // rays: how strong the rays; fold: how deep the folds; speed: how quick; bright; pink, red, violet
  arc: { n: 1, foot: 0.6, tall: 0.07, rays: 0.06, fold: 0.012, curve: 0.22, speed: 0.25, bright: 0.6, violet: 0, red: 0, pink: 0 },
  band: { n: 1, foot: 0.62, tall: 0.09, rays: 0.6, fold: 0.032, curve: 0.12, speed: 0.5, bright: 0.85, violet: 0.3, red: 0, pink: 0 },
  curtains: { n: 2, foot: 0.7, tall: 0.085, rays: 0.7, fold: 0.05, curve: 0.08, speed: 0.6, bright: 0.85, violet: 0.25, red: 0.15, pink: 0 },
  storm: { n: 2, foot: 0.74, tall: 0.15, rays: 0.9, fold: 0.07, curve: 0.05, speed: 1.4, bright: 1.15, violet: 0, red: 0.7, pink: 0.6 },
};
let grid = null;
// the rays (fixed, so they drift rather than flicker): where along (0..1), width (columns), how
// bright, drift, shimmer
const RAYS = Array.from({ length: 34 }, (_, i) => ({ x: hash(i * 3.1), w: 0.6 + 2.2 * hash(i * 5.7) ** 2, b: 0.35 + 0.65 * hash(i * 7.3), v: (hash(i * 2.9) - 0.5) * 2, s: 1 + 3 * hash(i * 1.9), p: hash(i) * 6.3 }));
export function drawAurora(g, w, h, a, time, D = { kind: 'v1', k: 1, act: 0, seed: 1 }) {
  if (a <= 0.01 || !D || D.k <= 0.01) return;
  if (D.kind === 'v1') return auroraV1(g, w, h, a, time, D.seed);
  if (!grid) { const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(AUR.w, AUR.h) : typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: AUR.w, height: AUR.h }) : null; if (!c) return; grid = { c, g: c.getContext('2d'), img: new ImageData(AUR.w, AUR.h), r: new Float32Array(AUR.w * AUR.h), gr: new Float32Array(AUR.w * AUR.h), b: new Float32Array(AUR.w * AUR.h) }; }
  const L = LOOKS[D.kind] || LOOKS.band, act = D.act || 0, k = Math.min(1.3, D.k) * a, sd = D.seed || 1, W = AUR.w, H = AUR.h;
  const R = grid.r, G = grid.gr, B = grid.b; R.fill(0); G.fill(0); B.fill(0);
  const t = time * L.speed * (1 + 1.5 * act);
  for (let c = 0; c < L.n; c++) {
    const ph = sd * 1.7 + c * 2.3, foot = H * (L.foot - 0.13 * c), tall = H * L.tall * (1 + 0.5 * act) * (1 - 0.15 * c), lum = L.bright * k * (1 - 0.25 * c);
    for (let x = 0; x < W; x++) {
      const xf = x / W;
      // the lower edge: a long gentle arc across the sky, folds travelling along it
      const edge = foot - H * L.curve * (1 - 4 * (xf - 0.5) ** 2) + H * L.fold * (Math.sin(x * 0.11 + t * 0.7 + ph) + 0.4 * Math.sin(x * 0.17 - t * 0.9 + ph * 2) + 0.3 * Math.sin(x * 0.05 + t * 0.2 + ph * 3));
      // rays: each its own width and brightness, drifting along the curtain and shimmering, some
      // in bright clusters; patches of the curtain brighter and dimmer along it
      let ry = 0;
      for (const q of RAYS) {
        const rx = ((q.x * W + t * q.v * 6 + c * 31) % (W + 12) + W + 12) % (W + 12) - 6, dx = (x - rx) / q.w;
        if (dx > -2.5 && dx < 2.5) ry += q.b * Math.exp(-dx * dx) * (0.6 + 0.4 * Math.sin(t * q.s + q.p));
      }
      ry = Math.min(1.6, ry);
      const ray = (1 - L.rays * 0.75) + L.rays * ry * 0.9, patch = 0.55 + 0.45 * Math.sin(x * 0.06 + t * 0.15 + ph * 4) * Math.sin(x * 0.023 - t * 0.07 + ph);
      const col = lum * ray * patch, hh = tall * (0.7 + 0.9 * L.rays * Math.min(1, ry));
      if (col < 0.01) continue;
      const y0 = Math.max(0, Math.floor(edge - hh * 2.6)), y1 = Math.min(H - 1, Math.ceil(edge + 1.5));
      for (let y = y0; y <= y1; y++) {
        const u = edge - y;                   // rows above the lower edge
        let f;
        if (u < 0) f = Math.max(0, 1 + u / 1.4) * 0.55;          // the sharp lower edge
        else f = Math.min(1, 0.55 + u * 0.9) * Math.exp(-u / hh); // up from it, fading
        if (f < 0.004) continue;
        const v = f * col, q = u / hh, i = y * W + x;
        // the oxygen green, yellow-green at the bright foot; pink below in a storm; red or violet high up
        let r = 0.3 + 0.35 * Math.max(0, 1 - q * 3), gg = 1, bb = 0.55;
        if (L.pink && q < 0.25) { const m = L.pink * (1 - q / 0.25); r += m * 0.9; gg -= m * 0.6; bb += m * 0.5; }
        if (q > 0.55) { const m = Math.min(1, (q - 0.55) / 0.9); r += m * (L.red * 1.4 + L.violet * 0.5); gg -= m * (L.red + L.violet) * 0.85; bb += m * L.violet * 0.7; }
        R[i] += v * r; G[i] += v * gg; B[i] += v * bb;
      }
    }
  }
  const px = grid.img.data;
  for (let i = 0, j = 0; i < W * H; i++, j += 4) { px[j] = Math.min(255, R[i] * 180); px[j + 1] = Math.min(255, G[i] * 180); px[j + 2] = Math.min(255, B[i] * 180); px[j + 3] = 255; }
  grid.g.putImageData(grid.img, 0, 0);
  g.save(); g.globalCompositeOperation = 'lighter';
  // its light on the snow first: a faint wash, brighter up the hill (pink in a storm)
  const wash = g.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, `rgba(70,200,150,${0.09 * k})`); wash.addColorStop(0.45, `rgba(70,180,150,${0.035 * k})`); wash.addColorStop(1, 'rgba(70,180,150,0)');
  g.fillStyle = wash; g.fillRect(0, 0, w, h);
  if (L.pink) { const pw = g.createLinearGradient(0, 0, 0, h * 0.5); pw.addColorStop(0, `rgba(220,80,150,${0.04 * k})`); pw.addColorStop(1, 'rgba(220,80,150,0)'); g.fillStyle = pw; g.fillRect(0, 0, w, h * 0.5); }
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(grid.c, 0, 0, W, H, -w * 0.02, 0, w * 1.04, h * AUR.top);
  // a shooting star now and then (one chance in two every 20 s or so), a quick streak across the top
  const P = 20, n = Math.floor(time / P), at = hash(sd + n * 1.3) * (P - 1), e = (time - n * P - at) / 0.7;
  if (hash(sd * 3 + n) < 0.5 && e > 0 && e < 1) {
    const x0 = w * (0.15 + 0.6 * hash(sd + n)), y0 = h * (0.05 + 0.12 * hash(sd * 2 + n)), Ls = w * 0.25, dir = hash(n * 5.1) < 0.5 ? 1 : -1;
    const x = x0 + dir * Ls * e, y = y0 + Ls * 0.35 * e;
    const gr = g.createLinearGradient(x - dir * 60, y - 21, x, y);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,255,255,${0.9 * a * (1 - e * 0.6)})`);
    g.strokeStyle = gr; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - dir * 60, y - 21); g.lineTo(x, y); g.stroke();
  }
  g.restore();
}
// As through 0.24.0 (SKY_V1): curtains of green fading to violet along their tops, slowly folding;
// a shooting star now and then.
function auroraV1(g, w, h, a, time, seed = 1) {
  if (a <= 0.01) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  // its light on the snow first: a faint green wash, brighter up the hill, drifting with the bands
  const wash = g.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, `rgba(70,200,150,${0.1 * a})`); wash.addColorStop(0.5, `rgba(70,180,150,${0.04 * a})`); wash.addColorStop(1, 'rgba(70,180,150,0)');
  g.fillStyle = wash; g.fillRect(0, 0, w, h);
  // then the curtains: soft folded ribbons, green at their foot fading to violet above, each one
  // smooth (one shape, so no seams), with fine rays combed through them
  for (let c = 0; c < 3; c++) {
    const base = h * (0.1 + 0.09 * c), amp = h * 0.045, ph = seed * 1.7 + c * 2.1, len = h * (0.16 - 0.025 * c);
    const at = x => base + amp * (Math.sin(x * 0.011 + time * 0.22 + ph) + 0.45 * Math.sin(x * 0.029 - time * 0.37 + ph * 2));
    const tall = x => len * (0.7 + 0.3 * Math.sin(x * 0.017 + time * 0.5 + c));
    const al = a * (0.16 - 0.035 * c);
    // drawn in narrow columns edge to edge (never overlapping, so no seams), each column's
    // light following the fold, so the top and the foot both fade right out
    for (let x = 0; x < w; x += 4) {
      const y = at(x + 2), t = tall(x + 2);
      const gr = g.createLinearGradient(0, y - t, 0, y + 8);
      gr.addColorStop(0, 'rgba(150,90,210,0)'); gr.addColorStop(0.45, `rgba(140,100,215,${al * 0.45})`); gr.addColorStop(0.8, `rgba(90,230,160,${al})`); gr.addColorStop(0.9, `rgba(170,255,200,${al * 0.9})`); gr.addColorStop(1, 'rgba(90,230,160,0)');
      g.fillStyle = gr; g.fillRect(x, y - t, 4, t + 8);
    }
    // the rays: fine, uneven, shimmering along the curtain
    g.lineWidth = 1.2; g.lineCap = 'round';
    for (let i = 0; i < w / 9; i++) {
      const x = (i * 9 + hash(seed + c * 31 + i) * 9 + time * (6 + 4 * c)) % (w + 40) - 20, sh = 0.5 + 0.5 * Math.sin(time * (1.5 + hash(i + c)) + i * 1.3);
      if (sh < 0.35) continue;
      const y = at(x), t = tall(x) * (0.6 + 0.4 * hash(i * 3 + c));
      const rg = g.createLinearGradient(0, y - t, 0, y + 3);
      rg.addColorStop(0, 'rgba(160,120,230,0)'); rg.addColorStop(0.8, `rgba(150,255,200,${al * 0.7 * sh})`); rg.addColorStop(1, 'rgba(150,255,200,0)');
      g.strokeStyle = rg; g.beginPath(); g.moveTo(x, y - t); g.lineTo(x, y + 3); g.stroke();
    }
  }
  // a shooting star: one every 9 s or so, a quick streak across the top
  const P = 9, k = (time % P) / 0.7, n = Math.floor(time / P);
  if (k < 1) {
    const x0 = w * (0.15 + 0.6 * hash(seed + n)), y0 = h * (0.05 + 0.12 * hash(seed * 2 + n)), L = w * 0.25;
    const x = x0 + L * k, y = y0 + L * 0.35 * k;
    const gr = g.createLinearGradient(x - 60, y - 21, x, y);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,255,255,${0.9 * a * (1 - k * 0.6)})`);
    g.strokeStyle = gr; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 60, y - 21); g.lineTo(x, y); g.stroke();
  }
  g.restore();
}
