/**
 * Data 15 Perkalian Inti & Trik Dasar (1, 2, 5, 9, 10 + sifat komutatif).
 * Semua 100 sel di tabel 10x10 tertutup hanya dengan:
 * - Trik mudah: 1, 2, 5, 10
 * - Trik 9 (jari / pola jumlah digit = 9)
 * - 15 Perkalian Inti (plus kebalikannya a×b = b×a)
 */

export const EASY_FACTORS = [1, 2, 5, 10];

export const CORE_FACTS = [
  { a: 3, b: 3, product: 9, nick: 'Kotak Tiga', tip: '3+3+3 = 9. Bayangkan 3 baris masing-masing 3 kelereng.' },
  { a: 3, b: 4, product: 12, nick: 'Lusin Kecil', tip: 'Dobel 3 adalah 6, lalu dobel lagi: 6+6 = 12!' },
  { a: 3, b: 6, product: 18, nick: 'Tiga Enam', tip: '3×5 = 15, tinggal tambah 3 lagi = 18.' },
  { a: 3, b: 7, product: 21, nick: 'Tiga Minggu', tip: '1 minggu = 7 hari. 3 minggu = 7+7+7 = 21 hari!' },
  { a: 3, b: 8, product: 24, nick: 'Satu Hari', tip: '3×8 = 24, sama dengan jumlah jam dalam 1 hari!' },

  { a: 4, b: 4, product: 16, nick: 'Kaki Meja × 4', tip: 'Dobel 4 = 8, dobel 8 = 16!' },
  { a: 4, b: 6, product: 24, nick: 'Dua Lusin', tip: 'Dobel 6 = 12, dobel 12 = 24!' },
  { a: 4, b: 7, product: 28, nick: 'Empat Minggu', tip: 'Dobel 7 = 14, dobel 14 = 28 (sebulan Februari!).' },
  { a: 4, b: 8, product: 32, nick: 'Empat Delapan', tip: 'Dobel 8 = 16, dobel 16 = 32!' },

  { a: 6, b: 6, product: 36, nick: 'Kembar Enam', tip: '6×5 = 30, tambah 6 lagi = 36! Enam kali enam = tiga puluh enam.' },
  { a: 6, b: 7, product: 42, nick: 'Si Legenda 42', tip: '6×6 = 36, tambah 6 lagi = 42. Atau 7×5 = 35, tambah 7 = 42.' },
  { a: 6, b: 8, product: 48, nick: 'Enam Delapan', tip: '6×8 = 48! Rima seru: enam kali delapan, empat puluh delapan.' },

  { a: 7, b: 7, product: 49, nick: 'Kembar Tujuh', tip: '7×7 = 49. Hampir 50, kurang 1 saja!' },
  { a: 7, b: 8, product: 56, nick: 'Urutan 5-6-7-8', tip: 'Trik keren: 56 = 7 × 8! Angkanya berurutan: 5, 6, 7, 8!' },

  { a: 8, b: 8, product: 64, nick: 'Papan Catur', tip: 'Jumlah kotak papan catur! 8×8 = 64 (dobel 32).' }
];

