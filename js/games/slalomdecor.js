// Little things on the snow in a Free ride (Jack, 2026-12-17, from the Zen sketch): winterberries,
// gold grass, frost flowers, rose hips, wind ripples, animal tracks. Each placed by the hill's own
// distance down (the same things in the same places on the same run), always off her line: never
// between one gate and the next, on ice, ponds, moguls or any snow that matters, or near trees,
// rocks and towers. Only to look at: nothing here touches the skier. (The sketch's lichen rocks,
// aspen saplings, cairns and ice shards are left out: each looked like something to hit.)

export const DECOR = {
  berries: { label: 'Winterberries', about: 'Bare red twigs heavy with scarlet berries, snow on top.', w: 1.2 },
  grass: { label: 'Golden grass', about: 'Tufts of dry gold grass poking through, swaying a little.', w: 1.3 },
  frost: { label: 'Frost flowers', about: 'Six-pointed ice crystals, pale blue and lilac, twinkling.', w: 1 },
  rosehips: { label: 'Rose hips', about: 'Arching canes with glossy orange-red hips.', w: 0.8 },
  ripples: { label: 'Wind ripples', about: 'Sastrugi: the wind’s waves in the snow, blue in their shadows.', w: 0.7 },
  tracks: { label: 'Animal tracks', about: 'A hare’s bounds or a fox’s neat line crossing the slope.', w: 0.5 },
};
export const DECOR_KEYS = Object.keys(DECOR);
// (sparse: Jack, 2026-12-18, "there is too much little plant life on the hill": about a fifth of 'some')
const DENS = { sparse: [0.22, 0, 0], few: [0.35, 0, 0], some: [0.75, 0.3, 0], lush: [0.95, 0.7, 0.35] };
const ROW = 6;
const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// off her line: not near the way from one gate to the next (clear: how far, in hill units), not
// in any patch of snow that matters, not on a lake, clear of trees, rocks and towers. Ripples and
// tracks lie flat in the snow: they keep only out of the patches.
const center = q => (q.kind === 'single' ? q.pole : q.x != null ? q.x : q.pole);
export function offLine(S, it, clear, inPatch) {
  for (const p of S.patches || []) if (inPatch(p, it.x, it.y)) return false;
  if (it.kind === 'ripples' || it.kind === 'tracks') return true;
  const gs = S.gates || [];
  for (let i = 0; i + 1 < gs.length; i++) {
    const a = gs[i], b = gs[i + 1];
    if (it.y < a.y - 3 || it.y > b.y + 3) continue;
    const ax = center(a), bx = center(b), t = Math.max(0, Math.min(1, (it.y - a.y) / Math.max(1, b.y - a.y))), lx = ax + (bx - ax) * t;
    if (Math.abs(it.x - lx) < clear) return false;
  }
  if (S.lakes && S.lakes.some(l => it.y >= l.y0 - 2 && it.y <= l.y1 + 2)) return false;
  for (const t of S.obs || []) if (Math.abs(t.y - it.y) < (t.r || 2) + 3 && Math.abs(t.x - it.x) < (t.r || 2) + 3) return false;
  return true;
}

// The things in view (and a little beyond), placed once per row of the hill, and only once the
// hill is laid out past that row (so the gates and patches round it are known).
// o: { density: few | some | lush, kinds, clear, inPatch }
const cache = new Map();
let forS = null;
export function decorIn(S, top, bottom, o = {}) {
  if (S !== forS) { cache.clear(); forS = S; }
  const kinds = (o.kinds || DECOR_KEYS).filter(k => DECOR[k]);
  const dens = DENS[o.density || 'some'] || DENS.some;
  const out = [];
  if (!kinds.length || o.density === 'none') return out;
  const tw = kinds.reduce((a, k) => a + DECOR[k].w, 0), laid = S.gen ? S.gen.y : Infinity;
  for (let r = Math.floor((top - 16) / ROW); r <= Math.floor((bottom + 8) / ROW); r++) {
    let list = cache.get(r);
    if (!list) {
      if ((r + 1) * ROW + 40 > laid) continue;
      list = [];
      const seed = (S.seed || 1) * 0.013 + r * 1.618;
      for (let j = 0; j < 3; j++) {
        if (rnd(seed + j * 7.7) > dens[j]) continue;
        const x = 5 + rnd(seed + j * 3.3 + 1) * 90, y = r * ROW + rnd(seed + j * 5.1 + 2) * ROW;
        let pickW = rnd(seed + j * 9.9 + 3) * tw, kind = kinds[0];
        for (const k of kinds) { pickW -= DECOR[k].w; if (pickW <= 0) { kind = k; break; } }
        const it = { kind, x, y, s: 1.05 + rnd(seed + j * 2.2 + 4) * 0.55, n: seed * 10 + j, dir: rnd(seed + j + 5) < 0.5 ? -1 : 1, passed: false, hit: -9 };
        if (o.inPatch && !offLine(S, it, o.clear ?? 9, o.inPatch)) continue;
        list.push(it);
      }
      cache.set(r, list);
      // rows behind and long gone are forgotten
      for (const k of cache.keys()) if (k < r - 80) cache.delete(k);
    }
    for (const it of list) if (it.y > top - 16 && it.y < bottom + 8) out.push(it);
  }
  return out;
}

