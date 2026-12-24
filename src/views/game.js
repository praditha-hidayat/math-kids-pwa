import { getState } from '../lib/storage.js';
import { renderGameIntro } from './games/common.js';
import { startBubblePopGame } from './games/bubblePop.js';
import { startCakeShareGame } from './games/cakeShare.js';
import { startDualHandGame } from './games/dualHandTap.js';
import { startGoNoGoGame } from './games/goNoGo.js';
import { startMatchingGame } from './games/matching.js';
import { startMemorySequenceGame } from './games/memorySequence.js';
import { startMissingNumberGame } from './games/missingNumber.js';
import { startMonsterBattleGame } from './games/monsterBattle.js';
import { startSchulteGame } from './games/schulteTable.js';
import { startSpeedQuizGame } from './games/speedQuiz.js';
import { startStroopGame } from './games/stroopChallenge.js';
import { startSurvivalGame } from './games/survival.js';
import { startTrueFalseGame } from './games/trueFalse.js';

const GAME_GUIDES = {
  speed: {
    emoji: '⚡',
    title: 'Speed Quiz 60 Detik',
    instructions: [
      'Jawab soal sebanyak mungkin sebelum waktu 60 detik habis.',
      'Setiap jawaban benar menambah skor dan bintang.',
      'Jangan terburu-buru, perhatikan tanda × atau ÷ dengan teliti!'
    ]
  },
  match: {
    emoji: '🃏',
    title: 'Matching (Cocokkan Kartu)',
    instructions: [
      'Ada 6 pasang kartu: kartu soal dan kartu jawabannya.',
      'Ketuk satu kartu soal lalu ketuk kartu hasil yang cocok.',
      'Selesaikan semua pasangan dengan langkah sesedikit mungkin!'
    ]
  },
  tf: {
    emoji: '✅',
    title: 'Benar / Salah Kilat',
    instructions: [
      'Periksa apakah hitungan yang muncul di layar benar atau salah.',
      'Ketuk BENAR atau SALAH sebelum waktu 45 detik habis!',
      'Dapatkan minimal 5 jawaban benar untuk bonus +2 bintang.'
    ]
  },
  missing: {
    emoji: '🧩',
    title: 'Tebak Angka Hilang',
    instructions: [
      'Lengkapi kotak kosong pada soal seperti 6 × ? = 42.',
      'Ada 10 soal untuk menguji logika perkalian & pembagian.',
      'Pilih jawaban yang paling tepat dari 4 pilihan!'
    ]
  },
  boss: {
    emoji: '👾',
    title: 'Lawan Bos 15 Inti',
    instructions: [
      'Kalahkan monster dengan menjawab 8 soal dengan benar!',
      'Kamu punya 3 nyawa. Hati-hati, jawaban salah mengurangi nyawa.',
      'Menangkan pertarungan untuk mendapat bonus +5 bintang!'
    ]
  },
  bubble: {
    emoji: '🎈',
    title: 'Pecahkan Balon',
    instructions: [
      'Baca soal di bagian atas, lalu pecahkan balon dengan jawaban yang benar.',
      'Ada 10 soal ceria yang harus diselesaikan.',
      'Kumpulkan skor setinggi mungkin!'
    ]
  },
  survival: {
    emoji: '❤️',
    title: 'Tantangan 3 Nyawa',
    instructions: [
      'Main santai tanpa batas waktu!',
      'Jawab benar berturut-turut untuk mencetak rekor beruntun tertinggi.',
      'Permainan berakhir jika 3 nyawamu habis.'
    ]
  },
  cake: {
    emoji: '🍪',
    title: 'Bagi Kue Adil',
    instructions: [
      'Bagikan semua kue ke piring-piring dengan jumlah yang sama rata.',
      'Gunakan tombol + atau − untuk mengatur kue di piring.',
      'Pahami konsep pembagian secara visual dan seru!'
    ]
  },
  schulte: {
    emoji: '🎯',
    title: 'Tabel Schulte 4×4',
    instructions: [
      'Arahkan pandanganmu ke tengah kotak 4×4.',
      'Cari dan ketuk angka secara berurutan dari kecil ke besar secepat mungkin.',
      'Mode Fokus Murni: 1 sampai 16. Mode Kelipatan: kelipatan berurutan.'
    ]
  },
  stroop: {
    emoji: '🎨',
    title: 'Tantangan Stroop',
    instructions: [
      'Akan muncul kata warna (misalnya "MERAH") dengan warna tulisan yang berbeda.',
      'Pilih WARNA TULISANNYA, bukan arti kata yang terbaca!',
      'Main selama 45 detik dan jangan sampai terkecoh.'
    ]
  },
  gonogo: {
    emoji: '🛑',
    title: 'Tangkap & Tahan',
    instructions: [
      'Baca aturan target di bagian atas sebelum mengetuk.',
      'Ketuk kotak hanya jika target yang diminta muncul!',
      'Jika jebakan muncul, TAHAN jempolmu sampai giliran berganti.'
    ]
  },
  memory: {
    emoji: '🧩',
    title: 'Ingat Urutan',
    instructions: [
      'Perhatikan baik-baik urutan lampu warna yang menyala.',
      'Setelah giliranmu tiba, ketuk lampu sesuai urutan tadi.',
      'Setiap ronde urutan bertambah 1 langkah. Kamu punya 2 nyawa!'
    ]
  },
  dual: {
    emoji: '👐',
    title: 'Koordinasi Dua Tangan',
    instructions: [
      'Letakkan jari tangan kiri di sisi kiri dan tangan kanan di sisi kanan.',
      'Ketuk kotak berbintang ⭐ di kedua sisi untuk menyelesaikan 1 pasang.',
      'Selesaikan sebanyak mungkin dalam 40 detik!'
    ]
  }
};