export const TRICK_CARDS = [
  {
    id: 't1',
    badge: '×1',
    color: '#0EA5E9',
    title: 'Perkalian 1: Tetap Sama',
    summary: 'Apa pun yang dikalikan 1 hasilnya tetap angka itu sendiri. Seperti bercermin!',
    examples: ['1 × 6 = 6', '8 × 1 = 8', '1 × 10 = 10']
  },
  {
    id: 't2',
    badge: '×2',
    color: '#0284C7',
    title: 'Perkalian 2: Digandakan',
    summary: 'Cukup tambahkan angka itu dengan dirinya sendiri (a + a).',
    examples: ['2 × 4 = 4 + 4 = 8', '2 × 7 = 7 + 7 = 14', '2 × 9 = 18']
  },
  {
    id: 't5',
    badge: '×5',
    color: '#10B981',
    title: 'Perkalian 5: Pola 0 dan 5',
    summary: 'Hasilnya selalu berakhiran 0 (jika genap) atau 5 (jika ganjil). Bisa hitung loncat 5-10-15!',
    examples: ['5 × 4 = 20', '5 × 7 = 35', '5 × 8 = 40']
  },
  {
    id: 't9',
    badge: '×9',
    color: '#F43F5E',
    title: 'Perkalian 9: Trik Jari & Pola',
    summary: 'Tekuk jari ke-N! Jari kiri = puluhan, jari kanan = satuan. Jumlah kedua digit selalu 9.',
    examples: ['9 × 3 = 27 (2+7=9)', '9 × 6 = 54 (5+4=9)', '9 × 8 = 72 (7+2=9)']
  },
  {
    id: 't10',
    badge: '×10',
    color: '#14B8A6',
    title: 'Perkalian 10: Tambah Nol',
    summary: 'Paling gampang! Cukup tulis angkanya lalu tempelkan angka 0 di belakang.',
    examples: ['10 × 3 = 30', '7 × 10 = 70', '10 × 10 = 100']
  },
  {
    id: 'tcomm',
    badge: '⇄',
    color: '#FF7A18',
    title: 'Sifat Komutatif: Boleh Dibalik',
    summary: 'Menukar posisi angka tidak mengubah hasil: a × b = b × a. Jadi hafalanmu berkurang setengah!',
    examples: ['3 × 7 = 7 × 3 = 21', '4 × 8 = 8 × 4 = 32', '6 × 8 = 8 × 6 = 48']
  }
];

export function factKey(a, b) {
  const x = Math.min(a, b);
  const y = Math.max(a, b);
  return `${x}x${y}`;
}

export function getCoreFact(a, b) {
  const x = Math.min(a, b);
  const y = Math.max(a, b);
  return CORE_FACTS.find((f) => f.a === x && f.b === y) || null;
}

export function classifyPair(a, b) {
  if (EASY_FACTORS.includes(a) || EASY_FACTORS.includes(b)) {
    return { category: 'easy', label: 'Trik Mudah', badgeClass: 'badge-sky' };
  }
  if (a === 9 || b === 9) {
    return { category: 'nine', label: 'Trik 9', badgeClass: 'badge-berry' };
  }
  const isCanonical = a <= b;
  return {
    category: 'core',
    label: isCanonical ? '15 Perkalian Inti' : 'Kebalikan Inti (a×b = b×a)',
    badgeClass: 'badge-amber',
    isMirror: !isCanonical
  };
}

export function getFactFamily(a, b) {
  const product = a * b;
  return {
    a,
    b,
    product,
    equations: [
      { text: `${a} × ${b} = ${product}`, type: 'mul' },
      { text: `${b} × ${a} = ${product}`, type: 'mul' },
      { text: `${product} ÷ ${a} = ${b}`, type: 'div' },
      { text: `${product} ÷ ${b} = ${a}`, type: 'div' }
    ]
  };
}

export function buildAllLevelPairs(level) {
  const pairs = [];
  if (level === 'easy') {
    for (let a = 1; a <= 10; a++) {
      for (let b = 1; b <= 10; b++) {
        if (EASY_FACTORS.includes(a) || EASY_FACTORS.includes(b)) {
          pairs.push({ a, b });
        }
      }
    }
  } else if (level === 'nine') {
    for (let n = 1; n <= 10; n++) {
      pairs.push({ a: 9, b: n });
      if (n !== 9) pairs.push({ a: n, b: 9 });
    }
  } else if (level === 'core') {
    for (const f of CORE_FACTS) {
      pairs.push({ a: f.a, b: f.b });
      if (f.a !== f.b) {
        pairs.push({ a: f.b, b: f.a });
      }
    }
  } else {
    // Mixed: prioritise core + nine + easy nicely
    for (let a = 1; a <= 10; a++) {
      for (let b = 1; b <= 10; b++) {
        pairs.push({ a, b });
      }
    }
  }
  return pairs;
}
