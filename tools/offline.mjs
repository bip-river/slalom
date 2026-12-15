// Writes the list of files the app stores for offline play: sw.js's FILES, between its
// FILES:start and FILES:end lines. Run it after adding, renaming or removing a file under
// js/, css/ or assets/ (tests/app.test.mjs fails until the list matches):
//
//   node tools/offline.mjs
//
// The recordings (audio/) are not on the list: sw.js stores each the first time it is played.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const walk = d => fs.readdirSync(path.join(HERE, d), { withFileTypes: true })
  .flatMap(e => (e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]));

export function offlineFiles() {
  return ['./', 'index.html', 'manifest.webmanifest', ...walk('js'), ...walk('css'), ...walk('assets')]
    .filter(f => !f.endsWith('.DS_Store'))
    .sort((a, b) => (a === './' ? -1 : b === './' ? 1 : a < b ? -1 : a > b ? 1 : 0));
}

const BLOCK = /(\/\/ FILES:start[^\n]*\n)[\s\S]*?([ \t]*\/\/ FILES:end)/;

export function listed(sw) {
  const m = BLOCK.exec(sw);
  if (!m) throw new Error('sw.js has no FILES:start / FILES:end lines');
  return [...m[0].matchAll(/^\s*'([^']+)',$/gm)].map(x => x[1]);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const file = path.join(HERE, 'sw.js');
  const sw = fs.readFileSync(file, 'utf8');
  const files = offlineFiles();
  const before = listed(sw);
  const out = sw.replace(BLOCK, (_, a, b) => a + files.map(f => `  '${f}',\n`).join('') + b);
  fs.writeFileSync(file, out);
  const gone = before.filter(f => !files.includes(f)), added = files.filter(f => !before.includes(f));
  console.log(`sw.js FILES: ${files.length} files` + (gone.length ? `\n  removed ${gone.join(', ')}` : '') + (added.length ? `\n  added ${added.join(', ')}` : ''));
}
