// Slalom's snow: the ground itself, the marks on it, and the skier's tracks. Look only: the
// rules never read any of this.
//
// surface: 'today' (a plain wash, as through 0.50.0), 'groomed' (corduroy left by the
// groomer: fine lines down the fall line, in lanes a machine wide), 'powder' (soft wind
// ripples, shadowed on their downhill side). light: 0 to 1, how much the light shows the
// lie of the hill (broad soft rolls). sparkle: 0 to 1, glints where the sun catches crystals.
// marks: 'today' (short curved dashes), 'tracks' (faint old tracks of skiers gone before),
// 'none'. tracks: your own, 'today' (two even lines) or 'real' (thin crisp lines when you
// carve, a broad brushed band when you skid, kept apart across the way you're going).
// depth: 0 to 1, how much a track reads as cut into the snow. fade: older track is fainter.
export const GROUND_V1 = { surface: 'today', light: 0, sparkle: 0, marks: 'today', tracks: 'today', depth: 0, fade: false };
export const GROUND = { ...GROUND_V1, surface: 'groomed', light: 0.5, sparkle: 0.3, marks: 'tracks', tracks: 'real', depth: 0.6, fade: true };   // Jack's picks, 2026-12-12
export const setGround = o => Object.assign(GROUND, o);

// A number from 0 to 1 that is always the same for the same n.
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, k) => a + (b - a) * k;

