import { addStars, recordSessionCompleted, updateGameBest } from '../../lib/storage.js';
import { renderGameSummary } from './common.js';

const GAME_LOCK_MSG = '🔒 Menu terkunci selama mini-game. Tekan ← Keluar untuk kembali.';
const PADS = [
  { id: 0, emoji: '🌟', label: 'Kuning', cls: 'pad-amber' },
  { id: 1, emoji: '🍀', label: 'Hijau', cls: 'pad-mint' },
  { id: 2, emoji: '💧', label: 'Biru', cls: 'pad-sky' },
  { id: 3, emoji: '🎈', label: 'Merah', cls: 'pad-berry' }
];

/**
 * Mini-game Asah Otak 4: Ingat Urutan (Memory Sequence).
 */
export function startMemorySequenceGame({ container, ctx, onExit }) {
  let sequence = [];
  let userIndex = 0;
  let lives = 2;
  let bestLevelReached = 0;
  let phase = 'watch'; // 'watch' | 'play'
  let activePad = null;
  let timers = [];

  function cleanup() {
    timers.forEach((id) => clearTimeout(id));
    timers = [];
  }

  function schedule(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function playSequence() {
    cleanup();
    phase = 'watch';
    userIndex = 0;
    activePad = null;
    render();

    sequence.forEach((padId, idx) => {
      schedule(() => {
        activePad = padId;
        ctx.audio.tap();
        render();
        schedule(() => {
          activePad = null;
          render();
          if (idx === sequence.length - 1) {
            schedule(() => {
              phase = 'play';
              render();
            }, 200);
          }
        }, 420);
      }, 450 + idx * 650);
    });
  }

  function handlePadTap(padId) {
    if (phase !== 'play') return;
    const expected = sequence[userIndex];
    activePad = padId;
    render();
    schedule(() => {
      activePad = null;
      render();
    }, 180);

    if (padId === expected) {
      ctx.audio.tap();
      userIndex += 1;
      if (userIndex >= sequence.length) {
        bestLevelReached = sequence.length;
        ctx.audio.correct();
        phase = 'watch';
        schedule(() => {
          sequence.push(Math.floor(Math.random() * PADS.length));
          playSequence();
        }, 600);
      }
    } else {
      lives -= 1;
      ctx.audio.wrong();
      if (lives <= 0) {
        finish();
      } else {
        phase = 'watch';
        const statusEl = container.querySelector('#mem-status');
        if (statusEl) statusEl.textContent = 'Ups! Coba lihat urutannya sekali lagi ya!';
        schedule(playSequence, 900);
      }
    }
  }

  function finish() {
    cleanup();
    ctx.setNavLocked?.(false);
    recordSessionCompleted();

    const bonusStars = bestLevelReached >= 6 ? 4 : bestLevelReached >= 3 ? 2 : 1;
    addStars(bonusStars);
    ctx.updateHud(true);

    const { isNewBest, best } = updateGameBest('memorySeq', bestLevelReached, 'max');
    if (bestLevelReached > 0) {
      ctx.audio.win();
      ctx.launchConfetti(isNewBest ? 30 : 16);
    }

    renderGameSummary(container, {
      emoji: isNewBest && bestLevelReached > 0 ? '🏆' : '🧠',
      title: isNewBest && bestLevelReached > 0 ? 'Rekor Memori Baru!' : 'Permainan Selesai!',
      subtitle: `Kamu berhasil mengingat ${bestLevelReached} langkah berurutan! Bonus +${bonusStars} bintang.`,
      metrics: [
        { value: bestLevelReached, label: 'Urutan Terpanjang', color: 'var(--sky-700)' },
        { value: sequence.length, label: 'Ronde Terakhir', color: 'var(--mint-700)' },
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
    const hearts = '❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(Math.max(0, 2 - lives));
    const statusText =
      phase === 'watch'
        ? `👀 Perhatikan urutannya (${sequence.length} langkah)...`
        : `👆 Giliranmu! Tap langkah ke-${userIndex + 1} dari ${sequence.length}`;

    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-mem-exit">← Keluar</button>
        <span class="badge badge-sky tabular">Panjang: ${sequence.length}</span>
        <span class="badge badge-berry">${hearts}</span>
      </div>

      <section class="question-card">
        <div class="question-meta">
          <span class="badge badge-mint">🧩 Ingat Urutan</span>
        </div>
        <p class="tf-status" id="mem-status">${statusText}</p>

        <div class="mem-grid">
          ${PADS.map(
            (p) => `
            <button
              type="button"
              class="mem-pad ${p.cls} ${activePad === p.id ? 'is-lit' : ''}"
              data-pad-id="${p.id}"
              ${phase !== 'play' ? 'disabled' : ''}
            >
              <span class="mem-emoji">${p.emoji}</span>
              <span>${p.label}</span>
            </button>
          `
          ).join('')}
        </div>
      </section>
    `;

    container.querySelector('#btn-mem-exit').addEventListener('click', () => {
      ctx.audio.tap();
      cleanup();
      ctx.setNavLocked?.(false);
      onExit();
    });

    container.querySelectorAll('[data-pad-id]').forEach((btn) => {
      btn.addEventListener('click', () => handlePadTap(Number(btn.dataset.padId)));
    });
  }

  function startRun() {
    cleanup();
    ctx.audio.tap();
    ctx.setNavLocked?.(true, GAME_LOCK_MSG);
    lives = 2;
    bestLevelReached = 0;
    sequence = [
      Math.floor(Math.random() * PADS.length),
      Math.floor(Math.random() * PADS.length),
      Math.floor(Math.random() * PADS.length)
    ];
    playSequence();
  }

  startRun();
  return cleanup;
}
