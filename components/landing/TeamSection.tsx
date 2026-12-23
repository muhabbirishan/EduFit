"use client";

import { ArrowUpRight } from "lucide-react";
import SmartImage from "./SmartImage";
import {
  APK_DOWNLOAD_HREF,
  APK_FILENAME,
  COLLAB_AGENCY,
  TEAM_CARDS,
} from "./landingData";

export default function TeamSection() {
  return (
    <section
      id="tim"
      className="px-4 sm:px-8 lg:px-10 pt-10 sm:pt-14 pb-12 sm:pb-16 max-w-[1380px] mx-auto"
    >
      <div className="text-center max-w-[540px] mx-auto mb-8 sm:mb-10">
        <h2 className="text-[28px] min-[375px]:text-[32px] sm:text-[42px] font-medium tracking-[-0.035em] leading-[1.08] text-[#111111]">
          Kolaborasi di Balik EduFit
        </h2>
        <p className="mt-2.5 text-xs sm:text-[13px] text-[#5A5D5E] leading-relaxed">
          Program disertasi Pendidikan Jasmani yang dirancang bersama guru PJOK
          dan dikembangkan berkolaborasi dengan {COLLAB_AGENCY.name}.
        </p>
      </div>

      {/* Exact 5-Card Row matching Rallyo Club ("Meet the dedicated team") */}
      <div className="grid grid-cols-1 min-[425px]:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
        {TEAM_CARDS.map((card) => {
          if (card.isJoinTile) {
            return (
              <div
                key={card.id}
                className="min-[425px]:col-span-2 lg:col-span-1 rounded-[20px] bg-[#C76D45] rc-swoosh-bg text-white p-6 flex flex-col items-center justify-center text-center min-h-[210px] sm:min-h-[248px]"
              >
                <p className="text-[15px] font-medium leading-snug max-w-[175px]">
                  {card.name}
                </p>
                <a
                  href={APK_DOWNLOAD_HREF}
                  download={APK_FILENAME}
                  className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/65 hover:bg-white hover:text-[#111111] text-[11px] font-medium transition-colors"
                >
                  <span>{card.role}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            );
          }

          return (
            <article
              key={card.id}
              className="group relative aspect-[4/4.2] sm:aspect-[4/4.4] rounded-[20px] overflow-hidden bg-[#D9DDDF]"
            >
              {card.media && (
                <SmartImage
                  src={card.media.src}
                  fallbackSrc={card.media.fallback}
                  alt={card.media.alt}
                  className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
              )}

              {/* Bottom Frosted Glass Name Pill matching Rallyo Team Cards */}
              <div className="absolute inset-x-2.5 bottom-2.5 rounded-[14px] bg-black/42 backdrop-blur-md border border-white/25 px-3 py-2.5 text-center text-white">
                <div className="text-[13.5px] font-medium leading-tight truncate">
                  {card.name}
                </div>
                <div className="text-[10.5px] text-white/80 mt-0.5 truncate">
                  {card.role}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
