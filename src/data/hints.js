import { getCoreFact } from './coreFacts.js';

/**
 * Menghasilkan petunjuk belajar yang ramah anak saat jawaban salah
 * (plus data titik visual untuk perkalian/pembagian kecil-sedang).
 */
export function buildHint(question) {
  const { op, a, b, answer, factorA, factorB, product } = question;

  if (op === 'div') {
    const core = getCoreFact(factorA, factorB);
    const baseTip = `Ingat keluarga faktanya: ${b} × ? = ${a}. Karena ${b} × ${answer} = ${a}, maka ${a} ÷ ${b} = ${answer}!`;
    const extra = core ? ` (${core.nick}: ${core.tip})` : '';
    return {
      title: 'Coba balik jadi perkalian! ⇄',
      text: baseTip + extra,
      rows: factorA <= 6 && factorB <= 8 ? factorA : (factorB <= 6 && factorA <= 8 ? factorB : 0),
      cols: factorA <= 6 && factorB <= 8 ? factorB : (factorB <= 6 && factorA <= 8 ? factorA : 0),
      isDivision: true
    };
  }

  // Multiplication hints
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
      text: `Cukup jumlahkan dua kali: ${y} + ${y} = ${answer}!`,
      rows: 2,
      cols: y
    };
  }

  if (y === 10) {
    return {
      title: 'Trik Perkalian 10 🚀',
      text: `Tulis angka ${x}, lalu tempelkan angka 0 di belakangnya → ${answer}!`,
      rows: 0,
      cols: 0
    };
  }

  if (x === 5 || y === 5) {
    const other = x === 5 ? y : x;
    const seq = Array.from({ length: Math.min(other, 6) }, (_, i) => (i + 1) * 5).join(', ');
    return {
      title: 'Trik Perkalian 5 ✋',
      text: `Hitung loncat lima (${seq}${other > 6 ? ', ...' : ''}). Hasil ×5 selalu berakhiran 0 atau 5! Jawaban: ${answer}.`,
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
 * Render grid titik visual sederhana untuk membantu anak membayangkan perkalian/pembagian.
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
