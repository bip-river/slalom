// Small drawings shared by the How to play pictures of the games played in real time: a
// phone that tilts, a marble, trees and flags on snow. Each is the inside of an SVG group
// drawn around its own middle, to use as an item in a `scene` figure (see figure.js).

// A scene 100 wide and `h` tall, with the usual settings.
export const scene = ({ h = 70, ...o }) => ({ kind: 'scene', mode: 'play', maxW: 290, tapR: 5, view: [0, 0, 100, h], ...o });

// The phone, seen from the front and turned like a steering wheel by `tilt` degrees.
export const phone = (tilt = 0) => `<g transform="rotate(${tilt})"><rect x="-6.5" y="-11" width="13" height="22" rx="2.4" fill="#1c1917" stroke="#f8f3e4" stroke-width="1.1"/><rect x="-5" y="-9" width="10" height="17" rx=".9" fill="#5d7f9e"/><circle cy="9.4" r=".8" fill="#f8f3e4"/></g>`
  + (tilt ? `<path d="M${tilt > 0 ? 9 : -9} -12q${tilt > 0 ? 5 : -5} 5 ${tilt > 0 ? 3 : -3} 12" fill="none" stroke="#f8f3e4" stroke-width="1.1" stroke-linecap="round"/><path d="M${tilt > 0 ? 14.6 : -14.6} -2.6l${tilt > 0 ? -2.6 : 2.6} 2.6l${tilt > 0 ? -1.4 : 1.4} -3.3" fill="none" stroke="#f8f3e4" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>` : '');
// The phone lying flat and leaning toward a side: 'N', 'E', 'S', 'W', or '' for level.
export const flatPhone = (lean = '') => {
  const sx = lean === 'E' || lean === 'W' ? 0.72 : 1, sy = lean === 'N' || lean === 'S' ? 0.72 : 1;
  const edge = { N: 'M-6.5 -8h13', S: 'M-6.5 8h13', E: 'M4.7 -11v22', W: 'M-4.7 -11v22' }[lean];
  return `<g transform="scale(${sx} ${sy})"><rect x="-6.5" y="-11" width="13" height="22" rx="2.4" fill="#1c1917" stroke="#f8f3e4" stroke-width="1.1"/><rect x="-5" y="-9" width="10" height="17" rx=".9" fill="#5d7f9e"/></g>`
    + (edge ? `<path d="${edge}" stroke="#c9a55b" stroke-width="2" stroke-linecap="round"/>` : '');
};
export const marble = (r = 3.4) => `<circle cy="${r * 0.35}" r="${r}" fill="#000" opacity=".25"/><circle r="${r}" fill="#b9bcc2" stroke="#4a4d52" stroke-width=".6"/><circle cx="${-r * 0.32}" cy="${-r * 0.35}" r="${r * 0.3}" fill="#fff" opacity=".85"/>`;
export const tree = `<ellipse cy="6.5" rx="4.5" ry="1.4" fill="#000" opacity=".12"/><path d="M-.9 3.5h1.8v3h-1.8z" fill="#5a3f28"/><path d="M0 -8.500l4.200 5.500h-2l3.300 4h-2.200l3.200 4h-13l3.200-4h-2.200l3.300-4h-2z" fill="#1f5a45"/>`;
export const rock = `<path d="M-5 3l1.500-5 4-2 4 2.500 1 4.500z" fill="#8b8f96" stroke="#565a61" stroke-width=".6" stroke-linejoin="round"/>`;
export const flag = (color = '#a52a21', way = 1) => `<path d="M0 5v-10" stroke="#3a332e" stroke-width=".9" stroke-linecap="round"/><path d="M0 -5l${5 * way} 1.800l${-5 * way} 1.800z" fill="${color}"/>`;
// A skier seen from above, heading down the picture.
export const skier = (lean = 0) => `<g transform="rotate(${lean})"><path d="M-1.800 -5v11M1.800 -5v11" stroke="#1c1917" stroke-width="1" stroke-linecap="round"/><ellipse cy="0" rx="3.200" ry="2.400" fill="#a52a21"/><circle cy="-.3" r="1.700" fill="#e7bd98"/><path d="M-1.700 -.9a1.700 1.700 0 0 1 3.400 0z" fill="#1c1917"/></g>`;
// A line with an arrowhead, for marks: from (x1, y1) to (x2, y2).
export const arrow = (x1, y1, x2, y2, color = '#f8f3e4', w = 1.3) => {
  const a = Math.atan2(y2 - y1, x2 - x1), h = 3.2;
  const p = t => `${(x2 - h * Math.cos(a + t)).toFixed(1)} ${(y2 - h * Math.sin(a + t)).toFixed(1)}`;
  return `<path d="M${x1} ${y1}L${x2} ${y2}M${p(0.5)}L${x2} ${y2}L${p(-0.5)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
};
export const SNOW = '#f1f4f7';