// Everything flat on the snow under the things that stand on it. top and bottom: the hill
// distances at the top and bottom of the screen; t: the run's clock.
// lit: by dark, how lit a spot of the hill is (0 to 1), so glints show only where light falls.
export function ground(g, view, top, bottom, sx, sy, u, t, lit = null) {
  const { w, h } = view, G = GROUND;
  const snow = g.createLinearGradient(0, 0, w, h);
  snow.addColorStop(0, '#fbfaf5'); snow.addColorStop(1, '#e6ecf1');
  g.fillStyle = snow; g.fillRect(0, 0, w, h);

  if (G.light > 0) {
    // the lie of the hill: broad rolls across the slope, lit on their uphill faces
    for (let k = Math.floor(top / 70) - 1; k <= Math.floor(bottom / 70) + 1; k++) {
      const y = k * 70 + hash(k + 0.3) * 30, tilt = (hash(k + 0.7) - 0.5) * 18, depth = 0.5 + hash(k + 0.9) * 0.5;
      const y0 = sy(y), gr = g.createLinearGradient(0, y0 - 22 * u, 0, y0 + 22 * u);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.35, `rgba(255,255,255,${0.5 * G.light * depth})`);
      gr.addColorStop(0.62, `rgba(126,152,182,${0.16 * G.light * depth})`); gr.addColorStop(1, 'rgba(126,152,182,0)');
      g.save(); g.translate(w / 2, y0); g.rotate(tilt * Math.PI / 180 * 0.3); g.translate(-w / 2, -y0);
      g.fillStyle = gr; g.fillRect(-w * 0.2, y0 - 22 * u, w * 1.4, 44 * u); g.restore();
    }
  }

  if (G.surface === 'groomed') {
    // corduroy: fine ridges down the fall line, in lanes as wide as the groomer, each lane a
    // little offset and its own tint, with a soft seam where two passes meet
    const lane = 24;
    for (let L = 0; L * lane < 100; L++) {
      const x0 = L * lane + (hash(L) - 0.5) * 2, off = hash(L + 0.4) * 1.3;
      g.fillStyle = L % 2 ? 'rgba(150,172,195,.035)' : 'rgba(255,255,255,.1)';
      g.fillRect(sx(x0), 0, lane * u, h);
      g.strokeStyle = 'rgba(150,172,195,.085)'; g.lineWidth = 0.2 * u;
      g.beginPath();
      for (let x = x0 + off; x < x0 + lane - 0.4; x += 1.3) { g.moveTo(sx(x), 0); g.lineTo(sx(x), h); }
      g.stroke();
      g.strokeStyle = 'rgba(140,160,185,.12)'; g.lineWidth = 0.45 * u;
      g.beginPath(); g.moveTo(sx(x0), 0); g.lineTo(sx(x0), h); g.stroke();
    }
    // a few small clumps the groomer left, each with its shadow down and to the right
    for (let k = Math.floor(top / 5) - 1; k <= Math.floor(bottom / 5) + 1; k++) {
      if (hash(k * 1.7 + 0.3) > 0.3) continue;
      const x = sx(hash(k * 2.3) * 100), y = sy(k * 5 + hash(k * 3.1) * 5), r = (0.18 + 0.2 * hash(k * 4.7)) * u;
      g.fillStyle = 'rgba(130,156,186,.28)'; g.beginPath(); g.ellipse(x + r * 0.5, y + r * 0.55, r * 1.3, r * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(x, y, r * 1.2, r * 0.8, 0, 0, 7); g.fill();   // (few: about ten a screen)
    }
  } else if (G.surface === 'powder') {
    // wind ripples: low soft drifts, each a thin crescent: lit on its upwind face, a soft
    // shadow in its lee
    for (let k = Math.floor(top / 8) - 1; k <= Math.floor(bottom / 8) + 1; k++) {
      const x = hash(k) * 110 - 10, len = 10 + hash(k + 0.5) * 16, y = k * 8 + hash(k + 0.25) * 6, bow = 0.6 + hash(k + 0.6) * 0.9, th = 0.5 + hash(k + 0.8) * 0.5;
      const crescent = (dy, t) => { g.beginPath(); g.moveTo(sx(x), sy(y + dy)); g.quadraticCurveTo(sx(x + len / 2), sy(y + dy - bow - t), sx(x + len), sy(y + dy)); g.quadraticCurveTo(sx(x + len / 2), sy(y + dy - bow + t), sx(x), sy(y + dy)); g.fill(); };
      g.fillStyle = 'rgba(140,165,192,.12)'; crescent(0.45, th);
      g.fillStyle = 'rgba(255,255,255,.55)'; crescent(-0.15, th * 0.6);
    }
  }

  if (G.marks === 'today') {
    // marks in the snow, so the hill can be seen to move even with nothing else in view
    g.strokeStyle = 'rgba(169,188,205,.38)'; g.lineWidth = 0.5 * u; g.lineCap = 'round';
    for (let k = Math.floor(top / 14) - 1; k <= Math.floor(bottom / 14) + 1; k++) {
      const x = hash(k) * 100, len = 4 + hash(k + 0.5) * 9, y = k * 14 + hash(k + 0.25) * 10;
      g.beginPath(); g.moveTo(sx(x), sy(y)); g.quadraticCurveTo(sx(x + len / 2), sy(y - 1.1), sx(x + len), sy(y)); g.stroke();
    }
  } else if (G.marks === 'tracks') {
    // the tracks of skiers gone before: a few lazy S-curves down the hill, each one fading in
    // and out, faint enough never to be mistaken for the way to go
    g.strokeStyle = 'rgba(150,172,193,.13)'; g.lineWidth = 0.28 * u; g.lineCap = 'round';
    for (let k = Math.floor(top / 120) - 1; k <= Math.floor(bottom / 120) + 1; k++) {
      for (let j = 0; j < 2; j++) {
        const n = k * 2 + j, x0 = 10 + hash(n) * 80, amp = 6 + hash(n + 0.2) * 10, per = 30 + hash(n + 0.4) * 25, ph = hash(n + 0.6) * 6.3, y0 = k * 120 + hash(n + 0.8) * 60, len = 70 + hash(n + 0.1) * 60;
        if (y0 > bottom + 4 || y0 + len < top - 4) continue;
        for (const o of [-0.7, 0.7]) {
          g.beginPath();
          for (let y = y0; y <= y0 + len; y += 2) {
            const x = x0 + amp * Math.sin((y / per) * Math.PI * 2 + ph) + o;
            if (y === y0) g.moveTo(sx(x), sy(y)); else g.lineTo(sx(x), sy(y));
          }
          g.stroke();
        }
      }
    }
  }

  if (G.sparkle > 0) {
    // glints: tiny four-point stars that catch the light for a moment and go
    const cell = 7;
    for (let k = Math.floor(top / cell) - 1; k <= Math.floor(bottom / cell) + 1; k++) {
      for (let c = 0; c < 100 / cell; c++) {
        const n = k * 31 + c;
        if (hash(n) > G.sparkle * 0.55) continue;
        const x = (c + hash(n + 0.3)) * cell, y = (k + hash(n + 0.5)) * cell;
        const on = Math.max(0, Math.sin(t * (1.2 + hash(n + 0.7) * 1.6) + hash(n + 0.9) * 40));
        if (on < 0.6) continue;
        const seen = lit ? lit(x, y) : 1;
        if (seen < 0.05) continue;
        const a = (on - 0.6) / 0.4 * seen, r = (0.35 + hash(n + 0.1) * 0.35) * a * u, X = sx(x), Y = sy(y);
        g.strokeStyle = `rgba(255,255,255,${0.95 * a})`; g.lineWidth = 0.12 * u;
        g.beginPath(); g.moveTo(X - r * 2, Y); g.lineTo(X + r * 2, Y); g.moveTo(X, Y - r * 2); g.lineTo(X, Y + r * 2); g.stroke();
        g.fillStyle = `rgba(255,252,240,${a})`; g.beginPath(); g.arc(X, Y, r * 0.5, 0, 7); g.fill();
      }
    }
  }
}

