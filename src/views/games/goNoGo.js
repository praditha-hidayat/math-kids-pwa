import { addStars, recordSessionCompleted, updateGameBest } from '../../lib/storage.js';
import { renderGameSummary } from './common.js';

const TOTAL_ROUNDS = 16;
const ITEM_WINDOW_MS = 1400;
const GAME_LOCK_MSG = '🔒 Menu terkunci selama mini-game. Tekan ← Keluar untuk kembali.';

const PURE_ITEMS = [
  { icon: '⭐', label: 'Bintang Emas', isTarget: true },
  { icon: '💣', label: 'Bom', isTarget: false },
  { icon: '🌶️', label: 'Cabai Pedas', isTarget: false },
  { icon: '🪨', label: 'Batu', isTarget: false }
];

/**
 * Mini-game Asah Otak 3: Tangkap & Tahan (Go / No-Go).
 */
export function startGoNoGoGame({ container, ctx, mode = 'pure', onExit }) {
  let round = 0;
  let score = 0;
  let mistakes = 0;
  let mult = 3;
  let current = null;
  let responded = false;
  let roundTimerId = null;
  let nextTimerId = null;
  let feedbackText = '';
  let feedbackTone = '';

  function cleanup() {
    if (roundTimerId) {
      clearTimeout(roundTimerId);
      roundTimerId = null;
    }
    if (nextTimerId) {
      clearTimeout(nextTimerId);
      nextTimerId = null;
    }
  }

  function makeItem() {
    const wantTarget = Math.random() < 0.55;
    if (mode === 'math') {
      if (wantTarget) {
        const k = Math.floor(Math.random() * 10) + 1;
        return { display: String(k * mult), isTarget: true };
      }
      let n = Math.floor(Math.random() * 35) + 2;
      if (n % mult === 0) n += 1;
      return { display: String(n), isTarget: false };
    }

    if (wantTarget) {
      return { display: PURE_ITEMS[0].icon, isTarget: true };
    }
    const distractors = PURE_ITEMS.slice(1);
    const pick = distractors[Math.floor(Math.random() * distractors.length)];
    return { display: pick.icon, isTarget: false };
  }

  function advanceRound() {
    if (round >= TOTAL_ROUNDS) {
      finish();
      return;
    }
    round += 1;
    responded = false;
    feedbackText = '';
    feedbackTone = '';
    current = makeItem();
    render();

    roundTimerId = setTimeout(() => {
      if (responded) return;
      responded = true;
      if (current.isTarget) {
        mistakes += 1;
        ctx.audio.wrong();
        feedbackText = 'Terlewat! Itu tadi target.';
        feedbackTone = 'nope';
      } else {
        score += 1;
        ctx.audio.tap();
        feedbackText = 'Bagus! Berhasil menahan diri.';
        feedbackTone = 'ok';
      }
      render();
      nextTimerId = setTimeout(advanceRound, 450);
    }, ITEM_WINDOW_MS);
  }

  function handleTap() {
    if (responded || !current) return;
    responded = true;
    clearTimeout(roundTimerId);

    if (current.isTarget) {
      score += 1;
      ctx.audio.correct();
      feedbackText = 'Tepat! Tangkap!';
      feedbackTone = 'ok';
    } else {
      mistakes += 1;
      ctx.audio.wrong();
      feedbackText = 'Ups! Harusnya ditahan!';
      feedbackTone = 'nope';
    }
    render();
    nextTimerId = setTimeout(advanceRound, 480);
  }

  function finish() {
    cleanup();
    ctx.setNavLocked?.(false);
    recordSessionCompleted();

    const bonusStars = score >= 13 ? 4 : score >= 8 ? 2 : 1;
    addStars(bonusStars);
    ctx.updateHud(true);

    const { isNewBest, best } = updateGameBest('goNoGo', score, 'max');
    ctx.audio.win();
    ctx.launchConfetti(isNewBest ? 30 : 16);

    renderGameSummary(container, {
      emoji: isNewBest ? '🏆' : '🛑',
      title: isNewBest ? 'Rekor Kontrol Diri Baru!' : 'Latihan Selesai!',
      subtitle: `Kamu berhasil mengendalikan jempolmu! Bonus +${bonusStars} bintang.`,
      metrics: [
        { value: `${score}/${TOTAL_ROUNDS}`, label: 'Tepat', color: 'var(--mint-700)' },
        { value: mistakes, label: 'Terkecoh', color: 'var(--rose-500)' },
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
    const ruleText =
      mode === 'math'
        ? `Tap HANYA angka <strong>kelipatan ${mult}</strong>! Selain itu, TAHAN!`
        : 'Tap HANYA <strong>⭐ Bintang Emas</strong>! Jangan tap selain bintang!';

    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-gonogo-exit">← Keluar</button>
        <span class="badge badge-sky tabular">Ronde ${round}/${TOTAL_ROUNDS}</span>
        <span class="badge badge-mint tabular">✓ ${score}</span>
      </div>

      <section class="question-card">
        <div class="question-meta">
          <span class="badge badge-amber">🛑 Tangkap &amp; Tahan</span>
        </div>
        <p class="gonogo-rule">${ruleText}</p>

        <button
          type="button"
          class="gonogo-stage ${responded ? `is-${feedbackTone}` : ''}"
          id="btn-gonogo-tap"
          ${responded ? 'disabled' : ''}
        >
          <span class="gonogo-item ${mode === 'math' ? 'is-num' : ''}">${current.display}</span>
          <span class="gonogo-tap-hint">${responded ? feedbackText : 'Ketuk di sini jika cocok!'}</span>
        </button>
      </section>
    `;

    container.querySelector('#btn-gonogo-exit').addEventListener('click', () => {
      ctx.audio.tap();
      cleanup();
      ctx.setNavLocked?.(false);
      onExit();
    });
    container.querySelector('#btn-gonogo-tap').addEventListener('click', handleTap);
  }

  function startRun() {
    cleanup();
    ctx.audio.tap();
    ctx.setNavLocked?.(true, GAME_LOCK_MSG);
    round = 0;
    score = 0;
    mistakes = 0;
    const multChoices = [2, 3, 5];
    mult = multChoices[Math.floor(Math.random() * multChoices.length)];
    advanceRound();
  }

  startRun();
  return cleanup;
}
