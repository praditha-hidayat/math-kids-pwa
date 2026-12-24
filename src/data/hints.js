import { getCoreFact, getFactFamily } from './coreFacts.js';

/**
 * Menghasilkan petunjuk belajar yang ramah anak saat jawaban salah
 * atau saat tombol Bantuan diklik.
 */
export function buildHint(question) {
  const { op, a, b, answer, factorA, factorB, product } = question;

  if (op === 'add') {
    if (a === b) {
      const tens = Math.floor(a / 10) * 10;
      const ones = a % 10;
      const tip =
        tens > 0
          ? `Pisahkan puluhan & satuan: (${tens} + ${tens}) + (${ones} + ${ones}) = ${tens * 2} + ${ones * 2} = ${answer}!`
          : `Penjumlahan ganda ${a} + ${a} sama dengan 2 × ${a} = ${answer}!`;
      return { title: 'Trik Penjumlahan Ganda ✌️', text: tip, rows: 0, cols: 0 };
    }
    const nextTen = Math.ceil(a / 10) * 10;
    const toTen = nextTen - a;
    const rem = b - toTen;
    const text =
      toTen > 0 && rem > 0
        ? `Lompat ke puluhan terdekat (${nextTen}): ${a} + ${toTen} = ${nextTen}, lalu tambah sisa ${rem} → ${answer}!`
        : `Hitung maju ${b} langkah dari ${a} → ${answer}!`;
    return { title: 'Trik Tambah Lompat 🚀', text, rows: 0, cols: 0 };
  }

  if (op === 'sub') {
    return {
      title: 'Trik Kurang dari Puluhan 🖐️',
      text: `Mundur ${b} langkah dari ${a}. Ini juga trik cepat untuk 9 × ${b} = ${answer}!`,
      rows: 0,
      cols: 0
    };
  }

  if (op === 'div') {
    const core = getCoreFact(factorA, factorB);
    const baseTip = `Ingat keluarga faktanya: ${b} × ? = ${a}. Karena ${b} × ${answer} = ${a}, maka ${a} ÷ ${b} = ${answer}!`;
    const extra = core ? ` (${core.nick}: ${core.tip})` : '';
    return {
      title: 'Coba balik jadi perkalian! ⇄',
      text: baseTip + extra,
      rows: factorA <= 6 && factorB <= 8 ? factorA : factorB <= 6 && factorA <= 8 ? factorB : 0,
      cols: factorA <= 6 && factorB <= 8 ? factorB : factorB <= 6 && factorA <= 8 ? factorA : 0,
      isDivision: true
    };
  }

  const x = Math.min(a, b);
  const y = Math.max(a, b);
  const core = getCoreFact(a, b);

  if (x === 1) {
    return {
      title: 'Trik Perkalian 1 ✨',
      text: `Apa pun yang dikalikan 1 hasilnya tetap sama. Jadi ${a} × ${b} = ${answer}.`,
      rows: 1,
      cols: y
    };
  }

  if (x === 2) {
    return {
      title: 'Trik Perkalian 2 (Ganda) ✌️',
      text: `Jumlahkan angka kembarnya: ${y} + ${y} = ${answer}!`,
      rows: 2,
      cols: y
    };
  }

  if (y === 10) {
    return {
      title: 'Trik Perkalian 10 🚀',
      text: `Tinggal tambahkan angka 0 di belakang ${x} → ${answer}!`,
      rows: 0,
      cols: 0
    };
  }

  if (x === 5 || y === 5) {
    const other = x === 5 ? y : x;
    const seq = Array.from({ length: Math.min(other, 6) }, (_, i) => (i + 1) * 5).join(', ');
    return {
      title: 'Trik Perkalian 5 ✋',
      text: `Hitung loncat lima (${seq}${other > 6 ? ', ...' : ''}). Hasil ×5 selalu berakhiran 0 atau 5!`,
      rows: other <= 6 ? other : 0,
      cols: other <= 6 ? 5 : 0
    };
  }

  if (x === 9 || y === 9) {
    const other = x === 9 ? y : x;
    const tens = other - 1;
    const ones = 9 - tens;
    return {
      title: 'Trik Jari Perkalian 9 🖐️',
      text: `Tekuk jari ke-${other}: ada ${tens} jari di kiri (puluhan) dan ${ones} jari di kanan (satuan) → ${tens}${ones} = ${answer}!`,
      rows: 0,
      cols: 0
    };
  }

  if (core) {
    const swapNote = a > b ? ` Sama dengan ${b} × ${a}!` : '';
    return {
      title: `15 Perkalian Inti — ${core.nick} 🌟`,
      text: `${core.tip}${swapNote}`,
      rows: x <= 6 && y <= 8 ? x : 0,
      cols: x <= 6 && y <= 8 ? y : 0
    };
  }

  return {
    title: 'Petunjuk Cepat 💡',
    text: `${a} × ${b} sama artinya dengan menambahkan ${b} sebanyak ${a} kali = ${product}.`,
    rows: x <= 6 && y <= 8 ? x : 0,
    cols: x <= 6 && y <= 8 ? y : 0
  };
}

