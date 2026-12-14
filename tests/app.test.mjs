// The app's own checks: it stands alone. Every file the code imports is here, the offline
// list matches the folders, saves are kept under the app's own name, and every Score it
// offers has its recordings here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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

test('the offline list names every file the app loads, and only those', () => {
  const sw = read('sw.js');
  const listed = [...sw.matchAll(/^\s+'([^']+)',$/gm)].map(m => m[1]).filter(f => f !== './');
  for (const f of listed) assert.ok(fs.existsSync(path.join(root, f)), 'sw.js lists a missing file: ' + f);
  const want = [...walk('js'), ...walk('css'), ...walk('assets'), 'index.html', 'manifest.webmanifest'];
  for (const f of want) assert.ok(listed.includes(f), 'sw.js does not list ' + f);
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

test('the files from the arcade are listed with the commit they came from', () => {
  const src = JSON.parse(read('tools/sync/source.json'));
  assert.match(src.arcade, /^[0-9a-f]{40}$/);
  for (const f of src.files) assert.ok(fs.existsSync(path.join(root, f)), 'source.json lists a missing file: ' + f);
});

test('the shared services from the arcade still know Slalom', async () => {
  // Slalom left the arcade, but these arcade files keep its entries for this app. If an
  // arcade cleanup drops one, this fails at the next sync.
  const { FEEL } = await import('../js/core/feel.js');
  for (const k of ['gate', 'skijump', 'spill']) assert.ok(FEEL.slalom && FEEL.slalom[k], 'feel.js has Slalom\'s ' + k);
  assert.match(read('js/core/sound.js'), /\bslalom: 'fast'/, 'sound.js rests Slalom\'s music as a fast game');
  const { SUGGESTED } = await import('../js/scores/suggested.js');
  assert.equal(SUGGESTED.slalom, 'crisp');
  const { FITS } = await import('../js/scores/fits.js');
  assert.ok(FITS.slalom.keep.includes('crisp'));
});
