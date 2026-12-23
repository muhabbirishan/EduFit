"use client";

import type { PublicLandingStats } from "@/lib/landingStats";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import RollingMetricNumber from "./RollingMetricNumber";
import SmartImage from "./SmartImage";

const EASE = [0.22, 1, 0.36, 1] as const;

const FITNESS_BENEFITS = [
  "Mencegah obesitas & menjaga komposisi tubuh ideal",
  "Melindungi kesehatan jantung, paru, & tekanan darah",
  "Menurunkan risiko diabetes serta penyakit degeneratif",
  "Meningkatkan kecerdasan otak, fokus, & kualitas fisik",
];

export default function CurriculumStorySection({
  stats,
}: {
  stats: PublicLandingStats;
}) {
  const prefersReduced = useReducedMotion();

  const hasLiveScore =
    stats.avgPretest !== null && stats.avgPosttest !== null;

  const progressFillPct = hasLiveScore
    ? Math.min(100, Math.max(12, Math.round(stats.avgPosttest ?? 0)))
    : Math.min(100, Math.max(20, stats.kkmCbt));

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="kurikulum"
      className="px-2.5 sm:px-4 lg:px-5 py-10 sm:py-16 max-w-[1380px] mx-auto space-y-6 sm:space-y-8"
    >
      {/* BAGIAN A: LANDASAN FILOSOFI & MODUL AJAR (ADAPTASI PADELIO STORY LAYOUT) */}
      <div className="rounded-[24px] sm:rounded-[30px] bg-white border border-black/[0.06] px-4 sm:px-8 lg:px-10 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
          <div className="lg:col-span-6 min-w-0">
            <span className="rc-tag-pill">Landasan Modul Ajar</span>
            <h2 className="mt-4 text-[28px] min-[375px]:text-[32px] sm:text-[40px] lg:text-[44px] font-medium tracking-[-0.035em] leading-[1.08] text-[#111111]">
              Mens Sana In Corpore Sano untuk Generasi Aktif
            </h2>
          </div>

          <div className="lg:col-span-6 space-y-4 min-w-0">
            <p className="text-xs sm:text-[14px] text-[#5A5D5E] leading-[1.68]">
              Berpijak pada ungkapan penyair Romawi{" "}
              <strong className="text-[#111111] font-medium">
                Decimus Junius Juvenalis
              </strong>{" "}
              — di dalam tubuh yang sehat terdapat jiwa yang kuat — modul ajar
              EduFit yang disusun oleh{" "}
              <strong className="text-[#111111] font-medium">
                Purwanto, S.Pd., M.Pd., AIFO-P
              </strong>{" "}
              mengajarkan kebugaran jasmani bukan sekadar bergerak, melainkan
              memahami cara kerja tubuh secara ilmiah.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {FITNESS_BENEFITS.map((benefit) => (
                <div
                  key={benefit}
                  className="flex items-start gap-2 rounded-[14px] bg-[#F4F4F3] px-3.5 py-2.5 text-xs text-[#111111] leading-snug"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#2C705C] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Wide Layered Editorial Photo Frame (Padelio Signature Composition) */}
        <div className="mt-8 relative rounded-[22px] overflow-hidden min-h-[260px] sm:min-h-[340px] lg:min-h-[380px] bg-[#20332C]">
          <SmartImage
            src="https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=1600&q=80"
            fallbackSrc="/images/motivate-bg.jpg"
            alt="Latihan kebugaran jasmani terukur sesuai prinsip FITT"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(17,17,17,0.16) 0%, rgba(17,17,17,0.22) 45%, rgba(17,17,17,0.72) 100%)",
            }}
          />

          {/* Overlay Pills Kiri & Kanan Atas */}
          <div className="relative z-10 p-4 sm:p-6 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rc-glass-pill">Frekuensi 3–5× / Minggu</span>
              <span className="rc-glass-pill">Durasi 15–30 Menit</span>
              <span className="rc-glass-pill">Prinsip FITT Terukur</span>
            </div>

            <button
              type="button"
              onClick={() => scrollTo("norma-tkji")}
              className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-[#F4F4F3] text-[#111111] px-3.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer"
            >
              <span>Lihat Norma TKJI</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Inset Mini Card di Bawah */}
          <div className="relative z-10 mt-20 sm:mt-32 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-[460px] text-white">
              <p className="text-[11px] uppercase tracking-[0.12em] text-white/75 font-medium">
                Persiapan · Pelaksanaan FITT · Penutup
              </p>
              <p className="mt-1.5 text-sm sm:text-base font-medium leading-snug">
                Setiap sesi menekankan pemanasan otot, dosis latihan terencana,
                pemulihan aktif, serta catatan refleksi siswa yang dinilai Guru
                PJOK.
              </p>
            </div>

            <div className="rounded-[16px] bg-white/95 backdrop-blur-md text-[#111111] px-4 py-3 flex items-center gap-4 shrink-0 self-start sm:self-end shadow-lg">
              <div>
                <span className="text-[10px] font-medium text-[#5A5D5E] block">
                  Refleksi Terkirim
                </span>
                <span className="text-lg font-semibold tabular-nums">
                  <RollingMetricNumber value={stats.reflectionsCount} />
                </span>
              </div>
              <span className="w-px h-7 bg-black/12" />
              <div>
                <span className="text-[10px] font-medium text-[#5A5D5E] block">
                  Log Praktik
                </span>
                <span className="text-lg font-semibold text-[#2C705C] tabular-nums">
                  <RollingMetricNumber value={stats.practiceLogsCount} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BAGIAN B: 3 PILAR JENJANG KELAS X, XI, XII (ADAPTASI PADELIO 3-CARD PRINCIPLES) */}
      <div className="rounded-[24px] sm:rounded-[30px] bg-[#F4F4F3] border border-black/[0.06] px-4 sm:px-8 lg:px-10 py-8 sm:py-12">
        <div className="max-w-[660px] mb-8">
          <span className="rc-tag-pill">Progresi Kurikulum SMA &amp; SMK</span>
          <h2 className="mt-4 text-[26px] min-[375px]:text-[30px] sm:text-[38px] lg:text-[42px] font-medium tracking-[-0.035em] leading-[1.08] text-[#111111]">
            Tiga Tahap Penguasaan: Kesehatan, Keterampilan, dan Evaluasi
          </h2>
          <p className="mt-2.5 text-xs sm:text-[13.5px] text-[#5A5D5E] leading-relaxed">
            Materi tersusun berjenjang dari pemahaman dasar tubuh di Kelas X
            hingga penyusunan program latihan mandiri berbasis data di Kelas
            XII.
          </p>
        </div>

        {/* 3-Column Grid (1:1:1.35 di desktop menyerupai Padelio card ke-3 yang menonjolkan progres) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
          {/* Kartu 1: Kelas X */}
          <motion.article
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-30px" }}
            transition={{ duration: 0.35, ease: EASE }}
            className="md:col-span-6 lg:col-span-4 flex flex-col justify-between bg-white rounded-[22px] p-4 border border-black/[0.05]"
          >
            <div>
              <div className="relative aspect-[16/10] rounded-[16px] overflow-hidden bg-[#1D2421]">
                <SmartImage
                  src="https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=900&q=80"
                  fallbackSrc="/images/card-1.jpg"
                  alt="Pengukuran kebugaran terkait kesehatan Kelas X"
                  className="w-full h-full object-cover object-center grayscale hover:grayscale-0 transition-all duration-500"
                />
                <span className="rc-glass-pill absolute top-3 left-3 text-[10px]">
                  Fase E · {stats.materialsByGrade.grade10} Unit Materi
                </span>
              </div>

              <div className="mt-4 px-1">
                <span className="text-[11px] font-medium text-[#5A5D5E]">
                  Kelas X · Fondasi Kesehatan
                </span>
                <h3 className="mt-1 text-lg font-medium tracking-[-0.02em] text-[#111111]">
                  4 Komponen Kebugaran Dasar
                </h3>
                <p className="mt-2 text-xs text-[#5A5D5E] leading-[1.6]">
                  Daya tahan kardiovaskuler (lari konstan &amp; fartlek),
                  kekuatan otot (push-up, curl-up, back extension), kelenturan
                  statis-dinamis, dan komposisi tubuh (IMT).
                </p>
              </div>
            </div>

            <div className="mt-4 pt-3 px-1 border-t border-black/8 flex items-center justify-between text-[11px] text-[#5A5D5E]">
              <span>Pengukuran: Lari, Sit-Up, Trunk Flexion</span>
              <span className="font-semibold text-[#111111] tabular-nums">
                Kls X
              </span>
            </div>
          </motion.article>

          {/* Kartu 2: Kelas XI */}
          <motion.article
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-30px" }}
            transition={{
              duration: 0.35,
              delay: prefersReduced ? 0 : 0.04,
              ease: EASE,
            }}
            className="md:col-span-6 lg:col-span-4 flex flex-col justify-between bg-white rounded-[22px] p-4 border border-black/[0.05]"
          >
            <div>
              <div className="relative aspect-[16/10] rounded-[16px] overflow-hidden bg-[#1D2421]">
                <SmartImage
                  src="https://images.unsplash.com/photo-1517649763962-0c62326fe047?auto=format&fit=crop&w=900&q=80"
                  fallbackSrc="/images/card-2.jpg"
                  alt="Latihan keterampilan gerak kecepatan kelincahan Kelas XI"
                  className="w-full h-full object-cover object-center grayscale hover:grayscale-0 transition-all duration-500"
                />
                <span className="rc-glass-pill absolute top-3 left-3 text-[10px]">
                  Fase F · {stats.materialsByGrade.grade11} Unit Materi
                </span>
              </div>

              <div className="mt-4 px-1">
                <span className="text-[11px] font-medium text-[#5A5D5E]">
                  Kelas XI · Keterampilan Gerak
                </span>
                <h3 className="mt-1 text-lg font-medium tracking-[-0.02em] text-[#111111]">
                  Kecepatan, Kelincahan &amp; Power
                </h3>
                <p className="mt-2 text-xs text-[#5A5D5E] leading-[1.6]">
                  Analisis gerak sprint 40–60m, shuttle run &amp; zig-zag,
                  keseimbangan statik-dinamik, koordinasi mata-tangan-kaki,
                  loncat tegak, serta penerapan dosis FITT.
                </p>
              </div>
            </div>

            <div className="mt-4 pt-3 px-1 border-t border-black/8 flex items-center justify-between text-[11px] text-[#5A5D5E]">
              <span>FITT: 3–5×/mgg · 15–30 mnt</span>
              <span className="font-semibold text-[#111111] tabular-nums">
                Kls XI
              </span>
            </div>
          </motion.article>

          {/* Kartu 3: Kelas XII + Signature Floating Metric Overlay Card (Adaptasi Padelio Card #3) */}
          <motion.article
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-30px" }}
            transition={{
              duration: 0.35,
              delay: prefersReduced ? 0 : 0.08,
              ease: EASE,
            }}
            className="md:col-span-12 lg:col-span-4 flex flex-col justify-between bg-white rounded-[22px] p-4 border border-black/[0.05]"
          >
            <div>
              <div className="relative aspect-[16/10] rounded-[16px] overflow-hidden bg-[#2C705C]">
                <SmartImage
                  src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80"
                  fallbackSrc="/images/card-3.jpg"
                  alt="Penyusunan program latihan dan evaluasi Kelas XII"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/25 to-black/15" />

                {/* Floating White Progress Metric Card (Adaptasi Bersih Tanpa Neon) */}
                <div className="absolute inset-3 sm:inset-4 flex items-center justify-center">
                  <div className="w-full rounded-[14px] bg-white/96 backdrop-blur-md text-[#111111] p-3.5 shadow-xl border border-black/5">
                    <div className="flex items-center justify-between gap-2 text-[10.5px] font-medium text-[#5A5D5E]">
                      <span>
                        {hasLiveScore
                          ? "Rata-rata Post-Test (Live DB)"
                          : "Target Ketuntasan KKM"}
                      </span>
                      <span className="font-semibold text-[#2C705C] tabular-nums">
                        {stats.materialsByGrade.grade12} Unit
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="text-2xl font-semibold tracking-tight tabular-nums">
                        {hasLiveScore ? (
                          <RollingMetricNumber
                            value={stats.avgPosttest ?? 0}
                            decimals={1}
                          />
                        ) : (
                          <RollingMetricNumber value={stats.kkmCbt} />
                        )}
                      </span>
                      {hasLiveScore && stats.avgGain !== null ? (
                        <span className="text-[11px] font-semibold text-[#2C705C] tabular-nums">
                          {stats.avgGain >= 0
                            ? `+${stats.avgGain}`
                            : stats.avgGain}{" "}
                          dari Pre-Test ({stats.avgPretest})
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-[#5A5D5E] tabular-nums">
                          {stats.fittAlgorithmsCount.toLocaleString("id-ID")}{" "}
                          resep FITT siap pakai
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 h-2 w-full rounded-full bg-[#E8E8E6] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#C76D45] transition-all duration-700"
                        style={{ width: `${progressFillPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 px-1">
                <span className="text-[11px] font-medium text-[#5A5D5E]">
                  Kelas XII · Program &amp; Evaluasi Mandiri
                </span>
                <h3 className="mt-1 text-lg font-medium tracking-[-0.02em] text-[#111111]">
                  Penyusunan Program 8 Minggu
                </h3>
                <p className="mt-2 text-xs text-[#5A5D5E] leading-[1.6]">
                  Merancang interval training, latihan beban (leg press, chest
                  press, pull over), mengevaluasi 5 Pos TKJI &amp; IMT, serta
                  menilai aspek pengetahuan, keterampilan, dan sikap.
                </p>
              </div>
            </div>

            <div className="mt-4 pt-3 px-1 border-t border-black/8 flex items-center justify-between text-[11px] text-[#5A5D5E]">
              <span>Penilaian: Pengetahuan, Gerak, Sikap</span>
              <span className="font-semibold text-[#111111] tabular-nums">
                Kls XII
              </span>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
}