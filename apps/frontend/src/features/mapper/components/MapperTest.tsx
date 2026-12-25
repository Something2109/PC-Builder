"use client";

import Link from "next/link";
import React from "react";

import { useTestMapping } from "../hooks/useTestMapping";
import MapperResultPanel from "./display/MapperResultPanel";
import MapperInputPanel from "./input/MapperInputPanel";

export default function MapperTest() {
  const { testMappingAsync, loading, result, error, lastMappedJson } = useTestMapping();

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto p-4 md:p-6 text-text bg-card rounded-3xl shadow-soft">
      {/* Header */}
      <div className="flex flex-row justify-between items-center border-b border-border pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-text tracking-tight">
            Specs Mapper Tester
          </h1>
          <p className="text-xs md:text-sm text-muted mt-1">
            Validate and test raw key-value scraped specs mapping into structured product schemas
            on-demand.
          </p>
        </div>
        <Link
          href="/crawler"
          className="px-3.5 py-1.5 rounded-lg border border-border bg-well text-xs font-semibold text-text hover:text-text hover:bg-border hover:border-border transition-all shadow-md cursor-pointer"
        >
          &larr; Back to Crawler
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input Panel (cols 5) */}
        <MapperInputPanel onSubmit={testMappingAsync} loading={loading} error={error} />

        {/* Right: Output Panel (cols 7) */}
        <MapperResultPanel loading={loading} result={result} lastMappedJson={lastMappedJson} />
      </div>
    </div>
  );
}
