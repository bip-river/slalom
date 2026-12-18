// Draws Slalom's app icon, "Carve" (Jack's pick, 2026-12-18): two ski tracks carving an S,
// edge to edge, on racing red. Writes every icon file from one drawing:
//
//   node tools/icon/make.mjs
//
// assets/icons/  icon.svg (square, full bleed), favicon.svg (rounded, for browser tabs),
//                apple-touch-icon.png 180, icon-192.png, icon-512.png (opaque, full bleed:
//                iOS and Android cut the corners themselves)
// tools/icon/appstore/  the layers for Apple's Icon Composer when the App Store build comes:
//                tracks.svg (the one foreground layer, transparent around it), flat 1024 PNGs
//                of the default, dark and tinted looks for reference. README.md there has the
//                background colours and the settings.
// Needs Playwright (as tools/browser does) for the PNGs.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ICONS = path.join(ROOT, 'assets/icons');
const STORE = path.join(ROOT, 'tools/icon/appstore');

// The S both tracks follow, on Apple's 1024 canvas. Its ends run off the top and bottom.
export const PATH = 'M 360 -80 C 360 300, 700 300, 660 540 C 620 780, 340 760, 380 1110';
export const OUTER = 200; // both tracks together
export const GAP = 76;    // snow between the skis
export const LOOKS = {
  light: { top: '#d23a30', bottom: '#b0281f', tracks: '#ffffff' },
  dark: { top: '#2a1614', bottom: '#140b0a', tracks: '#e0483a' },
  mono: { top: '#2b2b2e', bottom: '#0b0b0c', tracks: '#f2f2f2' },
};

const tracksMask = id => `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">` +
  `<path d="${PATH}" fill="none" stroke="#fff" stroke-width="${OUTER}" stroke-linecap="round"/>` +
  `<path d="${PATH}" fill="none" stroke="#000" stroke-width="${GAP}" stroke-linecap="round"/></mask>`;

export function icon(look = 'light', { radius = 0 } = {}) {
  const c = LOOKS[look];
  const clip = radius ? `<clipPath id="r"><rect width="1024" height="1024" rx="${radius}"/></clipPath>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs>` +
    `<linearGradient id="bg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1024"><stop offset="0" stop-color="${c.top}"/><stop offset="1" stop-color="${c.bottom}"/></linearGradient>` +
    `${tracksMask('t')}${clip}</defs><g${radius ? ' clip-path="url(#r)"' : ''}>` +
    `<rect width="1024" height="1024" fill="url(#bg)"/><rect width="1024" height="1024" fill="${c.tracks}" mask="url(#t)"/></g></svg>\n`;
}

// The foreground layer alone, white on nothing: Icon Composer colours it per look.
export const layer = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs>${tracksMask('t')}</defs>` +
  `<rect width="1024" height="1024" fill="#ffffff" mask="url(#t)"/></svg>\n`;

async function png(browser, svg, size, file, tint) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  const over = tint ? `<div style="position:fixed;inset:0;background:${tint};mix-blend-mode:multiply"></div>` : '';
  await page.setContent(`<html><body style="margin:0;background:#000">${svg.replace('<svg ', `<svg width="${size}" height="${size}" style="display:block" `)}${over}</body></html>`);
  await page.screenshot({ path: file, clip: { x: 0, y: 0, width: size, height: size }, omitBackground: false });
  await page.close();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  fs.mkdirSync(STORE, { recursive: true });
  fs.writeFileSync(path.join(ICONS, 'icon.svg'), icon('light'));
  fs.writeFileSync(path.join(ICONS, 'favicon.svg'), icon('light', { radius: 230 }));
  fs.writeFileSync(path.join(STORE, 'tracks.svg'), layer());
  const root = (() => { try { return execSync('npm root -g').toString().trim() + '/'; } catch { return '/usr/lib/node_modules/'; } })();
  const { chromium } = createRequire(root)('playwright');
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  for (const [size, name] of [[180, 'apple-touch-icon.png'], [192, 'icon-192.png'], [512, 'icon-512.png']]) await png(browser, icon('light'), size, path.join(ICONS, name));
  await png(browser, icon('light'), 1024, path.join(STORE, 'default-1024.png'));
  await png(browser, icon('dark'), 1024, path.join(STORE, 'dark-1024.png'));
  await png(browser, icon('mono'), 1024, path.join(STORE, 'tinted-1024.png'), '#f2b84b');
  await browser.close();
  console.log('Icon files written.');
}
