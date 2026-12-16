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

test('every music set has every track, its loop and its stings, and the files are here', async () => {
  const { SETS, TRACKS, DEFAULT_SET } = await import('../js/core/musicsets.js');
  assert.ok(SETS[DEFAULT_SET]);
  for (const [id, S] of Object.entries(SETS)) {
    assert.ok(S.name && S.hint, id + ' has a name and a hint');
    for (const t of TRACKS) {
      const L = S.loops[t];
      assert.ok(L && L.length === 4, `${id} ${t} has [loopStart, loopEnd, bpm, beat]`);
      const [A, B, bpm, beat] = L;
      assert.ok(A >= 0 && B - A > 40, `${id} ${t}: a loop over 40 s`);
      assert.ok(bpm > 60 && bpm < 200 && beat >= 0 && beat < B, `${id} ${t}: tempo and a beat`);
      assert.ok(Number.isInteger(S.key[t]) && Math.abs(S.key[t]) <= 6, `${id} ${t}: key shift`);
      const f = path.join(root, 'audio/music', id, t + '.mp4');
      assert.ok(fs.existsSync(f), 'missing ' + f);
      assert.ok(fs.statSync(f).size > 100000, f + ' is too small');
    }
    for (const n of [1, 2, 3, 4]) {
      assert.ok(S.stings[n] > 1, `${id} sting ${n} length`);
      assert.ok(fs.existsSync(path.join(root, 'audio/music', id, `sting${n}.mp4`)), `${id} sting${n}.mp4`);
    }
    assert.ok(S.stings[1] < S.stings[2] && S.stings[2] < S.stings[3] && S.stings[3] < S.stings[4], id + ': higher medals, longer stings');
    assert.ok(fs.existsSync(path.join(root, 'audio/music', id, 'finale.mp4')), id + ' finale');
  }
});

test('no code-made Scores, and no old instrument recordings, are left', async () => {
  const { SCORES } = await import('../js/scores/index.js');
  assert.deepEqual(Object.keys(SCORES), []);
  assert.ok(!fs.existsSync(path.join(root, 'audio/manifest.json')));
  assert.match(read('sw.js'), /\(m4a\|mp4\)/, 'sw.js keeps the music files');
});

test('Slalom\'s feel: a tap for each gate, the jump and a fall', async () => {
  const { FEEL } = await import('../js/core/feel.js');
  for (const k of ['gate', 'skijump', 'spill']) assert.ok(FEEL.slalom && FEEL.slalom[k], 'feel.js has Slalom\'s ' + k);
});
