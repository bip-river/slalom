// The music's fades and tempo changes (Jack, 2026-12-17), in the real game: a run's track fades in
// over its GO fade, a menu turns it down in about 2 s, a course on the next run glides (the new
// track starts at the old tempo, pitch kept, through the stretcher, then settles to its own and
// hands back to plain playback), and a big tempo jump echoes out with nothing stretched.
// Run with the app served on port 8080 (npm run serve). Takes about two minutes.
import { launch, phone, BASE, SHOTS } from './lib.mjs';
const browser = await launch();
const { ctx, page, errors } = await phone(browser);
await ctx.addInitScript(() => {
  // listen to whatever comes out of the stretcher
  const W = window.AudioWorkletNode;
  if (!W) return;
  window.__ss = [];
  window.AudioWorkletNode = class extends W {
    constructor(...a) { super(...a); const an = a[0].createAnalyser(); an.fftSize = 2048; this.connect(an); window.__ss.push(an); }
  };
  window.__rms = () => window.__ss.map(an => { const d = new Float32Array(2048); an.getFloatTimeDomainData(d); let q = 0; for (const x of d) q += x * x; return Math.sqrt(q / d.length); });
});
const fail = [];
const ok = (cond, what) => { if (!cond) fail.push(what); console.log((cond ? 'ok   ' : 'FAIL ') + what); };
const G = (fn, a) => page.evaluate(fn, a);
const wait = ms => page.waitForTimeout(ms);

await page.goto(BASE);
await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S, null, { timeout: 15000 });
await page.mouse.click(30, 300);                       // a touch: sound may start
await G(() => { window.slalom.game.setRun('course', 1); });
await wait(800);
await G(() => window.slalom.game.countIn());
await page.waitForFunction(() => { const p = window.slalom.music.playing; return p && p.track === 'green'; }, null, { timeout: 20000 }).then(() => ok(true, 'Green plays for course 1'), () => ok(false, 'Green plays for course 1'));
await wait(1500);
let L = await G(() => window.slalom.music.level);
ok(L && L.now > 0 && L.now < L.aim, 'the first music fades in slowly (20 s): ' + JSON.stringify(L));
await wait(20000);
L = await G(() => window.slalom.music.level);
ok(L && Math.abs(L.now - L.aim) < 0.02, 'and arrives: ' + JSON.stringify(L));
// a menu turns it down in about 2 s
await page.click('#btn-menu'); await wait(2600);
L = await G(() => window.slalom.music.level);
ok(L && L.aim < 0.4 && Math.abs(L.now - L.aim) < 0.02, 'a menu turns it down within 2 s: ' + JSON.stringify(L));
await G(() => document.querySelector('#overlay').replaceChildren());
await page.keyboard.press('Escape').catch(() => {});

// the next run: a glide
const t0 = Date.now();
await G(() => window.slalom.game.setRun('course', 7));
await page.waitForFunction(() => { const p = window.slalom.music.playing; return p && p.track === 'blue'; }, null, { timeout: 20000 }).then(() => ok(true, 'Blue takes over for course 7'), () => ok(false, 'Blue takes over for course 7'));
let p = await G(() => window.slalom.music.playing);
ok(p.stretched && Math.abs(p.tempo - 116.46) < 0.5, 'it starts at Green\'s tempo, through the stretcher: ' + p.tempo.toFixed(1));
await G(() => window.slalom.game.countIn());
await wait(4000);
const rms = await G(() => window.__rms && window.__rms());
ok(rms && rms.some(x => x > 0.005), 'the stretcher makes sound: ' + JSON.stringify(rms && rms.map(x => x.toFixed(3))));
await wait(14000);
p = await G(() => window.slalom.music.playing);
ok(p.stretched && p.tempo > 117 && p.tempo < 126, 'mid-glide, between the two tempos: ' + p.tempo.toFixed(1));
const beat = await G(() => window.slalom.music.beat);
ok(beat && Math.abs(30 / beat.eighth - p.tempo) < 1.5, 'the count-in follows the gliding beat: ' + (30 / beat.eighth).toFixed(1));
await page.waitForFunction(() => { const q = window.slalom.music.playing; return q && !q.stretched; }, null, { timeout: 45000 }).then(() => ok(true, 'after the glide it hands back to plain playback (' + Math.round((Date.now() - t0) / 1000) + ' s)'), () => ok(false, 'after the glide it hands back to plain playback'));
p = await G(() => window.slalom.music.playing);
ok(Math.abs(p.tempo - 126.09) < 0.01, 'at Blue\'s own tempo: ' + p.tempo.toFixed(2));

// a big jump: echo out, nothing stretched
await G(() => window.slalom.game.setRun('course', 25));
await page.waitForFunction(() => { const q = window.slalom.music.playing; return q && q.track === 'back'; }, null, { timeout: 20000 }).then(() => ok(true, 'Backcountry takes over for course 25'), () => ok(false, 'Backcountry takes over for course 25'));
p = await G(() => window.slalom.music.playing);
ok(!p.stretched && Math.abs(p.tempo - 100.53) < 0.01, 'a 20% jump echoes out at its own tempo, nothing stretched');
await wait(3000);
// a rest, wherever you are: shortened here (the real one waits a couple of loop passes)
await G(async () => { const M = await import(new URL('js/core/music.js', location.href).href); Object.assign(M.REST, { min: 1, after: 0, for: 3 }); Object.assign(M.FADES, { restOut: 2, restIn: 2 }); });
await page.waitForFunction(() => window.slalom.music.resting, null, { timeout: 20000 }).then(() => ok(true, 'a rest begins'), () => ok(false, 'a rest begins'));
await wait(2600);
L = await G(() => window.slalom.music.level);
ok(L && L.aim === 0 && L.now < 0.01, 'and fades to silence: ' + JSON.stringify(L));
await G(async () => { const M = await import(new URL('js/core/music.js', location.href).href); M.REST.min = 9999; });
await page.waitForFunction(() => !window.slalom.music.resting, null, { timeout: 20000 }).then(() => ok(true, 'and ends by itself'), () => ok(false, 'and ends by itself'));
await wait(2600);
L = await G(() => window.slalom.music.level);
ok(L && L.aim > 0 && Math.abs(L.now - L.aim) < 0.02, 'fading back in: ' + JSON.stringify(L));
await page.screenshot({ path: `${SHOTS}/music.png` });
const errs = errors.filter(e => !/favicon|Failed to load resource/.test(e));
ok(errs.length === 0, 'no errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
await browser.close();
if (fail.length) { console.log(`\n${fail.length} failed`); process.exit(1); }
console.log('\nall passed');
