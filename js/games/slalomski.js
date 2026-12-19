// Slalom's skiing: how a run moves on, frame by frame (step), what the skier is on, falls, and
// the hint line a good skier takes (follow, line, skied). Rules only. (Split from slalom.js,
// 2026-12-15.)
import { clamp } from '../core/util.js';
import {
  AIR, BANK, BANKS, BANKS_MORE, BERM, BONUS, BRIDGE, CAMBER, CRESTS, EDGE, FALL, FLAG_HIT, FLATS,
  GRACE, ICE, ICE_AIM, driftOf, JUMPS, MOGULS, PENALTY, POND, POND_AIM, POND_REF, SETTER, SKIER,
  POND_CARRY, SKIM, SLIDE_DECEL, SLUSH, SLUSH_AIM, SLUSH_CALM, SLUSH_FLOW, STUMBLE_COST, TIGHT, TUNE, WALL, WIDE,
  addGate, bankAt, bendOf, bridgeAt, buildAt, bumpAt, chancesLeft, creekY, grade, gustAt, heightAt,
  WELLS, blobAt, blobReach, corniceY, ridgeTop, ridgeBot, wellOf, wellsOn, inPatch, inZoneAt, landHow, lightOf2, logHit, lookFeed, onFlat, onPond, onSlush, onWall, passed, polesAt, pondAt, r1,
  RISE_JUMP, rOf, ridgeAt, timed
} from './slalomhill.js';
import { count, tally } from './slalomscore.js';
import { wildStep } from './slalomwild.js';
import { foxClear, visitStep } from './slalomvisits.js';
import { heartStep } from './slalomheart.js';
import { pitchTop, scrubOf, skidStep } from './slalomreal.js';
import { quickIce, quickStep, quickTop } from './slalomquick.js';
import { IMPACT, fallFrom, hitAnimal, hitThing, meet, severity, STUFF, wobStep } from './slalomimpact.js';

// A course's time with its penalties, to a hundredth.
// A long jump landed in its zone takes BONUS off.
export const total = S => Math.round((S.time + S.missed * PENALTY - (S.bonus || 0)) * 100) / 100;

// Where the skier is heading: the thumb's place across the slope.
// Where across the slope, at the skier's distance down, the straight way from the last gate
// to the next one runs. Nothing is ever put on it, so it's where a fallen skier gets up.
export function clearX(S, y = S.y) {
  const b = S.gates[S.next];
  if (!b) return S.x;
  const a = S.next > 0 ? S.gates[S.next - 1] : { x: WIDE / 2, y: 0 };
  const u = clamp((y - a.y) / ((b.y - a.y) || 1), 0, 1);
  return clamp(a.x + (b.x - a.x) * u, EDGE, WIDE - EDGE);
}
// The safe way at distance y down: the middle of a ridge's lane if there is one there,
// otherwise the clear line between the gates.
export function laneX(S, y) {
  for (const r of S.ridges || []) if (y >= r.y0 && y <= r.y1) return ridgeAt(r, y).x;
  return clearX(S, y);
}
// The player steering (thumb, keys or Hint's autopilot) ends the moment's hold after getting up.
export function steer(S, tx) { S.hold = false; S.lead = 0; S.tx = clamp(tx, EDGE, WIDE - EDGE); }

// What the skier is on: 'deep', 'ice', 'moguls', 'berm' or null. A berm is only its outer half.
export function under(S) {
  if (S.air > 0) return null;
  for (const p of S.patches || []) {
    if (p.kind === 'zone' || Math.abs(p.y - S.y) > blobReach(p).y || !inPatch(p, S.x, S.y)) continue;
    // (its low inside is chopped-up snow, where those who skip the bank skid round: BANKS_MORE.chop)
    if (p.kind === 'berm' && (S.x - p.x) * p.side < -2) { if (BANKS_MORE.chop < 1) return 'chop'; continue; }
    return p.kind;
  }
  // a glazed seam: a hidden quick line drawn as ice skis as ice (QUICK, slalomquick.js)
  if (S.quick && quickIce(S)) return 'ice';
  // a tree well: the soft hollow round a fir's trunk, up top on the Open hill (WELLS)
  if (S.mode === 'open' && WELLS.on && wellsOn(S, (S.from || 0) + passed(S))) {
    for (const o of S.obs) if (wellOf(o) && Math.abs(o.y - S.y) < o.r + WELLS.ring && Math.hypot(o.x - S.x, (o.y - S.y) * 1.2) < o.r + WELLS.ring) return 'well';
  }
  return null;
}
// On moguls, how much of the way into a dip the skier is: 1 in a dip, 0 on top of a bump.
export const dip = S => 1 - heightAt(S, S.x, S.y);

// A fall: the skier goes down, sliding on as far as FALL.slide lets them, away from what they
// hit, but never as far as the next gate. S.fall keeps how, for the drawing.
// st (slalomimpact.js, IMPACT.on): the way down, worked out from the hit: { how, spin, slide, up,
// gear, dx, hit }. Without it, as through 0.18.0.
const OBSTACLE_KINDS = new Set(['tree', 'birch', 'rock', 'log', 'tower']);
function goDown(S, what, from, rise, st = null) {
  S.slip = 0;
  S.falls++; S.streak = 0; S.flow = 0; S.wob = null;
  // (knocked back, or sat down where she met it: set her down uphill of the thing she hit, not in it)
  if (st && (st.how === 'bounce' || st.how === 'sit') && from && from.y != null && from.y > S.y - 1 && OBSTACLE_KINDS.has(from.kind) && !from.tan) {
    S.y = Math.min(S.y, from.y - (from.kind === 'log' ? 1 : rOf(from)) - SKIER * (st.how === 'bounce' ? 1.1 : 0.55));
  }
  const v = S.speed;
  let dist = 0, dx = 0;
  if (FALL.slide > 0 && what !== 'ridge' && what !== 'creek' && what !== 'pond') {
    dist = (v * v) / (2 * SLIDE_DECEL) * FALL.slide * (st ? st.slide : 1);
    const g = S.gates[S.next];
    if (g) dist = Math.min(dist, g.y - 2.5 - S.y);
    if (S.finish != null) dist = Math.min(dist, S.finish - 1 - S.y);
    dist = Math.max(0, dist);
    dx = clamp(S.vx / (v || 1) * 0.6 + (st ? st.dx : from && from.x != null && what !== 'log' ? Math.sign(S.x - from.x) * 0.35 : 0), -0.8, 0.8);
  }
  const t = dist > 0 && v > 0 ? (2 * dist) / v : 0;
  S.fall = { at: S.time, x: S.x, y: S.y, v, vx: S.vx, what, dist, dx, t, hard: v > 26 };
  // (the way down, and how long getting up takes: f.up, in place of TUNE.down)
  if (st) Object.assign(S.fall, { how: st.how, spin: st.spin || 0, gear: st.gear || [], hit: st.hit || null, up: TUNE.down * (st.up || 1), animal: st.animal || null, o: from && OBSTACLE_KINDS.has(from.kind) ? from : null });
  if (dist > 0) (S.grooves = S.grooves || []).push({ x0: S.x, y0: S.y, x1: clamp(S.x + dx * dist, EDGE, WIDE - EDGE), y1: S.y + dist, how: st ? st.how : null });
  S.down = (S.fall.up || TUNE.down) + t; S.vx = 0; S.speed = 0;
  S.rise = rise;                     // null: worked out once the slide stops
}
// The way down for a fall that isn't a hit (a ridge's edge, a creek bed, slush, a gate's pole): its
// own kind, when IMPACT is on.
function wayDown(S, what) {
  if (!IMPACT.on) return null;
  const m = { v: Math.hypot(S.vx, S.speed), vn: S.speed, square: what === 'ridge' ? 0.2 : what === 'pole' ? 0.4 : 0.8, nx: 0, ny: -1, side: Math.sign(S.vx) || 1 };
  const f = fallFrom(S, m, 0.8, what, S.x, S.y, [], {});
  if (what === 'ridge') f.how = 'side';
  // (into a creek bed, or stopped dead in slush: over the front, sat down, or round onto her side)
  if (what === 'creek' || what === 'slush') { const k = ((Math.sin((S.seed || 1) * 12.9 + S.x * 7.1 + S.y * 0.37) * 43758.5) % 1 + 1) % 1; f.how = k < 0.5 ? 'face' : k < 0.78 ? 'sit' : 'side'; }
  if (what === 'pond') return null;
  f.hit.how = f.how;
  return f;
}
// a hit on a visitor (a moose, the groomer, a warming hut, a stash's tree) or the grizzly, with IMPACT
function struck(S, v, ev) {
  if (v.fall) return v.fall;
  if (v.kind === 'bear') {
    const B = v.knock;
    return hitAnimal(S, 'bear', { x: B.x, y: B.y }, ev, { vx: B.vx || 0, vy: B.vy || 0, lunge: 0.75 });
  }
  const o = { x: v.knock.x, y: v.knock.y, kind: v.kind === 'tree' ? 'stashtree' : v.kind };
  if (v.kind === 'snowcat' || v.kind === 'hut') {
    const m = meet(S, o.x, o.y), sev = severity(S, m, STUFF[v.kind].hard, o.x, o.y);
    if (sev >= IMPACT.fall) return fallFrom(S, m, sev, v.kind, o.x, o.y, ev);
  }
  return hitThing(S, o, ev);
}

