"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import {
  downloadCsvFile,
  extractFittSlotCode,
  fetchAllRows,
  isFittWorkoutLog,
} from "@/lib/edufitRules";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ClipboardPaste,
  Copy,
  Download,
  Dumbbell,
  Edit3,
  Flame,
  HeartPulse,
  LayoutGrid,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sliders,
  SlidersHorizontal,
  Square,
  Table2,
  Trash2,
  Users,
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

const COMPONENT_LABELS: Record<string, string> = {
  lari_60m: "Lari 60m",
  pull_up: "Pull-Up (Putra)",
  gantung_siku: "Gantung Siku (Putri)",
  sit_up: "Sit-Up",
  loncat: "Loncat Tegak",
  lari_1200m: "Lari 1.200m (Putra)",
  lari_1000m: "Lari 1.000m (Putri)",
};

const COMPONENT_OPTIONS_BY_GENDER: Record<string, string[]> = {
  L: ["lari_60m", "pull_up", "sit_up", "loncat", "lari_1200m"],
  P: ["lari_60m", "gantung_siku", "sit_up", "loncat", "lari_1000m"],
};

const CANONICAL_TKJI_CATEGORIES = [
  "Baik Sekali",
  "Baik",
  "Sedang",
  "Kurang",
  "Kurang Sekali",
];

const CANONICAL_BMI_CATEGORIES = [
  "Sangat Kurus",
  "Kurus",
  "Normal",
  "Overweight",
  "Obesitas",
];

const CANONICAL_PHASES = [
  "Fase Adaptasi",
  "Fase Pemantapan",
  "Fase Penguatan",
  "Fase Perkembangan",
];

interface ReadinessTier {
  min_score: number;
  duration_multiplier: number;
  extra_rest_sec: number;
  label: string;
}

interface ReadinessRules {
  sleep_optimal_min: number;
  sleep_optimal_max: number;
  sleep_moderate_min: number;
  sleep_low_threshold: number;
  sleep_scores: {
    optimal: number;
    moderate: number;
    low: number;
  };
  muscle_scores: {
    Segar: number;
    "Sedikit Pegal": number;
    Kelelahan: number;
  };
  hydration_target_glasses: number;
  hydration_ml_per_glass: number;
  hydration_max_score: number;
  tiers: ReadinessTier[];
}

interface FitnessAlgorithmRow {
  id: string;
  gender: string;
  component: string;
  tkji_category: string;
  bmi_category: string;
  phase: string;
  week: number;
  meeting: number;
  program_name: string;
  instruction_id: string;
  intensity: string;
  duration_min: number;
  rest_time_sec: number;
}

interface FittPracticeLogRow {
  id: string;
  student_id: string | null;
  unit_name: string | null;
  slot_code: string | null;
  algorithm_id: string | null;
  rpe_level: number | null;
  readiness_json: unknown;
  duration_actual_min: number | null;
  created_at: string | null;
}

interface EditAlgorithmDraft {
  id?: string;
  gender: string;
  component: string;
  tkji_category: string;
  bmi_category: string;
  phase: string;
  week: number | string;
  meeting: number | string;
  program_name: string;
  instruction_id: string;
  intensity: string;
  duration_min: number | string;
  rest_time_sec: number | string;
}

interface ParsedBulkAlgorithm {
  gender: string;
  component: string;
  tkji_category: string;
  bmi_category: string;
  phase: string;
  week: number;
  meeting: number;
  program_name: string;
  instruction_id: string;
  intensity: string;
  duration_min: number;
  rest_time_sec: number;
}

type DeleteTarget =
  | { kind: "single"; item: FitnessAlgorithmRow }
  | { kind: "bulk"; ids: string[] }
  | null;

const DEFAULT_READINESS_RULES: ReadinessRules = {
  sleep_optimal_min: 7.0,
  sleep_optimal_max: 9.0,
  sleep_moderate_min: 6.0,
  sleep_low_threshold: 5.5,
  sleep_scores: { optimal: 40, moderate: 28, low: 15 },
  muscle_scores: { Segar: 35, "Sedikit Pegal": 24, Kelelahan: 12 },
  hydration_target_glasses: 8,
  hydration_ml_per_glass: 250,
  hydration_max_score: 25,
  tiers: [
    {
      min_score: 80,
      duration_multiplier: 1.0,
      extra_rest_sec: 0,
      label: "Dosis 100% · Siap Optimal",
    },
    {
      min_score: 60,
      duration_multiplier: 0.9,
      extra_rest_sec: 10,
      label: "Adaptasi -10% durasi · +10d jeda",
    },
    {
      min_score: 0,
      duration_multiplier: 0.8,
      extra_rest_sec: 15,
      label: "Pemulihan -20% durasi · +15d jeda",
    },
  ],
};

function getComponentLabel(raw: string): string {
  const key = String(raw || "")
    .trim()
    .toLowerCase();
  if (!key) return "Komponen Umum";
  if (COMPONENT_LABELS[key]) return COMPONENT_LABELS[key];
  return raw;
}

function defaultPhaseForWeek(weekNum: number): string {
  if (weekNum <= 2) return "Fase Adaptasi";
  if (weekNum <= 4) return "Fase Pemantapan";
  if (weekNum <= 6) return "Fase Penguatan";
  return "Fase Perkembangan";
}

function normalizePhaseName(rawPhase: string, weekNum: number): string {
  const clean = String(rawPhase || "").trim();
  if (!clean) return defaultPhaseForWeek(weekNum);
  const low = clean.toLowerCase();
  if (low.includes("adaptasi")) return "Fase Adaptasi";
  if (low.includes("pemantapan")) return "Fase Pemantapan";
  if (low.includes("penguatan")) return "Fase Penguatan";
  if (low.includes("perkembangan")) return "Fase Perkembangan";
  return clean;
}

function normalizeGenderVal(raw: string): "L" | "P" {
  const clean = String(raw || "")
    .trim()
    .toUpperCase();
  if (clean === "P" || clean.includes("PUTRI") || clean.includes("PEREMPUAN")) {
    return "P";
  }
  return "L";
}

function normalizeCanonicalMatch(
  raw: string,
  candidates: string[],
  fallback: string
): string {
  const clean = String(raw || "")
    .trim()
    .toLowerCase();
  const matched = candidates.find((c) => c.toLowerCase() === clean);
  if (matched) return matched;
  const partial = candidates.find((c) =>
    clean.includes(c.toLowerCase()) || c.toLowerCase().includes(clean)
  );
  return partial || fallback;
}

function normalizeComponentKey(raw: string, gender: "L" | "P"): string {
  const clean = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
  if (COMPONENT_LABELS[clean]) return clean;
  if (clean.includes("60")) return "lari_60m";
  if (clean.includes("gantung") || clean.includes("siku")) return "gantung_siku";
  if (clean.includes("pull")) return gender === "P" ? "gantung_siku" : "pull_up";
  if (clean.includes("sit")) return "sit_up";
  if (clean.includes("loncat") || clean.includes("jump")) return "loncat";
  if (clean.includes("1000")) return "lari_1000m";
  if (clean.includes("1200")) return gender === "P" ? "lari_1000m" : "lari_1200m";
  return COMPONENT_OPTIONS_BY_GENDER[gender][0];
}

function parseBulkAlgorithmsText(rawText: string): ParsedBulkAlgorithm[] {
  const lines = String(rawText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: ParsedBulkAlgorithm[] = [];

  lines.forEach((line) => {
    const low = line.toLowerCase();
    if (
      low.startsWith("minggu\t") ||
      low.startsWith("minggu |") ||
      low.startsWith("gender\t") ||
      low.startsWith("gender |")
    ) {
      return;
    }

    const delimiter = line.includes("\t")
      ? "\t"
      : line.includes("|")
      ? "|"
      : null;
    if (!delimiter) return;

    const cols = line
      .split(delimiter)
      .map((c) => c.trim())
      .filter((_, idx, arr) => {
        if (delimiter === "|" && (idx === 0 || idx === arr.length - 1)) {
          return arr[idx] !== "";
        }
        return true;
      });

    // Format 11 kolom: Minggu | Sesi | Gender | Komponen | TKJI | IMT | Nama Latihan | Panduan | Intensitas | Durasi | Istirahat
    if (cols.length >= 9) {
      const week = Math.min(8, Math.max(1, parseInt(cols[0], 10) || 1));
      const meeting = Math.min(3, Math.max(1, parseInt(cols[1], 10) || 1));
      const gender = normalizeGenderVal(cols[2]);
      const component = normalizeComponentKey(cols[3], gender);
      const tkji = normalizeCanonicalMatch(
        cols[4],
        CANONICAL_TKJI_CATEGORIES,
        "Sedang"
      );
      const bmi = normalizeCanonicalMatch(
        cols[5],
        CANONICAL_BMI_CATEGORIES,
        "Normal"
      );
      const programName = cols[6];
      const instruction = cols[7] || "Lakukan gerakan secara terkontrol.";
      const intensity = cols[8] || "75%";
      const duration = Math.min(
        180,
        Math.max(1, parseInt(cols[9] || "20", 10) || 20)
      );
      const rest = Math.min(
        600,
        Math.max(
          0,
          cols[10] !== undefined && cols[10] !== ""
            ? parseInt(cols[10], 10) || 0
            : component.startsWith("lari_")
            ? 0
            : 60
        )
      );

      if (programName) {
        parsed.push({
          gender,
          component,
          tkji_category: tkji,
          bmi_category: bmi,
          phase: defaultPhaseForWeek(week),
          week,
          meeting,
          program_name: programName,
          instruction_id: instruction,
          intensity,
          duration_min: duration,
          rest_time_sec: rest,
        });
      }
    }
  });

  return parsed;
}

function sortByCanonicalOrder(list: string[], orderRef: string[]): string[] {
  return [...list].sort((a, b) => {
    const idxA = orderRef.indexOf(a);
    const idxB = orderRef.indexOf(b);
    if (idxA === -1 && idxB === -1) return a.localeCompare(b);
    if (idxA === -1) return 1;
    if (idxB === -1) return -1;
    return idxA - idxB;
  });
}

function extractWeekFromLog(row: FittPracticeLogRow): number | null {
  const slot = extractFittSlotCode(row);
  if (slot) {
    const m = slot.match(/^W([1-8])-M([1-3])$/);
    if (m && m[1]) return parseInt(m[1], 10);
  }
  const fallback = String(row.unit_name || "").match(
    /W([1-8])\s*[-·]\s*M([1-3])/i
  );
  if (fallback && fallback[1]) return parseInt(fallback[1], 10);
  return null;
}

function parseReadinessJson(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null;
  if (typeof raw === "object") return raw as Record<string, unknown>;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return typeof parsed === "object" && parsed !== null
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }
  return null;
}

function normalizeReadinessRules(raw: unknown): ReadinessRules {
  if (!raw || typeof raw !== "object") {
    return JSON.parse(JSON.stringify(DEFAULT_READINESS_RULES));
  }
  const rec = raw as Record<string, unknown>;
  const sleepScores = (rec.sleep_scores as Record<string, unknown>) || {};
  const muscleScores = (rec.muscle_scores as Record<string, unknown>) || {};
  const rawTiers =
    Array.isArray(rec.tiers) && rec.tiers.length > 0
      ? (rec.tiers as Array<Record<string, unknown>>)
      : DEFAULT_READINESS_RULES.tiers;

  return {
    sleep_optimal_min: Number(rec.sleep_optimal_min ?? 7.0),
    sleep_optimal_max: Number(rec.sleep_optimal_max ?? 9.0),
    sleep_moderate_min: Number(rec.sleep_moderate_min ?? 6.0),
    sleep_low_threshold: Number(rec.sleep_low_threshold ?? 5.5),
    sleep_scores: {
      optimal: Number(sleepScores.optimal ?? 40),
      moderate: Number(sleepScores.moderate ?? 28),
      low: Number(sleepScores.low ?? 15),
    },
    muscle_scores: {
      Segar: Number(muscleScores["Segar"] ?? 35),
      "Sedikit Pegal": Number(muscleScores["Sedikit Pegal"] ?? 24),
      Kelelahan: Number(muscleScores["Kelelahan"] ?? 12),
    },
    hydration_target_glasses: Number(rec.hydration_target_glasses ?? 8),
    hydration_ml_per_glass: Number(rec.hydration_ml_per_glass ?? 250),
    hydration_max_score: Number(rec.hydration_max_score ?? 25),
    tiers: rawTiers.slice(0, 3).map((t, idx) => {
      const fb =
        DEFAULT_READINESS_RULES.tiers[idx] || DEFAULT_READINESS_RULES.tiers[2];
      return {
        min_score: Number(t?.min_score ?? fb.min_score),
        duration_multiplier: Number(
          t?.duration_multiplier ?? fb.duration_multiplier
        ),
        extra_rest_sec: Number(t?.extra_rest_sec ?? fb.extra_rest_sec),
        label: String(t?.label ?? fb.label),
      };
    }),
  };
}

