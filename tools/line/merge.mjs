// Merges "JSON <course> {...}" lines (from LINE_JSON=1 find.mjs runs) on stdin into slalomlines.js.
//   seq 1 32 | xargs -P 4 -I{} env LINE_JSON=1 node tools/line/find.mjs {} | node tools/line/merge.mjs
import { writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LINES } from '../../js/games/slalomlines.js';
const out = fileURLToPath(new URL('../../js/games/slalomlines.js', import.meta.url));
const lines = { ...LINES };
for (const row of readFileSync(0, 'utf8').split('\n')) {
  const m = /^JSON (\d+) (.*)$/.exec(row);
  if (m) lines[m[1]] = JSON.parse(m[2]); else if (row.trim()) console.log(row);
}
const head = readFileSync(out, 'utf8').split('export const LINES')[0];
const body = Object.keys(lines).sort((a, b) => a - b).map(k => `  ${k}: ${JSON.stringify(lines[k])},`).join('\n');
writeFileSync(out, `${head}export const LINES = {\n${body}\n};\n`);
console.log('wrote', Object.keys(lines).length, 'lines');
