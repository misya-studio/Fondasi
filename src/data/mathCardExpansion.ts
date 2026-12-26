import { ITEM_LABELS_ID, SHAPE_LABELS_ID } from './assets';
import {
  qAddVisual,
  qBase10,
  qClock,
  qCoins,
  qCompare,
  qCount,
  qCountVisualChoice,
  qEquation,
  qNumberLine,
  qNumSequence,
  qPickGroup,
  qPickShape,
  qRulerCompare,
  qShapeName,
  qShapePattern,
  qSubVisual,
  qTenFrame,
  qWord,
} from './curriculumHelpers';
import {
  ItemKind,
  LessonNode,
  MathQuestion,
  ShapeColor,
  ShapeKind,
  TrackId,
  UnitDefinition,
} from '../types/math';

export const TARGET_MATH_QUESTIONS: Record<TrackId, number> = {
  tka: 7, // Usia 4–5 th: ~3 menit
  tkb: 8, // Usia 5–6 th: ~3–3,5 menit
  sd1: 9, // Usia 6–7 th: ~3,5–4 menit
};

const ITEMS: ItemKind[] = [
  'apple',
  'orange',
  'star',
  'fish',
  'carrot',
  'butterfly',
  'balloon',
  'candy',
  'cookie',
];

const COLORS: ShapeColor[] = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
const SHAPES: ShapeKind[] = ['circle', 'square', 'triangle', 'rectangle', 'diamond', 'heart'];
const RULER_LABELS = ['Pensil', 'Pita', 'Krayon', 'Sedotan', 'Penggaris', 'Sendok', 'Tali', 'Balok'];
const KID_NAMES = ['Rani', 'Budi', 'Dina', 'Siti', 'Edo', 'Lani', 'Adi', 'Bima', 'Nisa', 'Dika', 'Tika', 'Rafi'];
const FRIEND_NAMES = ['Ibu', 'Ayah', 'Kakak', 'Paman', 'Tante', 'teman'];

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function pickDifferentItem(current: ItemKind, seed: number): ItemKind {
  const idx = ITEMS.indexOf(current);
  const step = 1 + (seed % (ITEMS.length - 1));
  return ITEMS[(idx + step) % ITEMS.length];
}

function pickDifferentColor(current: ShapeColor, seed: number): ShapeColor {
  const idx = COLORS.indexOf(current);
  const step = 1 + (seed % (COLORS.length - 1));
  return COLORS[(idx + step) % COLORS.length];
}

function shiftNumber(val: number, min: number, max: number, seed: number): number {
  if (min >= max) return min;
  const span = max - min + 1;
  const offset = 1 + (seed % Math.max(1, span - 1));
  return min + ((val - min + offset) % span);
}

function questionSignature(q: MathQuestion): string {
  switch (q.type) {
    case 'count_tap':
      return `ct:${q.item}:${q.count}`;
    case 'ten_frame':
      return `tf:${q.preset}:${q.target}:${q.maxSlots}`;
    case 'compare':
      return `cp:${q.mode}:${q.leftValue}:${q.rightValue}`;
    case 'number_line':
      return `nl:${q.start}:${q.delta}`;
    case 'word_problem':
      return `wp:${q.operator}:${q.startCount}:${q.changeCount}:${q.item}`;
    case 'fill_sequence':
      return `fs:${q.tokens.map((t) => t?.label ?? '_').join(',')}:${q.answerLabel}`;
    case 'multiple_choice':
      if (q.visual?.kind === 'equation') return `eq:${q.visual.text}`;
      if (q.visual?.kind === 'objects') return `ob:${q.visual.item}:${q.visual.count}`;
      if (q.visual?.kind === 'groups_add') return `ga:${q.visual.left}+${q.visual.right}:${q.visual.item}`;
      if (q.visual?.kind === 'groups_sub') return `gs:${q.visual.total}-${q.visual.take}:${q.visual.item}`;
      if (q.visual?.kind === 'clock') return `cl:${q.visual.hour}:${q.visual.minute}`;
      if (q.visual?.kind === 'coins') return `co:${q.visual.values.join('+')}`;
      if (q.visual?.kind === 'base10') return `b10:${q.visual.tens}:${q.visual.ones}`;
      if (q.visual?.kind === 'ruler') return `ru:${q.visual.topLen}:${q.visual.bottomLen}:${q.answer}`;
      if (q.visual?.kind === 'shape') return `sh:${q.visual.shape}:${q.visual.color}`;
      return `mc:${q.prompt}:${q.answer}`;
  }
}