// Moves the run on by dt seconds. Returns what happened:
// { gate, made }, { fall }, { jump }, { land }, { finish }, { out }.
export function step(S, dt) {
  const ev = stepOn(S, dt);
  if (S.mode === 'open') foxClear(S, dt);   // (the fox keeps clear of where she is now)
  else if (S.mode === 'course') heartStep(S, dt);   // (the one fox you come to know: slalomheart.js)
  return ev;
}
function stepOn(S, dt) {
  const ev = [];
  if (S.ended) return ev;
  S.started = true;
  S.time += dt;
  // the Open hill's wild things: a den on the line, a grizzly after you (never the setter's skier)
  if (S.mode === 'open' && !S.planner) {
    const w = wildStep(S, dt, ev, { step, follow, steer });
    if (w && w.knock) {
      const st = IMPACT.on ? struck(S, { kind: 'bear', knock: w.knock }, ev) : null;
      if (!st || st.fall) { goDown(S, 'bear', w.knock, null, st); ev.push({ fall: { kind: 'bear', x: w.knock.x, y: w.knock.y }, ...(st ? { hit: st.hit } : {}) }); return ev; }
    }
    // and its visitors: a moose, the groomer, a sluff, a warming hut, a powder stash... (slalomvisits.js)
    const v = visitStep(S, dt, ev, { step, follow, steer });
    if (v && v.knock) {
      const st = IMPACT.on ? struck(S, v, ev) : null;
      if (!st || st.fall) { goDown(S, v.kind, v.knock, null, st); ev.push({ fall: { kind: v.kind, x: v.knock.x, y: v.knock.y }, ...(st ? { hit: st.hit } : {}) }); return ev; }
    }
  } else if (S.lifeTop) S.lifeTop = 1;
  if (S.down > 0) {
    // Getting up after a fall: the skier picks themselves up and steps back onto the clear
    // line between the gates, then sets off straight down it (Jack, 2026-12-11: in the
    // narrows a skier got up among the trees and fell again in the same spot).
    S.down = Math.max(0, S.down - dt);
    const f = S.fall, e = f ? S.time - f.at : Infinity;
    if (f && e < f.t) {
      // still sliding, slowing evenly to a stop
      const k = e / f.t, p = k * (2 - k);
      S.y = f.y + f.dist * p;
      S.x = clamp(f.x + f.dx * f.dist * p, EDGE, WIDE - EDGE);
      return ev;
    }
    if (S.rise == null && f) S.rise = clearX(S);
    if (S.rise != null) {
      if (f) {
        // stays down a moment, then up, then steps across to the line
        const p = clamp((e - f.t) / (f.up || TUNE.down), 0, 1), q = clamp((p - 0.55) / 0.45, 0, 1);
        if (f.from == null) f.from = S.x;
        S.x = f.from + (S.rise - f.from) * q * q * (3 - 2 * q);
      } else S.x += (S.rise - S.x) * Math.min(1, dt * 6);
      if (f && f.climb != null) {
        // out of the creek bed and up the far bank (or wading out of a pond)
        const q = clamp((e - f.t) / (f.ct || f.up || TUNE.down), 0, 1);
        S.y = f.y + (f.climb - f.y) * q * q * (3 - 2 * q);
      }
      if (!S.down) { S.risen = true; S.x = S.rise; S.tx = S.x; S.vx = 0; S.rise = null; S.hold = S.time + GRACE; S.pwant = null; S.lat = 0; S.calm = S.time + GRACE + SLUSH_CALM; ev.push({ up: true }); }
    }
    return ev;
  }
  // (the gate you're on by its number: a run started deeper down goes at that pace from its start;
  // through 0.10.0 Start at only laid the gates out at that grade and skied at the easy start's speed)
  const g = grade(S, (S.from || 0) + passed(S));
  const flying = S.air > 0;
  const y0 = S.y;
  if (flying) {
    // In the air: no turning, no slowing, nothing to hit.
    S.tx = clamp(S.tx + S.vx * dt, EDGE, WIDE - EDGE);
    S.air = Math.max(0, S.air - dt);
    if (!S.air) {
      const z = S.flight && S.flight.zone;
      const inZone = !!z && inZoneAt(z, S.x, S.y + S.speed * dt);
      if (inZone) S.bonus = Math.round(((S.bonus || 0) + BONUS) * 100) / 100;
      let hard = 0;
      if (z && !inZone && JUMPS.knuckle) {
        // short of the zone is the flat before the landing slope: a hard landing; past it, less so
        hard = S.y < z.y ? JUMPS.knuckle : JUMPS.knuckle / 2;
        S.speed *= 1 - hard;
      }
      S.flight = null;
      S.landAt = S.time;
      if (z) {
        // where and how it came down, for the drawing (LANDED)
        z.got = inZone;
        (S.landings || (S.landings = [])).push({ x: r1(S.x), y: r1(S.y), at: S.time, how: landHow(z, S, inZone), z });
      }
      ev.push({ land: true, zone: inZone, hard, ...(z ? { how: landHow(z, S, inZone) } : {}) });
    }
  } else {
    // Just up after a fall: for a moment (GRACE), unless the player steers first, keep to the
    // clear way (along a ridge's lane, or toward the next gate). Only a moment, so not
    // steering never skis a course for you (Jack, 2026-12-11).
    if (S.hold && S.time < S.hold) S.tx = clamp(laneX(S, S.y + 3), EDGE, WIDE - EDGE);
    else S.hold = false;
    // a practice start: for its first moment she holds the hint line, until the thumb moves (PRACTICE_START)
    if (S.lead) { if (S.time < S.lead && !(S.down > 0)) S.tx = clamp(follow(S), EDGE, WIDE - EDGE); else S.lead = 0; }
    const on = under(S);
    const want = clamp((S.tx - S.x) * TUNE.follow, -TUNE.maxv, TUNE.maxv);
    const d = on === 'moguls' ? dip(S) : 1;
    S.bump = on === 'moguls' ? 1 - d : 0;
    // over a crest's top the skis go light: little grip, more the faster you go
    const onTop = CRESTS.light && (S.crests || []).find(c => S.y > c.y - 1.5 && S.y < c.y + 4);
    const light = onTop ? 1 - CRESTS.light * Math.min(1, S.speed / g.speed) : 1;
    // (a stagger takes some of her grip, and rocks her: IMPACT, slalomimpact.js)
    const held = S.wob ? wobStep(S, dt) : 1;
    const carve = held * light * TUNE.carve * (on === 'camber' ? CAMBER.grip : on === 'ice' ? TUNE.iceCarve * ICE.grip : on === 'deep' ? TUNE.deepCarve : on === 'moguls' ? MOGULS.turn + (1 - MOGULS.turn) * d : on === 'berm' ? 1.3 : on === 'chop' ? BANKS_MORE.chopGrip : on === 'well' ? WELLS.grip : 1) * dt;
    const vx0 = S.vx;
    // skimming: the skis hold the line you came onto the water on, turning only SKIM.grip as well
    // as on snow (1: as through 0.9.0; 0: not at all, as in the air)
    const glide = SKIM.grip < 1 && S.ponds && S.ponds.length && onPond(S);
    S.vx += clamp(want - S.vx, -carve * (glide ? SKIM.grip : 1), carve * (glide ? SKIM.grip : 1));
    // a turn asked harder than the skis can carve skids, and sheds speed (REAL.skid; not on ice,
    // which skids its own way, nor in deep snow or on water)
    if (on !== 'ice' && on !== 'deep' && on !== 'well' && !glide) skidStep(S, Math.abs(want - vx0), carve / dt, dt, ev);
    else if (S.pivot) S.pivot = 0;
    // (POND_CARRY: the thumb's aim drifts with the skis on the water, so a still thumb is no turn at the far bank)
    if (glide && POND_CARRY.on) { const m = S.vx * (1 - SKIM.grip) * dt; S.tx = clamp(S.tx + m, EDGE, WIDE - EDGE); S.carry = (S.carry || 0) + m; }
    // on ice the body keeps sliding the old way when the skis turn (ICE.drift)
    if (on === 'ice' && driftOf(S)) S.slip = (S.slip || 0) - (S.vx - vx0) * driftOf(S);
    // too sharp a turn on ice skids: the skis slide out wide and scrape off speed (ICE.skid)
    S.need = on === 'ice' ? Math.abs(want - S.vx) : 0;
    if (on === 'ice' && ICE.skid && S.need > ICE.skid && !(S.skidAt > S.time - 0.45) && Math.abs(S.vx) > 6) {
      S.skidAt = S.time;
      S.slip = (S.slip || 0) + Math.sign(S.vx) * ICE.slide;
      S.speed *= 1 - ICE.loss;
      S.stumble = { at: S.time, side: Math.sign(S.vx) || 1 };
      S.flow = 0;
      ev.push({ skid: true, wobble: true });
    }
    if (S.slip) {
      S.slip *= Math.exp(-dt / (on === 'ice' ? ICE.hold : 0.08));
      if (on === 'ice' && ICE.scrape) S.speed *= 1 - Math.min(0.5, Math.abs(S.slip) * ICE.scrape * dt);
      const sc = S.scrapes || (S.scrapes = []), lq = sc[sc.length - 1];
      if (Math.abs(S.slip) > 1.5 && on === 'ice' && !(lq && Math.hypot(lq.x - S.x, lq.y - S.y) < 0.8)) sc.push({ x: r1(S.x), y: r1(S.y), s: Math.sign(S.slip), k: Math.min(1, Math.abs(S.slip) / 12) });
      if (Math.abs(S.slip) < 0.05) S.slip = 0;
    }
    // how hard the skis are edging: how fast the sideways speed changes, smoothed (for ponds)
    S.edgeA = (S.edgeA || 0) + (Math.abs(S.vx - vx0) / dt - (S.edgeA || 0)) * Math.min(1, dt / 0.1);
    // (with SKIM.grip, only turns made on the water dig in, not the end of the turn onto it)
    S.edgeW = glide ? (S.edgeW || 0) + (Math.abs(S.vx - vx0) / dt - (S.edgeW || 0)) * Math.min(1, dt / 0.1) : 0;
    // how hard the thumb is yanking: how fast the sideways speed it asks for changes (per tenth
    // of a second), smoothed over a tenth of a second. A steady traverse asks the same all along.
    const jerk = S.pwant == null ? 0 : Math.abs(want - S.pwant) / dt * 0.1;   // how much the ask changed, per tenth of a second
    S.pwant = want;
    S.lat = (S.lat || 0) + (jerk - (S.lat || 0)) * Math.min(1, dt / 0.1);
    // (not while getting going again after a fall: Jack, 2026-12-13, fell again at once, over and over)
    if (onSlush(S) && S.lat > SLUSH.grab && !(S.grabAt > S.time - 0.35) && !(S.calm > S.time)) {
      // a yank the slush won't take: it grabs the skis
      const again = S.grabAt > S.time - SLUSH.again;   // grabbed twice running throws you down
      S.grabAt = S.time;
      if (S.lat > SLUSH.grab * SLUSH.fall || again) { const st = wayDown(S, 'slush'); goDown(S, 'slush', null, S.x, st); ev.push({ fall: true, slush: true, ...(st ? { hit: st.hit } : {}) }); return ev; }
      S.speed *= 1 - SLUSH.loss;
      S.stumble = { at: S.time, side: Math.sign(S.vx) || 1 };
      S.flow = 0;
      ev.push({ grab: true, wobble: true });
    }
    // smooth in slush: after a second of turning without yanking, the tracks glow and a chime
    // says so (the same glow as flowing through moguls); a grab ends it
    const inSl = onSlush(S);
    if (inSl) {
      S.smooth = S.lat < SLUSH.grab * 0.5 && !(S.grabAt > S.time - 0.35) ? (S.smooth || 0) + dt : 0;
      if (S.smooth >= SLUSH_FLOW && (S.flow || 0) < 5) { S.flow = 5; ev.push({ flow: true }); }
      else if (!S.smooth) S.flow = 0;
    } else if (S.inSl) { S.flow = 0; S.smooth = 0; }
    S.inSl = inSl;
    if (on === 'moguls' && (MOGULS.push || MOGULS.jolt || MOGULS.wobble)) {
      // the mound's own slope: its side pushes you off sideways, its face slows you
      const e = 0.3, b = buildAt(S, S.x, S.y);
      const hx = b * (bumpAt(S.x + e, S.y) - bumpAt(S.x - e, S.y)) / (2 * e), hy = b * (bumpAt(S.x, S.y + e) - bumpAt(S.x, S.y - e)) / (2 * e);
      S.vx -= MOGULS.push * hx * Math.min(1.5, S.speed / 50) * dt;
      if (hy > 0) S.speed -= MOGULS.jolt * hy * S.speed * dt;
      // square into a steep face at full speed: a wobble (it can't come again for a moment)
      const steep = 0.55 * Math.PI / (2 * 0.62 * MOGULS.size);
      if (MOGULS.wobble && hy > steep && Math.abs(hx) < 0.6 * hy && S.speed > 0.85 * g.speed && !(S.wobbleAt > S.time - 0.8)) {
        S.wobbleAt = S.time;
        S.speed *= 1 - MOGULS.wobble;
        S.stumble = { at: S.time, side: Math.sign(S.vx) || 1 };
        S.flow = 0;
        ev.push({ wobble: true, mogul: true, vx: S.vx });   // (vx: how straight down she was: MOGUL_HIT)
      }
    }
    let banked = 0;
    if (on === 'berm' && (BERM.bank || BERM.sling)) {
      // up the wall: it turns you back toward the inside, and keeps (or adds) your speed
      const p = S.patches.find(q => q.kind === 'berm' && inPatch(q, S.x, S.y));
      if (p) banked = bankAt(p, S.x, S.y);
      // over the lip (BANKS.lip): too high, the skis run off the top of the wall
      if (p && BANKS.lip && banked >= BANKS.lip && !(S.lipAt > S.time - 0.8) && S.vx * p.side > 0) {
        S.lipAt = S.time; S.speed *= 0.7; S.sling = 0; S.vx *= 0.3;
        S.stumble = { at: S.time, side: p.side }; S.flow = 0;
        ev.push({ lip: true, wobble: true });
      }
      // below the band (BANKS.band) the wall does nothing for you
      if (banked < BANKS.band) banked = 0;
      if (p) S.vx -= p.side * BERM.bank * banked * dt;
    }
    // the speed a bank's wall gave you carries on out of the turn, fading over about a second
    if (BERM.sling) S.sling = Math.max(banked * BERM.sling, (S.sling || 0) * Math.exp(-dt / BANKS_MORE.carry));
    // ...and once it's too little to feel, it's gone (BANKS_MORE.fade), so it never reaches a kicker two gates on
    if (S.sling && S.sling < (BANKS_MORE.fade || 0)) S.sling = 0;
    if (on === 'moguls' && MOGULS.flow) {
      // a row passed: clean if the skier stayed off the mounds' tops (lower 60%) all through it
      const B = MOGULS.size, row = Math.floor((S.y - B / 2) / B);
      S.mpeak = Math.max(S.mpeak || 0, 1 - d);
      if (S.mrow != null && row !== S.mrow) {
        if (S.mpeak < 0.6) { S.flow = (S.flow || 0) + 1; if (S.flow === 5) ev.push({ flow: true }); }
        else S.flow = 0;
        S.mpeak = 0;
      }
      S.mrow = row;
    } else if (S.mrow != null) { S.mrow = null; S.flow = 0; }
    const flow = on === 'moguls' && MOGULS.flow ? 1 + MOGULS.flow * Math.min(1, (S.flow || 0) / 5) : 1;
    // on a wall: faster, and a sideways skid sheds more speed
    const steep = onWall(S) ? WALL.steep : 1, scrub = steep > 1 ? WALL.scrub : scrubOf(S, TUNE.scrub);
    const top = (onSlush(S) ? SLUSH.drag : 1) * steep * g.speed * (on === 'ice' ? TUNE.iceFast : on === 'berm' && !(BANKS.band && !banked) ? TUNE.bermFast : 1 - scrub * Math.abs(S.vx) / TUNE.maxv) * (on === 'deep' ? TUNE.deep : on === 'moguls' ? 0.92 * flow : on === 'chop' ? BANKS_MORE.chop : on === 'well' ? WELLS.slow : 1) * (1 + (S.sling || 0)) * (S.lifeTop || 1) * (S.quick ? quickTop(S) : 1) * (steep > 1 ? 1 : pitchTop(S, g.t, onSlush(S)));   // (REAL.pitch: the hill's own steeps and rollovers)
    if (onFlat(S)) {
      // skating: a quick flick of the thumb, the other way from the last one, pushes you on
      const K = S.sk || (S.sk = { x: S.tx, t: S.time, px: S.tx, dir: 0, last: -9 });
      const mv = S.tx - K.px; K.px = S.tx;
      if (Math.abs(mv) < 1e-6 || (mv > 0) !== (S.tx > K.x) || S.time - K.t > 0.22) { K.x = S.tx - mv; K.t = S.time - dt; }
      const d = S.tx - K.x, dir = Math.sign(d);
      if (Math.abs(d) >= FLATS.flick && dir !== K.dir && S.time - K.last >= 0.3) {
        K.dir = dir; K.last = S.time; K.x = S.tx; K.t = S.time;
        if (S.speed < FLATS.cap * g.speed) { S.speed = Math.min(FLATS.cap * g.speed, S.speed + FLATS.kick); ev.push({ skate: dir }); }
        (S.skates || (S.skates = [])).push({ x: r1(S.x), y: r1(S.y), dir, t: S.time });   // the track the pushing ski leaves
      }
    } else if (S.sk) S.sk = null;
    if (onFlat(S)) {
      // on a flat: you keep less speed, turning costs more, and it bleeds away slowly
      const ftop = FLATS.slow * g.speed * (1 - FLATS.scrub * Math.abs(S.vx) / TUNE.maxv) * (on === 'deep' ? TUNE.deep : 1);
      // friction (bleed, steady) and the air (drag, more the faster), more again turning
      if (S.speed > ftop) S.speed = Math.max(ftop, S.speed - (FLATS.bleed + (FLATS.drag || 0) * S.speed) * (1 + 2 * Math.abs(S.vx) / TUNE.maxv) * dt);
      else S.speed = Math.min(ftop, S.speed + TUNE.push * 0.3 * dt);
    } else if (onPond(S)) {
      // skimming: nothing pushes you on, the water drags, and turning digs the skis in
      // (drag and sink are set for a hill speed of POND_REF, and scale with the hill's: the same
      // pond is as hard on a slower course or early on the Open hill)
      const k = g.speed / POND_REF;
      S.speed -= (POND.drag * k + POND.edge * (glide ? (S.edgeW || 0) : S.edgeA)) * dt;
    } else S.speed += clamp(top - S.speed, -TUNE.brake * dt, TUNE.push * steep * (onSlush(S) ? SLUSH.push : 1) * dt);
  }
  if (!flying && S.down === 0 && S.ponds && S.ponds.length) {
    const w = pondAt(S);
    if (w && !S.inPond) { S.inPond = w; ev.push({ skim: w, speed: S.speed }); }
    if (!w && S.inPond) { if (!S.inPond.sunk) { ev.push({ skimmed: S.inPond }); if (S.pondHelp) S.pondHelp--; } S.inPond = null; }
    if (w) S.sinkAt = POND.sink * g.speed / POND_REF;     // (for the drawing: how near sinking)
    if (w && S.speed < S.sinkAt) {
      // too slow to stay up: in you go, and wade out to the far bank
      w.sunk = true; S.inPond = null;
      goDown(S, 'pond', null, null);
      S.fall.climb = w.y1 + 1.5; S.fall.ct = TUNE.down + POND.wade; S.down = S.fall.ct;
      ev.push({ fall: w, sink: true, first: !S.sunk });
      S.sunk = (S.sunk || 0) + 1;
      if (POND.help) S.pondHelp = POND.help;
      return ev;
    }
  }
  if (!flying && S.patches) {
    // on an off-camber tilt the skis slide out, down the tilt, the faster the more
    const p = S.patches.find(q => q.kind === 'camber' && inPatch(q, S.x, S.y));
    if (p) S.x += p.side * CAMBER.slip * Math.min(1.2, S.speed / g.speed) * dt;
  }
  // in a squall the wind pushes you sideways, in the air too
  S.wind = S.down > 0 ? 0 : gustAt(S);
  if (S.wind) S.x += S.wind * dt;
  S.x += (S.vx + (S.slip || 0)) * dt;
  if (S.x < EDGE || S.x > WIDE - EDGE) { S.x = clamp(S.x, EDGE, WIDE - EDGE); S.vx = 0; S.slip = 0; }
  S.y += S.speed * dt;

  // a closed gate: which side of its flags the skier is on as they reach the top flag
  const cg = S.gates[S.next];
  if (cg && cg.kind === 'closed' && cg.top == null && S.y >= cg.y - cg.h / 2) { cg.top = Math.sign(S.x - cg.x) || 1; cg.topNear = !flying && Math.abs(S.x - cg.x) < TUNE.pole; }
  while (S.next < S.gates.length && (S.gates[S.next].kind === 'closed' ? S.gates[S.next].y + S.gates[S.next].h / 2 : S.gates[S.next].y) <= S.y) {
    const gate = S.gates[S.next++];
    const made = gate.kind === 'closed' ? gate.top != null && (Math.sign(S.x - gate.x) || 1) !== gate.top
      : gate.kind === 'single' ? (S.x - gate.pole) * gate.pass >= 1
      : Math.abs(S.x - gate.x) <= gate.w / 2 || (!!gate.alt && Math.abs(S.x - gate.alt.x) <= gate.alt.w / 2) || (!!gate.alt2 && Math.abs(S.x - gate.alt2.x) <= gate.alt2.w / 2);
    gate.state = made ? 1 : 2;
    gate.at = S.time;
    if (made) { S.made++; S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak); } else { S.missed++; S.streak = 0; S.flow = 0; }
    ev.push({ gate, made, streak: S.streak, last: timed(S) && gate.n === S.gates.length });
    const mode = S.flagHit || FLAG_HIT.mode, hit = mode === 'none' || flying ? null : polesAt(gate, S.x)[0] || (gate.topNear ? { x: gate.x, i: 0 } : null);
    if (hit) {
      S.touched = (S.touched || 0) + 1;
      // A real gate pole is hinged at the snow on a spring. The skier's push knocks it the
      // way the skier is going (mostly down the hill), harder the faster and the more square
      // the hit; then it springs back. A square hit takes the most speed; a glancing one
      // takes less and nudges the skier away from the pole.
      const v = Math.hypot(S.vx, S.speed) || 1, k = clamp(1 - Math.abs(S.x - hit.x) / TUNE.pole, 0, 1);
      gate.hit = { i: hit.i, x: hit.x, at: S.time, ux: S.vx / v, uy: S.speed / v, a: clamp((0.45 + 0.9 * k) * Math.min(1, v / 24), 0.3, 1.35), dir: Math.sign(S.vx) || 1, mode };
      if (mode === 'fall') { const st = wayDown(S, 'pole'); goDown(S, 'pole', hit, S.x, st); ev.push({ fall: gate, pole: true, ...(st ? { hit: st.hit } : {}) }); }
      else {
        const most = S.hitCost != null ? S.hitCost : mode === 'flex' ? TUNE.hitCost : FLAG_HIT.cost[mode];
        S.speed *= 1 - most * (0.3 + 0.7 * k);
        S.vx += Math.sign(S.x - hit.x || 1) * (1 - k) * TUNE.nudge * v;
        ev.push({ pole: gate, mode, square: k });
      }
    } else if (!flying) {
      // under the cloth: which way each flag's cloth hangs, from its pole into the gate
      const near = polesAt(gate, S.x, TUNE.flap).find(p => (S.x - p.x) * (gate.kind === 'single' ? gate.pass : p.i % 2 ? -1 : 1) > 0);
      if (near) gate.flap = { i: near.i, at: S.time };
    }
  }
  if (!flying && CRESTS.hop && S.crests) {
    // off the top at speed: a short flight
    for (const c of S.crests) {
      if (c.hopped || c.y <= y0 || c.y > S.y) continue;
      c.hopped = true;
      const from = CRESTS.from, k = (S.speed / g.speed - from) / (1 - from);
      if (k <= 0) continue;
      S.air = CRESTS.hop * Math.min(1.3, k);
      S.flight = { air: S.air, zone: null };
      ev.push({ jump: c, crest: true });
    }
  }
  if (!flying && S.cornices) {
    for (const c of S.cornices) {
      const cy = corniceY(c, S.x);   // (NATURE: its edge wanders)
      if (c.used || cy <= y0 || cy > S.y) continue;
      c.used = true;
      S.air = c.air * clamp(S.speed / g.speed, 0.4, 1.3);
      S.flight = { air: S.air, zone: null };
      S.jumps = (S.jumps || 0) + 1;
      ev.push({ jump: c, cornice: true });
    }
  }
  // just up from a fall and not yet back to the hill's pace: a ramp throws her as if she were
  // (RISE_JUMP; Jack, 2026-12-15 9:52 PM MT: up from a fall just above a ramp, she came at it from
  // a standstill, landed short of its zone or on what it clears, "a little unfair")
  if (S.risen && S.speed >= RISE_JUMP.back * g.speed) S.risen = false;
  if (!flying && S.ramps) {
    for (const r of S.ramps) {
      if (r.used || r.y <= y0 || r.y > S.y || Math.abs(S.x - r.x) > r.half) continue;
      r.used = true;
      if (S.risen && RISE_JUMP.on) { S.speed = Math.max(S.speed, g.speed); S.risen = false; }
      S.air = (r.air || AIR) * clamp(S.speed / g.speed, 0.4, 1.3);
      S.flight = { air: S.air, zone: r.zone || null };
      S.jumps = (S.jumps || 0) + 1;
      ev.push({ jump: r });
    }
  }
  if (!(S.air > 0) && S.ridges && S.down === 0) {
    // off a ridge's lane is a fall; the skier is set back on it
    for (const r of S.ridges) {
      if (S.y < ridgeTop(r, S.x) + 2 || S.y > ridgeBot(r, S.x) - 2) continue;
      const { x: cx, left, right } = ridgeAt(r, S.y), half = S.x < cx ? left : right;
      if (r.edge && Math.abs(S.x - cx) > half - r.edge && Math.abs(S.x - cx) <= half) {
        // the crumbling edge: it drags at your skis, a warning before the drop
        S.speed *= 1 - 0.35 * dt;
        if (!(S.edgeAt > S.time - 0.5)) ev.push({ edge: r, side: Math.sign(S.x - cx) || 1 });
        S.edgeAt = S.time;
      }
      if (Math.abs(S.x - cx) > half) {
        S.x = clamp(S.x, cx - left - 1.5, cx + right + 1.5);
        const st = wayDown(S, 'ridge');
        goDown(S, 'ridge', null, cx, st);   // climbs back up onto the middle of the lane
        ev.push({ fall: r, ridge: true, ...(st ? { hit: st.hit } : {}) });
      }
      break;
    }
  }
  if (S.creeks && S.down === 0) {
    // crossing a creek: on a bridge, or down into the creek bed (or through the water)
    for (const c of S.creeks) {
      if (c.used) continue;
      const cy = creekY(c, S.x);
      if (!(y0 < cy && S.y >= cy)) continue;
      c.used = true;
      if (S.air > 0) break;                        // flown over it
      const b = bridgeAt(c, S.x);
      if (b) { if (!b.line) S.speed *= 1 - BRIDGE.soft; ev.push({ bridge: c, narrow: !!b.line }); break; }
      S.y = cy;
      const st = wayDown(S, 'creek');
      goDown(S, 'creek', null, null, st);
      S.fall.climb = cy + c.h + 1.2;
      ev.push({ fall: c, creek: true, ...(st ? { hit: st.hit } : {}) });
      break;
    }
  }
  if (!(S.air > 0) && S.down === 0) {
    for (const o of S.obs) {
      if (o.hit || Math.abs(o.y - S.y) > 6) continue;
      const struck = o.kind === 'log'
        ? (o.tan ? logHit(o, S) : Math.abs(o.y - S.y) < 1 + SKIER && Math.abs(o.x - S.x) < o.half + SKIER / 2)
        : Math.hypot(o.x - S.x, o.y - S.y) < rOf(o) + SKIER;
      if (struck) {
        o.hit = true;
        if (IMPACT.on) {
          // where, how fast and how hard (slalomimpact.js): bent, brushed, staggered or down
          const st = hitThing(S, o, ev, rOf(o));
          if (st && st.fall) { goDown(S, o.kind || 'tree', o, FALL.slide > 0 ? null : clearX(S), st); ev.push({ fall: o, hit: st.hit }); }
          break;
        }
        // only grazed a tree or rock: a stumble that costs speed and pushes the skier off it.
        // How deep is how far inside the edge the skier's line runs, across the hill.
        const depth = o.kind === 'log' ? Infinity : rOf(o) + SKIER - Math.abs(o.x - S.x);
        if (depth < FALL.stumble) {
          S.speed *= 1 - STUMBLE_COST;
          S.vx += (Math.sign(S.x - o.x) || 1) * 14;
          S.stumble = { at: S.time, side: Math.sign(S.x - o.x) || 1 };
          ev.push({ stumble: o });
          break;
        }
        goDown(S, o.kind || 'tree', o, FALL.slide > 0 ? null : clearX(S));
        ev.push({ fall: o });
        break;
      }
    }
  }
  tally(S, ev, dt);
  for (const e of ev) {
    if ((e.fall || (e.gate && !e.made)) && S.firstSlip == null) S.firstSlip = S.made;
    if (e.pole && S.firstTouch == null) S.firstTouch = S.made;
  }
  if (timed(S)) {
    if (S.y >= S.finish) { S.ended = true; ev.push({ finish: true }); }
  } else {
    if (!S.free && !S.planner && chancesLeft(S) === 0) { S.ended = true; ev.push({ out: true }); }
    if (S.light === 'cycle') Object.assign(S, lightOf2(S));
    // (the Open hill's hidden setter lays nothing out itself: lookChunk does it, a stretch at a time)
    if (S.look) lookFeed(S); else if (!S.planner) while (S.gen.y < S.y + 320) addGate(S);
    forget(S);
  }
  quickStep(S, ev);
  return ev;
}
// What is well behind is forgotten (the Open hill never ends).
export function forget(S) {
  while (S.gates.length && S.gates[0].y < S.y - 90 && S.next > 0) { S.gates.shift(); S.next--; }
  while (S.obs.length && S.obs[0].y < S.y - 90) S.obs.shift();
  for (const k of ['ramps', 'crests', 'cornices']) while (S[k] && S[k].length && S[k][0].y < S.y - 90) S[k].shift();
  // (a patch goes once its far end is behind: a mogul field or a frozen lake is long, and went
  // from under you while you were still on it)
  if (S.patches && S.patches.length && S.patches[0].y < S.y - 90) S.patches = S.patches.filter(q => q.y + (q.ry ? blobReach(q).y : 0) >= S.y - 90);
  while (S.chutes && S.chutes.length && S.chutes[0].y1 < S.y - 90) S.chutes.shift();
  while (S.ridges && S.ridges.length && S.ridges[0].y1 < S.y - 90) S.ridges.shift();
  while (S.walls && S.walls.length && S.walls[0].y1 < S.y - 90) S.walls.shift();
  while (S.flats && S.flats.length && S.flats[0].y1 < S.y - 90) S.flats.shift();
  while (S.slush && S.slush.length && S.slush[0].y1 < S.y - 90) S.slush.shift();
  while (S.ponds && S.ponds.length && S.ponds[0].y1 < S.y - 90) S.ponds.shift();
  while (S.gusts && S.gusts.length && S.gusts[0].y1 < S.y - 90) S.gusts.shift();
  while (S.skates && S.skates.length && S.skates[0].y < S.y - 90) S.skates.shift();
  while (S.creeks && S.creeks.length && S.creeks[0].y < S.y - 90) S.creeks.shift();
  for (const k of ['lakes', 'lifts']) while (S[k] && S[k].length && S[k][0].y1 < S.y - 90) S[k].shift();
}

