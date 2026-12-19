// The app's name pressed into the snow below the start (FLOW.title; Jack, 2026-12-19: "press the
// app name into the snow at the start in a more beautiful and realistic way and use a more
// beautiful (but still legible) font").
//
// The word is drawn once into its own canvas and kept (it costs nothing per frame after that):
//   floor    the snow at the bottom of each letter, a touch greyer and bluer than the surface
//   walls    the wall nearest the sun throws a soft shadow across the floor; the far wall
//            catches the light (both inner shadows, from the game's own sun: shadowsAt)
//   lip      the snow pushed up round the edge: a thin bright rim on the sunny side and a soft
//            shade on the other, as a boot heel leaves it
//   crumbs   little lumps knocked off the edge, some fallen in, and a few glints of frost
// The fonts are bundled (assets/fonts, OFL): TITLE_FONTS. Playfair Display italic is my read: it
// leans like a turn, reads at a glance, and its thick strokes take the shading well.
export const TITLE_FONTS = {
  fraunces: { family: 'Slalom Fraunces', weight: 600, file: 'fraunces-latin-600-normal.woff2', name: 'Fraunces', track: 0.01 },
  playfair: { family: 'Slalom Playfair', weight: 700, style: 'italic', file: 'playfair-display-latin-700-italic.woff2', name: 'Playfair Display italic', track: 0.01 },
  gloock: { family: 'Slalom Gloock', weight: 400, file: 'gloock-latin-400-normal.woff2', name: 'Gloock', track: 0.02 },
  youngserif: { family: 'Slalom Young Serif', weight: 400, file: 'young-serif-latin-400-normal.woff2', name: 'Young Serif', track: 0.01 },
  caslon: { family: 'Libre Caslon Text', weight: 700, file: 'libre-caslon-text-latin-700-normal.woff2', name: 'Libre Caslon (the old banner)', track: 0.02 },
  jost: { family: 'Jost', weight: 500, file: 'jost-latin-500-normal.woff2', name: 'Jost (the game’s words)', track: 0.05 },
};
export const fontOf = k => TITLE_FONTS[k] || TITLE_FONTS[k === 'serif' ? 'caslon' : k === 'sans' ? 'jost' : 'playfair'];
const cssOf = (F, px) => `${F.style || 'normal'} ${F.weight} ${px.toFixed(1)}px "${F.family}", Georgia, serif`;

// The font, loaded once (resolves true when it can be drawn; false where fonts can't load).
const loading = new Map();
export function loadFont(k, base = 'assets/fonts/') {
  const F = fontOf(k);
  if (loading.has(F.family)) return loading.get(F.family);
  let p;
  try {
    if (typeof FontFace === 'undefined' || typeof document === 'undefined') p = Promise.resolve(false);
    else {
      const ff = new FontFace(F.family, `url(${base}${F.file})`, { weight: String(F.weight), style: F.style || 'normal' });
      p = ff.load().then(f => { document.fonts.add(f); return true; }).catch(() => false);
    }
  } catch { p = Promise.resolve(false); }
  loading.set(F.family, p);
  return p;
}

// a little seeded noise, so the crumbs are the same every time the word is drawn
const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

