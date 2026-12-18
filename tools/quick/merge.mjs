// Writes js/games/slalomquicks.js from tools/quick/place.mjs's JSON lines on stdin.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const out = fileURLToPath(new URL('../../js/games/slalomquicks.js', import.meta.url));
let text = ''; for await (const chunk of process.stdin) text += chunk;
const rows = text.trim().split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l)).sort((a, b) => a.c - b.c);
let s = '// Hidden quick lines found for each course (tools/quick/place.mjs; see slalomquick.js).\n// y0: where a strip starts down the hill; xs: its middle across the slope, every unit down.\nexport const QUICKS = {\n';
for (const r of rows) if (r.strips.length) s += '  ' + r.c + ': ' + JSON.stringify(r.strips.map(q => ({ y0: q.y0, xs: q.xs }))) + ',\n';
writeFileSync(out, s + '};\n');
for (const r of rows) console.log(String(r.c).padStart(2), r.name.padEnd(16), r.strips.length, 'strips', 'line', r.line, '->', r.withq);
