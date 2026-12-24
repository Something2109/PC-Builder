/** Values the websites use for "no data". */
const PLACEHOLDERS = new Set(["", "-", "--", "n/a", "na", "null", "undefined", "tbd", "tba"]);

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  reg: "®",
  trade: "™",
  deg: "°",
  times: "x",
  plusmn: "±",
  le: "≤",
  ge: "≥",
  ndash: "–",
  mdash: "—",
};

function decodeEntities(text: string) {
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] !== "#") return ENTITIES[entity.toLowerCase()] ?? match;
    const code = /^#x/i.test(entity) ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
}

/**
 * Turn a scraped value into plain text: block tags become line breaks, the other tags are
 * dropped, entities are decoded, spaces collapsed and blank lines removed.
 * @returns undefined when nothing is left or the value is a placeholder like "N/A".
 */
export function cleanText(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined;

  const text = decodeEntities(
    String(value)
      .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, "")
      .replace(/<br\s*\/?>|<\/?(?:li|p|div|ul|ol|tr|h\d)\b[^>]*>/gi, "\n")
      .replace(/<\/?[a-z][^>]*>/gi, "")
  )
    .split(/[\r\n]+/)
    .map((line) =>
      line
        .replace(/[\u200e\u200f]/g, "")
        .replace(/[\s\u00a0\u200b\ufeff]+/g, " ")
        .trim()
    )
    .filter(Boolean)
    .join("\n");

  return PLACEHOLDERS.has(text.toLowerCase()) ? undefined : text;
}

/** Compare keys without case, extra spaces, trailing colons and `{{Footnote...}}` marks. */
export function normalizeKey(key: string) {
  return key
    .replace(/\{\{.*?\}\}/g, "")
    .replace(/[\s\u00a0]+/g, " ")
    .replace(/[\s:]+$/, "")
    .trim()
    .toLowerCase();
}

/**
 * Reads a scraped record and remembers which keys were used, so that the report can list
 * the ones a mapper does not know about.
 */
export class RecordReader {
  private readonly index = new Map<string, string[]>();
  private readonly used = new Set<string>();

  constructor(readonly raw: Record<string, unknown>) {
    for (const key of Object.keys(raw)) {
      const normalized = normalizeKey(key);
      this.index.set(normalized, [...(this.index.get(normalized) ?? []), key]);
    }
  }

  /** The cleaned text of the first of the keys that has a value. All of them count as read. */
  text(...keys: string[]): string | undefined {
    let result: string | undefined;
    for (const key of keys) {
      for (const rawKey of this.index.get(normalizeKey(key)) ?? []) {
        this.used.add(rawKey);
        result ??= cleanText(this.raw[rawKey]);
      }
    }
    return result;
  }

  /** The lines of {@link text}, empty when there is no value. */
  lines(...keys: string[]): string[] {
    return this.text(...keys)?.split("\n") ?? [];
  }

  /** Every key matching the pattern that has a value, with its cleaned text. */
  match(pattern: RegExp): { key: string; text: string }[] {
    return Object.keys(this.raw).flatMap((key) => {
      if (key.search(pattern) < 0) return [];
      this.used.add(key);
      const text = cleanText(this.raw[key]);
      return text ? [{ key, text }] : [];
    });
  }

  /** Mark keys as known but without any matching column in the database. */
  ignore(...keys: (string | RegExp)[]) {
    for (const key of keys) {
      if (key instanceof RegExp) this.match(key);
      else this.text(key);
    }
  }

  /** The keys with a value that the mapper neither read nor ignored. */
  unread(): string[] {
    return Object.keys(this.raw).filter(
      (key) => !this.used.has(key) && cleanText(this.raw[key]) !== undefined
    );
  }
}
