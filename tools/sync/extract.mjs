// Brings the shared services Slalom uses over from the arcade repo.
//
//   node tools/sync/extract.mjs ../arcade
//
// Slalom is made here (Jack, 2026-12-14: Slalom is on its own; it leaves the arcade). Two
// kinds of file live in this repo:
//   the app's own files (isOwn below): the game itself, its Score (Crisp), its guide, its
//     styles, tests and checks, and this app's shell, page, offline list and indexes.
//     The sync never touches them; change them here.
//   shared services from the arcade: sound and the Scores' engine, the other Scores this
//     app offers, saves, vibration, settings, backup, the real-time loop. The sync copies
//     them over unchanged (bar the few PATCHES below) and keeps a list in
//     tools/sync/source.json. Don't edit them here: change them in the arcade, then run the
//     sync again, or they are overwritten.
// Which arcade files come over is worked out from the imports, starting at this app's own
// files, so a new service the game starts to use comes over by itself. A file that is no
// longer reached is deleted on the next sync.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const HERE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const ARCADE = path.resolve(process.argv[2] || '../arcade');
if (!fs.existsSync(path.join(ARCADE, 'js/core/sound.js')) || !fs.existsSync(path.join(ARCADE, 'js/games/registry.js'))) { console.error('No arcade checkout at ' + ARCADE); process.exit(1); }

// This app's own files: never copied over from the arcade.
const OWN = new Set([
  'index.html', 'manifest.webmanifest', 'sw.js', 'package.json', 'README.md', 'LICENSE', 'SYNC.md',
  'js/main.js', 'js/app.js', 'js/scores/index.js', 'js/guides/index.js', 'js/core/settings.js', 'js/core/switches.js',
  'tests/app.test.mjs', 'tools/browser/app.mjs', 'audio/own.json',
]);
// The game: made here since it left the arcade.
const GAME = /^(js\/games\/slalom\w*\.js|js\/guides\/slalom\.js|js\/scores\/crisp\.js|css\/slalom\.css|tests\/(slalom\w*|crisp)\.test\.mjs|tools\/browser\/(slalom[\w-]*|longslide)\.mjs)$/;
const THEME = /^(css\/theme\.css|assets\/fonts\/(jost-[\w-]+\.woff2|OFL-Jost\.txt))$/;
const isOwn = f => OWN.has(f) || GAME.test(f) || THEME.test(f) || f.startsWith('tools/sync/') || f.startsWith('tools/audition/slalom/') || f.startsWith('assets/icons/');

// Arcade files that need a small change to run as their own app. Each must match, or the
// sync stops: the arcade changed under it and the patch needs a look.
const PATCHES = {
  'js/core/store.js': [["const NS = 'arcade:';", "const NS = 'slalom:';"]],
  'js/core/backup.js': [
    ["const NS = 'arcade:';", "const NS = 'slalom:';"],
    ["const KIND = 'arcade-backup';", "const KIND = 'slalom-backup';"],
    ['return `arcade-backup-', 'return `slalom-backup-'],
    [/This isn’t an Arcade backup\. Choose a file whose name starts with “arcade-backup”\./g, 'This isn’t a Slalom backup. Choose a file whose name starts with “slalom-backup”.'],
  ],
  'tests/backup.test.mjs': [[/arcade:/g, 'slalom:'], [/arcade-backup/g, 'slalom-backup']],
  'tools/browser/lib.mjs': [["localStorage.setItem('arcade:dev:haptics'", "localStorage.setItem('slalom:dev:haptics'"]],
};

// Files no import names: styles, fonts, pictures, tests and checks.
const STATIC = [
  'css/app.css', 'css/guides.css',
  'assets/fonts/', 'assets/img/felt.png', 'assets/sounds/frog.mp3',
  'audio/README.md',
];
const TESTS = f => /^(realtime|backup)\.test\.mjs$/.test(f);
const CHECKS = f => /^(lib|realtime)\.mjs$/.test(f);

const read = (root, f) => fs.readFileSync(path.join(root, f), 'utf8');
const copied = new Map();     // path -> 'js' | 'static' | 'audio'

