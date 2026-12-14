// A tick under a thumb that is dragging (Slalom's steering), on an iPhone.
//
// A web page on an iPhone has one haptic: the tick of a switch (<input type="checkbox"
// switch>, iOS 18 and later). Since iOS 26.5 a tap made by script no longer plays it
// (core/haptics.js), but iOS also ticks when a finger sliding a switch's thumb carries it
// past the switch's middle, and that needs no click at all. (The technique is the one the
// MIT-licensed "vibration" library by Ilyasse describes, 2026; this is our own code.)
//
// So while the game area is in play, an invisible switch covers it and every touch starts on
// that switch. As the thumb moves, the switch is kept under it, very wide, with the thumb a
// quarter of the way in. When the game asks for a tick, the switch is moved so the thumb sits
// three quarters of the way in: the next movement of the thumb crosses the middle, and iOS
// ticks. One tick per request, one strength. What cannot be helped:
//   - the tick plays on the thumb's next movement, so a request waits at most `wait` seconds
//     for one and is dropped after (a still thumb feels nothing, rather than a late tick);
//   - WebKit starts tracking a switch about 0.2 s after the touch begins, so nothing ticks in
//     the first quarter second of a touch;
//   - one touch at a time.
// Untested on a real iPhone when written (2026-12-13): a container cannot feel a tick.

const WIDE = 4000;                 // px: wider than any drag, so the thumb never reaches its ends
const SIDE = [WIDE / 4, WIDE * 3 / 4];
const HOLD = 250;                  // ms: WebKit tracks a switch only from about 200 ms in
const REST = 'appearance:none;-webkit-appearance:none;position:absolute;left:0;top:0;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0;pointer-events:auto';
const now = () => performance.now();

export function dragSurface(el, { wait = 0.15 } = {}) {
  const host = document.createElement('div');
  host.className = 'hx-drag';
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:absolute;inset:0;z-index:50;touch-action:none;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overflow:hidden';
  const sw = document.createElement('input');
  sw.type = 'checkbox';
  sw.setAttribute('switch', '');
  sw.tabIndex = -1;
  sw.style.cssText = REST;
  host.append(sw);
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.append(host);

  let drag = null, restore = 0, count = 0;
  const place = () => {
    const box = host.getBoundingClientRect();
    sw.style.cssText = `appearance:none;-webkit-appearance:none;position:absolute;top:0;left:${drag.x - box.left - SIDE[drag.side]}px;width:${WIDE}px;height:8px;margin:0;padding:0;border:0;opacity:0;pointer-events:none`;
    void sw.offsetWidth;           // the switch reads its layout as it handles the touch
  };
  const find = (list, id) => { for (const t of list) if (t.identifier === id) return t; return null; };
  const start = e => {
    if (drag || e.targetTouches.length !== 1) return;
    const t = e.changedTouches[0];
    drag = { id: t.identifier, x: t.clientX, at: now(), side: 0, owed: -1 };
    place();
  };
  const move = e => {
    const t = drag && find(e.changedTouches, drag.id);
    if (!t) return;
    drag.x = t.clientX;
    const late = drag.owed >= 0 && now() - drag.owed > wait * 1000;
    if (drag.owed >= 0 && !late && now() - drag.at >= HOLD) { drag.side = 1 - drag.side; count++; }
    if (drag.owed >= 0 && (late || now() - drag.at >= HOLD)) drag.owed = -1;
    place();
  };
  const end = e => {
    if (!drag || find(e.touches, drag.id)) return;
    const at = drag.at;
    drag = null;
    // Hidden before WebKit handles the lift, so the lift is never a click (no tick, no toggle),
    // and kept hidden until WebKit's own hold timer has passed, so a short tap starts nothing.
    sw.style.display = 'none';
    void sw.offsetWidth;
    clearTimeout(restore);
    restore = setTimeout(() => { sw.style.cssText = REST; }, Math.max(0, at + HOLD + 50 - now()));
  };
  const opt = { passive: true };
  host.addEventListener('touchstart', start, opt);
  host.addEventListener('touchmove', move, opt);
  host.addEventListener('touchend', end, opt);
  host.addEventListener('touchcancel', end, opt);
  sw.addEventListener('click', e => e.preventDefault());

  return {
    // A tick is wanted now: it plays on the thumb's next movement, if that comes soon enough.
    // false if no thumb is down (or it went down too recently to tick).
    tick() { if (!drag || now() - drag.at < HOLD - wait * 1000) return false; drag.owed = now(); return true; },
    // Covers the game area only while a run is going (the cards' buttons stay tappable).
    show(on) { host.style.display = on ? 'block' : 'none'; if (!on) drag = null; },
    set wait(s) { wait = s; },
    get count() { return count; },
    remove() { clearTimeout(restore); host.remove(); },
  };
}
