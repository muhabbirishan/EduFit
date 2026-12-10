import type { SupabaseClient } from "@supabase/supabase-js";

export type ReflectionGradeLetter = "A" | "B" | "C" | "D";
export type EvaluationKind = "pretest" | "posttest" | "other";

export interface GradingWeights {
  grade_10_11: {
    pretest: number;
    posttest: number;
    reflections: number;
  };
  grade_12: {
    pretest: number;
    posttest: number;
    reflections: number;
    fitt_program: number;
  };
  video_weight: number;
}

export interface PromotionRules {
  min_final_score: number;
  require_posttest_completed: boolean;
  require_tkji_completed: boolean;
}

export interface PredicateRule {
  min_score: number;
  label: string;
}

export interface AcademicRules {
  default_academic_year: string;
  kkm_cbt: number;
  radar_target: number;
  allow_theory_on_medical_hold: boolean;
  prevent_stage_relock: boolean;
  grading_weights: GradingWeights;
  promotion_rules: PromotionRules;
  predicates: PredicateRule[];
}

export interface FittLogCandidate {
  slot_code?: string | null;
  algorithm_id?: string | null;
  unit_name?: string | null;
}

export interface StudentScoreSummaryInput {
  gradeLevel: number;
  preTestScore: number | null;
  postTestScore: number | null;
  avgReflectionScore: number;
  fittRubricPct?: number;
}

export interface PromotionCheckInput {
  gradeLevel: number;
  finalScore: number;
  postTestScore: number | null;
  totalTkjiScore: number;
  isMedicalHold?: boolean;
}

export interface PromotionCheckResult {
  eligible: boolean;
  label: string;
  missingReasons: string[];
}

/**
 * Standar baku konversi nilai huruf refleksi lintas platform (Admin, Guru, Mobile).
 * Selaras dengan KKM 75: A=100, B=85, C=70, D=55.
 */
export const REFLECTION_GRADE_SCORE_MAP: Record<ReflectionGradeLetter, number> =
  {
    A: 100,
    B: 85,
    C: 70,
    D: 55,
  };

export const FITT_SLOT_EXACT_REGEX = /^W([1-8])-M([1-3])$/i;
export const FITT_UNIT_PREFIX_REGEX = /^(W[1-8]-M[1-3]):/i;

export const DEFAULT_ACADEMIC_RULES: AcademicRules = {
  default_academic_year: "2026/2027",
  kkm_cbt: 75,
  radar_target: 0.78,
  allow_theory_on_medical_hold: true,
  prevent_stage_relock: true,
  grading_weights: {
    grade_10_11: {
      pretest: 15,
      posttest: 45,
      reflections: 40,
    },
    grade_12: {
      pretest: 10,
      posttest: 35,
      reflections: 25,
      fitt_program: 30,
    },
    video_weight: 0,
  },
  promotion_rules: {
    min_final_score: 75,
    require_posttest_completed: true,
    require_tkji_completed: true,
  },
  predicates: [
    { min_score: 88, label: "Sangat Baik" },
    { min_score: 76, label: "Baik" },
    { min_score: 65, label: "Cukup" },
    { min_score: 0, label: "Perlu Latihan" },
  ],
};

function clampNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function normalizeAcademicRules(raw: unknown): AcademicRules {
  if (!raw) return DEFAULT_ACADEMIC_RULES;

  let parsed: Record<string, unknown> | null = null;
  if (typeof raw === "string") {
    try {
      const dec = JSON.parse(raw);
      if (dec && typeof dec === "object") {
        parsed = dec as Record<string, unknown>;
      }
    } catch {
      return DEFAULT_ACADEMIC_RULES;
    }
  } else if (typeof raw === "object") {
    parsed = raw as Record<string, unknown>;
  }

  if (!parsed) return DEFAULT_ACADEMIC_RULES;

  const kkm = Math.round(
    clampNumber(parsed.kkm_cbt, 50, 100, DEFAULT_ACADEMIC_RULES.kkm_cbt)
  );
  const year =
    typeof parsed.default_academic_year === "string" &&
    parsed.default_academic_year.trim().length > 0
      ? parsed.default_academic_year.trim()
      : DEFAULT_ACADEMIC_RULES.default_academic_year;

  const rawWeights =
    parsed.grading_weights && typeof parsed.grading_weights === "object"
      ? (parsed.grading_weights as Record<string, unknown>)
      : {};
  const w1011 =
    rawWeights.grade_10_11 && typeof rawWeights.grade_10_11 === "object"
      ? (rawWeights.grade_10_11 as Record<string, unknown>)
      : {};
  const w12 =
    rawWeights.grade_12 && typeof rawWeights.grade_12 === "object"
      ? (rawWeights.grade_12 as Record<string, unknown>)
      : {};

  const rawPromo =
    parsed.promotion_rules && typeof parsed.promotion_rules === "object"
      ? (parsed.promotion_rules as Record<string, unknown>)
      : {};

  const parsedPredicates: PredicateRule[] = [];
  if (Array.isArray(parsed.predicates)) {
    for (const item of parsed.predicates) {
      if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        const label = String(rec.label ?? "").trim();
        if (label) {
          parsedPredicates.push({
            min_score: Math.round(clampNumber(rec.min_score, 0, 100, 0)),
            label,
          });
        }
      }
    }
    parsedPredicates.sort((a, b) => b.min_score - a.min_score);
  }

  return {
    default_academic_year: year,
    kkm_cbt: kkm,
    radar_target: clampNumber(
      parsed.radar_target,
      0.4,
      1.0,
      DEFAULT_ACADEMIC_RULES.radar_target
    ),
    allow_theory_on_medical_hold:
      parsed.allow_theory_on_medical_hold !== false,
    prevent_stage_relock: parsed.prevent_stage_relock !== false,
    grading_weights: {
      grade_10_11: {
        pretest: Math.round(clampNumber(w1011.pretest, 0, 100, 15)),
        posttest: Math.round(clampNumber(w1011.posttest, 0, 100, 45)),
        reflections: Math.round(clampNumber(w1011.reflections, 0, 100, 40)),
      },
      grade_12: {
        pretest: Math.round(clampNumber(w12.pretest, 0, 100, 10)),
        posttest: Math.round(clampNumber(w12.posttest, 0, 100, 35)),
        reflections: Math.round(clampNumber(w12.reflections, 0, 100, 25)),
        fitt_program: Math.round(clampNumber(w12.fitt_program, 0, 100, 30)),
      },
      video_weight: 0,
    },
    promotion_rules: {
      min_final_score: Math.round(
        clampNumber(rawPromo.min_final_score, 50, 100, kkm)
      ),
      require_posttest_completed:
        rawPromo.require_posttest_completed !== false,
      require_tkji_completed: rawPromo.require_tkji_completed !== false,
    },
    predicates:
      parsedPredicates.length > 0
        ? parsedPredicates
        : DEFAULT_ACADEMIC_RULES.predicates,
  };
}

/**
 * Mengonversi nilai refleksi siswa secara seragam (prioritaskan kolom `score`,
 * fallback ke huruf A=100, B=85, C=70, D=55).
 */
export function resolveReflectionScore(
  score: number | string | null | undefined,
  grade: string | null | undefined
): number | null {
  if (score !== null && score !== undefined && String(score).trim() !== "") {
    const num = Number(score);
    if (Number.isFinite(num)) {
      return Math.round(Math.min(100, Math.max(0, num)));
    }
  }

  const cleanGrade = String(grade ?? "")
    .trim()
    .toUpperCase() as ReflectionGradeLetter;

  if (cleanGrade in REFLECTION_GRADE_SCORE_MAP) {
    return REFLECTION_GRADE_SCORE_MAP[cleanGrade];
  }

  return null;
}

/**
 * Klasifikasi paket ujian Pre-Test vs Post-Test bebas false-positive
 * (aman terhadap kata seperti "Interpretasi" atau "Postur").
 */
