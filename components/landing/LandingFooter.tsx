"use client";

import { ChevronsRight } from "lucide-react";
import Link from "next/link";
import EduFitLogo from "./EduFitLogo";
import {
  APK_DOWNLOAD_HREF,
  APK_FILENAME,
  APK_SIZE_LABEL,
  COLLAB_AGENCY,
} from "./landingData";

export default function LandingFooter() {
  const scrollTo = (id: string) => {
    if (id === "beranda") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <footer className="px-2.5 sm:px-4 lg:px-5 pb-3 sm:pb-5 max-w-[1380px] mx-auto">
      {/* Signature Elevated Light Rounded Footer Card (100% Rallyo Club!) */}
      <div className="rounded-[24px] sm:rounded-[30px] bg-[#F4F4F3] text-[#111111] px-5 sm:px-9 lg:px-12 pt-10 sm:pt-14 pb-7">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-9 lg:gap-6 pb-10 sm:pb-14">
          {/* Col 1: Logo + Tagline with Forest Teal Inline Pills */}
          <div className="sm:col-span-2 lg:col-span-4 min-w-0">
            <a
              href="#beranda"
              onClick={(e) => {
                e.preventDefault();
                scrollTo("beranda");
              }}
              aria-label="Kembali ke atas"
              className="inline-flex items-center"
            >
              <EduFitLogo variant="black" size="md" />
            </a>

            <p className="mt-7 text-[19px] sm:text-[21px] font-medium tracking-[-0.025em] leading-[1.35] text-[#111111] max-w-[290px]">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#2C705C] text-white text-[17px] mr-1">
                Tubuh Sehat,
              </span>
              Jiwa Kuat —{" "}
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#2C705C] text-white text-[17px] mt-1">
                Materi Penjas
              </span>{" "}
              &amp; Grafik Pemahaman
            </p>
          </div>

          {/* Col 2: Program */}
          <div className="lg:col-span-2">
            <div className="text-sm font-medium text-[#111111] mb-3.5">
              Program
            </div>
            <ul className="space-y-2 text-xs text-[#5A5D5E]">
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo("program")}
                  className="hover:text-[#111111] transition-colors cursor-pointer"
                >
                  Materi Kebugaran
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo("program")}
                  className="hover:text-[#111111] transition-colors cursor-pointer"
                >
                  Grafik Pemahaman
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo("layar")}
                  className="hover:text-[#111111] transition-colors cursor-pointer"
                >
                  Tes TKJI &amp; IMT
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo("jalur")}
                  className="hover:text-[#111111] transition-colors cursor-pointer"
                >
                  Bonus 8 Minggu
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Tentang */}
          <div className="lg:col-span-2">
            <div className="text-sm font-medium text-[#111111] mb-3.5">
              Tentang
            </div>
            <ul className="space-y-2 text-xs text-[#5A5D5E]">
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo("tentang")}
                  className="hover:text-[#111111] transition-colors cursor-pointer"
                >
                  Mens Sana
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo("layar")}
                  className="hover:text-[#111111] transition-colors cursor-pointer"
                >
                  Layar Siswa &amp; Guru
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo("tim")}
                  className="hover:text-[#111111] transition-colors cursor-pointer"
                >
                  Tim &amp; Kolaborasi
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Kolaborasi Pills (Matches Rallyo's stacked "Social" pill column) */}
          <div className="lg:col-span-2">
            <div className="text-sm font-medium text-[#111111] mb-3.5">
              Kolaborasi
            </div>
            <div className="flex flex-col items-start gap-2">
              <span className="px-3.5 py-1 rounded-full border border-[#111111]/25 text-[11px] font-medium text-[#111111]">
                {COLLAB_AGENCY.name}
              </span>
              <a
                href={COLLAB_AGENCY.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-1 rounded-full border border-[#111111]/25 hover:bg-[#111111] hover:text-white text-[11px] font-medium text-[#111111] transition-colors"
              >
                {COLLAB_AGENCY.instagramHandle}
              </a>
              <Link
                href="/login"
                className="px-3.5 py-1 rounded-full border border-[#111111]/25 hover:bg-[#111111] hover:text-white text-[11px] font-medium text-[#111111] transition-colors"
              >
                Portal Guru
              </Link>
            </div>
          </div>

          {/* Col 5: Direct APK Download Widget (Matches Rallyo "Join us" pill styling!) */}
          <div className="sm:col-span-2 lg:col-span-2">
            <div className="text-sm font-medium text-[#111111] mb-3.5">
              Unduh App
            </div>
            <div className="space-y-2.5 max-w-[260px]">
              <div className="rounded-full bg-[#EAEAE8] px-4 py-2.5 text-[11px] text-[#5A5D5E] truncate">
                {APK_SIZE_LABEL}
              </div>

              <a
                href={APK_DOWNLOAD_HREF}
                download={APK_FILENAME}
                className="group flex items-center justify-between gap-2 rounded-full border border-[#111111]/28 bg-white hover:bg-[#111111] hover:text-white pl-4 pr-1 py-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] transition-colors"
              >
                <span className="truncate">Unduh APK</span>
                <span className="w-7 h-7 rounded-full bg-[#111111] group-hover:bg-white text-white group-hover:text-[#111111] flex items-center justify-center shrink-0 transition-colors">
                  <ChevronsRight className="w-3.5 h-3.5" />
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Hairline Attribution */}
        <div className="pt-5 border-t border-black/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#5A5D5E] text-center sm:text-left">
          <span>
            Program Disertasi · Kolaborasi bersama{" "}
            <a
              href={COLLAB_AGENCY.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[#111111] font-medium hover:underline"
            >
              {COLLAB_AGENCY.name} ({COLLAB_AGENCY.instagramHandle})
            </a>
          </span>
          <span>Hak cipta © 2026 EduFit</span>
        </div>
      </div>
    </footer>
  );
}
