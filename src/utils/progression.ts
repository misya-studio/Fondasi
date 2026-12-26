import { getUnitsByTrack } from '../data/curriculum';
import { IQRO_UNITS, IqroLessonNode, IqroUnitDefinition } from '../data/iqroCurriculum';
import { PHONICS_UNITS, PhonicsLessonNode, PhonicsUnitDefinition } from '../data/phonicsCurriculum';
import { LessonCompletion, LessonNode, TrackId, UnitDefinition } from '../types/math';

export const REVIEW_PASS_ACCURACY = 70;

export function getUnitReviewId(unitId: string): string {
  return `${unitId}-review`;
}

export function isReviewLessonId(lessonId: string | null | undefined): boolean {
  return Boolean(lessonId && lessonId.endsWith('-review'));
}

export function isReviewPassed(
  completedMap: Record<string, LessonCompletion> | undefined,
  unitId: string
): boolean {
  const rec = completedMap?.[getUnitReviewId(unitId)];
  return Boolean(rec && rec.bestAccuracy >= REVIEW_PASS_ACCURACY);
}

export function isUnitLessonsComplete(
  unit: { lessons: { id: string }[] },
  completedMap: Record<string, LessonCompletion> | undefined
): boolean {
  if (unit.lessons.length === 0) return false;
  return unit.lessons.every((lesson) => Boolean(completedMap?.[lesson.id]));
}

export function isLastRegularLessonInUnit(
  unit: { lessons: { id: string }[] },
  lessonId: string | null | undefined
): boolean {
  if (!lessonId || unit.lessons.length === 0) return false;
  return unit.lessons[unit.lessons.length - 1]?.id === lessonId;
}

function sampleQuestionsRoundRobin<T>(lists: T[][], maxCount: number): T[] {
  const result: T[] = [];
  let round = 0;
  let progressed = true;
  while (result.length < maxCount && progressed) {
    progressed = false;
    for (const list of lists) {
      if (round < list.length && result.length < maxCount) {
        result.push(list[round]);
        progressed = true;
      }
    }
    round += 1;
  }
  return result;
}

export function buildMathUnitReviewLesson(unit: UnitDefinition): LessonNode {
  const shortTitle = unit.title.replace(/^Unit \d+\s*·\s*/, '');
  const sampled = sampleQuestionsRoundRobin(
    unit.lessons.map((l) => l.questions),
    Math.min(8, Math.max(6, unit.lessons.length * 2))
  ).map((q, idx) => ({
    ...q,
    id: `${unit.id}-rev-q-${idx}-${q.id}`,
  }));

  return {
    id: getUnitReviewId(unit.id),
    unitId: unit.id,
    title: `Ujian Penyegaran Unit ${unit.order}`,
    subtitle: `Review materi ${shortTitle} (lulus min. ${REVIEW_PASS_ACCURACY}%)`,
    xpReward: 30,
    icon: 'trophy',
    questions: sampled,
  };
}

export function buildPhonicsUnitReviewLesson(
  unit: PhonicsUnitDefinition,
  displayUnitNum?: number
): PhonicsLessonNode {
  const shortTitle = unit.title.replace(/^Unit \d+\s*·\s*/, '');
  const unitLabel = displayUnitNum ? `Unit ${displayUnitNum}` : shortTitle;
  const sampled = sampleQuestionsRoundRobin(
    unit.lessons.map((l) => l.questions),
    6
  ).map((q, idx) => ({
    ...q,
    id: `${unit.id}-rev-q-${idx}-${q.id}`,
  }));

  return {
    id: getUnitReviewId(unit.id),
    unitId: unit.id,
    title: `Ujian Penyegaran ${unitLabel}`,
    subtitle: `Review ${shortTitle} (lulus min. ${REVIEW_PASS_ACCURACY}%)`,
    xpReward: 30,
    icon: 'trophy',
    questions: sampled,
  };
}

