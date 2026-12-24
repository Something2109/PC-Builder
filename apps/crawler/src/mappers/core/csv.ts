/** Read a CSV file with a header line; quoted cells can hold commas, quotes (`""`) and lines. */
export function parseCsv(content: string): Record<string, string>[] {
  const rows: string[][] = [[""]];
  let quoted = false;

  const text = content.replace(/^\ufeff/, "");
  for (let i = 0; i < text.length; i++) {
    const row = rows[rows.length - 1];
    const char = text[i];

    if (quoted) {
      if (char !== '"') row[row.length - 1] += char;
      else if (text[i + 1] === '"') row[row.length - 1] += text[++i];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ",") row.push("");
    else if (char === "\n") rows.push([""]);
    else if (char !== "\r") row[row.length - 1] += char;
  }

  const [header, ...lines] = rows;
  return lines
    .filter((line) => line.some(Boolean))
    .map((line) => Object.fromEntries(header.map((key, index) => [key, line[index] ?? ""])));
}