/**
 * Ilustrasi interaktif 10 jari untuk perkalian 9 × N.
 */
function renderNineFingerScaffoldHTML(other, revealAnswer) {
  const tens = other - 1;
  const ones = 10 - other;
  const fingers = Array.from({ length: 10 }, (_, idx) => {
    const num = idx + 1;
    let cls = 'finger-pill';
    if (num < other) cls += ' is-tens';
    else if (num === other) cls += ' is-folded';
    else cls += ' is-ones';
    return `<span class="${cls}" title="Jari ${num}">${num === other ? '👇' : num}</span>`;
  }).join('');

  return `
    <div class="smart-tip-box is-nine">
      <div class="smart-tip-title">🖐️ Trik 10 Jari Perkalian 9</div>
      <p class="smart-tip-desc">Tekuk jari ke-<strong>${other}</strong>! Hitung jari di kiri (puluhan) dan di kanan (satuan):</p>
      <div class="finger-hint-row" aria-label="Ilustrasi 10 jari dengan jari ke-${other} terlipat">
        ${fingers}
      </div>
      <div class="finger-legend">
        <span class="badge badge-sky">Kiri: ${tens} (puluhan)</span>
        <span class="badge badge-mint">Kanan: ${ones} (satuan)</span>
        ${revealAnswer ? `<span class="badge badge-amber">Hasil: ${tens * 10 + ones}</span>` : ''}
      </div>
    </div>
  `;
}

/**
 * Smart Hint untuk angka spesial (2, 5, 10, 9).
 */
function renderSmartTipHTML(question, revealAnswer) {
  const { op, a, b, answer } = question;
  const x = op === 'mul' ? Math.min(a, b) : b;
  const y = op === 'mul' ? Math.max(a, b) : answer;

  if (op === 'mul' && (a === 9 || b === 9)) {
    const other = a === 9 ? b : a;
    if (other >= 1 && other <= 10) {
      return renderNineFingerScaffoldHTML(other, revealAnswer);
    }
  }

  if (x === 2 || y === 2) {
    const other = x === 2 ? y : x;
    return `
      <div class="smart-tip-box">
        <div class="smart-tip-title">✌️ Tips Angka 2</div>
        <p class="smart-tip-desc">${
          op === 'mul'
            ? `Jumlahkan angka kembarnya: <strong>${other} + ${other}</strong>!`
            : `Membagi 2 artinya membelah jadi dua bagian sama besar!`
        }</p>
      </div>
    `;
  }

  if (x === 5 || y === 5) {
    return `
      <div class="smart-tip-box">
        <div class="smart-tip-title">✋ Tips Angka 5</div>
        <p class="smart-tip-desc">Hitung loncat lima (5, 10, 15, 20, 25...). Angka belakangnya selalu <strong>0</strong> atau <strong>5</strong>!</p>
      </div>
    `;
  }

  if (x === 10 || y === 10) {
    return `
      <div class="smart-tip-box">
        <div class="smart-tip-title">🚀 Tips Angka 10</div>
        <p class="smart-tip-desc">${
          op === 'mul'
            ? `Tinggal tambahkan angka <strong>0</strong> di belakang ${x === 10 ? y : x}!`
            : `Membagi 10 tinggal coret satu angka <strong>0</strong> di belakang!`
        }</p>
      </div>
    `;
  }

  return '';
}

