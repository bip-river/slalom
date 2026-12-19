// Her fox's story (thread "Give Slalom a heart", Jack's round 3 picks, 2026-12-18): one drawn
// scene and one plain line, on the finish card (never during a run), as her fox's trust grows,
// and at the season's start and end. MOCK ART: drawn for the picks page; the real cards want a
// proper art pass before they ship (HEART stays off till then).
const C2 = { snow: '#f7f9fb', shade: '#cfdbe4', navy: '#16263a', tree: '#2f5d50', tree2: '#24483f', fox: '#c8682c', foxD: '#7e3a1a', plum: '#5e3557', brass: '#c9a55b', red: '#c8322a', warm: '#ffcf7a' };
const RED = { fox: '#c8682c', dark: '#7e3a1a', tip: '#fff', chest: '#fbf3ea' };
const ARCTIC = w => { const m = (x, y) => '#' + [0, 2, 4].map(i => Math.round(parseInt(x.substr(1 + i, 2), 16) * (1 - w) + parseInt(y.substr(1 + i, 2), 16) * w).toString(16).padStart(2, '0')).join(''); return { fox: m('#7c6d5f', '#f4f6f9'), dark: m('#4f453c', '#9fb0c2'), tip: m('#6a5d51', '#ffffff'), chest: m('#a89886', '#ffffff') }; };


function foxSit(x, y, s, flip = false, o = {}, c = RED) {
  const t = `translate(${x} ${y}) scale(${flip ? -s : s} ${s})`;
  return `<g transform="${t}">
    <path d="M-7,0 C-22,-1 -25,-14 -15,-17 C-18,-10 -14,-4 -5,-4 Z" fill="${c.fox}"/>
    <circle cx="-15.5" cy="-16" r="2.6" fill="${c.tip}"/>
    <path d="M-8,0 C-10,-14 -2,-22 4,-22 C9,-22 11,-14 8,0 Z" fill="${c.fox}"/>
    <ellipse cx="6" cy="-12" rx="2.4" ry="5.5" fill="${c.chest}"/>
    <rect x="3.5" y="-5" width="2" height="5" fill="${c.dark}"/><rect x="6.5" y="-5" width="2" height="5" fill="${c.dark}"/>
    <circle cx="5" cy="-25" r="5.6" fill="${c.fox}"/>
    <path d="M8.5,-27.5 L16,-24.2 L8.5,-21.8 Z" fill="${c.fox}"/><circle cx="15.6" cy="-24.2" r="1" fill="#2a1a12"/>
    <path d="M9,-24 L15,-23.6 L9,-21.6 Z" fill="${c.chest}"/>
    <path d="M0.5,-29 L1.5,-36.5 L5.5,-30.5 Z" fill="${c.fox}"/><path d="M4.5,-30.5 L8,-36.5 L9.5,-29 Z" fill="${c.fox}"/>
    <path d="M1.2,-33.5 L1.5,-36.5 L3.2,-34.2 Z M6.6,-34 L8,-36.5 L8.6,-33.4 Z" fill="#2a1a12"/>
    ${o.eye === false ? '' : `<circle cx="7" cy="-26" r="0.9" fill="#2a1a12"/>`}
  </g>`;
}
function foxWalk(x, y, s, flip = false, a = 1, c = RED) {
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})" opacity="${a}">
    <path d="M-10,-11 C-18,-12 -24,-9 -29,-6 C-24,-6 -18,-7 -10,-8 Z" fill="${c.fox}"/><circle cx="-28.5" cy="-6.2" r="2.4" fill="${c.tip}"/>
    <path d="M-9,-4 L-11,3 M-5,-4 L-3,3 M6,-4 L4,3 M9,-4 L11,3" stroke="${c.dark}" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="0" cy="-9" rx="12" ry="5.2" fill="${c.fox}"/>
    <ellipse cx="9" cy="-7" rx="3" ry="2.6" fill="${c.chest}"/>
    <circle cx="13" cy="-14" r="4.4" fill="${c.fox}"/><path d="M16,-16 L22,-13.5 L16,-11.5 Z" fill="${c.fox}"/><circle cx="21.6" cy="-13.5" r="0.9" fill="#2a1a12"/>
    <path d="M10.5,-17 L11,-22.5 L14,-17.8 Z M13.5,-18 L16.2,-22.6 L16.8,-16.8 Z" fill="${c.fox}"/>
  </g>`;
}
const tree = (x, y, h, c = C2.tree) => `<path d="M${x},${y - h} L${x + h * 0.32},${y - h * 0.45} L${x + h * 0.2},${y - h * 0.45} L${x + h * 0.4},${y} L${x - h * 0.4},${y} L${x - h * 0.2},${y - h * 0.45} L${x - h * 0.32},${y - h * 0.45} Z" fill="${c}"/>`;
const skierBack = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-11,0 C-12,-14 -8,-20 0,-20 C8,-20 12,-14 11,0 Z" fill="${C2.plum}"/>
  <circle cx="0" cy="-25" r="6.5" fill="${C2.brass}"/><path d="M-6.5,-25 A6.5,6.5 0 0 0 6.5,-25 Z" fill="#a8873f"/>
  <path d="M-16,3 L16,3" stroke="#3a3f48" stroke-width="2.2" stroke-linecap="round"/></g>`;
