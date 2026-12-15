// The app's own checks: it stands alone. Every file the code imports is here and every file
// here is used, the offline list matches the folders, saves are kept under the app's own
// name, and every Score it offers has its recordings here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { offlineFiles, listed } from '../tools/offline.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]));

test('every import in the app resolves to a file in this repo', () => {
  const IMPORT = /(?:import|export)\s[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]|import\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g;
  for (const f of walk('js')) {
    for (const m of read(f).matchAll(IMPORT)) {
      const to = path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1] || m[2]));
      assert.ok(fs.existsSync(path.join(root, to)), `${f} imports ${to}`);
    }
  }
});

test('every js file is used: reached by an import from js/main.js', () => {
  const IMPORT = /(?:import|export)\s[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]|import\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g;
  const seen = new Set(), todo = ['js/main.js'];
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    for (const m of read(f).matchAll(IMPORT)) todo.push(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1] || m[2])));
  }
  for (const f of walk('js')) assert.ok(seen.has(f), f + ' is never imported (remove it, or import it)');
});

test('the offline list names every file the app loads, and only those (node tools/offline.mjs)', () => {
  const sw = read('sw.js');
  assert.deepEqual(listed(sw), offlineFiles(), 'run node tools/offline.mjs');
  assert.match(sw, /const CACHE = 'slalom-' \+ VERSION;/);
  assert.match(sw, /k\.startsWith\('slalom-'\)/, 'clears only its own stored files, never the arcade\'s');
});

test('the shell and the offline list carry the same version', () => {
  const a = /export const VERSION = '([^']+)'/.exec(read('js/main.js'))[1];
  const b = /const VERSION = '([^']+)'/.exec(read('sw.js'))[1];
  assert.equal(a, b);
});

test('saves and backups are kept under the app\'s own name', async () => {
  assert.match(read('js/core/store.js'), /const NS = 'slalom:';/);
  assert.match(read('js/core/backup.js'), /const KIND = 'slalom-backup';/);
});

test('Slalom\'s own Score comes first, and every Score\'s recordings are here', async () => {
  const { SCORES } = await import('../js/scores/index.js');
  const { banksOf } = await import('../js/core/recordings.js');
  const { LEADS, dress } = await import('../js/core/sound.js');
  assert.equal(Object.keys(SCORES)[0], 'crisp');
  const m = JSON.parse(read('audio/manifest.json'));
  for (const S of Object.values(SCORES)) {
    const need = new Set(banksOf(S));
    for (const v of S.leads || []) if (LEADS[v]) for (const b of banksOf(dress(S, v))) need.add(b);
    for (const b of need) {
      assert.ok(m.banks[b], `${S.name} needs ${b}`);
      for (const n of m.banks[b]) assert.ok(fs.existsSync(path.join(root, 'audio', n.file)), 'missing ' + n.file);
    }
  }
});

test('Slalom\'s feel: a tap for each gate, the jump and a fall', async () => {
  const { FEEL } = await import('../js/core/feel.js');
  for (const k of ['gate', 'skijump', 'spill']) assert.ok(FEEL.slalom && FEEL.slalom[k], 'feel.js has Slalom\'s ' + k);
});
