"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Timer,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import SmartImage from "./SmartImage";
import { APP_SCREEN_CARDS, type AppScreenFacilityCard } from "./landingData";

function PhoneMockupOverlay({ card }: { card: AppScreenFacilityCard }) {
  return (
    <div className="relative w-full h-full">
      <SmartImage
        src={card.backdrop.src}
        fallbackSrc={card.backdrop.fallback}
        alt={card.backdrop.alt}
        className="w-full h-full object-cover object-center"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.08) 42%, rgba(0,0,0,0.62) 100%)",
        }}
      />

      {/* Crisp compact phone frame inside card */}
      <div className="absolute inset-x-4 top-12 bottom-[106px] flex items-center justify-center">
        <div className="w-full max-w-[168px] h-full rounded-[18px] bg-white text-[#111111] border-[3px] border-[#111111] shadow-2xl p-2.5 flex flex-col justify-between overflow-hidden">
          {card.id === "tkji-siswa" && (
            <>
              <div>
                <div className="flex items-center justify-between text-[7.5px] font-semibold uppercase text-[#5A5D5E]">
                  <span>EduFit Live</span>
                  <span className="text-[#C76D45]">GPS</span>
                </div>
                <div className="mt-1.5 rounded-xl bg-[#111111] text-white p-2 text-center">
                  <span className="text-[7px] uppercase tracking-wider text-white/65 block">
                    Pos 01 · Lari 60m
                  </span>
                  <span className="text-lg font-semibold tabular-nums">
                    00:07.8
                  </span>
                </div>
                <div className="mt-1.5 space-y-1">
                  {["60m · 4", "Gantung · 4", "Sit-Up · 4"].map((t) => (
                    <div
                      key={t}
                      className="rounded bg-[#F4F4F3] px-1.5 py-0.5 text-[7.5px] font-medium flex justify-between"
                    >
                      <span>{t.split(" · ")[0]}</span>
                      <span>Nilai {t.split(" · ")[1]}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-center gap-1 text-[7px] text-[#5A5D5E]">
                <Timer className="w-2.5 h-2.5 text-[#C76D45]" />
                <span>tkji-siswa.png</span>
              </div>
            </>
          )}

          {card.id === "tkji-guru" && (
            <>
              <div>
                <div className="flex items-center justify-between text-[7.5px] font-semibold uppercase text-[#5A5D5E]">
                  <span>Panel Guru</span>
                  <Users className="w-2.5 h-2.5 text-[#111111]" />
                </div>
                <div className="mt-1.5 rounded-xl bg-[#C76D45] text-white p-2">
                  <span className="text-[7.5px] font-semibold block">
                    Gelombang 1
                  </span>
                  <span className="text-[7px] text-white/85 block">
                    5 Siswa · TKJI &amp; IMT
                  </span>
                </div>
                <div className="mt-1.5 space-y-1">
                  {[
                    ["Siswa 01", "7.6s"],
                    ["Siswa 02", "8.1s"],
                    ["Siswa 03", "7.9s"],
                  ].map(([n, v]) => (
                    <div
                      key={n}
                      className="rounded bg-[#F4F4F3] px-1.5 py-0.5 text-[7.5px] font-medium flex justify-between"
                    >
                      <span>{n}</span>
                      <span className="tabular-nums">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="text-center text-[7px] text-[#5A5D5E]">
                tkji-guru.png
              </div>
            </>
          )}

          {card.id === "materi-siswa" && (
            <>
              <div>
                <div className="flex items-center justify-between text-[7.5px] font-semibold uppercase text-[#5A5D5E]">
                  <span>Modul</span>
                  <span className="text-[#2C705C]">Unit 02</span>
                </div>
                <div className="mt-1.5 rounded-xl bg-[#F4F4F3] p-2">
                  <span className="text-[9px] font-semibold leading-tight block">
                    Prinsip FITT &amp; Kebugaran
                  </span>
                </div>
                <div className="mt-1.5 space-y-1">
                  {["Frekuensi 3–5×", "Cek denyut nadi", "Durasi 15–30m"].map(
                    (it) => (
                      <div
                        key={it}
                        className="flex items-center gap-1 text-[7.5px]"
                      >
                        <CheckCircle2 className="w-2.5 h-2.5 text-[#2C705C] shrink-0" />
                        <span className="truncate">{it}</span>
                      </div>
                    )
                  )}
                </div>
              </div>
              <div className="text-center text-[7px] text-[#5A5D5E]">
                materi-siswa.png
              </div>
            </>
          )}

          {card.id === "grafik-pemahaman" && (
            <>
              <div>
                <div className="flex items-center justify-between text-[7.5px] font-semibold uppercase text-[#5A5D5E]">
                  <span>Statistik</span>
                  <BarChart3 className="w-2.5 h-2.5 text-[#2C705C]" />
                </div>
                <div className="mt-1.5 rounded-xl bg-[#111111] text-white p-2">
                  <span className="text-[6.5px] uppercase text-white/65 block">
                    Peningkatan
                  </span>
                  <span className="text-base font-semibold text-[#F17C42]">
                    +26 Poin
                  </span>
                  <svg viewBox="0 0 120 34" className="w-full h-8 mt-0.5">
                    <path
                      d="M6 28 L38 22 L76 13 L112 5"
                      fill="none"
                      stroke="#F17C42"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <circle cx="6" cy="28" r="2.5" fill="#fff" />
                    <circle cx="112" cy="5" r="3" fill="#F17C42" />
                  </svg>
                </div>
                <div className="mt-1 grid grid-cols-2 gap-1 text-center text-[7px]">
                  <div className="rounded bg-[#F4F4F3] py-0.5 font-semibold">
                    Pre 62
                  </div>
                  <div className="rounded bg-[#2C705C] text-white py-0.5 font-semibold">
                    Post 88
                  </div>
                </div>
              </div>
              <div className="text-center text-[7px] text-[#5A5D5E]">
                grafik-pemahaman.png
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AppScreensCarouselSection({
  availableScreens = {},
}: {
  availableScreens?: Record<string, boolean>;
}) {
  const [failedScreens, setFailedScreens] = useState<Record<string, boolean>>(
    {}
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const canRenderRealImage = (cardId: string) =>
    availableScreens[cardId] === true && failedScreens[cardId] !== true;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (lightboxIdx === null) return;
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight") {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev + 1) % APP_SCREEN_CARDS.length
        );
      }
      if (e.key === "ArrowLeft") {
        setLightboxIdx((prev) =>
          prev === null
            ? null
            : (prev - 1 + APP_SCREEN_CARDS.length) % APP_SCREEN_CARDS.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIdx]);

  const activeLightbox =
    lightboxIdx !== null ? APP_SCREEN_CARDS[lightboxIdx] : null;

  return (
    <section
      id="layar"
      className="px-2.5 sm:px-4 lg:px-5 max-w-[1380px] mx-auto"
    >
      {/* Signature Elevated Soft Rounded Container (Rallyo "Explore Our Facilities") */}
      <div className="rounded-[24px] sm:rounded-[30px] bg-[#F4F4F3] px-4 sm:px-8 lg:px-10 py-10 sm:py-14">
        {/* Header Row: Left Pill + Centered Heading */}
        <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 sm:mb-10">
          <span className="rc-tag-pill">Tampilan Aplikasi</span>

          <h2 className="lg:absolute lg:left-1/2 lg:-translate-x-1/2 text-[26px] min-[375px]:text-[30px] sm:text-[34px] lg:text-[42px] font-medium tracking-[-0.035em] text-[#111111] lg:whitespace-nowrap">
            Jelajahi Layar Aplikasi
          </h2>

          <div className="hidden lg:block w-24" aria-hidden="true" />
        </div>

        {/* 4 Rounded Portrait Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {APP_SCREEN_CARDS.map((card, idx) => {
            const showReal = canRenderRealImage(card.id);
            const isFocused = activeIdx === idx;
            return (
              <article
                key={card.id}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => setLightboxIdx(idx)}
                className={`group relative h-[370px] sm:h-[380px] lg:h-[390px] rounded-[20px] overflow-hidden cursor-pointer transition-all duration-300 ${
                  isFocused
                    ? "ring-2 ring-[#111111]/20 shadow-lg"
                    : "hover:shadow-md"
                }`}
              >
                {showReal ? (
                  <>
                    <img
                      src={card.src}
                      alt={card.title}
                      loading="lazy"
                      onError={() =>
                        setFailedScreens((prev) => ({
                          ...prev,
                          [card.id]: true,
                        }))
                      }
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.58) 100%)",
                      }}
                    />
                  </>
                ) : (
                  <PhoneMockupOverlay card={card} />
                )}

                {/* Top-Right Glass Pill Tag */}
                <span className="rc-glass-pill absolute top-3.5 right-3.5 text-[10px]">
                  {card.topRightTag}
                </span>

                {/* Bottom Frosted Glass Card Box matching Rallyo Club */}
                <div className="absolute inset-x-2.5 bottom-2.5 rounded-[14px] bg-black/38 backdrop-blur-md border border-white/25 p-3 text-white">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="inline-block px-2.5 py-0.5 rounded-full border border-white/55 text-[9.5px] font-medium">
                      {card.pillTag}
                    </span>
                    <span className="w-7 h-7 rounded-full bg-[#111111] group-hover:bg-white text-white group-hover:text-[#111111] flex items-center justify-center transition-colors shrink-0">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <h3 className="text-[13.5px] font-medium leading-snug">
                    {card.title}
                  </h3>
                </div>
              </article>
            );
          })}
        </div>

        {/* Bottom Caption + Circular Arrows */}
        <div className="mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-[#5A5D5E] max-w-[340px] leading-relaxed">
            <strong className="text-[#111111]">
              {APP_SCREEN_CARDS[activeIdx].topRightTag}:
            </strong>{" "}
            {APP_SCREEN_CARDS[activeIdx].caption}
          </p>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Layar sebelumnya"
              onClick={() =>
                setActiveIdx(
                  (prev) =>
                    (prev - 1 + APP_SCREEN_CARDS.length) %
                    APP_SCREEN_CARDS.length
                )
              }
              className="w-9 h-9 rounded-full border border-[#111111]/30 hover:bg-white text-[#111111] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 stroke-[1.7]" />
            </button>
            <button
              type="button"
              aria-label="Layar berikutnya"
              onClick={() =>
                setActiveIdx((prev) => (prev + 1) % APP_SCREEN_CARDS.length)
              }
              className="w-9 h-9 rounded-full bg-[#111111] hover:bg-[#262626] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 stroke-[1.7]" />
            </button>
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {activeLightbox && lightboxIdx !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[420px] max-h-[92svh] overflow-y-auto rounded-[24px] bg-white text-[#111111] shadow-2xl"
            >
              <div className="relative h-[50svh] min-h-[320px] bg-[#F4F4F3] overflow-hidden">
                {canRenderRealImage(activeLightbox.id) ? (
                  <img
                    src={activeLightbox.src}
                    alt={activeLightbox.title}
                    onError={() =>
                      setFailedScreens((prev) => ({
                        ...prev,
                        [activeLightbox.id]: true,
                      }))
                    }
                    className="w-full h-full object-contain p-3"
                  />
                ) : (
                  <PhoneMockupOverlay card={activeLightbox} />
                )}
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  aria-label="Tutup pratinjau"
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#111111] text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 flex items-start sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <span className="rc-tag-pill">
                    {activeLightbox.topRightTag}
                  </span>
                  <h4 className="mt-2 text-lg font-medium leading-tight">
                    {activeLightbox.title}
                  </h4>
                  <p className="mt-1 text-xs text-[#5A5D5E] leading-relaxed">
                    {activeLightbox.caption}
                  </p>
                  <p className="mt-2 text-[10px] text-[#7A7D7E] break-all">
                    Slot file: {activeLightbox.fileHint}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label="Sebelumnya"
                    onClick={() =>
                      setLightboxIdx(
                        (lightboxIdx - 1 + APP_SCREEN_CARDS.length) %
                          APP_SCREEN_CARDS.length
                      )
                    }
                    className="w-8 h-8 rounded-full border border-black/20 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Berikutnya"
                    onClick={() =>
                      setLightboxIdx(
                        (lightboxIdx + 1) % APP_SCREEN_CARDS.length
                      )
                    }
                    className="w-8 h-8 rounded-full bg-[#111111] text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
