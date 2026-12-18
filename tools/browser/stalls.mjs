// Where Slalom stalls: every pause of the page's main thread long enough to feel, course by
// course, and what code was running in it. For each course it skis the hint line to the
// finish, then taps Retry on the finish card (and, for courses with a next one, Next), and
// records every long task (over 50 ms) from the tap to the run moving again, and during the run.
// A heartbeat counts frames the screen had to wait for, even while the game itself is held.
//
// A desktop is several times faster than a phone, so it runs the processor slower (--slow,
// default 4, about an iPhone 12's speed for this kind of work). Serve the repo on 8080 first.
//
//   node tools/browser/stalls.mjs [courses, e.g. 13,19] [--slow 4] [--top 6] [--quiet]
//
// --top N   how many functions to name for each stretch (by time spent in them and what they call)
import { launch, phone, BASE } from './lib.mjs';
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1]; };
const slow = +(opt('--slow') || 4), TOP = +(opt('--top') || 6), quiet = args.includes('--quiet');
const browser = await launch();
const { page, errors } = await phone(browser);
const cdp = await page.context().newCDPSession(page);
if (slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
await page.addInitScript(() => {
  // long tasks and a heartbeat of screen frames, with times on the page's own clock
  window.__long = []; window.__gaps = [];
  new PerformanceObserver(l => { for (const e of l.getEntries()) window.__long.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
  let last = 0; const beat = t => { if (last) window.__gaps.push([last, t - last]); last = t; requestAnimationFrame(beat); }; requestAnimationFrame(beat);
});
await page.goto(BASE + '#/slalom');
await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S);
await page.evaluate(async () => { window.__m = await import('./js/games/slalom.js'); });
const last = await page.evaluate(() => window.__m.lastCourse());
const list = args[0] && /^[\d,]+$/.test(args[0]) ? args[0].split(',').map(Number) : Array.from({ length: last }, (_, i) => i + 1);

await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 250 });