const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
// draw one: X, Y its foot on the screen, u the unit, T the clock, sw a sway (0 still)
export function drawDecor(g, it, X, Y, u, T, sw = 0) {
  const r = k => rnd(it.n + k), s = it.s * u;
  g.save(); g.translate(X, Y);
  const shadow = (w, h, a = 0.14) => { g.fillStyle = `rgba(60,80,110,${a})`; g.beginPath(); g.ellipse(0.4 * s, 0.25 * s, w * s, h * s, 0, 0, 7); g.fill(); };
  const sway = (k, amt = 1) => (Math.sin(T * 1.3 + it.n + k) * 0.05 + sw * Math.sin(T * 14 + k) * 0.18) * amt;
  switch (it.kind) {
    case 'berries': {
      shadow(1.6, 0.6);
      g.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.28 + sway(i), L = (2 + r(i) * 1.6) * s;
        const ex = Math.cos(a) * L, ey = Math.sin(a) * L;
        g.strokeStyle = '#5a3b2a'; g.lineWidth = 0.18 * s;
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(ex * 0.4, ey * 0.6, ex, ey); g.stroke();
        for (let b = 0; b < 3; b++) {
          const f = 0.45 + b * 0.22, bx = ex * f + (r(i * 3 + b) - 0.5) * 0.5 * s, by = ey * f;
          g.fillStyle = b % 2 ? '#c8322a' : '#e0483a'; g.beginPath(); g.arc(bx, by, 0.3 * s, 0, 7); g.fill();
          g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(bx - 0.1 * s, by - 0.1 * s, 0.09 * s, 0, 7); g.fill();
        }
        g.fillStyle = '#fbfdff'; g.beginPath(); g.ellipse(ex, ey - 0.1 * s, 0.35 * s, 0.16 * s, 0, 0, 7); g.fill();
      }
      break;
    }
    case 'grass': {
      g.lineCap = 'round';
      const cols = ['#c9a24a', '#e2c06a', '#a8823a', '#d8b25a'];
      for (let i = 0; i < 11; i++) {
        const a = -Math.PI / 2 + (r(i) - 0.5) * 1.3 + sway(i, 1.4), L = (1.4 + r(i + 20) * 2) * s;
        g.strokeStyle = cols[i % 4]; g.lineWidth = 0.13 * s;
        g.beginPath(); g.moveTo((r(i + 40) - 0.5) * 0.8 * s, 0); g.quadraticCurveTo(Math.cos(a) * L * 0.3, Math.sin(a) * L * 0.7, Math.cos(a + 0.3 * it.dir) * L, Math.sin(a + 0.3 * it.dir) * L); g.stroke();
      }
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(0, 0.05 * s, 0.9 * s, 0.25 * s, 0, 0, 7); g.fill();
      break;
    }
    case 'frost': {
      for (let i = 0; i < 5; i++) {
        const cx = (r(i) - 0.5) * 4 * s, cy = (r(i + 9) - 0.5) * 2.2 * s, R = (0.5 + r(i + 3) * 0.8) * s;
        const tw = 0.55 + 0.45 * Math.sin(T * 2.2 + it.n + i * 1.7);
        const hue = i % 2 ? 205 : 265;
        g.strokeStyle = hsl(hue, 60, 72, 0.9); g.lineWidth = 0.12 * s; g.lineCap = 'round';
        for (let k = 0; k < 6; k++) {
          const a = k * Math.PI / 3 + it.n, ex = Math.cos(a) * R, ey = Math.sin(a) * R * 0.6;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + ex, cy + ey); g.stroke();
          g.beginPath(); g.moveTo(cx + ex * 0.55, cy + ey * 0.55); g.lineTo(cx + ex * 0.55 + Math.cos(a + 0.8) * R * 0.3, cy + ey * 0.55 + Math.sin(a + 0.8) * R * 0.18); g.stroke();
        }
        g.fillStyle = `rgba(255,255,255,${0.6 + 0.4 * tw})`; g.beginPath(); g.arc(cx, cy, 0.16 * s * (0.6 + tw), 0, 7); g.fill();
      }
      break;
    }
    case 'rosehips': {
      shadow(1.7, 0.6);
      g.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const d = (i - 1.5) * 0.9 * s, top = -(1.8 + r(i) * 1.2) * s, end = d + (i < 2 ? -1.4 : 1.4) * s;
        g.strokeStyle = '#6e4630'; g.lineWidth = 0.16 * s;
        g.beginPath(); g.moveTo(d * 0.3, 0); g.quadraticCurveTo(d, top * 1.4, end, top * 0.4); g.stroke();
        for (let b = 0; b < 3; b++) {
          const f = 0.35 + b * 0.25, bx = d * 0.3 + (end - d * 0.3) * f, by = top * (1 - Math.abs(f - 0.55) * 1.4) * 0.95;
          g.fillStyle = b === 1 ? '#e0662f' : '#c9452a'; g.beginPath(); g.ellipse(bx, by + 0.3 * s, 0.24 * s, 0.34 * s, 0.3, 0, 7); g.fill();
          g.fillStyle = '#3a2a20'; g.fillRect(bx - 0.05 * s, by - 0.05 * s, 0.1 * s, 0.15 * s);
        }
      }
      break;
    }
    case 'ripples': {
      g.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const y = (i - 2) * 1.1 * s, L = (7 + r(i) * 6) * s, x0 = -L / 2 + (r(i + 4) - 0.5) * 3 * s;
        g.strokeStyle = 'rgba(150,178,210,.42)'; g.lineWidth = 0.32 * s;
        g.beginPath(); g.moveTo(x0, y);
        for (let k = 1; k <= 8; k++) g.lineTo(x0 + L * k / 8, y + Math.sin(k * 1.3 + it.n) * 0.25 * s);
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 0.12 * s; g.beginPath(); g.moveTo(x0, y - 0.2 * s);
        for (let k = 1; k <= 8; k++) g.lineTo(x0 + L * k / 8, y - 0.2 * s + Math.sin(k * 1.3 + it.n) * 0.25 * s);
        g.stroke();
      }
      break;
    }
    case 'tracks': {
      g.fillStyle = 'rgba(110,132,165,.42)';
      const hare = r(0) < 0.5, ang = it.dir * (0.5 + r(1) * 0.6);
      g.rotate(ang);
      for (let i = -6; i <= 6; i++) {
        const x = i * (hare ? 2.4 : 1.1) * s, wob = Math.sin(i * 0.7 + it.n) * 0.4 * s;
        if (hare) {
          g.beginPath(); g.ellipse(x, wob - 0.35 * s, 0.42 * s, 0.17 * s, 0, 0, 7); g.fill();
          g.beginPath(); g.ellipse(x, wob + 0.35 * s, 0.42 * s, 0.17 * s, 0, 0, 7); g.fill();
          g.beginPath(); g.arc(x - 0.9 * s, wob - 0.05 * s, 0.14 * s, 0, 7); g.fill();
          g.beginPath(); g.arc(x - 1.3 * s, wob + 0.12 * s, 0.14 * s, 0, 7); g.fill();
        } else { g.beginPath(); g.ellipse(x, wob + (i % 2 ? 0.2 : -0.2) * s, 0.22 * s, 0.17 * s, 0, 0, 7); g.fill(); }
      }
      break;
    }
  }
  g.restore();
}
