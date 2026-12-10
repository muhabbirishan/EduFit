"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Dumbbell,
  Flame,
  HeartPulse,
  LayoutGrid,
  Moon,
  MoveHorizontal,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Table2,
  Target,
  Users,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BENTO_SHOWCASE_CLASSES,
  DEFAULT_ACADEMIC_RULES,
  TKJI_POS_PALETTE,
  canonicalComponentKey,
  cleanDisplayClassName,
  downloadCsvFile,
  extractClassYearLabel,
  extractFittSlotCode,
  fetchAllRowsByIdChunks,
  formatRelativeTime,
  getComponentDisplayLabel,
  getGradeBadgeClass,
  getWeakestTkjiComponents,
  isFittWorkoutLog,
  isProgramGradedStatus,
  normalizeAcademicRules,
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

const RUBRIC_CRITERIA = [
  {
    key: "score_analisis",
    code: "XII-1",
    label: "Analisis & Prioritas",
    desc: "Ketepatan menentukan prioritas latihan berdasarkan hasil 5 Pos TKJI & IMT.",
    badgeClass: "badge-tint-role",
    textClass: "text-role-accent",
  },
  {
    key: "score_fitt",
    code: "XII-2",
    label: "Kesesuaian FITT",
    desc: "Kelengkapan dan ketepatan dosis Frekuensi, Intensitas, Durasi, dan Jenis latihan.",
    badgeClass: "badge-tint-sky",
    textClass: "text-sky-accent",
  },
  {
    key: "score_pemulihan",
    code: "XII-3",
    label: "Pemulihan & Progresi",
    desc: "Pengaturan jeda pemulihan otot serta tahapan progresi beban Minggu 1–8.",
    badgeClass: "badge-tint-emerald",
    textClass: "text-emerald-accent",
  },
  {
    key: "score_evaluasi",
    code: "XII-4",
    label: "Alasan & Evaluasi",
    desc: "Kedalaman alasan pemilihan dosis dan evaluasi penyempurnaan program.",
    badgeClass: "badge-tint-violet",
    textClass: "text-violet-accent",
  },
] as const;

type RubricScoreKey = (typeof RUBRIC_CRITERIA)[number]["key"];

const RUBRIC_SCORE_TONES: Record<number, string> = {
  1: "badge-tint-rose",
  2: "badge-tint-amber",
  3: "badge-tint-sky",
  4: "badge-tint-emerald",
};

const RPE_LABELS: Record<number, string> = {
  1: "Sangat Ringan",
  2: "Ringan & Stabil",
  3: "Terkendali Optimal",
  4: "Menantang & Tuntas",
  5: "Maksimal · Butuh Pulih",
};

function getComponentPalette(rawComp: string, gender: string = "L") {
  const key = canonicalComponentKey(rawComp, gender);
  if (key === "lari_60m") return TKJI_POS_PALETTE[0];
  if (key === "pull_up" || key === "gantung_siku") return TKJI_POS_PALETTE[1];
  if (key === "sit_up") return TKJI_POS_PALETTE[2];
  if (key === "loncat") return TKJI_POS_PALETTE[3];
  if (key === "lari_1200m" || key === "lari_1000m") return TKJI_POS_PALETTE[4];
  return TKJI_POS_PALETTE[5];
}

function getPhaseBadgeMeta(
  rawPhase: string | null | undefined,
  weekNum: number
): { label: string; badgeClass: string } {
  const low = String(rawPhase || "").toLowerCase();
  if (low.includes("adaptasi") || (!rawPhase && weekNum <= 2)) {
    return { label: "Fase Adaptasi", badgeClass: "badge-tint-sky" };
  }
  if (low.includes("pemantapan") || (!rawPhase && weekNum <= 4)) {
    return { label: "Fase Pemantapan", badgeClass: "badge-tint-emerald" };
  }
  if (low.includes("penguatan") || (!rawPhase && weekNum <= 6)) {
    return { label: "Fase Penguatan", badgeClass: "badge-tint-role" };
  }
  return { label: "Fase Perkembangan", badgeClass: "badge-tint-violet" };
}

interface TeacherClassRow {
  id: string;
  name: string;
  grade_level: number;
  class_code?: string | null;
  created_at?: string | null;
}

interface RawPracticeLogRow {
  id: string;
  student_id: string | null;
  unit_name: string | null;
  slot_code: string | null;
  algorithm_id: string | null;
  student_note: string | null;
  teacher_note: string | null;
  rpe_level: number | null;
  readiness_json: unknown;
  duration_actual_min: number | null;
  created_at: string | null;
}

interface FittSessionLogItem {
  id: string;
  unitName: string;
  week: number;
  meeting: number;
  sessionTitle: string;
  studentNote: string;
  teacherNote: string;
  rpeLevel: number | null;
  durationActualMin: number | null;
  readiness: {
    scorePct: number | null;
    sleepHours: number | null;
    muscleCondition: string;
    hydrationMl: number | null;
    durationMultiplier: number | null;
    extraRestSec: number | null;
  } | null;
  createdAt: string | null;
}

interface StudentProgramRecord {
  id: string;
  student_id: string;
  type?: string | null;
  status?: string | null;
  frekuensi?: string | null;
  intensitas?: string | null;
  durasi?: string | null;
  jeda?: string | null;
  jenis?: string | null;
  prioritas?: string | null;
  tujuan?: string | null;
  progresi?: string | null;
  alasan?: string | null;
  feedback?: string | null;
  score_analisis?: number | null;
  score_fitt?: number | null;
  score_pemulihan?: number | null;
  score_evaluasi?: number | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

interface AcuanSessionItem {
  id: string;
  week: number;
  meeting: number;
  component: string;
  phase?: string | null;
  program_name: string;
  instruction_id?: string | null;
  intensity?: string | null;
  duration_min?: number | null;
  rest_time_sec?: number | null;
  isCompletedByStudent: boolean;
  studentLog: FittSessionLogItem | null;
}

interface StudentFittRow {
  studentId: string;
  fullName: string;
  email: string;
  gender: "L" | "P";
  classId: string;
  className: string;
  tkjiScore: number | null;
  tkjiCategory: string;
  bmiScore: number | null;
  bmiCategory: string;
  weightKg: number | null;
  heightCm: number | null;
  fieldStatus: string;
  weakestComponents: string[];
  programAwal: StudentProgramRecord | null;
  programAkhir: StudentProgramRecord | null;
  awalRubricTotal: number;
  awalPct: number | null;
  akhirRubricTotal: number;
  akhirPct: number | null;
  rubricGain: number | null;
  isAwalGraded: boolean;
  isAkhirGraded: boolean;
  hasPendingProgram: boolean;
  fittLogs: FittSessionLogItem[];
  weekOneLogsCount: number;
  totalFittLogsCount: number;
  avgRpe: number | null;
  avgReadinessPct: number | null;
}

function parseWeekMeetingFromLog(
  unitName: string,
  slotCode?: string | null
): {
  week: number;
  meeting: number;
  title: string;
} {
  const canonicalSlot = extractFittSlotCode({
    slot_code: slotCode,
    unit_name: unitName,
  });
  const nameMatch = String(unitName || "").match(/^W(\d+)-M(\d+):\s*(.*)$/i);

  if (canonicalSlot) {
    const slotMatch = canonicalSlot.match(/^W(\d+)-M(\d+)$/);
    if (slotMatch) {
      return {
        week: Number(slotMatch[1]) || 1,
        meeting: Number(slotMatch[2]) || 1,
        title: nameMatch
          ? String(nameMatch[3] || unitName).trim()
          : String(unitName || canonicalSlot).trim(),
      };
    }
  }
  if (nameMatch) {
    return {
      week: Number(nameMatch[1]) || 1,
      meeting: Number(nameMatch[2]) || 1,
      title: String(nameMatch[3] || unitName).trim(),
    };
  }
  return { week: 1, meeting: 1, title: unitName || "Sesi Latihan FITT" };
}

function parseReadinessJson(raw: unknown): FittSessionLogItem["readiness"] {
  if (!raw) return null;
  let obj: Record<string, any> | null = null;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        obj = parsed as Record<string, any>;
      }
    } catch {
      return null;
    }
  } else if (typeof raw === "object") {
    obj = raw as Record<string, any>;
  }
  if (!obj) return null;

  const rawScore = obj.score_pct ?? obj.score ?? obj.readiness_score;
  const scorePct =
    rawScore !== undefined &&
    rawScore !== null &&
    !Number.isNaN(Number(rawScore))
      ? Math.round(Number(rawScore))
      : null;
  const sleepHours =
    obj.sleep_hours !== undefined && obj.sleep_hours !== null
      ? Number(obj.sleep_hours)
      : null;
  const hydrationMl =
    obj.hydration_ml !== undefined && obj.hydration_ml !== null
      ? Number(obj.hydration_ml)
      : obj.hydration_glasses !== undefined
      ? Number(obj.hydration_glasses) * 250
      : null;

  if (scorePct === null && sleepHours === null && !obj.muscle_condition) {
    return null;
  }

  const rawMult = obj.duration_multiplier ?? obj.multiplier;
  return {
    scorePct,
    sleepHours,
    muscleCondition: String(obj.muscle_condition || "").trim(),
    hydrationMl,
    durationMultiplier:
      rawMult !== undefined && rawMult !== null ? Number(rawMult) : null,
    extraRestSec:
      obj.extra_rest_sec !== undefined && obj.extra_rest_sec !== null
        ? Number(obj.extra_rest_sec)
        : null,
  };
}

