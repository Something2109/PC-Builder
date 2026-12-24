/** Pages of drives list the values of each capacity in one text, often without any separator. */

export type Capacity = {
  /** As written by the source, without spaces: `1024GB`. */
  label: string;
  /** The final name: `1TB` for both `1TB` and `1024GB`. */
  name: string;
  gigabytes: number;
};

const FOOTNOTE = /\{\{.*?\}\}/g;

/** Every capacity of `500GB, 1TB, 4TB{{Footnote.N73751}}`. */
export function readCapacities(text?: string): Capacity[] {
  return [...(text ?? "").replace(FOOTNOTE, "").matchAll(/(\d+)\s*(GB|TB)/g)].map(
    ([, value, unit]) => {
      const label = value + unit;
      const gigabytes = Number(value) * (unit === "TB" ? 1024 : 1);
      return { label, name: gigabytes % 1024 ? label : `${gigabytes / 1024}TB`, gigabytes };
    }
  );
}

/**
 * Split `512GB – 400TBW1024GB – 800TBW` into the text of each capacity. A label can be a range
 * (`2TB - 4TB – 6,000MB/s`). Labels are searched among the known capacities, because a footnote
 * number can be glued to them: `...MB/s 12TB:` is the note 1 then `2TB:`.
 * A text without any label is about every capacity.
 */
export function splitByCapacity(text: string | undefined, capacities: Capacity[]) {
  const result = new Map<string, string>();
  if (!text) return result;

  const content = text.replace(FOOTNOTE, "");
  const label = `(${capacities.map((item) => item.label.replace(/(?=[GT]B)/, "\\s*")).join("|")})`;
  const range = `${label}\\s*[-–—]\\s*${label}(?:\\s*[-–—:：])?`;
  const labels = [...content.matchAll(new RegExp(`${range}|${label}\\s*[-–—:：]`, "g"))];
  if (labels.length === 0) {
    return new Map(capacities.map((item) => [item.label, content]));
  }

  const size = (name: string) =>
    capacities.find((item) => item.label === name.replace(/\s/g, ""))?.gigabytes ?? NaN;
  labels.forEach((match, index) => {
    const from = size(match[1] ?? match[3]);
    const to = size(match[2] ?? match[3]);
    const value = content.slice(match.index + match[0].length, labels[index + 1]?.index);
    for (const item of capacities) {
      if (item.gigabytes >= from && item.gigabytes <= to) result.set(item.label, value.trim());
    }
  });
  return result;
}

const toNumber = (text?: string) => (text ? Number(text.replace(/,/g, "")) : undefined);

/**
 * The sequential speeds in MB/s of `7,000/3,900MB/s`, `500MB/s Read and 350MB/s Write` or
 * `read up to 5000MB/s, write up to 2600MB/s`. The unit is also written `MBs`, `MB s` or `MB`.
 */
export function readSpeeds(text = ""): { read_speed?: number; write_speed?: number } {
  const pair = text.match(/([\d,]+)\s*(?:MBs)?\/([\d,]+)\s*MB/);
  if (pair) return { read_speed: toNumber(pair[1]), write_speed: toNumber(pair[2]) };

  const speed = (name: string) =>
    text.match(new RegExp(`([\\d,]+)\\s*MB[/ ]?s\\s+${name}`, "i")) ??
    text.match(new RegExp(`${name}[^\\d]*([\\d,]+)\\s*MB`, "i"));
  return { read_speed: toNumber(speed("read")?.[1]), write_speed: toNumber(speed("write")?.[1]) };
}

/** The endurance in TB: `300TBW`, `80TB`, `1.6PBW` (1600, a decimal unit like the others). */
export function readEndurance(text?: string): number | undefined {
  const match = text?.match(/([\d.,]+)\s*(TB|PB)/);
  const value = toNumber(match?.[1]);
  return value && match?.[2] === "PB" ? Number((value * 1000).toFixed(3)) : value;
}
