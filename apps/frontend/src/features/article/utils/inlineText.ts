/**
 * The marks in the text of a paragraph, a small part of Markdown: `**bold**` and
 * `[text](address)`. A backslash before a mark shows it as it is written.
 */
export type Inline = string | { bold: Inline[] } | { href: string; text: Inline[] };

const MARKS = new RegExp(
  [
    /\\([*[])/,
    // No space inside of the marks: "2 ** 3 ** 4" is not bold
    /\*\*(?=\S)((?:\\[^]|[^\\])+?)(?<=\S)\*\*/,
    // An address can hold a pair of parentheses
    /\[((?:\\[^]|[^\\[\]])+)\]\(((?:[^\s()]|\([^\s()]*\))+)\)/,
  ]
    .map(({ source }) => source)
    .join("|"),
  "g"
);

/** An address of this site or of another one, and never a script. */
export const isSafeHref = (href: string) =>
  !/\s/.test(href) && /^(https?:\/\/[^/]|mailto:.|\/(?![/\\])|#)/i.test(href);

export function parseInline(text: string): Inline[] {
  const parts: Inline[] = [];
  const add = (part: Inline) => {
    const last = parts.length - 1;
    if (part === "") return;
    if (typeof part === "string" && typeof parts[last] === "string") parts[last] += part;
    else parts.push(part);
  };

  let end = 0;
  for (const match of text.matchAll(MARKS)) {
    const [whole, escaped, bold, label, href] = match;
    add(text.slice(end, match.index));
    end = match.index + whole.length;

    if (escaped) add(escaped);
    else if (bold) add({ bold: parseInline(bold) });
    else if (isSafeHref(href)) add({ href, text: parseInline(label) });
    else add(whole);
  }
  add(text.slice(end));

  return parts;
}

/** Replaces the text between two places, and then selects a part of the new text. */
export type Edit = { from: number; to: number; insert: string; select: [number, number] };

const BOLD = "**";

/** Makes the selection bold, or takes its marks away. */
export function toggleBold(text: string, start: number, end: number): Edit {
  // The marks only work next to a word
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;
  const selected = text.slice(start, end);

  if (selected.length > 4 && selected.startsWith(BOLD) && selected.endsWith(BOLD)) {
    const insert = selected.slice(2, -2);
    return { from: start, to: end, insert, select: [start, start + insert.length] };
  }
  if (selected && text.slice(0, start).endsWith(BOLD) && text.startsWith(BOLD, end)) {
    return { from: start - 2, to: end + 2, insert: selected, select: [start - 2, end - 2] };
  }
  return { from: start, to: end, insert: BOLD + selected + BOLD, select: [start + 2, end + 2] };
}

/** Links the selection. Without an address, it selects what is left to write. */
export function linkTo(text: string, start: number, end: number, href?: string): Edit {
  const label = text.slice(start, end);
  const address = href?.replaceAll("(", "%28").replaceAll(")", "%29") ?? "https://";
  const insert = `[${label}](${address})`;
  const at = start + label.length + 3;

  let select: Edit["select"] = [at, at + address.length];
  if (href) select = [start + insert.length, start + insert.length];
  else if (!label) select = [start + 1, start + 1];
  return { from: start, to: end, insert, select };
}
