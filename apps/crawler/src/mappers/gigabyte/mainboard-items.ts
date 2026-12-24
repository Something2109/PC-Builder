import { MapContext } from "../core/types";

/** One thing of a list: `2 x SATA 6Gb/s connectors` has the count 2. */
export type Item = {
  /** Undefined when the source gives no number. */
  count?: number;
  text: string;
};

export type Issue = { reason: string; value?: string };

/** What an item of a list becomes. An item with neither rows nor issue has no column at all. */
export type Outcome<Row> = { rows?: Row[]; issue?: Issue };

/** Where a new item starts: `1 x HDMI port`, `6 * Audio jacks`, `4 SATA connectors`. */
const COUNTED = /^(\d+)\s*(?:x\s+(?:x\s+)?|\*\s*|x(?=\d|USB|UDMA|IDE|system)|(?=\s[a-z\d]))/i;
const FOOTNOTE = /^\s*(?:[*＊.]|\(?note\b|\((?!slot))/i;

const depth = (text: string) => (text.match(/\(/g)?.length ?? 0) - (text.match(/\)/g)?.length ?? 0);

/** Drop the trademarks, bullets, notes and full width digits. */
export function tidy(line: string) {
  return (
    line
      // Control characters and soft hyphens of the pages that were pasted from a word processor
      .replace(/[®™\u0080-\u009f\u00ad\u00ac\uf000-\uf0ff]|\{\{.*?\}\}/g, "")
      .replace(/[\uff10-\uff19]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 0xfee0))
      .replace(/，/g, ", ")
      .replace(/、/g, ", ")
      .replace(/╳/g, "x")
      .replace(/^[\s\-·•‧]+/, "")
      .replace(/\s+/g, " ")
      .trim()
  );
}

/** Put back together the sentences that the website breaks over several lines. */
export function joinLines(lines: string[]): string[] {
  const result: string[] = [];

  for (const raw of lines) {
    const line = tidy(raw);
    if (!line || /^\d+ x$/i.test(line)) continue;

    const previous = result[result.length - 1];
    const starts =
      /^audio jacks/i.test(line) ||
      (COUNTED.test(line) && !/^\d+ (?:pin|ports?|devices?|SATA \d\S* devices?)\b/i.test(line));
    const unfinished =
      previous !== undefined &&
      (/(?:\bup to|\bto|\bsup-|\band|\bor|\bfor|additional \d USB)$/i.test(previous) ||
        (!starts &&
          !FOOTNOTE.test(line) &&
          (depth(previous) > 0 || /[,/]$/.test(previous) || /^[a-z)]/.test(line))));

    if (unfinished) result[result.length - 1] = `${previous} ${line}`.replace("sup- ", "sup");
    else result.push(line);
  }

  return result;
}

export const isFootnote = (line: string) => FOOTNOTE.test(line);

/** Split `1 x LPT, 2 x COM ports`, but not the lists between parentheses. */
function splitLine(line: string): string[] {
  const result: string[] = [];
  let level = 0;
  let start = 0;

  for (let index = 0; index < line.length; index++) {
    if (line[index] === "(") level++;
    else if (line[index] === ")") level = Math.max(0, level - 1);
    if (level > 0 || index === 0) continue;

    const before = line.slice(start, index);
    const rest = line.slice(index);
    const next = /^\s(?:\d+\s?x\s\D|PS\/2 mouse on|PS\/2 (?:keyboard|mouse)(?:,| on| and|$))/i;
    const nextPlain = /^\s\d+\s[A-Z]/;
    if (
      (next.test(rest) && !/(?:\bor|\+)$|^\s*\d*\s*$/i.test(before)) ||
      (nextPlain.test(rest) && before.endsWith(","))
    ) {
      result.push(before);
      start = index;
    }
  }
  result.push(line.slice(start));

  return result.map((part) => part.replace(/(?:[\s,]|\band)+$/i, "").trim()).filter(Boolean);
}

export function toItem(text: string): Item {
  const match = text.match(COUNTED);
  if (!match) return { text };
  return { count: Number(match[1]), text: text.slice(match[0].length).trim() };
}

/** Every item of a cell that lists several, without the footnotes. */
export function splitItems(lines: string[]): Item[] {
  return joinLines(lines)
    .filter((line) => !isFootnote(line))
    .flatMap(splitLine)
    .map(toItem);
}

/** Collect the rows of the items and report their issues. */
export function collect<Row>(
  items: Item[],
  classify: (item: Item) => Outcome<Row>,
  field: string,
  context: MapContext
): Row[] {
  return items.flatMap((item) => {
    const { rows = [], issue } = classify(item);
    if (issue) {
      const count = item.count === undefined ? "" : `${item.count} x `;
      context.issue(field, issue.reason, issue.value ?? `${count}${item.text}`);
    }
    return rows;
  });
}
