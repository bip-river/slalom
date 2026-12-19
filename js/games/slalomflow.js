// FLOW (Jack, 2026-12-19): "I want to really strip down these screens or even eliminate them",
// start screens too: "I want the player to be able to just play right upon opening the app and
// for play to be fairly intuitive and where it isn't, it just tells you right on screen what to do
// and what's coming up." Thread "Let Slalom players play right away".
//
// Heads-up: no start card and no finish card. Words sit over the slope and never take a touch:
//   start   'card' | 'hud'    before a run: the start card, or the course's name, your goal and
//                             "Touch the snow to ski" over the slope (a touch anywhere starts it)
//   finish  'card' | 'hud'    after a run: the finish card, or the time, one line of news, what's
//                             next, and a row of pills (Again, Next...) over the slope
//   after   'none' | 'same' | 'next' | 'smart'   what a touch on the snow does after the finish: nothing
//                             (Jack, 2026-12-18: only the pills and the scoreboard take a tap), the same
//                             course again, the next course, or the next once you've won something
//                             new there (a medal, a first finish, the fastest line), else again
//   cue     'off' | 'ahead'   while you ski: a short line under the top bar just before something
//                             that needs knowing (ice, a pond, a sideways gate...), once a run
//   cueRuns  n                cues show on a course until you've finished it this many times
//   details 'tap' | 'cut'     the finish card's details (medal ladder, each part, best possible):
//                             a tap on the time (or Details) opens them, or not at all
//   look    'hud' | 'race'    hud: the words float over the slope; race (Jack's 1, 2026-12-19: "race
//                             day ... but heads up for certain things, like teaching"): they're on
//                             the hill: the course's name on the start banner, your goal on a board
//                             by the start house, a scoreboard at the finish (RACE). Only teaching
//                             and the pills float.
//   teach   'off' | 'slow'    the first time you meet each kind of thing, the run slows while its
//                             cue is up, for as long as it takes to read (Jack's 3b)
//   slowTo  0.3               how fast the run goes then (a share of full speed)
//   coach   true | false      the very first course, never skied: a thumb sliding side to side over
//                             the slope until the run starts (in place of any words)
//   chrome  'bars' | 'full'   bars: the top bar, the line of numbers under it and the bottom
//                             toolbar; full (Jack, 2026-12-19): the whole screen is the slope, with
//                             a see-through pause button at the top right (the menu, in tiers) and a
//                             small see-through clock at the top left while you ski
// FLOW_V1 is the game through 0.36.0; FLOW_HUD the sketch for Jack to try.
import { el } from '../core/util.js';

export const FLOW_V1 = { start: 'card', finish: 'card', after: 'same', cue: 'off', cueRuns: 3, details: 'tap', look: 'hud', teach: 'off', slowTo: 0.3, coach: false, chrome: 'bars' };
export const FLOW_HUD = { start: 'hud', finish: 'hud', after: 'none', cue: 'ahead', cueRuns: 3, details: 'tap', look: 'race', teach: 'slow', slowTo: 0.15, coach: true, chrome: 'full' };
// RACE: the words the hill itself shows (FLOW.look 'race'), read by slalomrealart.js as it draws:
//   start { name, lines }  the start banner's words and the board by the start house
//   open  { lines }        the Open hill's trailhead sign (it has no start house)
//   fin   { lines, medal, at, before }  the finish scoreboard: before the finish, the course and your
//         best; after, your time, how it stands, the medal (popping in from `at`, ms)
export const RACE = { start: null, fin: null, open: null };
// how long a cue takes to read, in seconds (FLOW.teach)
export const readSecs = text => 1.4 + 0.3 * String(text).split(/\s+/).length;
// Jack's picks (options page, 2026-12-18 8:47 PM MT): race day, next if you won something new, sign
// and slow motion at 15%, the scoreboard and start board as built, tap the scoreboard for details,
// a trailhead sign on the Open hill.
export const FLOW = { ...FLOW_HUD };
export function setFlow(o = {}) { for (const k of Object.keys(o)) if (k in FLOW_V1) FLOW[k] = o[k]; }

