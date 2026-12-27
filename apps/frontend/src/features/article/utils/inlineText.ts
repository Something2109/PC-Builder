/** An address of this site or of another one, and never a script. */
export const isSafeHref = (href: string) =>
  !/\s/.test(href) && /^(https?:\/\/[^/]|mailto:.|\/(?![/\\])|#)/i.test(href);

/** Replaces the text between two places, and then selects a part of the new text. */
export type Edit = { from: number; to: number; insert: string; select: [number, number] };

/** Puts a mark on both sides of the selection, such as `**`, or takes it away. */
export function toggleMark(mark: string, text: string, start: number, end: number): Edit {
  // The marks only work next to a word
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;
  const selected = text.slice(start, end);
  const size = mark.length;

  if (selected.length > 2 * size && selected.startsWith(mark) && selected.endsWith(mark)) {
    const insert = selected.slice(size, -size);
    return { from: start, to: end, insert, select: [start, start + insert.length] };
  }
  if (selected && text.slice(0, start).endsWith(mark) && text.startsWith(mark, end)) {
    const select: Edit["select"] = [start - size, end - size];
    return { from: start - size, to: end + size, insert: selected, select };
  }
  return {
    from: start,
    to: end,
    insert: mark + selected + mark,
    select: [start + size, end + size],
  };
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
