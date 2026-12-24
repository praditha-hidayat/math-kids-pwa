import { buildAllLevelPairs, classifyPair, CORE_FACTS, factKey } from '../data/coreFacts.js';

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Buat 4 pilihan ganda yang masuk akal (tanpa duplikat dan tidak negatif).
 */
export function buildChoices(correct, op, a, b) {
  const choices = new Set([correct]);

  const candidates = [];
  if (op === 'mul') {
    candidates.push(
      correct + a,
      correct - a,
      correct + b,
      correct - b,
      (a + 1) * b,
      (a - 1) * b,
      a * (b + 1),
      a * (b - 1),
      correct + 10,
      correct - 10,
      correct + 2,
      correct - 2
    );
  } else {
    candidates.push(
      correct + 1,
      correct - 1,
      correct + 2,
      correct - 2,
      correct + 3,
      correct - 3,
      b
    );
  }

  for (const val of shuffle(candidates)) {
    if (choices.size >= 4) break;
    if (Number.isInteger(val) && val > 0 && val !== correct) {
      choices.add(val);
    }
  }

  let offset = 1;
  while (choices.size < 4) {
    if (correct + offset > 0) choices.add(correct + offset);
    offset++;
  }

  return shuffle([...choices]);
}

function pickPair(level, lastKey) {
  let pool;
  if (level === 'mixed') {
    // Give extra weight to the 15 core facts so kids master them faster
    const roll = Math.random();
    if (roll < 0.5) pool = buildAllLevelPairs('core');
    else if (roll < 0.72) pool = buildAllLevelPairs('nine');
    else pool = buildAllLevelPairs('easy');
  } else {
    pool = buildAllLevelPairs(level);
  }

  let pair = pool[randInt(0, pool.length - 1)];
  let tries = 0;
  while (factKey(pair.a, pair.b) === lastKey && tries < 8) {
    pair = pool[randInt(0, pool.length - 1)];
    tries++;
  }
  return pair;
}

/**
 * Buat satu objek soal perkalian atau pembagian.
 * @param {Object} opts
 * @param {'mul'|'div'|'mixed'} opts.category
 * @param {'easy'|'nine'|'core'|'mixed'} opts.level
 * @param {string|null} opts.lastKey
 */
export function generateQuestion({ category = 'mixed', level = 'core', lastKey = null } = {}) {
  const { a, b } = pickPair(level, lastKey);
  const product = a * b;
  const op = category === 'mixed' ? (Math.random() < 0.5 ? 'mul' : 'div') : category;
  const info = classifyPair(a, b);
  const key = factKey(a, b);

  if (op === 'mul') {
    return {
      op: 'mul',
      a,
      b,
      factorA: a,
      factorB: b,
      product,
      answer: product,
      prompt: `${a} × ${b} = ?`,
      shortPrompt: `${a} × ${b}`,
      factKey: key,
      categoryLabel: info.label,
      badgeClass: info.badgeClass,
      choices: buildChoices(product, 'mul', a, b)
    };
  }

  // Division: product ÷ divisor = quotient (fact family!)
  const swapDiv = Math.random() < 0.5;
  const divisor = swapDiv ? b : a;
  const quotient = swapDiv ? a : b;

  return {
    op: 'div',
    a: product,
    b: divisor,
    factorA: a,
    factorB: b,
    product,
    answer: quotient,
    prompt: `${product} ÷ ${divisor} = ?`,
    shortPrompt: `${product} ÷ ${divisor}`,
    factKey: key,
    categoryLabel: `Kebalikan • ${info.label}`,
    badgeClass: 'badge-mint',
    choices: buildChoices(quotient, 'div', product, divisor)
  };
}

export function generateSession(opts, count = 10) {
  if (opts?.category === 'warmup') {
    return generateWarmupSession(count);
  }
  const questions = [];
  let lastKey = null;
  const baseLevel = opts?.level || 'easy';

  for (let i = 0; i < count; i++) {
    let stepLevel = baseLevel;
    // Kurikulum bertahap untuk mode campuran: mudah (1,2,5,10) -> trik 9 -> 15 inti (3,4,6,7,8)
    if (baseLevel === 'mixed') {
      const ratio = i / Math.max(1, count);
      if (ratio < 0.3) stepLevel = 'easy';
      else if (ratio < 0.5) stepLevel = 'nine';
      else stepLevel = 'core';
    }
    const q = generateQuestion({ ...opts, level: stepLevel, lastKey });
    questions.push(q);
    lastKey = q.factKey;
  }
  return questions;
}

