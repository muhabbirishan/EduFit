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
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Archive,
  Award,
  ChevronDown,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  History,
  Minus,
  Plus,
  RefreshCw,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const MOBILE_FLUID_EASE = [0.22, 1, 0.36, 1] as const;

const staggerReveal = (index: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: {
    duration: 0.42,
    delay: Math.min(index, 8) * 0.045,
    ease: MOBILE_FLUID_EASE,
  },
});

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

function parseSummaryObject(raw: unknown): Record<string, any> {
  if (!raw) return {};
  if (typeof raw === "object") return raw as Record<string, any>;
  try {
    return JSON.parse(String(raw));
  } catch {
    return { Catatan: String(raw) };
  }
}

function computeNGain(pre: number | null, post: number | null): number | null {
  if (pre === null || post === null) return null;
  if (pre >= 100) return post >= 100 ? 1 : 0;
  return Number(((post - pre) / (100 - pre)).toFixed(2));
}

export default function ArsipPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const {
    islandAlert,
    triggerDynamicIsland,
    dismissDynamicIsland,
    pauseDynamicIsland,
    resumeDynamicIsland,
  } = useDynamicIsland();

  const [activeTab, setActiveTab] = useState<
    "promotion" | "vault" | "research"
  >("promotion");
  const [benchmarkScope, setBenchmarkScope] = useState<"schools" | "classes">(
    "schools"
  );
  const [isLoading, setIsLoading] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState("");

  // Raw Dataset dari Supabase
  const [academicRules, setAcademicRules] = useState<AcademicRules>(
    DEFAULT_ACADEMIC_RULES
  );
  const [schools, setSchools] = useState<Array<Record<string, any>>>([]);
  const [classesList, setClassesList] = useState<Array<Record<string, any>>>(
    []
  );
  const [materialsList, setMaterialsList] = useState<
    Array<Record<string, any>>
  >([]);
  const [students, setStudents] = useState<Array<Record<string, any>>>([]);
  const [studentClasses, setStudentClasses] = useState<
    Array<Record<string, any>>
  >([]);
  const [evalScores, setEvalScores] = useState<Array<Record<string, any>>>([]);
  const [reflections, setReflections] = useState<Array<Record<string, any>>>(
    []
  );
  const [metrics, setMetrics] = useState<Array<Record<string, any>>>([]);
  const [programs, setPrograms] = useState<Array<Record<string, any>>>([]);
  const [practices, setPractices] = useState<Array<Record<string, any>>>([]);
  const [archives, setArchives] = useState<Array<Record<string, any>>>([]);

  // Filter Tab Kenaikan Kelas & Riset
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("all");
  const [selectedGrade, setSelectedGrade] = useState<number | "all">("all");
  const [eligibilityFilter, setEligibilityFilter] = useState<
    "all" | "eligible" | "pending"
  >("all");
  const [studentSearch, setStudentSearch] = useState("");

  // Filter Tab Brankas Arsip
  const [filterArchiveYear, setFilterArchiveYear] = useState<string>("all");
  const [archiveSearch, setArchiveSearch] = useState("");
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const yearDropdownRef = useRef<HTMLDivElement>(null);

  // Modal Inspeksi Detail Arsip & Konfirmasi Hapus
  const [selectedArchive, setSelectedArchive] = useState<Record<
    string,
    any
  > | null>(null);
  const [deleteArchiveTarget, setDeleteArchiveTarget] = useState<Record<
    string,
    any
  > | null>(null);
  const [isDeletingArchive, setIsDeletingArchive] = useState(false);

  // Modal Wizard Tutup Tahun Ajaran & Buat Arsip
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
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const fetchAllArchiveEcosystem = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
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
        setArchiveStartYear(parseStartYear(parsedRules.default_academic_year));

        setSchools(schoolsRes.data || []);
        setClassesList(classesRes.data || []);
        setMaterialsList(materialsRes.data || []);
        setStudents(studentsRes.data || []);
        setStudentClasses(scRes.data || []);
        setEvalScores(evalRes.data || []);
        setReflections(
          (refRes.data || []).filter((r: any) =>
            isValidStudentReflectionUnit(r.unit_name)
          )
        );
        setMetrics(metRes.data || []);
        setPrograms(progRes.data || []);
        setPractices(pracRes.data || []);
        setArchives(archRes.data || []);

        const nowStr = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowStr);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Data Arsip & Kelulusan Diperbarui",
            `Pembaruan selesai pukul ${nowStr} WIB.`,
            "success"
          );
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Periksa koneksi internet lalu muat ulang.";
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
  // KOMPILASI PROFIL SISWA DENGAN ISOLASI JENJANG & KONTRAK TUNGGAL
  // ========================================================================
  const compiledStudents = useMemo(() => {
    const schoolById = new Map<string, Record<string, any>>();
    schools.forEach((s) => schoolById.set(String(s.id), s));

    const classById = new Map<string, Record<string, any>>();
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

    const latestClassByStudent = new Map<string, Record<string, any>>();
    studentClasses.forEach((sc) => {
      const sId = String(sc.student_id || "");
      const cls = classById.get(String(sc.class_id || ""));
      if (sId && cls && !latestClassByStudent.has(sId)) {
        latestClassByStudent.set(sId, cls);
      }
    });

    // Isolasi CBT ketat berdasarkan grade_level siswa
    const evalByStudent = new Map<
      string,
      { pre: number | null; post: number | null }
    >();
    evalScores.forEach((ev) => {
      const sId = String(ev.student_id || "");
      if (!sId) return;
      const cls = latestClassByStudent.get(sId);
      const studentGrade = Number(cls?.grade_level || 0);
      const evGrade = Number(ev.master_evaluations?.grade_level || 0);
      if (studentGrade > 0 && evGrade > 0 && evGrade !== studentGrade) return;

      const scoreVal = Number(ev.score);
      if (!Number.isFinite(scoreVal)) return;

      const kind = classifyEvaluationType(
        ev.master_evaluations?.type,
        ev.master_evaluations?.title
      );
      const cur = evalByStudent.get(sId) || { pre: null, post: null };
      if (kind === "pretest" && cur.pre === null) {
        cur.pre = Math.round(scoreVal);
      } else if (kind === "posttest" && cur.post === null) {
        cur.post = Math.round(scoreVal);
      }
      evalByStudent.set(sId, cur);
    });

    // Isolasi Refleksi berdasarkan jenjang materi + skala seragam A=100, B=85, C=70, D=55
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

      const val = resolveReflectionScore(r.score, r.grade);
      if (val === null) return;

      const cur = refByStudent.get(sId) || { sum: 0, count: 0 };
      cur.sum += val;
      cur.count += 1;
      refByStudent.set(sId, cur);
    });

    const latestMetricByStudent = new Map<string, Record<string, any>>();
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
      if (!sId || !isFittWorkoutLog(op)) return;

      const cur = fittPracticeByStudent.get(sId) || {
        slots: new Set<string>(),
        rpeSum: 0,
        rpeCnt: 0,
      };
      const slotKey =
        extractFittSlotCode(op) ||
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
      const medicalHold = isMedicalHold(met?.field_status);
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
          ? cleanDisplayClassName(cls.name)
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
        fieldStatus: String(met?.field_status || "Normal"),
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

  // VIEW BARU #4: DATA BENCHMARK PER SEKOLAH & PER ROMBEL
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
        const list = compiledStudents.filter((s) => s.classId === String(cls.id));
        const schName =
          schoolNameById.get(String(cls.school_id || "")) || "Sekolah Mitra";
        return aggregateGroup(
          String(cls.id),
          cleanDisplayClassName(cls.name),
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

  // Brankas Arsip (`legacy_archives`)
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
      const name = String(a.user_profiles?.full_name || "").toLowerCase();
      const yr = String(a.academic_year || "").toLowerCase();
      const sum = JSON.stringify(parseSummaryObject(a.summary_data)).toLowerCase();
      return name.includes(q) || yr.includes(q) || sum.includes(q);
    });
  }, [archives, filterArchiveYear, archiveSearch]);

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
          ? `${filteredStudents.length} siswa diarsipkan dan ${promotedCount} siswa dinaikkan ke kelas berikutnya.`
          : `${filteredStudents.length} rekaman siswa berhasil disimpan ke Brankas Arsip.`,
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
    if (!deleteArchiveTarget?.id || isDeletingArchive) return;
    setIsDeletingArchive(true);
    try {
      const { error } = await supabase
        .from("legacy_archives")
        .delete()
        .eq("id", deleteArchiveTarget.id);
      if (error) throw error;

      const sName = deleteArchiveTarget.user_profiles?.full_name || "Siswa";
      if (selectedArchive?.id === deleteArchiveTarget.id) {
        setSelectedArchive(null);
      }
      setDeleteArchiveTarget(null);
      triggerDynamicIsland(
        "Rekaman Arsip Dihapus",
        `Arsip milik ${sName} berhasil dihapus.`,
        "info"
      );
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
        "Tidak ada siswa pada pilihan filter saat ini.",
        "error"
      );
      return;
    }
    downloadCsvFile(
      `Dataset_Penelitian_Siswa_EduFit_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`,
      [
        [
          "Nama Siswa",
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
      `${filteredStudents.length} baris data siswa siap diolah di Excel atau SPSS.`,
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
          "Jumlah Siswa",
          "Rata Pre-Test",
          "Rata Post-Test",
          "Rata Nilai Akhir",
          "Rata Skor TKJI",
          "Siswa Memenuhi Syarat",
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
            sch.name,
            sch.school_type || "SMA",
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
          "Nama Siswa",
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
          return [
            row.academic_year || "-",
            row.user_profiles?.full_name || "Siswa",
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

  return (
    <div className="edufit-admin-theme w-full pt-1 pb-8 relative">
      <DynamicIsland
        alert={islandAlert}
        onDismiss={dismissDynamicIsland}
        onPause={pauseDynamicIsland}
        onResume={resumeDynamicIsland}
        role="admin"
      />

      {/* ZONA 1: COMMAND HEADER & 3 ANGKA UTAMA */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-5 sm:gap-7 pb-6 mb-6 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium mb-2 opacity-75">
            <span className="font-semibold text-role-accent">
              Evaluasi Akhir &amp; Penyimpanan
            </span>
            <span className="opacity-40">/</span>
            <span className="inline-flex items-center gap-1.5">
              <Archive size={13.5} className="text-role-accent shrink-0" />
              <span>Tahun Ajaran {academicRules.default_academic_year}</span>
            </span>
            <span className="opacity-40">/</span>
            <button
              type="button"
              onClick={() => fetchAllArchiveEcosystem(true)}
              className="edufit-tabular text-role-accent underline decoration-dotted underline-offset-4 hover:opacity-100 cursor-pointer inline-flex items-center gap-1"
            >
              <RefreshCw
                size={12}
                className={isLoading ? "animate-spin" : ""}
              />
              <span>Muat Ulang {lastSyncTime ? `(${lastSyncTime})` : ""}</span>
            </button>
          </div>

          <h1 className="text-3xl min-[375px]:text-4xl sm:text-5xl font-light tracking-tight leading-[1.1] break-words">
            Arsip, Kelulusan &amp;{" "}
            <span className="font-semibold">Data Penelitian</span>
          </h1>

          {/* 3 TAB INTERNAL */}
          <div className="inline-grid grid-cols-3 gap-1 p-1 rounded-full mt-4 edufit-surface-subtle w-full sm:w-auto">
            {(
              [
                {
                  key: "promotion",
                  label: "Kenaikan Kelas",
                  icon: GraduationCap,
                },
                {
                  key: "vault",
                  label: `Arsip (${archives.length})`,
                  icon: Archive,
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

        <div className="grid grid-cols-3 gap-4 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
          <div className="min-w-0">
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none text-role-accent">
              {isLoading ? "—" : `${researchMetrics.eligiblePct}%`}
            </div>
            <div className="text-xs font-medium opacity-65 mt-2">
              Layak Naik
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none">
              {isLoading ? "—" : archives.length}
            </div>
            <div className="text-xs font-medium opacity-60 mt-2">Terarsip</div>
          </div>

          <div className="min-w-0">
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none">
              {isLoading ? "—" : uniqueArchiveYears.length}
            </div>
            <div className="text-xs font-medium opacity-60 mt-2">Angkatan</div>
          </div>
        </div>
      </motion.div>

      {/* ====================================================================
          TAB 1: EVALUASI KENAIKAN KELAS & TUTUP TAHUN AJARAN
         ==================================================================== */}
      {activeTab === "promotion" && (
        <div className="space-y-5 relative z-10">
          <motion.section
            {...staggerReveal(1)}
            className="rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] space-y-4"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
              <div>
                <span className="text-xs font-semibold text-role-accent block">
                  Standar Kelayakan Aktif: Nilai Akhir &ge;{" "}
                  {academicRules.promotion_rules.min_final_score} (Refleksi
                  100/85/70/55 · Video 0%)
                </span>
                <h2 className="text-lg sm:text-xl font-semibold tracking-tight mt-0.5">
                  Pemantauan Kenaikan Kelas &amp; Kelulusan (
                  {filteredStudents.length} Siswa)
                </h2>
              </div>

              <button
                type="button"
                disabled={filteredStudents.length === 0}
                onClick={() => setIsCloseYearModalOpen(true)}
                className="h-11 px-5 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-sm btn-role-primary disabled:opacity-45 shrink-0 edufit-tactile"
              >
                <Archive size={15} />
                <span>
                  Arsipkan Tahun Ajaran ({filteredStudents.length} Siswa)
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-3 border-t border-hairline">
              <div className="md:col-span-3">
                <select
                  value={selectedSchoolId}
                  onChange={(e) => setSelectedSchoolId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-full text-xs font-medium outline-none edufit-surface-subtle cursor-pointer"
                >
                  <option value="all">
                    Semua Sekolah ({schools.length})
                  </option>
                  {schools.map((sch) => (
                    <option key={sch.id} value={sch.id}>
                      {sch.name}
                    </option>
                  ))}
                </select>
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
                  className="w-full pl-9 pr-7 py-2.5 rounded-full text-xs font-medium outline-none edufit-surface-subtle"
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
            {...staggerReveal(2)}
            className="rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] overflow-hidden"
          >
            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse whitespace-nowrap">
                <thead>
                  <tr className="border-b border-hairline text-[11px] font-semibold opacity-60">
                    <th className="py-3 px-3">Siswa &amp; Kelas</th>
                    <th className="py-3 px-3 text-center">Pre &rarr; Post</th>
                    <th className="py-3 px-3 text-center">Refleksi</th>
                    <th className="py-3 px-3 text-center">Fisik / FITT</th>
                    <th className="py-3 px-3 text-center">Nilai Akhir</th>
                    <th className="py-3 px-3 text-right">Status Kelayakan</th>
                  </tr>
                </thead>
                <tbody className="text-xs sm:text-sm">
                  {isLoading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-12 text-center opacity-60 animate-pulse"
                      >
                        Menghitung kelayakan kenaikan kelas siswa...
                      </td>
                    </tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-12 text-center opacity-60 text-sm"
                      >
                        Tidak ada siswa yang sesuai dengan pilihan saringan.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s) => (
                      <tr
                        key={s.id}
                        className="border-b border-hairline hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      >
                        <td className="py-3.5 px-3">
                          <div className="font-semibold">{s.fullName}</div>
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
                              <span className="px-2 py-0.5 rounded-lg badge-tint-amber font-medium">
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
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-block ${
                              s.isEligible
                                ? "badge-tint-emerald"
                                : "badge-tint-rose"
                            }`}
                          >
                            {s.promotionStatusLabel}
                          </span>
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
          TAB 2: BRANKAS ARSIP & TREN ANGKATAN
         ==================================================================== */}
      {activeTab === "vault" && (
        <div className="space-y-5 relative z-10">
          <div
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
            ref={yearDropdownRef}
          >
            <motion.section
              {...staggerReveal(1)}
              className="lg:col-span-5 rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] flex flex-col justify-between gap-4 overflow-visible"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-semibold opacity-80 mb-2.5">
                  <span className="flex items-center gap-1.5 text-role-accent">
                    <SlidersHorizontal size={14} />
                    <span>Saring Tahun Ajaran</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleExportVaultCSV}
                    className="px-3 py-1 rounded-full text-[11px] font-semibold badge-tint-role inline-flex items-center gap-1 cursor-pointer edufit-tactile"
                  >
                    <Download size={12} /> Unduh CSV
                  </button>
                </div>

                <h2 className="text-xl font-semibold tracking-tight mb-1">
                  Brankas Arsip Tahunan
                </h2>
                <p className="text-xs opacity-65 mb-4">
                  Rekaman nilai akhir dan kebugaran siswa yang sudah disimpan
                  dari tahun ajaran sebelumnya.
                </p>

                <div className="relative">
                  <div
                    onClick={() => setIsYearDropdownOpen(!isYearDropdownOpen)}
                    className={`w-full py-2.5 text-base sm:text-lg font-medium cursor-pointer flex justify-between items-center gap-2 select-none edufit-underline-select ${
                      isYearDropdownOpen ? "edufit-underline-select-active" : ""
                    }`}
                  >
                    <span className="truncate">
                      {filterArchiveYear === "all"
                        ? `Semua Tahun Ajaran (${archives.length})`
                        : `Tahun Ajaran ${filterArchiveYear}`}
                    </span>
                    <ChevronDown
                      size={18}
                      className={`transition-transform opacity-60 shrink-0 ${
                        isYearDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </div>

                  <AnimatePresence>
                    {isYearDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.98 }}
                        transition={{ duration: 0.18, ease: MOBILE_FLUID_EASE }}
                        className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden max-h-52 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                      >
                        <div
                          onClick={() => {
                            setFilterArchiveYear("all");
                            setIsYearDropdownOpen(false);
                          }}
                          className={`px-4 py-3 text-sm font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                            filterArchiveYear === "all"
                              ? "text-role-accent font-semibold"
                              : ""
                          }`}
                        >
                          Semua Tahun Ajaran ({archives.length})
                        </div>
                        {uniqueArchiveYears.map((yr) => (
                          <div
                            key={yr}
                            onClick={() => {
                              setFilterArchiveYear(yr);
                              setIsYearDropdownOpen(false);
                            }}
                            className={`px-4 py-3 text-sm edufit-tabular cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                              filterArchiveYear === yr
                                ? "text-role-accent font-semibold"
                                : ""
                            }`}
                          >
                            Tahun Ajaran {yr}
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("promotion")}
                className="w-full h-11 px-4 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer btn-role-primary edufit-tactile"
              >
                <Plus size={15} /> Buat Arsip Tahun Ajaran Baru
              </button>
            </motion.section>

            <motion.section
              {...staggerReveal(2)}
              className="lg:col-span-7 rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-role-accent flex items-center gap-1.5">
                    <History size={14} /> Tren Angkatan Terarsip
                  </span>
                  <h3 className="text-lg sm:text-xl font-semibold tracking-tight mt-0.5">
                    Jumlah Siswa per Tahun Ajaran
                  </h3>
                </div>
                {filterArchiveYear !== "all" && (
                  <button
                    type="button"
                    onClick={() => setFilterArchiveYear("all")}
                    className="px-3 py-1 rounded-full text-[11px] font-semibold badge-tint-rose cursor-pointer edufit-tactile"
                  >
                    Tampilkan Semua
                  </button>
                )}
              </div>

              <div className="h-44 px-3.5 py-3 rounded-2xl bg-[var(--ref-card-subtle)] overflow-x-auto no-scrollbar">
                {archiveYearStats.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs opacity-60 text-center px-4">
                    Belum ada arsip tersimpan. Buka tab &quot;Kenaikan
                    Kelas&quot; lalu tekan &quot;Arsipkan Tahun Ajaran&quot;.
                  </div>
                ) : (
                  <div
                    className="grid gap-3 items-end h-full"
                    style={{
                      gridTemplateColumns: `repeat(${archiveYearStats.length}, minmax(56px, 1fr))`,
                    }}
                  >
                    {archiveYearStats.map((yr) => {
                      const heightPct = Math.max(
                        16,
                        Math.round((yr.count / maxArchiveBar) * 100)
                      );
                      const hasFilter = filterArchiveYear !== "all";
                      const isSel = filterArchiveYear === yr.year;
                      return (
                        <button
                          key={yr.year}
                          type="button"
                          onClick={() =>
                            setFilterArchiveYear(isSel ? "all" : yr.year)
                          }
                          className="flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer focus:outline-none"
                          title={`TA ${yr.year}: ${yr.count} siswa · Rata nilai ${yr.avgScore}%`}
                        >
                          <span
                            className={`text-[10.5px] edufit-tabular font-semibold ${
                              isSel ? "text-role-accent" : "opacity-75"
                            }`}
                          >
                            {yr.count}
                          </span>
                          <div className="w-7 flex-1 rounded-xl flex items-end overflow-hidden p-0.5 bg-black/5 dark:bg-white/8">
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${heightPct}%` }}
                              transition={{
                                duration: 0.45,
                                ease: MOBILE_FLUID_EASE,
                              }}
                              className={`w-full rounded-lg transition-colors ${
                                isSel
                                  ? "chart-fill-role"
                                  : hasFilter
                                  ? "bg-black/15 dark:bg-white/15"
                                  : "bg-[var(--role-accent-solid)]/45"
                              }`}
                            />
                          </div>
                          <span
                            className={`text-[10.5px] edufit-tabular font-semibold truncate max-w-full ${
                              isSel ? "text-role-accent" : "opacity-70"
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
          </div>

          <motion.section
            {...staggerReveal(3)}
            className="rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
              <h3 className="text-lg sm:text-xl font-semibold tracking-tight">
                Rekaman Arsip Siswa ({filteredArchives.length})
              </h3>
              <div className="relative sm:w-72">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
                <input
                  type="text"
                  value={archiveSearch}
                  onChange={(e) => setArchiveSearch(e.target.value)}
                  placeholder="Cari nama siswa atau tahun..."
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
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse whitespace-nowrap">
                <thead>
                  <tr className="border-b border-hairline text-[11px] font-semibold opacity-60">
                    <th className="py-3 px-3">Tahun Ajaran</th>
                    <th className="py-3 px-3">Nama Siswa</th>
                    <th className="py-3 px-3">Ringkasan Capaian</th>
                    <th className="py-3 px-3">Tanggal Arsip</th>
                    <th className="py-3 px-3 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="text-xs sm:text-sm">
                  {filteredArchives.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-12 text-center opacity-60 text-sm"
                      >
                        Belum ada data arsip pada pilihan tahun ini.
                      </td>
                    </tr>
                  ) : (
                    filteredArchives.map((row) => {
                      const p = parseSummaryObject(row.summary_data);
                      const pre = p.pretest_avg ?? p.pretest ?? "—";
                      const post = p.posttest_avg ?? p.posttest ?? "—";
                      const fin = p.final_score ?? "—";
                      const tkji = p.tkji_category ?? p.tkji ?? "—";
                      return (
                        <tr
                          key={row.id}
                          className="border-b border-hairline hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                        >
                          <td className="py-3.5 px-3 edufit-tabular font-semibold text-role-accent">
                            {row.academic_year}
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="font-semibold">
                              {row.user_profiles?.full_name || "Siswa Terarsip"}
                            </div>
                            <div className="text-[11px] opacity-60">
                              {p.school_name || row.user_profiles?.email || "—"}
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] edufit-tabular">
                              <span className="px-2 py-0.5 rounded-lg badge-tint-sky">
                                Pre {pre} &rarr; Post {post}
                              </span>
                              {fin !== "—" && (
                                <span className="px-2 py-0.5 rounded-lg badge-tint-role font-semibold">
                                  Akhir: {fin}
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-lg edufit-surface-subtle">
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
                          <td className="py-3.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedArchive(row)}
                                className="px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 cursor-pointer edufit-surface-subtle edufit-tactile"
                              >
                                <Eye size={13} /> Rincian
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteArchiveTarget(row)}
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
          TAB 3: PUSAT DATA PENELITIAN + VIEW BARU #4 SPLIT BENCHMARK BOARD
         ==================================================================== */}
      {activeTab === "research" && (
        <div className="space-y-5 relative z-10">
          {/* 4 Metrik Riset */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              {
                label: "Sampel Siswa (N)",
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
                  className="rounded-[22px] p-4 sm:p-5 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] flex flex-col justify-between gap-3"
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
                    <div className="text-2xl sm:text-3xl font-semibold edufit-tabular tracking-tight">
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

          {/* VIEW BARU #4: SPLIT BENCHMARK BOARD (PER SEKOLAH / PER ROMBEL) */}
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

          {/* 3 Paket Unduhan Riset */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            <motion.div
              {...staggerReveal(5)}
              className="edufit-book-card edufit-grade-11-accent gap-5"
            >
              <div className="space-y-2">
                <span className="px-2.5 py-1 rounded-lg text-[10.5px] font-semibold badge-tint-role inline-block">
                  Rekomendasi Utama (SPSS / Excel)
                </span>
                <h3 className="text-lg font-semibold tracking-tight">
                  Dataset Lengkap per Siswa
                </h3>
                <p className="text-xs opacity-70 leading-relaxed">
                  1 baris mewakili 1 siswa lengkap dengan 26 variabel: Pre-Test,
                  Post-Test, N-Gain, Refleksi, skor Pos TKJI 1–5, IMT, kepatuhan
                  24 sesi FITT, rata-rata RPE, Nilai Akhir, dan Status
                  Kelayakan.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportStudentResearchDataset}
                className="w-full h-11 px-4 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer btn-role-primary edufit-tactile"
              >
                <Download size={15} /> Unduh Dataset ({filteredStudents.length}{" "}
                Baris)
              </button>
            </motion.div>

            <motion.div
              {...staggerReveal(6)}
              className="edufit-book-card edufit-grade-10-accent gap-5"
            >
              <div className="space-y-2">
                <span className="px-2.5 py-1 rounded-lg text-[10.5px] font-semibold badge-tint-sky inline-block">
                  Ringkasan Eksekutif
                </span>
                <h3 className="text-lg font-semibold tracking-tight">
                  Rekap Perbandingan Sekolah
                </h3>
                <p className="text-xs opacity-70 leading-relaxed">
                  Tabel agregasi rata-rata Pre-Test, Post-Test, Nilai Akhir,
                  Skor TKJI, dan persentase ketuntasan untuk setiap sekolah
                  mitra.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportSchoolSummaryDataset}
                className="w-full h-11 px-4 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer btn-forest-contrast edufit-tactile"
              >
                <Download size={15} /> Unduh Rekap Sekolah ({schools.length})
              </button>
            </motion.div>

            <motion.div
              {...staggerReveal(7)}
              className="edufit-book-card edufit-grade-12-accent gap-5"
            >
              <div className="space-y-2">
                <span className="px-2.5 py-1 rounded-lg text-[10.5px] font-semibold badge-tint-amber inline-block">
                  Data Historis
                </span>
                <h3 className="text-lg font-semibold tracking-tight">
                  Rekap Arsip Lintas Angkatan
                </h3>
                <p className="text-xs opacity-70 leading-relaxed">
                  Mengunduh seluruh rekaman yang tersimpan di Brankas Arsip
                  untuk analisis tren peningkatan kualitas kebugaran antar tahun
                  ajaran.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportVaultCSV}
                className="w-full h-11 px-4 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer edufit-surface-subtle rounded-full edufit-tactile"
              >
                <Download size={15} /> Unduh Arsip ({filteredArchives.length})
              </button>
            </motion.div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 1: WIZARD TUTUP TAHUN AJARAN & SIMPAN ARSIP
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
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto no-scrollbar p-5 sm:p-7 relative z-10 space-y-5 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />

              <button
                type="button"
                disabled={isArchiving}
                onClick={() => setIsCloseYearModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <div>
                <span className="text-xs font-semibold text-role-accent block mb-1 pr-10">
                  Penutupan Tahun Ajaran
                </span>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight pr-8">
                  Simpan Arsip {filteredStudents.length} Siswa
                </h2>
                <p className="text-xs sm:text-sm opacity-65 mt-1 leading-relaxed">
                  Seluruh nilai Pre-Test, Post-Test, Refleksi, TKJI, IMT, dan
                  status kelayakan akan dicatat permanen ke Brankas Arsip.
                </p>
              </div>

              <div className="p-4 rounded-[20px] edufit-surface-subtle space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">Label Tahun Ajaran</span>
                  <span className="px-2.5 py-0.5 rounded-lg edufit-tabular font-semibold badge-tint-role">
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
                    Sekaligus Naikkan Kelas Siswa yang Layak
                  </span>
                  <span className="text-[11px] opacity-65 block mt-0.5 leading-relaxed">
                    Memindahkan siswa Kelas 10 &amp; 11 yang memenuhi syarat ke
                    kelas jenjang berikutnya di sekolah yang sama (bila kelas
                    tujuan sudah dibuat).
                  </span>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold shrink-0 ${
                    alsoPromoteEligible
                      ? "badge-tint-emerald"
                      : "edufit-card-primary !rounded-lg opacity-70"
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
          MODAL 2: RINCIAN REKAMAN ARSIP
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
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-xl max-h-[90vh] overflow-y-auto no-scrollbar p-5 sm:p-7 relative z-10 space-y-5 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />

              <button
                type="button"
                onClick={() => setSelectedArchive(null)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <div>
                <span className="text-xs font-semibold edufit-tabular text-role-accent block mb-1 pr-10">
                  Arsip Tahun Ajaran {selectedArchive.academic_year}
                </span>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight pr-8">
                  {selectedArchive.user_profiles?.full_name ||
                    "Rincian Arsip Siswa"}
                </h2>
              </div>

              <div className="space-y-2 max-h-[52vh] overflow-y-auto no-scrollbar">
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

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setDeleteArchiveTarget(selectedArchive)}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer badge-tint-rose edufit-tactile"
                >
                  Hapus Arsip Ini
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
          MODAL 3: KONFIRMASI HAPUS ARSIP
         ==================================================================== */}
      <AnimatePresence>
        {deleteArchiveTarget && (
          <div className="edufit-admin-theme fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() =>
                !isDeletingArchive && setDeleteArchiveTarget(null)
              }
            />
            <motion.div
              initial={{ y: 30, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-md p-5 sm:p-7 relative z-10 space-y-4 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center badge-tint-rose shrink-0">
                  <AlertTriangle size={20} />
                </div>
                <button
                  type="button"
                  disabled={isDeletingArchive}
                  onClick={() => setDeleteArchiveTarget(null)}
                  className="w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-semibold edufit-tabular text-rose-500 block">
                  Tahun Ajaran {deleteArchiveTarget.academic_year}
                </span>
                <h3 className="text-xl font-semibold tracking-tight">
                  Hapus Rekaman Arsip?
                </h3>
                <p className="text-xs sm:text-sm opacity-70 leading-relaxed">
                  Arsip milik{" "}
                  <strong>
                    {deleteArchiveTarget.user_profiles?.full_name || "Siswa"}
                  </strong>{" "}
                  akan dihapus permanen dari brankas penyimpanan.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isDeletingArchive}
                  onClick={() => setDeleteArchiveTarget(null)}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isDeletingArchive}
                  onClick={handleConfirmDeleteArchive}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer bg-rose-600 hover:bg-rose-700 text-white shadow-md disabled:opacity-50 edufit-tactile"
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