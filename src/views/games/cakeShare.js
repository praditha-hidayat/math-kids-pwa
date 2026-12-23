import { generateQuestion } from '../../lib/questionGen.js';
import { addStars, getState, recordAnswer, recordSessionCompleted, updateGameBest } from '../../lib/storage.js';
import { renderGameSummary } from './common.js';

const TOTAL_ROUNDS = 8;

/**
 * Mini-game 6: Bagi Kue Adil (Visualisasi konsep pembagian).
 */
export function startCakeShareGame({ container, ctx, level, onExit }) {
  let round = 0;
  let score = 0;
  let lastKey = null;
  let current = null;
  let perPlate = 0;
  let answered = false;
  let selectedVal = null;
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
    // Always generate division question for Cake Share
    current = generateQuestion({ category: 'div', level, lastKey });
    lastKey = current.factKey;
    perPlate = 0;
    answered = false;
    selectedVal = null;
    render();
  }

  function distributeOne() {
    if (answered) return;
    const totalPlaced = perPlate * current.b;
    if (totalPlaced + current.b > current.product) {
      ctx.showToast('Semua kue sudah dibagikan! Pilih jawabannya ya 🍪');
      return;
    }
    ctx.audio.tap();
    perPlate += 1;
    render();
  }

  function handleAnswer(val) {
    if (answered) return;
    answered = true;
    selectedVal = val;
    const isCorrect = val === current.answer;
    if (isCorrect) {
      perPlate = current.answer;
    }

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
    nextTimeoutId = setTimeout(nextRound, isCorrect ? 750 : 1250);
  }

  function finish() {
    cleanup();
    ctx.setNavLocked?.(false);
    recordSessionCompleted();
    if (score >= 6) {
      addStars(3);
      ctx.updateHud(true);
      updateGameBest('cakeWins', 1, 'inc');
      ctx.audio.win();
      ctx.launchConfetti(28);
    }
    const wins = getState().gameBests?.cakeWins || 0;

    renderGameSummary(container, {
      emoji: score >= 6 ? '🏆' : '🍪',
      title: score >= 6 ? 'Koki Pembagian Hebat!' : 'Kue Selesai Dibagikan!',
      subtitle: score >= 6 ? 'Mantap! Kamu dapat bonus +3 bintang!' : 'Coba bagikan kue ke piring untuk membantu menghitung!',
      metrics: [
        { value: `${score}/${TOTAL_ROUNDS}`, label: 'Benar', color: 'var(--mint-700)' },
        { value: `${Math.round((score / TOTAL_ROUNDS) * 100)}%`, label: 'Akurasi', color: 'var(--sky-700)' },
        { value: wins, label: 'Total Menang', color: 'var(--amber-600)' }
      ],
      againLabel: '🍪 Main Lagi',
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
    const remaining = Math.max(0, current.product - perPlate * current.b);
    const plateCount = current.b;

    const platesHTML = Array.from({ length: plateCount }, () => {
      const cookies = '🍪'.repeat(perPlate);
      return `
        <div class="cake-plate">
          <div class="cake-plate-cookies">${cookies || '<span class="cake-empty">Kosong</span>'}</div>
          <span class="cake-plate-count tabular">${perPlate}</span>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-cake-exit">← Menu Game</button>
        <span class="badge badge-sky tabular">Ronde ${round + 1} / ${TOTAL_ROUNDS}</span>
        <span class="badge badge-mint tabular">✓ ${score}</span>
      </div>
      <div class="progress-track progress-track-light" style="margin-bottom: 14px;">
        <div class="progress-fill progress-fill-sky" style="width: ${pct}%"></div>
      </div>

      <section class="question-card">
        <div class="question-meta">
          <span class="badge badge-mint">🍪 Bagi Kue Adil</span>
        </div>
        <h2 class="cake-story">
          Bagikan <strong>${current.product} kue</strong> ke <strong>${plateCount} piring</strong> sama rata!
        </h2>
        <p class="cake-sub">Sisa kue belum dibagikan: <strong class="tabular">${remaining} 🍪</strong></p>

        <div class="cake-plates-grid" style="grid-template-columns: repeat(${Math.min(plateCount, 5)}, 1fr);">
          ${platesHTML}
        </div>

        <button
          type="button"
          class="btn btn-soft btn-block"
          id="btn-cake-dist"
          style="margin-bottom: 14px;"
          ${answered || remaining === 0 ? 'disabled' : ''}
        >
          🍪 Bagikan +1 Kue ke Setiap Piring
        </button>

        <p class="cake-ask">Berapa kue di setiap piring? (${current.shortPrompt} = ?)</p>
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

    container.querySelector('#btn-cake-exit').addEventListener('click', () => {
      ctx.audio.tap();
      cleanup();
      onExit();
    });
    container.querySelector('#btn-cake-dist').addEventListener('click', distributeOne);
    container.querySelectorAll('[data-val]').forEach((btn) => {
      btn.addEventListener('click', () => handleAnswer(Number(btn.dataset.val)));
    });
  }

  ctx.audio.tap();
  ctx.setNavLocked?.(true);
  nextRound();

  return cleanup;
}
