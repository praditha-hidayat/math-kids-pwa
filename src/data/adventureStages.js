import { classifyPair, factKey } from './coreFacts.js';
import { buildChoices, generateQuestion } from '../lib/questionGen.js';

export const ADVENTURE_STAGES = [
  {
    id: 1,
    title: 'Lembah Penjumlahan',
    subtitle: 'Operasi Tambah (+)',
    badge: 'Babak 1 • +',
    icon: '🌄',
    bonusEmoji: '💎',
    bonusName: 'Permata Lembah',
    accent: 'sky',
    ops: ['add'],
    description: 'Mulai petualangan dari penjumlahan mudah sampai soal cerita seru!'
  },
  {
    id: 2,
    title: 'Hutan Pengurangan',
    subtitle: 'Operasi Kurang (−)',
    badge: 'Babak 2 • −',
    icon: '🌲',
    bonusEmoji: '🍀',
    bonusName: 'Semanggi 4 Daun',
    accent: 'mint',
    ops: ['sub'],
    description: 'Latih ketelitian mengurangi angka dan hitung sisa benda di hutan!'
  },
  {
    id: 3,
    title: 'Pulau Perkalian',
    subtitle: 'Operasi Kali (×)',
    badge: 'Babak 3 • ×',
    icon: '🏝️',
    bonusEmoji: '🗝️',
    bonusName: 'Kunci Emas',
    accent: 'amber',
    ops: ['mul'],
    description: 'Dari perkalian mudah hingga 15 perkalian inti bersama soal cerita!'
  },
  {
    id: 4,
    title: 'Danau Pembagian',
    subtitle: 'Operasi Bagi (÷)',
    badge: 'Babak 4 • ÷',
    icon: '🏞️',
    bonusEmoji: '🐚',
    bonusName: 'Kerang Mutiara',
    accent: 'sky',
    ops: ['div'],
    description: 'Bagikan kue, buah, dan ikan secara adil dari mudah sampai menantang!'
  },
  {
    id: 5,
    title: 'Gunung Campuran',
    subtitle: 'Gabungan (+ − × ÷)',
    badge: 'Babak 5 • Campur',
    icon: '⛰️',
    bonusEmoji: '🔮',
    bonusName: 'Kristal Ajaib',
    accent: 'purple',
    ops: ['add', 'sub', 'mul', 'div'],
    description: 'Uji ketangkasanmu menghadapi keempat operasi dalam satu pendakian!'
  },
  {
    id: 6,
    title: 'Kastil Raja Angka',
    subtitle: 'Tantangan Terakhir',
    badge: 'Babak 6 • Bos',
    icon: '🏰',
    bonusEmoji: '👑',
    bonusName: 'Mahkota Mini',
    accent: 'coral',
    ops: ['add', 'sub', 'mul', 'div'],
    description: 'Babak puncak! Selesaikan soal cerita dan hitungan cepat untuk menaklukkan kastil!'
  }
];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildAddSubChoices(correct) {
  const set = new Set([correct]);
  const deltas = [-10, 10, -5, 5, -3, 3, -2, 2, -1, 1];
  for (const d of shuffle(deltas)) {
    if (set.size >= 4) break;
    const v = correct + d;
    if (v >= 0 && v !== correct) set.add(v);
  }
  let step = 1;
  while (set.size < 4) {
    set.add(correct + step);
    step++;
  }
  return shuffle([...set]);
}

function renderStorySVG(kind) {
  const icons = {
    apple: { bg: '#FEF2F2', border: '#FECACA', emoji: '🍎', title: 'Keranjang Apel', scene: '🌳 🧺 🍎' },
    cookie: { bg: '#FFFBEB', border: '#FDE68A', emoji: '🍪', title: 'Piring Kue', scene: '🍽️ 🍪 ✨' },
    balloon: { bg: '#EFF6FF', border: '#BFDBFE', emoji: '🎈', title: 'Balon Warna', scene: '☁️ 🎈 🎉' },
    fish: { bg: '#ECFEFF', border: '#A5F3FC', emoji: '🐟', title: 'Kolam Ikan', scene: '🌿 🐟 💧' },
    book: { bg: '#F5F3FF', border: '#DDD6FE', emoji: '📚', title: 'Rak Buku', scene: '✏️ 📚 🎒' },
    star: { bg: '#ECFDF5', border: '#A7F3D0', emoji: '🌟', title: 'Bintang Harta', scene: '✨ 🌟 ✨' }
  };
  const cfg = icons[kind] || icons.star;

  return `
    <svg class="story-svg" viewBox="0 0 220 84" role="img" aria-label="Ilustrasi ${cfg.title}">
      <rect x="2" y="2" width="216" height="80" rx="18" fill="${cfg.bg}" stroke="${cfg.border}" stroke-width="2.5"/>
      <circle cx="110" cy="42" r="28" fill="#FFFFFF" stroke="${cfg.border}" stroke-width="2"/>
      <text x="110" y="51" text-anchor="middle" font-size="30">${cfg.emoji}</text>
      <text x="42" y="48" text-anchor="middle" font-size="20" opacity="0.78">${cfg.scene.split(' ')[0]}</text>
      <text x="178" y="48" text-anchor="middle" font-size="20" opacity="0.78">${cfg.scene.split(' ')[2]}</text>
    </svg>
  `;
}