function varyEquation(id: string, text: string, trackId: TrackId, seed: number): MathQuestion | null {
  const maxSum = trackId === 'tka' ? 10 : trackId === 'tkb' ? 14 : 20;

  // Pattern 1: "n → ?" (next number)
  const nextMatch = /^(\d+)\s*→\s*\?$/.exec(text);
  if (nextMatch) {
    const base = Number(nextMatch[1]);
    const upper = base <= 5 ? 9 : Math.max(19, base + 5);
    const n = shiftNumber(base, Math.max(0, base - 4), upper, seed);
    return qEquation(id, `${n} → ?`, n + 1, 'Angka berapa sesudah angka ini?', `Hitung satu langkah setelah ${n}.`, `Setelah ${n} adalah ${n + 1}!`);
  }

  // Pattern 2: "? → n" (previous number)
  const prevMatch = /^\?\s*→\s*(\d+)$/.exec(text);
  if (prevMatch) {
    const base = Number(prevMatch[1]);
    const upper = base <= 10 ? 10 : Math.max(20, base + 4);
    const n = shiftNumber(base, Math.max(1, base - 4), upper, seed);
    return qEquation(id, `? → ${n}`, n - 1, 'Angka berapa sebelum angka ini?', `Mundur satu langkah dari ${n}.`, `Sebelum ${n} adalah ${n - 1}!`);
  }

  // Pattern 3: "a + b = c → c - d = ?" (fact family)
  const familyMatch = /^(\d+)\s*\+\s*(\d+)\s*=\s*(\d+)\s*→\s*(\d+)\s*-\s*(\d+)\s*=\s*\?$/.exec(text);
  if (familyMatch) {
    const origSum = Number(familyMatch[3]);
    const cap = origSum <= 10 ? 10 : 18;
    const a = 2 + (seed % Math.max(3, cap - 5));
    const b = 1 + ((seed + 3) % Math.max(2, cap - a));
    const c = a + b;
    const subLeft = seed % 2 === 0 ? a : b;
    const ans = c - subLeft;
    return qEquation(
      id,
      `${a} + ${b} = ${c} → ${c} - ${subLeft} = ?`,
      ans,
      'Gunakan hubungan tambah dan kurang!',
      `Kalau ${a} + ${b} = ${c}, maka ${c} - ${subLeft} pasti angka pasangannya.`,
      `${c} - ${subLeft} = ${ans}!`
    );
  }

  // Pattern 4: "14 = 10 + ?" (teen decomposition)
  const teenDecomp = /^(\d+)\s*=\s*10\s*\+\s*\?$/.exec(text);
  if (teenDecomp) {
    const orig = Number(teenDecomp[1]);
    const n = shiftNumber(orig, 11, 19, seed);
    return qEquation(id, `${n} = 10 + ?`, n - 10, `Lengkapi penjabaran angka ${n}!`, `Kurangi ${n} dengan 10.`, `${n} = 10 + ${n - 10}!`);
  }

  // Pattern 5: Place value "36 = __ puluhan + 6 satuan" or "48 = 4 puluhan + __ satuan"
  const pvTens = /^(\d+)\s*=\s*__\s*puluhan\s*\+\s*\d+\s*satuan$/.exec(text);
  if (pvTens) {
    const tens = 2 + (seed % 7);
    const ones = 1 + ((seed * 3) % 9);
    const num = tens * 10 + ones;
    return qEquation(id, `${num} = __ puluhan + ${ones} satuan`, tens, 'Berapa angka puluhannya?', 'Lihat digit pertama (kiri).', `${num} terdiri dari ${tens} puluhan dan ${ones} satuan!`);
  }
  const pvOnes = /^(\d+)\s*=\s*\d+\s*puluhan\s*\+\s*__\s*satuan$/.exec(text);
  if (pvOnes) {
    const tens = 2 + (seed % 7);
    const ones = 1 + ((seed * 3) % 9);
    const num = tens * 10 + ones;
    return qEquation(id, `${num} = ${tens} puluhan + __ satuan`, ones, 'Berapa angka satuannya?', 'Lihat digit kedua (kanan).', `${num} terdiri dari ${tens} puluhan dan ${ones} satuan!`);
  }

  // Pattern 6: Length cm subtraction "15 cm - 6 cm = ?"
  const cmSub = /^(\d+)\s*cm\s*-\s*(\d+)\s*cm\s*=\s*\?$/.exec(text);
  if (cmSub) {
    const big = 8 + (seed % 11);
    const small = 2 + ((seed + 2) % Math.max(2, big - 3));
    return qEquation(
      id,
      `${big} cm - ${small} cm = ?`,
      big - small,
      'Berapa selisih panjang berikut (cm)?',
      `Hitung mundur dari ${big} sebanyak ${small}.`,
      `${big} cm - ${small} cm = ${big - small} cm!`
    );
  }

  // Pattern 7: 3-term addition "a + b + c = ?"
  const threeAdd = /^(\d+)\s*\+\s*(\d+)\s*\+\s*(\d+)\s*=\s*\?$/.exec(text);
  if (threeAdd) {
    const a = 2 + (seed % 6);
    const b = 10 - a;
    const c = 1 + ((seed + 2) % 8);
    return qEquation(id, `${a} + ${b} + ${c} = ?`, 10 + c, 'Kelompokkan jadi 10 dulu lalu jumlahkan!', `${a} + ${b} = 10, lalu tambah ${c}.`, `${a} + ${b} + ${c} = 10 + ${c} = ${10 + c}!`);
  }

  // Pattern 8: Missing addend "a + ? = c" or "? + b = c"
  const missRight = /^(\d+)\s*\+\s*\?\s*=\s*(\d+)$/.exec(text);
  if (missRight) {
    const targetSum = Number(missRight[2]);
    const cap = targetSum <= 5 ? 5 : targetSum <= 10 ? 10 : 20;
    const a = shiftNumber(Number(missRight[1]), cap === 5 ? 1 : 1, cap - 1, seed);
    const b = cap - a;
    return qEquation(
      id,
      `${a} + ? = ${cap}`,
      b,
      `Berapa lagi supaya jadi ${cap}?`,
      `Hitung maju dari ${a} sampai ${cap}.`,
      `${a} + ${b} = ${cap}!`
    );
  }
  const missLeft = /^\?\s*\+\s*(\d+)\s*=\s*(\d+)$/.exec(text);
  if (missLeft) {
    const targetSum = Number(missLeft[2]);
    const cap = targetSum <= 10 ? targetSum : 20;
    const b = shiftNumber(Number(missLeft[1]), 1, cap - 1, seed);
    const a = cap - b;
    return qEquation(id, `? + ${b} = ${cap}`, a, `Angka berapa ditambah ${b} hasilnya ${cap}?`, `Kurangi ${cap} dengan ${b}.`, `${a} + ${b} = ${cap}!`);
  }

  // Pattern 9: Missing subtrahend "a - ? = c"
  const missSub = /^(\d+)\s*-\s*\?\s*=\s*(\d+)$/.exec(text);
  if (missSub) {
    const start = shiftNumber(Number(missSub[1]), 6, trackId === 'sd1' ? 20 : 12, seed);
    const ans = 2 + ((seed + 1) % Math.max(2, start - 3));
    const rem = start - ans;
    return qEquation(id, `${start} - ? = ${rem}`, ans, `Kurang berapa supaya hasilnya ${rem}?`, `Hitung mundur dari ${start} ke ${rem}.`, `${start} - ${ans} = ${rem}!`);
  }

  // Pattern 10: Binary add/sub "a + b = ?" or "a - b = ?"
  const binMatch = /^(\d+)\s*([+-])\s*(\d+)\s*=\s*\?$/.exec(text);
  if (binMatch) {
    const a0 = Number(binMatch[1]);
    const op = binMatch[2] as '+' | '-';
    const b0 = Number(binMatch[3]);

    // Preserve whole tens
    if (a0 >= 20 && a0 % 10 === 0 && b0 % 10 === 0) {
      if (op === '+') {
        const a = (1 + (seed % 6)) * 10;
        const b = (1 + ((seed + 2) % Math.min(4, 9 - a / 10))) * 10;
        return qEquation(id, `${a} + ${b} = ?`, a + b, 'Jumlahkan angka puluhannya!', `${a / 10} + ${b / 10} = ${(a + b) / 10}, lalu tambahkan nol.`, `${a} + ${b} = ${a + b}!`);
      }
      const a = (4 + (seed % 6)) * 10;
      const b = (1 + ((seed + 1) % (a / 10 - 1))) * 10;
      return qEquation(id, `${a} - ${b} = ?`, a - b, 'Kurangi angka puluhannya!', `${a / 10} - ${b / 10} = ${(a - b) / 10}, lalu tambahkan nol.`, `${a} - ${b} = ${a - b}!`);
    }

    // Preserve add/sub zero concept
    if (a0 === 0 || b0 === 0) {
      const n = 2 + (seed % (trackId === 'tka' ? 6 : 9));
      if (op === '+') {
        return seed % 2 === 0
          ? qEquation(id, `${n} + 0 = ?`, n, 'Ingat, ditambah nol nilainya tetap!', `Jika tidak ditambah, ${n} tetap ${n}.`, `${n} + 0 = ${n}!`)
          : qEquation(id, `0 + ${n} = ?`, n, 'Nol ditambah angka tetap angka itu!', 'Mulai dari 0, tambah sebanyak angkanya.', `0 + ${n} = ${n}!`);
      }
      return qEquation(id, `${n} - 0 = ?`, n, 'Dikurangi nol berarti tidak ada yang diambil!', `Angka ${n} tetap utuh.`, `${n} - 0 = ${n}!`);
    }

    // Preserve doubles concept (a + a)
    if (op === '+' && a0 === b0) {
      const maxD = trackId === 'tka' ? 5 : trackId === 'tkb' ? 6 : 10;
      const d = shiftNumber(a0, 2, maxD, seed);
      return qEquation(id, `${d} + ${d} = ?`, d + d, 'Latihan angka kembar (double)!', `Jumlahkan dua kelompok yang sama-sama berisi ${d}.`, `${d} + ${d} = ${d + d}!`);
    }

    // Preserve a - a = 0 concept
    if (op === '-' && a0 === b0) {
      const n = shiftNumber(a0, 2, trackId === 'tka' ? 8 : 12, seed);
      return qEquation(id, `${n} - ${n} = ?`, 0, 'Diambil semua, tinggal berapa?', 'Jika semua diambil, sisanya kosong.', `${n} - ${n} = 0!`);
    }

    // Preserve 10 + k
    if (op === '+' && a0 === 10) {
      const k = shiftNumber(b0, 1, 10, seed);
      return qEquation(id, `10 + ${k} = ?`, 10 + k, 'Puluhan ditambah satuan = berapa?', `10 lalu maju ${k} langkah.`, `10 + ${k} = ${10 + k}!`);
    }

    // Standard add/sub in same band
    if (op === '+') {
      const isBridge = a0 + b0 > 10 && trackId !== 'tka';
      if (isBridge) {
        const a = 6 + (seed % 4);
        const minB = Math.max(2, 11 - a);
        const b = minB + ((seed + 2) % Math.max(2, Math.min(9, maxSum - a) - minB + 1));
        return qEquation(id, `${a} + ${b} = ?`, a + b, 'Lengkapi jadi 10 dulu lalu lanjutkan!', `Mulai dari ${a}, hitung maju ${b} langkah.`, `${a} + ${b} = ${a + b}!`);
      }
      const sumCap = Math.min(maxSum, Math.max(6, a0 + b0 + 2));
      const a = 1 + (seed % Math.max(2, Math.min(9, sumCap - 2)));
      const b = 1 + ((seed + 2) % Math.max(2, sumCap - a));
      return qEquation(id, `${a} + ${b} = ?`, a + b);
    }
    const maxA = Math.min(trackId === 'tka' ? 10 : trackId === 'tkb' ? 14 : 20, Math.max(a0, 8));
    const a = 5 + (seed % Math.max(2, maxA - 4));
    const b = 1 + ((seed + 2) % Math.max(2, Math.min(a - 1, Math.max(4, b0 + 2))));
    return qEquation(id, `${a} - ${b} = ?`, a - b);
  }

  return null;
}

