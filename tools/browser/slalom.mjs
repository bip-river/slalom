// Slalom in the browser at phone size: the slope fills the stage, a run waits for a tap,
// a thumb slid across the snow steers, Hint draws its line, leaving holds the run, a
// saved run comes back held, and a course runs to its finish.
import { launch, phone, BASE, SHOTS } from './lib.mjs';
const browser = await launch();
const { page, errors } = await phone(browser);
const fail = [];
const ok = (cond, what) => { if (!cond) fail.push(what); };
const G = fn => page.evaluate(fn);
await page.goto(BASE + '#/slalom');
await page.waitForFunction(() => window.slalom.game && window.slalom.game.S);
await page.waitForTimeout(400);
await page.screenshot({ path: `${SHOTS}/slalom-start.png` });
const fit = await G(() => {
  const st = document.querySelector('.sl-wrap').getBoundingClientRect(), c = document.querySelector('.sl-canvas').getBoundingClientRect();
  return { w: c.width, h: c.height, fills: Math.abs(c.width - st.width) < 1 && Math.abs(c.height - st.height) < 1 };
});
console.log('slope', fit.w, 'by', fit.h);
ok(fit.fills && fit.w >= 320, 'the slope fills the stage: ' + JSON.stringify(fit));
ok(await G(() => !document.querySelector('.rt-banner').hidden && window.slalom.game.loop.held), 'the run waits for a tap');
console.log('banner:', await G(() => document.querySelector('.rt-banner').textContent));

// tap to go, then slide a thumb to the right
const box = await page.locator('.sl-wrap').boundingBox();
const cx = box.x + box.width / 2, cy = box.y + box.height * 0.8;
await page.locator('.rt-banner').click();
ok(await G(() => !window.slalom.game.loop.held), 'tap to go');
await page.waitForTimeout(500);
await page.mouse.move(cx, cy);
await page.mouse.down();
await page.mouse.move(cx + 80, cy, { steps: 6 });
await page.waitForTimeout(500);
const x1 = await G(() => window.slalom.game.S.x);
ok(x1 > 62, 'sliding right steers right: ' + x1);
await page.mouse.move(cx - 60, cy, { steps: 6 });
await page.waitForTimeout(600);
const x2 = await G(() => window.slalom.game.S.x);
ok(x2 < 45, 'sliding left steers left: ' + x2);
await page.mouse.up();
await page.screenshot({ path: `${SHOTS}/slalom-turning.png` });
ok(await G(() => window.slalom.game.S.y) > 30, 'the skier is moving');

// Hint draws the line and says why
await page.click('.tool >> text=Hint');
await page.waitForTimeout(250);
// (since 0.24.0 Hint holds the run and says why on a low card; its GO goes on)
console.log('hint says:', await G(() => document.querySelector('.rt-banner.sl-hintcard')?.textContent));
ok(await G(() => window.slalom.game.lineTo > 0), 'the hint line is on');
ok(await G(() => !!document.querySelector('.rt-banner.sl-hintcard') && window.slalom.game.loop.held), 'Hint holds the run with its words on a low card');
await page.screenshot({ path: `${SHOTS}/slalom-hint.png` });
await page.locator('.rt-banner.sl-hintcard').click();
await page.waitForTimeout(300);
ok(await G(() => !window.slalom.game.loop.held), 'a tap on the Hint card goes on');

// the menu holds the run
await page.click('#btn-menu');
await page.waitForTimeout(300);
ok(await G(() => window.slalom.game.loop.held), 'the menu holds the run');
await page.screenshot({ path: `${SHOTS}/slalom-menu.png` });
await page.click('.menu-wide >> text=Courses');
await page.waitForTimeout(400);
await page.screenshot({ path: `${SHOTS}/slalom-courses.png` });
const nSigns = await G(() => document.querySelectorAll('.sm-sign').length), nCourses = await G(async () => (await import('./js/games/slalom.js')).mapSigns().length);
ok(nSigns === nCourses, `the trail map shows every course, today’s course and the open hill (${nSigns} of ${nCourses})`);
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
ok(await G(() => !document.querySelector('.sm-map')), 'the map closed');
ok(await G(() => document.querySelector('.rt-banner').textContent.startsWith('Paused')), 'the held run says Paused');

