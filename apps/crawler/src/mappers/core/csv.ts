import { readCsv } from "@pc-builder/shared/csv";

/** Read a CSV file with a header line. */
export function parseCsv(content: string): Record<string, string>[] {
  const [header, ...rows] = readCsv(content);
  return rows.map(({ cells }) =>
    Object.fromEntries(header.cells.map((key, index) => [key, cells[index] ?? ""]))
  );
}
