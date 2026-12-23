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
        <button type="button" class="btn btn-amber btn-lg" id="btn-mini-again">${againLabel}</button>
        <button type="button" class="btn btn-ghost btn-lg" id="btn-mini-menu">🎮 Pilih Game</button>
      </div>
    </section>
  `;

  container.querySelector('#btn-mini-again').addEventListener('click', onAgain);
  container.querySelector('#btn-mini-menu').addEventListener('click', onMenu);
}
