"use client";

import { downloadCsvFile } from "@/lib/edufitRules";
import {
  ArrowUpRight,
  Award,
  BarChart3,
  Download,
  Search,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

export interface BenchmarkEntityRow {
  id: string;
  name: string;
  subtitle: string;
  gradeLevel?: number | null;
  badgeText?: string;
  studentCount: number;
  kkmPassPct: number;
  avgPreScore: number | null;
  avgPostScore: number | null;
  avgGain: number | null;
  avgTkjiScore: number | null;
  fittCompletionPct: number | null;
}

type SortKey = "kkmPassPct" | "avgGain" | "avgTkjiScore" | "fittCompletionPct";

interface SplitBenchmarkBoardProps {
  title?: string;
  subtitle?: string;
  entityLabel?: string;
  kkmThreshold?: number;
  rows: BenchmarkEntityRow[];
  isLoading?: boolean;
  csvFilenamePrefix?: string;
  onSelectEntity?: (row: BenchmarkEntityRow) => void;
  onExportSuccess?: (rowCount: number) => void;
  className?: string;
}

const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: "kkmPassPct", label: "Ketuntasan KKM" },
  { key: "avgGain", label: "Kenaikan Pre→Post" },
  { key: "avgTkjiScore", label: "Skor TKJI" },
  { key: "fittCompletionPct", label: "Progres FITT" },
];

function gradeAccentClass(gradeLevel?: number | null): string {
  if (gradeLevel === 10) return "edufit-grade-10-accent";
  if (gradeLevel === 11) return "edufit-grade-11-accent";
  if (gradeLevel === 12) return "edufit-grade-12-accent";
  return "";
}

