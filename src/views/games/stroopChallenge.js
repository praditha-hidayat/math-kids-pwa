import { addStars, recordSessionCompleted, updateGameBest } from '../../lib/storage.js';
import { renderGameSummary } from './common.js';

const DURATION = 45;
const GAME_LOCK_MSG = '🔒 Menu terkunci selama mini-game. Tekan ← Keluar untuk kembali.';

const COLORS = [
  { id: 'red', label: 'MERAH', hex: '#ef4444' },
  { id: 'blue', label: 'BIRU', hex: '#2563eb' },
  { id: 'green', label: 'HIJAU', hex: '#10b981' },
  { id: 'amber', label: 'KUNING', hex: '#f59e0b' }
];

/**
 * Mini-game Asah Otak 2: Tantangan Stroop (Warna vs Kata).
 */
export function startStroopGame({ container, ctx, onExit }) {
  let timeLeft = DURATION;
  let score = 0;
  let wrong = 0;
  let locked = false;
  let current = null;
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

  function nextRound() {
    const wordObj = COLORS[Math.floor(Math.random() * COLORS.length)];
    const otherColors = COLORS.filter((c) => c.id !== wordObj.id);
    const inkObj = otherColors[Math.floor(Math.random() * otherColors.length)];
    current = { wordObj, inkObj };
    locked = false;
    render();
  }

  function handlePick(colorId, btnEl) {
    if (locked || timeLeft <= 0) return;
    locked = true;
    const isCorrect = colorId === current.inkObj.id;

    const statusEl = container.querySelector('#stroop-status');
    if (isCorrect) {
      score += 1;
      ctx.audio.correct();
      btnEl.classList.add('is-correct');
      if (statusEl) {
        statusEl.textContent = `Jeli! Warnanya memang ${current.inkObj.label}.`;
        statusEl.className = 'tf-status ok';
      }
    } else {
      wrong += 1;
      ctx.audio.wrong();
      btnEl.classList.add('is-wrong', 'shake');
      if (statusEl) {
        statusEl.textContent = `Ups! Warna tulisannya ${current.inkObj.label}.`;
        statusEl.className = 'tf-status nope';
      }
    }

    nextTimeoutId = setTimeout(() => {
      if (timeLeft > 0) nextRound();
    }, isCorrect ? 320 : 650);
  }

  function finish() {
    cleanup();
    ctx.setNavLocked?.(false);
    recordSessionCompleted();

    const bonusStars = score >= 12 ? 4 : score >= 5 ? 2 : 1;
    addStars(bonusStars);
    ctx.updateHud(true);

    const { isNewBest, best } = updateGameBest('stroop', score, 'max');
    if (score > 0) {
      ctx.audio.win();
      ctx.launchConfetti(isNewBest ? 30 : 16);
    }

    renderGameSummary(container, {
      emoji: isNewBest && score > 0 ? '🏆' : '🎨',
      title: isNewBest && score > 0 ? 'Rekor Stroop Baru!' : 'Waktu Habis!',
      subtitle: `Kamu fokus memilih warna tulisan! Bonus +${bonusStars} bintang.`,
      metrics: [
        { value: score, label: 'Benar', color: 'var(--mint-700)' },
        { value: wrong, label: 'Salah', color: 'var(--rose-500)' },
        { value: best, label: 'Rekor Terbaik', color: 'var(--amber-600)' }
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
        <button type="button" class="btn btn-ghost btn-sm" id="btn-stroop-exit">← Keluar</button>
        <span class="timer-pill ${timeLeft <= 10 ? 'is-danger' : ''}" id="stroop-timer">⏱️ ${timeLeft}d</span>
        <span class="badge badge-mint tabular">✓ ${score}</span>
      </div>

      <section class="question-card">
        <div class="question-meta">
          <span class="badge badge-sky">🎨 Pilih WARNA TULISANNYA!</span>
        </div>
        <div class="stroop-word" style="color: ${current.inkObj.hex};">
          ${current.wordObj.label}
        </div>
        <p class="tf-status" id="stroop-status">Jangan terkecoh bacaannya ya!</p>

        <div class="stroop-grid">
          ${COLORS.map(
            (c) => `
            <button
              type="button"
              class="stroop-btn"
              data-color-id="${c.id}"
              style="--swatch: ${c.hex};"
            >
              <span class="stroop-dot" style="background: ${c.hex};"></span>
              <span>${c.label}</span>
            </button>
          `
          ).join('')}
        </div>
      </section>
    `;

    container.querySelector('#btn-stroop-exit').addEventListener('click', () => {
      ctx.audio.tap();
      cleanup();
      ctx.setNavLocked?.(false);
      onExit();
    });

    container.querySelectorAll('[data-color-id]').forEach((btn) => {
      btn.addEventListener('click', () => handlePick(btn.dataset.colorId, btn));
    });
  }

  function startRun() {
    cleanup();
    ctx.audio.tap();
    ctx.setNavLocked?.(true, GAME_LOCK_MSG);
    timeLeft = DURATION;
    score = 0;
    wrong = 0;
    timerId = setInterval(() => {
      timeLeft -= 1;
      const el = container.querySelector('#stroop-timer');
      if (el) {
        el.textContent = `⏱️ ${timeLeft}d`;
        if (timeLeft <= 10) el.classList.add('is-danger');
      }
      if (timeLeft <= 5 && timeLeft > 0) ctx.audio.tick();
      if (timeLeft <= 0) finish();
    }, 1000);
    nextRound();
  }

  startRun();
  return cleanup;
}
