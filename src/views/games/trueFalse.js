import { generateQuestion } from '../../lib/questionGen.js';
import { addStars, recordAnswer, recordSessionCompleted, updateGameBest } from '../../lib/storage.js';
import { renderGameSummary } from './common.js';

const DURATION = 45;

/**
 * Mini-game 1: Benar atau Salah Kilat (45 detik).
 */
export function startTrueFalseGame({ container, ctx, level, category, onExit }) {
  let timeLeft = DURATION;
  let score = 0;
  let wrong = 0;
  let lastKey = null;
  let locked = false;
  let timerId = null;
  let nextTimeoutId = null;
  let current = null;

  function cleanup() {
    if (timerId) clearInterval(timerId);
    if (nextTimeoutId) clearTimeout(nextTimeoutId);
    timerId = null;
    nextTimeoutId = null;
  }

  function nextRound() {
    const q = generateQuestion({ category, level, lastKey });
    lastKey = q.factKey;
    const isTrue = Math.random() < 0.5;
    let shownAnswer = q.answer;
    if (!isTrue) {
      const distractors = q.choices.filter((c) => c !== q.answer);
      shownAnswer = distractors[Math.floor(Math.random() * distractors.length)] ?? q.answer + 1;
    }
    current = { q, isTrue, shownAnswer };
    locked = false;
    render();
  }

  function handlePick(choiceBool) {
    if (locked || timeLeft <= 0) return;
    locked = true;
    const isCorrect = choiceBool === current.isTrue;

    recordAnswer({
      key: current.q.factKey,
      isCorrect,
      starBonus: 1,
      level
    });
    ctx.updateHud(isCorrect);

    const statusEl = container.querySelector('#tf-status');
    const eqEl = container.querySelector('#tf-eq');

    if (isCorrect) {
      score += 1;
      ctx.audio.correct();
      if (eqEl) eqEl.classList.add('is-correct');
      if (statusEl) {
        statusEl.textContent = current.isTrue
          ? `Benar! ${current.q.shortPrompt} = ${current.q.answer}`
          : `Jeli! Yang benar ${current.q.shortPrompt} = ${current.q.answer}`;
        statusEl.className = 'tf-status ok';
      }
    } else {
      wrong += 1;
      ctx.audio.wrong();
      if (eqEl) eqEl.classList.add('is-wrong', 'shake');
      if (statusEl) {
        statusEl.textContent = `Ups! ${current.q.shortPrompt} = ${current.q.answer}`;
        statusEl.className = 'tf-status nope';
      }
    }

    nextTimeoutId = setTimeout(nextRound, 550);
  }

  function finish() {
    cleanup();
    ctx.setNavLocked?.(false);
    recordSessionCompleted();
    if (score >= 5) {
      addStars(2);
      ctx.updateHud(true);
    }
    const { isNewBest, best } = updateGameBest('trueFalse', score, 'max');
    if (isNewBest && score > 0) {
      ctx.audio.win();
      ctx.launchConfetti(28);
    }

    renderGameSummary(container, {
      emoji: isNewBest && score > 0 ? '🏆' : '⚡',
      title: isNewBest && score > 0 ? 'Rekor Benar/Salah Baru!' : 'Waktu Habis!',
      subtitle: score >= 5 ? 'Kamu dapat bonus +2 bintang!' : 'Ayo main lagi supaya makin jeli!',
      metrics: [
        { value: score, label: 'Benar', color: 'var(--mint-700)' },
        { value: wrong, label: 'Salah', color: 'var(--rose-500)' },
        { value: best, label: 'Rekor Terbaik', color: 'var(--amber-600)' }
      ],
      onAgain: () => {
        ctx.audio.tap();
        ctx.setNavLocked?.(true);
        timeLeft = DURATION;
        score = 0;
        wrong = 0;
        startTimer();
        nextRound();
      },
      onMenu: () => {
        ctx.audio.tap();
        onExit();
      }
    });
  }

  function startTimer() {
    timerId = setInterval(() => {
      timeLeft -= 1;
      const timerEl = container.querySelector('#tf-timer');
      if (timerEl) {
        timerEl.textContent = `⏱️ ${timeLeft}d`;
        if (timeLeft <= 10) timerEl.classList.add('is-danger');
      }
      if (timeLeft <= 0) {
        finish();
      }
    }, 1000);
  }

  function render() {
    const { q, shownAnswer } = current;
    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-tf-exit">← Menu Game</button>
        <span class="timer-pill ${timeLeft <= 10 ? 'is-danger' : ''}" id="tf-timer">⏱️ ${timeLeft}d</span>
        <span class="badge badge-mint tabular">✓ ${score}</span>
      </div>

      <section class="question-card">
        <div class="question-meta">
          <span class="badge badge-sky">⚡ Benar atau Salah?</span>
        </div>
        <h1 class="question-prompt tf-equation" id="tf-eq">${q.shortPrompt} = ${shownAnswer}</h1>
        <p class="tf-status" id="tf-status">Apakah hitungan di atas benar?</p>

        <div class="tf-actions">
          <button type="button" class="tf-btn tf-btn-true" id="btn-tf-true">
            <span>✅</span>
            <strong>BENAR</strong>
          </button>
          <button type="button" class="tf-btn tf-btn-false" id="btn-tf-false">
            <span>❌</span>
            <strong>SALAH</strong>
          </button>
        </div>
      </section>
    `;

    container.querySelector('#btn-tf-exit').addEventListener('click', () => {
      ctx.audio.tap();
      cleanup();
      onExit();
    });
    container.querySelector('#btn-tf-true').addEventListener('click', () => handlePick(true));
    container.querySelector('#btn-tf-false').addEventListener('click', () => handlePick(false));
  }

  ctx.audio.tap();
  ctx.setNavLocked?.(true);
  startTimer();
  nextRound();

  return cleanup;
}
