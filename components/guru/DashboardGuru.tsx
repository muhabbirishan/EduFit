"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import EarlyWarningDesk, {
  type EarlyWarningItem,
} from "@/components/shared/EarlyWarningDesk";
import SplitBenchmarkBoard, {
  type BenchmarkEntityRow,
} from "@/components/shared/SplitBenchmarkBoard";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  ChevronDown,
  Filter,
  FolderPlus,
  GraduationCap,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  School,
  Target,
  UserCheck,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ClassStudentLineChart,
  MultiClassComparisonChart,
  PhysicalProfileChart,
  type ClassSeriesOption,
  type StudentSeriesPoint,
  type TkjiRadarMetric,
} from "./DashboardGuruCharts";
import {
  DEFAULT_ACADEMIC_RULES,
  TKJI_POS_PALETTE,
  classifyEvaluationType,
  cleanDisplayClassName,
  computeStudentFinalEvaluation,
  extractClassYearLabel,
  extractFittSlotCode,
  fetchAllRowsByIdChunks,
  getAuthBearerHeaders,
  getGradeBadgeClass,
  isFittWorkoutLog,
  isProgramGradedStatus,
  isValidStudentReflectionUnit,
  normalizeAcademicRules,
  resolveReflectionScore,
  type AcademicRulesConfig,
} from "./guruShared";

const MOBILE_FLUID_EASE = [0.22, 1, 0.36, 1] as const;

const staggerReveal = (index: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: {
    duration: 0.44,
    delay: Math.min(index, 10) * 0.05,
    ease: MOBILE_FLUID_EASE,
  },
});

const SMK_KEYWORDS = [
  "tkj",
  "rpl",
  "tkr",
  "tkro",
  "tbsm",
  "akl",
  "otkp",
  "bdp",
  "dkv",
  "multimedia",
  "akuntansi",
  "perkantoran",
  "pemasaran",
  "perhotelan",
  "kuliner",
  "tata boga",
  "tataboga",
  "busana",
  "mesin",
  "pengelasan",
  "elektro",
  "listrik",
  "otomotif",
  "farmasi",
  "keperawatan",
  "jaringan",
  "rekayasa",
];

const DEFAULT_SMA_STREAMS = [
  { id: "sma-mipa-1", name: "MIPA 1" },
  { id: "sma-mipa-2", name: "MIPA 2" },
  { id: "sma-mipa-3", name: "MIPA 3" },
  { id: "sma-mipa-4", name: "MIPA 4" },
  { id: "sma-mipa-5", name: "MIPA 5" },
  { id: "sma-ips-1", name: "IPS 1" },
  { id: "sma-ips-2", name: "IPS 2" },
  { id: "sma-ips-3", name: "IPS 3" },
  { id: "sma-ips-4", name: "IPS 4" },
  { id: "sma-merdeka-1", name: "Merdeka 1" },
  { id: "sma-merdeka-2", name: "Merdeka 2" },
];

function buildAcademicYearOptions(activeYear: string): string[] {
  const match = String(activeYear || "").match(/^(\d{4})\/(\d{4})$/);
  const baseStart = match ? Number(match[1]) : 2026;
  const generated = [0, -1, -2].map(
    (offset) => `${baseStart + offset}/${baseStart + offset + 1}`
  );
  return Array.from(new Set([activeYear || "2026/2027", ...generated])).slice(
    0,
    3
  );
}

function makeShortStudentName(fullName: string): string {
  const parts = String(fullName || "Siswa")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "Siswa";
  if (parts.length === 1) return parts[0].slice(0, 12);
  const first = parts[0].slice(0, 10);
  const secondInitial = parts[1][0]?.toUpperCase() || "";
  return `${first} ${secondInitial}.`;
}

