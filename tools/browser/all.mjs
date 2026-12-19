// Every browser check, one after another, with the app served on port 8080 (npm run serve).
// Prints one line per check and exits 1 if any failed.
import { spawnSync } from 'node:child_process';
const CHECKS = ['app', 'frames', 'realtime', 'slalom', 'slalom-more', 'slalom-runs', 'slalom-mapopen', 'slalom-flow', 'slalom-points', 'slalom-ideas', 'longslide', 'music'];
let bad = 0;
for (const c of CHECKS) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [new URL(`./${c}.mjs`, import.meta.url).pathname], { encoding: 'utf8', timeout: 300000 });
  const ok = r.status === 0;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${c} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  if (!ok) console.log((r.stdout + r.stderr).split('\n').slice(-12).map(l => '     ' + l).join('\n'));
}
console.log(bad ? `${bad} of ${CHECKS.length} failed` : `all ${CHECKS.length} passed`);
process.exit(bad ? 1 : 0);
