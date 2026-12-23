"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Download,
  LogIn,
  Menu,
  Search,
  Smartphone,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import EduFitLogo from "./EduFitLogo";
import SmartImage from "./SmartImage";
import {
  APK_DOWNLOAD_HREF,
  APK_FILENAME,
  APK_SIZE_LABEL,
  HERO_MEDIA,
  NAV_LINKS,
} from "./landingData";

const EASE = [0.22, 1, 0.36, 1] as const;

export default function HeroNotchSection() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const scrollTo = (href: string) => {
    setDrawerOpen(false);
    const id = href.replace("#", "");
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    if (q.includes("norma") || q.includes("imt") || q.includes("rumus")) {
      scrollTo("#norma-tkji");
    } else if (
      q.includes("tkji") ||
      q.includes("guru") ||
      q.includes("layar") ||
      q.includes("grafik")
    ) {
      scrollTo("#layar");
    } else if (q.includes("kurikulum") || q.includes("kelas") || q.includes("fitt")) {
      scrollTo("#kurikulum");
    } else if (q.includes("bonus") || q.includes("8") || q.includes("jalur")) {
      scrollTo("#jalur");
    } else if (q.includes("tim") || q.includes("purwanto") || q.includes("daftar")) {
      scrollTo("#tim");
    } else if (q.includes("tentang") || q.includes("mens")) {
      scrollTo("#tentang");
    } else {
      scrollTo("#program");
    }
    setQuery("");
  };

  return (
    <section
      id="beranda"
      className="pt-2.5 sm:pt-4 lg:pt-5 px-2.5 sm:px-4 lg:px-5"
    >
      <div className="relative max-w-[1380px] mx-auto rounded-[22px] sm:rounded-[28px] overflow-hidden min-h-[540px] sm:min-h-[640px] lg:min-h-[720px] flex flex-col justify-between bg-[#4D79A4] shadow-sm">
        {/* Background Online Sports Photo with Local Fallback */}
        <div className="absolute inset-0 z-0">
          <SmartImage
            src={HERO_MEDIA.src}
            fallbackSrc={HERO_MEDIA.fallback}
            alt={HERO_MEDIA.alt}
            loading="eager"
            className="w-full h-full object-cover object-center"
          />
          {/* Subtle sunny readability gradient (keeps image bright & vibrant like Rallyo Club) */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(16,42,74,0.28) 0%, rgba(16,42,74,0.06) 38%, rgba(28,18,12,0.52) 100%)",
            }}
          />
          <div
            className="absolute inset-y-0 left-0 w-full md:w-[68%]"
            style={{
              background:
                "linear-gradient(90deg, rgba(18,14,10,0.48) 0%, rgba(18,14,10,0.18) 55%, transparent 100%)",
            }}
          />
        </div>

        {/* Inverted Concave Top-Center Logo Notch (Signature Rallyo Club Geometry) */}
        <div className="relative z-20 flex items-start justify-between px-3 sm:px-5 lg:px-7">
          {/* Left Glass Nav Pills (Desktop/Tablet) */}
          <div className="hidden lg:flex items-center gap-2 pt-4">
            {NAV_LINKS.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => scrollTo(item.href)}
                className="rc-glass-pill hover:bg-white hover:text-[#111111] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Mobile left button so notch centers visually on phones */}
          <div className="lg:hidden pt-3.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className="w-9 h-9 rounded-full bg-white/22 backdrop-blur-md border border-white/55 text-white flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>

          {/* Center Concave Notch Holding Real EduFit Logo */}
          <a
            href="#beranda"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-label="EduFit Beranda"
            className="rc-top-notch px-4 sm:px-8 pt-2.5 sm:pt-3 pb-3 sm:pb-3.5 flex flex-col items-center justify-center shrink-0"
          >
            <EduFitLogo variant="black" size="sm" />
          </a>

          {/* Right Pill Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 pt-3.5 sm:pt-4">
            {/* Compact Search Quick-Jump Pill (Desktop 2xl+) */}
            <form
              onSubmit={handleSearch}
              className="hidden 2xl:flex items-center gap-1.5 rounded-full border border-white/60 bg-white/18 backdrop-blur-md pl-3.5 pr-1 py-1"
            >
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari materi..."
                className="bg-transparent text-white placeholder:text-white/80 text-[11px] w-24 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Cari bagian"
                className="w-6 h-6 rounded-full bg-white text-[#111111] flex items-center justify-center cursor-pointer"
              >
                <Search className="w-3 h-3" />
              </button>
            </form>

            {/* Tombol Login Admin (Desktop & Tablet sm+) */}
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full border border-white/65 bg-white/18 backdrop-blur-md hover:bg-white text-white hover:text-[#111111] text-[11px] font-medium whitespace-nowrap transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login</span>
            </Link>

            {/* Tombol Login Admin ringkas di mobile sangat sempit (<640px) */}
            <Link
              href="/login"
              aria-label="Login Portal Admin"
              title="Login Portal Admin"
              className="sm:hidden w-9 h-9 rounded-full bg-white/22 backdrop-blur-md border border-white/60 text-white hover:bg-white hover:text-[#111111] flex items-center justify-center transition-colors"
            >
              <LogIn className="w-4 h-4" />
            </Link>

            {/* Primary Black Pill CTA with White Circular Arrow */}
            <a
              href={APK_DOWNLOAD_HREF}
              download={APK_FILENAME}
              className="group hidden sm:inline-flex items-center gap-2.5 pl-4 pr-1 py-1 rounded-full bg-[#111111] hover:bg-[#262626] text-white text-[11px] font-medium whitespace-nowrap transition-colors"
            >
              <span>Unduh APK</span>
              <span className="w-7 h-7 rounded-full bg-white text-[#111111] flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.1]" />
              </span>
            </a>

            {/* Compact APK icon button on tiny phones (<640px) */}
            <a
              href={APK_DOWNLOAD_HREF}
              download={APK_FILENAME}
              aria-label="Unduh APK EduFit"
              className="sm:hidden w-9 h-9 rounded-full bg-[#111111] text-white flex items-center justify-center"
            >
              <Download className="w-4 h-4" />
            </a>

            {/* Desktop subtle hamburger matching Rallyo Club right edge */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Menu"
              className="hidden lg:flex w-8 h-8 rounded-full text-white/95 hover:bg-white/20 items-center justify-center transition-colors cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bottom Editorial Hero Content + Signature White "Download Our App" Card */}
        <div className="relative z-10 px-4 sm:px-7 lg:px-10 pb-5 sm:pb-8 lg:pb-10 pt-20 sm:pt-28 grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
          {/* Left Copy */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="md:col-span-7 lg:col-span-7 max-w-[600px]"
          >
            <h1 className="text-[28px] min-[375px]:text-[32px] sm:text-[42px] lg:text-[54px] font-medium tracking-[-0.035em] leading-[1.06] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.28)]">
              Pahami Kebugaran, Ukur Perkembangan Siswa
            </h1>

            <p className="mt-3.5 sm:mt-4 text-xs sm:text-[13.5px] text-white/90 max-w-[440px] leading-[1.6] font-normal">
              Program pembelajaran Pendidikan Jasmani di ponsel yang memfokuskan
              peningkatan pemahaman materi lewat grafik Pre-Test hingga
              Post-Test serta pengukuran TKJI.
            </p>

            <div className="mt-5 sm:mt-6 flex flex-wrap items-center gap-2.5">
              <a
                href={APK_DOWNLOAD_HREF}
                download={APK_FILENAME}
                className="group inline-flex items-center gap-3 pl-5 pr-1.5 py-1.5 rounded-full bg-white hover:bg-[#F4F4F3] text-[#111111] text-xs font-medium transition-colors shadow-lg shadow-black/15"
              >
                <span>Unduh Aplikasi</span>
                <span className="w-7 h-7 rounded-full bg-[#111111] text-white flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
                  <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.1]" />
                </span>
              </a>

              <button
                type="button"
                onClick={() => scrollTo("#program")}
                className="rc-glass-pill hover:bg-white hover:text-[#111111] py-2.5 px-4 text-xs transition-colors cursor-pointer"
              >
                Jelajahi Program
              </button>
            </div>
          </motion.div>

          {/* Bottom-Right White "Download Our App" Card (Exact Rallyo Club Widget) */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.14, ease: EASE }}
            className="md:col-span-5 lg:col-span-5 flex md:justify-end"
          >
            <a
              href={APK_DOWNLOAD_HREF}
              download={APK_FILENAME}
              className="group w-full sm:w-auto sm:min-w-[178px] rounded-[18px] bg-white text-[#111111] p-4 shadow-xl shadow-black/18 hover:-translate-y-0.5 transition-transform flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-3"
            >
              <div className="text-left sm:text-center">
                <div className="text-[13px] font-medium leading-tight tracking-[-0.01em]">
                  Download
                </div>
                <div className="mt-0.5 flex items-center sm:justify-center gap-1 text-[13px] font-medium leading-tight tracking-[-0.01em]">
                  <span>EduFit</span>
                  <span className="w-4 h-4 rounded-full border border-[#111111]/45 flex items-center justify-center text-[#111111]">
                    <ArrowUpRight className="w-2.5 h-2.5" />
                  </span>
                  <span>App</span>
                </div>
                <div className="mt-1 text-[10px] text-[#5A5D5E]">
                  {APK_SIZE_LABEL}
                </div>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-[#111111]/16 px-3 py-1.5 bg-[#F7F7F6] group-hover:bg-[#111111] group-hover:text-white transition-colors">
                <Smartphone className="w-3.5 h-3.5" />
                <span className="w-px h-3 bg-current opacity-20" />
                <span className="text-[10px] font-semibold">APK</span>
                <span className="w-5 h-5 rounded-full bg-[#111111] text-white group-hover:bg-white group-hover:text-[#111111] flex items-center justify-center transition-colors">
                  <Download className="w-2.5 h-2.5" />
                </span>
              </div>
            </a>
          </motion.div>
        </div>
      </div>

      {/* Slide-out Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.3, ease: EASE }}
              className="fixed top-0 right-0 bottom-0 z-[55] w-full max-w-[340px] bg-[#F4F4F3] p-6 flex flex-col justify-between shadow-2xl text-[#111111]"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-black/10">
                  <EduFitLogo variant="black" size="sm" />
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Tutup menu"
                    className="w-9 h-9 rounded-full border border-black/15 bg-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <nav className="mt-6 space-y-2">
                  {NAV_LINKS.map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => scrollTo(item.href)}
                      className="w-full px-4 py-3 rounded-2xl bg-white hover:bg-[#111111] hover:text-white flex items-center justify-between text-sm font-medium transition-colors cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => scrollTo("#kurikulum")}
                    className="w-full px-4 py-3 rounded-2xl bg-white hover:bg-[#111111] hover:text-white flex items-center justify-between text-sm font-medium transition-colors cursor-pointer"
                  >
                    <span>Kurikulum X–XII</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollTo("#norma-tkji")}
                    className="w-full px-4 py-3 rounded-2xl bg-white hover:bg-[#111111] hover:text-white flex items-center justify-between text-sm font-medium transition-colors cursor-pointer"
                  >
                    <span>Norma TKJI &amp; IMT</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </nav>
              </div>

              <div className="space-y-2.5 pt-6 border-t border-black/10">
                <a
                  href={APK_DOWNLOAD_HREF}
                  download={APK_FILENAME}
                  className="w-full py-3 px-4 rounded-full bg-[#111111] hover:bg-[#262626] text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh APK Siswa ({APK_SIZE_LABEL})</span>
                </a>
                <Link
                  href="/login"
                  onClick={() => setDrawerOpen(false)}
                  className="w-full py-3 px-4 rounded-full border border-black/15 bg-white hover:bg-[#2C705C] hover:text-white hover:border-[#2C705C] text-xs font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Login Portal Admin</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </section>
  );
}