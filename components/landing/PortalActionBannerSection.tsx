"use client";

import type { PublicLandingStats } from "@/lib/landingStats";
import { ArrowUpRight, Download, LogIn } from "lucide-react";
import Link from "next/link";
import SmartImage from "./SmartImage";
import { APK_DOWNLOAD_HREF, APK_FILENAME, APK_SIZE_LABEL } from "./landingData";

export default function PortalActionBannerSection({
  stats,
}: {
  stats: PublicLandingStats;
}) {
  return (
    <section
      id="download"
      className="px-2.5 sm:px-4 lg:px-5 pb-6 sm:pb-8 max-w-[1380px] mx-auto"
    >
      <div className="rounded-[24px] sm:rounded-[30px] bg-white border border-black/[0.06] p-5 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
          {/* Kolom Kiri: Copy + Dual CTA (APK Siswa/Guru + Login Portal Admin) */}
          <div className="lg:col-span-7 min-w-0">
            <span className="rc-tag-pill">
              Tahun Ajaran {stats.academicYear} · KKM {stats.kkmCbt}
            </span>

            <h2 className="mt-4 text-[28px] min-[375px]:text-[34px] sm:text-[44px] lg:text-[50px] font-medium tracking-[-0.035em] leading-[1.05] text-[#111111]">
              Ukur Kebugaran Lebih Akurat, Kelola Kurikulum Terpadu.
            </h2>

            <p className="mt-3.5 text-xs sm:text-[14px] text-[#5A5D5E] max-w-[520px] leading-[1.65]">
              Siswa dan Guru PJOK mengakses pembelajaran, tes 5 Pos TKJI, serta
              program latihan 8 minggu lewat Aplikasi Android EduFit. Pengelola
              kurikulum masuk melalui Portal Administrator Web.
            </p>

            <div className="mt-6 flex flex-col min-[425px]:flex-row flex-wrap items-stretch min-[425px]:items-center gap-3">
              <a
                href={APK_DOWNLOAD_HREF}
                download={APK_FILENAME}
                className="group inline-flex items-center justify-between min-[425px]:justify-start gap-3 pl-5 pr-1.5 py-1.5 min-h-[46px] rounded-full bg-[#111111] hover:bg-[#262626] text-white text-xs font-medium transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh APK ({APK_SIZE_LABEL})</span>
                </span>
                <span className="w-8 h-8 rounded-full bg-white text-[#111111] flex items-center justify-center transition-transform duration-300 group-hover:rotate-12 shrink-0">
                  <ArrowUpRight className="w-4 h-4 stroke-[2]" />
                </span>
              </a>

              <Link
                href="/login"
                className="group inline-flex items-center justify-between min-[425px]:justify-start gap-3 pl-5 pr-1.5 py-1.5 min-h-[46px] rounded-full border border-[#111111]/25 bg-[#F4F4F3] hover:bg-[#2C705C] hover:border-[#2C705C] hover:text-white text-[#111111] text-xs font-medium transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Login Portal Admin</span>
                </span>
                <span className="w-8 h-8 rounded-full bg-[#111111] group-hover:bg-white text-white group-hover:text-[#111111] flex items-center justify-center transition-colors shrink-0">
                  <ArrowUpRight className="w-4 h-4 stroke-[2]" />
                </span>
              </Link>
            </div>
          </div>

          {/* Kolom Kanan: Foto Aksi + Kartu Ringkas Data Live */}
          <div className="lg:col-span-5 min-w-0">
            <div className="relative rounded-[20px] overflow-hidden aspect-[16/11] bg-[#2C705C]">
              <SmartImage
                src="https://images.unsplash.com/photo-1517963879433-6ad2b056d712?auto=format&fit=crop&w=1000&q=80"
                fallbackSrc="/images/hero-bg.jpg"
                alt="Aktivitas evaluasi kebugaran jasmani EduFit"
                className="w-full h-full object-cover object-center"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(17,17,17,0.08) 0%, rgba(17,17,17,0.62) 100%)",
                }}
              />

              <div className="absolute inset-x-3.5 bottom-3.5 rounded-[14px] bg-white/95 backdrop-blur-md p-3.5 text-[#111111] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#5A5D5E] truncate">
                    Ekosistem Aktif Saat Ini
                  </div>
                  <div className="mt-0.5 text-xs sm:text-[13px] font-semibold tabular-nums truncate">
                    {stats.schoolsCount} Sekolah · {stats.evaluationsCount}{" "}
                    Paket Evaluasi · {stats.questionsCount} Soal
                  </div>
                </div>
                <Link
                  href="/login"
                  aria-label="Masuk Portal Admin EduFit"
                  className="w-9 h-9 rounded-full bg-[#111111] hover:bg-[#C76D45] text-white flex items-center justify-center shrink-0 transition-colors"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}