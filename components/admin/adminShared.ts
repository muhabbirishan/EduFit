import {
  DEFAULT_ACADEMIC_RULES,
  FITT_UNIT_PREFIX_REGEX,
  REFLECTION_GRADE_SCORE_MAP,
  classifyEvaluationType,
  cleanDisplayClassName,
  computeCompositeFinalScore,
  downloadCsvFile,
  evaluatePromotionEligibility,
  extractClassYearLabel,
  extractFittSlotCode,
  fetchAllRows,
  formatRelativeTime,
  getAuthBearerHeaders,
  isFittWorkoutLog,
  isValidStudentReflectionUnit,
  normalizeAcademicRules,
  resolvePredicate,
  resolveReflectionScore,
  uploadMaterialImageToStorage,
} from "@/lib/edufitRules";

export const BENTO_SHOWCASE_CLASSES = [
  "bento-showcase-0",
  "bento-showcase-1",
  "bento-showcase-2",
  "bento-showcase-3",
] as const;

export const FITT_ALGO_LOG_REGEX = FITT_UNIT_PREFIX_REGEX;

export {
  DEFAULT_ACADEMIC_RULES,
  REFLECTION_GRADE_SCORE_MAP,
  classifyEvaluationType,
  cleanDisplayClassName,
  computeCompositeFinalScore,
  downloadCsvFile,
  evaluatePromotionEligibility,
  extractClassYearLabel,
  extractFittSlotCode,
  fetchAllRows,
  formatRelativeTime,
  getAuthBearerHeaders,
  isFittWorkoutLog,
  isValidStudentReflectionUnit,
  normalizeAcademicRules,
  resolvePredicate,
  resolveReflectionScore,
  uploadMaterialImageToStorage
};