// Hint's words for what's ahead (aheadWords in slalom.js) cut to a cue a skier can read at speed.
// Plain gates (two in line, close together, which flag to pass near) get none: that's skiing.
const CUES = [
  [/^A sideways gate/, () => 'Sideways gate: cross between the flags'],
  [/^A squall/, s => `Gust ahead: aim ${/pushes you right/.test(s) ? 'left' : 'right'} into it`],
  [/far across the hill/, () => 'Far gate: start turning early'],
  [/^A pond/, s => (/be on your line/.test(s) ? 'Pond: be on your line before the water' : 'Pond: finish turning before the water')],
  [/^Slush/, () => 'Slush: steer smooth and round'],
  [/^A flat/, () => 'Flat: flick left, right, left to skate'],
  [/^The wall/, () => 'Steep wall: turn early'],
  [/off-camber/, () => 'Sidehill: come in high, turn early'],
  [/^A creek/, () => 'Creek: cross on the narrow bridge'],
  [/^Line up with the ramp/, () => 'Ramp: line up before it'],
  [/^A cornice/, () => 'Cornice: point at the next gate'],
  [/^A ridge/, () => 'Ridge: stay in the middle'],
  [/three-way fork/, () => 'Fork: the middle way is quickest'],
  [/lift tower/, () => 'Lift tower: swing wide'],
  [/^On the ice/, () => 'Ice: start each turn early'],
  [/deep snow/, () => 'Deep snow: go around it'],
  [/ramp is angled/, () => 'Angled ramp: come in the way it points'],
  [/straight at the ramp/, () => 'Ramp: go straight at it'],
  [/crest/, s => `Crest: drift ${/on the left/.test(s) ? 'left' : 'right'} before the top`],
  [/narrow lane/, () => 'Narrow lane: steer gently'],
  [/^Moguls/, () => 'Moguls: turn in the dips'],
  [/split by trees/, () => 'Split gate: the narrow side is quicker'],
  [/bank/, () => 'Bank: swing wide and ride it'],
  [/^Pass the next flag on its/, s => `One flag: pass on its ${/on its left/.test(s) ? 'left' : 'right'}`],
];
export function cueOf(words) {
  if (!words) return null;
  for (const [re, f] of CUES) if (re.test(words)) return f(words);
  return null;
}