export default function ProgramPage() {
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

  const [algorithms, setAlgorithms] = useState<FitnessAlgorithmRow[]>([]);
  const [fittLogs, setFittLogs] = useState<FittPracticeLogRow[]>([]);
  const [totalDbCount, setTotalDbCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  // Tab Utama & Mode Tampilan Resep
  const [activeViewTab, setActiveViewTab] = useState<"matrix" | "analytics">(
    "matrix"
  );
  const [recipeViewMode, setRecipeViewMode] = useState<"cards" | "table">(
    "cards"
  );

  // State Pengaturan Kesiapan Harian
  const [readinessRules, setReadinessRules] = useState<ReadinessRules>(
    normalizeReadinessRules(null)
  );
  const [readinessDraft, setReadinessDraft] = useState<ReadinessRules>(
    normalizeReadinessRules(null)
  );
  const [readinessUpdatedAt, setReadinessUpdatedAt] = useState<string>("");
  const [isReadinessModalOpen, setIsReadinessModalOpen] = useState(false);
  const [isSavingReadiness, setIsSavingReadiness] = useState(false);

  // Filter State
  const [filterGender, setFilterGender] = useState<string>("all");
  const [filterTkji, setFilterTkji] = useState<string>("all");
  const [filterBmi, setFilterBmi] = useState<string>("all");
  const [filterComponent, setFilterComponent] = useState<string>("all");
  const [filterWeek, setFilterWeek] = useState<number | "all">("all");
  const [filterPhase, setFilterPhase] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const filterContainerRef = useRef<HTMLDivElement>(null);

  // Multi-Select & Bulk Edit State
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkAdjustModalOpen, setIsBulkAdjustModalOpen] = useState(false);
  const [bulkAdjustDraft, setBulkAdjustDraft] = useState({
    phase: "",
    intensity: "",
    duration_min: "",
    rest_time_sec: "",
  });
  const [isSavingBulkAdjust, setIsSavingBulkAdjust] = useState(false);

  // Modal Bulk Import Excel
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [bulkRawText, setBulkRawText] = useState("");
  const [isSavingBulkImport, setIsSavingBulkImport] = useState(false);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(24);
  const [jumpPageInput, setJumpPageInput] = useState("");

  // Modal Create / Edit State (Bebas Native <select>)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editData, setEditData] = useState<EditAlgorithmDraft | null>(null);

  // Modal Konfirmasi Hapus (Satuan / Massal)
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        filterContainerRef.current &&
        !filterContainerRef.current.contains(e.target as Node)
      ) {
        setOpenDropdown(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenDropdown(null);
        setIsModalOpen(false);
        setIsReadinessModalOpen(false);
        if (!isSavingBulkImport) setIsBulkImportOpen(false);
        if (!isSavingBulkAdjust) setIsBulkAdjustModalOpen(false);
        if (!isDeleting) setDeleteTarget(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDeleting, isSavingBulkImport, isSavingBulkAdjust]);

  const fetchAllAlgorithms = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      setFetchError(null);
      try {
        const [countRes, settingsRes, allPracticeRows] = await Promise.all([
          supabase
            .from("fitness_algorithms")
            .select("*", { count: "exact", head: true }),
          supabase
            .from("app_settings")
            .select("value, updated_at")
            .eq("key", "daily_readiness_rules")
            .maybeSingle(),
          fetchAllRows<FittPracticeLogRow>(async (from, to) => {
            const { data, error } = await supabase
              .from("optional_practices")
              .select(
                "id, student_id, unit_name, slot_code, algorithm_id, rpe_level, readiness_json, duration_actual_min, created_at"
              )
              .order("created_at", { ascending: false })
              .range(from, to);
            return {
              data: (data as FittPracticeLogRow[] | null) ?? null,
              error,
            };
          }),
        ]);

        if (countRes.error) throw countRes.error;

        if (settingsRes.data?.value) {
          const parsedRules = normalizeReadinessRules(settingsRes.data.value);
          setReadinessRules(parsedRules);
          setReadinessDraft(parsedRules);
          setReadinessUpdatedAt(String(settingsRes.data.updated_at || ""));
        }

        const onlyFittLogs = allPracticeRows.filter((op) =>
          isFittWorkoutLog(op)
        );
        setFittLogs(onlyFittLogs);

        const count = countRes.count || 0;
        const batchSize = 1000;
        let combined: FitnessAlgorithmRow[] = [];

        if (count > 0) {
          const totalBatches = Math.ceil(count / batchSize);
          const batchPromises = [];

          for (let i = 0; i < totalBatches; i++) {
            const from = i * batchSize;
            const to = from + batchSize - 1;
            batchPromises.push(
              supabase
                .from("fitness_algorithms")
                .select("*")
                .order("week", { ascending: true })
                .order("meeting", { ascending: true })
                .order("id", { ascending: true })
                .range(from, to)
            );
          }

          const results = await Promise.all(batchPromises);
          results.forEach((res) => {
            if (res.data && res.data.length > 0) {
              combined = combined.concat(res.data as FitnessAlgorithmRow[]);
            }
          });
        }

        setAlgorithms(combined);
        setTotalDbCount(combined.length);
        setCurrentPage(1);

        const nowStr = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowStr);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Data Program Diperbarui",
            `${combined.length.toLocaleString("id-ID")} resep latihan & ${onlyFittLogs.length} catatan sesi siswa dimuat.`,
            "success"
          );
        }
      } catch (error: unknown) {
        const msg =
          error instanceof Error
            ? error.message
            : "Periksa koneksi internet lalu muat ulang.";
        setFetchError(msg);
        triggerDynamicIsland("Gagal Memuat Program Latihan", msg, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  useEffect(() => {
    fetchAllAlgorithms(false);
  }, [fetchAllAlgorithms]);

  const algorithmByIdMap = useMemo(() => {
    const map = new Map<string, FitnessAlgorithmRow>();
    algorithms.forEach((a) => {
      if (a.id) map.set(a.id, a);
    });
    return map;
  }, [algorithms]);

  // ANALITIK PELAKSANAAN LATIHAN SISWA
  const fittAnalytics = useMemo(() => {
    const uniqueStudents = new Set<string>();
    let rpeSum = 0;
    let rpeCount = 0;
    let heavySessions = 0;
    let durationSum = 0;
    let durationCount = 0;

    let tierOptimal = 0;
    let tierAdapt = 0;
    let tierRecovery = 0;

    const weekCounts: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
      6: 0,
      7: 0,
      8: 0,
    };

    const recipeStatsMap = new Map<
      string,
      {
        key: string;
        algorithmId: string | null;
        title: string;
        component: string;
        sessions: number;
        rpeSum: number;
        rpeCount: number;
        heavyCount: number;
        durationSum: number;
        durationCount: number;
      }
    >();

    fittLogs.forEach((log) => {
      if (log.student_id) uniqueStudents.add(log.student_id);

      const wk = extractWeekFromLog(log);
      if (wk !== null && weekCounts[wk] !== undefined) {
        weekCounts[wk] += 1;
      }

      const rpe = Number(log.rpe_level);
      if (Number.isFinite(rpe) && rpe >= 1 && rpe <= 5) {
        rpeSum += rpe;
        rpeCount += 1;
        if (rpe >= 4) heavySessions += 1;
      }

      const dur = Number(log.duration_actual_min);
      if (Number.isFinite(dur) && dur > 0) {
        durationSum += dur;
        durationCount += 1;
      }

      const rd = parseReadinessJson(log.readiness_json);
      if (rd) {
        const score = Number(rd.score ?? rd.readiness_score);
        const mult = Number(rd.duration_multiplier ?? rd.multiplier);
        if (
          (Number.isFinite(mult) && mult >= 0.99) ||
          (Number.isFinite(score) && score >= 80)
        ) {
          tierOptimal += 1;
        } else if (
          (Number.isFinite(mult) && mult >= 0.85) ||
          (Number.isFinite(score) && score >= 60)
        ) {
          tierAdapt += 1;
        } else {
          tierRecovery += 1;
        }
      }

      const linkedAlgo = log.algorithm_id
        ? algorithmByIdMap.get(log.algorithm_id)
        : null;
      const cleanName =
        linkedAlgo?.program_name ||
        String(log.unit_name || "")
          .replace(/^W\d+-M\d+:\s*/i, "")
          .trim() ||
        "Sesi Latihan FITT";
      const recKey = log.algorithm_id || cleanName.toLowerCase();

      if (!recipeStatsMap.has(recKey)) {
        recipeStatsMap.set(recKey, {
          key: recKey,
          algorithmId: linkedAlgo?.id || null,
          title: cleanName,
          component: linkedAlgo?.component || "",
          sessions: 0,
          rpeSum: 0,
          rpeCount: 0,
          heavyCount: 0,
          durationSum: 0,
          durationCount: 0,
        });
      }
      const entry = recipeStatsMap.get(recKey)!;
      entry.sessions += 1;
      if (Number.isFinite(rpe) && rpe >= 1 && rpe <= 5) {
        entry.rpeSum += rpe;
        entry.rpeCount += 1;
        if (rpe >= 4) entry.heavyCount += 1;
      }
      if (Number.isFinite(dur) && dur > 0) {
        entry.durationSum += dur;
        entry.durationCount += 1;
      }
    });

    const readinessTotal = tierOptimal + tierAdapt + tierRecovery;
    const weeklyCompletion = [1, 2, 3, 4, 5, 6, 7, 8].map((w) => ({
      week: w,
      count: weekCounts[w] || 0,
    }));

    const recipeInsights = Array.from(recipeStatsMap.values())
      .map((item) => ({
        ...item,
        avgRpe:
          item.rpeCount > 0
            ? Number((item.rpeSum / item.rpeCount).toFixed(1))
            : 0,
        avgDuration:
          item.durationCount > 0
            ? Math.round(item.durationSum / item.durationCount)
            : 0,
      }))
      .sort((a, b) => {
        if (b.avgRpe !== a.avgRpe) return b.avgRpe - a.avgRpe;
        return b.sessions - a.sessions;
      });

    return {
      totalSessions: fittLogs.length,
      uniqueStudentsCount: uniqueStudents.size,
      avgRpe: rpeCount > 0 ? Number((rpeSum / rpeCount).toFixed(1)) : 0,
      heavySessions,
      avgActualDuration:
        durationCount > 0 ? Math.round(durationSum / durationCount) : 0,
      tierOptimal,
      tierAdapt,
      tierRecovery,
      readinessTotal,
      weeklyCompletion,
      recipeInsights,
    };
  }, [fittLogs, algorithmByIdMap]);

  const uniqueGenders = useMemo(() => {
    const found = Array.from(
      new Set(
        algorithms.map((a) => String(a.gender || "").trim()).filter(Boolean)
      )
    );
    return found.length > 0 ? found : ["L", "P"];
  }, [algorithms]);

  const uniqueTkjiList = useMemo(() => {
    const found = Array.from(
      new Set(algorithms.map((a) => a.tkji_category).filter(Boolean))
    );
    return found.length > 0
      ? sortByCanonicalOrder(found, CANONICAL_TKJI_CATEGORIES)
      : CANONICAL_TKJI_CATEGORIES;
  }, [algorithms]);

  const uniqueBmiList = useMemo(() => {
    const found = Array.from(
      new Set(algorithms.map((a) => a.bmi_category).filter(Boolean))
    );
    const merged = Array.from(new Set([...CANONICAL_BMI_CATEGORIES, ...found]));
    return sortByCanonicalOrder(merged, CANONICAL_BMI_CATEGORIES);
  }, [algorithms]);

  const uniqueComponentList = useMemo(() => {
    return Array.from(
      new Set(
        algorithms
          .filter(
            (a) => filterGender === "all" || String(a.gender) === filterGender
          )
          .map((a) => String(a.component || "").trim())
          .filter(Boolean)
      )
    );
  }, [algorithms, filterGender]);

  const uniquePhasesSummary = useMemo(() => {
    const map: Record<string, { count: number; sumMin: number }> = {};
    algorithms.forEach((a) => {
      if (filterGender !== "all" && String(a.gender) !== filterGender) return;
      if (filterTkji !== "all" && String(a.tkji_category) !== filterTkji) {
        return;
      }
      if (filterBmi !== "all" && String(a.bmi_category) !== filterBmi) return;
      if (
        filterComponent !== "all" &&
        String(a.component) !== filterComponent
      ) {
        return;
      }
      if (filterWeek !== "all" && Number(a.week) !== filterWeek) return;

      const ph = normalizePhaseName(a.phase, Number(a.week) || 1);
      if (!map[ph]) map[ph] = { count: 0, sumMin: 0 };
      map[ph].count += 1;
      map[ph].sumMin += Number(a.duration_min) || 0;
    });

    const sortedNames = sortByCanonicalOrder(
      Object.keys(map),
      CANONICAL_PHASES
    );
    return sortedNames.map((name) => ({
      name,
      count: map[name].count,
      avgMin:
        map[name].count > 0 ? Math.round(map[name].sumMin / map[name].count) : 0,
    }));
  }, [
    algorithms,
    filterGender,
    filterTkji,
    filterBmi,
    filterComponent,
    filterWeek,
  ]);

  const filteredAlgorithms = useMemo(() => {
    return algorithms.filter((item) => {
      if (filterGender !== "all" && String(item.gender) !== filterGender) {
        return false;
      }
      if (filterTkji !== "all" && String(item.tkji_category) !== filterTkji) {
        return false;
      }
      if (filterBmi !== "all" && String(item.bmi_category) !== filterBmi) {
        return false;
      }
      if (
        filterComponent !== "all" &&
        String(item.component) !== filterComponent
      ) {
        return false;
      }
      if (filterWeek !== "all" && Number(item.week) !== filterWeek) {
        return false;
      }
      if (
        filterPhase !== "all" &&
        normalizePhaseName(item.phase, Number(item.week) || 1) !== filterPhase
      ) {
        return false;
      }

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        String(item.program_name || "").toLowerCase().includes(q) ||
        String(item.phase || "").toLowerCase().includes(q) ||
        String(item.component || "").toLowerCase().includes(q) ||
        getComponentLabel(item.component).toLowerCase().includes(q) ||
        String(item.instruction_id || "").toLowerCase().includes(q) ||
        String(item.intensity || "").toLowerCase().includes(q)
      );
    });
  }, [
    algorithms,
    filterGender,
    filterTkji,
    filterBmi,
    filterComponent,
    filterWeek,
    filterPhase,
    searchQuery,
  ]);

  const weekDistribution = useMemo(() => {
    return [1, 2, 3, 4, 5, 6, 7, 8].map((w) => {
      const count = algorithms.filter((item) => {
        if (filterGender !== "all" && String(item.gender) !== filterGender) {
          return false;
        }
        if (filterTkji !== "all" && String(item.tkji_category) !== filterTkji) {
          return false;
        }
        if (filterBmi !== "all" && String(item.bmi_category) !== filterBmi) {
          return false;
        }
        if (
          filterComponent !== "all" &&
          String(item.component) !== filterComponent
        ) {
          return false;
        }
        if (
          filterPhase !== "all" &&
          normalizePhaseName(item.phase, Number(item.week) || 1) !== filterPhase
        ) {
          return false;
        }
        return Number(item.week) === w;
      }).length;
      return { week: w, count };
    });
  }, [
    algorithms,
    filterGender,
    filterTkji,
    filterBmi,
    filterComponent,
    filterPhase,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    filterGender,
    filterTkji,
    filterBmi,
    filterComponent,
    filterWeek,
    filterPhase,
    searchQuery,
    itemsPerPage,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAlgorithms.length / itemsPerPage)
  );
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredAlgorithms.slice(
    indexOfFirstItem,
    indexOfLastItem
  );

  const { avgDuration, avgRestSec, activeRestCount } = useMemo(() => {
    if (filteredAlgorithms.length === 0) {
      return { avgDuration: 0, avgRestSec: 0, activeRestCount: 0 };
    }
    const sumDur = filteredAlgorithms.reduce(
      (acc, r) => acc + (Number(r.duration_min) || 0),
      0
    );
    let timedSum = 0;
    let timedCount = 0;
    let activeCount = 0;
    filteredAlgorithms.forEach((r) => {
      const rest = Number(r.rest_time_sec) || 0;
      if (rest > 0) {
        timedSum += rest;
        timedCount += 1;
      } else {
        activeCount += 1;
      }
    });
    return {
      avgDuration: Math.round(sumDur / filteredAlgorithms.length),
      avgRestSec: timedCount > 0 ? Math.round(timedSum / timedCount) : 0,
      activeRestCount: activeCount,
    };
  }, [filteredAlgorithms]);

  const filterCoveragePct = useMemo(() => {
    if (algorithms.length === 0) return 0;
    return Math.round((filteredAlgorithms.length / algorithms.length) * 100);
  }, [filteredAlgorithms.length, algorithms.length]);

  const resetAllFilters = () => {
    setFilterGender("all");
    setFilterTkji("all");
    setFilterBmi("all");
    setFilterComponent("all");
    setFilterWeek("all");
    setFilterPhase("all");
    setSearchQuery("");
    triggerDynamicIsland(
      "Filter Dibersihkan",
      "Menampilkan kembali seluruh resep latihan 8 minggu.",
      "info"
    );
  };

  // ========================================================================
  // HANDLERS CRUD SATUAN, DUPLIKAT, BULK IMPORT, & BULK ADJUST
  // ========================================================================
  const openCreateModal = () => {
    const defaultGender = filterGender === "P" ? "P" : "L";
    const defaultWeek = filterWeek !== "all" ? Number(filterWeek) : 1;
    const defaultComp =
      filterComponent !== "all" &&
      COMPONENT_OPTIONS_BY_GENDER[defaultGender].includes(filterComponent)
        ? filterComponent
        : COMPONENT_OPTIONS_BY_GENDER[defaultGender][0];
    const isRunningComp = defaultComp.startsWith("lari_");

    setIsCreating(true);
    setEditData({
      gender: defaultGender,
      component: defaultComp,
      tkji_category: filterTkji !== "all" ? filterTkji : "Sedang",
      bmi_category: filterBmi !== "all" ? filterBmi : "Normal",
      phase:
        filterPhase !== "all"
          ? filterPhase
          : defaultPhaseForWeek(defaultWeek),
      week: defaultWeek,
      meeting: 1,
      program_name: "",
      instruction_id: "",
      intensity: "75%",
      duration_min: 20,
      rest_time_sec: isRunningComp ? 0 : 60,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (row: FitnessAlgorithmRow) => {
    setIsCreating(false);
    setEditData({
      id: row.id,
      gender: row.gender || "L",
      component: row.component || "lari_60m",
      tkji_category: row.tkji_category || "Sedang",
      bmi_category: row.bmi_category || "Normal",
      phase: normalizePhaseName(row.phase, Number(row.week) || 1),
      week: row.week ?? 1,
      meeting: row.meeting ?? 1,
      program_name: row.program_name || "",
      instruction_id: row.instruction_id || "",
      intensity: row.intensity || "75%",
      duration_min:
        row.duration_min === null || row.duration_min === undefined
          ? 20
          : Number(row.duration_min),
      rest_time_sec:
        row.rest_time_sec === null || row.rest_time_sec === undefined
          ? 0
          : Number(row.rest_time_sec),
    });
    setIsModalOpen(true);
  };

  const openDuplicateModal = (row: FitnessAlgorithmRow) => {
    const nextMeeting = Number(row.meeting) < 3 ? Number(row.meeting) + 1 : 1;
    const nextWeek =
      Number(row.meeting) >= 3 && Number(row.week) < 8
        ? Number(row.week) + 1
        : Number(row.week) || 1;

    setIsCreating(true);
    setEditData({
      gender: row.gender || "L",
      component: row.component || "lari_60m",
      tkji_category: row.tkji_category || "Sedang",
      bmi_category: row.bmi_category || "Normal",
      phase: defaultPhaseForWeek(nextWeek),
      week: nextWeek,
      meeting: nextMeeting,
      program_name: `${row.program_name || "Resep Latihan"} (Salinan)`,
      instruction_id: row.instruction_id || "",
      intensity: row.intensity || "75%",
      duration_min: Number(row.duration_min) || 20,
      rest_time_sec: Number(row.rest_time_sec) || 0,
    });
    setIsModalOpen(true);
  };

  const handleModalGenderChange = (nextGender: string) => {
    setEditData((prev) => {
      if (!prev) return prev;
      let nextComp = String(prev.component || "");
      if (nextGender === "P") {
        if (nextComp === "pull_up") nextComp = "gantung_siku";
        if (nextComp === "lari_1200m") nextComp = "lari_1000m";
      } else {
        if (nextComp === "gantung_siku") nextComp = "pull_up";
        if (nextComp === "lari_1000m") nextComp = "lari_1200m";
      }
      const allowed = COMPONENT_OPTIONS_BY_GENDER[nextGender] || [];
      if (allowed.length > 0 && !allowed.includes(nextComp)) {
        nextComp = allowed[0];
      }
      return { ...prev, gender: nextGender, component: nextComp };
    });
  };

  const handleSaveAlgorithm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editData || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const parsedWeek = Math.min(8, Math.max(1, Number(editData.week) || 1));
      const parsedMeeting = Math.min(
        3,
        Math.max(1, Number(editData.meeting) || 1)
      );
      const parsedDuration = Number(editData.duration_min);
      const finalDuration =
        Number.isFinite(parsedDuration) && parsedDuration > 0
          ? Math.round(parsedDuration)
          : 20;

      const rawRest = editData.rest_time_sec;
      const parsedRest =
        rawRest === "" || rawRest === null || rawRest === undefined
          ? 0
          : Number(rawRest);
      const finalRest =
        Number.isFinite(parsedRest) && parsedRest >= 0
          ? Math.round(parsedRest)
          : 0;

      const payload = {
        gender: String(editData.gender || "L")
          .trim()
          .toUpperCase(),
        component: String(editData.component || "").trim(),
        tkji_category: String(editData.tkji_category || "Sedang").trim(),
        bmi_category: String(editData.bmi_category || "Normal").trim(),
        phase: normalizePhaseName(editData.phase, parsedWeek),
        week: parsedWeek,
        meeting: parsedMeeting,
        program_name: String(editData.program_name || "").trim(),
        instruction_id: String(editData.instruction_id || "").trim(),
        intensity: String(editData.intensity || "").trim(),
        duration_min: finalDuration,
        rest_time_sec: finalRest,
      };

      if (isCreating) {
        const { data, error } = await supabase
          .from("fitness_algorithms")
          .insert([payload])
          .select()
          .single();
        if (error) throw error;
        setAlgorithms((prev) => [data as FitnessAlgorithmRow, ...prev]);
        setTotalDbCount((prev) => prev + 1);
        triggerDynamicIsland(
          "Resep Latihan Ditambahkan",
          `Minggu ${payload.week} Sesi ${payload.meeting} (${getComponentLabel(
            payload.component
          )}) tersimpan.`,
          "success"
        );
      } else if (editData.id) {
        const { error } = await supabase
          .from("fitness_algorithms")
          .update(payload)
          .eq("id", editData.id);
        if (error) throw error;
        setAlgorithms((prev) =>
          prev.map((alg) =>
            alg.id === editData.id ? { ...alg, ...payload } : alg
          )
        );
        triggerDynamicIsland(
          "Resep Latihan Diperbarui",
          `Minggu ${payload.week} Sesi ${payload.meeting} (${
            finalRest === 0 ? "Pulih Aktif" : `Jeda ${finalRest} detik`
          }) berhasil disimpan.`,
          "success"
        );
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Resep", msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Bulk Import Excel
  const bulkPreviewAlgorithms = useMemo(
    () => parseBulkAlgorithmsText(bulkRawText),
    [bulkRawText]
  );

  const handleSaveBulkImport = async () => {
    if (bulkPreviewAlgorithms.length === 0 || isSavingBulkImport) return;
    setIsSavingBulkImport(true);
    try {
      const { data, error } = await supabase
        .from("fitness_algorithms")
        .insert(bulkPreviewAlgorithms)
        .select("*");
      if (error) throw error;

      const inserted = (data as FitnessAlgorithmRow[] | null) || [];
      setAlgorithms((prev) => [...inserted, ...prev]);
      setTotalDbCount((prev) => prev + inserted.length);
      setBulkRawText("");
      setIsBulkImportOpen(false);
      triggerDynamicIsland(
        "Resep Massal Ditambahkan",
        `${inserted.length} resep latihan berhasil masuk ke matriks FITT.`,
        "success"
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal menyimpan impor massal.";
      triggerDynamicIsland("Gagal Mengimpor Resep", msg, "error");
    } finally {
      setIsSavingBulkImport(false);
    }
  };

  // Multi-Select Helpers & Bulk Update
  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectCurrentPage = () => {
    const pageIds = currentItems.map((r) => r.id);
    const allSelected =
      pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleSaveBulkAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0 || isSavingBulkAdjust) return;

    const patch: Record<string, string | number> = {};
    if (bulkAdjustDraft.phase.trim()) patch.phase = bulkAdjustDraft.phase.trim();
    if (bulkAdjustDraft.intensity.trim()) {
      patch.intensity = bulkAdjustDraft.intensity.trim();
    }
    if (bulkAdjustDraft.duration_min.trim() !== "") {
      const d = Math.min(
        180,
        Math.max(1, parseInt(bulkAdjustDraft.duration_min, 10) || 20)
      );
      patch.duration_min = d;
    }
    if (bulkAdjustDraft.rest_time_sec.trim() !== "") {
      const r = Math.min(
        600,
        Math.max(0, parseInt(bulkAdjustDraft.rest_time_sec, 10) || 0)
      );
      patch.rest_time_sec = r;
    }

    if (Object.keys(patch).length === 0) {
      triggerDynamicIsland(
        "Belum Ada Nilai Diisi",
        "Isi minimal satu kolom (Fase, Intensitas, Durasi, atau Jeda) untuk diterapkan.",
        "error"
      );
      return;
    }

    setIsSavingBulkAdjust(true);
    try {
      const { error } = await supabase
        .from("fitness_algorithms")
        .update(patch)
        .in("id", selectedIds);
      if (error) throw error;

      const selectedSet = new Set(selectedIds);
      setAlgorithms((prev) =>
        prev.map((row) =>
          selectedSet.has(row.id)
            ? { ...row, ...(patch as Partial<FitnessAlgorithmRow>) }
            : row
        )
      );

      setIsBulkAdjustModalOpen(false);
      setBulkAdjustDraft({
        phase: "",
        intensity: "",
        duration_min: "",
        rest_time_sec: "",
      });
      triggerDynamicIsland(
        `${selectedIds.length} Resep Dikalibrasi`,
        "Pembaruan massal langsung tersinkron ke aplikasi mobile.",
        "success"
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal memperbarui resep massal.";
      triggerDynamicIsland("Gagal Kalibrasi Massal", msg, "error");
    } finally {
      setIsSavingBulkAdjust(false);
    }
  };

  // Konfirmasi Hapus (Satuan atau Massal)
  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.kind === "single") {
        const target = deleteTarget.item;
        const { error } = await supabase
          .from("fitness_algorithms")
          .delete()
          .eq("id", target.id);
        if (error) throw error;

        const deletedLabel = `Minggu ${target.week} Sesi ${target.meeting} (${
          target.program_name || "Resep"
        })`;
        setAlgorithms((prev) => prev.filter((a) => a.id !== target.id));
        setSelectedIds((prev) => prev.filter((id) => id !== target.id));
        setTotalDbCount((prev) => Math.max(0, prev - 1));
        setDeleteTarget(null);
        triggerDynamicIsland(
          "Resep Latihan Dihapus",
          `${deletedLabel} telah dihapus dari daftar.`,
          "info"
        );
      } else {
        const ids = deleteTarget.ids;
        const { error } = await supabase
          .from("fitness_algorithms")
          .delete()
          .in("id", ids);
        if (error) throw error;

        const idSet = new Set(ids);
        setAlgorithms((prev) => prev.filter((a) => !idSet.has(a.id)));
        setTotalDbCount((prev) => Math.max(0, prev - ids.length));
        setSelectedIds([]);
        setIsSelectMode(false);
        setDeleteTarget(null);
        triggerDynamicIsland(
          `${ids.length} Resep Dihapus`,
          "Resep terpilih telah dihapus permanen dari matriks FITT.",
          "info"
        );
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menghapus Resep", msg, "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const openReadinessModal = () => {
    setReadinessDraft(normalizeReadinessRules(readinessRules));
    setIsReadinessModalOpen(true);
  };

  const handleSaveReadinessRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingReadiness) return;

    const cleanTiers = (readinessDraft.tiers || [])
      .map((t) => ({
        min_score: Math.min(100, Math.max(0, Number(t.min_score) || 0)),
        duration_multiplier: Number(
          Math.min(
            1.2,
            Math.max(0.5, Number(t.duration_multiplier) || 1.0)
          ).toFixed(2)
        ),
        extra_rest_sec: Math.min(
          120,
          Math.max(0, Number(t.extra_rest_sec) || 0)
        ),
        label: String(t.label || "").trim() || "Penyesuaian Dosis",
      }))
      .sort((a, b) => b.min_score - a.min_score);

    const payloadValue: ReadinessRules = {
      sleep_optimal_min: Math.min(
        10,
        Math.max(4, Number(readinessDraft.sleep_optimal_min) || 7.0)
      ),
      sleep_optimal_max: Math.min(
        12,
        Math.max(6, Number(readinessDraft.sleep_optimal_max) || 9.0)
      ),
      sleep_moderate_min: Math.min(
        9,
        Math.max(3, Number(readinessDraft.sleep_moderate_min) || 6.0)
      ),
      sleep_low_threshold: Math.min(
        8,
        Math.max(3, Number(readinessDraft.sleep_low_threshold) || 5.5)
      ),
      sleep_scores: {
        optimal: Math.min(
          60,
          Math.max(0, Number(readinessDraft.sleep_scores?.optimal) || 40)
        ),
        moderate: Math.min(
          60,
          Math.max(0, Number(readinessDraft.sleep_scores?.moderate) || 28)
        ),
        low: Math.min(
          60,
          Math.max(0, Number(readinessDraft.sleep_scores?.low) || 15)
        ),
      },
      muscle_scores: {
        Segar: Math.min(
          60,
          Math.max(0, Number(readinessDraft.muscle_scores?.["Segar"]) || 35)
        ),
        "Sedikit Pegal": Math.min(
          60,
          Math.max(
            0,
            Number(readinessDraft.muscle_scores?.["Sedikit Pegal"]) || 24
          )
        ),
        Kelelahan: Math.min(
          60,
          Math.max(
            0,
            Number(readinessDraft.muscle_scores?.["Kelelahan"]) || 12
          )
        ),
      },
      hydration_target_glasses: Math.min(
        16,
        Math.max(4, Number(readinessDraft.hydration_target_glasses) || 8)
      ),
      hydration_ml_per_glass: Math.min(
        500,
        Math.max(100, Number(readinessDraft.hydration_ml_per_glass) || 250)
      ),
      hydration_max_score: Math.min(
        50,
        Math.max(5, Number(readinessDraft.hydration_max_score) || 25)
      ),
      tiers: cleanTiers,
    };

    if (payloadValue.sleep_optimal_min > payloadValue.sleep_optimal_max) {
      triggerDynamicIsland(
        "Rentang Jam Tidur Tidak Valid",
        "Batas minimal tidur ideal tidak boleh melebihi batas maksimalnya.",
        "error"
      );
      return;
    }

    setIsSavingReadiness(true);
    try {
      const nowIso = new Date().toISOString();
      const { error } = await supabase.from("app_settings").upsert(
        [
          {
            key: "daily_readiness_rules",
            value: payloadValue,
            description:
              "Aturan penilaian kesiapan harian siswa (jam tidur, kondisi otot, asupan air) untuk menyesuaikan dosis latihan 8 minggu.",
            updated_at: nowIso,
          },
        ],
        { onConflict: "key" }
      );
      if (error) throw error;

      setReadinessRules(payloadValue);
      setReadinessDraft(payloadValue);
      setReadinessUpdatedAt(nowIso);
      setIsReadinessModalOpen(false);
      triggerDynamicIsland(
        "Pengaturan Kesiapan Tersimpan",
        "Penyesuaian dosis otomatis langsung berlaku di aplikasi HP siswa.",
        "success"
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Pengaturan", msg, "error");
    } finally {
      setIsSavingReadiness(false);
    }
  };

  const handleExportCSV = () => {
    if (filteredAlgorithms.length === 0) {
      triggerDynamicIsland(
        "Daftar Masih Kosong",
        "Tidak ada resep latihan pada pilihan filter saat ini.",
        "error"
      );
      return;
    }
    downloadCsvFile(
      `Daftar_Program_Latihan_EduFit_${filteredAlgorithms.length}_Resep.csv`,
      [
        [
          "Minggu",
          "Pertemuan",
          "Jenis Kelamin",
          "Komponen",
          "Kategori TKJI",
          "Kategori IMT",
          "Fase",
          "Nama Latihan",
          "Panduan Gerakan",
          "Intensitas",
          "Durasi (Menit)",
          "Istirahat (Detik)",
        ],
        ...filteredAlgorithms.map((r) => [
          r.week,
          r.meeting,
          r.gender === "P" ? "Putri" : "Putra",
          getComponentLabel(r.component),
          r.tkji_category || "",
          r.bmi_category || "",
          normalizePhaseName(r.phase, Number(r.week) || 1),
          r.program_name || "",
          r.instruction_id || "",
          r.intensity || "",
          r.duration_min ?? 0,
          r.rest_time_sec ?? 0,
        ]),
      ]
    );
    triggerDynamicIsland(
      "Daftar Program Diunduh",
      `${filteredAlgorithms.length.toLocaleString(
        "id-ID"
      )} resep latihan siap dibuka di Excel.`,
      "success"
    );
  };

  const handleJumpPage = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseInt(jumpPageInput, 10);
    if (!isNaN(p) && p >= 1 && p <= totalPages) {
      setCurrentPage(p);
      setJumpPageInput("");
    } else {
      triggerDynamicIsland(
        "Nomor Halaman Tidak Sesuai",
        `Masukkan angka halaman antara 1 sampai ${totalPages}.`,
        "error"
      );
    }
  };

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, currentPage - 2);
    const end = Math.min(totalPages, currentPage + 2);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [currentPage, totalPages]);

  if (!mounted) return null;

  const hasActiveFilter =
    filterGender !== "all" ||
    filterTkji !== "all" ||
    filterBmi !== "all" ||
    filterComponent !== "all" ||
    filterWeek !== "all" ||
    filterPhase !== "all" ||
    searchQuery.trim() !== "";

  const modalGender = String(editData?.gender || "L").toUpperCase();
  const modalComponentChoices =
    COMPONENT_OPTIONS_BY_GENDER[modalGender] || COMPONENT_OPTIONS_BY_GENDER.L;
  const maxWeekCount = Math.max(1, ...weekDistribution.map((d) => d.count));
  const maxWeeklyDone = Math.max(
    1,
    ...fittAnalytics.weeklyCompletion.map((w) => w.count)
  );

  const readinessMaxScoreSum =
    (Number(readinessDraft.sleep_scores?.optimal) || 0) +
    (Number(readinessDraft.muscle_scores?.["Segar"]) || 0) +
    (Number(readinessDraft.hydration_max_score) || 0);
  const readinessHydrationTargetMl =
    (Number(readinessDraft.hydration_target_glasses) || 0) *
    (Number(readinessDraft.hydration_ml_per_glass) || 0);

  const allOnPageSelected =
    currentItems.length > 0 &&
    currentItems.every((r) => selectedIds.includes(r.id));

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
          ZONA 1: COMMAND HEADER & 3 ANGKA UTAMA
         ==================================================================== */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-5 sm:gap-7 pb-6 mb-6 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium mb-3">
            <span className="inline-flex items-center rounded-full border border-[var(--ref-border-strong)] bg-[var(--ref-card-solid)]/80 px-3 py-1 text-[11px] font-medium">
              Rencana Latihan FITT
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] px-3 py-1 text-[11px] text-[var(--ref-text-secondary)]">
              <Dumbbell size={12.5} className="text-role-accent shrink-0" />
              <span>Rekomendasi Kebugaran Kelas XII (8 Minggu)</span>
            </span>
            <button
              type="button"
              onClick={() => fetchAllAlgorithms(true)}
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
            Program Latihan{" "}
            <span className="text-role-accent">8 Minggu</span>
          </h1>

          {/* PILIHAN TAB UTAMA */}
          <div className="inline-grid grid-cols-2 gap-1 p-1 rounded-full mt-4 edufit-surface-subtle w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveViewTab("matrix")}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                activeViewTab === "matrix"
                  ? "seg-btn-active font-semibold shadow-sm"
                  : "seg-btn-idle"
              }`}
            >
              <Dumbbell size={13} />
              <span>
                Daftar Resep ({algorithms.length.toLocaleString("id-ID")})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveViewTab("analytics")}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                activeViewTab === "analytics"
                  ? "seg-btn-active font-semibold shadow-sm"
                  : "seg-btn-idle"
              }`}
            >
              <BarChart3 size={13} />
              <span>Pelaksanaan Siswa ({fittAnalytics.totalSessions})</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none">
              {isLoading ? "—" : algorithms.length.toLocaleString("id-ID")}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2">
              Total Resep
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-[#c76d45] dark:text-[#df865e]">
              {isLoading ? "—" : fittAnalytics.totalSessions}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-65 mt-2">
              Sesi Selesai
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-role-accent">
              {isLoading ? "—" : `${avgDuration}m`}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2">
              Rata Durasi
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
                Data Program FITT Gagal Dimuat
              </p>
              <p className="text-xs opacity-85 mt-0.5 break-words">
                {fetchError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchAllAlgorithms(true)}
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
            <span className="truncate">Cakupan Matriks</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              {filterCoveragePct}%
            </span>
          </div>
          <div className="min-h-[58px] py-3 px-4 sm:px-5 flex items-center justify-between gap-2 telemetry-bar-primary">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight truncate">
              {isLoading ? "—" : filteredAlgorithms.length.toLocaleString("id-ID")}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/12 text-[11px] font-medium text-[#f6c8a8] shrink-0">
              Resep
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={openReadinessModal}
          className="lg:col-span-3 space-y-1.5 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Aturan Kesiapan</span>
            <span className="edufit-tabular text-[#c76d45] dark:text-[#df865e] font-semibold shrink-0">
              Ubah
            </span>
          </div>
          <div
            style={SWOOSH_BG_STYLE}
            className="min-h-[58px] py-3 px-4 sm:px-5 rounded-[20px] bg-[#c76d45] text-white flex items-center justify-between gap-2 shadow-sm"
          >
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight">
              {readinessRules.sleep_optimal_min}–
              {readinessRules.sleep_optimal_max} jam
            </span>
            <span className="px-2.5 py-1 rounded-full bg-black/25 border border-white/25 text-[11px] font-medium shrink-0 edufit-tabular">
              {readinessRules.hydration_target_glasses} Gelas
            </span>
          </div>
        </button>

        <div className="lg:col-span-4 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Rata Durasi &amp; Istirahat</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              24 Sesi · 8 Mgg
            </span>
          </div>
          <div className="min-h-[58px] py-3 px-4 sm:px-5 relative overflow-hidden flex items-center justify-between gap-2 telemetry-bar-striped">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight relative z-10">
              {isLoading ? "—" : `${avgDuration} mnt`}
            </span>
            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#2c705c] text-white relative z-10 shrink-0 edufit-tabular">
              {avgRestSec > 0 ? `Jeda ${avgRestSec} dtk` : "Pulih Aktif"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsBulkImportOpen(true)}
          className="lg:col-span-2 space-y-1.5 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Impor Excel</span>
            <span className="text-role-accent font-semibold shrink-0">
              Massal
            </span>
          </div>
          <div className="min-h-[58px] py-3 pl-4 pr-3 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px]">
            <span className="text-sm sm:text-base font-medium tracking-tight truncate">
              Tempel
            </span>
            <span className="w-8 h-8 rounded-full bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] group-hover:bg-[#2c705c] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
              <ClipboardPaste size={14} />
            </span>
          </div>
        </button>
      </motion.div>

      {/* ====================================================================
          VIEW TAB 2: PEMANTAUAN PELAKSANAAN & EFEKTIVITAS LATIHAN SISWA
         ==================================================================== */}
      {activeViewTab === "analytics" ? (
        <div className="space-y-5 relative z-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              {
                label: "Sesi Tuntas",
                val: fittAnalytics.totalSessions,
                sub: "Catatan latihan masuk",
                icon: Dumbbell,
                tint: "badge-tint-role",
              },
              {
                label: "Siswa Aktif",
                val: fittAnalytics.uniqueStudentsCount,
                sub: "Siswa menjalankan FITT",
                icon: Users,
                tint: "badge-tint-sky",
              },
              {
                label: "Rata Kelelahan",
                val:
                  fittAnalytics.avgRpe > 0 ? `${fittAnalytics.avgRpe}/5` : "—",
                sub: `${fittAnalytics.heavySessions} sesi terasa berat`,
                icon: Flame,
                tint:
                  fittAnalytics.avgRpe >= 4
                    ? "badge-tint-rose"
                    : "badge-tint-amber",
              },
              {
                label: "Durasi Aktual",
                val:
                  fittAnalytics.avgActualDuration > 0
                    ? `${fittAnalytics.avgActualDuration} mnt`
                    : "—",
                sub: "Rata waktu di lapangan",
                icon: Activity,
                tint: "badge-tint-emerald",
              },
            ].map((card, idx) => {
              const IconC = card.icon;
              return (
                <motion.div
                  key={card.label}
                  {...staggerReveal(idx + 1)}
                  className="edufit-card-primary p-4 sm:p-5 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium opacity-70 truncate">
                      {card.label}
                    </span>
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${card.tint}`}
                    >
                      <IconC size={15} />
                    </span>
                  </div>
                  <div>
                    <div className="text-2xl sm:text-3xl font-medium edufit-tabular tracking-tight">
                      {card.val}
                    </div>
                    <p className="text-[11px] opacity-65 mt-0.5 truncate">
                      {card.sub}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <motion.section
              {...staggerReveal(3)}
              className="lg:col-span-7 edufit-card-primary p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-role-accent block">
                    Kepatuhan Program 8 Minggu
                  </span>
                  <h3 className="text-lg sm:text-xl font-medium tracking-[-0.02em]">
                    Jumlah Sesi Selesai per Minggu
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full text-[11px] edufit-tabular font-medium badge-tint-role">
                  Total {fittAnalytics.totalSessions} Sesi
                </span>
              </div>

              <div className="h-44 px-3.5 py-3.5 rounded-2xl bg-[var(--ref-card-subtle)] overflow-x-auto no-scrollbar">
                <div
                  className="grid gap-2 items-end h-full min-w-[260px]"
                  style={{ gridTemplateColumns: "repeat(8, minmax(0, 1fr))" }}
                >
                  {fittAnalytics.weeklyCompletion.map((w) => {
                    const heightPct =
                      w.count <= 0
                        ? 8
                        : Math.max(
                            18,
                            Math.round((w.count / maxWeeklyDone) * 100)
                          );
                    return (
                      <div
                        key={w.week}
                        className="flex flex-col items-center justify-end h-full gap-1.5"
                      >
                        <span className="text-[10.5px] edufit-tabular font-semibold opacity-80">
                          {w.count}
                        </span>
                        <div className="w-6 flex-1 rounded-full flex items-end overflow-hidden p-0.5 chart-track-pill">
                          <motion.div
                            initial={false}
                            animate={{ height: `${heightPct}%` }}
                            transition={{
                              duration: prefersReduced ? 0 : 0.45,
                              ease: MOBILE_FLUID_EASE,
                            }}
                            className={`w-full rounded-full ${
                              w.count > 0
                                ? "bg-[#2c705c]"
                                : "bg-black/10 dark:bg-white/10"
                            }`}
                          />
                        </div>
                        <span className="text-[10.5px] edufit-tabular font-medium opacity-70">
                          M{w.week}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.section>

            <motion.section
              {...staggerReveal(4)}
              className="lg:col-span-5 edufit-card-secondary p-5 sm:p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-semibold text-role-accent">
                    Penyesuaian Kesiapan Harian
                  </span>
                  <button
                    type="button"
                    onClick={openReadinessModal}
                    className="px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer badge-tint-role edufit-tactile"
                  >
                    Ubah Aturan
                  </button>
                </div>
                <h3 className="text-lg sm:text-xl font-medium tracking-[-0.02em]">
                  Distribusi Dosis Latihan Siswa
                </h3>
                <p className="text-xs opacity-65 mt-1 leading-relaxed">
                  Menunjukkan seberapa sering sistem menyesuaikan durasi dan
                  jeda latihan berdasarkan jam tidur, kondisi otot, dan hidrasi.
                </p>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    label: "Dosis Penuh (100% · Siap Optimal)",
                    count: fittAnalytics.tierOptimal,
                    barClass: "bg-[#2c705c]",
                    badge: "badge-tint-emerald",
                  },
                  {
                    label: "Adaptasi Ringan (-10% durasi · +10 dtk jeda)",
                    count: fittAnalytics.tierAdapt,
                    barClass: "bg-[#597a32]",
                    badge: "badge-tint-sky",
                  },
                  {
                    label: "Mode Pemulihan (-20% durasi · +15 dtk jeda)",
                    count: fittAnalytics.tierRecovery,
                    barClass: "bg-[#c76d45]",
                    badge: "badge-tint-amber",
                  },
                ].map((tier) => {
                  const pct =
                    fittAnalytics.readinessTotal > 0
                      ? Math.round(
                          (tier.count / fittAnalytics.readinessTotal) * 100
                        )
                      : 0;
                  return (
                    <div
                      key={tier.label}
                      className="p-3 rounded-2xl bg-[var(--ref-card-solid)] border border-hairline space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium truncate">
                          {tier.label}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] edufit-tabular font-semibold shrink-0 ${tier.badge}`}
                        >
                          {tier.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full overflow-hidden chart-track-pill">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${tier.barClass}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.section>
          </div>

          <motion.section
            {...staggerReveal(5)}
            className="edufit-card-primary p-5 sm:p-6 space-y-4"
          >
            <div className="pb-3 border-b border-hairline">
              <span className="text-xs font-semibold text-role-accent block">
                Evaluasi Beban Latihan
              </span>
              <h3 className="text-lg sm:text-xl font-medium tracking-[-0.02em]">
                Respon Kelelahan Siswa per Resep
              </h3>
              <p className="text-xs opacity-65 mt-0.5">
                Resep dengan rata-rata kelelahan tinggi (&ge; 4/5) dapat
                langsung disesuaikan dosisnya agar aman bagi siswa.
              </p>
            </div>

            {fittAnalytics.recipeInsights.length === 0 ? (
              <div className="py-12 text-center text-sm opacity-60">
                Belum ada catatan pelaksanaan latihan dari aplikasi siswa.
              </div>
            ) : (
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse whitespace-nowrap">
                  <thead>
                    <tr className="border-b border-hairline text-[11px] font-semibold opacity-60">
                      <th className="py-3 px-3">Nama Resep Latihan</th>
                      <th className="py-3 px-3 text-center">Dikerjakan</th>
                      <th className="py-3 px-3 text-center">Rata Kelelahan</th>
                      <th className="py-3 px-3 text-center">Durasi Aktual</th>
                      <th className="py-3 px-3 text-right">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs sm:text-sm">
                    {fittAnalytics.recipeInsights.slice(0, 15).map((item) => {
                      const matchedAlgo = item.algorithmId
                        ? algorithmByIdMap.get(item.algorithmId)
                        : null;
                      const isHeavy = item.avgRpe >= 4;
                      return (
                        <tr
                          key={item.key}
                          className="border-b border-hairline hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                        >
                          <td className="py-3.5 px-3 max-w-[280px]">
                            <p className="font-medium truncate">{item.title}</p>
                            {item.component && (
                              <span className="text-[11px] opacity-65">
                                {getComponentLabel(item.component)}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-3 text-center edufit-tabular font-medium">
                            {item.sessions} sesi
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs edufit-tabular font-medium ${
                                isHeavy
                                  ? "badge-tint-rose"
                                  : item.avgRpe >= 3
                                  ? "badge-tint-amber"
                                  : "badge-tint-emerald"
                              }`}
                            >
                              {item.avgRpe > 0 ? `${item.avgRpe} / 5` : "—"}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-center edufit-tabular">
                            {item.avgDuration > 0
                              ? `${item.avgDuration} mnt`
                              : "—"}
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            {matchedAlgo ? (
                              <button
                                type="button"
                                onClick={() => openEditModal(matchedAlgo)}
                                className="px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer badge-tint-role edufit-tactile inline-flex items-center gap-1.5"
                              >
                                <Edit3 size={12} /> Sesuaikan
                              </button>
                            ) : (
                              <span className="text-[11px] opacity-50">
                                Log Lama
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </motion.section>
        </div>
      ) : (
        /* ==================================================================
           VIEW TAB 1: MANAJEMEN DAFTAR RESEP FITT (FULL CRUD + BULK ACTIONS)
           ================================================================== */
        <>
          {/* ZONA 3: FILTER PROFIL + GRAFIK MINGGU 1-8 (SPLIT ASIMETRIS 8:4) */}
          <div
            className="grid grid-cols-1 xl:grid-cols-12 gap-5 mb-6 relative z-20 items-stretch"
            ref={filterContainerRef}
          >
            <motion.section
              {...staggerReveal(2)}
              className="xl:col-span-8 edufit-card-primary p-5 sm:p-6 flex flex-col justify-between gap-5 overflow-visible"
            >
              <div className="space-y-3.5 pb-4 border-b border-hairline">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] text-[11px] font-medium">
                    <SlidersHorizontal size={12.5} className="text-role-accent" />
                    <span>Filter Profil Fisik Siswa</span>
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {hasActiveFilter && (
                      <button
                        type="button"
                        onClick={resetAllFilters}
                        className="h-8 px-3 rounded-full text-[11px] font-medium badge-tint-rose cursor-pointer edufit-tactile"
                      >
                        Reset Filter
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="h-8 px-3.5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
                    >
                      <Plus size={13.5} strokeWidth={2.4} /> Tambah Resep
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCSV}
                      className="h-8 px-3 rounded-full text-xs font-medium edufit-surface-subtle inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
                    >
                      <Download size={13} /> CSV
                    </button>
                  </div>
                </div>

                {/* Baris Kontrol Gender + Dropdown TKJI + Dropdown IMT */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-full edufit-surface-subtle">
                    {["all", ...uniqueGenders].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          setFilterGender(g);
                          setFilterComponent("all");
                        }}
                        className={`py-1.5 px-2 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer truncate ${
                          filterGender === g
                            ? "seg-btn-active font-semibold shadow-2xs"
                            : "seg-btn-idle"
                        }`}
                      >
                        {g === "all"
                          ? "Semua"
                          : g === "L"
                          ? "Putra"
                          : g === "P"
                          ? "Putri"
                          : g}
                      </button>
                    ))}
                  </div>

                  {/* Dropdown TKJI */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenDropdown(openDropdown === "tkji" ? null : "tkji")
                      }
                      className="w-full h-9 px-3.5 rounded-full text-xs font-medium flex items-center justify-between gap-2 edufit-surface-subtle cursor-pointer"
                    >
                      <span className="truncate">
                        TKJI: {filterTkji === "all" ? "Semua" : filterTkji}
                      </span>
                      <ChevronDown
                        size={14}
                        className={`transition-transform opacity-60 shrink-0 ${
                          openDropdown === "tkji" ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    <AnimatePresence>
                      {openDropdown === "tkji" && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.98 }}
                          transition={{
                            duration: 0.18,
                            ease: MOBILE_FLUID_EASE,
                          }}
                          className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden max-h-52 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                        >
                          {["all", ...uniqueTkjiList].map((tk) => (
                            <button
                              key={tk}
                              type="button"
                              onClick={() => {
                                setFilterTkji(tk);
                                setOpenDropdown(null);
                              }}
                              className={`w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                                filterTkji === tk
                                  ? "text-role-accent font-semibold"
                                  : ""
                              }`}
                            >
                              {tk === "all" ? "Semua Kategori TKJI" : tk}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Dropdown IMT */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenDropdown(openDropdown === "bmi" ? null : "bmi")
                      }
                      className="w-full h-9 px-3.5 rounded-full text-xs font-medium flex items-center justify-between gap-2 edufit-surface-subtle cursor-pointer"
                    >
                      <span className="truncate">
                        IMT: {filterBmi === "all" ? "Semua" : filterBmi}
                      </span>
                      <ChevronDown
                        size={14}
                        className={`transition-transform opacity-60 shrink-0 ${
                          openDropdown === "bmi" ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    <AnimatePresence>
                      {openDropdown === "bmi" && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.98 }}
                          transition={{
                            duration: 0.18,
                            ease: MOBILE_FLUID_EASE,
                          }}
                          className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden max-h-52 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                        >
                          {["all", ...uniqueBmiList].map((bm) => (
                            <button
                              key={bm}
                              type="button"
                              onClick={() => {
                                setFilterBmi(bm);
                                setOpenDropdown(null);
                              }}
                              className={`w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                                filterBmi === bm
                                  ? "text-role-accent font-semibold"
                                  : ""
                              }`}
                            >
                              {bm === "all" ? "Semua Kategori IMT" : bm}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              {/* Grafik Sebaran Minggu 1-8 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <Calendar size={14} className="text-[#c76d45]" />
                    <span>Distribusi Resep Minggu 1–8</span>
                  </div>
                  {filterWeek !== "all" ? (
                    <button
                      type="button"
                      onClick={() => setFilterWeek("all")}
                      className="px-2.5 py-1 rounded-full text-[11px] font-medium badge-tint-rose cursor-pointer"
                    >
                      Tampilkan Semua Minggu
                    </button>
                  ) : (
                    <span className="text-xs opacity-65 edufit-tabular">
                      {filteredAlgorithms.length.toLocaleString("id-ID")} resep (
                      {filterCoveragePct}%)
                    </span>
                  )}
                </div>

                <div className="h-40 px-3 py-3 rounded-[20px] bg-[var(--ref-card-secondary)] border border-hairline overflow-x-auto no-scrollbar">
                  <div
                    className="grid gap-2 items-end h-full min-w-[260px]"
                    style={{ gridTemplateColumns: "repeat(8, minmax(0, 1fr))" }}
                  >
                    {weekDistribution.map((d) => {
                      const heightPct =
                        d.count <= 0
                          ? 8
                          : Math.max(
                              18,
                              Math.round((d.count / maxWeekCount) * 100)
                            );
                      const hasWeekFilter = filterWeek !== "all";
                      const isSelected = filterWeek === d.week;

                      return (
                        <button
                          key={d.week}
                          type="button"
                          onClick={() =>
                            setFilterWeek(isSelected ? "all" : d.week)
                          }
                          className="flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer group focus:outline-none min-w-0"
                          title={`Minggu ${d.week}: ${d.count.toLocaleString(
                            "id-ID"
                          )} Resep`}
                        >
                          <span
                            className={`text-[10.5px] font-semibold edufit-tabular ${
                              isSelected
                                ? "text-[#c76d45] dark:text-[#df865e]"
                                : hasWeekFilter
                                ? "opacity-40"
                                : "opacity-80"
                            }`}
                          >
                            {d.count}
                          </span>
                          <div className="w-6 flex-1 rounded-full flex items-end overflow-hidden p-0.5 chart-track-pill">
                            <motion.div
                              initial={false}
                              animate={{
                                height: `${heightPct}%`,
                                opacity:
                                  hasWeekFilter && !isSelected ? 0.35 : 1,
                              }}
                              transition={{
                                duration: prefersReduced ? 0 : 0.45,
                                ease: MOBILE_FLUID_EASE,
                              }}
                              className={`w-full rounded-full transition-colors ${
                                isSelected
                                  ? "bg-[#c76d45]"
                                  : "bg-[#2c705c] group-hover:bg-[#c76d45]"
                              }`}
                            />
                          </div>
                          <span
                            className={`text-[10.5px] font-medium edufit-tabular ${
                              isSelected
                                ? "text-[#c76d45] dark:text-[#df865e] font-semibold"
                                : "opacity-70"
                            }`}
                          >
                            M{d.week}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.section>

            {/* Kanan (4 Kolom): Panel Dosis & Aturan Kesiapan Harian */}
            <motion.section
              {...staggerReveal(3)}
              className="xl:col-span-4 edufit-card-secondary p-5 sm:p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] text-[11px] font-medium">
                    <HeartPulse size={12.5} className="text-[#c76d45]" />
                    <span>Kesiapan Harian</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => fetchAllAlgorithms(true)}
                    className="w-8 h-8 rounded-full flex items-center justify-center edufit-card-primary !rounded-full cursor-pointer"
                    title="Muat Ulang Data"
                  >
                    <RotateCcw
                      size={13}
                      className={isLoading ? "animate-spin" : ""}
                    />
                  </button>
                </div>
                <h2 className="text-xl font-medium tracking-[-0.025em]">
                  Kalibrasi Adaptif Mobile
                </h2>
                <p className="text-xs opacity-65 mt-0.5 leading-relaxed">
                  Standar tidur &amp; hidrasi harian yang menentukan penyesuaian
                  durasi otomatis di HP siswa.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 edufit-tabular">
                <div className="p-3.5 rounded-2xl edufit-card-primary !rounded-2xl">
                  <span className="text-[11px] opacity-60 block">
                    Tidur Ideal
                  </span>
                  <span className="text-lg font-medium">
                    {readinessRules.sleep_optimal_min}–
                    {readinessRules.sleep_optimal_max} jam
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl edufit-card-primary !rounded-2xl">
                  <span className="text-[11px] opacity-60 block">
                    Target Minum
                  </span>
                  <span className="text-lg font-medium text-role-accent">
                    {readinessRules.hydration_target_glasses} gelas
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl edufit-card-primary !rounded-2xl">
                  <span className="text-[11px] opacity-60 block">
                    Rata Jeda Otot
                  </span>
                  <span className="text-lg font-medium text-[#c76d45] dark:text-[#df865e]">
                    {avgRestSec > 0 ? `${avgRestSec} dtk` : "Aktif"}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl edufit-card-primary !rounded-2xl">
                  <span className="text-[11px] opacity-60 block">
                    Pulih Aktif
                  </span>
                  <span className="text-lg font-medium">
                    {activeRestCount.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={openReadinessModal}
                className="group w-full h-11 pl-5 pr-1.5 rounded-full text-xs font-medium btn-forest-contrast inline-flex items-center justify-between gap-2 cursor-pointer edufit-tactile"
              >
                <span className="inline-flex items-center gap-2">
                  <HeartPulse size={14.5} />
                  <span>Atur Kesiapan Harian</span>
                </span>
                <span className="w-8 h-8 rounded-full bg-white text-[#111111] flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
                  <ArrowUpRight size={14} strokeWidth={2.1} />
                </span>
              </button>
            </motion.section>
          </div>

          {/* ZONA 4: 4 FASE PERIODISASI LATIHAN (ARSITEKTURAL BENTO) */}
          {uniquePhasesSummary.length > 0 && (
            <div className="mb-6 relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-3.5">
                <div>
                  <span className="inline-flex items-center rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] px-3 py-0.5 text-[11px] font-medium mb-1">
                    Tahapan Periodisasi 8 Minggu
                  </span>
                  <h3 className="text-lg sm:text-xl font-medium tracking-[-0.02em]">
                    4 Fase Latihan
                  </h3>
                </div>
                {filterPhase !== "all" && (
                  <button
                    type="button"
                    onClick={() => setFilterPhase("all")}
                    className="h-8 px-4 rounded-full text-xs font-medium cursor-pointer btn-role-primary shrink-0 edufit-tactile"
                  >
                    Tampilkan Semua Fase
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                {uniquePhasesSummary.slice(0, 4).map((ph, idx) => {
                  const isSelected = filterPhase === ph.name;
                  const weekSpan =
                    ph.name === "Fase Adaptasi"
                      ? "Minggu 1–2"
                      : ph.name === "Fase Pemantapan"
                      ? "Minggu 3–4"
                      : ph.name === "Fase Penguatan"
                      ? "Minggu 5–6"
                      : "Minggu 7–8";
                  const bentoClass =
                    BENTO_SHOWCASE_CLASSES[idx % BENTO_SHOWCASE_CLASSES.length];

                  return (
                    <button
                      key={ph.name}
                      type="button"
                      onClick={() =>
                        setFilterPhase(isSelected ? "all" : ph.name)
                      }
                      className={`p-5 rounded-[22px] text-left cursor-pointer min-h-[128px] flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 ${bentoClass} ${
                        isSelected ? "bento-showcase-selected" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-2">
                        <span className="text-[11px] font-medium edufit-tabular opacity-65">
                          {weekSpan}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-medium edufit-tabular badge-tint-role">
                          ~{ph.avgMin} mnt
                        </span>
                      </div>

                      <div className="text-base font-medium tracking-tight mb-2">
                        {ph.name}
                      </div>

                      <div className="flex items-center justify-between text-xs pt-2 border-t border-black/8 dark:border-white/10 edufit-tabular">
                        <span className="opacity-60">Resep</span>
                        <span className="font-semibold text-role-accent">
                          {ph.count.toLocaleString("id-ID")}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ZONA 5: DAFTAR RESEP — FITT MATRIX CARD & TABEL + PILIH MASSAL */}
          <section className="edufit-card-primary p-4 min-[375px]:p-5 sm:p-6 relative z-10 overflow-hidden">
            <div className="space-y-3 pb-4 mb-5 border-b border-hairline">
              <div className="flex flex-col xl:flex-row justify-between items-stretch xl:items-center gap-3">
                {/* Tab Minggu M1-M8 */}
                <div className="flex items-center gap-1 p-1 rounded-full edufit-surface-subtle overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setFilterWeek("all")}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                      filterWeek === "all"
                        ? "seg-btn-active font-semibold shadow-2xs"
                        : "seg-btn-idle"
                    }`}
                  >
                    Semua
                  </button>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() =>
                        setFilterWeek(filterWeek === w ? "all" : w)
                      }
                      className={`px-2.5 sm:px-3 py-1.5 rounded-full text-xs edufit-tabular font-medium whitespace-nowrap transition-all cursor-pointer ${
                        filterWeek === w
                          ? "seg-btn-active font-semibold shadow-2xs"
                          : "seg-btn-idle"
                      }`}
                    >
                      M{w}
                    </button>
                  ))}
                </div>

                {/* Search + Mode Pilih Massal + Mode Kartu/Tabel + Page Size */}
                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2">
                  <div className="relative flex-1 sm:w-52">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari nama gerakan, panduan..."
                      className="w-full pl-10 pr-8 py-2 rounded-full text-xs font-medium outline-none edufit-surface-subtle"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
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
                        if (!next) setSelectedIds([]);
                        return next;
                      });
                    }}
                    className={`h-9 px-3.5 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer edufit-tactile ${
                      isSelectMode
                        ? "bg-[var(--role-panel-bg)] text-[var(--role-panel-text)]"
                        : "edufit-surface-subtle"
                    }`}
                  >
                    <CheckSquare size={13.5} />
                    <span>{isSelectMode ? "Selesai" : "Pilih Massal"}</span>
                  </button>

                  <div className="grid grid-cols-2 sm:flex p-1 rounded-full edufit-surface-subtle shrink-0">
                    <button
                      type="button"
                      onClick={() => setRecipeViewMode("cards")}
                      className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        recipeViewMode === "cards"
                          ? "seg-btn-active font-semibold"
                          : "seg-btn-idle"
                      }`}
                    >
                      <LayoutGrid size={13} /> Matriks
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecipeViewMode("table")}
                      className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        recipeViewMode === "table"
                          ? "seg-btn-active font-semibold"
                          : "seg-btn-idle"
                      }`}
                    >
                      <Table2 size={13} /> Tabel
                    </button>
                  </div>

                  <div className="grid grid-cols-4 sm:flex items-center gap-1 p-1 rounded-full edufit-surface-subtle shrink-0">
                    {[24, 48, 100, 250].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setItemsPerPage(sz)}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium edufit-tabular text-center cursor-pointer transition-all ${
                          itemsPerPage === sz
                            ? "seg-btn-active font-semibold shadow-2xs"
                            : "seg-btn-idle"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Filter Komponen Latihan */}
              {uniqueComponentList.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <button
                    type="button"
                    onClick={() => setFilterComponent("all")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                      filterComponent === "all"
                        ? "seg-btn-active font-semibold shadow-2xs"
                        : "edufit-surface-subtle"
                    }`}
                  >
                    Semua Komponen
                  </button>
                  {uniqueComponentList.map((comp) => (
                    <button
                      key={comp}
                      type="button"
                      onClick={() =>
                        setFilterComponent(
                          filterComponent === comp ? "all" : comp
                        )
                      }
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                        filterComponent === comp
                          ? "seg-btn-active font-semibold shadow-2xs"
                          : "edufit-surface-subtle"
                      }`}
                    >
                      {getComponentLabel(comp)}
                    </button>
                  ))}
                </div>
              )}

              {/* BULK ACTION BAR (MUNCUL SAAT PILIH MASSAL AKTIF) */}
              <AnimatePresence>
                {isSelectMode && (
                  <motion.div
                    initial={
                      prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }
                    }
                    transition={{ duration: 0.2 }}
                    className="p-3.5 rounded-[18px] telemetry-bar-primary flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleToggleSelectCurrentPage}
                        className="px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                      >
                        {allOnPageSelected
                          ? "Batal Halaman Ini"
                          : `Pilih Halaman Ini (${currentItems.length})`}
                      </button>
                      {selectedIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedIds([])}
                          className="px-2.5 py-1 rounded-full bg-white/8 hover:bg-white/15 text-[11px] text-white/80 cursor-pointer"
                        >
                          Kosongkan
                        </button>
                      )}
                      <span className="text-xs font-medium text-[#f6c8a8] edufit-tabular">
                        {selectedIds.length} resep dipilih
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={selectedIds.length === 0}
                        onClick={() => setIsBulkAdjustModalOpen(true)}
                        className="h-9 px-4 rounded-full bg-[#2c705c] hover:brightness-110 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                      >
                        <Sliders size={13} />
                        <span>Kalibrasi Dosis ({selectedIds.length})</span>
                      </button>

                      <button
                        type="button"
                        disabled={selectedIds.length === 0}
                        onClick={() =>
                          setDeleteTarget({
                            kind: "bulk",
                            ids: [...selectedIds],
                          })
                        }
                        className="h-9 px-4 rounded-full bg-[#be3a34] hover:bg-[#9b2822] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                      >
                        <Trash2 size={13} />
                        <span>Hapus ({selectedIds.length})</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* ISI: FITT PROTOCOL MATRIX CARDS ATAU TABEL */}
            {isLoading ? (
              <div className="py-14 text-center animate-pulse font-light text-base opacity-60">
                Menyiapkan daftar resep latihan...
              </div>
            ) : currentItems.length === 0 ? (
              <div className="py-12 text-center text-sm opacity-60">
                {filterBmi === "Sangat Kurus"
                  ? "Belum ada resep khusus kategori 'Sangat Kurus' (aplikasi siswa otomatis memakai resep 'Kurus')."
                  : "Tidak ada resep yang cocok dengan pilihan saat ini."}
              </div>
            ) : recipeViewMode === "cards" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {currentItems.map((row) => {
                  const restSec = Number(row.rest_time_sec) || 0;
                  const normalizedPhase = normalizePhaseName(
                    row.phase,
                    Number(row.week) || 1
                  );
                  const isSelected = selectedIds.includes(row.id);

                  return (
                    <article
                      key={row.id}
                      onClick={() => {
                        if (isSelectMode) toggleSelectId(row.id);
                      }}
                      className={`edufit-fitt-matrix ${
                        isSelectMode ? "cursor-pointer" : ""
                      } ${isSelected ? "bento-showcase-selected" : ""}`}
                    >
                      {/* Header Baris Profil */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          {isSelectMode && (
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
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
                          )}
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold edufit-tabular bg-[var(--role-nav-active-bg)] text-white">
                            M{row.week} · S{row.meeting}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-medium ${
                              row.gender === "L"
                                ? "badge-tint-sky"
                                : "badge-tint-amber"
                            }`}
                          >
                            {row.gender === "P" ? "Putri" : "Putra"}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-medium badge-tint-role">
                            {row.tkji_category}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-medium edufit-surface-subtle">
                            {row.bmi_category}
                          </span>
                        </div>

                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => openDuplicateModal(row)}
                            className="w-7.5 h-7.5 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle hover:opacity-80"
                            title="Duplikat Resep"
                          >
                            <Copy size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(row)}
                            className="w-7.5 h-7.5 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle hover:opacity-80"
                            title="Ubah Resep"
                          >
                            <Edit3 size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({ kind: "single", item: row })
                            }
                            className="w-7.5 h-7.5 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose hover:opacity-80"
                            title="Hapus Resep"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      {/* Judul & Fase */}
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold text-role-accent block">
                          {normalizedPhase}
                        </span>
                        <h4
                          className="text-sm sm:text-base font-medium leading-snug line-clamp-2 mt-0.5"
                          title={row.program_name}
                        >
                          {row.program_name}
                        </h4>
                      </div>

                      {/* Matriks 2×2 F-I-T-T */}
                      <div className="grid grid-cols-2 gap-2 edufit-tabular">
                        <div className="p-2.5 rounded-xl bg-[var(--ref-card-subtle)]">
                          <span className="text-[10px] opacity-60 block">
                            Komponen (T)
                          </span>
                          <span className="text-xs font-medium truncate block">
                            {getComponentLabel(row.component)}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[var(--ref-card-subtle)]">
                          <span className="text-[10px] opacity-60 block">
                            Intensitas (I)
                          </span>
                          <span className="text-xs font-medium truncate block">
                            {row.intensity || "—"}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[var(--ref-card-subtle)]">
                          <span className="text-[10px] opacity-60 block">
                            Durasi (T)
                          </span>
                          <span className="text-xs font-semibold text-role-accent block">
                            {row.duration_min || 0} menit
                          </span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[var(--ref-card-subtle)]">
                          <span className="text-[10px] opacity-60 block">
                            Pemulihan
                          </span>
                          <span className="text-xs font-medium block">
                            {restSec > 0 ? `Jeda ${restSec} dtk` : "Pulih Aktif"}
                          </span>
                        </div>
                      </div>

                      {row.instruction_id && (
                        <p className="text-[11.5px] opacity-70 leading-relaxed line-clamp-2 pt-2 border-t border-hairline">
                          {row.instruction_id}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse whitespace-nowrap">
                  <thead>
                    <tr className="border-b border-hairline text-[11px] font-semibold opacity-60">
                      {isSelectMode && <th className="py-3 px-2 w-9" />}
                      <th className="py-3 px-3">Sesi</th>
                      <th className="py-3 px-3">Profil Siswa</th>
                      <th className="py-3 px-3">Latihan &amp; Panduan</th>
                      <th className="py-3 px-3">Fase</th>
                      <th className="py-3 px-3 text-center">
                        Durasi &amp; Jeda
                      </th>
                      <th className="py-3 px-3 text-right">Kelola</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs sm:text-sm">
                    {currentItems.map((row) => {
                      const restSec = Number(row.rest_time_sec) || 0;
                      const normalizedPhase = normalizePhaseName(
                        row.phase,
                        Number(row.week) || 1
                      );
                      const isSelected = selectedIds.includes(row.id);

                      return (
                        <tr
                          key={row.id}
                          onClick={() => {
                            if (isSelectMode) toggleSelectId(row.id);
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
                          <td className="py-3.5 px-3">
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold edufit-tabular inline-block bg-[var(--role-nav-active-bg)] text-white">
                              M{row.week} · S{row.meeting}
                            </span>
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-1.5 text-xs">
                              <span
                                className={`font-medium px-2.5 py-0.5 rounded-full ${
                                  row.gender === "L"
                                    ? "badge-tint-sky"
                                    : "badge-tint-amber"
                                }`}
                              >
                                {row.gender === "P" ? "Putri" : "Putra"}
                              </span>
                              <span className="font-medium px-2.5 py-0.5 rounded-full edufit-surface-subtle">
                                {row.bmi_category}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full badge-tint-role font-medium">
                                {row.tkji_category}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 max-w-[260px] sm:max-w-[360px]">
                            <p
                              className="font-medium truncate text-xs sm:text-sm"
                              title={row.program_name}
                            >
                              {row.program_name}
                            </p>
                            <p className="text-[11px] opacity-70 truncate">
                              {getComponentLabel(row.component)}
                              {row.intensity ? ` · ${row.intensity}` : ""}
                            </p>
                            {row.instruction_id && (
                              <p
                                className="text-[11px] opacity-55 truncate mt-0.5"
                                title={row.instruction_id}
                              >
                                {row.instruction_id}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="text-xs font-medium opacity-80">
                              {normalizedPhase}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-center edufit-tabular">
                            <span className="text-sm font-semibold text-role-accent">
                              {row.duration_min || 0} mnt
                            </span>
                            {restSec > 0 ? (
                              <span className="block text-[10.5px] opacity-60">
                                Jeda {restSec} dtk
                              </span>
                            ) : (
                              <span className="block text-[10.5px] text-sky-accent font-medium">
                                Pulih Aktif
                              </span>
                            )}
                          </td>
                          <td
                            className="py-3.5 px-3 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openDuplicateModal(row)}
                                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle edufit-tactile"
                                title="Duplikat Resep"
                              >
                                <Copy size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(row)}
                                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle edufit-tactile"
                                title="Ubah Resep"
                              >
                                <Edit3 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({ kind: "single", item: row })
                                }
                                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose edufit-tactile"
                                title="Hapus Resep"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* PAGINATION FOOTER */}
            {!isLoading && filteredAlgorithms.length > 0 && (
              <div className="pt-4 mt-4 border-t border-hairline flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3.5">
                <div className="text-xs edufit-tabular opacity-70">
                  Menampilkan{" "}
                  <strong className="opacity-100 text-role-accent">
                    {(indexOfFirstItem + 1).toLocaleString("id-ID")}–
                    {Math.min(
                      indexOfLastItem,
                      filteredAlgorithms.length
                    ).toLocaleString("id-ID")}
                  </strong>{" "}
                  dari{" "}
                  <strong className="opacity-100">
                    {filteredAlgorithms.length.toLocaleString("id-ID")}
                  </strong>{" "}
                  (Total: {totalDbCount.toLocaleString("id-ID")})
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCurrentPage(1)}
                      disabled={currentPage === 1}
                      className="w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-30 cursor-pointer edufit-surface-subtle edufit-tactile"
                      aria-label="Halaman Pertama"
                    >
                      <ChevronsLeft size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-30 cursor-pointer edufit-surface-subtle edufit-tactile"
                      aria-label="Halaman Sebelumnya"
                    >
                      <ChevronLeft size={14} />
                    </button>

                    {pageNumbers.map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setCurrentPage(num)}
                        className={`min-w-[36px] h-9 px-2.5 rounded-full text-xs font-semibold edufit-tabular transition-colors cursor-pointer ${
                          currentPage === num
                            ? "seg-btn-active"
                            : "edufit-surface-subtle"
                        }`}
                      >
                        {num}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-30 cursor-pointer edufit-surface-subtle edufit-tactile"
                      aria-label="Halaman Berikutnya"
                    >
                      <ChevronRight size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentPage(totalPages)}
                      disabled={currentPage === totalPages}
                      className="w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-30 cursor-pointer edufit-surface-subtle edufit-tactile"
                      aria-label="Halaman Terakhir"
                    >
                      <ChevronsRight size={14} />
                    </button>
                  </div>

                  <form
                    onSubmit={handleJumpPage}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={totalPages}
                      value={jumpPageInput}
                      onChange={(e) => setJumpPageInput(e.target.value)}
                      placeholder={`Hal 1–${totalPages}`}
                      className="w-24 px-3 py-2 rounded-full text-xs font-semibold edufit-tabular outline-none edufit-surface-subtle"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-medium cursor-pointer btn-role-primary edufit-tactile"
                    >
                      Buka
                    </button>
                  </form>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* ====================================================================
          MODAL 1: TAMBAH / UBAH / DUPLIKAT RESEP (100% BEBAS NATIVE <select>)
         ==================================================================== */}
      <AnimatePresence>
        {isModalOpen && editData && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setIsModalOpen(false)}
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
              className="w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto no-scrollbar p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                Pengaturan Latihan Kelas XII
              </span>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-5 pr-10">
                {isCreating ? "Tambah Resep Latihan" : "Ubah Resep Latihan"}
              </h2>

              <form onSubmit={handleSaveAlgorithm} className="space-y-4">
                {/* Minggu, Pertemuan, Gender */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Minggu (1–8)
                    </label>
                    <input
                      required
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={8}
                      value={editData.week}
                      onChange={(e) => {
                        const w = Number(e.target.value) || 1;
                        setEditData({
                          ...editData,
                          week: e.target.value,
                          phase: defaultPhaseForWeek(w),
                        });
                      }}
                      className="w-full px-3.5 py-2.5 rounded-[16px] text-sm font-semibold edufit-tabular outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Pertemuan (1–3)
                    </label>
                    <input
                      required
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={3}
                      value={editData.meeting}
                      onChange={(e) =>
                        setEditData({ ...editData, meeting: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-[16px] text-sm font-semibold edufit-tabular outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Jenis Kelamin
                    </label>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-full edufit-surface-subtle">
                      {["L", "P"].map((gChoice) => (
                        <button
                          key={gChoice}
                          type="button"
                          onClick={() => handleModalGenderChange(gChoice)}
                          className={`py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                            modalGender === gChoice
                              ? "seg-btn-active shadow-sm"
                              : "seg-btn-idle"
                          }`}
                        >
                          {gChoice === "L" ? "Putra" : "Putri"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Komponen Kebugaran (Custom Pill Selector) */}
                <div>
                  <label className="text-[11px] font-medium opacity-70 block mb-2">
                    Komponen Kebugaran ({modalGender === "P" ? "Putri" : "Putra"})
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {modalComponentChoices.map((cKey) => {
                      const active = editData.component === cKey;
                      return (
                        <button
                          key={cKey}
                          type="button"
                          onClick={() =>
                            setEditData({
                              ...editData,
                              component: cKey,
                              rest_time_sec: cKey.startsWith("lari_")
                                ? 0
                                : Number(editData.rest_time_sec) > 0
                                ? editData.rest_time_sec
                                : 60,
                            })
                          }
                          className={`px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer transition-all ${
                            active
                              ? "seg-btn-active font-semibold shadow-2xs"
                              : "edufit-surface-subtle opacity-80 hover:opacity-100"
                          }`}
                        >
                          {getComponentLabel(cKey)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Fase Latihan (Custom Pill Selector) */}
                <div>
                  <label className="text-[11px] font-medium opacity-70 block mb-2">
                    Tahap / Fase Latihan
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {CANONICAL_PHASES.map((ph) => {
                      const active = editData.phase === ph;
                      return (
                        <button
                          key={ph}
                          type="button"
                          onClick={() => setEditData({ ...editData, phase: ph })}
                          className={`px-3 py-2 rounded-full text-[11px] font-medium cursor-pointer transition-all truncate ${
                            active
                              ? "seg-btn-active font-semibold shadow-2xs"
                              : "edufit-surface-subtle opacity-80 hover:opacity-100"
                          }`}
                        >
                          {ph.replace("Fase ", "")}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Kategori TKJI (Custom Pill Selector) */}
                <div>
                  <label className="text-[11px] font-medium opacity-70 block mb-2">
                    Kategori TKJI
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {CANONICAL_TKJI_CATEGORIES.map((tk) => {
                      const active = editData.tkji_category === tk;
                      return (
                        <button
                          key={tk}
                          type="button"
                          onClick={() =>
                            setEditData({ ...editData, tkji_category: tk })
                          }
                          className={`px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer transition-all ${
                            active
                              ? "seg-btn-active font-semibold shadow-2xs"
                              : "edufit-surface-subtle opacity-80 hover:opacity-100"
                          }`}
                        >
                          {tk}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Kategori IMT (Custom Pill Selector) */}
                <div>
                  <label className="text-[11px] font-medium opacity-70 block mb-2">
                    Kategori IMT
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {CANONICAL_BMI_CATEGORIES.map((bm) => {
                      const active = editData.bmi_category === bm;
                      return (
                        <button
                          key={bm}
                          type="button"
                          onClick={() =>
                            setEditData({ ...editData, bmi_category: bm })
                          }
                          className={`px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer transition-all ${
                            active
                              ? "seg-btn-active font-semibold shadow-2xs"
                              : "edufit-surface-subtle opacity-80 hover:opacity-100"
                          }`}
                        >
                          {bm}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                    Nama Program Latihan
                  </label>
                  <input
                    required
                    type="text"
                    value={editData.program_name || ""}
                    onChange={(e) =>
                      setEditData({ ...editData, program_name: e.target.value })
                    }
                    placeholder="Contoh: Pull-up 3 set x 8 repetisi"
                    className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm font-medium outline-none edufit-surface-subtle"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                    Panduan Gerakan untuk Siswa
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={editData.instruction_id || ""}
                    onChange={(e) =>
                      setEditData({
                        ...editData,
                        instruction_id: e.target.value,
                      })
                    }
                    placeholder="Jelaskan cara melakukan gerakan secara singkat dan jelas..."
                    className="w-full p-3.5 rounded-[16px] text-xs sm:text-sm resize-y outline-none edufit-surface-subtle"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Intensitas
                    </label>
                    <input
                      required
                      type="text"
                      value={editData.intensity || ""}
                      onChange={(e) =>
                        setEditData({ ...editData, intensity: e.target.value })
                      }
                      placeholder="Contoh: 75%"
                      className="w-full px-3.5 py-2.5 rounded-[16px] text-sm font-semibold edufit-tabular outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Durasi (Menit)
                    </label>
                    <input
                      required
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={180}
                      value={editData.duration_min}
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          duration_min: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-[16px] text-sm font-semibold edufit-tabular outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Istirahat Detik (0 = Aktif)
                    </label>
                    <input
                      required
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={600}
                      value={editData.rest_time_sec}
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          rest_time_sec: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-[16px] text-sm font-semibold edufit-tabular outline-none edufit-surface-subtle"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-12 mt-2 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 btn-role-primary inline-flex items-center justify-center gap-2 edufit-tactile"
                >
                  <Save size={14} />
                  <span>
                    {isSubmitting ? "Menyimpan..." : "Simpan Resep Latihan"}
                  </span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 2: IMPOR MASSAL RESEP FITT (EXCEL / TAB / PIPE)
         ==================================================================== */}
      <AnimatePresence>
        {isBulkImportOpen && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => !isSavingBulkImport && setIsBulkImportOpen(false)}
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
              className="w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto no-scrollbar p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 edufit-sheet-modal space-y-4"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />
              <button
                type="button"
                disabled={isSavingBulkImport}
                onClick={() => setIsBulkImportOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <div>
                <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                  Impor Cepat dari Excel / Spreadsheet
                </span>
                <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] pr-10">
                  Tempel Banyak Resep FITT Sekaligus
                </h2>
                <p className="text-xs opacity-70 mt-1 leading-relaxed">
                  Pisahkan kolom dengan Tab atau <strong>|</strong>. Urutan 11
                  kolom (Fase otomatis mengikuti Minggu):
                  <br />
                  <span className="font-semibold text-role-accent">
                    Minggu | Sesi | L/P | Komponen | TKJI | IMT | Nama Latihan |
                    Panduan | Intensitas | Durasi | Istirahat(dtk)
                  </span>
                </p>
              </div>

              <textarea
                rows={7}
                value={bulkRawText}
                onChange={(e) => setBulkRawText(e.target.value)}
                placeholder={`1 | 1 | L | lari_60m | Sedang | Normal | Sprint Akselerasi 3x40m | Lari cepat dari start berdiri dengan ayunan lengan aktif | 80% | 20 | 0`}
                className="w-full p-3.5 rounded-[18px] text-xs leading-relaxed outline-none edufit-surface-subtle"
              />

              <div className="p-3.5 rounded-[18px] edufit-surface-subtle flex items-center justify-between gap-2 text-xs">
                <span>Resep valid terdeteksi siap disimpan:</span>
                <span className="px-3 py-1 rounded-full edufit-tabular font-semibold badge-tint-role">
                  {bulkPreviewAlgorithms.length} Resep
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isSavingBulkImport}
                  onClick={() => setIsBulkImportOpen(false)}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={
                    bulkPreviewAlgorithms.length === 0 || isSavingBulkImport
                  }
                  onClick={handleSaveBulkImport}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer btn-role-primary shadow-md disabled:opacity-45 edufit-tactile"
                >
                  {isSavingBulkImport
                    ? "Menyimpan..."
                    : `Simpan ${bulkPreviewAlgorithms.length} Resep`}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 3: KALIBRASI DOSIS MASSAL (FASE / INTENSITAS / DURASI / JEDA)
         ==================================================================== */}
      <AnimatePresence>
        {isBulkAdjustModalOpen && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() =>
                !isSavingBulkAdjust && setIsBulkAdjustModalOpen(false)
              }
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
              className="w-full sm:max-w-lg p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />
              <button
                type="button"
                disabled={isSavingBulkAdjust}
                onClick={() => setIsBulkAdjustModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                Pembaruan Massal ({selectedIds.length} Resep Terpilih)
              </span>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-1.5 pr-10">
                Kalibrasi Dosis Serentak
              </h2>
              <p className="text-xs opacity-65 mb-5 leading-relaxed">
                Isi hanya kolom yang ingin diubah. Kolom kosong akan
                mempertahankan nilai asli masing-masing resep.
              </p>

              <form onSubmit={handleSaveBulkAdjust} className="space-y-4">
                <div>
                  <label className="text-[11px] font-medium opacity-70 block mb-2">
                    Ubah Fase (Opsional)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setBulkAdjustDraft({ ...bulkAdjustDraft, phase: "" })
                      }
                      className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                        bulkAdjustDraft.phase === ""
                          ? "seg-btn-active font-semibold"
                          : "edufit-surface-subtle"
                      }`}
                    >
                      Biarkan Asli
                    </button>
                    {CANONICAL_PHASES.map((ph) => (
                      <button
                        key={ph}
                        type="button"
                        onClick={() =>
                          setBulkAdjustDraft({ ...bulkAdjustDraft, phase: ph })
                        }
                        className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                          bulkAdjustDraft.phase === ph
                            ? "seg-btn-active font-semibold"
                            : "edufit-surface-subtle"
                        }`}
                      >
                        {ph.replace("Fase ", "")}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Intensitas Baru
                    </label>
                    <input
                      type="text"
                      value={bulkAdjustDraft.intensity}
                      onChange={(e) =>
                        setBulkAdjustDraft({
                          ...bulkAdjustDraft,
                          intensity: e.target.value,
                        })
                      }
                      placeholder="Tetap"
                      className="w-full px-3.5 py-2.5 rounded-[14px] text-sm font-semibold edufit-tabular outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Durasi (Menit)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={180}
                      value={bulkAdjustDraft.duration_min}
                      onChange={(e) =>
                        setBulkAdjustDraft({
                          ...bulkAdjustDraft,
                          duration_min: e.target.value,
                        })
                      }
                      placeholder="Tetap"
                      className="w-full px-3.5 py-2.5 rounded-[14px] text-sm font-semibold edufit-tabular outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Istirahat (Detik)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={600}
                      value={bulkAdjustDraft.rest_time_sec}
                      onChange={(e) =>
                        setBulkAdjustDraft({
                          ...bulkAdjustDraft,
                          rest_time_sec: e.target.value,
                        })
                      }
                      placeholder="Tetap"
                      className="w-full px-3.5 py-2.5 rounded-[14px] text-sm font-semibold edufit-tabular outline-none edufit-surface-subtle"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSavingBulkAdjust}
                  className="w-full h-12 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 btn-role-primary inline-flex items-center justify-center gap-2 edufit-tactile"
                >
                  <Save size={14} />
                  <span>
                    {isSavingBulkAdjust
                      ? "Menerapkan..."
                      : `Terapkan ke ${selectedIds.length} Resep`}
                  </span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 4: PENGATURAN KESIAPAN HARIAN SISWA
         ==================================================================== */}
      <AnimatePresence>
        {isReadinessModalOpen && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setIsReadinessModalOpen(false)}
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
              className="w-full sm:max-w-3xl max-h-[92dvh] overflow-y-auto no-scrollbar p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsReadinessModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <div className="flex flex-wrap items-center gap-2 mb-1 pr-12">
                <span className="text-xs font-semibold text-role-accent">
                  Penyesuaian Dosis Otomatis
                </span>
                {readinessUpdatedAt && (
                  <span className="text-[11px] edufit-tabular opacity-60">
                    · Diperbarui{" "}
                    {new Date(readinessUpdatedAt).toLocaleDateString("id-ID")}
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-1.5 pr-10">
                Aturan Kesiapan Harian Siswa
              </h2>
              <p className="text-xs sm:text-sm opacity-65 mb-5 leading-relaxed">
                Sesuaikan standar jam tidur, rasa pegal otot, dan asupan minum
                harian. Aplikasi HP siswa otomatis menurunkan beban bila tubuh
                siswa sedang lelah.
              </p>

              <form onSubmit={handleSaveReadinessRules} className="space-y-4">
                <div className="p-4 rounded-[20px] edufit-surface-subtle space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-role-accent">
                      Standar Jam Tidur &amp; Poin
                    </span>
                    <span className="text-[11px] edufit-tabular opacity-70">
                      Total Poin Maksimal: {readinessMaxScoreSum}/100
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(
                      [
                        {
                          k: "sleep_optimal_min",
                          label: "Ideal Min (jam)",
                          min: 4,
                          max: 10,
                        },
                        {
                          k: "sleep_optimal_max",
                          label: "Ideal Maks (jam)",
                          min: 6,
                          max: 12,
                        },
                        {
                          k: "sleep_moderate_min",
                          label: "Cukup Min (jam)",
                          min: 3,
                          max: 9,
                        },
                        {
                          k: "sleep_low_threshold",
                          label: "Batas Kurang (jam)",
                          min: 3,
                          max: 8,
                        },
                      ] as const
                    ).map((f) => (
                      <div key={f.k}>
                        <label className="text-[10.5px] font-medium opacity-70 block mb-1">
                          {f.label}
                        </label>
                        <input
                          required
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          min={f.min}
                          max={f.max}
                          value={readinessDraft[f.k]}
                          onChange={(e) =>
                            setReadinessDraft({
                              ...readinessDraft,
                              [f.k]: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 rounded-[12px] text-xs font-semibold edufit-tabular outline-none edufit-card-primary !rounded-[12px]"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { k: "optimal", label: "Poin Ideal" },
                        { k: "moderate", label: "Poin Cukup" },
                        { k: "low", label: "Poin Kurang" },
                      ] as const
                    ).map((s) => (
                      <div key={s.k}>
                        <label className="text-[10.5px] font-medium opacity-70 block mb-1">
                          {s.label}
                        </label>
                        <input
                          required
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={60}
                          value={readinessDraft.sleep_scores[s.k]}
                          onChange={(e) =>
                            setReadinessDraft({
                              ...readinessDraft,
                              sleep_scores: {
                                ...readinessDraft.sleep_scores,
                                [s.k]: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-[12px] text-xs font-semibold edufit-tabular outline-none edufit-card-primary !rounded-[12px]"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-[20px] edufit-surface-subtle space-y-3">
                    <span className="text-xs font-semibold text-role-accent block">
                      Poin Kondisi Otot
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(["Segar", "Sedikit Pegal", "Kelelahan"] as const).map(
                        (mKey) => (
                          <div key={mKey}>
                            <label className="text-[10.5px] font-medium opacity-70 block mb-1 truncate">
                              {mKey === "Sedikit Pegal" ? "Pegal" : mKey}
                            </label>
                            <input
                              required
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={60}
                              value={readinessDraft.muscle_scores[mKey]}
                              onChange={(e) =>
                                setReadinessDraft({
                                  ...readinessDraft,
                                  muscle_scores: {
                                    ...readinessDraft.muscle_scores,
                                    [mKey]: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full px-3 py-2 rounded-[12px] text-xs font-semibold edufit-tabular outline-none edufit-card-primary !rounded-[12px]"
                            />
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  <div className="p-4 rounded-[20px] edufit-surface-subtle space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-role-accent">
                        Target Minum Harian
                      </span>
                      <span className="text-[11px] edufit-tabular text-role-accent font-semibold">
                        {readinessHydrationTargetMl.toLocaleString("id-ID")} ml
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-[10.5px] font-medium opacity-70 block mb-1">
                          Gelas
                        </label>
                        <input
                          required
                          type="number"
                          inputMode="numeric"
                          min={4}
                          max={16}
                          value={readinessDraft.hydration_target_glasses}
                          onChange={(e) =>
                            setReadinessDraft({
                              ...readinessDraft,
                              hydration_target_glasses: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 rounded-[12px] text-xs font-semibold edufit-tabular outline-none edufit-card-primary !rounded-[12px]"
                        />
                      </div>
                      <div>
                        <label className="text-[10.5px] font-medium opacity-70 block mb-1">
                          ml / Gelas
                        </label>
                        <input
                          required
                          type="number"
                          inputMode="numeric"
                          step={10}
                          min={100}
                          max={500}
                          value={readinessDraft.hydration_ml_per_glass}
                          onChange={(e) =>
                            setReadinessDraft({
                              ...readinessDraft,
                              hydration_ml_per_glass: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 rounded-[12px] text-xs font-semibold edufit-tabular outline-none edufit-card-primary !rounded-[12px]"
                        />
                      </div>
                      <div>
                        <label className="text-[10.5px] font-medium opacity-70 block mb-1">
                          Poin Maks
                        </label>
                        <input
                          required
                          type="number"
                          inputMode="numeric"
                          min={5}
                          max={50}
                          value={readinessDraft.hydration_max_score}
                          onChange={(e) =>
                            setReadinessDraft({
                              ...readinessDraft,
                              hydration_max_score: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 rounded-[12px] text-xs font-semibold edufit-tabular outline-none edufit-card-primary !rounded-[12px]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-[20px] edufit-surface-subtle space-y-3">
                  <span className="text-xs font-semibold text-role-accent block">
                    Tingkat Penyesuaian Dosis Latihan
                  </span>
                  <div className="space-y-2.5">
                    {readinessDraft.tiers.map((tier, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-[18px] edufit-card-primary !rounded-[18px] grid grid-cols-3 sm:grid-cols-12 gap-2.5 items-end"
                      >
                        <div className="sm:col-span-2">
                          <label className="text-[10.5px] font-medium opacity-70 block mb-1">
                            Min Skor
                          </label>
                          <input
                            required
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={100}
                            value={tier.min_score}
                            onChange={(e) => {
                              const next = [...readinessDraft.tiers];
                              next[idx] = {
                                ...next[idx],
                                min_score: Number(e.target.value),
                              };
                              setReadinessDraft({
                                ...readinessDraft,
                                tiers: next,
                              });
                            }}
                            className="w-full px-2.5 py-2 rounded-[12px] text-xs font-semibold edufit-tabular outline-none edufit-surface-subtle"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[10.5px] font-medium opacity-70 block mb-1">
                            Pengali
                          </label>
                          <input
                            required
                            type="number"
                            inputMode="decimal"
                            step="0.05"
                            min={0.5}
                            max={1.2}
                            value={tier.duration_multiplier}
                            onChange={(e) => {
                              const next = [...readinessDraft.tiers];
                              next[idx] = {
                                ...next[idx],
                                duration_multiplier: Number(e.target.value),
                              };
                              setReadinessDraft({
                                ...readinessDraft,
                                tiers: next,
                              });
                            }}
                            className="w-full px-2.5 py-2 rounded-[12px] text-xs font-semibold edufit-tabular outline-none edufit-surface-subtle"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[10.5px] font-medium opacity-70 block mb-1">
                            +Jeda (dtk)
                          </label>
                          <input
                            required
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={120}
                            value={tier.extra_rest_sec}
                            onChange={(e) => {
                              const next = [...readinessDraft.tiers];
                              next[idx] = {
                                ...next[idx],
                                extra_rest_sec: Number(e.target.value),
                              };
                              setReadinessDraft({
                                ...readinessDraft,
                                tiers: next,
                              });
                            }}
                            className="w-full px-2.5 py-2 rounded-[12px] text-xs font-semibold edufit-tabular outline-none edufit-surface-subtle"
                          />
                        </div>
                        <div className="col-span-3 sm:col-span-6">
                          <label className="text-[10.5px] font-medium opacity-70 block mb-1">
                            Keterangan untuk Siswa
                          </label>
                          <input
                            required
                            type="text"
                            value={tier.label}
                            onChange={(e) => {
                              const next = [...readinessDraft.tiers];
                              next[idx] = {
                                ...next[idx],
                                label: e.target.value,
                              };
                              setReadinessDraft({
                                ...readinessDraft,
                                tiers: next,
                              });
                            }}
                            className="w-full px-3 py-2 rounded-[12px] text-xs font-medium outline-none edufit-surface-subtle"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setReadinessDraft(normalizeReadinessRules(null))
                    }
                    className="h-12 px-5 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                  >
                    Kembalikan Standar
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingReadiness}
                    className="h-12 px-6 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 inline-flex items-center justify-center gap-2 btn-role-primary edufit-tactile"
                  >
                    <Save size={15} />
                    {isSavingReadiness
                      ? "Menyimpan..."
                      : "Simpan Pengaturan Kesiapan"}
                  </button>
                </div>
              </form>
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
              onClick={() => !isDeleting && setDeleteTarget(null)}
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
                  disabled={isDeleting}
                  onClick={() => setDeleteTarget(null)}
                  className="w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-1">
                <span className="text-xs edufit-tabular font-semibold text-rose-accent block">
                  {deleteTarget.kind === "single"
                    ? `Minggu ${deleteTarget.item.week} · Sesi ${deleteTarget.item.meeting} · ${
                        deleteTarget.item.gender === "P" ? "Putri" : "Putra"
                      } · ${deleteTarget.item.bmi_category}`
                    : "Penghapusan Massal"}
                </span>
                <h3 className="text-xl font-medium tracking-tight">
                  {deleteTarget.kind === "single"
                    ? "Hapus Resep Latihan?"
                    : `Hapus ${deleteTarget.ids.length} Resep Terpilih?`}
                </h3>
                <p className="text-xs sm:text-sm opacity-70 leading-relaxed break-words">
                  {deleteTarget.kind === "single"
                    ? `Resep "${deleteTarget.item.program_name}" akan dihapus permanen dari daftar latihan 8 minggu.`
                    : `Sebanyak ${deleteTarget.ids.length} resep terpilih akan dihapus permanen dari matriks latihan 8 minggu.`}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeleteTarget(null)}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer bg-[#be3a34] hover:bg-[#9b2822] text-white shadow-md disabled:opacity-50 edufit-tactile"
                >
                  {isDeleting ? "Menghapus..." : "Ya, Hapus"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}