function buildCoinCombo(origValues: number[], seed: number): number[] {
  const maxCoin = Math.max(...origValues);
  const smallCombos = [
    [100, 100],
    [200, 100],
    [200, 200],
    [500, 100],
    [500, 200],
    [200, 200, 100],
    [500, 200, 100],
    [500, 100, 100],
    [200, 100, 100],
  ];
  const largeCombos = [
    [1000, 500],
    [1000, 200],
    [1000, 1000],
    [500, 500, 200],
    [1000, 500, 200],
    [1000, 200, 200],
    [500, 500, 500],
    [1000, 500, 500],
    [1000, 200, 100],
  ];
  const pool = maxCoin <= 500 ? smallCombos : largeCombos;
  return pool[seed % pool.length];
}

function makeWordStory(name: string, friend: string, item: ItemKind, start: number, change: number, op: '+' | '-', seed: number): string {
  const label = ITEM_LABELS_ID[item];
  if (op === '+') {
    const templates = [
      `${name} punya ${start} ${label}. ${friend} memberi ${change} ${label} lagi. Berapa jumlah ${label} ${name} sekarang?`,
      `Di meja ada ${start} ${label}. ${name} menambah ${change} ${label} lagi. Jadi ada berapa ${label}?`,
      `${name} mengumpulkan ${start} ${label} lalu menemukan ${change} ${label} lagi. Semuanya jadi berapa?`,
    ];
    return templates[seed % templates.length];
  }
  const templates = [
    `${name} punya ${start} ${label}, lalu memberikan ${change} ${label} kepada ${friend}. Sisa berapa ${label} ${name}?`,
    `Ada ${start} ${label} di piring. Sebanyak ${change} ${label} diambil ${name}. Tinggal berapa ${label}?`,
    `${name} membawa ${start} ${label}. Saat di jalan, ${change} ${label} dipakai. Sisa berapa sekarang?`,
  ];
  return templates[seed % templates.length];
}

