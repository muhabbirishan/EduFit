"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Dumbbell,
  LayoutGrid,
  MessageSquareText,
  MoveHorizontal,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Table2,
  Users,
  Video,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BENTO_SHOWCASE_CLASSES,
  DEFAULT_ACADEMIC_RULES,
  cleanDisplayClassName,
  downloadCsvFile,
  extractClassYearLabel,
  fetchAllRowsByIdChunks,
  formatRelativeTime,
  getGradeBadgeClass,
  isFittWorkoutLog,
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

function useAnimatedNumber(
  target: number,
  durationMs: number = 540,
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

const UNIT_COLOR_PALETTE = [
  {
    barClass: "chart-fill-role",
    badgeClass: "badge-tint-role",
    textClass: "text-role-accent",
    ringVar: "var(--role-accent-solid)",
  },
  {
    barClass: "chart-fill-sky",
    badgeClass: "badge-tint-sky",
    textClass: "text-sky-accent",
    ringVar: "var(--ref-chart-sky)",
  },
  {
    barClass: "chart-fill-emerald",
    badgeClass: "badge-tint-emerald",
    textClass: "text-emerald-accent",
    ringVar: "var(--ref-chart-emerald)",
  },
  {
    barClass: "chart-fill-violet",
    badgeClass: "badge-tint-violet",
    textClass: "text-violet-accent",
    ringVar: "var(--ref-chart-violet)",
  },
  {
    barClass: "chart-fill-rose",
    badgeClass: "badge-tint-rose",
    textClass: "text-rose-accent",
    ringVar: "var(--ref-chart-rose)",
  },
  {
    barClass: "chart-fill-gold",
    badgeClass: "badge-tint-amber",
    textClass: "text-gold-accent",
    ringVar: "var(--ref-chart-gold)",
  },
] as const;

const GRADE_PRESETS: {
  grade: "A" | "B" | "C" | "D";
  score: number;
  label: string;
  activeBadgeClass: string;
}[] = [
  {
    grade: "A",
    score: 100,
    label: "A · Sangat Baik",
    activeBadgeClass: "badge-tint-emerald",
  },
  {
    grade: "B",
    score: 85,
    label: "B · Baik",
    activeBadgeClass: "badge-tint-sky",
  },
  {
    grade: "C",
    score: 70,
    label: "C · Cukup",
    activeBadgeClass: "badge-tint-amber",
  },
  {
    grade: "D",
    score: 55,
    label: "D · Perlu Bimbingan",
    activeBadgeClass: "badge-tint-rose",
  },
];

interface TeacherClassRow {
  id: string;
  name: string;
  grade_level: number;
  class_code?: string | null;
  created_at?: string | null;
}

interface MaterialUnitRow {
  id: string;
  grade_level: number;
  unit_name: string;
  trigger_question?: string | null;
  order_index?: number | null;
  created_at?: string | null;
}

interface StudentUnitReflectionState {
  materialId: string;
  gradeLevel: number;
  unitName: string;
  triggerQuestion: string;
  reflectionId: string | null;
  answerText: string;
  grade: string;
  score: number | null;
  feedbackText: string;
  updatedAt: string | null;
  isModuleCompleted: boolean;
  isGraded: boolean;
  isPendingReview: boolean;
}

interface StudentPracticeJournalItem {
  id: string;
  unitName: string;
  studentNote: string;
  teacherNote: string;
  createdAt: string | null;
}

interface StudentPracticeRow {
  studentId: string;
  fullName: string;
  email: string;
  gender: "L" | "P";
  classId: string;
  className: string;
  gradeLevel: number;
  units: StudentUnitReflectionState[];
  completedModulesCount: number;
  submittedReflectionsCount: number;
  gradedReflectionsCount: number;
  pendingReflectionsCount: number;
  avgReflectionScore: number;
  practiceJournals: StudentPracticeJournalItem[];
  reviewedJournalsCount: number;
}

export default function PraktikGuruPage() {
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
  const [isInitialized, setIsInitialized] = useState(false);

  const [classes, setClasses] = useState<TeacherClassRow[]>([]);
  const [gradeFilter, setGradeFilter] = useState<number | "all">("all");
  const [selectedClassId, setSelectedClassId] = useState<string>("all");
  const [isClassDropdownOpen, setIsClassDropdownOpen] = useState(false);
  const classDropdownRef = useRef<HTMLDivElement>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  const [classMaterials, setClassMaterials] = useState<MaterialUnitRow[]>([]);
  const [studentsList, setStudentsList] = useState<StudentPracticeRow[]>([]);

  const [selectedUnitFilterId, setSelectedUnitFilterId] = useState<
    string | null
  >(null);
  const [gaugeMode, setGaugeMode] = useState<"refleksi" | "modul" | "jurnal">(
    "refleksi"
  );
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "graded" | "journal" | "empty"
  >("all");
  const [viewMode, setViewMode] = useState<"bento" | "table">("bento");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal Koreksi Siswa
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null
  );
  const [modalTab, setModalTab] = useState<"refleksi" | "jurnal">("refleksi");
  const [activeUnitMaterialId, setActiveUnitMaterialId] = useState<string>("");

  // Draft Koreksi Refleksi Unit (Masuk Bobot Nilai Rapor)
  const [draftGrade, setDraftGrade] = useState<string>("A");
  const [draftScore, setDraftScore] = useState<string>("100");
  const [draftFeedback, setDraftFeedback] = useState<string>("");
  const [isSavingReflection, setIsSavingReflection] = useState(false);

  // Draft Catatan Kualitatif Guru untuk Jurnal Video/Praktik (0% Bobot Nilai)
  const [journalDrafts, setJournalDrafts] = useState<Record<string, string>>(
    {}
  );
  const [savingJournalId, setSavingJournalId] = useState<string | null>(null);

  // Form Tambah Catatan Observasi Gerak oleh Guru (Non-Penilaian)
  const [newPracticeUnit, setNewPracticeUnit] = useState("");
  const [newPracticeNote, setNewPracticeNote] = useState("");
  const [isAddingPractice, setIsAddingPractice] = useState(false);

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
            .select("id, name, grade_level, class_code, created_at")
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
        } else {
          setGradeFilter("all");
          setSelectedClassId("all");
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
  const distinctGradeCount = useMemo(
    () => new Set(targetClasses.map((c) => Number(c.grade_level) || 10)).size,
    [targetClasses]
  );
  const isMultiGradeMode = distinctGradeCount > 1;

  const handleGradeFilterChange = (g: number | "all") => {
    setGradeFilter(g);
    const nextList =
      g === "all"
        ? classes
        : classes.filter((c) => Number(c.grade_level) === g);

    if (g === "all") {
      setSelectedClassId("all");
      return;
    }

    if (nextList.length === 1) {
      setSelectedClassId(nextList[0].id);
    } else {
      setSelectedClassId("all");
    }
  };

  const handleSelectSpecificClass = (classIdOrAll: string) => {
    setSelectedClassId(classIdOrAll);
    setIsClassDropdownOpen(false);
  };

  const fetchClassesPracticeEcosystem = useCallback(
    async (targetClsList: TeacherClassRow[], notifySuccess = false) => {
      if (!targetClsList || targetClsList.length === 0) {
        setClassMaterials([]);
        setStudentsList([]);
        setSelectedUnitFilterId(null);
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
        const gradeLevels = Array.from(gradeLevelsSet).sort((a, b) => a - b);

        const [scRows, matRes] = await Promise.all([
          fetchAllRowsByIdChunks<any>(
            classIds,
            async (chunk, from, to) =>
              await supabase
                .from("student_classes")
                .select(
                  "student_id, class_id, user_profiles(id, full_name, email, gender)"
                )
                .in("class_id", chunk)
                .range(from, to)
          ),
          supabase
            .from("master_materials")
            .select(
              "id, grade_level, unit_name, trigger_question, order_index, created_at"
            )
            .in("grade_level", gradeLevels)
            .order("grade_level", { ascending: true })
            .order("order_index", { ascending: true })
            .order("created_at", { ascending: true }),
        ]);

        if (matRes.error) throw matRes.error;

        const materialsList = ((matRes.data as MaterialUnitRow[]) || []).sort(
          (a, b) => {
            const gA = Number(a.grade_level) || 10;
            const gB = Number(b.grade_level) || 10;
            if (gA !== gB) return gA - gB;
            const oA = Number(a.order_index) || 0;
            const oB = Number(b.order_index) || 0;
            if (oA !== oB && oA > 0 && oB > 0) return oA - oB;
            const nA = String(a.unit_name || "").toLowerCase();
            const nB = String(b.unit_name || "").toLowerCase();
            const numA = parseInt(nA.match(/\d+/)?.[0] || "0", 10);
            const numB = parseInt(nB.match(/\d+/)?.[0] || "0", 10);
            if (numA !== numB) return numA - numB;
            return nA.localeCompare(nB);
          }
        );
        setClassMaterials(materialsList);

        const uniqueScMap = new Map<string, Record<string, any>>();
        scRows.forEach((r: any) => {
          const sId = String(r.student_id || "");
          if (sId && !uniqueScMap.has(sId)) {
            uniqueScMap.set(sId, r);
          }
        });
        const scList = Array.from(uniqueScMap.values());
        const studentIds = scList.map((r) => String(r.student_id));

        if (studentIds.length === 0) {
          setStudentsList([]);
          setSelectedUnitFilterId(null);
          setIsLoading(false);
          return;
        }

        const [refData, progData, pracData] = await Promise.all([
          fetchAllRowsByIdChunks<any>(
            studentIds,
            async (chunk, from, to) =>
              await supabase
                .from("student_reflections")
                .select(
                  "id, student_id, material_id, unit_name, answer_text, grade, score, feedback_text, updated_at, created_at"
                )
                .in("student_id", chunk)
                .order("updated_at", { ascending: false })
                .range(from, to)
          ),
          fetchAllRowsByIdChunks<any>(
            studentIds,
            async (chunk, from, to) =>
              await supabase
                .from("student_material_progress")
                .select(
                  "id, student_id, material_id, status, student_reflection, completed_at"
                )
                .in("student_id", chunk)
                .range(from, to)
          ),
          fetchAllRowsByIdChunks<any>(
            studentIds,
            async (chunk, from, to) =>
              await supabase
                .from("optional_practices")
                .select(
                  "id, student_id, unit_name, slot_code, algorithm_id, student_note, teacher_note, created_at"
                )
                .in("student_id", chunk)
                .order("created_at", { ascending: false })
                .range(from, to)
          ),
        ]);

        const validRefs = refData.filter((r: any) =>
          isValidStudentReflectionUnit(r.unit_name)
        );
        const nonFittPractices = pracData.filter(
          (p: any) =>
            String(p.unit_name || "").trim() !== "" && !isFittWorkoutLog(p)
        );

        const materialsByGrade = new Map<number, MaterialUnitRow[]>();
        materialsList.forEach((m) => {
          const g = Number(m.grade_level) || 10;
          const bucket = materialsByGrade.get(g) || [];
          bucket.push(m);
          materialsByGrade.set(g, bucket);
        });

        const rows: StudentPracticeRow[] = scList
          .map((item) => {
            const sId = String(item.student_id);
            const prof = item.user_profiles || {};
            const stuClass =
              classById.get(String(item.class_id || "")) || targetClsList[0];
            const gradeLevel = Number(stuClass?.grade_level) || 10;
            const cleanClsName = cleanDisplayClassName(stuClass?.name);
            const gradeMaterials = materialsByGrade.get(gradeLevel) || [];

            const rawGender = String(prof.gender || "L")
              .trim()
              .toUpperCase();
            const gender: "L" | "P" = rawGender.startsWith("P") ? "P" : "L";

            const myRefs = validRefs.filter(
              (r: any) => String(r.student_id) === sId
            );
            const myProgs = progData.filter(
              (p: any) => String(p.student_id) === sId
            );
            const myPractices = nonFittPractices.filter(
              (p: any) => String(p.student_id) === sId
            );

            const units: StudentUnitReflectionState[] = gradeMaterials.map(
              (mat) => {
                const matId = String(mat.id);
                const uNameLower = String(mat.unit_name || "")
                  .trim()
                  .toLowerCase();

                const matchedRef =
                  myRefs.find(
                    (r: any) => String(r.material_id || "") === matId
                  ) ||
                  myRefs.find(
                    (r: any) =>
                      String(r.unit_name || "")
                        .trim()
                        .toLowerCase() === uNameLower
                  ) ||
                  null;

                const matchedProg =
                  myProgs.find(
                    (p: any) => String(p.material_id || "") === matId
                  ) || null;

                const ansText = String(
                  matchedRef?.answer_text ||
                    matchedProg?.student_reflection ||
                    ""
                ).trim();
                const gradeStr = String(matchedRef?.grade || "")
                  .trim()
                  .toUpperCase();
                const resolvedScore = resolveReflectionScore(
                  matchedRef?.score,
                  matchedRef?.grade
                );

                const isGraded = resolvedScore !== null;
                const hasRealAnswer =
                  ansText.length > 0 &&
                  ansText !== "Dinilai langsung oleh Guru";
                const isModuleCompleted =
                  String(matchedProg?.status || "").toLowerCase() ===
                    "selesai" ||
                  hasRealAnswer ||
                  isGraded;

                return {
                  materialId: matId,
                  gradeLevel,
                  unitName: String(mat.unit_name || "Unit Materi"),
                  triggerQuestion: String(mat.trigger_question || "").trim(),
                  reflectionId: matchedRef?.id ? String(matchedRef.id) : null,
                  answerText: ansText,
                  grade: gradeStr,
                  score: resolvedScore,
                  feedbackText: String(matchedRef?.feedback_text || "").trim(),
                  updatedAt:
                    matchedRef?.updated_at ||
                    matchedRef?.created_at ||
                    matchedProg?.completed_at ||
                    null,
                  isModuleCompleted,
                  isGraded,
                  isPendingReview: hasRealAnswer && !isGraded,
                };
              }
            );

            const gradedUnits = units.filter((u) => u.isGraded);
            const sumScore = gradedUnits.reduce(
              (acc, u) => acc + (u.score ?? 0),
              0
            );

            const practiceJournals: StudentPracticeJournalItem[] =
              myPractices.map((p: any) => ({
                id: String(p.id),
                unitName: String(p.unit_name || "Praktik Mandiri").trim(),
                studentNote: String(p.student_note || "").trim(),
                teacherNote: String(p.teacher_note || "").trim(),
                createdAt: p.created_at ? String(p.created_at) : null,
              }));

            return {
              studentId: sId,
              fullName: String(prof.full_name || "Siswa"),
              email: String(prof.email || "-"),
              gender,
              classId: stuClass?.id || String(item.class_id || ""),
              className: cleanClsName,
              gradeLevel,
              units,
              completedModulesCount: units.filter((u) => u.isModuleCompleted)
                .length,
              submittedReflectionsCount: units.filter(
                (u) =>
                  u.answerText.length > 0 &&
                  u.answerText !== "Dinilai langsung oleh Guru"
              ).length,
              gradedReflectionsCount: gradedUnits.length,
              pendingReflectionsCount: units.filter((u) => u.isPendingReview)
                .length,
              avgReflectionScore:
                gradedUnits.length > 0
                  ? Math.round(sumScore / gradedUnits.length)
                  : 0,
              practiceJournals,
              reviewedJournalsCount: practiceJournals.filter(
                (j) => j.teacherNote.length > 0
              ).length,
            };
          })
          .sort((a, b) => {
            if (b.pendingReflectionsCount !== a.pendingReflectionsCount) {
              return b.pendingReflectionsCount - a.pendingReflectionsCount;
            }
            return a.fullName.localeCompare(b.fullName);
          });

        setStudentsList(rows);
        setSelectedUnitFilterId((prev) =>
          prev && materialsList.some((m) => String(m.id) === prev) ? prev : null
        );

        const nowLabel = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowLabel);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Koreksi Praktik Diperbarui",
            `${rows.length} siswa dari ${targetClsList.length} kelas & ${materialsList.length} unit materi diperbarui pukul ${nowLabel} WIB.`,
            "success"
          );
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Periksa koneksi internet lalu muat ulang.";
        triggerDynamicIsland("Gagal Memuat Data Praktik", msg, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  // Trigger tepat 1x per perubahan kelas target
  useEffect(() => {
    if (!isInitialized) return;
    fetchClassesPracticeEcosystem(targetClassesRef.current, false);
  }, [isInitialized, targetClassesKey, fetchClassesPracticeEcosystem]);

  const selectedStudent = useMemo(() => {
    if (!selectedStudentId) return null;
    return studentsList.find((s) => s.studentId === selectedStudentId) || null;
  }, [studentsList, selectedStudentId]);

  const syncReflectionDraftFromUnit = useCallback(
    (unit: StudentUnitReflectionState | undefined) => {
      if (!unit) {
        setDraftGrade("A");
        setDraftScore("100");
        setDraftFeedback("");
        return;
      }
      const nextGrade = unit.grade || "A";
      const fallbackScore =
        resolveReflectionScore(unit.score, nextGrade) ?? 100;
      setDraftGrade(nextGrade);
      setDraftScore(String(fallbackScore));
      setDraftFeedback(unit.feedbackText || "");
    },
    []
  );

  const openStudentCorrectionModal = (
    st: StudentPracticeRow,
    initialTab: "refleksi" | "jurnal" = "refleksi"
  ) => {
    setSelectedStudentId(st.studentId);
    setModalTab(initialTab);

    const priorityUnit =
      (selectedUnitFilterId
        ? st.units.find((u) => u.materialId === selectedUnitFilterId)
        : null) ||
      st.units.find((u) => u.isPendingReview) ||
      st.units[0];

    setActiveUnitMaterialId(priorityUnit?.materialId || "");
    syncReflectionDraftFromUnit(priorityUnit);

    const jDrafts: Record<string, string> = {};
    st.practiceJournals.forEach((j) => {
      jDrafts[j.id] = j.teacherNote || "";
    });
    setJournalDrafts(jDrafts);
    setNewPracticeUnit(priorityUnit?.unitName || "");
    setNewPracticeNote("");
  };

  const activeModalUnit = useMemo(() => {
    if (!selectedStudent) return undefined;
    return (
      selectedStudent.units.find(
        (u) => u.materialId === activeUnitMaterialId
      ) || selectedStudent.units[0]
    );
  }, [selectedStudent, activeUnitMaterialId]);

  const handleSelectModalUnit = (unit: StudentUnitReflectionState) => {
    setActiveUnitMaterialId(unit.materialId);
    syncReflectionDraftFromUnit(unit);
  };

  const handleSaveReflectionGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !activeModalUnit || isSavingReflection) {
      return;
    }

    const cleanScore = Math.min(
      100,
      Math.max(0, Math.round(Number(draftScore) || 0))
    );
    const cleanGrade = String(draftGrade || "A")
      .trim()
      .toUpperCase();
    const cleanFeedback = draftFeedback.trim();
    const nowIso = new Date().toISOString();

    setIsSavingReflection(true);
    try {
      if (activeModalUnit.reflectionId) {
        const { error } = await supabase
          .from("student_reflections")
          .update({
            grade: cleanGrade,
            score: cleanScore,
            feedback_text: cleanFeedback || null,
            updated_at: nowIso,
          })
          .eq("id", activeModalUnit.reflectionId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("student_reflections").insert([
          {
            student_id: selectedStudent.studentId,
            material_id: activeModalUnit.materialId,
            unit_name: activeModalUnit.unitName,
            answer_text:
              activeModalUnit.answerText || "Dinilai langsung oleh Guru",
            grade: cleanGrade,
            score: cleanScore,
            feedback_text: cleanFeedback || null,
            updated_at: nowIso,
          },
        ]);
        if (error) throw error;
      }

      const { error: progErr } = await supabase
        .from("student_material_progress")
        .upsert(
          [
            {
              student_id: selectedStudent.studentId,
              material_id: activeModalUnit.materialId,
              status: "Selesai",
              student_reflection:
                activeModalUnit.answerText || "Dinilai langsung oleh Guru",
              completed_at: nowIso,
            },
          ],
          { onConflict: "student_id,material_id" }
        );
      if (progErr) throw progErr;

      triggerDynamicIsland(
        "Nilai Refleksi Tersimpan",
        `${selectedStudent.fullName} · ${activeModalUnit.unitName} (${cleanGrade} / ${cleanScore}).`,
        "success"
      );
      await fetchClassesPracticeEcosystem(targetClassesRef.current, false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Koreksi", msg, "error");
    } finally {
      setIsSavingReflection(false);
    }
  };

  const handleSaveJournalFeedback = async (
    journal: StudentPracticeJournalItem
  ) => {
    if (!selectedStudent || savingJournalId) return;
    const noteVal =
      journalDrafts[journal.id] !== undefined
        ? journalDrafts[journal.id]
        : journal.teacherNote;

    setSavingJournalId(journal.id);
    try {
      const { error } = await supabase
        .from("optional_practices")
        .update({
          teacher_note: noteVal.trim() || null,
        })
        .eq("id", journal.id);
      if (error) throw error;

      triggerDynamicIsland(
        "Masukan Gerak Tersimpan",
        `Catatan pendamping untuk "${journal.unitName}" tampil di HP ${selectedStudent.fullName}.`,
        "success"
      );
      await fetchClassesPracticeEcosystem(targetClassesRef.current, false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Masukan", msg, "error");
    } finally {
      setSavingJournalId(null);
    }
  };

  const handleAddTeacherPracticeLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || isAddingPractice) return;
    const cleanUnit = newPracticeUnit.trim();
    const cleanNote = newPracticeNote.trim();
    if (!cleanUnit || !cleanNote) {
      triggerDynamicIsland(
        "Isian Belum Lengkap",
        "Nama gerakan dan catatan masukan Guru wajib diisi.",
        "error"
      );
      return;
    }

    setIsAddingPractice(true);
    try {
      const { error } = await supabase.from("optional_practices").insert([
        {
          student_id: selectedStudent.studentId,
          unit_name: cleanUnit,
          student_note: "Dicatat dari observasi teknik gerak di kelas oleh Guru",
          teacher_note: cleanNote,
        },
      ]);
      if (error) throw error;

      setNewPracticeNote("");
      triggerDynamicIsland(
        "Catatan Observasi Ditambahkan",
        `Masukan teknik "${cleanUnit}" tersimpan (0% bobot nilai rapor).`,
        "success"
      );
      await fetchClassesPracticeEcosystem(targetClassesRef.current, false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menambah Catatan", msg, "error");
    } finally {
      setIsAddingPractice(false);
    }
  };

  // Relasi 100% Konsisten lintas jenjang & unit terpilih
  const stats = useMemo(() => {
    const unitScopedStudents = selectedUnitFilterId
      ? studentsList.filter((s) =>
          s.units.some((u) => u.materialId === selectedUnitFilterId)
        )
      : studentsList;

    const totalStudents = unitScopedStudents.length;
    const totalUnits = classMaterials.length;

    let totalExpected = 0;
    let pendingTotal = 0;
    let gradedTotal = 0;
    let submittedTotal = 0;
    let completedModulesTotal = 0;
    let journalsTotal = 0;
    let reviewedJournalsTotal = 0;
    let scoreSum = 0;
    let studentsWithGradeCount = 0;

    let pendingStudentCount = 0;
    let gradedStudentCount = 0;
    let journalStudentCount = 0;
    let emptyStudentCount = 0;

    unitScopedStudents.forEach((s) => {
      const scopedUnits = selectedUnitFilterId
        ? s.units.filter((u) => u.materialId === selectedUnitFilterId)
        : s.units;

      totalExpected += scopedUnits.length;

      const sPending = scopedUnits.filter((u) => u.isPendingReview).length;
      const sGradedUnits = scopedUnits.filter((u) => u.isGraded);
      const sSubmitted = scopedUnits.filter(
        (u) =>
          u.answerText.length > 0 &&
          u.answerText !== "Dinilai langsung oleh Guru"
      ).length;
      const sCompleted = scopedUnits.filter((u) => u.isModuleCompleted).length;

      pendingTotal += sPending;
      gradedTotal += sGradedUnits.length;
      submittedTotal += sSubmitted;
      completedModulesTotal += sCompleted;

      journalsTotal += s.practiceJournals.length;
      reviewedJournalsTotal += s.reviewedJournalsCount;

      if (sGradedUnits.length > 0) {
        const avgS = Math.round(
          sGradedUnits.reduce((acc, u) => acc + (u.score ?? 0), 0) /
            sGradedUnits.length
        );
        scoreSum += avgS;
        studentsWithGradeCount++;
      }

      if (sPending > 0) pendingStudentCount++;
      if (sGradedUnits.length > 0) gradedStudentCount++;
      if (s.practiceJournals.length > 0) journalStudentCount++;
      if (sSubmitted === 0 && sGradedUnits.length === 0) emptyStudentCount++;
    });

    const avgClassReflectionScore =
      studentsWithGradeCount > 0
        ? Math.round(scoreSum / studentsWithGradeCount)
        : 0;
    const moduleProgressPct =
      totalExpected > 0
        ? Math.min(
            100,
            Math.round((completedModulesTotal / totalExpected) * 100)
          )
        : 0;
    const reflectionGradedPct =
      submittedTotal > 0
        ? Math.min(
            100,
            Math.round(
              (gradedTotal / Math.max(submittedTotal, gradedTotal)) * 100
            )
          )
        : gradedTotal > 0
        ? 100
        : 0;
    const journalCoveragePct =
      totalStudents > 0
        ? Math.min(100, Math.round((journalStudentCount / totalStudents) * 100))
        : 0;

    // Hitung indeks unit per jenjang dan persentase tepat berdasarkan siswa di jenjang itu
    const perGradeCounter = new Map<number, number>();
    const unitSummaries = classMaterials.map((mat, idx) => {
      const matId = String(mat.id);
      const matGrade = Number(mat.grade_level) || 10;
      const gradeUnitSeq = (perGradeCounter.get(matGrade) || 0) + 1;
      perGradeCounter.set(matGrade, gradeUnitSeq);

      let eligibleStudents = 0;
      let pending = 0;
      let graded = 0;
      let done = 0;

      studentsList.forEach((s) => {
        if (s.gradeLevel !== matGrade) return;
        const u = s.units.find((x) => x.materialId === matId);
        if (!u) return;
        eligibleStudents++;
        if (u.isPendingReview) pending++;
        if (u.isGraded) graded++;
        if (u.isModuleCompleted) done++;
      });

      return {
        materialId: matId,
        gradeLevel: matGrade,
        index: gradeUnitSeq,
        unitName: String(mat.unit_name || `Unit ${gradeUnitSeq}`),
        pending,
        graded,
        done,
        eligibleStudents,
        pct:
          eligibleStudents > 0
            ? Math.round((done / eligibleStudents) * 100)
            : 0,
        palette: UNIT_COLOR_PALETTE[idx % UNIT_COLOR_PALETTE.length],
      };
    });

    return {
      totalStudents,
      totalUnits,
      pendingTotal,
      gradedTotal,
      submittedTotal,
      completedModulesTotal,
      journalsTotal,
      reviewedJournalsTotal,
      avgClassReflectionScore,
      moduleProgressPct,
      reflectionGradedPct,
      journalCoveragePct,
      pendingStudentCount,
      gradedStudentCount,
      journalStudentCount,
      emptyStudentCount,
      unitSummaries,
    };
  }, [studentsList, classMaterials, selectedUnitFilterId]);

  const activeUnitSummary = useMemo(() => {
    if (!selectedUnitFilterId) return null;
    return (
      stats.unitSummaries.find((u) => u.materialId === selectedUnitFilterId) ||
      null
    );
  }, [stats.unitSummaries, selectedUnitFilterId]);

  const filteredStudents = useMemo(() => {
    return studentsList.filter((s) => {
      const scopedUnits = selectedUnitFilterId
        ? s.units.filter((x) => x.materialId === selectedUnitFilterId)
        : s.units;

      if (selectedUnitFilterId && scopedUnits.length === 0) return false;

      const sPending = scopedUnits.filter((u) => u.isPendingReview).length;
      const sGraded = scopedUnits.filter((u) => u.isGraded).length;
      const sSubmitted = scopedUnits.filter(
        (u) =>
          u.answerText.length > 0 &&
          u.answerText !== "Dinilai langsung oleh Guru"
      ).length;

      if (statusFilter === "pending" && sPending === 0) return false;
      if (statusFilter === "graded" && sGraded === 0) return false;
      if (statusFilter === "journal" && s.practiceJournals.length === 0) {
        return false;
      }
      if (statusFilter === "empty" && (sSubmitted > 0 || sGraded > 0)) {
        return false;
      }

      if (
        searchQuery.trim() &&
        !s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !s.email.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !s.className.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [studentsList, selectedUnitFilterId, statusFilter, searchQuery]);

  const activeGaugePct =
    gaugeMode === "refleksi"
      ? stats.reflectionGradedPct
      : gaugeMode === "modul"
      ? stats.moduleProgressPct
      : stats.journalCoveragePct;

  const animatedGaugePct = useAnimatedNumber(activeGaugePct, 560, 0);
  const animatedPendingKpi = useAnimatedNumber(stats.pendingTotal, 480, 0);
  const animatedGradedKpi = useAnimatedNumber(stats.gradedTotal, 480, 0);
  const animatedAvgScore = useAnimatedNumber(
    stats.avgClassReflectionScore,
    520,
    0
  );

  const handleExportPracticeCSV = () => {
    if (filteredStudents.length === 0) {
      triggerDynamicIsland(
        "Data Kosong",
        "Tidak ada data refleksi untuk diunduh.",
        "error"
      );
      return;
    }

    const rawFileLabel = selectedClass
      ? cleanDisplayClassName(selectedClass.name)
      : gradeFilter === "all"
      ? "Semua_Kelas"
      : `Semua_Kelas_${gradeFilter}`;
    const safeCls = rawFileLabel.replace(/[^a-zA-Z0-9]/g, "_");

    downloadCsvFile(
      `Rekap_Refleksi_Praktik_${safeCls || "Kelas"}_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`,
      [
        [
          "Nama Lengkap",
          "Email",
          "L/P",
          "Kelas",
          "Modul Selesai",
          "Refleksi Dinilai",
          "Menunggu Koreksi",
          "Rata-Rata Nilai Refleksi",
          "Catatan Jurnal Video (Non-Nilai)",
        ],
        ...filteredStudents.map((s) => [
          s.fullName,
          s.email,
          s.gender,
          s.className,
          `${s.completedModulesCount}/${s.units.length}`,
          s.gradedReflectionsCount,
          s.pendingReflectionsCount,
          s.avgReflectionScore,
          s.practiceJournals.length,
        ]),
      ]
    );

    triggerDynamicIsland(
      "Rekap Refleksi Diunduh",
      `${filteredStudents.length} data siswa siap dibuka di Excel.`,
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

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference -
    (Math.min(100, Math.max(0, activeGaugePct)) / 100) * circumference;
  const gaugeStrokeClass =
    gaugeMode === "refleksi"
      ? "gauge-circle-role"
      : gaugeMode === "modul"
      ? "gauge-circle-emerald"
      : "gauge-circle-sky";

  const hasActiveFilters =
    Boolean(selectedUnitFilterId) ||
    statusFilter !== "all" ||
    searchQuery.trim() !== "";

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
              Koreksi Refleksi &amp; Catatan Gerak
            </span>
            <span className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <Activity size={15} className="text-role-accent shrink-0" />
              <span className="break-words">{scopeLabelText}</span>
            </span>
            <span className="opacity-45">·</span>
            <button
              type="button"
              onClick={() =>
                fetchClassesPracticeEcosystem(targetClassesRef.current, true)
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
            Refleksi &amp; <br />
            <span className="font-semibold">Catatan Praktik</span>
          </h1>
        </div>

        <div className="grid grid-cols-2 min-[425px]:grid-cols-3 gap-5 sm:flex sm:flex-wrap sm:gap-10 md:gap-12 xl:gap-14 items-start sm:items-baseline w-full xl:w-auto shrink-0 pt-2 xl:pt-0">
          <div className="min-w-0">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-role-accent">
              {isLoading ? "—" : animatedPendingKpi}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-70 mt-2 sm:mt-3">
              Antrean
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-emerald-accent">
              {isLoading ? "—" : animatedGradedKpi}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-65 mt-2 sm:mt-3">
              Dinilai
            </div>
          </div>

          <div className="min-w-0 col-span-2 min-[425px]:col-span-1">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-sky-accent">
              {isLoading ? "—" : stats.journalsTotal}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-65 mt-2 sm:mt-3">
              Jurnal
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
          onClick={() => {
            setStatusFilter(statusFilter === "pending" ? "all" : "pending");
            document
              .getElementById("daftar-koreksi-praktik")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className="lg:col-span-3 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Menunggu Koreksi</span>
            <span className="font-semibold text-role-accent shrink-0">
              {statusFilter === "pending" ? "Disaring" : "Saring"}
            </span>
          </div>
          <div
            className={`min-h-[60px] py-3 px-5 flex items-center justify-between gap-2 ${
              statusFilter === "pending"
                ? "telemetry-bar-primary-active"
                : "telemetry-bar-primary"
            }`}
          >
            <span className="text-xl sm:text-2xl font-light edufit-tabular tracking-tight">
              {isLoading ? "—" : `${stats.pendingTotal} Jawab`}
            </span>
            <span className="text-xs sm:text-[13px] font-semibold text-amber-300">
              Refleksi
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setGaugeMode("refleksi");
            setStatusFilter(statusFilter === "graded" ? "all" : "graded");
          }}
          className="lg:col-span-3 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Rata Nilai Refleksi</span>
            <span className="edufit-tabular text-emerald-accent font-semibold shrink-0">
              {stats.gradedTotal} Nilai
            </span>
          </div>
          <div
            className={`min-h-[60px] py-3 px-5 flex items-center justify-between gap-2 telemetry-bar-accent ${
              statusFilter === "graded"
                ? "ring-2 ring-[var(--role-accent-solid)]"
                : ""
            }`}
          >
            <span className="text-xl sm:text-2xl font-semibold edufit-tabular tracking-tight">
              {isLoading ? "—" : `${animatedAvgScore}`}
            </span>
            <span className="text-xs sm:text-[13px] font-semibold">
              {statusFilter === "graded" ? "Disaring" : "Skor"}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setGaugeMode("modul")}
          className="lg:col-span-4 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">
              {activeUnitSummary
                ? `Progres Baca U${activeUnitSummary.index}`
                : "Progres Baca Modul"}
            </span>
            <span className="edufit-tabular text-emerald-accent font-semibold shrink-0">
              {activeUnitSummary
                ? `Kls ${activeUnitSummary.gradeLevel}`
                : `${stats.totalUnits} Unit`}
            </span>
          </div>
          <div
            className={`min-h-[60px] py-3 px-5 relative overflow-hidden flex flex-wrap items-center justify-between gap-2 telemetry-bar-striped ${
              gaugeMode === "modul"
                ? "ring-2 ring-[var(--ref-chart-emerald)]"
                : ""
            }`}
          >
            <span className="text-xl sm:text-2xl font-light edufit-tabular tracking-tight relative z-10">
              {isLoading ? "—" : `${stats.moduleProgressPct}%`}
            </span>
            <span className="px-2.5 py-0.5 rounded-lg text-xs edufit-tabular font-semibold relative z-10 badge-tint-emerald whitespace-nowrap">
              {stats.completedModulesTotal} Selesai
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setGaugeMode("jurnal");
            setStatusFilter(statusFilter === "journal" ? "all" : "journal");
            document
              .getElementById("daftar-koreksi-praktik")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className="lg:col-span-2 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Jurnal Video</span>
            <span className="edufit-tabular text-sky-accent font-semibold shrink-0">
              0% Nilai
            </span>
          </div>
          <div
            className={`min-h-[60px] py-3 px-5 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px] ${
              statusFilter === "journal"
                ? "ring-2 ring-[var(--ref-chart-sky)]"
                : ""
            }`}
          >
            <span className="text-xl sm:text-2xl font-semibold edufit-tabular tracking-tight text-sky-accent">
              {stats.journalsTotal}
            </span>
            <Video size={17} className="text-sky-accent shrink-0" />
          </div>
        </button>
      </motion.div>

      {/* ====================================================================
          ZONA 3: TRIO BENTO UTAMA (TABLET 768PX ADAPTIF 2 KOLOM PADA BENTO 3)
         ==================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 sm:gap-6 relative z-20 mb-8 sm:mb-10">
        {/* Bento 1: Filter Pilih Ruang Kelas & Unduh CSV */}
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
              Koreksi Kelas
            </h2>
            <p className="text-sm sm:text-[15px] mb-5 leading-relaxed opacity-70">
              Nilai refleksi tiap unit materi dan berikan masukan teknik pada
              jurnal praktik mandiri siswa.
            </p>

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
            onClick={handleExportPracticeCSV}
            disabled={filteredStudents.length === 0}
            className="w-full h-12 px-5 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-35 relative z-10 btn-role-primary edufit-tactile"
          >
            <Download size={16} className="shrink-0" />
            <span className="truncate">Unduh Rekap Excel (CSV)</span>
          </button>
        </motion.div>

        {/* Bento 2: Progres per Unit Materi */}
        <motion.div
          {...staggerReveal(3)}
          className="xl:col-span-4 p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between gap-5 xl:min-h-[430px] edufit-card-secondary min-w-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
            <div className="flex items-center gap-2 opacity-85 text-xs sm:text-sm font-semibold min-w-0">
              <BookOpen size={16} className="text-emerald-accent shrink-0" />
              <span className="truncate">Progres per Unit</span>
            </div>
            {selectedUnitFilterId ? (
              <button
                type="button"
                onClick={() => setSelectedUnitFilterId(null)}
                className="px-3 py-1 rounded-full text-xs font-semibold badge-tint-rose cursor-pointer edufit-tactile"
              >
                Reset Unit
              </button>
            ) : (
              <span className="px-3 py-1 rounded-lg text-xs font-semibold edufit-tabular badge-tint-role">
                {stats.totalUnits} Unit
              </span>
            )}
          </div>

          <div className="space-y-2.5 relative z-10 max-h-[310px] overflow-y-auto no-scrollbar pr-0.5">
            {stats.unitSummaries.length === 0 ? (
              <div className="py-12 px-4 text-center text-sm opacity-60 rounded-[18px] edufit-card-primary !rounded-[18px]">
                Belum ada unit materi pada cakupan ini.
              </div>
            ) : (
              stats.unitSummaries.map((u) => {
                const isSel = selectedUnitFilterId === u.materialId;
                const isDimmed = Boolean(selectedUnitFilterId && !isSel);
                return (
                  <button
                    key={u.materialId}
                    type="button"
                    onClick={() =>
                      setSelectedUnitFilterId(isSel ? null : u.materialId)
                    }
                    style={
                      isSel
                        ? { boxShadow: `0 0 0 2px ${u.palette.ringVar}` }
                        : undefined
                    }
                    className={`w-full p-3.5 rounded-[18px] text-left transition-all cursor-pointer edufit-card-primary !rounded-[18px] edufit-tactile ${
                      isDimmed ? "opacity-55 hover:opacity-90" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-sm font-semibold mb-2">
                      <span className="truncate flex items-center gap-1.5 min-w-0">
                        {isMultiGradeMode && (
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10.5px] edufit-tabular shrink-0 ${getGradeBadgeClass(
                              u.gradeLevel
                            )}`}
                          >
                            {u.gradeLevel}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-md text-xs edufit-tabular shrink-0 ${u.palette.badgeClass}`}
                        >
                          U{u.index}
                        </span>
                        <span className="truncate">{u.unitName}</span>
                      </span>
                      <span className="edufit-tabular text-xs shrink-0">
                        {u.pending > 0 ? (
                          <span className="text-role-accent">
                            {u.pending} Antre
                          </span>
                        ) : (
                          <span className="text-emerald-accent">
                            {u.graded} Dinilai
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full overflow-hidden chart-track-pill">
                      <motion.div
                        initial={false}
                        animate={{ width: `${Math.min(100, u.pct)}%` }}
                        transition={{ duration: 0.55, ease: MOBILE_FLUID_EASE }}
                        className={`h-full rounded-full ${u.palette.barClass}`}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </motion.div>

        {/* Bento 3: Indeks Koreksi (Adaptif 2 Kolom di Tablet 768px) */}
        <motion.div
          {...staggerReveal(4)}
          className="md:col-span-2 xl:col-span-4 p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between gap-6 xl:min-h-[430px] edufit-card-primary min-w-0"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-2 opacity-85 text-xs sm:text-sm font-semibold min-w-0">
              <MessageSquareText
                size={16}
                className="text-role-accent shrink-0"
              />
              <span className="truncate">Indeks Koreksi</span>
            </div>
            <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 rounded-full w-full sm:w-auto edufit-surface-subtle shrink-0">
              {(
                [
                  { key: "refleksi", label: "Koreksi" },
                  { key: "modul", label: "Modul" },
                  { key: "jurnal", label: "Jurnal" },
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
                    {isLoading ? "—" : `${animatedGaugePct}%`}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-sm font-medium opacity-75 text-center md:text-left xl:text-center leading-relaxed">
                {gaugeMode === "refleksi"
                  ? `${stats.gradedTotal} refleksi dinilai · ${stats.pendingTotal} menunggu${
                      activeUnitSummary
                        ? ` (Kls ${activeUnitSummary.gradeLevel} · Unit ${activeUnitSummary.index})`
                        : ""
                    }`
                  : gaugeMode === "modul"
                  ? `${stats.completedModulesTotal} modul selesai dibaca siswa${
                      activeUnitSummary
                        ? ` (Kls ${activeUnitSummary.gradeLevel} · Unit ${activeUnitSummary.index})`
                        : ""
                    }`
                  : `${stats.journalsTotal} catatan jurnal gerak (${stats.reviewedJournalsTotal} sudah diulas)`}
              </p>

              <div className="grid grid-cols-3 gap-2 text-xs sm:text-[13px] font-semibold edufit-tabular pt-3.5 border-t border-hairline text-center">
                <span className="text-role-accent truncate">
                  {stats.pendingTotal} Antre
                </span>
                <span className="text-emerald-accent truncate">
                  {stats.gradedTotal} Dinilai
                </span>
                <span className="text-sky-accent truncate">
                  {stats.journalsTotal} Jurnal
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ====================================================================
          ZONA 4: DAFTAR KOREKSI SISWA
         ==================================================================== */}
      <div
        id="daftar-koreksi-praktik"
        className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-5 sm:mb-6 gap-4 relative z-10 scroll-mt-24"
      >
        <div className="min-w-0 w-full lg:w-auto">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs sm:text-sm font-semibold text-role-accent">
              Daftar Koreksi &amp; Masukan Gerak
            </span>
            {activeUnitSummary && (
              <span
                className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${activeUnitSummary.palette.badgeClass}`}
              >
                Disaring: Kls {activeUnitSummary.gradeLevel} · U
                {activeUnitSummary.index} · {activeUnitSummary.unitName}
              </span>
            )}
          </div>
          <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Siswa di Kelas ({filteredStudents.length})
          </h3>
          <div className="flex items-center gap-x-4 gap-y-2 mt-3 overflow-x-auto no-scrollbar pb-1">
            {(
              [
                { key: "all", label: `Semua (${stats.totalStudents})` },
                {
                  key: "pending",
                  label: `Perlu Koreksi (${stats.pendingStudentCount})`,
                },
                {
                  key: "graded",
                  label: `Sudah Dinilai (${stats.gradedStudentCount})`,
                },
                {
                  key: "journal",
                  label: `Ada Jurnal (${stats.journalStudentCount})`,
                },
                {
                  key: "empty",
                  label: `Belum Kirim (${stats.emptyStudentCount})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`text-xs sm:text-sm font-semibold whitespace-nowrap transition-opacity cursor-pointer shrink-0 ${
                  statusFilter === tab.key
                    ? "opacity-100 underline decoration-[var(--role-accent)] decoration-2 underline-offset-8"
                    : "opacity-55 hover:opacity-85"
                }`}
              >
                {tab.label}
              </button>
            ))}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedUnitFilterId(null);
                  setStatusFilter("all");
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
          <div className="grid grid-cols-2 sm:flex p-1.5 rounded-full edufit-surface-subtle shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("bento")}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                viewMode === "bento"
                  ? "seg-btn-active font-semibold"
                  : "seg-btn-idle"
              }`}
            >
              <LayoutGrid size={14} /> Kartu
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                viewMode === "table"
                  ? "seg-btn-active font-semibold"
                  : "seg-btn-idle"
              }`}
            >
              <Table2 size={14} /> Tabel
            </button>
          </div>

          <div className="relative flex-1 sm:w-64">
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

      {isLoading ? (
        <div className="flex items-center justify-center p-14 rounded-[26px] border border-dashed border-hairline opacity-65 animate-pulse text-center text-base">
          Memuat refleksi unit dan jurnal praktik siswa...
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 p-14 rounded-[26px] border border-dashed border-hairline text-center">
          <Users className="w-10 h-10 opacity-55" />
          <div className="text-base opacity-70">
            {targetClasses.length === 0
              ? "Belum ada ruang kelas yang dibuka untuk jenjang ini."
              : "Tidak ada siswa pada pilihan saringan ini."}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSelectedUnitFilterId(null);
                setStatusFilter("all");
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
            const latestJournal = st.practiceJournals[0] || null;
            const focusedUnit = selectedUnitFilterId
              ? st.units.find((u) => u.materialId === selectedUnitFilterId)
              : null;

            const displayPending = focusedUnit
              ? focusedUnit.isPendingReview
                ? 1
                : 0
              : st.pendingReflectionsCount;
            const displayGraded = focusedUnit
              ? focusedUnit.isGraded
                ? 1
                : 0
              : st.gradedReflectionsCount;
            const displayTotalUnits = focusedUnit ? 1 : st.units.length;
            const displayScore = focusedUnit
              ? focusedUnit.score ?? 0
              : st.avgReflectionScore;

            return (
              <motion.article
                key={st.studentId}
                {...staggerReveal(index % 6)}
                className={`p-5 sm:p-7 rounded-[26px] flex flex-col justify-between min-h-[265px] shadow-sm relative overflow-hidden ${showcaseClass}`}
              >
                <div className="flex items-start justify-between gap-2 relative z-10">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {displayPending > 0 ? (
                      <span className="px-3 py-1 rounded-xl text-xs font-semibold badge-tint-amber">
                        {focusedUnit
                          ? "Menunggu Koreksi"
                          : `${displayPending} Menunggu Koreksi`}
                      </span>
                    ) : displayGraded > 0 ? (
                      <span className="px-3 py-1 rounded-xl text-xs font-semibold badge-tint-emerald">
                        {focusedUnit
                          ? `Dinilai (${focusedUnit.grade || displayScore})`
                          : `${displayGraded}/${displayTotalUnits} Dinilai`}
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-xl text-xs font-medium edufit-surface-subtle">
                        Belum Kirim
                      </span>
                    )}
                    {isMultiClassMode && (
                      <span
                        className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${getGradeBadgeClass(
                          st.gradeLevel
                        )}`}
                      >
                        {st.className}
                      </span>
                    )}
                    {st.practiceJournals.length > 0 && (
                      <span className="px-2.5 py-1 rounded-xl text-xs edufit-tabular font-semibold badge-tint-sky">
                        {st.practiceJournals.length} Jurnal
                      </span>
                    )}
                  </div>

                  <span className="text-xs edufit-tabular font-semibold opacity-65 shrink-0">
                    {st.completedModulesCount}/{st.units.length} Modul
                  </span>
                </div>

                <div className="my-4 relative z-10 min-w-0">
                  <div className="text-xl sm:text-2xl font-semibold tracking-tight leading-snug mb-1 truncate">
                    {st.fullName}
                  </div>
                  <p className="text-xs sm:text-sm opacity-65 truncate">
                    {st.email}
                  </p>
                  {latestJournal && (
                    <p className="text-sm opacity-80 mt-2.5 line-clamp-2 leading-relaxed">
                      Jurnal: <strong>{latestJournal.unitName}</strong>
                      {latestJournal.studentNote
                        ? ` — "${latestJournal.studentNote}"`
                        : ""}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-end justify-between gap-3 border-t border-black/10 dark:border-white/10 pt-4 relative z-10">
                  <div>
                    <span className="text-xs opacity-65 block mb-0.5">
                      {focusedUnit ? "Nilai Unit" : "Rata Refleksi"}
                    </span>
                    <span className="text-2xl sm:text-3xl edufit-tabular font-semibold text-role-accent leading-none">
                      {displayScore}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openStudentCorrectionModal(st, "jurnal")}
                      className="h-9 px-3.5 rounded-full text-xs font-semibold badge-tint-sky cursor-pointer edufit-tactile"
                    >
                      Jurnal ({st.practiceJournals.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => openStudentCorrectionModal(st, "refleksi")}
                      className="h-9 px-3.5 rounded-full text-xs font-semibold badge-tint-role inline-flex items-center gap-1 cursor-pointer edufit-tactile"
                    >
                      <span>Koreksi</span>
                      <ArrowUpRight size={13} />
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <div className="p-4 min-[375px]:p-5 sm:p-7 overflow-hidden relative z-10 edufit-card-primary space-y-3">
          <div className="flex items-center justify-end gap-1.5 text-[11px] opacity-60 lg:hidden">
            <MoveHorizontal size={13} />
            <span>Geser tabel ke samping untuk melihat rincian refleksi</span>
          </div>
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="text-xs sm:text-sm font-semibold border-b border-hairline opacity-65">
                  <th className="py-3.5 px-3">Nama Siswa</th>
                  {isMultiClassMode && <th className="py-3.5 px-3">Kelas</th>}
                  <th className="py-3.5 px-3 text-center">Modul Selesai</th>
                  <th className="py-3.5 px-3 text-center">Refleksi Dinilai</th>
                  <th className="py-3.5 px-3 text-center">Antrean</th>
                  <th className="py-3.5 px-3 text-center">Jurnal Gerak</th>
                  <th className="py-3.5 px-3 text-right">
                    {activeUnitSummary ? "Nilai Unit" : "Rata Nilai"}
                  </th>
                </tr>
              </thead>
              <tbody className="text-sm sm:text-[15px]">
                {filteredStudents.map((st) => {
                  const focusedUnit = selectedUnitFilterId
                    ? st.units.find(
                        (u) => u.materialId === selectedUnitFilterId
                      )
                    : null;
                  const rowGraded = focusedUnit
                    ? focusedUnit.isGraded
                      ? 1
                      : 0
                    : st.gradedReflectionsCount;
                  const rowPending = focusedUnit
                    ? focusedUnit.isPendingReview
                      ? 1
                      : 0
                    : st.pendingReflectionsCount;
                  const rowScore = focusedUnit
                    ? focusedUnit.score ?? 0
                    : st.avgReflectionScore;

                  return (
                    <tr
                      key={st.studentId}
                      onClick={() => openStudentCorrectionModal(st, "refleksi")}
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
                      <td className="py-4 px-3 text-center edufit-tabular">
                        {st.completedModulesCount}/{st.units.length}
                      </td>
                      <td className="py-4 px-3 text-center edufit-tabular text-emerald-accent font-semibold">
                        {rowGraded}
                      </td>
                      <td className="py-4 px-3 text-center edufit-tabular">
                        {rowPending > 0 ? (
                          <span className="px-2.5 py-1 rounded-xl text-xs font-semibold badge-tint-amber">
                            {rowPending} Antre
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-4 px-3 text-center edufit-tabular">
                        <span className="px-2.5 py-1 rounded-xl text-xs font-semibold badge-tint-sky">
                          {st.practiceJournals.length} Catatan
                        </span>
                      </td>
                      <td className="py-4 px-3 text-right edufit-tabular text-base font-semibold text-role-accent">
                        {rowScore}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL KOREKSI REFLEKSI & MASUKAN JURNAL GERAK
         ==================================================================== */}
      <AnimatePresence>
        {selectedStudent && (
          <div className="edufit-guru-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setSelectedStudentId(null)}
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
                      {selectedStudent.className} · Koreksi Refleksi &amp;
                      Catatan Gerak
                    </span>
                    <h2 className="text-xl sm:text-2xl font-semibold tracking-tight break-words">
                      {selectedStudent.fullName}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedStudentId(null)}
                    className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle shrink-0 edufit-tactile"
                    aria-label="Tutup Koreksi"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:inline-grid p-1.5 rounded-full edufit-surface-subtle w-full sm:w-auto self-start">
                  <button
                    type="button"
                    onClick={() => setModalTab("refleksi")}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap ${
                      modalTab === "refleksi"
                        ? "seg-btn-active font-semibold"
                        : "seg-btn-idle"
                    }`}
                  >
                    Refleksi ({selectedStudent.units.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalTab("jurnal")}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap ${
                      modalTab === "jurnal"
                        ? "seg-btn-active font-semibold"
                        : "seg-btn-idle"
                    }`}
                  >
                    Jurnal ({selectedStudent.practiceJournals.length})
                  </button>
                </div>
              </div>

              <div className="p-5 sm:p-7 pb-[calc(1.5rem+env(safe-area-inset-bottom))] overflow-y-auto no-scrollbar flex-1 space-y-5">
                {modalTab === "refleksi" ? (
                  selectedStudent.units.length === 0 ? (
                    <div className="p-10 text-center text-sm opacity-65 rounded-[20px] edufit-surface-subtle">
                      Belum ada unit materi untuk kelas ini.
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-2">
                        {selectedStudent.units.map((u, uIdx) => {
                          const active =
                            activeModalUnit?.materialId === u.materialId;
                          return (
                            <button
                              key={u.materialId}
                              type="button"
                              onClick={() => handleSelectModalUnit(u)}
                              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer transition-all ${
                                active
                                  ? "seg-btn-active shadow-sm"
                                  : "edufit-surface-subtle"
                              }`}
                            >
                              <span>Unit {uIdx + 1}</span>
                              {u.isPendingReview && (
                                <span className="w-2 h-2 rounded-full bg-amber-400" />
                              )}
                              {u.isGraded && (
                                <CheckCircle2
                                  size={14}
                                  className="text-emerald-accent"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {activeModalUnit && (
                        <form
                          onSubmit={handleSaveReflectionGrade}
                          className="space-y-5"
                        >
                          <div className="p-5 rounded-[22px] edufit-card-secondary space-y-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="text-base sm:text-lg font-semibold">
                                {activeModalUnit.unitName}
                              </h3>
                              <span
                                className={`px-3 py-1 rounded-xl text-xs edufit-tabular font-semibold ${
                                  activeModalUnit.isGraded
                                    ? "badge-tint-emerald"
                                    : activeModalUnit.isPendingReview
                                    ? "badge-tint-amber"
                                    : "edufit-surface-subtle"
                                }`}
                              >
                                {activeModalUnit.isGraded
                                  ? `Dinilai: ${activeModalUnit.grade || "-"} (${
                                      activeModalUnit.score ?? "-"
                                    })`
                                  : activeModalUnit.isPendingReview
                                  ? "Menunggu Koreksi"
                                  : "Belum Dijawab"}
                              </span>
                            </div>

                            {activeModalUnit.triggerQuestion && (
                              <div className="p-3.5 rounded-[16px] edufit-surface-subtle">
                                <span className="text-xs font-semibold opacity-70 block mb-1">
                                  Pertanyaan Refleksi Unit:
                                </span>
                                <p className="text-sm italic opacity-85 leading-relaxed">
                                  &ldquo;{activeModalUnit.triggerQuestion}
                                  &rdquo;
                                </p>
                              </div>
                            )}

                            <div className="p-4 rounded-[18px] edufit-card-primary !rounded-[18px]">
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                <span className="text-xs sm:text-sm font-semibold text-role-accent">
                                  Jawaban Siswa:
                                </span>
                                {activeModalUnit.updatedAt && (
                                  <span className="text-xs edufit-tabular opacity-60 inline-flex items-center gap-1">
                                    <Clock size={12} />
                                    {formatRelativeTime(
                                      activeModalUnit.updatedAt
                                    )}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-line">
                                {activeModalUnit.answerText ||
                                  "Siswa belum mengirim teks refleksi. Anda tetap dapat memberi nilai langsung jika sudah dinilai lisan di kelas."}
                              </p>
                            </div>
                          </div>

                          <div className="p-5 rounded-[22px] edufit-surface-subtle space-y-4">
                            <div className="grid grid-cols-1 min-[375px]:grid-cols-2 sm:grid-cols-4 gap-2.5">
                              {GRADE_PRESETS.map((preset) => {
                                const active = draftGrade === preset.grade;
                                return (
                                  <button
                                    key={preset.grade}
                                    type="button"
                                    onClick={() => {
                                      setDraftGrade(preset.grade);
                                      setDraftScore(String(preset.score));
                                    }}
                                    className={`p-3 rounded-[16px] text-left transition-all cursor-pointer edufit-tactile ${
                                      active
                                        ? `${preset.activeBadgeClass} shadow-sm ring-1 ring-current`
                                        : "edufit-card-primary !rounded-[16px]"
                                    }`}
                                  >
                                    <span className="text-xs sm:text-sm font-semibold block">
                                      {preset.label}
                                    </span>
                                    <span className="text-xs edufit-tabular opacity-80 block mt-0.5">
                                      Nilai {preset.score}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                              <div className="sm:col-span-3">
                                <label className="text-xs sm:text-sm font-medium opacity-75 block mb-1.5">
                                  Nilai (0–100)
                                </label>
                                <input
                                  required
                                  type="number"
                                  inputMode="numeric"
                                  min={0}
                                  max={100}
                                  value={draftScore}
                                  onChange={(e) =>
                                    setDraftScore(e.target.value)
                                  }
                                  className="w-full h-12 px-4 rounded-[14px] text-base edufit-tabular font-semibold outline-none edufit-card-primary !rounded-[14px]"
                                />
                              </div>
                              <div className="sm:col-span-9">
                                <label className="text-xs sm:text-sm font-medium opacity-75 block mb-1.5">
                                  Umpan Balik Guru (Tampil di HP Siswa)
                                </label>
                                <input
                                  type="text"
                                  value={draftFeedback}
                                  onChange={(e) =>
                                    setDraftFeedback(e.target.value)
                                  }
                                  placeholder="Contoh: Analisis sudah tepat, pertahankan pemahaman prinsip pemulihan."
                                  className="w-full h-12 px-4 rounded-[14px] text-sm outline-none edufit-card-primary !rounded-[14px]"
                                />
                              </div>
                            </div>

                            <div className="flex justify-end pt-1">
                              <button
                                type="submit"
                                disabled={isSavingReflection}
                                className="w-full sm:w-auto h-12 px-6 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50 btn-role-primary edufit-tactile"
                              >
                                <Save size={15} />
                                {isSavingReflection
                                  ? "Menyimpan..."
                                  : "Simpan Nilai Refleksi"}
                              </button>
                            </div>
                          </div>
                        </form>
                      )}
                    </>
                  )
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 rounded-[18px] badge-tint-sky text-sm leading-relaxed">
                      <strong>Pendamping Gerak (0% Bobot Nilai Rapor):</strong>{" "}
                      Jurnal video praktik bersifat pembinaan teknik gerakan.
                      Berikan masukan perbaikan postur secara kualitatif tanpa
                      memengaruhi angka rapor.
                    </div>

                    {selectedStudent.practiceJournals.length === 0 ? (
                      <div className="p-9 text-center text-sm opacity-65 rounded-[20px] edufit-surface-subtle">
                        Siswa belum mengirim catatan jurnal video praktik dari
                        aplikasi HP.
                      </div>
                    ) : (
                      selectedStudent.practiceJournals.map((j) => {
                        const jNote =
                          journalDrafts[j.id] !== undefined
                            ? journalDrafts[j.id]
                            : j.teacherNote;
                        return (
                          <div
                            key={j.id}
                            className="p-5 rounded-[22px] edufit-surface-subtle space-y-3.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Dumbbell
                                  size={16}
                                  className="text-sky-accent shrink-0"
                                />
                                <h4 className="text-base font-semibold truncate">
                                  {j.unitName}
                                </h4>
                              </div>
                              <span className="text-xs edufit-tabular opacity-65">
                                {formatRelativeTime(j.createdAt)}
                              </span>
                            </div>

                            <div className="p-3.5 rounded-[16px] edufit-card-primary !rounded-[16px]">
                              <span className="text-xs font-semibold text-sky-accent block mb-1">
                                Catatan Siswa dari HP:
                              </span>
                              <p className="text-sm leading-relaxed">
                                {j.studentNote ||
                                  "Siswa menandai latihan teknik selesai."}
                              </p>
                            </div>

                            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                              <div className="flex-1">
                                <label className="text-xs sm:text-sm font-medium opacity-75 block mb-1.5">
                                  Masukan Teknik Gerakan dari Guru
                                </label>
                                <input
                                  type="text"
                                  value={jNote}
                                  onChange={(e) =>
                                    setJournalDrafts({
                                      ...journalDrafts,
                                      [j.id]: e.target.value,
                                    })
                                  }
                                  placeholder="Contoh: Pendaratan lutut sudah baik, jaga punggung tetap tegak..."
                                  className="w-full h-11 px-4 rounded-[14px] text-sm outline-none edufit-card-primary !rounded-[14px]"
                                />
                              </div>
                              <button
                                type="button"
                                disabled={savingJournalId === j.id}
                                onClick={() => handleSaveJournalFeedback(j)}
                                className="h-11 px-5 rounded-full text-sm font-semibold cursor-pointer btn-role-primary disabled:opacity-50 shrink-0 edufit-tactile"
                              >
                                {savingJournalId === j.id
                                  ? "Menyimpan..."
                                  : "Simpan Masukan"}
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}

                    <form
                      onSubmit={handleAddTeacherPracticeLog}
                      className="p-5 rounded-[22px] edufit-card-secondary space-y-3.5"
                    >
                      <span className="text-sm font-semibold text-role-accent block">
                        Catat Masukan Observasi Gerak di Kelas
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <input
                          required
                          type="text"
                          value={newPracticeUnit}
                          onChange={(e) => setNewPracticeUnit(e.target.value)}
                          placeholder="Nama gerakan / materi..."
                          className="sm:col-span-5 h-11 px-4 rounded-[14px] text-sm font-semibold outline-none edufit-card-primary !rounded-[14px]"
                        />
                        <input
                          required
                          type="text"
                          value={newPracticeNote}
                          onChange={(e) => setNewPracticeNote(e.target.value)}
                          placeholder="Masukan teknik atau koreksi postur siswa..."
                          className="sm:col-span-7 h-11 px-4 rounded-[14px] text-sm outline-none edufit-card-primary !rounded-[14px]"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={isAddingPractice}
                          className="w-full sm:w-auto h-11 px-6 rounded-full text-sm font-semibold cursor-pointer btn-role-primary disabled:opacity-50 edufit-tactile"
                        >
                          {isAddingPractice
                            ? "Menyimpan..."
                            : "Simpan Catatan Gerak"}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}