export function buildIqroUnitReviewLesson(unit: IqroUnitDefinition): IqroLessonNode {
  const sampled = sampleQuestionsRoundRobin(
    unit.lessons.map((l) => l.questions),
    6
  ).map((q, idx) => ({
    ...q,
    id: `${unit.id}-rev-q-${idx}-${q.id}`,
  }));

  return {
    id: getUnitReviewId(unit.id),
    unitId: unit.id,
    title: `Ujian Penyegaran Unit ${unit.order}`,
    subtitle: `Review ${unit.title} (lulus min. ${REVIEW_PASS_ACCURACY}%)`,
    xpReward: 30,
    icon: 'trophy',
    questions: sampled,
  };
}

type OrderedUnitLike = {
  id: string;
  title: string;
  order?: number;
  lessons: { id: string; title: string }[];
};

export function isUnitSequentiallyUnlocked(
  orderedUnits: OrderedUnitLike[],
  unitId: string,
  completedMap: Record<string, LessonCompletion> | undefined
): boolean {
  const uIdx = orderedUnits.findIndex((u) => u.id === unitId);
  if (uIdx <= 0) return true;
  const prevUnit = orderedUnits[uIdx - 1];
  return isReviewPassed(completedMap, prevUnit.id);
}

export function getUnitSequentialLockReason(
  orderedUnits: OrderedUnitLike[],
  unitId: string,
  completedMap: Record<string, LessonCompletion> | undefined
): string | null {
  const uIdx = orderedUnits.findIndex((u) => u.id === unitId);
  if (uIdx <= 0) return null;
  const prevUnit = orderedUnits[uIdx - 1];
  if (isReviewPassed(completedMap, prevUnit.id)) return null;
  const label = prevUnit.order ? `Unit ${prevUnit.order}` : prevUnit.title;
  return `Lulus Ujian Penyegaran ${label} (min. ${REVIEW_PASS_ACCURACY}%) dulu untuk membuka unit ini.`;
}

export function getLessonSequentialLockReason(
  orderedUnits: OrderedUnitLike[],
  lessonId: string,
  completedMap: Record<string, LessonCompletion> | undefined
): string | null {
  const isReview = isReviewLessonId(lessonId);
  const unit = isReview
    ? orderedUnits.find((u) => getUnitReviewId(u.id) === lessonId)
    : orderedUnits.find((u) => u.lessons.some((l) => l.id === lessonId));

  if (!unit) return null;

  const unitReason = getUnitSequentialLockReason(orderedUnits, unit.id, completedMap);
  if (unitReason) return unitReason;

  if (isReview) {
    if (!isUnitLessonsComplete(unit, completedMap)) {
      return 'Selesaikan semua kartu di unit ini dulu sebelum ikut Ujian Penyegaran.';
    }
    return null;
  }

  const lIdx = unit.lessons.findIndex((l) => l.id === lessonId);
  if (lIdx <= 0) return null;
  const prevLesson = unit.lessons[lIdx - 1];
  if (!completedMap?.[prevLesson.id]) {
    return `Selesaikan "${prevLesson.title}" terlebih dahulu ya.`;
  }
  return null;
}

export function getMathSequentialLockReason(
  trackId: TrackId,
  lessonId: string,
  completedMap: Record<string, LessonCompletion> | undefined
): string | null {
  return getLessonSequentialLockReason(getUnitsByTrack(trackId), lessonId, completedMap);
}

export function getPhonicsSequentialLockReason(
  lessonId: string,
  completedMap: Record<string, LessonCompletion> | undefined
): string | null {
  return getLessonSequentialLockReason(PHONICS_UNITS, lessonId, completedMap);
}

export function getIqroSequentialLockReason(
  lessonId: string,
  completedMap: Record<string, LessonCompletion> | undefined
): string | null {
  return getLessonSequentialLockReason(IQRO_UNITS, lessonId, completedMap);
}
