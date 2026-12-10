"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  Clock,
  Compass,
  Database,
  Dumbbell,
  ExternalLink,
  Eye,
  Link2,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Target,
  Video,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BENTO_SHOWCASE_CLASSES,
  COMPONENT_OPTIONS_BY_GENDER,
  DEFAULT_ACADEMIC_RULES,
  TKJI_POS_PALETTE,
  canonicalComponentKey,
  getComponentDisplayLabel,
  getGradeBadgeClass,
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
  durationMs: number = 480,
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

const TKJI_CATEGORIES = [
  "Baik Sekali",
  "Baik",
  "Sedang",
  "Kurang",
  "Kurang Sekali",
];

const BMI_CATEGORIES = [
  "Sangat Kurus",
  "Kurus",
  "Normal",
  "Overweight",
  "Obesitas",
];

const TP_BADGE_CYCLE = [
  "badge-tint-role",
  "badge-tint-sky",
  "badge-tint-emerald",
  "badge-tint-violet",
  "badge-tint-rose",
  "badge-tint-amber",
] as const;

const BLOCKS_MARKER_START = "<!--EDUFIT_SAAS_BLOCKS_START:";
const BLOCKS_MARKER_END = ":EDUFIT_SAAS_BLOCKS_END-->";

interface InstrumentRow {
  id: string;
  grade_level: number;
  focus_unit?: string | null;
  instrument_description?: string | null;
  objectives?: unknown;
  mappings?: unknown;
}

interface MaterialRow {
  id: string;
  grade_level: number;
  unit_name: string;
  trigger_question?: string | null;
  order_index?: number | null;
  content_blocks?: unknown;
  content_text?: string | null;
  created_at?: string | null;
}

interface PracticeVideoRow {
  id: string;
  title: string;
  category?: string | null;
  duration_label?: string | null;
  video_url?: string | null;
  technique_steps?: string | null;
  common_mistakes?: string | null;
}

interface FittSimRow {
  id: string;
  gender: string;
  component: string;
  tkji_category: string;
  bmi_category: string;
  phase?: string | null;
  week: number;
  meeting: number;
  program_name: string;
  instruction_id?: string | null;
  intensity?: string | null;
  duration_min?: number | null;
  rest_time_sec?: number | null;
}

interface MaterialBlock {
  id?: string;
  type?: string;
  headingCode?: string;
  title?: string;
  tableTitle?: string;
  learningFocus?: string;
  value?: string;
  url?: string;
  imageUrl?: string;
  caption?: string;
  items?: string[];
  children?: MaterialBlock[];
}

function safeParseJsonArray(raw: unknown): Array<Record<string, any>> {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as Array<Record<string, any>>;
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? (parsed as Array<Record<string, any>>)
        : [];
    } catch {
      return [];
    }
  }
  return [];
}

