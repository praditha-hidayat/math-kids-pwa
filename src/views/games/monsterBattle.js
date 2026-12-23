import { generateQuestion } from '../../lib/questionGen.js';
import { addStars, getState, recordAnswer, recordSessionCompleted, updateGameBest } from '../../lib/storage.js';
import { renderGameSummary } from './common.js';

const BOSS_MAX_HP = 8;
const PLAYER_MAX_HP = 3;
const BOSSES = [
  { emoji: '👾', name: 'Monster Kali' },
  { emoji: '🐉', name: 'Naga Angka' },
  { emoji: '🤖', name: 'Robot Hitung' }
];

/**
 * Mini-game 3: Lawan Bos 15 Inti (Monster Battle).
 */
export function startMonsterBattleGame({ container, ctx, level, category, onExit }) {
  const boss = BOSSES[Math.floor(Math.random() * BOSSES.length)];
  let bossHp = BOSS_MAX_HP;
  let playerHp = PLAYER_MAX_HP;
  let lastKey = null;
  let answered = false;
  let selectedVal = null;
  let current = null;
  let statusText = 'Jawab dengan benar untuk menyerang monster!';
  let statusKind = '';
  let nextTimeoutId = null;

  function cleanup() {
    if (nextTimeoutId) clearTimeout(nextTimeoutId);
    nextTimeoutId = null;
  }

  function nextRound() {
    if (bossHp <= 0 || playerHp <= 0) {
      finish(bossHp <= 0);
      return;
    }
    current = generateQuestion({ category, level, lastKey });
    lastKey = current.factKey;
    answered = false;
    selectedVal = null;
    statusText = 'Pilih jawaban untuk menyerang!';
    statusKind = '';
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
      bossHp = Math.max(0, bossHp - 1);
      ctx.audio.correct();
      statusText = '💥 Serangan kena! HP monster berkurang 1!';
      statusKind = 'ok';
    } else {
      playerHp = Math.max(0, playerHp - 1);
      ctx.audio.wrong();
      statusText = `🛡️ Ups! Jawaban benar: ${current.answer}`;
      statusKind = 'nope';
    }

    render();
    nextTimeoutId = setTimeout(nextRound, isCorrect ? 650 : 1200);
  }

  function finish(won) {
    cleanup();
    ctx.setNavLocked?.(false);
    recordSessionCompleted();
    if (won) {
      addStars(5);
      ctx.updateHud(true);
      updateGameBest('monsterWins', 1, 'inc');
      ctx.audio.win();
      ctx.launchConfetti(32);
    }
    const totalWins = getState().gameBests?.monsterWins || 0;

    renderGameSummary(container, {
      emoji: won ? '🏆' : '💪',
      title: won ? `${boss.name} Berhasil Dikalahkan!` : 'Nyawa Habis, Coba Lagi!',
      subtitle: won ? 'Hebat! Kamu mendapat bonus +5 bintang!' : 'Sedikit lagi menang! Yuk tantang lagi!',
      metrics: [
        { value: `${BOSS_MAX_HP - bossHp}/${BOSS_MAX_HP}`, label: 'Serangan Kena', color: 'var(--sky-700)' },
        { value: won ? '+5 ⭐' : '0 ⭐', label: 'Bonus Menang', color: 'var(--amber-600)' },
        { value: totalWins, label: 'Total Menang', color: 'var(--mint-700)' }
      ],
      againLabel: '⚔️ Lawan Lagi',
      onAgain: () => {
        ctx.audio.tap();
        ctx.setNavLocked?.(true);
        bossHp = BOSS_MAX_HP;
        playerHp = PLAYER_MAX_HP;
        nextRound();
      },
      onMenu: () => {
        ctx.audio.tap();
        onExit();
      }
    });
  }

  function render() {
    const bossPct = Math.round((bossHp / BOSS_MAX_HP) * 100);
    const hearts = '❤️'.repeat(playerHp) + '🤍'.repeat(PLAYER_MAX_HP - playerHp);

    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-boss-exit">← Menu Game</button>
        <span class="badge badge-amber">👾 Lawan Bos</span>
        <span class="battle-hearts" aria-label="Nyawa">${hearts}</span>
      </div>

      <section class="card battle-arena">
        <div class="boss-card ${answered && statusKind === 'ok' ? 'is-hit' : ''}">
          <div class="boss-emoji" aria-hidden="true">${boss.emoji}</div>
          <div class="boss-info">
            <div class="boss-head">
              <strong>${boss.name}</strong>
              <span class="tabular">HP ${bossHp}/${BOSS_MAX_HP}</span>
            </div>
            <div class="progress-track progress-track-light">
              <div class="progress-fill progress-fill-rose" style="width: ${bossPct}%"></div>
            </div>
          </div>
        </div>

        <p class="tf-status ${statusKind}">${statusText}</p>
        <h1 class="question-prompt" style="margin: 8px 0 14px;">${current.prompt}</h1>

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

    container.querySelector('#btn-boss-exit').addEventListener('click', () => {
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
