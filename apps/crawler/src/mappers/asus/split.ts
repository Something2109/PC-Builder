/**
 * The crawler kept only the text of the pages, so the items of a list follow each other without
 * any separator: `USB 3.2 Gen 11 x USB 2.0` is `USB 3.2 Gen 1` then `1 x USB 2.0`.
 */

export type Item = { count: number; text: string };

export type Split = {
  /** The text before the first item. */
  lead: string;
  items: Item[];
  /** Counts glued to a number in a way that can be read more than once. They are not in `items`. */
  ambiguous: string[];
};

/** What can follow the count: a word, or sizes such as `4-pin`, `10-1 pin`, `2.5Gb` or `2.5"`. */
const COUNT =
  /(\d+)(?:\s*[x×]|\s+X)\s*(?=[A-Za-z(]|\d+-channel|\d+(?:\s*[-+]\s*\d+)*\s*-?\s*[Pp]ins?\b|\d+(?:\.\d+)?\s*(?:G|mm|"))/g;

/**
 * Numbers with a known length, ending right before the count. Each one captures its own digits
 * in the glued run of digits.
 */
const TAILS = [
  // Gen 1, Gen1, Gen 2x2
  /\bGen(?:eration)?\s*\d\s*x\s*(\d)$/i,
  /\bGen(?:eration)?\s*(\d)$/i,
  // USB 2.0, HDMI 2.1, DisplayPort 1.4, PCIe 3.0, Bluetooth 5.2
  /\b(?:USB|HDMI|DisplayPort|DP|DVI|PCIe|PCI-E|v)[^\d\s]*\s*\d\.(\d)$/i,
  // PCIe 3.0 x1, x16
  /\d\.\d\s*x\s*(1|2|4|8|16)$/i,
  // Thunderbolt 4
  /\bThunderbolt\W*(\d)$/i,
  // Chipsets: Intel C621
  /\b[A-Z](\d{3})$/,
];

/** The footnote marks *1 to *9, of the pages which number them. */
const FOOTNOTE = /\*\s*(\d)$/;

const NEEDS_NUMBER = /\d\.$|\bGen(?:eration)?\s*$|\d\s*x\s*$|\bThunderbolt\W*$/;

/** How many digits of the run may belong to the word before the count. */
function gluedDigits(before: string, digits: string, numberedNotes: boolean): number[] {
  if (digits === "0") return [0];
  const tails = numberedNotes ? [...TAILS, FOOTNOTE] : TAILS;
  const solutions: number[] = [];
  for (let length = digits.length; length >= 0; length--) {
    // A count has one or two digits and does not start with 0
    const count = digits.slice(length);
    if (!/^[1-9]\d?$/.test(count)) continue;
    const head = before + digits.slice(0, length);
    if (length === 0) {
      // The whole run is the count, unless the previous word needs a number
      const isCount = !NEEDS_NUMBER.test(before) && !(numberedNotes && /\*\s*$/.test(before));
      if (isCount || digits.length === 1) solutions.push(0);
      continue;
    }
    if (tails.some((tail) => tail.exec(head)?.[1] === digits.slice(0, length))) {
      solutions.push(length);
    }
  }
  return solutions;
}

/** The depth of the parentheses at every character; an unclosed one is not counted. */
function depths(text: string): number[] {
  const result = new Array<number>(text.length).fill(0);
  const open: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") open.push(i);
    if (text[i] !== ")") continue;
    const start = open.pop();
    if (start === undefined) continue;
    for (let j = start; j <= i; j++) result[j]++;
  }
  return result;
}

/**
 * Split `N x item` lists. The counts inside parentheses describe their item and stay in it.
 * @param numberedNotes The page has footnotes called *1, *2..., so `*26 x SATA` is `*2` then
 * `6 x SATA`.
 */
export function splitItems(text = "", numberedNotes = false): Split {
  const depth = depths(text);
  const starts: { at: number; end: number; count: number }[] = [];
  const ambiguous: string[] = [];

  for (const match of text.matchAll(COUNT)) {
    if (depth[match.index] > 0) continue;
    const before = text.slice(0, match.index);
    const digits = match[1];
    const end = match.index + match[0].length;
    // The 0 of `PCIe 3.0 x16`
    if (/\d\.$/.test(before) && digits.length === 1) continue;

    const solutions = gluedDigits(before, digits, numberedNotes);
    if (solutions.length === 1) {
      const count = Number(digits.slice(solutions[0]));
      starts.push({ at: match.index + solutions[0], end, count });
    } else {
      ambiguous.push(text.slice(Math.max(0, match.index - 20), end + 20));
    }
  }

  return {
    lead: text.slice(0, starts[0]?.at ?? text.length).trim(),
    items: starts.map(({ end, count }, index) => ({
      count,
      text: text.slice(end, starts[index + 1]?.at).trim(),
    })),
    ambiguous,
  };
}

/** Whether the notes of a page are numbered: `*1 Shares bandwidth... *2 ...`, or `1*The M.2...`. */
export const hasNumberedNotes = (note?: string) =>
  /\*\s*1(?!\d|\s*x\s)|(?<!\d)1\s*\*/.test(note ?? "");
