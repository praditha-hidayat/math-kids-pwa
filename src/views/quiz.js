import {
  buildHint,
  pickPraise,
  renderFactFamilyCardHTML,
  renderScaffoldHintHTML
} from '../data/hints.js';
import { generateSession } from '../lib/questionGen.js';
import { shareAchievementToWAStatus } from '../lib/shareCard.js';
import {
  addStars,
  getAdventureProgress,
  getParentSettings,
  getTodayReport,
  recordAnswer,
  recordSessionCompleted
} from '../lib/storage.js';
import { renderAdventureView } from './adventure.js';

const TOTAL_QUESTIONS = 10;

export function renderQuizView(container, ctx, initialParams = {}) {
  let mode = initialParams.mode || 'mc'; // 'mc' | 'numpad'
  let category = initialParams.category || 'mixed'; // 'mul' | 'div' | 'mixed'
  let level = initialParams.level || 'easy'; // 'easy' | 'nine' | 'core' | 'mixed'

  const hasPreset = Boolean(initialParams.mode || initialParams.category || initialParams.level);
  let phase = initialParams.tab === 'adventure' ? 'adventure' : hasPreset ? 'setup' : 'chooser'; // 'chooser' | 'adventure' | 'setup' | 'playing' | 'summary'
  let adventureCleanup = null;
  let questions = [];
  let index = 0;
  let score = 0;
  let sessionStars = 0;
  let answered = false;
  let showHint = false;
  let divHintMode = 'share'; // 'share' | 'line'
  let typedValue = '';
  let lastFeedback = null;
  let lastSelectedChoice = null;

  function onKeyDown(e) {
    if (phase !== 'playing') return;
    if (answered) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        goNext();
      }
      return;
    }
    if (mode !== 'numpad') return;
    if (/^[0-9]$/.test(e.key)) {
      appendDigit(e.key);
    } else if (e.key === 'Backspace') {
      backspaceDigit();
    } else if (e.key === 'Enter') {
      submitNumpad();
    }
  }

  window.addEventListener('keydown', onKeyDown);

  function startQuiz() {
    ctx.audio.tap();
    questions = generateSession({ category, level }, TOTAL_QUESTIONS);
    index = 0;
    score = 0;
    sessionStars = 0;
    answered = false;
    showHint = false;
    divHintMode = 'share';
    typedValue = '';
    lastFeedback = null;
    lastSelectedChoice = null;
    phase = 'playing';
    render();
  }

  function handleAnswer(numericValue) {
    if (answered) return;
    const q = questions[index];
    const isCorrect = numericValue === q.answer;
    answered = true;
    lastSelectedChoice = numericValue;

    const isWarmup = q.op === 'add' || q.op === 'sub';
    let earnedStars = 0;
    let streakBonus = false;
    let justMetDailyTarget = false;

    if (isWarmup) {
      if (isCorrect) {
        addStars(1);
        earnedStars = 1;
      }
      ctx.updateHud(isCorrect);
    } else {
      const res = recordAnswer({
        key: q.factKey,
        isCorrect,
        starBonus: 1,
        level
      });
      earnedStars = res.earnedStars;
      streakBonus = res.streakBonus;
      justMetDailyTarget = res.justMetDailyTarget;
      ctx.updateHud(isCorrect);
    }

    if (isCorrect) {
      score += 1;
      sessionStars += earnedStars;
      ctx.audio.correct();
      const extraText = streakBonus ? ' (+1 bonus streak 🔥!)' : '';
      lastFeedback = {
        ok: true,
        title: `${pickPraise()}${extraText}`,
        text: `${q.shortPrompt} = ${q.answer}`
      };
      if (justMetDailyTarget) {
        ctx.launchConfetti(36);
        ctx.showToast('🎉 Target harian tercapai! Siap kirim laporan ke WA!');
      } else if (streakBonus) {
        ctx.launchConfetti(18);
      }
    } else {
      ctx.audio.wrong();
      const hint = buildHint(q);
      lastFeedback = {
        ok: false,
        title: `Tidak apa-apa! Jawaban yang tepat adalah ${q.answer}. Yuk lihat caranya:`,
        hint
      };
    }

    render();
  }

  function appendDigit(digit) {
    if (answered || typedValue.length >= 3) return;
    ctx.audio.tap();
    typedValue = typedValue === '0' ? digit : typedValue + digit;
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
    ctx.audio.tap();
    typedValue = '';
    updateNumpadDisplay();
  }

  function submitNumpad() {
    if (answered || typedValue === '') {
      ctx.showToast('Ketik angkanya dulu ya!');
      return;
    }
    handleAnswer(Number(typedValue));
  }

  function updateNumpadDisplay() {
    const el = container.querySelector('#numpad-display');
    if (!el) return;
    if (typedValue === '') {
      el.textContent = '?';
      el.classList.add('is-empty');
    } else {
      el.textContent = typedValue;
      el.classList.remove('is-empty');
    }
  }

  function goNext() {
    ctx.audio.tap();
    if (index + 1 >= questions.length) {
      recordSessionCompleted();
      phase = 'summary';
      if (score >= 8) {
        ctx.audio.win();
        ctx.launchConfetti(32);
      }
    } else {
      index += 1;
      answered = false;
      showHint = false;
      divHintMode = 'share';
      typedValue = '';
      lastFeedback = null;
      lastSelectedChoice = null;
    }
    render();
  }

  function render() {
    if (adventureCleanup) {
      adventureCleanup();
      adventureCleanup = null;
    }
    ctx.setNavLocked?.(phase === 'playing');
    if (phase === 'chooser') renderChooser();
    else if (phase === 'adventure') {
      adventureCleanup = renderAdventureView(container, ctx, () => {
        phase = 'chooser';
        render();
      });
    } else if (phase === 'setup') renderSetup();
    else if (phase === 'playing') renderQuestion();
    else renderSummary();
  }

  function renderChooser() {
    const adv = getAdventureProgress();
    const advStars = Object.values(adv.starsByStage || {}).reduce((a, b) => a + b, 0);

    container.innerHTML = `
      <header class="page-header">
        <h1>✏️ Pilih Mode Latihan</h1>
        <p>Mau latihan bebas per level atau berpetualang menaklukkan peta tantangan?</p>
      </header>

      <div class="realm-grid">
        <button type="button" class="realm-card realm-math" id="btn-quiz-regular">
          <div class="realm-badge">10 Soal</div>
          <div class="realm-icon" aria-hidden="true">✏️</div>
          <h2>Latihan Reguler</h2>
          <p>Pilih sendiri mode jawaban, operasi perkalian/pembagian, dan level kesulitan.</p>
          <span class="realm-meta">🎯 Hitung target harian orang tua</span>
          <span class="btn btn-primary btn-block">Mulai Latihan Reguler →</span>
        </button>

        <button type="button" class="realm-card realm-brain" id="btn-quiz-adventure">
          <div class="realm-badge">6 Babak Seru</div>
          <div class="realm-icon" aria-hidden="true">🗺️</div>
          <h2>Mode Adventure</h2>
          <p>Jelajahi peta tantangan +, −, ×, ÷ dari mudah sampai susah dengan soal cerita &amp; bonus tersembunyi!</p>
          <span class="realm-meta">⭐ Bintang Peta: ${advStars}/18 • Babak ${Math.min(adv.unlockedStage, 6)}/6</span>
          <span class="btn btn-mint btn-block">Masuk Mode Adventure →</span>
        </button>
      </div>
    `;

    container.querySelector('#btn-quiz-regular').addEventListener('click', () => {
      ctx.audio.tap();
      phase = 'setup';
      render();
    });

    container.querySelector('#btn-quiz-adventure').addEventListener('click', () => {
      ctx.audio.tap();
      phase = 'adventure';
      render();
    });
  }

  function renderSetup() {
    const modes = [
      { id: 'mc', emoji: '🔘', label: 'Pilihan Ganda', sub: 'Pilih 1 dari 4 opsi' },
      { id: 'numpad', emoji: '🔢', label: 'Input Manual', sub: 'Numpad besar di layar' }
    ];
    const cats = [
      { id: 'mul', emoji: '✖️', label: 'Perkalian', sub: 'Hitung a × b' },
      { id: 'div', emoji: '➗', label: 'Pembagian', sub: 'Kebalikan perkalian' },
      { id: 'mixed', emoji: '🔀', label: 'Campuran', sub: 'Kali & bagi bergantian' },
      { id: 'warmup', emoji: '🔥', label: 'Pemanasan (+ & −)', sub: 'Ganda & lompat puluhan' }
    ];
    const levels = [
      { id: 'easy', emoji: '🌱', label: 'Mudah', sub: 'Trik 1, 2, 5, 10' },
      { id: 'nine', emoji: '🖐️', label: 'Trik 9', sub: 'Pola & jari 9' },
      { id: 'core', emoji: '🌟', label: '15 Perkalian Inti', sub: '3×3 sampai 8×8' },
      { id: 'mixed', emoji: '🚀', label: 'Campuran', sub: 'Semua soal 1–10' }
    ];

    container.innerHTML = `
      <div class="realm-topbar">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-back-quiz-chooser">← Pilih Mode Latihan</button>
        <span class="badge badge-sky">✏️ Latihan Reguler</span>
      </div>

      <header class="page-header">
        <h1>✏️ Latihan Soal</h1>
        <p>Main santai tanpa timer! Pahami caranya, lalu selesaikan ${TOTAL_QUESTIONS} soal seru.</p>
      </header>

      <div class="card">
        <div class="setup-group">
          <span class="setup-label">1. Mode Jawaban</span>
          <div class="option-grid">
            ${modes
              .map(
                (m) => `
              <button type="button" class="choice-card ${mode === m.id ? 'selected' : ''}" data-mode="${m.id}">
                <span class="choice-emoji" aria-hidden="true">${m.emoji}</span>
                <span>${m.label}</span>
                <span class="choice-sub">${m.sub}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="setup-group">
          <span class="setup-label">2. Kategori</span>
          <div class="option-grid">
            ${cats
              .map(
                (c) => `
              <button type="button" class="choice-card ${category === c.id ? 'selected' : ''}" data-cat="${c.id}">
                <span class="choice-emoji" aria-hidden="true">${c.emoji}</span>
                <span>${c.label}</span>
                <span class="choice-sub">${c.sub}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="setup-group">
          <span class="setup-label">3. Level</span>
          ${
            category === 'warmup'
              ? '<div class="smart-tip-box"><div class="smart-tip-title">🔥 Mode Pemanasan Aktif</div><p class="smart-tip-desc">Berisi penjumlahan ganda, tambah lompat, dan pengurangan puluhan sebagai fondasi perkalian.</p></div>'
              : `<div class="option-grid">
            ${levels
              .map(
                (l) => `
              <button type="button" class="choice-card ${level === l.id ? 'selected' : ''}" data-level="${l.id}">
                <span class="choice-emoji" aria-hidden="true">${l.emoji}</span>
                <span>${l.label}</span>
                <span class="choice-sub">${l.sub}</span>
              </button>
            `
              )
              .join('')}
          </div>`
          }
        </div>

        <button type="button" class="btn btn-amber btn-lg btn-block" id="btn-start-quiz">🚀 Mulai Latihan (${TOTAL_QUESTIONS} Soal)</button>
      </div>
    `;

    container.querySelector('#btn-back-quiz-chooser').addEventListener('click', () => {
      ctx.audio.tap();
      phase = 'chooser';
      render();
    });

    container.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        mode = btn.dataset.mode;
        renderSetup();
      });
    });
    container.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        category = btn.dataset.cat;
        renderSetup();
      });
    });
    container.querySelectorAll('[data-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        level = btn.dataset.level;
        renderSetup();
      });
    });
    container.querySelector('#btn-start-quiz').addEventListener('click', startQuiz);
  }

  function renderQuestion() {
    const q = questions[index];
    const progressPct = Math.round(((index + (answered ? 1 : 0)) / questions.length) * 100);

    let answerAreaHTML = '';
    if (mode === 'mc') {
      answerAreaHTML = `
        <div class="answers-grid">
          ${q.choices
            .map((val) => {
              let cls = 'answer-btn';
              if (answered) {
                if (val === q.answer) cls += ' is-correct';
                else if (val === lastSelectedChoice) cls += ' is-wrong';
                else cls += ' is-muted';
              }
              return `<button type="button" class="${cls}" data-choice="${val}" ${answered ? 'disabled' : ''}>${val}</button>`;
            })
            .join('')}
        </div>
      `;
    } else {
      const displayCls = [
        'numpad-display',
        typedValue === '' ? 'is-empty' : '',
        answered && lastFeedback?.ok ? 'is-correct' : '',
        answered && !lastFeedback?.ok ? 'is-wrong' : ''
      ]
        .filter(Boolean)
        .join(' ');
      answerAreaHTML = `
        <div class="numpad-wrap">
          <div class="${displayCls}" id="numpad-display" aria-live="polite">${typedValue || '?'}</div>
          <div class="numpad-grid">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9]
              .map(
                (n) => `<button type="button" class="num-key" data-digit="${n}" ${answered ? 'disabled' : ''}>${n}</button>`
              )
              .join('')}
            <button type="button" class="num-key key-clear" id="btn-num-clear" ${answered ? 'disabled' : ''}>⌫</button>
            <button type="button" class="num-key" data-digit="0" ${answered ? 'disabled' : ''}>0</button>
            <button type="button" class="num-key key-submit" id="btn-num-submit" ${answered ? 'disabled' : ''}>Cek</button>
          </div>
        </div>
      `;
    }

    let feedbackHTML = '';
    if (answered && lastFeedback) {
      if (lastFeedback.ok) {
        feedbackHTML = `
          <div class="feedback-box ok" role="status">
            <div class="feedback-title">${lastFeedback.title}</div>
            <p class="feedback-hint">${lastFeedback.text}</p>
            ${q.op === 'mul' || q.op === 'div' ? renderFactFamilyCardHTML(q) : ''}
            <div class="feedback-actions">
              <button type="button" class="btn btn-mint" id="btn-next-q">
                ${index + 1 >= questions.length ? 'Lihat Hasil 🏆' : 'Soal Berikutnya →'}
              </button>
            </div>
          </div>
        `;
      } else {
        feedbackHTML = `
          <div class="feedback-box nope" role="status">
            <div class="feedback-title">${lastFeedback.title}</div>
            <p class="feedback-hint"><strong>${lastFeedback.hint.title}:</strong> ${lastFeedback.hint.text}</p>
            ${renderScaffoldHintHTML(q, { divMode: divHintMode, revealAnswer: true })}
            <div class="feedback-actions">
              <button type="button" class="btn btn-amber" id="btn-next-q">
                ${index + 1 >= questions.length ? 'Lihat Hasil 🏆' : 'Lanjut →'}
              </button>
            </div>
          </div>
        `;
      }
    }

    const scaffoldBtnHTML = !answered
      ? `
        <div class="hint-toggle-row">
          <button type="button" class="btn btn-soft btn-sm" id="btn-toggle-hint">
            ${showHint ? '🙈 Tutup Bantuan' : '💡 Bantuan / Cara Hitung'}
          </button>
        </div>
        ${showHint ? renderScaffoldHintHTML(q, { divMode: divHintMode, revealAnswer: false }) : ''}
      `
      : '';

    container.innerHTML = `
      <div class="quiz-hud">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-quiz-back">← Pengaturan</button>
        <span class="badge badge-sky tabular">Soal ${index + 1} / ${questions.length}</span>
        <span class="badge badge-mint tabular">✓ ${score} • 🌱 Santai</span>
      </div>
      <div class="progress-track progress-track-light" style="margin-bottom: 14px;">
        <div class="progress-fill progress-fill-sky" style="width: ${progressPct}%"></div>
      </div>

      <section class="question-card">
        <div class="question-meta">
          <span class="badge ${q.badgeClass}">${q.categoryLabel}</span>
        </div>
        <h1 class="question-prompt ${q.op === 'div' ? 'op-div' : ''} ${answered && !lastFeedback?.ok ? 'shake' : ''}">
          ${q.prompt}
        </h1>
        ${scaffoldBtnHTML}
        ${answerAreaHTML}
        ${feedbackHTML}
      </section>
    `;

    container.querySelector('#btn-quiz-back').addEventListener('click', () => {
      ctx.audio.tap();
      phase = 'setup';
      render();
    });

    const toggleHintBtn = container.querySelector('#btn-toggle-hint');
    if (toggleHintBtn) {
      toggleHintBtn.addEventListener('click', () => {
        ctx.audio.tap();
        showHint = !showHint;
        render();
      });
    }

    container.querySelectorAll('[data-div-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        divHintMode = btn.dataset.divMode;
        render();
      });
    });

    if (mode === 'mc') {
      container.querySelectorAll('[data-choice]').forEach((btn) => {
        btn.addEventListener('click', () => handleAnswer(Number(btn.dataset.choice)));
      });
    } else {
      container.querySelectorAll('[data-digit]').forEach((btn) => {
        btn.addEventListener('click', () => appendDigit(btn.dataset.digit));
      });
      const clearBtn = container.querySelector('#btn-num-clear');
      if (clearBtn) {
        clearBtn.addEventListener('click', backspaceDigit);
        clearBtn.addEventListener('dblclick', clearDigit);
      }
      const submitBtn = container.querySelector('#btn-num-submit');
      if (submitBtn) submitBtn.addEventListener('click', submitNumpad);
    }

    const nextBtn = container.querySelector('#btn-next-q');
    if (nextBtn) {
      nextBtn.addEventListener('click', goNext);
      const fb = container.querySelector('.feedback-box');
      if (fb && typeof fb.scrollIntoView === 'function') {
        fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }

  function renderSummary() {
    const pct = Math.round((score / questions.length) * 100);
    let emoji = '🏆';
    let title = 'Luar Biasa!';
    let message = 'Kamu sangat jago! Pertahankan terus ya!';
    if (pct < 50) {
      emoji = '🌱';
      title = 'Ayo Coba Lagi!';
      message = 'Tidak apa-apa! Lihat Panduan sebentar, pasti langsung bisa.';
    } else if (pct < 80) {
      emoji = '🌟';
      title = 'Bagus Sekali!';
      message = 'Sedikit lagi sempurna. Hebat usahamu!';
    }

    const report = getTodayReport();
    const ps = getParentSettings();
    const dailyBannerHTML = report.targetMet
      ? `<div class="daily-summary-banner is-done">🎉 <strong>Target Harian Tercapai!</strong> (${report.qualifyingCorrect}/${ps.targetCorrect} benar • ${report.qualifyingAccuracy}%). Yuk kirim laporan ke WA!</div>`
      : `<div class="daily-summary-banner">🎯 Progres target hari ini: <strong>${report.qualifyingCorrect}/${ps.targetCorrect}</strong> benar (${report.qualifyingAccuracy}%).</div>`;

    container.innerHTML = `
      <section class="card summary-card">
        <div class="summary-emoji" aria-hidden="true">${emoji}</div>
        <h2>${title}</h2>
        <p>${message}</p>

        <div class="summary-metrics">
          <div class="summary-metric">
            <strong style="color: var(--mint-700);">${score}/${questions.length}</strong>
            <span>Benar</span>
          </div>
          <div class="summary-metric">
            <strong style="color: var(--sky-700);">${pct}%</strong>
            <span>Akurasi</span>
          </div>
          <div class="summary-metric">
            <strong style="color: var(--amber-600);">+${sessionStars} ⭐</strong>
            <span>Bintang</span>
          </div>
        </div>

        ${dailyBannerHTML}

        <div class="summary-actions">
          <button type="button" class="btn btn-mint btn-lg" id="btn-share-wa-status">📲 Bagikan ke Status WA</button>
          ${report.targetMet ? '<button type="button" class="btn btn-primary btn-lg" id="btn-to-report">📊 Kirim Laporan WA</button>' : ''}
          <button type="button" class="btn btn-amber btn-lg" id="btn-retry">🔄 Main Lagi</button>
          <button type="button" class="btn btn-ghost btn-lg" id="btn-setup">⚙️ Ganti Level</button>
          <button type="button" class="btn btn-soft btn-lg" id="btn-to-guide">📘 Cek Panduan</button>
        </div>
      </section>
    `;

    container.querySelector('#btn-share-wa-status').addEventListener('click', () => {
      ctx.audio.tap();
      shareAchievementToWAStatus({
        badgeEmoji: emoji,
        modeLabel: '✏️ Latihan Soal',
        title,
        subtitle: message,
        metrics: [
          { value: `${score}/${questions.length}`, label: 'Benar', color: '#047857' },
          { value: `${pct}%`, label: 'Akurasi', color: '#0369A1' },
          { value: `+${sessionStars} ⭐`, label: 'Bintang', color: '#D97706' }
        ],
        onToast: ctx.showToast
      });
    });

    const toReportBtn = container.querySelector('#btn-to-report');
    if (toReportBtn) {
      toReportBtn.addEventListener('click', () => {
        ctx.audio.tap();
        ctx.navigate('parent');
      });
    }
    container.querySelector('#btn-retry').addEventListener('click', startQuiz);
    container.querySelector('#btn-setup').addEventListener('click', () => {
      ctx.audio.tap();
      phase = 'setup';
      render();
    });
    container.querySelector('#btn-to-guide').addEventListener('click', () => {
      ctx.audio.tap();
      ctx.navigate('guide');
    });
  }

  render();

  return () => {
    if (adventureCleanup) adventureCleanup();
    ctx.setNavLocked?.(false);
    window.removeEventListener('keydown', onKeyDown);
  };
}
