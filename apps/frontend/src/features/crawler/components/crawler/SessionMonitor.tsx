"use client";

import {
  CrawlerSession,
  CrawlState,
  SerializedError,
  CrawlProcessLog,
} from "@pc-builder/shared/crawler";
import { useState } from "react";

import { useCrawlerTraces } from "../../hooks/useCrawlerControl";

interface SessionMonitorProps {
  sessions: CrawlerSession[];
}

export default function SessionMonitor({ sessions }: SessionMonitorProps) {
  const [expandedErrors, setExpandedErrors] = useState<Record<string, boolean>>({});
  const [expandedLogs, setExpandedLogs] = useState<Record<string, boolean>>({});

  const toggleErrors = (name: string) => {
    setExpandedErrors((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const toggleLogs = (name: string) => {
    setExpandedLogs((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const getStatusBadge = (state: CrawlState) => {
    switch (state) {
      case CrawlState.CRAWLING:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent/10 text-accent-link border border-accent/20 inline-flex items-center gap-1.5 animate-pulse">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Crawling
          </span>
        );
      case CrawlState.COMPLETED:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success/10 text-success border border-success/20 inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-success-solid" />
            Completed
          </span>
        );
      case CrawlState.STOPPED:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-warning/10 text-warning border border-warning/20 inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-warning-solid" />
            Stopped
          </span>
        );
      case CrawlState.FAILED:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger/10 text-danger border border-danger/20 inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-danger-solid" />
            Failed
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-well text-muted border border-border inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-well" />
            Idle
          </span>
        );
    }
  };

  const formatDate = (dateInput: Date | string) => {
    try {
      return new Date(dateInput).toLocaleString();
    } catch {
      return String(dateInput);
    }
  };

  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted border border-dashed border-border rounded-xl">
        <svg
          className="w-10 h-10 text-muted mb-2"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
        <span className="text-sm">No crawling sessions recorded. Start a scraper to begin.</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 w-full">
      {sessions.map((session) => {
        const { sessionId, name, state, progress, errors, startTime, products } = session;

        const totalProcessed = progress.success + progress.failed;
        const totalExpected = progress.init || 1;
        const percent = Math.min(Math.round((totalProcessed / totalExpected) * 100), 100);
        const hasErrors = errors.length > 0;
        const showErrors = !!expandedErrors[name];

        return (
          <div
            key={name}
            className="bg-card border border-border rounded-xl p-5 hover:border-border transition-all flex flex-col gap-4"
          >
            {/* Header: Name, Products and State */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-md font-bold text-text uppercase tracking-wider">{name}</h3>
                  {getStatusBadge(state)}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted mt-1">
                  <span>Targets:</span>
                  {products.map((p) => (
                    <span
                      key={p}
                      className="px-1.5 py-0.2 bg-well border border-border rounded text-text font-mono text-[10px]"
                    >
                      {p}
                    </span>
                  ))}
                  <span className="text-muted mx-1">•</span>
                  <span>Started: {formatDate(startTime)}</span>
                </div>
              </div>

              {/* Progress Count Header */}
              <div className="text-right">
                <span className="text-sm font-bold text-text">
                  {progress.success} <span className="text-muted font-normal">success</span>
                </span>
                {progress.failed > 0 && (
                  <span className="text-sm font-bold text-danger ml-2">
                    {progress.failed} <span className="text-muted font-normal">failed</span>
                  </span>
                )}
              </div>
            </div>

            {/* Visual Progress Bar */}
            <div className="w-full flex flex-col gap-1.5">
              <div className="w-full bg-well rounded-full h-2.5 overflow-hidden flex">
                <div
                  className={`h-full transition-all duration-500 ${
                    state === CrawlState.CRAWLING
                      ? "bg-accent"
                      : state === CrawlState.FAILED
                        ? "bg-danger-solid"
                        : "bg-success-solid"
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[10px] text-muted">
                <span>Progress: {percent}%</span>
                <span>
                  {totalProcessed} / {progress.init} units processed
                </span>
              </div>
            </div>

            {/* Core Metrics Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 bg-background p-3 rounded-lg border border-border">
              <div className="flex flex-col text-center">
                <span className="text-muted text-[10px] uppercase font-bold tracking-wider">
                  Init
                </span>
                <span className="text-sm font-semibold text-text">{progress.init}</span>
              </div>
              <div className="flex flex-col text-center border-l border-border">
                <span className="text-muted text-[10px] uppercase font-bold tracking-wider">
                  Fetch
                </span>
                <span className="text-sm font-semibold text-text">{progress.fetch}</span>
              </div>
              <div className="flex flex-col text-center border-l border-border">
                <span className="text-muted text-[10px] uppercase font-bold tracking-wider">
                  Extract
                </span>
                <span className="text-sm font-semibold text-text">{progress.extract}</span>
              </div>
              <div className="flex flex-col text-center border-l border-border">
                <span className="text-muted text-[10px] uppercase font-bold tracking-wider">
                  Parse
                </span>
                <span className="text-sm font-semibold text-text">{progress.parse}</span>
              </div>
              <div className="flex flex-col text-center border-l border-border">
                <span className="text-muted text-[10px] uppercase font-bold tracking-wider">
                  Success
                </span>
                <span className="text-sm font-semibold text-success">{progress.success}</span>
              </div>
              <div className="flex flex-col text-center border-l border-border">
                <span className="text-muted text-[10px] uppercase font-bold tracking-wider">
                  Failed
                </span>
                <span className="text-sm font-semibold text-danger">{progress.failed}</span>
              </div>
            </div>

            {/* Show logs and errors buttons */}
            <div className="mt-1 border-t border-border pt-3 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => toggleLogs(name)}
                className="flex items-center gap-1.5 text-xs text-accent-link hover:text-accent-link font-semibold cursor-pointer focus:outline-none"
              >
                <svg
                  className={`w-4 h-4 transition-transform duration-200 ${expandedLogs[name] ? "rotate-90" : ""}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
                <span>{expandedLogs[name] ? "Hide" : "Show"} Live Activity Logs</span>
              </button>

              {hasErrors && (
                <button
                  type="button"
                  onClick={() => toggleErrors(name)}
                  className="flex items-center gap-1.5 text-xs text-danger hover:text-danger font-semibold cursor-pointer focus:outline-none"
                >
                  <svg
                    className={`w-4 h-4 transition-transform duration-200 ${showErrors ? "rotate-90" : ""}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                  <span>
                    {/* The server keeps the latest errors only; progress.failed is the total */}
                    {progress.failed > errors.length
                      ? `Show latest ${errors.length} of ${progress.failed} Execution Errors`
                      : `Show ${errors.length} Execution Error${errors.length > 1 ? "s" : ""}`}
                  </span>
                </button>
              )}
            </div>

            {expandedLogs[name] && sessionId && (
              <SessionTraces sessionId={sessionId} pollingActive={state === CrawlState.CRAWLING} />
            )}

            {/* Error Tracker Section */}
            {hasErrors && showErrors && (
              <div className="flex flex-col gap-2 mt-2 bg-danger/20 border border-danger/50 rounded-lg p-3 max-h-60 overflow-y-auto">
                {errors.map((error: SerializedError, index: number) => (
                  <div
                    key={`${index}-${error.name}`}
                    className="text-xs border-b border-danger/20 last:border-0 pb-2 last:pb-0"
                  >
                    <div className="flex items-center gap-2 text-danger font-semibold mb-1">
                      <span className="px-1.5 py-0.2 bg-danger/10 rounded text-[10px]">
                        {error.name}
                      </span>
                      <span>{error.message}</span>
                    </div>
                    {error.stack && (
                      <pre className="p-2 bg-background rounded text-[10px] font-mono text-danger overflow-x-auto max-h-24 select-all">
                        {error.stack}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

interface TraceWithId extends CrawlProcessLog {
  _id: string;
}

function SessionTraces({
  sessionId,
  pollingActive,
}: {
  sessionId: string;
  pollingActive: boolean;
}) {
  const [expandedTraceId, setExpandedTraceId] = useState<string | null>(null);
  const { data, isLoading } = useCrawlerTraces(sessionId, undefined, 1, 50, pollingActive);

  if (isLoading) {
    return <div className="text-xs text-muted py-2">Loading logs...</div>;
  }

  const traces = (data?.list || []) as unknown as TraceWithId[];

  if (traces.length === 0) {
    return <div className="text-xs text-muted py-2 font-mono">No activity logs recorded yet.</div>;
  }

  return (
    <div className="flex flex-col gap-2 mt-3 border-t border-border pt-3">
      <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-1">
        Crawl Activity Logs
      </h4>
      <div className="flex flex-col gap-1.5 max-h-80 overflow-y-auto pr-1">
        {traces.map((trace) => {
          const isExpanded = expandedTraceId === trace._id;
          const isSuccess = trace.status === "SUCCESS";
          return (
            <div
              key={trace._id}
              className={`text-xs border rounded-lg p-2.5 transition-all ${
                isSuccess ? "bg-background border-border" : "bg-danger/10 border-danger/30"
              }`}
            >
              {/* Row header */}
              <div
                className="flex items-center justify-between gap-2 cursor-pointer"
                onClick={() => setExpandedTraceId(isExpanded ? null : trace._id)}
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      isSuccess ? "bg-success-solid" : "bg-danger-solid"
                    }`}
                  />
                  <span className="font-mono text-[10px] bg-well border border-border px-1 py-0.2 rounded text-text uppercase shrink-0">
                    {trace.product}
                  </span>
                  <span className="text-text font-mono truncate text-[11px]" title={trace.url}>
                    {trace.url}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] text-muted font-mono">
                    {trace.createdAt ? new Date(trace.createdAt).toLocaleTimeString() : ""}
                  </span>

                  <svg
                    className={`w-3.5 h-3.5 text-muted transition-transform ${
                      isExpanded ? "rotate-90" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
              </div>

              {/* Expanded details */}
              {isExpanded && (
                <div className="mt-3 border-t border-border pt-2 flex flex-col gap-3">
                  {/* Stages */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-background border border-border p-2 rounded">
                      <div className="text-[10px] font-bold text-muted uppercase">1. Fetch</div>
                      <div className="text-[11px] font-semibold text-text mt-0.5">
                        Status: {trace.fetchStage?.statusCode || 200}
                      </div>
                      {trace.fetchStage?.responseTimeMs > 0 && (
                        <div className="text-[10px] text-muted">
                          {trace.fetchStage.responseTimeMs}ms
                        </div>
                      )}
                    </div>
                    <div className="bg-background border border-border p-2 rounded">
                      <div className="text-[10px] font-bold text-muted uppercase">2. Extract</div>
                      <div className="text-[11px] font-semibold text-text mt-0.5">
                        Items: {trace.extractStage?.itemsCount ?? 0}
                      </div>
                    </div>
                    <div className="bg-background border border-border p-2 rounded">
                      <div className="text-[10px] font-bold text-muted uppercase">3. Parse</div>
                      <div className="text-[11px] font-semibold text-text mt-0.5">
                        Parsed: {trace.parseStage?.success ? "✓ Yes" : "✗ No"}
                      </div>
                    </div>
                  </div>

                  {/* Parse Result payload */}
                  {isSuccess && trace.parseStage?.parsedResult && (
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] text-muted font-bold uppercase">
                        Parsed Result Data
                      </span>
                      <pre className="p-2 bg-background rounded border border-border text-[10px] font-mono text-success overflow-x-auto select-all max-h-36">
                        {JSON.stringify(trace.parseStage.parsedResult, null, 2)}
                      </pre>
                    </div>
                  )}

                  {/* Errors / Failures details */}
                  {!isSuccess && trace.errorDetails && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] text-danger font-bold uppercase">
                        Error (Stage: {trace.errorDetails.stage})
                      </span>
                      <div className="p-2.5 bg-danger/20 border border-danger/50 rounded text-danger font-semibold">
                        {trace.errorDetails.message}
                      </div>
                      {trace.errorDetails.stack && (
                        <pre className="p-2 bg-background rounded border border-border text-[10px] font-mono text-danger overflow-x-auto max-h-36 select-all">
                          {trace.errorDetails.stack}
                        </pre>
                      )}
                      {trace.fetchStage?.rawPayload && (
                        <div className="flex flex-col gap-1 mt-1">
                          <span className="text-[10px] text-muted font-bold uppercase">
                            Raw Response Payload (HTML/Source)
                          </span>
                          <pre className="p-2 bg-background rounded border border-border text-[10px] font-mono text-muted overflow-x-auto max-h-48 select-all">
                            {trace.fetchStage.rawPayload}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
