// The backup file: everything this copy of the app has saved (scores, statistics, games
// in progress, settings), written out as one JSON file and read back in.
//
// Safari and the Home Screen app keep separate saves, and removing the icon erases its
// copy, so a file the player keeps is the only way to carry saves across.
//
// The file carries a format number. A later release that changes how something is saved
// raises FORMAT and teaches `upgrade` to bring older files forward; a file from a newer
// release than this one is refused rather than half understood.
//
// These functions take the storage as an argument (localStorage in the app), so the
// tests can run them in Node.

export const FORMAT = 1;
const NS = 'slalom:';
const KIND = 'slalom-backup';

// Kept to this device, never written to a file or overwritten by one:
//   open        the game that was open, so a restore does not jump into it
//   audio:pack  which set of recordings this device has already fetched
//   opt:silenced  "Play when silenced", which only some devices can do
const LOCAL = new Set(['open', 'audio:pack', 'opt:silenced']);

function ownKeys(storage) {
  const keys = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && k.startsWith(NS) && !LOCAL.has(k.slice(NS.length))) keys.push(k.slice(NS.length));
  }
  return keys.sort();
}

// Everything saved, as the object written to the file.
export function makeBackup(storage, { version = '', now = new Date() } = {}) {
  const data = {};
  for (const k of ownKeys(storage)) {
    try { data[k] = JSON.parse(storage.getItem(NS + k)); } catch { /* an unreadable entry is left out */ }
  }
  return { kind: KIND, format: FORMAT, version, saved: now.toISOString(), data };
}

export function backupName(now = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `slalom-backup-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
}

// Reads a file's text. Returns { ok: true, backup } or { ok: false, why } with a reason
// in words for the player.
export function readBackup(text) {
  let b;
  try { b = JSON.parse(String(text).replace(/^﻿/, '')); } catch {
    return { ok: false, why: 'This isn’t a Slalom backup. Choose a file whose name starts with “slalom-backup”.' };
  }
  if (!b || typeof b !== 'object' || b.kind !== KIND) {
    return { ok: false, why: 'This isn’t a Slalom backup. Choose a file whose name starts with “slalom-backup”.' };
  }
  if (!Number.isInteger(b.format) || b.format < 1) {
    return { ok: false, why: 'This backup is damaged and can’t be read.' };
  }
  if (b.format > FORMAT) {
    return { ok: false, why: 'This backup is from a newer version of Slalom. Connect to the internet so the app can update, then try again.' };
  }
  if (!b.data || typeof b.data !== 'object' || Array.isArray(b.data)) {
    return { ok: false, why: 'This backup is damaged and can’t be read.' };
  }
  return { ok: true, backup: upgrade(b) };
}

// Brings an older file forward to FORMAT. Nothing to do yet: format 1 is the first.
function upgrade(b) {
  return b;
}

// What a backup holds, in words, for the question before restoring.
export function describe(b) {
  const keys = Object.keys(b.data);
  const runs = keys.filter(k => /^stats:slalom-c\d/.test(k)).map(k => b.data[k] || {});
  const when = new Date(b.saved);
  return {
    saved: isNaN(when) ? 'Unknown' : when.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }),
    version: b.version || 'Unknown',
    courses: runs.filter(s => s.bestTime != null).length,      // courses with a best time
    medals: runs.filter(s => Number(s.medal) > 0).length,       // courses with a medal
    run: keys.includes('save:slalom'),                          // a run left part way down
  };
}

// Replaces everything saved on this copy with the backup's contents. All or nothing:
// if the device refuses part of it (storage full), what was there before is put back.
// Returns true when the backup is in place.
export function restoreBackup(storage, b) {
  const before = ownKeys(storage).map(k => [k, storage.getItem(NS + k)]);
  const clear = () => { for (const k of ownKeys(storage)) storage.removeItem(NS + k); };
  try {
    clear();
    for (const [k, v] of Object.entries(b.data)) {
      if (LOCAL.has(k) || v === undefined) continue;
      storage.setItem(NS + k, JSON.stringify(v));
    }
    return true;
  } catch {
    try {
      clear();
      for (const [k, raw] of before) storage.setItem(NS + k, raw);
    } catch { /* nothing more can be done */ }
    return false;
  }
}
