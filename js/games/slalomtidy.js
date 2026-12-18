// TIDY (Jack, 2026-12-17): "there's still too much stuff on both the start screen and the finish
// screen", Practice "kind of subtle and difficult to distinguish from other stuff", and telling
// buttons from words from marks "is a common problem throughout the app". Each piece of the start
// and finish cards, and each part of the look, is a dial here: TIDY_V1 is how it was, TIDY_READ is
// Claude's read. The options page turns them one at a time in the real game (setTidy).
//
// Start card
//   count    'keep' | 'cut'        "16 gates." ahead of the course's sentence (the top bar says it)
//   words    'keep' | 'auto' | 'cut'   the course's sentence; auto: only when the picture has no words of its own
//   goals    'four' | 'next' | 'none'  four goal chips and the challenge's sentence, or one line: your next goal
//   bar      'show' | 'hide'       the top bar (Gate 1 of 16, Time 0:00.0, For bronze) while the card is up
//   tools    'all' | 'courses'     the bottom buttons while the card is up (Retry and Hint do nothing there)
//   mapcard  'dialog' | 'start'    a course tapped in Courses: its own card (four chips, the challenge's
//                                  sentence, Best, Close and Go), or the very start card the slope shows
//   open     'full' | 'short'      the Open hill's card: a paragraph a mode tile and the three goals as a
//                                  checklist, or one short line a tile and only your next goal
//   daily    'full' | 'short'      Today's course: its date, run, gates and new things; or the run and things
// Finish card
//   title    'today' | 'honest'    today: "New best!" even on your first run; honest: a first run isn't a best
//   ladder   'full' | 'next'       every medal, or only your run and the next medal
//   marks    'all' | 'fresh'       the four goals as marks, or only a goal you won this run
//   practice 'line' | 'button'     a quiet grey line, or a real button (only after a miss or a fall)
//   tip      'keep' | 'cut'        the one-time Home Screen tip on the first finish in Safari
//   fin      'today' | 'short'     "New medal!" under a new medal and "Challenge done!" under its ticked
//                                  mark; or neither (they repeat what's there), and the title on one line
// The look (css/theme.css, html.td-<key>-<value>)
//   primary  'today' | 'red'       the main button: navy on cards, red only for GO; or red everywhere
//   second   'today' | 'raised'    other buttons: a faint grey outline, or white, a firm outline and a lift
//   info     'today' | 'flat'      things you can't tap: outlined pills and a dark "Your run" bar, or no outlines
//   toolbar  'today' | 'tabs'      the bottom buttons: outlined boxes like a card's, or a tab bar (icon over word)
//   seg      'fill' | 'knob'       the picked choice in a row of choices: red fill, or a white knob
//   sheet    'today' | 'solid'     the ••• menu lets the card behind show through; or a solid sheet
// Words
//   say      'today' | 'plain'     the words players read: today's, or plain, talking to you (WORDS)
export const TIDY_V1 = {
  count: 'keep', words: 'keep', goals: 'four', bar: 'show', tools: 'all', mapcard: 'dialog', open: 'full', daily: 'full', fin: 'today',
  title: 'today', ladder: 'full', marks: 'all', practice: 'line', tip: 'keep',
  primary: 'today', second: 'today', info: 'today', toolbar: 'today', seg: 'fill', sheet: 'today',
  say: 'today',
};
export const TIDY_READ = {
  count: 'cut', words: 'auto', goals: 'next', bar: 'hide', tools: 'courses', mapcard: 'start', open: 'short', daily: 'short', fin: 'short',
  title: 'honest', ladder: 'next', marks: 'fresh', practice: 'button', tip: 'cut',
  primary: 'red', second: 'raised', info: 'flat', toolbar: 'tabs', seg: 'knob', sheet: 'solid',
  say: 'plain',
};
// Jack's picks (options page, 2026-12-17 1:00 PM MT): every read, and plain words for every line.
// 2026-12-18 (Jack: "these start screens are too busy", then "1a 2b 3a"): the Courses card, the Open
// hill card, Today's course line and the finish card's repeats and Home Screen tip joined them.
export const TIDY = { ...TIDY_READ };

