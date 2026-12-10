import {
  DEFAULT_ACADEMIC_RULES as CORE_DEFAULT_RULES,
  FITT_UNIT_PREFIX_REGEX,
  REFLECTION_GRADE_SCORE_MAP,
  classifyEvaluationType,
  computeCompositeFinalScore,
  normalizeAcademicRules as coreNormalizeAcademicRules,
  downloadCsvFile,
  evaluatePromotionEligibility,
  extractFittSlotCode,
  fetchAllRows,
  formatRelativeTime,
  getAuthBearerHeaders,
  isFittWorkoutLog,
  isValidStudentReflectionUnit,
  resolvePredicate,
  resolveReflectionScore,
  type AcademicRules,
  type GradingWeights,
  type PredicateRule,
  type PromotionRules,
} from "@/lib/edufitRules";

export const BENTO_SHOWCASE_CLASSES = [
  "bento-showcase-0",
  "bento-showcase-1",
  "bento-showcase-2",
  "bento-showcase-3",
] as const;

export const FITT_ALGO_LOG_REGEX = FITT_UNIT_PREFIX_REGEX;

/**
 * Mengambil seluruh baris berbasis array UUID (`.in(...)`) secara aman:
 * - Memecah array ID per chunk (default 75) agar tidak terkena 414 URI Too Long.
 * - Menggunakan paginasi `fetchAllRows` per chunk agar bebas batas 1.000 baris Supabase.
 */
export async function fetchAllRowsByIdChunks<T>(
  ids: string[],
  fetchChunkPage: (
    idChunk: string[],
    from: number,
    to: number
  ) => Promise<{ data: T[] | null; error: unknown }>,
  chunkSize: number = 75,
  pageSize: number = 1000
): Promise<T[]> {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  if (uniqueIds.length === 0) return [];

  const chunks: string[][] = [];
  for (let i = 0; i < uniqueIds.length; i += chunkSize) {
    chunks.push(uniqueIds.slice(i, i + chunkSize));
  }

  const chunkResults = await Promise.all(
    chunks.map((chunk) =>
      fetchAllRows<T>((from, to) => fetchChunkPage(chunk, from, to), pageSize)
    )
  );

  return chunkResults.flat();
}

/**
 * Identitas warna colorful 6 Pos Live TKJI & IMT (konsisten lintas Direktori, Live Studio, & Kurikulum).
 */
export interface TkjiPosPaletteItem {
  code:
    | "RUN_60M"
    | "PULL_UP"
    | "SIT_UP"
    | "VERTICAL_JUMP"
    | "ENDURANCE"
    | "IMT";
  step: string;
  shortLabel: string;
  label: string;
  posCardClass: string;
  badgeClass: string;
  barClass: string;
  textClass: string;
}

export const TKJI_POS_PALETTE: readonly TkjiPosPaletteItem[] = [
  {
    code: "RUN_60M",
    step: "Pos 1",
    shortLabel: "60m",
    label: "Lari 60m",
    posCardClass: "tkji-pos-1",
    badgeClass: "badge-tint-role",
    barClass: "chart-fill-role",
    textClass: "text-role-accent",
  },
  {
    code: "PULL_UP",
    step: "Pos 2",
    shortLabel: "Gtg",
    label: "Gantung",
    posCardClass: "tkji-pos-2",
    badgeClass: "badge-tint-sky",
    barClass: "chart-fill-sky",
    textClass: "text-sky-accent",
  },
  {
    code: "SIT_UP",
    step: "Pos 3",
    shortLabel: "Sit",
    label: "Sit-Up",
    posCardClass: "tkji-pos-3",
    badgeClass: "badge-tint-violet",
    barClass: "chart-fill-violet",
    textClass: "text-violet-accent",
  },
  {
    code: "VERTICAL_JUMP",
    step: "Pos 4",
    shortLabel: "Lct",
    label: "Loncat",
    posCardClass: "tkji-pos-4",
    badgeClass: "badge-tint-emerald",
    barClass: "chart-fill-emerald",
    textClass: "text-emerald-accent",
  },
  {
    code: "ENDURANCE",
    step: "Pos 5",
    shortLabel: "Jauh",
    label: "Lari Jauh",
    posCardClass: "tkji-pos-5",
    badgeClass: "badge-tint-rose",
    barClass: "chart-fill-rose",
    textClass: "text-rose-accent",
  },
  {
    code: "IMT",
    step: "Pos 6",
    shortLabel: "IMT",
    label: "IMT (Akhir)",
    posCardClass: "tkji-pos-6",
    badgeClass: "badge-tint-teal",
    barClass: "chart-fill-emerald",
    textClass: "text-teal-accent",
  },
] as const;

