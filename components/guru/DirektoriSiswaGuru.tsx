"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Archive,
  ArrowUpRight,
  Award,
  BrainCircuit,
  Check,
  ChevronDown,
  Download,
  Dumbbell,
  FolderArchive,
  GraduationCap,
  Grid3X3,
  HeartPulse,
  LayoutGrid,
  MoveHorizontal,
  Navigation,
  Pencil,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Table2,
  Trash2,
  TrendingUp,
  Trophy,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BENTO_SHOWCASE_CLASSES,
  DEFAULT_ACADEMIC_RULES,
  TKJI_POS_PALETTE,
  calculateAgeYears,
  classifyEvaluationType,
  cleanDisplayClassName,
  computeStudentFinalEvaluation,
  downloadCsvFile,
  extractClassYearLabel,
  extractFittSlotCode,
  extractGpsRouteTracks,
  fetchAllRowsByIdChunks,
  getGradeBadgeClass,
  isFittWorkoutLog,
  isValidStudentReflectionUnit,
  normalizeAcademicRules,
  resolveAcademicPredicate,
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

function useAnimatedNumber(
  target: number,
  durationMs: number = 560,
  decimals: number = 0
): number {
  const safeTarget = Number.isFinite(target) ? target : 0;
  const [display, setDisplay] = useState<number>(safeTarget);
  const currentRef = useRef<number>(safeTarget);

  useEffect(() => {
    const startVal = currentRef.current;
    const endVal = safeTarget;

    if (Math.abs(endVal - startVal) < 0.001) {
      currentRef.current = endVal;
      setDisplay(endVal);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextRaw = startVal + (endVal - startVal) * eased;
      const factor = Math.pow(10, decimals);
      const rounded = Math.round(nextRaw * factor) / factor;

      currentRef.current = nextRaw;
      setDisplay(progress >= 1 ? endVal : rounded);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        currentRef.current = endVal;
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [safeTarget, durationMs, decimals]);

  return display;
}

interface TeacherClassRow {
  id: string;
  name: string;
  grade_level: number;
  class_code?: string | null;
  created_at?: string | null;
  schools?: { name?: string | null } | null;
}

interface HolisticStudentRow {
  studentId: string;
  fullName: string;
  email: string;
  gender: "L" | "P";
  birthDate: string;
  ageYears: number;
  classId: string;
  className: string;
  schoolName: string;
  classYear: string;
  gradeLevel: number;
  joinedAt: string | null;
  tkjiScore: number | null;
  tkjiCategory: string | null;
  pos1Score: number | null;
  pos2Score: number | null;
  pos3Score: number | null;
  pos4Score: number | null;
  pos5Score: number | null;
  bmiScore: number | null;
  bmiCategory: string | null;
  weightKg: number | null;
  heightCm: number | null;
  run60mSec: number | null;
  pullUpOrHang: number | null;
  sitUpCount: number | null;
  verticalJumpCm: number | null;
  enduranceMinSec: string | null;
  isRemedial: boolean;
  attemptCount: number;
  originalTkjiScore: number | null;
  fieldStatus: string;
  gpsPointsCount: number;
  pretestScore: number | null;
  posttestScore: number | null;
  cognitiveGain: number | null;
  completedModules: number;
  gradedReflections: number;
  avgMaterialScore: number;
  practiceNotesCount: number;
  fittSessionsCount: number;
  fittAwalScore: number | null;
  fittAkhirScore: number | null;
  finalScore: number;
  predicate: string;
  isEligible: boolean;
  promotionStatusLabel: string;
  missingReasons: string[];
  archivesCount: number;
  latestArchiveYear: string | null;
}

interface ArchiveRecord {
  id: string;
  student_id: string;
  studentName: string;
  academic_year: string;
  summary_data: Record<string, any>;
  archived_at: string;
}

const TKJI_HEATMAP_COLS = [
  { key: "pos1Score", palette: TKJI_POS_PALETTE[0] },
  { key: "pos2Score", palette: TKJI_POS_PALETTE[1] },
  { key: "pos3Score", palette: TKJI_POS_PALETTE[2] },
  { key: "pos4Score", palette: TKJI_POS_PALETTE[3] },
  { key: "pos5Score", palette: TKJI_POS_PALETTE[4] },
] as const;

function tkjiCellClass(score: number | null): string {
  if (score === null || score <= 0) return "edufit-heat-empty";
  if (score >= 4) return "edufit-heat-high";
  if (score === 3) return "edufit-heat-mid";
  return "edufit-heat-low";
}

export default function DirektoriSiswaGuru() {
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

  const [academicRules, setAcademicRules] = useState<AcademicRulesConfig>(
    DEFAULT_ACADEMIC_RULES
  );
  const academicRulesRef = useRef<AcademicRulesConfig>(DEFAULT_ACADEMIC_RULES);
  const [isInitialized, setIsInitialized] = useState(false);

  const [classes, setClasses] = useState<TeacherClassRow[]>([]);
  const [gradeFilter, setGradeFilter] = useState<number | "all">("all");
  // "all" berarti menampilkan gabungan seluruh kelas pada jenjang terpilih
  const [selectedClassId, setSelectedClassId] = useState<string>("all");
  const [isClassDropdownOpen, setIsClassDropdownOpen] = useState(false);
  const classDropdownRef = useRef<HTMLDivElement>(null);

  const [viewMode, setViewMode] = useState<
    "bento" | "table" | "heatmap" | "archives"
  >("bento");
  const [genderFilter, setGenderFilter] = useState<"all" | "L" | "P">("all");
  const [eligibilityFilter, setEligibilityFilter] = useState<
    "all" | "eligible" | "pending"
  >("all");
  const [selectedPillar, setSelectedPillar] = useState<string | null>(null);
  const [gaugeMode, setGaugeMode] = useState<"kelayakan" | "nilai" | "third">(
    "kelayakan"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  const [studentsList, setStudentsList] = useState<HolisticStudentRow[]>([]);
  const [archivesList, setArchivesList] = useState<ArchiveRecord[]>([]);
  const [academicYearInput, setAcademicYearInput] = useState(
    DEFAULT_ACADEMIC_RULES.default_academic_year
  );
  const [isArchivingClass, setIsArchivingClass] = useState(false);
  const [isArchivingSingle, setIsArchivingSingle] = useState(false);

  const [selectedStudent, setSelectedStudent] =
    useState<HolisticStudentRow | null>(null);
  const [modalMode, setModalMode] = useState<"rapor" | "edit">("rapor");
  const [editFullName, setEditFullName] = useState("");
  const [editGender, setEditGender] = useState<"L" | "P">("L");
  const [editBirthDate, setEditBirthDate] = useState("2009-05-15");
  const [editTargetClassId, setEditTargetClassId] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [removeTarget, setRemoveTarget] = useState<HolisticStudentRow | null>(
    null
  );
  const [isRemovingStudent, setIsRemovingStudent] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        classDropdownRef.current &&
        !classDropdownRef.current.contains(e.target as Node)
      ) {
        setIsClassDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    let active = true;
    async function initTeacherClasses() {
      setIsLoading(true);
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user || !active) {
          if (active) setIsLoading(false);
          return;
        }

        const [clsRes, rulesRes] = await Promise.all([
          supabase
            .from("classes")
            .select(
              "id, name, grade_level, class_code, created_at, schools(name)"
            )
            .eq("guru_id", user.id)
            .order("grade_level", { ascending: true })
            .order("created_at", { ascending: false }),
          supabase
            .from("app_settings")
            .select("value")
            .eq("key", "academic_rules")
            .maybeSingle(),
        ]);

        if (!active) return;
        if (clsRes.error) throw clsRes.error;

        const parsedRules = normalizeAcademicRules(rulesRes.data?.value);
        academicRulesRef.current = parsedRules;
        setAcademicRules(parsedRules);

        const data = (clsRes.data as TeacherClassRow[]) || [];
        setClasses(data);

        const qClassId =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("classId")
            : null;

        const matchedFromUrl = qClassId
          ? data.find((c) => c.id === qClassId) || null
          : null;

        if (matchedFromUrl) {
          setGradeFilter(Number(matchedFromUrl.grade_level) || "all");
          setSelectedClassId(matchedFromUrl.id);
          setAcademicYearInput(
            extractClassYearLabel(
              matchedFromUrl,
              parsedRules.default_academic_year
            )
          );
        } else {
          // Default: mode "Semua" langsung menampilkan seluruh kelas guru
          setGradeFilter("all");
          setSelectedClassId("all");
          setAcademicYearInput(parsedRules.default_academic_year);
        }

        setIsInitialized(true);
        if (data.length === 0) setIsLoading(false);
      } catch {
        if (active) {
          triggerDynamicIsland(
            "Gagal Memuat Kelas",
            "Periksa koneksi internet lalu muat ulang halaman.",
            "error"
          );
          setIsLoading(false);
        }
      }
    }
    initTeacherClasses();
    return () => {
      active = false;
    };
  }, [triggerDynamicIsland]);

  const filteredClassesList = useMemo(() => {
    if (gradeFilter === "all") return classes;
    return classes.filter((c) => Number(c.grade_level) === gradeFilter);
  }, [classes, gradeFilter]);

  const selectedClass = useMemo(() => {
    if (selectedClassId === "all") return null;
    return filteredClassesList.find((c) => c.id === selectedClassId) || null;
  }, [filteredClassesList, selectedClassId]);

  // Daftar kelas target yang sedang dimuat (1 kelas spesifik ATAU seluruh kelas pada jenjang aktif)
  const targetClasses = useMemo(() => {
    if (selectedClass) return [selectedClass];
    return filteredClassesList;
  }, [selectedClass, filteredClassesList]);

  const targetClassesRef = useRef<TeacherClassRow[]>([]);
  targetClassesRef.current = targetClasses;

  const targetClassesKey = useMemo(
    () => targetClasses.map((c) => c.id).join(","),
    [targetClasses]
  );

  const isMultiClassMode = selectedClass === null && targetClasses.length > 1;
  const hasGrade12InScope = useMemo(
    () => targetClasses.some((c) => Number(c.grade_level) === 12),
    [targetClasses]
  );
  const isPureGrade12Scope = useMemo(
    () =>
      targetClasses.length > 0 &&
      targetClasses.every((c) => Number(c.grade_level) === 12),
    [targetClasses]
  );

  useEffect(() => {
    setSelectedPillar(null);
    if (!hasGrade12InScope && viewMode === "heatmap") {
      setViewMode("bento");
    }
  }, [targetClassesKey, hasGrade12InScope, viewMode]);

  const handleGradeFilterChange = (g: number | "all") => {
    setGradeFilter(g);
    const nextList =
      g === "all"
        ? classes
        : classes.filter((c) => Number(c.grade_level) === g);

    if (g === "all") {
      setSelectedClassId("all");
      setAcademicYearInput(academicRules.default_academic_year);
      return;
    }

    if (nextList.length === 1) {
      setSelectedClassId(nextList[0].id);
      setAcademicYearInput(
        extractClassYearLabel(nextList[0], academicRules.default_academic_year)
      );
    } else {
      // Jika ada 2+ rombel di jenjang ini (atau 0 rombel), tampilkan semua rombel jenjang tsb
      setSelectedClassId("all");
      setAcademicYearInput(academicRules.default_academic_year);
    }
  };

  const handleSelectSpecificClass = (classIdOrAll: string) => {
    setSelectedClassId(classIdOrAll);
    setIsClassDropdownOpen(false);
    if (classIdOrAll === "all") {
      setAcademicYearInput(academicRules.default_academic_year);
    } else {
      const picked = classes.find((c) => c.id === classIdOrAll);
      if (picked) {
        setAcademicYearInput(
          extractClassYearLabel(picked, academicRules.default_academic_year)
        );
      }
    }
  };

  const fetchClassesHolisticDirectory = useCallback(
    async (
      targetClsList: TeacherClassRow[],
      rulesObj: AcademicRulesConfig,
      notifySuccess = false
    ) => {
      if (!targetClsList || targetClsList.length === 0) {
        setStudentsList([]);
        setArchivesList([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const classIds = targetClsList.map((c) => c.id);
        const classById = new Map<string, TeacherClassRow>();
        const gradeLevelsSet = new Set<number>();
        targetClsList.forEach((c) => {
          classById.set(c.id, c);
          gradeLevelsSet.add(Number(c.grade_level) || 10);
        });
        const gradeLevels = Array.from(gradeLevelsSet);

        const [scRows, matGradeRes] = await Promise.all([
          fetchAllRowsByIdChunks<any>(
            classIds,
            async (chunk, from, to) =>
              await supabase
                .from("student_classes")
                .select(
                  "student_id, class_id, joined_at, user_profiles(id, full_name, email, gender, birth_date)"
                )
                .in("class_id", chunk)
                .range(from, to)
          ),
          supabase
            .from("master_materials")
            .select("id, grade_level, unit_name")
            .in("grade_level", gradeLevels),
        ]);

        if (matGradeRes.error) throw matGradeRes.error;

        // Deduplikasi defensif berdasarkan student_id
        const uniqueScMap = new Map<string, Record<string, any>>();
        scRows.forEach((r: any) => {
          const sId = String(r.student_id || "");
          if (sId && !uniqueScMap.has(sId)) {
            uniqueScMap.set(sId, r);
          }
        });
        const list = Array.from(uniqueScMap.values());
        const studentIds = list.map((r) => String(r.student_id));

        // Peta materi valid per grade_level
        const validMatIdsByGrade = new Map<number, Set<string>>();
        const validMatUnitsByGrade = new Map<number, Set<string>>();
        (matGradeRes.data || []).forEach((m: any) => {
          const g = Number(m.grade_level) || 10;
          if (!validMatIdsByGrade.has(g)) validMatIdsByGrade.set(g, new Set());
          if (!validMatUnitsByGrade.has(g)) {
            validMatUnitsByGrade.set(g, new Set());
          }
          if (m.id) validMatIdsByGrade.get(g)!.add(String(m.id));
          const uLow = String(m.unit_name || "")
            .trim()
            .toLowerCase();
          if (uLow) validMatUnitsByGrade.get(g)!.add(uLow);
        });

        if (studentIds.length === 0) {
          setStudentsList([]);
          setArchivesList([]);
          setIsLoading(false);
          return;
        }

        const [
          metData,
          evalData,
          refData,
          progMatData,
          pracData,
          fittData,
          archData,
        ] = await Promise.all([
          fetchAllRowsByIdChunks<any>(
            studentIds,
            async (chunk, from, to) =>
              await supabase
                .from("student_physical_metrics")
                .select("*")
                .in("student_id", chunk)
                .order("created_at", { ascending: false })
                .range(from, to)
          ),
          fetchAllRowsByIdChunks<any>(
            studentIds,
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
            studentIds,
            async (chunk, from, to) =>
              await supabase
                .from("student_reflections")
                .select("student_id, material_id, unit_name, grade, score")
                .in("student_id", chunk)
                .range(from, to)
          ),
          fetchAllRowsByIdChunks<any>(
            studentIds,
            async (chunk, from, to) =>
              await supabase
                .from("student_material_progress")
                .select("student_id, material_id, status")
                .in("student_id", chunk)
                .range(from, to)
          ),
          fetchAllRowsByIdChunks<any>(
            studentIds,
            async (chunk, from, to) =>
              await supabase
                .from("optional_practices")
                .select(
                  "student_id, unit_name, slot_code, algorithm_id, teacher_note, score"
                )
                .in("student_id", chunk)
                .range(from, to)
          ),
          fetchAllRowsByIdChunks<any>(
            studentIds,
            async (chunk, from, to) =>
              await supabase
                .from("student_programs")
                .select(
                  "student_id, type, score_analisis, score_fitt, score_pemulihan, score_evaluasi"
                )
                .in("student_id", chunk)
                .range(from, to)
          ),
          fetchAllRowsByIdChunks<any>(
            studentIds,
            async (chunk, from, to) =>
              await supabase
                .from("legacy_archives")
                .select("*")
                .in("student_id", chunk)
                .order("archived_at", { ascending: false })
                .range(from, to)
          ),
        ]);

        const latestMetByStudent: Record<string, Record<string, any>> = {};
        metData.forEach((m: any) => {
          const sId = String(m.student_id || "");
          if (sId && !latestMetByStudent[sId]) {
            latestMetByStudent[sId] = m;
          }
        });

        const nameMap: Record<string, string> = {};
        list.forEach((r) => {
          nameMap[String(r.student_id)] = String(
            r.user_profiles?.full_name || "Siswa"
          );
        });

        const formattedArchives: ArchiveRecord[] = archData
          .map((a: any) => ({
            id: String(a.id),
            student_id: String(a.student_id),
            studentName: nameMap[String(a.student_id)] || "Siswa",
            academic_year: String(a.academic_year || ""),
            summary_data:
              a.summary_data && typeof a.summary_data === "object"
                ? a.summary_data
                : {},
            archived_at: String(a.archived_at || ""),
          }))
          .sort(
            (a, b) =>
              new Date(b.archived_at || 0).getTime() -
              new Date(a.archived_at || 0).getTime()
          );
        setArchivesList(formattedArchives);

        const rows: HolisticStudentRow[] = list
          .map((r) => {
            const sId = String(r.student_id);
            const prof = r.user_profiles || {};
            const m = latestMetByStudent[sId] || {};
            const stuClass =
              classById.get(String(r.class_id || "")) || targetClsList[0];
            const gradeLevel = Number(stuClass?.grade_level) || 10;
            const cleanClsName = cleanDisplayClassName(stuClass?.name);
            const schoolName = String(
              stuClass?.schools?.name || "Sekolah Mitra"
            );
            const clsYear = extractClassYearLabel(
              stuClass,
              rulesObj.default_academic_year
            );

            const validMatIds =
              validMatIdsByGrade.get(gradeLevel) || new Set<string>();
            const validMatUnits =
              validMatUnitsByGrade.get(gradeLevel) || new Set<string>();

            const rawGender = String(prof.gender || m.gender || "L")
              .trim()
              .toUpperCase();
            const gender: "L" | "P" = rawGender.startsWith("P") ? "P" : "L";
            const birthDate = String(
              prof.birth_date || m.birth_date || "2009-05-15"
            );

            const myEvals = evalData.filter(
              (e: any) => String(e.student_id) === sId
            );
            let pre: number | null = null;
            let post: number | null = null;
            myEvals.forEach((ev: any) => {
              if (ev.score === null || ev.score === undefined) return;
              const evGrade = Number(ev.master_evaluations?.grade_level || 0);
              if (evGrade > 0 && evGrade !== gradeLevel) return;
              const kind = classifyEvaluationType(
                ev.master_evaluations?.type,
                ev.master_evaluations?.title
              );
              const scoreNum = Math.round(Number(ev.score));
              if (kind === "pretest" && pre === null) pre = scoreNum;
              if (kind === "posttest" && post === null) post = scoreNum;
            });
            const gain = pre !== null && post !== null ? post - pre : null;

            const myRefs = refData.filter((rf: any) => {
              if (String(rf.student_id) !== sId) return false;
              if (!isValidStudentReflectionUnit(rf.unit_name)) return false;
              if (validMatIds.size === 0) return true;
              const mId = String(rf.material_id || "");
              const uLow = String(rf.unit_name || "")
                .trim()
                .toLowerCase();
              return validMatIds.has(mId) || validMatUnits.has(uLow);
            });

            let refSum = 0;
            let gradedReflectionsCount = 0;
            myRefs.forEach((rf: any) => {
              const resolved = resolveReflectionScore(rf.score, rf.grade);
              if (resolved !== null) {
                refSum += resolved;
                gradedReflectionsCount += 1;
              }
            });
            const avgMaterialScore =
              gradedReflectionsCount > 0
                ? Math.round(refSum / gradedReflectionsCount)
                : 0;

            const myProg = progMatData.filter((pm: any) => {
              if (String(pm.student_id) !== sId) return false;
              if (String(pm.status || "").toLowerCase() !== "selesai") {
                return false;
              }
              if (validMatIds.size > 0 && pm.material_id) {
                return validMatIds.has(String(pm.material_id));
              }
              return true;
            });

            const allMyOptional = pracData.filter(
              (pr: any) => String(pr.student_id) === sId
            );
            const myPracs = allMyOptional.filter(
              (pr: any) =>
                !isFittWorkoutLog(pr) &&
                pr.teacher_note &&
                String(pr.teacher_note).trim() !== ""
            );
            const fittSlotSet = new Set<string>();
            allMyOptional.forEach((pr: any) => {
              if (!isFittWorkoutLog(pr)) return;
              const slot =
                extractFittSlotCode(pr) ||
                String(pr.unit_name || "")
                  .trim()
                  .toLowerCase();
              if (slot) fittSlotSet.add(slot);
            });
            const fittSessionsCount = Math.min(24, fittSlotSet.size);

            const myFitts = fittData.filter(
              (fp: any) => String(fp.student_id) === sId
            );
            const fAwal = myFitts.find(
              (fp: any) => String(fp.type || "awal").toLowerCase() === "awal"
            );
            const fAkhir = myFitts.find(
              (fp: any) => String(fp.type || "").toLowerCase() === "akhir"
            );

            const calcFittPct = (rec: any) => {
              if (!rec) return null;
              const tot =
                (Number(rec.score_analisis) || 0) +
                (Number(rec.score_fitt) || 0) +
                (Number(rec.score_pemulihan) || 0) +
                (Number(rec.score_evaluasi) || 0);
              return tot > 0 ? Math.round((tot / 16) * 100) : null;
            };

            const fittAwalScore = calcFittPct(fAwal);
            const fittAkhirScore = calcFittPct(fAkhir);
            const bestFittPct = fittAkhirScore ?? fittAwalScore ?? 0;

            const tkjiScore =
              m.total_tkji_score && Number(m.total_tkji_score) > 0
                ? Number(m.total_tkji_score)
                : null;

            const parsePos = (v: unknown): number | null => {
              const n = Number(v);
              return Number.isFinite(n) && n > 0 ? n : null;
            };

            const evalSummary = computeStudentFinalEvaluation({
              gradeLevel,
              pretestScore: pre,
              posttestScore: post,
              avgReflectionScore: avgMaterialScore,
              fittScorePct: gradeLevel === 12 ? bestFittPct : null,
              tkjiScore,
              fieldStatus: m.field_status,
              rules: rulesObj,
            });

            const myArchives = formattedArchives.filter(
              (ar) => ar.student_id === sId
            );

            const gpsTracks = extractGpsRouteTracks(m.run_route_json);

            return {
              studentId: sId,
              fullName: String(prof.full_name || "Siswa"),
              email: String(prof.email || "-"),
              gender,
              birthDate,
              ageYears: calculateAgeYears(birthDate),
              classId: stuClass?.id || String(r.class_id || ""),
              className: cleanClsName,
              schoolName,
              classYear: clsYear,
              gradeLevel,
              joinedAt: r.joined_at ? String(r.joined_at) : null,
              tkjiScore,
              tkjiCategory: m.tkji_category ? String(m.tkji_category) : null,
              pos1Score: parsePos(m.run_60m_score),
              pos2Score: parsePos(m.pull_up_hang_score),
              pos3Score: parsePos(m.sit_up_score),
              pos4Score: parsePos(m.vertical_jump_score),
              pos5Score: parsePos(m.endurance_run_score),
              bmiScore:
                m.calculated_bmi && Number(m.calculated_bmi) > 0
                  ? Number(m.calculated_bmi)
                  : null,
              bmiCategory: m.bmi_category ? String(m.bmi_category) : null,
              weightKg:
                m.weight_kg && Number(m.weight_kg) > 0
                  ? Number(m.weight_kg)
                  : null,
              heightCm:
                m.height_cm && Number(m.height_cm) > 0
                  ? Number(m.height_cm)
                  : null,
              run60mSec: m.run_60m_sec ? Number(m.run_60m_sec) : null,
              pullUpOrHang:
                gender === "L"
                  ? m.pull_up_count ?? null
                  : m.bent_arm_hang_sec ?? null,
              sitUpCount: m.sit_up_count ?? null,
              verticalJumpCm: m.vertical_jump_cm ?? null,
              enduranceMinSec: m.endurance_run_min_sec || null,
              isRemedial: Boolean(m.is_remedial),
              attemptCount: Number(m.attempt_count) || 1,
              originalTkjiScore:
                m.original_tkji_score !== null &&
                m.original_tkji_score !== undefined
                  ? Number(m.original_tkji_score)
                  : null,
              fieldStatus: String(m.field_status || "NORMAL").toUpperCase(),
              gpsPointsCount: gpsTracks.totalPointsCount,
              pretestScore: pre,
              posttestScore: post,
              cognitiveGain: gain,
              completedModules: myProg.length,
              gradedReflections: gradedReflectionsCount,
              avgMaterialScore,
              practiceNotesCount: myPracs.length,
              fittSessionsCount,
              fittAwalScore,
              fittAkhirScore,
              finalScore: evalSummary.finalScore,
              predicate: evalSummary.predicate,
              isEligible: evalSummary.isEligible,
              promotionStatusLabel: evalSummary.statusLabel,
              missingReasons: evalSummary.missingReasons,
              archivesCount: myArchives.length,
              latestArchiveYear: myArchives[0]?.academic_year || null,
            };
          })
          .sort((a, b) => a.fullName.localeCompare(b.fullName));

        setStudentsList(rows);
        setSelectedStudent((prev) =>
          prev ? rows.find((r) => r.studentId === prev.studentId) || null : null
        );
        const nowStr = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowStr);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Data Siswa Diperbarui",
            `${rows.length} rapor dari ${targetClsList.length} kelas diperbarui pukul ${nowStr} WIB.`,
            "success"
          );
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Periksa koneksi internet lalu muat ulang.";
        triggerDynamicIsland("Gagal Memuat Data Siswa", msg, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  // Memicu fetch tepat 1x setiap kali daftar kelas target berubah (termasuk saat kosong)
  useEffect(() => {
    if (!isInitialized) return;
    fetchClassesHolisticDirectory(
      targetClassesRef.current,
      academicRulesRef.current,
      false
    );
  }, [isInitialized, targetClassesKey, fetchClassesHolisticDirectory]);

  const openStudentModal = (
    st: HolisticStudentRow,
    mode: "rapor" | "edit" = "rapor"
  ) => {
    setSelectedStudent(st);
    setModalMode(mode);
    setEditFullName(st.fullName);
    setEditGender(st.gender);
    setEditBirthDate(st.birthDate || "2009-05-15");
    setEditTargetClassId(st.classId);
  };

  const handleSaveStudentProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || isSavingProfile) return;
    setIsSavingProfile(true);
    try {
      const { error: profErr } = await supabase
        .from("user_profiles")
        .update({
          full_name: editFullName.trim(),
          gender: editGender,
          birth_date: editBirthDate,
          updated_at: new Date().toISOString(),
        })
        .eq("id", selectedStudent.studentId);

      if (profErr) throw profErr;

      const demographicChanged =
        editGender !== selectedStudent.gender ||
        editBirthDate !== selectedStudent.birthDate;

      if (selectedStudent.tkjiScore === null) {
        await supabase
          .from("student_physical_metrics")
          .update({
            gender: editGender,
            birth_date: editBirthDate,
          })
          .eq("student_id", selectedStudent.studentId);
      }

      if (editTargetClassId && editTargetClassId !== selectedStudent.classId) {
        const { error: moveErr } = await supabase
          .from("student_classes")
          .update({ class_id: editTargetClassId })
          .eq("student_id", selectedStudent.studentId);
        if (moveErr) throw moveErr;
      }

      triggerDynamicIsland(
        "Biodata Siswa Diperbarui",
        demographicChanged && selectedStudent.tkjiScore !== null
          ? `Profil ${editFullName.trim()} disimpan. Skor TKJI terdahulu tetap dijaga.`
          : `Perubahan data ${editFullName.trim()} telah disimpan.`,
        "success"
      );
      await fetchClassesHolisticDirectory(
        targetClassesRef.current,
        academicRulesRef.current,
        false
      );
      setSelectedStudent(null);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Memperbarui Profil", msg, "error");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleConfirmRemoveFromClass = async () => {
    if (!removeTarget || isRemovingStudent) return;
    setIsRemovingStudent(true);
    try {
      const { error } = await supabase
        .from("student_classes")
        .delete()
        .eq("student_id", removeTarget.studentId)
        .eq("class_id", removeTarget.classId);

      if (error) throw error;

      const removedName = removeTarget.fullName;
      const removedClass = removeTarget.className;
      setRemoveTarget(null);
      setSelectedStudent(null);
      triggerDynamicIsland(
        "Siswa Dilepas dari Kelas",
        `${removedName} telah dikeluarkan dari ${removedClass}.`,
        "info"
      );
      await fetchClassesHolisticDirectory(
        targetClassesRef.current,
        academicRulesRef.current,
        false
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Mengeluarkan Siswa", msg, "error");
    } finally {
      setIsRemovingStudent(false);
    }
  };

  const buildArchiveSummaryPayload = (st: HolisticStudentRow) => ({
    school_name: st.schoolName,
    class_name: st.className,
    grade_level: st.gradeLevel,
    gender: st.gender,
    pretest_avg: st.pretestScore ?? "-",
    posttest_avg: st.posttestScore ?? "-",
    pretest_score: st.pretestScore,
    posttest_score: st.posttestScore,
    cognitive_gain: st.cognitiveGain,
    reflection_avg: st.avgMaterialScore,
    fitt_rubric_pct:
      st.gradeLevel === 12
        ? st.fittAkhirScore ?? st.fittAwalScore ?? 0
        : "-",
    final_score: st.finalScore,
    holistic_index: st.finalScore,
    predicate: st.predicate,
    promotion_status: st.promotionStatusLabel,
    tkji_score: st.tkjiScore !== null ? `${st.tkjiScore}/25` : "-",
    tkji_category: st.tkjiCategory || "-",
    bmi_score: st.bmiScore ?? "-",
    bmi_category: st.bmiCategory || "-",
    fitt_sessions_done:
      st.gradeLevel === 12 ? `${st.fittSessionsCount}/24` : "-",
    medical_status:
      st.fieldStatus === "MEDIS_TUNDA" ? "Tunda Medis" : "Normal",
  });

  const handleArchiveSingleStudent = async (st: HolisticStudentRow) => {
    if (isArchivingSingle) return;
    setIsArchivingSingle(true);
    try {
      const yearLabel =
        academicYearInput.trim() || academicRules.default_academic_year;
      const summaryPayload = buildArchiveSummaryPayload(st);
      const nowIso = new Date().toISOString();

      const existing = archivesList.find(
        (a) => a.student_id === st.studentId && a.academic_year === yearLabel
      );

      if (existing) {
        const { error } = await supabase
          .from("legacy_archives")
          .update({ summary_data: summaryPayload, archived_at: nowIso })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("legacy_archives").insert({
          student_id: st.studentId,
          academic_year: yearLabel,
          summary_data: summaryPayload,
          archived_at: nowIso,
        });
        if (error) throw error;
      }

      triggerDynamicIsland(
        `Arsip Disimpan (${yearLabel})`,
        `Rapor ${st.fullName} (Nilai ${st.finalScore} · ${st.promotionStatusLabel}) tersimpan di arsip.`,
        "success"
      );
      await fetchClassesHolisticDirectory(
        targetClassesRef.current,
        academicRulesRef.current,
        false
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Arsip", msg, "error");
    } finally {
      setIsArchivingSingle(false);
    }
  };

  const handleArchiveEntireClass = async () => {
    if (studentsList.length === 0 || isArchivingClass) return;
    setIsArchivingClass(true);
    try {
      const yearLabel =
        academicYearInput.trim() || academicRules.default_academic_year;
      const nowIso = new Date().toISOString();

      const existingMap = new Map<string, string>();
      archivesList.forEach((a) => {
        if (a.academic_year === yearLabel && a.student_id) {
          existingMap.set(a.student_id, a.id);
        }
      });

      const toInsert: Array<Record<string, unknown>> = [];
      const toUpdate: Array<{ id: string; payload: Record<string, unknown> }> =
        [];

      studentsList.forEach((st) => {
        const summaryPayload = buildArchiveSummaryPayload(st);
        const exId = existingMap.get(st.studentId);
        if (exId) {
          toUpdate.push({
            id: exId,
            payload: { summary_data: summaryPayload, archived_at: nowIso },
          });
        } else {
          toInsert.push({
            student_id: st.studentId,
            academic_year: yearLabel,
            summary_data: summaryPayload,
            archived_at: nowIso,
          });
        }
      });

      if (toInsert.length > 0) {
        const { error } = await supabase
          .from("legacy_archives")
          .insert(toInsert);
        if (error) throw error;
      }
      if (toUpdate.length > 0) {
        const updateResults = await Promise.all(
          toUpdate.map((u) =>
            supabase.from("legacy_archives").update(u.payload).eq("id", u.id)
          )
        );
        const failed = updateResults.find((res) => res.error);
        if (failed?.error) throw failed.error;
      }

      const scopeTitle = selectedClass
        ? cleanDisplayClassName(selectedClass.name)
        : gradeFilter === "all"
        ? "Semua Kelas"
        : `Kelas ${gradeFilter}`;

      triggerDynamicIsland(
        `Arsip ${scopeTitle} Selesai`,
        `${studentsList.length} rapor siswa disimpan ke arsip (${yearLabel}).`,
        "success"
      );
      await fetchClassesHolisticDirectory(
        targetClassesRef.current,
        academicRulesRef.current,
        false
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Arsip Kelas", msg, "error");
    } finally {
      setIsArchivingClass(false);
    }
  };

  const filteredStudents = useMemo(() => {
    return studentsList.filter((s) => {
      if (genderFilter !== "all" && s.gender !== genderFilter) return false;
      if (eligibilityFilter === "eligible" && !s.isEligible) return false;
      if (eligibilityFilter === "pending" && s.isEligible) return false;
      if (
        searchQuery &&
        !s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !s.email.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !s.className.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [studentsList, genderFilter, eligibilityFilter, searchQuery]);

  const heatmapStudents = useMemo(
    () => filteredStudents.filter((s) => s.gradeLevel === 12),
    [filteredStudents]
  );

  const stats = useMemo(() => {
    const totalClass = studentsList.length;
    const maleClass = studentsList.filter((s) => s.gender === "L").length;
    const femaleClass = studentsList.filter((s) => s.gender === "P").length;

    const targetList = filteredStudents;
    const total = targetList.length;
    const maleScoped = targetList.filter((s) => s.gender === "L").length;
    const femaleScoped = targetList.filter((s) => s.gender === "P").length;

    const eligibleCount = targetList.filter((s) => s.isEligible).length;
    const eligiblePct =
      total > 0 ? Math.round((eligibleCount / total) * 100) : 0;

    const grade12Scoped = targetList.filter((s) => s.gradeLevel === 12);
    const withTkji = grade12Scoped.filter((s) => s.tkjiScore !== null);
    const avgTkjiPct = withTkji.length
      ? Math.round(
          withTkji.reduce(
            (acc, curr) =>
              acc + Math.round(((curr.tkjiScore || 0) / 25) * 100),
            0
          ) / withTkji.length
        )
      : 0;

    const withPre = targetList.filter((s) => s.pretestScore !== null);
    const avgPre = withPre.length
      ? Math.round(
          withPre.reduce((acc, curr) => acc + (curr.pretestScore || 0), 0) /
            withPre.length
        )
      : 0;

    const withPost = targetList.filter((s) => s.posttestScore !== null);
    const avgCognitive = withPost.length
      ? Math.round(
          withPost.reduce((acc, curr) => acc + (curr.posttestScore || 0), 0) /
            withPost.length
        )
      : 0;

    const avgFinalScore = total
      ? Math.round(
          targetList.reduce((acc, curr) => acc + curr.finalScore, 0) / total
        )
      : 0;

    const avgMaterial = total
      ? Math.round(
          targetList.reduce((acc, curr) => acc + curr.avgMaterialScore, 0) /
            total
        )
      : 0;

    const withFitt = grade12Scoped.filter(
      (s) => s.fittAkhirScore !== null || s.fittAwalScore !== null
    );
    const avgFitt = withFitt.length
      ? Math.round(
          withFitt.reduce(
            (acc, curr) =>
              acc + (curr.fittAkhirScore ?? curr.fittAwalScore ?? 0),
            0
          ) / withFitt.length
        )
      : 0;

    const posAverages: Record<string, string> = {};
    TKJI_HEATMAP_COLS.forEach((col) => {
      const vals = heatmapStudents
        .map((s) => s[col.key])
        .filter((v): v is number => v !== null && v > 0);
      posAverages[col.key] =
        vals.length > 0
          ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)
          : "—";
    });

    return {
      totalClass,
      maleClass,
      femaleClass,
      total,
      maleScoped,
      femaleScoped,
      eligibleCount,
      eligiblePct,
      tkjiCount: withTkji.length,
      avgTkjiPct,
      avgPre,
      avgCognitive,
      avgMaterial,
      avgFitt,
      avgFinalScore,
      posAverages,
    };
  }, [studentsList, filteredStudents, heatmapStudents]);

  const pillarBars = useMemo(() => {
    if (hasGrade12InScope) {
      return [
        {
          key: "fisik",
          label: isPureGrade12Scope ? "Fisik" : "Fisik XII",
          fullTitle: "Kebugaran Fisik Kelas XII (TKJI)",
          pct: stats.avgTkjiPct,
          fillClass: "chart-fill-emerald",
          textClass: "text-emerald-accent",
        },
        {
          key: "kognitif",
          label: "Teori",
          fullTitle: "Ujian Pemahaman (Post-Test)",
          pct: stats.avgCognitive,
          fillClass: "chart-fill-sky",
          textClass: "text-sky-accent",
        },
        {
          key: "materi",
          label: "Refleksi",
          fullTitle: "Koreksi Refleksi Materi",
          pct: stats.avgMaterial,
          fillClass: "chart-fill-role",
          textClass: "text-role-accent",
        },
        {
          key: "fitt",
          label: isPureGrade12Scope ? "FITT" : "FITT XII",
          fullTitle: "Rancangan Program FITT Kelas XII",
          pct: stats.avgFitt,
          fillClass: "chart-fill-violet",
          textClass: "text-violet-accent",
        },
      ];
    }

    return [
      {
        key: "pretest",
        label: "Pre-Test",
        fullTitle: "Ujian Awal (Pre-Test)",
        pct: stats.avgPre,
        fillClass: "chart-fill-sky",
        textClass: "text-sky-accent",
      },
      {
        key: "kognitif",
        label: "Post-Test",
        fullTitle: "Ujian Akhir (Post-Test)",
        pct: stats.avgCognitive,
        fillClass: "chart-fill-emerald",
        textClass: "text-emerald-accent",
      },
      {
        key: "materi",
        label: "Refleksi",
        fullTitle: "Koreksi Refleksi Materi",
        pct: stats.avgMaterial,
        fillClass: "chart-fill-role",
        textClass: "text-role-accent",
      },
    ];
  }, [hasGrade12InScope, isPureGrade12Scope, stats]);

  const activePillarObj = selectedPillar
    ? pillarBars.find((p) => p.key === selectedPillar) || null
    : null;

  const activeGaugePct =
    gaugeMode === "kelayakan"
      ? stats.eligiblePct
      : gaugeMode === "nilai"
      ? stats.avgFinalScore
      : isPureGrade12Scope
      ? stats.avgTkjiPct
      : stats.avgCognitive;

  const animatedGaugePct = useAnimatedNumber(activeGaugePct, 560, 0);
  const animatedPillarScore = useAnimatedNumber(
    activePillarObj ? activePillarObj.pct : stats.avgFinalScore,
    520,
    0
  );
  const animatedFinalScoreKpi = useAnimatedNumber(stats.avgFinalScore, 520, 0);
  const animatedEligiblePctKpi = useAnimatedNumber(stats.eligiblePct, 520, 0);

  const appreciationPodium = useMemo(() => {
    const gainCandidates = [...filteredStudents]
      .filter((s) => s.cognitiveGain !== null && s.cognitiveGain > 0)
      .sort((a, b) => {
        const diff = (b.cognitiveGain || 0) - (a.cognitiveGain || 0);
        if (diff !== 0) return diff;
        return (b.posttestScore || 0) - (a.posttestScore || 0);
      });
    const mostImproved = gainCandidates[0] || null;

    const consistencyCandidates = isPureGrade12Scope
      ? [...filteredStudents]
          .filter((s) => s.fittSessionsCount > 0)
          .sort((a, b) => {
            if (b.fittSessionsCount !== a.fittSessionsCount) {
              return b.fittSessionsCount - a.fittSessionsCount;
            }
            return b.finalScore - a.finalScore;
          })
      : [...filteredStudents]
          .filter((s) => s.gradedReflections > 0 || s.completedModules > 0)
          .sort((a, b) => {
            if (b.avgMaterialScore !== a.avgMaterialScore) {
              return b.avgMaterialScore - a.avgMaterialScore;
            }
            return b.completedModules - a.completedModules;
          });
    const mostConsistent = consistencyCandidates[0] || null;

    const fitnessCandidates = isPureGrade12Scope
      ? [...filteredStudents]
          .filter((s) => s.tkjiScore !== null && s.tkjiScore > 0)
          .sort((a, b) => (b.tkjiScore || 0) - (a.tkjiScore || 0))
      : [...filteredStudents]
          .filter((s) => s.finalScore > 0)
          .sort((a, b) => b.finalScore - a.finalScore);
    const topFitnessOrScore = fitnessCandidates[0] || null;

    return {
      isGrade12: isPureGrade12Scope,
      mostImproved,
      mostConsistent,
      topFitnessOrScore,
      hasAny: Boolean(mostImproved || mostConsistent || topFitnessOrScore),
    };
  }, [filteredStudents, isPureGrade12Scope]);

  const handleExportHolisticCSV = () => {
    if (filteredStudents.length === 0) {
      triggerDynamicIsland(
        "Data Kosong",
        "Tidak ada data siswa untuk diunduh.",
        "error"
      );
      return;
    }
    const rawFileLabel = selectedClass
      ? cleanDisplayClassName(selectedClass.name)
      : gradeFilter === "all"
      ? "Semua_Kelas"
      : `Semua_Kelas_${gradeFilter}`;
    const safeClassFile = rawFileLabel.replace(/[^a-zA-Z0-9]/g, "_");

    downloadCsvFile(
      `Rapor_Siswa_${safeClassFile || "Kelas"}_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`,
      [
        [
          "Nama Lengkap",
          "Email",
          "L/P",
          "Tanggal Lahir",
          "Usia",
          "Kelas",
          "Tahun Ajaran",
          "Pre-Test",
          "Post-Test",
          "Selisih",
          "Rata Refleksi",
          "FITT Awal",
          "FITT Akhir",
          "Pos 1 (60m)",
          "Pos 2 (Gantung)",
          "Pos 3 (Sit-Up)",
          "Pos 4 (Loncat)",
          "Pos 5 (Lari Jauh)",
          "Skor TKJI (/25)",
          "Kategori TKJI",
          "IMT",
          "Kategori IMT",
          "Status Lapangan",
          "Nilai Akhir",
          "Predikat Rapor",
          "Status Kelayakan",
        ],
        ...filteredStudents.map((s) => [
          s.fullName,
          s.email,
          s.gender,
          s.birthDate,
          s.ageYears,
          s.className,
          s.classYear,
          s.pretestScore ?? "-",
          s.posttestScore ?? "-",
          s.cognitiveGain ?? "-",
          s.avgMaterialScore,
          s.fittAwalScore ?? "-",
          s.fittAkhirScore ?? "-",
          s.pos1Score ?? "-",
          s.pos2Score ?? "-",
          s.pos3Score ?? "-",
          s.pos4Score ?? "-",
          s.pos5Score ?? "-",
          s.tkjiScore ?? "-",
          s.tkjiCategory || "-",
          s.bmiScore ?? "-",
          s.bmiCategory || "-",
          s.fieldStatus === "MEDIS_TUNDA" ? "Tunda Medis" : "Normal",
          s.finalScore,
          s.predicate,
          s.promotionStatusLabel,
        ]),
      ]
    );
    triggerDynamicIsland(
      "Rapor Kelas Diunduh",
      `Rekap ${filteredStudents.length} siswa siap dibuka di Excel.`,
      "success"
    );
  };

  if (!mounted) return null;

  const scopeLabelText = selectedClass
    ? `${cleanDisplayClassName(selectedClass.name)} (Kls ${
        selectedClass.grade_level
      } · ${extractClassYearLabel(
        selectedClass,
        academicRules.default_academic_year
      )})`
    : filteredClassesList.length === 0
    ? gradeFilter === "all"
      ? "Belum Ada Ruang Kelas"
      : `Belum Ada Kelas ${gradeFilter}`
    : gradeFilter === "all"
    ? `Semua Kelas (${filteredClassesList.length} Kelas)`
    : `Semua Kelas ${gradeFilter} (${filteredClassesList.length} Kelas)`;

  const dropdownButtonLabel = selectedClass
    ? `${cleanDisplayClassName(selectedClass.name)} (${extractClassYearLabel(
        selectedClass,
        academicRules.default_academic_year
      )})`
    : filteredClassesList.length === 0
    ? gradeFilter === "all"
      ? "Belum ada kelas..."
      : `Belum ada Kelas ${gradeFilter}...`
    : gradeFilter === "all"
    ? `Semua Kelas (${filteredClassesList.length} Kelas)`
    : `Semua Kelas ${gradeFilter} (${filteredClassesList.length} Kelas)`;

  const classQuerySuffix = selectedClass?.id
    ? `?classId=${selectedClass.id}`
    : "";

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference -
    (Math.min(100, Math.max(0, activeGaugePct)) / 100) * circumference;

  const gaugeStrokeClass =
    gaugeMode === "kelayakan"
      ? "gauge-circle-emerald"
      : gaugeMode === "nilai"
      ? "gauge-circle-role"
      : "gauge-circle-sky";

  const hasActiveStudentFilters =
    genderFilter !== "all" ||
    eligibilityFilter !== "all" ||
    searchQuery.trim() !== "";

  const isMovingClassWithoutArchive = Boolean(
    selectedStudent &&
      editTargetClassId &&
      editTargetClassId !== selectedStudent.classId &&
      selectedStudent.latestArchiveYear !== selectedStudent.classYear
  );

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
          ZONA 1: HEADER & 3 KPI UTAMA
         ==================================================================== */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6 sm:gap-8 pb-7 sm:pb-9 mb-7 sm:mb-9 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-xs sm:text-sm font-medium mb-3 sm:mb-4 opacity-80">
            <span className="font-semibold text-role-accent">
              Direktori Siswa, Rapor &amp; Kenaikan Kelas
            </span>
            <span className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <UsersRound size={15} className="text-role-accent shrink-0" />
              <span className="break-words">{scopeLabelText}</span>
            </span>
            <span className="opacity-45">·</span>
            <button
              type="button"
              onClick={() =>
                fetchClassesHolisticDirectory(
                  targetClassesRef.current,
                  academicRulesRef.current,
                  true
                )
              }
              className="edufit-tabular text-role-accent underline decoration-dotted underline-offset-4 hover:opacity-100 cursor-pointer inline-flex items-center gap-1.5"
            >
              <RefreshCw
                size={13}
                className={isLoading ? "animate-spin" : ""}
              />
              <span>Muat Ulang {lastSyncTime ? `(${lastSyncTime})` : ""}</span>
            </button>
          </div>
          <h1 className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light tracking-tight leading-[1.1] break-words">
            Data Siswa &amp; <br />
            <span className="font-semibold">Rapor Kenaikan Kelas</span>
          </h1>
        </div>

        <div className="grid grid-cols-2 min-[425px]:grid-cols-3 gap-5 sm:flex sm:flex-wrap sm:gap-10 md:gap-12 xl:gap-14 items-start sm:items-baseline w-full xl:w-auto shrink-0 pt-2 xl:pt-0">
          <div className="min-w-0">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none">
              {isLoading ? "—" : stats.total}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-70 mt-2 sm:mt-3 flex flex-wrap items-center gap-1.5">
              <span>Siswa</span>
              <span className="px-2 py-0.5 rounded-md edufit-tabular text-xs font-semibold badge-tint-sky">
                {stats.maleScoped}L
              </span>
              <span className="px-2 py-0.5 rounded-md edufit-tabular text-xs font-semibold badge-tint-rose">
                {stats.femaleScoped}P
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-role-accent">
              {isLoading ? "—" : animatedFinalScoreKpi}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-70 mt-2 sm:mt-3">
              Nilai Akhir
            </div>
          </div>

          <div className="min-w-0 col-span-2 min-[425px]:col-span-1">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-emerald-accent">
              {isLoading ? "—" : `${animatedEligiblePctKpi}%`}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-65 mt-2 sm:mt-3">
              Layak Naik
            </div>
          </div>
        </div>
      </motion.div>

      {/* ====================================================================
          ZONA 2: 4 BAR RINGKASAN COLORFUL
         ==================================================================== */}
      <motion.div
        {...staggerReveal(1)}
        className="grid grid-cols-1 min-[425px]:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5 items-end mb-7 sm:mb-9 relative z-10"
      >
        <button
          type="button"
          onClick={() =>
            setEligibilityFilter(
              eligibilityFilter === "eligible" ? "all" : "eligible"
            )
          }
          className="lg:col-span-3 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Layak Naik / Lulus</span>
            <span className="edufit-tabular text-emerald-accent font-semibold shrink-0">
              Min {academicRules.promotion_rules.min_final_score}
            </span>
          </div>
          <div
            className={`min-h-[60px] py-3 px-5 flex items-center justify-between gap-2 ${
              eligibilityFilter === "eligible"
                ? "telemetry-bar-primary-active"
                : "telemetry-bar-primary"
            }`}
          >
            <span className="text-xl sm:text-2xl font-light edufit-tabular tracking-tight">
              {isLoading ? "—" : `${stats.eligibleCount}/${stats.total}`}
            </span>
            <span className="text-xs sm:text-[13px] font-semibold text-emerald-300 inline-flex items-center gap-1.5">
              <GraduationCap size={15} />{" "}
              {eligibilityFilter === "eligible" ? "Disaring" : "Saring"}
            </span>
          </div>
        </button>

        <Link
          href={`/guru/teori${classQuerySuffix}`}
          className="lg:col-span-3 space-y-2 block group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Rata Post-Test</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              KKM {academicRules.kkm_cbt}
            </span>
          </div>
          <div className="min-h-[60px] py-3 px-5 flex items-center justify-between gap-2 telemetry-bar-accent">
            <span className="text-xl sm:text-2xl font-semibold edufit-tabular tracking-tight">
              {isLoading ? "—" : `${stats.avgCognitive}%`}
            </span>
            <span className="text-xs sm:text-[13px] font-semibold inline-flex items-center gap-1">
              Teori <ArrowUpRight size={14} />
            </span>
          </div>
        </Link>

        <Link
          href={`/guru/praktik${classQuerySuffix}`}
          className="lg:col-span-4 space-y-2 block group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">
              {hasGrade12InScope
                ? "Refleksi & Rancangan FITT"
                : "Refleksi Materi Kelas"}
            </span>
            <span className="edufit-tabular text-sky-accent font-semibold shrink-0">
              Video 0% Nilai
            </span>
          </div>
          <div className="min-h-[60px] py-3 px-5 relative overflow-hidden flex flex-wrap items-center justify-between gap-2 telemetry-bar-striped">
            <span className="text-xl sm:text-2xl font-light edufit-tabular tracking-tight relative z-10">
              {isLoading ? "—" : `${stats.avgMaterial}%`}
            </span>
            <div className="flex items-center gap-2 relative z-10 shrink-0">
              {hasGrade12InScope ? (
                <span className="px-2.5 py-0.5 rounded-lg text-xs edufit-tabular font-semibold whitespace-nowrap badge-tint-violet">
                  FITT XII: {stats.avgFitt}%
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold whitespace-nowrap badge-tint-sky">
                  Koreksi Praktik
                </span>
              )}
              <ArrowUpRight size={15} className="opacity-70" />
            </div>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => {
            setViewMode("archives");
            document
              .getElementById("daftar-siswa-direktori")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className="lg:col-span-2 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Arsip Kelas</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              Buka
            </span>
          </div>
          <div className="min-h-[60px] py-3 px-5 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px]">
            <span className="text-xl sm:text-2xl font-light edufit-tabular tracking-tight text-role-accent">
              {archivesList.length}
            </span>
            <FolderArchive size={17} className="text-role-accent shrink-0" />
          </div>
        </button>
      </motion.div>

      {/* ====================================================================
          ZONA 3: TRIO BENTO UTAMA
         ==================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 sm:gap-6 relative z-20 mb-8 sm:mb-10">
        {/* Bento 1: Filter Pilih Ruang Kelas & Unduh Rapor */}
        <motion.div
          {...staggerReveal(2)}
          className="xl:col-span-4 p-5 sm:p-7 relative overflow-visible flex flex-col justify-between gap-6 xl:min-h-[430px] edufit-card-primary min-w-0"
        >
          <div className="relative z-30 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] font-medium opacity-80 mb-4">
              <span className="flex items-center gap-2">
                <SlidersHorizontal
                  size={15}
                  className="text-role-accent shrink-0"
                />
                <span>Pilih Ruang Kelas</span>
              </span>
              {selectedClass ? (
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold edufit-tabular ${getGradeBadgeClass(
                    selectedClass.grade_level
                  )}`}
                >
                  Kelas {selectedClass.grade_level}
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold edufit-tabular badge-tint-role">
                  {filteredClassesList.length} Kelas
                </span>
              )}
            </div>

            <h2 className="text-2xl sm:text-[26px] font-semibold tracking-tight mb-1.5">
              Rombel &amp; Rapor
            </h2>
            <p className="text-sm sm:text-[15px] mb-5 leading-relaxed opacity-70">
              Pantau nilai akhir, kelayakan naik kelas, ubah biodata siswa, atau
              simpan arsip akhir tahun ajaran.
            </p>

            {/* Filter Jenjang: Semua | Kls 10 | Kls 11 | Kls 12 */}
            <div className="grid grid-cols-2 min-[375px]:grid-cols-4 gap-1.5 p-1.5 rounded-full mb-5 edufit-surface-subtle">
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
                  onClick={() => handleGradeFilterChange(g.val)}
                  className={`py-2 px-2 rounded-full text-xs sm:text-[13px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                    gradeFilter === g.val
                      ? "seg-btn-active font-semibold shadow-sm"
                      : "seg-btn-idle"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            {/* Dropdown Rombel dengan Opsi "Semua Kelas" di Baris Paling Atas */}
            <div className="relative w-full" ref={classDropdownRef}>
              <button
                type="button"
                onClick={() =>
                  filteredClassesList.length > 0 &&
                  setIsClassDropdownOpen(!isClassDropdownOpen)
                }
                disabled={filteredClassesList.length === 0}
                className={`w-full bg-transparent py-2.5 text-base sm:text-lg font-medium tracking-tight cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex justify-between items-center gap-2 select-none text-left edufit-underline-select ${
                  isClassDropdownOpen ? "edufit-underline-select-active" : ""
                }`}
              >
                <span className="truncate">{dropdownButtonLabel}</span>
                <ChevronDown
                  size={19}
                  className={`transition-transform duration-300 opacity-60 shrink-0 ${
                    isClassDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {isClassDropdownOpen && filteredClassesList.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.2, ease: MOBILE_FLUID_EASE }}
                    className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden max-h-60 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                  >
                    {filteredClassesList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleSelectSpecificClass("all")}
                        className={`w-full text-left px-4 py-3 text-sm sm:text-[15px] font-semibold cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-between gap-2 border-b border-hairline ${
                          selectedClassId === "all" ? "text-role-accent" : ""
                        }`}
                      >
                        <span className="truncate">
                          {gradeFilter === "all"
                            ? `Semua Kelas (${filteredClassesList.length} Kelas)`
                            : `Semua Kelas ${gradeFilter} (${filteredClassesList.length} Kelas)`}
                        </span>
                        {selectedClassId === "all" && (
                          <Check size={15} className="shrink-0" />
                        )}
                      </button>
                    )}

                    {filteredClassesList.map((cls) => (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => handleSelectSpecificClass(cls.id)}
                        className={`w-full text-left px-4 py-3 text-sm sm:text-[15px] font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-between gap-2 ${
                          selectedClassId === cls.id
                            ? "text-role-accent font-semibold"
                            : ""
                        }`}
                      >
                        <span className="truncate">
                          {cleanDisplayClassName(cls.name)} (Kls{" "}
                          {cls.grade_level})
                        </span>
                        <span className="text-xs edufit-tabular opacity-60 shrink-0">
                          TA{" "}
                          {extractClassYearLabel(
                            cls,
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

          <button
            type="button"
            onClick={handleExportHolisticCSV}
            disabled={filteredStudents.length === 0}
            className="w-full h-12 px-5 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-35 relative z-10 btn-role-primary edufit-tactile"
          >
            <Download size={16} className="shrink-0" />
            <span className="truncate">Unduh Rapor Excel (CSV)</span>
          </button>
        </motion.div>

        {/* Bento 2: Pilar Capaian Colorful */}
        <motion.div
          {...staggerReveal(3)}
          className="xl:col-span-4 p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between gap-6 xl:min-h-[430px] edufit-card-secondary min-w-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
            <div className="flex items-center gap-2 opacity-85 text-xs sm:text-sm font-semibold min-w-0">
              <BrainCircuit size={16} className="text-sky-accent shrink-0" />
              <span className="truncate">Capaian per Aspek</span>
            </div>
            {selectedPillar ? (
              <button
                type="button"
                onClick={() => setSelectedPillar(null)}
                className="px-3 py-1 rounded-full text-xs font-semibold badge-tint-rose cursor-pointer edufit-tactile"
              >
                Reset
              </button>
            ) : (
              <span className="text-xs opacity-65">
                Klik batang untuk rincian
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-baseline gap-3 relative z-10">
            <div className="text-4xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none">
              {activePillarObj
                ? `${animatedPillarScore}%`
                : `${animatedPillarScore}`}
            </div>
            <div className="text-sm font-medium opacity-75 truncate">
              {activePillarObj
                ? activePillarObj.fullTitle
                : resolveAcademicPredicate(
                    stats.avgFinalScore,
                    academicRules.predicates
                  )}
            </div>
          </div>

          <div className="pt-1 relative z-10">
            <div
              className="grid gap-3 items-end h-44 sm:h-48 px-4 py-4 rounded-[22px] edufit-card-primary !rounded-[22px]"
              style={{
                gridTemplateColumns: `repeat(${pillarBars.length}, minmax(0, 1fr))`,
              }}
            >
              {pillarBars.map((bar) => {
                const heightPct =
                  bar.pct <= 0 ? 4 : Math.max(14, Math.min(100, bar.pct));
                const isSelected = selectedPillar === bar.key;
                const isDimmed = Boolean(selectedPillar && !isSelected);
                return (
                  <button
                    key={bar.key}
                    type="button"
                    onClick={() =>
                      setSelectedPillar(isSelected ? null : bar.key)
                    }
                    className="flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer focus:outline-none min-w-0 group"
                    title={`${bar.fullTitle}: ${bar.pct}%`}
                  >
                    <span
                      className={`text-xs font-semibold edufit-tabular transition-opacity ${
                        isDimmed ? "opacity-45" : bar.textClass
                      }`}
                    >
                      {bar.pct}%
                    </span>
                    <div className="w-8 flex-1 rounded-xl flex items-end overflow-hidden p-0.5 chart-track-pill">
                      <motion.div
                        initial={false}
                        animate={{
                          height: `${heightPct}%`,
                          opacity: bar.pct <= 0 ? 0.3 : isDimmed ? 0.35 : 1,
                        }}
                        transition={{
                          duration: 0.58,
                          ease: MOBILE_FLUID_EASE,
                        }}
                        className={`w-full rounded-lg ${bar.fillClass}`}
                      />
                    </div>
                    <span
                      className={`text-xs font-medium truncate max-w-full transition-opacity ${
                        isSelected
                          ? `${bar.textClass} font-semibold`
                          : isDimmed
                          ? "opacity-45"
                          : "opacity-80 group-hover:opacity-100"
                      }`}
                    >
                      {bar.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Bento 3: Kelayakan Naik Kelas & Simpan Arsip */}
        <motion.div
          {...staggerReveal(4)}
          className="md:col-span-2 xl:col-span-4 p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between gap-6 xl:min-h-[430px] edufit-card-primary min-w-0"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-2 opacity-85 text-xs sm:text-sm font-semibold min-w-0">
              <Archive size={16} className="text-role-accent shrink-0" />
              <span className="truncate">Kelayakan &amp; Arsip</span>
            </div>
            <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 rounded-full w-full sm:w-auto edufit-surface-subtle shrink-0">
              {(
                [
                  { key: "kelayakan", label: "Layak" },
                  { key: "nilai", label: "Nilai" },
                  {
                    key: "third",
                    label: isPureGrade12Scope ? "Fisik" : "Teori",
                  },
                ] as const
              ).map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setGaugeMode(m.key)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium text-center whitespace-nowrap cursor-pointer transition-all ${
                    gaugeMode === m.key
                      ? "seg-btn-active font-semibold"
                      : "seg-btn-idle"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-5 items-center relative z-10 my-auto">
            <div className="flex flex-col items-center justify-center">
              <div className="relative flex items-center justify-center">
                <svg
                  className="w-36 h-36 sm:w-40 sm:h-40 -rotate-90"
                  viewBox="0 0 140 140"
                >
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    strokeWidth="7"
                    strokeDasharray="2 5"
                    className="gauge-circle-track"
                  />
                  <motion.circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={false}
                    animate={{
                      strokeDashoffset: dashOffset,
                      strokeOpacity: activeGaugePct > 0 ? 1 : 0,
                    }}
                    transition={{
                      strokeDashoffset: {
                        duration: 0.68,
                        ease: MOBILE_FLUID_EASE,
                      },
                      strokeOpacity: {
                        duration: 0.3,
                        delay: activeGaugePct === 0 ? 0.35 : 0,
                      },
                    }}
                    className={`transition-[stroke] duration-500 ${gaugeStrokeClass}`}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-3xl sm:text-4xl font-light edufit-tabular tracking-tight">
                    {animatedGaugePct}%
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-sm font-medium opacity-75 text-center md:text-left xl:text-center leading-relaxed">
                {gaugeMode === "kelayakan"
                  ? `${stats.eligibleCount} dari ${stats.total} siswa memenuhi syarat naik kelas / lulus`
                  : gaugeMode === "nilai"
                  ? `Predikat rata-rata: ${resolveAcademicPredicate(
                      stats.avgFinalScore,
                      academicRules.predicates
                    )}`
                  : isPureGrade12Scope
                  ? `Rata-rata kebugaran TKJI dari ${stats.tkjiCount} siswa teruji`
                  : `Rata-rata capaian Post-Test (${stats.avgCognitive}%)`}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <input
                  type="text"
                  value={academicYearInput}
                  onChange={(e) => setAcademicYearInput(e.target.value)}
                  placeholder={academicRules.default_academic_year}
                  className="flex-1 min-w-0 h-11 px-4 rounded-full text-sm edufit-tabular font-semibold focus:outline-none edufit-surface-subtle"
                />
                <button
                  type="button"
                  onClick={handleArchiveEntireClass}
                  disabled={isArchivingClass || studentsList.length === 0}
                  className="h-11 px-5 rounded-full text-sm font-semibold cursor-pointer disabled:opacity-40 btn-role-primary shrink-0 edufit-tactile"
                >
                  {isArchivingClass
                    ? "Menyimpan..."
                    : isMultiClassMode
                    ? "Arsipkan Semua"
                    : "Arsipkan Kelas"}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ====================================================================
          ZONA 3.5: PODIUM APRESIASI GANDA
         ==================================================================== */}
      {!isLoading && appreciationPodium.hasAny && (
        <motion.section
          {...staggerReveal(5)}
          className="mb-8 sm:mb-10 relative z-10 space-y-4"
        >
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="text-xs sm:text-sm font-semibold text-role-accent block">
                Apresiasi Capaian &amp; Usaha Siswa
              </span>
              <h3 className="text-xl sm:text-2xl font-semibold tracking-tight mt-0.5">
                Podium Apresiasi Ganda
              </h3>
            </div>
            <span className="text-xs sm:text-sm opacity-65">
              Ketuk kartu peraih apresiasi untuk membuka Rapor 360°
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {appreciationPodium.mostImproved ? (
              <button
                type="button"
                onClick={() =>
                  openStudentModal(appreciationPodium.mostImproved!, "rapor")
                }
                className="edufit-podium-card text-left p-5 sm:p-6 cursor-pointer hover:border-emerald-500/60 transition-colors edufit-tactile"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-xl text-xs font-semibold badge-tint-emerald inline-flex items-center gap-1.5">
                    <TrendingUp size={14} /> Peningkatan Terbaik
                  </span>
                  <span className="text-sm font-bold edufit-tabular text-emerald-accent">
                    +{appreciationPodium.mostImproved.cognitiveGain} pt
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-lg sm:text-xl font-semibold truncate">
                    {appreciationPodium.mostImproved.fullName}
                  </p>
                  <p className="text-sm opacity-75 mt-0.5 edufit-tabular">
                    {isMultiClassMode
                      ? `${appreciationPodium.mostImproved.className} · `
                      : ""}
                    Pre {appreciationPodium.mostImproved.pretestScore} &rarr;{" "}
                    Post {appreciationPodium.mostImproved.posttestScore}
                  </p>
                </div>
              </button>
            ) : (
              <div className="edufit-podium-card p-5 sm:p-6 opacity-70">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-xl text-xs font-semibold badge-tint-emerald inline-flex items-center gap-1.5">
                    <TrendingUp size={14} /> Peningkatan Terbaik
                  </span>
                  <span className="text-sm font-bold edufit-tabular opacity-60">
                    —
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-lg font-semibold truncate">
                    Belum ada kenaikan
                  </p>
                  <p className="text-sm opacity-70 mt-0.5">
                    Menunggu hasil Pre-Test &amp; Post-Test
                  </p>
                </div>
              </div>
            )}

            {appreciationPodium.mostConsistent ? (
              <button
                type="button"
                onClick={() =>
                  openStudentModal(appreciationPodium.mostConsistent!, "rapor")
                }
                className="edufit-podium-card text-left p-5 sm:p-6 cursor-pointer hover:border-[var(--role-accent-solid)] transition-colors edufit-tactile"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-xl text-xs font-semibold badge-tint-role inline-flex items-center gap-1.5">
                    <Dumbbell size={14} />
                    {appreciationPodium.isGrade12
                      ? "Paling Konsisten FITT"
                      : "Refleksi Paling Aktif"}
                  </span>
                  <span className="text-sm font-bold edufit-tabular text-role-accent">
                    {appreciationPodium.isGrade12
                      ? `${appreciationPodium.mostConsistent.fittSessionsCount}/24`
                      : `${appreciationPodium.mostConsistent.avgMaterialScore}%`}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-lg sm:text-xl font-semibold truncate">
                    {appreciationPodium.mostConsistent.fullName}
                  </p>
                  <p className="text-sm opacity-75 mt-0.5 edufit-tabular">
                    {isMultiClassMode
                      ? `${appreciationPodium.mostConsistent.className} · `
                      : ""}
                    {appreciationPodium.isGrade12
                      ? `${appreciationPodium.mostConsistent.fittSessionsCount} sesi FITT tuntas`
                      : `${appreciationPodium.mostConsistent.completedModules} modul · ${appreciationPodium.mostConsistent.gradedReflections} refleksi`}
                  </p>
                </div>
              </button>
            ) : (
              <div className="edufit-podium-card p-5 sm:p-6 opacity-70">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-xl text-xs font-semibold badge-tint-role inline-flex items-center gap-1.5">
                    <Dumbbell size={14} />
                    {appreciationPodium.isGrade12
                      ? "Paling Konsisten FITT"
                      : "Refleksi Paling Aktif"}
                  </span>
                  <span className="text-sm font-bold edufit-tabular opacity-60">
                    —
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-lg font-semibold truncate">
                    Belum tercatat
                  </p>
                  <p className="text-sm opacity-70 mt-0.5">
                    Menunggu aktivitas belajar siswa
                  </p>
                </div>
              </div>
            )}

            {appreciationPodium.topFitnessOrScore ? (
              <button
                type="button"
                onClick={() =>
                  openStudentModal(
                    appreciationPodium.topFitnessOrScore!,
                    "rapor"
                  )
                }
                className="edufit-podium-card text-left p-5 sm:p-6 cursor-pointer hover:border-sky-500/60 transition-colors edufit-tactile"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-xl text-xs font-semibold badge-tint-sky inline-flex items-center gap-1.5">
                    {appreciationPodium.isGrade12 ? (
                      <Trophy size={14} />
                    ) : (
                      <Award size={14} />
                    )}
                    {appreciationPodium.isGrade12
                      ? "Kebugaran Tertinggi"
                      : "Nilai Akhir Tertinggi"}
                  </span>
                  <span className="text-sm font-bold edufit-tabular text-sky-accent">
                    {appreciationPodium.isGrade12
                      ? `${appreciationPodium.topFitnessOrScore.tkjiScore}/25`
                      : `${appreciationPodium.topFitnessOrScore.finalScore}`}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-lg sm:text-xl font-semibold truncate">
                    {appreciationPodium.topFitnessOrScore.fullName}
                  </p>
                  <p className="text-sm opacity-75 mt-0.5">
                    {isMultiClassMode
                      ? `${appreciationPodium.topFitnessOrScore.className} · `
                      : ""}
                    {appreciationPodium.isGrade12
                      ? `Kategori TKJI: ${
                          appreciationPodium.topFitnessOrScore.tkjiCategory ||
                          "Tercatat"
                        }`
                      : `Predikat: ${appreciationPodium.topFitnessOrScore.predicate}`}
                  </p>
                </div>
              </button>
            ) : (
              <div className="edufit-podium-card p-5 sm:p-6 opacity-70">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-xl text-xs font-semibold badge-tint-sky inline-flex items-center gap-1.5">
                    {appreciationPodium.isGrade12 ? (
                      <Trophy size={14} />
                    ) : (
                      <Award size={14} />
                    )}
                    {appreciationPodium.isGrade12
                      ? "Kebugaran Tertinggi"
                      : "Nilai Akhir Tertinggi"}
                  </span>
                  <span className="text-sm font-bold edufit-tabular opacity-60">
                    —
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-lg font-semibold truncate">
                    Belum teruji
                  </p>
                  <p className="text-sm opacity-70 mt-0.5">
                    Menunggu penilaian siswa
                  </p>
                </div>
              </div>
            )}
          </div>
        </motion.section>
      )}

      {/* ====================================================================
          ZONA 4: FILTER GENDER, KELAYAKAN, MODE TAMPILAN & DAFTAR SISWA
         ==================================================================== */}
      <div
        id="daftar-siswa-direktori"
        className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-5 sm:mb-6 gap-4 relative z-10 scroll-mt-24"
      >
        <div className="min-w-0 w-full lg:w-auto">
          <div className="text-xs sm:text-sm font-semibold text-role-accent mb-1">
            Daftar Siswa &amp; Status Kelayakan
          </div>
          <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            {viewMode === "archives"
              ? `Riwayat Arsip (${archivesList.length})`
              : viewMode === "heatmap"
              ? `Heatmap 5 Pos TKJI Kelas XII (${heatmapStudents.length})`
              : `Anggota Kelas (${filteredStudents.length})`}
          </h3>
          <div className="flex items-center gap-x-4 gap-y-2 mt-3 overflow-x-auto no-scrollbar pb-1">
            {(
              [
                { key: "all", label: `Semua (${stats.totalClass})` },
                { key: "L", label: `Putra (${stats.maleClass})` },
                { key: "P", label: `Putri (${stats.femaleClass})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setGenderFilter(tab.key)}
                className={`text-xs sm:text-sm font-semibold whitespace-nowrap transition-opacity cursor-pointer shrink-0 ${
                  genderFilter === tab.key
                    ? "opacity-100 underline decoration-[var(--role-accent)] decoration-2 underline-offset-8"
                    : "opacity-55 hover:opacity-85"
                }`}
              >
                {tab.label}
              </button>
            ))}

            <span className="opacity-30 shrink-0">|</span>

            {(
              [
                { key: "all", label: "Semua Status" },
                { key: "eligible", label: "Layak Naik" },
                { key: "pending", label: "Belum Memenuhi" },
              ] as const
            ).map((ef) => (
              <button
                key={ef.key}
                type="button"
                onClick={() => setEligibilityFilter(ef.key)}
                className={`text-xs sm:text-sm font-semibold whitespace-nowrap transition-opacity cursor-pointer shrink-0 ${
                  eligibilityFilter === ef.key
                    ? "text-role-accent opacity-100"
                    : "opacity-55 hover:opacity-85"
                }`}
              >
                {ef.label}
              </button>
            ))}

            {hasActiveStudentFilters && (
              <button
                type="button"
                onClick={() => {
                  setGenderFilter("all");
                  setEligibilityFilter("all");
                  setSearchQuery("");
                }}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold badge-tint-rose cursor-pointer shrink-0"
              >
                <RotateCcw size={11} /> Reset
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <div
            className={`grid ${
              hasGrade12InScope
                ? "grid-cols-2 min-[425px]:grid-cols-4"
                : "grid-cols-3"
            } sm:flex p-1.5 rounded-2xl min-[425px]:rounded-full edufit-surface-subtle w-full sm:w-auto shrink-0 gap-1`}
          >
            <button
              type="button"
              onClick={() => setViewMode("bento")}
              className={`px-2.5 sm:px-3 py-2 rounded-xl min-[425px]:rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                viewMode === "bento"
                  ? "seg-btn-active font-semibold"
                  : "seg-btn-idle"
              }`}
            >
              <LayoutGrid size={14} className="shrink-0" /> Kartu
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`px-2.5 sm:px-3 py-2 rounded-xl min-[425px]:rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                viewMode === "table"
                  ? "seg-btn-active font-semibold"
                  : "seg-btn-idle"
              }`}
            >
              <Table2 size={14} className="shrink-0" /> Tabel
            </button>
            {hasGrade12InScope && (
              <button
                type="button"
                onClick={() => setViewMode("heatmap")}
                className={`px-2.5 sm:px-3 py-2 rounded-xl min-[425px]:rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  viewMode === "heatmap"
                    ? "seg-btn-active font-semibold"
                    : "seg-btn-idle"
                }`}
              >
                <Grid3X3 size={14} className="shrink-0" /> 5 Pos
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewMode("archives")}
              className={`px-2.5 sm:px-3 py-2 rounded-xl min-[425px]:rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                viewMode === "archives"
                  ? "seg-btn-active font-semibold"
                  : "seg-btn-idle"
              }`}
            >
              <FolderArchive size={14} className="shrink-0" /> Arsip (
              {archivesList.length})
            </button>
          </div>

          <div className="relative flex-1 sm:w-60">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-50 w-4 h-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isMultiClassMode
                  ? "Cari nama, kelas, atau email..."
                  : "Cari nama atau email..."
              }
              className="w-full h-11 pl-11 pr-9 rounded-full text-sm font-medium outline-none edufit-card-primary !rounded-full"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ISI DAFTAR SISWA / HEATMAP / ARSIP */}
      {isLoading ? (
        <div className="flex items-center justify-center p-14 rounded-[26px] border border-dashed border-hairline opacity-65 animate-pulse text-center text-base">
          Menghitung rapor dan status kelayakan siswa...
        </div>
      ) : viewMode === "archives" ? (
        archivesList.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-14 rounded-[26px] border border-dashed border-hairline opacity-65 text-center">
            <FolderArchive className="w-10 h-10 mb-3" />
            <div className="text-base">
              Belum ada arsip rapor yang disimpan pada cakupan ini.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {archivesList.map((ar, idx) => {
              const sd = ar.summary_data || {};
              const finScore = sd.final_score ?? sd.holistic_index ?? 0;
              const archivePredicate =
                sd.predicate ||
                resolveAcademicPredicate(
                  Number(finScore) || 0,
                  academicRules.predicates
                );
              return (
                <motion.article
                  key={ar.id}
                  {...staggerReveal(idx % 6)}
                  className="p-6 flex flex-col justify-between gap-4 edufit-card-primary relative overflow-hidden"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <span className="px-3 py-1 rounded-xl text-xs edufit-tabular font-semibold badge-tint-role">
                        TA {ar.academic_year}
                        {sd.class_name ? ` · ${sd.class_name}` : ""}
                      </span>
                      <span className="text-xs edufit-tabular opacity-65">
                        {ar.archived_at
                          ? new Date(ar.archived_at).toLocaleDateString("id-ID")
                          : "-"}
                      </span>
                    </div>
                    <h4 className="text-xl font-semibold tracking-tight break-words">
                      {ar.studentName}
                    </h4>
                    <p className="text-sm opacity-75 mt-1">
                      Nilai Akhir:{" "}
                      <strong className="edufit-tabular text-role-accent">
                        {finScore}
                      </strong>{" "}
                      ({archivePredicate})
                      {sd.promotion_status ? ` · ${sd.promotion_status}` : ""}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-sm edufit-tabular">
                    <div className="p-3 rounded-xl edufit-surface-subtle">
                      <span className="text-xs opacity-65 block mb-0.5">
                        Pre &rarr; Post
                      </span>
                      <strong>
                        {sd.pretest_avg ?? sd.pretest_score ?? "-"} &rarr;{" "}
                        {sd.posttest_avg ?? sd.posttest_score ?? "-"}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl edufit-surface-subtle">
                      <span className="text-xs opacity-65 block mb-0.5">
                        TKJI &amp; IMT
                      </span>
                      <strong>
                        {sd.tkji_score ?? "-"} · IMT {sd.bmi_score ?? "-"}
                      </strong>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )
      ) : filteredStudents.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 p-14 rounded-[26px] border border-dashed border-hairline text-center">
          <Users className="w-10 h-10 opacity-55" />
          <div className="text-base opacity-70">
            {targetClasses.length === 0
              ? "Belum ada ruang kelas yang dibuka untuk jenjang ini."
              : "Tidak ada siswa yang sesuai dengan pilihan pencarian."}
          </div>
          {hasActiveStudentFilters && (
            <button
              type="button"
              onClick={() => {
                setGenderFilter("all");
                setEligibilityFilter("all");
                setSearchQuery("");
              }}
              className="h-10 px-5 rounded-full text-sm font-semibold btn-role-primary cursor-pointer edufit-tactile"
            >
              Tampilkan Semua Siswa
            </button>
          )}
        </div>
      ) : viewMode === "bento" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6 relative z-10">
          {filteredStudents.map((st, index) => {
            const showcaseClass =
              BENTO_SHOWCASE_CLASSES[index % BENTO_SHOWCASE_CLASSES.length];
            const isMedis = st.fieldStatus === "MEDIS_TUNDA";
            const fivePosScores = [
              { palette: TKJI_POS_PALETTE[0], val: st.pos1Score },
              { palette: TKJI_POS_PALETTE[1], val: st.pos2Score },
              { palette: TKJI_POS_PALETTE[2], val: st.pos3Score },
              { palette: TKJI_POS_PALETTE[3], val: st.pos4Score },
              { palette: TKJI_POS_PALETTE[4], val: st.pos5Score },
            ];

            return (
              <motion.article
                key={st.studentId}
                {...staggerReveal(index % 6)}
                className={`p-5 sm:p-7 rounded-[26px] flex flex-col justify-between min-h-[280px] shadow-sm relative overflow-hidden ${showcaseClass}`}
              >
                <div className="flex justify-between items-start relative z-10 gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span
                      className={`px-3 py-1 rounded-xl text-xs font-semibold ${
                        st.isEligible
                          ? "badge-tint-emerald"
                          : "badge-tint-rose"
                      }`}
                    >
                      {st.promotionStatusLabel}
                    </span>
                    {isMultiClassMode && (
                      <span
                        className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${getGradeBadgeClass(
                          st.gradeLevel
                        )}`}
                      >
                        {st.className}
                      </span>
                    )}
                    <span
                      className={`px-2.5 py-1 rounded-xl text-xs font-semibold edufit-tabular ${
                        st.gender === "L" ? "badge-tint-sky" : "badge-tint-rose"
                      }`}
                    >
                      {st.gender} · {st.ageYears}th
                    </span>
                    {isMedis && (
                      <span className="px-2.5 py-1 rounded-xl text-xs font-semibold badge-tint-amber">
                        Tunda Medis
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openStudentModal(st, "edit")}
                    className="w-9 h-9 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10 hover:bg-black/15 transition-colors cursor-pointer shrink-0 edufit-tactile"
                    title="Ubah Biodata & Kelas"
                    aria-label={`Ubah biodata ${st.fullName}`}
                  >
                    <Pencil size={14} />
                  </button>
                </div>

                <div className="my-4 relative z-10 min-w-0 space-y-3">
                  <div>
                    <div className="text-xl sm:text-2xl font-semibold tracking-tight leading-snug mb-0.5 line-clamp-2 break-words">
                      {st.fullName}
                    </div>
                    <p className="text-xs sm:text-sm opacity-65 truncate">
                      {st.email}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 edufit-tabular text-xs font-semibold">
                    <span className="px-2.5 py-1 rounded-lg edufit-surface-subtle">
                      Pre {st.pretestScore ?? "—"} &rarr; Post{" "}
                      {st.posttestScore ?? "—"}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg edufit-surface-subtle">
                      Refleksi {st.avgMaterialScore}%
                    </span>
                  </div>

                  {st.gradeLevel === 12 && (
                    <div className="grid grid-cols-5 gap-1.5 pt-1">
                      {fivePosScores.map(({ palette, val }) => {
                        const score = val ?? 0;
                        const barH =
                          score > 0 ? Math.max(22, (score / 5) * 100) : 12;
                        return (
                          <div
                            key={palette.code}
                            className="flex flex-col items-center gap-1"
                            title={`${palette.label}: ${score || "—"}/5`}
                          >
                            <div className="w-full h-8 rounded-lg bg-black/5 dark:bg-white/8 flex items-end overflow-hidden p-0.5">
                              <div
                                className={`w-full rounded ${
                                  score > 0
                                    ? palette.barClass
                                    : "bg-black/15 dark:bg-white/15"
                                }`}
                                style={{ height: `${barH}%` }}
                              />
                            </div>
                            <span
                              className={`text-xs edufit-tabular font-medium ${
                                score > 0 ? palette.textClass : "opacity-60"
                              }`}
                            >
                              {palette.shortLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {!st.isEligible && st.missingReasons.length > 0 && (
                    <p className="text-xs text-rose-accent leading-snug line-clamp-2">
                      Belum memenuhi: {st.missingReasons.join(" · ")}
                    </p>
                  )}
                </div>

                <div className="flex items-end justify-between gap-2 border-t border-black/10 dark:border-white/10 pt-4 relative z-10">
                  <div>
                    <div className="text-xs opacity-65 mb-0.5">
                      {st.predicate}
                    </div>
                    <div className="text-2xl sm:text-3xl font-semibold edufit-tabular leading-none text-role-accent">
                      {st.finalScore}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openStudentModal(st, "rapor")}
                    className="h-9 px-4 rounded-full text-xs sm:text-sm font-semibold badge-tint-role inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
                  >
                    <span>Rapor 360°</span>
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      ) : viewMode === "heatmap" ? (
        <div className="p-4 min-[375px]:p-5 sm:p-7 overflow-hidden relative z-10 edufit-card-primary space-y-4 sm:space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-4 border-b border-hairline">
            <div className="space-y-1">
              <span className="text-xs sm:text-sm font-semibold text-role-accent block">
                Diagnostik Fisik Kolektif Kelas XII
              </span>
              <h4 className="text-xl sm:text-2xl font-semibold tracking-tight">
                Matriks Heatmap 5 Pos TKJI (Skala 1–5)
              </h4>
              <p className="text-xs sm:text-sm opacity-70">
                Ketuk sel atau nama siswa mana saja untuk membuka Rapor 360° dan
                catatan pengukuran lapangan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded edufit-heat-high inline-block" />
                <span>Skor 4–5</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded edufit-heat-mid inline-block" />
                <span>Skor 3</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded edufit-heat-low inline-block" />
                <span>Skor 1–2</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded edufit-heat-empty inline-block" />
                <span>Belum Uji</span>
              </span>
            </div>
          </div>

          {heatmapStudents.length === 0 ? (
            <div className="py-12 text-center text-sm opacity-65 rounded-2xl edufit-surface-subtle">
              Belum ada siswa Kelas XII pada pilihan saringan ini.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-end gap-1.5 text-[11px] opacity-60 lg:hidden">
                <MoveHorizontal size={13} />
                <span>Geser tabel ke samping untuk melihat 5 Pos &amp; IMT</span>
              </div>

              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-separate border-spacing-y-2 border-spacing-x-1 sm:border-spacing-x-1.5 whitespace-nowrap">
                  <thead>
                    <tr>
                      <th className="sticky left-0 z-10 bg-[var(--ref-card-solid)] py-2.5 px-2 sm:px-3 text-xs sm:text-sm font-semibold opacity-75 min-w-[116px] min-[375px]:min-w-[138px] sm:min-w-[175px]">
                        Nama Siswa
                      </th>
                      {TKJI_HEATMAP_COLS.map((col) => (
                        <th
                          key={col.key}
                          className="py-2.5 px-1.5 sm:px-2.5 text-center min-w-[78px] sm:min-w-[96px]"
                        >
                          <span
                            className={`inline-block px-2 sm:px-2.5 py-0.5 rounded-lg text-[11px] sm:text-xs font-semibold ${col.palette.badgeClass}`}
                          >
                            {col.palette.label}
                          </span>
                          <span className="text-[11px] sm:text-xs edufit-tabular opacity-65 block mt-1">
                            Rata {stats.posAverages[col.key]}
                          </span>
                        </th>
                      ))}
                      <th className="py-2.5 px-2 sm:px-3 text-center text-xs sm:text-sm font-semibold opacity-75 min-w-[84px] sm:min-w-[96px]">
                        Total TKJI
                      </th>
                      <th className="py-2.5 px-2 sm:px-3 text-center text-xs sm:text-sm font-semibold opacity-75 min-w-[92px] sm:min-w-[110px]">
                        IMT
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-xs sm:text-sm">
                    {heatmapStudents.map((st) => (
                      <tr key={st.studentId}>
                        <td className="sticky left-0 z-10 bg-[var(--ref-card-solid)] py-2.5 px-2 sm:px-3 rounded-l-xl border-y border-l border-hairline">
                          <button
                            type="button"
                            onClick={() => openStudentModal(st, "rapor")}
                            className="text-left hover:text-role-accent transition-colors cursor-pointer max-w-[112px] min-[375px]:max-w-[132px] sm:max-w-[186px] block"
                          >
                            <span className="font-semibold block truncate">
                              {st.fullName}
                            </span>
                            <span className="text-[11px] sm:text-xs opacity-60 block truncate">
                              {isMultiClassMode ? `${st.className} · ` : ""}
                              {st.gender} · {st.ageYears}th
                              {st.fieldStatus === "MEDIS_TUNDA"
                                ? " · Medis"
                                : ""}
                            </span>
                          </button>
                        </td>

                        {TKJI_HEATMAP_COLS.map((col) => {
                          const val = st[col.key];
                          return (
                            <td key={col.key} className="p-0">
                              <button
                                type="button"
                                onClick={() => openStudentModal(st, "rapor")}
                                className={`w-full h-11 edufit-heat-cell !text-xs sm:!text-sm cursor-pointer ${tkjiCellClass(
                                  val
                                )}`}
                              >
                                {val !== null ? `${val} / 5` : "—"}
                              </button>
                            </td>
                          );
                        })}

                        <td className="py-2.5 px-2 sm:px-3 text-center border-y border-hairline edufit-tabular">
                          <span className="font-semibold text-role-accent block">
                            {st.tkjiScore !== null ? `${st.tkjiScore}/25` : "—"}
                          </span>
                          <span className="text-[11px] sm:text-xs opacity-65 block">
                            {st.tkjiCategory || "Belum"}
                          </span>
                        </td>

                        <td className="py-2.5 px-2 sm:px-3 text-center rounded-r-xl border-y border-r border-hairline edufit-tabular">
                          <span className="font-semibold block">
                            {st.bmiScore ?? "—"}
                          </span>
                          <span className="text-[11px] sm:text-xs opacity-65 block">
                            {st.bmiCategory || "—"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="p-4 min-[375px]:p-5 sm:p-7 overflow-hidden relative z-10 edufit-card-primary space-y-3">
          <div className="flex items-center justify-end gap-1.5 text-[11px] opacity-60 lg:hidden">
            <MoveHorizontal size={13} />
            <span>Geser tabel ke samping untuk melihat rincian nilai</span>
          </div>
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="text-xs sm:text-sm font-semibold border-b border-hairline opacity-65">
                  <th className="py-3.5 px-3">Nama Siswa</th>
                  {isMultiClassMode && <th className="py-3.5 px-3">Kelas</th>}
                  <th className="py-3.5 px-3 text-center">L/P · Usia</th>
                  <th className="py-3.5 px-3 text-center">Pre &rarr; Post</th>
                  <th className="py-3.5 px-3 text-center">Refleksi</th>
                  <th className="py-3.5 px-3 text-center">Fisik / FITT</th>
                  <th className="py-3.5 px-3 text-center">Nilai Akhir</th>
                  <th className="py-3.5 px-3 text-right">Kelayakan</th>
                </tr>
              </thead>
              <tbody className="text-sm sm:text-[15px]">
                {filteredStudents.map((st) => (
                  <tr
                    key={st.studentId}
                    onClick={() => openStudentModal(st, "rapor")}
                    className="border-b border-hairline hover:bg-black/[0.025] dark:hover:bg-white/[0.025] cursor-pointer transition-colors"
                  >
                    <td className="py-4 px-3">
                      <div className="font-semibold">{st.fullName}</div>
                      <div className="text-xs opacity-60 mt-0.5">
                        {st.email}
                      </div>
                    </td>
                    {isMultiClassMode && (
                      <td className="py-4 px-3">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${getGradeBadgeClass(
                            st.gradeLevel
                          )}`}
                        >
                          {st.className}
                        </span>
                      </td>
                    )}
                    <td className="py-4 px-3 text-center edufit-tabular text-xs sm:text-sm">
                      <span
                        className={`px-2.5 py-1 rounded-xl font-semibold ${
                          st.gender === "L"
                            ? "badge-tint-sky"
                            : "badge-tint-rose"
                        }`}
                      >
                        {st.gender} · {st.ageYears}th
                      </span>
                    </td>
                    <td className="py-4 px-3 text-center edufit-tabular">
                      {st.pretestScore ?? "—"} &rarr;{" "}
                      <strong className="text-role-accent">
                        {st.posttestScore ?? "—"}
                      </strong>
                    </td>
                    <td className="py-4 px-3 text-center edufit-tabular">
                      {st.avgMaterialScore}%
                    </td>
                    <td className="py-4 px-3 text-center edufit-tabular text-xs sm:text-sm">
                      {st.gradeLevel === 12 ? (
                        st.fieldStatus === "MEDIS_TUNDA" ? (
                          <span className="px-2.5 py-1 rounded-xl badge-tint-amber font-semibold">
                            Tunda Medis
                          </span>
                        ) : (
                          `TKJI ${st.tkjiScore ?? "—"}/25 · FITT ${
                            st.fittAkhirScore ?? st.fittAwalScore ?? "—"
                          }`
                        )
                      ) : (
                        <span className="opacity-55 text-xs">
                          Khusus Kls 12
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-3 text-center">
                      <span className="edufit-tabular font-semibold text-lg text-role-accent block">
                        {st.finalScore}
                      </span>
                      <span className="text-xs opacity-65">{st.predicate}</span>
                    </td>
                    <td className="py-4 px-3 text-right">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold inline-block ${
                          st.isEligible
                            ? "badge-tint-emerald"
                            : "badge-tint-rose"
                        }`}
                      >
                        {st.promotionStatusLabel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 1: RAPOR 360° & UBAH BIODATA SISWA
         ==================================================================== */}
      <AnimatePresence>
        {selectedStudent && (
          <div className="edufit-guru-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setSelectedStudent(null)}
            />

            <motion.div
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-4xl max-h-[92vh] overflow-hidden flex flex-col relative z-10 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mt-3 shrink-0" />

              <div className="p-5 sm:p-7 border-b border-hairline flex flex-col gap-4 shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs sm:text-sm font-semibold text-role-accent block mb-1">
                      {selectedStudent.className} ({selectedStudent.classYear})
                      · {selectedStudent.predicate}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-semibold tracking-tight break-words">
                      {selectedStudent.fullName}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedStudent(null)}
                    className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle shrink-0 edufit-tactile"
                    aria-label="Tutup Rapor"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:inline-grid p-1.5 rounded-full edufit-surface-subtle w-full sm:w-auto self-start">
                  <button
                    type="button"
                    onClick={() => setModalMode("rapor")}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium text-center cursor-pointer ${
                      modalMode === "rapor"
                        ? "seg-btn-active font-semibold"
                        : "seg-btn-idle"
                    }`}
                  >
                    Rapor &amp; Kelayakan
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalMode("edit")}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium text-center cursor-pointer ${
                      modalMode === "edit"
                        ? "seg-btn-active font-semibold"
                        : "seg-btn-idle"
                    }`}
                  >
                    Ubah Biodata
                  </button>
                </div>
              </div>

              <div className="p-5 sm:p-7 pb-[calc(1.5rem+env(safe-area-inset-bottom))] overflow-y-auto no-scrollbar flex-1">
                {modalMode === "rapor" ? (
                  <div className="space-y-5">
                    <div
                      className={`p-4 sm:p-5 rounded-[22px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        selectedStudent.isEligible
                          ? "badge-tint-emerald"
                          : "badge-tint-rose"
                      }`}
                    >
                      <div>
                        <span className="text-sm font-semibold block">
                          Status Kenaikan Kelas / Kelulusan:{" "}
                          {selectedStudent.promotionStatusLabel}
                        </span>
                        <p className="text-sm opacity-90 mt-1 leading-relaxed">
                          {selectedStudent.isEligible
                            ? `Memenuhi seluruh syarat standar (Nilai Akhir ${selectedStudent.finalScore} ≥ ${academicRules.promotion_rules.min_final_score}).`
                            : `Catatan belum terpenuhi: ${selectedStudent.missingReasons.join(
                                " · "
                              )}.`}
                        </p>
                      </div>
                      <span className="edufit-tabular font-bold text-3xl shrink-0">
                        {selectedStudent.finalScore}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div className="p-4 rounded-[20px] badge-tint-sky">
                        <span className="text-xs opacity-80 block mb-1">
                          Pre &rarr; Post-Test
                        </span>
                        <span className="text-xl sm:text-2xl edufit-tabular font-semibold">
                          {selectedStudent.pretestScore ?? "—"} &rarr;{" "}
                          {selectedStudent.posttestScore ?? "—"}
                        </span>
                        <span className="text-xs edufit-tabular opacity-85 block mt-1">
                          Selisih:{" "}
                          {selectedStudent.cognitiveGain !== null
                            ? selectedStudent.cognitiveGain > 0
                              ? `+${selectedStudent.cognitiveGain}`
                              : `${selectedStudent.cognitiveGain}`
                            : "—"}
                        </span>
                      </div>

                      <div className="p-4 rounded-[20px] badge-tint-emerald">
                        <span className="text-xs opacity-80 block mb-1">
                          Refleksi Materi
                        </span>
                        <span className="text-xl sm:text-2xl edufit-tabular font-semibold">
                          {selectedStudent.avgMaterialScore}%
                        </span>
                        <span className="text-xs opacity-85 block mt-1">
                          {selectedStudent.completedModules} Modul ·{" "}
                          {selectedStudent.practiceNotesCount} Catatan
                        </span>
                      </div>

                      <div className="p-4 rounded-[20px] badge-tint-teal">
                        <span className="text-xs opacity-80 block mb-1">
                          TKJI &amp; IMT
                        </span>
                        <span className="text-xl sm:text-2xl edufit-tabular font-semibold">
                          {selectedStudent.tkjiScore !== null
                            ? `${selectedStudent.tkjiScore}/25`
                            : "—"}
                        </span>
                        <span className="text-xs opacity-85 block mt-1 truncate">
                          {selectedStudent.tkjiCategory || "Belum Uji"} · IMT{" "}
                          {selectedStudent.bmiScore ?? "-"}
                        </span>
                      </div>

                      <div className="p-4 rounded-[20px] badge-tint-violet">
                        <span className="text-xs opacity-80 block mb-1">
                          Rancangan FITT
                        </span>
                        <span className="text-xl sm:text-2xl edufit-tabular font-semibold">
                          {selectedStudent.fittAkhirScore ??
                            selectedStudent.fittAwalScore ??
                            "—"}
                        </span>
                        <span className="text-xs opacity-85 block mt-1">
                          {selectedStudent.fittSessionsCount}/24 Sesi Latihan
                        </span>
                      </div>
                    </div>

                    <div className="p-5 rounded-[22px] space-y-3.5 edufit-card-secondary">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
                        <span className="text-sm font-semibold text-role-accent">
                          Rincian Pengukuran 6 Pos Fisik
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {selectedStudent.fieldStatus === "MEDIS_TUNDA" && (
                            <span className="px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 badge-tint-rose">
                              <HeartPulse size={12} /> Tunda Medis
                            </span>
                          )}
                          {selectedStudent.gpsPointsCount > 0 && (
                            <span className="px-2.5 py-1 rounded-lg text-xs edufit-tabular font-semibold inline-flex items-center gap-1 badge-tint-sky">
                              <Navigation size={11} />{" "}
                              {selectedStudent.gpsPointsCount} Titik GPS
                            </span>
                          )}
                          <span className="text-xs sm:text-sm edufit-tabular opacity-75">
                            {selectedStudent.gender === "L" ? "Putra" : "Putri"}{" "}
                            · {selectedStudent.ageYears} Tahun
                          </span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 edufit-tabular text-sm">
                        {[
                          {
                            palette: TKJI_POS_PALETTE[0],
                            v: selectedStudent.run60mSec
                              ? `${selectedStudent.run60mSec} dtk`
                              : "—",
                            s: selectedStudent.pos1Score,
                          },
                          {
                            palette: TKJI_POS_PALETTE[1],
                            v: selectedStudent.pullUpOrHang ?? "—",
                            s: selectedStudent.pos2Score,
                          },
                          {
                            palette: TKJI_POS_PALETTE[2],
                            v: selectedStudent.sitUpCount ?? "—",
                            s: selectedStudent.pos3Score,
                          },
                          {
                            palette: TKJI_POS_PALETTE[3],
                            v: selectedStudent.verticalJumpCm
                              ? `${selectedStudent.verticalJumpCm} cm`
                              : "—",
                            s: selectedStudent.pos4Score,
                          },
                          {
                            palette: TKJI_POS_PALETTE[4],
                            v: selectedStudent.enduranceMinSec || "—",
                            s: selectedStudent.pos5Score,
                          },
                          {
                            palette: TKJI_POS_PALETTE[5],
                            v: `${selectedStudent.weightKg ?? "-"} / ${
                              selectedStudent.heightCm ?? "-"
                            }`,
                            s: null,
                          },
                        ].map((pos) => (
                          <div
                            key={pos.palette.code}
                            className={`p-3.5 rounded-[16px] ${pos.palette.posCardClass}`}
                          >
                            <span className="text-xs font-semibold opacity-85 block mb-1">
                              {pos.palette.label}
                            </span>
                            <strong className="text-base block">
                              {pos.v}
                            </strong>
                            {pos.s !== null && (
                              <span className="text-xs font-semibold block mt-0.5 opacity-90">
                                Skor {pos.s}/5
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-5 rounded-[22px] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 edufit-surface-subtle">
                      <div>
                        <span className="text-sm font-semibold block">
                          Simpan Rapor Siswa ke Arsip Tahunan
                        </span>
                        <p className="text-sm opacity-70 mt-0.5">
                          Menyimpan salinan nilai akhir untuk Tahun Ajaran{" "}
                          <strong className="text-role-accent">
                            {academicYearInput}
                          </strong>
                          .
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isArchivingSingle}
                        onClick={() =>
                          handleArchiveSingleStudent(selectedStudent)
                        }
                        className="h-11 px-6 rounded-full text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer btn-role-primary shadow-sm shrink-0 disabled:opacity-50 edufit-tactile"
                      >
                        <Archive size={15} />
                        {isArchivingSingle ? "Menyimpan..." : "Simpan Arsip"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSaveStudentProfile}
                    className="space-y-5"
                  >
                    {selectedStudent.tkjiScore !== null && (
                      <div className="p-4 rounded-[18px] badge-tint-amber flex items-start gap-3 text-sm leading-relaxed">
                        <AlertTriangle
                          size={17}
                          className="shrink-0 mt-0.5"
                        />
                        <span>
                          Siswa ini sudah memiliki catatan nilai TKJI (
                          <strong className="edufit-tabular">
                            {selectedStudent.tkjiScore}/25
                          </strong>
                          ). Riwayat nilai TKJI lama tetap dipertahankan saat
                          profil diperbarui.
                        </span>
                      </div>
                    )}

                    {isMovingClassWithoutArchive && (
                      <div className="p-4 rounded-[18px] badge-tint-rose flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm leading-relaxed">
                        <div className="flex items-start gap-3">
                          <Archive size={17} className="shrink-0 mt-0.5" />
                          <span>
                            Rapor{" "}
                            <strong>{selectedStudent.className}</strong> (TA{" "}
                            {selectedStudent.classYear}) belum diarsipkan.
                            Arsipkan dulu sebelum memindahkan kelas agar rekap
                            tahun ajaran lama tetap tersimpan.
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={isArchivingSingle}
                          onClick={() =>
                            handleArchiveSingleStudent(selectedStudent)
                          }
                          className="h-9 px-4 rounded-full text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shrink-0 cursor-pointer disabled:opacity-50 edufit-tactile"
                        >
                          {isArchivingSingle
                            ? "Mengarsipkan..."
                            : "Arsipkan Dulu"}
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <label className="text-sm font-medium opacity-75 mb-2 block">
                          Nama Lengkap Siswa
                        </label>
                        <input
                          required
                          type="text"
                          value={editFullName}
                          onChange={(e) => setEditFullName(e.target.value)}
                          className="w-full px-4 py-3.5 rounded-[16px] text-sm sm:text-base font-semibold focus:outline-none edufit-surface-subtle"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium opacity-75 mb-2 block">
                          Jenis Kelamin
                        </label>
                        <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full edufit-surface-subtle">
                          {(["L", "P"] as const).map((g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() => setEditGender(g)}
                              className={`py-2.5 rounded-full text-sm font-semibold cursor-pointer transition-all ${
                                editGender === g
                                  ? g === "L"
                                    ? "badge-tint-sky shadow-sm"
                                    : "badge-tint-rose shadow-sm"
                                  : "seg-btn-idle"
                              }`}
                            >
                              {g === "L" ? "Putra (L)" : "Putri (P)"}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium opacity-75 mb-2 block">
                          Tanggal Lahir
                        </label>
                        <input
                          required
                          type="date"
                          value={editBirthDate}
                          onChange={(e) => setEditBirthDate(e.target.value)}
                          className="w-full px-4 py-3.5 rounded-[16px] text-sm edufit-tabular focus:outline-none edufit-surface-subtle"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="text-sm font-medium opacity-75 mb-2.5 block">
                          Penempatan Ruang Kelas
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {classes.map((c) => {
                            const active = editTargetClassId === c.id;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setEditTargetClassId(c.id)}
                                className={`p-3.5 rounded-[16px] text-left text-sm font-semibold cursor-pointer transition-all flex items-center justify-between gap-2 ${
                                  active
                                    ? "seg-btn-active shadow-sm"
                                    : "edufit-surface-subtle"
                                }`}
                              >
                                <span className="truncate">
                                  {cleanDisplayClassName(c.name)} (Kls{" "}
                                  {c.grade_level})
                                </span>
                                <span className="text-xs edufit-tabular opacity-65 shrink-0">
                                  {extractClassYearLabel(
                                    c,
                                    academicRules.default_academic_year
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-hairline">
                      <button
                        type="button"
                        onClick={() => setRemoveTarget(selectedStudent)}
                        className="h-12 px-5 rounded-full text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer badge-tint-rose edufit-tactile"
                      >
                        <Trash2 size={15} /> Keluarkan dari Kelas
                      </button>

                      <button
                        type="submit"
                        disabled={isSavingProfile}
                        className="h-12 px-6 rounded-full text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer btn-role-primary shadow-md disabled:opacity-50 edufit-tactile"
                      >
                        <Save size={15} />
                        {isSavingProfile ? "Menyimpan..." : "Simpan Perubahan"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 2: KONFIRMASI KELUARKAN SISWA
         ==================================================================== */}
      <AnimatePresence>
        {removeTarget && (
          <div className="edufit-guru-theme fixed inset-0 z-[120] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => !isRemovingStudent && setRemoveTarget(null)}
            />
            <motion.div
              initial={{ y: 30, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-md p-6 sm:p-7 pb-[calc(1.5rem+env(safe-area-inset-bottom))] relative z-10 space-y-5 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center badge-tint-rose shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <button
                  type="button"
                  disabled={isRemovingStudent}
                  onClick={() => setRemoveTarget(null)}
                  className="w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                  aria-label="Tutup Konfirmasi"
                >
                  <X size={17} />
                </button>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs sm:text-sm font-semibold text-rose-accent block">
                  {removeTarget.className} ({removeTarget.classYear})
                </span>
                <h3 className="text-xl sm:text-2xl font-semibold tracking-tight">
                  Keluarkan dari Kelas?
                </h3>
                <p className="text-sm opacity-75 leading-relaxed">
                  <strong>{removeTarget.fullName}</strong> akan dilepas dari{" "}
                  {removeTarget.className}. Riwayat nilai dan akun siswa tetap
                  tersimpan aman.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={isRemovingStudent}
                  onClick={() => setRemoveTarget(null)}
                  className="h-12 rounded-full text-sm font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isRemovingStudent}
                  onClick={handleConfirmRemoveFromClass}
                  className="h-12 rounded-full text-sm font-semibold cursor-pointer bg-rose-600 hover:bg-rose-700 text-white shadow-md disabled:opacity-50 edufit-tactile"
                >
                  {isRemovingStudent ? "Memproses..." : "Ya, Keluarkan"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}