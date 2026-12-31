/** `Intel® Core™ i9-14900K Processor` without the trademark signs. */
export function plainName(text?: string): string | undefined {
  return text
    ?.replace(/[®™‡]|\((?:R|TM)\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The version alone, the highest of a list: `11.2/12` is `12`, `DirectX 12 Ultimate` is
 * `12 Ultimate`. A lone digit has lost its zero in the source: `3` is `3.0`, but DirectX is
 * really named `12`, and its feature level `12.2` is the one of `12 Ultimate`.
 */
export function apiVersion(text?: string): string | undefined {
  const versions = (text ?? "").match(/(?:ES )?\d+(?:\.\d+)?(?: Ultimate)?/g) ?? [];
  const value = (version: string) => Number(version.match(/[\d.]+/)?.[0]);
  const highest = [...versions].sort((a, b) => value(b) - value(a))[0];
  return highest?.replace(/^\d$/, "$&.0").replace(/^12\.2$/, "12 Ultimate");
}

/**
 * One name for each generation or product line, without brand, "Processors" or market tier:
 * `2nd Gen Intel Xeon Scalable Processors` is `2nd Generation Xeon Scalable`, `Intel Core i5
 * processors (14th gen)` is `14th Generation Core`, `Intel Xeon Processor E5 v3 Family` is
 * `Xeon E5 v3`, `Intel Atom Processor X Series` is `Atom`. "Legacy" is only a section of the site.
 */
export function seriesName(collection?: string): string | undefined {
  const name = collection
    ?.replace(/^(.*) \((\d+th) gen\)$/i, "$2 Generation $1")
    .replace(/\bGen\b/, "Generation")
    .replace(/^Legacy /, "")
    .replace(/\bIntel /, "")
    .replace(/ (?:Product )?Family$/, "")
    .replace(/(Gold|Silver) Processor Series$/, "$1")
    .replace(/\bCore m\b/, "Core M")
    .replace("Xeon CPU Max", "Xeon Max");
  return name
    ?.replace(/(?<=.) Processors?\b/gi, "")
    .replace(/-series$/i, " Series")
    .replace(/^Processor\b/, "Intel Processor")
    .replace(/^(\d+(?:st|nd|rd|th) Generation Core) i[3579]$/, "$1")
    .replace(/^(Atom|Celeron|Pentium|Xeon Phi) .+$/, "$1")
    .replace(/^Itanium 9\d00(?: Series)?$/, "Itanium");
}

/**
 * `UHD Graphics 770` for `Intel UHD Graphics 770`, `UHD Graphics for 10th Generation` for
 * `Intel UHD Graphics for 10th Gen Intel Processors`; plain `Intel Graphics` is a full name.
 */
export function graphicsName(text?: string): string | undefined {
  const name = plainName(text)
    ?.replace(/ eligible$/, "")
    .replace(/\bGen\b/, "Generation")
    .replace(/ graphics\b/, " Graphics")
    .replace(/ Processors?\b/g, "");
  return name === "Intel Graphics" ? name : name?.replace(/\bIntel /g, "").replace(/ Intel$/, "");
}

const FAMILIES = [
  /Core Ultra \d/,
  /Core 2 (?:Duo|Quad|Extreme|Solo)/,
  /Core (?:i[3579]|m[357]|\d\b|M\b|Duo|Solo)/,
  /Xeon (?:Bronze|Silver|Gold|Platinum|Phi|Max|E[357]\b|[DEW]\b)/,
  /Pentium (?:Gold|Silver|Extreme Edition|4 Extreme Edition|4-M|4|III-S|III|D|M)(?![\w-])/,
  /Celeron [DM]\b/,
  /Xeon|Pentium|Celeron|Atom|Itanium|Quark/,
];

/** The product line of a model: `Core i5`, `Xeon Gold`, `Core 2 Duo`, `Pentium 4`, `Atom`. */
export function familyName(model: string): string | undefined {
  const name = model
    .replace(/\b(?:Intel|Processor|CPU|supporting HT Technology)\b/gi, "")
    .replace(/\s+/g, " ")
    .replace(/(?<=[4I]) - (?=[MS]\b)/, "-")
    .replace(/Core2/, "Core 2")
    // `Xeon w7-2495X` is a Xeon W
    .replace(/Xeon w\d/, "Xeon W");
  for (const pattern of FAMILIES) {
    const family = name.match(pattern)?.[0];
    if (family) return family;
  }
  // `Intel Processor N97` has no other brand
  return /^Intel Processor /.test(model) ? "Intel Processor" : undefined;
}
