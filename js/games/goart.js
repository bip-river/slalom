// Go: how the board and stones are drawn. One point of the grid is 100 units; the board
// has PAD units of margin, so its viewBox is "0 0 side side" with side = (n - 1) * 100 + 2 * PAD.
// Points are numbered row by row from the top left: index = row * n + column.

export const PAD = 62;
export const side = n => (n - 1) * 100 + 2 * PAD;
export const px = i => PAD + i * 100;

// The marked points of each board size.
export function stars(n) {
  if (n < 9) return [];
  if (n === 9) return [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]];
  const e = n === 13 ? 3 : 3, m = (n - 1) / 2, f = n - 1 - e;
  const s = [[e, e], [f, e], [m, m], [e, f], [f, f]];
  if (n === 19) s.push([m, e], [e, m], [f, m], [m, f]);
  return s;
}

export const STYLES = {
  // A: honey-colored wood, stones with a soft shine.
  wood: {
    board: s => `<rect width="${s}" height="${s}" rx="26" fill="#d9ae62"/>` +
      `<rect width="${s}" height="${s}" rx="26" fill="url(#go-grain)"/>` +
      `<rect x="3" y="3" width="${s - 6}" height="${s - 6}" rx="24" fill="none" stroke="#7a5524" stroke-width="6"/>`,
    line: '#3d2a12', lineW: 5, star: 13,
    defs: `<linearGradient id="go-grain" x1="0" y1="0" x2="1" y2=".18"><stop offset="0" stop-color="#e6c078" stop-opacity=".9"/><stop offset=".35" stop-color="#cf9f52" stop-opacity=".5"/><stop offset=".6" stop-color="#e2ba70" stop-opacity=".7"/><stop offset="1" stop-color="#c7964a" stop-opacity=".8"/></linearGradient>` +
      `<radialGradient id="go-b" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#5a5550"/><stop offset=".45" stop-color="#1c1917"/><stop offset="1" stop-color="#0b0a09"/></radialGradient>` +
      `<radialGradient id="go-w" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f3ecd9"/><stop offset="1" stop-color="#cdbf9d"/></radialGradient>`,
    stone: (x, y, c) => `<ellipse cx="${x + 3}" cy="${y + 7}" rx="46" ry="45" fill="#00000040"/><circle cx="${x}" cy="${y}" r="46" fill="url(#go-${c === 1 ? 'b' : 'w'})"/>`,
    mark: c => (c === 1 ? '#f8f3e4' : '#1c1917'),
  },
  // B: a grid ruled in ink on ivory paper, flat stones.
  paper: {
    board: s => `<rect width="${s}" height="${s}" rx="26" fill="#f8f3e4"/>` +
      `<rect x="3" y="3" width="${s - 6}" height="${s - 6}" rx="24" fill="none" stroke="#1c191733" stroke-width="5"/>`,
    line: '#1c1917', lineW: 4, star: 12, defs: '',
    stone: (x, y, c) => c === 1
      ? `<circle cx="${x}" cy="${y}" r="45" fill="#1c1917"/>`
      : `<circle cx="${x}" cy="${y}" r="43" fill="#f8f3e4" stroke="#1c1917" stroke-width="6"/>`,
    mark: c => (c === 1 ? '#f8f3e4' : '#a52a21'),
  },
  // C: dark slate with pale lines, stones like polished pebbles.
  slate: {
    board: s => `<rect width="${s}" height="${s}" rx="26" fill="#2c3a3f"/>` +
      `<rect width="${s}" height="${s}" rx="26" fill="url(#go-sheen)"/>` +
      `<rect x="3" y="3" width="${s - 6}" height="${s - 6}" rx="24" fill="none" stroke="#c9a55b" stroke-width="5"/>`,
    line: '#b9c4bf', lineW: 3.5, star: 12,
    defs: `<linearGradient id="go-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".1"/><stop offset="1" stop-color="#000000" stop-opacity=".18"/></linearGradient>` +
      `<radialGradient id="go-sb" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#4c4a48"/><stop offset=".5" stop-color="#121110"/><stop offset="1" stop-color="#000"/></radialGradient>` +
      `<radialGradient id="go-sw" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#ece6d6"/><stop offset="1" stop-color="#b5ad98"/></radialGradient>`,
    stone: (x, y, c) => `<ellipse cx="${x + 3}" cy="${y + 7}" rx="46" ry="45" fill="#00000066"/><circle cx="${x}" cy="${y}" r="46" fill="url(#go-s${c === 1 ? 'b' : 'w'})"/>` +
      (c === 1 ? `<circle cx="${x}" cy="${y}" r="45" fill="none" stroke="#ffffff30" stroke-width="2"/>` : ''),
    mark: c => (c === 1 ? '#f8f3e4' : '#1c1917'),
  },
};

// The empty board: surface, lines and marked points.
export function boardSvg(n, style = 'wood') {
  const st = STYLES[style], s = side(n), a = px(0), b = px(n - 1);
  let d = '';
  for (let i = 0; i < n; i++) d += `M${a} ${px(i)}H${b}M${px(i)} ${a}V${b}`;
  return `<defs>${st.defs}</defs>${st.board(s)}` +
    `<path d="${d}" stroke="${st.line}" stroke-width="${st.lineW}" stroke-linecap="square" fill="none"/>` +
    stars(n).map(([c, r]) => `<circle cx="${px(c)}" cy="${px(r)}" r="${st.star}" fill="${st.line}"/>`).join('');
}

// One stone (color 1 black, 2 white) at a column and row. `ghost` draws it faint.
export function stoneSvg(c, r, color, style = 'wood', ghost = false) {
  const g = STYLES[style].stone(px(c), px(r), color);
  return ghost ? `<g opacity=".5">${g}</g>` : g;
}

// The ring on the stone played last.
export function lastSvg(c, r, color, style = 'wood') {
  return `<circle cx="${px(c)}" cy="${px(r)}" r="19" fill="none" stroke="${STYLES[style].mark(color)}" stroke-width="7"/>`;
}

// A small square marking a point as one side's territory when the game is counted.
export function ownerSvg(c, r, color) {
  return `<rect x="${px(c) - 15}" y="${px(r) - 15}" width="30" height="30" rx="5" fill="${color === 1 ? '#1c1917' : '#f8f3e4'}" stroke="${color === 1 ? '#f8f3e4' : '#1c1917'}" stroke-width="3"/>`;
}