// The line a good skier takes: through each gate a little to the side the next turn is
// on, so that turn can start sooner. Returns points from the skier through the next
// `count` gates.
// In a field of moguls, the way through the troughs. Mounds are staggered, so the troughs run
// diagonally: from a gap in one row, the next row has a gap half a mound to either side. Gates
// alternate sides, so the way from one gate to the next is already a diagonal: the way through
// keeps to the trough nearest it, turning only at the gates, as a skier would. (Weaving every
// row meant a turn about four times a second, more than a thumb can do: Jack, 2026-12-12.) Where
// the next gate is nearly straight below, there's no trough that way, and the way stays straight.
const TROUGHS = new WeakMap();   // each run's ways through, worked out once (kept out of saves)
function troughWay(S, i) {
  // (keyed by the gate itself, not its place in the list: on the Open hill the gates behind are
  // dropped and the list shifts, so a place-keyed memo gave a later gate an earlier one's way)
  const g = S.gates[i], prev = S.gates[i - 1] || { x: WIDE / 2, y: 0 };
  const B = MOGULS.size, key = B + ':' + (g ? g.n + ':' + g.y + ':' + prev.y : i);
  let memo = TROUGHS.get(S); if (!memo) TROUGHS.set(S, memo = {});
  if (key in memo) return memo[key];
  let way = null;
  if (g && S.patches && Math.abs(g.x - prev.x) / ((g.y - prev.y) || 1) >= 0.3) {
    const at = y => prev.x + (g.x - prev.x) * (y - prev.y) / ((g.y - prev.y) || 1);
    const gapNear = (k, x) => { const o = WIDE / 2 + (((k % 2) + 2) % 2 ? B / 2 : 0) + B / 2; return o + Math.round((x - o) / B) * B; };
    const inside = (x, y) => S.patches.some(q => q.kind === 'moguls' && inPatch({ ...q, rx: q.rx - 2, ry: q.ry - 2 }, x, y));
    const k0 = Math.ceil((prev.y + B * 0.75 - B / 2) / B), k1 = Math.floor((g.y - B * 0.75 - B / 2) / B);
    const rows = [], s0 = Math.sign(g.x - prev.x);
    let x = null;
    for (let k = k0; k <= k1; k++) {
      const y = k * B + B / 2;
      if (!inside(at(y), y)) { if (x != null) break; continue; }
      if (x == null) x = gapNear(k, at(y));
      else x += (x - at(y)) * s0 > B * 0.3 ? -s0 * B / 2 : s0 * B / 2;   // along the diagonal, unless it has run ahead
      rows.push({ y, x });
    }
    if (rows.length > 1) way = rows;
  }
  return (memo[key] = way);
}
function troughX(S, x, y) {
  const way = troughWay(S, S.next), B = MOGULS.size;
  if (!way) return x;
  const first = way[0], last = way[way.length - 1];
  if (y <= first.y - B || y >= last.y + B) return x;
  if (y <= first.y) return x + (first.x - x) * (y - (first.y - B)) / B;
  if (y >= last.y) return last.x + (x - last.x) * (y - last.y) / B;
  const j = way.findIndex(w => w.y > y), a = way[j - 1], b = way[j];
  return a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y);
}
export function line(S, count = 4) {
  const pts = [{ x: S.x, y: S.y }];
  for (let i = S.next; i < Math.min(S.gates.length, S.next + count); i++) {
    const g = S.gates[i], before = pts[pts.length - 1], after = S.gates[i + 1] || g;
    const room = Math.max(0, g.w / 2 - 3.5);
    pts.push({ x: g.x + clamp((before.x + after.x) / 2 - g.x, -room, room), y: g.y });
  }
  if (S.finish != null && S.next + count >= S.gates.length) pts.push({ x: pts[pts.length - 1].x, y: S.finish });
  // through a mogul field, bend it through the troughs: a point at every row and between
  const out = [pts[0]], B = MOGULS.size;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    for (let y = Math.ceil(a.y / (B / 2)) * (B / 2); y < b.y - B * 0.75; y += B / 2) {
      if (y - a.y < B * 0.75) continue;
      const x = a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y), tx = troughX({ ...S, next: S.next + i - 1 }, x, y);
      if (tx !== x) out.push({ x: tx, y });
    }
    out.push(b);
  }
  return out;
}

