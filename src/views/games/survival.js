import { generateQuestion } from '../../lib/questionGen.js';
import { addStars, recordAnswer, recordSessionCompleted, updateGameBest } from '../../lib/storage.js';
import { renderGameSummary } from './common.js';

const MAX_HEARTS = 3;

/**
 * Mini-game 5: Tantangan 3 Nyawa (Survival tanpa timer).
 */
export function startSurvivalGame({ container, ctx, level, category, onExit }) {
  let hearts = MAX_HEARTS;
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
    if (hearts <= 0) {
      finish();
      return;
    }
    current = generateQuestion({ category, level, lastKey });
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
      if (score % 5 === 0) {
        addStars(1);
        ctx.updateHud(true);
        ctx.launchConfetti(18);
      }
    } else {
      hearts = Math.max(0, hearts - 1);
      ctx.audio.wrong();
    }

    render();
    nextTimeoutId = setTimeout(nextRound, isCorrect ? 550 : 1150);
  }

  function finish() {
    cleanup();
    ctx.setNavLocked?.(false);
    recordSessionCompleted();
    const { isNewBest, best } = updateGameBest('survival', score, 'max');
    if (isNewBest && score > 0) {
      ctx.audio.win();
      ctx.launchConfetti(28);
    }

    renderGameSummary(container, {
      emoji: isNewBest && score > 0 ? '🏆' : '❤️',
      title: isNewBest && score > 0 ? 'Rekor Survival Baru!' : 'Nyawa Habis!',
      subtitle: 'Main santai tanpa timer — ayo pecahkan rekor beruntunmu!',
      metrics: [
        { value: score, label: 'Skor Beruntun', color: 'var(--mint-700)' },
        { value: Math.floor(score / 5), label: 'Bonus 5-Streak', color: 'var(--sky-700)' },
        { value: best, label: 'Rekor Terbaik', color: 'var(--amber-600)' }
      ],
      onAgain: () => {
        ctx.audio.tap();
        ctx.setNavLocked?.(true);
        hearts = MAX_HEARTS;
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
    const heartsText = '❤️'.repeat(hearts) + '🤍'.repeat(MAX_HEARTS - hearts);
    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-surv-exit">← Menu Game</button>
        <span class="battle-hearts" aria-label="Sisa nyawa">${heartsText}</span>
        <span class="badge badge-mint tabular">🔥 ${score}</span>
      </div>

      <section class="question-card">
        <div class="question-meta">
          <span class="badge badge-amber">❤️ Tantangan 3 Nyawa (Tanpa Timer)</span>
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

    container.querySelector('#btn-surv-exit').addEventListener('click', () => {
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