export default function SplitBenchmarkBoard({
  title = "Komparasi Capaian Lintas Unit",
  subtitle = "Perbandingan ketuntasan KKM, N-Gain teori, skor TKJI, dan konsistensi latihan FITT",
  entityLabel = "Sekolah / Rombel",
  kkmThreshold = 75,
  rows,
  isLoading = false,
  csvFilenamePrefix = "Komparasi_EduFit",
  onSelectEntity,
  onExportSuccess,
  className = "",
}: SplitBenchmarkBoardProps) {
  const [sortBy, setSortBy] = useState<SortKey>("kkmPassPct");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? rows.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.subtitle.toLowerCase().includes(q) ||
            (r.badgeText ?? "").toLowerCase().includes(q)
        )
      : rows;

    return [...filtered].sort((a, b) => {
      const valA = a[sortBy] ?? -999;
      const valB = b[sortBy] ?? -999;
      if (valB !== valA) return valB - valA;
      return b.studentCount - a.studentCount;
    });
  }, [rows, sortBy, searchQuery]);

  const summary = useMemo(() => {
    const activeRows = rows.filter((r) => r.studentCount > 0);
    const testedRows = activeRows.filter((r) => r.avgPostScore !== null);
    const basePool = testedRows.length > 0 ? testedRows : activeRows;

    if (basePool.length === 0) {
      return {
        avgKkmPct: 0,
        avgGain: 0,
        topEntity: null as BenchmarkEntityRow | null,
        lowestEntity: null as BenchmarkEntityRow | null,
      };
    }

    const avgKkmPct = Math.round(
      basePool.reduce((acc, r) => acc + (r.kkmPassPct || 0), 0) /
        basePool.length
    );

    const gainRows = activeRows.filter((r) => r.avgGain !== null);
    const avgGain =
      gainRows.length > 0
        ? Math.round(
            gainRows.reduce((acc, r) => acc + (r.avgGain || 0), 0) /
              gainRows.length
          )
        : 0;

    const byKkm = [...basePool].sort((a, b) => {
      if (b.kkmPassPct !== a.kkmPassPct) return b.kkmPassPct - a.kkmPassPct;
      return b.studentCount - a.studentCount;
    });
    const topEntity = byKkm[0] ?? null;
    const lowestEntity = byKkm.length > 1 ? byKkm[byKkm.length - 1] : null;

    return { avgKkmPct, avgGain, topEntity, lowestEntity };
  }, [rows]);

  const handleExportCsv = () => {
    if (filteredAndSorted.length === 0) return;

    const today = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`${csvFilenamePrefix}_${today}.csv`, [
      [
        "Peringkat",
        entityLabel,
        "Keterangan",
        "Jumlah Siswa",
        `Ketuntasan KKM (>= ${kkmThreshold}) %`,
        "Rata-rata Pre-Test",
        "Rata-rata Post-Test",
        "Selisih Gain",
        "Rata-rata TKJI (/25)",
        "Progres FITT (%)",
      ],
      ...filteredAndSorted.map((row, index) => [
        index + 1,
        row.name,
        row.subtitle,
        row.studentCount,
        `${row.kkmPassPct}%`,
        row.avgPreScore !== null ? row.avgPreScore : "-",
        row.avgPostScore !== null ? row.avgPostScore : "-",
        row.avgGain !== null
          ? row.avgGain > 0
            ? `+${row.avgGain}`
            : `${row.avgGain}`
          : "-",
        row.avgTkjiScore !== null ? row.avgTkjiScore.toFixed(1) : "-",
        row.fittCompletionPct !== null ? `${row.fittCompletionPct}%` : "-",
      ]),
    ]);

    onExportSuccess?.(filteredAndSorted.length);
  };

  return (
    <section
      className={`rounded-[26px] p-5 sm:p-7 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] space-y-5 ${className}`}
    >
      {/* Header + Aksi Ekspor */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <BarChart3
              size={15}
              strokeWidth={2.1}
              className="text-role-accent shrink-0"
            />
            <span className="text-xs sm:text-sm font-semibold text-role-accent">
              Komparasi &amp; Tolok Ukur
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
            {title}
          </h2>
          <p className="text-xs sm:text-sm opacity-65 mt-0.5 leading-relaxed">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <div className="relative sm:w-56">
            <Search className="w-3.5 h-3.5 opacity-50 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Cari ${entityLabel.toLowerCase()}...`}
              className="w-full h-10 pl-9 pr-8 rounded-full text-xs sm:text-sm bg-[var(--ref-card-subtle)] outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredAndSorted.length === 0}
            className="h-10 px-4 rounded-full text-xs sm:text-sm font-semibold btn-role-primary inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 edufit-tactile"
          >
            <Download size={14} />
            <span>Unduh CSV Riset</span>
          </button>
        </div>
      </div>

      {/* Ringkasan Tolok Ukur 3 Kolom */}
      {!isLoading && rows.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="p-4 rounded-2xl bg-[var(--ref-card-subtle)]">
            <div className="flex items-center justify-between gap-2 text-xs opacity-65 mb-1">
              <span>Ketuntasan Tertinggi</span>
              <Award size={14} className="text-emerald-accent shrink-0" />
            </div>
            <p className="text-base font-semibold truncate">
              {summary.topEntity?.name || "—"}
            </p>
            <p className="text-xs font-semibold text-emerald-accent edufit-tabular mt-0.5">
              {summary.topEntity
                ? `${summary.topEntity.kkmPassPct}% Tuntas KKM (${summary.topEntity.studentCount} siswa)`
                : "—"}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--ref-card-subtle)]">
            <div className="flex items-center justify-between gap-2 text-xs opacity-65 mb-1">
              <span>Rata-rata Kelas Teruji</span>
              <TrendingUp size={14} className="text-role-accent shrink-0" />
            </div>
            <p className="text-base font-semibold edufit-tabular">
              {summary.avgKkmPct}% Tuntas KKM
            </p>
            <p className="text-xs opacity-70 edufit-tabular mt-0.5">
              Lonjakan teori rata-rata:{" "}
              {summary.avgGain >= 0 ? `+${summary.avgGain}` : summary.avgGain}{" "}
              pt
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--ref-card-subtle)]">
            <div className="flex items-center justify-between gap-2 text-xs opacity-65 mb-1">
              <span>Prioritas Pendampingan</span>
              <Users size={14} className="text-amber-500 shrink-0" />
            </div>
            <p className="text-base font-semibold truncate">
              {summary.lowestEntity?.name || "Semua setara"}
            </p>
            <p className="text-xs opacity-75 edufit-tabular mt-0.5">
              {summary.lowestEntity
                ? `${summary.lowestEntity.kkmPassPct}% Tuntas (${summary.lowestEntity.studentCount} siswa)`
                : `${rows.filter((r) => r.studentCount > 0).length} kelas berisi siswa`}
            </p>
          </div>
        </div>
      )}

      {/* Pilihan Urutan */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs opacity-60 mr-1">Urutkan:</span>
        {SORT_OPTIONS.map((opt) => {
          const isActive = sortBy === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSortBy(opt.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? "bg-[var(--role-nav-active-bg)] text-[var(--role-nav-active-text)] font-semibold"
                  : "bg-[var(--ref-card-subtle)] opacity-75 hover:opacity-100"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Split Roster Strips */}
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-20 rounded-[20px] bg-[var(--ref-card-subtle)] animate-pulse"
            />
          ))}
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="py-10 px-4 rounded-2xl border border-dashed border-[var(--ref-border-strong)] text-center text-sm opacity-65">
          Belum ada data {entityLabel.toLowerCase()} yang cocok untuk
          dibandingkan.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredAndSorted.map((row, idx) => {
            const kkmBarWidth = Math.min(100, Math.max(0, row.kkmPassPct));
            const gainColor =
              row.avgGain === null
                ? "opacity-55"
                : row.avgGain > 0
                ? "text-emerald-accent"
                : row.avgGain < 0
                ? "text-rose-500"
                : "opacity-75";

            return (
              <div
                key={row.id}
                onClick={() => onSelectEntity?.(row)}
                className={`edufit-roster-strip flex-col lg:flex-row lg:items-center ${gradeAccentClass(
                  row.gradeLevel
                )} ${onSelectEntity ? "cursor-pointer" : ""}`}
              >
                <div className="flex items-center gap-3 min-w-0 w-full lg:w-[32%]">
                  <span className="w-8 h-8 rounded-lg bg-[var(--ref-card-subtle)] text-xs font-bold edufit-tabular flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm sm:text-base font-semibold truncate">
                        {row.name}
                      </p>
                      {row.badgeText && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold badge-tint-role shrink-0">
                          {row.badgeText}
                        </span>
                      )}
                    </div>
                    <p className="text-xs opacity-65 truncate">
                      {row.subtitle} · {row.studentCount} siswa
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:flex-1">
                  <div className="min-w-0">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="opacity-60">
                        KKM &ge;{kkmThreshold}
                      </span>
                      <span className="font-semibold edufit-tabular">
                        {row.avgPostScore !== null
                          ? `${row.kkmPassPct}%`
                          : "Belum"}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--ref-card-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${
                            row.avgPostScore !== null ? kkmBarWidth : 0
                          }%`,
                          backgroundColor:
                            row.kkmPassPct >= 75
                              ? "#16a34a"
                              : row.kkmPassPct >= 50
                              ? "#d97706"
                              : "#e11d48",
                        }}
                      />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <span className="text-xs opacity-60 block">
                      Teori (Pre &rarr; Post)
                    </span>
                    <div className="flex items-baseline gap-1.5 edufit-tabular mt-0.5">
                      <span className="text-xs sm:text-sm font-semibold">
                        {row.avgPreScore ?? "—"} &rarr;{" "}
                        {row.avgPostScore ?? "—"}
                      </span>
                      {row.avgGain !== null && (
                        <span className={`text-xs font-bold ${gainColor}`}>
                          {row.avgGain > 0 ? `+${row.avgGain}` : row.avgGain}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <span className="text-xs opacity-60 block">
                      Rata-rata TKJI
                    </span>
                    <span className="text-xs sm:text-sm font-semibold edufit-tabular block mt-0.5">
                      {row.avgTkjiScore !== null
                        ? `${row.avgTkjiScore.toFixed(1)} / 25`
                        : "—"}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <span className="text-xs opacity-60 block">
                      Progres FITT
                    </span>
                    <span className="text-xs sm:text-sm font-semibold edufit-tabular block mt-0.5">
                      {row.fittCompletionPct !== null
                        ? `${row.fittCompletionPct}%`
                        : "—"}
                    </span>
                  </div>
                </div>

                {onSelectEntity && (
                  <div className="hidden lg:flex items-center justify-center w-8 h-8 rounded-full bg-[var(--ref-card-subtle)] shrink-0">
                    <ArrowUpRight size={14} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}