// The hint (Jack's picks, 2026-12-12): the way the line below really skis from where you are,
// worked out when you press Hint, so the line and the medal times are the same line; drawn as a
// bead every fifth of a second, so they bunch where the line is slow and spread where it's fast.
// reach: how many gates it shows.
export const HINT = { reach: 4 };
export const setHint = o => Object.assign(HINT, o);
// The way follow() skis from here through the next `count` gates: { x, y, t } every 0.05 s.
export function skied(S, count = HINT.reach) {
  const T = structuredClone(S), goal = T.next + count, pts = [{ x: T.x, y: T.y, t: T.time }];
  for (let i = 0; i < 60 * 15 && !T.ended && T.next < goal; i++) {
    steer(T, follow(T)); step(T, 1 / 60);
    if (i % 3 === 2) pts.push({ x: T.x, y: T.y, t: T.time });
  }
  if (T.next >= goal || T.ended) for (let i = 0; i < 12 && !T.ended; i++) { steer(T, follow(T)); step(T, 1 / 60); if (i % 3 === 2) pts.push({ x: T.x, y: T.y, t: T.time }); }
  return pts;
}

// Where a skier following that line would point the thumb now: along the straight way
// from the last gate to the next, which is the way that is always clear and that any
// ramp sits on. Used to set each course's medal times and by the tests, to show that
// every course can be run clean; it never steers for a player.
// A good human skier, for the start card's picture (Jack, 2026-12-14: "the movements read
// unrealistic and jerky, like a robot; movements should appear like a good human player (gold
// medal)"). The hint line's own steering snaps its aim to the next gate the instant it passes one,
// so the skis swing hard, straighten, and swing hard again. A good skier's line is one round
// S-curve, each turn begun early. So: ski the hint line once to learn its path and the pushes on it
// (wind, a sliding tilt, ice), smooth that path in time, and steer to ride the smooth path: the
// thumb leads the skier by just as much as its speed needs, and leans into each push. The widest
// smoothing that still takes every gate cleanly wins; with none clean, it is the hint line itself.
// Skating flicks on a flat stay quick, as a real thumb's are. Returns the thumb, frame by frame
// (1/60 s) from S as it stands, for n frames (until y1); S itself is left as it was.
// How far the hint line flicks the thumb each way on a flat. 0.15.0 flicked 0.55 of the flick a
// skate needs, plus 0.2, each way: a swing only just past it, so any drift of the line itself the
// other way spoiled the push, and about half its flicks never skated. On a leaning flat (round 2)
// that cost the hint line 1.5 s on Skate Meadow (Jack, 2026-12-17: "teach the hint line to skate
// a leaning flat"). Now it swings well past it, as a real skater's push does.
export const HINT_SKATE = { share: 0.7, add: 0.3 };
export const HINT_SKATE_V1 = { share: 0.55, add: 0.2 };
export const setHintSkate = o => Object.assign(HINT_SKATE, o);
const skateFlick = () => FLATS.flick * HINT_SKATE.share + HINT_SKATE.add;
export const HUMAN = { sigmas: [0.3, 0.25, 0.2, 0.16, 0.12, 0.08, 0.05, 0.03, 0.02], tail: 1.2, max: 20 };
export function humanRun(S0, y1) {
  const DT = 1 / 60, A = structuredClone(S0), xs = [], push = [], flick = [], aims = [];
  let n = 0;
  const flickOf = X => (onFlat(X) && onFlat(X, X.y + X.speed * 0.16) && X.down === 0 ? (Math.floor(X.time / 0.32) % 2 ? 1 : -1) * skateFlick() : 0);
  for (let i = 0; i < HUMAN.max * 60 && !A.ended; i++) {
    const w = follow(A), f = flickOf(A), x0 = A.x;
    steer(A, w); step(A, DT);
    aims.push(A.tx); xs.push(A.x); push.push((A.x - x0) / DT - A.vx); flick.push(f);
    if (!n && A.y >= y1) n = i + 1;
    if (n && i >= n + HUMAN.tail * 60) break;
  }
  if (!n) n = xs.length;
  const smooth = sig => {
    const r = Math.ceil((sig * 3) / DT), k = [];
    let sum = 0;
    for (let j = -r; j <= r; j++) { const v = Math.exp(-0.5 * ((j * DT) / sig) ** 2); k.push(v); sum += v; }
    return xs.map((_, i) => { let v = 0; for (let j = -r; j <= r; j++) v += xs[clamp(i + j, 0, xs.length - 1)] * k[j + r]; return v / sum; });
  };
  const bad = X => [X.missed - S0.missed, X.falls - S0.falls, (X.touched || 0) - (S0.touched || 0)];
  const ref = (() => { const X = structuredClone(S0); for (let i = 0; i < n && !X.ended; i++) { steer(X, aims[i]); step(X, DT); } return bad(X); })();
  for (const sig of HUMAN.sigmas) {
    const xd = smooth(sig), B = structuredClone(S0), thumb = [];
    for (let i = 0; i < n && !B.ended; i++) {
      const vd = ((xd[i + 1] ?? xd[i]) - (i ? xd[i - 1] : S0.x)) / (2 * DT);
      const tx = xd[i] + (vd - push[i]) / TUNE.follow + flick[i];
      steer(B, tx); thumb.push(B.tx); step(B, DT);
    }
    const b = bad(B);
    if (b[0] <= 0 && b[1] <= 0 && b[2] <= ref[2]) return { thumb, n: thumb.length, sigma: sig };
  }
  return { thumb: aims.slice(0, n), n, sigma: 0 };
}

