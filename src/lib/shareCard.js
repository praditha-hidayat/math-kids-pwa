import { getParentSettings, getState } from './storage.js';

function getAppShareUrl() {
  try {
    return `${window.location.origin}${window.location.pathname}`;
  } catch {
    return 'https://kalibagi15.app';
  }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let currentY = y;
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
      linesDrawn += 1;
      if (linesDrawn >= maxLines - 1) {
        break;
      }
    } else {
      line = testLine;
    }
  }
  if (line && linesDrawn < maxLines) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

export async function generateAchievementImageBlob({
  badgeEmoji = '🏆',
  modeLabel = 'Latihan Matematika',
  title = 'Hebat Sekali!',
  subtitle = '',
  metrics = [],
  childName = '',
  totalStars = 0,
  appUrl = getAppShareUrl()
}) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#0284C7');
  grad.addColorStop(0.5, '#0EA5E9');
  grad.addColorStop(1, '#10B981');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Decorative circles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.beginPath();
  ctx.arc(140, 220, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(960, 420, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(180, 1680, 240, 0, Math.PI * 2);
  ctx.fill();

  // Top app header pill
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  drawRoundedRect(ctx, 210, 110, 660, 76, 38);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✨ KaliBagi 15 • Bintang Matematika', W / 2, 160);

  // Main white card
  ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
  drawRoundedRect(ctx, 72, 240, W - 144, 1340, 56);
  ctx.fill();

  // Mode badge
  ctx.fillStyle = '#E0F2FE';
  drawRoundedRect(ctx, 290, 300, 500, 64, 32);
  ctx.fill();
  ctx.fillStyle = '#0369A1';
  ctx.font = '800 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(modeLabel, W / 2, 343);

  // Big emoji circle
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.arc(W / 2, 520, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#FBBF24';
  ctx.stroke();

  ctx.font = '126px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badgeEmoji, W / 2, 565);

  // Child name
  const displayName = childName.trim() || 'Jagoan Matematika';
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 50px system-ui, -apple-system, sans-serif';
  ctx.fillText(displayName, W / 2, 725);

  // Title
  ctx.fillStyle = '#0284C7';
  ctx.font = '900 58px system-ui, -apple-system, sans-serif';
  const afterTitleY = wrapText(ctx, title, W / 2, 815, W - 240, 68, 2);

  // Subtitle
  ctx.fillStyle = '#475569';
  ctx.font = '600 34px system-ui, -apple-system, sans-serif';
  wrapText(ctx, subtitle, W / 2, afterTitleY + 12, W - 240, 46, 3);

  // Metrics grid (up to 3)
  const shown = metrics.slice(0, 3);
  if (shown.length > 0) {
    const gap = 24;
    const cardW = (W - 220 - gap * (shown.length - 1)) / shown.length;
    const startX = 110;
    const boxY = 1060;
    const boxH = 220;

    shown.forEach((m, i) => {
      const bx = startX + i * (cardW + gap);
      ctx.fillStyle = '#F8FAFC';
      drawRoundedRect(ctx, bx, boxY, cardW, boxH, 30);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#E2E8F0';
      ctx.stroke();

      ctx.fillStyle = m.color || '#0284C7';
      ctx.font = '900 56px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(m.value), bx + cardW / 2, boxY + 106);

      ctx.fillStyle = '#64748B';
      ctx.font = '700 28px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(m.label), bx + cardW / 2, boxY + 168);
    });
  }

  // Total stars pill
  ctx.fillStyle = '#FFFBEB';
  drawRoundedRect(ctx, 210, 1345, 660, 100, 50);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#FCD34D';
  ctx.stroke();
  ctx.fillStyle = '#B45309';
  ctx.font = '900 38px system-ui, -apple-system, sans-serif';
  ctx.fillText(`⭐ Total Bintang Terkumpul: ${totalStars}`, W / 2, 1409);

  // Footer CTA with app link
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 34px system-ui, -apple-system, sans-serif';
  ctx.fillText('Ayo ikut latihan matematika seru di:', W / 2, 1680);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  drawRoundedRect(ctx, 90, 1715, W - 180, 82, 28);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px system-ui, -apple-system, sans-serif';
  ctx.fillText(appUrl, W / 2, 1767);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

function showShareFallbackModal({ blob, caption, appUrl, onToast }) {
  const existing = document.getElementById('wa-share-modal');
  if (existing) existing.remove();

  const imgUrl = URL.createObjectURL(blob);
  const modal = document.createElement('div');
  modal.id = 'wa-share-modal';
  modal.className = 'share-modal-backdrop';
  modal.innerHTML = `
    <div class="share-modal-card" role="dialog" aria-modal="true" aria-label="Bagikan ke Status WA">
      <div class="share-modal-head">
        <h3>📲 Kartu Status WhatsApp</h3>
        <button type="button" class="btn-dismiss" id="btn-close-share-modal" aria-label="Tutup">✕</button>
      </div>
      <p class="share-modal-hint">Unduh gambar ini lalu unggah ke <strong>Status WhatsApp</strong>, atau salin teks &amp; link aplikasinya!</p>
      <div class="share-preview-wrap">
        <img src="${imgUrl}" alt="Pratinjau kartu pencapaian" class="share-preview-img">
      </div>
      <div class="share-modal-actions">
        <a href="${imgUrl}" download="pencapaian-kalibagi15.png" class="btn btn-mint btn-block" id="btn-download-card">⬇️ Unduh Gambar</a>
        <button type="button" class="btn btn-amber btn-block" id="btn-copy-caption">📋 Salin Teks &amp; Link</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  function closeModal() {
    URL.revokeObjectURL(imgUrl);
    modal.remove();
  }

  modal.querySelector('#btn-close-share-modal').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  modal.querySelector('#btn-copy-caption').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(`${caption}\n${appUrl}`);
      onToast?.('📋 Teks & link berhasil disalin!');
    } catch {
      onToast?.('Salin manual link: ' + appUrl);
    }
  });
}

export async function shareAchievementToWAStatus({
  badgeEmoji = '🏆',
  modeLabel = 'Latihan Matematika',
  title = 'Hebat Sekali!',
  subtitle = '',
  metrics = [],
  onToast
}) {
  const s = getState();
  const ps = getParentSettings();
  const childName = ps.childName?.trim() || '';
  const appUrl = getAppShareUrl();

  const blob = await generateAchievementImageBlob({
    badgeEmoji,
    modeLabel,
    title,
    subtitle,
    metrics,
    childName,
    totalStars: s.stars,
    appUrl
  });

  if (!blob) {
    onToast?.('Gagal membuat gambar pencapaian.');
    return;
  }

  const file = new File([blob], 'pencapaian-kalibagi15.png', { type: 'image/png' });
  const nameText = childName || 'Aku';
  const caption = `${badgeEmoji} ${nameText} baru saja menyelesaikan ${modeLabel}: ${title}! (Total ⭐ ${s.stars})\nAyo main & belajar bersama di:`;

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: `Pencapaian ${modeLabel} — KaliBagi 15`,
        text: `${caption} ${appUrl}`
      });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  showShareFallbackModal({ blob, caption, appUrl, onToast });
}
