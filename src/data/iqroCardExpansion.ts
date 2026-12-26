import {
  HIJAIYAH_LETTERS,
  iArabic,
  iForm,
  iLatin,
  IqroLessonNode,
  IqroQuestion,
  IqroUnitDefinition,
  IqroVolume,
} from './iqroTypes';

export const TARGET_IQRO_QUESTIONS: Record<IqroVolume, number> = {
  1: 7, // Iqro 1–2 (~3 menit)
  2: 7,
  3: 8, // Iqro 3–4 (~3–3,5 menit)
  4: 8,
  5: 9, // Iqro 5–6 (~3,5–4 menit)
  6: 9,
};

function questionKey(q: IqroQuestion): string {
  switch (q.type) {
    case 'pick_latin':
      return `pl:${q.arabic}:${q.answer}`;
    case 'pick_arabic':
      return `pa:${q.answer}:${q.latinClue}`;
    case 'identify_rule':
      return `ir:${q.arabic}:${q.answer}`;
    case 'match_form':
      return `mf:${q.isolatedLetter}:${q.positionLabel}:${q.answer}`;
  }
}

function ensureTwoDistinct(
  target: string,
  candidates: string[],
  fallback: string[]
): [string, string] {
  const out: string[] = [];
  for (const c of [...candidates, ...fallback]) {
    if (c && c !== target && !out.includes(c)) {
      out.push(c);
      if (out.length === 2) return [out[0], out[1]];
    }
  }
  return [out[0] ?? 'ـ', out[1] ?? 'ـا'];
}