export function getGradeBadgeClass(
  gradeLevel: number | string | null | undefined
): string {
  const g = Number(gradeLevel);
  if (g === 10) return "badge-tint-role";
  if (g === 11) return "badge-tint-sky";
  if (g === 12) return "badge-tint-violet";
  return "badge-tint-role";
}

/**
 * Memilih kelas default cerdas:
 * 1) Utamakan classId dari URL query jika cocok.
 * 2) Utamakan kelas pada Tahun Ajaran Aktif agar data tahun lama tidak jadi default.
 * 3) Fallback ke kelas pertama yang tersedia.
 */
export function pickDefaultTeacherClass<
  T extends {
    id: string;
    name?: string | null;
    created_at?: string | null;
  }
>(
  classes: T[],
  activeAcademicYear: string = DEFAULT_ACADEMIC_RULES.default_academic_year,
  preferredClassId?: string | null
): T | null {
  if (!classes || classes.length === 0) return null;

  if (preferredClassId) {
    const exact = classes.find((c) => c.id === preferredClassId);
    if (exact) return exact;
  }

  const inActiveYear = classes.find(
    (c) => extractClassYearLabel(c, activeAcademicYear) === activeAcademicYear
  );
  if (inActiveYear) return inActiveYear;

  return classes[0];
}

export interface GpsPoint {
  lat: number;
  lng: number;
  timestamp?: number;
  speed?: number;
}

export interface ParsedGpsTracks {
  sprint60m: GpsPoint[];
  enduranceRun: GpsPoint[];
  totalPointsCount: number;
}

export type AcademicPredicateRule = PredicateRule;
export type GradingWeightsConfig = GradingWeights;
export type PromotionRulesConfig = PromotionRules;
export type AcademicRulesConfig = AcademicRules;

export const DEFAULT_ACADEMIC_RULES: AcademicRulesConfig = CORE_DEFAULT_RULES;

export function normalizeAcademicRules(raw: unknown): AcademicRulesConfig {
  return coreNormalizeAcademicRules(raw);
}

export function resolveAcademicPredicate(
  score: number,
  predicates: AcademicPredicateRule[] = DEFAULT_ACADEMIC_RULES.predicates
): string {
  return resolvePredicate(score, {
    ...DEFAULT_ACADEMIC_RULES,
    predicates,
  });
}

export interface StudentFinalEvaluationResult {
  finalScore: number;
  predicate: string;
  isEligible: boolean;
  statusLabel: string;
  missingReasons: string[];
}

export function computeStudentFinalEvaluation(params: {
  gradeLevel: number;
  pretestScore: number | null;
  posttestScore: number | null;
  avgReflectionScore: number;
  fittScorePct: number | null;
  tkjiScore: number | null;
  fieldStatus?: string | null;
  rules: AcademicRulesConfig;
}): StudentFinalEvaluationResult {
  const {
    gradeLevel,
    pretestScore,
    posttestScore,
    avgReflectionScore,
    fittScorePct,
    tkjiScore,
    fieldStatus,
    rules,
  } = params;

  const statusStr = String(fieldStatus || "")
    .trim()
    .toLowerCase();
  const isMedicalHold =
    statusStr.includes("medis") ||
    statusStr.includes("tunda") ||
    statusStr.includes("parq") ||
    statusStr.includes("hold");

  const finalScore = computeCompositeFinalScore(
    {
      gradeLevel: Number(gradeLevel) || 10,
      preTestScore: pretestScore,
      postTestScore: posttestScore,
      avgReflectionScore: avgReflectionScore || 0,
      fittRubricPct: fittScorePct ?? 0,
    },
    rules
  );

  const predicate = resolvePredicate(finalScore, rules);
  const promo = evaluatePromotionEligibility(
    {
      gradeLevel: Number(gradeLevel) || 10,
      finalScore,
      postTestScore: posttestScore,
      totalTkjiScore: tkjiScore ?? 0,
      isMedicalHold,
    },
    rules
  );

  const statusLabel =
    promo.eligible && Number(gradeLevel) === 0
      ? "Memenuhi Syarat"
      : promo.label;

  return {
    finalScore,
    predicate,
    isEligible: promo.eligible,
    statusLabel,
    missingReasons: promo.missingReasons,
  };
}

