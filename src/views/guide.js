import {
  classifyPair,
  CORE_FACTS,
  getCoreFact,
  getFactFamily,
  TRICK_CARDS
} from '../data/coreFacts.js';
import { isFactMastered } from '../lib/storage.js';

function renderTriangleSVG(a, b) {
  const product = a * b;
  return `
    <svg class="fact-triangle-svg" viewBox="0 0 240 205" role="img" aria-label="Segitiga fakta: puncak ${product}, bawah ${a} dan ${b}">
      <defs>
        <linearGradient id="triGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#E0F2FE"/>
          <stop offset="100%" stop-color="#FFFFFF"/>
        </linearGradient>
      </defs>
      <polygon points="120,16 220,188 20,188" fill="url(#triGrad)" stroke="#0EA5E9" stroke-width="6" stroke-linejoin="round"/>
      <!-- Center operator hint -->
      <text x="120" y="138" text-anchor="middle" font-size="18" font-weight="900" fill="#0369A1">×  ÷</text>
      <!-- Top node: Product -->
      <circle cx="120" cy="46" r="28" fill="#FF7A18" stroke="#FFFFFF" stroke-width="4"/>
      <text x="120" y="55" text-anchor="middle" font-size="24" font-weight="900" fill="#FFFFFF">${product}</text>
      <!-- Bottom-left node: a -->
      <circle cx="52" cy="170" r="24" fill="#0EA5E9" stroke="#FFFFFF" stroke-width="4"/>
      <text x="52" y="178" text-anchor="middle" font-size="22" font-weight="900" fill="#FFFFFF">${a}</text>
      <!-- Bottom-right node: b -->
      <circle cx="188" cy="170" r="24" fill="#10B981" stroke="#FFFFFF" stroke-width="4"/>
      <text x="188" y="178" text-anchor="middle" font-size="22" font-weight="900" fill="#FFFFFF">${b}</text>
    </svg>
  `;
}

function getPairTip(a, b) {
  const core = getCoreFact(a, b);
  if (core) return `${core.nick}: ${core.tip}`;
  if (a === 1 || b === 1) return 'Perkalian 1: hasilnya selalu tetap angka yang satunya lagi!';
  if (a === 2 || b === 2) {
    const other = a === 2 ? b : a;
    return `Perkalian 2 (Ganda): ${other} + ${other} = ${a * b}.`;
  }
  if (a === 10 || b === 10) {
    const other = a === 10 ? b : a;
    return `Perkalian 10: tempelkan 0 di belakang ${other} menjadi ${a * b}!`;
  }
  if (a === 5 || b === 5) {
    return `Perkalian 5: hasil selalu berakhiran 0 atau 5. Hitung loncat 5!`;
  }
  if (a === 9 || b === 9) {
    const other = a === 9 ? b : a;
    const tens = other - 1;
    const ones = 9 - tens;
    return `Trik 9: tekuk jari ke-${other} → ${tens} jari kiri (puluhan), ${ones} jari kanan (satuan) = ${a * b}!`;
  }
  return `${a} × ${b} = ${a * b}`;
}

