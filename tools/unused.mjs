// Finds code the app never runs. Record which code runs during the browser checks, then list,
// file by file, the stretches that never ran in any of them:
//
//   COVERAGE=/tmp/cov npm run check      (app served on port 8080)
//   node tools/unused.mjs /tmp/cov [min-lines]
//
// A stretch that never ran is a lead, not a verdict: the checks don't reach every corner (an
// import that fails, a rare state). Look at each before removing it.
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2] || '/tmp/cov', minLines = +(process.argv[3] || 3);
const files = new Map();   // url -> { source, ran: Uint8Array (1 ran, 0 never) }
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  for (const r of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) {
    if (!/\.js$/.test(new URL(r.url).pathname)) continue;
    let e = files.get(r.url);
    if (!e) files.set(r.url, e = { source: r.source, ran: new Uint8Array(r.source.length) });
    // this run's count at each place: ranges come outer first, inner ones override
    const here = new Int8Array(r.source.length).fill(-1);
    for (const fn of r.functions) for (const g of fn.ranges) here.fill(g.count > 0 ? 1 : 0, g.startOffset, g.endOffset);
    for (let i = 0; i < here.length; i++) if (here[i] === 1) e.ran[i] = 1;
    e.seen = true;
  }
}
let total = 0;
for (const [url, { source, ran }] of [...files].sort()) {
  const out = [];
  let i = 0;
  while (i < source.length) {
    if (ran[i] || /\s/.test(source[i])) { i++; continue; }
    let j = i;
    while (j < source.length && (!ran[j] || /\s/.test(source[j]))) j++;
    const a = source.slice(0, i).split('\n').length, b = source.slice(0, j).split('\n').length;
    const text = source.slice(i, j).trim();
    if (b - a + 1 >= minLines && !/^[)\]};,\s]*$/.test(text)) out.push([a, b, text.split('\n')[0].slice(0, 90)]);
    i = j;
  }
  if (!out.length) continue;
  const lines = out.reduce((s, [a, b]) => s + b - a + 1, 0);
  total += lines;
  console.log(`\n${new URL(url).pathname.slice(1)}: ${lines} lines never ran`);
  for (const [a, b, t] of out) console.log(`  ${a}-${b}  ${t}`);
}
console.log(`\n${total} lines in stretches of ${minLines}+ never ran`);
