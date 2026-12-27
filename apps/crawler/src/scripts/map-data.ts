/**
 * Convert the crawled data to parts with the structure of the database, without saving them
 * anywhere but in JSON files.
 *
 * Usage: map-data [--data dir] [--out dir] [--brand name] [--file text] [--verbose]
 *   --data     The data folder, ./data at the root of the repository by default.
 *   --out      Write <brand>/<product>.json and <brand>/report.json there.
 *   --brand    Only this brand, e.g. msi.
 *   --file     Only the files whose path contains this text, e.g. mainboard.
 *   --verbose  Also print the filled fields, the unread keys and the most common issues.
 *   --values   Print every distinct text of every column over the chosen brands, to find two names
 *              of the same thing.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { BrandMappers } from "../mappers";
import { mapBrand, presentSources, SourceReport } from "../mappers/core/run";

function top(values: Record<string, number>, count: number) {
  return Object.entries(values)
    .sort(([, a], [, b]) => b - a)
    .slice(0, count)
    .map(([name, times]) => `    ${String(times).padStart(5)}  ${name.replace(/\n/g, "\\n")}`)
    .join("\n");
}

function print(report: SourceReport, verbose: boolean) {
  const { file, records, parts, skipped, failed, duplicates, issues, unread, filled } = report;
  console.info(
    `${file}: ${records} records -> ${parts} parts ` +
      `(skipped ${skipped}, failed ${failed}, duplicates ${duplicates.length}, ` +
      `issues ${issues.length}, unread keys ${Object.keys(unread).length})`
  );
  if (!verbose) return;

  const reasons: Record<string, number> = {};
  for (const { field, reason, value } of issues) {
    const name = `${field}: ${reason}: ${(value ?? "").slice(0, 140)}`;
    reasons[name] = (reasons[name] ?? 0) + 1;
  }
  console.info(`  filled\n${top(filled, 100)}`);
  console.info(`  unread\n${top(unread, 60)}`);
  console.info(`  issues\n${top(reasons, 60)}`);
}

type Texts = Record<string, Record<string, { count: number; brands: Set<string> }>>;

/** Count the texts of every column, except those unique to a part. */
function collectTexts(value: unknown, field: string, brand: string, texts: Texts) {
  if (Array.isArray(value)) value.forEach((item) => collectTexts(item, field, brand, texts));
  else if (value && typeof value === "object" && !(value instanceof Date)) {
    for (const [key, item] of Object.entries(value)) {
      if (!field && UNIQUE_FIELDS.has(key)) continue;
      collectTexts(item, field ? `${field}.${key}` : key, brand, texts);
    }
  } else if (typeof value === "string") {
    const entry = ((texts[field] ??= {})[value] ??= { count: 0, brands: new Set() });
    entry.count++;
    entry.brands.add(brand);
  }
}

const UNIQUE_FIELDS = new Set(["name", "code_name", "url", "image_url"]);

async function main() {
  const { values } = parseArgs({
    options: {
      data: { type: "string", default: path.resolve(__dirname, "../../../../data") },
      out: { type: "string" },
      brand: { type: "string" },
      file: { type: "string" },
      values: { type: "boolean", default: false },
      verbose: { type: "boolean", default: false },
    },
  });

  const names = values.brand ? [values.brand] : Object.keys(BrandMappers);
  const texts: Texts = {};
  const codeNames = new Map<string, string>();
  for (const name of names) {
    const mapper = BrandMappers[name];
    if (!mapper)
      throw new Error(`Unknown brand "${name}": ${Object.keys(BrandMappers).join(", ")}`);

    const chosen = mapper.sources.filter(({ file }) => file.includes(values.file ?? ""));
    const sources = presentSources(chosen, values.data);
    const missing = chosen.filter((source) => !sources.includes(source));
    if (missing.length > 0) {
      console.warn(`Not in the data folder: ${missing.map(({ file }) => file).join(", ")}`);
    }
    if (sources.length === 0) continue;
    const { parts, reports } = await mapBrand({ ...mapper, sources }, values.data);
    reports.forEach((report) => print(report, values.verbose));

    for (const { code_name } of parts) {
      const key = String(code_name).toLowerCase();
      const other = codeNames.get(key);
      if (other && other !== name) {
        console.warn(`Code name "${code_name}" of ${name} is already used by ${other}`);
      }
      codeNames.set(key, name);
    }
    if (values.values) collectTexts(parts, "", name, texts);

    if (!values.out) continue;
    const dir = path.join(values.out, name);
    await mkdir(dir, { recursive: true });
    for (const product of new Set(parts.map(({ part }) => part))) {
      const list = parts.filter(({ part }) => part === product);
      await writeFile(path.join(dir, `${product}.json`), JSON.stringify(list, null, 2));
    }
    await writeFile(path.join(dir, "report.json"), JSON.stringify(reports, null, 2));
  }

  for (const [field, entries] of Object.entries(texts).sort(([a], [b]) => a.localeCompare(b))) {
    console.info(`${field} (${Object.keys(entries).length})`);
    for (const [text, { count, brands }] of Object.entries(entries).sort(([a], [b]) =>
      a.localeCompare(b, "en", { numeric: true })
    )) {
      console.info(`    ${String(count).padStart(5)}  ${text}  [${[...brands].join(", ")}]`);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
