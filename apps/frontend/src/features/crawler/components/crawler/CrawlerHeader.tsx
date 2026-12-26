"use client";

import Link from "next/link";

import { useCrawlerControl } from "../../hooks/useCrawlerControl";
import ScheduleStatus from "./ScheduleStatus";

export default function CrawlerHeader() {
  const { pollingActive, setPollingActive } = useCrawlerControl();

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-5">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-text">Crawler Control Center</h1>
        <p className="text-muted text-sm mt-1">
          Monitor, control, and test scraper microservices in real-time.
        </p>
        <ScheduleStatus />
        <Link href="/retail" className="text-sm text-accent-link hover:underline">
          Review the shop products
        </Link>
      </div>

      {/* Polling Indicator Control */}
      <div className="flex items-center gap-3 bg-well px-4 py-2 rounded-lg border border-border text-xs font-semibold">
        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              pollingActive ? "bg-success-solid animate-pulse" : "bg-muted"
            }`}
          />
          <span className="text-text">{pollingActive ? "Live Polling" : "Polling Paused"}</span>
        </div>
        <button
          type="button"
          onClick={() => setPollingActive(!pollingActive)}
          className="px-2 py-1 rounded bg-accent hover:bg-accent-hover transition-colors text-on-accent cursor-pointer"
        >
          {pollingActive ? "Pause" : "Resume"}
        </button>
      </div>
    </div>
  );
}
