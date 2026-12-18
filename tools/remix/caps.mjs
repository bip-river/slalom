// Measures how much extra speed each course's remix takes before the hint line misses, falls
// or loses a landing bonus (X: missed or fell; b: lost bonus). REMIX.cap holds the results.
// node tools/remix/caps.mjs [9,21,24]
import * as M from '../../js/games/slalom.js';
const run = S => { for (let i = 0; i < 60 * 300 && !S.ended; i++) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); } return S; };
const ns = process.argv[2] ? process.argv[2].split(',').map(Number) : Array.from({length: M.lastCourse()}, (_, i) => i + 1);
for (const n of ns) {
  const a = run(M.newCourse(n)); const out = [];
  for (const f of [0, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5]) {
    M.setRemix({ fast: f, wide: 0.9 });
    const b = run(M.newCourse(n, true));
    out.push(`${f}:${b.missed || b.falls ? 'X' : b.bonus < a.bonus ? 'b' : 'ok'}`);
  }
  console.log(n, M.courseName(n), 'bonus', a.bonus, out.join(' '));
}
