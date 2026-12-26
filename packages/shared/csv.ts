export type CsvRow = {
  /** The line of the file the row starts on, from 1. */
  line: number;
  cells: string[];
};

/** Read a CSV file; quoted cells can hold separators, quotes (`""`) and lines. */
export function readCsv(content: string, separator = ","): CsvRow[] {
  const rows: CsvRow[] = [{ line: 1, cells: [""] }];
  let quoted = false;
  let line = 1;

  const text = content.replace(/^\ufeff/, "");
  for (let i = 0; i < text.length; i++) {
    const { cells } = rows[rows.length - 1];
    const char = text[i];
    if (char === "\n") line++;

    if (quoted) {
      if (char !== '"') cells[cells.length - 1] += char;
      else if (text[i + 1] === '"') cells[cells.length - 1] += text[++i];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === separator) cells.push("");
    else if (char === "\n") rows.push({ line, cells: [""] });
    else if (char !== "\r") cells[cells.length - 1] += char;
  }

  return rows.filter(({ cells }) => cells.some(Boolean));
}