function makeAddQuestion(diff) {
  let a, b;
  if (diff === 'mudah') {
    a = randInt(4, 18);
    b = randInt(3, 15);
  } else if (diff === 'sedang') {
    a = randInt(16, 48);
    b = randInt(14, 39);
  } else {
    a = randInt(35, 89);
    b = randInt(26, 78);
  }
  const answer = a + b;
  const useStory = Math.random() < 0.55;
  if (!useStory) {
    return {
      op: 'add',
      isStory: false,
      prompt: `${a} + ${b} = ?`,
      shortPrompt: `${a} + ${b}`,
      answer,
      choices: buildAddSubChoices(answer),
      hint: `Jumlahkan puluhannya dulu, lalu satuannya (${a} + ${b}).`
    };
  }
  const stories = [
    {
      kind: 'apple',
      text: `Di keranjang ada ${a} apel merah. Ibu menambahkan ${b} apel lagi. Berapa jumlah semua apel sekarang?`,
      labelA: `Awal: ${a} apel`,
      labelB: `Tambah: +${b} apel`
    },
    {
      kind: 'balloon',
      text: `Raka punya ${a} balon biru dan ${b} balon kuning. Berapa total balon Raka seluruhnya?`,
      labelA: `Biru: ${a} balon`,
      labelB: `Kuning: +${b} balon`
    },
    {
      kind: 'book',
      text: `Di rak atas ada ${a} buku cerita dan di rak bawah ada ${b} buku. Berapa jumlah semua buku?`,
      labelA: `Rak atas: ${a} buku`,
      labelB: `Rak bawah: +${b} buku`
    }
  ];
  const st = stories[randInt(0, stories.length - 1)];
  return {
    op: 'add',
    isStory: true,
    prompt: st.text,
    shortPrompt: `${a} + ${b}`,
    answer,
    choices: buildAddSubChoices(answer),
    hint: `Gabungkan keduanya: ${a} + ${b}.`,
    svgIllustration: renderStorySVG(st.kind, st.labelA, st.labelB)
  };
}

function makeSubQuestion(diff) {
  let a, b;
  if (diff === 'mudah') {
    b = randInt(2, 9);
    a = b + randInt(4, 15);
  } else if (diff === 'sedang') {
    b = randInt(12, 32);
    a = b + randInt(12, 38);
  } else {
    b = randInt(24, 58);
    a = b + randInt(18, 65);
  }
  const answer = a - b;
  const useStory = Math.random() < 0.55;
  if (!useStory) {
    return {
      op: 'sub',
      isStory: false,
      prompt: `${a} − ${b} = ?`,
      shortPrompt: `${a} − ${b}`,
      answer,
      choices: buildAddSubChoices(answer),
      hint: `Hitung mundur atau kurangi dari ${a} sebanyak ${b}.`
    };
  }
  const stories = [
    {
      kind: 'cookie',
      text: `Ibu memanggang ${a} kue kering. Sebanyak ${b} kue dimakan bersama teman. Berapa kue yang tersisa?`,
      labelA: `Total kue: ${a}`,
      labelB: `Dimakan: −${b}`
    },
    {
      kind: 'fish',
      text: `Di kolam ada ${a} ikan mas. Sebanyak ${b} ikan dipindahkan ke akuarium. Berapa ikan yang masih di kolam?`,
      labelA: `Di kolam: ${a} ikan`,
      labelB: `Dipindah: −${b}`
    },
    {
      kind: 'apple',
      text: `Pedagang membawa ${a} apel segar dan laku terjual ${b} apel. Berapa sisa apelnya?`,
      labelA: `Bawa: ${a} apel`,
      labelB: `Terjual: −${b}`
    }
  ];
  const st = stories[randInt(0, stories.length - 1)];
  return {
    op: 'sub',
    isStory: true,
    prompt: st.text,
    shortPrompt: `${a} − ${b}`,
    answer,
    choices: buildAddSubChoices(answer),
    hint: `Cari selisihnya: ${a} − ${b}.`,
    svgIllustration: renderStorySVG(st.kind, st.labelA, st.labelB)
  };
}