function expandIqroLesson(lesson: IqroLessonNode, volume: IqroVolume): IqroLessonNode {
  const target = TARGET_IQRO_QUESTIONS[volume];
  if (lesson.questions.length >= target) return lesson;

  const base = lesson.questions;
  const result: IqroQuestion[] = [...base];
  const seen = new Set<string>(base.map(questionKey));

  const arabicPool = Array.from(
    new Set(
      base.flatMap((q) => {
        if (q.type === 'pick_latin' || q.type === 'identify_rule') return [q.arabic];
        if (q.type === 'pick_arabic') return q.options.map((o) => o.value);
        return [];
      })
    )
  );
  const latinPool = Array.from(
    new Set(
      base.flatMap((q) => {
        if (q.type === 'pick_latin') return q.options.map((o) => o.value);
        if (q.type === 'pick_arabic') return [q.latinClue];
        if (q.type === 'identify_rule') return [q.transliteration];
        return [];
      })
    )
  );

  let extraIdx = 1;
  const nextId = () => `${lesson.id}-x${extraIdx++}`;
  const tryAdd = (q: IqroQuestion | null) => {
    if (!q || result.length >= target) return false;
    const k = questionKey(q);
    if (seen.has(k)) return false;
    seen.add(k);
    result.push(q);
    return true;
  };

  // Pass 1: Cross-modal flip (pick_latin <-> pick_arabic) for deep Arabic recognition
  for (const q of base) {
    if (result.length >= target) break;
    if (q.type === 'pick_latin') {
      const dist = ensureTwoDistinct(
        q.arabic,
        arabicPool,
        HIJAIYAH_LETTERS.map((h) => h.fathah)
      );
      tryAdd(iArabic(nextId(), q.answer, q.arabic, dist, `Pilih tulisan Arab yang dibaca "${q.answer}"!`));
    } else if (q.type === 'pick_arabic') {
      const dist = ensureTwoDistinct(
        q.latinClue,
        latinPool,
        HIJAIYAH_LETTERS.map((h) => h.fathahLatin)
      );
      tryAdd(iLatin(nextId(), q.answer, q.latinClue, dist));
    } else if (q.type === 'identify_rule') {
      const dist = ensureTwoDistinct(
        q.transliteration,
        latinPool,
        ['ba', 'ta', 'ma', 'la']
      );
      tryAdd(iLatin(nextId(), q.arabic, q.transliteration, dist, 'Bagaimana cara membaca kata ini?'));
    } else if (q.type === 'match_form') {
      const entry = HIJAIYAH_LETTERS.find((h) => h.isolated === q.isolatedLetter);
      if (entry) {
        const nextPos: 'awal' | 'tengah' | 'akhir' =
          q.positionLabel === 'awal' ? 'tengah' : q.positionLabel === 'tengah' ? 'akhir' : 'awal';
        const ans = nextPos === 'awal' ? entry.initial : nextPos === 'tengah' ? entry.medial : entry.final;
        const altForms = HIJAIYAH_LETTERS.filter((h) => h.id !== entry.id).map((h) =>
          nextPos === 'awal' ? h.initial : nextPos === 'tengah' ? h.medial : h.final
        );
        const dist = ensureTwoDistinct(ans, q.options.map((o) => o.value), altForms);
        tryAdd(iForm(nextId(), entry.isolated, entry.name, nextPos, ans, dist));
      }
    }
  }

  // Pass 2: Flip distractors of existing pick_latin / pick_arabic questions from the same card
  for (const q of base) {
    if (result.length >= target) break;
    if (q.type === 'pick_latin') {
      for (const opt of q.options) {
        if (result.length >= target) break;
        if (opt.value === q.answer) continue;
        // Find matching entry if single hijaiyah letter
        const h = HIJAIYAH_LETTERS.find((l) => l.fathah === opt.value || l.fathahLatin === opt.value || l.kasrahLatin === opt.value || l.dhammahLatin === opt.value);
        if (h) {
          const ar =
            h.kasrahLatin === opt.value ? h.kasrah : h.dhammahLatin === opt.value ? h.dhammah : h.fathah;
          const dist = ensureTwoDistinct(opt.value, latinPool, ['ba', 'ta', 'da', 'ro']);
          tryAdd(iLatin(nextId(), ar, opt.value, dist));
        }
      }
    } else if (q.type === 'pick_arabic') {
      for (const opt of q.options) {
        if (result.length >= target) break;
        if (opt.value === q.answer) continue;
        const h = HIJAIYAH_LETTERS.find((l) => l.fathah === opt.value || l.kasrah === opt.value || l.dhammah === opt.value);
        if (h) {
          const lat =
            h.kasrah === opt.value ? h.kasrahLatin : h.dhammah === opt.value ? h.dhammahLatin : h.fathahLatin;
          const dist = ensureTwoDistinct(opt.value, arabicPool, ['بَ', 'تَ', 'مَ', 'لَ']);
          tryAdd(iArabic(nextId(), lat, opt.value, dist));
        }
      }
    }
  }

  // Pass 3: Safe volume-appropriate reinforcement from Hijaiyah table
  let idx = 0;
  while (result.length < target && idx < HIJAIYAH_LETTERS.length) {
    const h = HIJAIYAH_LETTERS[(lesson.id.charCodeAt(lesson.id.length - 1) * 3 + idx * 5) % HIJAIYAH_LETTERS.length];
    const alt1 = HIJAIYAH_LETTERS[(idx + 3) % HIJAIYAH_LETTERS.length];
    const alt2 = HIJAIYAH_LETTERS[(idx + 7) % HIJAIYAH_LETTERS.length];
    if (volume <= 2) {
      tryAdd(iLatin(nextId(), h.fathah, h.fathahLatin, ensureTwoDistinct(h.fathahLatin, [alt1.fathahLatin, alt2.fathahLatin], ['ba', 'da'])));
    } else if (volume === 3) {
      const useKasrah = idx % 2 === 0;
      const ar = useKasrah ? h.kasrah : h.dhammah;
      const lat = useKasrah ? h.kasrahLatin : h.dhammahLatin;
      const a1 = useKasrah ? alt1.kasrahLatin : alt1.dhammahLatin;
      const a2 = useKasrah ? alt2.kasrahLatin : alt2.dhammahLatin;
      tryAdd(iLatin(nextId(), ar, lat, ensureTwoDistinct(lat, [a1, a2], ['bi', 'bu'])));
    } else {
      const ar = idx % 3 === 0 ? h.kasrah : idx % 3 === 1 ? h.dhammah : h.fathah;
      const lat = idx % 3 === 0 ? h.kasrahLatin : idx % 3 === 1 ? h.dhammahLatin : h.fathahLatin;
      tryAdd(iArabic(nextId(), lat, ar, ensureTwoDistinct(ar, [alt1.fathah, alt2.kasrah], ['بِ', 'تُ'])));
    }
    idx += 1;
  }

  return {
    ...lesson,
    questions: result,
  };
}

export function expandIqroUnits(units: IqroUnitDefinition[]): IqroUnitDefinition[] {
  return units.map((unit) => ({
    ...unit,
    lessons: unit.lessons.map((lesson) => expandIqroLesson(lesson, unit.volume)),
  }));
}

export function estimateIqroMinutes(questionCount: number, volume: IqroVolume): number {
  const secPerQuestion = volume <= 2 ? 27 : volume <= 4 ? 25 : 24;
  return Math.max(3, Math.round((questionCount * secPerQuestion) / 60));
}
