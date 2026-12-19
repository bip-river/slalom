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
//   details 'tap' | 'lean' | 'ladder' | 'cut'   the finish card's details (medal ladder, each part, best possible):
//                             a tap on the time (or Details) opens them, or not at all; lean: only
//                             what the slope doesn't show (no title news, time, Retry/Next/Practice);
//                             ladder: lean without each part's time
//   look    'hud' | 'race'    hud: the words float over the slope; race (Jack's 1, 2026-12-19: "race
//                             day ... but heads up for certain things, like teaching"): they're on
//                             the hill: the course's name on the start banner, your goal on a board
//                             by the start house, a scoreboard at the finish (RACE). Only teaching
//                             and the pills float.
//   teach   'off' | 'slow'    the first time you meet each kind of thing, the run slows while its
//                             cue is up, for as long as it takes to read (Jack's 3b)
//   slowTo  0.3               how fast the run goes then (a share of full speed; 0.1 since Jack,
//                             2026-12-19: "slow them down even more", with SLOW.hold more to read)
//   coach   true | false      the very first course, never skied: a thumb sliding side to side over
//                             the slope until the run starts (in place of any words)
//   lead    s                 how far ahead a cue looks, in seconds of skiing past the next gate's
//                             own look (0: only to the next gate, as through round 3; Jack,
//                             2026-12-19: "the slow motion teaching moments often start a little
//                             too late")
//   point   'none' | 'ring' | 'spot'   how a cue shows the thing it's about: a ring round it on the
//                             snow, or the ring with the rest of the slope dimmed while it's read
//   pin     'clock' | 'snow'  where words about one thing on the course go: under the clock, or on
//                             the snow beside that thing, riding up with it (a missed gate's +3 s)
//   ui      'glass' | 'bare'  how the words and buttons on the slope look: clear glass (a faint wash
//                             and a thin outline), or bare (Jack, 2026-12-19, showing Alto's
//                             Adventure: "how clean and seamless"): type on the snow, no boxes
//   title   'none' | 'snow'   the app's name, pressed into the snow below the start house as the
//                             app opens (Jack, 2026-12-19, 1a: "if we were to have a start screen"):
//                             no button, your first swipe skis you over it; only the first run
//   titleFont a TITLE_FONTS key (slalomtitle.js): 'playfair' (Playfair Display italic, my read: Jack, 2026-12-19, "a more
//                             beautiful (but still legible) font"; it leans like a turn), 'fraunces', 'gloock',
//                             'youngserif', 'caslon' (round 5's), 'jost'
//   titleLook 'carved' | 'ink' pressed into the snow, lit by the game's sun (walls, lip, crumbs,
//                             frost), or plain ink
//   medals  'on' | 'off'      words about medals while you ski: "Gold is out of reach", and the gap
//                             chip at a gate against a medal's pace (off: Jack, 2026-12-19, "get rid
//                             of the messaging about medals during play")
//   talk    'all' | 'special' which words show while you ski. special (Jack, 2026-12-19: "too many
//                             messages... only do messaging for more special things"): a trail sign
//                             only the first time ever you meet a kind of thing (with the slow
//                             motion), no words when a pond sinks you; a found quick line, a goal
//                             done, the hut and a bonus gate on the Open hill, and a missed gate's
//                             +3 s (a score change) still show
//   season  'off' | 'score' | 'play'   the season's points (your best points on every course, its
//                             remix and the Open hill, added up): on the score screen, and (play)
//                             small under the run's points while you ski (Jack, 2026-12-19: "should
//                             also have total points for the season showing on screen too")
//   house   'on' | 'off'      the start house over the ramp, its banner with the course's name and
//                             the board beside it with the next medal's time (off: Jack, 2026-12-19,
//                             "get rid of the start house and the sign about time for next medal")
//   board   'on' | 'off'      the timing board below the finish line (off: Jack, 2026-12-19, "get
//                             rid of the scoreboard and just show the score screen after finish")
//   details 'score' (Jack, 2026-12-19, 2b 3c: "instead of stats... just a simple score screen"):
//                             plain rows, what earned points, then the time and the points; the
//                             slope's pills stay on top of it. On a tap of the board, or with
//                             board 'off' on its own as the run ends (and it stays)
//   chrome  'bars' | 'full'   bars: the top bar, the line of numbers under it and the bottom
//                             toolbar; full (Jack, 2026-12-19): the whole screen is the slope, with
//                             a see-through pause button at the top right (the menu, in tiers) and a
//                             small see-through clock at the top left while you ski
// FLOW_V1 is the game through 0.36.0; FLOW_HUD the sketch for Jack to try.
import { el } from '../core/util.js';

