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

export function buildPhonicsStageSkipLesson(
  prevStageUnits: PhonicsUnitDefinition[],
  targetStageLabel: string
): PhonicsLessonNode | null {
  if (prevStageUnits.length === 0) return null;
  const lastPrevUnit = prevStageUnits[prevStageUnits.length - 1];
  const allPrevQuestions = prevStageUnits.map((u) => u.lessons.flatMap((l) => l.questions));
  const sampled = sampleQuestionsRoundRobin(allPrevQuestions, 6).map((q, idx) => ({
    ...q,
    id: `${lastPrevUnit.id}-skip-q-${idx}-${q.id}`,
  }));

  return {
    id: getUnitReviewId(lastPrevUnit.id),
    unitId: lastPrevUnit.id,
    title: `Tes Loncat ke ${targetStageLabel}`,
    subtitle: `Lulus min. ${REVIEW_PASS_ACCURACY}% untuk langsung membuka ${targetStageLabel}`,
    xpReward: 40,
    icon: 'trophy',
    questions: sampled,
  };
}

export function buildIqroVolumeSkipLesson(
  prevVolumeUnits: IqroUnitDefinition[],
  targetVolumeLabel: string
): IqroLessonNode | null {
  if (prevVolumeUnits.length === 0) return null;
  const lastPrevUnit = prevVolumeUnits[prevVolumeUnits.length - 1];
  const allPrevQuestions = prevVolumeUnits.map((u) => u.lessons.flatMap((l) => l.questions));
  const sampled = sampleQuestionsRoundRobin(allPrevQuestions, 6).map((q, idx) => ({
    ...q,
    id: `${lastPrevUnit.id}-skip-q-${idx}-${q.id}`,
  }));

  return {
    id: getUnitReviewId(lastPrevUnit.id),
    unitId: lastPrevUnit.id,
    title: `Tes Loncat ke ${targetVolumeLabel}`,
    subtitle: `Lulus min. ${REVIEW_PASS_ACCURACY}% untuk langsung membuka ${targetVolumeLabel}`,
    xpReward: 40,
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

export function isUnitPassedOrSkipped(
  orderedUnits: OrderedUnitLike[],
  unitId: string,
  completedMap: Record<string, LessonCompletion> | undefined
): boolean {
  const uIdx = orderedUnits.findIndex((u) => u.id === unitId);
  if (uIdx < 0) return false;
  return orderedUnits.slice(uIdx).some((u) => isReviewPassed(completedMap, u.id));
}

export function isUnitSequentiallyUnlocked(
  orderedUnits: OrderedUnitLike[],
  unitId: string,
  completedMap: Record<string, LessonCompletion> | undefined
): boolean {
  const uIdx = orderedUnits.findIndex((u) => u.id === unitId);
  if (uIdx <= 0) return true;
  const prevUnit = orderedUnits[uIdx - 1];
  if (isReviewPassed(completedMap, prevUnit.id)) return true;
  // Also unlock if the child passed this unit or any later unit via a skip exam
  return orderedUnits.slice(uIdx).some((u) => isReviewPassed(completedMap, u.id));
}

export function getUnitSequentialLockReason(
  orderedUnits: OrderedUnitLike[],
  unitId: string,
  completedMap: Record<string, LessonCompletion> | undefined
): string | null {
  if (isUnitSequentiallyUnlocked(orderedUnits, unitId, completedMap)) return null;
  const uIdx = orderedUnits.findIndex((u) => u.id === unitId);
  const prevUnit = orderedUnits[uIdx - 1];
  const label = prevUnit.order ? `Unit ${prevUnit.order}` : prevUnit.title;
  return `Lulus Tes Ujian ${label} (min. ${REVIEW_PASS_ACCURACY}%) untuk langsung membuka unit ini.`;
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

  // Every unit review/skip exam is always playable so advanced children can jump ahead
  if (isReview) {
    return null;
  }

  // If this unit was already passed or bypassed via a later skip exam, all cards inside are open
  if (isUnitPassedOrSkipped(orderedUnits, unit.id, completedMap)) {
    return null;
  }

  const unitReason = getUnitSequentialLockReason(orderedUnits, unit.id, completedMap);
  if (unitReason) return unitReason;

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
