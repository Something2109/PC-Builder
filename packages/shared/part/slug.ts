/** The longest slug the database stores. */
const MAX_LENGTH = 255;

const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[®™©]|\((?:tm|r)\)/g, "")
    .replace(/\+/g, " plus ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Generates a readable slug from the name of a part.
 * Everything that can tell two parts apart stays: the capacity, the clock, the edition...
 * Only the trademarks and the word "processor" are left out.
 * Examples:
 *   - 'Intel® Core™ i5-12400F Processor' -> 'intel-core-i5-12400f'
 *   - 'AMD Ryzen 5 PRO 8645HS' -> 'amd-ryzen-5-pro-8645hs'
 *   - 'GeForce RTX 3080 (12GB)' -> 'geforce-rtx-3080-12gb'
 */
export function generateSlug(name: string): string {
  if (!name) return "";
  // A name can be nothing but the word itself
  return (slugify(name.replace(/\bprocessor\b/gi, " ")) || slugify(name)).slice(0, MAX_LENGTH);
}

/**
 * Generates a slug that no other part uses. The parts with the very same name are told apart by
 * what their code name adds to it, by their brand, and by a number as the last resort.
 * Example: 'Intel Core i5-3230M' with 'i5-3230M (BGA1023)' -> 'intel-core-i5-3230m-bga1023'
 * @param isTaken Whether another part already uses the slug.
 */
export async function generateUniqueSlug(
  { name, code_name, brand }: { name: string; code_name?: string | null; brand?: string | null },
  isTaken: (slug: string) => Promise<boolean>
): Promise<string> {
  const base = generateSlug(name);
  if (base && !(await isTaken(base))) return base;

  const words = base.split("-");
  const addedBy = (text?: string | null) =>
    slugify(text ?? "")
      .split("-")
      .filter((word) => word && !words.includes(word));
  const fromCode = addedBy(code_name);
  const added = fromCode.length > 0 ? fromCode : addedBy(brand);
  const append = (...suffix: string[]) => {
    const end = suffix.join("-");
    return [base.slice(0, MAX_LENGTH - end.length - 1), end].filter(Boolean).join("-");
  };

  const detailed = added.length > 0 ? append(...added) : base;
  if (detailed && detailed !== base && !(await isTaken(detailed))) return detailed;
  for (let index = 2; ; index++) {
    const numbered = append(...added, `${index}`);
    if (!(await isTaken(numbered))) return numbered;
  }
}
