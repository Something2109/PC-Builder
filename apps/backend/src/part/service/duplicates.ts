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

/** The name without its brand, which the sources write at the start, in the middle or not at all. */
const nameKey = ({ name, brand }: Identity) => {
  const own = compact(brand);
  const words = name.split(/[\s®™]+/).filter((word) => !/^processor$/i.test(word));
  const rest = words.filter((word) => !own || compact(word) !== own);
  return compact((rest.length > 0 ? rest : words).join(" "));
};

const sameBrand = (a: Identity, b: Identity) =>
  !a.brand || !b.brand || compact(a.brand) === compact(b.brand);

const add = <V>(map: Map<string, V[]>, key: string, value: V) =>
  map.set(key, [...(map.get(key) ?? []), value]);

export type Duplicate<T> = {
  of: T;
  reason: "code name" | "name" | "url";
  /** The stored part is another product, but the code name can only be used once. */
  isOther?: true;
};

/**
 * Finds the part that is already stored for a new one, even if it was entered with another code
 * name. Two parts of the import can share a name or a page (the capacities of a
 * drive), so these only count against the parts that the import does not hold. A page of a single
 * part tells which one a stored part is, even if it has the code name of another.
 */
export class DuplicateFinder<T extends Identity> {
  private readonly codes = new Map<string, T[]>();
  private readonly names = new Map<string, T[]>();
  private readonly urls = new Map<string, T>();
  private readonly imported = new Map<string, Identity[]>();
  private readonly importedNames = new Set<string>();
  /** The part of each page, undefined for a page of several. */
  private readonly pages = new Map<string, Identity | undefined>();

  constructor(imports: Identity[]) {
    for (const part of imports) {
      add(this.imported, compact(part.code_name), part);
      this.importedNames.add(`${part.part}|${compact(part.brand)}|${nameKey(part)}`);
      const key = keyOfUrl(part.url);
      if (key) this.pages.set(key, this.pages.has(key) ? undefined : part);
    }
  }

  /** Whether the page of the stored part is not the one of another part of the import. */
  private canBe(stored: T, part: Identity) {
    const owner = this.pages.get(keyOfUrl(stored.url));
    return !owner || compact(owner.code_name) === compact(part.code_name);
  }

  /** Add a stored part. */
  add(stored: T) {
    const code = compact(stored.code_name);
    if (code) add(this.codes, code, stored);
    const own = code && this.imported.get(code)?.find((part) => sameBrand(part, stored));
    if (own) {
      // With the code name of one part of the import and the name of another, it can be either
      const name = nameKey(stored);
      const isOther =
        name !== nameKey(own) &&
        this.importedNames.has(`${stored.part}|${compact(own.brand)}|${name}`);
      if (isOther) add(this.names, `${stored.part}|${name}`, stored);
      return;
    }

    for (const key of new Set([nameKey(stored), code])) {
      if (!key) continue;
      add(this.names, `${stored.part}|${key}`, stored);
    }
    const url = keyOfUrl(stored.url);
    if (url) this.urls.set(url, stored);
  }

  find(part: Identity): Duplicate<T> | undefined {
    const code = compact(part.code_name);
    // The database refuses the very same code name, whatever the brand
    const exact = part.code_name?.toLowerCase();
    const sameCode = (this.codes.get(code) ?? []).filter(
      (stored) => sameBrand(stored, part) || stored.code_name?.toLowerCase() === exact
    );
    const own = sameCode.find((stored) => this.canBe(stored, part));
    if (code && own) return { of: own, reason: "code name" };

    for (const key of [nameKey(part), code]) {
      // Different brands do use the same name
      const sameName = this.names
        .get(`${part.part}|${key}`)
        ?.find((stored) => sameBrand(stored, part) && this.canBe(stored, part));
      if (key && sameName) return { of: sameName, reason: "name" };
    }

    const url = keyOfUrl(part.url);
    const sameUrl = this.urls.get(url);
    if (url && sameUrl && this.pages.get(url)) return { of: sameUrl, reason: "url" };

    const taken = sameCode.find((stored) => stored.code_name?.toLowerCase() === exact);
    return code && taken ? { of: taken, reason: "code name", isOther: true } : undefined;
  }
}
