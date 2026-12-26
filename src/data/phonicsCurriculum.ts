import { estimatePhonicsMinutes, expandPhonicsUnits } from './phonicsCardExpansion';
import { PHONICS_UNITS_1_TO_4 } from './phonicsStages1to4';
import { PHONICS_UNITS_5_TO_8 } from './phonicsStages5to8';
import {
  PHONICS_STAGES,
  PhonicsIconName,
  PhonicsLessonNode,
  PhonicsQuestion,
  PhonicsStage,
  PhonicsStageMeta,
  PhonicsUnitDefinition,
} from './phonicsTypes';

export type {
  PhonicsIconName,
  PhonicsLessonNode,
  PhonicsQuestion,
  PhonicsStage,
  PhonicsStageMeta,
  PhonicsUnitDefinition,
};

export { PHONICS_STAGES, estimatePhonicsMinutes };

export const PHONICS_UNITS: PhonicsUnitDefinition[] = expandPhonicsUnits([
  ...PHONICS_UNITS_1_TO_4,
  ...PHONICS_UNITS_5_TO_8,
]);

export function getPhonicsUnitsByStage(stage: PhonicsStage): PhonicsUnitDefinition[] {
  return PHONICS_UNITS.filter((unit) => unit.stage === stage);
}

export function getAllPhonicsLessons(): PhonicsLessonNode[] {
  return PHONICS_UNITS.flatMap((unit) => unit.lessons);
}