// The heads-up layer over the slope. It never takes a touch, except its pills.
export function makeHud(parent) {
  const root = el('div', { class: 'sl-hud', 'aria-live': 'polite' });
  const cue = el('div', { class: 'sl-hud-cue' });
  const mid = el('div', { class: 'sl-hud-mid' });
  const pills = el('div', { class: 'sl-hud-pills' });
  // notes: small see-through lines under the clock while you ski (FLOW.chrome 'full'), two at most
  const notes = el('div', { class: 'sl-hud-notes' });
  root.append(cue, mid, pills, notes);
  parent.append(root);
  let cueT = 0, cueUntil = 0;
  const pill = (p, i) => {
    const b = el('button', { type: 'button', class: 'sl-hud-pill' + (p.primary ? ' primary' : '') + (p.quiet ? ' quiet' : '') }, p.label);
    // (the pill keeps its touch: the snow around it does what `after` says)
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'touchstart']) b.addEventListener(t, e => e.stopPropagation(), { passive: true });
    b.addEventListener('click', () => p.onTap());
    b.style.setProperty('--i', i);
    return b;
  };
  return {
    root,
    // before a run: name big, your goal, what to do
    start({ name, goal, note, how, race, coach }) {
      root.className = 'sl-hud on start' + (race ? ' race' : '');
      const bits = name ? [el('div', { class: 'sl-hud-name', text: name })] : [];
      if (goal) bits.push(el('div', { class: 'sl-hud-goal', text: goal }));
      if (note) bits.push(el('div', { class: 'sl-hud-note', text: note }));
      if (how) bits.push(el('div', { class: 'sl-hud-how', text: how }));
      if (coach) bits.push(coachThumb());
      mid.replaceChildren(...bits);
      pills.replaceChildren();
    },
    // after a run: the time, how it stands, the news, what's next, the pills
    finish({ time, vs, vsCls, medal, head, next, how, list, onTime, race }) {
      root.className = 'sl-hud on finish' + (race ? ' race' : '');
      if (race) { mid.replaceChildren(...(how ? [el('div', { class: 'sl-hud-how', text: how })] : [])); pills.replaceChildren(...list.map(pill)); return; }
      const t = el(onTime ? 'button' : 'div', { class: 'sl-hud-time', text: time });
      if (onTime) {
        t.type = 'button';
        t.setAttribute('aria-label', `${time}. Details`);
        for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart']) t.addEventListener(ev, e => e.stopPropagation(), { passive: true });
        t.addEventListener('click', onTime);
      }
      const bits = [];
      if (medal) bits.push(el('div', { class: 'sl-hud-medal' }, el('span', { class: 'sl-ldisc m' + medal })));
      if (head) bits.push(el('div', { class: 'sl-hud-head', text: head }));
      bits.push(t);
      if (vs) bits.push(el('div', { class: 'sl-hud-vs ' + (vsCls || ''), text: vs }));
      if (next) bits.push(el('div', { class: 'sl-hud-next', text: next }));
      if (how) bits.push(el('div', { class: 'sl-hud-how', text: how }));
      mid.replaceChildren(...bits);
      pills.replaceChildren(...list.map(pill));
    },
    cue(text, secs = 2.8, slow = false) {
      clearTimeout(cueT);
      // (a sign and a note share the top of the screen: the sign comes first, notes step aside)
      for (const n of notes.children) n.classList.add('out');
      cueUntil = Date.now() + secs * 1000;
      cue.textContent = text;
      cue.classList.toggle('slow', slow);
      cue.classList.remove('on'); void cue.offsetWidth; cue.classList.add('on');
      cueT = setTimeout(() => cue.classList.remove('on'), secs * 1000);
    },
    clear(keepCue = false) {
      root.className = 'sl-hud';
      mid.replaceChildren();
      pills.replaceChildren();
      if (!keepCue) { clearTimeout(cueT); cue.classList.remove('on'); cueUntil = 0; }
    },
    note(text, tone = 'good', secs = 2.6) {
      const wait = cueUntil - Date.now();
      if (wait > 0) { setTimeout(() => this.note(text, tone, secs), wait + 150); return; }
      const n = el('div', { class: 'sl-ping ' + tone, text });
      notes.append(n);
      while (notes.children.length > 2) notes.firstElementChild.remove();
      setTimeout(() => { n.classList.add('out'); setTimeout(() => n.remove(), 400); }, secs * 1000);
    },
    get up() { return root.classList.contains('on'); },
  };
}

// FLOW.coach: a thumb on the snow, sliding left and right along a soft arc, with a trail of the
// line it draws: how to steer, without words. Drawn in SVG, moved by css (slalom.css .sl-coach).
function coachThumb() {
  const d = el('div', { class: 'sl-coach', 'aria-label': 'Slide your thumb left and right to steer', role: 'img' });
  d.innerHTML = '<svg viewBox="0 0 200 120" aria-hidden="true">'
    + '<path class="slc-arc" d="M30 40 Q100 70 170 40" fill="none" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/>'
    + '<path class="slc-ar" d="M22 40 l12 -7 v14z"/><path class="slc-ar" d="M178 40 l-12 -7 v14z"/>'
    + '<g class="slc-thumb"><ellipse cx="100" cy="58" rx="15" ry="19" class="slc-pad"/><path d="M86 66 C84 90 92 112 100 118 L116 118 C116 100 118 84 114 66 Z" class="slc-hand"/><ellipse cx="100" cy="50" rx="9" ry="7" class="slc-nail"/></g>'
    + '</svg>';
  return d;
}
