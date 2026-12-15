// Records the "plays the same" runs into tests/golden/runs.json (see tools/golden/runs.mjs).
// Run it only when play is MEANT to change, and say which runs changed in the pull request.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { allRuns } from './runs.mjs';
const file = new URL('../../tests/golden/runs.json', import.meta.url);
const before = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const t0 = Date.now();
const now = allRuns();
const changed = Object.keys(now).filter(k => JSON.stringify(now[k]) !== JSON.stringify(before[k]));
const gone = Object.keys(before).filter(k => !(k in now));
writeFileSync(file, JSON.stringify(now, null, 1) + '\n');
console.log(`${Object.keys(now).length} runs in ${((Date.now() - t0) / 1000).toFixed(1)} s; ${changed.length} changed, ${gone.length} gone`);
for (const k of changed.slice(0, 40)) console.log('  changed:', k);
for (const k of gone) console.log('  gone:', k);