function makeMulOrDivQuestion(op, diff) {
  const levelMap = { mudah: 'easy', sedang: 'nine', susah: 'core' };
  const qLevel = levelMap[diff] || 'core';
  const q = generateQuestion({ category: op, level: qLevel });
  const useStory = Math.random() < 0.5;

  if (!useStory) {
    return {
      op,
      isStory: false,
      prompt: q.prompt,
      shortPrompt: q.shortPrompt,
      answer: q.answer,
      choices: q.choices,
      hint: op === 'mul'
        ? `${q.a} × ${q.b} artinya ${q.a} dijumlahkan sebanyak ${q.b} kali.`
        : `Ingat kebalikannya: ? × ${q.b} = ${q.product}.`,
      factKey: q.factKey,
      recordLevel: qLevel
    };
  }

  if (op === 'mul') {
    const stories = [
      {
        kind: 'cookie',
        text: `Ada ${q.a} piring kue. Setiap piring berisi ${q.b} kue. Berapa jumlah semua kue?`,
        labelA: `${q.a} piring`,
        labelB: `Isi: ${q.b} kue/piring`
      },
      {
        kind: 'book',
        text: `Sebuah kotak berisi ${q.b} pensil warna. Jika ada ${q.a} kotak, berapa semua pensil warnanya?`,
        labelA: `${q.a} kotak`,
        labelB: `Isi: ${q.b} pensil/kotak`
      }
    ];
    const st = stories[randInt(0, stories.length - 1)];
    return {
      op: 'mul',
      isStory: true,
      prompt: st.text,
      shortPrompt: q.shortPrompt,
      answer: q.answer,
      choices: buildChoices(q.answer, 'mul', q.a, q.b),
      hint: `Kalikan banyaknya wadah dengan isinya: ${q.a} × ${q.b}.`,
      svgIllustration: renderStorySVG(st.kind, st.labelA, st.labelB),
      factKey: q.factKey,
      recordLevel: qLevel
    };
  }

  const stories = [
    {
      kind: 'apple',
      text: `Ada ${q.product} apel yang akan dibagikan rata ke ${q.b} anak. Berapa apel yang diterima setiap anak?`,
      labelA: `Total: ${q.product} apel`,
      labelB: `Dibagi ke ${q.b} anak`
    },
    {
      kind: 'fish',
      text: `Sebanyak ${q.product} ikan dimasukkan sama banyak ke dalam ${q.b} kolam. Berapa ikan di setiap kolam?`,
      labelA: `Total: ${q.product} ikan`,
      labelB: `Ke ${q.b} kolam`
    }
  ];
  const st = stories[randInt(0, stories.length - 1)];
  const info = classifyPair(q.a, q.b);
  return {
    op: 'div',
    isStory: true,
    prompt: st.text,
    shortPrompt: q.shortPrompt,
    answer: q.answer,
    choices: buildChoices(q.answer, 'div', q.a, q.b),
    hint: `Bagi rata ${q.product} dengan ${q.b}.`,
    svgIllustration: renderStorySVG(st.kind, st.labelA, st.labelB),
    factKey: factKey(q.a, q.b),
    recordLevel: info.level
  };
}

const DIFFICULTY_PLAN = [
  { diff: 'mudah', label: '🌱 Mudah' },
  { diff: 'mudah', label: '🌱 Mudah' },
  { diff: 'sedang', label: '⚡ Sedang' },
  { diff: 'sedang', label: '⚡ Sedang' },
  { diff: 'susah', label: '🔥 Susah' },
  { diff: 'susah', label: '🔥 Susah' }
];

export function generateAdventureStageQuestions(stageId) {
  const stage = ADVENTURE_STAGES.find((s) => s.id === stageId) || ADVENTURE_STAGES[0];
  return DIFFICULTY_PLAN.map((slot, idx) => {
    const op = stage.ops[idx % stage.ops.length];
    let q;
    if (op === 'add') q = makeAddQuestion(slot.diff);
    else if (op === 'sub') q = makeSubQuestion(slot.diff);
    else q = makeMulOrDivQuestion(op, slot.diff);

    return {
      ...q,
      difficulty: slot.diff,
      difficultyLabel: slot.label
    };
  });
}