export const FLOW_V1 = { start: 'card', finish: 'card', after: 'same', cue: 'off', cueRuns: 3, details: 'tap', look: 'hud', teach: 'off', slowTo: 0.3, coach: false, chrome: 'bars', lead: 0, point: 'none', pin: 'clock', ui: 'glass', title: 'none', titleFont: 'playfair', titleLook: 'carved', house: 'on', board: 'on', medals: 'on', talk: 'all', season: 'off' };
export const FLOW_HUD = { start: 'hud', finish: 'hud', after: 'none', cue: 'ahead', cueRuns: 3, details: 'score', look: 'race', teach: 'slow', slowTo: 0.1, coach: true, chrome: 'full', lead: 1.2, point: 'spot', pin: 'snow', ui: 'bare', title: 'snow', titleFont: 'caslon', titleLook: 'carved', house: 'off', board: 'off', medals: 'off', talk: 'special', season: 'play' };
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
  // (a sign shows once ever for each kind, so it says the rule, not this one's side: Jack,
  // 2026-12-19, "a single flag is not always passed on the right", nor a crest always left)
  [/^A squall/, () => 'Gust: the blowing snow pushes you, so aim into it'],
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
  [/crest/, () => 'Crest: drift the way its sign points before the top'],
  [/narrow lane/, () => 'Narrow lane: steer gently'],
  [/^Moguls/, () => 'Moguls: turn in the dips'],
  [/split by trees/, () => 'Split gate: the narrow side is quicker'],
  [/bank/, () => 'Bank: swing wide and ride it'],
  [/^Pass the next flag on its/, () => 'One flag: pass on the side its flag points to'],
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
  // pins (FLOW.pin 'snow'): words about one thing on the course, on the snow beside it, riding up
  // the screen with it until they fade (place() moves them each frame)
  const pinLayer = el('div', { class: 'sl-hud-pins' });
  root.append(cue, mid, pills, notes, pinLayer);
  let pinned = [];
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
      // (the finish is the board and its buttons: what was said on the way down goes)
      for (const n of notes.children) n.classList.add('out');
      for (const p of pinned) p.until = 0;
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
    // at: { x, y } on the hill; kind 'sign' is a cue's trail sign, else a note's tone
    pin(text, kind, at, secs = 2.4) {
      const n = el('div', { class: 'sl-pin ' + kind }, el('span', { text }));
      pinLayer.append(n);
      const p = { n, at, until: Date.now() + secs * 1000 };
      pinned.push(p);
      if (kind === 'sign') for (const q of pinned) if (q !== p && q.n.classList.contains('sign')) q.until = 0;
      return p;
    },
    // project(x, y): where a point on the hill is on the screen, in px from the hud's top left
    place(project) {
      const now = Date.now();
      pinned = pinned.filter(p => {
        const q = project(p.at.x, p.at.y);
        const gone = now > p.until || !q || q.y < -40;
        if (gone) { if (!p.out) { p.out = true; p.n.classList.add('out'); setTimeout(() => p.n.remove(), 400); } return false; }
        p.n.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`;
        // beside it on the right; where that runs off the screen, on its left; else just under it
        if (p.sw == null) p.sw = p.n.firstChild.offsetWidth || 160;
        const side = q.x + 40 + p.sw <= q.w - 8 ? '' : q.x - 40 - p.sw >= 8 ? 'left' : 'under';
        if (p.side !== side) { p.n.classList.remove('left', 'under'); if (side) p.n.classList.add(side); p.side = side; }
        return true;
      });
    },
    unpin() { for (const p of pinned) p.n.remove(); pinned = []; },
    get up() { return root.classList.contains('on'); },
  };
}

// FLOW.coach: a touch point gliding left and right along a faint arc: how to steer, without words.
// Moved by css (slalom.css .sl-coach). Shown once ever, before the very first run.
function coachThumb() {
  const d = el('div', { class: 'sl-coach', 'aria-label': 'Slide your thumb left and right to steer', role: 'img' });
  d.innerHTML = '<div class="slc-track"></div><i class="slc-chev l"></i><i class="slc-chev r"></i>'
    + '<div class="slc-x"><div class="slc-y"><div class="slc-dot"><span class="slc-ring"></span></div></div></div>';
  return d;
}