// The skier's own tracks. trail: points down the hill ({ x, y } or { gap }), o: where the
// skier is now, down: whether they're down (no line to them then).
// surf: what the snow is at a spot ('deep', 'ice' or null), to change the tracks there.
export function tracks(g, u, trail, o, down, sx, sy, surf = null) {
  if (!trail || !trail.length) return;
  // flow through moguls (five clean rows and on): the tracks glow faintly gold underneath
  if (trail.some(p => p.glow)) {
    g.save(); g.lineCap = 'round';
    for (const [wd, a] of [[3.6, 0.13], [1.8, 0.2]]) {
      g.strokeStyle = `rgba(226,178,84,${a})`; g.lineWidth = wd * u;
      g.beginPath();
      for (let i = 1; i < trail.length; i++) {
        const p = trail[i - 1], q = trail[i];
        if (!q.glow || p.gap || q.gap) continue;
        g.moveTo(sx(p.x), sy(p.y)); g.lineTo(sx(q.x), sy(q.y));
      }
      g.stroke();
    }
    g.restore();
  }
  const G = GROUND;
  if (G.tracks !== 'real') {
    g.strokeStyle = 'rgba(150,172,193,.8)'; g.lineWidth = 0.42 * u; g.lineJoin = 'round';
    for (const off of [-1.25, 1.25]) {
      g.beginPath();
      let pen = false;
      for (const p of trail) {
        if (p.gap) { pen = false; continue; }
        if (pen) g.lineTo(sx(p.x + off), sy(p.y)); else g.moveTo(sx(p.x + off), sy(p.y));
        pen = true;
      }
      if (pen && !down) g.lineTo(sx(o.x + off), sy(o.y));
      g.stroke();
    }
    return;
  }
  // Real tracks, drawn as runs of points between gaps (jumps, falls).
  const runs = [[]];
  for (const p of trail) { if (p.gap) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(p); }
  if (!down && runs[runs.length - 1].length) runs[runs.length - 1].push({ x: o.x, y: o.y });
  const total = trail.length;
  let seen = 0;
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const pts of runs) {
    if (pts.length < 2) { seen += pts.length; continue; }
    // the way the skis point at each point, and how hard they were skidding there: a turn
    // sharper than the skis can carve smears sideways
    const dirs = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      return { nx: dy / d, ny: -dx / d, slope: dx / (dy || 1) };
    });
    const skid = pts.map((p, i) => {
      if (i === 0 || i === pts.length - 1) return 0;
      const dy = (pts[i + 1].y - pts[i - 1].y) / 2 || 1;
      return Math.max(0, Math.min(1, (Math.abs(dirs[i + 1].slope - dirs[i - 1].slope) / dy - 0.05) * 5));
    });
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], da = dirs[i - 1], db = dirs[i];
      const age = G.fade ? Math.max(0.15, (seen + i) / total) : 1;
      const k = (skid[i - 1] + skid[i]) / 2, half = 1.3, on = surf ? surf(b.x, b.y) : null;
      if (on === 'deep') {
        // one trench through deep snow: shade along its bottom, its far wall lit
        g.strokeStyle = `rgba(150,172,196,${0.42 * age})`; g.lineWidth = 3.6 * u;
        g.beginPath(); g.moveTo(sx(a.x), sy(a.y)); g.lineTo(sx(b.x), sy(b.y)); g.stroke();
        g.strokeStyle = `rgba(118,142,172,${0.35 * age})`; g.lineWidth = 1.4 * u;
        g.beginPath(); g.moveTo(sx(a.x + 0.3), sy(a.y)); g.lineTo(sx(b.x + 0.3), sy(b.y)); g.stroke();
        continue;
      }
      const iceK = on === 'ice' ? 0.3 : 1;
      if (k > 0.05 && iceK === 1) {
        // a skid: the snow between and around the skis is brushed flat
        g.strokeStyle = `rgba(168,188,208,${0.28 * k * age})`; g.lineWidth = (half * 2 + 1.2) * u;
        g.beginPath(); g.moveTo(sx(a.x), sy(a.y)); g.lineTo(sx(b.x), sy(b.y)); g.stroke();
      }
      for (const s of [-1, 1]) {
        const ax = a.x + s * da.nx * half, ay = a.y + s * da.ny * half, bx = b.x + s * db.nx * half, by = b.y + s * db.ny * half;
        if (G.depth > 0 && iceK === 1) {
          // a groove: its far wall in shade, its near lip catching the light
          g.strokeStyle = `rgba(110,135,165,${0.45 * G.depth * age * (1 - k * 0.6)})`; g.lineWidth = 0.22 * u;
          g.beginPath(); g.moveTo(sx(ax + 0.2), sy(ay + 0.12)); g.lineTo(sx(bx + 0.2), sy(by + 0.12)); g.stroke();
          g.strokeStyle = `rgba(255,255,255,${0.9 * G.depth * age})`; g.lineWidth = 0.16 * u;
          g.beginPath(); g.moveTo(sx(ax - 0.22), sy(ay - 0.1)); g.lineTo(sx(bx - 0.22), sy(by - 0.1)); g.stroke();
        }
        g.strokeStyle = `rgba(140,163,188,${(0.75 - 0.4 * k) * age * iceK})`; g.lineWidth = lerp(0.26, 0.5, k) * u * (iceK < 1 ? 0.6 : 1);
        g.beginPath(); g.moveTo(sx(ax), sy(ay)); g.lineTo(sx(bx), sy(by)); g.stroke();
      }
    }
    seen += pts.length;
  }
}
