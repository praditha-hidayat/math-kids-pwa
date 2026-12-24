import { generateQuestion } from '../../lib/questionGen.js';
import {
  getState,
  recordAnswer,
  recordSessionCompleted,
  updateSpeedBest
} from '../../lib/storage.js';
import { renderGameSummary } from './common.js';

const SPEED_DURATION = 60;
const GAME_LOCK_MSG = '🔒 Menu terkunci selama mini-game. Tekan ← Keluar untuk kembali.';

/**
 * Mini-game Speed Quiz 60 Detik.
 */
export function startSpeedQuizGame({ container, ctx, level, category, onExit }) {
  let timeLeft = SPEED_DURATION;
  let score = 0;
  let wrong = 0;
  let q = null;
  let lastKey = null;
  let locked = false;
  let timerId = null;
  let nextTimeoutId = null;

  function cleanup() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (nextTimeoutId) {
      clearTimeout(nextTimeoutId);
      nextTimeoutId = null;
    }
  }

  function updateTimerUI() {
    const val = container.querySelector('#speed-timer-val');
    const bar = container.querySelector('#speed-timer-fill');
    if (val) {
      val.textContent = `${timeLeft}d`;
      val.classList.toggle('urgent', timeLeft <= 10);
    }
    if (bar) {
      bar.style.width = `${Math.max(0, (timeLeft / SPEED_DURATION) * 100)}%`;
    }
  }

  function handlePick(choice, btnEl) {
    if (locked || timeLeft <= 0) return;
    locked = true;
    const isCorrect = choice === q.answer;

    const { justMetDailyTarget } = recordAnswer({
      key: q.factKey,
      isCorrect,
      starBonus: 1,
      level
    });
    ctx.updateHud(isCorrect);
    if (justMetDailyTarget) {
      ctx.launchConfetti(36);
      ctx.showToast('🎉 Target harian tercapai! Siap kirim laporan ke WA!');
    }

    if (isCorrect) {
      score += 1;
      btnEl.classList.add('is-correct');
      ctx.audio.correct();
    } else {
      wrong += 1;
      btnEl.classList.add('is-wrong');
      ctx.audio.wrong();
      container.querySelectorAll('[data-speed-choice]').forEach((el) => {
        if (Number(el.dataset.speedChoice) === q.answer) {
          el.classList.add('is-correct');
        }
      });
    }

    nextTimeoutId = setTimeout(() => {
      if (timeLeft <= 0) return;
      q = generateQuestion({ category, level, lastKey });
      lastKey = q.factKey;
      locked = false;
      render();
    }, isCorrect ? 220 : 650);
  }

  function finish() {
    cleanup();
    ctx.setNavLocked?.(false);
    recordSessionCompleted();
    const { isNewBest } = updateSpeedBest(score);
    const state = getState();
    if (score > 0) {
      ctx.audio.win();
      ctx.launchConfetti(isNewBest ? 36 : 18);
    }

    renderGameSummary(container, {
      emoji: isNewBest ? '👑' : '⚡',
      title: isNewBest ? 'Rekor Baru!' : 'Waktu Habis!',
      subtitle: 'Keren! Kamu berhasil menjawab cepat dalam 60 detik.',
      metrics: [
        { value: score, label: 'Benar', color: 'var(--mint-700)' },
        { value: wrong, label: 'Salah', color: 'var(--berry-600)' },
        { value: state.speedBestScore, label: 'Rekor Terbaik', color: 'var(--amber-600)' }
      ],
      onAgain: startRun,
      onMenu: () => {
        ctx.audio.tap();
        onExit();
      }
    });
  }

  function render() {
    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-speed-exit">← Keluar</button>
        <span class="badge badge-mint tabular">✓ ${score} Benar</span>
        <span class="badge badge-berry tabular">✕ ${wrong}</span>
      </div>

      <div class="timer-bar-wrap">
        <div class="timer-label-row">
          <span>⏱️ Sisa Waktu</span>
          <span class="timer-value ${timeLeft <= 10 ? 'urgent' : ''}" id="speed-timer-val">${timeLeft}d</span>
        </div>
        <div class="progress-track progress-track-light">
          <div class="timer-fill" id="speed-timer-fill" style="width: ${(timeLeft / SPEED_DURATION) * 100}%"></div>
        </div>
      </div>

      <section class="question-card">
        <div class="question-meta">
          <span class="badge ${q.badgeClass}">${q.categoryLabel}</span>
        </div>
        <h1 class="question-prompt ${q.op === 'div' ? 'op-div' : ''}">${q.prompt}</h1>
        <div class="answers-grid">
          ${q.choices
            .map(
              (c) => `<button type="button" class="answer-btn" data-speed-choice="${c}">${c}</button>`
            )
            .join('')}
        </div>
      </section>
    `;

    container.querySelector('#btn-speed-exit').addEventListener('click', () => {
      ctx.audio.tap();
      cleanup();
      ctx.setNavLocked?.(false);
      onExit();
    });
    container.querySelectorAll('[data-speed-choice]').forEach((btn) => {
      btn.addEventListener('click', () => handlePick(Number(btn.dataset.speedChoice), btn));
    });
  }

  function startRun() {
    cleanup();
    ctx.audio.tap();
    ctx.setNavLocked?.(true, GAME_LOCK_MSG);
    timeLeft = SPEED_DURATION;
    score = 0;
    wrong = 0;
    locked = false;
    lastKey = null;
    q = generateQuestion({ category, level, lastKey: null });
    lastKey = q.factKey;
    render();

    timerId = setInterval(() => {
      timeLeft -= 1;
      if (timeLeft <= 5 && timeLeft > 0) {
        ctx.audio.tick();
      }
      if (timeLeft <= 0) {
        finish();
      } else {
        updateTimerUI();
      }
    }, 1000);
  }

  startRun();
  return cleanup;
}