const cache = new Map();
// word, font key, px (the letters' size in screen pixels), dpr, sh (the sun's shadow: { a, k }),
// night, look ('carved' | 'ink'). Returns { canvas, w, h } in screen pixels (canvas at dpr).
export function pressed(word, fk, px, dpr, sh, night, look = 'carved') {
  const a = sh && isFinite(sh.a) ? sh.a : 0.55;
  const key = [word, fk, Math.round(px), dpr, Math.round(a * 10), night ? 1 : 0, look].join('|');
  const hit = cache.get(key);
  if (hit) return hit;
  if (cache.size > 12) cache.clear();
  const F = fontOf(fk), m = Math.ceil(px * 0.35);
  const probe = (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(4, 4) : document.createElement('canvas')).getContext('2d');
  probe.font = cssOf(F, px);
  if ('letterSpacing' in probe) probe.letterSpacing = (px * F.track).toFixed(1) + 'px';
  const tw = Math.ceil(probe.measureText(word).width + px * F.track * word.length), W = tw + m * 2, H = Math.ceil(px * 1.35) + m * 2;
  const mk = () => { const c = document.createElement('canvas'); c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); return [c, g]; };
  const text = (g, dx = 0, dy = 0) => {
    g.font = cssOf(F, px); g.textAlign = 'center'; g.textBaseline = 'middle';
    if ('letterSpacing' in g) g.letterSpacing = (px * F.track).toFixed(1) + 'px';
    g.fillText(word, W / 2 + dx, H / 2 + dy);
  };
  const [out, g] = mk();
  // the light comes from opposite the shadows: (lx, ly) points toward the sun
  const lx = -Math.sin(a), ly = -Math.cos(a), d = Math.max(1.2, px * 0.045);
  if (look === 'ink') {
    g.fillStyle = night ? 'rgba(233,238,242,.8)' : 'rgba(22,38,58,.84)';
    g.shadowColor = night ? 'rgba(11,21,36,.6)' : 'rgba(255,255,255,.9)'; g.shadowBlur = px * 0.1;
    text(g);
    const r = { canvas: out, w: W, h: H }; cache.set(key, r); return r;
  }
  // the mask: the letters, their edges nibbled a little (the snow doesn't cut clean)
  const [mask, mg] = mk();
  mg.fillStyle = '#fff'; text(mg);
  const R = rnd(word.length * 7919 + Math.round(px));
  let edge = [];
  try {
    const id = mg.getImageData(0, 0, mask.width, mask.height), A = id.data, cw = mask.width, ch = mask.height, step = Math.max(2, Math.round(dpr * 2));
    for (let y = step; y < ch - step; y += step) for (let x = step; x < cw - step; x += step) {
      const i = (y * cw + x) * 4 + 3, v = A[i];
      if (v > 40 && v < 215) edge.push([x / dpr, y / dpr]);
    }
  } catch { edge = []; }
  mg.globalCompositeOperation = 'destination-out';
  for (const [x, y] of edge) if (R() < 0.22) { mg.beginPath(); mg.arc(x + (R() - 0.5) * d, y + (R() - 0.5) * d, d * (0.25 + R() * 0.45), 0, Math.PI * 2); mg.fill(); }
  mg.globalCompositeOperation = 'source-over';
  mg.fillStyle = '#fff';
  for (const [x, y] of edge) if (R() < 0.14) { mg.beginPath(); mg.arc(x + (R() - 0.5) * d * 1.4, y + (R() - 0.5) * d * 1.4, d * (0.2 + R() * 0.35), 0, Math.PI * 2); mg.fill(); }
  const shape = (c2, fill) => { c2.save(); c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalCompositeOperation = 'destination-in'; c2.drawImage(mask, 0, 0); c2.restore(); if (fill) { /* (kept for symmetry) */ } };

  // 1. the lip round the outside: bright on the sunny side's far edge, a soft shade nearest the sun
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.filter = `blur(${(d * 0.45 * dpr).toFixed(1)}px)`;
  g.globalAlpha = night ? 0.25 : 0.9;
  g.drawImage(tint(mask, night ? '#9fb3cf' : '#ffffff'), -lx * d * 0.7 * dpr, -ly * d * 0.7 * dpr);
  g.globalAlpha = night ? 0.5 : 0.38;
  g.drawImage(tint(mask, night ? '#02060e' : '#6f8db3'), lx * d * 0.55 * dpr, ly * d * 0.55 * dpr);
  g.restore();
  // 2. the floor: the snow down in the letters, greyer and bluer, a little deeper toward the sun
  const [fl, fg] = mk();
  const grd = fg.createLinearGradient(W / 2 + lx * px * 0.5, H / 2 + ly * px * 0.5, W / 2 - lx * px * 0.5, H / 2 - ly * px * 0.5);
  if (night) { grd.addColorStop(0, '#5a6c8a'); grd.addColorStop(1, '#73859f'); }
  else { grd.addColorStop(0, '#d3dfec'); grd.addColorStop(1, '#e8eff7'); }
  fg.fillStyle = grd; fg.fillRect(0, 0, W, H);
  // grain in the floor, and a few glints of frost
  for (let i = 0; i < W * H / 9; i++) { fg.fillStyle = R() < 0.5 ? `rgba(255,255,255,${(0.05 + R() * 0.12).toFixed(2)})` : `rgba(70,100,140,${(0.03 + R() * 0.07).toFixed(2)})`; fg.fillRect(R() * W, R() * H, 0.8, 0.8); }
  // 3. the walls: the one nearest the sun shades the floor beside it; the far one is lit
  fg.save();
  fg.setTransform(1, 0, 0, 1, 0, 0);
  fg.filter = `blur(${(d * 0.7 * dpr).toFixed(1)}px)`;
  fg.drawImage(hole(mask, night ? 'rgba(0,4,12,.85)' : 'rgba(48,74,110,.78)'), -lx * d * 1.3 * dpr, -ly * d * 1.3 * dpr);
  fg.filter = `blur(${(d * 0.25 * dpr).toFixed(1)}px)`;
  fg.drawImage(hole(mask, night ? 'rgba(150,175,215,.35)' : 'rgba(255,255,255,1)'), lx * d * 0.8 * dpr, ly * d * 0.8 * dpr);
  fg.restore();
  shape(fg);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(fl, 0, 0); g.restore();
  // 4. crumbs: lumps knocked off the edge, lit on their sunny side, and glints round the word
  for (const [x, y] of edge) {
    if (R() > 0.03) continue;
    const r = d * (0.15 + R() * 0.25), cx = x + (R() - 0.5) * d * 2.4, cy = y + (R() - 0.5) * d * 2.4;
    g.fillStyle = night ? 'rgba(0,4,12,.45)' : 'rgba(80,110,150,.35)';
    g.beginPath(); g.arc(cx - lx * r * 0.6, cy - ly * r * 0.6, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = night ? 'rgba(170,190,220,.6)' : '#ffffff';
    g.beginPath(); g.arc(cx, cy, r * 0.9, 0, Math.PI * 2); g.fill();
  }
  if (!night) for (let i = 0; i < 14; i++) {
    const p = edge[Math.floor(R() * edge.length)];
    if (!p) break;
    g.fillStyle = `rgba(255,255,255,${(0.7 + R() * 0.3).toFixed(2)})`;
    const s = 0.5 + R() * 0.8;
    g.fillRect(p[0] + (R() - 0.5) * d * 4, p[1] + (R() - 0.5) * d * 4, s, s);
  }
  const res = { canvas: out, w: W, h: H };
  cache.set(key, res);
  return res;
}
// the mask in one colour
function tint(mask, color) {
  const c = document.createElement('canvas'); c.width = mask.width; c.height = mask.height;
  const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0);
  return c;
}
// everything but the mask, in one colour (an inner shadow's source), with room round it
function hole(mask, color) {
  const c = document.createElement('canvas'); c.width = mask.width; c.height = mask.height;
  const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-out'; g.drawImage(mask, 0, 0);
  return c;
}
