import { getPublicLandingStats } from "@/lib/landingStats";
import fs from "node:fs";
import path from "node:path";
import AppScreensCarouselSection from "./AppScreensCarouselSection";
import ConfidenceBentoSection from "./ConfidenceBentoSection";
import CurriculumStorySection from "./CurriculumStorySection";
import HeroNotchSection from "./HeroNotchSection";
import LandingFooter from "./LandingFooter";
import PartnerMetricsBarSection from "./PartnerMetricsBarSection";
import PortalActionBannerSection from "./PortalActionBannerSection";
import ProgramTracksSection from "./ProgramTracksSection";
import ShowcaseSplitSection from "./ShowcaseSplitSection";
import TeamSection from "./TeamSection";
import TkjiStandardsSection from "./TkjiStandardsSection";
import WelcomeMosaicSection from "./WelcomeMosaicSection";
import "./landing.css";
import { APP_SCREEN_CARDS } from "./landingData";

function detectAvailableScreens(): Record<string, boolean> {
  const publicDir = path.join(process.cwd(), "public");
  const result: Record<string, boolean> = {};

  for (const card of APP_SCREEN_CARDS) {
    const relPath = card.src.replace(/^\/+/, "");
    const absPath = path.join(publicDir, relPath);
    result[card.id] = fs.existsSync(absPath);
  }

  return result;
}

export default async function LandingPage() {
  const availableScreens = detectAvailableScreens();
  const stats = await getPublicLandingStats();

  return (
    <div className="rallyo-root min-h-screen antialiased">
      <main>
        <HeroNotchSection />
        <PartnerMetricsBarSection stats={stats} />
        <WelcomeMosaicSection />
        <ShowcaseSplitSection />
        <CurriculumStorySection stats={stats} />
        <AppScreensCarouselSection availableScreens={availableScreens} />
        <TkjiStandardsSection stats={stats} />
        <ConfidenceBentoSection />
        <ProgramTracksSection />
        <TeamSection />
        <PortalActionBannerSection stats={stats} />
      </main>
      <LandingFooter />
    </div>
  );
}