export function classifyEvaluationType(
  rawType?: string | null,
  rawTitle?: string | null
): EvaluationKind {
  const cleanType = String(rawType ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");

  if (cleanType === "pretest" || cleanType === "pre") return "pretest";
  if (cleanType === "posttest" || cleanType === "post") return "posttest";

  const cleanTitle = String(rawTitle ?? "").trim();
  if (/\bpre[\s-]*test\b/i.test(cleanTitle)) return "pretest";
  if (/\bpost[\s-]*test\b/i.test(cleanTitle)) return "posttest";

  return "other";
}

export function extractFittSlotCode(row: FittLogCandidate): string | null {
  const direct = String(row.slot_code ?? "")
    .trim()
    .toUpperCase();
  if (FITT_SLOT_EXACT_REGEX.test(direct)) return direct;

  const rawUnit = String(row.unit_name ?? "").trim();
  const match = rawUnit.match(FITT_UNIT_PREFIX_REGEX);
  if (match && match[1]) return match[1].toUpperCase();

  return null;
}

export function isFittWorkoutLog(row: FittLogCandidate): boolean {
  if (extractFittSlotCode(row) !== null) return true;
  const algoId = String(row.algorithm_id ?? "").trim();
  return algoId.length > 0;
}

export function isValidStudentReflectionUnit(unitName?: string | null): boolean {
  const clean = String(unitName ?? "")
    .trim()
    .toLowerCase();
  if (!clean) return false;
  if (clean === "cp_tp_read" || clean === "akhir") return false;
  return true;
}

export function computeCompositeFinalScore(
  input: StudentScoreSummaryInput,
  rules: AcademicRules = DEFAULT_ACADEMIC_RULES
): number {
  const pre = input.preTestScore ?? 0;
  const post = input.postTestScore ?? 0;
  const ref = Math.min(100, Math.max(0, input.avgReflectionScore || 0));
  const w = rules.grading_weights;

  if (Number(input.gradeLevel) === 12) {
    const fitt = Math.min(100, Math.max(0, input.fittRubricPct ?? 0));
    const totalW =
      w.grade_12.pretest +
      w.grade_12.posttest +
      w.grade_12.reflections +
      w.grade_12.fitt_program;
    const denom = totalW > 0 ? totalW : 100;
    const weighted =
      (pre * w.grade_12.pretest +
        post * w.grade_12.posttest +
        ref * w.grade_12.reflections +
        fitt * w.grade_12.fitt_program) /
      denom;
    return Math.round(Math.min(100, Math.max(0, weighted)));
  }

  const totalW =
    w.grade_10_11.pretest + w.grade_10_11.posttest + w.grade_10_11.reflections;
  const denom = totalW > 0 ? totalW : 100;
  const weighted =
    (pre * w.grade_10_11.pretest +
      post * w.grade_10_11.posttest +
      ref * w.grade_10_11.reflections) /
    denom;
  return Math.round(Math.min(100, Math.max(0, weighted)));
}

export function resolvePredicate(
  score: number,
  rules: AcademicRules = DEFAULT_ACADEMIC_RULES
): string {
  if (!Number.isFinite(score) || score <= 0) return "Belum Ada Nilai";
  for (const rule of rules.predicates) {
    if (score >= rule.min_score) return rule.label;
  }
  return "Perlu Latihan";
}

export function evaluatePromotionEligibility(
  input: PromotionCheckInput,
  rules: AcademicRules = DEFAULT_ACADEMIC_RULES
): PromotionCheckResult {
  const promo = rules.promotion_rules;
  const missingReasons: string[] = [];

  if (input.finalScore < promo.min_final_score) {
    missingReasons.push(
      `Nilai akhir ${input.finalScore} < ${promo.min_final_score}`
    );
  }
  if (promo.require_posttest_completed && input.postTestScore === null) {
    missingReasons.push("Belum ikut Post-Test");
  }
  if (
    promo.require_tkji_completed &&
    Number(input.gradeLevel) === 12 &&
    !input.isMedicalHold &&
    input.totalTkjiScore <= 0
  ) {
    missingReasons.push("Belum tes fisik TKJI");
  }

  const eligible = missingReasons.length === 0;
  const label = !eligible
    ? "Belum Memenuhi"
    : Number(input.gradeLevel) === 12
    ? "Layak Lulus"
    : `Layak Naik Kelas ${Number(input.gradeLevel) + 1}`;

  return { eligible, label, missingReasons };
}

export function cleanDisplayClassName(name?: string | null): string {
  const raw = String(name ?? "").trim();
  if (!raw) return "";
  return raw.replace(/\s*\[\d{4}\/\d{4}\]\s*/g, "").trim();
}

export function extractClassYearLabel(
  cls: { name?: string | null; created_at?: string | null } | null | undefined,
  fallbackYear: string = DEFAULT_ACADEMIC_RULES.default_academic_year
): string {
  const rawName = String(cls?.name ?? "");
  const match = rawName.match(/\[(\d{4}\/\d{4})\]/);
  if (match && match[1]) return match[1];
  return fallbackYear;
}

export function formatRelativeTime(dateInput?: string | Date | null): string {
  if (!dateInput) return "Baru saja";
  const dt = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return "Baru saja";

  const diffSec = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 1000));
  if (diffSec < 60) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;

  return dt.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Mencegah CSV Formula Injection saat dibuka di Excel/Sheets
 * sambil mempertahankan angka bertanda murni (mis. "+14", "-3").
 */