export const COMPONENT_LABELS: Record<string, string> = {
  lari_60m: "Lari 60m",
  pull_up: "Pull-Up (Putra)",
  gantung_siku: "Gantung Siku (Putri)",
  sit_up: "Sit-Up",
  loncat: "Loncat Tegak",
  lari_1200m: "Lari 1.200m (Putra)",
  lari_1000m: "Lari 1.000m (Putri)",
};

export const COMPONENT_OPTIONS_BY_GENDER: Record<"L" | "P", string[]> = {
  L: ["lari_60m", "pull_up", "sit_up", "loncat", "lari_1200m"],
  P: ["lari_60m", "gantung_siku", "sit_up", "loncat", "lari_1000m"],
};

export function canonicalComponentKey(
  raw: string | null | undefined,
  genderCode: string = "L"
): string {
  const lower = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
  const isFemale = String(genderCode || "L")
    .trim()
    .toUpperCase()
    .startsWith("P");

  if (lower === "lari_60m" || lower === "run_60m" || lower.includes("60m")) {
    return "lari_60m";
  }
  if (
    lower === "pull_up" ||
    lower === "pullup" ||
    lower === "gantung_siku" ||
    lower.includes("gantung")
  ) {
    return isFemale ? "gantung_siku" : "pull_up";
  }
  if (lower === "sit_up" || lower === "situp" || lower.includes("sit")) {
    return "sit_up";
  }
  if (
    lower === "loncat" ||
    lower === "vertical_jump" ||
    lower.includes("loncat") ||
    lower.includes("jump")
  ) {
    return "loncat";
  }
  if (
    lower === "lari_1000m" ||
    lower === "lari_1200m" ||
    lower === "endurance" ||
    lower === "endurance_run" ||
    lower.includes("1000") ||
    lower.includes("1200") ||
    lower.includes("daya_tahan")
  ) {
    return isFemale ? "lari_1000m" : "lari_1200m";
  }
  return lower;
}

export function getComponentDisplayLabel(
  raw: string | null | undefined,
  genderCode: string = "L"
): string {
  const key = canonicalComponentKey(raw, genderCode);
  if (COMPONENT_LABELS[key]) return COMPONENT_LABELS[key];
  return formatHumanLabel(raw);
}

export function getWeakestTkjiComponents(
  metric:
    | {
        run_60m_score?: number | null;
        pull_up_hang_score?: number | null;
        sit_up_score?: number | null;
        vertical_jump_score?: number | null;
        endurance_run_score?: number | null;
      }
    | null
    | undefined,
  genderCode: string = "L"
): string[] {
  const isFemale = String(genderCode || "L")
    .trim()
    .toUpperCase()
    .startsWith("P");
  const scored: { key: string; score: number }[] = [
    {
      key: isFemale ? "lari_1000m" : "lari_1200m",
      score: Number(metric?.endurance_run_score) || 0,
    },
    {
      key: isFemale ? "gantung_siku" : "pull_up",
      score: Number(metric?.pull_up_hang_score) || 0,
    },
    { key: "sit_up", score: Number(metric?.sit_up_score) || 0 },
    { key: "loncat", score: Number(metric?.vertical_jump_score) || 0 },
    { key: "lari_60m", score: Number(metric?.run_60m_score) || 0 },
  ];
  scored.sort((a, b) => a.score - b.score);
  return scored.map((item) => item.key);
}

export function extractClassYearLabel(
  cls?: {
    name?: string | null;
    created_at?: string | null;
  },
  fallbackYear: string = DEFAULT_ACADEMIC_RULES.default_academic_year
): string {
  const rawName = String(cls?.name ?? "");
  const bracketMatch = rawName.match(/\[(\d{4}\/\d{4})\]/);
  if (bracketMatch?.[1]) return bracketMatch[1];

  const yearMatch = rawName.match(/(20\d{2}\/20\d{2}|20\d{2})/);
  if (yearMatch?.[1]) {
    if (yearMatch[1].includes("/")) return yearMatch[1];
    const y = Number(yearMatch[1]);
    return `${y}/${y + 1}`;
  }

  if (cls?.created_at) {
    const d = new Date(cls.created_at);
    if (!Number.isNaN(d.getTime())) {
      const y = d.getFullYear();
      return `${y}/${y + 1}`;
    }
  }
  return fallbackYear;
}

