import { CORE_FACTS } from '../data/coreFacts.js';
import {
  getCoreMasteryCount,
  getParentSettings,
  getState,
  getTodayReport
} from '../lib/storage.js';

export function renderHomeView(container, ctx) {
  const state = getState();
  const mastered = getCoreMasteryCount();
  const totalCore = CORE_FACTS.length;
  const pct = Math.round((mastered / totalCore) * 100);
  const accuracy =
    state.totalAnswered > 0
      ? Math.round((state.totalCorrect / state.totalAnswered) * 100)
      : 0;

  const today = getTodayReport();
  const ps = getParentSettings();

  container.innerHTML = `
    <section class="hero-card">
      <div class="hero-content">
        <span class="hero-eyebrow">Metode Pintar Kelas 3 SD</span>
        <h1>Cukup Kuasai 15 Perkalian Inti!</h1>
        <p>Tidak perlu hafal 100 perkalian! Pakai trik 1, 2, 5, 9, 10 dan cukup pelajari 15 pasangan inti untuk menaklukkan perkalian &amp; pembagian.</p>
        <div class="hero-actions">
          <button type="button" class="btn btn-amber btn-lg" data-go="quiz">✏️ Mulai Latihan</button>
          <button type="button" class="btn btn-ghost btn-lg" data-go="guide">📘 Buka Panduan</button>
        </div>
      </div>
      <div class="hero-progress">
        <div class="progress-meta">
          <span>Penguasaan 15 Perkalian Inti</span>
          <span class="tabular">${mastered} / ${totalCore} (${pct}%)</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width: ${pct}%"></div>
        </div>
      </div>
    </section>

    <section class="card daily-card ${today.targetMet ? 'is-met' : ''}" aria-label="Target harian dan laporan orang tua">
      <div class="daily-card-top">
        <div>
          <span class="badge ${today.targetMet ? 'badge-mint' : 'badge-sky'}">
            ${today.targetMet ? '✅ Target Hari Ini Tercapai!' : '🎯 Target Harian'}
          </span>
          <h2 class="daily-card-title">
            ${
              today.targetMet
                ? `Hore! Bonus +${ps.bonusMinutes} menit siap diklaim!`
                : `${today.qualifyingCorrect} / ${ps.targetCorrect} soal benar (${today.qualifyingAccuracy}%)`
            }
          </h2>
          <p class="daily-card-sub">
            Syarat: <strong>${today.minLevelOption.short}</strong> • Akurasi min. ${ps.targetAccuracy}%
            ${today.bonusClaimed ? ' • 🎁 Bonus diberikan' : ''}
          </p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-go-parent="settings" aria-label="Pengaturan Orang Tua">🔒 Orang Tua</button>
      </div>
      <div class="progress-track progress-track-light" style="margin: 12px 0;">
        <div class="progress-fill ${today.targetMet ? 'progress-fill-mint' : 'progress-fill-sky'}" style="width: ${today.progressPct}%"></div>
      </div>
      <div class="daily-card-actions">
        <button type="button" class="btn ${today.targetMet ? 'btn-mint' : 'btn-soft'} btn-sm" data-go-parent="report">
          ${today.targetMet ? '📲 Kirim Laporan ke WA' : '📊 Lihat Laporan & Riwayat'}
        </button>
        <span class="daily-stars-pill tabular">Hari ini: ⭐ +${today.stars}</span>
      </div>
    </section>

    <section class="stats-strip" aria-label="Ringkasan pencapaian">
      <div class="mini-stat">
        <div class="mini-stat-value" style="color: var(--amber-600);">⭐ ${state.stars}</div>
        <div class="mini-stat-label">Total Bintang</div>
      </div>
      <div class="mini-stat">
        <div class="mini-stat-value" style="color: var(--orange-600);">🔥 ${state.bestStreak}</div>
        <div class="mini-stat-label">Streak Terbaik</div>
      </div>
      <div class="mini-stat">
        <div class="mini-stat-value" style="color: var(--mint-700);">${accuracy}%</div>
        <div class="mini-stat-label">${state.totalCorrect}/${state.totalAnswered} Benar</div>
      </div>
    </section>

    <section class="menu-grid" aria-label="Menu belajar">
      <button type="button" class="menu-tile tile-guide" data-go="guide">
        <div class="menu-tile-icon" aria-hidden="true">📘</div>
        <h2>Panduan Interaktif</h2>
        <p>Sentuh tabel 10×10, coba trik jari ×9, dan lihat segitiga fakta perkalian &amp; pembagian.</p>
        <span class="badge badge-amber">Tabel &amp; Trik</span>
      </button>

      <button type="button" class="menu-tile tile-quiz" data-go="quiz">
        <div class="menu-tile-icon" aria-hidden="true">✏️</div>
        <h2>Latihan Soal</h2>
        <p>Pilih mode Pilihan Ganda atau Numpad besar. Ada petunjuk visual saat jawaban belum tepat.</p>
        <span class="badge badge-sky">4 Level</span>
      </button>

      <button type="button" class="menu-tile tile-game" data-go="game">
        <div class="menu-tile-icon" aria-hidden="true">🎮</div>
        <h2>Mini-Game Seru</h2>
        <p>Uji kecepatan di Speed Quiz 60 detik atau cocokkan kartu soal &amp; jawaban di game Matching.</p>
        <span class="badge badge-mint">2 Game</span>
      </button>
    </section>

    <section class="card">
      <h2 class="section-title">💡 Rahasia 15 Perkalian Inti</h2>
      <p class="section-subtitle">Semua 100 kotak di tabel perkalian jadi super mudah karena dibagi menjadi 3 bagian:</p>
      <div class="method-breakdown">
        <div class="method-pill-card">
          <strong>1. Trik Mudah (1, 2, 5, 10)</strong>
          <span>Hanya perlu pola sederhana: tetap sama, ganda, akhir 0/5, dan tambah nol.</span>
        </div>
        <div class="method-pill-card is-trick">
          <strong>2. Trik Jari Perkalian 9</strong>
          <span>Tekuk jari ke-N, langsung ketemu puluhan dan satuannya!</span>
        </div>
        <div class="method-pill-card is-core">
          <strong>3. Hanya 15 Perkalian Inti</strong>
          <span>3×3 sampai 8×8. Karena a×b = b×a, yang dibalik tidak perlu dihafal dua kali!</span>
        </div>
        <div class="method-pill-card is-div">
          <strong>4. Pembagian = Kebalikan</strong>
          <span>Hafal 6×7 = 42, otomatis tahu 42÷6 = 7 dan 42÷7 = 6.</span>
        </div>
      </div>
    </section>
  `;

  container.querySelectorAll('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.audio.tap();
      ctx.navigate(btn.dataset.go);
    });
  });

  container.querySelectorAll('[data-go-parent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.audio.tap();
      ctx.navigate('parent', { tab: btn.dataset.goParent });
    });
  });

  return () => {};
}
