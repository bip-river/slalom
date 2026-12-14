// Slalom's strategy guide: principles only. A run lasts half a minute and is decided by
// the line through the gates, so the advice is about that line. Hint draws it. The tips
// on the new things follow the order the courses bring them in (7 to 11).

import { scene, skier, tree, rock, flag, SNOW } from './sketch.js';
import { withPuzzles } from './puzzlerun.js';

// How to play, in pictures: the hill from above, the skier heading down the page.
const gate = (w, color) => `<path d="M${-w / 2} 3H${w / 2}" stroke="#3a332e" stroke-opacity=".35" stroke-width=".5" stroke-dasharray="1.5 1.5"/><g transform="translate(${-w / 2} 0)">${flag(color)}</g><g transform="translate(${w / 2} 0)">${flag(color, -1)}</g>`;
const track = pts => `<path d="M${pts.map(p => p.join(' ')).join('L')}" fill="none" stroke="#9fb3c4" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.1 2.4"/>`;
const snowScene = o => scene({ h: 72, bg: SNOW, cls: 'fig-light', ...o });
// The trail map (element 25): a course's sign, drawn around its middle: the run's mark on a
// paper disc, its medal, and its label.
const MARKS = { green: '<circle r="1.9" fill="#2f8a4a"/>', blue: '<rect x="-1.7" y="-1.7" width="3.4" height="3.4" fill="#2459a8"/>', black: '<path d="M0 -2.3L2.3 0L0 2.3L-2.3 0z" fill="#1d2027"/>' };
const mapSign = (mark, name, sub, medal = '') => {
  const w = Math.max(name.length * 1.7, sub.length * 1.25) + 3, x0 = -(w + 8) / 2;
  return `<g transform="translate(${x0 + 3.6} 0)"><circle r="3.6" fill="#fbfaf5" stroke="#16263a" stroke-opacity=".3" stroke-width=".4"/>${MARKS[mark]}` +
    (medal ? `<circle cx="2.7" cy="2.7" r="1.3" fill="${medal}" stroke="#fbfaf5" stroke-width=".5"/>` : '') +
    `<g transform="translate(5 -3.6)"><rect width="${w.toFixed(1)}" height="7.2" rx="1" fill="#fbfaf5" stroke="#16263a" stroke-opacity=".15" stroke-width=".3"/>` +
    `<text x="1.4" y="3" font-size="2.7" font-weight="700" fill="#16263a">${name}</text><text x="1.4" y="6" font-size="2.1" fill="#16263a" fill-opacity=".75">${sub}</text></g></g>`;
};
const rope = '<path d="M-9 0q9 2.5 18 0" stroke="#a52a21" stroke-width=".8" stroke-dasharray="1.6 1.3" fill="none"/><path d="M-9 -3v4M9 -3v4" stroke="#4a5868" stroke-width=".7"/>';
export const howto = (o = {}) => ({
  title: 'Slalom',
  panels: [
    { head: 'Steer', fig: snowScene({
      alt: 'A thumb slides left and right on the snow, and the skier follows it down the hill.',
      items: { s: { svg: skier(), at: [50, 8], r: 6 } },
      start: 'The skier heads downhill.',
      steps: [
        { say: 'Slide your thumb left…', set: { s: { at: [30, 24], svg: skier(28) } }, tap: [30, 62], marks: track([[50, 8], [30, 24]]) },
        { say: '…or right. The skier follows.', set: { s: { at: [66, 42], svg: skier(-32) } }, tap: [66, 62], marks: track([[50, 8], [30, 24], [66, 42]]) },
        { say: 'Turning hard costs a little speed.', set: { s: { at: [50, 56], svg: skier(26) } }, tap: [50, 62], marks: track([[50, 8], [30, 24], [66, 42], [50, 56]]) },
      ] }) },
    { head: 'Gates', fig: snowScene({
      alt: 'The skier passes between the two flags of one gate, then goes wide of the next.',
      items: { g1: { svg: gate(22, '#a52a21'), at: [38, 24], box: [30, 13] }, g2: { svg: gate(22, '#22386b'), at: [66, 50], box: [30, 13] }, s: { svg: skier(), at: [50, 6], r: 6 } },
      start: 'A gate is two flags.',
      steps: [
        { say: 'Ski between them.', set: { s: { at: [38, 24], svg: skier(20) } }, ok: ['g1'] },
        { say: 'Go around a gate…', set: { s: { at: [40, 50], svg: skier(0) } }, bad: ['g2'] },
        { say: '…and seconds are added to your time.', set: { s: { at: [42, 64] } }, bad: ['g2'] },
      ] }) },
    { head: 'Trees and rocks', fig: snowScene({
      alt: 'The skier steers around a tree and a rock.',
      items: { t1: { svg: tree, at: [46, 26], r: 8 }, t2: { svg: tree, at: [18, 40], r: 8 }, r1: { svg: rock, at: [62, 48], r: 7 }, s: { svg: skier(), at: [48, 6], r: 6 } },
      start: 'Trees and rocks stand on the hill.',
      steps: [
        { say: 'Steer around them.', set: { s: { at: [62, 26], svg: skier(-25) } }, marks: track([[48, 6], [62, 26]]) },
        { say: 'Steer around them.', set: { s: { at: [44, 50], svg: skier(28) } }, marks: track([[48, 6], [62, 26], [44, 50]]) },
        { say: 'Hit one and you fall. That costs time.', set: { s: { at: [46, 64], svg: skier(0) } }, bad: ['t1', 'r1'], marks: track([[48, 6], [62, 26], [44, 50], [46, 64]]) },
      ] }) },
    { head: 'Courses', fig: snowScene({
      alt: 'The trail map: courses are signs on trails that climb the mountain from the lodge. A roped-off run opens later. Tapping a sign opens its card with Go.',
      items: {
        trail: { svg: '<path d="M48 70C40 60 30 56 36 48S62 40 58 32S40 22 46 12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M48 70C40 60 30 56 36 48S62 40 58 32" fill="none" stroke="#2f8a4a" stroke-width="1.8" stroke-linecap="round"/><path d="M58 32S40 22 46 12" fill="none" stroke="#1d2027" stroke-opacity=".3" stroke-width="1.8" stroke-linecap="round"/>', at: [0, 0], r: 1 },
        a: { svg: mapSign('green', 'Wide Open', '0:53.7 · 4 of 4', '#e6b94a'), at: [48, 56], box: [34, 10] },
        b: { svg: mapSign('green', 'Birch Glade', '0:55.4 · 2 of 4', '#c9874f'), at: [62, 36], box: [36, 10] },
        r: { svg: rope, at: [55, 26], r: 6 },
        c: { svg: mapSign('black', 'Mogul Field', 'Finish Green to open'), at: [52, 14], box: [40, 10] },
      },
      start: 'Courses opens a map of the mountain.',
      steps: [
        { say: 'Each course is a sign on its trail.', ok: ['a', 'b'] },
        { say: 'A sign shows its medal and goals met.', ok: ['b'] },
        { say: 'A roped-off run opens later.', bad: ['c'] },
        { say: 'Tap a sign, then Go.', tap: [62, 36], ok: ['b'] },
      ] }) },
  ],
  fine: `Tap Courses for the trail map. 24 set courses climb the mountain in four runs (Green, Blue, Black, Double black), with the Open hill in the bowl at the top and in four runs (Green, Blue, Black, Double black), and one more that is new every day (easiest on Monday, hardest on Sunday). Once Blue is finished the Backcountry opens too, starting with delay gates (a gate far across the hill, so start the turn early) snow bridges (cross a creek on the narrow bridge on the line, or the wide soft one off to the side), off-camber turns (the slope tilts away and your skis slide out, so come in high) and the wall (a steep drop: you speed up fast and its gates sit far across, so start each turn early). Spring opens then too, starting with flats: a nearly level stretch that stops you, so skate across it by flicking your thumb a little one way, then the other, again and again. Then slush: heavy wet snow that grabs your skis if you yank your thumb, so steer smooth and round. Spring ends with meltwater ponds: finish your turn before the water, then hold your thumb still until you’re across. Turn on the water, or come in slow, and you sink and wade out. Each course has four goals: every gate, no falls, gold, and a challenge of its own. Each missed gate adds ${o.penalty || 3} seconds. Brushing a flag bends it aside, as on a real course, and costs a little speed, but the gate still counts. A fast time earns a bronze, silver or gold medal; matching the fastest line the game can find earns Diamond. Each sign on the map shows its medal, best time and goals met; List shows the same courses run by run, and Courses opens the one you used last.\nFrom the Blue run on: pass a single flag on the side its pennant points to. Deep snow slows you. Ice is fast, but you can hardly turn on it. A ramp carries you over a log.\nEvery course has its own idea, named before you start. Black and Double black are faster and narrower, with moguls, hairpins, forks, blind crests, banked turns, cornices, tree chutes, long jumps, ridges, and dusk and night. A blind crest is a rise you can’t see over until you’re on top; its yellow sign points to the side the next gate is on.\nOpen hill never ends, keeps getting faster, and brings in the new things as you go. You get ${o.chances || 3} chances: a missed gate or a fall uses one.\nHint draws the line a good run takes through the next gates, in beads that bunch up where it slows. Your best run shows as a soft blue light when it’s near you, and each gate shows how far ahead or behind it you are. You can turn it off in the menu.`,
});