// a reload brings the run back, held
const before = await G(() => ({ y: window.slalom.game.S.y, time: window.slalom.game.S.time }));
await page.reload();
await page.waitForFunction(() => window.slalom.game && window.slalom.game.S);
const back = await G(() => ({ y: window.slalom.game.S.y, held: window.slalom.game.loop.held, banner: document.querySelector('.rt-banner').textContent }));
ok(back.held && Math.abs(back.y - before.y) < 1, 'the saved run came back held: ' + JSON.stringify(back));
await page.screenshot({ path: `${SHOTS}/slalom-paused.png` });

// ski the rest along the hint line (steering from the page, as the rules tests do)
await page.locator('.rt-banner').click();
await G(async () => {
  const m = await import('./js/games/slalom.js');
  const g = window.slalom.game;
  window.__auto = setInterval(() => { if (!g.S.ended) m.steer(g.S, m.follow(g.S)); }, 8);
});
await page.waitForTimeout(6000);
await page.screenshot({ path: `${SHOTS}/slalom-running.png` });
await page.waitForFunction(() => window.slalom.game.S.ended, null, { timeout: 60000 });
await page.screenshot({ path: `${SHOTS}/slalom-finish.png` });
await page.waitForSelector('.dialog', { timeout: 5000 });
await G(() => clearInterval(window.__auto));
await page.waitForTimeout(300);
const end = await G(() => ({ title: document.querySelector('.dialog h2').textContent, rows: document.querySelector('.dialog .sl-finish').innerText.replace(/\s+/g, ' ').slice(0, 160), best: Object.keys(localStorage).find(k => /stats:slalom-c1/.test(k)) }));
console.log('finished:', end.title, '|', end.rows);
ok(/New best!|Clean run!|Every gate, no falls!|First run done!|finished/.test(end.title), 'a finished course says so: ' + end.title);
ok(!!end.best, 'the finish is saved in the stats');
await page.screenshot({ path: `${SHOTS}/slalom-end.png` });

// Retry on a course already skied: no card, a count-in (3, 2, 1, GO; Jack, 2026-12-15), then the run
await page.click('.dialog-x');
await page.waitForTimeout(200);
await G(() => window.slalom.game.newRun());
const c3 = await G(() => { const c = document.querySelector('.sl-count'); return c && { shown: !c.hidden, text: c.textContent, ring: !!c.querySelector('.slc-arc'), held: window.slalom.game.loop.held, card: !document.querySelector('.rt-banner') || document.querySelector('.rt-banner').hidden }; });
ok(c3 && c3.shown && c3.text === '3' && c3.ring && c3.held && c3.card, 'Retry counts in from 3 in a ring, with no card: ' + JSON.stringify(c3));
await page.waitForTimeout(200);
await page.screenshot({ path: `${SHOTS}/slalom-count.png` });
const look = await G(() => { const c = document.querySelector('.sl-count'), w = document.querySelector('.sl-wrap').getBoundingClientRect(), r = c.getBoundingClientRect(); return { size: r.width, mid: (r.top + r.height / 2 - w.top) / w.height }; });
ok(look.size >= 90 && look.size <= 145 && look.mid > 0.35 && look.mid < 0.55, 'the count is medium size, below the skier: ' + JSON.stringify(look));
// 0.75 s a number, or on the music's beat (the 3 lasts up to about 1.2 s then)
const t2 = await page.waitForFunction(() => document.querySelector('.sl-count').textContent === '2', null, { timeout: 1500 }).then(() => true, () => false);
ok(t2 && await G(() => window.slalom.game.loop.held), 'then 2, still waiting');
await page.waitForFunction(() => !window.slalom.game.loop.held, null, { timeout: 3000 });
const goNow = await G(() => { const c = document.querySelector('.sl-count'); return { shown: !c.hidden, text: c.textContent, go: c.classList.contains('sl-go'), color: getComputedStyle(c.querySelector('b')).color }; });
ok(goNow.shown && goNow.text === 'GO' && goNow.go && goNow.color === 'rgb(200, 50, 42)', 'then a red GO as the run starts: ' + JSON.stringify(goNow));
await page.waitForTimeout(900);
ok(await G(() => document.querySelector('.sl-count').hidden), 'GO goes away');
// a tap on the snow goes at once
await G(() => window.slalom.game.newRun());
await page.waitForTimeout(150);
await page.mouse.click(cx, cy);
await page.waitForTimeout(50);
ok(await G(() => !window.slalom.game.loop.held && document.querySelector('.sl-count').textContent === 'GO'), 'a tap during the count goes now, with GO');
await G(() => window.slalom.game.loop.hold());

