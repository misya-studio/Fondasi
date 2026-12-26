import { ITEM_LABELS_ID, SHAPE_LABELS_ID } from './assets';
import {
  CompareQuestion,
  CountTapQuestion,
  FillSequenceQuestion,
  ItemKind,
  MathQuestion,
  MultipleChoiceQuestion,
  NumberLineQuestion,
  SequenceToken,
  ShapeColor,
  ShapeKind,
  TenFrameQuestion,
  WordProblemQuestion,
} from '../types/math';

export function uniqueNumOptions(answer: number, min: number, max: number, count = 3): number[] {
  const set = new Set<number>([answer]);
  const deltas = [1, -1, 2, -2, 3, -3, 4, -4, 5, 10];
  let idx = 0;
  while (set.size < count && idx < 40) {
    const d = deltas[(idx + answer) % deltas.length];
    const cand = answer + d;
    if (cand >= min && cand <= max) {
      set.add(cand);
    }
    idx += 1;
  }
  let fallback = min;
  while (set.size < count) {
    set.add(fallback);
    fallback += 1;
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function qCount(
  id: string,
  item: ItemKind,
  count: number,
  prompt?: string
): CountTapQuestion {
  const label = ITEM_LABELS_ID[item];
  return {
    id,
    type: 'count_tap',
    item,
    count,
    options: uniqueNumOptions(count, 1, Math.max(10, count + 2), 3),
    answer: count,
    prompt: prompt ?? `Ketuk setiap ${label} untuk menghitung. Ada berapa ${label}?`,
    hint: `Ketuk ${label} satu per satu dari awal sampai akhir ya.`,
    explanation: `Semuanya ada ${count} ${label}!`,
  };
}

export function qCountVisualChoice(
  id: string,
  item: ItemKind,
  count: number,
  optionCount = 3
): MultipleChoiceQuestion {
  const label = ITEM_LABELS_ID[item];
  const minOpt = count === 0 ? 0 : 1;
  const nums = uniqueNumOptions(count, minOpt, Math.max(10, count + 2), optionCount);
  return {
    id,
    type: 'multiple_choice',
    prompt: count === 0 ? `Kotaknya kosong! Ada berapa ${label}?` : `Ada berapa ${label} di dalam kotak?`,
    hint: `Hitung ${label} dari kiri ke kanan.`,
    explanation: `Jumlahnya ada ${count} ${label}.`,
    visual: { kind: 'objects', item, count },
    options: nums.map((n) => ({ value: String(n), label: String(n) })),
    answer: String(count),
  };
}

export function qPickGroup(
  id: string,
  item: ItemKind,
  target: number
): MultipleChoiceQuestion {
  const label = ITEM_LABELS_ID[item];
  const minOpt = target === 0 ? 0 : 1;
  const nums = uniqueNumOptions(target, minOpt, Math.max(6, target + 2), 3);
  return {
    id,
    type: 'multiple_choice',
    prompt: `Pilih kelompok yang berisi ${target} ${label}.`,
    hint: `Hitung ${label} di setiap kotak pilihan.`,
    explanation: `Kotak yang tepat berisi ${target} ${label}.`,
    options: nums.map((n) => ({
      value: String(n),
      label: String(n),
      countVisual: { item, count: n },
    })),
    answer: String(target),
  };
}

export function qTenFrame(
  id: string,
  item: ItemKind,
  preset: number,
  target: number,
  maxSlots: 10 | 20 = 10,
  prompt?: string,
  expression?: string
): TenFrameQuestion {
  const label = ITEM_LABELS_ID[item];
  const needed = target - preset;
  return {
    id,
    type: 'ten_frame',
    item,
    maxSlots,
    preset,
    target,
    expression,
    prompt:
      prompt ??
      (preset === 0
        ? `Masukkan ${target} ${label} ke dalam bingkai!`
        : `Sudah ada ${preset} ${label}. Tambahkan ${needed} lagi supaya jadi ${target}!`),
    hint:
      preset === 0
        ? `Ketuk kotak kosong atau tombol + sampai berjumlah ${target}.`
        : `Lengkapi terus sampai angka di bawah menunjukkan ${target}.`,
    explanation:
      preset === 0
        ? `Hebat! Ada ${target} ${label} di dalam bingkai.`
        : `${preset} ditambah ${needed} sama dengan ${target} ${label}!`,
  };
}

export function qAddVisual(
  id: string,
  item: ItemKind,
  left: number,
  right: number
): MultipleChoiceQuestion {
  const label = ITEM_LABELS_ID[item];
  const sum = left + right;
  const nums = uniqueNumOptions(sum, 1, Math.max(12, sum + 2), 3);
  return {
    id,
    type: 'multiple_choice',
    prompt: `Hitung semua ${label} jika digabung: ${left} + ${right} = ?`,
    hint: `Hitung ${label} di kiri dulu (${left}), lalu lanjutkan dengan yang di kanan (${right}).`,
    explanation: `${left} + ${right} = ${sum} ${label}!`,
    visual: { kind: 'groups_add', item, left, right },
    options: nums.map((n) => ({ value: String(n), label: String(n) })),
    answer: String(sum),
  };
}

export function qSubVisual(
  id: string,
  item: ItemKind,
  total: number,
  take: number
): MultipleChoiceQuestion {
  const label = ITEM_LABELS_ID[item];
  const diff = total - take;
  const nums = uniqueNumOptions(diff, 0, Math.max(10, total), 3);
  return {
    id,
    type: 'multiple_choice',
    prompt: `Ada ${total} ${label}, diambil ${take}. Sisa berapa?`,
    hint: `Hitung ${label} yang tidak dicoret silang merah.`,
    explanation: `${total} - ${take} = ${diff} ${label} tersisa!`,
    visual: { kind: 'groups_sub', item, total, take },
    options: nums.map((n) => ({ value: String(n), label: String(n) })),
    answer: String(diff),
  };
}

export function qCompare(
  id: string,
  mode: 'objects' | 'numbers',
  left: number,
  right: number,
  item?: ItemKind,
  prompt?: string
): CompareQuestion {
  const ans: '<' | '=' | '>' = left < right ? '<' : left > right ? '>' : '=';
  return {
    id,
    type: 'compare',
    mode,
    item: mode === 'objects' ? item ?? 'apple' : undefined,
    leftValue: left,
    rightValue: right,
    answer: ans,
    prompt:
      prompt ??
      (mode === 'objects'
        ? `Bandingkan jumlah ${ITEM_LABELS_ID[item ?? 'apple']} di kiri dan kanan!`
        : `Pilih tanda yang tepat antara ${left} dan ${right}!`),
    hint:
      left === right
        ? 'Jumlah kiri dan kanan sama persis.'
        : `${Math.max(left, right)} lebih besar daripada ${Math.min(left, right)}.`,
    explanation: `${left} ${ans} ${right}!`,
  };
}

export function qNumberLine(
  id: string,
  start: number,
  delta: number,
  min?: number,
  max?: number,
  prompt?: string
): NumberLineQuestion {
  const ans = start + delta;
  const lo = min ?? Math.max(0, Math.min(start, ans) - 2);
  const hi = max ?? Math.max(start, ans) + 2;
  const opStr = delta >= 0 ? `+ ${delta}` : `- ${Math.abs(delta)}`;
  return {
    id,
    type: 'number_line',
    min: lo,
    max: hi,
    start,
    delta,
    options: uniqueNumOptions(ans, lo, hi, 3),
    answer: ans,
    prompt:
      prompt ??
      (delta >= 0
        ? `Hitung ${start} ${opStr} dengan melompat maju!`
        : `Hitung ${start} ${opStr} dengan melompat mundur!`),
    hint: `Tekan tombol Lihat Lompatan untuk melihat dari angka ${start}.`,
    explanation: `${start} ${opStr} = ${ans}!`,
  };
}

export function qNumSequence(
  id: string,
  values: number[],
  missingIndex: number,
  prompt = 'Angka berapa yang melengkapi urutan ini?'
): FillSequenceQuestion {
  const answer = values[missingIndex];
  const minVal = Math.max(0, Math.min(...values) - 2);
  const maxVal = Math.max(...values) + 4;
  const opts = uniqueNumOptions(answer, minVal, maxVal, 3);
  return {
    id,
    type: 'fill_sequence',
    prompt,
    hint: `Perhatikan pola dari angka ${values.filter((_, i) => i !== missingIndex).slice(0, 3).join(', ')}.`,
    explanation: `Urutan lengkapnya adalah ${values.join(', ')}.`,
    tokens: values.map((v, i) => (i === missingIndex ? null : { label: String(v) })),
    missingIndex,
    options: opts.map((n) => ({ label: String(n) })),
    answerLabel: String(answer),
  };
}

export function qShapePattern(
  id: string,
  pattern: { kind: ShapeKind; color: ShapeColor }[],
  missingIndex: number,
  distractor: { kind: ShapeKind; color: ShapeColor },
  prompt = 'Bentuk apa yang melanjutkan pola ini?'
): FillSequenceQuestion {
  const correct = pattern[missingIndex];
  const uniqueMap = new Map<string, SequenceToken>();
  const addOpt = (s: { kind: ShapeKind; color: ShapeColor }) => {
    const label = SHAPE_LABELS_ID[s.kind];
    if (!uniqueMap.has(label)) {
      uniqueMap.set(label, { label, shape: s });
    }
  };
  addOpt(correct);
  for (const p of pattern) {
    if (uniqueMap.size < 3) addOpt(p);
  }
  if (uniqueMap.size < 3) addOpt(distractor);
  const options = Array.from(uniqueMap.values());
  // Simple deterministic shuffle by id length
  if (id.charCodeAt(id.length - 1) % 2 === 0 && options.length === 3) {
    [options[0], options[1]] = [options[1], options[0]];
  }
  return {
    id,
    type: 'fill_sequence',
    prompt,
    hint: 'Lihat urutan bentuk yang berulang dari kiri ke kanan.',
    explanation: `Bagian yang hilang adalah ${SHAPE_LABELS_ID[correct.kind]}.`,
    tokens: pattern.map((p, i) =>
      i === missingIndex ? null : { label: SHAPE_LABELS_ID[p.kind], shape: p }
    ),
    missingIndex,
    options,
    answerLabel: SHAPE_LABELS_ID[correct.kind],
  };
}

export function qShapeName(
  id: string,
  shape: ShapeKind,
  color: ShapeColor,
  distractors: ShapeKind[],
  prompt = 'Apa nama bentuk bangun datar ini?'
): MultipleChoiceQuestion {
  const all = [shape, ...distractors.slice(0, 2)];
  return {
    id,
    type: 'multiple_choice',
    prompt,
    hint: 'Amati jumlah sisi dan sudut bentuk tersebut.',
    explanation: `Itu adalah bentuk ${SHAPE_LABELS_ID[shape]}!`,
    visual: { kind: 'shape', shape, color },
    options: all.map((s) => ({ value: s, label: SHAPE_LABELS_ID[s] })),
    answer: shape,
  };
}

export function qPickShape(
  id: string,
  target: ShapeKind,
  color: ShapeColor,
  distractors: ShapeKind[],
  prompt?: string
): MultipleChoiceQuestion {
  const all = [target, ...distractors.slice(0, 2)];
  // rotate order deterministically
  const shift = id.charCodeAt(id.length - 1) % all.length;
  const rotated = [...all.slice(shift), ...all.slice(0, shift)];
  return {
    id,
    type: 'multiple_choice',
    prompt: prompt ?? `Pilih bentuk ${SHAPE_LABELS_ID[target]}!`,
    hint: `Cari bentuk ${SHAPE_LABELS_ID[target].toLowerCase()}.`,
    explanation: `Benar! Itu adalah ${SHAPE_LABELS_ID[target]}.`,
    options: rotated.map((s, i) => ({
      value: s,
      label: `Pilihan ${i + 1}`,
      shape: { kind: s, color },
    })),
    answer: target,
  };
}

export function qWord(
  id: string,
  story: string,
  item: ItemKind,
  startCount: number,
  changeCount: number,
  operator: '+' | '-',
  prompt = 'Ayo pecahkan soal cerita ini!'
): WordProblemQuestion {
  const answer = operator === '+' ? startCount + changeCount : startCount - changeCount;
  return {
    id,
    type: 'word_problem',
    story,
    item,
    startCount,
    changeCount,
    operator,
    options: uniqueNumOptions(answer, 0, Math.max(20, answer + 3), 3),
    answer,
    prompt,
    hint:
      operator === '+'
        ? `Karena bertambah, hitung ${startCount} + ${changeCount}.`
        : `Karena berkurang, hitung ${startCount} - ${changeCount}.`,
    explanation: `${startCount} ${operator} ${changeCount} = ${answer} ${ITEM_LABELS_ID[item]}!`,
  };
}

export function qEquation(
  id: string,
  text: string,
  answer: number,
  prompt = 'Berapa hasil hitung berikut?',
  hint = 'Hitung perlahan atau gunakan jari tangan.',
  explanation?: string
): MultipleChoiceQuestion {
  const nums = uniqueNumOptions(answer, 0, Math.max(20, answer + 5), 3);
  return {
    id,
    type: 'multiple_choice',
    prompt,
    hint,
    explanation: explanation ?? `Jawabannya adalah ${answer}!`,
    visual: { kind: 'equation', text },
    options: nums.map((n) => ({ value: String(n), label: String(n) })),
    answer: String(answer),
  };
}

export function qBase10(
  id: string,
  tens: number,
  ones: number
): MultipleChoiceQuestion {
  const val = tens * 10 + ones;
  const swapped = ones * 10 + tens;
  const set = new Set<number>([val, val + 10 <= 99 ? val + 10 : val - 10]);
  if (swapped !== val && swapped <= 99) set.add(swapped);
  while (set.size < 3) set.add(val + set.size);
  const opts = Array.from(set).sort((a, b) => a - b);
  return {
    id,
    type: 'multiple_choice',
    prompt: 'Berapa nilai seluruh balok puluhan dan satuan ini?',
    hint: `1 batang panjang = 10. Jadi ${tens} batang = ${tens * 10}, ditambah ${ones} satuan.`,
    explanation: `${tens} puluhan + ${ones} satuan = ${val}!`,
    visual: { kind: 'base10', tens, ones },
    options: opts.map((n) => ({ value: String(n), label: String(n) })),
    answer: String(val),
  };
}

export function qClock(
  id: string,
  hour: number,
  minute: number,
  prompt = 'Pukul berapa yang ditunjukkan jam dinding ini?'
): MultipleChoiceQuestion {
  const fmt = (h: number, m: number) => `${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}`;
  const ans = fmt(hour, minute);
  const nextHour = hour === 12 ? 1 : hour + 1;
  const alt1 = fmt(nextHour, minute);
  const alt2 = fmt(hour, minute === 0 ? 30 : 0);
  const opts = [ans, alt1, alt2].sort();
  return {
    id,
    type: 'multiple_choice',
    prompt,
    hint:
      minute === 0
        ? `Jarum panjang di angka 12 dan jarum pendek di angka ${hour}.`
        : `Jarum panjang di angka 6 (setengah jam) setelah angka ${hour}.`,
    explanation: `Jam menunjukkan pukul ${ans}.`,
    visual: { kind: 'clock', hour, minute },
    options: opts.map((o) => ({ value: o, label: o })),
    answer: ans,
  };
}

export function qCoins(
  id: string,
  values: number[],
  prompt = 'Berapa jumlah seluruh uang koin ini?'
): MultipleChoiceQuestion {
  const total = values.reduce((a, b) => a + b, 0);
  const set = new Set<number>([total, total + 200, Math.max(100, total - 200)]);
  const opts = Array.from(set).sort((a, b) => a - b);
  return {
    id,
    type: 'multiple_choice',
    prompt,
    hint: `Jumlahkan satu per satu: ${values.join(' + ')}.`,
    explanation: `Total uang koinnya adalah Rp${total.toLocaleString('id-ID')}.`,
    visual: { kind: 'coins', values },
    options: opts.map((v) => ({ value: String(v), label: `Rp${v.toLocaleString('id-ID')}` })),
    answer: String(total),
  };
}

export function qRulerCompare(
  id: string,
  topLen: number,
  bottomLen: number,
  topLabel: string,
  bottomLabel: string,
  ask: 'longer' | 'shorter' | 'diff'
): MultipleChoiceQuestion {
  if (ask === 'diff') {
    const diff = Math.abs(topLen - bottomLen);
    const nums = uniqueNumOptions(diff, 1, 9, 3);
    return {
      id,
      type: 'multiple_choice',
      prompt: `Berapa selisih panjang ${topLabel} dan ${bottomLabel}?`,
      hint: `Kurangi ukuran yang lebih panjang dengan yang pendek: ${Math.max(topLen, bottomLen)} - ${Math.min(topLen, bottomLen)}.`,
      explanation: `${Math.max(topLen, bottomLen)} cm - ${Math.min(topLen, bottomLen)} cm = ${diff} cm!`,
      visual: { kind: 'ruler', topLen, bottomLen, topLabel, bottomLabel },
      options: nums.map((n) => ({ value: String(n), label: `${n} cm` })),
      answer: String(diff),
    };
  }
  const ans =
    topLen === bottomLen
      ? 'sama'
      : ask === 'longer'
      ? topLen > bottomLen
        ? 'top'
        : 'bottom'
      : topLen < bottomLen
      ? 'top'
      : 'bottom';
  return {
    id,
    type: 'multiple_choice',
    prompt:
      ask === 'longer'
        ? 'Benda mana yang lebih panjang?'
        : 'Benda mana yang lebih pendek?',
    hint: 'Bandingkan ujung kanan kedua benda di atas penggaris.',
    explanation: `${topLabel} (${topLen} cm) dan ${bottomLabel} (${bottomLen} cm).`,
    visual: { kind: 'ruler', topLen, bottomLen, topLabel, bottomLabel },
    options: [
      { value: 'top', label: topLabel },
      { value: 'bottom', label: bottomLabel },
      { value: 'sama', label: 'Sama Panjang' },
    ],
    answer: ans,
  };
}

export type QList = MathQuestion[];
