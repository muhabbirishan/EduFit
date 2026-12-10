"use client";

import {
    Activity,
    AlertTriangle,
    ArrowUpRight,
    CheckCircle2,
    ClipboardList,
    Clock,
    HeartPulse,
    ShieldAlert,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

export type TriageCategory =
  | "medical"
  | "fatigue"
  | "pending_grade"
  | "lagging";

export interface EarlyWarningItem {
  id: string;
  category: TriageCategory;
  studentName: string;
  contextLabel: string;
  detail: string;
  metricBadge?: string;
  actionLabel?: string;
  href?: string;
  onAction?: () => void;
  priority?: number;
}

interface EarlyWarningDeskProps {
  title?: string;
  subtitle?: string;
  items: EarlyWarningItem[];
  isLoading?: boolean;
  maxVisible?: number;
  emptyTitle?: string;
  emptySubtitle?: string;
  className?: string;
}

const CATEGORY_META: Record<
  TriageCategory,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    iconBgClass: string;
    iconColorClass: string;
    defaultPriority: number;
  }
> = {
  medical: {
    label: "Tunda Medis",
    shortLabel: "Medis",
    badgeClass: "badge-tint-rose",
    iconBgClass: "bg-rose-500/12 dark:bg-rose-500/18",
    iconColorClass: "text-rose-600 dark:text-rose-400",
    defaultPriority: 1,
  },
  fatigue: {
    label: "Kelelahan FITT",
    shortLabel: "RPE Tinggi",
    badgeClass: "badge-tint-amber",
    iconBgClass: "bg-amber-500/12 dark:bg-amber-500/18",
    iconColorClass: "text-amber-600 dark:text-amber-400",
    defaultPriority: 2,
  },
  pending_grade: {
    label: "Antrean Nilai",
    shortLabel: "Koreksi",
    badgeClass: "badge-tint-sky",
    iconBgClass: "bg-sky-500/12 dark:bg-sky-500/18",
    iconColorClass: "text-sky-600 dark:text-sky-400",
    defaultPriority: 3,
  },
  lagging: {
    label: "Belum Ujian",
    shortLabel: "Tertinggal",
    badgeClass: "badge-tint-role",
    iconBgClass: "bg-[var(--role-accent-soft)]",
    iconColorClass: "text-role-accent",
    defaultPriority: 4,
  },
};

function CategoryIcon({
  category,
  size = 15,
}: {
  category: TriageCategory;
  size?: number;
}) {
  if (category === "medical") return <ShieldAlert size={size} strokeWidth={2} />;
  if (category === "fatigue") return <HeartPulse size={size} strokeWidth={2} />;
  if (category === "pending_grade") {
    return <ClipboardList size={size} strokeWidth={2} />;
  }
  return <Clock size={size} strokeWidth={2} />;
}