export function cleanDisplayClassName(name?: string | null): string {
  if (!name) return "Kelas";
  const cleaned = String(name)
    .replace(/\s*\[\d{4}\/\d{4}\]\s*/g, "")
    .trim();
  return cleaned || "Kelas";
}

export function formatClassLabelWithGrade(cls?: {
  name?: string | null;
  grade_level?: number | string | null;
  created_at?: string | null;
}): string {
  if (!cls) return "Pilih Kelas...";
  const cleanName = cleanDisplayClassName(cls.name);
  const year = extractClassYearLabel(cls);
  const grade = cls.grade_level ? `Kelas ${cls.grade_level}` : "";
  return grade ? `${cleanName} · ${grade} (${year})` : `${cleanName} (${year})`;
}

export function formatHumanLabel(raw?: string | null): string {
  if (!raw) return "-";
  return String(raw)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function isProgramGradedStatus(
  program?: {
    status?: string | null;
    score_analisis?: number | null;
    score_fitt?: number | null;
    score_pemulihan?: number | null;
    score_evaluasi?: number | null;
  } | null
): boolean {
  if (!program) return false;
  const st = String(program.status ?? "")
    .trim()
    .toLowerCase();
  const totalRubric =
    (Number(program.score_analisis) || 0) +
    (Number(program.score_fitt) || 0) +
    (Number(program.score_pemulihan) || 0) +
    (Number(program.score_evaluasi) || 0);

  return (
    st === "dinilai" ||
    st === "graded" ||
    st === "disetujui" ||
    st === "selesai" ||
    totalRubric > 0
  );
}

export function calculateAgeYears(birthDateStr?: string | null): number {
  if (!birthDateStr) return 16;
  const birth = new Date(birthDateStr);
  if (Number.isNaN(birth.getTime())) return 16;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(10, Math.min(22, age));
}

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeGpsPointArray(list: unknown): GpsPoint[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((item: unknown): GpsPoint | null => {
      if (Array.isArray(item) && item.length >= 2) {
        const lat = Number(item[0]);
        const lng = Number(item[1]);
        if (!Number.isNaN(lat) && !Number.isNaN(lng) && lat !== 0) {
          return { lat, lng };
        }
        return null;
      }
      if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        const lat = Number(rec.lat ?? rec.latitude ?? 0);
        const lng = Number(rec.lng ?? rec.lon ?? rec.longitude ?? 0);
        if (!Number.isNaN(lat) && !Number.isNaN(lng) && lat !== 0) {
          return {
            lat,
            lng,
            timestamp: rec.timestamp ? Number(rec.timestamp) : undefined,
            speed: rec.speed !== undefined ? Number(rec.speed) : undefined,
          };
        }
      }
      return null;
    })
    .filter((pt): pt is GpsPoint => pt !== null);
}

export function extractGpsRouteTracks(rawRoute: unknown): ParsedGpsTracks {
  let decoded: unknown = rawRoute;
  if (typeof rawRoute === "string" && rawRoute.trim()) {
    try {
      decoded = JSON.parse(rawRoute);
    } catch {
      decoded = null;
    }
  }

  if (Array.isArray(decoded)) {
    const pts = normalizeGpsPointArray(decoded);
    return {
      sprint60m: pts,
      enduranceRun: [],
      totalPointsCount: pts.length,
    };
  }

  if (decoded && typeof decoded === "object") {
    const obj = decoded as Record<string, unknown>;
    const sprint60m = normalizeGpsPointArray(obj.sprint_60m);
    const enduranceRun = normalizeGpsPointArray(obj.endurance_run);
    return {
      sprint60m,
      enduranceRun,
      totalPointsCount: sprint60m.length + enduranceRun.length,
    };
  }

  return {
    sprint60m: [],
    enduranceRun: [],
    totalPointsCount: 0,
  };
}

export {
  REFLECTION_GRADE_SCORE_MAP,
  classifyEvaluationType,
  downloadCsvFile,
  extractFittSlotCode,
  fetchAllRows,
  formatRelativeTime,
  getAuthBearerHeaders,
  isFittWorkoutLog,
  isValidStudentReflectionUnit,
  resolveReflectionScore
};