function generateVariantFromTemplate(
  id: string,
  template: MathQuestion,
  trackId: TrackId,
  seed: number
): MathQuestion | null {
  switch (template.type) {
    case 'count_tap': {
      const cap = trackId === 'tka' ? 10 : trackId === 'tkb' ? 12 : 15;
      const minC = Math.max(1, template.count <= 5 ? 1 : template.count - 3);
      const maxC = Math.min(cap, template.count <= 5 ? Math.max(5, template.count + 2) : template.count + 3);
      const count = shiftNumber(template.count, minC, maxC, seed);
      const item = pickDifferentItem(template.item, seed);
      return qCount(id, item, count);
    }

    case 'ten_frame': {
      const item = pickDifferentItem(template.item, seed);
      const maxSlots = template.maxSlots;
      if (template.preset === 0) {
        const minT = maxSlots === 20 ? 11 : 2;
        const maxT = maxSlots === 20 ? 20 : 10;
        const target = shiftNumber(template.target, minT, maxT, seed);
        return qTenFrame(id, item, 0, target, maxSlots);
      }
      const target = template.target <= 5
        ? shiftNumber(template.target, 3, 6, seed)
        : shiftNumber(template.target, Math.max(6, template.target - 2), maxSlots, seed);
      const preset = clamp(shiftNumber(template.preset, 1, Math.max(2, target - 1), seed + 3), 1, target - 1);
      return qTenFrame(id, item, preset, target, maxSlots);
    }

    case 'compare': {
      if (template.mode === 'objects') {
        const cap = trackId === 'tka' ? 8 : 10;
        const baseMax = Math.max(template.leftValue, template.rightValue, 4);
        const hi = Math.min(cap, baseMax + 2);
        const lo = Math.max(1, Math.min(template.leftValue, template.rightValue) - 1);
        const left = shiftNumber(template.leftValue, lo, hi, seed);
        const right = seed % 5 === 0 ? left : shiftNumber(template.rightValue, lo, hi, seed + 2);
        const item = pickDifferentItem(template.item ?? 'apple', seed);
        return qCompare(id, 'objects', left, right, item);
      }
      const maxV = Math.max(template.leftValue, template.rightValue);
      const hi = maxV <= 10 ? 10 : maxV <= 20 ? 20 : maxV <= 50 ? 50 : 99;
      const lo = maxV <= 10 ? 1 : maxV <= 20 ? 5 : maxV <= 50 ? 15 : 30;
      const left = shiftNumber(template.leftValue, lo, hi, seed);
      const right = seed % 5 === 0 ? left : shiftNumber(template.rightValue, lo, hi, seed + 5);
      return qCompare(id, 'numbers', left, right);
    }

    case 'number_line': {
      const forward = template.delta >= 0;
      const stepAbs = Math.max(1, Math.abs(template.delta));
      if (forward) {
        const delta = clamp(shiftNumber(stepAbs, 1, Math.min(6, stepAbs + 2), seed), 1, 6);
        const start = shiftNumber(template.start, template.min, Math.max(template.min + 1, template.max - delta), seed + 2);
        return qNumberLine(id, start, delta, template.min, Math.max(template.max, start + delta));
      }
      const delta = -clamp(shiftNumber(stepAbs, 1, Math.min(6, stepAbs + 2), seed), 1, 6);
      const minStart = Math.max(template.min + Math.abs(delta), Math.abs(delta) + 1);
      const start = shiftNumber(template.start, minStart, Math.max(minStart + 1, template.max), seed + 2);
      return qNumberLine(id, start, delta, template.min, Math.max(template.max, start));
    }

    case 'word_problem': {
      const cap = trackId === 'tka' ? 8 : trackId === 'tkb' ? 12 : 20;
      const item = pickDifferentItem(template.item, seed);
      const name = KID_NAMES[seed % KID_NAMES.length];
      const friend = FRIEND_NAMES[(seed + 2) % FRIEND_NAMES.length];
      if (template.operator === '+') {
        const a = shiftNumber(template.startCount, 2, Math.max(4, Math.min(cap - 2, template.startCount + 3)), seed);
        const b = clamp(shiftNumber(template.changeCount, 1, Math.max(2, Math.min(cap - a, template.changeCount + 2)), seed + 3), 1, Math.max(1, cap - a));
        return qWord(id, makeWordStory(name, friend, item, a, b, '+', seed), item, a, b, '+');
      }
      const a = shiftNumber(template.startCount, Math.max(4, template.startCount - 2), Math.min(cap, Math.max(6, template.startCount + 3)), seed);
      const b = clamp(shiftNumber(template.changeCount, 1, Math.max(2, Math.min(a - 1, template.changeCount + 2)), seed + 3), 1, Math.max(1, a - 1));
      return qWord(id, makeWordStory(name, friend, item, a, b, '-', seed), item, a, b, '-');
    }

    case 'fill_sequence': {
      const hasShapes = template.tokens.some((t) => Boolean(t?.shape));
      if (hasShapes) {
        const fullSeq = template.tokens.map((t, idx) => {
          if (t?.shape) return { kind: t.shape.kind, color: t.shape.color };
          const ansKind = (SHAPES.find((s) => SHAPE_LABELS_ID[s] === template.answerLabel) ?? 'circle');
          const refColor = template.tokens.find((x) => x?.shape)?.shape?.color ?? COLORS[idx % COLORS.length];
          return { kind: ansKind, color: refColor };
        });
        // Rotate shape kinds while keeping exact pattern structure
        const usedKinds = Array.from(new Set(fullSeq.map((p) => p.kind)));
        const remap = new Map<ShapeKind, ShapeKind>();
        usedKinds.forEach((k, i) => {
          remap.set(k, SHAPES[(SHAPES.indexOf(k) + 1 + (seed % (SHAPES.length - 1)) + i) % SHAPES.length]);
        });
        const uniqueRemapped = new Set<ShapeKind>();
        usedKinds.forEach((k) => {
          let cand = remap.get(k)!;
          while (uniqueRemapped.has(cand)) {
            cand = SHAPES[(SHAPES.indexOf(cand) + 1) % SHAPES.length];
          }
          uniqueRemapped.add(cand);
          remap.set(k, cand);
        });
        const rotatedPattern = fullSeq.map((p) => ({
          kind: remap.get(p.kind)!,
          color: pickDifferentColor(p.color, seed),
        }));
        const missIdx = (template.missingIndex + 1 + (seed % Math.max(1, rotatedPattern.length - 1))) % rotatedPattern.length;
        const distractorKind = SHAPES.find((s) => !uniqueRemapped.has(s)) ?? 'circle';
        return qShapePattern(id, rotatedPattern, missIdx, { kind: distractorKind, color: pickDifferentColor('blue', seed + 1) }, template.prompt);
      }

      // Numeric sequence
      const nums = template.tokens.map((t) => (t ? Number(t.label) : Number(template.answerLabel)));
      if (nums.some((n) => Number.isNaN(n))) return null;
      const d0 = nums[1] - nums[0];
      const isArithmetic = nums.length >= 3 && nums.every((v, i) => i === 0 || v - nums[i - 1] === d0);
      if (isArithmetic && d0 !== 0) {
        const cap = trackId === 'tka' ? 10 : trackId === 'tkb' ? 20 : Math.max(20, Math.max(...nums) + 10);
        const shiftDir = Math.abs(d0) === 1 ? 1 + (seed % 3) : Math.abs(d0);
        let shifted = nums.map((v) => v + shiftDir);
        if (Math.max(...shifted) > cap || Math.min(...shifted) < 0) {
          shifted = nums.map((v) => v - shiftDir);
        }
        if (Math.max(...shifted) > cap || Math.min(...shifted) < 0) {
          shifted = nums;
        }
        const missIdx = (template.missingIndex + 1 + (seed % (shifted.length - 1))) % shifted.length;
        return qNumSequence(id, shifted, missIdx, template.prompt);
      }
      // Alternating or non-linear pattern
      const missIdx = (template.missingIndex + 1 + (seed % Math.max(1, nums.length - 1))) % nums.length;
      const altNums = nums.map((v) => v + (seed % 2 === 0 ? 1 : 0));
      return qNumSequence(id, altNums, missIdx, template.prompt);
    }

    case 'multiple_choice': {
      const v = template.visual;
      if (v) {
        switch (v.kind) {
          case 'objects': {
            const cap = trackId === 'tka' ? 10 : trackId === 'tkb' ? 12 : 15;
            const item = pickDifferentItem(v.item, seed);
            const count = v.count === 0
              ? (seed % 2 === 0 ? 0 : 1 + (seed % 4))
              : shiftNumber(v.count, Math.max(1, v.count - 2), Math.min(cap, v.count + 2), seed);
            return qCountVisualChoice(id, item, count, template.options.length);
          }
          case 'groups_add': {
            const cap = trackId === 'tka' ? 10 : 12;
            const item = pickDifferentItem(v.item, seed);
            const left = shiftNumber(v.left, 1, Math.min(6, Math.max(3, cap - 2)), seed);
            const right = clamp(shiftNumber(v.right, 1, Math.min(6, cap - left), seed + 2), 1, Math.max(1, cap - left));
            return qAddVisual(id, item, left, right);
          }
          case 'groups_sub': {
            const cap = trackId === 'tka' ? 10 : 12;
            const item = pickDifferentItem(v.item, seed);
            const total = shiftNumber(v.total, 3, Math.min(cap, Math.max(6, v.total + 2)), seed);
            const take = clamp(shiftNumber(v.take, 1, total - 1, seed + 2), 1, total - 1);
            return qSubVisual(id, item, total, take);
          }
          case 'shape': {
            const optShapes = template.options.map((o) => o.value as ShapeKind);
            const picked = optShapes[(seed % optShapes.length)];
            const distractors = SHAPES.filter((s) => s !== picked);
            const orderedDistractors = [
              ...optShapes.filter((s) => s !== picked),
              ...distractors,
            ];
            const color = pickDifferentColor(v.color, seed);
            return qShapeName(id, picked, color, orderedDistractors.slice(0, 2));
          }
          case 'clock': {
            const hour = shiftNumber(v.hour, 1, 12, seed);
            const minute = v.minute === 30 ? (seed % 2 === 0 ? 30 : 0) : 0;
            return qClock(id, hour, minute);
          }
          case 'coins': {
            return qCoins(id, buildCoinCombo(v.values, seed));
          }
          case 'base10': {
            const minT = v.tens <= 2 ? 1 : Math.max(1, v.tens - 2);
            const maxT = v.tens <= 2 ? 3 : Math.min(9, v.tens + 2);
            const tens = shiftNumber(v.tens, minT, maxT, seed);
            const ones = shiftNumber(v.ones, 0, 9, seed + 3);
            return qBase10(id, tens, ones);
          }
          case 'ruler': {
            const topLen = shiftNumber(v.topLen, 2, 10, seed);
            const bottomLen = shiftNumber(v.bottomLen, 2, 10, seed + 3);
            const safeBottom = topLen === bottomLen ? (topLen < 10 ? topLen + 1 : topLen - 1) : bottomLen;
            const topLabel = RULER_LABELS[seed % RULER_LABELS.length];
            const bottomLabel = RULER_LABELS[(seed + 3) % RULER_LABELS.length];
            const ask: 'longer' | 'shorter' | 'diff' =
              template.prompt.includes('selisih')
                ? 'diff'
                : template.prompt.includes('pendek')
                ? 'shorter'
                : 'longer';
            return qRulerCompare(id, topLen, ask === 'diff' ? safeBottom : bottomLen, topLabel, bottomLabel, ask);
          }
          case 'equation':
            return varyEquation(id, v.text, trackId, seed);
        }
      }

      // Options with countVisual (qPickGroup)
      if (template.options.some((o) => Boolean(o.countVisual))) {
        const sampleItem = template.options.find((o) => o.countVisual)?.countVisual?.item ?? 'apple';
        const cap = trackId === 'tka' ? 8 : 10;
        const origTarget = Number(template.answer);
        const target = Number.isNaN(origTarget)
          ? 2 + (seed % 5)
          : shiftNumber(origTarget, origTarget === 0 ? 0 : 1, Math.min(cap, Math.max(5, origTarget + 2)), seed);
        return qPickGroup(id, pickDifferentItem(sampleItem, seed), target);
      }

      // Options with shape (qPickShape)
      if (template.options.some((o) => Boolean(o.shape))) {
        const optShapes = template.options.map((o) => o.value as ShapeKind);
        const sampleColor = template.options.find((o) => o.shape)?.shape?.color ?? 'blue';
        const picked = optShapes[seed % optShapes.length];
        const distractors = [
          ...optShapes.filter((s) => s !== picked),
          ...SHAPES.filter((s) => !optShapes.includes(s)),
        ];
        return qPickShape(id, picked, pickDifferentColor(sampleColor, seed), distractors.slice(0, 2));
      }
      return null;
    }
  }
}

