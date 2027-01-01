/** An ordered rule matching a model name to its broad product line. */
export type LineRule = readonly [RegExp, string | ((match: RegExpMatchArray) => string)];

/** Match a model name against ordered product line rules; the first match wins. */
export function productLine(name: string, lines: readonly LineRule[]): string | undefined {
  for (const [pattern, line] of lines) {
    const match = name.match(pattern);
    if (match) return typeof line === "function" ? line(match) : line;
  }
  return undefined;
}
