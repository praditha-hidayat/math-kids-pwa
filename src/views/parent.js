import {
  buildWhatsAppReportMessage,
  buildWhatsAppUrl,
  getDailyHistoryReports,
  getParentSettings,
  getTodayReport,
  MIN_LEVEL_OPTIONS,
  resetProgress,
  toggleDayBonusClaimed,
  updateParentSettings,
  verifyParentPin
} from '../lib/storage.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  return ok;
}

export function renderParentView(container, ctx, initialParams = {}) {
  let activeTab = initialParams.tab === 'settings' ? 'settings' : 'report';
  let unlocked = false;
  let pinInput = '';
  let pinError = '';
  let verifyResult = null;

  function render() {
    container.innerHTML = `
      <header class="page-header">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
          <div>
            <h1>📊 Laporan &amp; Orang Tua</h1>
            <p>Pantau target harian, kirim laporan ke Grup WA, dan atur bonus waktu HP Family Link.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-parent-home">← Beranda</button>
        </div>
      </header>

      <div class="tab-bar" role="tablist" aria-label="Menu laporan dan orang tua">
        <button type="button" class="tab-btn ${activeTab === 'report' ? 'active' : ''}" data-ptab="report" role="tab">📲 Laporan Hari Ini</button>
        <button type="button" class="tab-btn ${activeTab === 'settings' ? 'active' : ''}" data-ptab="settings" role="tab">🔒 Pengaturan Orang Tua</button>
      </div>

      <div id="parent-body"></div>
    `;

    container.querySelector('#btn-parent-home').addEventListener('click', () => {
      ctx.audio.tap();
      ctx.navigate('home');
    });

    container.querySelectorAll('[data-ptab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        activeTab = btn.dataset.ptab;
        pinError = '';
        render();
      });
    });

    const body = container.querySelector('#parent-body');
    if (activeTab === 'report') renderReportTab(body);
    else if (!unlocked) renderPinGate(body);
    else renderSettingsTab(body);
  }

  function renderReportTab(body) {
    const report = getTodayReport();
    const ps = getParentSettings();
    const history = getDailyHistoryReports();
    const waUrl = buildWhatsAppUrl(report);
    const isDirect = ps.waTargetMode === 'direct' && Boolean(ps.parentPhone);
    const waHint = isDirect
      ? `Mengirim langsung ke nomor WA +${ps.parentPhone}.`
      : 'Membuka WA agar bisa pilih <strong>Grup Keluarga</strong> atau kontak orang tua.';

    const levelLabels = [
      { key: 'easy', label: 'Mudah (1,2,5,10)' },
      { key: 'nine', label: 'Trik 9' },
      { key: 'core', label: '15 Perkalian Inti' },
      { key: 'mixed', label: 'Campuran' }
    ];

    body.innerHTML = `
      <section class="card target-hero ${report.targetMet ? 'is-met' : ''}">
        <div class="target-hero-head">
          <div>
            <span class="badge ${report.targetMet ? 'badge-mint' : 'badge-amber'}">
              ${report.targetMet ? '✅ Target Tercapai!' : '🎯 Target Harian'}
            </span>
            <h2 class="target-hero-title">
              ${
                report.targetMet
                  ? `Hebat! Boleh klaim bonus +${ps.bonusMinutes} menit!`
                  : `Kurang ${Math.max(0, ps.targetCorrect - report.qualifyingCorrect)} soal benar lagi`
              }
            </h2>
            <p class="section-subtitle">
              ${escapeHtml(report.dateLabel)} • Syarat: <strong>${escapeHtml(report.minLevelOption.short)}</strong>, min. <strong>${ps.targetCorrect} benar</strong> &amp; akurasi <strong>≥ ${ps.targetAccuracy}%</strong>.
            </p>
          </div>
          ${report.bonusClaimed ? '<span class="badge badge-sky">🎁 Bonus Diberikan</span>' : ''}
        </div>

        <div class="target-bars">
          <div>
            <div class="progress-meta">
              <span>Soal Benar (Syarat)</span>
              <span class="tabular">${report.qualifyingCorrect} / ${ps.targetCorrect}</span>
            </div>
            <div class="progress-track progress-track-light">
              <div class="progress-fill ${report.metCorrect ? 'progress-fill-mint' : 'progress-fill-sky'}" style="width: ${report.progressPct}%"></div>
            </div>
          </div>
          <div>
            <div class="progress-meta">
              <span>Akurasi Soal Syarat</span>
              <span class="tabular">${report.qualifyingAccuracy}% / ${ps.targetAccuracy}%</span>
            </div>
            <div class="progress-track progress-track-light">
              <div class="progress-fill ${report.metAccuracy ? 'progress-fill-mint' : ''}" style="width: ${Math.min(100, report.qualifyingAccuracy)}%"></div>
            </div>
          </div>
        </div>

        <div class="summary-metrics" style="max-width:none; margin:16px 0 12px;">
          <div class="summary-metric">
            <strong style="color: var(--mint-700);">${report.correct}/${report.answered}</strong>
            <span>Total Hari Ini</span>
          </div>
          <div class="summary-metric">
            <strong style="color: var(--amber-600);">+${report.stars} ⭐</strong>
            <span>Bintang Hari Ini</span>
          </div>
          <div class="summary-metric">
            <strong style="color: var(--sky-700);">${report.sessionsCompleted}</strong>
            <span>Sesi Selesai</span>
          </div>
        </div>

        <div class="proof-code-box">
          <div>
            <span class="proof-label">Kode Bukti Harian (Anti-Edit)</span>
            <strong class="proof-value tabular" id="proof-code-text">${escapeHtml(report.verificationCode)}</strong>
          </div>
          <button type="button" class="btn btn-soft btn-sm" id="btn-copy-code">📋 Salin Kode</button>
        </div>

        <div class="wa-share-area">
          <a
            href="${waUrl}"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-mint btn-lg btn-block"
            id="btn-send-wa"
          >
            📲 Kirim Laporan ke WA ${isDirect ? 'Orang Tua' : '(Pilih Grup / Kontak)'}
          </a>
          <button type="button" class="btn btn-ghost btn-block" id="btn-copy-msg">📋 Salin Teks Laporan</button>
          <p class="wa-hint">${waHint}</p>
        </div>
      </section>

      <section class="card" style="margin-top: 16px;">
        <h2 class="section-title">🧩 Rincian Level Hari Ini</h2>
        <div class="level-breakdown-grid">
          ${levelLabels
            .map((lv) => {
              const stat = report.byLevel[lv.key] || { a: 0, c: 0 };
              const acc = stat.a > 0 ? Math.round((stat.c / stat.a) * 100) : 0;
              return `
                <div class="level-stat-item">
                  <strong>${lv.label}</strong>
                  <span class="tabular">${stat.c}/${stat.a} benar (${acc}%)</span>
                </div>
              `;
            })
            .join('')}
        </div>
      </section>

      <section class="card" style="margin-top: 16px;">
        <h2 class="section-title">📅 Riwayat 14 Hari Terakhir</h2>
        <p class="section-subtitle">Status target otomatis dihitung berdasarkan pengaturan orang tua saat ini.</p>
        <div class="history-list">
          ${history
            .map(
              (h) => `
              <div class="history-row ${h.targetMet ? 'is-met' : ''}">
                <div class="history-date">
                  <strong>${escapeHtml(h.dateLabel)}</strong>
                  <span>${h.sessionsCompleted} sesi • ⭐ +${h.stars}</span>
                </div>
                <div class="history-nums tabular">
                  <strong>${h.qualifyingCorrect}/${h.qualifyingAnswered}</strong>
                  <span>Akurasi ${h.qualifyingAccuracy}%</span>
                </div>
                <div class="history-status">
                  ${h.bonusClaimed ? '<span class="badge badge-sky">🎁 Bonus</span>' : ''}
                  <span class="badge ${h.targetMet ? 'badge-mint' : 'badge-amber'}">
                    ${h.targetMet ? '✅ Tercapai' : (h.answered === 0 ? '— Kosong' : '⏳ Belum')}
                  </span>
                </div>
              </div>
            `
            )
            .join('')}
        </div>
      </section>
    `;

    body.querySelector('#btn-copy-code').addEventListener('click', async () => {
      ctx.audio.tap();
      const ok = await copyText(report.verificationCode);
      ctx.showToast(ok ? 'Kode bukti disalin!' : 'Gagal menyalin kode.');
    });

    body.querySelector('#btn-copy-msg').addEventListener('click', async () => {
      ctx.audio.tap();
      const ok = await copyText(buildWhatsAppReportMessage(report));
      ctx.showToast(ok ? 'Teks laporan disalin! Siap ditempel ke Grup WA.' : 'Gagal menyalin teks.');
    });

    body.querySelector('#btn-send-wa').addEventListener('click', () => {
      ctx.audio.tap();
    });
  }

  function renderPinGate(body) {
    const ps = getParentSettings();
    const dots = Array.from({ length: 4 }, (_, i) => {
      const filled = i < pinInput.length;
      return `<span class="pin-dot ${filled ? 'filled' : ''}"></span>`;
    }).join('');

    body.innerHTML = `
      <section class="card pin-card">
        <div class="pin-lock-icon" aria-hidden="true">🔒</div>
        <h2>Masukkan PIN Orang Tua</h2>
        <p class="section-subtitle">
          Area ini untuk mengatur target harian, tujuan WA, status bonus Family Link, dan reset kemajuan.
        </p>
        ${!ps.pinChanged ? '<span class="badge badge-amber" style="margin-top:8px;">PIN awal: 1234 (disarankan segera diganti)</span>' : ''}

        <div class="pin-dots ${pinError ? 'shake' : ''}" aria-label="${pinInput.length} dari 4 digit terisi">${dots}</div>
        ${pinError ? `<p class="pin-error">${escapeHtml(pinError)}</p>` : ''}

        <div class="numpad-wrap" style="margin-top: 12px;">
          <div class="numpad-grid">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9]
              .map((n) => `<button type="button" class="num-key" data-pin-digit="${n}">${n}</button>`)
              .join('')}
            <button type="button" class="num-key key-clear" id="btn-pin-back">⌫</button>
            <button type="button" class="num-key" data-pin-digit="0">0</button>
            <button type="button" class="num-key key-submit" id="btn-pin-enter">OK</button>
          </div>
        </div>
      </section>
    `;

    const submitPin = () => {
      if (verifyParentPin(pinInput)) {
        ctx.audio.correct();
        unlocked = true;
        pinInput = '';
        pinError = '';
        render();
      } else {
        ctx.audio.wrong();
        pinInput = '';
        pinError = 'PIN salah. Coba lagi ya!';
        renderPinGate(body);
      }
    };

    body.querySelectorAll('[data-pin-digit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (pinInput.length >= 4) return;
        ctx.audio.tap();
        pinInput += btn.dataset.pinDigit;
        pinError = '';
        if (pinInput.length === 4) {
          submitPin();
        } else {
          renderPinGate(body);
        }
      });
    });

    body.querySelector('#btn-pin-back').addEventListener('click', () => {
      ctx.audio.tap();
      pinInput = pinInput.slice(0, -1);
      pinError = '';
      renderPinGate(body);
    });

    body.querySelector('#btn-pin-enter').addEventListener('click', submitPin);
  }

  function renderSettingsTab(body) {
    const ps = getParentSettings();
    const today = getTodayReport();

    body.innerHTML = `
      <section class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
          <h2 class="section-title">⚙️ Pengaturan Target &amp; WA</h2>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-lock-parent">🔒 Kunci</button>
        </div>

        <form id="parent-settings-form" class="settings-form">
          <div class="field-group">
            <label for="inp-child-name">Nama Anak (opsional, tampil di laporan WA)</label>
            <input type="text" id="inp-child-name" class="text-input" maxlength="30" placeholder="Contoh: Rafi" value="${escapeHtml(ps.childName)}">
          </div>

          <div class="field-group">
            <span class="field-label">Tujuan Kirim WhatsApp</span>
            <div class="option-grid">
              <button type="button" class="choice-card ${ps.waTargetMode === 'picker' ? 'selected' : ''}" data-wa-mode="picker">
                <span class="choice-emoji" aria-hidden="true">👨‍👩‍👧</span>
                <span>Pilih Grup / Kontak</span>
                <span class="choice-sub">Bisa kirim ke Grup Keluarga</span>
              </button>
              <button type="button" class="choice-card ${ps.waTargetMode === 'direct' ? 'selected' : ''}" data-wa-mode="direct">
                <span class="choice-emoji" aria-hidden="true">📱</span>
                <span>Nomor Pribadi</span>
                <span class="choice-sub">Langsung ke 1 nomor WA</span>
              </button>
            </div>
            <p class="field-help">
              WhatsApp tidak mengizinkan link langsung ke grup tertentu dengan teks otomatis. Dengan mode <strong>Pilih Grup / Kontak</strong>, teks laporan langsung terisi dan anak cukup memilih <strong>Grup Keluarga</strong> (pin grupnya di atas WA agar makin cepat!).
            </p>
          </div>

          <div class="field-group ${ps.waTargetMode === 'direct' ? '' : 'hidden'}" id="phone-field-wrap">
            <label for="inp-parent-phone">Nomor WA Orang Tua</label>
            <input type="tel" id="inp-parent-phone" class="text-input" placeholder="081234567890" value="${escapeHtml(ps.parentPhone)}">
            <p class="field-help">Boleh diawali 08... atau 628... (otomatis dirapikan).</p>
          </div>

          <div class="settings-row-2">
            <div class="field-group">
              <label for="inp-target-correct">Target Soal Benar / Hari</label>
              <input type="number" id="inp-target-correct" class="text-input tabular" min="5" max="100" value="${ps.targetCorrect}">
            </div>
            <div class="field-group">
              <label for="inp-target-acc">Target Akurasi Minimal (%)</label>
              <input type="number" id="inp-target-acc" class="text-input tabular" min="50" max="100" value="${ps.targetAccuracy}">
            </div>
          </div>

          <div class="settings-row-2">
            <div class="field-group">
              <label for="sel-min-level">Syarat Level Soal</label>
              <select id="sel-min-level" class="text-input">
                ${MIN_LEVEL_OPTIONS.map(
                  (o) => `<option value="${o.id}" ${ps.minLevel === o.id ? 'selected' : ''}>${o.label}</option>`
                ).join('')}
              </select>
            </div>
            <div class="field-group">
              <label for="inp-bonus-min">Bonus Waktu Family Link (menit)</label>
              <input type="number" id="inp-bonus-min" class="text-input tabular" min="5" max="180" value="${ps.bonusMinutes}">
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-block">💾 Simpan Pengaturan</button>
        </form>
      </section>

      <section class="card" style="margin-top: 16px;">
        <h2 class="section-title">🎁 Bonus Family Link Hari Ini</h2>
        <p class="section-subtitle">
          Status hari ini: <strong>${today.targetMet ? 'Target tercapai!' : 'Belum tercapai'}</strong> (${today.qualifyingCorrect}/${ps.targetCorrect} benar, ${today.qualifyingAccuracy}%).
        </p>
        <button type="button" class="btn ${today.bonusClaimed ? 'btn-ghost' : 'btn-mint'} btn-block" id="btn-toggle-bonus" style="margin-top:12px;">
          ${today.bonusClaimed ? '✓ Bonus Sudah Diberikan (Batalkan)' : `🎁 Tandai Bonus +${ps.bonusMinutes} Menit Sudah Diberikan`}
        </button>
      </section>

      <section class="card" style="margin-top: 16px;">
        <h2 class="section-title">🔎 Verifikasi Kode Bukti WA</h2>
        <p class="section-subtitle">Tempel kode dari pesan WA untuk mencocokkan dengan catatan asli di perangkat ini.</p>
        <div class="verify-row">
          <input type="text" id="inp-verify-code" class="text-input tabular" placeholder="KB-2312-20B-90-XXXX">
          <button type="button" class="btn btn-soft" id="btn-verify-code">Cek</button>
        </div>
        ${
          verifyResult
            ? `<p class="verify-result ${verifyResult.ok ? 'ok' : 'nope'}">${escapeHtml(verifyResult.message)}</p>`
            : ''
        }
      </section>

      <section class="card" style="margin-top: 16px;">
        <h2 class="section-title">🔑 Ganti PIN &amp; Reset Data</h2>
        <div class="verify-row" style="margin-top:10px;">
          <input type="password" inputmode="numeric" maxlength="4" id="inp-new-pin" class="text-input tabular" placeholder="PIN baru (4 angka)">
          <button type="button" class="btn btn-amber" id="btn-save-pin">Ganti PIN</button>
        </div>
        <div style="margin-top:16px; padding-top:14px; border-top:2px solid var(--line-soft); display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
          <span class="section-subtitle" style="margin:0;">Hapus semua bintang, riwayat harian, dan progres latihan.</span>
          <button type="button" class="btn btn-berry btn-sm" id="btn-reset-all">🔄 Reset Kemajuan</button>
        </div>
      </section>
    `;

    let selectedWaMode = ps.waTargetMode || 'picker';

    body.querySelector('#btn-lock-parent').addEventListener('click', () => {
      ctx.audio.tap();
      unlocked = false;
      render();
    });

    body.querySelectorAll('[data-wa-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        selectedWaMode = btn.dataset.waMode;
        body.querySelectorAll('[data-wa-mode]').forEach((b) =>
          b.classList.toggle('selected', b.dataset.waMode === selectedWaMode)
        );
        body.querySelector('#phone-field-wrap').classList.toggle('hidden', selectedWaMode !== 'direct');
      });
    });

    body.querySelector('#parent-settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      ctx.audio.tap();
      updateParentSettings({
        childName: body.querySelector('#inp-child-name').value.trim(),
        waTargetMode: selectedWaMode,
        parentPhone: body.querySelector('#inp-parent-phone').value,
        targetCorrect: body.querySelector('#inp-target-correct').value,
        targetAccuracy: body.querySelector('#inp-target-acc').value,
        minLevel: body.querySelector('#sel-min-level').value,
        bonusMinutes: body.querySelector('#inp-bonus-min').value
      });
      ctx.showToast('Pengaturan orang tua disimpan! ✅');
      renderSettingsTab(body);
    });

    body.querySelector('#btn-toggle-bonus').addEventListener('click', () => {
      ctx.audio.tap();
      const claimed = toggleDayBonusClaimed();
      ctx.showToast(claimed ? 'Bonus hari ini ditandai sudah diberikan 🎁' : 'Status bonus dibatalkan.');
      renderSettingsTab(body);
    });

    body.querySelector('#btn-verify-code').addEventListener('click', () => {
      ctx.audio.tap();
      const raw = body.querySelector('#inp-verify-code').value.trim().toUpperCase().replace(/\*/g, '');
      if (!raw) {
        verifyResult = { ok: false, message: 'Masukkan kode bukti terlebih dahulu.' };
      } else {
        const match = getDailyHistoryReports().find((r) => r.verificationCode.toUpperCase() === raw);
        if (match) {
          verifyResult = {
            ok: true,
            message: `✅ Valid! Cocok dengan tanggal ${match.dateLabel}: ${match.qualifyingCorrect}/${match.qualifyingAnswered} benar (${match.qualifyingAccuracy}%), ⭐ +${match.stars}.`
          };
        } else {
          verifyResult = {
            ok: false,
            message: '❌ Kode tidak cocok dengan catatan 14 hari terakhir (kemungkinan diubah atau berbeda perangkat/PIN).'
          };
        }
      }
      renderSettingsTab(body);
    });

    body.querySelector('#btn-save-pin').addEventListener('click', () => {
      const nextPin = body.querySelector('#inp-new-pin').value.trim();
      if (!/^\d{4}$/.test(nextPin)) {
        ctx.showToast('PIN harus terdiri dari 4 angka.');
        return;
      }
      updateParentSettings({ pin: nextPin });
      ctx.audio.correct();
      ctx.showToast('PIN orang tua berhasil diperbarui! 🔑');
      renderSettingsTab(body);
    });

    body.querySelector('#btn-reset-all').addEventListener('click', () => {
      const ok = window.confirm('Yakin mau menghapus semua bintang, streak, dan riwayat harian? (Pengaturan orang tua & PIN tetap disimpan.)');
      if (!ok) return;
      resetProgress({ keepSettings: true });
      ctx.updateHud();
      ctx.showToast('Kemajuan belajar sudah direset.');
      renderSettingsTab(body);
    });
  }

  render();
  return () => {};
}
