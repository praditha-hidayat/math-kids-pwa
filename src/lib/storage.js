import { CORE_FACTS, factKey } from '../data/coreFacts.js';

const STORAGE_KEY = 'kalibagi15_state_v1';
const MAX_HISTORY_DAYS = 14;

export const MIN_LEVEL_OPTIONS = [
  { id: 'all', label: 'Semua Level', short: 'Semua', allowed: ['easy', 'nine', 'core', 'mixed'] },
  { id: 'no_easy', label: 'Trik 9, 15 Inti & Campuran', short: 'Trik 9 & Inti', allowed: ['nine', 'core', 'mixed'] },
  { id: 'core_only', label: 'Khusus 15 Inti & Campuran', short: '15 Inti & Camp.', allowed: ['core', 'mixed'] }
];

const DEFAULT_PARENT_SETTINGS = {
  pin: '1234',
  pinChanged: false,
  childName: '',
  waTargetMode: 'picker', // 'picker' (bisa pilih grup keluarga) | 'direct' (1 nomor)
  parentPhone: '',
  targetCorrect: 20,
  targetAccuracy: 80,
  minLevel: 'no_easy',
  bonusMinutes: 15
};

const DEFAULT_GAME_BESTS = {
  trueFalse: 0,
  missing: 0,
  monsterWins: 0,
  bubble: 0,
  survival: 0,
  cakeWins: 0,
  schulteBestMs: 0,
  stroop: 0,
  goNoGo: 0,
  memorySeq: 0,
  dualTap: 0
};

const DEFAULT_ADVENTURE = {
  unlockedStage: 1,
  starsByStage: {},
  bonusesFound: {}
};

const DEFAULT_STATE = {
  stars: 0,
  streak: 0,
  bestStreak: 0,
  totalAnswered: 0,
  totalCorrect: 0,
  speedBestScore: 0,
  matchBestMoves: 0,
  gameBests: { ...DEFAULT_GAME_BESTS },
  adventure: { ...DEFAULT_ADVENTURE },
  soundEnabled: true,
  mastery: {},
  dailyHistory: {},
  parentSettings: { ...DEFAULT_PARENT_SETTINGS }
};

function createEmptyDay() {
  return {
    answered: 0,
    correct: 0,
    stars: 0,
    sessionsCompleted: 0,
    bonusClaimed: false,
    byLevel: {
      easy: { a: 0, c: 0 },
      nine: { a: 0, c: 0 },
      core: { a: 0, c: 0 },
      mixed: { a: 0, c: 0 }
    }
  };
}

/**
 * Format tanggal lokal YYYY-MM-DD (menghindari bug zona waktu UTC di Indonesia).
 */
export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateID(dateKey) {
  const [y, m, d] = String(dateKey).split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });
}

export function normalizeWaPhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    digits = '62' + digits.slice(1);
  }
  return digits;
}

function normalizeDay(day) {
  const empty = createEmptyDay();
  if (!day || typeof day !== 'object') return empty;
  return {
    ...empty,
    ...day,
    byLevel: {
      easy: { ...empty.byLevel.easy, ...(day.byLevel?.easy || {}) },
      nine: { ...empty.byLevel.nine, ...(day.byLevel?.nine || {}) },
      core: { ...empty.byLevel.core, ...(day.byLevel?.core || {}) },
      mixed: { ...empty.byLevel.mixed, ...(day.byLevel?.mixed || {}) }
    }
  };
}

function pruneHistory(history) {
  const keys = Object.keys(history || {}).sort();
  if (keys.length <= MAX_HISTORY_DAYS) return history;
  const keep = keys.slice(keys.length - MAX_HISTORY_DAYS);
  const pruned = {};
  for (const k of keep) pruned[k] = history[k];
  return pruned;
}