// The look's dials as classes on <html>, so css/theme.css can follow them.
export function tidyClasses() {
  if (typeof document === 'undefined') return;
  const h = document.documentElement;
  for (const c of [...h.classList]) if (c.startsWith('td-')) h.classList.remove(c);
  for (const [k, v] of Object.entries(TIDY)) h.classList.add(`td-${k}-${v}`);
}
export function setTidy(o = {}) {
  for (const k of Object.keys(o)) if (k in TIDY_V1) TIDY[k] = o[k];
  tidyClasses();
}

// WORDS: what players read, today's and plain (talking to you; warm for what you did well, never
// gushing). say(key, ...args) picks by TIDY.say.
export const WORDS = {
  paused: ['The skier is waiting.', 'Tap GO when you’re ready.'],
  practiceCard: ['Nothing counts here: no medal, no best time.', 'Practice run: your time won’t count, so try things.'],
  practiceSheet: ['Pick a part. You start just above it, already moving. No medal, nothing counts.', 'Pick a spot. You start just above it, already moving. Practice runs don’t count.'],
  practicePick: ['Pick a part. You start just above it, already moving. No medal, nothing counts.', 'Pick a part to try again. You start just above it, already moving. Practice runs don’t count.'],
  practiceDone: ['Practice done', 'Practice done'],
  practiceMade: [(m, of) => `${m} of ${of} gates made.`, (m, of) => (m === of ? `You made all ${of} gates!` : `You made ${m} of ${of} gates.`)],
  firstHere: ['Your first time here', 'Your first time down this course'],
  firstTitle: [null, 'First run done!'],
  away: [g => `${g} s faster`, g => `${g} s away`],
  fastEnough: ['Fast enough: now every gate', 'Fast enough! Now make every gate'],
  fastEnoughClean: ['Fast enough: now every gate, no falls', 'Fast enough! Now every gate, no falls'],
  fastEnoughSpeed: ['Fast enough: now at full game speed', 'Fast enough! Now at full game speed'],
  challengeNext: [c => `Challenge: ${c}.`, c => `Next: ${c}.`],
  bankCount: [(n, of) => `You rode ${n} of ${of}.`, (n, of) => (n ? `You rode ${n} of ${of}.` : `You rode none of the ${of}.`)],
  allDone: ['Everything here is done. Beat your best.', 'You’ve won everything here. Now beat your best.'],
  nextGates: [(n, s) => `Next: every gate. You missed ${n} (+${s} s).`, (n, s) => `Next: make every gate. You missed ${n} (+${s} s).`],
  nextNoFalls: ['Next: a run with no falls.', 'Next: a run with no falls.'],
  nextGoldClean: ['Next: gold. You were fast enough, so do it again with every gate.', 'You were fast enough for gold! Do it again with every gate to win it.'],
  nextClose: [(m, g) => `Next: ${m.toLowerCase()}, ${g} s faster.`, (m, g) => `So close: ${g} s from ${m === 'Diamond' ? m : m.toLowerCase()}.`],
  runOver: ['Run over', 'Run done'],
  openFirst: ['Your first run here', 'Your first run here'],
  chances: [n => `${n} chances: a missed gate or a fall uses one.`, n => `You get ${n} chances. Each missed gate or fall uses one.`],
  sank: ['Too slow, so you sank.', 'You sank: too slow onto the water.'],
  hintNote: ['The way through the next gates. Hint holds the run and tells you more.', 'Shows you the way through the next gates. Tap Hint to stop and read more.'],
  speedNote: ['Slower, from your next run. Diamond needs 100%.', 'Slow the game down, from your next run. Diamond needs 100%.'],
};
export function say(key, ...args) {
  const w = WORDS[key];
  if (!w) return '';
  const pick = TIDY.say === 'plain' && w[1] != null ? w[1] : w[0];
  return typeof pick === 'function' ? pick(...args) : pick;
}
