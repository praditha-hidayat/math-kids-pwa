import { generateMatchingDeck, generateQuestion } from '../lib/questionGen.js';
import {
  addStars,
  getState,
  recordAnswer,
  recordSessionCompleted,
  updateMatchBest,
  updateSpeedBest
} from '../lib/storage.js';
import { startBubblePopGame } from './games/bubblePop.js';
import { startCakeShareGame } from './games/cakeShare.js';
import { startMissingNumberGame } from './games/missingNumber.js';
import { startMonsterBattleGame } from './games/monsterBattle.js';
import { startSurvivalGame } from './games/survival.js';
import { startTrueFalseGame } from './games/trueFalse.js';

const SPEED_DURATION = 60; // seconds
const GAME_LOCK_MSG = '🔒 Menu terkunci selama mini-game. Tekan ← Menu untuk keluar.';

export function renderGameView(container, ctx) {
  let screen = 'menu'; // 'menu' | 'speed' | 'speedDone' | 'match' | 'matchDone'
  let gameLevel = 'core'; // 'easy' | 'nine' | 'core' | 'mixed'
  let gameCategory = 'mixed'; // 'mul' | 'div' | 'mixed'

  // Speed Quiz state
  let timerId = null;
  let timeLeft = SPEED_DURATION;
  let speedScore = 0;
  let speedWrong = 0;
  let speedQ = null;
  let speedLastKey = null;
  let speedLocked = false;
  let speedIsNewBest = false;

  // Matching Game state
  let deck = [];
  let firstPick = null;
  let matchedIds = new Set();
  let matchMoves = 0;
  let matchLocked = false;
  let matchIsNewBest = false;
  let wrongFlashIds = [];
  let matchTimeoutId = null;
  let activeMiniCleanup = null;

  function clearTimers() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (matchTimeoutId) {
      clearTimeout(matchTimeoutId);
      matchTimeoutId = null;
    }
    if (typeof activeMiniCleanup === 'function') {
      activeMiniCleanup();
      activeMiniCleanup = null;
    }
  }

  /* ==================== Game Menu ==================== */
  function renderMenu() {
    clearTimers();
    ctx.setNavLocked?.(false);
    const state = getState();
    const bests = state.gameBests || {};
    const bestMovesText = state.matchBestMoves > 0 ? `${state.matchBestMoves} langkah` : 'Belum ada';

    container.innerHTML = `
      <header class="page-header">
        <h1>🎮 Mini-Game Seru</h1>
        <p>Belajar perkalian &amp; pembagian sambil main dan kumpulkan bintang!</p>
      </header>

      <div class="card card-sm" style="margin-bottom: 16px;">
        <div style="display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between;">
          <div>
            <strong style="font-size:0.95rem;">Pilih Level &amp; Kategori Game:</strong>
          </div>
          <div class="filter-row" style="margin-bottom:0;">
            <button type="button" class="chip-btn ${gameLevel === 'easy' ? 'active' : ''}" data-gl="easy">Mudah</button>
            <button type="button" class="chip-btn ${gameLevel === 'nine' ? 'active' : ''}" data-gl="nine">Trik 9</button>
            <button type="button" class="chip-btn ${gameLevel === 'core' ? 'active' : ''}" data-gl="core">15 Inti</button>
            <button type="button" class="chip-btn ${gameLevel === 'mixed' ? 'active' : ''}" data-gl="mixed">Campuran</button>
          </div>
        </div>
        <div class="filter-row" style="margin-top:10px; margin-bottom:0;">
          <button type="button" class="chip-btn ${gameCategory === 'mul' ? 'active' : ''}" data-gc="mul">✖️ Perkalian</button>
          <button type="button" class="chip-btn ${gameCategory === 'div' ? 'active' : ''}" data-gc="div">➗ Pembagian</button>
          <button type="button" class="chip-btn ${gameCategory === 'mixed' ? 'active' : ''}" data-gc="mixed">🔀 Campuran</button>
        </div>
      </div>

      <div class="game-mode-grid">
        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">⚡</div>
          <h2>Speed Quiz 60 Detik</h2>
          <p>Jawab sebanyak mungkin dalam 60 detik! Setiap jawaban benar menambah skor dan bintang.</p>
          <span class="game-best">🏆 Rekor: ${state.speedBestScore} benar</span>
          <button type="button" class="btn btn-amber btn-block" id="btn-start-speed">Main Speed Quiz</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">🃏</div>
          <h2>Matching (Cocokkan Kartu)</h2>
          <p>Temukan 6 pasang kartu soal dan jawabannya dengan langkah sesedikit mungkin!</p>
          <span class="game-best">🏆 Terbaik: ${bestMovesText}</span>
          <button type="button" class="btn btn-mint btn-block" id="btn-start-match">Main Matching</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">✅</div>
          <h2>Benar / Salah Kilat</h2>
          <p>Cek persamaan dalam 45 detik! Tap Benar atau Salah dan hindari angka jebakan.</p>
          <span class="game-best">🏆 Rekor: ${bests.trueFalse || 0} benar</span>
          <button type="button" class="btn btn-primary btn-block" id="btn-start-tf">Main Benar/Salah</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">🧩</div>
          <h2>Tebak Angka Hilang</h2>
          <p>Lengkapi kotak kosong seperti 6 × ? = 42. Latih logika kali dan bagi dua arah!</p>
          <span class="game-best">🏆 Rekor: ${bests.missing || 0}/10</span>
          <button type="button" class="btn btn-amber btn-block" id="btn-start-missing">Main Angka Hilang</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">👾</div>
          <h2>Lawan Bos 15 Inti</h2>
          <p>Kalahkan monster dengan 8 jawaban benar sebelum 3 nyawamu habis! Bonus +5 ⭐.</p>
          <span class="game-best">🏆 Menang: ${bests.monsterWins || 0} kali</span>
          <button type="button" class="btn btn-mint btn-block" id="btn-start-boss">Main Lawan Bos</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">🎈</div>
          <h2>Pecahkan Balon</h2>
          <p>Pilih balon berisi jawaban yang tepat dari 10 soal ceria penuh warna!</p>
          <span class="game-best">🏆 Rekor: ${bests.bubble || 0}/10</span>
          <button type="button" class="btn btn-primary btn-block" id="btn-start-bubble">Main Pecah Balon</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">❤️</div>
          <h2>Tantangan 3 Nyawa</h2>
          <p>Main santai tanpa timer! Jawab benar berturut-turut untuk cetak rekor tertinggi.</p>
          <span class="game-best">🏆 Rekor: ${bests.survival || 0} beruntun</span>
          <button type="button" class="btn btn-amber btn-block" id="btn-start-survival">Main 3 Nyawa</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">🍪</div>
          <h2>Bagi Kue Adil</h2>
          <p>Bagikan kue ke piring sama rata untuk memahami konsep pembagian dengan seru!</p>
          <span class="game-best">🏆 Menang: ${bests.cakeWins || 0} kali</span>
          <button type="button" class="btn btn-mint btn-block" id="btn-start-cake">Main Bagi Kue</button>
        </article>
      </div>
    `;

    container.querySelectorAll('[data-gl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        gameLevel = btn.dataset.gl;
        renderMenu();
      });
    });
    container.querySelectorAll('[data-gc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        gameCategory = btn.dataset.gc;
        renderMenu();
      });
    });
    container.querySelector('#btn-start-speed').addEventListener('click', startSpeedQuiz);
    container.querySelector('#btn-start-match').addEventListener('click', startMatching);

    const miniRunners = {
      '#btn-start-tf': startTrueFalseGame,
      '#btn-start-missing': startMissingNumberGame,
      '#btn-start-boss': startMonsterBattleGame,
      '#btn-start-bubble': startBubblePopGame,
      '#btn-start-survival': startSurvivalGame,
      '#btn-start-cake': startCakeShareGame
    };
    Object.entries(miniRunners).forEach(([selector, runner]) => {
      const btn = container.querySelector(selector);
      if (!btn) return;
      btn.addEventListener('click', () => {
        clearTimers();
        screen = 'mini';
        activeMiniCleanup = runner({
          container,
          ctx,
          level: gameLevel,
          category: gameCategory,
          onExit: () => {
            screen = 'menu';
            renderMenu();
          }
        });
      });
    });
  }

  /* ==================== Speed Quiz ==================== */
  function startSpeedQuiz() {
    clearTimers();
    ctx.audio.tap();
    ctx.setNavLocked?.(true, GAME_LOCK_MSG);
    timeLeft = SPEED_DURATION;
    speedScore = 0;
    speedWrong = 0;
    speedLocked = false;
    speedIsNewBest = false;
    speedLastKey = null;
    speedQ = generateQuestion({ category: gameCategory, level: gameLevel, lastKey: null });
    speedLastKey = speedQ.factKey;
    screen = 'speed';
    renderSpeed();

    timerId = setInterval(() => {
      timeLeft -= 1;
      if (timeLeft <= 5 && timeLeft > 0) {
        ctx.audio.tick();
      }
      if (timeLeft <= 0) {
        finishSpeedQuiz();
      } else {
        updateSpeedTimerUI();
      }
    }, 1000);
  }

  function updateSpeedTimerUI() {
    const val = container.querySelector('#speed-timer-val');
    const bar = container.querySelector('#speed-timer-fill');
    if (val) {
      val.textContent = `${timeLeft}d`;
      val.classList.toggle('urgent', timeLeft <= 10);
    }
    if (bar) {
      bar.style.width = `${Math.max(0, (timeLeft / SPEED_DURATION) * 100)}%`;
    }
  }

  function handleSpeedPick(choice, btnEl) {
    if (speedLocked || screen !== 'speed') return;
    speedLocked = true;
    const isCorrect = choice === speedQ.answer;

    const { justMetDailyTarget } = recordAnswer({
      key: speedQ.factKey,
      isCorrect,
      starBonus: 1,
      level: gameLevel
    });
    ctx.updateHud(isCorrect);
    if (justMetDailyTarget) {
      ctx.launchConfetti(36);
      ctx.showToast('🎉 Target harian tercapai! Siap kirim laporan ke WA!');
    }

    if (isCorrect) {
      speedScore += 1;
      btnEl.classList.add('is-correct');
      ctx.audio.correct();
    } else {
      speedWrong += 1;
      btnEl.classList.add('is-wrong');
      ctx.audio.wrong();
      container.querySelectorAll('[data-speed-choice]').forEach((el) => {
        if (Number(el.dataset.speedChoice) === speedQ.answer) {
          el.classList.add('is-correct');
        }
      });
    }

    matchTimeoutId = setTimeout(() => {
      if (screen !== 'speed') return;
      speedQ = generateQuestion({
        category: gameCategory,
        level: gameLevel,
        lastKey: speedLastKey
      });
      speedLastKey = speedQ.factKey;
      speedLocked = false;
      renderSpeed();
    }, isCorrect ? 220 : 650);
  }

  function finishSpeedQuiz() {
    clearTimers();
    recordSessionCompleted();
    const { isNewBest } = updateSpeedBest(speedScore);
    speedIsNewBest = isNewBest;
    screen = 'speedDone';
    if (speedScore > 0) {
      ctx.audio.win();
      ctx.launchConfetti(isNewBest ? 36 : 18);
    }
    renderSpeedDone();
  }

  function renderSpeed() {
    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-speed-exit">← Keluar</button>
        <span class="badge badge-mint tabular">✓ ${speedScore} Benar</span>
        <span class="badge badge-berry tabular">✕ ${speedWrong}</span>
      </div>

      <div class="timer-bar-wrap">
        <div class="timer-label-row">
          <span>⏱️ Sisa Waktu</span>
          <span class="timer-value ${timeLeft <= 10 ? 'urgent' : ''}" id="speed-timer-val">${timeLeft}d</span>
        </div>
        <div class="progress-track progress-track-light">
          <div class="timer-fill" id="speed-timer-fill" style="width: ${(timeLeft / SPEED_DURATION) * 100}%"></div>
        </div>
      </div>

      <section class="question-card">
        <div class="question-meta">
          <span class="badge ${speedQ.badgeClass}">${speedQ.categoryLabel}</span>
        </div>
        <h1 class="question-prompt ${speedQ.op === 'div' ? 'op-div' : ''}">${speedQ.prompt}</h1>
        <div class="answers-grid">
          ${speedQ.choices
            .map(
              (c) => `<button type="button" class="answer-btn" data-speed-choice="${c}">${c}</button>`
            )
            .join('')}
        </div>
      </section>
    `;

    container.querySelector('#btn-speed-exit').addEventListener('click', () => {
      ctx.audio.tap();
      screen = 'menu';
      renderMenu();
    });
    container.querySelectorAll('[data-speed-choice]').forEach((btn) => {
      btn.addEventListener('click', () => handleSpeedPick(Number(btn.dataset.speedChoice), btn));
    });
  }

  function renderSpeedDone() {
    ctx.setNavLocked?.(false);
    const state = getState();
    container.innerHTML = `
      <section class="card summary-card">
        <div class="summary-emoji" aria-hidden="true">${speedIsNewBest ? '👑' : '⚡'}</div>
        <h2>${speedIsNewBest ? 'Rekor Baru!' : 'Waktu Habis!'}</h2>
        <p>Keren! Kamu berhasil menjawab cepat dalam 60 detik.</p>
        <div class="summary-metrics">
          <div class="summary-metric">
            <strong style="color: var(--mint-700);">${speedScore}</strong>
            <span>Benar</span>
          </div>
          <div class="summary-metric">
            <strong style="color: var(--berry-600);">${speedWrong}</strong>
            <span>Salah</span>
          </div>
          <div class="summary-metric">
            <strong style="color: var(--amber-600);">${state.speedBestScore}</strong>
            <span>Rekor Terbaik</span>
          </div>
        </div>
        <div class="summary-actions">
          <button type="button" class="btn btn-amber btn-lg" id="btn-speed-again">🔄 Main Lagi</button>
          <button type="button" class="btn btn-ghost btn-lg" id="btn-game-menu">🎮 Pilih Game</button>
        </div>
      </section>
    `;

    container.querySelector('#btn-speed-again').addEventListener('click', startSpeedQuiz);
    container.querySelector('#btn-game-menu').addEventListener('click', () => {
      ctx.audio.tap();
      screen = 'menu';
      renderMenu();
    });
  }

  /* ==================== Matching Game ==================== */
  function startMatching() {
    clearTimers();
    ctx.audio.tap();
    ctx.setNavLocked?.(true, GAME_LOCK_MSG);
    deck = generateMatchingDeck({ category: gameCategory, level: gameLevel, pairCount: 6 });
    firstPick = null;
    matchedIds = new Set();
    matchMoves = 0;
    matchLocked = false;
    matchIsNewBest = false;
    wrongFlashIds = [];
    screen = 'match';
    renderMatching();
  }

  function handleCardTap(card) {
    if (matchLocked || matchedIds.has(card.id)) return;
    if (firstPick && firstPick.id === card.id) {
      firstPick = null;
      renderMatching();
      return;
    }

    ctx.audio.tap();
    if (!firstPick) {
      firstPick = card;
      renderMatching();
      return;
    }

    // Second card selected -> evaluate pair
    matchMoves += 1;
    const isMatch = firstPick.pairId === card.pairId && firstPick.kind !== card.kind;

    if (isMatch) {
      matchedIds.add(firstPick.id);
      matchedIds.add(card.id);
      const { justMetDailyTarget } = recordAnswer({
        key: card.factKey,
        isCorrect: true,
        starBonus: 1,
        level: gameLevel
      });
      ctx.updateHud(true);
      ctx.audio.correct();
      firstPick = null;
      if (justMetDailyTarget) {
        ctx.launchConfetti(36);
        ctx.showToast('🎉 Target harian tercapai! Siap kirim laporan ke WA!');
      }

      if (matchedIds.size === deck.length) {
        addStars(3); // Bonus for finishing the board!
        recordSessionCompleted();
        ctx.updateHud(true);
        const { isNewBest } = updateMatchBest(matchMoves);
        matchIsNewBest = isNewBest;
        matchTimeoutId = setTimeout(() => {
          screen = 'matchDone';
          ctx.audio.win();
          ctx.launchConfetti(32);
          renderMatchingDone();
        }, 450);
      } else {
        renderMatching();
      }
    } else {
      ctx.audio.wrong();
      wrongFlashIds = [firstPick.id, card.id];
      matchLocked = true;
      renderMatching();
      matchTimeoutId = setTimeout(() => {
        wrongFlashIds = [];
        firstPick = null;
        matchLocked = false;
        if (screen === 'match') renderMatching();
      }, 650);
    }
  }

  function renderMatching() {
    const pairsDone = Math.floor(matchedIds.size / 2);
    const totalPairs = Math.floor(deck.length / 2);

    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-match-exit">← Keluar</button>
        <span class="badge badge-mint tabular">Cocok: ${pairsDone}/${totalPairs}</span>
        <span class="badge badge-sky tabular">Langkah: ${matchMoves}</span>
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
      screen = 'menu';
      renderMenu();
    });
    container.querySelectorAll('[data-card-id]').forEach((btn) => {
      const card = deck.find((c) => c.id === btn.dataset.cardId);
      btn.addEventListener('click', () => handleCardTap(card));
    });
  }

  function renderMatchingDone() {
    ctx.setNavLocked?.(false);
    const state = getState();
    container.innerHTML = `
      <section class="card summary-card">
        <div class="summary-emoji" aria-hidden="true">${matchIsNewBest ? '🏆' : '🎉'}</div>
        <h2>${matchIsNewBest ? 'Rekor Langkah Terbaik!' : 'Semua Kartu Cocok!'}</h2>
        <p>Hebat! Kamu menyelesaikan semua pasangan dan mendapat bonus +3 bintang!</p>
        <div class="summary-metrics">
          <div class="summary-metric">
            <strong style="color: var(--sky-700);">${matchMoves}</strong>
            <span>Langkah</span>
          </div>
          <div class="summary-metric">
            <strong style="color: var(--mint-700);">6/6</strong>
            <span>Pasangan</span>
          </div>
          <div class="summary-metric">
            <strong style="color: var(--amber-600);">${state.matchBestMoves}</strong>
            <span>Rekor Langkah</span>
          </div>
        </div>
        <div class="summary-actions">
          <button type="button" class="btn btn-mint btn-lg" id="btn-match-again">🔄 Acak &amp; Main Lagi</button>
          <button type="button" class="btn btn-ghost btn-lg" id="btn-match-menu">🎮 Pilih Game</button>
        </div>
      </section>
    `;

    container.querySelector('#btn-match-again').addEventListener('click', startMatching);
    container.querySelector('#btn-match-menu').addEventListener('click', () => {
      ctx.audio.tap();
      screen = 'menu';
      renderMenu();
    });
  }

  renderMenu();

  return () => {
    ctx.setNavLocked?.(false);
    clearTimers();
  };
}
