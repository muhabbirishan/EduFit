import { createClient } from "@supabase/supabase-js";
import { cacheLife } from "next/cache";

export interface PublicSchoolSummary {
  id: string;
  name: string;
  schoolType: string;
}

export interface PublicLandingStats {
  schoolsCount: number;
  teachersCount: number;
  studentsCount: number;
  classesCount: number;
  materialsTotal: number;
  materialsByGrade: {
    grade10: number;
    grade11: number;
    grade12: number;
  };
  evaluationsCount: number;
  questionsCount: number;
  videosCount: number;
  fittAlgorithmsCount: number;
  tkjiRecordsCount: number;
  practiceLogsCount: number;
  reflectionsCount: number;
  avgPretest: number | null;
  avgPosttest: number | null;
  avgGain: number | null;
  academicYear: string;
  kkmCbt: number;
  schools: PublicSchoolSummary[];
  isLiveData: boolean;
}

export const FALLBACK_LANDING_STATS: PublicLandingStats = {
  schoolsCount: 0,
  teachersCount: 0,
  studentsCount: 0,
  classesCount: 0,
  materialsTotal: 0,
  materialsByGrade: {
    grade10: 0,
    grade11: 0,
    grade12: 0,
  },
  evaluationsCount: 0,
  questionsCount: 0,
  videosCount: 0,
  fittAlgorithmsCount: 0,
  tkjiRecordsCount: 0,
  practiceLogsCount: 0,
  reflectionsCount: 0,
  avgPretest: null,
  avgPosttest: null,
  avgGain: null,
  academicYear: "2026/2027",
  kkmCbt: 75,
  schools: [],
  isLiveData: false,
};

function toSafeInt(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : fallback;
}

function toSafeNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? Number(n.toFixed(1)) : null;
}

export async function getPublicLandingStats(): Promise<PublicLandingStats> {
  "use cache";
  cacheLife("minutes");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    return FALLBACK_LANDING_STATS;
  }

  try {
    const publicClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { data, error } = await publicClient.rpc("get_public_landing_stats");

    if (error || !data || typeof data !== "object") {
      return FALLBACK_LANDING_STATS;
    }

    const raw = data as Record<string, unknown>;
    const rawGrades =
      raw.materials_by_grade && typeof raw.materials_by_grade === "object"
        ? (raw.materials_by_grade as Record<string, unknown>)
        : {};

    const rawSchools = Array.isArray(raw.schools) ? raw.schools : [];
    const schools: PublicSchoolSummary[] = rawSchools
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const rec = item as Record<string, unknown>;
        const name = String(rec.name ?? "").trim();
        if (!name) return null;
        return {
          id: String(rec.id ?? name),
          name,
          schoolType: String(rec.school_type ?? "SMA").trim().toUpperCase(),
        };
      })
      .filter((s): s is PublicSchoolSummary => s !== null);

    const academicYear =
      typeof raw.academic_year === "string" && raw.academic_year.trim()
        ? raw.academic_year.trim()
        : FALLBACK_LANDING_STATS.academicYear;

    return {
      schoolsCount: toSafeInt(raw.schools_count),
      teachersCount: toSafeInt(raw.teachers_count),
      studentsCount: toSafeInt(raw.students_count),
      classesCount: toSafeInt(raw.classes_count),
      materialsTotal: toSafeInt(raw.materials_total),
      materialsByGrade: {
        grade10: toSafeInt(rawGrades.grade_10),
        grade11: toSafeInt(rawGrades.grade_11),
        grade12: toSafeInt(rawGrades.grade_12),
      },
      evaluationsCount: toSafeInt(raw.evaluations_count),
      questionsCount: toSafeInt(raw.questions_count),
      videosCount: toSafeInt(raw.videos_count),
      fittAlgorithmsCount: toSafeInt(raw.fitt_algorithms_count),
      tkjiRecordsCount: toSafeInt(raw.tkji_records_count),
      practiceLogsCount: toSafeInt(raw.practice_logs_count),
      reflectionsCount: toSafeInt(raw.reflections_count),
      avgPretest: toSafeNullableNumber(raw.avg_pretest),
      avgPosttest: toSafeNullableNumber(raw.avg_posttest),
      avgGain: toSafeNullableNumber(raw.avg_gain),
      academicYear,
      kkmCbt: Math.min(100, Math.max(50, toSafeInt(raw.kkm_cbt, 75))),
      schools,
      isLiveData: true,
    };
  } catch {
    return FALLBACK_LANDING_STATS;
  }
}