"use client";

import type { PublicLandingStats } from "@/lib/landingStats";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { Ruler, Scale, ShieldCheck, Timer } from "lucide-react";
import { useState } from "react";
import RollingMetricNumber from "./RollingMetricNumber";

const SPRING = { type: "spring" as const, stiffness: 420, damping: 32, mass: 0.8 };

interface TkjiRow {
  score: number;
  run60m: string;
  hang: string;
  sitUp: string;
  jump: string;
  endurance: string;
}

const TKJI_PUTRA: TkjiRow[] = [
  { score: 5, run60m: "≤ 7,2 dtk", hang: "≥ 19 kali", sitUp: "≥ 41 kali", jump: "≥ 73 cm", endurance: "≤ 3:14" },
  { score: 4, run60m: "7,3 – 8,3", hang: "14 – 18", sitUp: "30 – 40", jump: "60 – 72", endurance: "3:15 – 4:25" },
  { score: 3, run60m: "8,4 – 9,6", hang: "9 – 13", sitUp: "21 – 29", jump: "50 – 59", endurance: "4:26 – 5:12" },
  { score: 2, run60m: "9,7 – 11,0", hang: "5 – 8", sitUp: "10 – 20", jump: "39 – 49", endurance: "5:13 – 6:33" },
  { score: 1, run60m: "≥ 11,1", hang: "0 – 4", sitUp: "0 – 9", jump: "≤ 38", endurance: "≥ 6:34" },
];

const TKJI_PUTRI: TkjiRow[] = [
  { score: 5, run60m: "≤ 8,4 dtk", hang: "≥ 41 dtk", sitUp: "≥ 29 kali", jump: "≥ 50 cm", endurance: "≤ 3:52" },
  { score: 4, run60m: "8,5 – 9,8", hang: "22 – 40", sitUp: "20 – 28", jump: "39 – 49", endurance: "3:53 – 4:56" },
  { score: 3, run60m: "9,9 – 11,4", hang: "10 – 21", sitUp: "10 – 19", jump: "31 – 38", endurance: "4:57 – 5:58" },
  { score: 2, run60m: "11,5 – 13,4", hang: "3 – 9", sitUp: "3 – 9", jump: "23 – 30", endurance: "5:59 – 7:23" },
  { score: 1, run60m: "≥ 13,5", hang: "0 – 2", sitUp: "0 – 2", jump: "≤ 22", endurance: "≥ 7:24" },
];

const TKJI_CATEGORIES = [
  { range: "22 – 25", label: "Baik Sekali", code: "BS", tone: "bg-[#2C705C] text-white" },
  { range: "18 – 21", label: "Baik", code: "B", tone: "bg-[#597A32] text-white" },
  { range: "14 – 17", label: "Sedang", code: "S", tone: "bg-[#111111] text-white" },
  { range: "10 – 13", label: "Kurang", code: "K", tone: "bg-[#C76D45] text-white" },
  { range: "5 – 9", label: "Kurang Sekali", code: "KS", tone: "bg-[#E8E8E6] text-[#111111]" },
];

const IMT_ROWS = {
  putra: [
    { age: "16 tahun", veryThin: "< 15,1", thin: "15,1 – <16,5", normal: "16,5 – 23,5", over: "> 23,5 – 27,9", obese: "> 27,9" },
    { age: "17 tahun", veryThin: "< 15,4", thin: "15,4 – <16,9", normal: "16,9 – 24,3", over: "> 24,3 – 28,6", obese: "> 28,6" },
    { age: "18 tahun", veryThin: "< 15,7", thin: "15,7 – <17,3", normal: "17,3 – 24,9", over: "> 24,9 – 29,2", obese: "> 29,2" },
  ],
  putri: [
    { age: "16 tahun", veryThin: "< 14,6", thin: "14,6 – <16,2", normal: "16,2 – 24,1", over: "> 24,1 – 28,9", obese: "> 28,9" },
    { age: "17 tahun", veryThin: "< 14,7", thin: "14,7 – <16,4", normal: "16,4 – 24,5", over: "> 24,5 – 29,3", obese: "> 29,3" },
    { age: "18 tahun", veryThin: "< 14,7", thin: "14,7 – <16,4", normal: "16,4 – 24,8", over: "> 24,8 – 29,5", obese: "> 29,5" },
  ],
};