// Three levels (Jack, 2026-12-09). No puzzles: this game is about timing and touch.
export const guide = {
  game: 'slalom',
  title: 'Skiing Slalom well',
  ...withPuzzles([
    { name: 'Beginner', tips: [
    { head: 'Look two gates ahead.', text: 'Where the next gate stands tells you which side of this one to take.' },
    { head: 'Slide your thumb gently.', text: 'A hard turn costs speed, and a smooth one hardly any.' },
    { head: 'Trees stand beside the line, never on it.', text: 'The straight path from one gate to the next is always clear.' },
    { head: 'Let the map pick your next goal.', text: 'A sign showing 3 of 4 has one goal left; tap it to see which.' },
    { head: 'On the open hill, settle for the middle.', text: 'There’s no clock there, so go through the middle of each gate.' },
    ] },
    { name: 'Intermediate', tips: [
    { head: 'Pass near the inside flag.', text: 'If the next gate is to the left, pass this one by its left flag.' },
    { head: 'Turn before the gate, not at it.', text: 'Start across the slope early, so you’re already heading for the next gate.' },
    { head: 'When two gates line up, go straight.', text: 'Straight down is the fastest the skier goes.' },
    { head: 'A single flag has a wrong side.', text: 'Its pennant points to the side you pass on, so go close around it.' },
    { head: 'Treat a tight pair as one gate.', text: 'Pick the line that goes through both, and be on it before the first.' },
    ] },
    { name: 'Advanced', tips: [
    { head: 'Take the miss, skip the tree.', text: 'A missed gate adds three seconds. A fall costs about as much and leaves you starting from a stop.' },
    { head: 'Go around deep snow, unless the way around is long.', text: 'It takes nearly half your speed while you’re in it. A small swerve early is cheaper than plowing through the middle.' },
    { head: 'Turn early on ice.', text: 'Ice is the fastest snow there is, and your skis slide on wide after every turn. Start each turn early and steer back against the slide.' },
    { head: 'Line up with the ramp early.', text: 'It lifts you over the log, and in the air you keep going the way you were heading. Miss the ramp and the log is right there.' },
    { head: 'Turn in the dips.', text: 'On moguls you can steer only between the bumps. Start each turn a bump early.' },
    { head: 'Ride the bank high.', text: 'Banked snow round a turn keeps all your speed. Cut inside it and you lose speed like any turn.' },
    { head: 'Drift before a crest.', text: 'The yellow sign’s arrow shows the side of the next gate. Be over there when you reach the top.' },
    { head: 'Straight at a long jump.', text: 'How far you fly depends on your speed at the ramp. Don’t turn just before it, and you land in the zone.' },
    { head: 'Point before the edge.', text: 'Off a cornice you fly wherever you cross it, and you can’t steer in the air. Aim at the next gate before you reach it.' },
    { head: 'On a ridge, steer gently.', text: 'Off the edge is a fall. Small moves keep you in the middle of the lane.' },
    { head: 'Race your ghost.', text: 'The blue light skis the next medal’s pace, then your best run once you have gold. A red number at a gate means it got there first: that stretch is where your time is.' },
    ] },
  ]),
  fine: 'Every set course is the same every time, so a best time is a fair measure. Medal times are set from a clean run along the line Hint draws: gold is within a second of it. Diamond is set by the fastest clean line the game can find, often a little quicker than Hint’s. Today’s course changes at midnight, and gets harder through the week, from Monday to Sunday. Hint draws the line a good run takes through the next four gates (the same line the medal times come from); its beads bunch up where it slows. It doesn’t steer, and a run with it counts the same as one without.',
};
