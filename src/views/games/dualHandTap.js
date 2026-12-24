import { addStars, recordSessionCompleted, updateGameBest } from '../../lib/storage.js';
import { renderGameSummary } from './common.js';

const DURATION = 40;
const GAME_LOCK_MSG = '🔒 Menu terkunci selama mini-game. Tekan ← Keluar untuk kembali.';

/**
 * Mini-game Asah Otak 5: Koordinasi Dua Tangan (Bilateral Brain Gym).
 */
export function startDualHandGame({ container, ctx, onExit }) {
  let timeLeft = DURATION;
  let pairs = 0;
  let leftTarget = 0;
  let rightTarget = 0;
  let leftDone = false;
  let rightDone = false;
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

  function nextPair() {
    leftTarget = Math.floor(Math.random() * 4);
    rightTarget = Math.floor(Math.random() * 4);
    leftDone = false;
    rightDone = false;
    render();
  }

  function handleSideTap(side, idx) {
    if (timeLeft <= 0) return;

    if (side === 'left') {
      if (leftDone) return;
      if (idx === leftTarget) {
        leftDone = true;
        ctx.audio.tap();
      } else {
        ctx.audio.wrong();
        return;
      }
    } else {
      if (rightDone) return;
      if (idx === rightTarget) {
        rightDone = true;
        ctx.audio.tap();
      } else {
        ctx.audio.wrong();
        return;
      }
    }

    if (leftDone && rightDone) {
      pairs += 1;
      ctx.audio.correct();
      render();
      nextTimeoutId = setTimeout(() => {
        if (timeLeft > 0) nextPair();
      }, 180);
    } else {
      render();
    }
  }

  function finish() {
    cleanup();
    ctx.setNavLocked?.(false);
    recordSessionCompleted();

    const bonusStars = pairs >= 15 ? 4 : pairs >= 8 ? 2 : 1;
    addStars(bonusStars);
    ctx.updateHud(true);

    const { isNewBest, best } = updateGameBest('dualTap', pairs, 'max');
    if (pairs > 0) {
      ctx.audio.win();
      ctx.launchConfetti(isNewBest ? 30 : 16);
    }

    renderGameSummary(container, {
      emoji: isNewBest && pairs > 0 ? '🏆' : '👐',
      title: isNewBest && pairs > 0 ? 'Rekor Koordinasi Baru!' : 'Waktu Habis!',
      subtitle: `Tangan kiri & kananmu makin kompak! Bonus +${bonusStars} bintang.`,
      metrics: [
        { value: pairs, label: 'Pasang Selesai', color: 'var(--mint-700)' },
        { value: `+${bonusStars} ⭐`, label: 'Bintang', color: 'var(--amber-600)' },
        { value: best, label: 'Rekor Terbaik', color: 'var(--sky-700)' }
      ],
      onAgain: startRun,
      onMenu: () => {
        ctx.audio.tap();
        onExit();
      }
    });
  }

  function renderSideGrid(side, targetIdx, isDone) {
    return `
      <div class="dual-side ${side === 'left' ? 'is-left' : 'is-right'}">
        <div class="dual-side-label">${side === 'left' ? '🤚 Tangan Kiri' : '✋ Tangan Kanan'}</div>
        <div class="dual-pad-grid">
          ${[0, 1, 2, 3]
            .map((idx) => {
              const isTarget = idx === targetIdx;
              const cls = [
                'dual-pad',
                isTarget && !isDone ? 'is-target' : '',
                isTarget && isDone ? 'is-done' : ''
              ]
                .filter(Boolean)
                .join(' ');
              return `
                <button
                  type="button"
                  class="${cls}"
                  data-dual-side="${side}"
                  data-dual-idx="${idx}"
                >${isTarget ? (isDone ? '✓' : '⭐') : ''}</button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  function render() {
    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-dual-exit">← Keluar</button>
        <span class="timer-pill ${timeLeft <= 10 ? 'is-danger' : ''}" id="dual-timer">⏱️ ${timeLeft}d</span>
        <span class="badge badge-mint tabular">✓ ${pairs} Pasang</span>
      </div>

      <section class="card">
        <div class="brain-game-head">
          <span class="badge badge-sky">👐 Koordinasi Dua Tangan</span>
          <span class="brain-hint">Tap bintang di sisi kiri &amp; kanan bersama-sama!</span>
        </div>

        <div class="dual-arena">
          ${renderSideGrid('left', leftTarget, leftDone)}
          ${renderSideGrid('right', rightTarget, rightDone)}
        </div>
      </section>
    `;

    container.querySelector('#btn-dual-exit').addEventListener('click', () => {
      ctx.audio.tap();
      cleanup();
      ctx.setNavLocked?.(false);
      onExit();
    });

    container.querySelectorAll('[data-dual-side]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        handleSideTap(btn.dataset.dualSide, Number(btn.dataset.dualIdx));
      });
    });
  }

  function startRun() {
    cleanup();
    ctx.audio.tap();
    ctx.setNavLocked?.(true, GAME_LOCK_MSG);
    timeLeft = DURATION;
    pairs = 0;
    timerId = setInterval(() => {
      timeLeft -= 1;
      const el = container.querySelector('#dual-timer');
      if (el) {
        el.textContent = `⏱️ ${timeLeft}d`;
        if (timeLeft <= 10) el.classList.add('is-danger');
      }
      if (timeLeft <= 5 && timeLeft > 0) ctx.audio.tick();
      if (timeLeft <= 0) finish();
    }, 1000);
    nextPair();
  }

  startRun();
  return cleanup;
}
