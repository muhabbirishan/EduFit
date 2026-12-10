"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Clock,
  HeartPulse,
  Layers,
  MoveHorizontal,
  Radar as RadarIcon,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TKJI_POS_PALETTE } from "./guruShared";

const FLUID_EASE = [0.22, 1, 0.36, 1] as const;

export type StudentExamStage =
  | "passed"
  | "remedial"
  | "pre_only"
  | "untested";

export interface StudentSeriesPoint {
  studentId: string;
  fullName: string;
  shortName: string;
  gender: "L" | "P";
  pretest: number | null;
  posttest: number | null;
  gain: number | null;
  isKkmPassed: boolean;
  tkjiScore: number | null;
}

export interface ClassSeriesOption {
  classId: string;
  className: string;
  shortName: string;
  gradeLevel: number;
  yearLabel: string;
  studentCount: number;
  avgPre: number;
  avgPost: number;
  gain: number;
  kkmPassPct: number;
  preParticipants: number;
  postParticipants: number;
  students: StudentSeriesPoint[];
}

export interface TkjiRadarMetric {
  code: string;
  label: string;
  shortLabel: string;
  avgScore: number;
  testedCount: number;
}

export interface BmiDistributionSummary {
  kurang: number;
  normal: number;
  lebih: number;
  total: number;
}

interface EnrichedStudentPoint extends StudentSeriesPoint {
  stage: StudentExamStage;
  statusLabel: string;
  gainRange: [number, number] | null;
  preOnlyStem: number | null;
  postOnlyStem: number | null;
  untestedStub: number | null;
}

function classifyStudentStage(
  st: StudentSeriesPoint,
  kkm: number
): { stage: StudentExamStage; label: string } {
  if (st.posttest !== null) {
    return st.posttest >= kkm
      ? { stage: "passed", label: `Tuntas KKM (≥ ${kkm})` }
      : { stage: "remedial", label: `Di Bawah KKM (< ${kkm})` };
  }
  if (st.pretest !== null) {
    return { stage: "pre_only", label: "Baru Pre-Test · Menunggu Post" };
  }
  return { stage: "untested", label: "Belum Memulai Ujian" };
}

function stageSortRank(stage: StudentExamStage): number {
  if (stage === "passed") return 0;
  if (stage === "remedial") return 1;
  if (stage === "pre_only") return 2;
  return 3;
}

function stageBadgeClass(stage: StudentExamStage): string {
  if (stage === "passed") return "badge-tint-emerald";
  if (stage === "remedial") return "badge-tint-rose";
  if (stage === "pre_only") return "badge-tint-sky";
  return "edufit-surface-subtle";
}

