import { generateMatchingDeck } from '../../lib/questionGen.js';
import {
  addStars,
  getState,
  recordAnswer,
  recordSessionCompleted,
  updateMatchBest
} from '../../lib/storage.js';
import { renderGameSummary } from './common.js';

const GAME_LOCK_MSG = '🔒 Menu terkunci selama mini-game. Tekan ← Keluar untuk kembali.';

/**
 * Mini-game Matching (Cocokkan 6 pasang kartu soal & jawaban).
 */
export function startMatchingGame({ container, ctx, level, category, onExit }) {
  let deck = [];
  let firstPick = null;
  let matchedIds = new Set();
  let moves = 0;
  let locked = false;
  let wrongFlashIds = [];
  let timeoutId = null;

  function cleanup() {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  }

  function handleCardTap(card) {
    if (locked || matchedIds.has(card.id)) return;
    if (firstPick && firstPick.id === card.id) {
      firstPick = null;
      render();
      return;
    }

    ctx.audio.tap();
    if (!firstPick) {
      firstPick = card;
      render();
      return;
    }

    moves += 1;
    const isMatch = firstPick.pairId === card.pairId && firstPick.kind !== card.kind;

    if (isMatch) {
      matchedIds.add(firstPick.id);
      matchedIds.add(card.id);
      const { justMetDailyTarget } = recordAnswer({
        key: card.factKey,
        isCorrect: true,
        starBonus: 1,
        level
      });
      ctx.updateHud(true);
      ctx.audio.correct();
      firstPick = null;
      if (justMetDailyTarget) {
        ctx.launchConfetti(36);
        ctx.showToast('🎉 Target harian tercapai! Siap kirim laporan ke WA!');
      }

      if (matchedIds.size === deck.length) {
        addStars(3);
        recordSessionCompleted();
        ctx.updateHud(true);
        const { isNewBest } = updateMatchBest(moves);
        timeoutId = setTimeout(() => {
          ctx.setNavLocked?.(false);
          ctx.audio.win();
          ctx.launchConfetti(32);
          const state = getState();
          renderGameSummary(container, {
            emoji: isNewBest ? '🏆' : '🎉',
            title: isNewBest ? 'Rekor Langkah Terbaik!' : 'Semua Kartu Cocok!',
            subtitle: 'Hebat! Kamu menyelesaikan semua pasangan dan mendapat bonus +3 bintang!',
            metrics: [
              { value: moves, label: 'Langkah', color: 'var(--sky-700)' },
              { value: '6/6', label: 'Pasangan', color: 'var(--mint-700)' },
              { value: state.matchBestMoves, label: 'Rekor Langkah', color: 'var(--amber-600)' }
            ],
            againLabel: '🔄 Acak & Main Lagi',
            onAgain: startRun,
            onMenu: () => {
              ctx.audio.tap();
              onExit();
            }
          });
        }, 450);
      } else {
        render();
      }
    } else {
      ctx.audio.wrong();
      wrongFlashIds = [firstPick.id, card.id];
      locked = true;
      render();
      timeoutId = setTimeout(() => {
        wrongFlashIds = [];
        firstPick = null;
        locked = false;
        render();
      }, 650);
    }
  }

  function render() {
    const pairsDone = Math.floor(matchedIds.size / 2);
    const totalPairs = Math.floor(deck.length / 2);

    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-match-exit">← Keluar</button>
        <span class="badge badge-mint tabular">Cocok: ${pairsDone}/${totalPairs}</span>
        <span class="badge badge-sky tabular">Langkah: ${moves}</span>
      </div>

      <section class="card">
        <p class="section-subtitle" style="text-align:center; margin-bottom:4px;">
          Sentuh satu kartu <strong>soal</strong> lalu pasangannya di kartu <strong>hasil</strong>!
        </p>
        <div class="match-grid">
          ${deck
            .map((card) => {
              const isMatched = matchedIds.has(card.id);
              const isSelected = firstPick && firstPick.id === card.id;
              const isWrong = wrongFlashIds.includes(card.id);
              const cls = [
                'match-card',
                card.kind === 'question' ? 'is-question' : 'is-answer',
                isSelected ? 'is-selected' : '',
                isWrong ? 'is-wrong' : '',
                isMatched ? 'is-matched' : ''
              ]
                .filter(Boolean)
                .join(' ');
              return `
                <button
                  type="button"
                  class="${cls}"
                  data-card-id="${card.id}"
                  ${isMatched ? 'disabled' : ''}
                >
                  <span class="match-kind">${card.label}</span>
                  <span>${card.text}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      </section>
    `;

    container.querySelector('#btn-match-exit').addEventListener('click', () => {
      ctx.audio.tap();
      cleanup();
      ctx.setNavLocked?.(false);
      onExit();
    });
    container.querySelectorAll('[data-card-id]').forEach((btn) => {
      const card = deck.find((c) => c.id === btn.dataset.cardId);
      btn.addEventListener('click', () => handleCardTap(card));
    });
  }

  function startRun() {
    cleanup();
    ctx.audio.tap();
    ctx.setNavLocked?.(true, GAME_LOCK_MSG);
    deck = generateMatchingDeck({ category, level, pairCount: 6 });
    firstPick = null;
    matchedIds = new Set();
    moves = 0;
    locked = false;
    wrongFlashIds = [];
    render();
  }

  startRun();
  return cleanup;
}