/**
 * Visualisasi kelompok benda konkret untuk perkalian A × B.
 */
function renderMulGroupsHTML(a, b, answer, revealAnswer) {
  const repeated = Array.from({ length: a }, () => b).join(' + ');
  const groups = Array.from({ length: a }, (_, idx) => {
    const items = Array.from({ length: b }, () => '<span class="scaffold-item" aria-hidden="true">🍎</span>').join('');
    return `
      <div class="scaffold-basket">
        <span class="basket-label">Keranjang ${idx + 1}</span>
        <div class="basket-items">${items}</div>
      </div>
    `;
  }).join('');

  return `
    <div class="scaffold-box">
      <div class="scaffold-caption">
        Ada <strong>${a} keranjang</strong>, masing-masing berisi <strong>${b} apel</strong>:
      </div>
      <div class="scaffold-groups">${groups}</div>
      <div class="repeated-add-pill">
        ${repeated} = <strong>${revealAnswer ? answer : '?'}</strong>
      </div>
    </div>
  `;
}

/**
 * Visualisasi pembagian A ÷ B: Berbagi Adil vs Garis Bilangan.
 */
function renderDivScaffoldHTML(a, b, answer, divMode, revealAnswer) {
  const toggleHTML = `
    <div class="scaffold-mode-tabs">
      <button type="button" class="chip-btn ${divMode === 'share' ? 'active' : ''}" data-div-mode="share">🍽️ Berbagi Adil</button>
      <button type="button" class="chip-btn ${divMode === 'line' ? 'active' : ''}" data-div-mode="line">📏 Garis Bilangan</button>
    </div>
  `;

  if (divMode === 'line') {
    const steps = [];
    for (let pos = a; pos >= 0; pos -= b) {
      steps.push(pos);
    }
    const nodesHTML = steps
      .map((val, idx) => {
        const arrow = idx < steps.length - 1 ? `<span class="nl-jump">−${b} →</span>` : '';
        return `<span class="nl-node ${val === 0 ? 'is-zero' : ''}">${val}</span>${arrow}`;
      })
      .join('');

    return `
      <div class="scaffold-box">
        ${toggleHTML}
        <div class="scaffold-caption">
          Lompat mundur <strong>−${b}</strong> dari <strong>${a}</strong> sampai <strong>0</strong>:
        </div>
        <div class="number-line-wrap">${nodesHTML}</div>
        <div class="repeated-add-pill">
          Banyak lompatan = <strong>${revealAnswer ? answer : '?'}</strong> kali
        </div>
      </div>
    `;
  }

  // Fair-sharing visual (B plates, each with `answer` apples)
  const platesHTML = Array.from({ length: b }, (_, idx) => {
    const items = Array.from({ length: answer }, () => '<span class="scaffold-item" aria-hidden="true">🍎</span>').join('');
    return `
      <div class="share-plate">
        <span class="basket-label">Piring ${idx + 1}</span>
        <div class="basket-items">${items}</div>
      </div>
    `;
  }).join('');

  return `
    <div class="scaffold-box">
      ${toggleHTML}
      <div class="scaffold-caption">
        <strong>${a} apel</strong> dibagikan sama rata ke <strong>${b} piring</strong>. Hitung isi 1 piring:
      </div>
      <div class="share-plates">${platesHTML}</div>
      <div class="repeated-add-pill">
        Isi tiap piring = <strong>${revealAnswer ? answer : '?'}</strong> apel
      </div>
    </div>
  `;
}

/**
 * Render bantuan visual interaktif lengkap (Smart Hint + Kelompok / Berbagi Adil / Garis Bilangan).
 */