function put(f, text) {
  const out = path.join(HERE, f);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, text);
}
function patch(f, text) {
  for (const [from, to] of PATCHES[f] || []) {
    const hit = typeof from === 'string' ? text.includes(from) : from.test(text);
    if (!hit) throw new Error(`Patch for ${f} no longer matches: ${from}`);
    text = typeof from === 'string' ? text.split(from).join(to) : text.replace(from, to);
  }
  return text;
}
function copy(f, kind) {
  if (isOwn(f)) throw new Error('The sync would overwrite this app\'s own file ' + f);
  const src = path.join(ARCADE, f);
  if (PATCHES[f]) put(f, patch(f, fs.readFileSync(src, 'utf8')));
  else { fs.mkdirSync(path.dirname(path.join(HERE, f)), { recursive: true }); fs.copyFileSync(src, path.join(HERE, f)); }
  copied.set(f, kind);
}

// ---- the code: follow imports from the app's own files ----
const IMPORT = /(?:import|export)\s[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]|import\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)|^import\s*['"](\.{1,2}\/[^'"]+)['"]/gm;
const seen = new Set();
const ownJs = d => (fs.existsSync(path.join(HERE, d)) ? fs.readdirSync(path.join(HERE, d)).map(f => d + '/' + f).filter(f => isOwn(f) && f.endsWith('.js')) : []);
const queue = [...[...OWN].filter(f => /\.m?js$/.test(f) && fs.existsSync(path.join(HERE, f))), ...ownJs('js/games'), ...ownJs('js/guides'), ...ownJs('js/scores')];
const missing = [];
while (queue.length) {
  const f = queue.shift();
  if (seen.has(f)) continue;
  seen.add(f);
  let text;
  if (isOwn(f)) text = read(HERE, f);
  else if (fs.existsSync(path.join(ARCADE, f))) { copy(f, 'js'); text = read(HERE, f); }
  else { missing.push(f); continue; }
  for (const m of text.matchAll(IMPORT)) {
    const to = path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1] || m[2] || m[3]));
    if (!seen.has(to)) queue.push(to);
  }
}
if (missing.length) { console.error('Imported but found nowhere:', missing); process.exit(1); }

// ---- styles, fonts, tests, browser checks ----
const walk = d => fs.readdirSync(path.join(ARCADE, d), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(d + e.name + '/') : [d + e.name]));
for (const s of STATIC) for (const f of s.endsWith('/') ? walk(s) : [s]) copy(f, 'static');
const extraTests = [];
for (const f of fs.readdirSync(path.join(ARCADE, 'tests')).filter(TESTS)) extraTests.push('tests/' + f);
for (const f of fs.readdirSync(path.join(ARCADE, 'tools/browser')).filter(CHECKS)) extraTests.push('tools/browser/' + f);
// a test or check comes over only if everything it imports is here
const skipped = [];
for (const f of extraTests) {
  const text = read(ARCADE, f);
  // (a browser check's imports run inside the page, so they are from the app's root)
  const needs = [...text.matchAll(IMPORT)].map(m => m[1] || m[2] || m[3])
    .map(r => path.posix.normalize(path.posix.join(f.startsWith('tools/browser/') && r.startsWith('./js/') ? '.' : path.posix.dirname(f), r)));
  const lacking = needs.filter(n => !seen.has(n) && !copied.has(n) && !extraTests.includes(n) && !fs.existsSync(path.join(HERE, n)));
  if (lacking.length) { skipped.push(`${f} (needs ${lacking.join(', ')})`); continue; }
  copy(f, 'static');
}

