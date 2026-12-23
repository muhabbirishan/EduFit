"use client";

import { ArrowUpRight, Award, Plus } from "lucide-react";
import { useState } from "react";
import SmartImage from "./SmartImage";
import { BENTO_MEDIA } from "./landingData";

export default function ConfidenceBentoSection() {
  const [activeNote, setActiveNote] = useState<string | null>(null);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="px-4 sm:px-8 lg:px-10 py-14 sm:py-20 max-w-[1380px] mx-auto">
      {/* Left-aligned clean neo-grotesque heading */}
      <h2 className="text-[28px] min-[375px]:text-[32px] sm:text-[40px] lg:text-[44px] font-medium tracking-[-0.035em] leading-[1.08] text-[#111111] max-w-[540px] mb-8 sm:mb-10">
        Kami membantu siswa memahami kebugaran dengan percaya diri
      </h2>

      {/* Asymmetric Horizontal Bento Row matching Rallyo Club */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Card 1: Large Sky-Blue Photo Card ("Experience" -> "Pemahaman") */}
        <div className="md:col-span-6 lg:col-span-5">
          <div className="group relative h-[300px] sm:h-[330px] rounded-[24px] overflow-hidden bg-[#5F95BD]">
            <SmartImage
              src={BENTO_MEDIA.experience.src}
              fallbackSrc={BENTO_MEDIA.experience.fallback}
              alt={BENTO_MEDIA.experience.alt}
              className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(15,48,80,0.16) 0%, rgba(15,48,80,0.08) 45%, rgba(12,32,56,0.72) 100%)",
              }}
            />

            {/* Top-left subtle glass badge */}
            <div className="absolute top-4 left-4 w-9 h-9 rounded-full border border-white/55 bg-white/15 backdrop-blur-md text-white flex items-center justify-center">
              <Award className="w-4 h-4 stroke-[1.8]" />
            </div>

            {/* Overlapping Avatar Cluster Pill */}
            <div className="absolute top-16 left-4 inline-flex items-center -space-x-2 rounded-full bg-white/95 p-1 pr-2.5 shadow-md">
              {BENTO_MEDIA.avatars.map((av) => (
                <SmartImage
                  key={av.alt}
                  src={av.src}
                  fallbackSrc={av.fallback}
                  alt={av.alt}
                  className="w-7 h-7 rounded-full object-cover object-top border-2 border-white"
                />
              ))}
              <span className="w-6 h-6 rounded-full bg-[#111111] text-white flex items-center justify-center ml-1">
                <Plus className="w-3 h-3" />
              </span>
            </div>

            {/* Bottom Content */}
            <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4">
              <div className="text-white max-w-[260px]">
                <h3 className="text-2xl sm:text-[28px] font-medium tracking-[-0.025em] leading-none">
                  Pemahaman
                </h3>
                <p className="mt-2 text-[11.5px] text-white/85 leading-snug">
                  Fokus utama EduFit adalah penguasaan materi Penjas Kelas X,
                  XI, dan XII secara bertahap.
                </p>
              </div>
              <button
                type="button"
                onClick={() => scrollTo("program")}
                aria-label="Lihat materi pemahaman"
                className="w-11 h-11 rounded-full bg-white hover:bg-[#111111] text-[#111111] hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Side Nested Column: 3 Compact Cards + Teal Highlight Statement */}
        <div className="md:col-span-6 lg:col-span-7 flex flex-col justify-between gap-7">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
            {/* Card 2: White Radial Dial Card ("Comprehensive Solutions" -> "Statistik") */}
            <div className="lg:col-span-5 rounded-[22px] bg-[#F7F7F6] p-5 flex flex-col justify-between min-h-[200px] lg:min-h-[210px] border border-black/[0.04]">
              <div className="flex items-center justify-center pt-1">
                <div className="relative w-28 h-28 flex items-center justify-center">
                  <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                    <defs>
                      <linearGradient id="rcDialGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#F17C42" />
                        <stop offset="65%" stopColor="#F6C8A8" />
                        <stop offset="100%" stopColor="#ECECEB" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke="#ECECEB"
                      strokeWidth="12"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke="url(#rcDialGrad)"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray="289"
                      strokeDashoffset="76"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-sm font-semibold text-[#111111]">
                      N-Gain
                    </span>
                    <span className="text-[10px] text-[#5A5D5E]">
                      Pre → Post
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-[13px] font-medium text-[#111111] leading-snug mt-3">
                Evaluasi Statistik Terukur
              </div>
            </div>

            {/* Card 3: Olive Photo Card ("Attention to Details" -> "Tes TKJI & IMT") */}
            <button
              type="button"
              onClick={() =>
                setActiveNote(activeNote === "tkji" ? null : "tkji")
              }
              className="lg:col-span-5 relative rounded-[22px] overflow-hidden min-h-[180px] lg:min-h-[210px] text-left bg-[#2E4021] group cursor-pointer"
            >
              <SmartImage
                src={BENTO_MEDIA.attention.src}
                fallbackSrc={BENTO_MEDIA.attention.fallback}
                alt={BENTO_MEDIA.attention.alt}
                className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1D2B14]/85 via-[#1D2B14]/35 to-[#1D2B14]/25" />

              <span className="absolute top-3.5 left-3.5 w-7 h-7 rounded-full border border-white/55 text-white flex items-center justify-center">
                <Plus className="w-3.5 h-3.5" />
              </span>

              <div className="absolute top-3 right-3 w-11 h-11 rounded-full overflow-hidden border-2 border-white/80">
                <SmartImage
                  src={BENTO_MEDIA.avatars[1].src}
                  fallbackSrc={BENTO_MEDIA.avatars[1].fallback}
                  alt="Aktivitas tes fisik"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="absolute inset-x-4 bottom-4 text-white">
                <div className="text-sm font-medium leading-snug">
                  Tes TKJI &amp; IMT
                </div>
                {activeNote === "tkji" && (
                  <p className="mt-1 text-[10.5px] text-white/85 leading-snug">
                    5 pos tes norma usia 13–19 tahun tersinkron antara siswa dan
                    guru.
                  </p>
                )}
              </div>
            </button>

            {/* Card 4: Compact Terracotta Accent Slice ("Bonus 8 Minggu") */}
            <button
              type="button"
              onClick={() => scrollTo("jalur")}
              className="sm:col-span-2 lg:col-span-2 rounded-[22px] bg-[#C76D45] rc-swoosh-bg text-white p-4 min-h-[86px] lg:min-h-[210px] flex lg:flex-col items-center lg:items-start justify-between text-left hover:bg-[#B35C36] transition-colors cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full border border-white/55 flex items-center justify-center shrink-0">
                <Plus className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-medium leading-snug">
                Bonus 8 Minggu
              </span>
            </button>
          </div>

          {/* Signature Right-Aligned Statement with Forest Teal #2C705C Inline Pills */}
          <div className="sm:pl-10 lg:pl-20">
            <p className="text-[15px] sm:text-[17px] leading-[1.6] text-[#111111] font-normal max-w-[440px]">
              Menghadirkan pembelajaran{" "}
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#2C705C] text-white text-[13px] sm:text-[14px] font-medium mx-0.5">
                terstruktur
              </span>{" "}
              untuk membantu siswa mencapai{" "}
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#2C705C] text-white text-[13px] sm:text-[14px] font-medium mx-0.5">
                pemahaman
              </span>{" "}
              terbaik dan membentuk kebiasaan aktif yang sehat.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