export default function DashboardGuru() {
  const router = useRouter();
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

  const [profile, setProfile] = useState<any>(null);
  const [classes, setClasses] = useState<any[]>([]);
  const [rawStudentProfiles, setRawStudentProfiles] = useState<any[]>([]);
  const [rawEvals, setRawEvals] = useState<any[]>([]);
  const [rawMetrics, setRawMetrics] = useState<any[]>([]);
  const [rawReflections, setRawReflections] = useState<any[]>([]);
  const [rawPrograms, setRawPrograms] = useState<any[]>([]);
  const [rawMatProgress, setRawMatProgress] = useState<any[]>([]);
  const [rawPractices, setRawPractices] = useState<any[]>([]);
  const [rawMaterials, setRawMaterials] = useState<any[]>([]);
  const [academicRules, setAcademicRules] = useState<AcademicRulesConfig>(
    DEFAULT_ACADEMIC_RULES
  );
  const [isLoading, setIsLoading] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  // Filter Cakupan Global 1 Halaman
  const [scopeGradeFilter, setScopeGradeFilter] = useState<number | "all">(
    "all"
  );
  const [activeYearFilter, setActiveYearFilter] = useState<string>("all");
  const userPickedFilterYearRef = useRef<boolean>(false);

  // Kelas aktif pada Grafik Perkembangan Siswa
  const [activeChartClassId, setActiveChartClassId] = useState<string | null>(
    null
  );

  // Modal Buka Sesi Kelas Baru
  const [isCreateClassModalOpen, setIsCreateClassModalOpen] = useState(false);
  const [gradeLevel, setGradeLevel] = useState<number>(10);
  const [academicYear, setAcademicYear] = useState<string>(
    DEFAULT_ACADEMIC_RULES.default_academic_year
  );
  const userPickedCreateYearRef = useRef<boolean>(false);
  const [availableClasses, setAvailableClasses] = useState<any[]>([]);
  const [selectedSchoolClass, setSelectedSchoolClass] = useState<any>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isCreatingClass, setIsCreatingClass] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Modal Pendaftaran Akun Siswa
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentPassword, setStudentPassword] = useState("");
  const [studentGender, setStudentGender] = useState<"L" | "P">("L");
  const [studentBirthDate, setStudentBirthDate] =
    useState<string>("2009-05-15");
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [isClassSelectOpen, setIsClassSelectOpen] = useState(false);
  const [isSubmittingStudent, setIsSubmittingStudent] = useState(false);
  const classSelectRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
      if (
        classSelectRef.current &&
        !classSelectRef.current.contains(e.target as Node)
      ) {
        setIsClassSelectOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const fetchDashboardData = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          setIsLoading(false);
          return;
        }

        const [profRes, clsRes, rulesRes, matsRes] = await Promise.all([
          supabase
            .from("user_profiles")
            .select("*, schools(name, school_type)")
            .eq("id", user.id)
            .single(),
          supabase
            .from("classes")
            .select(`*, student_classes(student_id)`)
            .eq("guru_id", user.id)
            .order("grade_level", { ascending: true })
            .order("created_at", { ascending: false }),
          supabase
            .from("app_settings")
            .select("value")
            .eq("key", "academic_rules")
            .maybeSingle(),
          supabase
            .from("master_materials")
            .select("id, grade_level, unit_name"),
        ]);

        if (clsRes.error) throw clsRes.error;

        const prof = profRes.data;
        const clsData = clsRes.data || [];

        const parsedRules = normalizeAcademicRules(rulesRes.data?.value);
        setAcademicRules(parsedRules);

        if (!userPickedCreateYearRef.current) {
          setAcademicYear(parsedRules.default_academic_year);
        }

        if (!userPickedFilterYearRef.current) {
          const hasActiveYearClass = clsData.some(
            (c: any) =>
              extractClassYearLabel(c, parsedRules.default_academic_year) ===
              parsedRules.default_academic_year
          );
          setActiveYearFilter(
            hasActiveYearClass ? parsedRules.default_academic_year : "all"
          );
        }

        setProfile(prof);
        setClasses(clsData);
        setRawMaterials(matsRes.data || []);

        const studentIds = clsData.flatMap((c: any) =>
          (c.student_classes || []).map((sc: any) => String(sc.student_id || ""))
        );
        const uniqueStudentIds = Array.from(new Set(studentIds)).filter(
          Boolean
        );

        if (uniqueStudentIds.length > 0) {
          const [
            stuProfiles,
            evalRows,
            metricRows,
            reflectionRows,
            programRows,
            matProgRows,
            practiceRows,
          ] = await Promise.all([
            fetchAllRowsByIdChunks<any>(
              uniqueStudentIds,
              async (chunk, from, to) =>
                await supabase
                  .from("user_profiles")
                  .select("id, full_name, gender")
                  .in("id", chunk)
                  .range(from, to)
            ),
            fetchAllRowsByIdChunks<any>(
              uniqueStudentIds,
              async (chunk, from, to) =>
                await supabase
                  .from("student_evaluation_scores")
                  .select(
                    "student_id, score, submitted_at, master_evaluations(type, title, grade_level)"
                  )
                  .in("student_id", chunk)
                  .order("submitted_at", { ascending: false })
                  .range(from, to)
            ),
            fetchAllRowsByIdChunks<any>(
              uniqueStudentIds,
              async (chunk, from, to) =>
                await supabase
                  .from("student_physical_metrics")
                  .select(
                    "student_id, calculated_bmi, bmi_category, run_60m_score, pull_up_hang_score, sit_up_score, vertical_jump_score, endurance_run_score, total_tkji_score, tkji_category, field_status, created_at"
                  )
                  .in("student_id", chunk)
                  .order("created_at", { ascending: false })
                  .range(from, to)
            ),
            fetchAllRowsByIdChunks<any>(
              uniqueStudentIds,
              async (chunk, from, to) =>
                await supabase
                  .from("student_reflections")
                  .select(
                    "id, student_id, material_id, unit_name, answer_text, grade, score"
                  )
                  .in("student_id", chunk)
                  .range(from, to)
            ),
            fetchAllRowsByIdChunks<any>(
              uniqueStudentIds,
              async (chunk, from, to) =>
                await supabase
                  .from("student_programs")
                  .select(
                    "id, student_id, type, status, score_analisis, score_fitt, score_pemulihan, score_evaluasi"
                  )
                  .in("student_id", chunk)
                  .range(from, to)
            ),
            fetchAllRowsByIdChunks<any>(
              uniqueStudentIds,
              async (chunk, from, to) =>
                await supabase
                  .from("student_material_progress")
                  .select("id, student_id, material_id, status")
                  .in("student_id", chunk)
                  .range(from, to)
            ),
            fetchAllRowsByIdChunks<any>(
              uniqueStudentIds,
              async (chunk, from, to) =>
                await supabase
                  .from("optional_practices")
                  .select(
                    "id, student_id, unit_name, slot_code, algorithm_id, rpe_level, created_at"
                  )
                  .in("student_id", chunk)
                  .order("created_at", { ascending: false })
                  .range(from, to)
            ),
          ]);

          setRawStudentProfiles(stuProfiles);
          setRawEvals(evalRows);
          setRawMetrics(metricRows);
          setRawReflections(
            reflectionRows.filter((r: any) =>
              isValidStudentReflectionUnit(r.unit_name)
            )
          );
          setRawPrograms(programRows);
          setRawMatProgress(matProgRows);
          setRawPractices(practiceRows);
        } else {
          setRawStudentProfiles([]);
          setRawEvals([]);
          setRawMetrics([]);
          setRawReflections([]);
          setRawPrograms([]);
          setRawMatProgress([]);
          setRawPractices([]);
        }

        const nowLabel = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowLabel);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Beranda Guru Diperbarui",
            `Sinkronisasi selesai pukul ${nowLabel} WIB (TA ${parsedRules.default_academic_year} · KKM ${parsedRules.kkm_cbt}).`,
            "success"
          );
        }
      } catch {
        triggerDynamicIsland(
          "Gagal Memuat Beranda",
          "Periksa koneksi internet lalu muat ulang halaman.",
          "error"
        );
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  useEffect(() => {
    fetchDashboardData(false);
  }, [fetchDashboardData]);

  const schoolType = useMemo(() => {
    const rawType = String(profile?.schools?.school_type || "").toUpperCase();
    const rawName = String(profile?.schools?.name || "").toUpperCase();
    if (rawType === "SMK" || rawName.includes("SMK")) return "SMK";
    return "SMA";
  }, [profile]);

  const academicYearOptions = useMemo(
    () => buildAcademicYearOptions(academicRules.default_academic_year),
    [academicRules.default_academic_year]
  );

  useEffect(() => {
    if (!profile?.school_id) return;
    const fetchSchoolClasses = async () => {
      const { data } = await supabase
        .from("school_classes")
        .select("*")
        .eq("school_id", profile.school_id)
        .eq("grade_level", gradeLevel)
        .order("name");

      const rawList = data || [];

      if (schoolType === "SMA") {
        const smaFiltered = rawList.filter((item: any) => {
          const lower = String(item.name || "").toLowerCase();
          return !SMK_KEYWORDS.some((kw) => lower.includes(kw));
        });

        setAvailableClasses(
          smaFiltered.length > 0 ? smaFiltered : DEFAULT_SMA_STREAMS
        );
      } else {
        setAvailableClasses(rawList);
      }
      setSelectedSchoolClass(null);
    };
    fetchSchoolClasses();
  }, [gradeLevel, profile, schoolType]);

  const gradeScopedClasses = useMemo(() => {
    if (scopeGradeFilter === "all") return classes;
    return classes.filter((c) => Number(c.grade_level) === scopeGradeFilter);
  }, [classes, scopeGradeFilter]);

  const availableYearTabs = useMemo(() => {
    const years = new Set<string>();
    classes.forEach((c) =>
      years.add(extractClassYearLabel(c, academicRules.default_academic_year))
    );
    return Array.from(years).sort().reverse();
  }, [classes, academicRules.default_academic_year]);

  const filteredClassesByScope = useMemo(() => {
    return gradeScopedClasses.filter((c) => {
      if (activeYearFilter === "all") return true;
      return (
        extractClassYearLabel(c, academicRules.default_academic_year) ===
        activeYearFilter
      );
    });
  }, [
    gradeScopedClasses,
    activeYearFilter,
    academicRules.default_academic_year,
  ]);

  useEffect(() => {
    if (filteredClassesByScope.length === 0) {
      setActiveChartClassId(null);
      return;
    }
    const exists = filteredClassesByScope.some(
      (c) => c.id === activeChartClassId
    );
    if (!exists) {
      const withStudents = filteredClassesByScope.find(
        (c) => (c.student_classes?.length || 0) > 0
      );
      setActiveChartClassId(
        withStudents ? withStudents.id : filteredClassesByScope[0].id
      );
    }
  }, [filteredClassesByScope, activeChartClassId]);

  // ============================================================================
  // AGREGASI BI, KELAYAKAN NAIK/LULUS, & VISUALISASI DATA
  // ============================================================================
  const analytics = useMemo(() => {
    const kkm = academicRules.kkm_cbt;
    const studentGradesMap = new Map<string, Set<number>>();
    const studentPrimaryClassMap = new Map<
      string,
      { classId: string; className: string; gradeLevel: number }
    >();
    const grade12StudentSet = new Set<string>();

    filteredClassesByScope.forEach((c) => {
      const g = Number(c.grade_level) || 10;
      const cName = cleanDisplayClassName(c.name);
      (c.student_classes || []).forEach((sc: any) => {
        const sId = String(sc.student_id || "");
        if (!sId) return;
        const gSet = studentGradesMap.get(sId) || new Set<number>();
        gSet.add(g);
        studentGradesMap.set(sId, gSet);
        if (!studentPrimaryClassMap.has(sId)) {
          studentPrimaryClassMap.set(sId, {
            classId: c.id,
            className: cName,
            gradeLevel: g,
          });
        }
        if (g === 12) grade12StudentSet.add(sId);
      });
    });

    const scopedStudentSet = new Set(studentGradesMap.keys());

    const profileMap = new Map<
      string,
      { fullName: string; gender: "L" | "P" }
    >();
    let maleCount = 0;
    let femaleCount = 0;

    rawStudentProfiles.forEach((sp: any) => {
      const sId = String(sp.id || "");
      if (!scopedStudentSet.has(sId)) return;
      const gRaw = String(sp.gender || "L").toUpperCase();
      const gender: "L" | "P" =
        gRaw === "P" || gRaw.includes("PUTRI") || gRaw.includes("PEREMPUAN")
          ? "P"
          : "L";
      if (gender === "P") femaleCount++;
      else maleCount++;
      profileMap.set(sId, {
        fullName: String(sp.full_name || "Siswa"),
        gender,
      });
    });

    const materialGradeById = new Map<string, number>();
    const materialGradeByUnit = new Map<string, number>();
    rawMaterials.forEach((m: any) => {
      const g = Number(m.grade_level || 0);
      if (g > 0) {
        if (m.id) materialGradeById.set(String(m.id), g);
        const uKey = String(m.unit_name || "")
          .trim()
          .toLowerCase();
        if (uKey) materialGradeByUnit.set(uKey, g);
      }
    });

    const preByStudentGrade = new Map<string, number>();
    const postByStudentGrade = new Map<string, number>();

    rawEvals.forEach((e: any) => {
      const sId = String(e.student_id || "");
      const sGrades = studentGradesMap.get(sId);
      if (!sGrades || e.score === null || e.score === undefined) return;

      const evGrade = Number(e.master_evaluations?.grade_level || 0);
      if (evGrade > 0 && !sGrades.has(evGrade)) return;

      const resolvedGrade =
        evGrade > 0 ? evGrade : Array.from(sGrades)[0] || 10;
      const key = `${sId}::${resolvedGrade}`;
      const kind = classifyEvaluationType(
        e.master_evaluations?.type,
        e.master_evaluations?.title
      );
      const val = Number(e.score);
      if (!Number.isFinite(val)) return;

      if (kind === "pretest" && !preByStudentGrade.has(key)) {
        preByStudentGrade.set(key, Math.round(val));
      } else if (kind === "posttest" && !postByStudentGrade.has(key)) {
        postByStudentGrade.set(key, Math.round(val));
      }
    });

    const preValues = Array.from(preByStudentGrade.values());
    const postValues = Array.from(postByStudentGrade.values());
    const preAvg =
      preValues.length > 0
        ? Math.round(preValues.reduce((a, b) => a + b, 0) / preValues.length)
        : 0;
    const postAvg =
      postValues.length > 0
        ? Math.round(postValues.reduce((a, b) => a + b, 0) / postValues.length)
        : 0;
    const kkmPassedTotal = postValues.filter((v) => v >= kkm).length;
    const kkmPassPct =
      postValues.length > 0
        ? Math.round((kkmPassedTotal / postValues.length) * 100)
        : 0;

    // Metrik Fisik (IMT semua cakupan + 5 Pos TKJI khusus Kelas 12)
    const latestMetricByStudent = new Map<string, any>();
    rawMetrics.forEach((m: any) => {
      const sId = String(m.student_id || "");
      if (!scopedStudentSet.has(sId)) return;
      if (!latestMetricByStudent.has(sId)) {
        latestMetricByStudent.set(sId, m);
      }
    });

    const bmiStats = { normal: 0, kurang: 0, lebih: 0, total: 0 };
    let tkjiTestedCount = 0;
    let tkjiSum = 0;

    const posBuckets = [
      { key: "run_60m_score", sum: 0, count: 0 },
      { key: "pull_up_hang_score", sum: 0, count: 0 },
      { key: "sit_up_score", sum: 0, count: 0 },
      { key: "vertical_jump_score", sum: 0, count: 0 },
      { key: "endurance_run_score", sum: 0, count: 0 },
    ];

    latestMetricByStudent.forEach((m, sId) => {
      if (grade12StudentSet.has(sId)) {
        if (m.total_tkji_score && Number(m.total_tkji_score) > 0) {
          tkjiTestedCount++;
          tkjiSum += Number(m.total_tkji_score);
        }
        posBuckets.forEach((pb) => {
          const score = Number(m[pb.key]);
          if (Number.isFinite(score) && score > 0) {
            pb.sum += score;
            pb.count += 1;
          }
        });
      }

      const cat = String(m.bmi_category || "")
        .trim()
        .toLowerCase();
      const hasValidBmi =
        (m.calculated_bmi && Number(m.calculated_bmi) > 0) || cat.length > 0;
      if (hasValidBmi) {
        if (cat.includes("normal")) {
          bmiStats.normal++;
          bmiStats.total++;
        } else if (cat.includes("kurus") || cat.includes("sangat kurus")) {
          bmiStats.kurang++;
          bmiStats.total++;
        } else if (
          cat.includes("gemuk") ||
          cat.includes("obesitas") ||
          cat.includes("berlebih") ||
          cat.includes("overweight")
        ) {
          bmiStats.lebih++;
          bmiStats.total++;
        }
      }
    });

    const avgTkjiScore =
      tkjiTestedCount > 0 ? Number((tkjiSum / tkjiTestedCount).toFixed(1)) : 0;

    const tkjiRadarData: TkjiRadarMetric[] = posBuckets.map((pb, idx) => ({
      code: TKJI_POS_PALETTE[idx].code,
      label: TKJI_POS_PALETTE[idx].label,
      shortLabel: TKJI_POS_PALETTE[idx].shortLabel,
      avgScore: pb.count > 0 ? Number((pb.sum / pb.count).toFixed(2)) : 0,
      testedCount: pb.count,
    }));

    // Refleksi (termasuk rata-rata skor per siswa untuk kalkulasi Layak Naik/Lulus)
    let pendingReflectionsCount = 0;
    let gradedReflectionsCount = 0;
    const pendingReflectionByStudent = new Map<string, number>();
    const reflectionScoreSumByStudent = new Map<
      string,
      { sum: number; count: number }
    >();

    rawReflections.forEach((r: any) => {
      const sId = String(r.student_id || "");
      const sGrades = studentGradesMap.get(sId);
      if (!sGrades) return;

      const matGrade =
        materialGradeById.get(String(r.material_id || "")) ??
        materialGradeByUnit.get(
          String(r.unit_name || "")
            .trim()
            .toLowerCase()
        ) ??
        0;
      if (matGrade > 0 && !sGrades.has(matGrade)) return;

      const resolvedScore = resolveReflectionScore(r.score, r.grade);
      const isGraded = resolvedScore !== null;
      const hasAns = Boolean(
        r.answer_text &&
          r.answer_text.trim() !== "" &&
          r.answer_text !== "Dinilai langsung oleh Guru"
      );

      if (isGraded) {
        gradedReflectionsCount++;
        const acc = reflectionScoreSumByStudent.get(sId) || {
          sum: 0,
          count: 0,
        };
        acc.sum += resolvedScore;
        acc.count += 1;
        reflectionScoreSumByStudent.set(sId, acc);
      } else if (hasAns) {
        pendingReflectionsCount++;
        pendingReflectionByStudent.set(
          sId,
          (pendingReflectionByStudent.get(sId) || 0) + 1
        );
      }
    });

    // Program FITT (termasuk skor rubrik terbaik per siswa Kelas 12)
    let pendingProgramsCount = 0;
    const pendingProgramStudentIds = new Set<string>();
    const bestFittPctByStudent = new Map<string, number>();

    rawPrograms.forEach((p: any) => {
      const sId = String(p.student_id || "");
      if (!grade12StudentSet.has(sId)) return;
      if (!isProgramGradedStatus(p)) {
        pendingProgramsCount++;
        pendingProgramStudentIds.add(sId);
      }
      const tot =
        (Number(p.score_analisis) || 0) +
        (Number(p.score_fitt) || 0) +
        (Number(p.score_pemulihan) || 0) +
        (Number(p.score_evaluasi) || 0);
      if (tot > 0) {
        const pct = Math.round((tot / 16) * 100);
        const cur = bestFittPctByStudent.get(sId) || 0;
        if (pct > cur) bestFittPctByStudent.set(sId, pct);
      }
    });

    let completedMaterialsCount = 0;
    rawMatProgress.forEach((mp: any) => {
      const sId = String(mp.student_id || "");
      const sGrades = studentGradesMap.get(sId);
      if (!sGrades) return;
      if (String(mp.status || "").toLowerCase() !== "selesai") return;
      const matGrade = materialGradeById.get(String(mp.material_id || "")) ?? 0;
      if (matGrade > 0 && !sGrades.has(matGrade)) return;
      completedMaterialsCount++;
    });

    // Hitung Kelayakan Naik Kelas / Kelulusan (Konsisten 100% dengan DirektoriSiswaGuru)
    let eligibleCount = 0;
    scopedStudentSet.forEach((sId) => {
      const clsMeta = studentPrimaryClassMap.get(sId);
      if (!clsMeta) return;
      const g = clsMeta.gradeLevel;
      const pre = preByStudentGrade.get(`${sId}::${g}`) ?? null;
      const post = postByStudentGrade.get(`${sId}::${g}`) ?? null;
      const refBucket = reflectionScoreSumByStudent.get(sId);
      const avgRef =
        refBucket && refBucket.count > 0
          ? Math.round(refBucket.sum / refBucket.count)
          : 0;
      const met = latestMetricByStudent.get(sId);
      const tkji =
        met?.total_tkji_score && Number(met.total_tkji_score) > 0
          ? Number(met.total_tkji_score)
          : null;

      const evalSummary = computeStudentFinalEvaluation({
        gradeLevel: g,
        pretestScore: pre,
        posttestScore: post,
        avgReflectionScore: avgRef,
        fittScorePct: g === 12 ? bestFittPctByStudent.get(sId) ?? 0 : null,
        tkjiScore: tkji,
        fieldStatus: met?.field_status,
        rules: academicRules,
      });

      if (evalSummary.isEligible) eligibleCount++;
    });

    const eligiblePct =
      scopedStudentSet.size > 0
        ? Math.round((eligibleCount / scopedStudentSet.size) * 100)
        : 0;

    // Sesi FITT unik & deteksi kelelahan tinggi (RPE >= 4)
    const fittSlotsByStudent = new Map<string, Set<string>>();
    const latestHighRpeByStudent = new Map<
      string,
      { rpe: number; unitName: string }
    >();

    rawPractices.forEach((pr: any) => {
      const sId = String(pr.student_id || "");
      if (!scopedStudentSet.has(sId) || !isFittWorkoutLog(pr)) return;

      const slot =
        extractFittSlotCode(pr) ||
        String(pr.unit_name || "")
          .trim()
          .toLowerCase();
      if (slot) {
        const set = fittSlotsByStudent.get(sId) || new Set<string>();
        set.add(slot);
        fittSlotsByStudent.set(sId, set);
      }

      const rpe = Number(pr.rpe_level || 0);
      if (rpe >= 4 && !latestHighRpeByStudent.has(sId)) {
        latestHighRpeByStudent.set(sId, {
          rpe,
          unitName: String(pr.unit_name || "Sesi FITT"),
        });
      }
    });

    // Seri Kelas untuk Grafik Garis, Komparasi Antar Kelas, & SplitBenchmarkBoard
    const classSeries: ClassSeriesOption[] = [];
    const benchmarkRows: BenchmarkEntityRow[] = [];

    filteredClassesByScope.forEach((cls) => {
      const g = Number(cls.grade_level) || 10;
      const cleanName = cleanDisplayClassName(cls.name);
      const shortName = cleanName.replace(/Merdeka/gi, "Mdk").trim();
      const yearLabel = extractClassYearLabel(
        cls,
        academicRules.default_academic_year
      );

      const clsStudentIds: string[] = (cls.student_classes || [])
        .map((sc: any) => String(sc.student_id || ""))
        .filter(Boolean);

      const studentsPoints: StudentSeriesPoint[] = clsStudentIds
        .map((sId) => {
          const prof = profileMap.get(sId);
          const fullName = prof?.fullName || "Siswa";
          const pre = preByStudentGrade.get(`${sId}::${g}`) ?? null;
          const post = postByStudentGrade.get(`${sId}::${g}`) ?? null;
          const gain = pre !== null && post !== null ? post - pre : null;
          const met = latestMetricByStudent.get(sId);
          const tkji =
            g === 12 && met?.total_tkji_score > 0
              ? Number(met.total_tkji_score)
              : null;

          return {
            studentId: sId,
            fullName,
            shortName: makeShortStudentName(fullName),
            gender: prof?.gender || "L",
            pretest: pre,
            posttest: post,
            gain,
            isKkmPassed: post !== null && post >= kkm,
            tkjiScore: tkji,
          };
        })
        .sort((a, b) => a.fullName.localeCompare(b.fullName));

      const preScores = studentsPoints
        .map((s) => s.pretest)
        .filter((v): v is number => v !== null);
      const postScores = studentsPoints
        .map((s) => s.posttest)
        .filter((v): v is number => v !== null);

      const avgPre = preScores.length
        ? Math.round(preScores.reduce((a, b) => a + b, 0) / preScores.length)
        : 0;
      const avgPost = postScores.length
        ? Math.round(postScores.reduce((a, b) => a + b, 0) / postScores.length)
        : 0;
      const kkmPassed = postScores.filter((v) => v >= kkm).length;
      const clsKkmPct = postScores.length
        ? Math.round((kkmPassed / postScores.length) * 100)
        : 0;
      const clsGain =
        postScores.length > 0 && preScores.length > 0 ? avgPost - avgPre : 0;

      classSeries.push({
        classId: cls.id,
        className: cleanName,
        shortName,
        gradeLevel: g,
        yearLabel,
        studentCount: clsStudentIds.length,
        avgPre,
        avgPost,
        gain: clsGain,
        kkmPassPct: clsKkmPct,
        preParticipants: preScores.length,
        postParticipants: postScores.length,
        students: studentsPoints,
      });

      const clsTkjiScores = studentsPoints
        .map((s) => s.tkjiScore)
        .filter((v): v is number => v !== null);
      const clsAvgTkji = clsTkjiScores.length
        ? Number(
            (
              clsTkjiScores.reduce((a, b) => a + b, 0) / clsTkjiScores.length
            ).toFixed(1)
          )
        : null;

      let clsFittPct: number | null = null;
      if (g === 12 && clsStudentIds.length > 0) {
        const totalSlots = clsStudentIds.reduce(
          (acc, sId) =>
            acc + Math.min(24, fittSlotsByStudent.get(sId)?.size || 0),
          0
        );
        clsFittPct = Math.round(
          (totalSlots / (clsStudentIds.length * 24)) * 100
        );
      }

      benchmarkRows.push({
        id: cls.id,
        name: cleanName,
        subtitle: `Kelas ${g} · TA ${yearLabel}`,
        gradeLevel: g,
        badgeText: `Kls ${g}`,
        studentCount: clsStudentIds.length,
        kkmPassPct: clsKkmPct,
        avgPreScore: preScores.length > 0 ? avgPre : null,
        avgPostScore: postScores.length > 0 ? avgPost : null,
        avgGain:
          preScores.length > 0 && postScores.length > 0
            ? avgPost - avgPre
            : null,
        avgTkjiScore: clsAvgTkji,
        fittCompletionPct: clsFittPct,
      });
    });

    // Item Triage untuk EarlyWarningDesk
    const earlyWarnings: EarlyWarningItem[] = [];

    scopedStudentSet.forEach((sId) => {
      const prof = profileMap.get(sId);
      const clsMeta = studentPrimaryClassMap.get(sId);
      if (!prof || !clsMeta) return;

      const contextLabel = `${clsMeta.className} · Kelas ${clsMeta.gradeLevel}`;
      const met = latestMetricByStudent.get(sId);

      if (
        String(met?.field_status || "")
          .trim()
          .toUpperCase() === "MEDIS_TUNDA"
      ) {
        earlyWarnings.push({
          id: `med-${sId}`,
          category: "medical",
          studentName: prof.fullName,
          contextLabel,
          detail:
            "Status Tunda Medis di lapangan. Pantau kesiapan sebelum tes susulan.",
          metricBadge: "Tunda Medis",
          actionLabel: "Studio Live",
          href: `/guru/live-asesmen?classId=${clsMeta.classId}`,
        });
      }

      const highRpe = latestHighRpeByStudent.get(sId);
      if (highRpe) {
        earlyWarnings.push({
          id: `rpe-${sId}`,
          category: "fatigue",
          studentName: prof.fullName,
          contextLabel,
          detail: `Melaporkan kelelahan tinggi (${highRpe.rpe}/5) pada ${highRpe.unitName}.`,
          metricBadge: `Lelah ${highRpe.rpe}/5`,
          actionLabel: "Cek FITT",
          href: `/guru/rancangan?classId=${clsMeta.classId}`,
        });
      }

      const refPending = pendingReflectionByStudent.get(sId) || 0;
      if (refPending > 0) {
        earlyWarnings.push({
          id: `ref-${sId}`,
          category: "pending_grade",
          studentName: prof.fullName,
          contextLabel,
          detail: `${refPending} jawaban refleksi materi menunggu penilaian Anda.`,
          metricBadge: `${refPending} Refleksi`,
          actionLabel: "Koreksi",
          href: `/guru/praktik?classId=${clsMeta.classId}`,
        });
      }
      if (pendingProgramStudentIds.has(sId)) {
        earlyWarnings.push({
          id: `fitt-${sId}`,
          category: "pending_grade",
          studentName: prof.fullName,
          contextLabel,
          detail: "Rancangan program latihan FITT menunggu nilai rubrik guru.",
          metricBadge: "Rubrik FITT",
          actionLabel: "Nilai",
          href: `/guru/rancangan?classId=${clsMeta.classId}`,
        });
      }

      const postScore = postByStudentGrade.get(`${sId}::${clsMeta.gradeLevel}`);
      if (postScore !== undefined && postScore < kkm) {
        earlyWarnings.push({
          id: `kkm-${sId}`,
          category: "lagging",
          studentName: prof.fullName,
          contextLabel,
          detail: `Nilai Post-Test ${postScore} masih di bawah batas KKM ${kkm}.`,
          metricBadge: `Post ${postScore}`,
          actionLabel: "Lihat Teori",
          href: `/guru/teori?classId=${clsMeta.classId}`,
        });
      }
    });

    return {
      totalStudents: scopedStudentSet.size,
      grade12StudentCount: grade12StudentSet.size,
      maleCount,
      femaleCount,
      preAvg,
      postAvg,
      preParticipants: preValues.length,
      postParticipants: postValues.length,
      kkmPassedTotal,
      kkmPassPct,
      eligibleCount,
      eligiblePct,
      avgTkjiScore,
      tkjiTestedCount,
      tkjiRadarData,
      bmiStats,
      pendingReflectionsCount,
      gradedReflectionsCount,
      pendingProgramsCount,
      completedMaterialsCount,
      classSeries,
      benchmarkRows,
      earlyWarnings,
    };
  }, [
    filteredClassesByScope,
    academicRules,
    rawStudentProfiles,
    rawMaterials,
    rawEvals,
    rawMetrics,
    rawReflections,
    rawPrograms,
    rawMatProgress,
    rawPractices,
  ]);

  const handleResetScopeFilters = () => {
    setScopeGradeFilter("all");
    userPickedFilterYearRef.current = true;
    setActiveYearFilter("all");
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingClass) return;
    if (!selectedSchoolClass) {
      triggerDynamicIsland(
        "Kelas Belum Dipilih",
        `Pilih rombel ${schoolType} yang ingin dibuka terlebih dahulu.`,
        "error"
      );
      return;
    }

    const prefix = gradeLevel === 10 ? "X" : gradeLevel === 11 ? "XI" : "XII";
    const cleanedMasterName = String(selectedSchoolClass.name || "")
      .trim()
      .replace(/^(XII|XI|X|12|11|10)\s*[-·]?\s+/i, "")
      .trim();

    const finalClassName = `${prefix} ${
      cleanedMasterName || selectedSchoolClass.name
    } [${academicYear}]`;

    const isDuplicate = classes.some(
      (c) =>
        String(c.name || "").toLowerCase() === finalClassName.toLowerCase() &&
        Number(c.grade_level) === gradeLevel
    );

    if (isDuplicate) {
      triggerDynamicIsland(
        "Kelas Sudah Ada",
        `${cleanDisplayClassName(
          finalClassName
        )} (${academicYear}) sudah terdaftar di ruang kelas Anda.`,
        "error"
      );
      return;
    }

    setIsCreatingClass(true);
    try {
      const internalCode = Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase();

      const { error } = await supabase.from("classes").insert([
        {
          guru_id: profile.id,
          school_id: profile.school_id,
          name: finalClassName,
          grade_level: gradeLevel,
          class_code: internalCode,
        },
      ]);

      if (error) {
        triggerDynamicIsland(
          "Gagal Membuka Kelas",
          error.message || "Periksa koneksi internet lalu coba lagi.",
          "error"
        );
        return;
      }

      if (scopeGradeFilter !== "all" && scopeGradeFilter !== gradeLevel) {
        setScopeGradeFilter(gradeLevel);
      }
      if (activeYearFilter !== "all" && activeYearFilter !== academicYear) {
        userPickedFilterYearRef.current = true;
        setActiveYearFilter(academicYear);
      }

      setIsCreateClassModalOpen(false);
      setSelectedSchoolClass(null);

      triggerDynamicIsland(
        "Kelas Baru Dibuka",
        `${cleanDisplayClassName(
          finalClassName
        )} (${academicYear}) siap diisi siswa.`,
        "success"
      );
      await fetchDashboardData(false);
    } finally {
      setIsCreatingClass(false);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingStudent) return;
    if (!selectedClassId) {
      triggerDynamicIsland(
        "Kelas Belum Dipilih",
        "Pilih kelas penempatan untuk siswa baru ini.",
        "error"
      );
      return;
    }
    if (studentPassword.length < 6) {
      triggerDynamicIsland(
        "Kata Sandi Terlalu Pendek",
        "Gunakan minimal 6 karakter untuk akun siswa.",
        "error"
      );
      return;
    }

    setIsSubmittingStudent(true);
    try {
      const headers = await getAuthBearerHeaders(supabase);
      const res = await fetch("/api/create-student", {
        method: "POST",
        headers,
        body: JSON.stringify({
          email: studentEmail.trim().toLowerCase(),
          password: studentPassword,
          full_name: studentName.trim(),
          gender: studentGender,
          birth_date: studentBirthDate || "2009-05-15",
          school_id: profile.school_id,
          class_id: selectedClassId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat akun siswa");

      const registeredName = studentName.trim();
      const registeredGender = studentGender;

      setIsStudentModalOpen(false);
      setStudentName("");
      setStudentEmail("");
      setStudentPassword("");
      setStudentGender("L");
      setStudentBirthDate("2009-05-15");
      setSelectedClassId("");

      triggerDynamicIsland(
        "Akun Siswa Dibuat",
        `${registeredName} (${
          registeredGender === "L" ? "Putra" : "Putri"
        }) langsung masuk ke kelas.`,
        "success"
      );
      await fetchDashboardData(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa email siswa atau koneksi internet.";
      triggerDynamicIsland("Pendaftaran Siswa Gagal", msg, "error");
    } finally {
      setIsSubmittingStudent(false);
    }
  };

  if (!mounted) return null;

  if (isLoading) {
    return (
      <div className="edufit-guru-theme h-[55vh] flex items-center justify-center font-light text-xl sm:text-2xl tracking-tight opacity-60">
        Menyiapkan Beranda Guru...
      </div>
    );
  }

  const kkm = academicRules.kkm_cbt;
  const kognitifGain =
    analytics.postParticipants > 0 && analytics.preParticipants > 0
      ? analytics.postAvg - analytics.preAvg
      : 0;

  const singleScopedClassId =
    filteredClassesByScope.length === 1 ? filteredClassesByScope[0].id : null;
  const classQuerySuffix = singleScopedClassId
    ? `?classId=${singleScopedClassId}`
    : "";

  const isFiltered = scopeGradeFilter !== "all" || activeYearFilter !== "all";
  const selectedClassObj = classes.find((c) => c.id === selectedClassId);

  return (
    <div className="edufit-guru-theme w-full pt-2 pb-10 sm:pb-12 relative">
      <DynamicIsland
        alert={islandAlert}
        onDismiss={dismissDynamicIsland}
        onPause={pauseDynamicIsland}
        onResume={resumeDynamicIsland}
        role="guru"
      />

      {/* ====================================================================
          ZONA 1: HEADER LEBAR & 3 KPI UTAMA (KONSISTEN DENGAN HALAMAN LAIN)
         ==================================================================== */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6 sm:gap-8 pb-7 sm:pb-9 mb-6 sm:mb-7 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-xs sm:text-sm font-medium mb-3 sm:mb-4 opacity-80">
            <span className="font-semibold text-role-accent">
              Portal Guru PJOK
            </span>
            <span className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <School size={15} className="text-role-accent shrink-0" />
              <span className="break-words">
                {profile?.schools?.name || "Sekolah Mitra"} ({schoolType}) · TA{" "}
                {academicRules.default_academic_year} · KKM {kkm}
              </span>
            </span>
            <span className="opacity-45">·</span>
            <button
              type="button"
              onClick={() => fetchDashboardData(true)}
              className="edufit-tabular text-role-accent underline decoration-dotted underline-offset-4 hover:opacity-100 cursor-pointer inline-flex items-center gap-1.5"
            >
              <RefreshCw size={13} />
              <span>Muat Ulang {lastSyncTime ? `(${lastSyncTime})` : ""}</span>
            </button>
          </div>
          <h1 className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light tracking-tight leading-[1.1] break-words">
            Halo, <br />
            <span className="font-semibold">
              {profile?.full_name || "Guru PJOK"}
            </span>
          </h1>
        </div>

        <div className="grid grid-cols-2 min-[425px]:grid-cols-3 gap-5 sm:flex sm:flex-wrap sm:gap-10 md:gap-12 xl:gap-14 items-start sm:items-baseline w-full xl:w-auto shrink-0 pt-2 xl:pt-0">
          <button
            type="button"
            onClick={() =>
              document
                .getElementById("daftar-kelas-aktif")
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
            className="group text-left min-w-0 cursor-pointer edufit-tactile"
          >
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none group-hover:text-role-accent transition-colors">
              {filteredClassesByScope.length}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-65 mt-2 sm:mt-3">
              Kelas Aktif
            </div>
          </button>

          <Link
            href={`/guru/siswa${classQuerySuffix}`}
            className="group block min-w-0 edufit-tactile"
          >
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-role-accent">
              {analytics.totalStudents}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-75 mt-2 sm:mt-3 flex flex-wrap items-center gap-1.5">
              <span>Siswa</span>
              <span className="px-2 py-0.5 rounded-md edufit-tabular text-xs font-semibold badge-tint-sky">
                {analytics.maleCount}L
              </span>
              <span className="px-2 py-0.5 rounded-md edufit-tabular text-xs font-semibold badge-tint-rose">
                {analytics.femaleCount}P
              </span>
            </div>
          </Link>

          <Link
            href={`/guru/teori${classQuerySuffix}`}
            className="group block min-w-0 col-span-2 min-[425px]:col-span-1 edufit-tactile"
          >
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-emerald-accent">
              {analytics.postAvg}%
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-65 mt-2 sm:mt-3">
              Post-Test
            </div>
          </Link>
        </div>
      </motion.div>

      {/* ====================================================================
          ZONA 1.5: BAR CAKUPAN DATA + 2 TOMBOL AKSI EKSPLISIT (BUKA KELAS / SISWA)
         ==================================================================== */}
      <motion.div
        {...staggerReveal(0.5)}
        className="mb-7 sm:mb-8 p-4 sm:p-5 rounded-[22px] edufit-card-primary flex flex-col xl:flex-row xl:items-center justify-between gap-4 relative z-20"
      >
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-0.5 min-w-0 flex-1">
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-role-accent shrink-0">
            <Filter size={15} />
            <span className="hidden sm:inline">Cakupan Data:</span>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-full edufit-surface-subtle shrink-0">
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
                onClick={() => {
                  setScopeGradeFilter(g.val);
                  if (g.val !== "all") setGradeLevel(g.val);
                }}
                className={`py-1.5 px-3 rounded-full text-xs sm:text-[13px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                  scopeGradeFilter === g.val
                    ? "seg-btn-active font-semibold shadow-sm"
                    : "seg-btn-idle"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          {availableYearTabs.length > 0 && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  userPickedFilterYearRef.current = true;
                  setActiveYearFilter("all");
                }}
                className={`px-3 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-all ${
                  activeYearFilter === "all"
                    ? "badge-tint-role"
                    : "edufit-surface-subtle opacity-75 hover:opacity-100"
                }`}
              >
                Semua TA ({gradeScopedClasses.length})
              </button>
              {availableYearTabs.map((yr) => {
                const countInGrade = gradeScopedClasses.filter(
                  (c) =>
                    extractClassYearLabel(
                      c,
                      academicRules.default_academic_year
                    ) === yr
                ).length;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => {
                      userPickedFilterYearRef.current = true;
                      setActiveYearFilter(yr);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs sm:text-[13px] edufit-tabular font-semibold whitespace-nowrap cursor-pointer transition-all ${
                      activeYearFilter === yr
                        ? "badge-tint-role"
                        : "edufit-surface-subtle opacity-75 hover:opacity-100"
                    }`}
                  >
                    TA {yr} ({countInGrade})
                  </button>
                );
              })}
            </div>
          )}

          {isFiltered && (
            <button
              type="button"
              onClick={handleResetScopeFilters}
              className="h-8 px-3.5 rounded-full text-xs font-semibold badge-tint-rose inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 edufit-tactile"
            >
              <RotateCcw size={12} /> Reset
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsCreateClassModalOpen(true)}
            className="h-10 px-4 sm:px-5 rounded-full text-xs sm:text-sm font-semibold edufit-surface-subtle hover:bg-[var(--role-accent-soft)] hover:text-role-accent inline-flex items-center justify-center gap-2 cursor-pointer transition-colors edufit-tactile"
          >
            <FolderPlus size={15} className="text-role-accent shrink-0" />
            <span className="truncate">Buka Kelas</span>
          </button>

          <button
            type="button"
            onClick={() => setIsStudentModalOpen(true)}
            className="h-10 px-4 sm:px-5 rounded-full text-xs sm:text-sm font-semibold btn-role-primary inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm edufit-tactile"
          >
            <UsersRound size={15} className="shrink-0" />
            <span className="truncate">Daftarkan Siswa</span>
          </button>
        </div>
      </motion.div>

      {/* ====================================================================
          ZONA 2: 4 BAR TELEMETRI ASIMETRIS KHAS EDUFIT (3 + 3 + 4 + 2 KOLOM)
         ==================================================================== */}
      <motion.div
        {...staggerReveal(1)}
        className="grid grid-cols-1 min-[425px]:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5 items-end mb-8 sm:mb-10 relative z-10"
      >
        {/* Bar 1 (Obsidian): Layak Naik / Lulus — Persis Desain DirektoriSiswa */}
        <Link
          href={`/guru/siswa${classQuerySuffix}`}
          className="lg:col-span-3 space-y-2 block group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Layak Naik / Lulus</span>
            <span className="edufit-tabular text-emerald-accent font-semibold shrink-0">
              Min {academicRules.promotion_rules.min_final_score} ·{" "}
              {analytics.eligiblePct}%
            </span>
          </div>
          <div className="min-h-[62px] py-3 px-5 flex items-center justify-between gap-2 telemetry-bar-primary">
            <span className="text-xl sm:text-2xl font-light edufit-tabular tracking-tight">
              {analytics.eligibleCount}/{analytics.totalStudents}
            </span>
            <span className="text-xs sm:text-[13px] font-semibold text-emerald-300 inline-flex items-center gap-1.5">
              <GraduationCap size={15} /> Rapor
            </span>
          </div>
        </Link>

        {/* Bar 2 (Solar Orange Soft): Ketuntasan KKM & Lonjakan Teori */}
        <Link
          href={`/guru/teori${classQuerySuffix}`}
          className="lg:col-span-3 space-y-2 block group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Ketuntasan KKM (&ge;{kkm})</span>
            <span
              className={`edufit-tabular font-semibold shrink-0 ${
                kognitifGain >= 0 ? "text-emerald-accent" : "text-rose-accent"
              }`}
            >
              {analytics.postParticipants > 0 && analytics.preParticipants > 0
                ? kognitifGain >= 0
                  ? `+${kognitifGain} poin`
                  : `${kognitifGain} poin`
                : `KKM ${kkm}`}
            </span>
          </div>
          <div className="min-h-[62px] py-3 px-5 flex items-center justify-between gap-2 telemetry-bar-accent">
            <span className="text-xl sm:text-2xl font-semibold edufit-tabular tracking-tight">
              {analytics.kkmPassPct}%
            </span>
            <span className="text-xs sm:text-[13px] font-semibold inline-flex items-center gap-1">
              Teori <ArrowUpRight size={14} />
            </span>
          </div>
        </Link>

        {/* Bar 3 (Diagonal Striped): Antrean Koreksi — 2 Tautan Terpisah Eksplisit */}
        <div className="lg:col-span-4 space-y-2 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Antrean Koreksi</span>
            <span className="edufit-tabular text-emerald-accent font-semibold shrink-0">
              {analytics.completedMaterialsCount} Modul Selesai
            </span>
          </div>
          <div className="min-h-[62px] py-3 px-5 relative overflow-hidden flex flex-wrap items-center justify-between gap-2 telemetry-bar-striped">
            <span className="text-xl sm:text-2xl font-light edufit-tabular tracking-tight whitespace-nowrap relative z-10">
              {analytics.pendingReflectionsCount +
                analytics.pendingProgramsCount}{" "}
              Tugas
            </span>
            <div className="flex flex-wrap items-center gap-1.5 relative z-10 shrink-0">
              <Link
                href={`/guru/praktik${classQuerySuffix}`}
                className="px-2.5 py-1 rounded-lg text-xs edufit-tabular font-semibold badge-tint-amber hover:brightness-95 transition-all edufit-tactile"
              >
                {analytics.pendingReflectionsCount} Refleksi &rarr;
              </Link>
              <Link
                href={`/guru/rancangan${classQuerySuffix}`}
                className="px-2.5 py-1 rounded-lg text-xs edufit-tabular font-semibold badge-tint-violet hover:brightness-95 transition-all edufit-tactile"
              >
                {analytics.pendingProgramsCount} FITT &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Bar 4 (Clean Card): Kebugaran TKJI Kelas 12 */}
        <Link
          href={`/guru/live-asesmen${
            singleScopedClassId &&
            Number(filteredClassesByScope[0]?.grade_level) === 12
              ? `?classId=${singleScopedClassId}`
              : ""
          }`}
          className="lg:col-span-2 space-y-2 block group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">TKJI Kls 12</span>
            <span className="edufit-tabular text-teal-accent font-semibold shrink-0">
              {analytics.tkjiTestedCount} Teruji
            </span>
          </div>
          <div className="min-h-[62px] py-3 px-5 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px]">
            <span className="text-xl sm:text-2xl font-semibold edufit-tabular tracking-tight text-role-accent">
              {analytics.avgTkjiScore > 0 ? `${analytics.avgTkjiScore}/25` : "—"}
            </span>
            <ArrowUpRight size={17} className="text-role-accent shrink-0" />
          </div>
        </Link>
      </motion.div>

      {/* ====================================================================
          ZONA 3: GRAFIK INTERAKTIF SEBARAN & PERKEMBANGAN SISWA PER KELAS
         ==================================================================== */}
      <div className="mb-8 sm:mb-10">
        <ClassStudentLineChart
          classOptions={analytics.classSeries}
          activeClassId={activeChartClassId}
          onSelectClass={setActiveChartClassId}
          kkm={kkm}
        />
      </div>

      {/* ====================================================================
          ZONA 4: PERBANDINGAN ANTAR KELAS (7) × PROFIL FISIK 5 POS & IMT (5)
         ==================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 items-stretch mb-8 sm:mb-10">
        <div className="xl:col-span-7 min-w-0">
          <MultiClassComparisonChart
            classOptions={analytics.classSeries}
            activeClassId={activeChartClassId}
            onSelectClass={setActiveChartClassId}
            kkm={kkm}
          />
        </div>
        <div className="xl:col-span-5 min-w-0">
          <PhysicalProfileChart
            tkjiRadarData={analytics.tkjiRadarData}
            bmiStats={analytics.bmiStats}
            avgTkjiScore={analytics.avgTkjiScore}
            tkjiTestedCount={analytics.tkjiTestedCount}
            grade12StudentCount={analytics.grade12StudentCount}
            scopeGradeFilter={scopeGradeFilter}
          />
        </div>
      </div>

      {/* ====================================================================
          ZONA 5: MEJA TRIAGE PERLU PERHATIAN (5) × DAFTAR KELAS AKTIF (7)
         ==================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 items-start mb-8 sm:mb-10">
        <div className="xl:col-span-5 min-w-0">
          <EarlyWarningDesk
            title="Perlu Perhatian Guru"
            subtitle="Prioritas medis, kelelahan latihan, antrean koreksi, dan siswa di bawah KKM"
            items={analytics.earlyWarnings}
            maxVisible={5}
            emptyTitle="Semua siswa terpantau aman"
            emptySubtitle="Tidak ada antrean mendesak atau siswa di bawah KKM pada cakupan ini."
          />
        </div>

        <section
          id="daftar-kelas-aktif"
          className="xl:col-span-7 p-5 sm:p-7 edufit-card-primary space-y-5 min-w-0 scroll-mt-24"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-xs sm:text-sm font-semibold text-role-accent block mb-1">
                Ruang Mengajar Anda
              </span>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
                Kelas Aktif ({filteredClassesByScope.length})
              </h2>
            </div>

            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <Link
                href="/guru/kurikulum"
                className="px-3.5 py-2 rounded-full font-semibold edufit-surface-subtle hover:opacity-100 inline-flex items-center gap-1.5 edufit-tactile"
              >
                <BookOpen size={14} className="text-sky-accent" />
                <span>Kurikulum</span>
              </Link>
              <Link
                href={`/guru/rancangan${classQuerySuffix}`}
                className="px-3.5 py-2 rounded-full font-semibold edufit-surface-subtle hover:opacity-100 inline-flex items-center gap-1.5 edufit-tactile"
              >
                <Target size={14} className="text-violet-accent" />
                <span>FITT</span>
              </Link>
            </div>
          </div>

          {filteredClassesByScope.length === 0 ? (
            <div className="py-12 px-5 rounded-2xl border border-dashed border-hairline text-center space-y-3">
              <p className="text-sm opacity-75">
                Belum ada kelas yang dibuka pada cakupan filter ini.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {isFiltered && (
                  <button
                    type="button"
                    onClick={handleResetScopeFilters}
                    className="h-10 px-4 rounded-full text-xs sm:text-sm font-semibold edufit-surface-subtle cursor-pointer edufit-tactile"
                  >
                    Tampilkan Semua
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsCreateClassModalOpen(true)}
                  className="h-10 px-5 rounded-full text-xs sm:text-sm font-semibold btn-role-primary cursor-pointer edufit-tactile"
                >
                  Buka Kelas Baru
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredClassesByScope.map((cls) => {
                const yearLabel = extractClassYearLabel(
                  cls,
                  academicRules.default_academic_year
                );
                const cleanName = cleanDisplayClassName(cls.name);
                const isGrade12 = Number(cls.grade_level) === 12;
                const accentClass =
                  Number(cls.grade_level) === 10
                    ? "edufit-grade-10-accent"
                    : Number(cls.grade_level) === 11
                    ? "edufit-grade-11-accent"
                    : "edufit-grade-12-accent";

                return (
                  <div
                    key={cls.id}
                    className={`edufit-roster-strip flex-col sm:flex-row sm:items-center ${accentClass}`}
                  >
                    <div className="min-w-0 flex-1 w-full">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base sm:text-lg font-semibold truncate">
                          {cleanName}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-xs font-semibold edufit-tabular ${getGradeBadgeClass(
                            cls.grade_level
                          )}`}
                        >
                          Kelas {cls.grade_level}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm opacity-65 mt-0.5 edufit-tabular">
                        {cls.student_classes?.length || 0} Siswa · TA{" "}
                        {yearLabel}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                      <Link
                        href={`/guru/siswa?classId=${cls.id}`}
                        className="flex-1 sm:flex-none h-10 px-4 rounded-full text-xs sm:text-sm font-semibold edufit-surface-subtle hover:bg-[var(--role-accent-soft)] hover:text-role-accent inline-flex items-center justify-center gap-1.5 transition-colors edufit-tactile"
                      >
                        <span>Rapor Siswa</span>
                        <ArrowUpRight size={14} />
                      </Link>
                      {isGrade12 && (
                        <Link
                          href={`/guru/live-asesmen?classId=${cls.id}`}
                          className="h-10 px-4 rounded-full text-xs sm:text-sm font-semibold badge-tint-rose inline-flex items-center justify-center gap-1.5 shrink-0 edufit-tactile"
                          title="Buka Studio Live TKJI"
                        >
                          <Radio size={14} />
                          <span>Live</span>
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* ====================================================================
          ZONA 6: PAPAN KOMPARASI & TOLOK UKUR ANTAR KELAS + EKSPOR CSV
         ==================================================================== */}
      {analytics.benchmarkRows.length > 0 && (
        <SplitBenchmarkBoard
          title="Peringkat & Tolok Ukur Antar Kelas"
          subtitle="Bandingkan ketuntasan KKM, lonjakan Pre ke Post-Test, skor TKJI, dan konsistensi latihan FITT di seluruh kelas Anda"
          entityLabel="Kelas"
          kkmThreshold={kkm}
          rows={analytics.benchmarkRows}
          csvFilenamePrefix="Komparasi_Kelas_Guru"
          onSelectEntity={(row) => router.push(`/guru/siswa?classId=${row.id}`)}
          onExportSuccess={(count) =>
            triggerDynamicIsland(
              "Laporan Komparasi Diunduh",
              `Data ${count} kelas siap dibuka di Excel.`,
              "success"
            )
          }
        />
      )}

      {/* ====================================================================
          MODAL 1: BUKA SESI KELAS BARU
         ==================================================================== */}
      <AnimatePresence>
        {isCreateClassModalOpen && (
          <div className="edufit-guru-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setIsCreateClassModalOpen(false)}
            />

            <motion.div
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.25, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-lg p-5 sm:p-7 relative z-10 max-h-[92vh] overflow-y-auto no-scrollbar edufit-sheet-modal pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
              ref={dropdownRef}
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-5" />

              <button
                type="button"
                onClick={() => setIsCreateClassModalOpen(false)}
                className="absolute top-5 right-5 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                aria-label="Tutup Buka Kelas"
              >
                <X size={18} />
              </button>

              <span className="text-xs sm:text-sm font-semibold text-role-accent block mb-1 pr-12">
                Ruang Kelas {schoolType}
              </span>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-1.5 pr-10">
                Buka Sesi Kelas Baru
              </h2>
              <p className="text-xs sm:text-sm opacity-70 mb-5 leading-relaxed">
                Pilih jenjang, tahun ajaran, dan rombel untuk membuka ruang
                mengajar baru.
              </p>

              <form onSubmit={handleCreateClass} className="space-y-4">
                <div>
                  <label className="text-xs sm:text-sm font-medium opacity-75 block mb-2">
                    Jenjang Kelas
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-full edufit-surface-subtle">
                    {[10, 11, 12].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGradeLevel(g)}
                        className={`py-2 px-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all cursor-pointer ${
                          gradeLevel === g
                            ? "seg-btn-active font-semibold shadow-sm"
                            : "seg-btn-idle"
                        }`}
                      >
                        Kelas {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs sm:text-sm font-medium opacity-75 block mb-2">
                    Tahun Ajaran
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {academicYearOptions.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => {
                          userPickedCreateYearRef.current = true;
                          setAcademicYear(yr);
                        }}
                        className={`py-2.5 px-2 rounded-full text-xs edufit-tabular font-semibold text-center whitespace-nowrap transition-all cursor-pointer ${
                          academicYear === yr
                            ? "badge-tint-role"
                            : "edufit-surface-subtle"
                        }`}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative w-full pt-1">
                  <label className="text-xs sm:text-sm font-medium opacity-75 block mb-1.5">
                    Pilih Rombel
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="w-full px-4 py-3.5 rounded-[16px] text-sm sm:text-base font-semibold cursor-pointer flex justify-between items-center gap-2 text-left edufit-surface-subtle"
                  >
                    <span className="truncate">
                      {selectedSchoolClass
                        ? `${
                            gradeLevel === 10
                              ? "X"
                              : gradeLevel === 11
                              ? "XI"
                              : "XII"
                          } ${selectedSchoolClass.name}`
                        : `Pilih Rombel Kelas ${gradeLevel}...`}
                    </span>
                    <ChevronDown
                      size={18}
                      className={`transition-transform duration-300 opacity-60 shrink-0 ${
                        isDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {isDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        className="mt-2 rounded-[20px] shadow-2xl overflow-hidden max-h-52 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                      >
                        {availableClasses.length === 0 ? (
                          <div className="p-4 text-sm opacity-65 text-center">
                            Belum ada daftar kelas untuk jenjang ini.
                          </div>
                        ) : (
                          availableClasses.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setSelectedSchoolClass(c);
                                setIsDropdownOpen(false);
                              }}
                              className={`w-full text-left px-4 py-3 text-sm font-medium cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-between gap-2 ${
                                selectedSchoolClass?.id === c.id
                                  ? "text-role-accent font-semibold"
                                  : ""
                              }`}
                            >
                              <span className="truncate">
                                {gradeLevel === 10
                                  ? "X"
                                  : gradeLevel === 11
                                  ? "XI"
                                  : "XII"}{" "}
                                {c.name}
                              </span>
                              <span className="text-xs edufit-tabular opacity-60 shrink-0">
                                {academicYear}
                              </span>
                            </button>
                          ))
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  type="submit"
                  disabled={!selectedSchoolClass || isCreatingClass}
                  className="w-full h-12 mt-2 px-5 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-35 disabled:cursor-not-allowed btn-role-primary edufit-tactile"
                >
                  <Plus size={16} strokeWidth={2.5} className="shrink-0" />
                  <span className="truncate">
                    {isCreatingClass
                      ? "Membuka Kelas..."
                      : `Buka Kelas ${gradeLevel} (${academicYear})`}
                  </span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 2: DAFTARKAN AKUN SISWA BARU
         ==================================================================== */}
      <AnimatePresence>
        {isStudentModalOpen && (
          <div className="edufit-guru-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setIsStudentModalOpen(false)}
            />

            <motion.div
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.25, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-2xl p-5 sm:p-7 md:p-8 relative z-10 max-h-[92vh] overflow-y-auto no-scrollbar edufit-sheet-modal pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-5" />

              <button
                type="button"
                onClick={() => setIsStudentModalOpen(false)}
                className="absolute top-5 right-5 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                aria-label="Tutup Pendaftaran Siswa"
              >
                <X size={18} />
              </button>

              <span className="text-xs sm:text-sm font-semibold text-role-accent block mb-1 pr-12">
                Pendaftaran Peserta Didik
              </span>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-1.5 pr-10">
                Daftarkan Akun Siswa Baru
              </h2>
              <p className="text-xs sm:text-sm opacity-70 mb-5 leading-relaxed">
                Siswa langsung masuk ke kelas yang Anda pilih dan bisa langsung
                login di aplikasi HP EduFit.
              </p>

              <form onSubmit={handleAddStudent} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="text-xs sm:text-sm font-medium opacity-75 mb-1.5 block">
                      Nama Lengkap Siswa
                    </label>
                    <input
                      required
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      type="text"
                      placeholder="Masukkan nama lengkap siswa..."
                      className="w-full px-4 py-3.5 rounded-[16px] text-sm sm:text-base font-semibold focus:outline-none edufit-surface-subtle"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-xs sm:text-sm font-medium opacity-75 mb-1.5 block">
                      Jenis Kelamin (Dasar Norma TKJI)
                    </label>
                    <div className="grid grid-cols-2 gap-2 p-1.5 rounded-full edufit-surface-subtle">
                      <button
                        type="button"
                        onClick={() => setStudentGender("L")}
                        className={`py-2.5 px-3 rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          studentGender === "L"
                            ? "badge-tint-sky shadow-sm"
                            : "seg-btn-idle"
                        }`}
                      >
                        <UserCheck size={16} /> Putra (L)
                      </button>

                      <button
                        type="button"
                        onClick={() => setStudentGender("P")}
                        className={`py-2.5 px-3 rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          studentGender === "P"
                            ? "badge-tint-rose shadow-sm"
                            : "seg-btn-idle"
                        }`}
                      >
                        <UserCheck size={16} /> Putri (P)
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs sm:text-sm font-medium opacity-75 mb-1.5 block">
                      Tanggal Lahir
                    </label>
                    <div className="relative">
                      <Calendar
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none"
                      />
                      <input
                        required
                        type="date"
                        value={studentBirthDate}
                        onChange={(e) => setStudentBirthDate(e.target.value)}
                        className="w-full pl-11 pr-3.5 py-3.5 rounded-[16px] text-sm edufit-tabular focus:outline-none edufit-surface-subtle"
                      />
                    </div>
                  </div>

                  <div ref={classSelectRef}>
                    <label className="text-xs sm:text-sm font-medium opacity-75 mb-1.5 block">
                      Penempatan Kelas
                    </label>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setIsClassSelectOpen(!isClassSelectOpen)}
                        className="w-full px-4 py-3.5 rounded-[16px] text-sm font-semibold flex items-center justify-between gap-2 cursor-pointer edufit-surface-subtle"
                      >
                        <span className="truncate">
                          {selectedClassObj
                            ? `${cleanDisplayClassName(
                                selectedClassObj.name
                              )} (${extractClassYearLabel(
                                selectedClassObj,
                                academicRules.default_academic_year
                              )})`
                            : "Pilih kelas..."}
                        </span>
                        <ChevronDown size={17} className="shrink-0 opacity-60" />
                      </button>
                      <AnimatePresence>
                        {isClassSelectOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 6 }}
                            className="absolute left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 max-h-52 overflow-y-auto p-1.5 no-scrollbar edufit-dropdown-menu"
                          >
                            {classes.map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => {
                                  setSelectedClassId(c.id);
                                  setIsClassSelectOpen(false);
                                }}
                                className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer flex items-center justify-between gap-2 ${
                                  selectedClassId === c.id
                                    ? "text-role-accent font-semibold"
                                    : ""
                                }`}
                              >
                                <span className="truncate">
                                  {cleanDisplayClassName(c.name)}
                                </span>
                                <span className="text-xs edufit-tabular opacity-60 shrink-0">
                                  TA{" "}
                                  {extractClassYearLabel(
                                    c,
                                    academicRules.default_academic_year
                                  )}
                                </span>
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs sm:text-sm font-medium opacity-75 mb-1.5 block">
                      Alamat Email Siswa
                    </label>
                    <input
                      required
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      type="email"
                      placeholder="siswa@edufit.com"
                      className="w-full px-4 py-3.5 rounded-[16px] text-sm focus:outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div>
                    <label className="text-xs sm:text-sm font-medium opacity-75 mb-1.5 block">
                      Kata Sandi Awal
                    </label>
                    <input
                      required
                      minLength={6}
                      value={studentPassword}
                      onChange={(e) => setStudentPassword(e.target.value)}
                      type="text"
                      placeholder="Minimal 6 karakter"
                      className="w-full px-4 py-3.5 rounded-[16px] text-sm focus:outline-none edufit-surface-subtle"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingStudent}
                  className="w-full h-12 mt-2 font-semibold text-sm shadow-md disabled:opacity-50 cursor-pointer btn-role-primary edufit-tactile"
                >
                  {isSubmittingStudent
                    ? "Mendaftarkan Akun..."
                    : "Buat Akun & Masukkan ke Kelas"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}