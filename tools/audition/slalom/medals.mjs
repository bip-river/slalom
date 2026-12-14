// node tools/audition/slalom/medals.mjs OUT [graded=1] [crystal=0]
// Renders Crisp's medal moment for each medal (bronze, silver, gold, Diamond), with two goals
// ringing, through the app's own engine, as the finish card plays it. Serve the repo on 8080 first.
import { launch, phone, BASE } from '../../browser/lib.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const OUT = process.argv[2], graded = process.argv[3] !== '0', crystal = process.argv[4] === '1';
mkdirSync(OUT, { recursive: true });
const browser = await launch();
const { page, errors } = await phone(browser);
await page.goto(BASE);
for (const m of [1, 2, 3, 4]) {
  const res = await page.evaluate(async ({ m, graded, crystal }) => {
    const { scoreRig } = await import('/js/core/scoresound.js'), rec = await import('/js/core/recordings.js'), { SCORES, way } = await import('/js/core/sound.js');
    const sl = await import('/js/games/slalom.js');
    sl.setCeremony({ ...sl.CEREMONY_READ, ladder: graded ? 'graded' : 'flat', dsound: crystal ? 'crystal' : 'crown' });
    const S = SCORES.crisp, rate = 44100, seconds = 11;
    await rec.load(rec.banksOf(S), new OfflineAudioContext(1, 1, 44100));
    const off = new OfflineAudioContext(2, Math.ceil(rate * seconds), rate), r = scoreRig(off, S, 1);
    const errs = [];
    off.suspend(0.5).then(() => { try { r.player.event(...way('win', { ending: 0, ceremony: true, medal: m, goals: 2, best: true, at: sl.atOf(m), ...sl.cerSound() })); } catch (e) { errs.push(String(e.stack || e)); } off.resume(); });
    const buf = await off.startRendering();
    const L = buf.getChannelData(0), R = buf.getChannelData(1), out = new Int16Array(L.length * 2);
    let peak = 0, sum = 0;
    for (let k = 0; k < L.length; k++) { peak = Math.max(peak, Math.abs(L[k]), Math.abs(R[k])); sum += L[k] * L[k]; out[2 * k] = Math.max(-1, Math.min(1, L[k])) * 32767; out[2 * k + 1] = Math.max(-1, Math.min(1, R[k])) * 32767; }
    const bytes = new Uint8Array(out.buffer); let bin = ''; for (let k = 0; k < bytes.length; k += 0x1000) bin += String.fromCharCode(...bytes.subarray(k, k + 0x1000));
    return { b64: btoa(bin), peak, rms: Math.sqrt(sum / L.length), errs };
  }, { m, graded, crystal });
  const data = Buffer.from(res.b64, 'base64'), head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);
  head.writeUInt32LE(44100, 24); head.writeUInt32LE(44100 * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40);
  const name = `${OUT}/medal-${m}${graded ? '' : '-flat'}${crystal ? '-crystal' : ''}.wav`;
  writeFileSync(name, Buffer.concat([head, data]));
  console.log(name, 'peak', res.peak.toFixed(2), 'rms', res.rms.toFixed(4), res.errs.join(' | '));
}
if (errors.length) console.log(errors.slice(0, 5).join('\n'));
await browser.close();
