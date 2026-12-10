"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  Download,
  Flag,
  Hand,
  HeartPulse,
  Lock,
  MapPin,
  Maximize2,
  Minimize2,
  Moon,
  Navigation,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Square,
  Sun,
  Timer,
  UserCheck,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BENTO_SHOWCASE_CLASSES,
  DEFAULT_ACADEMIC_RULES,
  TKJI_POS_PALETTE,
  calculateAgeYears,
  classifyEvaluationType,
  cleanDisplayClassName,
  downloadCsvFile,
  extractClassYearLabel,
  extractGpsRouteTracks,
  fetchAllRows,
  fetchAllRowsByIdChunks,
  haversineMeters,
  normalizeAcademicRules,
  pickDefaultTeacherClass,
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

type PosType =
  | "RUN_60M"
  | "PULL_UP"
  | "SIT_UP"
  | "VERTICAL_JUMP"
  | "ENDURANCE"
  | "IMT";

interface Grade12ClassRow {
  id: string;
  name: string;
  grade_level: number;
  created_at?: string | null;
  student_classes?: Array<{ count: number }>;
}

interface StudentMetricInput {
  weight_kg?: string | number;
  height_cm?: string | number;
  run_60m_sec?: string | number;
  pull_up_count?: string | number;
  bent_arm_hang_sec?: string | number;
  sit_up_count?: string | number;
  vertical_jump_cm?: string | number;
  endurance_run_min_sec?: string;
}

interface StudentRow {
  student_id: string;
  full_name: string;
  email: string;
  gender: string;
  birth_date: string;
  ageYears: number;
  hasCompletedPreTest: boolean;
  metrics?: Record<string, any>;
}

interface PosMetaItem {
  code: PosType;
  step: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  mode: "AUTO_HP" | "MANUAL_GURU";
  posCardClass: string;
  badgeClass: string;
  barClass: string;
  textClass: string;
  strokeColorVar: string;
  ringStyleVar: string;
}

const POS_ITEMS: PosMetaItem[] = [
  {
    code: "RUN_60M",
    step: "Pos 1",
    shortLabel: "Lari 60m",
    title: "Lari Cepat 60 Meter",
    subtitle: "Otomatis GPS Berhenti di 60m",
    mode: "AUTO_HP",
    posCardClass: TKJI_POS_PALETTE[0].posCardClass,
    badgeClass: TKJI_POS_PALETTE[0].badgeClass,
    barClass: TKJI_POS_PALETTE[0].barClass,
    textClass: TKJI_POS_PALETTE[0].textClass,
    strokeColorVar: "var(--role-accent-solid)",
    ringStyleVar: "var(--role-accent-solid)",
  },
  {
    code: "PULL_UP",
    step: "Pos 2",
    shortLabel: "Gantung",
    title: "Gantung Angkat / Siku",
    subtitle: "Sinkron Timer 60 Detik",
    mode: "MANUAL_GURU",
    posCardClass: TKJI_POS_PALETTE[1].posCardClass,
    badgeClass: TKJI_POS_PALETTE[1].badgeClass,
    barClass: TKJI_POS_PALETTE[1].barClass,
    textClass: TKJI_POS_PALETTE[1].textClass,
    strokeColorVar: "var(--ref-chart-sky)",
    ringStyleVar: "var(--ref-chart-sky)",
  },
  {
    code: "SIT_UP",
    step: "Pos 3",
    shortLabel: "Sit-Up",
    title: "Baring Duduk (Sit-Up)",
    subtitle: "Sinkron Timer 60 Detik",
    mode: "MANUAL_GURU",
    posCardClass: TKJI_POS_PALETTE[2].posCardClass,
    badgeClass: TKJI_POS_PALETTE[2].badgeClass,
    barClass: TKJI_POS_PALETTE[2].barClass,
    textClass: TKJI_POS_PALETTE[2].textClass,
    strokeColorVar: "var(--ref-chart-violet)",
    ringStyleVar: "var(--ref-chart-violet)",
  },
  {
    code: "VERTICAL_JUMP",
    step: "Pos 4",
    shortLabel: "Loncat Tegak",
    title: "Loncat Tegak",
    subtitle: "Selisih Raihan Loncat (cm)",
    mode: "MANUAL_GURU",
    posCardClass: TKJI_POS_PALETTE[3].posCardClass,
    badgeClass: TKJI_POS_PALETTE[3].badgeClass,
    barClass: TKJI_POS_PALETTE[3].barClass,
    textClass: TKJI_POS_PALETTE[3].textClass,
    strokeColorVar: "var(--ref-chart-emerald)",
    ringStyleVar: "var(--ref-chart-emerald)",
  },
  {
    code: "ENDURANCE",
    step: "Pos 5",
    shortLabel: "Lari Jauh",
    title: "Lari 1.200m / 1.000m",
    subtitle: "Otomatis GPS Berhenti di Target",
    mode: "AUTO_HP",
    posCardClass: TKJI_POS_PALETTE[4].posCardClass,
    badgeClass: TKJI_POS_PALETTE[4].badgeClass,
    barClass: TKJI_POS_PALETTE[4].barClass,
    textClass: TKJI_POS_PALETTE[4].textClass,
    strokeColorVar: "var(--ref-chart-rose)",
    ringStyleVar: "var(--ref-chart-rose)",
  },
  {
    code: "IMT",
    step: "Pos 6",
    shortLabel: "IMT (Akhir)",
    title: "Komposisi Tubuh (IMT)",
    subtitle: "Input Guru Setelah 5 Pos TKJI",
    mode: "MANUAL_GURU",
    posCardClass: TKJI_POS_PALETTE[5].posCardClass,
    badgeClass: TKJI_POS_PALETTE[5].badgeClass,
    barClass: TKJI_POS_PALETTE[5].barClass,
    textClass: TKJI_POS_PALETTE[5].textClass,
    strokeColorVar: "var(--ref-accent-teal)",
    ringStyleVar: "var(--ref-accent-teal)",
  },
];

function getPosMeta(pos: PosType): PosMetaItem {
  return POS_ITEMS.find((p) => p.code === pos) || POS_ITEMS[0];
}

function getPosHumanTitle(pos: PosType): string {
  return getPosMeta(pos).shortLabel;
}

function getCommandHumanLabel(cmd: string): string {
  if (cmd === "START") return "Berlangsung";
  if (cmd === "READY") return "Panggilan Siap";
  if (cmd === "STOP") return "Dijeda / Stop";
  return "Siaga";
}

