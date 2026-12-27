import Part from "@pc-builder/shared/part";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { parseCsv } from "./csv";
import { finalize } from "./finalize";
import { RecordReader } from "./reader";
import { BrandMapper, MapIssue, MapperSource } from "./types";

export type SourceReport = {
  file: string;
  product: string;
  /** Records in the file, and those the mapper returned null for. */
  records: number;
  skipped: number;
  /** Records left out because the mapper threw or a required field was missing. */
  failed: number;
  parts: number;
  /** Parts dropped because an earlier one of the brand has the same code name. */
  duplicates: string[];
  issues: (MapIssue & { index: number })[];
  /** Keys no code knows about, with the number of records having them. */
  unread: Record<string, number>;
  /** The number of parts having each field. */
  filled: Record<string, number>;
};

export type MappedPart = Part.DTO & { code_name: string };

/** Map one record: every part it holds, with the problems met on the way. */
export function mapRecord(brand: string, source: MapperSource, raw: Record<string, unknown>) {
  const record = new RecordReader(raw);
  const issues: MapIssue[] = [];
  const drafts = source.map(record, {
    issue: (field, reason, value) =>
      issues.push({ field, reason, value: value === undefined ? undefined : String(value) }),
  });

  const parts: MappedPart[] = [];
  let failed = false;
  for (const draft of Array.isArray(drafts) ? drafts : drafts ? [drafts] : []) {
    const result = finalize({ part: source.product, brand, ...draft });
    issues.push(...result.issues);
    if (result.part) parts.push(result.part as MappedPart);
    else failed = true;
  }

  return { parts, issues, failed, skipped: drafts === null, unread: record.unread() };
}

function countFields(part: Part.DTO, filled: Record<string, number>) {
  const add = (field: string) => (filled[field] = (filled[field] ?? 0) + 1);
  for (const [key, value] of Object.entries(part)) {
    if (value === null || value === undefined) continue;
    if (typeof value !== "object" || value instanceof Date) add(key);
    else if (Array.isArray(value)) add(`${key}[]`);
    else Object.keys(value).forEach((attribute) => add(`${key}.${attribute}`));
  }
}

const compareCode = (code: string) => code.trim().toLowerCase();

/** The sources whose file is in the folder: a crawl can be of some products only. */
export const presentSources = (sources: MapperSource[], dataDir: string) =>
  sources.filter(({ file }) => existsSync(path.join(dataDir, file)));

/** Map every file of a brand, keeping one part for each code name (unique in the database). */
export async function mapBrand({ brand, sources }: BrandMapper, dataDir: string) {
  const reports: SourceReport[] = [];
  const parts: MappedPart[] = [];
  const codes = new Set<string>();

  for (const source of sources) {
    const text = await readFile(path.join(dataDir, source.file), "utf8");
    const content: unknown = source.file.endsWith(".csv") ? parseCsv(text) : JSON.parse(text);
    const records = source.records?.(content) ?? (content as Record<string, unknown>[]);
    const report: SourceReport = {
      file: source.file,
      product: source.product,
      records: records.length,
      skipped: 0,
      failed: 0,
      parts: 0,
      duplicates: [],
      issues: [],
      unread: {},
      filled: {},
    };

    records.forEach((raw, index) => {
      try {
        const result = mapRecord(brand, source, raw);
        if (result.skipped) report.skipped++;
        if (result.failed) report.failed++;
        report.issues.push(...result.issues.map((issue) => ({ index, ...issue })));
        for (const key of result.unread) report.unread[key] = (report.unread[key] ?? 0) + 1;

        for (const part of result.parts) {
          // MySQL compares the unique code names without case
          const code = compareCode(part.code_name);
          if (codes.has(code)) {
            report.duplicates.push(part.code_name);
            continue;
          }
          codes.add(code);
          parts.push(part);
          report.parts++;
          countFields(part, report.filled);
        }
      } catch (error) {
        report.failed++;
        report.issues.push({ index, field: "record", reason: String(error) });
      }
    });

    reports.push(report);
  }

  return { parts, reports };
}
