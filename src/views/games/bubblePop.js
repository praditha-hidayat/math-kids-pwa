import { generateQuestion } from '../../lib/questionGen.js';
import { addStars, recordAnswer, recordSessionCompleted, updateGameBest } from '../../lib/storage.js';
import { renderGameSummary } from './common.js';

const TOTAL_ROUNDS = 10;
const BALLOON_THEMES = ['sky', 'amber', 'mint', 'rose'];

/**
 * Mini-game 4: Pecahkan Balon Jawaban (10 soal).
 */
export function startBubblePopGame({ container, ctx, level, category, onExit }) {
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
    current = generateQuestion({ category, level, lastKey });
    lastKey = current.factKey;
    answered = false;
    selectedVal = null;
    render();
  }

  function handlePop(val) {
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
    const { isNewBest, best } = updateGameBest('bubble', score, 'max');
    if (score >= 8) {
      ctx.audio.win();
      ctx.launchConfetti(28);
    }

    renderGameSummary(container, {
      emoji: isNewBest && score > 0 ? '🏆' : '🎈',
      title: score >= 8 ? 'Jagoan Pecah Balon!' : 'Balon Selesai!',
      subtitle: score >= 7 ? 'Keren! Kamu dapat bonus +2 bintang!' : 'Ayo pecahkan lebih banyak balon lagi!',
      metrics: [
        { value: `${score}/${TOTAL_ROUNDS}`, label: 'Tepat', color: 'var(--mint-700)' },
        { value: `${Math.round((score / TOTAL_ROUNDS) * 100)}%`, label: 'Akurasi', color: 'var(--sky-700)' },
        { value: best, label: 'Rekor Terbaik', color: 'var(--amber-600)' }
      ],
      againLabel: '🎈 Main Lagi',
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
        <button type="button" class="btn btn-ghost btn-sm" id="btn-bub-exit">← Menu Game</button>
        <span class="badge badge-sky tabular">Balon ${round + 1} / ${TOTAL_ROUNDS}</span>
        <span class="badge badge-mint tabular">✓ ${score}</span>
      </div>
      <div class="progress-track progress-track-light" style="margin-bottom: 14px;">
        <div class="progress-fill progress-fill-sky" style="width: ${pct}%"></div>
      </div>

      <section class="question-card bubble-stage">
        <div class="question-meta">
          <span class="badge badge-sky">🎈 Ketuk Balon yang Benar!</span>
        </div>
        <h1 class="question-prompt">${current.prompt}</h1>

        <div class="bubble-grid">
          ${current.choices
            .map((val, idx) => {
              const theme = BALLOON_THEMES[idx % BALLOON_THEMES.length];
              let cls = `bubble-btn bubble-${theme}`;
              if (answered) {
                if (val === current.answer) cls += ' is-popped';
                else if (val === selectedVal) cls += ' is-wrong';
                else cls += ' is-muted';
              }
              return `
                <button
                  type="button"
                  class="${cls}"
                  style="animation-delay: ${idx * 0.25}s;"
                  data-val="${val}"
                  ${answered ? 'disabled' : ''}
                >
                  <span class="bubble-shine" aria-hidden="true"></span>
                  <span class="bubble-val">${val}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      </section>
    `;

    container.querySelector('#btn-bub-exit').addEventListener('click', () => {
      ctx.audio.tap();
      cleanup();
      onExit();
    });
    container.querySelectorAll('[data-val]').forEach((btn) => {
      btn.addEventListener('click', () => handlePop(Number(btn.dataset.val)));
    });
  }

  ctx.audio.tap();
  ctx.setNavLocked?.(true);
  nextRound();

  return cleanup;
}
