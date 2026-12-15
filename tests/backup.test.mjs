// The backup file: what goes in, what comes back, and what is refused.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FORMAT, makeBackup, readBackup, restoreBackup, backupName, describe } from '../js/core/backup.js';

// A stand-in for localStorage. `limit` makes it refuse writes past that many entries.
function storage(entries = {}, limit = Infinity) {
  const m = new Map(Object.entries(entries));
  return {
    get length() { return m.size; },
    key: i => [...m.keys()][i] ?? null,
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { if (!m.has(k) && m.size >= limit) throw new Error('QuotaExceededError'); m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
    dump: () => Object.fromEntries(m),
  };
}

const saved = () => storage({
  'slalom:stats:slalom-c1': JSON.stringify({ played: 9, won: 4, bestTime: 27.5, medal: 3 }),
  'slalom:stats:slalom-c2': JSON.stringify({ played: 2, won: 1, bestTime: 31.2, medal: 0 }),
  'slalom:stats:slalom-c3': JSON.stringify({ played: 1, won: 0, bestTime: null }),
  'slalom:save:slalom': JSON.stringify({ S: { y: 40 } }),
  'slalom:opt:sound': JSON.stringify('soft'),
  'slalom:slalom:ghost:c1v2': JSON.stringify({ time: 27.5, x: [50], y: [0] }),
  'slalom:audio:pack': JSON.stringify(2),
  'slalom:opt:silenced': JSON.stringify(true),
  'other-site:thing': 'x',
});

test('a backup holds every saved entry of this app, and nothing kept to the device', () => {
  const b = makeBackup(saved(), { version: '0.10.0', now: new Date('2026-12-07T10:00:00Z') });
  assert.equal(b.kind, 'slalom-backup');
  assert.equal(b.format, FORMAT);
  assert.equal(b.version, '0.10.0');
  assert.equal(b.saved, '2026-12-07T10:00:00.000Z');
  assert.deepEqual(Object.keys(b.data).sort(), ['opt:sound', 'save:slalom', 'slalom:ghost:c1v2', 'stats:slalom-c1', 'stats:slalom-c2', 'stats:slalom-c3']);
  assert.equal(b.data['stats:slalom-c1'].bestTime, 27.5);
  assert.deepEqual(b.data['save:slalom'].S, { y: 40 });
});

test('a backup written out and read back restores the same saves', () => {
  const from = saved();
  const text = JSON.stringify(makeBackup(from, { version: '0.10.0' }));
  const to = storage({ 'slalom:opt:sound': '"off"', 'slalom:stats:slalom-c9': '{}', 'slalom:audio:pack': '1', 'slalom:open': '"slalom"', 'slalom:opt:silenced': 'false', 'other-site:thing': 'y' });
  const got = readBackup(text);
  assert.ok(got.ok);
  assert.ok(restoreBackup(to, got.backup));
  const after = to.dump();
  for (const k of ['stats:slalom-c1', 'stats:slalom-c2', 'save:slalom', 'opt:sound', 'slalom:ghost:c1v2']) {
    assert.deepEqual(JSON.parse(after['slalom:' + k]), JSON.parse(from.getItem('slalom:' + k)), k);
  }
  assert.ok(!('slalom:stats:slalom-c9' in after), 'what the backup does not hold is cleared');
  assert.equal(after['slalom:audio:pack'], '1', 'the recordings this device has stay known');
  assert.equal(after['slalom:open'], '"slalom"');
  assert.equal(after['slalom:opt:silenced'], 'false', 'this device keeps its own silent-switch choice');
  assert.equal(after['other-site:thing'], 'y', 'other sites are left alone');
});

test('a restore that runs out of room puts back what was there', () => {
  const to = storage({ 'slalom:opt:sound': '"off"', 'slalom:stats:slalom-c5': '{}' }, 3);
  const got = readBackup(JSON.stringify(makeBackup(saved())));
  assert.equal(restoreBackup(to, got.backup), false);
  assert.deepEqual(to.dump(), { 'slalom:opt:sound': '"off"', 'slalom:stats:slalom-c5': '{}' });
});

test('files that are not a usable backup are refused with a reason', () => {
  for (const text of ['', 'hello', '[]', '{"kind":"other"}', '{"kind":"slalom-backup","format":1}', '{"kind":"slalom-backup","format":"1","data":{}}']) {
    const got = readBackup(text);
    assert.equal(got.ok, false, text);
    assert.match(got.why, /\w/);
  }
  const newer = readBackup(JSON.stringify({ kind: 'slalom-backup', format: FORMAT + 1, data: {} }));
  assert.equal(newer.ok, false);
  assert.match(newer.why, /newer version/);
  assert.ok(readBackup('﻿' + JSON.stringify(makeBackup(saved()))).ok, 'a byte-order mark is allowed');
});

test('the file is named by date, and its summary counts courses, medals and a run in progress', () => {
  assert.equal(backupName(new Date(2026, 11, 7)), 'slalom-backup-2026-12-07.json');
  const d = describe(makeBackup(saved(), { version: '0.10.0' }));
  assert.equal(d.courses, 2);
  assert.equal(d.medals, 1);
  assert.equal(d.run, true);
  assert.equal(d.version, '0.10.0');
});
