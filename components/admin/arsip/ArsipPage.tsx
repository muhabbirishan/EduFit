"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import SplitBenchmarkBoard, {
  type BenchmarkEntityRow,
} from "@/components/shared/SplitBenchmarkBoard";
import {
  DEFAULT_ACADEMIC_RULES,
  classifyEvaluationType,
  cleanDisplayClassName,
  computeCompositeFinalScore,
  downloadCsvFile,
  evaluatePromotionEligibility,
  extractFittSlotCode,
  isFittWorkoutLog,
  isValidStudentReflectionUnit,
  normalizeAcademicRules,
  resolvePredicate,
  resolveReflectionScore,
  type AcademicRules,
} from "@/lib/edufitRules";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowUpRight,
  Award,
  BarChart3,
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  Database,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  Minus,
  Plus,
  RefreshCw,
  Save,
  Search,
  SlidersHorizontal,
  Square,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BENTO_SHOWCASE_CLASSES } from "../adminShared";

const MOBILE_FLUID_EASE = [0.22, 1, 0.36, 1] as const;

const SWOOSH_BG_STYLE: React.CSSProperties = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg width='520' height='420' viewBox='0 0 520 420' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M-24 236C52 130 144 48 214 96C278 140 166 268 232 304C308 346 404 182 478 240C510 265 538 308 552 340' stroke='white' stroke-opacity='0.14' stroke-width='34' stroke-linecap='round'/%3E%3C/svg%3E\")",
  backgroundRepeat: "no-repeat",
  backgroundSize: "cover",
  backgroundPosition: "center",
};

const FRIENDLY_SUMMARY_LABELS: Record<string, string> = {
  school_name: "Sekolah Mitra",
  class_name: "Kelas / Rombel",
  grade_level: "Jenjang Kelas",
  pretest_avg: "Nilai Pre-Test",
  posttest_avg: "Nilai Post-Test",
  n_gain: "Indeks Peningkatan (N-Gain)",
  reflection_avg: "Rata-Rata Refleksi",
  fitt_rubric_pct: "Nilai Rancangan FITT",
  final_score: "Nilai Akhir",
  predicate: "Predikat Rapor",
  promotion_status: "Status Kelulusan / Kenaikan",
  tkji_score: "Skor Total TKJI",
  tkji_category: "Kategori TKJI",
  bmi_score: "Nilai IMT",
  bmi_category: "Kategori IMT",
  fitt_sessions_done: "Sesi Latihan 8 Minggu Selesai",
  avg_rpe: "Rata-Rata Kelelahan (RPE)",
  medical_status: "Catatan Kesehatan",
};

const TKJI_CATEGORY_OPTIONS = [
  "-",
  "Baik Sekali",
  "Baik",
  "Sedang",
  "Kurang",
  "Kurang Sekali",
];

const BMI_CATEGORY_OPTIONS = [
  "-",
  "Sangat Kurus",
  "Kurus",
  "Normal",
  "Overweight",
  "Obesitas",
];

interface EvalJoin {
  type?: string | null;
  title?: string | null;
  grade_level?: number | null;
}

interface ArchiveProfileJoin {
  full_name?: string | null;
  email?: string | null;
  gender?: string | null;
}

interface ArchiveRow {
  id: string;
  student_id?: string | null;
  academic_year: string;
  summary_data: unknown;
  archived_at?: string | null;
  user_profiles?: ArchiveProfileJoin | ArchiveProfileJoin[] | null;
}

interface ArchiveFormDraft {
  id: string | null;
  student_id: string;
  academic_year: string;
  school_name: string;
  class_name: string;
  grade_level: string;
  pretest_avg: string;
  posttest_avg: string;
  reflection_avg: string;
  final_score: string;
  predicate: string;
  promotion_status: string;
  tkji_score: string;
  tkji_category: string;
  bmi_score: string;
  bmi_category: string;
  medical_status: string;
}

type DeleteTarget =
  | { kind: "single"; item: ArchiveRow }
  | { kind: "bulk"; ids: string[] }
  | null;

function unwrapSingle<T>(raw: T | T[] | null | undefined): T | null {
  if (!raw) return null;
  if (Array.isArray(raw)) return raw[0] ?? null;
  return raw;
}

function parseStartYear(str: string): number {
  const m = String(str || "").match(/(20\d{2})/);
  const n = m ? parseInt(m[1], 10) : 2026;
  return Number.isFinite(n) && n >= 2020 && n <= 2040 ? n : 2026;
}

function isMedicalHold(status?: string | null): boolean {
  const s = String(status || "")
    .trim()
    .toLowerCase();
  return (
    s.includes("medis") ||
    s.includes("tunda") ||
    s.includes("parq") ||
    s.includes("hold")
  );
}

function parseSummaryObject(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === "object") return raw as Record<string, unknown>;
  try {
    const dec = JSON.parse(String(raw));
    return dec && typeof dec === "object"
      ? (dec as Record<string, unknown>)
      : {};
  } catch {
    return { Catatan: String(raw) };
  }
}

function computeNGain(pre: number | null, post: number | null): number | null {
  if (pre === null || post === null) return null;
  if (pre >= 100) return post >= 100 ? 1 : 0;
  return Number(((post - pre) / (100 - pre)).toFixed(2));
}

function toFieldStr(val: unknown, fallback = ""): string {
  if (val === null || val === undefined || val === "-") return fallback;
  return String(val);
}

