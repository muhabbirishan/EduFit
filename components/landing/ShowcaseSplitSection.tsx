"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import SmartImage from "./SmartImage";
import {
  APK_DOWNLOAD_HREF,
  APK_FILENAME,
  BENTO_MEDIA,
  DISCOVERY_TABS,
} from "./landingData";

export default function ShowcaseSplitSection() {
  const [tabIdx, setTabIdx] = useState(0);
  const current = DISCOVERY_TABS[tabIdx];

  const handleShare = async () => {
    try {
      const shareUrl =
        typeof window !== "undefined" ? window.location.href : "https://edufit.app";
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
      toast.success("Tautan program EduFit berhasil disalin.");
    } catch {
      toast.info("Salin alamat halaman ini dari bilah browser untuk berbagi.");
    }
  };

  const scrollOrDownload = (href: string) => {
    if (href.startsWith("#")) {
      const el = document.getElementById(href.slice(1));
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section
      id="program"
      className="px-4 sm:px-8 lg:px-10 max-w-[1380px] mx-auto pb-12 sm:pb-16"
    >
      {/* Hairline Divider + Signature Black Circular Brand Mark */}
      <div className="pt-6 border-t border-black/10 mb-7 sm:mb-9 flex items-center justify-between">
        <div className="w-11 h-11 rounded-full bg-[#111111] text-white flex items-center justify-center shadow-sm">
          <img
            src="/images/e.png"
            alt="EduFit mark"
            className="w-5 h-5 object-contain brightness-0 invert"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
        </div>
      </div>

      {/* Main 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Column: Pills + Big Heading + Signature Black Share Card */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-8 min-w-0">
          <div>
            {/* 3 Interactive Tab Pills */}
            <div className="flex flex-wrap items-center gap-2 mb-5">
              {DISCOVERY_TABS.map((tab, idx) => {
                const active = tabIdx === idx;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTabIdx(idx)}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${active
                      ? "bg-[#111111] text-white"
                      : "bg-[#DCDCD9] hover:bg-[#CFCFCC] text-[#2B2B2B]"
                      }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <h2 className="text-[30px] min-[375px]:text-[34px] sm:text-[44px] lg:text-[48px] font-medium tracking-[-0.035em] leading-[1.06] text-[#111111]">
              Wujudkan Pemahaman Kebugaran yang Terukur
            </h2>
          </div>

          {/* Signature Black "Share" Card matching Rallyo's Refer a Friends */}
          <div className="rounded-[20px] bg-[#111111] text-white p-5 sm:p-6 max-w-[360px] w-full shadow-lg shadow-black/10">
            <div className="text-sm sm:text-[15px] font-medium mb-4">
              Bagikan Program EduFit
            </div>
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-[#F0F0EE] text-[#111111] text-[11.5px] font-medium transition-colors cursor-pointer shrink-0"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Salin Tautan</span>
              </button>

              {/* Overlapping tiny circular sport avatars */}
              <div className="flex items-center -space-x-2 shrink-0">
                {BENTO_MEDIA.avatars.map((av) => (
                  <SmartImage
                    key={av.alt}
                    src={av.src}
                    fallbackSrc={av.fallback}
                    alt={av.alt}
                    className="w-8 h-8 rounded-full object-cover object-top border-2 border-[#111111]"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Large Terracotta #C76D45 Feature Card + Counter + Arrows */}
        <div className="lg:col-span-7 min-w-0">
          <div className="rounded-[24px] bg-[#C76D45] rc-swoosh-bg text-white p-5 sm:p-7 shadow-sm">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28 }}
                className="grid grid-cols-1 sm:grid-cols-12 gap-5 sm:gap-7 items-stretch"
              >
                {/* Inner Rounded Vertical Photo */}
                <div className="sm:col-span-5">
                  <div className="rounded-[18px] overflow-hidden aspect-[4/3.4] sm:aspect-[3/3.9] border border-white/25 bg-black/15">
                    <SmartImage
                      src={current.media.src}
                      fallbackSrc={current.media.fallback}
                      alt={current.media.alt}
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                </div>

                {/* Right White Text Content */}
                <div className="sm:col-span-7 flex flex-col justify-between gap-6 py-1">
                  <div>
                    <h3 className="text-[22px] sm:text-[26px] font-medium tracking-[-0.025em] leading-[1.2]">
                      {current.heading}
                    </h3>
                    <p className="mt-3.5 text-xs sm:text-[13.5px] text-white/85 leading-[1.62]">
                      {current.body}
                    </p>
                  </div>

                  <div className="flex items-end justify-between gap-4">
                    {current.ctaHref.startsWith("#") ? (
                      <button
                        type="button"
                        onClick={() => scrollOrDownload(current.ctaHref)}
                        className="group inline-flex items-center gap-3 pl-4 pr-1 py-1 rounded-full bg-[#111111] hover:bg-[#262626] text-white text-xs font-medium transition-colors cursor-pointer"
                      >
                        <span>{current.ctaLabel}</span>
                        <span className="w-7 h-7 rounded-full bg-white text-[#111111] flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    ) : (
                      <a
                        href={APK_DOWNLOAD_HREF}
                        download={APK_FILENAME}
                        className="group inline-flex items-center gap-3 pl-4 pr-1 py-1 rounded-full bg-[#111111] hover:bg-[#262626] text-white text-xs font-medium transition-colors"
                      >
                        <span>{current.ctaLabel}</span>
                        <span className="w-7 h-7 rounded-full bg-white text-[#111111] flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </a>
                    )}

                    <span className="text-xs font-medium text-white/75 tabular-nums">
                      {tabIdx + 1} / {DISCOVERY_TABS.length}
                    </span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Below-Card Circular Arrow Pair */}
          <div className="mt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              aria-label="Program sebelumnya"
              onClick={() =>
                setTabIdx(
                  (prev) =>
                    (prev - 1 + DISCOVERY_TABS.length) % DISCOVERY_TABS.length
                )
              }
              className="w-9 h-9 rounded-full border border-[#111111]/30 hover:bg-white text-[#111111] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 stroke-[1.7]" />
            </button>
            <button
              type="button"
              aria-label="Program berikutnya"
              onClick={() =>
                setTabIdx((prev) => (prev + 1) % DISCOVERY_TABS.length)
              }
              className="w-9 h-9 rounded-full bg-[#111111] hover:bg-[#262626] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 stroke-[1.7]" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