// Round deep snow (Jack, 2026-12-18, "Hint goes round, medals held"): the hint line cut straight
// from gate to gate and clipped the edge of every deep patch on the way (2.0 s in deep snow on Powder
// Bowl, 0.6 s on First Light), so copying it could never win "Stay out of deep snow", and it was
// slower too. Now it bends round each patch between two gates, past its rim by `clear`, on the side
// the straight line already leans to (or the other, if trees or rocks stand in the way: `room`). Medal times still come from the straight line (S.noDodge in
// par()), so no medal moves. V1 = the straight line.
export const DODGE = { on: true, clear: 2.5, room: 3 };
export const DODGE_V1 = { on: false, clear: 2.5, room: 3 };
export const setDodge = o => Object.assign(DODGE, o);
// x along a list of points (in order down the hill) at y
const wayOf = pts => y => { for (let i = 1; i < pts.length; i++) if (y <= pts[i].y) { const a = pts[i - 1], b = pts[i]; return a.x + (b.x - a.x) * (y - a.y) / ((b.y - a.y) || 1); } return pts[pts.length - 1].x; };
// The way from prev to to, bent round any deep patch between them: a list of points from prev to to.
function dodgeWay(S, prev, to) {
  const key = S.next + ':' + prev.x.toFixed(2) + ':' + to.x.toFixed(2);
  const memo = S.dodgeMemo || (S.dodgeMemo = {});
  if (memo[key]) return memo[key];
  const deep = (S.patches || []).filter(p => p.kind === 'deep' && p.y > prev.y + 2 && p.y < to.y - 2).sort((a, b) => a.y - b.y);
  let pts = [{ x: prev.x, y: prev.y }, { x: to.x, y: to.y }];
  for (const p of deep) {
    const at = wayOf(pts);
    const R = blobReach(p), big = { ...p, rx: p.rx + DODGE.clear, ry: p.ry + DODGE.clear };
    const hits = way => { for (let y = p.y - R.y - DODGE.clear; y <= p.y + R.y + DODGE.clear; y += 0.5) if (blobAt(big, way(y), y).q <= 1) return true; return false; };
    if (!hits(at)) continue;
    // clear of trees and rocks too, where the bent way leaves the straight one
    const obs = (S.obs || []).filter(o => o.y > prev.y && o.y < to.y);
    const blocked = (way, y0, y1) => { for (let y = y0; y <= y1; y += 0.5) { const x = way(y); for (const o of obs) if (Math.abs(o.y - y) < o.r + DODGE.room && Math.hypot(o.x - x, o.y - y) < o.r + DODGE.room) return true; } return false; };
    const lean = Math.sign(at(p.y) - p.x) || 1;
    // the least swing out (in steps of half a unit) that keeps the bent way clear of the rim, on
    // the side the line already leans to, else the other; with neither clear, it stays straight
    let best = null;
    for (const side of [lean, -lean]) {
      for (let w = 0; w <= R.x + DODGE.clear + 12; w += 0.5) {
        const cand = [...pts.filter(q => q.y < p.y), { x: clamp(p.x + side * w, EDGE, WIDE - EDGE), y: p.y }, ...pts.filter(q => q.y > p.y)];
        const way = wayOf(cand), i = cand.findIndex(q => q.y === p.y);
        if (hits(way)) continue;
        if (!blocked(way, cand[i - 1].y, cand[i + 1].y)) { const swing = Math.abs(cand[i].x - at(p.y)); if (!best || swing < best.swing) best = { cand, swing }; }
        break;
      }
    }
    if (best) pts = best.cand;
  }
  // and last, ski it on a copy through that gate and the next: if the bent way brushes or misses
  // anything, keep the straight one
  if (pts.length > 2) {
    const T = structuredClone(S), n0 = S.next, bad = X => X.missed * 3 + X.falls * 3 + (X.touched || 0) + (X.tally ? X.tally.stumble : 0);
    const b0 = bad(T);
    T.dodgeMemo[key] = pts;
    let after = 0;
    for (let i = 0; i < 60 * 12 && !T.ended && after < 30; i++) {
      if (T.next > n0) T.noDodge = true;
      if (T.next > n0 + 1) after++;
      steer(T, follow(T)); step(T, 1 / 60);
    }
    if (bad(T) > b0) pts = [{ x: prev.x, y: prev.y }, { x: to.x, y: to.y }];
  }
  memo[key] = pts;
  return pts;
}
export function follow(S) {
  const g = S.gates[S.next];
  if (!g) return S.x;
  const p0 = S.gates[S.next - 1] || { x: WIDE / 2, y: 0 };
  let prev = p0.kind === 'closed' ? p0.out : p0;               // where the line leaves the last gate
  const after = S.gates[S.next + 1] || g;
  const room = Math.max(0, g.w / 2 - (S.tight ? TIGHT.edge : 3.5));
  let to = { x: g.x + clamp((prev.x + after.x) / 2 - g.x, -room, room) * 0.6, y: g.y };
  if (S.tight) {
    // the fastest line (for Diamond): as straight as the gates allow, each gate taken
    // at the edge on the way to the next, the string pulled tight
    const a = S.gates[S.next + 1], u = a && a.y > prev.y ? (g.y - prev.y) / (a.y - prev.y) : 0.5;
    const ax = a ? (a.kind === 'closed' ? a.x : a.x) : g.x;
    to = { x: g.x + clamp(prev.x + (ax - prev.x) * u - g.x, -room, room), y: g.y };
  }
  if (g.setup) {
    // the gate before a pond: through its side nearest the pond's line, to be straight at the water
    const r = Math.max(0, g.w / 2 - SETTER.setedge);
    to = { x: g.x + clamp(after.x - g.x, -r, r), y: g.y };
  } else if (p0.setup) {
    // across the pond: as straight as both gates allow
    const r0 = Math.max(0, p0.w / 2 - 3.5);
    prev = { x: p0.x + clamp(g.x - p0.x, -r0, r0), y: p0.y };
    to = { x: g.x + clamp(prev.x - g.x, -room, room), y: g.y };
  }
  if (g.kind === 'closed') {
    // a closed gate: in from one side, across between its flags, out on the other side
    const look = S.y + S.speed * SETTER.look;
    if (look < g.in.y) to = g.in; else { prev = g.in; to = g.out; }
  }
  // in slush, look further ahead and lean less: smooth, round turns
  // (anywhere across the band, not only where the slush's bays reach: NATURE)
  const sl = !!(S.slush && S.slush.length) && S.slush.some(w => S.y + S.speed * 0.6 >= w.y0 && S.y + S.speed * 0.6 < w.y1);
  // on slippery ice, start each turn early (ICE_AIM.look)
  const icy = (driftOf(S) > 0 || ICE.skid > 0) && under(S) === 'ice';
  const zig = g.kind === 'closed' || p0.kind === 'closed';      // through a flush: look further ahead, the turns come quick
  const ahead = S.y + S.speed * (zig ? SETTER.look : sl ? SLUSH_AIM.look : icy ? ICE_AIM.look : 0.16);
  const u = clamp((ahead - prev.y) / (to.y - prev.y || 1), 0, 1);
  let straight = prev.x + (to.x - prev.x) * u;
  if (DODGE.on && !S.noDodge && !zig && !g.setup && !p0.setup && S.patches && S.patches.some(p => p.kind === 'deep')) {
    straight = wayOf(dodgeWay(S, prev, to))(clamp(ahead, prev.y, to.y));
  }
  let on = troughX(S, straight, ahead);
  // a zone straight below its ramp: run straight at the ramp, and straight off it
  const rp = (S.ramps || []).find(r => r.zone && !r.used && r.y > S.y - 1 && r.y - S.y < JUMPS.runin + (r.tan ? 30 : 8));
  // (a turned ramp: along its own line, once through the gate above it, or nearly)
  const ng = S.gates[S.next], lining = rp && (!rp.tan || !ng || ng.y > rp.y || ng.y - S.y < 10);
  if (lining) on = rp.x + (rp.tan || 0) * Math.min(0, ahead - rp.y);
  // down a chute that bends, its middle
  const ch = (S.chutes || []).find(c => c.bow && S.y > c.y0 && ahead < c.y1);
  if (ch) on += bendOf(ch, ahead);
  // along a bending ridge, its middle
  const rr = (S.ridges || []).find(r => r.bow && ahead >= r.y0 && ahead <= r.y1);
  if (rr) on = ridgeAt(rr, ahead).x;
  // on an off-camber tilt, aim high (inside) by as much as the skis slide out
  for (const p of S.patches || []) {
    if (p.kind !== 'camber') continue;
    const d = blobAt({ ...p, rx: p.rx + 3, ry: p.ry + 4 }, on, ahead).q, k = clamp((1 - d) / 0.35, 0, 1);   // (its own outline: NATURE)
    if (k > 0) { on -= k * p.side * CAMBER.slip * Math.min(1.2, S.speed / grade(S, (S.from || 0) + passed(S)).speed) / TUNE.follow; break; }
  }
  // in a squall, aim into the wind by as much as it pushes
  if (S.gusts && S.gusts.length) on -= gustAt(S, ahead) / TUNE.follow;
  // over a creek, through the middle of the bridge on the line
  const ck = (S.creeks || []).find(c => !c.used && creekY(c, on) > S.y - 1 && creekY(c, on) < ahead + 24);
  if (ck) {
    const b = ck.bridges[0], k = clamp((ahead + 24 - creekY(ck, on)) / 14, 0, 1);
    on += (b.x - on) * k;
  }
  // round a banked gate, swing a little wide, onto the low side of the bank
  const b = (S.patches || []).find(p => p.kind === 'berm' && Math.abs(ahead - p.y) < p.ry * 0.8 && inPatch({ ...p, rx: p.rx + 6 }, on, ahead));
  if (b) {
    const k = 1 - Math.abs(ahead - b.y) / (b.ry * 0.8);
    on += b.side * BANK.ride * k * k * (3 - 2 * k);
    // but never so wide that it brushes the gate's outer flag
    if (Math.abs(ahead - g.y) < 6) on = clamp(on, g.x - g.w / 2 + TUNE.pole + 1.5, g.x + g.w / 2 - TUNE.pole - 1.5);
  }
  let aim = on + (on - S.x) * (sl ? SLUSH_AIM.lean : zig ? SETTER.lean : 0.6);   // lean past it a little, to make up for the skier's lag
  // in slush, the line itself eases across: no sudden swings of the thumb
  if (sl && SLUSH_AIM.tau > 0) {
    const F = S.fs && S.time - S.fs.t < 0.1 ? S.fs : { x: S.fa != null && S.time - S.faT < 0.1 ? S.fa : aim, t: S.time };
    F.x += (aim - F.x) * Math.min(1, (S.time - F.t) / SLUSH_AIM.tau); F.t = S.time;
    S.fs = F; aim = F.x;
  } else if (S.fs) S.fs = null;
  // on a flat, skate: flick the thumb one way and then the other, about three times a second
  if (onFlat(S, ahead) && onFlat(S) && S.down === 0) aim += (Math.floor(S.time / 0.32) % 2 ? 1 : -1) * skateFlick();
  if (S.slush && S.slush.length) { S.fa = aim; S.faT = S.time; }
  // on a pond, hold the thumb still from the moment you reach the water (Jack, 2026-12-13: an
  // angled line needs the thumb to slide at just the right speed, and any hitch is a turn)
  // on ice, steer against the slide (ICE.drift): where the slide will carry you, aim the other way
  if (S.slip && driftOf(S)) aim = clamp(aim - S.slip * ICE.hold * ICE_AIM.counter, EDGE, WIDE - EDGE);
  // into a turned ramp (ANGLED): on its line, already going its way when the lip comes
  if (lining && rp.tan && S.y < rp.y) {
    const lx = rp.x + rp.tan * (S.y - rp.y);
    aim = lx + S.speed * rp.tan / TUNE.follow + (lx - S.x) * 1.2;
  }
  const pw = POND_AIM.on && S.down === 0 ? pondAt(S) : null;
  if (pw) {
    if (S.pondAimFor !== pw.y0) { S.pondAimFor = pw.y0; S.pondAim = aim; }
    aim = S.pondAim;
  }
  return aim;
}