// the open hill
await page.click('.tool >> text=Courses');
await page.waitForTimeout(400);
// the Open hill's sign opens its card; Close leaves the map, and the course is set from the page
await page.click('.sm-sign >> text=Open hill');
await page.waitForTimeout(400);
// (since 0.32.0 the map's course card is the slope's own start card, .sl-mapstart, closed by its X)
ok(await G(() => /Open hill/i.test(document.querySelector('.sl-mapstart')?.textContent || '')), 'the Open hill sign opens its card');
await page.locator('.sl-mapstart-x').click();
await page.waitForTimeout(200);
if (await page.locator('.sm-close').count()) await page.click('.sm-close');
await page.waitForTimeout(200);
await G(() => window.slalom.game.setRun('open'));
await page.waitForTimeout(400);
ok(await G(() => window.slalom.game.S.mode === 'open' && window.slalom.game.loop.held), 'the open hill waits for a tap');
console.log('banner:', await G(() => document.querySelector('.rt-banner').textContent));
await page.locator('.rt-banner').click();
await page.waitForFunction(() => window.slalom.game.S.ended, null, { timeout: 60000 });
await page.waitForSelector('.dialog', { timeout: 5000 });
await page.waitForTimeout(300);
console.log('open hill, never steering:', await G(() => document.querySelector('.dialog h2').textContent + ' | ' + document.querySelector('.dialog dl').textContent));
await page.screenshot({ path: `${SHOTS}/slalom-open-end.png` });
// Reduce Motion: the game notices at once; the slope is named for VoiceOver
await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForTimeout(100);
ok(await G(() => window.slalom.game.calm === true), 'Reduce Motion turns off the streaks, the lift and the shaking trees');
await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.waitForTimeout(100);
ok(await G(() => window.slalom.game.calm === false), 'and back on when it is turned off');
ok(await G(() => document.querySelector('.sl-canvas').getAttribute('aria-label') === 'The slope'), 'the slope has a name for VoiceOver');

// the bar of buttons at the bottom is a bar (its layout went missing once, 2026-12-15)
// (as a tab bar, TIDY toolbar 'tabs' since 0.18.0, the icons over the words take the room the padding had)
const tools = await G(() => { const t = document.querySelector('.tools'), r = t.getBoundingClientRect(), cs = getComputedStyle(t); return { h: r.height, flex: cs.display === 'flex', pad: parseFloat(cs.paddingTop), tabs: document.documentElement.classList.contains('td-toolbar-tabs') }; });
ok(tools.flex && tools.h >= 52 && tools.pad >= (tools.tabs ? 3 : 6), 'the buttons at the bottom sit in a padded bar: ' + JSON.stringify(tools));
// on a night course the menus stay light, and their side-by-side choices keep dark ink
await G(() => document.documentElement.classList.add('sl-night'));
await G(() => document.getElementById('btn-settings').click());
await page.waitForTimeout(300);
const ink = await G(() => [...document.querySelectorAll('.set .set-speed button:not([aria-checked="true"])')].map(b => getComputedStyle(b).color));
ok(ink.length >= 3 && ink.every(c => c === 'rgb(22, 38, 58)'), 'Game speed choices are readable on a night course: ' + ink.join(' '));
await G(() => document.querySelector('.set-x').click());
await page.waitForTimeout(300);
await G(() => document.documentElement.classList.remove('sl-night'));
console.log(errors.length ? errors.join('\n') : 'no console errors');
console.log(fail.length ? 'FAILED\n' + fail.join('\n') : 'all good');
await browser.close();
process.exit(fail.length || errors.length ? 1 : 0);