export default function TkjiStandardsSection({
  stats,
}: {
  stats: PublicLandingStats;
}) {
  const [mode, setMode] = useState<"tkji" | "imt">("tkji");
  const [gender, setGender] = useState<"putra" | "putri">("putra");
  const prefersReduced = useReducedMotion();

  const tkjiRows = gender === "putra" ? TKJI_PUTRA : TKJI_PUTRI;
  const imtRows = IMT_ROWS[gender];

  return (
    <section
      id="norma-tkji"
      className="px-2.5 sm:px-4 lg:px-5 pt-10 sm:pt-14 max-w-[1380px] mx-auto"
    >
      <div className="rounded-[24px] sm:rounded-[30px] bg-white border border-black/[0.06] px-4 sm:px-8 lg:px-10 py-9 sm:py-12">
        {/* Header + Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-7 border-b border-black/10">
          <div className="max-w-[620px] min-w-0">
            <span className="rc-tag-pill">Standar Ilmiah &amp; Rujukan Resmi</span>
            <h2 className="mt-4 text-[26px] min-[375px]:text-[30px] sm:text-[38px] lg:text-[42px] font-medium tracking-[-0.035em] leading-[1.08] text-[#111111]">
              Norma 5 Pos TKJI &amp; IMT/U Remaja SMA
            </h2>
            <p className="mt-2.5 text-xs sm:text-[13.5px] text-[#5A5D5E] leading-relaxed">
              Setiap hasil tes lapangan dikonversi otomatis sesuai pedoman TKJI
              usia 16–19 tahun serta kurva z-score WHO &amp; Permenkes No. 2
              Tahun 2020. TKJI dan IMT/U dilaporkan terpisah agar diagnosis
              akurat.
            </p>
          </div>

          {/* Toggle Mode & Gender dengan Spring Layout Indicator */}
          <LayoutGroup>
            <div className="flex flex-col min-[425px]:flex-row items-stretch min-[425px]:items-center gap-2.5 shrink-0">
              <div
                role="tablist"
                aria-label="Pilih standar pengukuran"
                className="inline-flex p-1 rounded-full bg-[#F4F4F3] border border-black/8"
              >
                {(
                  [
                    { id: "tkji", label: "5 Pos TKJI" },
                    { id: "imt", label: "IMT/U Remaja" },
                  ] as const
                ).map((item) => {
                  const active = mode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setMode(item.id)}
                      className={`relative px-4 min-h-[40px] rounded-full text-xs font-medium transition-colors cursor-pointer flex-1 min-[425px]:flex-none ${
                        active ? "text-white" : "text-[#5A5D5E] hover:text-[#111111]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="landingStandardModePill"
                          transition={prefersReduced ? { duration: 0.1 } : SPRING}
                          className="absolute inset-0 rounded-full bg-[#111111]"
                        />
                      )}
                      <span className="relative z-10 whitespace-nowrap">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                role="tablist"
                aria-label="Pilih jenis kelamin norma"
                className="inline-flex p-1 rounded-full bg-[#F4F4F3] border border-black/8"
              >
                {(
                  [
                    { id: "putra", label: "Putra" },
                    { id: "putri", label: "Putri" },
                  ] as const
                ).map((g) => {
                  const active = gender === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setGender(g.id)}
                      className={`relative px-4 min-h-[40px] rounded-full text-xs font-medium transition-colors cursor-pointer flex-1 min-[425px]:flex-none ${
                        active ? "text-white" : "text-[#5A5D5E] hover:text-[#111111]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="landingStandardGenderPill"
                          transition={prefersReduced ? { duration: 0.1 } : SPRING}
                          className="absolute inset-0 rounded-full bg-[#2C705C]"
                        />
                      )}
                      <span className="relative z-10 whitespace-nowrap">
                        {g.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </LayoutGroup>
        </div>

        {/* Konten Tabel Interaktif (Asymmetric Enter 250ms / Exit 150ms) */}
        <AnimatePresence mode="wait">
          {mode === "tkji" ? (
            <motion.div
              key={`tkji-${gender}`}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, y: -6, transition: { duration: 0.15 } }
              }
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 space-y-6"
            >
              {/* Tabel Responsif dengan Indikator Scroll pada Layar Sempit */}
              <div className="rounded-[20px] border border-black/10 overflow-hidden bg-[#F4F4F3]">
                <div className="px-4 py-3 bg-[#111111] text-white flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium">
                    Tabel Konversi TKJI {gender === "putra" ? "Putra" : "Putri"}{" "}
                    · Usia 16–19 Tahun
                  </span>
                  <span className="text-[11px] text-white/70">
                    Geser mendatar pada layar kecil →
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left border-collapse text-xs sm:text-[13px]">
                    <thead>
                      <tr className="bg-[#ECECE9] text-[#111111] border-b border-black/10">
                        <th className="py-3 px-4 font-semibold">Nilai</th>
                        <th className="py-3 px-4 font-semibold">Lari 60 m</th>
                        <th className="py-3 px-4 font-semibold">
                          {gender === "putra"
                            ? "Gantung Angkat (60 dtk)"
                            : "Gantung Siku Tekuk (dtk)"}
                        </th>
                        <th className="py-3 px-4 font-semibold">
                          Baring Duduk (60 dtk)
                        </th>
                        <th className="py-3 px-4 font-semibold">
                          Loncat Tegak (cm)
                        </th>
                        <th className="py-3 px-4 font-semibold">
                          {gender === "putra"
                            ? "Lari 1.200 m (mnt:dtk)"
                            : "Lari 1.000 m (mnt:dtk)"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/8 bg-white tabular-nums">
                      {tkjiRows.map((row) => (
                        <tr
                          key={row.score}
                          className="hover:bg-[#F8F8F6] transition-colors"
                        >
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex w-7 h-7 rounded-full items-center justify-center text-xs font-semibold ${
                                row.score === 5
                                  ? "bg-[#2C705C] text-white"
                                  : row.score === 4
                                  ? "bg-[#597A32] text-white"
                                  : "bg-[#F4F4F3] text-[#111111]"
                              }`}
                            >
                              {row.score}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-medium text-[#111111]">
                            {row.run60m}
                          </td>
                          <td className="py-3 px-4 text-[#3A3D3E]">
                            {row.hang}
                          </td>
                          <td className="py-3 px-4 text-[#3A3D3E]">
                            {row.sitUp}
                          </td>
                          <td className="py-3 px-4 text-[#3A3D3E]">
                            {row.jump}
                          </td>
                          <td className="py-3 px-4 font-medium text-[#111111]">
                            {row.endurance}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Rentang Kategori Skor Total 5-25 + Rumus Loncat Tegak */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-7 rounded-[20px] bg-[#F4F4F3] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold text-[#111111]">
                      Klasifikasi Total Skor TKJI (N₁ + N₂ + N₃ + N₄ + N₅)
                    </span>
                    <span className="text-[11px] text-[#5A5D5E] tabular-nums">
                      Rentang 5–25
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {TKJI_CATEGORIES.map((cat) => (
                      <div
                        key={cat.code}
                        className="rounded-[14px] bg-white border border-black/[0.06] p-2.5 flex flex-col justify-between gap-1.5"
                      >
                        <span
                          className={`inline-flex w-fit px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums ${cat.tone}`}
                        >
                          {cat.range}
                        </span>
                        <span className="text-xs font-medium text-[#111111] leading-tight">
                          {cat.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-[20px] bg-[#111111] text-white p-4 sm:p-5 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-white/75">
                      Rumus Loncat Tegak &amp; Data Lapangan
                    </span>
                    <Timer className="w-4 h-4 text-[#C76D45] shrink-0" />
                  </div>
                  <div>
                    <div className="text-base sm:text-lg font-medium tracking-tight">
                      H = maks(L₁, L₂, L₃) − A
                    </div>
                    <p className="mt-1 text-[11.5px] text-white/75 leading-relaxed">
                      Selisih raihan loncat terbaik dari 3 percobaan dikurangi
                      raihan berdiri (cm). Hasil mentah dikonversi ke nilai 1–5
                      sebelum dijumlahkan.
                    </p>
                  </div>
                  <div className="pt-2.5 border-t border-white/15 flex items-center justify-between text-[11px]">
                    <span className="text-white/70">
                      Rekaman TKJI di EduFit
                    </span>
                    <span className="font-semibold text-[#F6C8A8] tabular-nums">
                      <RollingMetricNumber
                        value={stats.tkjiRecordsCount}
                        suffix=" hasil"
                      />
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={`imt-${gender}`}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, y: -6, transition: { duration: 0.15 } }
              }
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 space-y-6"
            >
              <div className="rounded-[20px] border border-black/10 overflow-hidden bg-[#F4F4F3]">
                <div className="px-4 py-3 bg-[#2C705C] text-white flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium">
                    Batas IMT/U {gender === "putra" ? "Putra" : "Putri"} Usia
                    16–18 Tahun (kg/m²)
                  </span>
                  <span className="text-[11px] text-white/80">
                    WHO 5–19 Tahun · Permenkes No. 2/2020
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left border-collapse text-xs sm:text-[13px]">
                    <thead>
                      <tr className="bg-[#ECECE9] text-[#111111] border-b border-black/10">
                        <th className="py-3 px-4 font-semibold">Usia Tepat</th>
                        <th className="py-3 px-4 font-semibold">
                          Sangat Kurus
                        </th>
                        <th className="py-3 px-4 font-semibold">Kurus</th>
                        <th className="py-3 px-4 font-semibold text-[#2C705C]">
                          Normal (−2 s.d. +1 SD)
                        </th>
                        <th className="py-3 px-4 font-semibold">Overweight</th>
                        <th className="py-3 px-4 font-semibold">Obesitas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/8 bg-white tabular-nums">
                      {imtRows.map((row) => (
                        <tr
                          key={row.age}
                          className="hover:bg-[#F8F8F6] transition-colors"
                        >
                          <td className="py-3.5 px-4 font-semibold text-[#111111]">
                            {gender === "putra" ? "Putra" : "Putri"} {row.age}
                          </td>
                          <td className="py-3.5 px-4 text-[#3A3D3E]">
                            {row.veryThin}
                          </td>
                          <td className="py-3.5 px-4 text-[#3A3D3E]">
                            {row.thin}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[#2C705C]">
                            {row.normal}
                          </td>
                          <td className="py-3.5 px-4 text-[#C76D45] font-medium">
                            {row.over}
                          </td>
                          <td className="py-3.5 px-4 text-[#111111] font-medium">
                            {row.obese}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-[20px] bg-[#F4F4F3] p-5 flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-full bg-[#111111] text-white flex items-center justify-center shrink-0">
                    <Scale className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#111111]">
                      Rumus Perhitungan Otomatis EduFit
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#2C705C] tabular-nums">
                      IMT = Berat Badan (kg) ÷ Tinggi Badan (m)²
                    </p>
                    <p className="mt-1.5 text-xs text-[#5A5D5E] leading-relaxed">
                      Aplikasi menghitung usia presisi dari tanggal lahir dan
                      tanggal pengukuran, lalu memetakan z-score IMT/U secara
                      spesifik menurut jenis kelamin.
                    </p>
                  </div>
                </div>

                <div className="rounded-[20px] bg-[#F4F4F3] p-5 flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-full bg-[#C76D45] text-white flex items-center justify-center shrink-0">
                    <Ruler className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#111111]">
                      Pelaporan Terpisah dari Skor TKJI
                    </div>
                    <p className="mt-1.5 text-xs text-[#5A5D5E] leading-relaxed">
                      IMT tidak dimasukkan sebagai item keenam penjumlahan TKJI,
                      melainkan menjadi variabel pasangan bersama skor TKJI
                      untuk menentukan resep program latihan 8 minggu yang aman.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer Rujukan Akademik */}
        <div className="mt-6 pt-4 border-t border-black/8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#5A5D5E]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#2C705C] shrink-0" />
            <span>
              Rujukan: Pedoman TKJI 16–19 Tahun (UNY &amp; UPI), WHO BMI-for-Age
              5–19 Tahun, dan Permenkes RI No. 2 Tahun 2020.
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}