function computeRubricTotal(prog: StudentProgramRecord | null): number {
  if (!prog) return 0;
  return (
    (Number(prog.score_analisis) || 0) +
    (Number(prog.score_fitt) || 0) +
    (Number(prog.score_pemulihan) || 0) +
    (Number(prog.score_evaluasi) || 0)
  );
}

export default function RancanganGuruPage() {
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
  const [selectedClassId, setSelectedClassId] = useState<string>("all");
  const [isClassDropdownOpen, setIsClassDropdownOpen] = useState(false);
  const classDropdownRef = useRef<HTMLDivElement>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");
  const [studentsList, setStudentsList] = useState<StudentFittRow[]>([]);

  const [gaugeMode, setGaugeMode] = useState<"awal" | "akhir" | "sesi">("awal");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "graded" | "akhir" | "empty"
  >("all");
  const [viewMode, setViewMode] = useState<"bento" | "table">("bento");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal Koreksi Siswa
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null
  );
  const [modalTab, setModalTab] = useState<
    "awal" | "akhir" | "logs" | "acuan"
  >("awal");
  const [logWeekFilter, setLogWeekFilter] = useState<number | "all">("all");
  const [acuanWeekFilter, setAcuanWeekFilter] = useState<number | "all">(1);

  // Draft Rubrik Penilaian
  const [draftScores, setDraftScores] = useState<
    Record<RubricScoreKey, number>
  >({
    score_analisis: 3,
    score_fitt: 3,
    score_pemulihan: 3,
    score_evaluasi: 3,
  });
  const [draftFeedback, setDraftFeedback] = useState("");
  const [isSavingRubric, setIsSavingRubric] = useState(false);

  // Data Acuan Algoritma 24 Sesi
  const [acuanSessions, setAcuanSessions] = useState<AcuanSessionItem[]>([]);
  const [isLoadingAcuan, setIsLoadingAcuan] = useState(false);
  const [acuanFallbackUsed, setAcuanFallbackUsed] = useState(false);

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

  // Inisialisasi Kelas XII (validasi server getUser + dukungan mode Semua Kelas XII)
  useEffect(() => {
    let active = true;
    async function initGrade12Classes() {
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
            .eq("grade_level", 12)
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
          setSelectedClassId(matchedFromUrl.id);
        } else if (data.length === 1) {
          setSelectedClassId(data[0].id);
        } else {
          setSelectedClassId("all");
        }

        setIsInitialized(true);
        if (data.length === 0) setIsLoading(false);
      } catch {
        if (active) {
          triggerDynamicIsland(
            "Gagal Memuat Kelas XII",
            "Periksa koneksi internet lalu muat ulang halaman.",
            "error"
          );
          setIsLoading(false);
        }
      }
    }
    initGrade12Classes();
    return () => {
      active = false;
    };
  }, [triggerDynamicIsland]);

  const selectedClass = useMemo(() => {
    if (selectedClassId === "all") return null;
    return classes.find((c) => c.id === selectedClassId) || null;
  }, [classes, selectedClassId]);

  const targetClasses = useMemo(() => {
    if (selectedClass) return [selectedClass];
    return classes;
  }, [selectedClass, classes]);

  const targetClassesRef = useRef<TeacherClassRow[]>([]);
  targetClassesRef.current = targetClasses;

  const targetClassesKey = useMemo(
    () => targetClasses.map((c) => c.id).join(","),
    [targetClasses]
  );

  const isMultiClassMode = selectedClass === null && targetClasses.length > 1;

  const fetchClassesFittEcosystem = useCallback(
    async (targetClsList: TeacherClassRow[], notifySuccess = false) => {
      if (!targetClsList || targetClsList.length === 0) {
        setStudentsList([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const classIds = targetClsList.map((c) => c.id);
        const classById = new Map<string, TeacherClassRow>();
        targetClsList.forEach((c) => classById.set(c.id, c));

        const scRows = await fetchAllRowsByIdChunks<any>(
          classIds,
          async (chunk, from, to) =>
            await supabase
              .from("student_classes")
              .select(
                "student_id, class_id, user_profiles(id, full_name, email, gender)"
              )
              .in("class_id", chunk)
              .range(from, to)
        );

        const uniqueScMap = new Map<string, Record<string, any>>();
        scRows.forEach((r: any) => {
          const sId = String(r.student_id || "");
          if (sId && !uniqueScMap.has(sId)) {
            uniqueScMap.set(sId, r);
          }
        });
        const list = Array.from(uniqueScMap.values());
        const studentIds = list.map((r) => String(r.student_id));

        if (studentIds.length === 0) {
          setStudentsList([]);
          setIsLoading(false);
          return;
        }

        const [metData, progData, allPracticeLogs] = await Promise.all([
          fetchAllRowsByIdChunks<any>(
            studentIds,
            async (chunk, from, to) =>
              await supabase
                .from("student_physical_metrics")
                .select(
                  "student_id, gender, total_tkji_score, tkji_category, calculated_bmi, bmi_category, weight_kg, height_cm, run_60m_score, pull_up_hang_score, sit_up_score, vertical_jump_score, endurance_run_score, field_status, created_at"
                )
                .in("student_id", chunk)
                .order("created_at", { ascending: false })
                .range(from, to)
          ),
          fetchAllRowsByIdChunks<StudentProgramRecord>(
            studentIds,
            async (chunk, from, to) => {
              const { data, error } = await supabase
                .from("student_programs")
                .select("*")
                .in("student_id", chunk)
                .order("updated_at", { ascending: false })
                .range(from, to);
              return {
                data: (data as StudentProgramRecord[] | null) ?? null,
                error,
              };
            }
          ),
          fetchAllRowsByIdChunks<RawPracticeLogRow>(
            studentIds,
            async (chunk, from, to) => {
              const { data, error } = await supabase
                .from("optional_practices")
                .select(
                  "id, student_id, unit_name, slot_code, algorithm_id, student_note, teacher_note, rpe_level, readiness_json, duration_actual_min, created_at"
                )
                .in("student_id", chunk)
                .order("created_at", { ascending: false })
                .range(from, to);
              return {
                data: (data as RawPracticeLogRow[] | null) ?? null,
                error,
              };
            }
          ),
        ]);

        const latestMetricByStudent: Record<string, Record<string, any>> = {};
        metData.forEach((m: any) => {
          const sId = String(m.student_id || "");
          if (sId && !latestMetricByStudent[sId]) {
            latestMetricByStudent[sId] = m;
          }
        });

        const fittLogsRaw = allPracticeLogs.filter((l) => isFittWorkoutLog(l));

        const rows: StudentFittRow[] = list
          .map((item) => {
            const sId = String(item.student_id);
            const prof = item.user_profiles || {};
            const m = latestMetricByStudent[sId] || {};
            const stuClass =
              classById.get(String(item.class_id || "")) || targetClsList[0];

            const rawGender = String(prof.gender || m.gender || "L")
              .trim()
              .toUpperCase();
            const gender: "L" | "P" = rawGender.startsWith("P") ? "P" : "L";

            const myPrograms = progData.filter(
              (p) => String(p.student_id) === sId
            );
            const programAwal =
              myPrograms.find(
                (p) =>
                  String(p.type || "awal")
                    .trim()
                    .toLowerCase() === "awal"
              ) || null;
            const programAkhir =
              myPrograms.find(
                (p) =>
                  String(p.type || "")
                    .trim()
                    .toLowerCase() === "akhir"
              ) || null;

            const awalRubricTotal = computeRubricTotal(programAwal);
            const akhirRubricTotal = computeRubricTotal(programAkhir);
            const awalPct =
              awalRubricTotal > 0
                ? Math.round((awalRubricTotal / 16) * 100)
                : null;
            const akhirPct =
              akhirRubricTotal > 0
                ? Math.round((akhirRubricTotal / 16) * 100)
                : null;
            const rubricGain =
              awalPct !== null && akhirPct !== null
                ? akhirPct - awalPct
                : null;

            const isAwalGraded = isProgramGradedStatus(programAwal);
            const isAkhirGraded = isProgramGradedStatus(programAkhir);
            const hasPendingProgram =
              (Boolean(programAwal) && !isAwalGraded) ||
              (Boolean(programAkhir) && !isAkhirGraded);

            const seenSlot = new Set<string>();
            const fittLogs: FittSessionLogItem[] = [];
            let rpeSum = 0;
            let rpeCount = 0;
            let readinessSum = 0;
            let readinessCount = 0;

            fittLogsRaw
              .filter((l) => String(l.student_id || "") === sId)
              .forEach((l) => {
                const uName = String(l.unit_name || "").trim();
                const parsed = parseWeekMeetingFromLog(uName, l.slot_code);
                const slotId = `${parsed.week}-${parsed.meeting}`;
                if (seenSlot.has(slotId)) return;
                seenSlot.add(slotId);

                const rpe =
                  l.rpe_level !== null && l.rpe_level !== undefined
                    ? Number(l.rpe_level)
                    : null;
                const readiness = parseReadinessJson(l.readiness_json);
                const durAct =
                  l.duration_actual_min !== null &&
                  l.duration_actual_min !== undefined
                    ? Number(l.duration_actual_min)
                    : null;

                if (rpe !== null && rpe > 0) {
                  rpeSum += rpe;
                  rpeCount++;
                }
                if (
                  readiness?.scorePct !== null &&
                  readiness?.scorePct !== undefined
                ) {
                  readinessSum += readiness.scorePct;
                  readinessCount++;
                }

                fittLogs.push({
                  id: String(l.id),
                  unitName: uName,
                  week: parsed.week,
                  meeting: parsed.meeting,
                  sessionTitle: parsed.title,
                  studentNote: String(l.student_note || "").trim(),
                  teacherNote: String(l.teacher_note || "").trim(),
                  rpeLevel: rpe,
                  durationActualMin: durAct,
                  readiness,
                  createdAt: l.created_at ? String(l.created_at) : null,
                });
              });

            fittLogs.sort((a, b) =>
              a.week !== b.week ? a.week - b.week : a.meeting - b.meeting
            );

            const weekOneLogsCount = fittLogs.filter((l) => l.week === 1).length;

            return {
              studentId: sId,
              fullName: String(prof.full_name || "Siswa"),
              email: String(prof.email || "-"),
              gender,
              classId: stuClass?.id || String(item.class_id || ""),
              className: cleanDisplayClassName(stuClass?.name),
              tkjiScore:
                m.total_tkji_score && Number(m.total_tkji_score) > 0
                  ? Number(m.total_tkji_score)
                  : null,
              tkjiCategory: String(m.tkji_category || "").trim() || "Sedang",
              bmiScore:
                m.calculated_bmi && Number(m.calculated_bmi) > 0
                  ? Number(m.calculated_bmi)
                  : null,
              bmiCategory: String(m.bmi_category || "").trim() || "Normal",
              weightKg:
                m.weight_kg && Number(m.weight_kg) > 0
                  ? Number(m.weight_kg)
                  : null,
              heightCm:
                m.height_cm && Number(m.height_cm) > 0
                  ? Number(m.height_cm)
                  : null,
              fieldStatus: String(m.field_status || "NORMAL").toUpperCase(),
              weakestComponents: getWeakestTkjiComponents(m, gender),
              programAwal,
              programAkhir,
              awalRubricTotal,
              awalPct,
              akhirRubricTotal,
              akhirPct,
              rubricGain,
              isAwalGraded,
              isAkhirGraded,
              hasPendingProgram,
              fittLogs,
              weekOneLogsCount,
              totalFittLogsCount: fittLogs.length,
              avgRpe:
                rpeCount > 0 ? Number((rpeSum / rpeCount).toFixed(1)) : null,
              avgReadinessPct:
                readinessCount > 0
                  ? Math.round(readinessSum / readinessCount)
                  : null,
            };
          })
          .sort((a, b) => {
            if (a.hasPendingProgram !== b.hasPendingProgram) {
              return a.hasPendingProgram ? -1 : 1;
            }
            return a.fullName.localeCompare(b.fullName);
          });

        setStudentsList(rows);
        const nowLabel = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowLabel);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Rancangan FITT Diperbarui",
            `${rows.length} siswa dari ${targetClsList.length} Kelas XII diperbarui pukul ${nowLabel} WIB.`,
            "success"
          );
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Periksa koneksi internet lalu muat ulang.";
        triggerDynamicIsland("Gagal Memuat Rancangan FITT", msg, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  // Trigger tepat 1x per perubahan kelas target
  useEffect(() => {
    if (!isInitialized) return;
    fetchClassesFittEcosystem(targetClassesRef.current, false);
  }, [isInitialized, targetClassesKey, fetchClassesFittEcosystem]);

  const selectedStudent = useMemo(() => {
    if (!selectedStudentId) return null;
    return studentsList.find((s) => s.studentId === selectedStudentId) || null;
  }, [studentsList, selectedStudentId]);

  const syncRubricDraftFromProgram = useCallback(
    (prog: StudentProgramRecord | null) => {
      if (!prog) {
        setDraftScores({
          score_analisis: 3,
          score_fitt: 3,
          score_pemulihan: 3,
          score_evaluasi: 3,
        });
        setDraftFeedback("");
        return;
      }
      setDraftScores({
        score_analisis: Number(prog.score_analisis) || 3,
        score_fitt: Number(prog.score_fitt) || 3,
        score_pemulihan: Number(prog.score_pemulihan) || 3,
        score_evaluasi: Number(prog.score_evaluasi) || 3,
      });
      setDraftFeedback(String(prog.feedback || "").trim());
    },
    []
  );

  const loadStudentAcuanMatrix = useCallback(async (st: StudentFittRow) => {
    setIsLoadingAcuan(true);
    setAcuanFallbackUsed(false);
    try {
      const targetTkji = st.tkjiCategory || "Sedang";
      const targetBmi = st.bmiCategory || "Normal";

      const queryAlgo = async (bmi: string) => {
        const { data, error } = await supabase
          .from("fitness_algorithms")
          .select(
            "id, week, meeting, component, phase, program_name, instruction_id, intensity, duration_min, rest_time_sec"
          )
          .eq("gender", st.gender)
          .eq("tkji_category", targetTkji)
          .eq("bmi_category", bmi)
          .order("week", { ascending: true })
          .order("meeting", { ascending: true })
          .limit(160);
        if (error) throw error;
        return (data as Array<Record<string, any>>) || [];
      };

      let rawRows = await queryAlgo(targetBmi);
      if (rawRows.length === 0 && targetBmi === "Sangat Kurus") {
        rawRows = await queryAlgo("Kurus");
        if (rawRows.length > 0) setAcuanFallbackUsed(true);
      }

      const buckets: Record<string, Array<Record<string, any>>> = {};
      rawRows.forEach((row) => {
        const w = Number(row.week) || 0;
        const m = Number(row.meeting) || 0;
        if (w < 1 || w > 8 || m < 1 || m > 3) return;
        const slot = `${w}-${m}`;
        if (!buckets[slot]) buckets[slot] = [];
        buckets[slot].push(row);
      });

      const loggedMap: Record<string, FittSessionLogItem> = {};
      st.fittLogs.forEach((lg) => {
        loggedMap[`${lg.week}-${lg.meeting}`] = lg;
      });

      const topWeak = st.weakestComponents;
      const normalized24: AcuanSessionItem[] = [];

      for (let w = 1; w <= 8; w++) {
        for (let m = 1; m <= 3; m++) {
          const candidates = buckets[`${w}-${m}`];
          if (!candidates || candidates.length === 0) continue;

          const loggedSlot = loggedMap[`${w}-${m}`];
          let chosen: Record<string, any> | null = null;

          if (loggedSlot) {
            chosen =
              candidates.find(
                (c) =>
                  String(c.program_name || "")
                    .trim()
                    .toLowerCase() === loggedSlot.sessionTitle.toLowerCase()
              ) || null;
          }

          if (!chosen && topWeak.length > 0) {
            const desiredComp =
              topWeak[(w - 1 + (m - 1)) % Math.min(3, topWeak.length)];
            chosen =
              candidates.find(
                (c) =>
                  canonicalComponentKey(c.component, st.gender) ===
                  canonicalComponentKey(desiredComp, st.gender)
              ) || null;
          }

          const picked = chosen || candidates[0];
          normalized24.push({
            id: String(picked.id),
            week: Number(picked.week) || w,
            meeting: Number(picked.meeting) || m,
            component: String(picked.component || ""),
            phase: picked.phase ? String(picked.phase) : null,
            program_name: String(picked.program_name || ""),
            instruction_id: picked.instruction_id
              ? String(picked.instruction_id)
              : null,
            intensity: picked.intensity ? String(picked.intensity) : null,
            duration_min:
              picked.duration_min !== null && picked.duration_min !== undefined
                ? Number(picked.duration_min)
                : null,
            rest_time_sec:
              picked.rest_time_sec !== null &&
              picked.rest_time_sec !== undefined
                ? Number(picked.rest_time_sec)
                : null,
            isCompletedByStudent: Boolean(loggedSlot),
            studentLog: loggedSlot || null,
          });
        }
      }

      setAcuanSessions(normalized24);
    } catch {
      setAcuanSessions([]);
    } finally {
      setIsLoadingAcuan(false);
    }
  }, []);

  const openStudentModal = (
    st: StudentFittRow,
    preferredTab?: "awal" | "akhir" | "logs" | "acuan"
  ) => {
    setSelectedStudentId(st.studentId);
    const fallbackTab: "awal" | "akhir" | "logs" | "acuan" =
      st.programAkhir && !st.isAkhirGraded
        ? "akhir"
        : st.programAwal
        ? "awal"
        : st.programAkhir
        ? "akhir"
        : "acuan";

    const initialTab = preferredTab ?? fallbackTab;
    setModalTab(initialTab);
    setLogWeekFilter("all");
    setAcuanWeekFilter(1);
    syncRubricDraftFromProgram(
      initialTab === "akhir" ? st.programAkhir : st.programAwal
    );
    loadStudentAcuanMatrix(st);
  };

  const handleSwitchModalTab = (tab: "awal" | "akhir" | "logs" | "acuan") => {
    setModalTab(tab);
    if (!selectedStudent) return;
    if (tab === "awal") syncRubricDraftFromProgram(selectedStudent.programAwal);
    if (tab === "akhir") {
      syncRubricDraftFromProgram(selectedStudent.programAkhir);
    }
  };

  const handleSaveProgramRubric = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || isSavingRubric) return;
    const targetProgram =
      modalTab === "akhir"
        ? selectedStudent.programAkhir
        : selectedStudent.programAwal;
    if (!targetProgram?.id) {
      triggerDynamicIsland(
        "Dokumen Belum Dikirim Siswa",
        `Siswa belum menyimpan Rancangan ${
          modalTab === "akhir" ? "Akhir" : "Awal"
        } dari aplikasi HP.`,
        "error"
      );
      return;
    }

    const totalRubric =
      draftScores.score_analisis +
      draftScores.score_fitt +
      draftScores.score_pemulihan +
      draftScores.score_evaluasi;
    const pct = Math.round((totalRubric / 16) * 100);

    setIsSavingRubric(true);
    try {
      const { error } = await supabase
        .from("student_programs")
        .update({
          score_analisis: draftScores.score_analisis,
          score_fitt: draftScores.score_fitt,
          score_pemulihan: draftScores.score_pemulihan,
          score_evaluasi: draftScores.score_evaluasi,
          feedback: draftFeedback.trim() || null,
          status: "Dinilai",
          updated_at: new Date().toISOString(),
        })
        .eq("id", targetProgram.id);

      if (error) throw error;

      triggerDynamicIsland(
        `Nilai Rubrik ${modalTab === "akhir" ? "Akhir" : "Awal"} Tersimpan`,
        `${selectedStudent.fullName} memperoleh ${pct} (${totalRubric}/16).`,
        "success"
      );
      await fetchClassesFittEcosystem(targetClassesRef.current, false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Rubrik", msg, "error");
    } finally {
      setIsSavingRubric(false);
    }
  };

  const stats = useMemo(() => {
    const total = studentsList.length;
    const pendingCount = studentsList.filter((s) => s.hasPendingProgram).length;
    const awalSubmitted = studentsList.filter((s) =>
      Boolean(s.programAwal)
    ).length;
    const awalGraded = studentsList.filter((s) => s.isAwalGraded).length;
    const akhirSubmitted = studentsList.filter((s) =>
      Boolean(s.programAkhir)
    ).length;
    const akhirGraded = studentsList.filter((s) => s.isAkhirGraded).length;
    const gradedStudentCount = studentsList.filter(
      (s) => s.isAwalGraded || s.isAkhirGraded
    ).length;
    const emptyStudentCount = studentsList.filter(
      (s) => !s.programAwal && !s.programAkhir
    ).length;

    const totalLogs = studentsList.reduce(
      (acc, s) => acc + s.totalFittLogsCount,
      0
    );
    const week1CompleteStudents = studentsList.filter(
      (s) => s.weekOneLogsCount >= 3
    ).length;

    const awalWithScore = studentsList.filter((s) => s.awalPct !== null);
    const avgAwal = awalWithScore.length
      ? Math.round(
          awalWithScore.reduce((acc, s) => acc + (s.awalPct || 0), 0) /
            awalWithScore.length
        )
      : 0;

    const akhirWithScore = studentsList.filter((s) => s.akhirPct !== null);
    const avgAkhir = akhirWithScore.length
      ? Math.round(
          akhirWithScore.reduce((acc, s) => acc + (s.akhirPct || 0), 0) /
            akhirWithScore.length
        )
      : 0;

    const awalPctRate = total > 0 ? Math.round((awalGraded / total) * 100) : 0;
    const akhirPctRate = total > 0 ? Math.round((akhirGraded / total) * 100) : 0;
    const sesiPctRate =
      total > 0 ? Math.round((week1CompleteStudents / total) * 100) : 0;

    return {
      total,
      pendingCount,
      awalSubmitted,
      awalGraded,
      akhirSubmitted,
      akhirGraded,
      gradedStudentCount,
      emptyStudentCount,
      totalLogs,
      week1CompleteStudents,
      avgAwal,
      avgAkhir,
      awalPctRate,
      akhirPctRate,
      sesiPctRate,
    };
  }, [studentsList]);

  const filteredStudents = useMemo(() => {
    return studentsList.filter((s) => {
      if (statusFilter === "pending" && !s.hasPendingProgram) return false;
      if (statusFilter === "graded" && !s.isAwalGraded && !s.isAkhirGraded) {
        return false;
      }
      if (statusFilter === "akhir" && !s.programAkhir) return false;
      if (statusFilter === "empty" && (s.programAwal || s.programAkhir)) {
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
  }, [studentsList, statusFilter, searchQuery]);

  const activeGaugePct =
    gaugeMode === "awal"
      ? stats.awalPctRate
      : gaugeMode === "akhir"
      ? stats.akhirPctRate
      : stats.sesiPctRate;

  const animatedGaugePct = useAnimatedNumber(activeGaugePct, 560, 0);
  const animatedPendingKpi = useAnimatedNumber(stats.pendingCount, 480, 0);
  const animatedAvgRubricKpi = useAnimatedNumber(
    stats.avgAkhir || stats.avgAwal,
    520,
    0
  );
  const animatedTotalLogsKpi = useAnimatedNumber(stats.totalLogs, 520, 0);
  const animatedAvgAwal = useAnimatedNumber(stats.avgAwal, 500, 0);
  const animatedAvgAkhir = useAnimatedNumber(stats.avgAkhir, 500, 0);

  const handleExportFittCSV = () => {
    if (filteredStudents.length === 0) {
      triggerDynamicIsland(
        "Data Kosong",
        "Tidak ada data rancangan FITT untuk diunduh.",
        "error"
      );
      return;
    }
    const rawLabel = selectedClass
      ? cleanDisplayClassName(selectedClass.name)
      : "Semua_Kelas_XII";
    const safeCls = rawLabel.replace(/[^a-zA-Z0-9]/g, "_");
    downloadCsvFile(
      `Rekap_Rancangan_FITT_${safeCls || "XII"}_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`,
      [
        [
          "Nama Lengkap",
          "Kelas",
          "L/P",
          "TKJI",
          "IMT",
          "Komponen Prioritas",
          "Nilai Awal (0-100)",
          "Nilai Akhir (0-100)",
          "Sesi Minggu 1",
          "Total Sesi 8 Minggu",
          "Rata Kelelahan (/5)",
          "Rata Kesiapan (%)",
        ],
        ...filteredStudents.map((s) => [
          s.fullName,
          s.className,
          s.gender,
          `${s.tkjiScore ?? "-"}/25 (${s.tkjiCategory})`,
          `${s.bmiScore ?? "-"} (${s.bmiCategory})`,
          getComponentDisplayLabel(s.weakestComponents[0], s.gender),
          s.awalPct ?? "-",
          s.akhirPct ?? "-",
          `${s.weekOneLogsCount}/3`,
          `${s.totalFittLogsCount}/24`,
          s.avgRpe ?? "-",
          s.avgReadinessPct !== null ? `${s.avgReadinessPct}%` : "-",
        ]),
      ]
    );

    triggerDynamicIsland(
      "Rekap FITT Diunduh",
      `${filteredStudents.length} data rancangan FITT siap dibuka di Excel.`,
      "success"
    );
  };

  if (!mounted) return null;

  const scopeLabelText = selectedClass
    ? `${cleanDisplayClassName(selectedClass.name)} (${extractClassYearLabel(
        selectedClass,
        academicRules.default_academic_year
      )})`
    : classes.length === 0
    ? "Belum Ada Kelas XII"
    : `Semua Kelas XII (${classes.length} Kelas)`;

  const dropdownButtonLabel = selectedClass
    ? `${cleanDisplayClassName(selectedClass.name)} (${extractClassYearLabel(
        selectedClass,
        academicRules.default_academic_year
      )})`
    : classes.length === 0
    ? "Belum ada Kelas XII..."
    : `Semua Kelas XII (${classes.length} Kelas)`;

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference -
    (Math.min(100, Math.max(0, activeGaugePct)) / 100) * circumference;
  const gaugeStrokeClass =
    gaugeMode === "awal"
      ? "gauge-circle-role"
      : gaugeMode === "akhir"
      ? "gauge-circle-emerald"
      : "gauge-circle-sky";

  const activeModalProgram =
    modalTab === "akhir"
      ? selectedStudent?.programAkhir
      : selectedStudent?.programAwal;

  const draftTotalRubric =
    draftScores.score_analisis +
    draftScores.score_fitt +
    draftScores.score_pemulihan +
    draftScores.score_evaluasi;
  const draftRubricPct = Math.round((draftTotalRubric / 16) * 100);

  const visibleModalLogs = (selectedStudent?.fittLogs || []).filter(
    (l) => logWeekFilter === "all" || l.week === logWeekFilter
  );

  const visibleAcuanSessions = acuanSessions.filter(
    (s) => acuanWeekFilter === "all" || Number(s.week) === acuanWeekFilter
  );

  const hasActiveFilters = statusFilter !== "all" || searchQuery.trim() !== "";

  const stageRows = [
    {
      mode: "awal" as const,
      label: "Rancangan Awal (Tahap 3)",
      sub: `${stats.awalSubmitted}/${stats.total} terkirim · ${stats.awalGraded} dinilai`,
      pct:
        stats.total > 0
          ? Math.round((stats.awalSubmitted / stats.total) * 100)
          : 0,
      fillClass: "chart-fill-role",
      textClass: "text-role-accent",
      ringVar: "var(--role-accent-solid)",
    },
    {
      mode: "sesi" as const,
      label: "Uji Coba 3 Sesi Minggu 1",
      sub: `${stats.week1CompleteStudents}/${stats.total} siswa menuntaskan 3/3 sesi`,
      pct: stats.sesiPctRate,
      fillClass: "chart-fill-sky",
      textClass: "text-sky-accent",
      ringVar: "var(--ref-chart-sky)",
    },
    {
      mode: "akhir" as const,
      label: "Revisi Rancangan Akhir (Tahap 6)",
      sub: `${stats.akhirSubmitted}/${stats.total} terkirim · ${stats.akhirGraded} dinilai`,
      pct:
        stats.total > 0
          ? Math.round((stats.akhirSubmitted / stats.total) * 100)
          : 0,
      fillClass: "chart-fill-emerald",
      textClass: "text-emerald-accent",
      ringVar: "var(--ref-chart-emerald)",
    },
  ];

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
          ZONA 1: HEADER & 3 KPI STATIS
         ==================================================================== */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6 sm:gap-8 pb-7 sm:pb-9 mb-7 sm:mb-9 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-xs sm:text-sm font-medium mb-3 sm:mb-4 opacity-80">
            <span className="font-semibold text-violet-accent">
              Penilaian Rubrik FITT · Khusus Kelas XII
            </span>
            <span className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <Target size={15} className="text-violet-accent shrink-0" />
              <span className="break-words">{scopeLabelText}</span>
            </span>
            <span className="opacity-45">·</span>
            <button
              type="button"
              onClick={() =>
                fetchClassesFittEcosystem(targetClassesRef.current, true)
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
            Rancangan <br />
            <span className="font-semibold">Program FITT</span>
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
              {isLoading ? "—" : `${animatedAvgRubricKpi}`}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-65 mt-2 sm:mt-3">
              Rata Rubrik
            </div>
          </div>
          <div className="min-w-0 col-span-2 min-[425px]:col-span-1">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-sky-accent">
              {isLoading ? "—" : animatedTotalLogsKpi}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-65 mt-2 sm:mt-3">
              Sesi Selesai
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
              .getElementById("daftar-rancangan-siswa")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className="lg:col-span-3 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Menunggu Rubrik</span>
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
              {isLoading ? "—" : `${stats.pendingCount} Siswa`}
            </span>
            <span className="text-xs sm:text-[13px] font-semibold text-amber-300">
              Koreksi
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setGaugeMode(gaugeMode === "awal" ? "akhir" : "awal")
          }
          className="lg:col-span-3 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Rata Awal &rarr; Akhir</span>
            <span className="edufit-tabular text-emerald-accent font-semibold shrink-0">
              Skala 100
            </span>
          </div>
          <div
            className={`min-h-[60px] py-3 px-5 flex items-center justify-between gap-2 telemetry-bar-accent ${
              gaugeMode === "awal" || gaugeMode === "akhir"
                ? "ring-2 ring-[var(--role-accent-solid)]"
                : ""
            }`}
          >
            <span className="text-xl sm:text-2xl font-semibold edufit-tabular tracking-tight">
              {isLoading ? "—" : `${animatedAvgAwal} → ${animatedAvgAkhir}`}
            </span>
            <span className="text-xs sm:text-[13px] font-semibold">
              Rubrik
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setGaugeMode("sesi")}
          className="lg:col-span-4 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Pelaksanaan 8 Minggu</span>
            <span className="edufit-tabular text-sky-accent font-semibold shrink-0">
              Kelelahan &amp; Siap
            </span>
          </div>
          <div
            className={`min-h-[60px] py-3 px-5 relative overflow-hidden flex flex-wrap items-center justify-between gap-2 telemetry-bar-striped ${
              gaugeMode === "sesi"
                ? "ring-2 ring-[var(--ref-chart-sky)]"
                : ""
            }`}
          >
            <span className="text-xl sm:text-2xl font-light edufit-tabular tracking-tight relative z-10">
              {isLoading ? "—" : `${stats.totalLogs} Sesi`}
            </span>
            <span className="px-2.5 py-0.5 rounded-lg text-xs edufit-tabular font-semibold relative z-10 badge-tint-emerald whitespace-nowrap">
              {stats.week1CompleteStudents}/{stats.total} Tuntas M1
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setGaugeMode("akhir");
            setStatusFilter(statusFilter === "akhir" ? "all" : "akhir");
            document
              .getElementById("daftar-rancangan-siswa")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className="lg:col-span-2 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Revisi Akhir</span>
            <span className="edufit-tabular text-violet-accent font-semibold shrink-0">
              Tahap 6
            </span>
          </div>
          <div
            className={`min-h-[60px] py-3 px-5 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px] ${
              statusFilter === "akhir"
                ? "ring-2 ring-[var(--ref-chart-violet)]"
                : ""
            }`}
          >
            <span className="text-xl sm:text-2xl font-semibold edufit-tabular tracking-tight text-violet-accent">
              {stats.akhirSubmitted}/{stats.total}
            </span>
            <Dumbbell size={17} className="text-violet-accent shrink-0" />
          </div>
        </button>
      </motion.div>

      {/* ====================================================================
          ZONA 3: TRIO BENTO UTAMA (TABLET 768PX ADAPTIF 2 KOLOM PADA BENTO 3)
         ==================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 sm:gap-6 relative z-20 mb-8 sm:mb-10">
        {/* Bento 1: Filter Kelas XII & Unduh CSV */}
        <motion.div
          {...staggerReveal(2)}
          className="xl:col-span-4 p-5 sm:p-7 relative overflow-visible flex flex-col justify-between gap-6 xl:min-h-[420px] edufit-card-primary min-w-0"
        >
          <div className="relative z-30 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] font-medium opacity-80 mb-4">
              <span className="flex items-center gap-2">
                <SlidersHorizontal
                  size={15}
                  className="text-violet-accent shrink-0"
                />
                <span>Ruang Kelas XII</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold badge-tint-violet edufit-tabular">
                {classes.length} Kelas XII
              </span>
            </div>

            <h2 className="text-2xl sm:text-[26px] font-semibold tracking-tight mb-1.5">
              Pilih Kelas XII
            </h2>
            <p className="text-sm sm:text-[15px] mb-5 leading-relaxed opacity-70">
              Nilai 4 aspek rubrik Rancangan Awal &amp; Akhir, pantau tingkat
              kelelahan siswa, dan cocokkan dengan acuan 24 sesi.
            </p>

            <div className="relative w-full" ref={classDropdownRef}>
              <button
                type="button"
                onClick={() =>
                  classes.length > 0 &&
                  setIsClassDropdownOpen(!isClassDropdownOpen)
                }
                disabled={classes.length === 0}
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
                {isClassDropdownOpen && classes.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.2, ease: MOBILE_FLUID_EASE }}
                    className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden max-h-60 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                  >
                    {classes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedClassId("all");
                          setIsClassDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-3 text-sm sm:text-[15px] font-semibold cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-between gap-2 border-b border-hairline ${
                          selectedClassId === "all" ? "text-role-accent" : ""
                        }`}
                      >
                        <span className="truncate">
                          Semua Kelas XII ({classes.length} Kelas)
                        </span>
                        {selectedClassId === "all" && (
                          <Check size={15} className="shrink-0" />
                        )}
                      </button>
                    )}

                    {classes.map((cls) => (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => {
                          setSelectedClassId(cls.id);
                          setIsClassDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-3 text-sm sm:text-[15px] font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-between gap-2 ${
                          selectedClassId === cls.id
                            ? "text-role-accent font-semibold"
                            : ""
                        }`}
                      >
                        <span className="truncate">
                          {cleanDisplayClassName(cls.name)}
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
            onClick={handleExportFittCSV}
            disabled={filteredStudents.length === 0}
            className="w-full h-12 px-5 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-35 relative z-10 btn-role-primary edufit-tactile"
          >
            <Download size={16} className="shrink-0" />
            <span className="truncate">Unduh Rekap Excel (CSV)</span>
          </button>
        </motion.div>

        {/* Bento 2: Alur Kemajuan Fase Awal -> Akhir */}
        <motion.div
          {...staggerReveal(3)}
          className="xl:col-span-4 p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between gap-5 xl:min-h-[420px] edufit-card-secondary min-w-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
            <span className="flex items-center gap-2 opacity-85 text-xs sm:text-sm font-semibold">
              <Activity size={16} className="text-role-accent shrink-0" />
              Tahapan Program FITT
            </span>
            <span className="px-3 py-1 rounded-lg text-xs edufit-tabular font-semibold badge-tint-violet">
              4 Aspek / 16 Poin
            </span>
          </div>

          <div className="space-y-3 relative z-10">
            {stageRows.map((row) => {
              const isStageActive = gaugeMode === row.mode;
              return (
                <button
                  key={row.label}
                  type="button"
                  onClick={() => setGaugeMode(row.mode)}
                  style={
                    isStageActive
                      ? { boxShadow: `0 0 0 2px ${row.ringVar}` }
                      : undefined
                  }
                  className="w-full text-left p-4 rounded-[18px] edufit-card-primary !rounded-[18px] space-y-2 cursor-pointer transition-all edufit-tactile"
                >
                  <div className="flex items-center justify-between gap-2 text-sm font-semibold">
                    <span className="truncate">{row.label}</span>
                    <span
                      className={`edufit-tabular shrink-0 ${row.textClass}`}
                    >
                      {row.pct}%
                    </span>
                  </div>
                  <p className="text-xs opacity-70">{row.sub}</p>
                  <div className="h-2 w-full rounded-full overflow-hidden chart-track-pill">
                    <motion.div
                      initial={false}
                      animate={{ width: `${Math.min(100, row.pct)}%` }}
                      transition={{ duration: 0.58, ease: MOBILE_FLUID_EASE }}
                      className={`h-full rounded-full ${row.fillClass}`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Bento 3: Indeks Ketuntasan (Adaptif 2 Kolom di Tablet 768px) */}
        <motion.div
          {...staggerReveal(4)}
          className="md:col-span-2 xl:col-span-4 p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between gap-6 xl:min-h-[420px] edufit-card-primary min-w-0"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-2 opacity-85 text-xs sm:text-sm font-semibold min-w-0">
              <Target size={16} className="text-emerald-accent shrink-0" />
              <span className="truncate">Indeks Tuntas</span>
            </div>
            <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 rounded-full w-full sm:w-auto edufit-surface-subtle shrink-0">
              {(
                [
                  { key: "awal", label: "Awal" },
                  { key: "akhir", label: "Akhir" },
                  { key: "sesi", label: "M1" },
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
                {gaugeMode === "awal"
                  ? `${stats.awalGraded} dari ${stats.total} Rancangan Awal sudah dinilai`
                  : gaugeMode === "akhir"
                  ? `${stats.akhirGraded} dari ${stats.total} Rancangan Akhir sudah dinilai`
                  : `${stats.week1CompleteStudents} dari ${stats.total} siswa tuntas 3 sesi Minggu 1`}
              </p>

              <div className="grid grid-cols-3 gap-2 text-xs sm:text-[13px] font-semibold edufit-tabular pt-3.5 border-t border-hairline text-center">
                <span className="text-role-accent truncate">
                  {stats.pendingCount} Antre
                </span>
                <span className="text-emerald-accent truncate">
                  {stats.akhirGraded} Akhir
                </span>
                <span className="text-sky-accent truncate">
                  {stats.totalLogs} Sesi
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ====================================================================
          ZONA 4: DAFTAR RANCANGAN FITT SISWA
         ==================================================================== */}
      <div
        id="daftar-rancangan-siswa"
        className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-5 sm:mb-6 gap-4 relative z-10 scroll-mt-24"
      >
        <div className="min-w-0 w-full lg:w-auto">
          <div className="text-xs sm:text-sm font-semibold text-violet-accent mb-1">
            Portofolio Program &amp; Catatan Latihan
          </div>
          <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Siswa Kelas XII ({filteredStudents.length})
          </h3>
          <div className="flex items-center gap-x-4 gap-y-2 mt-3 overflow-x-auto no-scrollbar pb-1">
            {(
              [
                { key: "all", label: `Semua (${studentsList.length})` },
                {
                  key: "pending",
                  label: `Perlu Koreksi (${stats.pendingCount})`,
                },
                {
                  key: "akhir",
                  label: `Revisi Akhir (${stats.akhirSubmitted})`,
                },
                {
                  key: "graded",
                  label: `Sudah Dinilai (${stats.gradedStudentCount})`,
                },
                {
                  key: "empty",
                  label: `Belum Susun (${stats.emptyStudentCount})`,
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
          Memuat rancangan FITT dan catatan latihan siswa Kelas XII...
        </div>
      ) : classes.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-14 rounded-[26px] border border-dashed border-hairline opacity-70 text-center">
          <Target className="w-10 h-10 mb-3" />
          <div className="text-base">
            Anda belum memiliki ruang kelas XII. Buka kelas XII di Beranda
            terlebih dahulu.
          </div>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 p-14 rounded-[26px] border border-dashed border-hairline text-center">
          <Users className="w-10 h-10 opacity-55" />
          <div className="text-base opacity-70">
            Tidak ada siswa pada pilihan saringan ini.
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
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
            const priorityCompKey = st.weakestComponents[0] || "lari_1200m";
            const priorityLabel = getComponentDisplayLabel(
              priorityCompKey,
              st.gender
            );
            const priorityPalette = getComponentPalette(
              priorityCompKey,
              st.gender
            );

            return (
              <motion.article
                key={st.studentId}
                {...staggerReveal(index % 6)}
                className={`p-5 sm:p-7 rounded-[26px] flex flex-col justify-between min-h-[275px] shadow-sm relative overflow-hidden ${showcaseClass}`}
              >
                <div className="flex items-start justify-between gap-2 relative z-10">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {st.hasPendingProgram ? (
                      <span className="px-3 py-1 rounded-xl text-xs font-semibold badge-tint-amber">
                        Perlu Koreksi
                      </span>
                    ) : st.isAkhirGraded ? (
                      <span className="px-3 py-1 rounded-xl text-xs font-semibold badge-tint-emerald">
                        Akhir Dinilai
                      </span>
                    ) : st.isAwalGraded ? (
                      <span className="px-3 py-1 rounded-xl text-xs font-semibold badge-tint-sky">
                        Awal Dinilai
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-xl text-xs font-medium edufit-surface-subtle">
                        Belum Susun
                      </span>
                    )}
                    {isMultiClassMode && (
                      <span
                        className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${getGradeBadgeClass(
                          12
                        )}`}
                      >
                        {st.className}
                      </span>
                    )}
                    <span className="px-2.5 py-1 rounded-xl text-xs edufit-tabular font-semibold badge-tint-violet">
                      {st.totalFittLogsCount}/24 Sesi
                    </span>
                  </div>

                  <span className="text-xs edufit-tabular font-semibold opacity-65 shrink-0">
                    M1: {st.weekOneLogsCount}/3
                  </span>
                </div>

                <div className="my-4 relative z-10 min-w-0">
                  <div className="text-xl sm:text-2xl font-semibold tracking-tight leading-snug mb-1 truncate">
                    {st.fullName}
                  </div>
                  <p className="text-xs sm:text-sm edufit-tabular opacity-70 truncate">
                    TKJI {st.tkjiScore ?? "—"}/25 ({st.tkjiCategory}) · IMT{" "}
                    {st.bmiScore ?? "—"} ({st.bmiCategory})
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-3 edufit-tabular text-xs font-semibold">
                    <span
                      className={`px-2.5 py-1 rounded-lg ${priorityPalette.badgeClass}`}
                    >
                      Fokus: {priorityLabel}
                    </span>
                    {st.avgRpe !== null && (
                      <span className="px-2.5 py-1 rounded-lg badge-tint-amber">
                        Lelah {st.avgRpe}/5
                      </span>
                    )}
                    {st.avgReadinessPct !== null && (
                      <span className="px-2.5 py-1 rounded-lg badge-tint-sky">
                        Siap {st.avgReadinessPct}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-3 border-t border-black/10 dark:border-white/10 pt-4 relative z-10">
                  <div className="edufit-tabular">
                    <span className="text-xs opacity-65 block mb-0.5">
                      Awal &rarr; Akhir
                    </span>
                    <span className="text-2xl sm:text-3xl font-semibold text-role-accent leading-none">
                      {st.awalPct ?? "—"} &rarr; {st.akhirPct ?? "—"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openStudentModal(st, "logs")}
                      className="h-9 px-3.5 rounded-full text-xs font-semibold badge-tint-sky cursor-pointer edufit-tactile"
                    >
                      Catatan ({st.totalFittLogsCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => openStudentModal(st)}
                      className="h-9 px-3.5 rounded-full text-xs font-semibold badge-tint-role inline-flex items-center gap-1 cursor-pointer edufit-tactile"
                    >
                      <span>
                        {st.programAwal || st.programAkhir
                          ? "Nilai Rubrik"
                          : "Acuan 24"}
                      </span>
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
            <span>Geser tabel ke samping untuk melihat rincian FITT</span>
          </div>
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="text-xs sm:text-sm font-semibold border-b border-hairline opacity-65">
                  <th className="py-3.5 px-3">Nama Siswa</th>
                  {isMultiClassMode && <th className="py-3.5 px-3">Kelas</th>}
                  <th className="py-3.5 px-3">TKJI &amp; IMT</th>
                  <th className="py-3.5 px-3 text-center">Rubrik Awal</th>
                  <th className="py-3.5 px-3 text-center">Rubrik Akhir</th>
                  <th className="py-3.5 px-3 text-center">Sesi 8 Minggu</th>
                  <th className="py-3.5 px-3 text-right">
                    Kelelahan &amp; Siap
                  </th>
                </tr>
              </thead>
              <tbody className="text-sm sm:text-[15px]">
                {filteredStudents.map((st) => {
                  const priorityCompKey =
                    st.weakestComponents[0] || "lari_1200m";
                  const priorityPalette = getComponentPalette(
                    priorityCompKey,
                    st.gender
                  );
                  return (
                    <tr
                      key={st.studentId}
                      onClick={() => openStudentModal(st)}
                      className="border-b border-hairline hover:bg-black/[0.025] dark:hover:bg-white/[0.025] cursor-pointer transition-colors"
                    >
                      <td className="py-4 px-3">
                        <div className="font-semibold">{st.fullName}</div>
                        <div className="mt-1">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-md text-xs font-semibold ${priorityPalette.badgeClass}`}
                          >
                            Fokus:{" "}
                            {getComponentDisplayLabel(
                              priorityCompKey,
                              st.gender
                            )}
                          </span>
                        </div>
                      </td>
                      {isMultiClassMode && (
                        <td className="py-4 px-3">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${getGradeBadgeClass(
                              12
                            )}`}
                          >
                            {st.className}
                          </span>
                        </td>
                      )}
                      <td className="py-4 px-3 edufit-tabular text-xs sm:text-sm">
                        {st.tkjiScore ?? "—"}/25 ({st.tkjiCategory}) · IMT{" "}
                        {st.bmiScore ?? "—"}
                      </td>
                      <td className="py-4 px-3 text-center edufit-tabular">
                        {st.awalPct !== null
                          ? st.awalPct
                          : st.programAwal
                          ? "Antre"
                          : "—"}
                      </td>
                      <td className="py-4 px-3 text-center edufit-tabular font-semibold text-role-accent">
                        {st.akhirPct !== null
                          ? st.akhirPct
                          : st.programAkhir
                          ? "Antre"
                          : "—"}
                      </td>
                      <td className="py-4 px-3 text-center edufit-tabular">
                        {st.totalFittLogsCount}/24 ({st.weekOneLogsCount}/3 M1)
                      </td>
                      <td className="py-4 px-3 text-right edufit-tabular text-xs sm:text-sm">
                        {st.avgRpe !== null ? `${st.avgRpe}/5` : "—"} ·{" "}
                        {st.avgReadinessPct !== null
                          ? `${st.avgReadinessPct}%`
                          : "—"}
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
          MODAL KOREKSI RUBRIK FITT, CATATAN LATIHAN & ACUAN 24 SESI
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
              className="w-full sm:max-w-5xl max-h-[92vh] overflow-hidden flex flex-col relative z-10 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mt-3 shrink-0" />

              <div className="p-5 sm:p-7 border-b border-hairline flex flex-col gap-4 shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs sm:text-sm edufit-tabular font-semibold text-role-accent block mb-1">
                      {selectedStudent.className} ·{" "}
                      {selectedStudent.gender === "P" ? "Putri" : "Putra"} ·
                      TKJI {selectedStudent.tkjiScore ?? "—"}/25 (
                      {selectedStudent.tkjiCategory}) · IMT{" "}
                      {selectedStudent.bmiScore ?? "—"} (
                      {selectedStudent.bmiCategory})
                    </span>
                    <h2 className="text-xl sm:text-2xl font-semibold tracking-tight break-words">
                      {selectedStudent.fullName}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedStudentId(null)}
                    className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle shrink-0 edufit-tactile"
                    aria-label="Tutup Rancangan"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:inline-grid sm:grid-cols-4 gap-1 p-1.5 rounded-2xl sm:rounded-full edufit-surface-subtle w-full sm:w-auto self-start">
                  {(
                    [
                      { k: "awal", l: "Awal" },
                      { k: "akhir", l: "Akhir" },
                      {
                        k: "logs",
                        l: `Catatan (${selectedStudent.totalFittLogsCount})`,
                      },
                      { k: "acuan", l: "Acuan 24" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.k}
                      type="button"
                      onClick={() => handleSwitchModalTab(t.k)}
                      className={`px-3.5 py-2 rounded-xl sm:rounded-full text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap ${
                        modalTab === t.k
                          ? "seg-btn-active font-semibold"
                          : "seg-btn-idle"
                      }`}
                    >
                      {t.l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5 sm:p-7 pb-[calc(1.5rem+env(safe-area-inset-bottom))] overflow-y-auto no-scrollbar flex-1 space-y-5">
                {modalTab === "awal" || modalTab === "akhir" ? (
                  !activeModalProgram ? (
                    <div className="p-10 text-center rounded-[20px] edufit-surface-subtle space-y-3">
                      <Target className="w-9 h-9 mx-auto opacity-50" />
                      <p className="text-base font-semibold">
                        Siswa belum mengirim Rancangan{" "}
                        {modalTab === "akhir" ? "Akhir" : "Awal"}.
                      </p>
                      <p className="text-sm opacity-70">
                        Buka tab Acuan 24 Sesi untuk melihat rekomendasi latihan
                        standar sesuai profil siswa ini.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleSwitchModalTab("acuan")}
                        className="h-10 px-5 rounded-full text-sm font-semibold btn-role-primary cursor-pointer edufit-tactile"
                      >
                        Lihat Acuan 24 Sesi
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <div className="lg:col-span-7 space-y-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-role-accent">
                            Dokumen Rancangan{" "}
                            {modalTab === "akhir" ? "Akhir (Revisi)" : "Awal"}
                          </span>
                          <span
                            className={`px-3 py-1 rounded-xl text-xs font-semibold ${
                              isProgramGradedStatus(activeModalProgram)
                                ? "badge-tint-emerald"
                                : "badge-tint-amber"
                            }`}
                          >
                            {activeModalProgram.status || "Menunggu Penilaian"}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {[
                            { k: "frekuensi", l: "Frekuensi (F)" },
                            { k: "intensitas", l: "Intensitas (I)" },
                            { k: "durasi", l: "Durasi Sesi (T)" },
                            { k: "jeda", l: "Jeda Pemulihan" },
                            { k: "jenis", l: "Jenis Latihan (T)" },
                            { k: "prioritas", l: "Prioritas Komponen" },
                          ].map((field) => {
                            const val = String(
                              activeModalProgram[field.k] || "-"
                            ).trim();
                            const awalVal =
                              modalTab === "akhir" &&
                              selectedStudent.programAwal
                                ? String(
                                    selectedStudent.programAwal[field.k] || ""
                                  ).trim()
                                : "";
                            const isChanged =
                              modalTab === "akhir" &&
                              awalVal !== "" &&
                              awalVal !== val;
                            return (
                              <div
                                key={field.k}
                                className={`p-4 rounded-[18px] ${
                                  isChanged
                                    ? "badge-tint-emerald"
                                    : "edufit-surface-subtle"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 mb-1">
                                  <span className="text-xs font-medium opacity-75">
                                    {field.l}
                                  </span>
                                  {isChanged && (
                                    <span className="text-xs font-semibold">
                                      Direvisi
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm font-semibold leading-snug">
                                  {val || "-"}
                                </p>
                                {isChanged && (
                                  <p className="text-xs opacity-70 line-through mt-1">
                                    Awal: {awalVal}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {[
                          { k: "tujuan", l: "Tujuan Latihan" },
                          { k: "progresi", l: "Rencana Peningkatan Beban" },
                          {
                            k: "alasan",
                            l: "Alasan Pemilihan / Evaluasi Revisi",
                          },
                        ].map((field) => {
                          const val = String(
                            activeModalProgram[field.k] || "-"
                          ).trim();
                          const awalVal =
                            modalTab === "akhir" && selectedStudent.programAwal
                              ? String(
                                  selectedStudent.programAwal[field.k] || ""
                                ).trim()
                              : "";
                          const isChanged =
                            modalTab === "akhir" &&
                            awalVal !== "" &&
                            awalVal !== val;
                          return (
                            <div
                              key={field.k}
                              className="p-4 rounded-[18px] edufit-surface-subtle space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium opacity-75">
                                  {field.l}
                                </span>
                                {isChanged && (
                                  <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold badge-tint-emerald">
                                    Diperbarui
                                  </span>
                                )}
                              </div>
                              <p className="text-sm leading-relaxed">{val}</p>
                              {isChanged && (
                                <p className="text-xs opacity-65 italic">
                                  Acuan Awal: {awalVal}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <form
                        onSubmit={handleSaveProgramRubric}
                        className="lg:col-span-5 p-5 rounded-[22px] edufit-card-secondary space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-hairline">
                          <div>
                            <span className="text-xs font-semibold text-role-accent block">
                              Rubrik Penilaian Guru
                            </span>
                            <h4 className="text-lg font-semibold mt-0.5">
                              Nilai {draftRubricPct} ({draftTotalRubric}/16)
                            </h4>
                          </div>
                          <span className="px-3 py-1.5 rounded-xl text-sm edufit-tabular font-semibold badge-tint-role">
                            {draftRubricPct}%
                          </span>
                        </div>

                        <div className="space-y-3">
                          {RUBRIC_CRITERIA.map((crit) => {
                            const val = draftScores[crit.key];
                            return (
                              <div
                                key={crit.key}
                                className="p-4 rounded-[18px] edufit-card-primary !rounded-[18px] space-y-2.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-semibold inline-flex items-center gap-2 min-w-0">
                                    <span
                                      className={`px-2 py-0.5 rounded-md text-xs edufit-tabular shrink-0 ${crit.badgeClass}`}
                                    >
                                      {crit.code}
                                    </span>
                                    <span className="truncate">
                                      {crit.label}
                                    </span>
                                  </span>
                                  <span
                                    className={`text-sm edufit-tabular font-semibold shrink-0 ${crit.textClass}`}
                                  >
                                    {val}/4
                                  </span>
                                </div>
                                <p className="text-xs sm:text-[13px] opacity-75 leading-relaxed">
                                  {crit.desc}
                                </p>
                                <div className="grid grid-cols-4 gap-2 pt-0.5">
                                  {[1, 2, 3, 4].map((sc) => (
                                    <button
                                      key={sc}
                                      type="button"
                                      onClick={() =>
                                        setDraftScores({
                                          ...draftScores,
                                          [crit.key]: sc,
                                        })
                                      }
                                      className={`h-10 rounded-full text-sm edufit-tabular font-semibold cursor-pointer transition-all edufit-tactile ${
                                        val === sc
                                          ? `${RUBRIC_SCORE_TONES[sc]} ring-1 ring-current shadow-sm`
                                          : "edufit-surface-subtle"
                                      }`}
                                    >
                                      {sc}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div>
                          <label className="text-xs sm:text-sm font-medium opacity-75 block mb-2">
                            Umpan Balik Guru (Tampil di HP Siswa)
                          </label>
                          <textarea
                            rows={3}
                            value={draftFeedback}
                            onChange={(e) => setDraftFeedback(e.target.value)}
                            placeholder="Berikan saran perbaikan dosis FITT untuk siswa..."
                            className="w-full p-3.5 rounded-[16px] text-sm leading-relaxed outline-none edufit-card-primary !rounded-[16px]"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={isSavingRubric}
                          className="w-full h-12 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50 btn-role-primary edufit-tactile"
                        >
                          <Save size={15} />
                          {isSavingRubric
                            ? "Menyimpan..."
                            : `Simpan Nilai Rancangan ${
                                modalTab === "akhir" ? "Akhir" : "Awal"
                              }`}
                        </button>
                      </form>
                    </div>
                  )
                ) : modalTab === "logs" ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setLogWeekFilter("all")}
                        className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer ${
                          logWeekFilter === "all"
                            ? "seg-btn-active"
                            : "edufit-surface-subtle"
                        }`}
                      >
                        Semua ({selectedStudent.totalFittLogsCount})
                      </button>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => {
                        const cnt = selectedStudent.fittLogs.filter(
                          (l) => l.week === w
                        ).length;
                        return (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setLogWeekFilter(w)}
                            className={`px-3 py-2 rounded-full text-xs sm:text-sm edufit-tabular font-semibold cursor-pointer ${
                              logWeekFilter === w
                                ? "seg-btn-active"
                                : "edufit-surface-subtle"
                            }`}
                          >
                            M{w} ({cnt})
                          </button>
                        );
                      })}
                    </div>

                    {visibleModalLogs.length === 0 ? (
                      <div className="p-10 text-center text-sm opacity-65 rounded-[20px] edufit-surface-subtle">
                        Belum ada catatan pelaksanaan sesi latihan pada minggu
                        ini.
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        {visibleModalLogs.map((lg) => {
                          const rpeLabel =
                            lg.rpeLevel && RPE_LABELS[lg.rpeLevel]
                              ? RPE_LABELS[lg.rpeLevel]
                              : "";
                          const rpeBadgeClass =
                            lg.rpeLevel && lg.rpeLevel >= 5
                              ? "badge-tint-rose"
                              : lg.rpeLevel && lg.rpeLevel >= 4
                              ? "badge-tint-amber"
                              : "badge-tint-emerald";

                          return (
                            <div
                              key={lg.id}
                              className="p-5 rounded-[22px] edufit-surface-subtle space-y-3.5"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2.5">
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className="px-3 py-1 rounded-xl text-xs edufit-tabular font-semibold telemetry-bar-primary shrink-0">
                                    M{lg.week} · S{lg.meeting}
                                  </span>
                                  <div className="min-w-0">
                                    <h4 className="text-base font-semibold truncate">
                                      {lg.sessionTitle}
                                    </h4>
                                    <span className="text-xs edufit-tabular opacity-65">
                                      {formatRelativeTime(lg.createdAt)}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0 edufit-tabular text-xs">
                                  {lg.durationActualMin !== null && (
                                    <span className="px-2.5 py-1 rounded-lg font-semibold badge-tint-sky inline-flex items-center gap-1">
                                      <Clock size={12} /> {lg.durationActualMin}{" "}
                                      mnt
                                    </span>
                                  )}
                                  {lg.rpeLevel !== null && (
                                    <span
                                      className={`px-2.5 py-1 rounded-lg font-semibold inline-flex items-center gap-1 ${rpeBadgeClass}`}
                                    >
                                      <Flame size={12} /> Lelah {lg.rpeLevel}/5
                                      {rpeLabel ? ` · ${rpeLabel}` : ""}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {lg.readiness && (
                                <div className="grid grid-cols-1 min-[375px]:grid-cols-2 sm:grid-cols-4 gap-2.5 text-sm edufit-tabular">
                                  <div className="p-3 rounded-[14px] edufit-card-primary !rounded-[14px]">
                                    <span className="text-xs opacity-65 block mb-0.5">
                                      Kesiapan Harian
                                    </span>
                                    <strong className="text-emerald-accent inline-flex items-center gap-1">
                                      <HeartPulse size={13} />{" "}
                                      {lg.readiness.scorePct ?? "-"}%
                                    </strong>
                                  </div>
                                  <div className="p-3 rounded-[14px] edufit-card-primary !rounded-[14px]">
                                    <span className="text-xs opacity-65 block mb-0.5">
                                      Tidur Malam
                                    </span>
                                    <strong className="inline-flex items-center gap-1 text-sky-accent">
                                      <Moon size={13} />{" "}
                                      {lg.readiness.sleepHours !== null
                                        ? `${lg.readiness.sleepHours} jam`
                                        : "-"}
                                    </strong>
                                  </div>
                                  <div className="p-3 rounded-[14px] edufit-card-primary !rounded-[14px]">
                                    <span className="text-xs opacity-65 block mb-0.5">
                                      Kondisi Otot
                                    </span>
                                    <strong>
                                      {lg.readiness.muscleCondition || "-"}
                                    </strong>
                                  </div>
                                  <div className="p-3 rounded-[14px] edufit-card-primary !rounded-[14px]">
                                    <span className="text-xs opacity-65 block mb-0.5">
                                      Asupan Minum
                                    </span>
                                    <strong>
                                      {lg.readiness.hydrationMl !== null
                                        ? `${lg.readiness.hydrationMl} ml`
                                        : "-"}
                                      {lg.readiness.durationMultiplier !==
                                        null &&
                                      lg.readiness.durationMultiplier < 1
                                        ? ` (${Math.round(
                                            lg.readiness.durationMultiplier *
                                              100
                                          )}%)`
                                        : ""}
                                    </strong>
                                  </div>
                                </div>
                              )}

                              {lg.studentNote && (
                                <div className="p-3.5 rounded-[16px] edufit-card-primary !rounded-[16px]">
                                  <span className="text-xs font-semibold text-role-accent block mb-1">
                                    Catatan Evaluasi Siswa:
                                  </span>
                                  <p className="text-sm leading-relaxed">
                                    {lg.studentNote}
                                  </p>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-5 rounded-[20px] edufit-card-secondary flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <span className="text-xs sm:text-sm font-semibold text-violet-accent block">
                          Acuan 24 Sesi Latihan Sesuai Profil Siswa
                        </span>
                        <p className="text-sm opacity-80 leading-relaxed">
                          3 komponen TKJI prioritas siswa:{" "}
                          <strong>
                            {selectedStudent.weakestComponents
                              .slice(0, 3)
                              .map((c) =>
                                getComponentDisplayLabel(
                                  c,
                                  selectedStudent.gender
                                )
                              )
                              .join(" → ")}
                          </strong>
                          {acuanFallbackUsed
                            ? " (Memakai acuan kategori IMT Kurus)."
                            : "."}
                        </p>
                      </div>
                      <span className="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm edufit-tabular font-semibold badge-tint-emerald shrink-0">
                        {acuanSessions.length} Sesi
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setAcuanWeekFilter("all")}
                        className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer ${
                          acuanWeekFilter === "all"
                            ? "seg-btn-active"
                            : "edufit-surface-subtle"
                        }`}
                      >
                        Semua ({acuanSessions.length})
                      </button>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setAcuanWeekFilter(w)}
                          className={`px-3 py-2 rounded-full text-xs sm:text-sm edufit-tabular font-semibold cursor-pointer ${
                            acuanWeekFilter === w
                              ? "seg-btn-active"
                              : "edufit-surface-subtle"
                          }`}
                        >
                          M{w}
                        </button>
                      ))}
                    </div>

                    {isLoadingAcuan ? (
                      <div className="p-10 text-center text-sm opacity-65 animate-pulse">
                        Menyusun 24 sesi acuan FITT sesuai profil siswa...
                      </div>
                    ) : visibleAcuanSessions.length === 0 ? (
                      <div className="p-10 text-center text-sm opacity-65 rounded-[20px] edufit-surface-subtle">
                        Resep acuan belum tersedia untuk kombinasi profil siswa
                        ini.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {visibleAcuanSessions.map((s) => {
                          const restSec = Number(s.rest_time_sec) || 0;
                          const compPalette = getComponentPalette(
                            s.component,
                            selectedStudent.gender
                          );
                          const phaseMeta = getPhaseBadgeMeta(
                            s.phase,
                            Number(s.week) || 1
                          );
                          return (
                            <div
                              key={`${s.week}-${s.meeting}-${s.id}`}
                              className="p-4 sm:p-5 rounded-[20px] edufit-surface-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                            >
                              <div className="space-y-1.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="px-2.5 py-1 rounded-lg text-xs edufit-tabular font-semibold telemetry-bar-primary">
                                    M{s.week} · S{s.meeting}
                                  </span>
                                  <span
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${compPalette.badgeClass}`}
                                  >
                                    {getComponentDisplayLabel(
                                      s.component,
                                      selectedStudent.gender
                                    )}
                                  </span>
                                  <span
                                    className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${phaseMeta.badgeClass}`}
                                  >
                                    {phaseMeta.label}
                                  </span>
                                  {s.isCompletedByStudent && (
                                    <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold badge-tint-emerald inline-flex items-center gap-1">
                                      <CheckCircle2 size={12} /> Tuntas
                                    </span>
                                  )}
                                </div>
                                <h4 className="text-base font-semibold">
                                  {s.program_name}
                                </h4>
                                {s.instruction_id && (
                                  <p className="text-sm opacity-75 leading-relaxed">
                                    {s.instruction_id}
                                  </p>
                                )}
                              </div>

                              <div className="flex sm:flex-col items-end justify-between gap-1 shrink-0 edufit-tabular text-sm">
                                <span className="font-semibold text-role-accent">
                                  {s.intensity} · {s.duration_min} mnt
                                </span>
                                <span className="text-xs opacity-70">
                                  {restSec > 0
                                    ? `Jeda ${restSec} dtk`
                                    : "Pulih Aktif"}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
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