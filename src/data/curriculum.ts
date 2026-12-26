import { APP_IMAGES } from './assets';
import { estimateMathMinutes, expandMathUnits, TARGET_MATH_QUESTIONS } from './mathCardExpansion';
import { UNITS_SD1 } from './unitsSd1';
import { UNITS_TKA } from './unitsTka';
import { UNITS_TKB } from './unitsTkb';
import {
  ItemKind,
  MathQuestion,
  TrackId,
  TrackTheme,
  UnitDefinition,
} from '../types/math';

export { estimateMathMinutes, TARGET_MATH_QUESTIONS };

export const TRACK_THEMES: Record<TrackId, TrackTheme> = {
  tka: {
    id: 'tka',
    label: 'TK A',
    shortLabel: 'TK A',
    ageRange: 'Usia 4–5 tahun',
    faseLabel: 'PAUD · Fase Fondasi Awal',
    description: 'Semester 1 (angka 1–5, bentuk dasar) & Semester 2 (angka 6–10, pola AB, bandingkan).',
    parentTip: 'Ajak anak menunjuk benda satu per satu sambil bersuara keras saat menghitung agar konsep jumlah cepat melekat.',
    image: APP_IMAGES.trackTka,
    bgSoft: 'bg-emerald-50',
    borderSoft: 'border-emerald-200',
    accentHex: '#16A34A',
    accentDarkHex: '#15803D',
    buttonClass: 'bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-800 text-white',
    textClass: 'text-emerald-700',
    ringClass: 'ring-emerald-200',
    badgeBgClass: 'bg-emerald-100 text-emerald-800',
  },
  tkb: {
    id: 'tkb',
    label: 'TK B',
    shortLabel: 'TK B',
    ageRange: 'Usia 5–6 tahun',
    faseLabel: 'PAUD · Fase Fondasi Lanjut',
    description: 'Semester 1 (angka 1–20, pola ABC) & Semester 2 (loncat 2/5, tambah-kurang 1–10, cerita).',
    parentTip: 'Gunakan jari tangan atau balok di rumah untuk membantu anak membayangkan cerita tambah dan kurang.',
    image: APP_IMAGES.trackTkb,
    bgSoft: 'bg-sky-50',
    borderSoft: 'border-sky-200',
    accentHex: '#0284C7',
    accentDarkHex: '#0369A1',
    buttonClass: 'bg-sky-600 hover:bg-sky-500 border-b-4 border-sky-800 text-white',
    textClass: 'text-sky-700',
    ringClass: 'ring-sky-200',
    badgeBgClass: 'bg-sky-100 text-sky-800',
  },
  sd1: {
    id: 'sd1',
    label: 'SD Kelas 1',
    shortLabel: 'SD 1',
    ageRange: 'Usia 6–7 tahun',
    faseLabel: 'Kurikulum Merdeka · Fase A',
    description: 'Semester 1 (bilangan 20, tambah-kurang, bangun datar) & Semester 2 (nilai tempat 100, jam, uang, penggaris).',
    parentTip: 'Hubungkan soal uang dan jam dengan aktivitas sehari-hari seperti jadwal bangun pagi dan berbelanja ringan.',
    image: APP_IMAGES.trackSd1,
    bgSoft: 'bg-orange-50',
    borderSoft: 'border-orange-200',
    accentHex: '#EA580C',
    accentDarkHex: '#C2410C',
    buttonClass: 'bg-orange-500 hover:bg-orange-400 border-b-4 border-orange-700 text-white',
    textClass: 'text-orange-700',
    ringClass: 'ring-orange-200',
    badgeBgClass: 'bg-orange-100 text-orange-800',
  },
};

export const TRACK_LIST: TrackTheme[] = [
  TRACK_THEMES.tka,
  TRACK_THEMES.tkb,
  TRACK_THEMES.sd1,
];

export const CURRICULUM_UNITS: UnitDefinition[] = expandMathUnits([
  ...UNITS_TKA,
  ...UNITS_TKB,
  ...UNITS_SD1,
]);

export function getUnitsByTrack(trackId: TrackId): UnitDefinition[] {
  return CURRICULUM_UNITS.filter((u) => u.trackId === trackId);
}

export function getUnitsByTrackAndSemester(trackId: TrackId, semester: 1 | 2): UnitDefinition[] {
  return CURRICULUM_UNITS.filter((u) => u.trackId === trackId && u.semester === semester);
}

