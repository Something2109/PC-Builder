import { Products } from "@pc-builder/shared/part";

/** What tells whether two parts are the same product. */
export type Identity = {
  part: Products | string;
  name: string;
  code_name?: string | null;
  brand?: string | null;
  url?: string | null;
};

/** `Core™ i5-12400F` and `core i5 12400f` are the same; `GA-7VTXH+` and `GA-7VTXH` are not. */
const compact = (text?: string | null) =>
  (text ?? "")
    .replace(/[®™©]|\((?:tm|r)\)/gi, "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\+/g, "plus")
    .replace(/[^\p{L}\p{N}]/gu, "");

const keyOfUrl = (url?: string | null) =>
  (url ?? "")
    .toLowerCase()
    .replace(/^https?:\/\/(?:www\.)?/, "")
    .replace(/\/+$/, "");

/** The name without its brand, which only some sources write. */
const nameKey = ({ name, brand }: Identity) => {
  const words = name.replace(/\bprocessor\b/gi, " ");
  const key = compact(words);
  const prefix = compact(brand);
  return prefix && key.startsWith(prefix) && key !== prefix ? key.slice(prefix.length) : key;
};

export type Duplicate<T> = { of: T; reason: "code name" | "name" | "url" };

/**
 * Finds the part that is already stored for a new one, even if it was entered with another code
 * name. Two parts of the import can share a name or a page (two sockets of a processor, the
 * capacities of a drive), so these only count against the parts that the import does not hold.
 */
export class DuplicateFinder<T extends Identity> {
  private readonly codes = new Map<string, T>();
  private readonly names = new Map<string, T[]>();
  private readonly urls = new Map<string, T>();
  private readonly imported: Set<string>;
  private readonly sharedUrls = new Set<string>();

  constructor(imports: Identity[]) {
    this.imported = new Set(imports.map(({ code_name }) => compact(code_name)));
    const seen = new Set<string>();
    for (const { url } of imports) {
      const key = keyOfUrl(url);
      if (seen.has(key)) this.sharedUrls.add(key);
      seen.add(key);
    }
  }

  /** Add a stored part. */
  add(stored: T) {
    const code = compact(stored.code_name);
    if (code) this.codes.set(code, stored);
    if (code && this.imported.has(code)) return;

    for (const key of new Set([nameKey(stored), code])) {
      if (!key) continue;
      const id = `${stored.part}|${key}`;
      this.names.set(id, [...(this.names.get(id) ?? []), stored]);
    }
    const url = keyOfUrl(stored.url);
    if (url) this.urls.set(url, stored);
  }

  find(part: Identity): Duplicate<T> | undefined {
    const code = compact(part.code_name);
    const sameCode = this.codes.get(code);
    if (code && sameCode) return { of: sameCode, reason: "code name" };

    const brand = compact(part.brand);
    for (const key of [nameKey(part), code]) {
      // Different brands do use the same name
      const sameName = this.names
        .get(`${part.part}|${key}`)
        ?.find((stored) => !stored.brand || !brand || compact(stored.brand) === brand);
      if (key && sameName) return { of: sameName, reason: "name" };
    }

    const url = keyOfUrl(part.url);
    const sameUrl = this.urls.get(url);
    if (url && sameUrl && !this.sharedUrls.has(url)) return { of: sameUrl, reason: "url" };
    return undefined;
  }
}