// ---- recordings: only the instruments this app's Scores play ----
const manifest = JSON.parse(read(ARCADE, 'audio/manifest.json'));
const sound = await import(pathToFileURL(path.join(HERE, 'js/core/sound.js')).href + '?' + Date.now());
const { SCORES } = await import(pathToFileURL(path.join(HERE, 'js/scores/index.js')).href + '?' + Date.now());
const { banksOf } = await import(pathToFileURL(path.join(HERE, 'js/core/recordings.js')).href + '?' + Date.now());
const banks = new Set();
for (const S of Object.values(SCORES)) {
  for (const b of banksOf(S)) banks.add(b);
  for (const v of S.leads || []) if (sound.LEADS[v]) for (const b of banksOf(sound.dress(S, v))) banks.add(b);
}
// a bank named anywhere in the code that came over (endings, sound effects) comes too
// (only the game's own files and the Scores' endings: core/sound.js names every Score's banks)
const code = [...seen].filter(f => /^js\/(games\/slalom\w*|scores\/(crisp|endings))\.js$/.test(f)).map(f => read(HERE, f)).join('\n');
for (const name of Object.keys(manifest.banks)) if (new RegExp(`['"]${name}['"]`).test(code)) banks.add(name);
// this app's own recordings (audio/own.json: the ones only Crisp plays) stay as they are
const own = JSON.parse(read(HERE, 'audio/own.json'));
const kept = Object.fromEntries(Object.entries(manifest.banks).filter(([name]) => banks.has(name) && !own.banks[name]));
for (const d of fs.readdirSync(path.join(HERE, 'audio'))) if (!own.banks[d] && d !== 'own.json') fs.rmSync(path.join(HERE, 'audio', d), { recursive: true, force: true });
copy('audio/README.md', 'static');
for (const notes of Object.values(kept)) for (const n of notes) copy('audio/' + n.file, 'audio');
for (const notes of Object.values(own.banks)) for (const n of notes) if (!fs.existsSync(path.join(HERE, 'audio', n.file))) throw new Error('audio/own.json lists a missing file: ' + n.file);
put('audio/manifest.json', JSON.stringify({ ...manifest, banks: { ...kept, ...own.banks } }));
copied.set('audio/manifest.json', 'audio');

// ---- delete what the last sync brought and this one didn't ----
const SOURCE = path.join(HERE, 'tools/sync/source.json');
const before = fs.existsSync(SOURCE) ? JSON.parse(fs.readFileSync(SOURCE, 'utf8')).files : [];
const gone = before.filter(f => !copied.has(f) && !f.startsWith('audio/') && !isOwn(f));
for (const f of gone) fs.rmSync(path.join(HERE, f), { force: true });

// ---- the offline list in sw.js: every file the app needs but the recordings ----
const appFiles = [...new Set([...OWN].filter(f => /^(index\.html|manifest\.webmanifest|js\/.+\.js)$/.test(f) && fs.existsSync(path.join(HERE, f))))];
const walkHere = d => fs.readdirSync(path.join(HERE, d), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walkHere(d + '/' + e.name) : [d + '/' + e.name]));
const ownApp = [...walkHere('js'), ...walkHere('css'), ...walkHere('assets/fonts')].filter(isOwn);
const offline = ['./', ...appFiles, ...ownApp, ...[...copied.keys()].filter(f => /^(js|css|assets)\//.test(f)),
  ...fs.readdirSync(path.join(HERE, 'assets/icons')).map(f => 'assets/icons/' + f)];
const list = [...new Set(offline)].sort((a, b) => (a === './' ? -1 : b === './' ? 1 : a.localeCompare(b)));
const sw = read(HERE, 'sw.js');
const block = /(\/\/ FILES:start[^\n]*\n)[\s\S]*?([ \t]*\/\/ FILES:end)/;
if (!block.test(sw)) throw new Error('sw.js has no FILES:start / FILES:end markers');
put('sw.js', sw.replace(block, (m, a, b) => a + list.map(f => `  '${f}',\n`).join('') + b));
const packLine = /const AUDIO = 'slalom\.audio\.[\w.-]+';/;
if (!packLine.test(sw)) throw new Error('sw.js has no AUDIO line');
put('sw.js', read(HERE, 'sw.js').replace(packLine, `const AUDIO = 'slalom.audio.${manifest.pack}-${own.version}';`));

// ---- the record ----
const sha = execSync('git rev-parse HEAD', { cwd: ARCADE }).toString().trim();
const version = (/export const VERSION = '([^']+)'/.exec(read(ARCADE, 'js/main.js')) || [])[1] || '';
const files = [...copied.keys()].sort();
fs.writeFileSync(SOURCE, JSON.stringify({ arcade: sha, arcadeVersion: version, synced: new Date().toISOString().slice(0, 10), patched: Object.keys(PATCHES), files }, null, 1) + '\n');
const bytes = files.reduce((n, f) => n + fs.statSync(path.join(HERE, f)).size, 0);
console.log(`From arcade ${sha.slice(0, 7)} (${version}): ${files.length} files, ${(bytes / 1e6).toFixed(1)} MB; ${Object.keys(kept).length} recorded instruments: ${Object.keys(kept).join(' ')}; this app's own: ${Object.keys(own.banks).join(' ')}`);
if (gone.length) console.log('Deleted (no longer used):', gone.join(', '));
if (skipped.length) console.log('Tests and checks left out:\n  ' + skipped.join('\n  '));