function readRaw() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_STATE,
        mastery: {},
        dailyHistory: {},
        parentSettings: { ...DEFAULT_PARENT_SETTINGS }
      };
    }
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      mastery: parsed.mastery && typeof parsed.mastery === 'object' ? parsed.mastery : {},
      dailyHistory:
        parsed.dailyHistory && typeof parsed.dailyHistory === 'object' ? parsed.dailyHistory : {},
      gameBests: {
        ...DEFAULT_GAME_BESTS,
        ...(parsed.gameBests && typeof parsed.gameBests === 'object' ? parsed.gameBests : {})
      },
      adventure: {
        unlockedStage: Number(parsed.adventure?.unlockedStage) || 1,
        starsByStage:
          parsed.adventure?.starsByStage && typeof parsed.adventure.starsByStage === 'object'
            ? parsed.adventure.starsByStage
            : {},
        bonusesFound:
          parsed.adventure?.bonusesFound && typeof parsed.adventure.bonusesFound === 'object'
            ? parsed.adventure.bonusesFound
            : {}
      },
      parentSettings: {
        ...DEFAULT_PARENT_SETTINGS,
        ...(parsed.parentSettings && typeof parsed.parentSettings === 'object'
          ? parsed.parentSettings
          : {})
      }
    };
  } catch {
    return {
      ...DEFAULT_STATE,
      mastery: {},
      dailyHistory: {},
      parentSettings: { ...DEFAULT_PARENT_SETTINGS }
    };
  }
}

function writeRaw(state) {
  try {
    state.dailyHistory = pruneHistory(state.dailyHistory);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode failures gracefully
  }
}

function simpleHash(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase().padStart(4, '0').slice(-4);
}

export function computeVerificationCode({
  dateKey,
  qualifyingCorrect,
  qualifyingAccuracy,
  stars,
  minLevel,
  pin
}) {
  const [, m, d] = dateKey.split('-');
  const payload = `${dateKey}|${qualifyingCorrect}|${qualifyingAccuracy}|${stars}|${minLevel}|${pin || '1234'}`;
  const tag = simpleHash(payload);
  return `KB-${d}${m}-${qualifyingCorrect}B-${qualifyingAccuracy}-${tag}`;
}

export function evaluateDayReport(dateKey, dayRaw, settings) {
  const day = normalizeDay(dayRaw);
  const opt = MIN_LEVEL_OPTIONS.find((o) => o.id === settings.minLevel) || MIN_LEVEL_OPTIONS[0];

  let qualifyingAnswered = 0;
  let qualifyingCorrect = 0;
  for (const lv of opt.allowed) {
    qualifyingAnswered += day.byLevel[lv]?.a || 0;
    qualifyingCorrect += day.byLevel[lv]?.c || 0;
  }

  const accuracy = day.answered > 0 ? Math.round((day.correct / day.answered) * 100) : 0;
  const qualifyingAccuracy =
    qualifyingAnswered > 0 ? Math.round((qualifyingCorrect / qualifyingAnswered) * 100) : 0;

  const metCorrect = qualifyingCorrect >= settings.targetCorrect;
  const metAccuracy = qualifyingAccuracy >= settings.targetAccuracy;
  const targetMet = metCorrect && metAccuracy;
  const progressPct = Math.min(100, Math.round((qualifyingCorrect / Math.max(1, settings.targetCorrect)) * 100));

  const verificationCode = computeVerificationCode({
    dateKey,
    qualifyingCorrect,
    qualifyingAccuracy,
    stars: day.stars,
    minLevel: settings.minLevel,
    pin: settings.pin
  });

  return {
    dateKey,
    dateLabel: formatDateID(dateKey),
    answered: day.answered,
    correct: day.correct,
    accuracy,
    qualifyingAnswered,
    qualifyingCorrect,
    qualifyingAccuracy,
    stars: day.stars,
    sessionsCompleted: day.sessionsCompleted,
    bonusClaimed: Boolean(day.bonusClaimed),
    byLevel: day.byLevel,
    metCorrect,
    metAccuracy,
    targetMet,
    progressPct,
    minLevelOption: opt,
    verificationCode
  };
}

export function getState() {
  return readRaw();
}

export function getParentSettings() {
  return readRaw().parentSettings;
}

