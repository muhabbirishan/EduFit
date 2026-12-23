"use client";

import type { PublicLandingStats } from "@/lib/landingStats";
import { motion, useReducedMotion } from "framer-motion";
import { Activity, BookOpen, Building2, Users } from "lucide-react";
import RollingMetricNumber from "./RollingMetricNumber";

const EASE = [0.22, 1, 0.36, 1] as const;

export default function PartnerMetricsBarSection({
  stats,
}: {
  stats: PublicLandingStats;
}) {
  const prefersReduced = useReducedMotion();

  const kpiItems = [
    {
      id: "schools",
      label: "Sekolah Mitra Aktif",
      value: stats.schoolsCount,
      sublabel:
        stats.classesCount > 0
          ? `${stats.classesCount.toLocaleString("id-ID")} rombel kelas terhubung`
          : `Tahun Ajaran ${stats.academicYear}`,
      icon: Building2,
      accent: "bg-[#2C705C] text-white",
    },
    {
      id: "participants",
      label: "Siswa & Guru PJOK",
      value: stats.studentsCount + stats.teachersCount,
      sublabel: `${stats.studentsCount.toLocaleString("id-ID")} siswa · ${stats.teachersCount.toLocaleString("id-ID")} guru`,
      icon: Users,
      accent: "bg-[#111111] text-white",
    },
    {
      id: "curriculum",
      label: "Bank Soal & Unit Materi",
      value: stats.questionsCount,
      sublabel: `${stats.materialsTotal} unit materi · ${stats.videosCount} video gerak`,
      icon: BookOpen,
      accent: "bg-[#C76D45] text-white",
    },
    {
      id: "fitness",
      label:
        stats.tkjiRecordsCount > 0
          ? "Pengukuran TKJI & IMT"
          : "Resep Algoritma FITT",
      value:
        stats.tkjiRecordsCount > 0
          ? stats.tkjiRecordsCount
          : stats.fittAlgorithmsCount,
      sublabel:
        stats.tkjiRecordsCount > 0
          ? `${stats.fittAlgorithmsCount.toLocaleString("id-ID")} matriks latihan 8 minggu`
          : "Program adaptif 8 minggu · 24 sesi",
      icon: Activity,
      accent: "bg-[#597A32] text-white",
    },
  ];

  return (
    <section
      aria-label="Partisipasi Sekolah dan Statistik EduFit"
      className="px-2.5 sm:px-4 lg:px-5 pt-4 sm:pt-5 max-w-[1380px] mx-auto"
    >
      <div className="rounded-[22px] sm:rounded-[28px] bg-[#F4F4F3] border border-black/[0.06] px-4 sm:px-7 lg:px-9 py-6 sm:py-8">
        {/* Bagian Atas: Strip Partisipasi Sekolah dari Database */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-black/10">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#5A5D5E]">
              Jaringan Implementasi Kurikulum · TA {stats.academicYear}
            </p>
            <h2 className="mt-1 text-base sm:text-lg font-medium tracking-[-0.02em] text-[#111111]">
              {stats.schoolsCount > 0
                ? `Dipercaya oleh ${stats.schoolsCount.toLocaleString("id-ID")} sekolah mitra dalam evaluasi PJOK`
                : "Dirancang untuk sekolah SMA dan SMK di Indonesia"}
            </h2>
          </div>

          {/* Daftar Sekolah Mitra Aktual */}
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {stats.schools.length > 0 ? (
              <>
                {stats.schools.slice(0, 6).map((school) => (
                  <span
                    key={school.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-black/10 text-xs font-medium text-[#111111] max-w-full"
                  >
                    <span className="text-[10px] font-semibold uppercase text-[#2C705C] shrink-0">
                      {school.schoolType}
                    </span>
                    <span className="w-px h-3 bg-black/15 shrink-0" />
                    <span className="truncate max-w-[180px] sm:max-w-[220px]">
                      {school.name}
                    </span>
                  </span>
                ))}
                {stats.schools.length > 6 && (
                  <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-[#111111] text-white text-[11px] font-medium tabular-nums">
                    +{stats.schools.length - 6} sekolah lainnya
                  </span>
                )}
              </>
            ) : (
              <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white border border-black/10 text-xs font-medium text-[#5A5D5E]">
                Standar KKM {stats.kkmCbt} · Kelas X, XI &amp; XII
              </span>
            )}
          </div>
        </div>

        {/* Bagian Bawah: 4 Kartu Angka Live Database */}
        <div className="mt-6 grid grid-cols-1 min-[425px]:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {kpiItems.map((item, idx) => {
            const IconComp = item.icon;
            return (
              <motion.div
                key={item.id}
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-30px" }}
                transition={{
                  duration: 0.35,
                  delay: prefersReduced ? 0 : Math.min(idx, 6) * 0.04,
                  ease: EASE,
                }}
                className="rounded-[18px] bg-white border border-black/[0.06] p-4 sm:p-5 flex flex-col justify-between gap-3.5 min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#5A5D5E] truncate">
                    {item.label}
                  </span>
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${item.accent}`}
                  >
                    <IconComp className="w-4 h-4 stroke-[1.9]" />
                  </span>
                </div>

                <div className="min-w-0">
                  <div className="text-[28px] sm:text-[34px] font-medium tracking-[-0.03em] leading-none text-[#111111]">
                    <RollingMetricNumber value={item.value} />
                  </div>
                  <p className="mt-2 text-[11.5px] text-[#5A5D5E] leading-snug truncate">
                    {item.sublabel}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}