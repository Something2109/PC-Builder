const COLORS: Record<string, string> = {
  WH: "White",
  WHITE: "White",
  white: "White",
  BK: "Black",
  BLACK: "Black",
  black: "Black",
};

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const collapse = (text: string) => text.replace(/\s+/g, " ").trim();

const removeEmptyParens = (text: string) => {
  let current = text;
  while (/\(\s*\)/.test(current)) {
    current = current.replace(/\(\s*\)/g, " ");
  }
  return current;
};

const isOnlyBrand = (text: string, brand: string) =>
  brand.length > 0 && text.toLowerCase() === brand.toLowerCase();

/**
 * The manufacturer part number behind a code name, or undefined when the source had none and the
 * code name only repeats the model (MSI, Kingston, most Asus pages...).
 */
export function partNumber(code?: string | null, brand?: string | null, part?: string) {
  const text = (code ?? "").trim();
  if (!text || /\s/.test(text) || !/\d/.test(text)) return undefined;
  switch (brand) {
    case "G.Skill":
      return text;
    case "Deepcool":
      return /^(R|DP)-/.test(text) ? text : undefined;
    case "Lian Li":
      return text;
    case "AMD":
      return /^(100-\d{9}[A-Z]*|[A-Z]{2}[A-Z0-9]{7,})$/.test(text) ? text : undefined;
    case "Gigabyte":
      return /^(GV|GZ|GB|GC|GP)-|^AI100E/.test(text)
        ? text.replace(/-REV-[\dX-]+$/, "")
        : undefined;
    case "Asus":
      // Only the graphics cards have a model code, told by its memory size
      return part === "graphic_card" && /-[OA]?\d+G(-|$)/.test(text)
        ? text.replace(/-MODEL$/, "")
        : undefined;
    default:
      return undefined;
  }
}

/** The name ending with the part number, unless it already holds it. */
const withPartNumber = (name: string, code?: string) =>
  !code || name.toLowerCase().includes(code.toLowerCase()) ? name : `${name} ${code}`;

/**
 * Brings a part name to the shared format: `Brand + line + model + variant + part number`.
 * Idempotent: applying it twice gives the same name.
 */
export function standardName(
  name: string,
  brand?: string | null,
  code?: string | null,
  part?: string
): string {
  const cleanBrand = collapse(brand ?? "");

  // Remove trademark/copyright marks (also when glued to a word) and empty parentheses.
  const base = collapse(removeEmptyParens(name.replace(/[®™©]|\((?:R|TM)\)/gi, "")));
  if (!base) return "";

  // Put the brand at the front as given, moving or rewriting any whole-word occurrence.
  let withBrand = base;
  if (cleanBrand) {
    const brandPattern = new RegExp(`(?<=^|\\s)${escapeRegex(cleanBrand)}(?=$|\\s)`, "gi");
    const rest = collapse(base.replace(brandPattern, " "));
    withBrand = rest ? `${cleanBrand} ${rest}` : cleanBrand;
  }

  // Remove whole words "Processor" / "Processors" (any case), empty parentheses left behind,
  // and trailing "APU"; keep the name with its brand if that would leave nothing or only the brand.
  const withoutProcessor = collapse(
    removeEmptyParens(withBrand.replace(/(?<![\p{L}\p{N}-])processors?(?![\p{L}\p{N}-])/giu, " "))
  );
  const withoutNoise = collapse(withoutProcessor.replace(/(?:^|\s)APU(?:\s+APU)*$/, ""));
  const cleaned = !withoutNoise || isOnlyBrand(withoutNoise, cleanBrand) ? withBrand : withoutNoise;

  // Normalize standalone color words separated by spaces, parentheses or slash, and trailing " / WHITE".
  const colored = cleaned
    .replace(/ \/ WHITE$/, " White")
    .replace(
      /(^|[\s(/])(WH|WHITE|white|BK|BLACK|black)(?=$|[\s)/])/g,
      (_, before: string, word: string) => `${before}${COLORS[word]}`
    );
  return withPartNumber(colored, partNumber(code, cleanBrand, part));
}

/**
 * The shared group name of a RAM kit whose name ends with its manufacturer part number, or null.
 * Only RAM uses variant grouping; the group name is the name without the ending ` <partNumber>`.
 */
export function variantGroup(
  part?: string | null,
  brand?: string | null,
  name?: string | null,
  code_name?: string | null
): string | null {
  if (part !== "ram") return null;
  const code = partNumber(code_name, collapse(brand ?? ""), part);
  if (!code) return null;

  const cleanName = collapse(name ?? "");
  const suffix = ` ${code}`;
  if (cleanName.length <= suffix.length) return null;
  if (cleanName.slice(-suffix.length).toLowerCase() !== suffix.toLowerCase()) return null;

  const group = cleanName.slice(0, -suffix.length).trim();
  return group || null;
}