export default function EarlyWarningDesk({
  title = "Perlu Perhatian Hari Ini",
  subtitle = "Prioritas tindak lanjut medis, beban latihan, dan antrean koreksi",
  items,
  isLoading = false,
  maxVisible = 6,
  emptyTitle = "Semua kondisi terpantau aman",
  emptySubtitle = "Tidak ada kasus mendesak pada kategori yang dipilih.",
  className = "",
}: EarlyWarningDeskProps) {
  const [activeCategory, setActiveCategory] = useState<"all" | TriageCategory>(
    "all"
  );
  const [showAll, setShowAll] = useState(false);

  const counts = useMemo(() => {
    const map: Record<"all" | TriageCategory, number> = {
      all: items.length,
      medical: 0,
      fatigue: 0,
      pending_grade: 0,
      lagging: 0,
    };
    for (const item of items) {
      map[item.category] += 1;
    }
    return map;
  }, [items]);

  const sortedFiltered = useMemo(() => {
    const list =
      activeCategory === "all"
        ? items
        : items.filter((item) => item.category === activeCategory);

    return [...list].sort((a, b) => {
      const pA = a.priority ?? CATEGORY_META[a.category].defaultPriority;
      const pB = b.priority ?? CATEGORY_META[b.category].defaultPriority;
      if (pA !== pB) return pA - pB;
      return a.studentName.localeCompare(b.studentName);
    });
  }, [items, activeCategory]);

  const visibleItems = showAll
    ? sortedFiltered
    : sortedFiltered.slice(0, maxVisible);
  const remainingCount = Math.max(0, sortedFiltered.length - visibleItems.length);

  const tabs: Array<{ key: "all" | TriageCategory; label: string }> = [
    { key: "all", label: `Semua (${counts.all})` },
    { key: "medical", label: `Medis (${counts.medical})` },
    { key: "fatigue", label: `RPE (${counts.fatigue})` },
    { key: "pending_grade", label: `Koreksi (${counts.pending_grade})` },
    { key: "lagging", label: `Tertinggal (${counts.lagging})` },
  ];

  return (
    <section
      className={`rounded-[24px] p-4 sm:p-5 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] flex flex-col gap-4 ${className}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <AlertTriangle
              size={15}
              strokeWidth={2.1}
              className="text-role-accent shrink-0"
            />
            <h2 className="text-base sm:text-lg font-semibold tracking-tight truncate">
              {title}
            </h2>
          </div>
          <p className="text-xs opacity-65 mt-0.5 leading-relaxed">
            {subtitle}
          </p>
        </div>

        <span
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold edufit-tabular shrink-0 ${
            counts.all > 0 ? "badge-tint-rose" : "badge-tint-emerald"
          }`}
        >
          {isLoading ? "—" : `${counts.all} Kasus`}
        </span>
      </div>

      {/* Filter Bar Horizontal */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {tabs.map((tab) => {
          const isActive = activeCategory === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveCategory(tab.key);
                setShowAll(false);
              }}
              className={`px-3 py-1.5 rounded-full text-[11.5px] font-medium whitespace-nowrap transition-colors cursor-pointer edufit-tabular ${
                isActive
                  ? "bg-[var(--role-nav-active-bg)] text-[var(--role-nav-active-text)] font-semibold"
                  : "bg-[var(--ref-card-subtle)] opacity-75 hover:opacity-100"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Daftar Triage */}
      {isLoading ? (
        <div className="space-y-2.5">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-16 rounded-2xl bg-[var(--ref-card-subtle)] animate-pulse"
            />
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="py-8 px-4 rounded-2xl bg-[var(--ref-card-subtle)] flex flex-col items-center justify-center text-center">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2.5">
            <CheckCircle2 size={18} strokeWidth={2.1} />
          </div>
          <p className="text-sm font-semibold">{emptyTitle}</p>
          <p className="text-xs opacity-65 mt-0.5 max-w-xs">{emptySubtitle}</p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--ref-border)] border-t border-[var(--ref-border)]">
          {visibleItems.map((item) => {
            const meta = CATEGORY_META[item.category];
            const actionText = item.actionLabel || "Tinjau";

            return (
              <div
                key={item.id}
                className="py-3 first:pt-3 last:pb-1 flex items-start sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${meta.iconBgClass} ${meta.iconColorClass}`}
                  >
                    <CategoryIcon category={item.category} size={16} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[13px] font-semibold leading-snug truncate">
                        {item.studentName}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold edufit-tabular ${meta.badgeClass}`}
                      >
                        {item.metricBadge || meta.shortLabel}
                      </span>
                    </div>
                    <p className="text-[11.5px] opacity-65 truncate mt-0.5">
                      {item.contextLabel}
                    </p>
                    <p className="text-xs opacity-85 leading-snug mt-1 break-words">
                      {item.detail}
                    </p>
                  </div>
                </div>

                {(item.href || item.onAction) && (
                  <div className="shrink-0 self-center">
                    {item.onAction ? (
                      <button
                        type="button"
                        onClick={item.onAction}
                        className="h-8 px-3 rounded-full text-[11.5px] font-semibold bg-[var(--ref-card-subtle)] hover:bg-[var(--role-accent-soft)] hover:text-role-accent inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span>{actionText}</span>
                        <ArrowUpRight size={13} />
                      </button>
                    ) : (
                      <Link
                        href={item.href!}
                        className="h-8 px-3 rounded-full text-[11.5px] font-semibold bg-[var(--ref-card-subtle)] hover:bg-[var(--role-accent-soft)] hover:text-role-accent inline-flex items-center gap-1 transition-colors"
                      >
                        <span>{actionText}</span>
                        <ArrowUpRight size={13} />
                      </Link>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Footer Toggle Lihat Semua */}
      {!isLoading && sortedFiltered.length > maxVisible && (
        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="w-full h-9 rounded-full text-xs font-semibold bg-[var(--ref-card-subtle)] hover:opacity-90 flex items-center justify-center gap-1.5 transition-opacity cursor-pointer"
        >
          <Activity size={13} />
          <span>
            {showAll
              ? "Ringkas Daftar"
              : `Tampilkan ${remainingCount} Kasus Lainnya`}
          </span>
        </button>
      )}
    </section>
  );
}