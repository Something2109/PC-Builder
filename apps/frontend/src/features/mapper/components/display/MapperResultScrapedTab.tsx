import React from "react";

import { MappingTrace } from "../../types";
import { findMappedDTOPath } from "../../utils";

interface MapperResultScrapedTabProps {
  raw: Record<string, unknown>;
  mappings?: MappingTrace;
}

export function MapperResultScrapedTab({ raw, mappings }: MapperResultScrapedTabProps) {
  if (!raw || Object.keys(raw).length === 0) {
    return (
      <div className="p-3 text-center text-muted italic font-mono text-xs">
        No raw specs available.
      </div>
    );
  }

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <table className="w-full text-[11px] border-collapse text-left">
        <thead>
          <tr className="bg-card border-b border-border text-muted font-bold uppercase tracking-wider text-[9px]">
            <th className="p-2.5">Raw Scraped Key</th>
            <th className="p-2.5">Scraped Value</th>
            <th className="p-2.5">Mapped to DTO Path</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-background font-sans">
          {Object.entries(raw).map(([k, v]) => {
            const dtoPath = findMappedDTOPath(k, mappings);
            return (
              <tr key={k} className="hover:bg-card transition-colors">
                <td className="p-2.5 font-mono text-text font-bold break-all max-w-37.5">{k}</td>
                <td className="p-2.5 text-muted break-all whitespace-pre-wrap max-h-40 overflow-y-auto max-w-75">
                  {String(v)}
                </td>
                <td className="p-2.5">
                  {dtoPath ? (
                    <span className="inline-flex items-center gap-1 text-[10px] text-success bg-success/10 border border-success/40 px-2 py-0.5 rounded-md font-mono">
                      <span>➔</span>
                      <span>{dtoPath}</span>
                    </span>
                  ) : (
                    <span className="text-[10px] text-muted bg-card border border-border px-2 py-0.5 rounded-md font-mono">
                      Skipped / Unused
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
