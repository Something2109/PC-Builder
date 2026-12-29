import { Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { LineRule, productLine } from "../core/series";
import { coolerSockets } from "../core/values";

const GENERIC_SLUGS = new Set([
  "hydro-cooling",
  "dual-towers",
  "single-tower-cooling",
  "low-profile",
  "system-fan",
  "pc-cases",
  "ram-cooler",
  "ssd-cooler",
]);

const UPPER_SLUGS = new Set(["axp", "si", "hr", "ta", "aro", "ty", "tr"]);

const COOLER_LINES: readonly LineRule[] = [
  [/\bPeerless\s+Assassin\b/i, "Peerless Assassin"],
  [/\bPhantom\s+Spirit\b/i, "Phantom Spirit"],
  [/\bTRUE\s+Spirit\b/i, "TRUE Spirit"],
  [/\bSilver\s*Arrow\b/i, "Silver Arrow"],
  [/\bSilver\s+Soul\b/i, "Silver Soul"],
  [/\bFrost\s+Commander\b/i, "Frost Commander"],
  [/\bFrost\s+Spirit\b/i, "Frost Spirit"],
  [/\bFrost\s+Tower\b/i, "Frost Tower"],
  [/\bFrost\s+Vortex\b/i, "Frost Vortex"],
  [/\bRoyal\s+Pretor\b/i, "Royal Pretor"],
  [/\bRoyal\s+Knight\b/i, "Royal Knight"],
  [/\bBurst\s+Assassin\b/i, "Burst Assassin"],
  [/\bAssassin\s+Classic\b/i, "Assassin Classic"],
  [/\bAssassin\s+Spirit\b/i, "Assassin Spirit"],
  [/\bAssassin\s+King\b/i, "Assassin King"],
  [/\bAssassin\s+X\b/i, "Assassin X"],
  [/\bMacho(?=[-\s\d]|$)/i, "Macho"],
  [/\bVenomousX?\b/i, "Venomous"],
  [/\bUltra(?=[-\s\d]|$)/i, "Ultra"],
  [/\bAXP(?=[-\s\d]|$)/i, "AXP"],
  [/\bSI(?=[-\s\d]|$)/i, "SI"],
  [/\bHR(?=[-\s\d]|$)/i, "HR"],
  [/\bTA(?=[-\s\d]|$)/i, "TA"],
  [/\bARO(?=[-\s\d]|$)/i, "ARO"],
];

function formatSlug(raw: string): string {
  const slug = raw.replace(/^(?:fan|case|power-suppo?ly)-/, "").replace(/-series$/, "");
  if (slug === "true-spirit") return "TRUE Spirit";
  if (UPPER_SLUGS.has(slug)) return slug.toUpperCase();
  if (/^tl(?:-|$)/.test(slug) || /^[a-z]\d{2}$/.test(slug) || /^[a-z]{2}$/.test(slug)) {
    return slug.toUpperCase();
  }
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** The broad product line from the Category slugs, falling back to cooler model names. */
export function thermalrightSeries(
  category: string | undefined,
  model: string,
  product?: Products
): string | undefined {
  const slug = (category ?? "")
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .find((part) => part && !GENERIC_SLUGS.has(part) && !part.endsWith("archive"));
  // The coolers with a screen are one line, the word before it is the model of the screen
  if (slug?.endsWith("-vision")) return "Vision";
  if (slug) return formatSlug(slug);
  // The AIOs of the archive only name their line in the model
  if (/\bFrozen Notte\b/i.test(model)) return "Frozen Notte";
  return product === Products.COOLER ? productLine(model, COOLER_LINES) : undefined;
}

/** The website has no part numbers: the model with its color is the only name of a product. */
export function basics(record: RecordReader, product?: Products) {
  const model = record.text("Model") ?? "";
  const category = record.text("Category");
  // The texts under the specification, and what has no column
  record.ignore(/^(?:Fan(?: \d)? - )?(?:Intro|Q|A|Question|Answer|FAQ|Remark|Note)$|\?$/i);
  record.ignore(/(?:Warranty|Weight.*|Colou?r|Materials?|Ampere|Life Expectancy)$/i);
  record.ignore(/(?:Screen (?:Size|Resolution)|(?:LCD|Digital).* Connector)$/i, /^Filter /);
  return {
    name: `Thermalright ${model}`,
    code_name: model,
    series: thermalrightSeries(category, model, product),
    url: record.text("url"),
    image_url: record.text("img"),
  };
}

type Size = { length?: number; width?: number; height?: number };

const NAMES = { L: "length", D: "length", W: "width", H: "height" } as const;

/**
 * `L153 mm x W140 mm x H166 mm`, `W94.8 mm x D70 mm x H77 mm` or
 * `Length 147mm x Width 123mm x Height 160mm`, by the letters.
 */
export function size(text?: string): Size {
  const sides = [...(text ?? "").matchAll(/\b([LWDH])[a-z]*\s*(\d+(?:\.\d+)?)/gi)];
  const result: Size = {};
  for (const [, letter, value] of sides) {
    result[NAMES[letter.toUpperCase() as keyof typeof NAMES]] ??= Number(value);
  }
  return result.length && result.width && result.height ? result : {};
}

/** `115X/1200/2011/-3/2066`: the mount of the 2011 is the one of the 2011-3. */
export const sockets = (record: RecordReader) => {
  // Many pages lost the plus signs: `AM2/AM2 /AM3/AM3 ` is AM2, AM2+, AM3 and AM3+
  const seen = new Set<string>();
  const amd = record.text("AMD")?.replace(/\b(?:AM[23]|FM2)\b(?!\+)/g, (socket) => {
    if (!seen.has(socket)) return (seen.add(socket), socket);
    return `${socket}+`;
  });
  return coolerSockets(`${record.text("Intel") ?? ""} , ${amd ?? ""}`).map((socket) => ({
    socket,
  }));
};

/** `3 PIN 5V`, `5V/3Pin` or the older `4 PIN 12V`, for the pump or for a fan. */
export function lights(record: RecordReader, prefix = "") {
  const text = record.text(
    ...["ARGB Connector", "ARGB Port", "RGB Connector", "RGB Port"].map((name) => prefix + name)
  );
  if (/5\s*V/i.test(text ?? "")) return "3 pin 5V Addressable RGB" as const;
  return /12\s*V/i.test(text ?? "") ? ("4 pin 12V RGB" as const) : undefined;
}
