"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import SmartImage from "./SmartImage";
import { WELCOME_LEFT_MEDIA, WELCOME_SLIDES } from "./landingData";

export default function WelcomeMosaicSection() {
  const [slideIdx, setSlideIdx] = useState(0);
  const current = WELCOME_SLIDES[slideIdx];

  const scrollTo = (href: string) => {
    const id = href.replace("#", "");
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="tentang"
      className="pt-8 sm:pt-12 lg:pt-14 pb-10 sm:pb-14 px-4 sm:px-8 lg:px-10 max-w-[1380px] mx-auto"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Tall Rounded Outdoor Photo Card */}
        <div className="md:col-span-4 lg:col-span-3 min-w-0">
          <div className="group relative aspect-[4/4.3] sm:aspect-[4/4.5] rounded-[22px] overflow-hidden bg-[#D5DFDC]">
            <SmartImage
              src={WELCOME_LEFT_MEDIA.src}
              fallbackSrc={WELCOME_LEFT_MEDIA.fallback}
              alt={WELCOME_LEFT_MEDIA.alt}
              className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.62) 100%)",
              }}
            />

            <span className="rc-glass-pill absolute top-3.5 left-3.5 text-[10.5px]">
              Pendidikan Jasmani
            </span>

            <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
              <p className="text-[13px] font-medium text-white leading-snug max-w-[175px]">
                Materi terarah dari teori hingga praktik lapangan
              </p>
              <button
                type="button"
                onClick={() => scrollTo("#program")}
                aria-label="Lihat materi EduFit"
                className="w-9 h-9 rounded-full bg-[#111111] hover:bg-[#C76D45] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Center Editorial Intro + Slider Arrows */}
        <div className="md:col-span-4 lg:col-span-6 flex flex-col justify-between md:min-h-[260px] lg:min-h-[296px] md:px-2 lg:px-10 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.badge}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <span className="rc-tag-pill">{current.badge}</span>

              <h2 className="mt-4 text-[19px] sm:text-[22px] lg:text-[26px] font-medium tracking-[-0.025em] leading-[1.28] text-[#111111] max-w-[440px]">
                {current.text}
              </h2>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => scrollTo(current.ctaHref)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] hover:bg-[#262626] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <span>{current.ctaLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Bottom-Right Circular Arrows */}
          <div className="mt-8 md:mt-6 flex items-center justify-start md:justify-end gap-2">
            <button
              type="button"
              aria-label="Slide sebelumnya"
              onClick={() =>
                setSlideIdx(
                  (prev) =>
                    (prev - 1 + WELCOME_SLIDES.length) % WELCOME_SLIDES.length
                )
              }
              className="w-9 h-9 rounded-full border border-[#111111]/35 hover:bg-white text-[#111111] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 stroke-[1.7]" />
            </button>
            <button
              type="button"
              aria-label="Slide berikutnya"
              onClick={() =>
                setSlideIdx((prev) => (prev + 1) % WELCOME_SLIDES.length)
              }
              className="w-9 h-9 rounded-full bg-[#111111] hover:bg-[#262626] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 stroke-[1.7]" />
            </button>
          </div>
        </div>

        {/* Right Compact Square Card + Small Caption */}
        <div className="md:col-span-4 lg:col-span-3 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.rightTitle}
              initial={{ opacity: 0.4, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.4, scale: 0.98 }}
              transition={{ duration: 0.25 }}
            >
              <div className="relative aspect-[4/3.1] rounded-[20px] overflow-hidden bg-[#7096B3]">
                <SmartImage
                  src={current.rightMedia.src}
                  fallbackSrc={current.rightMedia.fallback}
                  alt={current.rightMedia.alt}
                  className="w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.52) 100%)",
                  }}
                />
                <span className="rc-glass-pill absolute top-3 left-3 text-[10px]">
                  {current.rightTag}
                </span>
                <span className="absolute bottom-3 left-3.5 text-sm font-medium text-white">
                  {current.rightTitle}
                </span>
              </div>

              <p className="mt-3 text-[11.5px] text-[#5A5D5E] leading-[1.55]">
                {current.rightCaption}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