function sanitizeCsvCellValue(raw: string): string {
  const trimmedStart = raw.trimStart();
  if (!trimmedStart) return raw;

  const firstChar = trimmedStart[0];
  if (firstChar === "=" || firstChar === "@" || raw.startsWith("\t")) {
    return `'${raw}`;
  }

  if (firstChar === "+" || firstChar === "-") {
    const isPureSignedNumber = /^[+-]\d+(?:[.,]\d+)?%?$/.test(
      trimmedStart.trim()
    );
    const isSingleDashPlaceholder = trimmedStart.trim() === "-";
    if (!isPureSignedNumber && !isSingleDashPlaceholder) {
      return `'${raw}`;
    }
  }

  return raw;
}

/**
 * Ekspor CSV standar Excel Indonesia/Windows (UTF-8 BOM + Blob + anti Formula Injection).
 */
export function downloadCsvFile(
  filename: string,
  rows: Array<Array<unknown>>
): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const escapeCell = (val: unknown): string => {
    const rawStr =
      val === null || val === undefined
        ? ""
        : String(val).replace(/\r?\n/g, " ");
    const safeStr = sanitizeCsvCellValue(rawStr);
    const needsQuotes = /[",;\n]/.test(safeStr);
    const escaped = safeStr.replace(/"/g, '""');
    return needsQuotes ? `"${escaped}"` : escaped;
  };

  const csvBody = rows
    .map((row) => row.map((cell) => escapeCell(cell)).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csvBody], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Paginasi otomatis untuk query Supabase di atas 1.000 baris
 * (mis. `student_answers` pada kelas besar atau arsip lintas sekolah).
 */
export async function fetchAllRows<T>(
  fetchPage: (
    from: number,
    to: number
  ) => Promise<{ data: T[] | null; error: unknown }>,
  pageSize: number = 1000,
  maxPages: number = 30
): Promise<T[]> {
  const allRows: T[] = [];
  let page = 0;

  while (page < maxPages) {
    const from = page * pageSize;
    const to = from + pageSize - 1;
    const { data, error } = await fetchPage(from, to);

    if (error) throw error;
    const batch = data ?? [];
    allRows.push(...batch);

    if (batch.length < pageSize) break;
    page += 1;
  }

  return allRows;
}

/**
 * Mengambil header autentikasi Bearer token dari sesi Supabase aktif
 * untuk pemanggilan API Next.js (`/api/create-teacher`, `/api/create-student`).
 */
export async function getAuthBearerHeaders(
  supabaseClient: SupabaseClient
): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabaseClient.auth.getSession();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  return headers;
}

/**
 * Upload gambar materi ke Supabase Storage (`edufit-materials`) agar tidak membebani
 * JSONB database & RAM Mobile dengan Base64 besar.
 */
export async function uploadMaterialImageToStorage(
  supabaseClient: SupabaseClient,
  file: File,
  gradeLevel: number = 10
): Promise<{ url: string; path: string }> {
  const allowedTypes = new Set([
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
  ]);
  if (!allowedTypes.has(file.type)) {
    throw new Error("Format gambar harus PNG, JPG, WEBP, atau GIF.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Ukuran gambar maksimal 5 MB.");
  }

  const extMatch = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = extMatch?.[1] ?? "webp";
  const baseSlug = file.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

  const uniqueToken = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `kelas-${gradeLevel}/${uniqueToken}-${
    baseSlug || "gambar"
  }.${ext}`;

  const { error: uploadError } = await supabaseClient.storage
    .from("edufit-materials")
    .upload(path, file, {
      cacheControl: "31536000",
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    throw new Error(`Gagal mengunggah gambar: ${uploadError.message}`);
  }

  const { data: publicData } = supabaseClient.storage
    .from("edufit-materials")
    .getPublicUrl(path);

  if (!publicData?.publicUrl) {
    throw new Error("Gagal mendapatkan URL publik gambar.");
  }

  return { url: publicData.publicUrl, path };
}