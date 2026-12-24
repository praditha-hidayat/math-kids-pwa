import { addStars, recordSessionCompleted, updateGameBest } from '../../lib/storage.js';
import { renderGameSummary } from './common.js';

const GAME_LOCK_MSG = '🔒 Menu terkunci selama mini-game. Tekan ← Keluar untuk kembali.';
const GRID_SIZE = 16; // 4x4

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Mini-game Asah Otak 1: Tabel Schulte 4x4 (Fokus Murni & Bonus Kelipatan).
 */
export function startSchulteGame({ container, ctx, mode = 'pure', onExit }) {
  let stepIndex = 0;
  let mistakes = 0;
  let mult = 3;
  let orderedTargets = [];
  let cells = [];
  let startTime = 0;
  let elapsedMs = 0;
  let rafTimerId = null;
  let wrongCellId = null;
  let wrongTimeoutId = null;

  function cleanup() {
    if (rafTimerId) {
      clearInterval(rafTimerId);
      rafTimerId = null;
    }
    if (wrongTimeoutId) {
      clearTimeout(wrongTimeoutId);
      wrongTimeoutId = null;
    }
  }

  function formatSec(ms) {
    return `${(ms / 1000).toFixed(1)}d`;
  }

  function updateClock() {
    if (!startTime) return;
    elapsedMs = Date.now() - startTime;
    const el = container.querySelector('#schulte-clock');
    if (el) el.textContent = `⏱️ ${formatSec(elapsedMs)}`;
  }

  function handleCellTap(val) {
    if (stepIndex >= orderedTargets.length) return;
    const expected = orderedTargets[stepIndex];

    if (val === expected) {
      ctx.audio.tap();
      stepIndex += 1;
      wrongCellId = null;

      if (stepIndex >= orderedTargets.length) {
        finish();
      } else {
        render();
      }
    } else {
      mistakes += 1;
      ctx.audio.wrong();
      wrongCellId = val;
      render();
      if (wrongTimeoutId) clearTimeout(wrongTimeoutId);
      wrongTimeoutId = setTimeout(() => {
        wrongCellId = null;
        const el = container.querySelector(`[data-schulte-val="${val}"]`);
        if (el) el.classList.remove('is-wrong');
      }, 320);
    }
  }

  function finish() {
    cleanup();
    elapsedMs = Date.now() - startTime;
    ctx.setNavLocked?.(false);
    recordSessionCompleted();

    const bonusStars = mistakes <= 2 ? 4 : 3;
    addStars(bonusStars);
    ctx.updateHud(true);

    const { isNewBest, best } = updateGameBest('schulteBestMs', elapsedMs, 'min');
    ctx.audio.win();
    ctx.launchConfetti(isNewBest ? 32 : 18);

    renderGameSummary(container, {
      emoji: isNewBest ? '🏆' : '🎯',
      title: isNewBest ? 'Rekor Kecepatan Baru!' : 'Tabel Schulte Selesai!',
      subtitle: `Fokus matamu keren! Kamu mendapat +${bonusStars} bintang.`,
      metrics: [
        { value: formatSec(elapsedMs), label: 'Waktumu', color: 'var(--sky-700)' },
        { value: mistakes, label: 'Salah Tap', color: 'var(--berry-600)' },
        { value: best ? formatSec(best) : formatSec(elapsedMs), label: 'Rekor Tercepat', color: 'var(--mint-700)' }
      ],
      onAgain: startRun,
      onMenu: () => {
        ctx.audio.tap();
        onExit();
      }
    });
  }

  function render() {
    const nextVal = orderedTargets[stepIndex];
    const modeLabel =
      mode === 'math' ? `🔢 Mode Kelipatan ×${mult}` : '👁️ Mode Fokus Murni (1–16)';

    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-schulte-exit">← Keluar</button>
        <span class="badge badge-sky tabular">Cari: <strong>${nextVal}</strong></span>
        <span class="timer-pill" id="schulte-clock">⏱️ ${formatSec(elapsedMs)}</span>
      </div>

      <section class="card">
        <div class="brain-game-head">
          <span class="badge badge-mint">${modeLabel}</span>
          <span class="brain-hint">Arahkan pandangan ke tengah kotak, lalu tap angka berurutan!</span>
        </div>

        <div class="schulte-grid">
          ${cells
            .map((val) => {
              const idxInOrder = orderedTargets.indexOf(val);
              const isDone = idxInOrder < stepIndex;
              const isWrong = wrongCellId === val;
              const cls = [
                'schulte-cell',
                isDone ? 'is-done' : '',
                isWrong ? 'is-wrong shake' : ''
              ]
                .filter(Boolean)
                .join(' ');
              return `
                <button
                  type="button"
                  class="${cls}"
                  data-schulte-val="${val}"
                  ${isDone ? 'disabled' : ''}
                >${val}</button>
              `;
            })
            .join('')}
        </div>
      </section>
    `;

    container.querySelector('#btn-schulte-exit').addEventListener('click', () => {
      ctx.audio.tap();
      cleanup();
      ctx.setNavLocked?.(false);
      onExit();
    });

    container.querySelectorAll('[data-schulte-val]').forEach((btn) => {
      btn.addEventListener('click', () => handleCellTap(Number(btn.dataset.schulteVal)));
    });
  }

  function startRun() {
    cleanup();
    ctx.audio.tap();
    ctx.setNavLocked?.(true, GAME_LOCK_MSG);
    stepIndex = 0;
    mistakes = 0;
    wrongCellId = null;

    const multChoices = [2, 3, 4, 5];
    mult = mode === 'math' ? multChoices[Math.floor(Math.random() * multChoices.length)] : 1;
    orderedTargets = Array.from({ length: GRID_SIZE }, (_, i) => (i + 1) * mult);
    cells = shuffle(orderedTargets);

    startTime = Date.now();
    elapsedMs = 0;
    rafTimerId = setInterval(updateClock, 100);
    render();
  }

  startRun();
  return cleanup;
}