export function renderScaffoldHintHTML(question, { divMode = 'share', revealAnswer = false } = {}) {
  if (question.op === 'add' || question.op === 'sub') {
    const isAdd = question.op === 'add';
    const nextTen = Math.ceil(question.a / 10) * 10;
    const toTen = nextTen - question.a;
    const rem = question.b - toTen;
    const showBridge = isAdd && question.a !== question.b && toTen > 0 && rem > 0;

    return `
      <div class="scaffold-panel">
        <div class="scaffold-box">
          <div class="scaffold-caption">
            ${
              isAdd
                ? question.a === question.b
                  ? `Gandakan <strong>${question.a}</strong> (dasar perkalian 2, 4, dan 8):`
                  : `Lompat maju dari <strong>${question.a}</strong> sejauh <strong>+${question.b}</strong>:`
                : `Lompat mundur dari <strong>${question.a}</strong> sejauh <strong>−${question.b}</strong>:`
            }
          </div>
          <div class="number-line-wrap">
            <span class="nl-node">${question.a}</span>
            ${
              showBridge
                ? `<span class="nl-jump">+${toTen} →</span><span class="nl-node">${nextTen}</span><span class="nl-jump">+${rem} →</span>`
                : `<span class="nl-jump">${isAdd ? '+' : '−'}${question.b} →</span>`
            }
            <span class="nl-node is-zero">${revealAnswer ? question.answer : '?'}</span>
          </div>
        </div>
      </div>
    `;
  }

  const smartTip = renderSmartTipHTML(question, revealAnswer);
  const visual =
    question.op === 'mul'
      ? renderMulGroupsHTML(question.a, question.b, question.answer, revealAnswer)
      : renderDivScaffoldHTML(question.a, question.b, question.answer, divMode, revealAnswer);

  return `
    <div class="scaffold-panel">
      ${smartTip}
      ${visual}
    </div>
  `;
}

/**
 * Kartu Segitiga Keluarga Angka (Fact Family) setelah menjawab benar.
 */
export function renderFactFamilyCardHTML(question) {
  const ff = getFactFamily(question.factorA, question.factorB);
  return `
    <div class="ff-triangle-card">
      <div class="ff-card-header">🔺 Segitiga Keluarga Angka</div>
      <div class="ff-triangle-diagram" aria-label="Segitiga angka ${ff.product}, ${ff.a}, dan ${ff.b}">
        <div class="ff-top-row">
          <span class="ff-node is-product">${ff.product}</span>
        </div>
        <div class="ff-connectors">
          <span>÷</span>
          <span>×</span>
          <span>÷</span>
        </div>
        <div class="ff-bottom-row">
          <span class="ff-node">${ff.a}</span>
          <span class="ff-node">${ff.b}</span>
        </div>
      </div>
      <div class="ff-eq-grid">
        ${ff.equations
          .map(
            (eq) =>
              `<span class="ff-eq-pill ${eq.type === 'mul' ? 'is-mul' : 'is-div'}">${eq.text}</span>`
          )
          .join('')}
      </div>
    </div>
  `;
}

/**
 * Render grid titik visual sederhana (tetap dipertahankan untuk kompatibilitas).
 */
export function renderDotVisualHTML(hint) {
  if (!hint || !hint.rows || !hint.cols || hint.rows > 6 || hint.cols > 8) {
    return '';
  }
  const rowsHTML = [];
  for (let r = 0; r < hint.rows; r++) {
    const dots = [];
    for (let c = 0; c < hint.cols; c++) {
      const cls = hint.isDivision && r % 2 === 1 ? 'dot-node alt' : 'dot-node';
      dots.push(`<span class="${cls}"></span>`);
    }
    rowsHTML.push(`<div class="dot-row">${dots.join('')}</div>`);
  }
  return `
    <div class="dot-visual" aria-label="${hint.rows} kelompok berisi ${hint.cols} titik">
      ${rowsHTML.join('')}
    </div>
  `;
}

export const PRAISE_MESSAGES = [
  'Keren banget! 🎉',
  'Mantap, tepat sekali! ⭐',
  'Hebat! Otakmu makin cepat! 🚀',
  'Pintar sekali! Lanjutkan! 🌟',
  'Jos! Kamu jago matematika! 💪',
  'Betul! Bintang buat kamu! ✨'
];

export function pickPraise() {
  return PRAISE_MESSAGES[Math.floor(Math.random() * PRAISE_MESSAGES.length)];
}