function buildFallbackQuestion(id: string, trackId: TrackId, seed: number): MathQuestion {
  const item = ITEMS[seed % ITEMS.length];
  if (trackId === 'tka') {
    const mode = seed % 3;
    if (mode === 0) return qCount(id, item, 3 + (seed % 6));
    if (mode === 1) return qAddVisual(id, item, 1 + (seed % 4), 1 + ((seed + 1) % 3));
    return qCompare(id, 'objects', 2 + (seed % 5), 2 + ((seed + 2) % 5), item);
  }
  if (trackId === 'tkb') {
    const mode = seed % 3;
    if (mode === 0) return qNumberLine(id, 2 + (seed % 6), 1 + (seed % 4), 0, 14);
    if (mode === 1) return qSubVisual(id, item, 6 + (seed % 5), 1 + (seed % 4));
    return qEquation(id, `${3 + (seed % 5)} + ${2 + (seed % 4)} = ?`, 5 + (seed % 5) + (seed % 4));
  }
  const mode = seed % 3;
  if (mode === 0) {
    const a = 6 + (seed % 7);
    const b = 3 + ((seed + 2) % 6);
    return qEquation(id, `${a} + ${b} = ?`, a + b);
  }
  if (mode === 1) {
    const a = 11 + (seed % 8);
    const b = 3 + (seed % 6);
    return qEquation(id, `${a} - ${b} = ?`, a - b);
  }
  return qWord(id, makeWordStory(KID_NAMES[seed % KID_NAMES.length], FRIEND_NAMES[seed % FRIEND_NAMES.length], item, 8 + (seed % 6), 2 + (seed % 5), '+', seed), item, 8 + (seed % 6), 2 + (seed % 5), '+');
}