export function getAllLessonsByTrack(trackId: TrackId) {
  return getUnitsByTrack(trackId).flatMap((u) => u.lessons);
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function uniqueOptions(answer: number, min: number, max: number, count = 3): number[] {
  const set = new Set<number>([answer]);
  while (set.size < count) {
    const delta = pick([-3, -2, -1, 1, 2, 3]);
    const candidate = Math.max(min, Math.min(max, answer + delta));
    set.add(candidate);
  }
  return Array.from(set).sort((a, b) => a - b);
}

export type QuickPracticeMode = 'mixed' | 'counting' | 'arithmetic' | 'compare' | 'clock_money';

export function generateQuickPractice(trackId: TrackId, mode: QuickPracticeMode): MathQuestion[] {
  const items: ItemKind[] = ['apple', 'orange', 'star', 'fish', 'carrot', 'butterfly', 'balloon', 'candy', 'cookie'];
  const questions: MathQuestion[] = [];
  const total = TARGET_MATH_QUESTIONS[trackId];

  for (let i = 0; i < total; i++) {
    const qId = `quick-${Date.now()}-${i}`;
    let kind: 'count' | 'add' | 'sub' | 'compare' | 'clock' | 'coins';

    if (mode === 'counting') {
      kind = 'count';
    } else if (mode === 'arithmetic') {
      kind = i % 2 === 0 ? 'add' : 'sub';
    } else if (mode === 'compare') {
      kind = 'compare';
    } else if (mode === 'clock_money') {
      kind = i % 2 === 0 ? 'clock' : 'coins';
    } else {
      if (trackId === 'tka') {
        kind = pick(['count', 'count', 'compare', 'add']);
      } else if (trackId === 'tkb') {
        kind = pick(['add', 'sub', 'compare', 'count']);
      } else {
        kind = pick(['add', 'sub', 'compare', 'clock', 'coins']);
      }
    }

    if (kind === 'count') {
      const maxCount = trackId === 'tka' ? 8 : 10;
      const count = randInt(2, maxCount);
      const item = pick(items);
      questions.push({
        id: qId,
        type: 'count_tap',
        item,
        count,
        options: uniqueOptions(count, 1, 12, 3),
        answer: count,
        prompt: 'Ketuk dan hitung semua benda ini!',
        hint: 'Ketuk satu per satu agar tidak ada yang terlewat.',
        explanation: `Semuanya berjumlah ${count}!`,
      });
    } else if (kind === 'add') {
      const maxA = trackId === 'tka' ? 4 : trackId === 'tkb' ? 6 : 10;
      const a = randInt(1, maxA);
      const b = randInt(1, trackId === 'tka' ? 3 : maxA);
      const sum = a + b;
      questions.push({
        id: qId,
        type: 'number_line',
        min: 0,
        max: Math.max(10, sum + 2),
        start: a,
        delta: b,
        options: uniqueOptions(sum, 1, 22, 3),
        answer: sum,
        prompt: `Hitung ${a} + ${b} dengan bantuan lompatan!`,
        hint: `Mulai dari angka ${a}, lalu maju ${b} langkah.`,
        explanation: `${a} + ${b} = ${sum}!`,
      });
    } else if (kind === 'sub') {
      const maxStart = trackId === 'tka' ? 6 : trackId === 'tkb' ? 10 : 18;
      const start = randInt(4, maxStart);
      const take = randInt(1, Math.min(start - 1, trackId === 'sd1' ? 8 : 5));
      const diff = start - take;
      questions.push({
        id: qId,
        type: 'number_line',
        min: 0,
        max: Math.max(10, start + 1),
        start,
        delta: -take,
        options: uniqueOptions(diff, 0, maxStart, 3),
        answer: diff,
        prompt: `Hitung ${start} - ${take} di garis bilangan!`,
        hint: `Mulai dari ${start}, lalu mundur ${take} langkah.`,
        explanation: `${start} - ${take} = ${diff}!`,
      });
    } else if (kind === 'compare') {
      const isObjects = trackId === 'tka';
      const maxVal = isObjects ? 6 : trackId === 'tkb' ? 20 : 50;
      const left = randInt(1, maxVal);
      const right = randInt(1, maxVal);
      const ans = left < right ? '<' : left > right ? '>' : '=';
      questions.push({
        id: qId,
        type: 'compare',
        mode: isObjects ? 'objects' : 'numbers',
        item: pick(items),
        leftValue: left,
        rightValue: right,
        answer: ans,
        prompt: 'Bandingkan kedua sisi berikut!',
        hint: left === right ? 'Jumlahnya sama persis!' : `${Math.max(left, right)} lebih besar dari ${Math.min(left, right)}.`,
        explanation: `${left} ${ans} ${right}!`,
      });
    } else if (kind === 'clock') {
      const hour = randInt(1, 11);
      const minute = pick([0, 0, 30]);
      const fmt = (h: number, m: number) => `${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}`;
      const ans = fmt(hour, minute);
      const alt1 = fmt(hour === 12 ? 1 : hour + 1, minute);
      const alt2 = fmt(hour, minute === 0 ? 30 : 0);
      const opts = [ans, alt1, alt2].sort();
      questions.push({
        id: qId,
        type: 'multiple_choice',
        prompt: 'Pukul berapa yang ditunjukkan jam dinding ini?',
        hint: minute === 0 ? 'Jarum panjang di angka 12.' : 'Jarum panjang di angka 6 (setengah jam).',
        explanation: `Jam menunjukkan pukul ${ans}.`,
        visual: { kind: 'clock', hour, minute },
        options: opts.map((o) => ({ value: o, label: o })),
        answer: ans,
      });
    } else {
      const combos = [
        [500, 200],
        [500, 500],
        [1000, 200],
        [1000, 500],
        [200, 200, 100],
        [500, 200, 100],
      ];
      const chosen = pick(combos);
      const totalVal = chosen.reduce((acc, v) => acc + v, 0);
      const optSet = new Set<number>([totalVal, totalVal + 200, Math.max(200, totalVal - 200)]);
      const opts = Array.from(optSet).sort((a, b) => a - b);
      questions.push({
        id: qId,
        type: 'multiple_choice',
        prompt: 'Berapa jumlah seluruh uang koin ini?',
        hint: 'Jumlahkan nilai setiap koin dari kiri ke kanan.',
        explanation: `Total uang koinnya adalah Rp${totalVal.toLocaleString('id-ID')}.`,
        visual: { kind: 'coins', values: chosen },
        options: opts.map((v) => ({ value: String(v), label: `Rp${v.toLocaleString('id-ID')}` })),
        answer: String(totalVal),
      });
    }
  }

  return questions;
}