export default function ArsipPage() {
  const [mounted, setMounted] = useState(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    setMounted(true);
  }, []);

  const staggerReveal = useCallback(
    (index: number) =>
      prefersReduced
        ? {
            initial: { opacity: 1, y: 0 },
            animate: { opacity: 1, y: 0 },
            transition: { duration: 0 },
          }
        : {
            initial: { opacity: 0, y: 12 },
            animate: { opacity: 1, y: 0 },
            transition: {
              duration: 0.36,
              delay: Math.min(index, 7) * 0.04,
              ease: MOBILE_FLUID_EASE,
            },
          },
    [prefersReduced]
  );

  const {
    islandAlert,
    triggerDynamicIsland,
    dismissDynamicIsland,
    pauseDynamicIsland,
    resumeDynamicIsland,
  } = useDynamicIsland();

  const [activeTab, setActiveTab] = useState<
    "vault" | "promotion" | "research"
  >("vault");
  const [benchmarkScope, setBenchmarkScope] = useState<"schools" | "classes">(
    "schools"
  );
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState("");

  // Raw Dataset dari Supabase
  const [academicRules, setAcademicRules] = useState<AcademicRules>(
    DEFAULT_ACADEMIC_RULES
  );
  const [schools, setSchools] = useState<Array<Record<string, unknown>>>([]);
  const [classesList, setClassesList] = useState<
    Array<Record<string, unknown>>
  >([]);
  const [materialsList, setMaterialsList] = useState<
    Array<Record<string, unknown>>
  >([]);
  const [students, setStudents] = useState<Array<Record<string, unknown>>>([]);
  const [studentClasses, setStudentClasses] = useState<
    Array<Record<string, unknown>>
  >([]);
  const [evalScores, setEvalScores] = useState<Array<Record<string, unknown>>>(
    []
  );
  const [reflections, setReflections] = useState<
    Array<Record<string, unknown>>
  >([]);
  const [metrics, setMetrics] = useState<Array<Record<string, unknown>>>([]);
  const [programs, setPrograms] = useState<Array<Record<string, unknown>>>([]);
  const [practices, setPractices] = useState<Array<Record<string, unknown>>>(
    []
  );
  const [archives, setArchives] = useState<ArchiveRow[]>([]);

  // Filter Tab Tutup Tahun & Riset
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("all");
  const [isSchoolDropdownOpen, setIsSchoolDropdownOpen] = useState(false);
  const schoolDropdownRef = useRef<HTMLDivElement>(null);

  const [selectedGrade, setSelectedGrade] = useState<number | "all">("all");
  const [eligibilityFilter, setEligibilityFilter] = useState<
    "all" | "eligible" | "pending"
  >("all");
  const [studentSearch, setStudentSearch] = useState("");
  const [archivingSingleId, setArchivingSingleId] = useState<string | null>(
    null
  );

  // Filter & Multi-Select Tab Brankas Arsip
  const [filterArchiveYear, setFilterArchiveYear] = useState<string>("all");
  const [archiveSearch, setArchiveSearch] = useState("");
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const yearDropdownRef = useRef<HTMLDivElement>(null);

  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedArchiveIds, setSelectedArchiveIds] = useState<string[]>([]);
  const [isBulkYearModalOpen, setIsBulkYearModalOpen] = useState(false);
  const [bulkTargetStartYear, setBulkTargetStartYear] = useState<number>(2026);
  const [isSavingBulkYear, setIsSavingBulkYear] = useState(false);

  // Modal Tambah / Edit Rekaman Arsip Manual
  const [archiveFormModal, setArchiveFormModal] =
    useState<ArchiveFormDraft | null>(null);
  const [isStudentPickerOpen, setIsStudentPickerOpen] = useState(false);
  const [studentPickerQuery, setStudentPickerQuery] = useState("");
  const [isSavingArchiveForm, setIsSavingArchiveForm] = useState(false);

  // Modal Inspeksi Detail Arsip & Konfirmasi Hapus (Satuan / Massal)
  const [selectedArchive, setSelectedArchive] = useState<ArchiveRow | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [isDeletingArchive, setIsDeletingArchive] = useState(false);

  // Modal Wizard Tutup Tahun Ajaran & Buat Arsip Massal
  const [isCloseYearModalOpen, setIsCloseYearModalOpen] = useState(false);
  const [archiveStartYear, setArchiveStartYear] = useState<number>(2026);
  const [alsoPromoteEligible, setAlsoPromoteEligible] =
    useState<boolean>(false);
  const [isArchiving, setIsArchiving] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        yearDropdownRef.current &&
        !yearDropdownRef.current.contains(e.target as Node)
      ) {
        setIsYearDropdownOpen(false);
      }
      if (
        schoolDropdownRef.current &&
        !schoolDropdownRef.current.contains(e.target as Node)
      ) {
        setIsSchoolDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsYearDropdownOpen(false);
        setIsSchoolDropdownOpen(false);
        setIsStudentPickerOpen(false);
        setSelectedArchive(null);
        if (!isSavingArchiveForm) setArchiveFormModal(null);
        if (!isSavingBulkYear) setIsBulkYearModalOpen(false);
        if (!isArchiving) setIsCloseYearModalOpen(false);
        if (!isDeletingArchive) setDeleteTarget(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isArchiving, isDeletingArchive, isSavingArchiveForm, isSavingBulkYear]);

  const fetchAllArchiveEcosystem = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      setFetchError(null);
      try {
        const [
          rulesRes,
          schoolsRes,
          classesRes,
          materialsRes,
          studentsRes,
          scRes,
          evalRes,
          refRes,
          metRes,
          progRes,
          pracRes,
          archRes,
        ] = await Promise.all([
          supabase
            .from("app_settings")
            .select("value")
            .eq("key", "academic_rules")
            .maybeSingle(),
          supabase
            .from("schools")
            .select("id, name, school_type")
            .order("name", { ascending: true }),
          supabase
            .from("classes")
            .select("id, school_id, name, grade_level")
            .order("grade_level", { ascending: true }),
          supabase
            .from("master_materials")
            .select("id, grade_level, unit_name"),
          supabase
            .from("user_profiles")
            .select("id, school_id, full_name, email, gender")
            .eq("role", "siswa")
            .order("full_name", { ascending: true }),
          supabase
            .from("student_classes")
            .select("student_id, class_id, joined_at")
            .order("joined_at", { ascending: false }),
          supabase
            .from("student_evaluation_scores")
            .select(
              "student_id, score, submitted_at, master_evaluations(type, title, grade_level)"
            )
            .order("submitted_at", { ascending: false }),
          supabase
            .from("student_reflections")
            .select("student_id, material_id, unit_name, score, grade"),
          supabase
            .from("student_physical_metrics")
            .select(
              "student_id, calculated_bmi, bmi_category, run_60m_score, pull_up_hang_score, sit_up_score, vertical_jump_score, endurance_run_score, total_tkji_score, tkji_category, field_status, is_remedial, measurement_date, created_at"
            )
            .order("measurement_date", { ascending: false })
            .order("created_at", { ascending: false }),
          supabase
            .from("student_programs")
            .select(
              "student_id, type, score_analisis, score_fitt, score_pemulihan, score_evaluasi, status, updated_at"
            )
            .order("updated_at", { ascending: false }),
          supabase
            .from("optional_practices")
            .select(
              "student_id, unit_name, slot_code, algorithm_id, rpe_level, duration_actual_min"
            ),
          supabase
            .from("legacy_archives")
            .select("*, user_profiles(full_name, email, gender)")
            .order("archived_at", { ascending: false }),
        ]);

        if (studentsRes.error) throw studentsRes.error;
        if (archRes.error) throw archRes.error;

        const parsedRules = normalizeAcademicRules(rulesRes.data?.value);
        setAcademicRules(parsedRules);
        const startYr = parseStartYear(parsedRules.default_academic_year);
        setArchiveStartYear(startYr);
        setBulkTargetStartYear(startYr);

        setSchools((schoolsRes.data as Array<Record<string, unknown>>) || []);
        setClassesList(
          (classesRes.data as Array<Record<string, unknown>>) || []
        );
        setMaterialsList(
          (materialsRes.data as Array<Record<string, unknown>>) || []
        );
        setStudents((studentsRes.data as Array<Record<string, unknown>>) || []);
        setStudentClasses((scRes.data as Array<Record<string, unknown>>) || []);
        setEvalScores((evalRes.data as Array<Record<string, unknown>>) || []);
        setReflections(
          ((refRes.data as Array<Record<string, unknown>>) || []).filter((r) =>
            isValidStudentReflectionUnit(String(r.unit_name || ""))
          )
        );
        setMetrics((metRes.data as Array<Record<string, unknown>>) || []);
        setPrograms((progRes.data as Array<Record<string, unknown>>) || []);
        setPractices((pracRes.data as Array<Record<string, unknown>>) || []);
        setArchives((archRes.data as ArchiveRow[]) || []);

        const nowStr = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowStr);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Data Arsip & Riset Diperbarui",
            `Pembaruan selesai pukul ${nowStr} WIB.`,
            "success"
          );
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Periksa koneksi internet lalu muat ulang.";
        setFetchError(msg);
        triggerDynamicIsland("Gagal Memuat Data Arsip", msg, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  useEffect(() => {
    fetchAllArchiveEcosystem(false);
  }, [fetchAllArchiveEcosystem]);

  // ========================================================================
  // KOMPILASI PROFIL SISWA UNTUK PENUTUPAN TAHUN AJARAN & DATASET RISET
  // ========================================================================
  const compiledStudents = useMemo(() => {
    const schoolById = new Map<string, Record<string, unknown>>();
    schools.forEach((s) => schoolById.set(String(s.id), s));

    const classById = new Map<string, Record<string, unknown>>();
    classesList.forEach((c) => classById.set(String(c.id), c));

    const materialGradeById = new Map<string, number>();
    const materialGradeByUnit = new Map<string, number>();
    materialsList.forEach((m) => {
      const g = Number(m.grade_level || 0);
      if (g > 0) {
        if (m.id) materialGradeById.set(String(m.id), g);
        const uKey = String(m.unit_name || "")
          .trim()
          .toLowerCase();
        if (uKey) materialGradeByUnit.set(uKey, g);
      }
    });

    const latestClassByStudent = new Map<string, Record<string, unknown>>();
    studentClasses.forEach((sc) => {
      const sId = String(sc.student_id || "");
      const cls = classById.get(String(sc.class_id || ""));
      if (sId && cls && !latestClassByStudent.has(sId)) {
        latestClassByStudent.set(sId, cls);
      }
    });

    const evalByStudent = new Map<
      string,
      { pre: number | null; post: number | null }
    >();
    evalScores.forEach((ev) => {
      const sId = String(ev.student_id || "");
      if (!sId) return;
      const cls = latestClassByStudent.get(sId);
      const studentGrade = Number(cls?.grade_level || 0);
      const meta = unwrapSingle(
        ev.master_evaluations as EvalJoin | EvalJoin[] | null | undefined
      );
      const evGrade = Number(meta?.grade_level || 0);
      if (studentGrade > 0 && evGrade > 0 && evGrade !== studentGrade) return;

      const scoreVal = Number(ev.score);
      if (!Number.isFinite(scoreVal)) return;

      const kind = classifyEvaluationType(meta?.type, meta?.title);
      const cur = evalByStudent.get(sId) || { pre: null, post: null };
      if (kind === "pretest" && cur.pre === null) {
        cur.pre = Math.round(scoreVal);
      } else if (kind === "posttest" && cur.post === null) {
        cur.post = Math.round(scoreVal);
      }
      evalByStudent.set(sId, cur);
    });

    const refByStudent = new Map<string, { sum: number; count: number }>();
    reflections.forEach((r) => {
      const sId = String(r.student_id || "");
      if (!sId) return;
      const cls = latestClassByStudent.get(sId);
      const studentGrade = Number(cls?.grade_level || 0);
      const matGrade =
        materialGradeById.get(String(r.material_id || "")) ??
        materialGradeByUnit.get(
          String(r.unit_name || "")
            .trim()
            .toLowerCase()
        ) ??
        0;
      if (studentGrade > 0 && matGrade > 0 && matGrade !== studentGrade) return;

      const val = resolveReflectionScore(
        r.score as number | string | null | undefined,
        r.grade as string | null | undefined
      );
      if (val === null) return;

      const cur = refByStudent.get(sId) || { sum: 0, count: 0 };
      cur.sum += val;
      cur.count += 1;
      refByStudent.set(sId, cur);
    });

    const latestMetricByStudent = new Map<string, Record<string, unknown>>();
    metrics.forEach((m) => {
      const sId = String(m.student_id || "");
      if (sId && !latestMetricByStudent.has(sId)) {
        latestMetricByStudent.set(sId, m);
      }
    });

    const bestProgramByStudent = new Map<string, number>();
    programs.forEach((p) => {
      const sId = String(p.student_id || "");
      if (!sId) return;
      const rawSum =
        (Number(p.score_analisis) || 0) +
        (Number(p.score_fitt) || 0) +
        (Number(p.score_pemulihan) || 0) +
        (Number(p.score_evaluasi) || 0);
      if (rawSum > 0) {
        const pct = Math.min(100, Math.round((rawSum / 16) * 100));
        const existing = bestProgramByStudent.get(sId) || 0;
        if (pct > existing) bestProgramByStudent.set(sId, pct);
      }
    });

    const fittPracticeByStudent = new Map<
      string,
      { slots: Set<string>; rpeSum: number; rpeCnt: number }
    >();
    practices.forEach((op) => {
      const sId = String(op.student_id || "");
      const cand = {
        slot_code: op.slot_code ? String(op.slot_code) : null,
        algorithm_id: op.algorithm_id ? String(op.algorithm_id) : null,
        unit_name: op.unit_name ? String(op.unit_name) : null,
      };
      if (!sId || !isFittWorkoutLog(cand)) return;

      const cur = fittPracticeByStudent.get(sId) || {
        slots: new Set<string>(),
        rpeSum: 0,
        rpeCnt: 0,
      };
      const slotKey =
        extractFittSlotCode(cand) ||
        String(op.unit_name || "")
          .trim()
          .toLowerCase();
      if (slotKey) cur.slots.add(slotKey);

      const rpe = Number(op.rpe_level);
      if (Number.isFinite(rpe) && rpe >= 1 && rpe <= 5) {
        cur.rpeSum += rpe;
        cur.rpeCnt += 1;
      }
      fittPracticeByStudent.set(sId, cur);
    });

    return students.map((st) => {
      const sId = String(st.id);
      const cls = latestClassByStudent.get(sId) || null;
      const schoolId = String(cls?.school_id || st.school_id || "");
      const sch = schoolById.get(schoolId) || null;
      const gradeLevel = Number(cls?.grade_level || 0);

      const ev = evalByStudent.get(sId) || { pre: null, post: null };
      const refObj = refByStudent.get(sId);
      const avgReflection =
        refObj && refObj.count > 0 ? Math.round(refObj.sum / refObj.count) : 0;

      const met = latestMetricByStudent.get(sId) || null;
      const tkjiScore = Number(met?.total_tkji_score || 0);
      const medicalHold = isMedicalHold(
        met?.field_status ? String(met.field_status) : null
      );
      const fittRubricPct = bestProgramByStudent.get(sId) || 0;

      const fittLog = fittPracticeByStudent.get(sId);
      const fittSessionsDone = fittLog ? Math.min(24, fittLog.slots.size) : 0;
      const avgRpe =
        fittLog && fittLog.rpeCnt > 0
          ? Number((fittLog.rpeSum / fittLog.rpeCnt).toFixed(1))
          : 0;

      const finalScore = computeCompositeFinalScore(
        {
          gradeLevel: gradeLevel || 10,
          preTestScore: ev.pre,
          postTestScore: ev.post,
          avgReflectionScore: avgReflection,
          fittRubricPct,
        },
        academicRules
      );

      const predicate = resolvePredicate(finalScore, academicRules);
      const nGain = computeNGain(ev.pre, ev.post);

      const promo = evaluatePromotionEligibility(
        {
          gradeLevel: gradeLevel || 10,
          finalScore,
          postTestScore: ev.post,
          totalTkjiScore: tkjiScore,
          isMedicalHold: medicalHold,
        },
        academicRules
      );

      return {
        id: sId,
        fullName: String(st.full_name || "Siswa"),
        email: String(st.email || ""),
        gender: String(st.gender || "-"),
        schoolId,
        schoolName: String(sch?.name || "Belum Terdaftar"),
        classId: cls?.id ? String(cls.id) : null,
        className: cls?.name
          ? cleanDisplayClassName(String(cls.name))
          : "Belum Masuk Kelas",
        gradeLevel,
        preScore: ev.pre,
        postScore: ev.post,
        nGain,
        avgReflection,
        fittRubricPct,
        finalScore,
        predicate,
        tkjiScore,
        tkjiCategory: String(met?.tkji_category || "-"),
        bmiScore: met?.calculated_bmi ? Number(met.calculated_bmi) : 0,
        bmiCategory: String(met?.bmi_category || "-"),
        pos1: Number(met?.run_60m_score || 0),
        pos2: Number(met?.pull_up_hang_score || 0),
        pos3: Number(met?.sit_up_score || 0),
        pos4: Number(met?.vertical_jump_score || 0),
        pos5: Number(met?.endurance_run_score || 0),
        medicalHold,
        fittSessionsDone,
        avgRpe,
        isEligible: promo.eligible,
        missingReasons: promo.missingReasons,
        promotionStatusLabel:
          promo.eligible && gradeLevel === 0 ? "Memenuhi Syarat" : promo.label,
      };
    });
  }, [
    schools,
    classesList,
    materialsList,
    students,
    studentClasses,
    evalScores,
    reflections,
    metrics,
    programs,
    practices,
    academicRules,
  ]);

  const filteredStudents = useMemo(() => {
    return compiledStudents.filter((s) => {
      if (selectedSchoolId !== "all" && s.schoolId !== selectedSchoolId) {
        return false;
      }
      if (selectedGrade !== "all" && s.gradeLevel !== selectedGrade) {
        return false;
      }
      if (eligibilityFilter === "eligible" && !s.isEligible) return false;
      if (eligibilityFilter === "pending" && s.isEligible) return false;
      if (!studentSearch.trim()) return true;
      const q = studentSearch.toLowerCase();
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q) ||
        s.schoolName.toLowerCase().includes(q)
      );
    });
  }, [
    compiledStudents,
    selectedSchoolId,
    selectedGrade,
    eligibilityFilter,
    studentSearch,
  ]);

  const researchMetrics = useMemo(() => {
    let preSum = 0;
    let preCnt = 0;
    let postSum = 0;
    let postCnt = 0;
    let gainSum = 0;
    let gainCnt = 0;
    let tkjiSum = 0;
    let tkjiCnt = 0;
    let rpeSum = 0;
    let rpeCnt = 0;
    let fittSessionsSum = 0;
    let eligibleCnt = 0;

    filteredStudents.forEach((s) => {
      if (s.isEligible) eligibleCnt += 1;
      if (s.preScore !== null) {
        preSum += s.preScore;
        preCnt += 1;
      }
      if (s.postScore !== null) {
        postSum += s.postScore;
        postCnt += 1;
      }
      if (s.nGain !== null) {
        gainSum += s.nGain;
        gainCnt += 1;
      }
      if (s.tkjiScore > 0) {
        tkjiSum += s.tkjiScore;
        tkjiCnt += 1;
      }
      if (s.avgRpe > 0) {
        rpeSum += s.avgRpe;
        rpeCnt += 1;
      }
      fittSessionsSum += s.fittSessionsDone;
    });

    const total = filteredStudents.length;
    return {
      total,
      eligibleCnt,
      eligiblePct: total > 0 ? Math.round((eligibleCnt / total) * 100) : 0,
      avgPre: preCnt > 0 ? Math.round(preSum / preCnt) : 0,
      avgPost: postCnt > 0 ? Math.round(postSum / postCnt) : 0,
      avgNGain: gainCnt > 0 ? Number((gainSum / gainCnt).toFixed(2)) : 0,
      avgTkji: tkjiCnt > 0 ? Number((tkjiSum / tkjiCnt).toFixed(1)) : 0,
      avgRpe: rpeCnt > 0 ? Number((rpeSum / rpeCnt).toFixed(1)) : 0,
      fittSessionsSum,
    };
  }, [filteredStudents]);

  const benchmarkRows = useMemo<BenchmarkEntityRow[]>(() => {
    const kkm = academicRules.kkm_cbt;

    const aggregateGroup = (
      id: string,
      name: string,
      subtitle: string,
      list: typeof compiledStudents,
      gradeLevel?: number | null,
      badgeText?: string
    ): BenchmarkEntityRow => {
      const preRows = list.filter((s) => s.preScore !== null);
      const postRows = list.filter((s) => s.postScore !== null);
      const kkmPassed = postRows.filter((s) => (s.postScore ?? 0) >= kkm).length;
      const tkjiRows = list.filter((s) => s.tkjiScore > 0);
      const g12Rows = list.filter((s) => s.gradeLevel === 12);

      const avgPre =
        preRows.length > 0
          ? Math.round(
              preRows.reduce((a, b) => a + (b.preScore || 0), 0) /
                preRows.length
            )
          : null;
      const avgPost =
        postRows.length > 0
          ? Math.round(
              postRows.reduce((a, b) => a + (b.postScore || 0), 0) /
                postRows.length
            )
          : null;
      const avgGain =
        avgPre !== null && avgPost !== null ? avgPost - avgPre : null;
      const avgTkji =
        tkjiRows.length > 0
          ? Number(
              (
                tkjiRows.reduce((a, b) => a + b.tkjiScore, 0) / tkjiRows.length
              ).toFixed(1)
            )
          : null;
      const fittPct =
        g12Rows.length > 0
          ? Math.round(
              g12Rows.reduce(
                (a, b) => a + Math.min(100, (b.fittSessionsDone / 24) * 100),
                0
              ) / g12Rows.length
            )
          : null;

      return {
        id,
        name,
        subtitle,
        gradeLevel,
        badgeText,
        studentCount: list.length,
        kkmPassPct:
          postRows.length > 0
            ? Math.round((kkmPassed / postRows.length) * 100)
            : 0,
        avgPreScore: avgPre,
        avgPostScore: avgPost,
        avgGain,
        avgTkjiScore: avgTkji,
        fittCompletionPct: fittPct,
      };
    };

    if (benchmarkScope === "schools") {
      return schools.map((sch) => {
        const list = compiledStudents.filter(
          (s) =>
            s.schoolId === String(sch.id) &&
            (selectedGrade === "all" || s.gradeLevel === selectedGrade)
        );
        return aggregateGroup(
          String(sch.id),
          String(sch.name),
          String(sch.school_type || "SMA"),
          list,
          null,
          String(sch.school_type || "SMA")
        );
      });
    }

    const schoolNameById = new Map<string, string>();
    schools.forEach((s) => schoolNameById.set(String(s.id), String(s.name)));

    return classesList
      .filter(
        (c) =>
          (selectedSchoolId === "all" ||
            String(c.school_id) === selectedSchoolId) &&
          (selectedGrade === "all" || Number(c.grade_level) === selectedGrade)
      )
      .map((cls) => {
        const list = compiledStudents.filter(
          (s) => s.classId === String(cls.id)
        );
        const schName =
          schoolNameById.get(String(cls.school_id || "")) || "Sekolah Mitra";
        return aggregateGroup(
          String(cls.id),
          cleanDisplayClassName(String(cls.name || "")),
          schName,
          list,
          Number(cls.grade_level || 10),
          `Kls ${cls.grade_level}`
        );
      });
  }, [
    benchmarkScope,
    schools,
    classesList,
    compiledStudents,
    selectedSchoolId,
    selectedGrade,
    academicRules.kkm_cbt,
  ]);

  // Brankas Arsip
  const uniqueArchiveYears = useMemo(() => {
    return Array.from(
      new Set(archives.map((a) => String(a.academic_year || "")).filter(Boolean))
    ).sort((a, b) => b.localeCompare(a));
  }, [archives]);

  const archiveYearStats = useMemo(() => {
    return uniqueArchiveYears.map((yr) => {
      const list = archives.filter((a) => a.academic_year === yr);
      let postSum = 0;
      let postCnt = 0;
      list.forEach((a) => {
        const obj = parseSummaryObject(a.summary_data);
        const pv = Number(obj.posttest_avg ?? obj.final_score);
        if (Number.isFinite(pv) && pv > 0) {
          postSum += pv;
          postCnt += 1;
        }
      });
      return {
        year: yr,
        count: list.length,
        avgScore: postCnt > 0 ? Math.round(postSum / postCnt) : 0,
      };
    });
  }, [archives, uniqueArchiveYears]);

  const filteredArchives = useMemo(() => {
    return archives.filter((a) => {
      if (filterArchiveYear !== "all" && a.academic_year !== filterArchiveYear) {
        return false;
      }
      if (!archiveSearch.trim()) return true;
      const q = archiveSearch.toLowerCase();
      const prof = unwrapSingle(a.user_profiles);
      const name = String(prof?.full_name || "").toLowerCase();
      const yr = String(a.academic_year || "").toLowerCase();
      const sum = JSON.stringify(
        parseSummaryObject(a.summary_data)
      ).toLowerCase();
      return name.includes(q) || yr.includes(q) || sum.includes(q);
    });
  }, [archives, filterArchiveYear, archiveSearch]);

  const archiveCoveragePct = useMemo(() => {
    if (compiledStudents.length === 0) return archives.length > 0 ? 100 : 0;
    const archivedIds = new Set(
      filteredArchives.map((a) => String(a.student_id || "")).filter(Boolean)
    );
    return Math.min(
      100,
      Math.round((archivedIds.size / compiledStudents.length) * 100)
    );
  }, [compiledStudents.length, filteredArchives, archives.length]);

  const pickerFilteredStudents = useMemo(() => {
    const q = studentPickerQuery.trim().toLowerCase();
    if (!q) return compiledStudents.slice(0, 40);
    return compiledStudents
      .filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.schoolName.toLowerCase().includes(q) ||
          s.className.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [compiledStudents, studentPickerQuery]);

  // ========================================================================
  // HANDLERS CRUD ARSIP MANUAL (CREATE / EDIT), BULK UPDATE, SINGLE ARCHIVE
  // ========================================================================
  const openCreateManualArchiveModal = () => {
    const firstSt = compiledStudents[0];
    setArchiveFormModal({
      id: null,
      student_id: firstSt?.id || "",
      academic_year: academicRules.default_academic_year,
      school_name: firstSt?.schoolName || "",
      class_name: firstSt?.className || "",
      grade_level: firstSt?.gradeLevel ? String(firstSt.gradeLevel) : "10",
      pretest_avg: firstSt?.preScore !== null && firstSt ? String(firstSt.preScore) : "",
      posttest_avg:
        firstSt?.postScore !== null && firstSt ? String(firstSt.postScore) : "",
      reflection_avg: firstSt ? String(firstSt.avgReflection) : "",
      final_score: firstSt ? String(firstSt.finalScore) : "",
      predicate: firstSt?.predicate || "Baik",
      promotion_status: firstSt?.promotionStatusLabel || "Layak Naik Kelas",
      tkji_score:
        firstSt && firstSt.tkjiScore > 0 ? `${firstSt.tkjiScore}/25` : "",
      tkji_category: firstSt?.tkjiCategory || "-",
      bmi_score: firstSt && firstSt.bmiScore > 0 ? String(firstSt.bmiScore) : "",
      bmi_category: firstSt?.bmiCategory || "-",
      medical_status: firstSt?.medicalHold ? "Tunda Medis" : "Normal",
    });
    setStudentPickerQuery("");
    setIsStudentPickerOpen(false);
  };

  const openEditArchiveModal = (row: ArchiveRow) => {
    const p = parseSummaryObject(row.summary_data);
    setArchiveFormModal({
      id: row.id,
      student_id: String(row.student_id || ""),
      academic_year: row.academic_year || academicRules.default_academic_year,
      school_name: toFieldStr(p.school_name),
      class_name: toFieldStr(p.class_name),
      grade_level: toFieldStr(p.grade_level),
      pretest_avg: toFieldStr(p.pretest_avg ?? p.pretest),
      posttest_avg: toFieldStr(p.posttest_avg ?? p.posttest),
      reflection_avg: toFieldStr(p.reflection_avg),
      final_score: toFieldStr(p.final_score),
      predicate: toFieldStr(p.predicate),
      promotion_status: toFieldStr(p.promotion_status),
      tkji_score: toFieldStr(p.tkji_score),
      tkji_category: toFieldStr(p.tkji_category ?? p.tkji, "-"),
      bmi_score: toFieldStr(p.bmi_score),
      bmi_category: toFieldStr(p.bmi_category, "-"),
      medical_status: toFieldStr(p.medical_status, "Normal"),
    });
    setStudentPickerQuery("");
    setIsStudentPickerOpen(false);
  };

  const handleSaveManualArchive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!archiveFormModal || isSavingArchiveForm) return;
    if (!archiveFormModal.student_id) {
      triggerDynamicIsland(
        "Siswa Belum Dipilih",
        "Pilih akun siswa pemilik arsip terlebih dahulu.",
        "error"
      );
      return;
    }
    if (!archiveFormModal.academic_year.trim()) {
      triggerDynamicIsland(
        "Tahun Ajaran Kosong",
        "Isi label tahun ajaran (contoh: 2026/2027).",
        "error"
      );
      return;
    }

    setIsSavingArchiveForm(true);
    try {
      const preNum =
        archiveFormModal.pretest_avg.trim() !== ""
          ? Number(archiveFormModal.pretest_avg)
          : null;
      const postNum =
        archiveFormModal.posttest_avg.trim() !== ""
          ? Number(archiveFormModal.posttest_avg)
          : null;
      const computedGain =
        preNum !== null &&
        postNum !== null &&
        Number.isFinite(preNum) &&
        Number.isFinite(postNum)
          ? computeNGain(preNum, postNum)
          : null;

      const summaryPayload: Record<string, unknown> = {
        school_name: archiveFormModal.school_name.trim() || "-",
        class_name: archiveFormModal.class_name.trim() || "-",
        grade_level: archiveFormModal.grade_level.trim() || "-",
        pretest_avg:
          preNum !== null && Number.isFinite(preNum) ? preNum : "-",
        posttest_avg:
          postNum !== null && Number.isFinite(postNum) ? postNum : "-",
        n_gain: computedGain ?? "-",
        reflection_avg:
          archiveFormModal.reflection_avg.trim() !== ""
            ? Number(archiveFormModal.reflection_avg) || 0
            : "-",
        final_score:
          archiveFormModal.final_score.trim() !== ""
            ? Number(archiveFormModal.final_score) || 0
            : "-",
        predicate: archiveFormModal.predicate.trim() || "-",
        promotion_status: archiveFormModal.promotion_status.trim() || "-",
        tkji_score: archiveFormModal.tkji_score.trim() || "-",
        tkji_category: archiveFormModal.tkji_category || "-",
        bmi_score: archiveFormModal.bmi_score.trim() || "-",
        bmi_category: archiveFormModal.bmi_category || "-",
        medical_status: archiveFormModal.medical_status.trim() || "Normal",
      };

      const nowIso = new Date().toISOString();

      if (archiveFormModal.id) {
        const { error } = await supabase
          .from("legacy_archives")
          .update({
            academic_year: archiveFormModal.academic_year.trim(),
            summary_data: summaryPayload,
            archived_at: nowIso,
          })
          .eq("id", archiveFormModal.id);
        if (error) throw error;

        if (selectedArchive?.id === archiveFormModal.id) {
          setSelectedArchive(null);
        }
        triggerDynamicIsland(
          "Rekaman Arsip Diperbarui",
          `Perubahan arsip TA ${archiveFormModal.academic_year.trim()} berhasil disimpan.`,
          "success"
        );
      } else {
        const { error } = await supabase.from("legacy_archives").insert([
          {
            student_id: archiveFormModal.student_id,
            academic_year: archiveFormModal.academic_year.trim(),
            summary_data: summaryPayload,
            archived_at: nowIso,
          },
        ]);
        if (error) throw error;

        triggerDynamicIsland(
          "Arsip Manual Ditambahkan",
          `Rekaman TA ${archiveFormModal.academic_year.trim()} masuk ke Brankas Arsip.`,
          "success"
        );
      }

      setArchiveFormModal(null);
      await fetchAllArchiveEcosystem(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal menyimpan rekaman arsip. Coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Arsip", msg, "error");
    } finally {
      setIsSavingArchiveForm(false);
    }
  };

  // Arsip 1 siswa cepat dari Tab Tutup Tahun
  const handleArchiveSingleStudent = async (
    s: (typeof compiledStudents)[number]
  ) => {
    if (archivingSingleId) return;
    setArchivingSingleId(s.id);
    const yearLabel = academicRules.default_academic_year;
    try {
      const existing = archives.find(
        (a) => a.academic_year === yearLabel && a.student_id === s.id
      );
      const summaryPayload = {
        school_name: s.schoolName,
        class_name: s.className,
        grade_level: s.gradeLevel || "-",
        pretest_avg: s.preScore ?? "-",
        posttest_avg: s.postScore ?? "-",
        n_gain: s.nGain ?? "-",
        reflection_avg: s.avgReflection,
        fitt_rubric_pct: s.gradeLevel === 12 ? s.fittRubricPct : "-",
        final_score: s.finalScore,
        predicate: s.predicate,
        promotion_status: s.promotionStatusLabel,
        tkji_score: s.tkjiScore > 0 ? `${s.tkjiScore}/25` : "-",
        tkji_category: s.tkjiCategory,
        bmi_score: s.bmiScore > 0 ? s.bmiScore : "-",
        bmi_category: s.bmiCategory,
        fitt_sessions_done:
          s.gradeLevel === 12 ? `${s.fittSessionsDone}/24` : "-",
        avg_rpe: s.avgRpe > 0 ? `${s.avgRpe}/5` : "-",
        medical_status: s.medicalHold ? "Tunda Medis" : "Normal",
      };
      const nowIso = new Date().toISOString();

      if (existing) {
        const { error } = await supabase
          .from("legacy_archives")
          .update({ summary_data: summaryPayload, archived_at: nowIso })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("legacy_archives").insert([
          {
            student_id: s.id,
            academic_year: yearLabel,
            summary_data: summaryPayload,
            archived_at: nowIso,
          },
        ]);
        if (error) throw error;
      }

      triggerDynamicIsland(
        "Rekaman Siswa Diarsipkan",
        `${s.fullName} berhasil disimpan ke Brankas TA ${yearLabel}.`,
        "success"
      );
      await fetchAllArchiveEcosystem(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengarsipkan siswa.";
      triggerDynamicIsland("Gagal Mengarsipkan", msg, "error");
    } finally {
      setArchivingSingleId(null);
    }
  };

  // Multi-Select Helpers & Bulk Update Year
  const toggleSelectArchiveId = (id: string) => {
    setSelectedArchiveIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllArchives = () => {
    const visibleIds = filteredArchives.map((a) => a.id);
    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedArchiveIds.includes(id));
    setSelectedArchiveIds(allSelected ? [] : visibleIds);
  };

  const handleSaveBulkYearUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedArchiveIds.length === 0 || isSavingBulkYear) return;
    const nextYear = `${bulkTargetStartYear}/${bulkTargetStartYear + 1}`;
    setIsSavingBulkYear(true);
    try {
      const { error } = await supabase
        .from("legacy_archives")
        .update({ academic_year: nextYear })
        .in("id", selectedArchiveIds);
      if (error) throw error;

      setIsBulkYearModalOpen(false);
      setSelectedArchiveIds([]);
      setIsSelectMode(false);
      setFilterArchiveYear(nextYear);
      triggerDynamicIsland(
        "Tahun Ajaran Massal Diperbarui",
        `${selectedArchiveIds.length} rekaman dipindahkan ke TA ${nextYear}.`,
        "success"
      );
      await fetchAllArchiveEcosystem(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengubah label tahun ajaran.";
      triggerDynamicIsland("Gagal Memperbarui Tahun", msg, "error");
    } finally {
      setIsSavingBulkYear(false);
    }
  };

  const handleExecuteCloseYearArchive = async () => {
    if (filteredStudents.length === 0 || isArchiving) return;
    const yearLabel = `${archiveStartYear}/${archiveStartYear + 1}`;
    setIsArchiving(true);

    try {
      const existingByStudent = new Map<string, string>();
      archives.forEach((a) => {
        if (a.academic_year === yearLabel && a.student_id) {
          existingByStudent.set(String(a.student_id), String(a.id));
        }
      });

      const nowIso = new Date().toISOString();
      const toInsert: Array<Record<string, unknown>> = [];
      const toUpdate: Array<{ id: string; payload: Record<string, unknown> }> =
        [];

      filteredStudents.forEach((s) => {
        const summaryPayload = {
          school_name: s.schoolName,
          class_name: s.className,
          grade_level: s.gradeLevel || "-",
          pretest_avg: s.preScore ?? "-",
          posttest_avg: s.postScore ?? "-",
          n_gain: s.nGain ?? "-",
          reflection_avg: s.avgReflection,
          fitt_rubric_pct: s.gradeLevel === 12 ? s.fittRubricPct : "-",
          final_score: s.finalScore,
          predicate: s.predicate,
          promotion_status: s.promotionStatusLabel,
          tkji_score: s.tkjiScore > 0 ? `${s.tkjiScore}/25` : "-",
          tkji_category: s.tkjiCategory,
          bmi_score: s.bmiScore > 0 ? s.bmiScore : "-",
          bmi_category: s.bmiCategory,
          fitt_sessions_done:
            s.gradeLevel === 12 ? `${s.fittSessionsDone}/24` : "-",
          avg_rpe: s.avgRpe > 0 ? `${s.avgRpe}/5` : "-",
          medical_status: s.medicalHold ? "Tunda Medis" : "Normal",
        };

        const existingId = existingByStudent.get(s.id);
        if (existingId) {
          toUpdate.push({
            id: existingId,
            payload: { summary_data: summaryPayload, archived_at: nowIso },
          });
        } else {
          toInsert.push({
            student_id: s.id,
            academic_year: yearLabel,
            summary_data: summaryPayload,
            archived_at: nowIso,
          });
        }
      });

      if (toInsert.length > 0) {
        const { error: insErr } = await supabase
          .from("legacy_archives")
          .insert(toInsert);
        if (insErr) throw insErr;
      }

      if (toUpdate.length > 0) {
        const updateResults = await Promise.all(
          toUpdate.map((u) =>
            supabase.from("legacy_archives").update(u.payload).eq("id", u.id)
          )
        );
        const failedUpdate = updateResults.find((r) => r.error);
        if (failedUpdate?.error) throw failedUpdate.error;
      }

      let promotedCount = 0;
      if (alsoPromoteEligible) {
        const eligibleStudents = filteredStudents.filter(
          (s) => s.isEligible && (s.gradeLevel === 10 || s.gradeLevel === 11)
        );
        for (const st of eligibleStudents) {
          const nextGrade = st.gradeLevel + 1;
          const targetClass = classesList.find(
            (c) =>
              String(c.school_id) === st.schoolId &&
              Number(c.grade_level) === nextGrade
          );
          if (targetClass) {
            const { error: promoErr } = await supabase
              .from("student_classes")
              .update({
                class_id: targetClass.id,
                joined_at: nowIso,
              })
              .eq("student_id", st.id);
            if (!promoErr) promotedCount += 1;
          }
        }
      }

      setIsCloseYearModalOpen(false);
      setAlsoPromoteEligible(false);
      setActiveTab("vault");
      setFilterArchiveYear(yearLabel);

      triggerDynamicIsland(
        `Arsip Tahun ${yearLabel} Tersimpan`,
        promotedCount > 0
          ? `${filteredStudents.length} rekaman diarsipkan dan ${promotedCount} dinaikkan ke kelas berikutnya.`
          : `${filteredStudents.length} rekaman berhasil disimpan ke Brankas Arsip.`,
        "success"
      );
      await fetchAllArchiveEcosystem(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Arsip", msg, "error");
    } finally {
      setIsArchiving(false);
    }
  };

  const handleConfirmDeleteArchive = async () => {
    if (!deleteTarget || isDeletingArchive) return;
    setIsDeletingArchive(true);
    try {
      if (deleteTarget.kind === "single") {
        const row = deleteTarget.item;
        const { error } = await supabase
          .from("legacy_archives")
          .delete()
          .eq("id", row.id);
        if (error) throw error;

        const prof = unwrapSingle(row.user_profiles);
        const sName = prof?.full_name || "Rekaman";
        if (selectedArchive?.id === row.id) setSelectedArchive(null);
        setSelectedArchiveIds((prev) => prev.filter((id) => id !== row.id));
        setDeleteTarget(null);
        triggerDynamicIsland(
          "Rekaman Arsip Dihapus",
          `Arsip milik ${sName} berhasil dihapus.`,
          "info"
        );
      } else {
        const ids = deleteTarget.ids;
        const { error } = await supabase
          .from("legacy_archives")
          .delete()
          .in("id", ids);
        if (error) throw error;

        setSelectedArchiveIds([]);
        setIsSelectMode(false);
        setDeleteTarget(null);
        triggerDynamicIsland(
          `${ids.length} Rekaman Arsip Dihapus`,
          "Seluruh arsip terpilih telah dihapus permanen.",
          "info"
        );
      }

      await fetchAllArchiveEcosystem(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menghapus Arsip", msg, "error");
    } finally {
      setIsDeletingArchive(false);
    }
  };

  const handleExportStudentResearchDataset = () => {
    if (filteredStudents.length === 0) {
      triggerDynamicIsland(
        "Data Kosong",
        "Tidak ada data pada pilihan filter saat ini.",
        "error"
      );
      return;
    }
    downloadCsvFile(
      `Dataset_Penelitian_EduFit_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        [
          "Nama",
          "Jenis Kelamin",
          "Sekolah",
          "Jenjang",
          "Kelas",
          "Pre-Test",
          "Post-Test",
          "Selisih (Post-Pre)",
          "N-Gain",
          "Rata Refleksi",
          "Nilai Rancangan FITT",
          "Pos 1 Lari 60m",
          "Pos 2 PullUp/Gantung",
          "Pos 3 Sit-Up",
          "Pos 4 Loncat Tegak",
          "Pos 5 Lari Jauh",
          "Total Skor TKJI",
          "Kategori TKJI",
          "Nilai IMT",
          "Kategori IMT",
          "Sesi FITT Selesai (/24)",
          "Rata Kelelahan (RPE)",
          "Status Medis",
          "Nilai Akhir",
          "Predikat",
          "Status Kelayakan",
        ],
        ...filteredStudents.map((s) => [
          s.fullName,
          s.gender,
          s.schoolName,
          s.gradeLevel || "-",
          s.className,
          s.preScore ?? "",
          s.postScore ?? "",
          s.preScore !== null && s.postScore !== null
            ? s.postScore - s.preScore
            : "",
          s.nGain ?? "",
          s.avgReflection,
          s.gradeLevel === 12 ? s.fittRubricPct : "",
          s.pos1 || "",
          s.pos2 || "",
          s.pos3 || "",
          s.pos4 || "",
          s.pos5 || "",
          s.tkjiScore || "",
          s.tkjiCategory,
          s.bmiScore || "",
          s.bmiCategory,
          s.gradeLevel === 12 ? s.fittSessionsDone : "",
          s.avgRpe || "",
          s.medicalHold ? "Tunda Medis" : "Normal",
          s.finalScore,
          s.predicate,
          s.promotionStatusLabel,
        ]),
      ]
    );
    triggerDynamicIsland(
      "Dataset Penelitian Diunduh",
      `${filteredStudents.length} baris data siap diolah di Excel atau SPSS.`,
      "success"
    );
  };

  const handleExportSchoolSummaryDataset = () => {
    if (schools.length === 0) {
      triggerDynamicIsland("Data Kosong", "Belum ada sekolah mitra.", "error");
      return;
    }
    downloadCsvFile(
      `Rekap_Penelitian_Per_Sekolah_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`,
      [
        [
          "Nama Sekolah",
          "Jenis",
          "Jumlah Sampel",
          "Rata Pre-Test",
          "Rata Post-Test",
          "Rata Nilai Akhir",
          "Rata Skor TKJI",
          "Memenuhi Syarat",
          "Persentase Ketuntasan (%)",
        ],
        ...schools.map((sch) => {
          const list = compiledStudents.filter(
            (s) => s.schoolId === String(sch.id)
          );
          const preList = list.filter((s) => s.preScore !== null);
          const postList = list.filter((s) => s.postScore !== null);
          const tkjiList = list.filter((s) => s.tkjiScore > 0);
          const elig = list.filter((s) => s.isEligible).length;
          return [
            String(sch.name || ""),
            String(sch.school_type || "SMA"),
            list.length,
            preList.length > 0
              ? Math.round(
                  preList.reduce((a, b) => a + (b.preScore || 0), 0) /
                    preList.length
                )
              : 0,
            postList.length > 0
              ? Math.round(
                  postList.reduce((a, b) => a + (b.postScore || 0), 0) /
                    postList.length
                )
              : 0,
            list.length > 0
              ? Math.round(
                  list.reduce((a, b) => a + b.finalScore, 0) / list.length
                )
              : 0,
            tkjiList.length > 0
              ? Number(
                  (
                    tkjiList.reduce((a, b) => a + b.tkjiScore, 0) /
                    tkjiList.length
                  ).toFixed(1)
                )
              : 0,
            elig,
            list.length > 0 ? Math.round((elig / list.length) * 100) : 0,
          ];
        }),
      ]
    );
    triggerDynamicIsland(
      "Rekap Per Sekolah Diunduh",
      `Ringkasan ${schools.length} sekolah mitra siap dibuka di Excel.`,
      "success"
    );
  };

  const handleExportVaultCSV = () => {
    if (filteredArchives.length === 0) {
      triggerDynamicIsland(
        "Brankas Kosong",
        "Belum ada rekaman arsip untuk diunduh.",
        "error"
      );
      return;
    }
    downloadCsvFile(
      `Brankas_Arsip_EduFit_${
        filterArchiveYear === "all"
          ? "Semua"
          : filterArchiveYear.replace("/", "-")
      }.csv`,
      [
        [
          "Tahun Ajaran",
          "Nama",
          "Sekolah",
          "Kelas",
          "Pre-Test",
          "Post-Test",
          "Nilai Akhir",
          "Predikat",
          "Kategori TKJI",
          "Status Kelulusan",
          "Tanggal Arsip",
        ],
        ...filteredArchives.map((row) => {
          const p = parseSummaryObject(row.summary_data);
          const prof = unwrapSingle(row.user_profiles);
          return [
            row.academic_year || "-",
            prof?.full_name || "Terarsip",
            p.school_name || "-",
            p.class_name || "-",
            p.pretest_avg ?? p.pretest ?? "-",
            p.posttest_avg ?? p.posttest ?? "-",
            p.final_score ?? "-",
            p.predicate ?? "-",
            p.tkji_category ?? p.tkji ?? "-",
            p.promotion_status ?? "-",
            row.archived_at
              ? new Date(row.archived_at).toLocaleDateString("id-ID")
              : "-",
          ];
        }),
      ]
    );
    triggerDynamicIsland(
      "Rekap Brankas Diunduh",
      `${filteredArchives.length} rekaman arsip siap dibuka di Excel.`,
      "success"
    );
  };

  if (!mounted) return null;

  const maxArchiveBar = Math.max(1, ...archiveYearStats.map((y) => y.count));
  const selectedSchoolObj =
    selectedSchoolId === "all"
      ? null
      : schools.find((s) => String(s.id) === selectedSchoolId) || null;

  const gaugeRadius = 50;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeDashOffset =
    gaugeCircumference -
    (Math.min(100, Math.max(0, archiveCoveragePct)) / 100) * gaugeCircumference;

  const pickedStudentForModal = archiveFormModal?.student_id
    ? compiledStudents.find((s) => s.id === archiveFormModal.student_id) || null
    : null;

  return (
    <div className="edufit-admin-theme w-full pt-1 pb-8 relative">
      <DynamicIsland
        alert={islandAlert}
        onDismiss={dismissDynamicIsland}
        onPause={pauseDynamicIsland}
        onResume={resumeDynamicIsland}
        role="admin"
      />

      {/* ====================================================================
          ZONA 1: COMMAND HEADER & 3 KPI UTAMA
         ==================================================================== */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-5 sm:gap-7 pb-6 mb-6 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium mb-3">
            <span className="inline-flex items-center rounded-full border border-[var(--ref-border-strong)] bg-[var(--ref-card-solid)]/80 px-3 py-1 text-[11px] font-medium">
              Penyimpanan &amp; Riset PJOK
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] px-3 py-1 text-[11px] text-[var(--ref-text-secondary)]">
              <Archive size={12.5} className="text-role-accent shrink-0" />
              <span>Tahun Ajaran {academicRules.default_academic_year}</span>
            </span>
            <button
              type="button"
              onClick={() => fetchAllArchiveEcosystem(true)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] hover:border-[var(--role-accent-solid)] px-3 py-1 text-[11px] font-medium text-role-accent edufit-tabular disabled:opacity-50 cursor-pointer transition-colors"
            >
              <RefreshCw
                size={11.5}
                className={isLoading ? "animate-spin" : ""}
              />
              <span>Muat Ulang {lastSyncTime ? `(${lastSyncTime})` : ""}</span>
            </button>
          </div>

          <h1 className="text-3xl min-[375px]:text-4xl sm:text-5xl font-medium tracking-[-0.035em] leading-[1.06] break-words">
            Arsip &amp;{" "}
            <span className="text-role-accent">Data Penelitian</span>
          </h1>

          {/* 3 TAB INTERNAL */}
          <div className="inline-grid grid-cols-3 gap-1 p-1 rounded-full mt-4 edufit-surface-subtle w-full sm:w-auto">
            {(
              [
                {
                  key: "vault",
                  label: `Arsip (${archives.length})`,
                  icon: Archive,
                },
                {
                  key: "promotion",
                  label: "Tutup Tahun",
                  icon: GraduationCap,
                },
                {
                  key: "research",
                  label: "Data Riset",
                  icon: FileSpreadsheet,
                },
              ] as const
            ).map((t) => {
              const IconT = t.icon;
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`px-3 sm:px-4 py-2 rounded-full text-[11px] sm:text-xs font-medium transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 truncate ${
                    active
                      ? "seg-btn-active font-semibold shadow-sm"
                      : "seg-btn-idle"
                  }`}
                >
                  <IconT
                    size={13}
                    className="shrink-0 hidden min-[425px]:block"
                  />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 min-[375px]:gap-5 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-role-accent">
              {isLoading ? "—" : archives.length}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-65 mt-2 truncate">
              Terarsip
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-[#c76d45] dark:text-[#df865e]">
              {isLoading ? "—" : uniqueArchiveYears.length}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2 truncate">
              Angkatan
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none">
              {isLoading ? "—" : `${researchMetrics.eligiblePct}%`}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2 truncate">
              Layak Naik
            </div>
          </div>
        </div>
      </motion.div>

      {/* ERROR STATE INLINE */}
      {fetchError && (
        <div
          role="alert"
          className="mb-6 p-4 sm:p-5 rounded-[22px] badge-tint-rose flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-20"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold">
                Data Arsip Gagal Dimuat
              </p>
              <p className="text-xs opacity-85 mt-0.5 break-words">
                {fetchError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchAllArchiveEcosystem(true)}
            className="h-10 px-4 rounded-full text-xs font-semibold bg-[#be3a34] hover:bg-[#9b2822] text-white inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer edufit-tactile"
          >
            <RefreshCw size={13.5} /> Coba Lagi
          </button>
        </div>
      )}

      {/* ====================================================================
          ZONA 2: 4 BAR TELEMETRI ASIMETRIS (SIGNATURE RALLYO PALETTE)
         ==================================================================== */}
      <motion.div
        {...staggerReveal(1)}
        className="grid grid-cols-1 min-[425px]:grid-cols-2 lg:grid-cols-12 gap-4 items-end mb-6 relative z-10"
      >
        <div className="lg:col-span-3 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Tahun Ajaran Aktif</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              KKM {academicRules.kkm_cbt}
            </span>
          </div>
          <div className="min-h-[58px] py-3 px-4 sm:px-5 flex items-center justify-between gap-2 telemetry-bar-primary">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight truncate">
              {academicRules.default_academic_year}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/12 text-[11px] font-medium text-[#f6c8a8] shrink-0">
              Aktif
            </span>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Syarat Kenaikan</span>
            <span className="edufit-tabular text-[#c76d45] dark:text-[#df865e] font-semibold shrink-0">
              Video 0%
            </span>
          </div>
          <div
            style={SWOOSH_BG_STYLE}
            className="min-h-[58px] py-3 px-4 sm:px-5 rounded-[20px] bg-[#c76d45] text-white flex items-center justify-between gap-2 shadow-sm"
          >
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight">
              &ge; {academicRules.promotion_rules.min_final_score}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-black/25 border border-white/25 text-[11px] font-medium shrink-0">
              Nilai Akhir
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Rekaman Brankas Arsip</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              {uniqueArchiveYears.length} Tahun Ajaran
            </span>
          </div>
          <div className="min-h-[58px] py-3 px-4 sm:px-5 relative overflow-hidden flex items-center justify-between gap-2 telemetry-bar-striped">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight relative z-10">
              {isLoading ? "—" : `${archives.length} Rekaman`}
            </span>
            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#2c705c] text-white relative z-10 shrink-0">
              Siap Ekspor
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab("research")}
          className="lg:col-span-2 space-y-1.5 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Dataset SPSS</span>
            <span className="text-role-accent font-semibold shrink-0">CSV</span>
          </div>
          <div className="min-h-[58px] py-3 pl-4 pr-3 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px]">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight">
              {isLoading ? "—" : researchMetrics.total}
            </span>
            <span className="w-8 h-8 rounded-full bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] group-hover:bg-[#2c705c] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
              <FileSpreadsheet size={14} />
            </span>
          </div>
        </button>
      </motion.div>

      {/* ====================================================================
          TAB 1: BRANKAS ARSIP (TRIO BENTO + FULL CRUD + BULK ACTIONS)
         ==================================================================== */}
      {activeTab === "vault" && (
        <div className="space-y-6 relative z-10">
          <div
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 items-stretch"
            ref={yearDropdownRef}
          >
            {/* BENTO 1: SARING TAHUN AJARAN & AKSI */}
            <motion.section
              {...staggerReveal(2)}
              className="xl:col-span-4 edufit-card-primary p-5 sm:p-6 flex flex-col justify-between gap-5 overflow-visible min-w-0"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs font-medium">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] text-[11px]">
                    <SlidersHorizontal size={12.5} className="text-role-accent" />
                    <span>Saring Tahun Ajaran</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleExportVaultCSV}
                    disabled={isLoading || filteredArchives.length === 0}
                    className="px-3 py-1 rounded-full text-[11px] font-medium badge-tint-role inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 edufit-tactile"
                  >
                    <Download size={12} /> Unduh CSV
                  </button>
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em]">
                    Brankas Arsip Tahunan
                  </h2>
                  <p className="text-xs sm:text-[13px] opacity-65 mt-1 leading-relaxed">
                    Kelola rekaman permanen per tahun ajaran—tambah arsip manual,
                    koreksi nilai, atau tutup tahun massal.
                  </p>
                </div>

                <div className="relative">
                  <button
                    type="button"
                    aria-expanded={isYearDropdownOpen}
                    onClick={() => setIsYearDropdownOpen(!isYearDropdownOpen)}
                    className={`w-full py-2.5 text-sm sm:text-base font-medium cursor-pointer flex justify-between items-center gap-2 text-left edufit-underline-select ${
                      isYearDropdownOpen ? "edufit-underline-select-active" : ""
                    }`}
                  >
                    <span className="truncate">
                      {filterArchiveYear === "all"
                        ? `Semua Tahun Ajaran (${archives.length})`
                        : `Tahun Ajaran ${filterArchiveYear}`}
                    </span>
                    <ChevronDown
                      size={17}
                      className={`transition-transform opacity-60 shrink-0 ${
                        isYearDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {isYearDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.98 }}
                        transition={{ duration: 0.18, ease: MOBILE_FLUID_EASE }}
                        className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden max-h-52 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setFilterArchiveYear("all");
                            setIsYearDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                            filterArchiveYear === "all"
                              ? "text-role-accent font-semibold"
                              : ""
                          }`}
                        >
                          Semua Tahun Ajaran ({archives.length})
                        </button>
                        {uniqueArchiveYears.map((yr) => (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => {
                              setFilterArchiveYear(yr);
                              setIsYearDropdownOpen(false);
                            }}
                            className={`w-full text-left px-4 py-2.5 text-xs edufit-tabular cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                              filterArchiveYear === yr
                                ? "text-role-accent font-semibold"
                                : ""
                            }`}
                          >
                            Tahun Ajaran {yr}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="grid grid-cols-1 min-[375px]:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={openCreateManualArchiveModal}
                  className="group h-11 pl-4 pr-1.5 rounded-full text-xs font-medium btn-forest-contrast inline-flex items-center justify-between gap-2 cursor-pointer edufit-tactile"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Plus size={14} strokeWidth={2.3} className="shrink-0" />
                    <span className="truncate">Arsip Manual</span>
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white text-[#111111] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12">
                    <ArrowUpRight size={13} strokeWidth={2.1} />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("promotion")}
                  className="group h-11 pl-4 pr-1.5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center justify-between gap-2 cursor-pointer edufit-tactile"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Archive size={13.5} className="shrink-0" />
                    <span className="truncate">Tutup Tahun</span>
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white text-[#2c705c] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12">
                    <ArrowUpRight size={13} strokeWidth={2.1} />
                  </span>
                </button>
              </div>
            </motion.section>

            {/* BENTO 2: SEBARAN ARSIP PER ANGKATAN */}
            <motion.section
              {...staggerReveal(3)}
              className="xl:col-span-4 edufit-card-secondary p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] text-[11px] font-medium min-w-0">
                  <BarChart3 size={13} className="text-[#c76d45] shrink-0" />
                  <span className="truncate">Sebaran per Angkatan</span>
                </div>
                {filterArchiveYear !== "all" && (
                  <button
                    type="button"
                    onClick={() => setFilterArchiveYear("all")}
                    className="px-2.5 py-1 rounded-full text-[11px] font-medium badge-tint-rose cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="flex items-baseline gap-2.5">
                <span className="text-4xl font-medium edufit-tabular tracking-[-0.035em] leading-none">
                  {isLoading ? "—" : filteredArchives.length}
                </span>
                <span className="text-xs sm:text-sm font-medium opacity-65">
                  {filterArchiveYear === "all"
                    ? "Total Rekaman Arsip"
                    : `Arsip TA ${filterArchiveYear}`}
                </span>
              </div>

              <div className="edufit-card-primary !rounded-[20px] p-4 h-44 overflow-x-auto no-scrollbar">
                {isLoading ? (
                  <div className="grid grid-cols-3 gap-4 items-end h-full px-3">
                    {[0, 1, 2].map((idx) => (
                      <div
                        key={idx}
                        className="h-24 rounded-full bg-[var(--ref-card-subtle)] animate-pulse mx-auto w-7"
                      />
                    ))}
                  </div>
                ) : archiveYearStats.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs opacity-60 text-center px-3">
                    Belum ada arsip tersimpan. Gunakan tombol Arsip Manual atau
                    tab Tutup Tahun.
                  </div>
                ) : (
                  <div
                    className="grid gap-3 items-end h-full"
                    style={{
                      gridTemplateColumns: `repeat(${archiveYearStats.length}, minmax(56px, 1fr))`,
                    }}
                  >
                    {archiveYearStats.map((yr) => {
                      const pct = Math.max(
                        20,
                        Math.round((yr.count / maxArchiveBar) * 100)
                      );
                      const isSel = filterArchiveYear === yr.year;
                      const isDimmed = filterArchiveYear !== "all" && !isSel;

                      return (
                        <button
                          key={yr.year}
                          type="button"
                          onClick={() =>
                            setFilterArchiveYear(isSel ? "all" : yr.year)
                          }
                          className="flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer group focus:outline-none min-w-0"
                          title={`TA ${yr.year}: ${yr.count} rekaman · Rata nilai ${yr.avgScore}%`}
                        >
                          <span
                            className={`text-xs font-semibold edufit-tabular transition-opacity ${
                              isDimmed
                                ? "opacity-40"
                                : isSel
                                ? "text-[#c76d45] dark:text-[#df865e]"
                                : "opacity-80"
                            }`}
                          >
                            {yr.count}
                          </span>
                          <div className="w-7 flex-1 rounded-full chart-track-pill flex items-end overflow-hidden p-0.5">
                            <motion.div
                              initial={false}
                              animate={{
                                height: `${pct}%`,
                                opacity: isDimmed ? 0.35 : 1,
                              }}
                              transition={{
                                duration: prefersReduced ? 0 : 0.45,
                                ease: MOBILE_FLUID_EASE,
                              }}
                              className={`w-full rounded-full transition-colors ${
                                isSel
                                  ? "bg-[#c76d45]"
                                  : "bg-[#2c705c] group-hover:bg-[#c76d45]"
                              }`}
                            />
                          </div>
                          <span
                            className={`text-[10.5px] font-medium edufit-tabular truncate max-w-full ${
                              isSel
                                ? "text-[#c76d45] dark:text-[#df865e] font-semibold"
                                : "opacity-70"
                            }`}
                          >
                            {yr.year}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.section>

            {/* BENTO 3: CAKUPAN ARSIP (WARM RADIAL DIAL) */}
            <motion.section
              {...staggerReveal(4)}
              className="md:col-span-2 xl:col-span-4 edufit-card-primary p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] text-[11px] font-medium min-w-0">
                  <Activity size={13} className="text-role-accent shrink-0" />
                  <span className="truncate">Cakupan Arsip</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium badge-tint-role edufit-tabular shrink-0">
                  {uniqueArchiveYears.length} Angkatan
                </span>
              </div>

              <div className="flex flex-col items-center justify-center py-2">
                <div className="relative flex items-center justify-center">
                  <svg
                    className="w-32 h-32 sm:w-36 sm:h-36 -rotate-90"
                    viewBox="0 0 128 128"
                  >
                    <defs>
                      <linearGradient
                        id="arsipDialWarm"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor="#F17C42" />
                        <stop offset="65%" stopColor="#C76D45" />
                        <stop offset="100%" stopColor="#F6C8A8" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="64"
                      cy="64"
                      r={gaugeRadius}
                      fill="none"
                      strokeWidth="10"
                      className="gauge-circle-track"
                    />
                    <motion.circle
                      cx="64"
                      cy="64"
                      r={gaugeRadius}
                      fill="none"
                      strokeWidth="10"
                      strokeLinecap="round"
                      stroke="url(#arsipDialWarm)"
                      strokeDasharray={gaugeCircumference}
                      initial={false}
                      animate={{
                        strokeDashoffset: isLoading
                          ? gaugeCircumference
                          : gaugeDashOffset,
                      }}
                      transition={{
                        duration: prefersReduced ? 0 : 0.65,
                        ease: MOBILE_FLUID_EASE,
                      }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl sm:text-3xl font-medium edufit-tabular tracking-tight leading-none">
                      {isLoading ? "—" : `${archiveCoveragePct}%`}
                    </span>
                    <span className="text-[10px] opacity-60 mt-1">
                      Terarsip
                    </span>
                  </div>
                </div>

                <p className="text-xs opacity-65 text-center mt-2">
                  Persentase rekaman tersimpan pada pilihan tahun ajaran aktif
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-hairline text-center text-xs edufit-tabular">
                <div>
                  <span className="font-semibold block">
                    {isLoading ? "—" : filteredArchives.length}
                  </span>
                  <span className="text-[11px] opacity-60">Rekaman</span>
                </div>
                <div>
                  <span className="font-semibold block text-role-accent">
                    {isLoading ? "—" : uniqueArchiveYears.length}
                  </span>
                  <span className="text-[11px] opacity-60">Angkatan</span>
                </div>
                <div>
                  <span className="font-semibold block">
                    {isLoading ? "—" : schools.length}
                  </span>
                  <span className="text-[11px] opacity-60">Sekolah</span>
                </div>
              </div>
            </motion.section>
          </div>

          {/* TABEL REKAMAN ARSIP + MODE PILIH MASSAL */}
          <motion.section
            {...staggerReveal(5)}
            className="edufit-card-primary p-5 sm:p-6 space-y-4 overflow-hidden"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-hairline">
              <div>
                <span className="text-xs font-semibold text-role-accent block">
                  Manajemen Brankas Permanen
                </span>
                <h3 className="text-lg sm:text-xl font-medium tracking-[-0.02em]">
                  Rekaman Arsip Tersimpan ({filteredArchives.length})
                </h3>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1 sm:w-64">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
                  <input
                    type="text"
                    value={archiveSearch}
                    onChange={(e) => setArchiveSearch(e.target.value)}
                    placeholder="Cari nama, sekolah, atau tahun..."
                    className="w-full pl-10 pr-8 py-2.5 rounded-full text-xs font-medium outline-none edufit-surface-subtle"
                  />
                  {archiveSearch && (
                    <button
                      type="button"
                      onClick={() => setArchiveSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsSelectMode((prev) => {
                      const next = !prev;
                      if (!next) setSelectedArchiveIds([]);
                      return next;
                    });
                  }}
                  className={`h-10 px-4 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer edufit-tactile ${
                    isSelectMode
                      ? "bg-[var(--role-panel-bg)] text-[var(--role-panel-text)]"
                      : "edufit-surface-subtle"
                  }`}
                >
                  <CheckSquare size={14} />
                  <span>{isSelectMode ? "Selesai Pilih" : "Pilih Massal"}</span>
                </button>

                <button
                  type="button"
                  onClick={openCreateManualArchiveModal}
                  className="h-10 px-4 rounded-full text-xs font-medium btn-role-primary inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 edufit-tactile"
                >
                  <Plus size={14} /> Tambah Arsip
                </button>
              </div>
            </div>

            {/* BULK ACTION BAR BRANKAS ARSIP */}
            <AnimatePresence>
              {isSelectMode && (
                <motion.div
                  initial={
                    prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="p-3.5 rounded-[18px] telemetry-bar-primary flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleToggleSelectAllArchives}
                      className="px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                    >
                      {selectedArchiveIds.length === filteredArchives.length &&
                      filteredArchives.length > 0
                        ? "Batal Semua"
                        : `Pilih Semua (${filteredArchives.length})`}
                    </button>
                    <span className="text-xs font-medium text-[#f6c8a8] edufit-tabular">
                      {selectedArchiveIds.length} arsip dipilih
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={selectedArchiveIds.length === 0}
                      onClick={() => setIsBulkYearModalOpen(true)}
                      className="h-9 px-4 rounded-full bg-[#2c705c] hover:brightness-110 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <Calendar size={13} />
                      <span>Ubah Tahun ({selectedArchiveIds.length})</span>
                    </button>

                    <button
                      type="button"
                      disabled={selectedArchiveIds.length === 0}
                      onClick={() =>
                        setDeleteTarget({
                          kind: "bulk",
                          ids: [...selectedArchiveIds],
                        })
                      }
                      className="h-9 px-4 rounded-full bg-[#be3a34] hover:bg-[#9b2822] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <Trash2 size={13} />
                      <span>Hapus ({selectedArchiveIds.length})</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse whitespace-nowrap">
                <thead>
                  <tr className="border-b border-hairline text-[11px] font-semibold opacity-60">
                    {isSelectMode && <th className="py-3 px-2 w-9" />}
                    <th className="py-3 px-3">Tahun Ajaran</th>
                    <th className="py-3 px-3">Identitas</th>
                    <th className="py-3 px-3">Ringkasan Capaian</th>
                    <th className="py-3 px-3">Tanggal Arsip</th>
                    <th className="py-3 px-3 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="text-xs sm:text-sm">
                  {isLoading ? (
                    <tr>
                      <td
                        colSpan={isSelectMode ? 6 : 5}
                        className="py-12 text-center opacity-60 animate-pulse"
                      >
                        Memuat rekaman arsip...
                      </td>
                    </tr>
                  ) : filteredArchives.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isSelectMode ? 6 : 5}
                        className="py-12 text-center opacity-60 text-sm"
                      >
                        Belum ada data arsip pada pilihan tahun ini.
                      </td>
                    </tr>
                  ) : (
                    filteredArchives.map((row) => {
                      const p = parseSummaryObject(row.summary_data);
                      const prof = unwrapSingle(row.user_profiles);
                      const pre = String(p.pretest_avg ?? p.pretest ?? "—");
                      const post = String(p.posttest_avg ?? p.posttest ?? "—");
                      const fin = String(p.final_score ?? "—");
                      const tkji = String(p.tkji_category ?? p.tkji ?? "—");
                      const isSelected = selectedArchiveIds.includes(row.id);

                      return (
                        <tr
                          key={row.id}
                          onClick={() => {
                            if (isSelectMode) toggleSelectArchiveId(row.id);
                          }}
                          className={`border-b border-hairline transition-colors ${
                            isSelectMode ? "cursor-pointer" : ""
                          } ${
                            isSelected
                              ? "crex-table-row-selected"
                              : "hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                          }`}
                        >
                          {isSelectMode && (
                            <td className="py-3.5 px-2">
                              <span
                                className={`w-6 h-6 rounded-full inline-flex items-center justify-center ${
                                  isSelected
                                    ? "bg-[#2c705c] text-white"
                                    : "edufit-surface-subtle opacity-70"
                                }`}
                              >
                                {isSelected ? (
                                  <Check size={12.5} strokeWidth={2.6} />
                                ) : (
                                  <Square size={11.5} />
                                )}
                              </span>
                            </td>
                          )}
                          <td className="py-3.5 px-3 edufit-tabular font-semibold text-role-accent">
                            {row.academic_year}
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="font-medium">
                              {prof?.full_name || "Rekaman Terarsip"}
                            </div>
                            <div className="text-[11px] opacity-60">
                              {String(p.school_name || prof?.email || "—")}
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] edufit-tabular">
                              <span className="px-2.5 py-0.5 rounded-full badge-tint-sky">
                                Pre {pre} &rarr; Post {post}
                              </span>
                              {fin !== "—" && (
                                <span className="px-2.5 py-0.5 rounded-full badge-tint-role font-semibold">
                                  Akhir: {fin}
                                </span>
                              )}
                              <span className="px-2.5 py-0.5 rounded-full edufit-surface-subtle">
                                TKJI: {tkji}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-xs edufit-tabular opacity-70">
                            {row.archived_at
                              ? new Date(row.archived_at).toLocaleDateString(
                                  "id-ID",
                                  {
                                    year: "numeric",
                                    month: "short",
                                    day: "numeric",
                                  }
                                )
                              : "—"}
                          </td>
                          <td
                            className="py-3.5 px-3 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedArchive(row)}
                                className="px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1 cursor-pointer edufit-surface-subtle edufit-tactile"
                                title="Lihat Rincian"
                              >
                                <Eye size={13} /> Rincian
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditArchiveModal(row)}
                                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle edufit-tactile"
                                title="Ubah Rekaman Arsip"
                              >
                                <Edit3 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({ kind: "single", item: row })
                                }
                                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose edufit-tactile"
                                title="Hapus Arsip"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </motion.section>
        </div>
      )}

      {/* ====================================================================
          TAB 2: TUTUP TAHUN AJARAN & KENAIKAN KELAS (MASSAL + SATUAN)
         ==================================================================== */}
      {activeTab === "promotion" && (
        <div className="space-y-5 relative z-10">
          <motion.section
            {...staggerReveal(2)}
            ref={schoolDropdownRef}
            className="edufit-card-primary p-5 sm:p-6 space-y-4 overflow-visible"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
              <div>
                <span className="text-xs font-semibold text-role-accent block">
                  Standar Kelayakan Aktif: Nilai Akhir &ge;{" "}
                  {academicRules.promotion_rules.min_final_score} (Refleksi
                  100/85/70/55 · Video 0%)
                </span>
                <h2 className="text-lg sm:text-xl font-medium tracking-[-0.02em] mt-0.5">
                  Penutupan Tahun Ajaran &amp; Arsip Massal (
                  {filteredStudents.length} Rekaman)
                </h2>
              </div>

              <button
                type="button"
                disabled={filteredStudents.length === 0}
                onClick={() => setIsCloseYearModalOpen(true)}
                className="group h-11 pl-5 pr-1.5 text-xs font-medium flex items-center justify-between sm:justify-center gap-3 cursor-pointer shadow-sm btn-role-primary disabled:opacity-45 shrink-0 edufit-tactile"
              >
                <span className="inline-flex items-center gap-2">
                  <Archive size={14.5} />
                  <span>
                    Arsipkan Massal ({filteredStudents.length})
                  </span>
                </span>
                <span className="w-8 h-8 rounded-full bg-white text-[#2c705c] flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
                  <ArrowUpRight size={14} strokeWidth={2.1} />
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-3 border-t border-hairline">
              {/* Dropdown Sekolah Kustom */}
              <div className="md:col-span-3 relative">
                <button
                  type="button"
                  aria-expanded={isSchoolDropdownOpen}
                  onClick={() => setIsSchoolDropdownOpen(!isSchoolDropdownOpen)}
                  className="w-full h-10 px-3.5 rounded-full text-xs font-medium flex items-center justify-between gap-2 edufit-surface-subtle cursor-pointer"
                >
                  <span className="truncate">
                    {selectedSchoolObj
                      ? String(selectedSchoolObj.name)
                      : `Semua Sekolah (${schools.length})`}
                  </span>
                  <ChevronDown
                    size={15}
                    className={`transition-transform opacity-60 shrink-0 ${
                      isSchoolDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {isSchoolDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: MOBILE_FLUID_EASE }}
                      className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden max-h-56 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSchoolId("all");
                          setIsSchoolDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                          selectedSchoolId === "all"
                            ? "text-role-accent font-semibold"
                            : ""
                        }`}
                      >
                        Semua Sekolah ({schools.length})
                      </button>
                      {schools.map((sch) => (
                        <button
                          key={String(sch.id)}
                          type="button"
                          onClick={() => {
                            setSelectedSchoolId(String(sch.id));
                            setIsSchoolDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 truncate ${
                            selectedSchoolId === String(sch.id)
                              ? "text-role-accent font-semibold"
                              : ""
                          }`}
                        >
                          {String(sch.name)}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="md:col-span-4 grid grid-cols-4 gap-1 p-1 rounded-full edufit-surface-subtle">
                {(
                  [
                    { val: "all", label: "Semua" },
                    { val: 10, label: "Kls 10" },
                    { val: 11, label: "Kls 11" },
                    { val: 12, label: "Kls 12" },
                  ] as const
                ).map((g) => (
                  <button
                    key={String(g.val)}
                    type="button"
                    onClick={() => setSelectedGrade(g.val)}
                    className={`py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                      selectedGrade === g.val
                        ? "seg-btn-active font-semibold shadow-2xs"
                        : "seg-btn-idle"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <div className="md:col-span-3 grid grid-cols-3 gap-1 p-1 rounded-full edufit-surface-subtle">
                {(
                  [
                    { val: "all", label: "Semua" },
                    { val: "eligible", label: "Layak" },
                    { val: "pending", label: "Belum" },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.val}
                    type="button"
                    onClick={() => setEligibilityFilter(st.val)}
                    className={`py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                      eligibilityFilter === st.val
                        ? "seg-btn-active font-semibold shadow-2xs"
                        : "seg-btn-idle"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <div className="md:col-span-2 relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 opacity-50" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Cari nama..."
                  className="w-full h-10 pl-9 pr-7 rounded-full text-xs font-medium outline-none edufit-surface-subtle"
                />
                {studentSearch && (
                  <button
                    type="button"
                    onClick={() => setStudentSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
          </motion.section>

          <motion.section
            {...staggerReveal(3)}
            className="edufit-card-primary p-5 sm:p-6 overflow-hidden"
          >
            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse whitespace-nowrap">
                <thead>
                  <tr className="border-b border-hairline text-[11px] font-semibold opacity-60">
                    <th className="py-3 px-3">Nama &amp; Kelas</th>
                    <th className="py-3 px-3 text-center">Pre &rarr; Post</th>
                    <th className="py-3 px-3 text-center">Refleksi</th>
                    <th className="py-3 px-3 text-center">Fisik / FITT</th>
                    <th className="py-3 px-3 text-center">Nilai Akhir</th>
                    <th className="py-3 px-3 text-right">Status &amp; Aksi</th>
                  </tr>
                </thead>
                <tbody className="text-xs sm:text-sm">
                  {isLoading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-12 text-center opacity-60 animate-pulse"
                      >
                        Menghitung kelayakan kenaikan kelas...
                      </td>
                    </tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-12 text-center opacity-60 text-sm"
                      >
                        Tidak ada data yang sesuai dengan pilihan saringan.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s) => (
                      <tr
                        key={s.id}
                        className="border-b border-hairline hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      >
                        <td className="py-3.5 px-3">
                          <div className="font-medium">{s.fullName}</div>
                          <div className="text-[11px] opacity-65">
                            {s.schoolName} · {s.className}
                            {s.gradeLevel > 0 ? ` (Kls ${s.gradeLevel})` : ""}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-center edufit-tabular">
                          <span>{s.preScore ?? "—"}</span>
                          <span className="opacity-45 mx-1">&rarr;</span>
                          <strong className="text-role-accent">
                            {s.postScore ?? "—"}
                          </strong>
                        </td>
                        <td className="py-3.5 px-3 text-center edufit-tabular">
                          {s.avgReflection}%
                        </td>
                        <td className="py-3.5 px-3 text-center text-xs">
                          {s.gradeLevel === 12 ? (
                            s.medicalHold ? (
                              <span className="px-2.5 py-0.5 rounded-full badge-tint-amber font-medium">
                                Tunda Medis
                              </span>
                            ) : (
                              <span className="edufit-tabular">
                                TKJI {s.tkjiScore}/25 · FITT {s.fittRubricPct}%
                              </span>
                            )
                          ) : (
                            <span className="opacity-50 text-[11px]">
                              Khusus Kls 12
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <div className="edufit-tabular font-semibold text-base">
                            {s.finalScore}
                          </div>
                          <div className="text-[10.5px] opacity-65">
                            {s.predicate}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <span
                              className={`px-3 py-1 rounded-full text-[11px] font-medium inline-block ${
                                s.isEligible
                                  ? "badge-tint-emerald"
                                  : "badge-tint-rose"
                              }`}
                            >
                              {s.promotionStatusLabel}
                            </span>
                            <button
                              type="button"
                              disabled={archivingSingleId === s.id}
                              onClick={() => handleArchiveSingleStudent(s)}
                              className="px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer edufit-surface-subtle hover:opacity-85 disabled:opacity-45 edufit-tactile"
                              title={`Arsipkan ${s.fullName} untuk TA ${academicRules.default_academic_year}`}
                            >
                              {archivingSingleId === s.id
                                ? "Menyimpan..."
                                : "Arsipkan"}
                            </button>
                          </div>
                          {!s.isEligible && s.missingReasons.length > 0 && (
                            <div className="text-[10.5px] opacity-65 mt-1">
                              {s.missingReasons.join(" · ")}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.section>
        </div>
      )}

      {/* ====================================================================
          TAB 3: PUSAT DATA PENELITIAN
         ==================================================================== */}
      {activeTab === "research" && (
        <div className="space-y-6 relative z-10">
          {/* 4 Metrik Riset */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              {
                label: "Sampel Data (N)",
                val: researchMetrics.total,
                sub: `${schools.length} sekolah mitra`,
                icon: Database,
                tint: "badge-tint-role",
              },
              {
                label: "Pre → Post (N-Gain)",
                val: `${researchMetrics.avgPre} → ${researchMetrics.avgPost}`,
                sub: `Rata N-Gain: ${researchMetrics.avgNGain}`,
                icon: TrendingUp,
                tint: "badge-tint-sky",
              },
              {
                label: "Rata Skor TKJI",
                val:
                  researchMetrics.avgTkji > 0
                    ? `${researchMetrics.avgTkji}/25`
                    : "—",
                sub: "Pengukuran fisik 5 pos",
                icon: Award,
                tint: "badge-tint-emerald",
              },
              {
                label: "Sesi FITT & RPE",
                val: researchMetrics.fittSessionsSum,
                sub:
                  researchMetrics.avgRpe > 0
                    ? `Rata kelelahan ${researchMetrics.avgRpe}/5`
                    : "Sesi 8 minggu tuntas",
                icon: FileSpreadsheet,
                tint: "badge-tint-amber",
              },
            ].map((m, idx) => {
              const IconM = m.icon;
              return (
                <motion.div
                  key={m.label}
                  {...staggerReveal(idx + 1)}
                  className="edufit-card-primary p-4 sm:p-5 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium opacity-70 truncate">
                      {m.label}
                    </span>
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${m.tint}`}
                    >
                      <IconM size={15} />
                    </span>
                  </div>
                  <div>
                    <div className="text-2xl sm:text-3xl font-medium edufit-tabular tracking-tight">
                      {m.val}
                    </div>
                    <p className="text-[11px] opacity-65 mt-0.5 truncate">
                      {m.sub}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* 3 Paket Unduhan Riset */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {[
              {
                badge: "Rekomendasi Utama (SPSS / Excel)",
                badgeClass: "badge-tint-role",
                title: "Dataset Lengkap per Sampel",
                desc: "1 baris mewakili 1 responden lengkap dengan 26 variabel: Pre-Test, Post-Test, N-Gain, Refleksi, skor Pos TKJI 1–5, IMT, kepatuhan 24 sesi FITT, RPE, Nilai Akhir, dan Kelayakan.",
                btnLabel: `Unduh Dataset (${filteredStudents.length} Baris)`,
                btnClass: "btn-role-primary",
                onClick: handleExportStudentResearchDataset,
              },
              {
                badge: "Ringkasan Eksekutif",
                badgeClass: "badge-tint-sky",
                title: "Rekap Perbandingan Sekolah",
                desc: "Tabel agregasi rata-rata Pre-Test, Post-Test, Nilai Akhir, Skor TKJI, dan persentase ketuntasan untuk setiap sekolah mitra.",
                btnLabel: `Unduh Rekap Sekolah (${schools.length})`,
                btnClass: "btn-forest-contrast",
                onClick: handleExportSchoolSummaryDataset,
              },
              {
                badge: "Data Historis",
                badgeClass: "badge-tint-amber",
                title: "Rekap Arsip Lintas Angkatan",
                desc: "Mengunduh seluruh rekaman yang tersimpan di Brankas Arsip untuk analisis tren peningkatan kualitas kebugaran antar tahun ajaran.",
                btnLabel: `Unduh Arsip (${filteredArchives.length})`,
                btnClass: "btn-forest-contrast",
                onClick: handleExportVaultCSV,
              },
            ].map((card, idx) => (
              <motion.div
                key={card.title}
                {...staggerReveal(idx + 3)}
                className={`p-5 sm:p-6 rounded-[24px] flex flex-col justify-between gap-5 ${BENTO_SHOWCASE_CLASSES[idx]}`}
              >
                <div className="space-y-2.5">
                  <span
                    className={`px-3 py-1 rounded-full text-[10.5px] font-medium inline-block ${card.badgeClass}`}
                  >
                    {card.badge}
                  </span>
                  <h3 className="text-lg font-medium tracking-[-0.02em]">
                    {card.title}
                  </h3>
                  <p className="text-xs opacity-70 leading-relaxed">
                    {card.desc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={card.onClick}
                  className={`w-full h-11 px-4 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer edufit-tactile ${card.btnClass}`}
                >
                  <Download size={15} /> {card.btnLabel}
                </button>
              </motion.div>
            ))}
          </div>

          {/* Papan Komparasi Riset */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold opacity-75">
                Cakupan Perbandingan Benchmark:
              </span>
              <div className="inline-grid grid-cols-2 gap-1 p-1 rounded-full edufit-surface-subtle">
                <button
                  type="button"
                  onClick={() => setBenchmarkScope("schools")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                    benchmarkScope === "schools"
                      ? "seg-btn-active shadow-2xs"
                      : "seg-btn-idle"
                  }`}
                >
                  Antar Sekolah ({schools.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBenchmarkScope("classes")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                    benchmarkScope === "classes"
                      ? "seg-btn-active shadow-2xs"
                      : "seg-btn-idle"
                  }`}
                >
                  Antar Rombel ({classesList.length})
                </button>
              </div>
            </div>

            <SplitBenchmarkBoard
              title={
                benchmarkScope === "schools"
                  ? "Komparasi Capaian Riset Antar Sekolah"
                  : "Komparasi Capaian Riset Antar Rombel Kelas"
              }
              subtitle="Data terisolasi ketat per jenjang kelas tanpa kontaminasi nilai tahun sebelumnya"
              entityLabel={benchmarkScope === "schools" ? "Sekolah" : "Rombel"}
              kkmThreshold={academicRules.kkm_cbt}
              rows={benchmarkRows}
              isLoading={isLoading}
              csvFilenamePrefix={
                benchmarkScope === "schools"
                  ? "Riset_Komparasi_Sekolah"
                  : "Riset_Komparasi_Rombel"
              }
              onExportSuccess={(cnt) =>
                triggerDynamicIsland(
                  "CSV Komparasi Diunduh",
                  `${cnt} baris perbandingan siap dibuka di Excel.`,
                  "success"
                )
              }
            />
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 1: TAMBAH / UBAH REKAMAN ARSIP MANUAL (FULL CRUD)
         ==================================================================== */}
      <AnimatePresence>
        {archiveFormModal && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => !isSavingArchiveForm && setArchiveFormModal(null)}
            />
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto no-scrollbar p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />
              <button
                type="button"
                disabled={isSavingArchiveForm}
                onClick={() => setArchiveFormModal(null)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                Pengelolaan Brankas Arsip
              </span>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-5 pr-10">
                {archiveFormModal.id
                  ? "Ubah & Koreksi Rekaman Arsip"
                  : "Tambah Arsip Manual"}
              </h2>

              <form onSubmit={handleSaveManualArchive} className="space-y-4">
                {/* Pilih Siswa (Custom Searchable Picker untuk Mode Create) */}
                {!archiveFormModal.id && (
                  <div className="relative">
                    <label className="text-xs font-medium opacity-70 block mb-1.5">
                      Pilih Akun Siswa
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setIsStudentPickerOpen(!isStudentPickerOpen)
                      }
                      className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm font-medium flex items-center justify-between gap-2 cursor-pointer edufit-surface-subtle"
                    >
                      <span className="truncate">
                        {pickedStudentForModal
                          ? `${pickedStudentForModal.fullName} — ${pickedStudentForModal.schoolName} (${pickedStudentForModal.className})`
                          : "Pilih siswa pemilik arsip..."}
                      </span>
                      <ChevronDown size={16} className="shrink-0 opacity-60" />
                    </button>

                    <AnimatePresence>
                      {isStudentPickerOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 6 }}
                          className="absolute left-0 right-0 top-full mt-2 rounded-[20px] shadow-2xl z-[150] p-2.5 space-y-2 edufit-dropdown-menu"
                        >
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 opacity-50 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={studentPickerQuery}
                              onChange={(e) =>
                                setStudentPickerQuery(e.target.value)
                              }
                              placeholder="Cari nama siswa atau sekolah..."
                              className="w-full pl-8 pr-3 py-2 rounded-full text-xs outline-none edufit-surface-subtle"
                            />
                          </div>
                          <div className="max-h-48 overflow-y-auto no-scrollbar space-y-1">
                            {pickerFilteredStudents.map((st) => (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => {
                                  setArchiveFormModal({
                                    ...archiveFormModal,
                                    student_id: st.id,
                                    school_name: st.schoolName,
                                    class_name: st.className,
                                    grade_level: st.gradeLevel
                                      ? String(st.gradeLevel)
                                      : archiveFormModal.grade_level,
                                    pretest_avg:
                                      st.preScore !== null
                                        ? String(st.preScore)
                                        : "",
                                    posttest_avg:
                                      st.postScore !== null
                                        ? String(st.postScore)
                                        : "",
                                    reflection_avg: String(st.avgReflection),
                                    final_score: String(st.finalScore),
                                    predicate: st.predicate,
                                    promotion_status: st.promotionStatusLabel,
                                    tkji_score:
                                      st.tkjiScore > 0
                                        ? `${st.tkjiScore}/25`
                                        : "",
                                    tkji_category: st.tkjiCategory,
                                    bmi_score:
                                      st.bmiScore > 0
                                        ? String(st.bmiScore)
                                        : "",
                                    bmi_category: st.bmiCategory,
                                    medical_status: st.medicalHold
                                      ? "Tunda Medis"
                                      : "Normal",
                                  });
                                  setIsStudentPickerOpen(false);
                                }}
                                className="w-full text-left px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-between gap-2 text-xs cursor-pointer"
                              >
                                <div className="min-w-0">
                                  <div className="font-medium truncate">
                                    {st.fullName}
                                  </div>
                                  <div className="text-[10.5px] opacity-60 truncate">
                                    {st.schoolName} · {st.className}
                                  </div>
                                </div>
                                {archiveFormModal.student_id === st.id && (
                                  <Check
                                    size={14}
                                    className="text-role-accent shrink-0"
                                  />
                                )}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Tahun Ajaran
                    </label>
                    <input
                      required
                      type="text"
                      value={archiveFormModal.academic_year}
                      onChange={(e) =>
                        setArchiveFormModal({
                          ...archiveFormModal,
                          academic_year: e.target.value,
                        })
                      }
                      placeholder="2026/2027"
                      className="w-full px-3.5 py-2.5 rounded-[14px] text-xs sm:text-sm font-semibold edufit-tabular outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Sekolah Mitra
                    </label>
                    <input
                      type="text"
                      value={archiveFormModal.school_name}
                      onChange={(e) =>
                        setArchiveFormModal({
                          ...archiveFormModal,
                          school_name: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-[14px] text-xs sm:text-sm outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Kelas &amp; Jenjang
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        type="text"
                        value={archiveFormModal.grade_level}
                        onChange={(e) =>
                          setArchiveFormModal({
                            ...archiveFormModal,
                            grade_level: e.target.value,
                          })
                        }
                        placeholder="10"
                        className="px-2.5 py-2.5 rounded-[14px] text-xs font-semibold edufit-tabular text-center outline-none edufit-surface-subtle"
                      />
                      <input
                        type="text"
                        value={archiveFormModal.class_name}
                        onChange={(e) =>
                          setArchiveFormModal({
                            ...archiveFormModal,
                            class_name: e.target.value,
                          })
                        }
                        placeholder="X MIPA 1"
                        className="col-span-2 px-3 py-2.5 rounded-[14px] text-xs outline-none edufit-surface-subtle"
                      />
                    </div>
                  </div>
                </div>

                {/* Skor Akademik */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(
                    [
                      { k: "pretest_avg", label: "Pre-Test" },
                      { k: "posttest_avg", label: "Post-Test" },
                      { k: "reflection_avg", label: "Refleksi" },
                      { k: "final_score", label: "Nilai Akhir" },
                    ] as const
                  ).map((f) => (
                    <div key={f.k}>
                      <label className="text-[11px] font-medium opacity-70 block mb-1">
                        {f.label}
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={100}
                        value={archiveFormModal[f.k]}
                        onChange={(e) =>
                          setArchiveFormModal({
                            ...archiveFormModal,
                            [f.k]: e.target.value,
                          })
                        }
                        placeholder="0–100"
                        className="w-full px-3 py-2.5 rounded-[14px] text-xs sm:text-sm font-semibold edufit-tabular outline-none edufit-surface-subtle"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Predikat Rapor
                    </label>
                    <input
                      type="text"
                      value={archiveFormModal.predicate}
                      onChange={(e) =>
                        setArchiveFormModal({
                          ...archiveFormModal,
                          predicate: e.target.value,
                        })
                      }
                      placeholder="Sangat Baik / Baik / Cukup"
                      className="w-full px-3.5 py-2.5 rounded-[14px] text-xs sm:text-sm outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Status Kelulusan / Kenaikan
                    </label>
                    <input
                      type="text"
                      value={archiveFormModal.promotion_status}
                      onChange={(e) =>
                        setArchiveFormModal({
                          ...archiveFormModal,
                          promotion_status: e.target.value,
                        })
                      }
                      placeholder="Layak Naik Kelas / Layak Lulus"
                      className="w-full px-3.5 py-2.5 rounded-[14px] text-xs sm:text-sm outline-none edufit-surface-subtle"
                    />
                  </div>
                </div>

                {/* Skor Fisik TKJI & IMT */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Skor TKJI (contoh: 18/25)
                    </label>
                    <input
                      type="text"
                      value={archiveFormModal.tkji_score}
                      onChange={(e) =>
                        setArchiveFormModal({
                          ...archiveFormModal,
                          tkji_score: e.target.value,
                        })
                      }
                      placeholder="18/25"
                      className="w-full px-3.5 py-2.5 rounded-[14px] text-xs sm:text-sm edufit-tabular outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Nilai IMT (kg/m²)
                    </label>
                    <input
                      type="text"
                      value={archiveFormModal.bmi_score}
                      onChange={(e) =>
                        setArchiveFormModal({
                          ...archiveFormModal,
                          bmi_score: e.target.value,
                        })
                      }
                      placeholder="20.8"
                      className="w-full px-3.5 py-2.5 rounded-[14px] text-xs sm:text-sm edufit-tabular outline-none edufit-surface-subtle"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                    Kategori TKJI
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {TKJI_CATEGORY_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setArchiveFormModal({
                            ...archiveFormModal,
                            tkji_category: opt,
                          })
                        }
                        className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                          archiveFormModal.tkji_category === opt
                            ? "seg-btn-active font-semibold"
                            : "edufit-surface-subtle"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                    Kategori IMT
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {BMI_CATEGORY_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setArchiveFormModal({
                            ...archiveFormModal,
                            bmi_category: opt,
                          })
                        }
                        className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                          archiveFormModal.bmi_category === opt
                            ? "seg-btn-active font-semibold"
                            : "edufit-surface-subtle"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSavingArchiveForm}
                  className="w-full h-12 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 btn-role-primary inline-flex items-center justify-center gap-2 edufit-tactile"
                >
                  <Save size={14} />
                  <span>
                    {isSavingArchiveForm
                      ? "Menyimpan..."
                      : archiveFormModal.id
                      ? "Simpan Perubahan Arsip"
                      : "Simpan Arsip Manual"}
                  </span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 2: UBAH TAHUN AJARAN MASSAL
         ==================================================================== */}
      <AnimatePresence>
        {isBulkYearModalOpen && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => !isSavingBulkYear && setIsBulkYearModalOpen(false)}
            />
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-md p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 space-y-5 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />
              <button
                type="button"
                disabled={isSavingBulkYear}
                onClick={() => setIsBulkYearModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <div>
                <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                  Pembaruan Massal ({selectedArchiveIds.length} Arsip)
                </span>
                <h2 className="text-xl font-medium tracking-tight pr-10">
                  Pindahkan ke Tahun Ajaran
                </h2>
              </div>

              <form onSubmit={handleSaveBulkYearUpdate} className="space-y-4">
                <div className="p-4 rounded-[20px] edufit-surface-subtle space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">Label Tahun Tujuan</span>
                    <span className="px-2.5 py-0.5 rounded-full edufit-tabular font-semibold badge-tint-role">
                      {bulkTargetStartYear}/{bulkTargetStartYear + 1}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setBulkTargetStartYear((y) => Math.max(2020, y - 1))
                      }
                      className="w-11 h-11 rounded-full edufit-card-primary !rounded-full flex items-center justify-center cursor-pointer shrink-0 edufit-tactile"
                    >
                      <Minus size={16} />
                    </button>
                    <div className="flex-1 flex items-center justify-center gap-2 px-3 h-11 rounded-[16px] edufit-card-primary !rounded-[16px]">
                      <input
                        type="number"
                        inputMode="numeric"
                        min={2020}
                        max={2040}
                        value={bulkTargetStartYear}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          if (!isNaN(v)) setBulkTargetStartYear(v);
                        }}
                        className="w-16 bg-transparent text-center text-sm font-semibold edufit-tabular outline-none"
                      />
                      <span className="opacity-50">/</span>
                      <span className="text-sm font-semibold edufit-tabular text-role-accent">
                        {bulkTargetStartYear + 1}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setBulkTargetStartYear((y) => Math.min(2040, y + 1))
                      }
                      className="w-11 h-11 rounded-full edufit-card-primary !rounded-full flex items-center justify-center cursor-pointer shrink-0 edufit-tactile"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSavingBulkYear}
                  className="w-full h-12 rounded-full text-xs font-semibold cursor-pointer btn-role-primary shadow-md disabled:opacity-50 inline-flex items-center justify-center gap-2 edufit-tactile"
                >
                  <Save size={14} />
                  <span>
                    {isSavingBulkYear
                      ? "Memindahkan..."
                      : `Terapkan ke ${selectedArchiveIds.length} Arsip`}
                  </span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 3: WIZARD TUTUP TAHUN AJARAN & SIMPAN ARSIP MASSAL
         ==================================================================== */}
      <AnimatePresence>
        {isCloseYearModalOpen && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => !isArchiving && setIsCloseYearModalOpen(false)}
            />
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto no-scrollbar p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 space-y-5 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />

              <button
                type="button"
                disabled={isArchiving}
                onClick={() => setIsCloseYearModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <div>
                <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                  Penutupan Tahun Ajaran
                </span>
                <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] pr-10">
                  Simpan Arsip ({filteredStudents.length} Rekaman)
                </h2>
                <p className="text-xs sm:text-sm opacity-65 mt-1 leading-relaxed">
                  Seluruh nilai Pre-Test, Post-Test, Refleksi, TKJI, IMT, dan
                  status kelayakan akan dicatat permanen ke Brankas Arsip.
                </p>
              </div>

              <div className="p-4 rounded-[20px] edufit-surface-subtle space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">Label Tahun Ajaran</span>
                  <span className="px-2.5 py-0.5 rounded-full edufit-tabular font-semibold badge-tint-role">
                    {archiveStartYear}/{archiveStartYear + 1}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setArchiveStartYear((y) => Math.max(2020, y - 1))
                    }
                    className="w-11 h-11 rounded-full edufit-card-primary !rounded-full flex items-center justify-center cursor-pointer shrink-0 edufit-tactile"
                  >
                    <Minus size={16} />
                  </button>
                  <div className="flex-1 flex items-center justify-center gap-2 px-3 h-11 rounded-[16px] edufit-card-primary !rounded-[16px]">
                    <input
                      type="number"
                      inputMode="numeric"
                      min={2020}
                      max={2040}
                      value={archiveStartYear}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (!isNaN(v)) setArchiveStartYear(v);
                      }}
                      className="w-16 bg-transparent text-center text-sm font-semibold edufit-tabular outline-none"
                    />
                    <span className="opacity-50">/</span>
                    <span className="text-sm font-semibold edufit-tabular text-role-accent">
                      {archiveStartYear + 1}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setArchiveStartYear((y) => Math.min(2040, y + 1))
                    }
                    className="w-11 h-11 rounded-full edufit-card-primary !rounded-full flex items-center justify-center cursor-pointer shrink-0 edufit-tactile"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAlsoPromoteEligible(!alsoPromoteEligible)}
                className="w-full p-4 rounded-[20px] text-left flex items-start justify-between gap-3 cursor-pointer edufit-surface-subtle"
              >
                <div className="min-w-0">
                  <span className="text-xs sm:text-sm font-semibold block">
                    Sekaligus Naikkan Kelas yang Layak
                  </span>
                  <span className="text-[11px] opacity-65 block mt-0.5 leading-relaxed">
                    Memindahkan Kelas 10 &amp; 11 yang memenuhi syarat ke kelas
                    jenjang berikutnya di sekolah yang sama (bila kelas tujuan
                    sudah dibuat).
                  </span>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[10.5px] font-semibold shrink-0 ${
                    alsoPromoteEligible
                      ? "badge-tint-emerald"
                      : "edufit-card-primary !rounded-full opacity-70"
                  }`}
                >
                  {alsoPromoteEligible ? "Aktif" : "Tidak"}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isArchiving}
                  onClick={() => setIsCloseYearModalOpen(false)}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isArchiving}
                  onClick={handleExecuteCloseYearArchive}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer btn-role-primary shadow-md disabled:opacity-50 inline-flex items-center justify-center gap-2 edufit-tactile"
                >
                  <Save size={15} />
                  {isArchiving ? "Menyimpan..." : "Simpan Arsip"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 4: RINCIAN REKAMAN ARSIP (+ TOMBOL UBAH LANGSUNG)
         ==================================================================== */}
      <AnimatePresence>
        {selectedArchive && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setSelectedArchive(null)}
            />
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-xl max-h-[90dvh] overflow-y-auto no-scrollbar p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 space-y-5 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />

              <button
                type="button"
                onClick={() => setSelectedArchive(null)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <div>
                <span className="text-xs font-semibold edufit-tabular text-role-accent block mb-1 pr-12">
                  Arsip Tahun Ajaran {selectedArchive.academic_year}
                </span>
                <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] pr-10">
                  {unwrapSingle(selectedArchive.user_profiles)?.full_name ||
                    "Rincian Rekaman Arsip"}
                </h2>
              </div>

              <div className="space-y-2 max-h-[52dvh] overflow-y-auto no-scrollbar">
                {Object.entries(
                  parseSummaryObject(selectedArchive.summary_data)
                ).map(([key, val]) => (
                  <div
                    key={key}
                    className="p-3.5 rounded-[16px] flex items-center justify-between gap-4 edufit-surface-subtle"
                  >
                    <span className="text-xs font-medium opacity-70">
                      {FRIENDLY_SUMMARY_LABELS[key] || key.replace(/_/g, " ")}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold edufit-tabular text-right">
                      {typeof val === "object"
                        ? JSON.stringify(val)
                        : String(val)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({ kind: "single", item: selectedArchive })
                  }
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer badge-tint-rose edufit-tactile"
                >
                  Hapus
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedArchive;
                    setSelectedArchive(null);
                    openEditArchiveModal(target);
                  }}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle inline-flex items-center justify-center gap-1.5 edufit-tactile"
                >
                  <Edit3 size={13.5} /> Ubah
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedArchive(null)}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer btn-role-primary shadow-sm edufit-tactile"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 5: KONFIRMASI HAPUS (SATUAN ATAU MASSAL)
         ==================================================================== */}
      <AnimatePresence>
        {deleteTarget && (
          <div className="edufit-admin-theme fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => !isDeletingArchive && setDeleteTarget(null)}
            />
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 28, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 20, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.22, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-md p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 space-y-4 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center badge-tint-rose shrink-0">
                  <AlertTriangle size={20} />
                </div>
                <button
                  type="button"
                  disabled={isDeletingArchive}
                  onClick={() => setDeleteTarget(null)}
                  className="w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-semibold edufit-tabular text-rose-accent block">
                  {deleteTarget.kind === "single"
                    ? `Tahun Ajaran ${deleteTarget.item.academic_year}`
                    : "Penghapusan Massal"}
                </span>
                <h3 className="text-xl font-medium tracking-tight">
                  {deleteTarget.kind === "single"
                    ? "Hapus Rekaman Arsip?"
                    : `Hapus ${deleteTarget.ids.length} Rekaman Arsip?`}
                </h3>
                <p className="text-xs sm:text-sm opacity-70 leading-relaxed">
                  {deleteTarget.kind === "single" ? (
                    <>
                      Arsip milik{" "}
                      <strong>
                        {unwrapSingle(deleteTarget.item.user_profiles)
                          ?.full_name || "Rekaman Terarsip"}
                      </strong>{" "}
                      akan dihapus permanen dari brankas penyimpanan.
                    </>
                  ) : (
                    <>
                      Sebanyak{" "}
                      <strong>{deleteTarget.ids.length} rekaman arsip</strong>{" "}
                      terpilih akan dihapus permanen dari brankas penyimpanan.
                    </>
                  )}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isDeletingArchive}
                  onClick={() => setDeleteTarget(null)}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isDeletingArchive}
                  onClick={handleConfirmDeleteArchive}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer bg-[#be3a34] hover:bg-[#9b2822] text-white shadow-md disabled:opacity-50 edufit-tactile"
                >
                  {isDeletingArchive ? "Menghapus..." : "Ya, Hapus"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}