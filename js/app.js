// Slalom, the one game in this app: what the shell needs to open it. This file is the app's
// own; the arcade lists its games in js/games/registry.js.
const INK = '#1c1917', RED = '#a52a21', NAVY = '#213a5c';
const svg = body => `<svg viewBox="0 0 60 60" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${body}</svg>`;

export const GAME = {
  id: 'slalom', name: 'Slalom', blurb: 'Through the gates',
  load: () => import('./games/slalom.js'),
  // the arcade's launcher drawing of Slalom
  emblem: svg(
    `<path d="M22 4C22 18 44 20 40 32S18 42 24 56" stroke="#a9bccd" stroke-width="3.4"/>` +
    `<path d="M11 24V11" stroke-width="2"/><path d="M11 11l9 3.200-9 3.600Z" fill="${RED}" stroke="${RED}"/>` +
    `<path d="M33 24V11" stroke-width="2"/><path d="M33 11l-9 3.200 9 3.600Z" fill="${RED}" stroke="${RED}"/>` +
    `<path d="M28 50V37" stroke-width="2"/><path d="M28 37l9 3.200-9 3.600Z" fill="${NAVY}" stroke="${NAVY}"/>` +
    `<path d="M50 50V37" stroke-width="2"/><path d="M50 37l-9 3.200 9 3.600Z" fill="${NAVY}" stroke="${NAVY}"/>`),
};
