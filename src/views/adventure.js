import { ADVENTURE_STAGES, generateAdventureStageQuestions } from '../data/adventureStages.js';
import { pickPraise } from '../data/hints.js';
import { shareAchievementToWAStatus } from '../lib/shareCard.js';
import {
  addStars,
  completeAdventureStage,
  getAdventureProgress,
  recordAnswer,
  recordSessionCompleted
} from '../lib/storage.js';

export function renderAdventureView(container, ctx, onBackToQuizChooser) {
  let phase = 'map'; // 'map' | 'playing' | 'summary'
  let activeStage = null;
  let questions = [];
  let index = 0;
  let score = 0;
  let sessionStars = 0;
  let answered = false;
  let selectedChoice = null;
  let typedValue = '';
  let showHint = false;
  let feedback = null;
  let bonusSpotIndex = 1;
  let bonusFoundInRun = false;
  let bonusJustAwarded = 0;

  function appendDigit(d) {
    if (answered || typedValue.length >= 3) return;
    ctx.audio.tap();
    typedValue = typedValue === '0' ? String(d) : typedValue + String(d);
    updateNumpadDisplay();
  }

  function backspaceDigit() {
    if (answered || !typedValue) return;
    ctx.audio.tap();
    typedValue = typedValue.slice(0, -1);
    updateNumpadDisplay();
  }

  function clearDigit() {
    if (answered) return;
    typedValue = '';
    updateNumpadDisplay();
  }

  function submitNumpad() {
    if (answered) return;
    if (!typedValue) {
      ctx.showToast('Ketik jawabanmu dulu ya!');
      return;
    }
    handleAnswer(Number(typedValue));
  }

  function updateNumpadDisplay() {
    const el = container.querySelector('#adv-numpad-display');
    if (!el) return;
    if (typedValue === '') {
      el.textContent = '?';
      el.classList.add('is-empty');
    } else {
      el.textContent = typedValue;
      el.classList.remove('is-empty');
    }
  }

  function onKeyDown(e) {
    if (phase !== 'playing') return;
    if (answered) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        goNext();
      }
      return;
    }
    const q = questions[index];
    if (!q || q.inputMode !== 'numpad') return;
    if (/^[0-9]$/.test(e.key)) {
      appendDigit(e.key);
    } else if (e.key === 'Backspace') {
      backspaceDigit();
    } else if (e.key === 'Enter') {
      submitNumpad();
    }
  }

  window.addEventListener('keydown', onKeyDown);

  function startStage(stage) {
    ctx.audio.tap();
    activeStage = stage;
    questions = generateAdventureStageQuestions(stage.id).map((q, idx) => ({
      ...q,
      inputMode: idx % 2 === 0 ? 'mc' : 'numpad'
    }));
    index = 0;
    score = 0;
    sessionStars = 0;
    answered = false;
    selectedChoice = null;
    typedValue = '';
    showHint = false;
    feedback = null;
    bonusSpotIndex = Math.floor(Math.random() * Math.min(4, questions.length)) + 1; // index 1..4
    bonusFoundInRun = false;
    bonusJustAwarded = 0;
    phase = 'playing';
    render();
  }

  function handleAnswer(val) {
    if (answered) return;
    const q = questions[index];
    const isCorrect = val === q.answer;
    answered = true;
    selectedChoice = val;

    if (q.op === 'mul' || q.op === 'div') {
      const res = recordAnswer({
        key: q.factKey,
        isCorrect,
        starBonus: 1,
        level: q.recordLevel || 'mixed'
      });
      if (isCorrect) sessionStars += res.earnedStars;
    } else if (isCorrect) {
      addStars(1);
      sessionStars += 1;
    }
    ctx.updateHud(isCorrect);

    if (isCorrect) {
      score += 1;
      ctx.audio.correct();
      feedback = {
        ok: true,
        title: pickPraise(),
        text: `${q.shortPrompt} = ${q.answer}`
      };
    } else {
      ctx.audio.wrong();
      feedback = {
        ok: false,
        title: 'Hampir tepat! 💪',
        text: `Jawaban yang benar: ${q.shortPrompt} = ${q.answer}`
      };
    }
    render();
  }

  function goNext() {
    ctx.audio.tap();
    if (index + 1 >= questions.length) {
      recordSessionCompleted();
      const starsEarned = score >= 5 ? 3 : score >= 3 ? 2 : score >= 1 ? 1 : 0;
      const res = completeAdventureStage({
        stageId: activeStage.id,
        starsEarned,
        bonusFound: bonusFoundInRun
      });
      bonusJustAwarded = res.bonusStarsAdded;
      if (bonusJustAwarded > 0) {
        sessionStars += bonusJustAwarded;
        ctx.updateHud(true);
      }
      phase = 'summary';
      if (starsEarned >= 2) {
        ctx.audio.win();
        ctx.launchConfetti(32);
      }
    } else {
      index += 1;
      answered = false;
      selectedChoice = null;
      typedValue = '';
      showHint = false;
      feedback = null;
    }
    render();
  }

  function render() {
    ctx.setNavLocked?.(phase === 'playing', '🔒 Selesaikan babak petualangan atau tekan ← Peta untuk keluar.');
    if (phase === 'map') renderMap();
    else if (phase === 'playing') renderQuestion();
    else renderSummary();
  }

  function renderMap() {
    const adv = getAdventureProgress();
    const totalMapStars = Object.values(adv.starsByStage).reduce((a, b) => a + b, 0);
    const maxMapStars = ADVENTURE_STAGES.length * 3;
    const totalBonuses = Object.keys(adv.bonusesFound).length;

    container.innerHTML = `
      <div class="realm-topbar">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-adv-back">← Pilih Mode Latihan</button>
        <span class="badge badge-amber">🗺️ Mode Adventure</span>
      </div>

      <header class="page-header">
        <h1>🗺️ Peta Petualangan Matematika</h1>
        <p>Selesaikan setiap titik dari mudah sampai susah dan temukan bonus tersembunyi di tiap babak!</p>
      </header>

      <div class="adv-overview card card-sm">
        <div class="adv-stat">
          <strong>⭐ ${totalMapStars}/${maxMapStars}</strong>
          <span>Bintang Peta</span>
        </div>
        <div class="adv-stat">
          <strong>🎁 ${totalBonuses}/${ADVENTURE_STAGES.length}</strong>
          <span>Bonus Rahasia</span>
        </div>
        <div class="adv-stat">
          <strong>🚩 Babak ${Math.min(adv.unlockedStage, ADVENTURE_STAGES.length)}/${ADVENTURE_STAGES.length}</strong>
          <span>Terbuka</span>
        </div>
      </div>

      <div class="adv-treasure-board">
        <svg class="adv-map-bg-svg" viewBox="0 0 600 1000" preserveAspectRatio="none" aria-hidden="true">
          <!-- Garis Putus-Putus Menghubungkan Titik 1 -> 6 -->
          <path
            d="M 160 95 C 440 120, 480 210, 430 255 C 370 305, 160 350, 160 415 C 160 480, 440 520, 435 585 C 430 650, 160 690, 160 755 C 160 820, 420 855, 430 915"
            fill="none"
            stroke="#475569"
            stroke-width="6"
            stroke-dasharray="16 14"
            stroke-linecap="round"
            opacity="0.72"
          />
        </svg>

        <div class="adv-map" role="list" aria-label="Peta Babak Petualangan">
          ${ADVENTURE_STAGES.map((stage, idx) => {
            const unlocked = stage.id <= adv.unlockedStage;
            const earned = adv.starsByStage[stage.id] || 0;
            const hasBonus = Boolean(adv.bonusesFound[stage.id]);
            const sideClass = idx % 2 === 0 ? 'is-left' : 'is-right';
            const starsVisual = [1, 2, 3]
              .map((n) => `<span class="adv-star ${n <= earned ? 'is-on' : ''}">★</span>`)
              .join('');

            const sceneries = [
              // Babak 1 (kiri) -> hiasan di kanan: Matahari & Awan
              `<svg viewBox="0 0 180 120" class="adv-scenery-svg" aria-hidden="true">
                <ellipse cx="62" cy="36" rx="34" ry="12" fill="#FFFFFF" opacity="0.9"/>
                <ellipse cx="82" cy="31" rx="22" ry="10" fill="#FFFFFF" opacity="0.9"/>
                <g transform="translate(128, 56)">
                  <circle cx="0" cy="0" r="20" fill="#FBBF24" stroke="#F59E0B" stroke-width="3"/>
                  <line x1="0" y1="-31" x2="0" y2="-24" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
                  <line x1="0" y1="24" x2="0" y2="31" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
                  <line x1="-31" y1="0" x2="-24" y2="0" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
                  <line x1="24" y1="0" x2="31" y2="0" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
                </g>
              </svg>`,
              // Babak 2 (kanan) -> hiasan di kiri: Pohon & Semak
              `<svg viewBox="0 0 180 120" class="adv-scenery-svg" aria-hidden="true">
                <rect x="74" y="58" width="12" height="36" rx="4" fill="#92400E"/>
                <circle cx="80" cy="44" r="24" fill="#22C55E"/>
                <circle cx="62" cy="52" r="16" fill="#16A34A"/>
                <circle cx="98" cy="52" r="16" fill="#16A34A"/>
                <circle cx="122" cy="86" r="12" fill="#16A34A"/>
                <circle cx="136" cy="88" r="9" fill="#22C55E"/>
              </svg>`,
              // Babak 3 (kiri) -> hiasan di kanan: Pegunungan Bersalju
              `<svg viewBox="0 0 180 120" class="adv-scenery-svg" aria-hidden="true">
                <polygon points="22,94 62,28 102,94" fill="#92400E"/>
                <polygon points="74,94 114,40 154,94" fill="#B45309"/>
                <polygon points="50,48 62,28 74,48 66,44 62,50 58,44" fill="#FEF3C7"/>
                <ellipse cx="125" cy="24" rx="26" ry="9" fill="#FFFFFF" opacity="0.85"/>
              </svg>`,
              // Babak 4 (kanan) -> hiasan di kiri: Danau Biru
              `<svg viewBox="0 0 180 120" class="adv-scenery-svg" aria-hidden="true">
                <ellipse cx="90" cy="66" rx="62" ry="26" fill="#7DD3FC" stroke="#38BDF8" stroke-width="3"/>
                <ellipse cx="74" cy="58" rx="22" ry="7" fill="#BAE6FD"/>
                <circle cx="32" cy="78" r="11" fill="#16A34A"/>
                <circle cx="44" cy="80" r="8" fill="#22C55E"/>
              </svg>`,
              // Babak 5 (kiri) -> hiasan di kanan: Pohon & Bukit
              `<svg viewBox="0 0 180 120" class="adv-scenery-svg" aria-hidden="true">
                <polygon points="34,94 68,36 102,94" fill="#78350F"/>
                <rect x="122" y="60" width="10" height="34" rx="4" fill="#92400E"/>
                <circle cx="127" cy="48" r="20" fill="#22C55E"/>
                <circle cx="114" cy="54" r="13" fill="#16A34A"/>
                <circle cx="140" cy="54" r="13" fill="#16A34A"/>
              </svg>`,
              // Babak 6 (kanan) -> hiasan di kiri: Kompas Peta
              `<svg viewBox="0 0 180 120" class="adv-scenery-svg" aria-hidden="true">
                <g transform="translate(90, 62)">
                  <circle cx="0" cy="0" r="36" fill="rgba(255,255,255,0.72)" stroke="#78350F" stroke-width="2.5"/>
                  <polygon points="0,-28 7,-7 0,-12 -7,-7" fill="#DC2626"/>
                  <polygon points="0,28 7,7 0,12 -7,7" fill="#475569"/>
                  <polygon points="-28,0 -7,-7 -12,0 -7,7" fill="#475569"/>
                  <polygon points="28,0 7,-7 12,0 7,7" fill="#475569"/>
                  <text x="0" y="-32" text-anchor="middle" font-size="12" font-weight="900" fill="#78350F">U</text>
                  <text x="0" y="42" text-anchor="middle" font-size="10" font-weight="800" fill="#78350F">S</text>
                  <text x="38" y="4" text-anchor="middle" font-size="10" font-weight="800" fill="#78350F">T</text>
                  <text x="-38" y="4" text-anchor="middle" font-size="10" font-weight="800" fill="#78350F">B</text>
                </g>
              </svg>`
            ];

            return `
              <div class="adv-node-row ${sideClass}" role="listitem">
                <button
                  type="button"
                  class="adv-node-card accent-${stage.accent} ${unlocked ? 'is-unlocked' : 'is-locked'}"
                  data-stage-id="${stage.id}"
                  ${unlocked ? '' : 'disabled'}
                >
                  <div class="adv-node-head">
                    <span class="adv-node-icon" aria-hidden="true">${unlocked ? stage.icon : '🔒'}</span>
                    <div class="adv-node-titles">
                      <span class="adv-node-badge">${stage.badge}</span>
                      <h3>${stage.title}</h3>
                      <span class="adv-node-sub">${stage.subtitle}</span>
                    </div>
                  </div>
                  <p class="adv-node-desc">${stage.description}</p>
                  <div class="adv-node-foot">
                    <div class="adv-stars" aria-label="${earned} dari 3 bintang">${starsVisual}</div>
                    <span class="adv-bonus-pill ${hasBonus ? 'is-found' : ''}">
                      ${hasBonus ? `${stage.bonusEmoji} ${stage.bonusName}` : '🎁 Bonus Tersembunyi'}
                    </span>
                  </div>
                </button>
                <div class="adv-row-scenery" aria-hidden="true">
                  ${sceneries[idx] || ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelector('#btn-adv-back').addEventListener('click', () => {
      ctx.audio.tap();
      onBackToQuizChooser?.();
    });

    container.querySelectorAll('.adv-node-card.is-unlocked').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.stageId);
        const st = ADVENTURE_STAGES.find((s) => s.id === id);
        if (st) startStage(st);
      });
    });
  }

  function renderQuestion() {
    const q = questions[index];
    const progressPct = Math.round(((index + (answered ? 1 : 0)) / questions.length) * 100);
    const adv = getAdventureProgress();
    const alreadyOwnedBonus = Boolean(adv.bonusesFound[activeStage.id]);
    const showHiddenSpot = !bonusFoundInRun && !alreadyOwnedBonus && index === bonusSpotIndex;

    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-adv-quit">← Peta</button>
        <span class="badge badge-amber">${activeStage.icon} ${activeStage.title}</span>
        <span class="badge badge-sky">${q.difficultyLabel}</span>
      </div>

      <div class="progress-wrap" aria-label="Progres babak">
        <div class="progress-fill" style="width: ${progressPct}%"></div>
      </div>

      <section class="card question-card adv-question-card">
        ${
          showHiddenSpot
            ? `<button type="button" class="hidden-bonus-spot" id="btn-hidden-bonus" title="Ada sesuatu yang berkilau!" aria-label="Ambil bonus tersembunyi">${activeStage.bonusEmoji}</button>`
            : ''
        }

        <div class="question-meta">
          <span class="badge badge-mint">${q.isStory ? '📖 Soal Cerita' : '🔢 Hitung Cepat'}</span>
          <span class="badge badge-sky">Soal ${index + 1}/${questions.length}</span>
        </div>

        ${q.svgIllustration ? `<div class="story-illustration-wrap">${q.svgIllustration}</div>` : ''}

        <div class="${q.isStory ? 'story-prompt-text' : 'question-prompt'}">${q.prompt}</div>

        ${
          q.inputMode === 'mc'
            ? `
              <div class="answers-grid" role="group" aria-label="Pilihan jawaban">
                ${q.choices
                  .map((val) => {
                    let cls = 'answer-btn';
                    if (answered) {
                      if (val === q.answer) cls += ' is-correct';
                      else if (val === selectedChoice) cls += ' is-wrong';
                      else cls += ' is-muted';
                    }
                    return `<button type="button" class="${cls}" data-choice="${val}" ${answered ? 'disabled' : ''}>${val}</button>`;
                  })
                  .join('')}
              </div>
            `
            : `
              <div class="numpad-wrap">
                <div class="${
                  [
                    'numpad-display',
                    typedValue === '' ? 'is-empty' : '',
                    answered && feedback?.ok ? 'is-correct' : '',
                    answered && !feedback?.ok ? 'is-wrong' : ''
                  ]
                    .filter(Boolean)
                    .join(' ')
                }" id="adv-numpad-display" aria-live="polite">${typedValue || '?'}</div>
                <div class="numpad-grid">
                  ${[1, 2, 3, 4, 5, 6, 7, 8, 9]
                    .map(
                      (n) => `<button type="button" class="num-key" data-digit="${n}" ${answered ? 'disabled' : ''}>${n}</button>`
                    )
                    .join('')}
                  <button type="button" class="num-key key-clear" id="btn-adv-num-clear" ${answered ? 'disabled' : ''}>⌫</button>
                  <button type="button" class="num-key" data-digit="0" ${answered ? 'disabled' : ''}>0</button>
                  <button type="button" class="num-key key-submit" id="btn-adv-num-submit" ${answered ? 'disabled' : ''}>Cek</button>
                </div>
              </div>
            `
        }

        ${
          !answered
            ? `
              <div class="hint-toggle-row">
                <button type="button" class="btn btn-soft btn-sm" id="btn-adv-hint">
                  ${showHint ? '🙈 Sembunyikan Petunjuk' : '💡 Butuh Petunjuk?'}
                </button>
              </div>
              ${showHint ? `<div class="hint-box"><p style="margin:0;">${q.hint}</p></div>` : ''}
            `
            : ''
        }

        ${
          answered && feedback
            ? `
              <div class="feedback-box ${feedback.ok ? 'ok' : 'nope'}" role="status">
                <div class="feedback-title">${feedback.ok ? '🎉' : '💡'} ${feedback.title}</div>
                <p class="feedback-hint">${feedback.text}</p>
                <div class="feedback-actions">
                  <button type="button" class="btn ${feedback.ok ? 'btn-mint' : 'btn-amber'}" id="btn-adv-next">
                    ${index + 1 >= questions.length ? 'Lihat Hasil Babak 🏁' : 'Soal Berikutnya →'}
                  </button>
                </div>
              </div>
            `
            : ''
        }

        ${
          !alreadyOwnedBonus && !bonusFoundInRun
            ? `<p class="adv-secret-clue">✨ Petunjuk rahasia: Cari &amp; ketuk ${activeStage.bonusEmoji} yang bersembunyi di salah satu soal babak ini!</p>`
            : ''
        }
      </section>
    `;

    container.querySelector('#btn-adv-quit').addEventListener('click', () => {
      ctx.audio.tap();
      phase = 'map';
      render();
    });

    const bonusBtn = container.querySelector('#btn-hidden-bonus');
    if (bonusBtn) {
      bonusBtn.addEventListener('click', () => {
        bonusFoundInRun = true;
        ctx.audio.win();
        ctx.launchConfetti(20);
        ctx.showToast(`🎁 Hore! Kamu menemukan ${activeStage.bonusName} (+5 ⭐ di akhir babak)!`);
        bonusBtn.remove();
      });
    }

    if (q.inputMode === 'mc') {
      container.querySelectorAll('.answer-btn').forEach((btn) => {
        btn.addEventListener('click', () => handleAnswer(Number(btn.dataset.choice)));
      });
    } else {
      container.querySelectorAll('[data-digit]').forEach((btn) => {
        btn.addEventListener('click', () => appendDigit(btn.dataset.digit));
      });
      const clearBtn = container.querySelector('#btn-adv-num-clear');
      if (clearBtn) {
        clearBtn.addEventListener('click', backspaceDigit);
        clearBtn.addEventListener('dblclick', clearDigit);
      }
      const submitBtn = container.querySelector('#btn-adv-num-submit');
      if (submitBtn) submitBtn.addEventListener('click', submitNumpad);
    }

    const hintBtn = container.querySelector('#btn-adv-hint');
    if (hintBtn) {
      hintBtn.addEventListener('click', () => {
        ctx.audio.tap();
        showHint = !showHint;
        render();
      });
    }

    const nextBtn = container.querySelector('#btn-adv-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', goNext);
    }
  }

  function renderSummary() {
    const pct = Math.round((score / questions.length) * 100);
    const starsEarned = score >= 5 ? 3 : score >= 3 ? 2 : score >= 1 ? 1 : 0;
    const starsRow = [1, 2, 3]
      .map((n) => `<span class="adv-star-lg ${n <= starsEarned ? 'is-on' : ''}">★</span>`)
      .join('');

    const title =
      starsEarned === 3
        ? `Penakluk ${activeStage.title}!`
        : starsEarned >= 1
          ? `Babak ${activeStage.id} Selesai!`
          : 'Ayo Coba Babak Ini Lagi!';
    const subtitle =
      starsEarned >= 1
        ? 'Keren! Titik petualangan berikutnya sudah terbuka di peta.'
        : 'Minimal 1 jawaban benar untuk membuka babak selanjutnya.';

    const metrics = [
      { value: `${score}/${questions.length}`, label: 'Benar', color: 'var(--mint-700)' },
      { value: `${pct}%`, label: 'Akurasi', color: 'var(--sky-700)' },
      { value: `+${sessionStars} ⭐`, label: 'Bintang', color: 'var(--amber-600)' }
    ];

    container.innerHTML = `
      <section class="card summary-card">
        <div class="summary-emoji" aria-hidden="true">${activeStage.icon}</div>
        <div class="adv-summary-stars">${starsRow}</div>
        <h2>${title}</h2>
        <p>${subtitle}</p>

        ${
          bonusJustAwarded > 0
            ? `<div class="daily-summary-banner is-done">🎁 <strong>Bonus Tersembunyi Ditemukan!</strong><br />${activeStage.bonusEmoji} ${activeStage.bonusName} (+${bonusJustAwarded} ⭐)</div>`
            : ''
        }

        <div class="summary-metrics">
          ${metrics
            .map(
              (m) => `
            <div class="summary-metric">
              <strong style="color: ${m.color};">${m.value}</strong>
              <span>${m.label}</span>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="summary-actions">
          <button type="button" class="btn btn-mint btn-lg" id="btn-adv-share-wa">📲 Bagikan ke Status WA</button>
          <button type="button" class="btn btn-primary btn-lg" id="btn-adv-map">🗺️ Kembali ke Peta</button>
          <button type="button" class="btn btn-amber btn-lg" id="btn-adv-retry">🔄 Ulangi Babak</button>
        </div>
      </section>
    `;

    container.querySelector('#btn-adv-share-wa').addEventListener('click', () => {
      ctx.audio.tap();
      shareAchievementToWAStatus({
        badgeEmoji: activeStage.icon,
        modeLabel: '🗺️ Mode Adventure',
        title,
        subtitle: `${activeStage.title} • ${'⭐'.repeat(Math.max(1, starsEarned))}`,
        metrics: [
          { value: `${score}/${questions.length}`, label: 'Benar', color: '#047857' },
          { value: `${pct}%`, label: 'Akurasi', color: '#0369A1' },
          { value: `+${sessionStars} ⭐`, label: 'Bintang', color: '#D97706' }
        ],
        onToast: ctx.showToast
      });
    });

    container.querySelector('#btn-adv-map').addEventListener('click', () => {
      ctx.audio.tap();
      phase = 'map';
      render();
    });

    container.querySelector('#btn-adv-retry').addEventListener('click', () => startStage(activeStage));
  }

  render();

  return () => {
    ctx.setNavLocked?.(false);
    window.removeEventListener('keydown', onKeyDown);
  };
}
