// The line drawings for the sound menu: one for each instrument, one for each Score (the
// scene its name calls up), and the three volume marks. Each is drawn in a 48 by 48 box;
// svg() wraps one for the page. First drafts, as shown to Jack in the menu mock-ups.

const dot = (x, y, r = 1.1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const key = (x, y, h) => `<rect x="${x}" y="${y}" width="6" height="${h}" rx="1" fill="currentColor" stroke="none"/>`;

export const ICONS = {
  piano: `<rect x="8" y="12" width="32" height="24" rx="2.5"/><path d="M18.7 12v24M29.3 12v24"/>${key(15.7, 12, 14)}${key(26.3, 12, 14)}`,
  bowls: `<path d="M9 21.500c0 9 6.500 15.500 15 15.500s15-6.500 15-15.500"/><ellipse cx="24" cy="21.500" rx="15" ry="4.300"/><path d="M34 13l7.500-6.500" stroke-width="3.200"/><path d="M17.500 41h13"/>`,
  epiano: `<rect x="8" y="21" width="32" height="18" rx="2.500"/><path d="M18.700 21v18M29.300 21v18"/>${key(15.7, 21, 10)}${key(26.3, 21, 10)}<path d="M9.500 13h23M9.500 9h13"/><circle cx="36.500" cy="13" r="2.800"/>`,
  flute: `<g transform="rotate(-30 24 24)"><rect x="3.500" y="21" width="41" height="6" rx="3"/>${dot(10.5, 24, 1.3)}${dot(24, 24)}${dot(29.5, 24)}${dot(35, 24)}</g>`,
  naflute: `<g transform="rotate(-18 24 23)"><rect x="4" y="20" width="40" height="6.400" rx="3.200"/><rect x="12.500" y="16" width="6.500" height="4" rx="1"/>${dot(25, 23.2)}${dot(30, 23.2)}${dot(35, 23.2)}<path d="M15.700 26.400v6.600l-2.200 5M15.700 33l2.200 5"/></g>`,
  shakuhachi: `<path d="M20.500 5.500h7l.600 25c.100 4.500 1.800 7.500 4.400 11H15.500c2.600-3.500 4.300-6.500 4.400-11z"/><path d="M20.300 15.500h8M20.100 25.500h8.400"/><path d="M22 5.500c.800 1.500 3.200 1.500 4 0"/>${dot(24, 20.5)}${dot(24, 30)}${dot(24, 35.5)}`,
  harp: `<path d="M13 6.500V41"/><path d="M13 8c8-3.500 13 6 23.500 2"/><path d="M36.500 10C36 24 27 36.500 13 41"/><path d="M18 8.500v30.300M23 10.300v25.400M28 12v18.800M32.500 11.800v11.400" stroke-width="1.100"/>`,
  handpan: `<path d="M5 27.500C5 18.500 13.500 12.500 24 12.500s19 6 19 15"/><ellipse cx="24" cy="27.500" rx="19" ry="6.500"/><ellipse cx="24" cy="17" rx="4.600" ry="1.900"/><ellipse cx="13" cy="22" rx="3.200" ry="1.400" transform="rotate(-24 13 22)"/><ellipse cx="35" cy="22" rx="3.200" ry="1.400" transform="rotate(24 35 22)"/>`,
  dulcimer: `<g transform="rotate(35 24 24)"><path d="M24 3.500c-2.600 0-3.600 2-3.600 4.600 0 4-4 5.200-4 10 0 3.600 2.600 4.400 2.600 7.400s-3.600 4.200-3.600 9.200c0 5 3.600 8.800 8.600 8.800s8.600-3.800 8.600-8.800c0-5-3.600-6.200-3.600-9.200s2.600-3.800 2.600-7.400c0-4.800-4-6-4-10 0-2.600-1-4.600-3.600-4.600z"/><path d="M22.800 5.500v36M25.200 5.500v36" stroke-width="1.100"/>${dot(19.6, 18.5, 0.9)}${dot(28.4, 18.5, 0.9)}${dot(19, 35.5)}${dot(29, 35.5)}</g>`,
  kalimba: `<rect x="10" y="6.500" width="28" height="35" rx="5.500"/><path d="M13.500 15.500h21"/><path d="M16 10.500v15M20 10.500v19.500M24 10.500v23.500M28 10.500v19.500M32 10.500v15" stroke-width="2"/>${dot(24, 38, 1.2)}`,
  koto: `<g transform="rotate(-20 24 24)"><path d="M3 20.500c9-1.600 33-1.600 42 0v7c-9 1.600-33 1.600-42 0z"/><path d="M4.500 22.300h39M4.500 24h39M4.500 25.700h39" stroke-width=".800"/><path d="M11 20.800v3M17.500 22.500v3M24 21.300v3M30.500 23v3M37 21.800v3" stroke-width="2.200"/></g>`,
  guitar: `<g transform="rotate(35 24 24)"><path d="M24 21c-4.600 0-6.600 2.600-6.100 5.600.3 1.800-.2 3-1.500 4.800-2.800 4-.4 11.100 7.600 11.100s10.400-7.100 7.600-11.100c-1.300-1.800-1.800-3-1.500-4.800.5-3-1.500-5.600-6.100-5.600z"/><circle cx="24" cy="30.500" r="2.700"/><path d="M21 38h6"/><path d="M22.600 21V9h2.800v12"/><rect x="21.400" y="3.500" width="5.200" height="5.500" rx="1.200"/></g>`,
  glass: `<path d="M4.500 24h39"/><path d="M10.500 11.500a4.600 12.500 0 0 0 0 25"/><path d="M16.500 13a4.200 11 0 0 0 0 22"/><path d="M22.300 14.500a3.800 9.500 0 0 0 0 19"/><path d="M27.800 16a3.300 8 0 0 0 0 16"/><path d="M32.800 17.500a2.800 6.500 0 0 0 0 13"/><path d="M37.300 19a2.300 5 0 0 0 0 10"/>`,
  // The leads of six Scores that are not single instruments (chosen by Jack, 2026-12-07, options 1A to 6A).
  clarinet: `<g transform="rotate(-38 24 24)"><path d="M22.800 3.500h2.400l.5 5h-3.400z"/><rect x="21.600" y="8.500" width="4.800" height="4" rx="1"/><path d="M22 12.500v22M26 12.500v22"/><path d="M22 34.500c0 4-2 7-3.500 9.500h11c-1.500-2.500-3.500-5.500-3.500-9.500"/><circle cx="24" cy="17" r="0.95" fill="currentColor" stroke="none"/><circle cx="24" cy="21.5" r="0.95" fill="currentColor" stroke="none"/><circle cx="24" cy="26" r="0.95" fill="currentColor" stroke="none"/><circle cx="24" cy="30.5" r="0.95" fill="currentColor" stroke="none"/></g>`,
  violin: `<path d="M8 41.500L41 9" stroke-width="1.300"/><path d="M6.300 40.200l3.400 3.400" stroke-width="2.400"/><g transform="rotate(-28 24 24)"><path d="M24 13c-4.500 0-7 1.500-7 4.500 0 2.500 2 3.500 2 5.500s-3 3-3 7c0 4.500 3.500 7.500 8 7.500s8-3 8-7.500c0-4-3-5-3-7s2-3 2-5.500c0-3-2.500-4.500-7-4.500z"/><path d="M22.800 13V6.500M25.200 13V6.500"/><circle cx="24" cy="4.600" r="1.900"/><path d="M20.600 24.500c-.900 2 .900 4 0 6M27.400 24.500c.900 2-.900 4 0 6" stroke-width="1.100"/><path d="M22.400 33h3.200l-.5 3.500h-2.200z" fill="currentColor"/></g>`,
  musicbox: `<rect x="8" y="12" width="24" height="11" rx="2"/><circle cx="13" cy="15.5" r="0.9" fill="currentColor" stroke="none"/><circle cx="18" cy="19.5" r="0.9" fill="currentColor" stroke="none"/><circle cx="22" cy="15.5" r="0.9" fill="currentColor" stroke="none"/><circle cx="26" cy="18" r="0.9" fill="currentColor" stroke="none"/><circle cx="29" cy="15" r="0.9" fill="currentColor" stroke="none"/><path d="M32 17.500h5v-6h3.500"/><path d="M6 27h30"/><path d="M9 27v8M13 27v9.500M17 27v11M21 27v12.500M25 27v11M29 27v9.500M33 27v8" stroke-width="1.300"/>`,
  organ: `<path d="M8.4 20h5.200V35l-2.600 4-2.600-4z"/><path d="M9.7 30.500h2.600" stroke-width="1.600"/><path d="M14.9 12h5.200V35l-2.600 4-2.600-4z"/><path d="M16.2 30.500h2.600" stroke-width="1.600"/><path d="M21.4 5h5.200V35l-2.600 4-2.600-4z"/><path d="M22.7 30.500h2.600" stroke-width="1.600"/><path d="M27.9 12h5.200V35l-2.600 4-2.600-4z"/><path d="M29.2 30.500h2.600" stroke-width="1.600"/><path d="M34.4 20h5.200V35l-2.600 4-2.600-4z"/><path d="M35.7 30.500h2.600" stroke-width="1.600"/><path d="M5 42.500h38"/>`,
  banjo: `<g transform="rotate(32 24 24)"><circle cx="24" cy="33" r="10.500"/><circle cx="24" cy="33" r="7.800" stroke-width="1.100"/><path d="M22.600 22.500V7M25.400 22.500V7"/><path d="M21.400 7l-.4-3.500h6l-.4 3.500z"/><path d="M22.600 14.500h-2.200"/><circle cx="19.8" cy="14.5" r="1.2" fill="currentColor" stroke="none"/><path d="M21.500 36.500h5" stroke-width="2"/></g>`,
  pulse: `<path d="M4 33h5V15h5v18h9V15h5v18h9V15h5v18h2"/>`,
  // Instruments a Score offers in place of its lead that are not single instruments.
  mandolin: `<g transform="rotate(35 24 24)"><path d="M24 22c-5.500 0-9 4-9 10s4 10.500 9 10.500 9-4.500 9-10.500-3.500-10-9-10z"/><circle cx="24" cy="31" r="2.600"/><path d="M21 38.500h6"/><path d="M22.600 22V10h2.800v12"/><path d="M21.600 10l-.6-6.500h6l-.6 6.500z"/></g>`,
  celesta: `<rect x="7" y="14" width="34" height="22" rx="2"/><path d="M7 27h34"/><path d="M13.800 27v9M20.600 27v9M27.400 27v9M34.200 27v9"/><path d="M16 19.500h16"/>`,
  horn: `<circle cx="22" cy="24" r="9"/><circle cx="22" cy="24" r="4.500"/><path d="M30 19l11-8v26l-11-8"/><path d="M13.500 21L6 17"/><path d="M19 15.500v-4M22 15v-4M25 15.500v-4"/>`,
  steelpan: `<ellipse cx="24" cy="22" rx="17" ry="10"/><path d="M7 22v6c0 5.500 7.500 10 17 10s17-4.500 17-10v-6"/><ellipse cx="24" cy="21" rx="5" ry="3"/><ellipse cx="14.500" cy="21" rx="3.500" ry="2.300"/><ellipse cx="33.500" cy="21" rx="3.500" ry="2.300"/><path d="M12 38l-2 5M36 38l2 5"/>`,
  accordion: `<rect x="5" y="13" width="8" height="22" rx="1.500"/><rect x="35" y="13" width="8" height="22" rx="1.500"/><path d="M13 14l4 20 4-20 4 20 4-20 4 20 2-10"/>${dot(9, 18)}${dot(9, 23)}${dot(9, 28)}${dot(39, 18)}${dot(39, 23)}${dot(39, 28)}`,
  vibraphone: `<path d="M6 16h36M6 30h36"/><rect x="8" y="13" width="5" height="14" rx="1"/><rect x="15" y="12.500" width="5" height="13" rx="1"/><rect x="22" y="12" width="5" height="12" rx="1"/><rect x="29" y="11.500" width="5" height="11" rx="1"/><path d="M10 30v12M38 30v12"/><path d="M36 6l-4 6M42 8l-6 5"/><circle cx="36.500" cy="5.500" r="1.800"/><circle cx="42.500" cy="7.500" r="1.800"/>`,
  marimba: `<path d="M5 29h38"/><rect x="7" y="14" width="5" height="15" rx="1"/><rect x="14" y="15.500" width="5" height="13.500" rx="1"/><rect x="21" y="17" width="5" height="12" rx="1"/><rect x="28" y="18.500" width="5" height="10.500" rx="1"/><rect x="35" y="20" width="5" height="9" rx="1"/><path d="M9.500 29v13M16.500 29v11M23.500 29v9M30.500 29v7.500M37.500 29v6"/><path d="M14 5l3 7M21 4l1 8"/><circle cx="13.600" cy="4.200" r="1.800"/><circle cx="20.900" cy="3.200" r="1.800"/>`,
  trumpet: `<path d="M4 24h26"/><path d="M30 24c0-5 4-9 10-11v22c-6-2-10-6-10-11z"/><path d="M12 24v-6h4v6M18 24v-6h4v6M24 24v-6h4v6" /><path d="M8 24v5h18v-5"/><circle cx="40" cy="24" r="2.500"/>`,
  whistle: `<g transform="rotate(-30 24 24)"><path d="M5 21.500h34c2.500 0 4 1 4 2.500s-1.500 2.500-4 2.500H5z"/><path d="M9.500 21.500l2.500 2.500"/>${dot(18, 24)}${dot(22.5, 24)}${dot(27, 24)}${dot(31.500, 24)}${dot(36, 24)}</g>`,
  sax: `<path d="M30 5.500l-5 3.500v20.500c0 4.500-2.500 7-6 7s-5.500-2.500-5.500-6"/><path d="M29.500 9.500V30c0 7-4.500 11.500-10.500 11.500S8.500 37 8.500 30.500"/><path d="M8.500 30.500c0-2.500 1.500-5 2.500-7.500l5 2c-1.500 2.500-2.500 4-2.500 5.500"/>${dot(27.2, 15)}${dot(27.2, 20)}${dot(27.2, 25)}`,
  hollow: `<path d="M4 33h6V15h10v18h8V15h10v18h6"/>`,
  synth: `<path d="M4 24c3.300-12 6.700-12 10 0s6.700 12 10 0 6.700-12 10 0 6.700 12 10 0"/>`,
};

const speaker = '<path d="M8.500 19.500h6.500l8-6.500v22l-8-6.500H8.500z"/>';
export const VOLUME = {
  on: speaker + '<path d="M28.500 18.500c2.600 3.200 2.600 7.800 0 11M33.500 14c5 6 5 14 0 20"/>',
  quiet: speaker + '<path d="M28.500 18.500c2.600 3.200 2.600 7.800 0 11"/>',
  off: speaker + '<path d="M29.500 19.500l9 9M38.500 19.500l-9 9"/>',
};

export const svg = (inner, size = 48) => `<svg viewBox="0 0 48 48" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

export const INSTRUMENTS = [
  ['piano', 'Soft piano'], ['bowls', 'Singing bowls'], ['epiano', 'Electric piano'], ['flute', 'Flute'],
  ['naflute', 'Native American-style flute'], ['shakuhachi', 'Shakuhachi'], ['harp', 'Harp'], ['handpan', 'Handpan'],
  ['dulcimer', 'Mountain dulcimer'], ['kalimba', 'Kalimba'], ['koto', 'Koto'], ['guitar', 'Classical guitar'], ['glass', 'Glass armonica'],
];

// ---- one for each Score ----
const thin = 'stroke-width="1.100"';
export const EMBLEMS = {
  anthem: `<path d="M5 36c6-3 12-3 19 0s13 3 19 0" ${thin}/><path d="M10 42c5-2 9-2 14 0s9 2 14 0" ${thin}/><path d="M12 31c2-11 11-19 21-19 2 0 3-1 4-2 0 3-1 5-3 6-3 8-11 14-22 15z"/><path d="M37 10l3-5M40 14l5-2M33 7l-1-4" ${thin}/><circle cx="32" cy="15" r=".9"/>`,
  pond: `<path d="M6 30c6-3 12-3 18 0s12 3 18 0" ${thin}/><path d="M10 37c5-2 9-2 14 0s9 2 14 0" ${thin}/><path d="M14 19c4-5 11-7 17-4 2 1 4 1 6 0-1 3-3 4-5 4-5 3-13 4-18 0z"/><path d="M14 19l-5-4v9z"/><circle cx="30" cy="17" r=".9"/>`,
  parlour: `<path d="M17 9h14l5 14H12z"/><path d="M24 23v12"/><path d="M18 40c0-3 2.500-5 6-5s6 2 6 5z"/>`,
  cabinet: `<path d="M13 42V8c0-1.500 1-2.500 2.500-2.500h17c1.500 0 2.500 1 2.500 2.500v34"/><rect x="17" y="10" width="14" height="11" rx="1.500"/><path d="M13 26h22M11 42h26"/><path d="M20 26v-2.500"/><circle cx="20" cy="22.500" r="1"/><circle cx="27" cy="30" r="0.900"/><circle cx="30.500" cy="30" r="0.900"/>`,
  musicbox: `<rect x="8" y="25" width="30" height="14" rx="1.500"/><path d="M8 25l4-13h26v13"/><path d="M38 32h5v-5"/><circle cx="43" cy="25.500" r="1.300"/><path d="M22 20.500v-5.500l5-1.200v5" ${thin}/><ellipse cx="20.400" cy="20.500" rx="1.700" ry="1.300" ${thin}/><ellipse cx="25.400" cy="19" rx="1.700" ry="1.300" ${thin}/>`,
  barndance: `<path d="M9 41V22l6-9 9-5 9 5 6 9v19z"/><path d="M18 41V28h12v13"/><path d="M18 28l12 13M30 28 18 41" ${thin}/><path d="M21.500 19.500h5"/>`,
  overture: `<path d="M8 41V16c0-6 7-10 16-10s16 4 16 10v25"/><path d="M8 16c4 6 5 14 5 25M40 16c-4 6-5 14-5 25"/><path d="M12 11.500c4 5 20 5 24 0" ${thin}/><path d="M5 41h38"/>`,
  cathedral: `<path d="M12 42V22C12 13 18 8 24 5c6 3 12 8 12 17v20z"/><path d="M24 21v21"/><path d="M12 25c6-1 10-3.500 12-7.500 2 4 6 6.500 12 7.500" ${thin}/><circle cx="24" cy="12.500" r="2.500" ${thin}/>`,
  harbour: `<path d="M23 7v25"/><path d="M23 9c7 5 11 12 12 21H23"/><path d="M20 13c-4 5-7 10-8 17h8z"/><path d="M9 34h30c-1.500 4-5 6-9 6H17c-4 0-6.500-2-8-6z"/><path d="M5 44.500c3-2 5-2 8 0s5 2 8 0 5-2 8 0 5 2 8 0 3-1 5-1" ${thin}/>`,
  sunday: `<path d="M10 33a14 14 0 0 1 28 0"/><path d="M4 33h40"/><path d="M24 13V7.500M12.500 19 9 15.500M35.500 19l3.500-3.500M7 27l-4-1.500M41 27l4-1.500"/><path d="M12 38h24M17 42.500h14" ${thin}/>`,
  veranda: `<path d="M10 6v36M6 8h36"/><path d="M10 32h32M10 42h32"/><path d="M17 32v10M24 32v10M31 32v10M38 32v10" ${thin}/><path d="M29 8v5"/><path d="M25.500 13h7l1.500 8h-10z"/><path d="M26.500 21v2.500h5V21"/>`,
  neon: `<rect x="6" y="14" width="36" height="22" rx="11"/><path d="M13 25c2.500-6 5-6 7.500 0s5 6 7.500 0 4-4.500 7-2"/><path d="M16 14V7M32 14V7" ${thin}/>`,
  // The Scores added after 0.16.0.
  stillwater: `<ellipse cx="24" cy="27" rx="4.500" ry="1.800"/><ellipse cx="24" cy="27" rx="11" ry="4.500"/><ellipse cx="24" cy="27" rx="18" ry="7.500" ${thin}/><path d="M24 7v9"/><path d="M24 20.500c-1.800-2.300-1.800-3.500 0-6 1.800 2.500 1.800 3.700 0 6z"/>`,
  pizzicato: `<path d="M8 10h32M8 38h32"/><path d="M14 10v28M34 10v28" ${thin}/><path d="M24 10c0 8 7 10 7 14s-7 6-7 14"/><path d="M31 24h8"/><circle cx="41" cy="24" r="1.700"/>`,
  invention: `<path d="M6 16c6-8 12 8 18 0s12-8 18 0"/><path d="M6 32c6 8 12-8 18 0s12 8 18 0"/><circle cx="6" cy="16" r="1.400"/><circle cx="6" cy="32" r="1.400"/><path d="M24 20v8" ${thin}/>`,
  silentpicture: `<rect x="6" y="15" width="36" height="24" rx="2"/><path d="M6 21h36M6 33h36" ${thin}/><path d="M11 15v6M17 15v6M23 15v6M29 15v6M35 15v6M11 33v6M17 33v6M23 33v6M29 33v6M35 33v6" ${thin}/><path d="M21 24.500v5l5-2.500z"/><path d="M14 15V9h20v6" ${thin}/>`,
  clockwork: `<circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="2.500"/><path d="M24 9v6M24 33v6M9 24h6M33 24h6M13.400 13.400l4.200 4.200M30.400 30.400l4.200 4.200M34.600 13.400l-4.200 4.200M17.600 30.400l-4.200 4.200"/>`,
  workshop: `<path d="M8 30h32l-3 8H11z"/><path d="M14 30V20h20v10"/><path d="M20 20c0-4 2-7 5-7s4 2 4 4-1 3-3 3"/><path d="M11 38v3M37 38v3" ${thin}/>`,
  frontporch: `<path d="M16 8v22M30 8v22"/><path d="M16 12h14M16 17h14"/><path d="M12 30h22"/><path d="M14 30v8M32 30v8"/><path d="M8 40c6-3 26-3 32 0"/><path d="M32 24h5v6" ${thin}/>`,
  courtyard: `<path d="M9 41V22c0-8 6.500-14 15-14s15 6 15 14v19"/><path d="M7 41h34"/><path d="M18 41c0-3 2.500-5 6-5s6 2 6 5"/><path d="M24 36v-9"/><path d="M24 27c-2-3-5-3-6 0M24 27c2-3 5-3 6 0" ${thin}/>`,
  noir: `<path d="M5 31c5 3 33 3 38 0"/><path d="M11 31c0-6 1-17 4-19 2-1.500 4 1.500 9 1.500s7-3 9-1.500c3 2 4 13 4 19"/><path d="M11.500 26c5 2 20 2 25 0" ${thin}/>`,
  alpine: `<path d="M4 40l13-24 7 12 5-8 15 20z"/><path d="M13.500 22.500l3.500 3 3-2.500" ${thin}/><circle cx="36" cy="11" r="3.500"/>`,
  snowfall: `<path d="M24 6v36M8.400 15l31.200 18M39.600 15L8.400 33"/><path d="M20 9l4 4 4-4M20 39l4-4 4 4M9.500 20.500l5.500-1.500-1.500-5.500M38.500 27.500l-5.500 1.500 1.500 5.500M38.500 20.500l-5.500-1.500 1.500-5.500M9.500 27.500l5.500 1.500-1.500 5.500" ${thin}/>`,
  pastorale: `<path d="M4 38c8-10 16-12 22-8 5-5 12-5 18 2"/><path d="M4 42h40" ${thin}/><path d="M31 27V14"/><path d="M31 8c-4 0-6.500 3-6.500 6 0 2.500 2 4 4 4h5c2 0 4-1.500 4-4 0-3-2.500-6-6.500-6z"/>`,
  countdown: `<circle cx="24" cy="27" r="14"/><path d="M24 13V8M20 6h8"/><path d="M24 27v-8M24 27l5 4"/><path d="M35 14l2.500-2.500" ${thin}/>`,
  mesa: `<path d="M4 39h40"/><path d="M9 39l4-17h13l3 7h7l4 10"/><circle cx="36" cy="13" r="4"/><path d="M15 27v5M21 27v8" ${thin}/>`,
  starfield: `<path d="M24 8l2.500 7.500L34 18l-7.500 2.500L24 28l-2.500-7.500L14 18l7.500-2.500z"/><path d="M11 30l1.200 3.300 3.300 1.200-3.300 1.200L11 39l-1.200-3.300-3.300-1.200 3.300-1.200z" ${thin}/><circle cx="36" cy="33" r="1.500"/><circle cx="39" cy="10" r="1"/><circle cx="8" cy="12" r="1"/><circle cx="29" cy="40" r="1"/>`,
  fizz: `<path d="M13 8h22l-3 30c-.200 2-1.500 3-3.500 3h-9c-2 0-3.300-1-3.500-3z"/><path d="M14 18h20" ${thin}/><circle cx="21" cy="31" r="2"/><circle cx="27.500" cy="25" r="1.500"/><circle cx="24" cy="12.500" r="1.200"/><circle cx="29" cy="34" r="1"/>`,
  stack: `<rect x="8" y="30" width="14" height="10" rx="1"/><rect x="22" y="30" width="14" height="10" rx="1"/><rect x="15" y="20" width="14" height="10" rx="1"/><rect x="26" y="6" width="14" height="10" rx="1"/><path d="M33 16v2.500M30.500 17l2.500 2 2.500-2" ${thin}/>`,
  gardenatdusk: `<path d="M24 42V24"/><path d="M24 24c-4 0-7-3-7-7 4 0 7 3 7 7zM24 24c4 0 7-3 7-7-4 0-7 3-7 7z"/><path d="M24 34c-3 0-6-1.500-7-5 3 0 6 1.500 7 5zM24 37c3 0 6-1.500 7-5-3 0-6 1.500-7 5z" ${thin}/><path d="M36 6a6 6 0 1 0 6 8 5 5 0 0 1-6-8z"/><path d="M8 42h32"/>`,
  rainyday: `<path d="M13 27c-4 0-7-3-7-6.500S9 14 13 14c1-4 5-7 9.500-7 5 0 9 3.500 9.800 8 4 .200 7 3 7 6.300S36 27 32 27z"/><path d="M15 32l-2 5M24 32l-2 5M33 32l-2 5M19.500 37l-2 5M28.500 37l-2 5" ${thin}/>`,
  ballroom: `<path d="M24 6v6"/><path d="M12 22c0-6 5-10 12-10s12 4 12 10z"/><path d="M15 22l-2 8M24 22v9M33 22l2 8M19.500 22l-1 6M28.500 22l1 6" ${thin}/><circle cx="13" cy="32" r="1.500"/><circle cx="24" cy="33" r="1.500"/><circle cx="35" cy="32" r="1.500"/><path d="M8 42h32" ${thin}/>`,
  processional: `<path d="M10 42V20c0-8 6-14 14-14s14 6 14 14v22"/><path d="M24 6v36"/><path d="M6 42h36"/><path d="M17 42V24c0-3 1.500-5 3.500-6M31 42V24c0-3-1.500-5-3.500-6" ${thin}/>`,
  island: `<path d="M4 38c6-3 14-3 20 0s14 3 20 0"/><path d="M4 43c6-3 14-3 20 0s14 3 20 0" ${thin}/><path d="M17 37c1-9 4-16 9-20"/><path d="M26 17c-4-4-10-4-14 0M26 17c1-5 6-8 11-7M26 17c5-2 10 0 12 5M26 17c-2-5-7-7-12-5"/><circle cx="38" cy="8" r="2.500"/>`,
  bluehour: `<path d="M5 34h38"/><path d="M10 34a14 14 0 0 1 28 0"/><path d="M4 40h40M10 44h28" ${thin}/><path d="M30 10a6 6 0 1 0 6 8 5 5 0 0 1-6-8z"/>`,
  cafe: `<path d="M10 18h22v10c0 6-4.500 10-11 10s-11-4-11-10z"/><path d="M32 21h3c3 0 4.500 2 4.500 4s-1.500 4-4.500 4h-3.500"/><path d="M6 42h32"/><path d="M16 13c-1.500-2 1.500-3 0-6M21 13c-1.500-2 1.500-3 0-6M26 13c-1.500-2 1.500-3 0-6" ${thin}/>`,
  tavern: `<path d="M12 14h20v24c0 2-1.500 3-3 3H15c-1.500 0-3-1-3-3z"/><path d="M32 19h4c3 0 5 2 5 5v5c0 3-2 5-5 5h-4"/><path d="M12 14c0-3 2-5 5-5 1 0 2 .400 2.700 1 1-2 3-3 5-3 3 0 5.300 2 5.300 5 1.200 0 2 .800 2 2"/><path d="M18 21v13M22 21v13M26 21v13" ${thin}/>`,
  nocturne: `<path d="M30 7a17.500 17.500 0 1 0 11 27A15 15 0 0 1 30 7z"/><path d="M38 12.500v5M35.500 15h5M33.500 22v3.400M31.800 23.700h3.400" ${thin}/>`,
};
