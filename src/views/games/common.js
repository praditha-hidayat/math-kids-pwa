import { shareAchievementToWAStatus } from '../../lib/shareCard.js';

/**
 * Shared summary card renderer for mini-games.
 */
export function renderGameSummary(container, {
  emoji,
  title,
  subtitle,
  metrics,
  againLabel = '🔄 Main Lagi',
  onAgain,
  onMenu
}) {
  container.innerHTML = `
    <section class="card summary-card">
      <div class="summary-emoji" aria-hidden="true">${emoji}</div>
      <h2>${title}</h2>
      <p>${subtitle}</p>
      <div class="summary-metrics">
        ${metrics
          .map(
            (m) => `
          <div class="summary-metric">
            <strong style="color: ${m.color || 'var(--sky-700)'};">${m.value}</strong>
            <span>${m.label}</span>
          </div>
        `
          )
          .join('')}
      </div>
      <div class="summary-actions">
        <button type="button" class="btn btn-mint btn-lg" id="btn-mini-share-wa">📲 Bagikan ke Status WA</button>
        <button type="button" class="btn btn-amber btn-lg" id="btn-mini-again">${againLabel}</button>
        <button type="button" class="btn btn-ghost btn-lg" id="btn-mini-menu">🎮 Pilih Game</button>
      </div>
    </section>
  `;

  container.querySelector('#btn-mini-share-wa').addEventListener('click', () => {
    shareAchievementToWAStatus({
      badgeEmoji: emoji,
      modeLabel: '🎮 Arena Mini-Game',
      title,
      subtitle,
      metrics
    });
  });
  container.querySelector('#btn-mini-again').addEventListener('click', onAgain);
  container.querySelector('#btn-mini-menu').addEventListener('click', onMenu);
}

/**
 * Layar instruksi + tombol Mulai + hitung mundur 3 detik sebelum game dimulai.
 */
export function renderGameIntro(container, ctx, {
  emoji,
  title,
  badgeText,
  instructions,
  onStart,
  onBack
}) {
  let countdownId = null;
  let cancelled = false;

  function cleanup() {
    cancelled = true;
    if (countdownId) {
      clearTimeout(countdownId);
      countdownId = null;
    }
  }

  function startCountdown() {
    let count = 3;
    ctx.setNavLocked?.(true, '🔒 Bersiap! Hitung mundur sedang berjalan.');

    function renderStep() {
      if (cancelled) return;
      if (count <= 0) {
        ctx.audio.correct();
        onStart();
        return;
      }

      ctx.audio.tick();
      container.innerHTML = `
        <div class="quiz-hud">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-cd-cancel">← Batal</button>
          <span class="badge badge-sky">${emoji} ${title}</span>
        </div>

        <section class="card intro-card countdown-card">
          <p class="countdown-label">Bersiaplah...</p>
          <div class="countdown-number" key="${count}">${count}</div>
          <p class="countdown-sub">Permainan segera dimulai!</p>
        </section>
      `;

      container.querySelector('#btn-cd-cancel').addEventListener('click', () => {
        ctx.audio.tap();
        cleanup();
        ctx.setNavLocked?.(false);
        onBack();
      });

      count -= 1;
      countdownId = setTimeout(renderStep, 1000);
    }

    renderStep();
  }

  container.innerHTML = `
    <div class="quiz-hud">
      <button type="button" class="btn btn-ghost btn-sm" id="btn-intro-back">← Pilih Game</button>
      ${badgeText ? `<span class="badge badge-sky">${badgeText}</span>` : ''}
    </div>

    <section class="card intro-card">
      <div class="intro-emoji" aria-hidden="true">${emoji}</div>
      <h2>${title}</h2>
      <div class="intro-rules">
        <strong>Cara Bermain:</strong>
        <ul>
          ${instructions.map((line) => `<li>${line}</li>`).join('')}
        </ul>
      </div>
      <div class="intro-actions">
        <button type="button" class="btn btn-amber btn-lg btn-block" id="btn-intro-start">🚀 Mulai Main!</button>
      </div>
    </section>
  `;

  container.querySelector('#btn-intro-back').addEventListener('click', () => {
    ctx.audio.tap();
    cleanup();
    onBack();
  });

  container.querySelector('#btn-intro-start').addEventListener('click', () => {
    ctx.audio.tap();
    startCountdown();
  });

  return cleanup;
}