function decodeBase64Utf8(b64: string): string {
  try {
    if (typeof window === "undefined") return "";
    const bin = window.atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch {
    return "";
  }
}

function parseMaterialBlocks(mat: MaterialRow | null): MaterialBlock[] {
  if (!mat) return [];
  const direct = safeParseJsonArray(mat.content_blocks);
  if (direct.length > 0) return direct as MaterialBlock[];

  const html = String(mat.content_text || "");
  const sIdx = html.indexOf(BLOCKS_MARKER_START);
  const eIdx = html.indexOf(BLOCKS_MARKER_END);
  if (sIdx !== -1 && eIdx !== -1 && eIdx > sIdx) {
    const b64 = html
      .substring(sIdx + BLOCKS_MARKER_START.length, eIdx)
      .trim();
    const parsed = safeParseJsonArray(decodeBase64Utf8(b64));
    if (parsed.length > 0) return parsed as MaterialBlock[];
  }

  const stripped = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (stripped) {
    return [{ id: "fallback", type: "paragraph", value: stripped }];
  }
  return [];
}

function extractYouTubeId(url?: string | null): string | null {
  if (!url) return null;
  const match = String(url)
    .trim()
    .match(
      /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i
    );
  return match?.[1] || null;
}

function normalizePhaseMeta(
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

function getComponentPalette(rawComp: string, gender: string = "L") {
  const key = canonicalComponentKey(rawComp, gender);
  if (key === "lari_60m") return TKJI_POS_PALETTE[0];
  if (key === "pull_up" || key === "gantung_siku") return TKJI_POS_PALETTE[1];
  if (key === "sit_up") return TKJI_POS_PALETTE[2];
  if (key === "loncat") return TKJI_POS_PALETTE[3];
  if (key === "lari_1200m" || key === "lari_1000m") return TKJI_POS_PALETTE[4];
  return TKJI_POS_PALETTE[5];
}

function resolveBlockImageSrc(blk: MaterialBlock): string | null {
  const candidates = [blk.imageUrl, blk.url, blk.value];
  for (const cand of candidates) {
    const str = String(cand || "").trim();
    if (
      str.startsWith("http://") ||
      str.startsWith("https://") ||
      str.startsWith("data:image/")
    ) {
      return str;
    }
  }
  return null;
}

export default function KurikulumMasterGuru() {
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

  const [isLoading, setIsLoading] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");
  const [academicRules, setAcademicRules] = useState<AcademicRulesConfig>(
    DEFAULT_ACADEMIC_RULES
  );

  const [activeTab, setActiveTab] = useState<
    "instrumen" | "materi" | "video" | "fitt"
  >("instrumen");
  const [activeGrade, setActiveGrade] = useState<number>(10);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [instruments, setInstruments] = useState<InstrumentRow[]>([]);
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [videos, setVideos] = useState<PracticeVideoRow[]>([]);
  const [videoComponentMap, setVideoComponentMap] = useState<
    Record<string, string>
  >({});
  const [totalFittCount, setTotalFittCount] = useState<number>(0);

  const [selectedVideoCategory, setSelectedVideoCategory] =
    useState<string>("Semua");
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [previewMaterial, setPreviewMaterial] = useState<MaterialRow | null>(
    null
  );

  // Simulator Algoritma FITT 8 Minggu
  const [simGender, setSimGender] = useState<"L" | "P">("L");
  const [simTkji, setSimTkji] = useState<string>("Sedang");
  const [simBmi, setSimBmi] = useState<string>("Normal");
  const [simComponent, setSimComponent] = useState<string>("lari_1200m");
  const [simWeek, setSimWeek] = useState<number | "all">("all");
  const [simSearch, setSimSearch] = useState<string>("");
  const [simRawRows, setSimRawRows] = useState<FittSimRow[]>([]);
  const [simFallbackUsed, setSimFallbackUsed] = useState<boolean>(false);
  const [isLoadingSim, setIsLoadingSim] = useState<boolean>(false);

  const fetchCurriculumCatalog = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      try {
        const [instRes, matRes, vidRes, fittCntRes, settingsRes] =
          await Promise.all([
            supabase
              .from("master_instruments")
              .select("*")
              .order("grade_level", { ascending: true }),
            supabase
              .from("master_materials")
              .select("*")
              .order("grade_level", { ascending: true })
              .order("order_index", { ascending: true })
              .order("created_at", { ascending: true }),
            supabase
              .from("master_practice_videos")
              .select("*")
              .order("category", { ascending: true })
              .order("created_at", { ascending: true }),
            supabase
              .from("fitness_algorithms")
              .select("id", { count: "exact", head: true }),
            supabase
              .from("app_settings")
              .select("key, value")
              .in("key", ["academic_rules", "video_component_map"]),
          ]);

        if (instRes.error) throw instRes.error;
        if (matRes.error) throw matRes.error;
        if (vidRes.error) throw vidRes.error;

        setInstruments((instRes.data as InstrumentRow[]) || []);
        setMaterials((matRes.data as MaterialRow[]) || []);
        setVideos((vidRes.data as PracticeVideoRow[]) || []);
        setTotalFittCount(fittCntRes.count || 0);

        const rulesRow = (settingsRes.data || []).find(
          (s: any) => s.key === "academic_rules"
        );
        const videoMapRow = (settingsRes.data || []).find(
          (s: any) => s.key === "video_component_map"
        );
        setAcademicRules(normalizeAcademicRules(rulesRow?.value));
        if (
          videoMapRow?.value &&
          typeof videoMapRow.value === "object" &&
          !Array.isArray(videoMapRow.value)
        ) {
          setVideoComponentMap(videoMapRow.value as Record<string, string>);
        }

        const nowLabel = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowLabel);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Katalog Kurikulum Diperbarui",
            `Pembaruan selesai pukul ${nowLabel} WIB.`,
            "success"
          );
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Periksa koneksi internet lalu muat ulang.";
        triggerDynamicIsland("Gagal Memuat Kurikulum", msg, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  useEffect(() => {
    fetchCurriculumCatalog(false);
  }, [fetchCurriculumCatalog]);

  const fetchSimulatedFittMatrix = useCallback(async () => {
    setIsLoadingSim(true);
    setSimFallbackUsed(false);
    try {
      const queryProfile = async (bmiCat: string) => {
        const { data, error } = await supabase
          .from("fitness_algorithms")
          .select(
            "id, gender, component, tkji_category, bmi_category, phase, week, meeting, program_name, instruction_id, intensity, duration_min, rest_time_sec"
          )
          .eq("gender", simGender)
          .eq("tkji_category", simTkji)
          .eq("bmi_category", bmiCat)
          .order("week", { ascending: true })
          .order("meeting", { ascending: true })
          .limit(160);
        if (error) throw error;
        return (data as FittSimRow[]) || [];
      };

      let rows = await queryProfile(simBmi);
      if (rows.length === 0 && simBmi === "Sangat Kurus") {
        rows = await queryProfile("Kurus");
        if (rows.length > 0) setSimFallbackUsed(true);
      }

      setSimRawRows(rows);
    } catch (err: unknown) {
      setSimRawRows([]);
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Memuat Simulator FITT", msg, "error");
    } finally {
      setIsLoadingSim(false);
    }
  }, [simGender, simTkji, simBmi, triggerDynamicIsland]);

  useEffect(() => {
    if (activeTab === "fitt") {
      fetchSimulatedFittMatrix();
    }
  }, [activeTab, fetchSimulatedFittMatrix]);

  const handleSimulatorGenderChange = (nextGender: "L" | "P") => {
    setSimGender(nextGender);
    if (simComponent !== "all") {
      setSimComponent(canonicalComponentKey(simComponent, nextGender));
    }
  };

  const activeInstrument = useMemo(() => {
    return (
      instruments.find((i) => Number(i.grade_level) === activeGrade) || null
    );
  }, [instruments, activeGrade]);

  const activeInstrumentObjectives = useMemo(
    () => safeParseJsonArray(activeInstrument?.objectives),
    [activeInstrument]
  );

  const activeInstrumentMappings = useMemo(
    () => safeParseJsonArray(activeInstrument?.mappings),
    [activeInstrument]
  );

  const filteredMaterials = useMemo(() => {
    return materials
      .filter((m) => {
        if (Number(m.grade_level) !== activeGrade) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          String(m.unit_name || "")
            .toLowerCase()
            .includes(q) ||
          String(m.trigger_question || "")
            .toLowerCase()
            .includes(q)
        );
      })
      .sort((a, b) => {
        const oA = Number(a.order_index) || 0;
        const oB = Number(b.order_index) || 0;
        if (oA !== oB && oA > 0 && oB > 0) return oA - oB;
        return String(a.unit_name || "").localeCompare(
          String(b.unit_name || "")
        );
      });
  }, [materials, activeGrade, searchQuery]);

  const videoCategoryEntries = useMemo(() => {
    const counts = new Map<string, number>();
    videos.forEach((v) => {
      const c = String(v.category || "").trim() || "Umum";
      counts.set(c, (counts.get(c) || 0) + 1);
    });
    return [
      { name: "Semua", count: videos.length },
      ...Array.from(counts.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([name, count]) => ({ name, count })),
    ];
  }, [videos]);

  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      const cat = String(v.category || "").trim() || "Umum";
      if (selectedVideoCategory !== "Semua" && cat !== selectedVideoCategory) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        String(v.title || "")
          .toLowerCase()
          .includes(q) ||
        cat.toLowerCase().includes(q) ||
        String(v.technique_steps || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [videos, selectedVideoCategory, searchQuery]);

  const simRowsByComponent = useMemo(() => {
    if (simComponent === "all") return simRawRows;
    const targetKey = canonicalComponentKey(simComponent, simGender);
    return simRawRows.filter(
      (row) => canonicalComponentKey(row.component, simGender) === targetKey
    );
  }, [simRawRows, simComponent, simGender]);

  const simCountByComp = useMemo(() => {
    const map: Record<string, number> = {};
    simRawRows.forEach((r) => {
      const k = canonicalComponentKey(r.component, simGender);
      map[k] = (map[k] || 0) + 1;
    });
    return map;
  }, [simRawRows, simGender]);

  const simCountByWeek = useMemo(() => {
    const map: Record<number, number> = {};
    simRowsByComponent.forEach((r) => {
      const w = Number(r.week) || 0;
      if (w >= 1 && w <= 8) map[w] = (map[w] || 0) + 1;
    });
    return map;
  }, [simRowsByComponent]);

  const filteredSimRows = useMemo(() => {
    return simRowsByComponent.filter((row) => {
      if (simWeek !== "all" && Number(row.week) !== simWeek) {
        return false;
      }
      if (simSearch.trim()) {
        const q = simSearch.toLowerCase();
        return (
          String(row.program_name || "")
            .toLowerCase()
            .includes(q) ||
          String(row.instruction_id || "")
            .toLowerCase()
            .includes(q) ||
          String(row.phase || "")
            .toLowerCase()
            .includes(q) ||
          String(row.intensity || "")
            .toLowerCase()
            .includes(q)
        );
      }
      return true;
    });
  }, [simRowsByComponent, simWeek, simSearch]);

  const simSummary = useMemo(() => {
    if (filteredSimRows.length === 0) {
      return { count: 0, avgDuration: 0 };
    }
    const durSum = filteredSimRows.reduce(
      (acc, r) => acc + (Number(r.duration_min) || 0),
      0
    );
    return {
      count: filteredSimRows.length,
      avgDuration: Math.round(durSum / filteredSimRows.length),
    };
  }, [filteredSimRows]);

  const animatedSimCount = useAnimatedNumber(simSummary.count, 420, 0);
  const animatedSimAvgDur = useAnimatedNumber(simSummary.avgDuration, 420, 0);

  if (!mounted) return null;

  const genderComponents = COMPONENT_OPTIONS_BY_GENDER[simGender];
  const previewBlocks = previewMaterial
    ? parseMaterialBlocks(previewMaterial)
    : [];

  const hasSimFilters =
    simComponent !== "all" || simWeek !== "all" || simSearch.trim() !== "";

  const moduleTabs = [
    {
      key: "instrumen" as const,
      label: "CP/TP & Kisi-Kisi",
      sub: `${instruments.length} Jenjang Fase`,
      icon: Compass,
      badge: "Kurikulum",
      posClass: "tkji-pos-1",
      badgeClass: "badge-tint-role",
      textClass: "text-role-accent",
      ringVar: "var(--role-accent-solid)",
    },
    {
      key: "materi" as const,
      label: "Modul Bacaan",
      sub: `${materials.length} Unit Siswa`,
      icon: BookOpen,
      badge: "Materi",
      posClass: "tkji-pos-2",
      badgeClass: "badge-tint-sky",
      textClass: "text-sky-accent",
      ringVar: "var(--ref-chart-sky)",
    },
    {
      key: "video" as const,
      label: "Video Gerak",
      sub: `${videos.length} Panduan (0% Nilai)`,
      icon: Video,
      badge: "Teknik",
      posClass: "tkji-pos-5",
      badgeClass: "badge-tint-rose",
      textClass: "text-rose-accent",
      ringVar: "var(--ref-chart-rose)",
    },
    {
      key: "fitt" as const,
      label: "Simulator FITT",
      sub: `${totalFittCount.toLocaleString("id-ID")} Resep 8 Mgg`,
      icon: Dumbbell,
      badge: "Kelas XII",
      posClass: "tkji-pos-3",
      badgeClass: "badge-tint-violet",
      textClass: "text-violet-accent",
      ringVar: "var(--ref-chart-violet)",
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
            <span className="font-semibold text-role-accent">
              Acuan Mengajar PJOK
            </span>
            <span className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Database size={15} className="text-role-accent shrink-0" />
              <span>
                TA {academicRules.default_academic_year} · KKM{" "}
                {academicRules.kkm_cbt}
              </span>
            </span>
            <span className="opacity-45">·</span>
            <button
              type="button"
              onClick={() => fetchCurriculumCatalog(true)}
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
            Kurikulum &amp; <br />
            <span className="font-semibold">Simulator FITT</span>
          </h1>
        </div>

        <div className="grid grid-cols-2 min-[425px]:grid-cols-3 gap-5 sm:flex sm:flex-wrap sm:gap-10 md:gap-12 xl:gap-14 items-start sm:items-baseline w-full xl:w-auto shrink-0 pt-2 xl:pt-0">
          <div className="min-w-0">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-sky-accent">
              {isLoading ? "—" : materials.length}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-65 mt-2 sm:mt-3">
              Unit Materi
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-rose-accent">
              {isLoading ? "—" : videos.length}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-70 mt-2 sm:mt-3">
              Video Gerak
            </div>
          </div>
          <div className="min-w-0 col-span-2 min-[425px]:col-span-1">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-violet-accent">
              {isLoading ? "—" : totalFittCount.toLocaleString("id-ID")}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-65 mt-2 sm:mt-3">
              Resep FITT
            </div>
          </div>
        </div>
      </motion.div>

      {/* ====================================================================
          ZONA 2: 4 TAB MODUL KURIKULUM COLORFUL
         ==================================================================== */}
      <motion.div
        {...staggerReveal(1)}
        className="grid grid-cols-1 min-[375px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-8 sm:mb-9 relative z-10"
      >
        {moduleTabs.map((tab) => {
          const IconComp = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setSearchQuery("");
                setPlayingVideoId(null);
              }}
              style={
                active
                  ? {
                      boxShadow: `0 0 0 2px ${tab.ringVar}, 0 12px 28px -12px rgba(0, 0, 0, 0.22)`,
                    }
                  : undefined
              }
              className={`p-5 sm:p-6 rounded-[24px] text-left transition-all cursor-pointer flex flex-col justify-between gap-3.5 edufit-tactile ${
                active ? tab.posClass : "edufit-card-primary"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${tab.badgeClass}`}
                >
                  {tab.badge}
                </span>
                <IconComp
                  size={18}
                  className={active ? tab.textClass : "opacity-65"}
                />
              </div>
              <div>
                <div className="text-base sm:text-lg font-semibold leading-snug">
                  {tab.label}
                </div>
                <div className="text-xs sm:text-[13px] edufit-tabular mt-1 opacity-75">
                  {tab.sub}
                </div>
              </div>
            </button>
          );
        })}
      </motion.div>

      {/* ====================================================================
          ZONA 3: KONTEN SESUAI TAB AKTIF
         ==================================================================== */}
      {isLoading ? (
        <div className="flex items-center justify-center p-14 rounded-[26px] border border-dashed border-hairline opacity-65 animate-pulse text-center text-base">
          Memuat katalog kurikulum PJOK...
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {activeTab === "instrumen" ? (
            <motion.div
              key="tab-instrumen"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: MOBILE_FLUID_EASE }}
              className="space-y-6 relative z-10"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 min-[375px]:p-5 sm:p-7 edufit-card-primary">
                <div>
                  <span className="text-xs sm:text-sm font-semibold text-role-accent block mb-1">
                    Capaian Pembelajaran &amp; Indikator
                  </span>
                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
                    Kisi-Kisi Kelas {activeGrade} (Fase{" "}
                    {activeGrade === 10 ? "E" : "F"})
                  </h2>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-full edufit-surface-subtle w-full sm:w-auto">
                  {[10, 11, 12].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setActiveGrade(g)}
                      className={`px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
                        activeGrade === g ? "seg-btn-active" : "seg-btn-idle"
                      }`}
                    >
                      Kelas {g}
                    </button>
                  ))}
                </div>
              </div>

              {!activeInstrument ? (
                <div className="p-14 text-center rounded-[26px] border border-dashed border-hairline opacity-65 text-base">
                  Kisi-kisi untuk Kelas {activeGrade} belum diterbitkan oleh
                  Pengelola.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 space-y-5">
                    <div className="p-5 sm:p-7 edufit-card-primary space-y-4">
                      <span
                        className={`px-3 py-1 rounded-xl text-xs font-semibold inline-block ${getGradeBadgeClass(
                          activeGrade
                        )}`}
                      >
                        Fokus Pembelajaran Kelas {activeGrade}
                      </span>
                      <p className="text-base sm:text-lg font-semibold leading-relaxed">
                        {activeInstrument.focus_unit ||
                          "Belum ada deskripsi fokus pembelajaran."}
                      </p>
                      {activeInstrument.instrument_description && (
                        <div className="p-4 sm:p-5 rounded-[18px] edufit-surface-subtle text-sm sm:text-[15px] leading-relaxed opacity-90">
                          {activeInstrument.instrument_description}
                        </div>
                      )}
                    </div>

                    {activeInstrumentMappings.length > 0 && (
                      <div className="p-5 sm:p-7 edufit-card-secondary space-y-4">
                        <span className="text-sm font-semibold text-sky-accent block">
                          Pemetaan Indikator ({activeInstrumentMappings.length})
                        </span>
                        <div className="space-y-3">
                          {activeInstrumentMappings.map((mp, idx) => (
                            <div
                              key={idx}
                              className="p-4 rounded-[18px] edufit-card-primary !rounded-[18px] flex items-start gap-3"
                            >
                              <span
                                className={`px-2.5 py-1 rounded-lg text-xs edufit-tabular font-semibold shrink-0 ${
                                  TP_BADGE_CYCLE[idx % TP_BADGE_CYCLE.length]
                                }`}
                              >
                                {String(mp.code || `IND-${idx + 1}`)}
                              </span>
                              <p className="text-sm leading-relaxed opacity-90">
                                {String(mp.desc || mp.text || "-")}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-7 p-5 sm:p-7 edufit-card-primary space-y-5">
                    <div className="flex items-center justify-between gap-2 pb-4 border-b border-hairline">
                      <div>
                        <span className="text-xs sm:text-sm font-semibold text-role-accent block mb-0.5">
                          Tujuan Pembelajaran (TP)
                        </span>
                        <h3 className="text-xl sm:text-2xl font-semibold tracking-tight">
                          {activeInstrumentObjectives.length} Tujuan Belajar
                          Kelas {activeGrade}
                        </h3>
                      </div>
                      <Target size={20} className="text-role-accent shrink-0" />
                    </div>

                    {activeInstrumentObjectives.length === 0 ? (
                      <p className="text-sm opacity-65 py-8 text-center">
                        Belum ada butir Tujuan Pembelajaran.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {activeInstrumentObjectives.map((obj, idx) => (
                          <div
                            key={idx}
                            className="p-4 sm:p-5 rounded-[20px] edufit-surface-subtle flex items-start gap-3.5"
                          >
                            <span
                              className={`px-3 py-1 rounded-xl text-xs sm:text-sm edufit-tabular font-semibold shrink-0 ${
                                TP_BADGE_CYCLE[idx % TP_BADGE_CYCLE.length]
                              }`}
                            >
                              {String(obj.code || `TP-${idx + 1}`)}
                            </span>
                            <p className="text-sm sm:text-[15px] leading-relaxed">
                              {String(obj.text || obj.desc || "-")}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          ) : activeTab === "materi" ? (
            <motion.div
              key="tab-materi"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: MOBILE_FLUID_EASE }}
              className="space-y-6 relative z-10"
            >
              <div className="p-4 min-[375px]:p-5 sm:p-6 edufit-card-primary flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-full edufit-surface-subtle w-full sm:w-auto">
                  {[10, 11, 12].map((g) => {
                    const cnt = materials.filter(
                      (m) => Number(m.grade_level) === g
                    ).length;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setActiveGrade(g)}
                        className={`px-2.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
                          activeGrade === g ? "seg-btn-active" : "seg-btn-idle"
                        }`}
                      >
                        Kls {g} ({cnt})
                      </button>
                    );
                  })}
                </div>

                <div className="relative flex-1 lg:max-w-sm">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Cari modul materi Kelas ${activeGrade}...`}
                    className="w-full h-11 pl-11 pr-9 rounded-full text-sm font-medium outline-none edufit-surface-subtle"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60 cursor-pointer"
                      aria-label="Hapus pencarian"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </div>

              {filteredMaterials.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 p-14 text-center rounded-[26px] border border-dashed border-hairline">
                  <div className="text-base opacity-70">
                    Belum ada unit materi pada pilihan Kelas {activeGrade}.
                  </div>
                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="h-10 px-5 rounded-full text-sm font-semibold btn-role-primary cursor-pointer edufit-tactile"
                    >
                      Hapus Pencarian
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
                  {filteredMaterials.map((mat, index) => {
                    const showcaseClass =
                      BENTO_SHOWCASE_CLASSES[
                        index % BENTO_SHOWCASE_CLASSES.length
                      ];
                    const blocks = parseMaterialBlocks(mat);
                    const unitBadgeClass =
                      TP_BADGE_CYCLE[index % TP_BADGE_CYCLE.length];
                    return (
                      <motion.article
                        key={mat.id}
                        {...staggerReveal(index % 6)}
                        className={`p-5 sm:p-7 rounded-[26px] flex flex-col justify-between min-h-[250px] shadow-sm relative overflow-hidden ${showcaseClass}`}
                      >
                        <div className="flex items-center justify-between gap-2 relative z-10">
                          <span
                            className={`px-3 py-1 rounded-xl text-xs edufit-tabular font-semibold ${unitBadgeClass}`}
                          >
                            Unit {index + 1} · {blocks.length} Bagian
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-lg text-xs edufit-tabular font-semibold ${getGradeBadgeClass(
                              mat.grade_level
                            )}`}
                          >
                            Kelas {mat.grade_level}
                          </span>
                        </div>

                        <div className="my-4 relative z-10">
                          <h3 className="text-xl sm:text-2xl font-semibold tracking-tight leading-snug line-clamp-2">
                            {mat.unit_name}
                          </h3>
                          {mat.trigger_question && (
                            <p className="text-sm opacity-75 mt-2 line-clamp-2 leading-relaxed">
                              Refleksi: &ldquo;{mat.trigger_question}&rdquo;
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-3 border-t border-black/10 dark:border-white/10 pt-4 relative z-10">
                          <span className="text-xs opacity-65 inline-flex items-center gap-1.5">
                            <Eye size={14} /> Pratinjau Bacaan
                          </span>
                          <button
                            type="button"
                            onClick={() => setPreviewMaterial(mat)}
                            className="h-9 px-4 rounded-full text-xs sm:text-sm font-semibold badge-tint-role inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
                          >
                            <span>Baca Modul</span>
                            <ArrowUpRight size={14} />
                          </button>
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              )}
            </motion.div>
          ) : activeTab === "video" ? (
            <motion.div
              key="tab-video"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: MOBILE_FLUID_EASE }}
              className="space-y-6 relative z-10"
            >
              <div className="p-4 min-[375px]:p-5 sm:p-6 edufit-card-primary flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {videoCategoryEntries.map((cat) => (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => setSelectedVideoCategory(cat.name)}
                      className={`px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-all shrink-0 ${
                        selectedVideoCategory === cat.name
                          ? "seg-btn-active shadow-sm"
                          : "edufit-surface-subtle opacity-80 hover:opacity-100"
                      }`}
                    >
                      {cat.name} ({cat.count})
                    </button>
                  ))}
                  {(selectedVideoCategory !== "Semua" ||
                    searchQuery.trim() !== "") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedVideoCategory("Semua");
                        setSearchQuery("");
                      }}
                      className="px-3 py-2 rounded-full text-xs font-semibold badge-tint-rose inline-flex items-center gap-1 cursor-pointer shrink-0 edufit-tactile"
                    >
                      <RotateCcw size={12} /> Reset
                    </button>
                  )}
                </div>

                <div className="relative flex-1 lg:max-w-sm">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari video panduan gerakan..."
                    className="w-full h-11 pl-11 pr-9 rounded-full text-sm font-medium outline-none edufit-surface-subtle"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60 cursor-pointer"
                      aria-label="Hapus pencarian"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </div>

              {filteredVideos.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 p-14 text-center rounded-[26px] border border-dashed border-hairline">
                  <div className="text-base opacity-70">
                    Tidak ada video panduan pada kategori ini.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVideoCategory("Semua");
                      setSearchQuery("");
                    }}
                    className="h-10 px-5 rounded-full text-sm font-semibold btn-role-primary cursor-pointer edufit-tactile"
                  >
                    Tampilkan Semua Video
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
                  {filteredVideos.map((v, idx) => {
                    const ytId = extractYouTubeId(v.video_url);
                    const isPlaying = playingVideoId === v.id;
                    const thumbUrl = ytId
                      ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
                      : "";
                    const linkedComp = videoComponentMap[v.id];
                    const linkedPalette =
                      linkedComp && linkedComp !== "umum"
                        ? getComponentPalette(linkedComp, "L")
                        : null;

                    return (
                      <motion.article
                        key={v.id}
                        {...staggerReveal(idx % 6)}
                        className="rounded-[26px] overflow-hidden edufit-card-primary flex flex-col justify-between"
                      >
                        <div>
                          {ytId && (
                            <div className="relative aspect-video w-full bg-black overflow-hidden">
                              {isPlaying ? (
                                <iframe
                                  src={`https://www.youtube.com/embed/${ytId}?autoplay=1`}
                                  title={v.title}
                                  className="w-full h-full border-0"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                />
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setPlayingVideoId(v.id)}
                                  className="w-full h-full relative cursor-pointer group block text-left"
                                >
                                  <img
                                    src={thumbUrl}
                                    alt={v.title}
                                    loading="lazy"
                                    className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex items-end justify-between p-4">
                                    <span className="px-3 py-1 rounded-xl text-xs edufit-tabular font-semibold bg-black/75 text-amber-300">
                                      {v.category || "Umum"} ·{" "}
                                      {v.duration_label || "3-5 Menit"}
                                    </span>
                                    <span className="w-11 h-11 rounded-full btn-role-primary flex items-center justify-center shadow-lg">
                                      <Play size={17} fill="currentColor" />
                                    </span>
                                  </div>
                                </button>
                              )}
                            </div>
                          )}

                          <div className="p-5 sm:p-6 space-y-3">
                            <div className="flex flex-wrap items-center gap-2">
                              {!ytId && (
                                <span className="px-3 py-1 rounded-xl text-xs font-semibold badge-tint-role">
                                  {v.category || "Umum"} ·{" "}
                                  {v.duration_label || "3-5 Menit"}
                                </span>
                              )}
                              {linkedComp &&
                                linkedComp !== "umum" &&
                                linkedPalette && (
                                  <span
                                    className={`px-2.5 py-1 rounded-xl text-xs font-semibold inline-flex items-center gap-1 ${linkedPalette.badgeClass}`}
                                  >
                                    <Link2 size={12} />{" "}
                                    {getComponentDisplayLabel(linkedComp, "L")}
                                  </span>
                                )}
                              <span className="px-2.5 py-1 rounded-xl text-xs edufit-tabular edufit-surface-subtle opacity-80">
                                0% Nilai
                              </span>
                            </div>

                            <h3 className="text-lg sm:text-xl font-semibold leading-snug">
                              {v.title}
                            </h3>
                            {v.technique_steps && (
                              <div className="p-3.5 rounded-[16px] edufit-surface-subtle">
                                <span className="text-xs font-semibold text-emerald-accent block mb-1">
                                  Langkah Gerakan Benar
                                </span>
                                <p className="text-sm opacity-85 leading-relaxed line-clamp-3">
                                  {v.technique_steps}
                                </p>
                              </div>
                            )}
                            {v.common_mistakes && (
                              <div className="p-3.5 rounded-[16px] badge-tint-rose">
                                <span className="text-xs font-semibold block mb-1">
                                  Kesalahan yang Dihindari
                                </span>
                                <p className="text-sm leading-relaxed line-clamp-2">
                                  {v.common_mistakes}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>

                        {v.video_url && (
                          <div className="px-5 sm:px-6 pb-5 sm:pb-6">
                            <a
                              href={v.video_url}
                              target="_blank"
                              rel="noreferrer"
                              className="w-full h-11 rounded-full text-sm font-semibold flex items-center justify-center gap-2 edufit-surface-subtle hover:opacity-85 edufit-tactile"
                            >
                              <ExternalLink size={15} /> Buka di YouTube
                            </a>
                          </div>
                        )}
                      </motion.article>
                    );
                  })}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="tab-fitt"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: MOBILE_FLUID_EASE }}
              className="space-y-6 relative z-10"
            >
              <div className="p-4 min-[375px]:p-5 sm:p-7 edufit-card-primary space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-hairline pb-5">
                  <div>
                    <span className="text-xs sm:text-sm font-semibold text-violet-accent block mb-1">
                      Simulator Program Latihan 8 Minggu (24 Sesi)
                    </span>
                    <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
                      Cek Resep Latihan Sesuai Profil Siswa
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 edufit-tabular text-xs sm:text-sm shrink-0">
                    <span className="px-3.5 py-1.5 rounded-full font-semibold badge-tint-emerald">
                      {animatedSimCount} Sesi
                    </span>
                    <span className="px-3.5 py-1.5 rounded-full font-semibold badge-tint-sky inline-flex items-center gap-1.5">
                      <Clock size={14} /> ~{animatedSimAvgDur} mnt
                    </span>
                    {hasSimFilters && (
                      <button
                        type="button"
                        onClick={() => {
                          setSimComponent("all");
                          setSimWeek("all");
                          setSimSearch("");
                        }}
                        className="px-3 py-1.5 rounded-full text-xs font-semibold badge-tint-rose inline-flex items-center gap-1 cursor-pointer edufit-tactile"
                      >
                        <RotateCcw size={12} /> Reset
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs sm:text-sm font-medium opacity-75 block mb-2">
                      Jenis Kelamin
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full edufit-surface-subtle">
                      {(["L", "P"] as const).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => handleSimulatorGenderChange(g)}
                          className={`py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer transition-all ${
                            simGender === g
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
                    <label className="text-xs sm:text-sm font-medium opacity-75 block mb-2">
                      Kategori TKJI
                    </label>
                    <select
                      value={simTkji}
                      onChange={(e) => setSimTkji(e.target.value)}
                      className="w-full h-11 px-4 rounded-full text-sm font-semibold outline-none edufit-surface-subtle cursor-pointer"
                    >
                      {TKJI_CATEGORIES.map((tk) => (
                        <option key={tk} value={tk}>
                          {tk}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs sm:text-sm font-medium opacity-75 block mb-2">
                      Kategori IMT
                    </label>
                    <select
                      value={simBmi}
                      onChange={(e) => setSimBmi(e.target.value)}
                      className="w-full h-11 px-4 rounded-full text-sm font-semibold outline-none edufit-surface-subtle cursor-pointer"
                    >
                      {BMI_CATEGORIES.map((bm) => (
                        <option key={bm} value={bm}>
                          {bm}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs sm:text-sm font-medium opacity-75 block">
                    Komponen Latihan ({simGender === "L" ? "Putra" : "Putri"}):
                  </span>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                    <button
                      type="button"
                      onClick={() => setSimComponent("all")}
                      className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-all shrink-0 ${
                        simComponent === "all"
                          ? "seg-btn-active shadow-sm"
                          : "edufit-surface-subtle opacity-80 hover:opacity-100"
                      }`}
                    >
                      Semua ({simRawRows.length})
                    </button>
                    {genderComponents.map((compKey) => {
                      const active =
                        canonicalComponentKey(simComponent, simGender) ===
                        compKey;
                      const palette = getComponentPalette(compKey, simGender);
                      const cnt = simCountByComp[compKey] || 0;
                      return (
                        <button
                          key={compKey}
                          type="button"
                          onClick={() => setSimComponent(compKey)}
                          className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-all edufit-tabular shrink-0 ${
                            active
                              ? `${palette.badgeClass} ring-1 ring-current shadow-sm`
                              : "edufit-surface-subtle opacity-80 hover:opacity-100"
                          }`}
                        >
                          {getComponentDisplayLabel(compKey, simGender)} ({cnt})
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pt-1">
                  <div className="flex items-center gap-1.5 p-1.5 rounded-full edufit-surface-subtle overflow-x-auto no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setSimWeek("all")}
                      className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer shrink-0 ${
                        simWeek === "all" ? "seg-btn-active" : "seg-btn-idle"
                      }`}
                    >
                      Semua ({simRowsByComponent.length})
                    </button>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => {
                      const wCnt = simCountByWeek[w] || 0;
                      return (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setSimWeek(simWeek === w ? "all" : w)}
                          className={`px-3 py-1.5 rounded-full text-xs sm:text-sm edufit-tabular font-semibold whitespace-nowrap cursor-pointer shrink-0 ${
                            simWeek === w
                              ? "seg-btn-active"
                              : wCnt === 0
                              ? "seg-btn-idle opacity-40"
                              : "seg-btn-idle"
                          }`}
                        >
                          M{w}
                          {wCnt > 0 ? ` (${wCnt})` : ""}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative flex-1 lg:max-w-xs">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
                    <input
                      type="text"
                      value={simSearch}
                      onChange={(e) => setSimSearch(e.target.value)}
                      placeholder="Cari nama gerakan atau fase..."
                      className="w-full h-11 pl-11 pr-9 rounded-full text-sm font-medium outline-none edufit-surface-subtle"
                    />
                    {simSearch && (
                      <button
                        type="button"
                        onClick={() => setSimSearch("")}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60 cursor-pointer"
                        aria-label="Hapus pencarian"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {simFallbackUsed && (
                  <div className="p-4 rounded-[18px] badge-tint-amber text-sm leading-relaxed">
                    Kategori IMT &ldquo;Sangat Kurus&rdquo; otomatis menggunakan
                    resep kategori <strong>Kurus</strong> (selaras dengan
                    aplikasi HP siswa).
                  </div>
                )}
              </div>

              {isLoadingSim ? (
                <div className="p-14 text-center rounded-[26px] border border-dashed border-hairline opacity-65 animate-pulse text-base">
                  Memuat resep latihan untuk{" "}
                  {simGender === "L" ? "Putra" : "Putri"} · {simTkji} · {simBmi}
                  ...
                </div>
              ) : filteredSimRows.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 p-14 text-center rounded-[26px] border border-dashed border-hairline">
                  <div className="text-base opacity-70">
                    Tidak ada resep latihan yang cocok dengan pilihan ini.
                  </div>
                  {hasSimFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setSimComponent("all");
                        setSimWeek("all");
                        setSimSearch("");
                      }}
                      className="h-10 px-5 rounded-full text-sm font-semibold btn-role-primary cursor-pointer edufit-tactile"
                    >
                      Tampilkan Semua Resep Profil Ini
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {filteredSimRows.map((row) => {
                    const restSec = Number(row.rest_time_sec) || 0;
                    const phaseMeta = normalizePhaseMeta(
                      row.phase,
                      Number(row.week) || 1
                    );
                    const compPalette = getComponentPalette(
                      row.component,
                      simGender
                    );
                    return (
                      <article
                        key={row.id}
                        className="p-5 sm:p-6 edufit-card-primary flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="px-3 py-1 rounded-xl text-xs edufit-tabular font-semibold telemetry-bar-primary">
                              M{row.week} · S{row.meeting}
                            </span>
                            <span
                              className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${compPalette.badgeClass}`}
                            >
                              {getComponentDisplayLabel(
                                row.component,
                                simGender
                              )}
                            </span>
                          </div>
                          <h4 className="text-base sm:text-lg font-semibold leading-snug">
                            {row.program_name}
                          </h4>
                          {row.instruction_id && (
                            <p className="text-sm opacity-80 leading-relaxed">
                              {row.instruction_id}
                            </p>
                          )}
                        </div>

                        <div className="pt-3.5 border-t border-hairline flex flex-wrap items-center justify-between gap-2 edufit-tabular text-xs sm:text-sm">
                          <span
                            className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${phaseMeta.badgeClass}`}
                          >
                            {phaseMeta.label} · {row.intensity}
                          </span>
                          <span className="font-semibold text-role-accent">
                            {row.duration_min} mnt ·{" "}
                            {restSec > 0 ? `${restSec}d jeda` : "Pulih Aktif"}
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* ====================================================================
          MODAL PRATINJAU MODUL MATERI (SAFE-AREA HP)
         ==================================================================== */}
      <AnimatePresence>
        {previewMaterial && (
          <div className="edufit-guru-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setPreviewMaterial(null)}
            />
            <motion.div
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-3xl max-h-[92vh] overflow-hidden flex flex-col relative z-10 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mt-3 shrink-0" />

              <div className="p-5 sm:p-7 border-b border-hairline flex items-start justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <span className="text-xs sm:text-sm font-semibold text-role-accent block mb-1">
                    Modul Bacaan Siswa · Kelas {previewMaterial.grade_level}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-semibold leading-snug break-words">
                    {previewMaterial.unit_name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewMaterial(null)}
                  className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle shrink-0 edufit-tactile"
                  aria-label="Tutup Modul"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 sm:p-7 pb-[calc(1.5rem+env(safe-area-inset-bottom))] overflow-y-auto no-scrollbar flex-1 space-y-5">
                {previewMaterial.trigger_question && (
                  <div className="p-5 rounded-[22px] telemetry-bar-primary space-y-1.5">
                    <span className="text-xs sm:text-sm font-semibold text-amber-300 block">
                      Pertanyaan Refleksi Wajib Siswa
                    </span>
                    <p className="text-sm sm:text-base leading-relaxed">
                      {previewMaterial.trigger_question}
                    </p>
                  </div>
                )}

                {previewBlocks.length === 0 ? (
                  <p className="text-sm opacity-65 text-center py-10">
                    Isi bacaan pada unit ini masih kosong.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {previewBlocks.map((blk, idx) => {
                      const imgSrc =
                        blk.type === "image" ? resolveBlockImageSrc(blk) : null;
                      return (
                        <div
                          key={blk.id || idx}
                          className="p-5 rounded-[20px] edufit-surface-subtle space-y-3"
                        >
                          <div className="flex flex-wrap items-center gap-2.5">
                            {blk.headingCode && (
                              <span
                                className={`px-2.5 py-0.5 rounded-lg text-xs edufit-tabular font-semibold ${
                                  TP_BADGE_CYCLE[idx % TP_BADGE_CYCLE.length]
                                }`}
                              >
                                {blk.headingCode}
                              </span>
                            )}
                            <h4 className="text-base sm:text-lg font-semibold">
                              {blk.title ||
                                blk.tableTitle ||
                                `Bagian ${idx + 1}`}
                            </h4>
                          </div>

                          {blk.learningFocus && (
                            <p className="text-sm sm:text-[15px] leading-relaxed opacity-90">
                              {blk.learningFocus}
                            </p>
                          )}

                          {imgSrc ? (
                            <figure className="space-y-2">
                              <img
                                src={imgSrc}
                                alt={blk.caption || blk.title || "Ilustrasi"}
                                loading="lazy"
                                className="w-full max-h-80 object-contain rounded-2xl bg-black/5 dark:bg-white/5"
                              />
                              {blk.caption && (
                                <figcaption className="text-xs opacity-70 text-center">
                                  {blk.caption}
                                </figcaption>
                              )}
                            </figure>
                          ) : blk.value ? (
                            <p className="text-sm sm:text-[15px] leading-relaxed opacity-90 whitespace-pre-line">
                              {blk.value}
                            </p>
                          ) : null}

                          {Array.isArray(blk.items) && blk.items.length > 0 && (
                            <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-[15px] opacity-90 leading-relaxed">
                              {blk.items.map((itemText, iIdx) => (
                                <li key={iIdx}>{itemText}</li>
                              ))}
                            </ul>
                          )}

                          {Array.isArray(blk.children) &&
                            blk.children.length > 0 && (
                              <div className="pl-4 border-l-2 border-hairline space-y-3 pt-1">
                                {blk.children.map((ch, cIdx) => {
                                  const childImg =
                                    ch.type === "image"
                                      ? resolveBlockImageSrc(ch)
                                      : null;
                                  return (
                                    <div
                                      key={ch.id || cIdx}
                                      className="text-sm sm:text-[15px] space-y-1"
                                    >
                                      {ch.title && (
                                        <strong className="block font-semibold">
                                          {ch.headingCode
                                            ? `${ch.headingCode}. `
                                            : ""}
                                          {ch.title}
                                        </strong>
                                      )}
                                      {childImg ? (
                                        <img
                                          src={childImg}
                                          alt={ch.caption || ch.title || ""}
                                          loading="lazy"
                                          className="w-full max-h-72 object-contain rounded-xl bg-black/5 dark:bg-white/5 mt-1"
                                        />
                                      ) : ch.value ? (
                                        <p className="opacity-85 leading-relaxed whitespace-pre-line">
                                          {ch.value}
                                        </p>
                                      ) : null}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                        </div>
                      );
                    })}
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