function renderFactDetailHTML(a, b) {
  const info = classifyPair(a, b);
  const fam = getFactFamily(a, b);
  const mastered = isFactMastered(a, b);
  const tip = getPairTip(a, b);

  return `
    <div class="fact-detail-panel" id="fact-detail-panel">
      <div>
        <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
          <span class="badge ${info.badgeClass}">${info.label}</span>
          ${mastered ? '<span class="badge badge-mint">✓ Sudah Dikuasai</span>' : ''}
        </div>
        <div class="detail-equation">${a} × ${b} = ${fam.product}</div>
        <p class="detail-tip">${tip}</p>
        ${
          a !== b
            ? `<div class="commutative-box">⇄ Komutatif: ${b} × ${a} = ${fam.product}</div>`
            : `<div class="commutative-box">✨ Angka kembar (${a}×${a})!</div>`
        }
      </div>

      <div class="triangle-wrap">
        ${renderTriangleSVG(a, b)}
        <div class="family-equations">
          ${fam.equations
            .map(
              (eq) => `<div class="family-eq-pill ${eq.type}">${eq.text}</div>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

export function renderGuideView(container, ctx) {
  let activeTab = 'table'; // 'table' | 'core' | 'tricks' | 'triangle' | 'lab'
  let tableFilter = 'all'; // 'all' | 'core' | 'nine' | 'easy'
  let selectedA = 6;
  let selectedB = 7;
  let fingerN = 4;
  let labA = 7;
  let labB = 8;
  let labSplit = 5;
  let nlOp = 'mul'; // 'mul' | 'div'
  let nlCount = 4;
  let nlStep = 6;

  function render() {
    container.innerHTML = `
      <header class="page-header">
        <h1>📘 Panduan Interaktif</h1>
        <p>Sentuh angka untuk melihat trik cepat dan segitiga fakta perkalian-pembagian.</p>
      </header>

      <div class="tab-bar" role="tablist" aria-label="Bagian panduan">
        <button type="button" class="tab-btn ${activeTab === 'table' ? 'active' : ''}" data-tab="table" role="tab">Tabel 10×10</button>
        <button type="button" class="tab-btn ${activeTab === 'core' ? 'active' : ''}" data-tab="core" role="tab">15 Inti</button>
        <button type="button" class="tab-btn ${activeTab === 'tricks' ? 'active' : ''}" data-tab="tricks" role="tab">Kartu Trik</button>
        <button type="button" class="tab-btn ${activeTab === 'triangle' ? 'active' : ''}" data-tab="triangle" role="tab">Segitiga Fakta</button>
        <button type="button" class="tab-btn ${activeTab === 'lab' ? 'active' : ''}" data-tab="lab" role="tab">🧪 Lab Hitung</button>
      </div>

      <div id="guide-body"></div>
    `;

    container.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        activeTab = btn.dataset.tab;
        render();
      });
    });

    const body = container.querySelector('#guide-body');
    if (activeTab === 'table') renderTableTab(body);
    else if (activeTab === 'core') renderCoreTab(body);
    else if (activeTab === 'tricks') renderTricksTab(body);
    else if (activeTab === 'triangle') renderTriangleTab(body);
    else renderLabTab(body);
  }

  function renderTableTab(body) {
    let rowsHTML = '';
    for (let a = 1; a <= 10; a++) {
      let cellsHTML = `<th><span class="mult-head">${a}</span></th>`;
      for (let b = 1; b <= 10; b++) {
        const info = classifyPair(a, b);
        const dim = tableFilter !== 'all' && info.category !== tableFilter;
        const selected = a === selectedA && b === selectedB;
        const mastered = info.category === 'core' && isFactMastered(a, b);
        const classes = [
          'mult-cell',
          `cat-${info.category}`,
          info.isMirror ? 'is-mirror' : '',
          dim ? 'is-dimmed' : '',
          selected ? 'is-selected' : '',
          mastered ? 'is-mastered' : ''
        ]
          .filter(Boolean)
          .join(' ');
        cellsHTML += `
          <td>
            <button type="button" class="${classes}" data-a="${a}" data-b="${b}" aria-label="${a} kali ${b} sama dengan ${a * b}">
              ${a * b}
            </button>
          </td>
        `;
      }
      rowsHTML += `<tr>${cellsHTML}</tr>`;
    }

    const headerCells =
      `<th><span class="mult-head mult-corner">×</span></th>` +
      Array.from({ length: 10 }, (_, i) => `<th><span class="mult-head">${i + 1}</span></th>`).join('');

    body.innerHTML = `
      <div class="card">
        <div class="filter-row" role="group" aria-label="Saring tabel">
          <button type="button" class="chip-btn ${tableFilter === 'all' ? 'active' : ''}" data-filter="all">Semua (100)</button>
          <button type="button" class="chip-btn ${tableFilter === 'core' ? 'active' : ''}" data-filter="core">15 Perkalian Inti</button>
          <button type="button" class="chip-btn ${tableFilter === 'nine' ? 'active' : ''}" data-filter="nine">Trik 9</button>
          <button type="button" class="chip-btn ${tableFilter === 'easy' ? 'active' : ''}" data-filter="easy">Trik Mudah</button>
        </div>

        <div class="table-legend">
          <span class="legend-item"><span class="legend-dot dot-core"></span>15 Inti</span>
          <span class="legend-item"><span class="legend-dot dot-mirror"></span>Kebalikan (a×b = b×a)</span>
          <span class="legend-item"><span class="legend-dot dot-nine"></span>Trik 9</span>
          <span class="legend-item"><span class="legend-dot dot-easy"></span>Trik 1, 2, 5, 10</span>
        </div>

        <div class="table-scroll">
          <table class="mult-table" aria-label="Tabel perkalian 10 kali 10">
            <thead><tr>${headerCells}</tr></thead>
            <tbody>${rowsHTML}</tbody>
          </table>
        </div>

        <div id="table-detail-slot">${renderFactDetailHTML(selectedA, selectedB)}</div>
      </div>
    `;

    body.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        tableFilter = btn.dataset.filter;
        renderTableTab(body);
      });
    });

    body.querySelectorAll('.mult-cell').forEach((cell) => {
      cell.addEventListener('click', () => {
        ctx.audio.tap();
        selectedA = Number(cell.dataset.a);
        selectedB = Number(cell.dataset.b);
        body.querySelectorAll('.mult-cell.is-selected').forEach((el) => el.classList.remove('is-selected'));
        cell.classList.add('is-selected');
        body.querySelector('#table-detail-slot').innerHTML = renderFactDetailHTML(selectedA, selectedB);
      });
    });
  }

  function renderCoreTab(body) {
    const selectedCore = getCoreFact(selectedA, selectedB) || CORE_FACTS[10]; // default 6x7
    selectedA = selectedCore.a;
    selectedB = selectedCore.b;

    body.innerHTML = `
      <div class="card">
        <h2 class="section-title">🌟 Daftar 15 Perkalian Inti</h2>
        <p class="section-subtitle">Kartu hijau (✓) berarti sudah kamu jawab benar minimal 2 kali. Sentuh kartu untuk melihat trik &amp; pembagiannya!</p>

        <div class="core-grid">
          ${CORE_FACTS.map((f) => {
            const mastered = isFactMastered(f.a, f.b);
            const active = f.a === selectedA && f.b === selectedB;
            return `
              <button
                type="button"
                class="core-card-btn ${mastered ? 'is-mastered' : ''} ${active ? 'is-selected' : ''}"
                data-core-a="${f.a}"
                data-core-b="${f.b}"
              >
                <span class="core-expr">${f.a} × ${f.b}</span>
                <span class="core-ans">= ${f.product} ${mastered ? '✓' : ''}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div id="core-detail-slot">${renderFactDetailHTML(selectedA, selectedB)}</div>

        <div style="margin-top: 16px; display: flex; justify-content: center;">
          <button type="button" class="btn btn-amber" id="btn-practice-core">✏️ Latih 15 Perkalian Inti</button>
        </div>
      </div>
    `;

    body.querySelectorAll('.core-card-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        selectedA = Number(btn.dataset.coreA);
        selectedB = Number(btn.dataset.coreB);
        renderCoreTab(body);
      });
    });

    body.querySelector('#btn-practice-core').addEventListener('click', () => {
      ctx.audio.tap();
      ctx.navigate('quiz', { level: 'core', category: 'mixed' });
    });
  }

  function renderTricksTab(body) {
    const tens = fingerN - 1;
    const ones = 10 - fingerN;
    const fingersHTML = (start, end) => {
      const items = [];
      for (let i = start; i <= end; i++) {
        let cls = 'finger-bar';
        if (i === fingerN) cls += ' folded';
        else if (i < fingerN) cls += ' left-side';
        else cls += ' right-side';
        items.push(`<span class="${cls}" title="Jari ${i}">${i}</span>`);
      }
      return items.join('');
    };

    body.innerHTML = `
      <div class="tricks-grid">
        ${TRICK_CARDS.map(
          (t) => `
          <article class="trick-card">
            <div class="trick-header">
              <div class="trick-badge-num" style="background: ${t.color};">${t.badge}</div>
              <h3>${t.title}</h3>
            </div>
            <p>${t.summary}</p>
            <div class="trick-examples">
              ${t.examples.map((ex) => `<span class="example-pill">${ex}</span>`).join('')}
            </div>
          </article>
        `
        ).join('')}
      </div>

      <section class="finger-lab" aria-label="Simulasi trik jari perkalian 9">
        <h2 class="section-title">🖐️ Coba Sendiri: Trik Jari Perkalian 9</h2>
        <p class="section-subtitle">Pilih angka 1 sampai 10 untuk menekuk jarinya:</p>
        <div class="finger-picker">
          ${Array.from({ length: 10 }, (_, i) => {
            const n = i + 1;
            return `<button type="button" class="finger-pick-btn ${n === fingerN ? 'active' : ''}" data-finger="${n}">${n}</button>`;
          }).join('')}
        </div>
        <div class="hands-visual">
          <div class="hand-group" aria-label="Tangan kiri">${fingersHTML(1, 5)}</div>
          <div class="hand-group" aria-label="Tangan kanan">${fingersHTML(6, 10)}</div>
        </div>
        <p class="finger-result-text">
          <strong>9 × ${fingerN}</strong> → tekuk jari <strong>${fingerN}</strong>:
          <span style="color: var(--sky-700);">${tens} puluhan</span> +
          <span style="color: var(--mint-700);">${ones} satuan</span> =
          <strong>${9 * fingerN}</strong>!
        </p>
      </section>
    `;

    body.querySelectorAll('[data-finger]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        fingerN = Number(btn.dataset.finger);
        renderTricksTab(body);
      });
    });
  }

  function renderTriangleTab(body) {
    const selectedCore = getCoreFact(selectedA, selectedB) || CORE_FACTS[10];
    selectedA = selectedCore.a;
    selectedB = selectedCore.b;

    body.innerHTML = `
      <div class="card">
        <h2 class="section-title">🔺 Segitiga Fakta (Perkalian ⇄ Pembagian)</h2>
        <p class="section-subtitle">Angka di puncak adalah hasil kali. Menutup satu angka di bawah = operasi pembagian!</p>

        <div class="triangle-picker" style="margin-top: 14px;">
          ${CORE_FACTS.map(
            (f) => `
            <button
              type="button"
              class="chip-btn ${f.a === selectedA && f.b === selectedB ? 'active' : ''}"
              data-tri-a="${f.a}"
              data-tri-b="${f.b}"
            >${f.a} × ${f.b}</button>
          `
          ).join('')}
        </div>

        ${renderFactDetailHTML(selectedA, selectedB)}
      </div>
    `;

    body.querySelectorAll('[data-tri-a]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        selectedA = Number(btn.dataset.triA);
        selectedB = Number(btn.dataset.triB);
        renderTriangleTab(body);
      });
    });
  }

  function renderLabTab(body) {
    if (labSplit >= labA) labSplit = Math.max(1, labA - 1);
    const topPart = labSplit * labB;
    const bottomRows = labA - labSplit;
    const bottomPart = bottomRows * labB;
    const total = labA * labB;

    const areaRowsHTML = [];
    for (let r = 0; r < labA; r++) {
      const isTop = r < labSplit;
      const cells = [];
      for (let c = 0; c < labB; c++) {
        cells.push(`<span class="area-cell ${isTop ? 'is-top' : 'is-bottom'}"></span>`);
      }
      areaRowsHTML.push(`<div class="area-row">${cells.join('')}</div>`);
    }

    const nlTotal = nlCount * nlStep;
    const nlNodes = [];
    if (nlOp === 'mul') {
      for (let i = 0; i <= nlCount; i++) nlNodes.push(i * nlStep);
    } else {
      for (let i = nlCount; i >= 0; i--) nlNodes.push(i * nlStep);
    }

    const nlHTML = nlNodes
      .map((val, idx) => {
        const isLast = idx === nlNodes.length - 1;
        const jump = !isLast
          ? `<span class="nl-jump">${nlOp === 'mul' ? `+${nlStep}` : `−${nlStep}`} →</span>`
          : '';
        return `<span class="nl-node ${val === 0 && nlOp === 'div' ? 'is-zero' : isLast && nlOp === 'mul' ? 'is-zero' : ''}">${val}</span>${jump}`;
      })
      .join('');

    body.innerHTML = `
      <div class="card" style="margin-bottom: 16px;">
        <h2 class="section-title">🧱 Pecah Kotak Perkalian (Area Model)</h2>
        <p class="section-subtitle">Jika lupa perkalian besar, pecah barisnya menjadi dua bagian yang lebih mudah!</p>

        <div class="lab-controls">
          <div class="lab-control-group">
            <span class="setup-label">Baris (A): <strong>${labA}</strong></span>
            <div class="filter-row" style="margin-bottom:0;">
              ${[3, 4, 5, 6, 7, 8, 9]
                .map(
                  (n) =>
                    `<button type="button" class="chip-btn ${labA === n ? 'active' : ''}" data-lab-a="${n}">${n}</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="lab-control-group">
            <span class="setup-label">Kolom (B): <strong>${labB}</strong></span>
            <div class="filter-row" style="margin-bottom:0;">
              ${[3, 4, 5, 6, 7, 8, 9]
                .map(
                  (n) =>
                    `<button type="button" class="chip-btn ${labB === n ? 'active' : ''}" data-lab-b="${n}">${n}</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="lab-control-group">
            <span class="setup-label">Pecah ${labA} menjadi: <strong>${labSplit} + ${bottomRows}</strong></span>
            <div class="filter-row" style="margin-bottom:0;">
              ${Array.from({ length: labA - 1 }, (_, i) => i + 1)
                .map(
                  (s) =>
                    `<button type="button" class="chip-btn ${labSplit === s ? 'active' : ''}" data-lab-split="${s}">${s}+${labA - s}</button>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="area-model-stage">
          <div class="area-grid" aria-label="Kotak ${labA} kali ${labB} dipecah menjadi ${labSplit} dan ${bottomRows}">
            ${areaRowsHTML.join('')}
          </div>
          <div class="area-eq-summary">
            <div class="area-parts">
              <span class="badge badge-sky">Biru: ${labSplit} × ${labB} = ${topPart}</span>
              <span class="badge badge-mint">Hijau: ${bottomRows} × ${labB} = ${bottomPart}</span>
            </div>
            <div class="area-total-pill">
              ${labA} × ${labB} = ${topPart} + ${bottomPart} = <strong>${total}</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="section-title">📏 Garis Bilangan Lompat</h2>
        <p class="section-subtitle">Lihat perkalian sebagai lompatan maju dan pembagian sebagai lompatan mundur sampai 0!</p>

        <div class="filter-row" style="margin-top:10px;">
          <button type="button" class="chip-btn ${nlOp === 'mul' ? 'active' : ''}" data-nl-op="mul">✖️ Perkalian (Maju)</button>
          <button type="button" class="chip-btn ${nlOp === 'div' ? 'active' : ''}" data-nl-op="div">➗ Pembagian (Mundur)</button>
        </div>

        <div class="lab-controls">
          <div class="lab-control-group">
            <span class="setup-label">Banyak Lompatan: <strong>${nlCount}×</strong></span>
            <div class="filter-row" style="margin-bottom:0;">
              ${[2, 3, 4, 5, 6, 7, 8]
                .map(
                  (n) =>
                    `<button type="button" class="chip-btn ${nlCount === n ? 'active' : ''}" data-nl-count="${n}">${n}</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="lab-control-group">
            <span class="setup-label">Jarak tiap lompatan: <strong>${nlStep}</strong></span>
            <div class="filter-row" style="margin-bottom:0;">
              ${[2, 3, 4, 5, 6, 7, 8, 9]
                .map(
                  (n) =>
                    `<button type="button" class="chip-btn ${nlStep === n ? 'active' : ''}" data-nl-step="${n}">${n}</button>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="scaffold-box" style="margin-top:12px;">
          <div class="number-line-wrap">${nlHTML}</div>
          <div class="repeated-add-pill">
            ${
              nlOp === 'mul'
                ? `${nlCount} × ${nlStep} = <strong>${nlTotal}</strong> (${nlCount} kali lompat +${nlStep})`
                : `${nlTotal} ÷ ${nlStep} = <strong>${nlCount}</strong> (${nlCount} kali lompat −${nlStep} sampai 0)`
            }
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-lab-a]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        labA = Number(btn.dataset.labA);
        if (labSplit >= labA) labSplit = Math.max(1, labA - 1);
        renderLabTab(body);
      });
    });

    body.querySelectorAll('[data-lab-b]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        labB = Number(btn.dataset.labB);
        renderLabTab(body);
      });
    });

    body.querySelectorAll('[data-lab-split]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        labSplit = Number(btn.dataset.labSplit);
        renderLabTab(body);
      });
    });

    body.querySelectorAll('[data-nl-op]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        nlOp = btn.dataset.nlOp;
        renderLabTab(body);
      });
    });

    body.querySelectorAll('[data-nl-count]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        nlCount = Number(btn.dataset.nlCount);
        renderLabTab(body);
      });
    });

    body.querySelectorAll('[data-nl-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.tap();
        nlStep = Number(btn.dataset.nlStep);
        renderLabTab(body);
      });
    });
  }

  render();
  return () => {};
}