/**
 * Generator soal Pemanasan (+ & -) sebagai fondasi perkalian & pembagian.
 */
export function generateWarmupQuestion(kind = 'double', lastKey = null) {
  let a = 0;
  let b = 0;
  let op = 'add';
  let label = 'Pemanasan • Ganda';
  let badgeClass = 'badge-sky';

  for (let tries = 0; tries < 10; tries++) {
    if (kind === 'double') {
      a = randInt(4, 16);
      b = a;
      op = 'add';
      label = 'Pemanasan • Ganda (×2)';
      badgeClass = 'badge-sky';
    } else if (kind === 'bridge') {
      const bases = [16, 18, 24, 27, 28, 32, 35, 36, 42, 45, 48, 54, 56];
      a = bases[randInt(0, bases.length - 1)];
      b = randInt(4, 9);
      op = 'add';
      label = 'Pemanasan • Tambah Lompat';
      badgeClass = 'badge-mint';
    } else {
      const tens = randInt(2, 9);
      a = tens * 10;
      b = tens;
      op = 'sub';
      label = 'Pemanasan • Kurang Puluhan';
      badgeClass = 'badge-amber';
    }
    if (`${op}:${a}:${b}` !== lastKey) break;
  }

  const answer = op === 'add' ? a + b : a - b;
  const symbol = op === 'add' ? '+' : '−';

  return {
    op,
    warmupKind: kind,
    a,
    b,
    factorA: a,
    factorB: b,
    product: answer,
    answer,
    prompt: `${a} ${symbol} ${b} = ?`,
    shortPrompt: `${a} ${symbol} ${b}`,
    factKey: `${op}:${a}:${b}`,
    categoryLabel: label,
    badgeClass,
    choices: buildChoices(answer, 'div', a, b)
  };
}

export function generateWarmupSession(count = 10) {
  const kinds = ['double', 'double', 'double', 'bridge', 'bridge', 'bridge', 'sub10', 'sub10', 'double', 'sub10'];
  const questions = [];
  let lastKey = null;
  for (let i = 0; i < count; i++) {
    const kind = kinds[i % kinds.length];
    const q = generateWarmupQuestion(kind, lastKey);
    questions.push(q);
    lastKey = q.factKey;
  }
  return questions;
}

/**
 * Buat 6 pasang kartu unik untuk mini-game Matching (soal & jawaban berbeda nilai!).
 */
export function generateMatchingDeck({ category = 'mixed', level = 'core', pairCount = 6 } = {}) {
  const selected = [];
  const usedAnswers = new Set();
  const usedKeys = new Set();

  // If core, shuffle core facts for maximum learning variety
  const corePool = level === 'core' ? shuffle(CORE_FACTS) : null;
  let coreIdx = 0;

  let guard = 0;
  while (selected.length < pairCount && guard < 120) {
    guard++;
    let q;
    if (corePool && coreIdx < corePool.length && category === 'mul') {
      const f = corePool[coreIdx++];
      const flipped = Math.random() < 0.5;
      const a = flipped ? f.b : f.a;
      const b = flipped ? f.a : f.b;
      q = {
        op: 'mul',
        shortPrompt: `${a} × ${b}`,
        answer: f.product,
        factKey: factKey(a, b)
      };
    } else {
      q = generateQuestion({ category, level });
    }

    if (usedAnswers.has(q.answer) || usedKeys.has(q.factKey)) continue;
    usedAnswers.add(q.answer);
    usedKeys.add(q.factKey);
    selected.push(q);
  }

  const cards = [];
  selected.forEach((item, idx) => {
    const pairId = `p-${idx}`;
    cards.push({
      id: `${pairId}-q`,
      pairId,
      kind: 'question',
      label: item.op === 'div' ? 'Bagi' : 'Kali',
      text: item.shortPrompt,
      factKey: item.factKey
    });
    cards.push({
      id: `${pairId}-a`,
      pairId,
      kind: 'answer',
      label: 'Hasil',
      text: String(item.answer),
      factKey: item.factKey
    });
  });

  return shuffle(cards);
}