export default function LiveAssessmentStudio() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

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
  const [classes, setClasses] = useState<Grade12ClassRow[]>([]);
  const [selectedClass, setSelectedClass] = useState<Grade12ClassRow | null>(
    null
  );
  const [isClassDropdownOpen, setIsClassDropdownOpen] = useState(false);
  const classDropdownRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [students, setStudents] = useState<StudentRow[]>([]);
  const [queueSearch, setQueueSearch] = useState<string>("");
  const [activePos, setActivePos] = useState<PosType>("RUN_60M");
  const [command, setCommand] = useState<string>("STANDBY");
  const [calledIds, setCalledIds] = useState<string[]>([]);
  const [readyIds, setReadyIds] = useState<string[]>([]);
  const [liveFinishFeed, setLiveFinishFeed] = useState<
    { id: string; text: string; time: string }[]
  >([]);
  const [inputs, setInputs] = useState<Record<string, StudentMetricInput>>({});
  const [dirtyStudentIds, setDirtyStudentIds] = useState<Set<string>>(
    new Set()
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [celebrationBanner, setCelebrationBanner] = useState<string | null>(
    null
  );

  const [remedialModalStudent, setRemedialModalStudent] =
    useState<StudentRow | null>(null);
  const [routeInspectStudent, setRouteInspectStudent] =
    useState<StudentRow | null>(null);
  const [routeInspectTab, setRouteInspectTab] = useState<
    "endurance" | "sprint"
  >("endurance");

  // State Timer Terkalibrasi Server
  const [sessionElapsedMs, setSessionElapsedMs] = useState<number>(0);
  const [pausedElapsedMs, setPausedElapsedMs] = useState<number>(0);
  const [runStartedAtIso, setRunStartedAtIso] = useState<string | null>(null);

  const serverOffsetMsRef = useRef<number>(0);
  const masterTickerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const debounceReloadRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoStopped60sRef = useRef<boolean>(false);

  const studentsRef = useRef<StudentRow[]>([]);
  const calledIdsRef = useRef<string[]>([]);
  const readyIdsRef = useRef<string[]>([]);
  const activePosRef = useRef<PosType>("RUN_60M");
  const commandRef = useRef<string>("STANDBY");
  const dirtyIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    studentsRef.current = students;
  }, [students]);

  useEffect(() => {
    calledIdsRef.current = calledIds;
  }, [calledIds]);

  useEffect(() => {
    readyIdsRef.current = readyIds;
  }, [readyIds]);

  useEffect(() => {
    activePosRef.current = activePos;
  }, [activePos]);

  useEffect(() => {
    commandRef.current = command;
  }, [command]);

  useEffect(() => {
    dirtyIdsRef.current = dirtyStudentIds;
  }, [dirtyStudentIds]);

  const syncServerClock = useCallback(async () => {
    try {
      const t0 = Date.now();
      const { data, error } = await supabase.rpc("get_server_time");
      const t1 = Date.now();
      if (!error && data) {
        const serverMs = new Date(String(data)).getTime();
        if (!Number.isNaN(serverMs)) {
          const estimatedLocalAtServer = t0 + Math.round((t1 - t0) / 2);
          serverOffsetMsRef.current = serverMs - estimatedLocalAtServer;
        }
      }
    } catch {
      // Gunakan offset terakhir bila gagal sinkronisasi jam server
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    syncServerClock();
    const clockInterval = setInterval(syncServerClock, 60000);
    const onFsChange = () =>
      setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      clearInterval(clockInterval);
      document.removeEventListener("fullscreenchange", onFsChange);
    };
  }, [syncServerClock]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        classDropdownRef.current &&
        !classDropdownRef.current.contains(e.target as Node)
      ) {
        setIsClassDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!selectedClass?.id) return;
    const targetClassId = selectedClass.id;

    const sendHeartbeat = async () => {
      if (commandRef.current === "OFFLINE") return;
      await supabase
        .from("live_sessions")
        .update({ updated_at: new Date().toISOString() })
        .eq("class_id", targetClassId);
    };

    const heartbeatInterval = setInterval(sendHeartbeat, 8000);

    return () => {
      clearInterval(heartbeatInterval);
      if (commandRef.current !== "START") {
        supabase
          .rpc("set_live_session_state", {
            p_class_id: targetClassId,
            p_active_pos: activePosRef.current,
            p_command: "OFFLINE",
            p_active_student_ids: [],
            p_reset_timer: true,
          })
          .then(() => {});
      }
    };
  }, [selectedClass?.id]);

  const isDark = mounted && resolvedTheme === "dark";
  const isRunPos = activePos === "RUN_60M" || activePos === "ENDURANCE";
  const isTimedManualPos = activePos === "PULL_UP" || activePos === "SIT_UP";

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Abaikan jika browser menolak layar penuh
    }
  };

  const isFieldStatusReadyForPos = useCallback(
    (fieldStatus: unknown, targetPos: PosType) => {
      const st = String(fieldStatus || "")
        .trim()
        .toUpperCase();
      return st === `SIAP_${targetPos}` || st === "SIAP_START";
    },
    []
  );

  const applySessionRecord = useCallback((rec: Record<string, any> | null) => {
    if (!rec) return;
    const nextPos = (rec.active_pos as PosType) || "RUN_60M";
    const nextCmd =
      rec.command === "OFFLINE" ? "STANDBY" : String(rec.command || "STANDBY");
    const nextPaused = Number(rec.paused_elapsed_ms) || 0;
    const nextStarted = rec.started_at ? String(rec.started_at) : null;
    const nextIds = Array.isArray(rec.active_student_ids)
      ? rec.active_student_ids.map((id: unknown) => String(id))
      : [];

    if (nextPos !== activePosRef.current) {
      setReadyIds([]);
    }
    if (nextCmd !== "START") {
      autoStopped60sRef.current = false;
    }

    setActivePos(nextPos);
    setCommand(nextCmd);
    setCalledIds(nextIds);
    setPausedElapsedMs(nextPaused);
    setRunStartedAtIso(nextStarted);

    if (nextCmd === "STANDBY" || nextCmd === "READY") {
      setSessionElapsedMs(0);
    } else if (nextCmd === "STOP") {
      setSessionElapsedMs(nextPaused);
    } else if (nextCmd === "START" && nextStarted) {
      const startMs = new Date(nextStarted).getTime();
      const serverNow = Date.now() + serverOffsetMsRef.current;
      const computed = nextPaused + Math.max(0, serverNow - startMs);
      setSessionElapsedMs(computed);
    }
  }, []);

  const broadcastSession = useCallback(
    async (
      nextPos: PosType,
      nextCmd: string,
      nextStudentIds: string[],
      notifText?: string,
      resetTimer: boolean = false
    ) => {
      if (!selectedClass?.id) return;

      if (nextCmd === "STANDBY" && nextStudentIds.length === 0) {
        setReadyIds([]);
      }

      const { data, error } = await supabase.rpc("set_live_session_state", {
        p_class_id: selectedClass.id,
        p_active_pos: nextPos,
        p_command: nextCmd,
        p_active_student_ids: nextStudentIds,
        p_reset_timer: resetTimer,
      });

      if (error) {
        triggerDynamicIsland(
          "Gangguan Sinkronisasi Sesi",
          error.message || "Periksa koneksi jaringan lapangan.",
          "error"
        );
        return;
      }

      if (data) {
        applySessionRecord(data as Record<string, any>);
      }

      if (notifText) {
        triggerDynamicIsland(
          `${getPosHumanTitle(nextPos)} · ${getCommandHumanLabel(nextCmd)}`,
          notifText,
          "live"
        );
      }
    },
    [selectedClass?.id, applySessionRecord, triggerDynamicIsland]
  );

  // Master 100ms Ticker Sinkron Server
  useEffect(() => {
    if (masterTickerRef.current) clearInterval(masterTickerRef.current);

    if (command === "START" && runStartedAtIso) {
      const startMs = new Date(runStartedAtIso).getTime();
      autoStopped60sRef.current = false;

      masterTickerRef.current = setInterval(() => {
        const serverNow = Date.now() + serverOffsetMsRef.current;
        const totalElapsed =
          pausedElapsedMs + Math.max(0, serverNow - startMs);

        if (isTimedManualPos && totalElapsed >= 60000) {
          setSessionElapsedMs(60000);
          if (!autoStopped60sRef.current) {
            autoStopped60sRef.current = true;
            broadcastSession(
              activePosRef.current,
              "STOP",
              calledIdsRef.current,
              "Waktu 60 detik selesai. Silakan simpan hasil repetisi siswa.",
              false
            );
          }
          return;
        }

        setSessionElapsedMs(totalElapsed);
      }, 100);
    } else if (command === "STOP") {
      setSessionElapsedMs(pausedElapsedMs);
    } else {
      setSessionElapsedMs(0);
    }

    return () => {
      if (masterTickerRef.current) clearInterval(masterTickerRef.current);
    };
  }, [
    command,
    runStartedAtIso,
    pausedElapsedMs,
    isTimedManualPos,
    broadcastSession,
  ]);

  // Inisialisasi Kelas XII dengan Validasi Server getUser()
  useEffect(() => {
    let active = true;
    async function fetchTeacherClasses() {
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
            .select("id, name, grade_level, created_at, student_classes(count)")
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

        const clsList = (clsRes.data as Grade12ClassRow[]) || [];
        if (clsList.length > 0) {
          setClasses(clsList);
          const urlClassId =
            typeof window !== "undefined"
              ? new URLSearchParams(window.location.search).get("classId")
              : null;
          const initialClass = pickDefaultTeacherClass(
            clsList,
            parsedRules.default_academic_year,
            urlClassId
          );
          if (initialClass) setSelectedClass(initialClass);
        } else {
          setClasses([]);
          setIsLoading(false);
        }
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
    fetchTeacherClasses();
    return () => {
      active = false;
      if (masterTickerRef.current) clearInterval(masterTickerRef.current);
      if (debounceReloadRef.current) clearTimeout(debounceReloadRef.current);
    };
  }, [triggerDynamicIsland]);

  const patchLocalStudentMetrics = useCallback(
    (newMetricRow: Record<string, any>) => {
      if (!newMetricRow?.student_id) return;
      const targetId = String(newMetricRow.student_id);

      const matchedStudent = studentsRef.current.find(
        (s) => s.student_id === targetId
      );
      if (!matchedStudent) return;

      const isNowReady = isFieldStatusReadyForPos(
        newMetricRow.field_status,
        activePosRef.current
      );
      const wasReady = readyIdsRef.current.includes(targetId);

      if (isNowReady) {
        setReadyIds((prev) =>
          prev.includes(targetId) ? prev : [...prev, targetId]
        );
        if (!wasReady && calledIdsRef.current.includes(targetId)) {
          triggerDynamicIsland(
            `${matchedStudent.full_name} Siap Uji`,
            `Konfirmasi Angkat Tangan diterima untuk ${getPosHumanTitle(
              activePosRef.current
            )}.`,
            "success"
          );
        }
      } else if (
        String(newMetricRow.field_status || "").toUpperCase() === "NORMAL" ||
        String(newMetricRow.field_status || "").toUpperCase() === "MEDIS_TUNDA"
      ) {
        setReadyIds((prev) => prev.filter((id) => id !== targetId));
      }

      setStudents((prevStudents) =>
        prevStudents.map((st) =>
          st.student_id === targetId
            ? {
                ...st,
                metrics: { ...(st.metrics || {}), ...newMetricRow },
              }
            : st
        )
      );

      if (!dirtyIdsRef.current.has(targetId)) {
        setInputs((prev) => ({
          ...prev,
          [targetId]: {
            weight_kg:
              newMetricRow.weight_kg && Number(newMetricRow.weight_kg) > 0
                ? newMetricRow.weight_kg
                : prev[targetId]?.weight_kg ?? "",
            height_cm:
              newMetricRow.height_cm && Number(newMetricRow.height_cm) > 0
                ? newMetricRow.height_cm
                : prev[targetId]?.height_cm ?? "",
            run_60m_sec:
              newMetricRow.run_60m_sec ?? prev[targetId]?.run_60m_sec ?? "",
            pull_up_count:
              newMetricRow.pull_up_count ?? prev[targetId]?.pull_up_count ?? "",
            bent_arm_hang_sec:
              newMetricRow.bent_arm_hang_sec ??
              prev[targetId]?.bent_arm_hang_sec ??
              "",
            sit_up_count:
              newMetricRow.sit_up_count ?? prev[targetId]?.sit_up_count ?? "",
            vertical_jump_cm:
              newMetricRow.vertical_jump_cm ??
              prev[targetId]?.vertical_jump_cm ??
              "",
            endurance_run_min_sec:
              newMetricRow.endurance_run_min_sec ??
              prev[targetId]?.endurance_run_min_sec ??
              "",
          },
        }));
      }
    },
    [isFieldStatusReadyForPos, triggerDynamicIsland]
  );

  function isPosDone(m: Record<string, any> | undefined, pos: PosType): boolean {
    if (!m) return false;
    if (pos === "RUN_60M") return m.run_60m_score != null && m.run_60m_score > 0;
    if (pos === "PULL_UP") {
      return m.pull_up_hang_score != null && m.pull_up_hang_score > 0;
    }
    if (pos === "SIT_UP") return m.sit_up_score != null && m.sit_up_score > 0;
    if (pos === "VERTICAL_JUMP") {
      return m.vertical_jump_score != null && m.vertical_jump_score > 0;
    }
    if (pos === "ENDURANCE") {
      return m.endurance_run_score != null && m.endurance_run_score > 0;
    }
    if (pos === "IMT") return m.calculated_bmi != null && m.calculated_bmi > 0;
    return false;
  }

  function isAllFiveTkjiDone(m: Record<string, any> | undefined): boolean {
    if (!m) return false;
    return Boolean(
      isPosDone(m, "RUN_60M") &&
        isPosDone(m, "PULL_UP") &&
        isPosDone(m, "SIT_UP") &&
        isPosDone(m, "VERTICAL_JUMP") &&
        isPosDone(m, "ENDURANCE")
    );
  }

  function isStudentAllComplete(m: Record<string, any> | undefined): boolean {
    if (!m) return false;
    return Boolean(isAllFiveTkjiDone(m) && isPosDone(m, "IMT"));
  }

  function countCompletedPos(m: Record<string, any> | undefined): number {
    if (!m) return 0;
    let c = 0;
    if (isPosDone(m, "RUN_60M")) c++;
    if (isPosDone(m, "PULL_UP")) c++;
    if (isPosDone(m, "SIT_UP")) c++;
    if (isPosDone(m, "VERTICAL_JUMP")) c++;
    if (isPosDone(m, "ENDURANCE")) c++;
    if (isPosDone(m, "IMT")) c++;
    return c;
  }

  function hasGpsRouteData(m: Record<string, any> | undefined): boolean {
    return extractGpsRouteTracks(m?.run_route_json).totalPointsCount > 0;
  }

  const loadStudioData = useCallback(
    async (classId: string, showSpinner: boolean) => {
      if (showSpinner) setIsLoading(true);
      try {
        await syncServerClock();

        const { data: sessionRow } = await supabase
          .from("live_sessions")
          .select("*")
          .eq("class_id", classId)
          .maybeSingle();

        let currentDetectedPos: PosType = activePosRef.current;

        if (sessionRow) {
          currentDetectedPos = (sessionRow.active_pos as PosType) || "RUN_60M";
          const restoredCmd =
            sessionRow.command === "OFFLINE"
              ? "STANDBY"
              : sessionRow.command || "STANDBY";

          if (sessionRow.command === "OFFLINE") {
            const { data: syncedRow } = await supabase.rpc(
              "set_live_session_state",
              {
                p_class_id: classId,
                p_active_pos: currentDetectedPos,
                p_command: "STANDBY",
                p_active_student_ids: [],
                p_reset_timer: true,
              }
            );
            applySessionRecord(
              (syncedRow as Record<string, any>) || {
                ...sessionRow,
                command: "STANDBY",
              }
            );
          } else {
            applySessionRecord({ ...sessionRow, command: restoredCmd });
            await supabase
              .from("live_sessions")
              .update({ updated_at: new Date().toISOString() })
              .eq("class_id", classId);
          }
        } else {
          const { data: createdRow } = await supabase.rpc(
            "set_live_session_state",
            {
              p_class_id: classId,
              p_active_pos: "RUN_60M",
              p_command: "STANDBY",
              p_active_student_ids: [],
              p_reset_timer: true,
            }
          );
          if (createdRow) applySessionRecord(createdRow as Record<string, any>);
        }

        const scRows = await fetchAllRows<any>(
          async (from, to) =>
            await supabase
              .from("student_classes")
              .select("student_id")
              .eq("class_id", classId)
              .range(from, to)
        );

        const studentIds: string[] = Array.from(
          new Set(scRows.map((r: any) => String(r.student_id || "")))
        ).filter(Boolean);

        if (studentIds.length === 0) {
          setStudents([]);
          setIsLoading(false);
          return;
        }

        const [profData, metData, evalScoreData, masterEvalRes] =
          await Promise.all([
            fetchAllRowsByIdChunks<any>(
              studentIds,
              async (chunk, from, to) =>
                await supabase
                  .from("user_profiles")
                  .select("id, full_name, email, gender, birth_date")
                  .in("id", chunk)
                  .range(from, to)
            ),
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
                    "student_id, evaluation_id, score, status, master_evaluations(type, title, grade_level)"
                  )
                  .in("student_id", chunk)
                  .range(from, to)
            ),
            supabase
              .from("master_evaluations")
              .select("id, type, title, grade_level")
              .eq("grade_level", 12),
          ]);

        if (masterEvalRes.error) throw masterEvalRes.error;

        const preEvalIdSet = new Set<string>();
        (masterEvalRes.data || []).forEach((ev: any) => {
          if (classifyEvaluationType(ev.type, ev.title) === "pretest") {
            preEvalIdSet.add(String(ev.id));
          }
        });

        const preTestDoneStudentIds = new Set<string>();
        evalScoreData.forEach((row: any) => {
          if (row.score === null || row.score === undefined) return;
          const evGrade = Number(row.master_evaluations?.grade_level || 0);
          if (evGrade > 0 && evGrade !== 12) return;

          const isPre =
            preEvalIdSet.has(String(row.evaluation_id || "")) ||
            (evGrade === 12 &&
              classifyEvaluationType(
                row.master_evaluations?.type,
                row.master_evaluations?.title
              ) === "pretest");

          if (isPre) {
            preTestDoneStudentIds.add(String(row.student_id));
          }
        });

        const latestMetrics: Record<string, Record<string, any>> = {};
        const detectedReadyIds: string[] = [];

        metData.forEach((m: any) => {
          const sId = String(m.student_id || "");
          if (sId && !latestMetrics[sId]) {
            latestMetrics[sId] = m;
            if (isFieldStatusReadyForPos(m.field_status, currentDetectedPos)) {
              detectedReadyIds.push(sId);
            }
          }
        });

        setReadyIds(Array.from(new Set(detectedReadyIds)));

        const mappedInputs: Record<string, StudentMetricInput> = {};
        const mergedStudents: StudentRow[] = profData.map((p: any) => {
          const pId = String(p.id);
          const m = latestMetrics[pId];
          const resolvedBirthDate = String(
            p.birth_date || m?.birth_date || "2009-05-15"
          );
          mappedInputs[pId] = {
            weight_kg:
              m?.weight_kg && Number(m.weight_kg) > 0 ? m.weight_kg : "",
            height_cm:
              m?.height_cm && Number(m.height_cm) > 0 ? m.height_cm : "",
            run_60m_sec: m?.run_60m_sec ?? "",
            pull_up_count: m?.pull_up_count ?? "",
            bent_arm_hang_sec: m?.bent_arm_hang_sec ?? "",
            sit_up_count: m?.sit_up_count ?? "",
            vertical_jump_cm: m?.vertical_jump_cm ?? "",
            endurance_run_min_sec: m?.endurance_run_min_sec ?? "",
          };
          return {
            student_id: pId,
            full_name: String(p.full_name || "Siswa"),
            email: String(p.email || ""),
            gender: String(p.gender || m?.gender || "L").toUpperCase(),
            birth_date: resolvedBirthDate,
            ageYears: calculateAgeYears(resolvedBirthDate),
            hasCompletedPreTest: preTestDoneStudentIds.has(pId),
            metrics: m,
          };
        });

        mergedStudents.sort((a, b) => a.full_name.localeCompare(b.full_name));
        setStudents(mergedStudents);

        setInputs((prevInputs) => {
          const nextInputs = { ...mappedInputs };
          dirtyIdsRef.current.forEach((dirtyId) => {
            if (prevInputs[dirtyId]) {
              nextInputs[dirtyId] = prevInputs[dirtyId];
            }
          });
          return nextInputs;
        });
      } catch {
        triggerDynamicIsland(
          "Gagal Memuat Studio Live",
          "Periksa koneksi internet lalu coba muat ulang.",
          "error"
        );
      } finally {
        setIsLoading(false);
      }
    },
    [
      syncServerClock,
      applySessionRecord,
      isFieldStatusReadyForPos,
      triggerDynamicIsland,
    ]
  );

  const scheduleDebouncedReload = useCallback(
    (classId: string) => {
      if (debounceReloadRef.current) {
        clearTimeout(debounceReloadRef.current);
      }
      debounceReloadRef.current = setTimeout(() => {
        loadStudioData(classId, false);
      }, 450);
    },
    [loadStudioData]
  );

  useEffect(() => {
    if (!selectedClass?.id) return;
    loadStudioData(selectedClass.id, true);

    const channel = supabase
      .channel(`guru_live_${selectedClass.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "student_physical_metrics",
        },
        (payload: any) => {
          if (payload?.new) {
            patchLocalStudentMetrics(payload.new);
          } else {
            scheduleDebouncedReload(selectedClass.id);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "live_sessions",
          filter: `class_id=eq.${selectedClass.id}`,
        },
        (payload: any) => {
          if (payload?.new) {
            applySessionRecord(payload.new);
          }
        }
      )
      .on(
        "broadcast",
        { event: "student_run_finished" },
        (payload: {
          payload?: {
            student_id?: string;
            student_name?: string;
            pos?: string;
            time_label?: string;
            score?: number;
            distance_m?: number;
          };
        }) => {
          const info = payload?.payload;
          if (!info?.student_id) return;

          const validStudent = studentsRef.current.find(
            (s) => s.student_id === info.student_id
          );
          if (!validStudent) return;

          const posName =
            info.pos === "RUN_60M" ? "Lari Cepat 60m" : "Lari Daya Tahan";
          const distLabel = info.distance_m
            ? ` · GPS ${Number(info.distance_m).toFixed(0)}m`
            : "";
          const msg = `${validStudent.full_name} selesai ${posName} (${info.time_label}${distLabel} · Skor ${info.score}/5)`;

          triggerDynamicIsland(
            `Finis GPS: ${validStudent.full_name}`,
            `${posName} — ${info.time_label} (Skor ${info.score}/5)`,
            "success"
          );
          setLiveFinishFeed((prev) => [
            {
              id: `${Date.now()}-${Math.random()}`,
              text: msg,
              time: new Date().toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              }),
            },
            ...prev.slice(0, 5),
          ]);

          scheduleDebouncedReload(selectedClass.id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [
    selectedClass?.id,
    loadStudioData,
    patchLocalStudentMetrics,
    applySessionRecord,
    scheduleDebouncedReload,
    triggerDynamicIsland,
  ]);

  function updateStudentInputField(
    studentId: string,
    field: keyof StudentMetricInput,
    value: string
  ) {
    setDirtyStudentIds((prev) => new Set(prev).add(studentId));
    setInputs((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        [field]: value,
      },
    }));
  }

  async function handleExitLiveStudio() {
    if (selectedClass?.id && commandRef.current !== "START") {
      try {
        await supabase.rpc("set_live_session_state", {
          p_class_id: selectedClass.id,
          p_active_pos: activePosRef.current,
          p_command: "OFFLINE",
          p_active_student_ids: [],
          p_reset_timer: true,
        });
      } catch {
        // Tetap keluar meski gagal mengirim status offline
      }
    }
    router.push("/guru");
  }

  function canStudentEnterPos(
    st: StudentRow,
    targetPos: PosType
  ): {
    allowed: boolean;
    reason?: string;
  } {
    if (!st.hasCompletedPreTest) {
      return {
        allowed: false,
        reason: `${st.full_name} belum menyelesaikan ujian Pre-Test Kelas XII.`,
      };
    }
    if (targetPos === "IMT" && !isAllFiveTkjiDone(st.metrics)) {
      return {
        allowed: false,
        reason: `${st.full_name} wajib menyelesaikan seluruh 5 Pos TKJI terlebih dahulu sebelum pengukuran IMT.`,
      };
    }
    return { allowed: true };
  }

  function handleRequestToggleWave(st: StudentRow) {
    const exists = calledIds.includes(st.student_id);
    if (exists) {
      const nextList = calledIds.filter((id) => id !== st.student_id);
      setReadyIds((prev) => prev.filter((id) => id !== st.student_id));
      broadcastSession(
        activePos,
        nextList.length === 0
          ? "STANDBY"
          : command === "START"
          ? "START"
          : command === "STOP"
          ? "STOP"
          : "READY",
        nextList,
        `${st.full_name} dikeluarkan dari gelombang aktif.`,
        nextList.length === 0
      );
      return;
    }

    const check = canStudentEnterPos(st, activePos);
    if (!check.allowed) {
      triggerDynamicIsland("Akses Pos Terkunci", check.reason, "error");
      return;
    }

    if (isPosDone(st.metrics, activePos) || isStudentAllComplete(st.metrics)) {
      setRemedialModalStudent(st);
      return;
    }

    const nextList = [...calledIds, st.student_id];
    broadcastSession(
      activePos,
      command === "START" ? "START" : "READY",
      nextList,
      `Undangan dikirim ke HP ${st.full_name}. Menunggu siswa Angkat Tangan.`,
      command !== "START"
    );
  }

  async function toggleManualHandRaise(st: StudentRow) {
    const isAlreadyReady = readyIds.includes(st.student_id);
    const targetFieldStatus = isAlreadyReady ? "NORMAL" : `SIAP_${activePos}`;

    if (isAlreadyReady) {
      setReadyIds((prev) => prev.filter((id) => id !== st.student_id));
    } else {
      setReadyIds((prev) => [...prev, st.student_id]);
    }

    const isMale = st.gender === "L" || st.gender.includes("PUTRA");
    try {
      if (st.metrics?.id) {
        await supabase
          .from("student_physical_metrics")
          .update({ field_status: targetFieldStatus })
          .eq("id", st.metrics.id);
      } else {
        await supabase.from("student_physical_metrics").insert({
          student_id: st.student_id,
          measurement_date: new Date().toISOString().slice(0, 10),
          gender: isMale ? "L" : "P",
          birth_date: st.birth_date || "2009-05-15",
          weight_kg: 0,
          height_cm: 0,
          field_status: targetFieldStatus,
        });
      }
      if (!isAlreadyReady) {
        triggerDynamicIsland(
          `${st.full_name} Dikonfirmasi Siap`,
          `Kunci penilaian ${getPosHumanTitle(activePos)} dibuka oleh Guru.`,
          "success"
        );
      }
    } catch {
      // Abaikan jika sinkronisasi field_status manual gagal sementara
    }
  }

  async function confirmActivateRemedial(st: StudentRow) {
    setRemedialModalStudent(null);
    if (st.metrics?.id) {
      const currentOriginal =
        st.metrics.original_tkji_score ?? st.metrics.total_tkji_score ?? null;
      const nextAttempt = (Number(st.metrics.attempt_count) || 1) + 1;
      await supabase
        .from("student_physical_metrics")
        .update({
          is_remedial: true,
          attempt_count: nextAttempt,
          original_tkji_score: currentOriginal,
          field_status: "REMEDIAL",
        })
        .eq("id", st.metrics.id);
    }
    setReadyIds((prev) => prev.filter((id) => id !== st.student_id));
    const nextList = [...new Set([...calledIds, st.student_id])];
    await broadcastSession(
      activePos,
      "READY",
      nextList,
      `Sesi ujian ulang dibuka untuk ${st.full_name}. Menunggu siswa Angkat Tangan.`,
      true
    );
    if (selectedClass?.id) loadStudioData(selectedClass.id, false);
  }

  async function handleFalseStartReset() {
    await broadcastSession(
      activePos,
      "READY",
      calledIds,
      "Stopwatch gelombang diatur ulang ke 00.0 di seluruh HP siswa.",
      true
    );
  }

  async function handleMarkMedicalSuspend(st: StudentRow) {
    const nextCalled = calledIds.filter((id) => id !== st.student_id);
    setReadyIds((prev) => prev.filter((id) => id !== st.student_id));
    await broadcastSession(
      activePos,
      nextCalled.length === 0 ? "STANDBY" : command,
      nextCalled,
      undefined,
      nextCalled.length === 0
    );

    const isMale = st.gender === "L" || st.gender.includes("PUTRA");
    if (st.metrics?.id) {
      await supabase
        .from("student_physical_metrics")
        .update({ field_status: "MEDIS_TUNDA" })
        .eq("id", st.metrics.id);
    } else {
      await supabase.from("student_physical_metrics").insert({
        student_id: st.student_id,
        measurement_date: new Date().toISOString().slice(0, 10),
        gender: isMale ? "L" : "P",
        birth_date: st.birth_date || "2009-05-15",
        weight_kg: 0,
        height_cm: 0,
        field_status: "MEDIS_TUNDA",
      });
    }
    triggerDynamicIsland(
      `Tunda Medis: ${st.full_name}`,
      "Nilai pos yang sudah dikerjakan tetap tersimpan aman.",
      "info"
    );
    if (selectedClass?.id) loadStudioData(selectedClass.id, false);
  }

  function getEligibleQueueForActivePos(): StudentRow[] {
    return students.filter((st) => {
      if (!st.hasCompletedPreTest) return false;
      if (st.metrics?.field_status === "MEDIS_TUNDA") return false;
      if (isPosDone(st.metrics, activePos)) return false;
      if (activePos === "IMT" && !isAllFiveTkjiDone(st.metrics)) {
        return false;
      }
      return true;
    });
  }

  function callNextWaveOfFive() {
    const eligibleList = getEligibleQueueForActivePos();
    const nextFiveIds = eligibleList.slice(0, 5).map((s) => s.student_id);

    if (nextFiveIds.length === 0) {
      const msg =
        activePos === "IMT"
          ? "Belum ada siswa yang menuntaskan 5 Pos TKJI untuk diukur IMT."
          : `Tidak ada siswa di antrean yang memenuhi syarat pada ${getPosHumanTitle(
              activePos
            )}.`;
      triggerDynamicIsland("Antrean Pos Kosong", msg, "error");
      return;
    }

    setReadyIds([]);
    broadcastSession(
      activePos,
      "READY",
      nextFiveIds,
      `Panggilan dikirim ke ${nextFiveIds.length} siswa untuk ${getPosHumanTitle(
        activePos
      )}.`,
      true
    );
  }

  function callAllUnfinishedOnCurrentPos() {
    const eligibleIds = getEligibleQueueForActivePos().map((s) => s.student_id);

    if (eligibleIds.length === 0) {
      const msg =
        activePos === "IMT"
          ? "Belum ada siswa yang menyelesaikan 5 Pos TKJI untuk Pos IMT."
          : `Tidak ada siswa yang memenuhi syarat pada ${getPosHumanTitle(
              activePos
            )}.`;
      triggerDynamicIsland("Antrean Pos Kosong", msg, "error");
      return;
    }

    setReadyIds([]);
    broadcastSession(
      activePos,
      "READY",
      eligibleIds,
      `Memanggil ${eligibleIds.length} siswa sekaligus pada ${getPosHumanTitle(
        activePos
      )}.`,
      true
    );
  }

  function formatRunMasterDisplay(): string {
    if (activePos === "RUN_60M") {
      const sec = (sessionElapsedMs / 1000).toFixed(1);
      return `${sec}s`;
    }
    const totalSec = Math.floor(sessionElapsedMs / 1000);
    const mm = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const ss = String(totalSec % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  const countdownSec = Math.max(0, 60 - Math.floor(sessionElapsedMs / 1000));

  async function handleCaptureRunnerFinishNow(st: StudentRow) {
    if (sessionElapsedMs <= 0) {
      triggerDynamicIsland(
        "Stopwatch Belum Berjalan",
        "Tekan Mulai terlebih dahulu sebelum mencatat waktu.",
        "error"
      );
      return;
    }
    const currentInput = inputs[st.student_id] || {};
    if (activePos === "RUN_60M") {
      const capturedSec = Math.max(
        5.0,
        Number((sessionElapsedMs / 1000).toFixed(1))
      );
      const override: StudentMetricInput = {
        ...currentInput,
        run_60m_sec: String(capturedSec),
      };
      updateStudentInputField(
        st.student_id,
        "run_60m_sec",
        String(capturedSec)
      );
      await handleSaveStudent(st, override);
    } else if (activePos === "ENDURANCE") {
      const totalSec = Math.max(60, Math.floor(sessionElapsedMs / 1000));
      const mm = String(Math.floor(totalSec / 60)).padStart(2, "0");
      const ss = String(totalSec % 60).padStart(2, "0");
      const formatted = `${mm}:${ss}`;
      const override: StudentMetricInput = {
        ...currentInput,
        endurance_run_min_sec: formatted,
      };
      updateStudentInputField(
        st.student_id,
        "endurance_run_min_sec",
        formatted
      );
      await handleSaveStudent(st, override);
    }
  }

  function computeTkjiAndBmi(st: StudentRow, rawInput: StudentMetricInput) {
    const isMale = st.gender === "L" || st.gender.includes("PUTRA");
    const isYoungerGroup = st.ageYears <= 15;
    const m = st.metrics || {};

    const weight = Math.max(
      0,
      parseFloat(String(rawInput.weight_kg ?? m.weight_kg ?? 0)) || 0
    );
    const height = Math.max(
      0,
      parseFloat(String(rawInput.height_cm ?? m.height_cm ?? 0)) || 0
    );
    let bmi = m.calculated_bmi ?? null;
    let bmiCategory = m.bmi_category ?? null;

    if (weight > 0 && height > 0) {
      const hm = height / 100.0;
      bmi = parseFloat((weight / (hm * hm)).toFixed(2));
      if (bmi < 17.0) bmiCategory = "Sangat Kurus";
      else if (bmi < 18.5) bmiCategory = "Kurus";
      else if (bmi <= 24.9) bmiCategory = "Normal";
      else if (bmi <= 29.9) bmiCategory = "Overweight";
      else bmiCategory = "Obesitas";
    }

    const run60 = Math.max(
      0,
      parseFloat(String(rawInput.run_60m_sec ?? m.run_60m_sec ?? 0)) || 0
    );
    let s1 = Number(m.run_60m_score) || 0;
    if (run60 > 0) {
      if (isMale) {
        s1 = isYoungerGroup
          ? run60 <= 7.7
            ? 5
            : run60 <= 8.7
            ? 4
            : run60 <= 9.9
            ? 3
            : run60 <= 11.1
            ? 2
            : 1
          : run60 <= 7.2
          ? 5
          : run60 <= 8.3
          ? 4
          : run60 <= 9.6
          ? 3
          : run60 <= 11.0
          ? 2
          : 1;
      } else {
        s1 = isYoungerGroup
          ? run60 <= 8.6
            ? 5
            : run60 <= 9.8
            ? 4
            : run60 <= 11.5
            ? 3
            : run60 <= 13.4
            ? 2
            : 1
          : run60 <= 8.4
          ? 5
          : run60 <= 9.8
          ? 4
          : run60 <= 11.4
          ? 3
          : run60 <= 13.4
          ? 2
          : 1;
      }
    }

    let s2 = Number(m.pull_up_hang_score) || 0;
    if (
      isMale &&
      rawInput.pull_up_count !== "" &&
      rawInput.pull_up_count !== undefined
    ) {
      const pu = Math.max(0, parseInt(String(rawInput.pull_up_count), 10));
      if (!isNaN(pu)) {
        s2 = isYoungerGroup
          ? pu >= 16
            ? 5
            : pu >= 11
            ? 4
            : pu >= 6
            ? 3
            : pu >= 2
            ? 2
            : 1
          : pu >= 19
          ? 5
          : pu >= 14
          ? 4
          : pu >= 9
          ? 3
          : pu >= 5
          ? 2
          : 1;
      }
    } else if (
      !isMale &&
      rawInput.bent_arm_hang_sec !== "" &&
      rawInput.bent_arm_hang_sec !== undefined
    ) {
      const bah = Math.max(0, parseInt(String(rawInput.bent_arm_hang_sec), 10));
      if (!isNaN(bah)) {
        s2 = bah >= 41 ? 5 : bah >= 22 ? 4 : bah >= 10 ? 3 : bah >= 3 ? 2 : 1;
      }
    }

    let s3 = Number(m.sit_up_score) || 0;
    if (rawInput.sit_up_count !== "" && rawInput.sit_up_count !== undefined) {
      const su = Math.max(0, parseInt(String(rawInput.sit_up_count), 10));
      if (!isNaN(su)) {
        if (isMale) {
          s3 = isYoungerGroup
            ? su >= 38
              ? 5
              : su >= 28
              ? 4
              : su >= 19
              ? 3
              : su >= 8
              ? 2
              : 1
            : su >= 41
            ? 5
            : su >= 30
            ? 4
            : su >= 21
            ? 3
            : su >= 10
            ? 2
            : 1;
        } else {
          s3 = su >= 28 ? 5 : su >= 20 ? 4 : su >= 10 ? 3 : su >= 3 ? 2 : 1;
        }
      }
    }

    let s4 = Number(m.vertical_jump_score) || 0;
    if (
      rawInput.vertical_jump_cm !== "" &&
      rawInput.vertical_jump_cm !== undefined
    ) {
      const vj = Math.max(0, parseInt(String(rawInput.vertical_jump_cm), 10));
      if (!isNaN(vj)) {
        if (isMale) {
          s4 = isYoungerGroup
            ? vj >= 66
              ? 5
              : vj >= 53
              ? 4
              : vj >= 42
              ? 3
              : vj >= 31
              ? 2
              : 1
            : vj >= 73
            ? 5
            : vj >= 60
            ? 4
            : vj >= 50
            ? 3
            : vj >= 39
            ? 2
            : 1;
        } else {
          s4 = vj >= 50 ? 5 : vj >= 39 ? 4 : vj >= 31 ? 3 : vj >= 23 ? 2 : 1;
        }
      }
    }

    let s5 = Number(m.endurance_run_score) || 0;
    const rawEndStr = String(
      rawInput.endurance_run_min_sec || m.endurance_run_min_sec || ""
    ).trim();
    const normalizedEndStr = rawEndStr.replace(".", ":");
    if (normalizedEndStr.includes(":")) {
      const parts = normalizedEndStr.split(":");
      const totalSec =
        (Math.max(0, parseInt(parts[0], 10)) || 0) * 60 +
        (Math.max(0, parseInt(parts[1], 10)) || 0);
      if (totalSec > 0) {
        if (isMale) {
          s5 =
            totalSec <= 194
              ? 5
              : totalSec <= 265
              ? 4
              : totalSec <= 312
              ? 3
              : totalSec <= 393
              ? 2
              : 1;
        } else {
          s5 =
            totalSec <= 232
              ? 5
              : totalSec <= 296
              ? 4
              : totalSec <= 358
              ? 3
              : totalSec <= 443
              ? 2
              : 1;
        }
      }
    }

    const totalTkji = s1 + s2 + s3 + s4 + s5;
    const allFiveTkjiComplete = Boolean(
      s1 > 0 && s2 > 0 && s3 > 0 && s4 > 0 && s5 > 0
    );
    const tkjiCategory = !allFiveTkjiComplete
      ? m.tkji_category ?? null
      : totalTkji >= 22
      ? "Baik Sekali"
      : totalTkji >= 18
      ? "Baik"
      : totalTkji >= 14
      ? "Sedang"
      : totalTkji >= 10
      ? "Kurang"
      : "Kurang Sekali";

    const allSixComplete = Boolean(allFiveTkjiComplete && bmi != null);

    return {
      weight: weight || m.weight_kg || 0,
      height: height || m.height_cm || 0,
      bmi,
      bmiCategory,
      s1,
      s2,
      s3,
      s4,
      s5,
      endStr: normalizedEndStr || null,
      totalTkji: totalTkji > 0 ? totalTkji : null,
      tkjiCategory,
      allFiveTkjiComplete,
      allSixComplete,
    };
  }

  async function handleSaveStudent(
    st: StudentRow,
    overrideInput?: StudentMetricInput
  ) {
    if (calledIds.includes(st.student_id) && !readyIds.includes(st.student_id)) {
      triggerDynamicIsland(
        "Siswa Belum Angkat Tangan",
        `${st.full_name} wajib menekan Angkat Tangan di HP (atau klik Buka Manual).`,
        "error"
      );
      return;
    }

    if (activePos === "IMT" && !isAllFiveTkjiDone(st.metrics)) {
      triggerDynamicIsland(
        "Pos IMT Terkunci",
        `${st.full_name} wajib menyelesaikan 5 Pos TKJI terlebih dahulu.`,
        "error"
      );
      return;
    }

    setSavingId(st.student_id);
    const raw = overrideInput || inputs[st.student_id] || {};
    const calc = computeTkjiAndBmi(st, raw);
    const isMale = st.gender === "L" || st.gender.includes("PUTRA");

    const payload: Record<string, unknown> = {
      student_id: st.student_id,
      measurement_date:
        st.metrics?.measurement_date || new Date().toISOString().slice(0, 10),
      gender: isMale ? "L" : "P",
      birth_date: st.birth_date || st.metrics?.birth_date || "2009-05-15",
      weight_kg: calc.weight,
      height_cm: calc.height,
      calculated_bmi: calc.bmi,
      bmi_category: calc.bmiCategory,
      run_60m_sec:
        raw.run_60m_sec !== "" && raw.run_60m_sec !== undefined
          ? parseFloat(String(raw.run_60m_sec))
          : st.metrics?.run_60m_sec ?? null,
      run_60m_score: calc.s1 || null,
      pull_up_count:
        isMale && raw.pull_up_count !== "" && raw.pull_up_count !== undefined
          ? parseInt(String(raw.pull_up_count), 10)
          : st.metrics?.pull_up_count ?? null,
      bent_arm_hang_sec:
        !isMale &&
        raw.bent_arm_hang_sec !== "" &&
        raw.bent_arm_hang_sec !== undefined
          ? parseInt(String(raw.bent_arm_hang_sec), 10)
          : st.metrics?.bent_arm_hang_sec ?? null,
      pull_up_hang_score: calc.s2 || null,
      sit_up_count:
        raw.sit_up_count !== "" && raw.sit_up_count !== undefined
          ? parseInt(String(raw.sit_up_count), 10)
          : st.metrics?.sit_up_count ?? null,
      sit_up_score: calc.s3 || null,
      vertical_jump_cm:
        raw.vertical_jump_cm !== "" && raw.vertical_jump_cm !== undefined
          ? parseInt(String(raw.vertical_jump_cm), 10)
          : st.metrics?.vertical_jump_cm ?? null,
      vertical_jump_score: calc.s4 || null,
      endurance_run_min_sec: calc.endStr,
      endurance_run_score: calc.s5 || null,
      total_tkji_score: calc.totalTkji,
      tkji_category: calc.tkjiCategory,
      field_status: calc.allSixComplete
        ? "NORMAL"
        : st.metrics?.is_remedial
        ? "REMEDIAL"
        : "NORMAL",
    };

    const { data: savedRow, error } = st.metrics?.id
      ? await supabase
          .from("student_physical_metrics")
          .update(payload)
          .eq("id", st.metrics.id)
          .select("*")
          .limit(1)
          .maybeSingle()
      : await supabase
          .from("student_physical_metrics")
          .insert(payload)
          .select("*")
          .maybeSingle();

    if (error) {
      triggerDynamicIsland(
        `Gagal Menyimpan ${st.full_name}`,
        error.message || "Periksa koneksi internet lalu coba lagi.",
        "error"
      );
    } else {
      setDirtyStudentIds((prev) => {
        const next = new Set(prev);
        next.delete(st.student_id);
        return next;
      });
      setReadyIds((prev) => prev.filter((id) => id !== st.student_id));

      if (savedRow) {
        patchLocalStudentMetrics(savedRow as Record<string, any>);
      }

      const remainingWave = calledIds.filter((id) => id !== st.student_id);
      await broadcastSession(
        activePos,
        remainingWave.length === 0 ? "STANDBY" : command,
        remainingWave,
        undefined,
        remainingWave.length === 0
      );

      if (calc.allSixComplete) {
        const statusLabel = st.metrics?.is_remedial
          ? `Remedial #${st.metrics?.attempt_count || 2} (Awal: ${
              st.metrics?.original_tkji_score ?? "-"
            })`
          : "Tuntas Murni";
        const msg = `Seluruh 6 Pos ${st.full_name} Selesai. TKJI: ${calc.totalTkji}/25 (${calc.tkjiCategory} · ${statusLabel}) & IMT: ${calc.bmi} (${calc.bmiCategory}) langsung tampil di HP siswa.`;
        setCelebrationBanner(msg);
        triggerDynamicIsland(
          `Tuntas 6 Pos: ${st.full_name}`,
          `TKJI ${calc.totalTkji}/25 (${calc.tkjiCategory}) · IMT ${calc.bmi}`,
          "success"
        );
      } else {
        triggerDynamicIsland(
          `Nilai ${getPosHumanTitle(activePos)} Tersimpan`,
          `${st.full_name} telah dikeluarkan dari gelombang aktif.`,
          "success"
        );
      }
    }
    setSavingId(null);
  }

  const handleExportCSV = () => {
    if (students.length === 0) {
      triggerDynamicIsland(
        "Data Kosong",
        "Tidak ada data siswa untuk diunduh.",
        "error"
      );
      return;
    }
    const safeName = cleanDisplayClassName(selectedClass?.name).replace(
      /[^a-zA-Z0-9]/g,
      "_"
    );
    downloadCsvFile(
      `Rekap_TKJI_${safeName || "Kelas"}_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`,
      [
        [
          "Nama Siswa",
          "L/P",
          "Usia (Thn)",
          "Lari 60m (dtk)",
          "Skor Lari 60m",
          "Gantung (rep/dtk)",
          "Skor Gantung",
          "Sit-Up (rep)",
          "Skor Sit-Up",
          "Loncat Tegak (cm)",
          "Skor Loncat",
          "Lari Jauh (mm:ss)",
          "Skor Lari Jauh",
          "Total Skor TKJI",
          "Kategori TKJI",
          "Berat (kg)",
          "Tinggi (cm)",
          "IMT",
          "Kategori IMT",
          "Titik GPS",
          "Status Lapangan",
        ],
        ...students.map((st) => {
          const m = st.metrics || {};
          const isMale = st.gender === "L" || st.gender.includes("PUTRA");
          const gpsPoints = extractGpsRouteTracks(
            m.run_route_json
          ).totalPointsCount;
          return [
            st.full_name,
            isMale ? "L" : "P",
            st.ageYears,
            m.run_60m_sec ?? "-",
            m.run_60m_score ?? "-",
            isMale ? m.pull_up_count ?? "-" : m.bent_arm_hang_sec ?? "-",
            m.pull_up_hang_score ?? "-",
            m.sit_up_count ?? "-",
            m.sit_up_score ?? "-",
            m.vertical_jump_cm ?? "-",
            m.vertical_jump_score ?? "-",
            m.endurance_run_min_sec || "-",
            m.endurance_run_score ?? "-",
            m.total_tkji_score ?? "-",
            m.tkji_category || "-",
            m.weight_kg ?? "-",
            m.height_cm ?? "-",
            m.calculated_bmi ?? "-",
            m.bmi_category || "-",
            gpsPoints,
            m.field_status === "MEDIS_TUNDA" ? "Tunda Medis" : "Normal",
          ];
        }),
      ]
    );
    triggerDynamicIsland(
      "Rekap TKJI & IMT Diunduh",
      `Berkas kelas ${cleanDisplayClassName(
        selectedClass?.name
      )} siap dibuka di Excel.`,
      "success"
    );
  };

  const openRouteInspector = (st: StudentRow) => {
    const parsed = extractGpsRouteTracks(st.metrics?.run_route_json);
    setRouteInspectTab(
      parsed.enduranceRun.length >= 2 ? "endurance" : "sprint"
    );
    setRouteInspectStudent(st);
  };

  const inspectedRouteTelemetry = useMemo(() => {
    if (!routeInspectStudent) return null;
    const parsed = extractGpsRouteTracks(
      routeInspectStudent.metrics?.run_route_json
    );
    const pts =
      routeInspectTab === "endurance" ? parsed.enduranceRun : parsed.sprint60m;

    let totalDistanceM = 0;
    for (let i = 1; i < pts.length; i++) {
      totalDistanceM += haversineMeters(
        pts[i - 1].lat,
        pts[i - 1].lng,
        pts[i].lat,
        pts[i].lng
      );
    }

    let svgPath = "";
    let svgCircles: { x: number; y: number; idx: number }[] = [];

    if (pts.length >= 2) {
      const lats = pts.map((p) => p.lat);
      const lngs = pts.map((p) => p.lng);
      const minLat = Math.min(...lats);
      const maxLat = Math.max(...lats);
      const minLng = Math.min(...lngs);
      const maxLng = Math.max(...lngs);

      const latSpan = Math.max(0.00005, maxLat - minLat);
      const lngSpan = Math.max(0.00005, maxLng - minLng);

      svgCircles = pts.map((p, idx) => {
        const x = 28 + ((p.lng - minLng) / lngSpan) * 304;
        const y = 172 - ((p.lat - minLat) / latSpan) * 144;
        return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), idx };
      });

      svgPath = svgCircles
        .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x} ${c.y}`)
        .join(" ");
    }

    return {
      sprintCount: parsed.sprint60m.length,
      enduranceCount: parsed.enduranceRun.length,
      pointCount: pts.length,
      totalDistanceM: Number(totalDistanceM.toFixed(1)),
      svgPath,
      svgCircles,
    };
  }, [routeInspectStudent, routeInspectTab]);

  const classAvgTkji = useMemo(() => {
    const scored = students.filter(
      (s) => (Number(s.metrics?.total_tkji_score) || 0) > 0
    );
    if (scored.length === 0) return 0;
    const sum = scored.reduce(
      (acc, s) => acc + (Number(s.metrics?.total_tkji_score) || 0),
      0
    );
    return Number((sum / scored.length).toFixed(1));
  }, [students]);

  const currentPosDoneCount = useMemo(() => {
    return students.filter((s) => isPosDone(s.metrics, activePos)).length;
  }, [students, activePos]);

  const currentPosCompletionPct = useMemo(() => {
    if (students.length === 0) return 0;
    return Math.round((currentPosDoneCount / students.length) * 100);
  }, [currentPosDoneCount, students.length]);

  const animatedCompletionPct = useAnimatedNumber(
    currentPosCompletionPct,
    540,
    0
  );
  const animatedAvgTkji = useAnimatedNumber(classAvgTkji, 540, 1);

  if (!mounted) return null;

  const activePosMeta = getPosMeta(activePos);
  const hasActiveWave = calledIds.length > 0;
  const calledReadyIds = calledIds.filter((id) => readyIds.includes(id));
  const calledReadyCount = calledReadyIds.length;
  const eligibleUnfinishedCount = getEligibleQueueForActivePos().length;

  const calledStudentsList = students.filter((s) =>
    calledIds.includes(s.student_id)
  );
  const queueStudentsList = students.filter((s) => {
    if (calledIds.includes(s.student_id) || isStudentAllComplete(s.metrics)) {
      return false;
    }
    if (!queueSearch.trim()) return true;
    return s.full_name.toLowerCase().includes(queueSearch.toLowerCase());
  });
  const completedStudentsList = students.filter(
    (s) =>
      !calledIds.includes(s.student_id) && isStudentAllComplete(s.metrics)
  );

  const selectedClassClean = selectedClass
    ? cleanDisplayClassName(selectedClass.name)
    : "";
  const selectedClassYear = selectedClass
    ? extractClassYearLabel(selectedClass, academicRules.default_academic_year)
    : "";

  const isTimedRunning = isTimedManualPos && command === "START";
  const isTimedPaused =
    isTimedManualPos && command === "STOP" && pausedElapsedMs > 0;

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let timerProgressPct = 0;
  if (isRunPos) {
    const targetSec = activePos === "RUN_60M" ? 12 : 300;
    timerProgressPct = Math.min(
      100,
      (sessionElapsedMs / 1000 / targetSec) * 100
    );
  } else if (isTimedManualPos) {
    timerProgressPct = Math.min(100, (sessionElapsedMs / 60000) * 100);
  } else {
    timerProgressPct = currentPosCompletionPct;
  }
  const timerDashOffset =
    circumference -
    (Math.min(100, Math.max(0, timerProgressPct)) / 100) * circumference;

  const isRealtimeTicking =
    (isRunPos || isTimedManualPos) && command === "START";

  const renderStudentRow = (
    st: StudentRow,
    idx: number,
    zone: "CALLED" | "QUEUE" | "COMPLETED"
  ) => {
    const isCalled = zone === "CALLED";
    const isReadyHandRaised = readyIds.includes(st.student_id);
    const isLockedByActiveWave = hasActiveWave && !isCalled;
    const isLockedByUnraisedHand = isCalled && !isReadyHandRaised;
    const isMale = st.gender === "L" || st.gender.includes("PUTRA");
    const inp = inputs[st.student_id] || {};
    const m = st.metrics || {};
    const doneCount = countCompletedPos(m);
    const allFiveTkji = isAllFiveTkjiDone(m);
    const allComplete = isStudentAllComplete(m);
    const isRemedial = Boolean(m.is_remedial);
    const isMedis = m.field_status === "MEDIS_TUNDA";
    const isImtLockedForStudent = activePos === "IMT" && !allFiveTkji;
    const hasRoute = hasGpsRouteData(m);

    const isCurrentPosDone = isPosDone(m, activePos) || allComplete;
    const statusClass = isCalled
      ? "edufit-status-active"
      : isCurrentPosDone
      ? "edufit-status-completed"
      : doneCount > 0
      ? "edufit-status-partial"
      : "edufit-status-queue";

    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.28, ease: MOBILE_FLUID_EASE }}
        key={st.student_id}
        className={`p-4 min-[375px]:p-5 sm:p-6 transition-colors duration-300 ${
          isLockedByActiveWave ? "opacity-45" : ""
        } ${statusClass}`}
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 sm:gap-5">
          <div className="flex flex-col sm:flex-row sm:items-start gap-3.5 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => handleRequestToggleWave(st)}
              className={`h-11 px-5 rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition-all shrink-0 w-full sm:w-fit cursor-pointer edufit-tactile ${
                !st.hasCompletedPreTest || isImtLockedForStudent
                  ? "edufit-surface-subtle opacity-60"
                  : isCalled
                  ? "badge-tint-rose"
                  : isCurrentPosDone
                  ? "badge-tint-emerald"
                  : "telemetry-bar-primary"
              }`}
            >
              {!st.hasCompletedPreTest ? (
                <>
                  <Lock size={14} /> Belum Pre-Test
                </>
              ) : isImtLockedForStudent ? (
                <>
                  <Lock size={14} /> Wajib 5 Pos
                </>
              ) : (
                <>
                  <UserCheck size={15} />
                  {isCalled
                    ? "Keluarkan"
                    : isCurrentPosDone
                    ? "Uji Ulang?"
                    : `Panggil #${idx + 1}`}
                </>
              )}
            </button>

            <div className="space-y-2.5 min-w-0 flex-1">
              <div className="text-lg sm:text-xl font-medium tracking-tight flex flex-wrap items-center gap-2">
                <span className="font-semibold break-words">
                  {st.full_name}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold edufit-tabular ${
                    isMale ? "badge-tint-sky" : "badge-tint-rose"
                  }`}
                >
                  {isMale ? "L" : "P"} · {st.ageYears}th
                </span>

                {isCalled && (
                  <span
                    className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${activePosMeta.badgeClass}`}
                  >
                    Sedang Ujian
                  </span>
                )}

                {!isCalled && isCurrentPosDone && (
                  <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold badge-tint-emerald inline-flex items-center gap-1">
                    <CheckCircle2 size={13} /> Selesai{" "}
                    {getPosHumanTitle(activePos)}
                  </span>
                )}

                {isCalled && (
                  <button
                    type="button"
                    onClick={() => toggleManualHandRaise(st)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all edufit-tactile ${
                      isReadyHandRaised
                        ? "badge-tint-emerald"
                        : "badge-tint-amber"
                    }`}
                    title="Ketuk bila siswa hadir tanpa HP untuk membuka kunci penilaian manual"
                  >
                    <Hand size={13} className="shrink-0" />
                    <span>
                      {isReadyHandRaised
                        ? isRunPos
                          ? "Siap & GPS Terkunci"
                          : "Siap Uji (Terbuka)"
                        : "Belum Siap (Buka Manual)"}
                    </span>
                  </button>
                )}

                {isMedis ? (
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg badge-tint-rose">
                    Tunda Medis ({doneCount}/6)
                  </span>
                ) : allComplete ? (
                  isRemedial ? (
                    <span className="text-xs font-semibold edufit-tabular px-2.5 py-0.5 rounded-lg badge-tint-amber">
                      Ulang #{m.attempt_count || 2} (Awal:{" "}
                      {m.original_tkji_score ?? "-"})
                    </span>
                  ) : (
                    <span className="text-xs sm:text-sm font-semibold text-emerald-accent inline-flex items-center gap-1">
                      <CheckCircle2 size={14} /> Tuntas 6 Pos
                    </span>
                  )
                ) : (
                  <span
                    className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold edufit-tabular ${
                      doneCount > 0
                        ? "badge-tint-violet"
                        : "edufit-surface-subtle opacity-75"
                    }`}
                  >
                    {doneCount}/6 Pos
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {POS_ITEMS.map((p) => {
                  const done = isPosDone(m, p.code);
                  const isCurrentActivePos = p.code === activePos;
                  return (
                    <span
                      key={p.code}
                      className={`text-xs edufit-tabular px-2.5 py-0.5 rounded-lg font-semibold transition-all ${
                        done
                          ? p.badgeClass
                          : isCurrentActivePos
                          ? `${p.badgeClass} ring-1 ring-current`
                          : "edufit-surface-subtle opacity-55"
                      }`}
                    >
                      {p.shortLabel}:{" "}
                      {done ? "OK" : isCurrentActivePos ? "Aktif" : "—"}
                    </span>
                  );
                })}
                <span className="text-xs sm:text-sm opacity-85">
                  TKJI:{" "}
                  <strong className="text-role-accent edufit-tabular">
                    {m.total_tkji_score ?? 0}/25 ({m.tkji_category ?? "Belum"})
                  </strong>
                </span>
                {(hasRoute || m.run_60m_sec || m.endurance_run_min_sec) && (
                  <button
                    type="button"
                    onClick={() => openRouteInspector(st)}
                    className="text-xs font-semibold px-3 py-1 rounded-full inline-flex items-center gap-1 cursor-pointer badge-tint-sky edufit-tactile"
                    title="Lihat Peta Lintasan GPS Lari Siswa"
                  >
                    <Navigation size={12} />
                    {hasRoute ? "Jejak GPS" : "Catatan Lari"}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* KONTROL INPUT NILAI PER POS — AMAN DI 320PX */}
          {isLockedByActiveWave ? (
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium opacity-65 px-4 py-2.5 rounded-full border border-dashed border-hairline shrink-0">
              <Lock size={14} className="shrink-0" />
              <span>Panggil ke Gelombang Dahulu</span>
            </div>
          ) : isImtLockedForStudent ? (
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-full badge-tint-amber shrink-0">
              <Lock size={14} className="shrink-0" />
              <span>Wajib Selesai 5 Pos TKJI</span>
            </div>
          ) : isLockedByUnraisedHand ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
              <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-full badge-tint-amber">
                <Lock size={14} className="shrink-0" />
                <span>Menunggu Siswa Angkat Tangan</span>
              </div>
              <button
                type="button"
                onClick={() => toggleManualHandRaise(st)}
                className="h-11 px-5 rounded-full text-sm font-semibold cursor-pointer edufit-card-primary !rounded-full edufit-tactile"
              >
                Buka Manual
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full xl:w-auto">
              {activePos === "IMT" && (
                <div className="grid grid-cols-2 gap-2.5 w-full sm:w-auto">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="10"
                    max="250"
                    placeholder="Berat (kg)"
                    value={inp.weight_kg ?? ""}
                    onChange={(e) =>
                      updateStudentInputField(
                        st.student_id,
                        "weight_kg",
                        e.target.value
                      )
                    }
                    className="w-full sm:w-32 h-11 px-3 rounded-[14px] text-sm sm:text-base edufit-tabular font-semibold text-center focus:outline-none edufit-card-primary !rounded-[14px]"
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="50"
                    max="250"
                    placeholder="Tinggi (cm)"
                    value={inp.height_cm ?? ""}
                    onChange={(e) =>
                      updateStudentInputField(
                        st.student_id,
                        "height_cm",
                        e.target.value
                      )
                    }
                    className="w-full sm:w-32 h-11 px-3 rounded-[14px] text-sm sm:text-base edufit-tabular font-semibold text-center focus:outline-none edufit-card-primary !rounded-[14px]"
                  />
                </div>
              )}

              {activePos === "RUN_60M" && (
                <>
                  <span
                    className={`text-xs sm:text-sm edufit-tabular font-semibold px-3 py-2.5 rounded-xl ${activePosMeta.badgeClass}`}
                  >
                    GPS: {m.run_60m_sec ? `${m.run_60m_sec}s` : "Siap"} (
                    {m.run_60m_score ?? "—"}/5)
                  </span>
                  {isCalled && command === "START" && (
                    <button
                      type="button"
                      onClick={() => handleCaptureRunnerFinishNow(st)}
                      className="h-11 px-4 rounded-full text-xs sm:text-sm edufit-tabular font-semibold flex items-center gap-1.5 cursor-pointer btn-role-primary edufit-tactile"
                      title="Catat waktu dari stopwatch guru jika GPS HP siswa terkendala"
                    >
                      <Flag size={14} /> Catat ({formatRunMasterDisplay()})
                    </button>
                  )}
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="4"
                    max="60"
                    placeholder="Manual (dtk)"
                    value={inp.run_60m_sec ?? ""}
                    onChange={(e) =>
                      updateStudentInputField(
                        st.student_id,
                        "run_60m_sec",
                        e.target.value
                      )
                    }
                    className="flex-1 min-w-[116px] sm:flex-none sm:w-36 h-11 px-3 rounded-[14px] text-sm sm:text-base edufit-tabular font-semibold text-center focus:outline-none edufit-card-primary !rounded-[14px]"
                  />
                </>
              )}

              {activePos === "PULL_UP" && (
                <>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="200"
                    placeholder={isMale ? "Repetisi" : "Detik Siku"}
                    value={
                      isMale
                        ? inp.pull_up_count ?? ""
                        : inp.bent_arm_hang_sec ?? ""
                    }
                    onChange={(e) =>
                      updateStudentInputField(
                        st.student_id,
                        isMale ? "pull_up_count" : "bent_arm_hang_sec",
                        e.target.value
                      )
                    }
                    className="flex-1 min-w-[116px] sm:flex-none sm:w-36 h-11 px-3 rounded-[14px] text-sm sm:text-base edufit-tabular font-semibold text-center focus:outline-none edufit-card-primary !rounded-[14px]"
                  />
                  <span
                    className={`text-xs sm:text-sm edufit-tabular font-semibold px-3 py-2.5 rounded-xl ${activePosMeta.badgeClass}`}
                  >
                    Skor: {m.pull_up_hang_score ?? "—"}/5
                  </span>
                </>
              )}

              {activePos === "SIT_UP" && (
                <>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="200"
                    placeholder="Repetisi"
                    value={inp.sit_up_count ?? ""}
                    onChange={(e) =>
                      updateStudentInputField(
                        st.student_id,
                        "sit_up_count",
                        e.target.value
                      )
                    }
                    className="flex-1 min-w-[116px] sm:flex-none sm:w-36 h-11 px-3 rounded-[14px] text-sm sm:text-base edufit-tabular font-semibold text-center focus:outline-none edufit-card-primary !rounded-[14px]"
                  />
                  <span
                    className={`text-xs sm:text-sm edufit-tabular font-semibold px-3 py-2.5 rounded-xl ${activePosMeta.badgeClass}`}
                  >
                    Skor: {m.sit_up_score ?? "—"}/5
                  </span>
                </>
              )}

              {activePos === "VERTICAL_JUMP" && (
                <>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="200"
                    placeholder="Selisih (cm)"
                    value={inp.vertical_jump_cm ?? ""}
                    onChange={(e) =>
                      updateStudentInputField(
                        st.student_id,
                        "vertical_jump_cm",
                        e.target.value
                      )
                    }
                    className="flex-1 min-w-[116px] sm:flex-none sm:w-36 h-11 px-3 rounded-[14px] text-sm sm:text-base edufit-tabular font-semibold text-center focus:outline-none edufit-card-primary !rounded-[14px]"
                  />
                  <span
                    className={`text-xs sm:text-sm edufit-tabular font-semibold px-3 py-2.5 rounded-xl ${activePosMeta.badgeClass}`}
                  >
                    Skor: {m.vertical_jump_score ?? "—"}/5
                  </span>
                </>
              )}

              {activePos === "ENDURANCE" && (
                <>
                  <span
                    className={`text-xs sm:text-sm edufit-tabular font-semibold px-3 py-2.5 rounded-xl ${activePosMeta.badgeClass}`}
                  >
                    GPS: {m.endurance_run_min_sec ?? "Siap"} (
                    {m.endurance_run_score ?? "—"}/5)
                  </span>
                  {isCalled && command === "START" && (
                    <button
                      type="button"
                      onClick={() => handleCaptureRunnerFinishNow(st)}
                      className="h-11 px-4 rounded-full text-xs sm:text-sm edufit-tabular font-semibold flex items-center gap-1.5 cursor-pointer btn-role-primary edufit-tactile"
                    >
                      <Flag size={14} /> Catat ({formatRunMasterDisplay()})
                    </button>
                  )}
                  <input
                    type="text"
                    placeholder="mm:ss (04:15)"
                    value={inp.endurance_run_min_sec ?? ""}
                    onChange={(e) =>
                      updateStudentInputField(
                        st.student_id,
                        "endurance_run_min_sec",
                        e.target.value
                      )
                    }
                    className="flex-1 min-w-[116px] sm:flex-none sm:w-36 h-11 px-3 rounded-[14px] text-sm sm:text-base edufit-tabular font-semibold text-center focus:outline-none edufit-card-primary !rounded-[14px]"
                  />
                </>
              )}

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleSaveStudent(st)}
                  disabled={savingId === st.student_id}
                  className="flex-1 sm:flex-none h-11 px-6 rounded-full text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50 btn-role-primary edufit-tactile"
                >
                  <Save size={15} />
                  {savingId === st.student_id ? "Menyimpan..." : "Simpan"}
                </button>

                {isCalled && (
                  <button
                    type="button"
                    onClick={() => handleMarkMedicalSuspend(st)}
                    className="w-11 h-11 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose shrink-0 edufit-tactile"
                    title="Tandai Siswa Kram / Tunda Medis"
                  >
                    <HeartPulse size={17} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    );
  };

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
          ZONA 1: BAR AKSI STUDIO + HEADER & 3 KPI UTAMA
         ==================================================================== */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6 sm:gap-8 pb-7 sm:pb-9 mb-7 sm:mb-9 border-b border-hairline relative z-30"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-2 mb-5">
            <button
              type="button"
              onClick={handleExitLiveStudio}
              className="h-10 px-3.5 sm:px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer edufit-card-primary !rounded-full edufit-tactile"
            >
              <ArrowLeft size={15} /> Beranda
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="h-10 px-3.5 sm:px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer edufit-surface-subtle edufit-tactile"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 size={14} /> Normal
                </>
              ) : (
                <>
                  <Maximize2 size={14} /> Layar Penuh
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className="h-10 px-3.5 sm:px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer edufit-surface-subtle edufit-tactile"
              title="Ganti Mode Terang / Gelap"
            >
              {isDark ? (
                <>
                  <Sun size={15} className="text-role-accent" /> Gelap
                </>
              ) : (
                <>
                  <Moon size={15} className="text-role-accent" /> Terang
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="h-10 px-3.5 sm:px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer badge-tint-role edufit-tactile"
            >
              <Download size={14} /> CSV
            </button>

            <button
              type="button"
              onClick={() =>
                selectedClass && loadStudioData(selectedClass.id, true)
              }
              className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle edufit-tactile"
              title="Muat Ulang Data Kelas & Jam Server"
            >
              <RefreshCw
                size={15}
                className={isLoading ? "animate-spin" : ""}
              />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs sm:text-sm font-medium mb-3 opacity-85">
            <span
              className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${activePosMeta.badgeClass}`}
            >
              {activePosMeta.step} · {activePosMeta.shortLabel}
            </span>
            <span className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1.5 edufit-tabular">
              <Radio size={14} className="text-emerald-accent shrink-0" />
              <span>
                {selectedClass
                  ? `${selectedClassClean} (Kls ${selectedClass.grade_level} · ${selectedClassYear})`
                  : "Pengukuran Fisik Kelas XII"}
              </span>
            </span>
          </div>

          <h1 className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light tracking-tight leading-[1.1] break-words">
            Studio Live <br />
            <span
              className={`font-semibold transition-colors duration-300 ${activePosMeta.textClass}`}
            >
              {activePosMeta.title}
            </span>
          </h1>
        </div>

        <div className="grid grid-cols-2 min-[425px]:grid-cols-3 gap-5 sm:flex sm:flex-wrap sm:gap-10 md:gap-12 xl:gap-14 items-start sm:items-baseline w-full xl:w-auto shrink-0 pt-2 xl:pt-0">
          <div className="min-w-0">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl edufit-tabular font-light tracking-tight leading-none text-sky-accent">
              {calledIds.length}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-65 mt-2 sm:mt-3">
              Dipanggil
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl edufit-tabular font-light tracking-tight leading-none text-role-accent">
              {calledReadyCount}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-70 mt-2 sm:mt-3">
              Siap Uji
            </div>
          </div>
          <div className="min-w-0 col-span-2 min-[425px]:col-span-1">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl edufit-tabular font-light tracking-tight leading-none text-emerald-accent">
              {completedStudentsList.length}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-65 mt-2 sm:mt-3">
              Tuntas 6 Pos
            </div>
          </div>
        </div>
      </motion.div>

      {/* ====================================================================
          ZONA 2: 4 BAR RINGKASAN TELEMETRI
         ==================================================================== */}
      <motion.div
        {...staggerReveal(1)}
        className="grid grid-cols-1 min-[425px]:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5 items-end mb-7 sm:mb-9 relative z-20"
      >
        <div className="lg:col-span-3 space-y-2 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Status Sesi</span>
            <span
              className={`edufit-tabular font-semibold shrink-0 ${activePosMeta.textClass}`}
            >
              {activePosMeta.shortLabel}
            </span>
          </div>
          <div className="min-h-[60px] py-3 px-5 flex items-center justify-between gap-2 telemetry-bar-primary">
            <span className="text-lg sm:text-xl edufit-tabular font-light tracking-tight">
              {getCommandHumanLabel(command)}
            </span>
            <span className="text-xs sm:text-[13px] font-medium text-amber-300">
              Sinkron HP
            </span>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-2 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Konfirmasi Hadir</span>
            <span className="shrink-0">Angkat Tangan</span>
          </div>
          <div
            className={`min-h-[60px] py-3 px-5 rounded-[20px] flex items-center justify-between gap-2 transition-colors duration-300 ${activePosMeta.posCardClass}`}
          >
            <span className="text-xl sm:text-2xl edufit-tabular font-semibold tracking-tight">
              {calledReadyCount}/{calledIds.length} Siap
            </span>
            <span className="text-xs sm:text-[13px] font-semibold opacity-95">
              {calledReadyCount > 0 ? "Terbuka" : "Terkunci"}
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-2 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">
              Ketuntasan {activePosMeta.shortLabel}
            </span>
            <span className="edufit-tabular text-emerald-accent font-semibold shrink-0">
              {currentPosDoneCount}/{students.length} Siswa
            </span>
          </div>
          <div className="min-h-[60px] py-3 px-5 relative overflow-hidden flex flex-wrap items-center justify-between gap-2 telemetry-bar-striped">
            <span className="text-xl sm:text-2xl edufit-tabular font-light tracking-tight relative z-10">
              {animatedCompletionPct}%
            </span>
            <span className="px-2.5 py-0.5 rounded-lg text-xs edufit-tabular font-semibold relative z-10 badge-tint-emerald whitespace-nowrap">
              {eligibleUnfinishedCount > 0
                ? `${eligibleUnfinishedCount} Siap`
                : "Antrean Kosong"}
            </span>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-2 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Rata TKJI</span>
            <span className="edufit-tabular shrink-0">Skala 25</span>
          </div>
          <div className="min-h-[60px] py-3 px-5 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px]">
            <span className="text-xl sm:text-2xl edufit-tabular font-semibold tracking-tight text-role-accent">
              {animatedAvgTkji.toFixed(1)}/25
            </span>
            <Activity size={17} className="text-role-accent shrink-0" />
          </div>
        </div>
      </motion.div>

      {/* BANNER LAPORAN FINIS REAL-TIME */}
      <AnimatePresence>
        {(liveFinishFeed.length > 0 || celebrationBanner) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-7 p-5 sm:p-6 rounded-[24px] relative overflow-hidden badge-tint-emerald"
          >
            <div className="flex flex-col sm:flex-row items-start justify-between gap-3">
              <div className="space-y-2 min-w-0">
                <div className="text-sm font-semibold flex items-center gap-2">
                  <Award size={17} className="shrink-0" /> Laporan Finis dari HP
                  Siswa
                </div>
                {celebrationBanner && (
                  <p className="text-sm sm:text-base font-semibold break-words leading-relaxed">
                    {celebrationBanner}
                  </p>
                )}
                {liveFinishFeed.map((item) => (
                  <p key={item.id} className="text-sm">
                    <span className="edufit-tabular opacity-80 mr-2 font-semibold">
                      [{item.time}]
                    </span>
                    {item.text}
                  </p>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setLiveFinishFeed([]);
                  setCelebrationBanner(null);
                }}
                className="px-4 py-2 rounded-full text-xs sm:text-sm font-semibold bg-black/10 dark:bg-white/10 shrink-0 cursor-pointer edufit-tactile"
              >
                Bersihkan
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          ZONA 3: TRIO KARTU BENTO (BENTO 3 ADAPTIF 2 KOLOM DI TABLET 768PX)
         ==================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 sm:gap-6 relative z-20 mb-8 sm:mb-10">
        {/* BENTO 1: MANAJEMEN GELOMBANG */}
        <motion.div
          {...staggerReveal(2)}
          className="xl:col-span-4 p-5 sm:p-7 relative overflow-visible flex flex-col justify-between gap-6 xl:min-h-[450px] edufit-card-primary min-w-0"
          ref={classDropdownRef}
        >
          <div className="relative z-30 min-w-0">
            <div className="flex items-center gap-2 text-xs sm:text-[13px] font-medium opacity-80 mb-4">
              <SlidersHorizontal
                size={15}
                className="text-role-accent shrink-0"
              />
              <span>Kontrol Antrean Lapangan</span>
            </div>

            <h2 className="text-2xl sm:text-[26px] font-semibold tracking-tight mb-1.5">
              Manajemen Gelombang
            </h2>
            <p className="text-sm sm:text-[15px] mb-5 leading-relaxed opacity-70">
              Pilih kelas XII lalu panggil gelombang siswa yang sudah
              menyelesaikan Pre-Test Kelas XII.
            </p>

            <div className="relative w-full">
              <label className="text-xs sm:text-[13px] font-medium opacity-70 block mb-1.5">
                Kelas XII ({classes.length} Kelas)
              </label>
              <button
                type="button"
                onClick={() => setIsClassDropdownOpen(!isClassDropdownOpen)}
                className={`w-full bg-transparent py-2.5 text-base sm:text-lg font-medium tracking-tight cursor-pointer flex justify-between items-center gap-2 select-none text-left edufit-underline-select ${
                  isClassDropdownOpen ? "edufit-underline-select-active" : ""
                }`}
              >
                <span className="truncate">
                  {selectedClass
                    ? `${selectedClassClean} (${selectedClassYear})`
                    : "Belum Ada Kelas XII..."}
                </span>
                <ChevronDown
                  size={19}
                  className={`transition-transform duration-300 opacity-60 shrink-0 ${
                    isClassDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {isClassDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.2, ease: MOBILE_FLUID_EASE }}
                    className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden max-h-56 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                  >
                    {classes.length === 0 ? (
                      <div className="p-4 text-sm opacity-65 text-center">
                        Belum ada kelas XII yang dibuka.
                      </div>
                    ) : (
                      classes.map((cls) => {
                        const isSelected = selectedClass?.id === cls.id;
                        return (
                          <button
                            key={cls.id}
                            type="button"
                            onClick={() => {
                              setSelectedClass(cls);
                              setIsClassDropdownOpen(false);
                            }}
                            className={`w-full text-left px-4 py-3 text-sm sm:text-[15px] font-medium cursor-pointer flex items-center justify-between gap-2 transition-colors hover:bg-black/5 dark:hover:bg-white/5 ${
                              isSelected ? "text-role-accent font-semibold" : ""
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="block truncate">
                                {cleanDisplayClassName(cls.name)}
                              </span>
                              <span className="text-xs edufit-tabular opacity-60">
                                Kelas {cls.grade_level} · TA{" "}
                                {extractClassYearLabel(
                                  cls,
                                  academicRules.default_academic_year
                                )}
                              </span>
                            </div>
                            {isSelected && (
                              <Check
                                size={16}
                                className="text-role-accent shrink-0"
                              />
                            )}
                          </button>
                        );
                      })
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="space-y-2.5 relative z-10">
            <button
              type="button"
              onClick={callNextWaveOfFive}
              className="w-full h-12 px-5 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm btn-role-primary edufit-tactile"
            >
              <UserCheck size={16} className="shrink-0" />
              <span className="truncate">Panggil 5 Siswa Berikutnya</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={callAllUnfinishedOnCurrentPos}
                className="h-11 px-3 rounded-full text-xs sm:text-sm font-semibold text-center cursor-pointer badge-tint-sky truncate edufit-tactile"
              >
                Panggil ({eligibleUnfinishedCount})
              </button>
              <button
                type="button"
                onClick={() =>
                  broadcastSession(
                    activePos,
                    "STANDBY",
                    [],
                    "Gelombang dikosongkan.",
                    true
                  )
                }
                className="h-11 px-3 rounded-full text-xs sm:text-sm font-semibold text-center cursor-pointer badge-tint-rose truncate edufit-tactile"
              >
                Kosongkan ({calledIds.length})
              </button>
            </div>
          </div>
        </motion.div>

        {/* BENTO 2: 6 POS PENGUKURAN */}
        <motion.div
          {...staggerReveal(3)}
          className="xl:col-span-4 p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between gap-4 xl:min-h-[450px] edufit-card-secondary min-w-0"
        >
          <div className="relative z-10">
            <div className="flex items-center gap-2 opacity-85 text-xs sm:text-sm font-semibold">
              <Activity size={16} className={activePosMeta.textClass} />
              <span className="truncate">6 Pos Pengukuran TKJI &amp; IMT</span>
            </div>
            <p className="text-xs sm:text-[13px] opacity-70 mt-1">
              Setiap pos memiliki warna identitas sendiri. Ketuk untuk pindah
              pos.
            </p>
          </div>

          <div className="grid grid-cols-1 min-[375px]:grid-cols-2 gap-3 my-auto relative z-10">
            {POS_ITEMS.map((pos) => {
              const active = activePos === pos.code;
              const doneInThisPos = students.filter((s) =>
                isPosDone(s.metrics, pos.code)
              ).length;
              const posPct =
                students.length > 0
                  ? Math.round((doneInThisPos / students.length) * 100)
                  : 0;
              const isAllPosDone =
                students.length > 0 && doneInThisPos === students.length;

              return (
                <button
                  key={pos.code}
                  type="button"
                  onClick={() => {
                    setReadyIds([]);
                    broadcastSession(
                      pos.code,
                      "STANDBY",
                      [],
                      `Berpindah ke ${pos.title}. Gelombang disiapkan untuk pos baru.`,
                      true
                    );
                  }}
                  style={
                    active
                      ? {
                          boxShadow: `0 0 0 2.5px ${pos.ringStyleVar}, 0 10px 24px -10px rgba(0,0,0,0.22)`,
                        }
                      : undefined
                  }
                  className={`p-3.5 rounded-[18px] text-left transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[96px] min-w-0 edufit-tactile ${
                    pos.posCardClass
                  } ${active ? "scale-[1.015]" : "opacity-85 hover:opacity-100"}`}
                >
                  <div className="flex items-center justify-between gap-1 w-full edufit-tabular">
                    <span className="text-xs font-bold">{pos.step}</span>
                    <span className="text-xs font-bold">
                      {doneInThisPos}/{students.length}
                    </span>
                  </div>

                  <div className="my-1.5 min-w-0">
                    <div className="text-sm sm:text-[15px] font-semibold leading-tight truncate">
                      {pos.shortLabel}
                    </div>
                    <div className="text-xs opacity-80 mt-0.5 truncate">
                      {active
                        ? "Aktif Diuji"
                        : isAllPosDone
                        ? "Selesai 100%"
                        : pos.mode === "AUTO_HP"
                        ? "Otomatis GPS"
                        : pos.code === "IMT"
                        ? "Input Guru"
                        : "Timer 60s"}
                    </div>
                  </div>

                  <div className="h-1.5 w-full rounded-full overflow-hidden bg-black/10 dark:bg-white/15">
                    <motion.div
                      initial={false}
                      animate={{ width: `${posPct}%` }}
                      transition={{ duration: 0.5, ease: MOBILE_FLUID_EASE }}
                      className={`h-full rounded-full ${pos.barClass}`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* BENTO 3: STOPWATCH & TIMER SINKRON SERVER (ADAPTIF 2 KOLOM DI TABLET 768PX) */}
        <motion.div
          {...staggerReveal(4)}
          className="md:col-span-2 xl:col-span-4 p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between gap-5 xl:min-h-[450px] edufit-card-primary min-w-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
            <div className="flex items-center gap-2 opacity-85 text-xs sm:text-sm font-semibold min-w-0">
              <Timer
                size={16}
                className={`shrink-0 transition-colors duration-300 ${activePosMeta.textClass}`}
              />
              <span className="truncate">
                {isRunPos
                  ? "Stopwatch Utama Lari"
                  : isTimedManualPos
                  ? "Timer Sinkron 60 Detik"
                  : "Progres Pengukuran Pos"}
              </span>
            </div>
            <span
              className={`px-3 py-1 rounded-lg text-xs edufit-tabular font-semibold shrink-0 transition-colors duration-300 ${activePosMeta.badgeClass}`}
            >
              {calledReadyCount}/{calledIds.length} Siap
            </span>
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
                      strokeDashoffset: timerDashOffset,
                      strokeOpacity: timerProgressPct > 0 ? 1 : 0,
                    }}
                    transition={
                      isRealtimeTicking
                        ? {
                            strokeDashoffset: {
                              duration: 0.11,
                              ease: "linear",
                            },
                            strokeOpacity: { duration: 0.2 },
                          }
                        : {
                            strokeDashoffset: {
                              duration: 0.65,
                              ease: MOBILE_FLUID_EASE,
                            },
                            strokeOpacity: {
                              duration: 0.3,
                              delay: timerProgressPct === 0 ? 0.35 : 0,
                            },
                          }
                    }
                    style={{ stroke: activePosMeta.strokeColorVar }}
                    className="transition-[stroke] duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-3xl sm:text-4xl edufit-tabular font-light tracking-tight leading-none">
                    {isRunPos
                      ? formatRunMasterDisplay()
                      : isTimedManualPos
                      ? `${countdownSec}s`
                      : `${animatedCompletionPct}%`}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-sm font-medium opacity-75 text-center md:text-left xl:text-center leading-relaxed">
                {isRunPos
                  ? command === "START"
                    ? "Sedang Berlari (Sinkron Server & GPS HP Siswa)"
                    : command === "STOP" && sessionElapsedMs > 0
                    ? "Stopwatch Dijeda · Ketuk Lanjut untuk meneruskan"
                    : calledReadyCount === 0
                    ? "Terkunci · Tunggu siswa Angkat Tangan"
                    : `${calledReadyCount} siswa siap mulai lari`
                  : isTimedManualPos
                  ? isTimedRunning
                    ? "Hitung Mundur 60 Detik Berjalan"
                    : isTimedPaused
                    ? `Timer dijeda di ${countdownSec}s · Ketuk Lanjut`
                    : calledReadyCount === 0
                    ? "Terkunci · Tunggu siswa Angkat Tangan"
                    : `${calledReadyCount} siswa siap mulai 60 detik`
                  : `Ketuntasan pengukuran ${activePosMeta.shortLabel}`}
              </p>

              {isRunPos ? (
                <div className="grid grid-cols-2 min-[425px]:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (calledReadyIds.length === 0) {
                        triggerDynamicIsland(
                          "Belum Ada Siswa Siap",
                          "Minimal 1 siswa di gelombang aktif wajib Angkat Tangan dahulu.",
                          "error"
                        );
                        return;
                      }
                      const isResume = command === "STOP" && pausedElapsedMs > 0;
                      broadcastSession(
                        activePos,
                        "START",
                        calledReadyIds,
                        isResume
                          ? "Stopwatch dilanjutkan dari jeda terakhir."
                          : `Pelacakan GPS & Stopwatch dimulai untuk ${calledReadyIds.length} siswa.`,
                        !isResume
                      );
                    }}
                    disabled={calledReadyCount === 0 || command === "START"}
                    className="col-span-2 min-[425px]:col-span-1 h-12 px-3 text-sm font-semibold disabled:opacity-35 cursor-pointer flex items-center justify-center gap-1.5 shadow-sm btn-role-primary edufit-tactile"
                  >
                    <Play size={15} className="shrink-0" />
                    <span className="truncate">
                      {command === "STOP" && pausedElapsedMs > 0
                        ? "Lanjut"
                        : `Mulai (${calledReadyCount})`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleFalseStartReset}
                    disabled={calledIds.length === 0}
                    className="h-12 px-3 rounded-full text-sm font-semibold disabled:opacity-35 cursor-pointer flex items-center justify-center gap-1.5 badge-tint-sky edufit-tactile"
                  >
                    <RotateCcw size={15} className="shrink-0" /> Ulang
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      broadcastSession(
                        activePos,
                        "STOP",
                        calledIds,
                        "Stopwatch dijeda tepat di waktu server.",
                        false
                      )
                    }
                    disabled={command !== "START"}
                    className="h-12 px-3 rounded-full text-sm font-semibold disabled:opacity-35 cursor-pointer flex items-center justify-center gap-1.5 badge-tint-rose edufit-tactile"
                  >
                    <Square size={15} className="shrink-0" /> Stop
                  </button>
                </div>
              ) : isTimedManualPos ? (
                <div className="grid grid-cols-1 min-[375px]:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!isTimedRunning && calledReadyCount === 0}
                    onClick={() => {
                      if (isTimedRunning) {
                        broadcastSession(
                          activePos,
                          "STOP",
                          calledIds,
                          `Timer 60 detik dijeda di ${countdownSec}s.`,
                          false
                        );
                      } else {
                        const isResume = isTimedPaused && countdownSec > 0;
                        broadcastSession(
                          activePos,
                          "START",
                          calledReadyIds,
                          isResume
                            ? `Timer dilanjutkan dari ${countdownSec}s.`
                            : `Timer 60 detik dimulai untuk ${calledReadyIds.length} siswa siap.`,
                          !isResume
                        );
                      }
                    }}
                    className={`h-12 px-4 rounded-full text-sm font-semibold cursor-pointer disabled:opacity-35 edufit-tactile ${
                      isTimedRunning ? "badge-tint-rose" : "btn-role-primary"
                    }`}
                  >
                    {isTimedRunning
                      ? "Jeda Timer"
                      : isTimedPaused && countdownSec > 0
                      ? `Lanjut (${countdownSec}s)`
                      : `Mulai 60s (${calledReadyCount})`}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      broadcastSession(
                        activePos,
                        "READY",
                        calledIds,
                        "Timer 60 detik diatur ulang ke 60s.",
                        true
                      )
                    }
                    className="h-12 px-4 rounded-full text-sm font-semibold cursor-pointer badge-tint-sky edufit-tactile"
                  >
                    Reset 60s
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 text-xs sm:text-[13px] font-semibold edufit-tabular pt-3.5 border-t border-hairline text-center">
                  <span className="text-emerald-accent truncate">
                    {currentPosDoneCount} Selesai
                  </span>
                  <span className={`${activePosMeta.textClass} truncate`}>
                    {eligibleUnfinishedCount} Siap
                  </span>
                  <span className="text-sky-accent truncate">
                    {completedStudentsList.length} Tuntas
                  </span>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      {/* ====================================================================
          ZONA 4: GELOMBANG AKTIF & ANTREAN SISWA
         ==================================================================== */}
      {calledStudentsList.length > 0 && (
        <div
          className="mb-7 overflow-hidden shadow-md relative z-10 edufit-card-primary"
          style={{
            boxShadow: `0 0 0 2px ${activePosMeta.ringStyleVar}`,
          }}
        >
          <div
            className={`px-5 sm:px-7 py-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-hairline ${activePosMeta.posCardClass} !border-0`}
          >
            <div className="text-sm font-semibold flex items-center gap-2">
              <Radio size={15} className="shrink-0" />
              <span>
                Gelombang Aktif {activePosMeta.step} ({calledStudentsList.length}{" "}
                Dipanggil · {calledReadyCount} Siap)
              </span>
            </div>
            <span className="text-xs sm:text-sm font-medium opacity-90">
              Siswa wajib Angkat Tangan di HP (atau buka manual)
            </span>
          </div>
          <div className="divide-y divide-black/5 dark:divide-white/5 overflow-hidden">
            <AnimatePresence mode="popLayout">
              {calledStudentsList.map((st, idx) =>
                renderStudentRow(st, idx, "CALLED")
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      <div
        id="antrean-live-tkji"
        className="mb-9 overflow-hidden relative z-10 edufit-card-primary scroll-mt-24"
      >
        <div className="p-5 sm:p-7 border-b border-hairline flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span
              className={`text-xs sm:text-sm font-semibold block mb-1 ${activePosMeta.textClass}`}
            >
              Daftar Tunggu {activePosMeta.step} ({activePosMeta.shortLabel})
            </span>
            <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Antrean Siswa ({queueStudentsList.length})
            </h3>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative sm:w-64">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
              <input
                type="text"
                value={queueSearch}
                onChange={(e) => setQueueSearch(e.target.value)}
                placeholder="Cari nama di antrean..."
                className="w-full h-11 pl-11 pr-9 rounded-full text-sm font-medium outline-none edufit-surface-subtle"
              />
              {queueSearch && (
                <button
                  type="button"
                  onClick={() => setQueueSearch("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60 cursor-pointer"
                  aria-label="Hapus pencarian"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {hasActiveWave && (
              <span className="px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold badge-tint-rose inline-flex items-center justify-center gap-1.5 shrink-0">
                <Lock size={13} /> Gelombang Berjalan
              </span>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="py-14 text-center opacity-65 text-base">
            Menyiapkan daftar siswa...
          </div>
        ) : queueStudentsList.length === 0 ? (
          <div className="py-14 text-center opacity-65 text-base">
            Tidak ada siswa di antrean tunggu.
          </div>
        ) : (
          <div className="divide-y divide-black/5 dark:divide-white/5 overflow-hidden">
            <AnimatePresence mode="popLayout">
              {queueStudentsList.map((st, idx) =>
                renderStudentRow(st, idx, "QUEUE")
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* ====================================================================
          ZONA 5: SISWA TUNTAS SELURUH 6 POS
         ==================================================================== */}
      {completedStudentsList.length > 0 && (
        <div className="space-y-5 relative z-10">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="text-xs sm:text-sm font-semibold text-emerald-accent block mb-1">
                Rekapitulasi Ketuntasan Fisik
              </span>
              <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Siswa Tuntas 6 Pos ({completedStudentsList.length})
              </h3>
            </div>
            <span className="text-xs sm:text-sm opacity-65">
              Gunakan tombol Uji Ulang bila perlu perbaikan nilai
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
            {completedStudentsList.map((st, index) => {
              const showcaseClass =
                BENTO_SHOWCASE_CLASSES[index % BENTO_SHOWCASE_CLASSES.length];
              const m = st.metrics || {};
              return (
                <article
                  key={st.student_id}
                  className={`p-5 sm:p-7 rounded-[26px] flex flex-col justify-between min-h-[240px] shadow-sm relative overflow-hidden ${showcaseClass}`}
                >
                  <div className="flex flex-wrap justify-between items-start gap-2 relative z-10">
                    <span className="px-3 py-1 rounded-xl text-xs font-semibold edufit-tabular badge-tint-emerald">
                      {m.is_remedial
                        ? `Ulang #${m.attempt_count || 2}`
                        : "Tuntas · 6/6 Pos"}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {hasGpsRouteData(m) && (
                        <button
                          type="button"
                          onClick={() => openRouteInspector(st)}
                          className="h-8 px-3 rounded-full text-xs font-semibold badge-tint-sky inline-flex items-center gap-1 cursor-pointer edufit-tactile"
                        >
                          <Navigation size={12} /> GPS
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRequestToggleWave(st)}
                        className="h-8 px-3 rounded-full text-xs font-semibold badge-tint-amber inline-flex items-center gap-1 cursor-pointer edufit-tactile"
                      >
                        <RotateCcw size={12} /> Uji Ulang
                      </button>
                    </div>
                  </div>

                  <div className="my-4 relative z-10">
                    <div className="text-xl sm:text-2xl font-semibold tracking-tight leading-snug break-words">
                      {st.full_name}
                    </div>
                  </div>

                  <div className="flex items-end justify-between gap-2 border-t border-black/10 dark:border-white/10 pt-4 relative z-10">
                    <div>
                      <div className="text-xs opacity-65 mb-0.5">
                        IMT ({m.bmi_category || "-"})
                      </div>
                      <div className="text-2xl sm:text-3xl edufit-tabular font-medium leading-none">
                        {m.calculated_bmi ?? "-"}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs opacity-65 mb-0.5">
                        TKJI ({m.tkji_category || "-"})
                      </div>
                      <div className="text-2xl sm:text-3xl edufit-tabular font-semibold leading-none text-role-accent">
                        {m.total_tkji_score ?? 0}/25
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 1: INSPEKSI LINTASAN GPS LARI SISWA
         ==================================================================== */}
      <AnimatePresence>
        {routeInspectStudent && inspectedRouteTelemetry && (
          <div className="edufit-guru-theme fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setRouteInspectStudent(null)}
            />
            <motion.div
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-2xl p-5 sm:p-7 pb-[calc(1.5rem+env(safe-area-inset-bottom))] relative z-10 space-y-5 max-h-[92vh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />

              <div className="flex items-start justify-between gap-3 border-b border-hairline pb-4">
                <div className="min-w-0">
                  <span className="text-xs sm:text-sm font-semibold text-role-accent block mb-1">
                    Verifikasi Lintasan GPS Lapangan
                  </span>
                  <h3 className="text-xl sm:text-2xl font-semibold tracking-tight break-words">
                    Jejak Lari: {routeInspectStudent.full_name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setRouteInspectStudent(null)}
                  className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle shrink-0 edufit-tactile"
                  aria-label="Tutup Peta Lintasan"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full edufit-surface-subtle">
                <button
                  type="button"
                  onClick={() => setRouteInspectTab("sprint")}
                  className={`py-2.5 px-3 rounded-full text-xs sm:text-sm font-semibold cursor-pointer transition-all ${
                    routeInspectTab === "sprint"
                      ? "seg-btn-active shadow-sm"
                      : "seg-btn-idle"
                  }`}
                >
                  Lari 60m ({inspectedRouteTelemetry.sprintCount})
                </button>
                <button
                  type="button"
                  onClick={() => setRouteInspectTab("endurance")}
                  className={`py-2.5 px-3 rounded-full text-xs sm:text-sm font-semibold cursor-pointer transition-all ${
                    routeInspectTab === "endurance"
                      ? "seg-btn-active shadow-sm"
                      : "seg-btn-idle"
                  }`}
                >
                  Lari Jauh ({inspectedRouteTelemetry.enduranceCount})
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 edufit-tabular">
                <div className="p-4 rounded-[18px] tkji-pos-1">
                  <span className="text-xs opacity-80 block mb-1">
                    Lari 60m
                  </span>
                  <span className="text-xl font-semibold">
                    {routeInspectStudent.metrics?.run_60m_sec
                      ? `${routeInspectStudent.metrics.run_60m_sec}s`
                      : "—"}
                  </span>
                </div>
                <div className="p-4 rounded-[18px] tkji-pos-5">
                  <span className="text-xs opacity-80 block mb-1">
                    Lari Jauh
                  </span>
                  <span className="text-xl font-semibold">
                    {routeInspectStudent.metrics?.endurance_run_min_sec || "—"}
                  </span>
                </div>
                <div className="p-4 rounded-[18px] badge-tint-violet">
                  <span className="text-xs opacity-80 block mb-1">
                    Titik GPS
                  </span>
                  <span className="text-xl font-semibold">
                    {inspectedRouteTelemetry.pointCount}
                  </span>
                </div>
                <div className="p-4 rounded-[18px] badge-tint-sky">
                  <span className="text-xs opacity-80 block mb-1">Jarak</span>
                  <span className="text-xl font-semibold">
                    {inspectedRouteTelemetry.totalDistanceM}m
                  </span>
                </div>
              </div>

              <div className="rounded-[22px] p-5 relative overflow-hidden edufit-card-secondary">
                <div className="absolute inset-0 pointer-events-none pattern-millimeter-grid" />
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="text-sm font-semibold opacity-85 flex items-center gap-1.5">
                    <Compass size={16} className="text-role-accent" />
                    Proyeksi Lintasan
                  </span>
                  <span className="text-xs sm:text-sm edufit-tabular opacity-75">
                    Usia {routeInspectStudent.ageYears}th ·{" "}
                    {routeInspectStudent.gender === "L" ? "Putra" : "Putri"}
                  </span>
                </div>

                {inspectedRouteTelemetry.pointCount >= 2 ? (
                  <div className="w-full h-52 flex items-center justify-center relative z-10">
                    <svg
                      viewBox="0 0 360 200"
                      className="w-full h-full overflow-visible"
                    >
                      <path
                        d={inspectedRouteTelemetry.svgPath}
                        fill="none"
                        stroke={
                          routeInspectTab === "sprint"
                            ? "var(--role-accent-solid)"
                            : "var(--ref-chart-rose)"
                        }
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {inspectedRouteTelemetry.svgCircles.map((c, idx) => {
                        const isStart = idx === 0;
                        const isEnd =
                          idx ===
                          inspectedRouteTelemetry.svgCircles.length - 1;
                        return (
                          <circle
                            key={c.idx}
                            cx={c.x}
                            cy={c.y}
                            r={isStart || isEnd ? 6 : 2.5}
                            className={
                              isStart
                                ? "fill-amber-400"
                                : isEnd
                                ? "fill-emerald-500"
                                : "fill-current opacity-55"
                            }
                          />
                        );
                      })}
                    </svg>
                  </div>
                ) : (
                  <div className="py-10 text-center relative z-10 space-y-2.5">
                    <MapPin size={24} className="mx-auto opacity-45" />
                    <p className="text-sm opacity-75">
                      Belum ada rekaman koordinat GPS pada pos ini (atau nilai
                      dimasukkan manual oleh Guru).
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 2: KONFIRMASI PROTEKSI SALAH KLIK vs BUKA UJIAN ULANG
         ==================================================================== */}
      <AnimatePresence>
        {remedialModalStudent && (
          <div className="edufit-guru-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setRemedialModalStudent(null)}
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
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center badge-tint-amber shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <button
                  type="button"
                  onClick={() => setRemedialModalStudent(null)}
                  className="w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                  aria-label="Tutup Konfirmasi"
                >
                  <X size={17} />
                </button>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs sm:text-sm font-semibold text-role-accent block">
                  Konfirmasi Pengujian Ulang · {activePosMeta.shortLabel}
                </span>
                <h3 className="text-xl sm:text-2xl font-semibold tracking-tight break-words">
                  Buka Ujian Ulang: {remedialModalStudent.full_name}?
                </h3>
                <p className="text-sm opacity-75 leading-relaxed">
                  Siswa ini sudah memiliki nilai pada pos ini (Total TKJI:{" "}
                  <strong className="edufit-tabular">
                    {remedialModalStudent.metrics?.total_tkji_score ?? 0}/25
                  </strong>
                  ). Lanjutkan hanya jika ingin membuka sesi perbaikan nilai.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setRemedialModalStudent(null)}
                  className="h-12 rounded-full text-sm font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => confirmActivateRemedial(remedialModalStudent)}
                  className="h-12 rounded-full text-sm font-semibold cursor-pointer btn-role-primary shadow-md edufit-tactile"
                >
                  Ya, Buka Ulang
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}