const LEVEL_LABELS = {
  easy: 'Mudah',
  nine: 'Trik 9',
  core: '15 Inti',
  mixed: 'Campuran'
};

const CAT_LABELS = {
  mul: 'Perkalian',
  div: 'Pembagian',
  mixed: 'Campuran'
};

export function renderGameView(container, ctx) {
  let realm = null; // null (category chooser) | 'math' | 'brain'
  let gameLevel = 'core'; // 'easy' | 'nine' | 'core' | 'mixed'
  let gameCategory = 'mixed'; // 'mul' | 'div' | 'mixed'
  let brainMode = 'pure'; // 'pure' | 'math'
  let activeMiniCleanup = null;

  function clearActiveGame() {
    if (typeof activeMiniCleanup === 'function') {
      activeMiniCleanup();
      activeMiniCleanup = null;
    }
  }

  function launchGame(gameKey, runner, extraOpts = {}) {
    clearActiveGame();
    ctx.audio.tap();
    const guide = GAME_GUIDES[gameKey];
    const badgeText =
      realm === 'brain'
        ? brainMode === 'math'
          ? '🔢 Mode Bonus Kelipatan'
          : '👁️ Mode Fokus Murni'
        : `${LEVEL_LABELS[gameLevel]} • ${CAT_LABELS[gameCategory]}`;

    activeMiniCleanup = renderGameIntro(container, ctx, {
      emoji: guide.emoji,
      title: guide.title,
      badgeText,
      instructions: guide.instructions,
      onStart: () => {
        clearActiveGame();
        activeMiniCleanup = runner({
          container,
          ctx,
          level: gameLevel,
          category: gameCategory,
          mode: brainMode,
          ...extraOpts,
          onExit: () => {
            clearActiveGame();
            renderMenu();
          }
        });
      },
      onBack: () => {
        clearActiveGame();
        renderMenu();
      }
    });
  }

  function renderRealmChooser() {
    const state = getState();
    const bests = state.gameBests || {};
    const schulteSec = bests.schulteBestMs ? `${(bests.schulteBestMs / 1000).toFixed(1)}d` : '-';

    container.innerHTML = `
      <header class="page-header">
        <h1>🎮 Arena Mini-Game</h1>
        <p>Pilih dunia permainan yang ingin kamu mainkan hari ini!</p>
      </header>

      <div class="realm-grid">
        <button type="button" class="realm-card realm-math" id="btn-realm-math">
          <div class="realm-badge">8 Game</div>
          <div class="realm-icon realm-icon-ops" aria-hidden="true">
            <span class="op-tile op-mul">×</span>
            <span class="op-tile op-div">÷</span>
            <span class="op-tile op-add">+</span>
            <span class="op-tile op-sub">−</span>
          </div>
          <h2>Dunia Matematika</h2>
          <p>Latih kecepatan perkalian, pembagian, dan 15 perkalian inti lewat 8 game seru.</p>
          <span class="realm-meta">🏆 Rekor Speed Quiz: ${state.speedBestScore} benar</span>
          <span class="btn btn-primary btn-block">Masuk Dunia Matematika →</span>
        </button>

        <button type="button" class="realm-card realm-brain" id="btn-realm-brain">
          <div class="realm-badge">5 Game Baru</div>
          <div class="realm-icon" aria-hidden="true">🧠</div>
          <h2>Game Fokus Otak</h2>
          <p>Latih fokus mata, kontrol diri, daya ingat, dan koordinasi dua tangan sebelum belajar!</p>
          <span class="realm-meta">⏱️ Rekor Schulte: ${schulteSec}</span>
          <span class="btn btn-mint btn-block">Masuk Game Fokus Otak →</span>
        </button>
      </div>
    `;

    container.querySelector('#btn-realm-math').addEventListener('click', () => {
      ctx.audio.tap();
      realm = 'math';
      renderMenu();
    });

    container.querySelector('#btn-realm-brain').addEventListener('click', () => {
      ctx.audio.tap();
      realm = 'brain';
      renderMenu();
    });
  }

  function renderMathMenu() {
    const state = getState();
    const bests = state.gameBests || {};
    const bestMovesText = state.matchBestMoves > 0 ? `${state.matchBestMoves} langkah` : 'Belum ada';

    container.innerHTML = `
      <div class="realm-topbar">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-back-realms">← Pilih Kategori</button>
        <span class="badge badge-sky">🧮 Dunia Matematika</span>
      </div>

      <header class="page-header">
        <h1>🧮 Game Matematika</h1>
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
          <button type="button" class="btn btn-amber btn-block" data-run="speed">Main Speed Quiz</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">🃏</div>
          <h2>Matching (Cocokkan Kartu)</h2>
          <p>Temukan 6 pasang kartu soal dan jawabannya dengan langkah sesedikit mungkin!</p>
          <span class="game-best">🏆 Terbaik: ${bestMovesText}</span>
          <button type="button" class="btn btn-mint btn-block" data-run="match">Main Matching</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">✅</div>
          <h2>Benar / Salah Kilat</h2>
          <p>Cek persamaan dalam 45 detik! Tap Benar atau Salah dan hindari angka jebakan.</p>
          <span class="game-best">🏆 Rekor: ${bests.trueFalse || 0} benar</span>
          <button type="button" class="btn btn-primary btn-block" data-run="tf">Main Benar/Salah</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">🧩</div>
          <h2>Tebak Angka Hilang</h2>
          <p>Lengkapi kotak kosong seperti 6 × ? = 42. Latih logika kali dan bagi dua arah!</p>
          <span class="game-best">🏆 Rekor: ${bests.missing || 0}/10</span>
          <button type="button" class="btn btn-amber btn-block" data-run="missing">Main Angka Hilang</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">👾</div>
          <h2>Lawan Bos 15 Inti</h2>
          <p>Kalahkan monster dengan 8 jawaban benar sebelum 3 nyawamu habis! Bonus +5 ⭐.</p>
          <span class="game-best">🏆 Menang: ${bests.monsterWins || 0} kali</span>
          <button type="button" class="btn btn-mint btn-block" data-run="boss">Main Lawan Bos</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">🎈</div>
          <h2>Pecahkan Balon</h2>
          <p>Pilih balon berisi jawaban yang tepat dari 10 soal ceria penuh warna!</p>
          <span class="game-best">🏆 Rekor: ${bests.bubble || 0}/10</span>
          <button type="button" class="btn btn-primary btn-block" data-run="bubble">Main Pecah Balon</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">❤️</div>
          <h2>Tantangan 3 Nyawa</h2>
          <p>Main santai tanpa timer! Jawab benar berturut-turut untuk cetak rekor tertinggi.</p>
          <span class="game-best">🏆 Rekor: ${bests.survival || 0} beruntun</span>
          <button type="button" class="btn btn-amber btn-block" data-run="survival">Main 3 Nyawa</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">🍪</div>
          <h2>Bagi Kue Adil</h2>
          <p>Bagikan kue ke piring sama rata untuk memahami konsep pembagian dengan seru!</p>
          <span class="game-best">🏆 Menang: ${bests.cakeWins || 0} kali</span>
          <button type="button" class="btn btn-mint btn-block" data-run="cake">Main Bagi Kue</button>
        </article>
      </div>
    `;

    container.querySelector('#btn-back-realms').addEventListener('click', () => {
      ctx.audio.tap();
      realm = null;
      renderMenu();
    });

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

    const mathRunners = {
      speed: startSpeedQuizGame,
      match: startMatchingGame,
      tf: startTrueFalseGame,
      missing: startMissingNumberGame,
      boss: startMonsterBattleGame,
      bubble: startBubblePopGame,
      survival: startSurvivalGame,
      cake: startCakeShareGame
    };

    container.querySelectorAll('[data-run]').forEach((btn) => {
      const key = btn.dataset.run;
      const runner = mathRunners[key];
      if (runner) btn.addEventListener('click', () => launchGame(key, runner));
    });
  }

  function renderBrainMenu() {
    const state = getState();
    const bests = state.gameBests || {};
    const schulteText = bests.schulteBestMs
      ? `${(bests.schulteBestMs / 1000).toFixed(1)} detik`
      : 'Belum ada';

    container.innerHTML = `
      <div class="realm-topbar">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-back-realms">← Pilih Kategori</button>
        <span class="badge badge-mint">🧠 Game Fokus Otak</span>
      </div>

      <header class="page-header">
        <h1>🧠 Game Fokus Otak</h1>
        <p>Latihan singkat untuk mengaktifkan fokus, memori, dan kontrol diri anak!</p>
      </header>

      <div class="card card-sm" style="margin-bottom: 16px;">
        <div style="display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between;">
          <div>
            <strong style="font-size:0.95rem;">Mode Tabel Schulte &amp; Tangkap/Tahan:</strong>
          </div>
          <div class="filter-row" style="margin-bottom:0;">
            <button type="button" class="chip-btn ${brainMode === 'pure' ? 'active' : ''}" data-bm="pure">👁️ Fokus Murni</button>
            <button type="button" class="chip-btn ${brainMode === 'math' ? 'active' : ''}" data-bm="math">🔢 Bonus Kelipatan</button>
          </div>
        </div>
      </div>

      <div class="game-mode-grid">
        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">🎯</div>
          <h2>Tabel Schulte 4×4</h2>
          <p>Cari dan tap angka berurutan secepat mungkin sambil menjaga pandangan tetap di tengah!</p>
          <span class="game-best">⏱️ Tercepat: ${schulteText}</span>
          <button type="button" class="btn btn-primary btn-block" data-run="schulte">Main Tabel Schulte</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">🎨</div>
          <h2>Tantangan Stroop</h2>
          <p>Pilih WARNA TULISAN-nya, bukan bacaan katanya! Melatih fokus dan tidak mudah terkecoh.</p>
          <span class="game-best">🏆 Rekor: ${bests.stroop || 0} benar</span>
          <button type="button" class="btn btn-amber btn-block" data-run="stroop">Main Stroop</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">🛑</div>
          <h2>Tangkap &amp; Tahan</h2>
          <p>Tap hanya target yang diminta dan tahan jempolmu saat jebakan muncul! (Go / No-Go)</p>
          <span class="game-best">🏆 Rekor: ${bests.goNoGo || 0}/16</span>
          <button type="button" class="btn btn-mint btn-block" data-run="gonogo">Main Tangkap/Tahan</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">🧩</div>
          <h2>Ingat Urutan</h2>
          <p>Perhatikan urutan lampu yang menyala, lalu ulangi urutannya dengan tepat!</p>
          <span class="game-best">🏆 Terpanjang: ${bests.memorySeq || 0} langkah</span>
          <button type="button" class="btn btn-primary btn-block" data-run="memory">Main Ingat Urutan</button>
        </article>

        <article class="game-card">
          <div class="game-card-icon" aria-hidden="true">👐</div>
          <h2>Koordinasi Dua Tangan</h2>
          <p>Tap target di sisi kiri &amp; kanan dengan kedua tanganmu untuk mengaktifkan kedua sisi otak!</p>
          <span class="game-best">🏆 Rekor: ${bests.dualTap || 0} pasang</span>
          <button type="button" class="btn btn-amber btn-block" data-run="dual">Main Dua Tangan</button>
        </article>
      </div>
    `;

    container.querySelector('#btn-back-realms').addEventListener('click', () => {
      ctx.audio.tap();
      realm = null;
      renderMenu();
    });

    container.querySelectorAll('[data-bm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        brainMode = btn.dataset.bm;
        renderMenu();
      });
    });

    const brainRunners = {
      schulte: startSchulteGame,
      stroop: startStroopGame,
      gonogo: startGoNoGoGame,
      memory: startMemorySequenceGame,
      dual: startDualHandGame
    };

    container.querySelectorAll('[data-run]').forEach((btn) => {
      const key = btn.dataset.run;
      const runner = brainRunners[key];
      if (runner) btn.addEventListener('click', () => launchGame(key, runner));
    });
  }

  function renderMenu() {
    clearActiveGame();
    ctx.setNavLocked?.(false);
    if (realm === 'math') {
      renderMathMenu();
    } else if (realm === 'brain') {
      renderBrainMenu();
    } else {
      renderRealmChooser();
    }
  }

  renderMenu();

  return () => {
    ctx.setNavLocked?.(false);
    clearActiveGame();
  };
}
