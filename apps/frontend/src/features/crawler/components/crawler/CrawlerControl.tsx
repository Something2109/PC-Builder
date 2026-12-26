"use client";

import { ColumnWrapper, ResponsiveWrapper } from "@/ui/Layout/FlexWrapper";

import { CrawlerControlProvider, useCrawlerScrapers } from "../../hooks/useCrawlerControl";
import ScrapersGrid from "../scraper/ScrapersGrid";
import InteractiveToolsSection from "../tools/InteractiveToolsSection";
import CrawlerHeader from "./CrawlerHeader";
import CrawlerUnavailable from "./CrawlerUnavailable";
import ErrorBanner from "./ErrorBanner";
import SessionMonitorSection from "./SessionMonitorSection";

export default function CrawlerControl() {
  return (
    <CrawlerControlProvider>
      <CrawlerControlContent />
    </CrawlerControlProvider>
  );
}

function CrawlerControlContent() {
  // Only the first load: a later failure keeps the controls and the sessions on the page.
  const { isLoadingError, error, refetch } = useCrawlerScrapers();

  return (
    <ColumnWrapper className="w-full gap-6 p-4 md:p-6 text-text bg-card rounded-3xl shadow-soft">
      <CrawlerHeader />

      <ErrorBanner />

      {isLoadingError ? (
        <CrawlerUnavailable error={error} onRetry={() => refetch()} />
      ) : (
        <ResponsiveWrapper className="w-full gap-6 items-start">
          {/* Left Column: Scrapers Grid & Session Monitor */}
          <ColumnWrapper className="basis-2/3 gap-6 w-full">
            <ScrapersGrid />
            <SessionMonitorSection />
          </ColumnWrapper>

          {/* Right Column: Interactive Debug / Testing Tools */}
          <ColumnWrapper className="basis-1/3 gap-6 w-full">
            <InteractiveToolsSection />
          </ColumnWrapper>
        </ResponsiveWrapper>
      )}
    </ColumnWrapper>
  );
}
