import { buildChoices, generateQuestion } from '../../lib/questionGen.js';
import { addStars, recordAnswer, recordSessionCompleted, updateGameBest } from '../../lib/storage.js';
import { renderGameSummary } from './common.js';

const TOTAL_ROUNDS = 10;

function makeMissingQuestion({ category, level, lastKey }) {
  const q = generateQuestion({ category, level, lastKey });
  if (q.op === 'mul') {
    const hideFirst = Math.random() < 0.5;
    const missing = hideFirst ? q.a : q.b;
    const prompt = hideFirst ? `? × ${q.b} = ${q.product}` : `${q.a} × ? = ${q.product}`;
    return {
      ...q,
      prompt,
      answer: missing,
      choices: buildChoices(missing, 'div', q.product, hideFirst ? q.b : q.a)
    };
  }

  // Division: product ÷ divisor = quotient
  const hideDividend = Math.random() < 0.45;
  if (hideDividend) {
    return {
      ...q,
      prompt: `? ÷ ${q.b} = ${q.answer}`,
      answer: q.product,
      choices: buildChoices(q.product, 'mul', q.b, q.answer)
    };
  }

  return {
    ...q,
    prompt: `${q.product} ÷ ? = ${q.answer}`,
    answer: q.b,
    choices: buildChoices(q.b, 'div', q.product, q.answer)
  };
}

/**
 * Mini-game 2: Tebak Angka Hilang (10 soal).
 */
export function startMissingNumberGame({ container, ctx, level, category, onExit }) {
  let round = 0;
  let score = 0;
  let lastKey = null;
  let answered = false;
  let selectedVal = null;
  let current = null;
  let nextTimeoutId = null;

  function cleanup() {
    if (nextTimeoutId) clearTimeout(nextTimeoutId);
    nextTimeoutId = null;
  }

  function nextRound() {
    if (round >= TOTAL_ROUNDS) {
      finish();
      return;
    }
    current = makeMissingQuestion({ category, level, lastKey });
    lastKey = current.factKey;
    answered = false;
    selectedVal = null;
    render();
  }

  function handleAnswer(val) {
    if (answered) return;
    answered = true;
    selectedVal = val;
    const isCorrect = val === current.answer;

    recordAnswer({ key: current.factKey, isCorrect, starBonus: 1, level });
    ctx.updateHud(isCorrect);

    if (isCorrect) {
      score += 1;
      ctx.audio.correct();
    } else {
      ctx.audio.wrong();
    }

    render();
    round += 1;
    nextTimeoutId = setTimeout(nextRound, isCorrect ? 650 : 1200);
  }

  function finish() {
    cleanup();
    ctx.setNavLocked?.(false);
    recordSessionCompleted();
    if (score >= 7) {
      addStars(2);
      ctx.updateHud(true);
    }
    const { isNewBest, best } = updateGameBest('missing', score, 'max');
    if (score >= 8) {
      ctx.audio.win();
      ctx.launchConfetti(28);
    }

    renderGameSummary(container, {
      emoji: isNewBest && score > 0 ? '🏆' : '🧩',
      title: score >= 8 ? 'Detektif Angka Hebat!' : 'Selesai!',
      subtitle: score >= 7 ? 'Keren! Kamu dapat bonus +2 bintang!' : 'Terus berlatih supaya makin cepat menebak!',
      metrics: [
        { value: `${score}/${TOTAL_ROUNDS}`, label: 'Benar', color: 'var(--mint-700)' },
        { value: `${Math.round((score / TOTAL_ROUNDS) * 100)}%`, label: 'Akurasi', color: 'var(--sky-700)' },
        { value: best, label: 'Rekor Terbaik', color: 'var(--amber-600)' }
      ],
      onAgain: () => {
        ctx.audio.tap();
        ctx.setNavLocked?.(true);
        round = 0;
        score = 0;
        nextRound();
      },
      onMenu: () => {
        ctx.audio.tap();
        onExit();
      }
    });
  }

  function render() {
    const pct = Math.round((round / TOTAL_ROUNDS) * 100);
    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-miss-exit">← Menu Game</button>
        <span class="badge badge-sky tabular">Soal ${round + 1} / ${TOTAL_ROUNDS}</span>
        <span class="badge badge-mint tabular">✓ ${score}</span>
      </div>
      <div class="progress-track progress-track-light" style="margin-bottom: 14px;">
        <div class="progress-fill progress-fill-sky" style="width: ${pct}%"></div>
      </div>

      <section class="question-card">
        <div class="question-meta">
          <span class="badge badge-amber">🧩 Tebak Angka Hilang</span>
        </div>
        <h1 class="question-prompt">${current.prompt}</h1>
        <div class="answers-grid">
          ${current.choices
            .map((val) => {
              let cls = 'answer-btn';
              if (answered) {
                if (val === current.answer) cls += ' is-correct';
                else if (val === selectedVal) cls += ' is-wrong';
                else cls += ' is-muted';
              }
              return `<button type="button" class="${cls}" data-val="${val}" ${answered ? 'disabled' : ''}>${val}</button>`;
            })
            .join('')}
        </div>
      </section>
    `;

    container.querySelector('#btn-miss-exit').addEventListener('click', () => {
      ctx.audio.tap();
      cleanup();
      onExit();
    });
    container.querySelectorAll('[data-val]').forEach((btn) => {
      btn.addEventListener('click', () => handleAnswer(Number(btn.dataset.val)));
    });
  }

  ctx.audio.tap();
  ctx.setNavLocked?.(true);
  nextRound();

  return cleanup;
}