// The profiler's clock and the page's are not the same; a short marked busy stretch ties them.
async function profiled(fn) {
  await cdp.send('Profiler.start');
  const mark = await page.evaluate(() => { const t0 = performance.now(); const __stallsMark = () => { while (performance.now() - t0 < 25); }; __stallsMark(); return t0; });
  const out = await fn();
  const { profile: P } = await cdp.send('Profiler.stop');
  const byId = new Map(P.nodes.map(n => [n.id, n]));
  const parent = new Map(); for (const n of P.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const times = []; let t = P.startTime; for (const d of P.timeDeltas) { t += d; times.push(t / 1000); }
  const first = P.samples.findIndex(id => byId.get(id).callFrame.functionName === '__stallsMark');
  const off = first < 0 ? null : times[first] - mark;
  const name = n => { const f = n.callFrame; return `${f.functionName || '(anon)'} ${f.url.replace(/^.*\/js\//, '')}:${f.lineNumber + 1}`; };
  // the functions running in a window of page time, counting what each calls (each once a sample)
  const within = (a, b) => {
    const inc = new Map(); let n = 0;
    P.samples.forEach((id, i) => {
      const pt = times[i] - off; if (pt < a || pt > b) return;
      const node = byId.get(id); if (/^\((idle|program|garbage collector)\)$/.test(node.callFrame.functionName) && node.callFrame.url === '') { if (node.callFrame.functionName !== '(idle)') n++; return; }
      n++;
      const seen = new Set();
      for (let k = id; k != null; k = parent.get(k)) { const nm = name(byId.get(k)); if (byId.get(k).callFrame.url && !seen.has(nm)) { seen.add(nm); inc.set(nm, (inc.get(nm) || 0) + 1); } }
    });
    return { n, top: [...inc].sort((x, y) => y[1] - x[1]).slice(0, TOP).map(([k, c]) => `${Math.round(c / Math.max(1, n) * 100)}% ${k}`) };
  };
  return { out, within, ok: off != null };
}

const now = () => page.evaluate(() => performance.now());
const longIn = (a, b) => page.evaluate(([a, b]) => window.__long.filter(([s, d]) => s + d > a && s < b), [a, b]);
const gapsIn = (a, b) => page.evaluate(([a, b]) => window.__gaps.filter(([s]) => s > a && s < b).map(g => g[1]), [a, b]);
const auto = () => page.evaluate(() => { const m = window.__m; clearInterval(window.__auto); window.__auto = setInterval(() => { const g = window.slalom.game; if (g.S && !g.S.ended && !g.loop.held) m.steer(g.S, m.follow(g.S)); }, 8); });
const moving = () => page.waitForFunction(() => { const g = window.slalom.game; return g.S && g.S.started && !g.loop.held && !g.S.ended; }, null, { timeout: 30000 * slow });
const finished = () => page.waitForFunction(() => { const g = window.slalom.game; return g.S.ended && document.querySelector('.scrim button'); }, null, { timeout: 150000 * slow });
const tapGo = async () => { const b = page.locator('.rt-banner:not([hidden])'); if (await b.count()) await b.first().click({ timeout: 5000 }).catch(() => {}); };
const say = s => console.log(s);
const fmt = (L, g) => `${L.length} long task${L.length === 1 ? '' : 's'}${L.length ? ` (longest ${Math.round(Math.max(...L.map(x => x[1])))} ms, ${Math.round(L.reduce((t, x) => t + x[1], 0))} ms in all)` : ''}; ${g.filter(x => x > 50).length} frames over 50 ms, worst ${Math.round(Math.max(0, ...g))} ms`;
const report = (label, L, g, w) => {
  say(`  ${label}: ${fmt(L, g)}`);
  if (!quiet && L.length) for (const [s, d] of L.sort((a, b) => b[1] - a[1]).slice(0, 3)) { const r = w(s, s + d); say(`    ${Math.round(d)} ms: ${r.top.join(' · ')}`); }
};

const rows = [];
for (const n of list) {
  say(`course ${n}`);
  try {
  await page.evaluate(n => { window.slalom.game.practiceAt = 0; window.slalom.game.setRun('course', n); }, n);
  await page.waitForTimeout(400);
  // the run itself
  const r1 = await profiled(async () => {
    const a = await now(); await tapGo(); await moving(); await auto(); await finished(); const b = await now();
    return { a, b, L: await longIn(a, b), g: await gapsIn(a, b) };
  });
  report('the run', r1.out.L, r1.out.g, r1.within);
  // Retry (and Next) from the finish card, to the run moving again
  const taps = [['Retry', n]];
  if (await page.locator('.scrim button', { hasText: /^Next$/ }).count()) taps.push(['Next', n + 1]);
  const row = { n, run: r1.out };
  for (const [label, m] of taps) {
    if (label === 'Next') {
      // ski the retried run to the finish again, so the card offers Next
      await auto(); await finished();
    }
    const r = await profiled(async () => {
      const a = await now();
      await page.locator('.scrim button', { hasText: new RegExp(`^${label}$`) }).first().click();
      await page.waitForTimeout(150); await tapGo(); await moving(); const b = (await now()) + 1500; await page.waitForTimeout(1500 + 0);
      return { a, b, L: await longIn(a, b), g: await gapsIn(a, b), still: await page.evaluate(() => window.slalom.game.course) };
    });
    report(`${label} to moving`, r.out.L, r.out.g, r.within);
    row[label] = r.out;
  }
  await page.evaluate(() => clearInterval(window.__auto));
  rows.push(row);
  } catch (e) {
    say(`  stopped: ${String(e.message || e).split('\n')[0]}`);
    await page.evaluate(() => clearInterval(window.__auto)).catch(() => {});
    await cdp.send('Profiler.stop').catch(() => {});
    await page.reload(); await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S);
    await page.evaluate(async () => { window.__m = await import('./js/games/slalom.js'); });
  }
}
const worst = k => rows.filter(r => r[k]).map(r => [r.n, Math.max(0, ...r[k].L.map(x => x[1]))]).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, ms]) => `${n}: ${Math.round(ms)} ms`).join(', ');
say(`\nlongest stall in a run: ${worst('run')}\nlongest after Retry: ${worst('Retry')}\nlongest after Next: ${worst('Next')}`);
say(errors.join('\n') || 'no errors');
await browser.close();