export function updateParentSettings(partial) {
  const s = readRaw();
  const next = { ...s.parentSettings, ...partial };
  if ('parentPhone' in partial) {
    next.parentPhone = normalizeWaPhone(partial.parentPhone);
  }
  if ('targetCorrect' in partial) {
    next.targetCorrect = Math.min(100, Math.max(5, Number(partial.targetCorrect) || 20));
  }
  if ('targetAccuracy' in partial) {
    next.targetAccuracy = Math.min(100, Math.max(50, Number(partial.targetAccuracy) || 80));
  }
  if ('bonusMinutes' in partial) {
    next.bonusMinutes = Math.min(180, Math.max(5, Number(partial.bonusMinutes) || 15));
  }
  if ('pin' in partial && /^\d{4}$/.test(String(partial.pin))) {
    next.pin = String(partial.pin);
    next.pinChanged = true;
  }
  s.parentSettings = next;
  writeRaw(s);
  return next;
}

export function verifyParentPin(inputPin) {
  return String(inputPin || '') === String(readRaw().parentSettings.pin);
}

export function getTodayReport() {
  const s = readRaw();
  const todayKey = getLocalDateKey();
  return evaluateDayReport(todayKey, s.dailyHistory[todayKey], s.parentSettings);
}

export function getDailyHistoryReports() {
  const s = readRaw();
  const todayKey = getLocalDateKey();
  const keysSet = new Set([todayKey, ...Object.keys(s.dailyHistory || {})]);
  const keys = [...keysSet].sort().reverse().slice(0, MAX_HISTORY_DAYS);
  return keys.map((k) => evaluateDayReport(k, s.dailyHistory[k], s.parentSettings));
}

export function toggleDayBonusClaimed(dateKey = getLocalDateKey()) {
  const s = readRaw();
  const day = normalizeDay(s.dailyHistory[dateKey]);
  day.bonusClaimed = !day.bonusClaimed;
  s.dailyHistory[dateKey] = day;
  writeRaw(s);
  return day.bonusClaimed;
}

export function buildWhatsAppReportMessage(report = getTodayReport()) {
  const s = readRaw();
  const ps = s.parentSettings;
  const mastered = CORE_FACTS.filter((f) => (s.mastery[factKey(f.a, f.b)] || 0) >= 2).length;
  const nameText = ps.childName.trim() ? ps.childName.trim() : 'Anak';
  const statusLine = report.targetMet
    ? `✅ TARGET TERCAPAI! (Boleh dapat bonus +${ps.bonusMinutes} menit di Family Link)`
    : `⏳ Target belum tercapai (Benar: ${report.qualifyingCorrect}/${ps.targetCorrect}, Akurasi: ${report.qualifyingAccuracy}% dari min. ${ps.targetAccuracy}%)`;

  const lines = [
    `*Laporan Harian KaliBagi 15* 📊`,
    `Nama: ${nameText}`,
    `Tanggal: ${report.dateLabel} (${report.dateKey})`,
    ``,
    `Status: ${statusLine}`,
    `• Target mengerjakan soal: ${ps.targetCorrect} soal benar (min. akurasi ${ps.targetAccuracy}%)`,
    `• Soal syarat (${report.minLevelOption.short}): ${report.qualifyingCorrect}/${report.qualifyingAnswered} benar (${report.qualifyingAccuracy}%)`,
    `• Total semua level hari ini: ${report.correct}/${report.answered} benar (${report.accuracy}%)`,
    `• Bintang hari ini: ⭐ +${report.stars} (Total: ${s.stars})`,
    `• Sesi selesai: ${report.sessionsCompleted}`,
    `• 15 Perkalian Inti dikuasai: ${mastered}/${CORE_FACTS.length}`,
    ``,
    `Kode Bukti: *${report.verificationCode}*`
  ];
  return lines.join('\n');
}

export function buildWhatsAppUrl(report = getTodayReport()) {
  const ps = readRaw().parentSettings;
  const text = encodeURIComponent(buildWhatsAppReportMessage(report));
  if (ps.waTargetMode === 'direct') {
    const phone = normalizeWaPhone(ps.parentPhone);
    if (phone) return `https://wa.me/${phone}?text=${text}`;
  }
  // Tanpa nomor -> WA otomatis membuka daftar Kontak & Grup (termasuk Grup Keluarga)
  return `https://wa.me/?text=${text}`;
}