const startHouse = (x, y) => `<g><rect x="${x}" y="${y - 34}" width="46" height="34" fill="#8a5a3c"/><path d="M${x - 5},${y - 33} L${x + 23},${y - 50} L${x + 51},${y - 33} Z" fill="${C2.red}"/><rect x="${x + 16}" y="${y - 24}" width="14" height="24" fill="#5b3a26"/><rect x="${x + 4}" y="${y - 26}" width="9" height="8" fill="${C2.warm}" opacity=".85"/></g>`;
const flake = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".9"/>`;
const den = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="46" ry="26" fill="#8e98a3"/><ellipse cx="${x - 34}" cy="${y + 6}" rx="22" ry="16" fill="#a3adb7"/><ellipse cx="${x + 36}" cy="${y + 8}" rx="24" ry="15" fill="#7d8792"/><ellipse cx="${x}" cy="${y + 10}" rx="15" ry="10" fill="#2a2f38"/><path d="M${x - 48},${y - 14} C${x - 20},${y - 30} ${x + 20},${y - 30} ${x + 48},${y - 14} C${x + 30},${y - 22} ${x - 30},${y - 22} ${x - 48},${y - 14} Z" fill="#f7f9fb"/>`;
const tracks = (pts) => pts.map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="1.6" ry="1" fill="#b9c7d3"/>`).join('');

const SCENES = {
  first: { stage: 'First snow', line: 'Its mother went out hunting and never came back.', svg: () => `
    <rect width="320" height="200" fill="#d9e2ea"/><path d="M0,104 L70,60 L140,92 L210,48 L280,86 L320,70 L320,200 L0,200 Z" fill="#c3cfda"/>
    <path d="M0,130 C90,122 220,124 320,132 L320,200 L0,200 Z" fill="#eef3f7"/>${[[40, 30], [120, 20], [200, 40], [270, 26], [90, 64], [250, 70]].map(([x, y]) => flake(x, y, 1.6)).join('')}
    ${den(150, 150)}<ellipse cx="226" cy="168" rx="13" ry="2.6" fill="#c9d5df"/>${foxSit(226, 168, 0.7, true, {}, ARCTIC(0.05))}
    ${tracks([[262, 160], [270, 155], [279, 150], [289, 146], [300, 141], [312, 137]])}` },
  wary: { stage: 'Green runs', line: 'It watched her from the trees.', svg: () => `
    <rect width="320" height="200" fill="#e3ecf2"/><path d="M0,126 C80,118 200,120 320,128 L320,200 L0,200 Z" fill="${C2.snow}"/>
    ${tree(30, 150, 70)}${tree(70, 140, 52, C2.tree2)}${tree(100, 156, 64)}${tree(290, 150, 60)}
    <path d="M160,200 C180,170 200,150 240,120" stroke="#cfdbe4" stroke-width="3" fill="none"/><path d="M168,200 C188,170 208,150 248,120" stroke="#cfdbe4" stroke-width="3" fill="none"/>
    ${skierBack(244, 124, 0.45)}<ellipse cx="86" cy="164" rx="10" ry="2" fill="#c9d5df"/>${foxSit(86, 164, 0.62, false, {}, ARCTIC(0.15))}` },
  curious: { stage: 'Blue runs', line: 'It followed her tracks, a long way back.', svg: () => `
    <rect width="320" height="200" fill="#e7eef3"/><path d="M0,90 L90,60 L170,84 L250,52 L320,76 L320,200 L0,200 Z" fill="#d5e0e8"/><path d="M0,120 C90,112 220,114 320,122 L320,200 L0,200 Z" fill="${C2.snow}"/>
    <path d="M20,196 C90,170 150,160 300,124" stroke="#cbd8e2" stroke-width="3" fill="none"/><path d="M26,200 C96,174 156,164 306,128" stroke="#cbd8e2" stroke-width="3" fill="none"/>
    ${skierBack(298, 126, 0.32)}${tree(250, 120, 34)}${tree(40, 120, 40, C2.tree2)}
    <g transform="rotate(-14 110 172)">${foxWalk(110, 176, 0.8, false, 1, ARCTIC(0.4))}</g>` },
  testing: { stage: 'Black runs', line: 'It ran beside her, then away, then back.', svg: () => `
    <rect width="320" height="200" fill="#0f1a26"/>${[[20, 120, 70], [60, 104, 56], [262, 112, 64], [300, 130, 78]].map(([x, y, h]) => tree(x, y + 30, h, '#16302b')).join('')}
    <path d="M120,150 L240,94 L300,150 Z" fill="#eef3f7" opacity=".16"/><path d="M0,160 C100,150 220,152 320,162 L320,200 L0,200 Z" fill="#203245"/>
    ${skierBack(112, 166, 1)}<circle cx="112" cy="139" r="2.4" fill="#fff8de"/>${foxWalk(206, 162, 1.05, false, 1, ARCTIC(0.75))}` },
  tracks: { stage: 'Backcountry', line: 'Old tracks ended at the edge of the cornice.', svg: () => `
    <rect width="320" height="200" fill="#dde6ee"/><path d="M0,140 L0,80 C60,70 140,66 210,74 C240,78 250,86 238,96 L230,140 Z" fill="${C2.snow}"/><path d="M230,140 L238,96 C250,86 240,78 210,74 L320,120 L320,200 L0,200 L0,140 Z" fill="#b8c6d3"/>
    ${tracks([[40, 112], [52, 108], [66, 104], [80, 100], [96, 97], [112, 94], [130, 91], [148, 88], [166, 86], [184, 84], [200, 83], [214, 84]])}
    ${foxSit(90, 130, 0.9, false, {}, ARCTIC(0.85))}` },
  trusting: { stage: 'Trust', line: 'When she fell, it came and sat by her.', svg: () => `
    <rect width="320" height="200" fill="#e5edf3"/><path d="M0,96 L80,64 L160,88 L240,56 L320,82 L320,200 L0,200 Z" fill="#d3dee7"/><path d="M0,120 C90,112 220,114 320,122 L320,200 L0,200 Z" fill="${C2.snow}"/>
    ${tree(40, 130, 50)}${tree(286, 136, 56, C2.tree2)}
    <g transform="translate(150 170)"><ellipse cx="0" cy="6" rx="30" ry="5" fill="#cfdbe4"/><path d="M-22,6 L18,-2 M-18,10 L22,2" stroke="#3a3f48" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M-14,4 C-16,-8 -8,-14 0,-14 C8,-14 12,-8 10,4 Z" fill="${C2.plum}"/><circle cx="-1" cy="-19" r="6" fill="${C2.brass}"/></g>
    <ellipse cx="196" cy="176" rx="12" ry="2.4" fill="#cfdbe4"/>${foxSit(196, 176, 0.95, true, {}, ARCTIC(0.85))}` },
  companion: { stage: 'Double black', line: 'From the top, they could see the whole mountain.', svg: () => `
    <defs><linearGradient id="dusk3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a5d86"/><stop offset=".6" stop-color="#e09a7a"/><stop offset="1" stop-color="#f6cf9a"/></linearGradient></defs>
    <rect width="320" height="200" fill="url(#dusk3)"/><path d="M0,120 L40,96 L80,112 L130,84 L180,110 L230,90 L280,108 L320,96 L320,200 L0,200 Z" fill="#7b86a6"/>
    <path d="M0,138 L70,120 L140,134 L210,118 L320,136 L320,200 L0,200 Z" fill="#9aa4bf"/><path d="M60,200 C110,166 210,164 270,200 Z" fill="#d9dbe3"/>
    ${skierBack(142, 186, 1.1)}${foxSit(186, 190, 1, false, { eye: false }, ARCTIC(1))}` },
  spring: { stage: 'Spring', line: 'In spring, it went off with its mate.', svg: () => `
    <rect width="320" height="200" fill="#dfeadf"/><path d="M0,120 L70,80 L130,108 L200,66 L260,100 L320,82 L320,200 L0,200 Z" fill="#b9cbbd"/>
    <path d="M0,140 C80,132 220,134 320,142 L320,200 L0,200 Z" fill="#9fbf8e"/><path d="M20,160 C60,150 120,156 150,166 C110,172 40,174 20,160 Z" fill="${C2.snow}"/>
    ${tree(250, 150, 60)}${tree(286, 156, 70, C2.tree2)}${foxWalk(176, 164, 1, false, 1, ARCTIC(0.45))}${foxWalk(202, 172, 1.05, false, 1, ARCTIC(0.35))}` },
  next: { stage: 'Next winter', line: 'Next winter, two young foxes watched her from the trees.', svg: () => `
    <rect width="320" height="200" fill="#e3ecf2"/><path d="M0,126 C80,118 200,120 320,128 L320,200 L0,200 Z" fill="${C2.snow}"/>
    ${tree(30, 150, 70)}${tree(70, 140, 52, C2.tree2)}${tree(110, 156, 64)}
    <path d="M190,200 C210,170 230,150 270,120" stroke="#cfdbe4" stroke-width="3" fill="none"/>${skierBack(272, 124, 0.45)}
    ${foxSit(84, 164, 0.55, false, {}, ARCTIC(0.1))}${foxSit(98, 168, 0.5, false, {}, ARCTIC(0.12))}` },
};

// The order a season tells them in, and when each one is due (o: what this run just did).
export const STORY_ORDER = ['first', 'wary', 'curious', 'testing', 'tracks', 'trusting', 'companion', 'spring', 'next'];
// A card's picture and line, as a node for the finish card.
export function storyNode(key, doc = globalThis.document) {
  const c = SCENES[key];
  if (!c || !doc) return null;
  const f = doc.createElement('figure');
  f.className = 'sl-story';
  f.innerHTML = `<svg viewBox="0 0 320 200" role="img" aria-label="${c.line}">${c.svg()}</svg><figcaption>${c.line}</figcaption>`;
  return f;
}
export const storyLine = key => (SCENES[key] ? SCENES[key].line : '');