function StudentDiagnosticTooltip({
  active,
  payload,
  kkm,
}: {
  active?: boolean;
  payload?: Array<{ payload?: EnrichedStudentPoint }>;
  kkm: number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  return (
    <div className="rounded-2xl px-4 py-3.5 shadow-2xl border border-[var(--ref-border-strong)] bg-[var(--ref-card-solid)] text-[var(--ref-text-primary)] min-w-[215px] max-w-[270px]">
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{pt.fullName}</p>
          <p className="text-[11px] opacity-65">
            {pt.gender === "P" ? "Putri" : "Putra"}
            {pt.tkjiScore ? ` · TKJI ${pt.tkjiScore}/25` : ""}
          </p>
        </div>
      </div>

      <span
        className={`inline-block px-2.5 py-0.5 rounded-lg text-[11px] font-semibold mb-2.5 ${stageBadgeClass(
          pt.stage
        )}`}
      >
        {pt.statusLabel}
      </span>

      <div className="space-y-1.5 text-xs edufit-tabular">
        <div className="flex items-center justify-between gap-3">
          <span className="opacity-70">Pre-Test</span>
          <span
            className={`font-semibold ${
              pt.pretest !== null ? "text-sky-accent" : "opacity-55"
            }`}
          >
            {pt.pretest !== null ? `${pt.pretest}` : "Belum dikerjakan"}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="opacity-70">Post-Test</span>
          <span
            className={`font-semibold ${
              pt.posttest === null
                ? "opacity-55"
                : pt.posttest >= kkm
                ? "text-emerald-accent"
                : "text-rose-accent"
            }`}
          >
            {pt.posttest !== null ? `${pt.posttest}` : "Belum dikerjakan"}
          </span>
        </div>
        {pt.gain !== null && (
          <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-hairline">
            <span className="opacity-70">Perubahan Nilai</span>
            <span
              className={`font-semibold ${
                pt.gain >= 0 ? "text-emerald-accent" : "text-rose-accent"
              }`}
            >
              {pt.gain > 0 ? `Naik +${pt.gain} pt` : `${pt.gain} pt`}
            </span>
          </div>
        )}
      </div>

      <p className="text-[10.5px] opacity-55 mt-2.5 pt-2 border-t border-hairline">
        Klik siswa pada grafik untuk aksi cepat
      </p>
    </div>
  );
}

function MultiClassTooltip({
  active,
  payload,
  kkm,
}: {
  active?: boolean;
  payload?: Array<{ payload?: ClassSeriesOption & { hasAnyExam: boolean } }>;
  kkm: number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const cls = payload[0]?.payload;
  if (!cls) return null;

  return (
    <div className="rounded-2xl px-4 py-3.5 shadow-2xl border border-[var(--ref-border-strong)] bg-[var(--ref-card-solid)] text-[var(--ref-text-primary)] min-w-[215px]">
      <p className="text-sm font-semibold truncate">{cls.className}</p>
      <p className="text-[11px] opacity-65 mb-2.5">
        Kelas {cls.gradeLevel} · {cls.studentCount} Siswa · TA {cls.yearLabel}
      </p>

      {!cls.hasAnyExam ? (
        <div className="text-xs px-2.5 py-2 rounded-xl edufit-surface-subtle opacity-80">
          {cls.studentCount === 0
            ? "Belum ada siswa terdaftar di kelas ini."
            : "Belum ada siswa yang menyelesaikan ujian teori."}
        </div>
      ) : (
        <div className="space-y-1.5 text-xs edufit-tabular">
          <div className="flex items-center justify-between gap-3">
            <span className="opacity-70">Rata Pre-Test</span>
            <span className="font-semibold text-sky-accent">
              {cls.preParticipants > 0
                ? `${cls.avgPre} (${cls.preParticipants} siswa)`
                : "Belum"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="opacity-70">Rata Post-Test</span>
            <span className="font-semibold text-role-accent">
              {cls.postParticipants > 0
                ? `${cls.avgPost} (${cls.postParticipants} siswa)`
                : "Belum"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="opacity-70">Tuntas KKM (&ge;{kkm})</span>
            <span className="font-semibold text-emerald-accent">
              {cls.kkmPassPct}%
            </span>
          </div>
          {cls.postParticipants > 0 && cls.preParticipants > 0 && (
            <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-hairline">
              <span className="opacity-70">Lonjakan Kelas</span>
              <span
                className={`font-semibold ${
                  cls.gain >= 0 ? "text-emerald-accent" : "text-rose-accent"
                }`}
              >
                {cls.gain > 0 ? `+${cls.gain} poin` : `${cls.gain} poin`}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RadarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: TkjiRadarMetric & { targetScore: number } }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  const diff = Number((item.avgScore - item.targetScore).toFixed(1));

  return (
    <div className="rounded-2xl px-3.5 py-2.5 shadow-2xl border border-[var(--ref-border-strong)] bg-[var(--ref-card-solid)] text-[var(--ref-text-primary)] text-xs edufit-tabular min-w-[165px]">
      <p className="font-semibold text-sm">{item.label}</p>
      <div className="flex items-center justify-between gap-3 mt-1.5">
        <span className="opacity-70">Rata Kelas</span>
        <span className="font-bold text-role-accent">
          {item.avgScore.toFixed(1)} / 5
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 mt-0.5">
        <span className="opacity-70">Target Ideal</span>
        <span className="font-semibold text-emerald-accent">
          {item.targetScore.toFixed(1)} / 5
        </span>
      </div>
      <p
        className={`text-[11px] font-semibold mt-1.5 pt-1.5 border-t border-hairline ${
          diff >= 0 ? "text-emerald-accent" : "text-amber-500"
        }`}
      >
        {diff >= 0 ? `Melampaui target (+${diff})` : `Perlu naik ${Math.abs(diff)} pt`}
      </p>
    </div>
  );
}

/* ============================================================================
 * 1. GRAFIK INTERAKTIF SEBARAN & PERKEMBANGAN SELURUH SISWA DALAM 1 KELAS
 *    - Pemisahan visual tegas: Tuntas | < KKM | Hanya Pre-Test | Belum Ujian
 *    - Nol garis interpolasi palsu (connectNulls={false})
 *    - Interaksi klik & hover langsung di dalam grafik (tanpa tombol geser manual)
 * ============================================================================ */
export function ClassStudentLineChart({
  classOptions,
  activeClassId,
  onSelectClass,
  kkm,
}: {
  classOptions: ClassSeriesOption[];
  activeClassId: string | null;
  onSelectClass: (classId: string) => void;
  kkm: number;
}) {
  const [chartMode, setChartMode] = useState<"diagnostic" | "trend">(
    "diagnostic"
  );
  const [stageFilter, setStageFilter] = useState<
    "all" | "tested_post" | "pre_only" | "untested"
  >("all");
  const [sortMode, setSortMode] = useState<"status" | "name" | "score_desc">(
    "status"
  );
  const [showPreSeries, setShowPreSeries] = useState(true);
  const [showPostSeries, setShowPostSeries] = useState(true);
  const [showKkmLine, setShowKkmLine] = useState(true);
  const [pinnedStudentId, setPinnedStudentId] = useState<string | null>(null);

  const activeClass = useMemo(() => {
    if (classOptions.length === 0) return null;
    return (
      classOptions.find((c) => c.classId === activeClassId) || classOptions[0]
    );
  }, [classOptions, activeClassId]);

  // Reset pin siswa saat ganti kelas
  useEffect(() => {
    setPinnedStudentId(null);
    setStageFilter("all");
  }, [activeClass?.classId]);

  const enrichedAllStudents = useMemo<EnrichedStudentPoint[]>(() => {
    if (!activeClass) return [];
    return activeClass.students.map((st) => {
      const { stage, label } = classifyStudentStage(st, kkm);

      let gainRange: [number, number] | null = null;
      if (st.pretest !== null && st.posttest !== null) {
        const low = Math.min(st.pretest, st.posttest);
        const high = Math.max(st.pretest, st.posttest);
        gainRange =
          high - low < 2
            ? [Math.max(0, low - 1.5), Math.min(100, high + 1.5)]
            : [low, high];
      }

      return {
        ...st,
        stage,
        statusLabel: label,
        gainRange,
        preOnlyStem:
          stage === "pre_only" && st.pretest !== null
            ? Math.max(5, st.pretest)
            : null,
        postOnlyStem:
          (stage === "passed" || stage === "remedial") &&
          st.pretest === null &&
          st.posttest !== null
            ? Math.max(5, st.posttest)
            : null,
        untestedStub: stage === "untested" ? 8 : null,
      };
    });
  }, [activeClass, kkm]);

  const stageCounts = useMemo(() => {
    let passed = 0;
    let remedial = 0;
    let preOnly = 0;
    let untested = 0;
    enrichedAllStudents.forEach((s) => {
      if (s.stage === "passed") passed++;
      else if (s.stage === "remedial") remedial++;
      else if (s.stage === "pre_only") preOnly++;
      else untested++;
    });
    return {
      all: enrichedAllStudents.length,
      testedPost: passed + remedial,
      passed,
      remedial,
      preOnly,
      untested,
    };
  }, [enrichedAllStudents]);

  const displayedStudents = useMemo(() => {
    let list = enrichedAllStudents.filter((s) => {
      if (chartMode === "trend" && s.stage === "untested") return false;
      if (stageFilter === "tested_post") {
        return s.stage === "passed" || s.stage === "remedial";
      }
      if (stageFilter === "pre_only") return s.stage === "pre_only";
      if (stageFilter === "untested") return s.stage === "untested";
      return true;
    });

    list = [...list];
    if (sortMode === "status") {
      list.sort((a, b) => {
        const rA = stageSortRank(a.stage);
        const rB = stageSortRank(b.stage);
        if (rA !== rB) return rA - rB;
        const vA = a.posttest ?? a.pretest ?? -1;
        const vB = b.posttest ?? b.pretest ?? -1;
        if (vB !== vA) return vB - vA;
        return a.fullName.localeCompare(b.fullName);
      });
    } else if (sortMode === "score_desc") {
      list.sort((a, b) => {
        const vA = a.posttest ?? a.pretest ?? -1;
        const vB = b.posttest ?? b.pretest ?? -1;
        if (vB !== vA) return vB - vA;
        return a.fullName.localeCompare(b.fullName);
      });
    } else {
      list.sort((a, b) => a.fullName.localeCompare(b.fullName));
    }

    return list;
  }, [enrichedAllStudents, chartMode, stageFilter, sortMode]);

  const untestedStudentsList = useMemo(
    () => enrichedAllStudents.filter((s) => s.stage === "untested"),
    [enrichedAllStudents]
  );

  const pinnedStudent = useMemo(
    () =>
      pinnedStudentId
        ? enrichedAllStudents.find((s) => s.studentId === pinnedStudentId) ||
          null
        : null,
    [enrichedAllStudents, pinnedStudentId]
  );

  const chartMinWidth =
    displayedStudents.length > 7 ? displayedStudents.length * 76 : undefined;

  // Custom X-Axis Tick: klik langsung nama siswa untuk buka detail, warna membedakan status
  const renderInteractiveXAxisTick = (props: any) => {
    const { x, y, payload } = props;
    const matched = displayedStudents.find(
      (s) => s.shortName === payload?.value
    );
    const isPinned = matched?.studentId === pinnedStudentId;
    const isUntested = matched?.stage === "untested";
    const isPreOnly = matched?.stage === "pre_only";
    const isRemedial = matched?.stage === "remedial";

    const fill = isPinned
      ? "var(--role-accent-solid)"
      : isRemedial
      ? "#e11d48"
      : isPreOnly
      ? "#0284c7"
      : isUntested
      ? "var(--ref-text-muted)"
      : "var(--ref-text-primary)";

    return (
      <g
        transform={`translate(${x},${y})`}
        className="cursor-pointer"
        onClick={() =>
          matched &&
          setPinnedStudentId((prev) =>
            prev === matched.studentId ? null : matched.studentId
          )
        }
      >
        <text
          x={0}
          y={0}
          dy={15}
          textAnchor="middle"
          fill={fill}
          fontSize={11.5}
          fontWeight={isPinned ? 700 : isUntested ? 400 : 600}
          opacity={isUntested && !isPinned ? 0.6 : 1}
        >
          {payload?.value}
        </text>
        <text
          x={0}
          y={0}
          dy={28}
          textAnchor="middle"
          fill={
            isUntested
              ? "var(--ref-text-muted)"
              : isPreOnly
              ? "#0284c7"
              : isRemedial
              ? "#e11d48"
              : "#10b981"
          }
          fontSize={9.5}
          fontWeight={600}
          opacity={isUntested ? 0.55 : 0.9}
        >
          {isUntested
            ? "Belum"
            : isPreOnly
            ? "Baru Pre"
            : isRemedial
            ? "< KKM"
            : "Tuntas"}
        </text>
      </g>
    );
  };

  const renderPostDot = (props: any) => {
    const { cx, cy, payload, index } = props;
    if (
      typeof cx !== "number" ||
      typeof cy !== "number" ||
      !payload ||
      payload.posttest === null
    ) {
      return <g key={`empty-post-${index ?? 0}`} />;
    }

    const isSelected = payload.studentId === pinnedStudentId;
    const passed = payload.posttest >= kkm;
    const fill = passed ? "#10b981" : "#e11d48";

    return (
      <g
        key={`post-dot-${payload.studentId}`}
        className="cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          setPinnedStudentId((prev) =>
            prev === payload.studentId ? null : payload.studentId
          );
        }}
      >
        {isSelected && (
          <circle cx={cx} cy={cy} r={12} fill={fill} fillOpacity={0.22} />
        )}
        <circle
          cx={cx}
          cy={cy}
          r={isSelected ? 7 : 5.5}
          fill={fill}
          stroke="var(--ref-card-solid)"
          strokeWidth={2.2}
        />
      </g>
    );
  };

  const renderPreDot = (props: any) => {
    const { cx, cy, payload, index } = props;
    if (
      typeof cx !== "number" ||
      typeof cy !== "number" ||
      !payload ||
      payload.pretest === null
    ) {
      return <g key={`empty-pre-${index ?? 0}`} />;
    }

    const isSelected = payload.studentId === pinnedStudentId;
    const isPreOnly = payload.stage === "pre_only";

    return (
      <g
        key={`pre-dot-${payload.studentId}`}
        className="cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          setPinnedStudentId((prev) =>
            prev === payload.studentId ? null : payload.studentId
          );
        }}
      >
        {isPreOnly && (
          <circle
            cx={cx}
            cy={cy}
            r={10}
            fill="none"
            stroke="#f59e0b"
            strokeWidth={1.6}
            strokeDasharray="3 2"
          />
        )}
        <circle
          cx={cx}
          cy={cy}
          r={isSelected ? 6 : isPreOnly ? 5 : 4}
          fill={isPreOnly ? "var(--ref-card-solid)" : "#0ea5e9"}
          stroke="#0ea5e9"
          strokeWidth={isPreOnly ? 2.5 : 1.5}
        />
      </g>
    );
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.44, ease: FLUID_EASE }}
      className="p-5 sm:p-7 xl:p-8 edufit-card-primary space-y-5 min-w-0"
    >
      {/* Header Utama & Switch Mode Grafik */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-role-accent">
            <TrendingUp size={16} className="shrink-0" />
            <span>Analisis Sebaran &amp; Kenaikan Nilai per Kelas</span>
          </div>
          <h2 className="text-2xl sm:text-[28px] font-semibold tracking-tight leading-snug">
            {activeClass
              ? `Perkembangan Siswa: ${activeClass.className}`
              : "Perkembangan Nilai Seluruh Siswa"}
          </h2>
          <p className="text-sm opacity-70 leading-relaxed max-w-2xl">
            Setiap status siswa dipisahkan tegas secara visual—tanpa garis
            sambungan palsu. Arahkan kursor atau klik langsung titik/nama siswa
            di grafik untuk melihat diagnostik.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Pilihan Mode Visualisasi */}
          <div className="grid grid-cols-2 sm:flex p-1 rounded-full edufit-surface-subtle w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setChartMode("diagnostic")}
              className={`px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-medium whitespace-nowrap cursor-pointer transition-all ${
                chartMode === "diagnostic"
                  ? "seg-btn-active font-semibold"
                  : "seg-btn-idle"
              }`}
            >
              Peta Sebaran Lengkap
            </button>
            <button
              type="button"
              onClick={() => setChartMode("trend")}
              className={`px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-medium whitespace-nowrap cursor-pointer transition-all ${
                chartMode === "trend"
                  ? "seg-btn-active font-semibold"
                  : "seg-btn-idle"
              }`}
            >
              Kurva Siswa Teruji ({stageCounts.all - stageCounts.untested})
            </button>
          </div>

          {activeClass && (
            <Link
              href={`/guru/teori?classId=${activeClass.classId}`}
              className="h-10 px-4 rounded-full text-xs sm:text-sm font-semibold badge-tint-role inline-flex items-center justify-center gap-1.5 whitespace-nowrap edufit-tactile"
            >
              <span>Analisis TP</span>
              <ArrowUpRight size={14} />
            </Link>
          )}
        </div>
      </div>

      {/* Baris Pilih Kelas */}
      {classOptions.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
          {classOptions.map((cls) => {
            const isSelected = activeClass?.classId === cls.classId;
            return (
              <button
                key={cls.classId}
                type="button"
                onClick={() => onSelectClass(cls.classId)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 flex items-center gap-2 edufit-tactile ${
                  isSelected
                    ? "seg-btn-active shadow-sm"
                    : "edufit-surface-subtle opacity-80 hover:opacity-100"
                }`}
              >
                <span>{cls.className}</span>
                <span
                  className={`px-2 py-0.5 rounded-md text-xs edufit-tabular ${
                    isSelected
                      ? "bg-white/20 text-white"
                      : "bg-black/5 dark:bg-white/10 opacity-80"
                  }`}
                >
                  {cls.studentCount}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Baris Filter Status Siswa + Pengurutan + Toggle Lapisan Grafik */}
      {activeClass && activeClass.studentCount > 0 && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
          {/* 4 Tombol Segmen Status — Langsung Memisahkan Cohort di Grafik */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                {
                  key: "all",
                  label: `Semua (${stageCounts.all})`,
                  activeClass: "seg-btn-active",
                },
                {
                  key: "tested_post",
                  label: `Sudah Post (${stageCounts.testedPost})`,
                  activeClass: "badge-tint-emerald ring-1 ring-current",
                },
                {
                  key: "pre_only",
                  label: `Baru Pre-Test (${stageCounts.preOnly})`,
                  activeClass: "badge-tint-sky ring-1 ring-current",
                },
                {
                  key: "untested",
                  label: `Belum Ujian (${stageCounts.untested})`,
                  activeClass: "badge-tint-amber ring-1 ring-current",
                },
              ] as const
            ).map((tab) => {
              const isAct = stageFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    if (tab.key === "untested" && chartMode === "trend") {
                      setChartMode("diagnostic");
                    }
                    setStageFilter(tab.key);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs edufit-tabular font-semibold cursor-pointer transition-all edufit-tactile ${
                    isAct
                      ? tab.activeClass
                      : "edufit-surface-subtle opacity-75 hover:opacity-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Pengurutan + Legenda Interaktif Toggle Series */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex items-center p-1 rounded-full edufit-surface-subtle">
              {(
                [
                  { key: "status", label: "Kelompok Status" },
                  { key: "name", label: "Nama A–Z" },
                  { key: "score_desc", label: "Nilai Tertinggi" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSortMode(opt.key)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer transition-all ${
                    sortMode === opt.key
                      ? "seg-btn-active font-semibold"
                      : "seg-btn-idle"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Legenda Interaktif (Klik untuk Sembunyikan/Tampilkan Lapisan) */}
      {activeClass && activeClass.studentCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-[13px] px-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 opacity-60 mr-1">
              <Layers size={13} /> Lapisan:
            </span>
            <button
              type="button"
              onClick={() => setShowPreSeries((v) => !v)}
              className={`px-3 py-1 rounded-full inline-flex items-center gap-2 font-medium cursor-pointer transition-all ${
                showPreSeries
                  ? "edufit-surface-subtle opacity-100"
                  : "edufit-surface-subtle opacity-40 line-through"
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#0ea5e9] inline-block" />
              <span>Pre-Test (Rata {activeClass.avgPre})</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPostSeries((v) => !v)}
              className={`px-3 py-1 rounded-full inline-flex items-center gap-2 font-medium cursor-pointer transition-all ${
                showPostSeries
                  ? "edufit-surface-subtle opacity-100"
                  : "edufit-surface-subtle opacity-40 line-through"
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#10b981] inline-block" />
              <span>Post-Test (Rata {activeClass.avgPost})</span>
            </button>

            <button
              type="button"
              onClick={() => setShowKkmLine((v) => !v)}
              className={`px-3 py-1 rounded-full inline-flex items-center gap-2 font-medium cursor-pointer transition-all ${
                showKkmLine
                  ? "edufit-surface-subtle opacity-100"
                  : "edufit-surface-subtle opacity-40 line-through"
              }`}
            >
              <span className="w-3.5 h-0.5 border-t-2 border-dashed border-[#10b981] inline-block" />
              <span>KKM {kkm}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 edufit-tabular">
            <span className="px-2.5 py-1 rounded-lg text-xs font-semibold badge-tint-emerald">
              {stageCounts.passed} Tuntas
            </span>
            {stageCounts.remedial > 0 && (
              <span className="px-2.5 py-1 rounded-lg text-xs font-semibold badge-tint-rose">
                {stageCounts.remedial} &lt; KKM
              </span>
            )}
            {stageCounts.preOnly > 0 && (
              <span className="px-2.5 py-1 rounded-lg text-xs font-semibold badge-tint-sky">
                {stageCounts.preOnly} Baru Pre
              </span>
            )}
            {stageCounts.untested > 0 && (
              <span className="px-2.5 py-1 rounded-lg text-xs font-semibold edufit-surface-subtle opacity-80">
                {stageCounts.untested} Belum Ujian
              </span>
            )}
          </div>
        </div>
      )}

      {/* Kanvas Grafik Utama */}
      {!activeClass || displayedStudents.length === 0 ? (
        <div className="py-14 px-5 rounded-[22px] border border-dashed border-hairline flex flex-col items-center justify-center text-center gap-2.5">
          <Users size={28} className="opacity-45" />
          <p className="text-sm sm:text-base font-medium opacity-80">
            {!activeClass
              ? "Belum ada kelas aktif pada cakupan filter ini."
              : activeClass.studentCount === 0
              ? `Belum ada siswa yang terdaftar di ${activeClass.className}.`
              : chartMode === "trend"
              ? `Belum ada siswa di ${activeClass.className} yang mengikuti ujian teori.`
              : "Tidak ada siswa pada kategori status yang dipilih."}
          </p>
          {stageFilter !== "all" && (
            <button
              type="button"
              onClick={() => setStageFilter("all")}
              className="h-9 px-4 rounded-full text-xs font-semibold btn-role-primary cursor-pointer edufit-tactile"
            >
              Tampilkan Semua Status
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {chartMinWidth && (
            <div className="flex items-center justify-end gap-1.5 text-xs opacity-60 sm:hidden">
              <MoveHorizontal size={14} />
              <span>Geser grafik ke samping untuk melihat seluruh siswa</span>
            </div>
          )}

          <div className="w-full overflow-x-auto no-scrollbar rounded-[22px] p-3 sm:p-5 edufit-card-secondary !rounded-[22px]">
            <div
              className="h-[310px] sm:h-[345px]"
              style={{
                width: chartMinWidth ? `${chartMinWidth}px` : "100%",
                minWidth: "100%",
              }}
            >
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <ComposedChart
                  data={displayedStudents}
                  margin={{ top: 18, right: 20, left: -12, bottom: 26 }}
                  onClick={(state: any) => {
                    const idx = state?.activeTooltipIndex;
                    if (typeof idx === "number" && displayedStudents[idx]) {
                      const clickedId = displayedStudents[idx].studentId;
                      setPinnedStudentId((prev) =>
                        prev === clickedId ? null : clickedId
                      );
                    }
                  }}
                >
                  <defs>
                    <linearGradient
                      id="edufitPostAreaGradV2"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#ea580c"
                        stopOpacity={0.25}
                      />
                      <stop
                        offset="95%"
                        stopColor="#ea580c"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                    <pattern
                      id="edufitUntestedHatch"
                      width="6"
                      height="6"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(45)"
                    >
                      <line
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="6"
                        stroke="var(--ref-text-muted)"
                        strokeWidth="2"
                        strokeOpacity="0.35"
                      />
                    </pattern>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 4"
                    vertical={false}
                    stroke="var(--ref-border)"
                  />

                  <XAxis
                    dataKey="shortName"
                    tick={renderInteractiveXAxisTick}
                    tickLine={false}
                    axisLine={{ stroke: "var(--ref-border)" }}
                    interval={0}
                    height={42}
                  />

                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    tick={{ fill: "var(--ref-text-muted)", fontSize: 11.5 }}
                    tickLine={false}
                    axisLine={false}
                  />

                  <Tooltip
                    content={<StudentDiagnosticTooltip kkm={kkm} />}
                    cursor={{
                      fill: "var(--role-accent-soft)",
                      opacity: 0.35,
                    }}
                  />

                  {showKkmLine && (
                    <ReferenceLine
                      y={kkm}
                      stroke="#10b981"
                      strokeWidth={1.6}
                      strokeDasharray="6 4"
                      label={{
                        value: `KKM ${kkm}`,
                        position: "insideTopRight",
                        fill: "#10b981",
                        fontSize: 11.5,
                        fontWeight: 700,
                      }}
                    />
                  )}

                  {/* MODE 1: PETA SEBARAN LENGKAP (JUJUR — BEDAKAN 4 STATUS SECARA VISUAL) */}
                  {chartMode === "diagnostic" ? (
                    <>
                      {/* 1. Pilar Abu-abu Berarsir untuk Siswa Belum Ujian Sama Sekali */}
                      <Bar
                        dataKey="untestedStub"
                        name="Belum Ujian"
                        barSize={26}
                        radius={[6, 6, 2, 2]}
                        fill="url(#edufitUntestedHatch)"
                        stroke="var(--ref-border-strong)"
                        strokeDasharray="3 2"
                        className="cursor-pointer"
                        animationDuration={500}
                      />

                      {/* 2. Batang Biru Transparan untuk Siswa yang BARU Pre-Test (Belum Post) */}
                      {showPreSeries && (
                        <Bar
                          dataKey="preOnlyStem"
                          name="Baru Pre-Test"
                          barSize={20}
                          radius={[8, 8, 2, 2]}
                          fill="#0ea5e9"
                          fillOpacity={0.22}
                          stroke="#0ea5e9"
                          strokeWidth={1.5}
                          strokeDasharray="4 3"
                          className="cursor-pointer"
                          animationDuration={560}
                        />
                      )}

                      {/* 3. Batang untuk Siswa yang Hanya Punya Post-Test tanpa Pre */}
                      {showPostSeries && (
                        <Bar
                          dataKey="postOnlyStem"
                          name="Hanya Post-Test"
                          barSize={20}
                          radius={[8, 8, 2, 2]}
                          className="cursor-pointer"
                          animationDuration={560}
                        >
                          {displayedStudents.map((entry) => (
                            <Cell
                              key={`post-only-${entry.studentId}`}
                              fill={
                                entry.stage === "passed"
                                  ? "#10b981"
                                  : "#e11d48"
                              }
                              fillOpacity={0.25}
                              stroke={
                                entry.stage === "passed"
                                  ? "#10b981"
                                  : "#e11d48"
                              }
                              strokeWidth={1.5}
                            />
                          ))}
                        </Bar>
                      )}

                      {/* 4. Batang Rentang Lonjakan Pre -> Post untuk Siswa Lengkap */}
                      {showPreSeries && showPostSeries && (
                        <Bar
                          dataKey="gainRange"
                          name="Rentang Pre → Post"
                          barSize={14}
                          radius={[8, 8, 8, 8]}
                          className="cursor-pointer"
                          animationDuration={620}
                        >
                          {displayedStudents.map((entry) => {
                            const isUp = (entry.gain ?? 0) >= 0;
                            const isPinned =
                              entry.studentId === pinnedStudentId;
                            return (
                              <Cell
                                key={`gain-${entry.studentId}`}
                                fill={isUp ? "#10b981" : "#e11d48"}
                                fillOpacity={isPinned ? 0.55 : 0.3}
                              />
                            );
                          })}
                        </Bar>
                      )}

                      {/* 5. Titik & Garis Pre-Test (connectNulls={false} — TIDAK MENYAMBUNG NILAI KOSONG) */}
                      {showPreSeries && (
                        <Line
                          type="monotone"
                          dataKey="pretest"
                          name="Pre-Test"
                          stroke="#0ea5e9"
                          strokeWidth={2}
                          strokeDasharray="5 4"
                          connectNulls={false}
                          dot={renderPreDot}
                          activeDot={{ r: 6.5, fill: "#0ea5e9" }}
                          animationDuration={640}
                        />
                      )}

                      {/* 6. Titik & Garis Post-Test (connectNulls={false} — TIDAK MENYAMBUNG NILAI KOSONG) */}
                      {showPostSeries && (
                        <Line
                          type="monotone"
                          dataKey="posttest"
                          name="Post-Test"
                          stroke="#ea580c"
                          strokeWidth={2.6}
                          connectNulls={false}
                          dot={renderPostDot}
                          activeDot={{
                            r: 7.5,
                            strokeWidth: 2.5,
                            stroke: "var(--ref-card-solid)",
                          }}
                          animationDuration={680}
                        />
                      )}
                    </>
                  ) : (
                    /* MODE 2: KURVA GARIS KHUSUS SISWA TERUJI (BERSIH DARI SISWA BELUM UJIAN) */
                    <>
                      {showPostSeries && (
                        <Area
                          type="monotone"
                          dataKey="posttest"
                          name="Post-Test"
                          stroke="#ea580c"
                          strokeWidth={2.8}
                          fill="url(#edufitPostAreaGradV2)"
                          connectNulls={false}
                          dot={renderPostDot}
                          activeDot={{
                            r: 7.5,
                            strokeWidth: 2.5,
                            stroke: "var(--ref-card-solid)",
                          }}
                          animationDuration={650}
                        />
                      )}
                      {showPreSeries && (
                        <Line
                          type="monotone"
                          dataKey="pretest"
                          name="Pre-Test"
                          stroke="#0ea5e9"
                          strokeWidth={2.2}
                          strokeDasharray="5 4"
                          connectNulls={false}
                          dot={renderPreDot}
                          activeDot={{ r: 6.5, fill: "#0ea5e9" }}
                          animationDuration={650}
                        />
                      )}
                    </>
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Kartu Sorotan Siswa — Muncul HANYA Saat Guru Mengklik Siswa di Grafik */}
          <AnimatePresence>
            {pinnedStudent && (
              <motion.div
                key={pinnedStudent.studentId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: FLUID_EASE }}
                className="p-4 sm:p-5 rounded-[20px] edufit-surface-subtle border border-[var(--role-accent-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold truncate">
                      {pinnedStudent.fullName}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${stageBadgeClass(
                        pinnedStudent.stage
                      )}`}
                    >
                      {pinnedStudent.statusLabel}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm edufit-tabular">
                    <span>
                      Pre-Test:{" "}
                      <strong className="text-sky-accent">
                        {pinnedStudent.pretest ?? "Belum"}
                      </strong>
                    </span>
                    <span>
                      Post-Test:{" "}
                      <strong
                        className={
                          pinnedStudent.posttest === null
                            ? "opacity-65"
                            : pinnedStudent.posttest >= kkm
                            ? "text-emerald-accent"
                            : "text-rose-accent"
                        }
                      >
                        {pinnedStudent.posttest ?? "Belum"}
                      </strong>
                    </span>
                    {pinnedStudent.gain !== null && (
                      <span
                        className={`font-semibold ${
                          pinnedStudent.gain >= 0
                            ? "text-emerald-accent"
                            : "text-rose-accent"
                        }`}
                      >
                        {pinnedStudent.gain > 0
                          ? `Naik +${pinnedStudent.gain} poin`
                          : `${pinnedStudent.gain} poin`}
                      </span>
                    )}
                    {pinnedStudent.tkjiScore !== null && (
                      <span>
                        TKJI:{" "}
                        <strong className="text-role-accent">
                          {pinnedStudent.tkjiScore}/25
                        </strong>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    href={`/guru/teori?classId=${activeClass.classId}`}
                    className="h-9 px-4 rounded-full text-xs font-semibold badge-tint-sky inline-flex items-center gap-1.5 edufit-tactile"
                  >
                    <span>Peta TP Teori</span>
                    <ArrowUpRight size={13} />
                  </Link>
                  <Link
                    href={`/guru/siswa?classId=${activeClass.classId}`}
                    className="h-9 px-4 rounded-full text-xs font-semibold btn-role-primary inline-flex items-center gap-1.5 edufit-tactile"
                  >
                    <span>Buka Rapor</span>
                    <ArrowUpRight size={13} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setPinnedStudentId(null)}
                    className="w-9 h-9 rounded-full edufit-card-primary !rounded-full flex items-center justify-center cursor-pointer edufit-tactile"
                    aria-label="Tutup sorotan siswa"
                  >
                    <X size={15} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Pada Mode Kurva Teruji, tampilkan daftar siswa yang belum ujian agar tetap terpantau */}
          {chartMode === "trend" && untestedStudentsList.length > 0 && (
            <div className="p-4 rounded-[18px] edufit-surface-subtle space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold opacity-75">
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={13} className="text-amber-500" />
                  Siswa Belum Memulai Ujian di {activeClass.className} (
                  {untestedStudentsList.length} Siswa)
                </span>
                <Link
                  href={`/guru/siswa?classId=${activeClass.classId}`}
                  className="text-role-accent hover:underline"
                >
                  Cek Daftar &rarr;
                </Link>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {untestedStudentsList.map((st) => (
                  <button
                    key={st.studentId}
                    type="button"
                    onClick={() => setPinnedStudentId(st.studentId)}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium edufit-card-primary !rounded-lg hover:border-[var(--role-accent-solid)] cursor-pointer transition-colors"
                  >
                    {st.fullName}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </motion.section>
  );
}

/* ============================================================================
 * 2. GRAFIK PERBANDINGAN ANTAR KELAS (3 LENSA ANALISIS + SKALA ABSOLUT 0-100)
 * ============================================================================ */
export function MultiClassComparisonChart({
  classOptions,
  activeClassId,
  onSelectClass,
  kkm,
}: {
  classOptions: ClassSeriesOption[];
  activeClassId: string | null;
  onSelectClass: (classId: string) => void;
  kkm: number;
}) {
  const [metricView, setMetricView] = useState<"scores" | "kkm" | "gain">(
    "scores"
  );

  const enrichedClasses = useMemo(
    () =>
      classOptions.map((cls) => {
        const hasAnyExam =
          cls.preParticipants > 0 || cls.postParticipants > 0;
        return {
          ...cls,
          hasAnyExam,
          emptyPlaceholder: !hasAnyExam ? 8 : 0,
        };
      }),
    [classOptions]
  );

  const chartMinWidth =
    enrichedClasses.length > 5 ? enrichedClasses.length * 92 : undefined;

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.44, delay: 0.08, ease: FLUID_EASE }}
      className="p-5 sm:p-7 edufit-card-secondary flex flex-col justify-between gap-5 min-w-0 h-full"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-sky-accent">
            <BarChart3 size={16} className="shrink-0" />
            <span>Perbandingan Antar Kelas</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
            {metricView === "scores"
              ? "Rata Pre-Test vs Post-Test"
              : metricView === "kkm"
              ? `Persentase Tuntas KKM (≥ ${kkm})`
              : "Lonjakan Nilai (Pre → Post)"}
          </h2>
          <p className="text-xs sm:text-sm opacity-70 leading-relaxed">
            Ketuk batang kelas untuk langsung memfokuskan sebaran siswanya di
            grafik atas.
          </p>
        </div>

        <div className="grid grid-cols-3 sm:flex p-1 rounded-full edufit-card-primary !rounded-full shrink-0">
          {(
            [
              { key: "scores", label: "Pre/Post" },
              { key: "kkm", label: "KKM %" },
              { key: "gain", label: "Lonjakan" },
            ] as const
          ).map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMetricView(m.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer transition-all ${
                metricView === m.key
                  ? "seg-btn-active font-semibold"
                  : "seg-btn-idle"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {enrichedClasses.length === 0 ? (
        <div className="py-12 px-4 rounded-[20px] edufit-card-primary !rounded-[20px] text-center text-sm opacity-65">
          Belum ada kelas untuk dibandingkan pada filter ini.
        </div>
      ) : (
        <div className="w-full overflow-x-auto no-scrollbar rounded-[22px] p-3 sm:p-5 edufit-card-primary !rounded-[22px]">
          <div
            className="h-[265px] sm:h-[290px]"
            style={{
              width: chartMinWidth ? `${chartMinWidth}px` : "100%",
              minWidth: "100%",
            }}
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={enrichedClasses}
                margin={{ top: 16, right: 14, left: -14, bottom: 6 }}
                barGap={6}
                onClick={(state: any) => {
                  const idx = state?.activeTooltipIndex;
                  if (typeof idx === "number" && enrichedClasses[idx]) {
                    onSelectClass(enrichedClasses[idx].classId);
                  }
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 4"
                  vertical={false}
                  stroke="var(--ref-border)"
                />
                <XAxis
                  dataKey="shortName"
                  tick={{ fill: "var(--ref-text-muted)", fontSize: 11.5 }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--ref-border)" }}
                />
                <YAxis
                  domain={metricView === "gain" ? ["auto", "auto"] : [0, 100]}
                  ticks={
                    metricView === "gain" ? undefined : [0, 25, 50, 75, 100]
                  }
                  tick={{ fill: "var(--ref-text-muted)", fontSize: 11.5 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={<MultiClassTooltip kkm={kkm} />}
                  cursor={{ fill: "var(--role-accent-soft)", opacity: 0.4 }}
                />

                {metricView === "scores" && (
                  <>
                    <ReferenceLine
                      y={kkm}
                      stroke="#10b981"
                      strokeWidth={1.5}
                      strokeDasharray="6 4"
                    />
                    <Bar
                      dataKey="avgPre"
                      name="Pre-Test"
                      fill="#0ea5e9"
                      radius={[8, 8, 2, 2]}
                      maxBarSize={28}
                      className="cursor-pointer"
                      animationDuration={600}
                    >
                      {enrichedClasses.map((entry) => (
                        <Cell
                          key={`pre-bar-${entry.classId}`}
                          fill="#0ea5e9"
                          fillOpacity={
                            entry.classId === activeClassId ? 1 : 0.72
                          }
                        />
                      ))}
                    </Bar>
                    <Bar
                      dataKey="avgPost"
                      name="Post-Test"
                      fill="#ea580c"
                      radius={[8, 8, 2, 2]}
                      maxBarSize={28}
                      className="cursor-pointer"
                      animationDuration={660}
                    >
                      {enrichedClasses.map((entry) => (
                        <Cell
                          key={`post-bar-${entry.classId}`}
                          fill="#ea580c"
                          fillOpacity={
                            entry.classId === activeClassId ? 1 : 0.78
                          }
                        />
                      ))}
                    </Bar>
                    <Bar
                      dataKey="emptyPlaceholder"
                      name="Belum Ada Ujian"
                      fill="var(--ref-track-bg)"
                      radius={[6, 6, 2, 2]}
                      maxBarSize={22}
                      className="cursor-pointer"
                    />
                  </>
                )}

                {metricView === "kkm" && (
                  <>
                    <ReferenceLine
                      y={75}
                      stroke="#10b981"
                      strokeWidth={1.5}
                      strokeDasharray="6 4"
                    />
                    <Bar
                      dataKey="kkmPassPct"
                      name="Tuntas KKM (%)"
                      radius={[10, 10, 2, 2]}
                      maxBarSize={38}
                      className="cursor-pointer"
                      animationDuration={620}
                    >
                      {enrichedClasses.map((entry) => (
                        <Cell
                          key={`kkm-bar-${entry.classId}`}
                          fill={
                            !entry.hasAnyExam
                              ? "var(--ref-track-bg)"
                              : entry.kkmPassPct >= 75
                              ? "#10b981"
                              : entry.kkmPassPct >= 50
                              ? "#f59e0b"
                              : "#e11d48"
                          }
                        />
                      ))}
                    </Bar>
                  </>
                )}

                {metricView === "gain" && (
                  <>
                    <ReferenceLine
                      y={0}
                      stroke="var(--ref-border-strong)"
                      strokeWidth={1.5}
                    />
                    <Bar
                      dataKey="gain"
                      name="Lonjakan Poin"
                      radius={[8, 8, 2, 2]}
                      maxBarSize={38}
                      className="cursor-pointer"
                      animationDuration={620}
                    >
                      {enrichedClasses.map((entry) => (
                        <Cell
                          key={`gain-bar-${entry.classId}`}
                          fill={entry.gain >= 0 ? "#10b981" : "#e11d48"}
                          fillOpacity={
                            entry.classId === activeClassId ? 1 : 0.8
                          }
                        />
                      ))}
                    </Bar>
                  </>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Footer Info Singkat */}
      {enrichedClasses.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] edufit-tabular pt-2 border-t border-hairline">
          <span className="opacity-70">
            {enrichedClasses.filter((c) => c.hasAnyExam).length} dari{" "}
            {enrichedClasses.length} kelas sudah memiliki data ujian
          </span>
          {activeClassId && (
            <span className="font-semibold text-role-accent">
              Fokus atas:{" "}
              {enrichedClasses.find((c) => c.classId === activeClassId)
                ?.className || "-"}
            </span>
          )}
        </div>
      )}
    </motion.section>
  );
}

/* ============================================================================
 * 3. PROFIL FISIK ADAPTIF (RADAR 5 POS TKJI vs TARGET IDEAL + DISTRIBUSI IMT)
 * ============================================================================ */
export function PhysicalProfileChart({
  tkjiRadarData,
  bmiStats,
  avgTkjiScore,
  tkjiTestedCount,
  grade12StudentCount,
  scopeGradeFilter,
}: {
  tkjiRadarData: TkjiRadarMetric[];
  bmiStats: BmiDistributionSummary;
  avgTkjiScore: number;
  tkjiTestedCount: number;
  grade12StudentCount: number;
  scopeGradeFilter: number | "all";
}) {
  const hasTkjiData = tkjiTestedCount > 0;
  const isGrade10Or11Only =
    scopeGradeFilter === 10 || scopeGradeFilter === 11;

  const radarWithTarget = useMemo(
    () =>
      tkjiRadarData.map((d) => ({
        ...d,
        targetScore: 3.5,
      })),
    [tkjiRadarData]
  );

  const weakestStation = useMemo(() => {
    const valid = tkjiRadarData.filter((d) => d.testedCount > 0);
    if (valid.length === 0) return null;
    return [...valid].sort((a, b) => a.avgScore - b.avgScore)[0];
  }, [tkjiRadarData]);

  const bmiNormalPct =
    bmiStats.total > 0
      ? Math.round((bmiStats.normal / bmiStats.total) * 100)
      : 0;
  const bmiKurangPct =
    bmiStats.total > 0
      ? Math.round((bmiStats.kurang / bmiStats.total) * 100)
      : 0;
  const bmiLebihPct =
    bmiStats.total > 0
      ? Math.round((bmiStats.lebih / bmiStats.total) * 100)
      : 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.44, delay: 0.14, ease: FLUID_EASE }}
      className="p-5 sm:p-7 edufit-card-primary flex flex-col justify-between gap-5 min-w-0 h-full"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-accent">
            <RadarIcon size={16} className="shrink-0" />
            <span>Profil Fisik 5 Pos TKJI &amp; IMT</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
            {isGrade10Or11Only
              ? `Komposisi Tubuh Kelas ${scopeGradeFilter}`
              : "Peta Kebugaran Kelas XII"}
          </h2>
        </div>

        <Link
          href="/guru/live-asesmen"
          className="h-9 px-3.5 rounded-full text-xs font-semibold badge-tint-role inline-flex items-center gap-1 shrink-0 edufit-tactile"
        >
          <span>Live TKJI</span>
          <ArrowUpRight size={13} />
        </Link>
      </div>

      {/* Adaptif 2 kolom pada tablet (768px) agar permukaan padat & seimbang */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-5 items-center flex-1">
        {isGrade10Or11Only ? (
          <div className="p-5 rounded-[20px] edufit-surface-subtle space-y-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-role-accent">
              <Activity size={15} />
              <span>Kurikulum Kelas {scopeGradeFilter}</span>
            </div>
            <p className="text-sm opacity-75 leading-relaxed">
              Pengukuran 5 Pos TKJI dilaksanakan pada jenjang Kelas 12. Untuk
              Kelas {scopeGradeFilter}, fokus pantau distribusi IMT dan sebaran
              nilai teori siswa.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="h-[245px] w-full rounded-[22px] edufit-surface-subtle p-2 flex items-center justify-center relative">
              {hasTkjiData ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <RadarChart
                    cx="50%"
                    cy="52%"
                    outerRadius="76%"
                    data={radarWithTarget}
                  >
                    <PolarGrid stroke="var(--ref-border-strong)" />
                    <PolarAngleAxis
                      dataKey="label"
                      tick={{
                        fill: "var(--ref-text-primary)",
                        fontSize: 11.5,
                        fontWeight: 600,
                      }}
                    />
                    <PolarRadiusAxis
                      angle={90}
                      domain={[0, 5]}
                      tick={false}
                      axisLine={false}
                    />
                    <Tooltip content={<RadarTooltip />} />
                    <Radar
                      name="Target Ideal (3.5)"
                      dataKey="targetScore"
                      stroke="#10b981"
                      strokeWidth={1.6}
                      strokeDasharray="4 4"
                      fill="#10b981"
                      fillOpacity={0.08}
                    />
                    <Radar
                      name="Rata Pos TKJI"
                      dataKey="avgScore"
                      stroke="#ea580c"
                      strokeWidth={2.6}
                      fill="#ea580c"
                      fillOpacity={0.28}
                      animationDuration={680}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center px-4 space-y-2">
                  <HeartPulse size={24} className="mx-auto opacity-45" />
                  <p className="text-sm font-medium opacity-75">
                    {grade12StudentCount === 0
                      ? "Belum ada siswa Kelas XII pada cakupan ini"
                      : "Belum ada siswa Kelas XII yang diuji TKJI"}
                  </p>
                </div>
              )}
            </div>

            {/* 5 Kartu Mini Skor Per Pos TKJI */}
            {hasTkjiData && (
              <div className="grid grid-cols-5 gap-1.5 edufit-tabular">
                {tkjiRadarData.map((pos, idx) => {
                  const palette = TKJI_POS_PALETTE[idx];
                  const isWeakest = weakestStation?.code === pos.code;
                  return (
                    <div
                      key={pos.code}
                      className={`p-2 rounded-xl text-center transition-all ${
                        isWeakest
                          ? "badge-tint-rose ring-1 ring-current"
                          : "edufit-surface-subtle"
                      }`}
                      title={`${pos.label}: ${pos.avgScore.toFixed(1)}/5`}
                    >
                      <span className="text-[10.5px] font-medium opacity-75 block truncate">
                        {palette.shortLabel}
                      </span>
                      <span className="text-xs sm:text-sm font-bold block mt-0.5">
                        {pos.avgScore.toFixed(1)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="edufit-tabular font-semibold inline-flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-emerald-accent" />
                <span>
                  Rata TKJI:{" "}
                  <strong className="text-role-accent">
                    {avgTkjiScore > 0 ? `${avgTkjiScore.toFixed(1)}/25` : "—"}
                  </strong>{" "}
                  ({tkjiTestedCount} teruji)
                </span>
              </span>
              {weakestStation && (
                <span className="px-2.5 py-1 rounded-lg font-semibold badge-tint-amber edufit-tabular">
                  Prioritas: {weakestStation.label} (
                  {weakestStation.avgScore.toFixed(1)}/5)
                </span>
              )}
            </div>
          </div>
        )}

        {/* Distribusi IMT */}
        <div className="space-y-3 pt-2 md:pt-0 xl:pt-3 md:border-t-0 xl:border-t border-hairline">
          <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="font-semibold">Distribusi IMT Siswa</span>
            <span className="edufit-tabular opacity-65">
              {bmiStats.total} Terukur
            </span>
          </div>

          <div className="h-3 w-full rounded-full flex overflow-hidden chart-track-pill">
            <motion.div
              initial={false}
              animate={{ width: `${bmiKurangPct}%` }}
              transition={{ duration: 0.6, ease: FLUID_EASE }}
              className="h-full chart-fill-sky"
            />
            <motion.div
              initial={false}
              animate={{ width: `${bmiNormalPct}%` }}
              transition={{ duration: 0.6, ease: FLUID_EASE }}
              className="h-full chart-fill-emerald"
            />
            <motion.div
              initial={false}
              animate={{ width: `${bmiLebihPct}%` }}
              transition={{ duration: 0.6, ease: FLUID_EASE }}
              className="h-full chart-fill-terra"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs edufit-tabular">
            <div className="p-2.5 rounded-xl badge-tint-sky text-center">
              <span className="font-bold text-sm block">{bmiStats.kurang}</span>
              <span className="text-[11px] opacity-85">
                Kurus ({bmiKurangPct}%)
              </span>
            </div>
            <div className="p-2.5 rounded-xl badge-tint-emerald text-center">
              <span className="font-bold text-sm block">{bmiStats.normal}</span>
              <span className="text-[11px] opacity-85">
                Normal ({bmiNormalPct}%)
              </span>
            </div>
            <div className="p-2.5 rounded-xl badge-tint-role text-center">
              <span className="font-bold text-sm block">{bmiStats.lebih}</span>
              <span className="text-[11px] opacity-85">
                Lebih ({bmiLebihPct}%)
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}