export function recordAnswer({ key, isCorrect, starBonus = 1, level = 'mixed' }) {
  const s = readRaw();
  const todayKey = getLocalDateKey();
  const beforeReport = evaluateDayReport(todayKey, s.dailyHistory[todayKey], s.parentSettings);

  const day = normalizeDay(s.dailyHistory[todayKey]);
  const validLevel = ['easy', 'nine', 'core', 'mixed'].includes(level) ? level : 'mixed';

  s.totalAnswered += 1;
  day.answered += 1;
  day.byLevel[validLevel].a += 1;

  let earnedStars = 0;
  let streakBonus = false;

  if (isCorrect) {
    s.totalCorrect += 1;
    s.streak += 1;
    if (s.streak > s.bestStreak) s.bestStreak = s.streak;

    streakBonus = s.streak % 5 === 0;
    earnedStars = starBonus + (streakBonus ? 1 : 0);
    s.stars += earnedStars;

    day.correct += 1;
    day.byLevel[validLevel].c += 1;
    day.stars += earnedStars;

    if (key) {
      s.mastery[key] = (s.mastery[key] || 0) + 1;
    }
  } else {
    s.streak = 0;
  }

  s.dailyHistory[todayKey] = day;
  writeRaw(s);

  const afterReport = evaluateDayReport(todayKey, day, s.parentSettings);
  const justMetDailyTarget = !beforeReport.targetMet && afterReport.targetMet;

  return { state: s, earnedStars, streakBonus, justMetDailyTarget, todayReport: afterReport };
}

export function recordSessionCompleted() {
  const s = readRaw();
  const todayKey = getLocalDateKey();
  const day = normalizeDay(s.dailyHistory[todayKey]);
  day.sessionsCompleted += 1;
  s.dailyHistory[todayKey] = day;
  writeRaw(s);
  return day.sessionsCompleted;
}

export function addStars(amount) {
  const s = readRaw();
  const todayKey = getLocalDateKey();
  const day = normalizeDay(s.dailyHistory[todayKey]);
  s.stars += amount;
  day.stars += amount;
  s.dailyHistory[todayKey] = day;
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

export function updateGameBest(key, value = 1, mode = 'max') {
  const s = readRaw();
  const prev = s.gameBests?.[key] || 0;
  let isNewBest = false;
  if (mode === 'inc') {
    s.gameBests[key] = prev + value;
    isNewBest = true;
  } else if (mode === 'min') {
    isNewBest = value > 0 && (prev === 0 || value < prev);
    if (isNewBest) s.gameBests[key] = value;
  } else {
    isNewBest = value > prev;
    if (isNewBest) s.gameBests[key] = value;
  }
  if (isNewBest) writeRaw(s);
  return { state: s, isNewBest, best: s.gameBests[key] };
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

export function getAdventureProgress() {
  return readRaw().adventure;
}

export function completeAdventureStage({ stageId, starsEarned = 0, bonusFound = false }) {
  const s = readRaw();
  const prevStars = s.adventure.starsByStage[stageId] || 0;
  if (starsEarned > prevStars) {
    s.adventure.starsByStage[stageId] = starsEarned;
  }
  if (starsEarned > 0 && stageId >= s.adventure.unlockedStage) {
    s.adventure.unlockedStage = stageId + 1;
  }
  let bonusStarsAdded = 0;
  if (bonusFound && !s.adventure.bonusesFound[stageId]) {
    s.adventure.bonusesFound[stageId] = true;
    bonusStarsAdded = 5;
    s.stars += bonusStarsAdded;
    const todayKey = getLocalDateKey();
    const day = normalizeDay(s.dailyHistory[todayKey]);
    day.stars += bonusStarsAdded;
    s.dailyHistory[todayKey] = day;
  }
  writeRaw(s);
  return { adventure: s.adventure, bonusStarsAdded };
}

export function resetProgress({ keepSettings = true } = {}) {
  const current = readRaw();
  const fresh = {
    ...DEFAULT_STATE,
    mastery: {},
    dailyHistory: {},
    gameBests: { ...DEFAULT_GAME_BESTS },
    adventure: { unlockedStage: 1, starsByStage: {}, bonusesFound: {} },
    soundEnabled: current.soundEnabled,
    parentSettings: keepSettings
      ? { ...current.parentSettings }
      : { ...DEFAULT_PARENT_SETTINGS }
  };
  writeRaw(fresh);
  return fresh;
}