function expandMathLesson(lesson: LessonNode, trackId: TrackId): LessonNode {
  const target = TARGET_MATH_QUESTIONS[trackId];
  if (lesson.questions.length >= target) return lesson;

  const baseQuestions = lesson.questions;
  const result: MathQuestion[] = [...baseQuestions];
  const seen = new Set<string>(baseQuestions.map(questionSignature));
  const baseSeed = hashStr(lesson.id);

  let attempt = 0;
  let added = 0;
  while (result.length < target && attempt < 48) {
    const template = baseQuestions[attempt % baseQuestions.length];
    const qId = `${lesson.id}-x${added + 1}`;
    const candidate = generateVariantFromTemplate(qId, template, trackId, baseSeed + attempt * 7 + added * 3);
    if (candidate) {
      const sig = questionSignature(candidate);
      if (!seen.has(sig)) {
        seen.add(sig);
        result.push(candidate);
        added += 1;
      }
    }
    attempt += 1;
  }

  // Final safety fallback if a narrow template couldn't generate enough unique variants
  let fb = 0;
  while (result.length < target) {
    const qId = `${lesson.id}-x${added + 1}`;
    const candidate = buildFallbackQuestion(qId, trackId, baseSeed + fb * 11 + 5);
    const sig = questionSignature(candidate);
    if (!seen.has(sig) || fb > 20) {
      seen.add(sig);
      result.push(candidate);
      added += 1;
    }
    fb += 1;
  }

  return {
    ...lesson,
    questions: result,
  };
}

export function expandMathUnits(units: UnitDefinition[]): UnitDefinition[] {
  return units.map((unit) => ({
    ...unit,
    lessons: unit.lessons.map((lesson) => expandMathLesson(lesson, unit.trackId)),
  }));
}

export function estimateMathMinutes(questionCount: number, trackId: TrackId): number {
  const secPerQuestion = trackId === 'tka' ? 27 : trackId === 'tkb' ? 25 : 24;
  return Math.max(3, Math.round((questionCount * secPerQuestion) / 60));
}
