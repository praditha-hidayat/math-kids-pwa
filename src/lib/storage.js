import { CORE_FACTS, factKey } from '../data/coreFacts.js';

const STORAGE_KEY = 'kalibagi15_state_v1';

const DEFAULT_STATE = {
  stars: 0,
  streak: 0,
  bestStreak: 0,
  totalAnswered: 0,
  totalCorrect: 0,
  speedBestScore: 0,
  matchBestMoves: 0,
  soundEnabled: true,
  // Counts correct answers per canonical fact key e.g. { "6x7": 3 }
  mastery: {}
};

function readRaw() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE, mastery: {} };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      mastery: parsed.mastery && typeof parsed.mastery === 'object' ? parsed.mastery : {}
    };
  } catch {
    return { ...DEFAULT_STATE, mastery: {} };
  }
}

function writeRaw(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode failures gracefully
  }
}

export function getState() {
  return readRaw();
}

export function recordAnswer({ key, isCorrect, starBonus = 1 }) {
  const s = readRaw();
  s.totalAnswered += 1;

  if (isCorrect) {
    s.totalCorrect += 1;
    s.streak += 1;
    if (s.streak > s.bestStreak) s.bestStreak = s.streak;

    // Bonus star every 5 streak!
    const streakExtra = s.streak % 5 === 0 ? 1 : 0;
    s.stars += starBonus + streakExtra;

    if (key) {
      s.mastery[key] = (s.mastery[key] || 0) + 1;
    }
    writeRaw(s);
    return { state: s, earnedStars: starBonus + streakExtra, streakBonus: streakExtra > 0 };
  } else {
    s.streak = 0;
    writeRaw(s);
    return { state: s, earnedStars: 0, streakBonus: false };
  }
}

export function addStars(amount) {
  const s = readRaw();
  s.stars += amount;
  writeRaw(s);
  return s;
}

export function updateSpeedBest(score) {
  const s = readRaw();
  const isNewBest = score > s.speedBestScore;
  if (isNewBest) {
    s.speedBestScore = score;
    writeRaw(s);
  }
  return { state: s, isNewBest };
}

export function updateMatchBest(moves) {
  const s = readRaw();
  const isNewBest = s.matchBestMoves === 0 || moves < s.matchBestMoves;
  if (isNewBest) {
    s.matchBestMoves = moves;
    writeRaw(s);
  }
  return { state: s, isNewBest };
}

export function setSoundEnabled(enabled) {
  const s = readRaw();
  s.soundEnabled = Boolean(enabled);
  writeRaw(s);
  return s;
}

export function getCoreMasteryCount() {
  const s = readRaw();
  let mastered = 0;
  for (const f of CORE_FACTS) {
    if ((s.mastery[factKey(f.a, f.b)] || 0) >= 2) {
      mastered += 1;
    }
  }
  return mastered;
}

export function isFactMastered(a, b) {
  const s = readRaw();
  return (s.mastery[factKey(a, b)] || 0) >= 2;
}

export function resetProgress() {
  const fresh = { ...DEFAULT_STATE, mastery: {}, soundEnabled: readRaw().soundEnabled };
  writeRaw(fresh);
  return fresh;
}
