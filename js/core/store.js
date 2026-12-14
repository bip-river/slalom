// Saved games, options and statistics live in localStorage on this device.
// Every read and write is guarded: private browsing and full storage must not break a game.

const NS = 'slalom:';

export const store = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(NS + key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(NS + key, JSON.stringify(value)); return true; } catch { return false; }
  },
  del(key) {
    try { localStorage.removeItem(NS + key); } catch { /* nothing to remove */ }
  },
};

const BLANK = { played: 0, won: 0, streak: 0, bestStreak: 0, bestTime: null, bestScore: null };

export const stats = {
  get(key) { return { ...BLANK, ...store.get('stats:' + key, {}) }; },
  put(key, s) { store.set('stats:' + key, s); },

  played(key) { const s = this.get(key); s.played++; this.put(key, s); },

  lost(key) { const s = this.get(key); s.streak = 0; this.put(key, s); },

  // Records a win. Returns { stats, newBestTime, newBestScore } for the win dialog.
  // `moves`, where given, keeps a fewest-moves record too (newBestMoves).
  won(key, { time = null, score = null, lowerIsBetter = false, moves = null } = {}) {
    const s = this.get(key);
    s.won++; s.streak++;
    if (s.streak > s.bestStreak) s.bestStreak = s.streak;
    const out = { stats: s, newBestTime: false, newBestScore: false };
    if (time != null && (s.bestTime == null || time < s.bestTime)) { s.bestTime = time; out.newBestTime = true; }
    if (score != null && this.better(score, s.bestScore, lowerIsBetter)) { s.bestScore = score; out.newBestScore = true; }
    if (moves != null && (s.bestMoves == null || moves < s.bestMoves)) { s.bestMoves = moves; out.newBestMoves = true; }
    this.put(key, s);
    return out;
  },

  // Records a score for a game that ended without a win (Golf, 2048).
  score(key, score, lowerIsBetter = false) {
    const s = this.get(key);
    const best = this.better(score, s.bestScore, lowerIsBetter);
    if (best) { s.bestScore = score; this.put(key, s); }
    return best;
  },

  better(score, best, lowerIsBetter) {
    return best == null || (lowerIsBetter ? score < best : score > best);
  },
};
