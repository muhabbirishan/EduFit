"use client";

import { ArrowUpRight } from "lucide-react";
import SmartImage from "./SmartImage";
import {
  APK_DOWNLOAD_HREF,
  APK_FILENAME,
  BENTO_MEDIA,
} from "./landingData";

export default function ProgramTracksSection() {
  return (
    <section
      id="jalur"
      className="px-4 sm:px-8 lg:px-10 py-10 sm:py-16 max-w-[1380px] mx-auto"
    >
      {/* Centered Heading matching Rallyo "Find the Perfect Plan..." */}
      <h2 className="text-center text-[28px] min-[375px]:text-[32px] sm:text-[42px] lg:text-[46px] font-medium tracking-[-0.035em] leading-[1.08] text-[#111111] max-w-[600px] mx-auto mb-8 sm:mb-10">
        Dua Jalur Program dalam Satu Aplikasi
      </h2>

      {/* 2 Side-by-Side Signature Cards (Terracotta #C76D45 & Olive #597A32 — ZERO pricing!) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6">
        {/* Left Card: Terracotta Clay — Main Program (Materi & Evaluasi) */}
        <div className="relative rounded-[24px] bg-[#C76D45] rc-swoosh-bg text-white p-6 sm:p-8 min-h-[340px] sm:min-h-[390px] flex flex-col justify-between overflow-hidden shadow-sm">
          {/* Top Row */}
          <div className="flex items-start justify-between gap-4">
            <span className="px-3.5 py-1 rounded-full bg-[#111111] text-white text-[11px] font-medium">
              Fokus Utama
            </span>

            <div className="flex flex-col items-end">
              <div className="flex items-center -space-x-2">
                <SmartImage
                  src={BENTO_MEDIA.avatars[0].src}
                  fallbackSrc={BENTO_MEDIA.avatars[0].fallback}
                  alt={BENTO_MEDIA.avatars[0].alt}
                  className="w-8 h-8 rounded-full object-cover object-top border-2 border-[#C76D45]"
                />
                <SmartImage
                  src={BENTO_MEDIA.avatars[2].src}
                  fallbackSrc={BENTO_MEDIA.avatars[2].fallback}
                  alt={BENTO_MEDIA.avatars[2].alt}
                  className="w-8 h-8 rounded-full object-cover object-top border-2 border-[#C76D45]"
                />
              </div>
              <span className="mt-1.5 text-[10px] text-white/85 text-right leading-tight">
                Kurikulum SMA
                <br />
                Kelas X–XII
              </span>
            </div>
          </div>

          {/* Center Copy */}
          <div className="my-6 text-center">
            <span className="inline-block px-3.5 py-1 rounded-full border border-white/55 text-[11px] font-medium text-white mb-4">
              Pre-Test → Post-Test
            </span>
            <h3 className="text-[32px] sm:text-[42px] font-medium tracking-[-0.03em] leading-[1.06]">
              Materi &amp;
              <br />
              Evaluasi
            </h3>
            <p className="mt-2.5 text-xs sm:text-[13px] text-white/85 max-w-[300px] mx-auto leading-relaxed">
              Pembelajaran materi Penjas &amp; grafik statistik peningkatan
              pemahaman
            </p>

            {/* Matte Black Pill (Replaces price pill!) */}
            <div className="mt-6 inline-flex items-baseline gap-2 px-7 py-3 rounded-full bg-[#111111] text-white">
              <span className="text-xl sm:text-2xl font-medium tracking-tight">
                Gratis
              </span>
              <span className="text-[11px] text-white/75">/ APK Siswa</span>
            </div>
          </div>

          {/* Bottom-Right White Circular Arrow Button */}
          <div className="flex justify-end">
            <a
              href={APK_DOWNLOAD_HREF}
              download={APK_FILENAME}
              aria-label="Unduh APK untuk Materi dan Evaluasi"
              className="w-11 h-11 rounded-full bg-white hover:bg-[#111111] text-[#111111] hover:text-white flex items-center justify-center transition-colors shadow-md"
            >
              <ArrowUpRight className="w-4 h-4 stroke-[2]" />
            </a>
          </div>
        </div>

        {/* Right Card: Olive Court Green over Sunlit Photo — Bonus 8-Week Program */}
        <div className="relative rounded-[24px] overflow-hidden text-white p-6 sm:p-8 min-h-[340px] sm:min-h-[390px] flex flex-col justify-between bg-[#597A32] shadow-sm">
          <SmartImage
            src={BENTO_MEDIA.oliveCard.src}
            fallbackSrc={BENTO_MEDIA.oliveCard.fallback}
            alt={BENTO_MEDIA.oliveCard.alt}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(160deg, rgba(89,122,50,0.88) 0%, rgba(72,102,38,0.82) 55%, rgba(44,68,24,0.88) 100%)",
            }}
          />

          {/* Top Row */}
          <div className="relative z-10 flex items-start justify-between gap-4">
            <span className="px-3.5 py-1 rounded-full bg-[#111111] text-white text-[11px] font-medium">
              Bonus Eksklusif
            </span>

            <div className="flex flex-col items-end">
              <div className="flex items-center -space-x-2">
                <SmartImage
                  src={BENTO_MEDIA.avatars[1].src}
                  fallbackSrc={BENTO_MEDIA.avatars[1].fallback}
                  alt={BENTO_MEDIA.avatars[1].alt}
                  className="w-8 h-8 rounded-full object-cover object-top border-2 border-[#597A32]"
                />
                <SmartImage
                  src={BENTO_MEDIA.avatars[0].src}
                  fallbackSrc={BENTO_MEDIA.avatars[0].fallback}
                  alt={BENTO_MEDIA.avatars[0].alt}
                  className="w-8 h-8 rounded-full object-cover object-top border-2 border-[#597A32]"
                />
              </div>
              <span className="mt-1.5 text-[10px] text-white/90 text-right leading-tight">
                Dipantau oleh
                <br />
                Guru PJOK
              </span>
            </div>
          </div>

          {/* Center Copy */}
          <div className="relative z-10 my-6 text-center">
            <span className="inline-block px-3.5 py-1 rounded-full border border-white/55 text-[11px] font-medium text-white mb-4">
              Terbuka Pasca Post-Test
            </span>
            <h3 className="text-[32px] sm:text-[42px] font-medium tracking-[-0.03em] leading-[1.06]">
              Program
              <br />8 Minggu
            </h3>
            <p className="mt-2.5 text-xs sm:text-[13px] text-white/88 max-w-[310px] mx-auto leading-relaxed">
              Latihan mandiri tidak dinilai wajib, namun tetap dapat dipantau
              oleh guru
            </p>

            {/* Matte Black Pill */}
            <div className="mt-6 inline-flex items-baseline gap-2 px-7 py-3 rounded-full bg-[#111111] text-white">
              <span className="text-xl sm:text-2xl font-medium tracking-tight">
                Bonus
              </span>
              <span className="text-[11px] text-white/75">/ setelah selesai</span>
            </div>
          </div>

          {/* Bottom-Right White Circular Arrow Button */}
          <div className="relative z-10 flex justify-end">
            <a
              href={APK_DOWNLOAD_HREF}
              download={APK_FILENAME}
              aria-label="Unduh APK untuk membuka bonus program 8 minggu"
              className="w-11 h-11 rounded-full bg-white hover:bg-[#111111] text-[#111111] hover:text-white flex items-center justify-center transition-colors shadow-md"
            >
              <ArrowUpRight className="w-4 h-4 stroke-[2]" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
