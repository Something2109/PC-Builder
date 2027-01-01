import { partNumber } from "../part/name";
import { Name as Products } from "../part/product";

/** A part of the catalog, as the matcher needs it. */
export type CatalogPart = {
  id: string;
  name: string;
  code_name?: string | null;
  brand?: string | null;
};

export type MatchCandidate<P extends CatalogPart = CatalogPart> = {
  part: P;
  /** How much of the part is named by the shop, from 0 to 1. */
  score: number;
};

export type MatchResult<P extends CatalogPart = CatalogPart> = {
  /** The part, only when there is no doubt. */
  match: P | null;
  /** The parts to choose from, the closest first. */
  candidates: MatchCandidate<P>[];
};

const MAX_CANDIDATES = 5;
const MIN_SCORE = 0.6;
/** No word of a name is made of more pieces: `f56400j3239g16gx2` has 9. */
const MAX_PIECES = 12;

const words = (text: string) => new Set(text.trim().split(/\s+/));

/** Words that only say what a product is: they are neither needed nor telling. */
const GENERIC = words(`
  processor cpu bo vi xu ly geforce radeon nvidia graphics graphic card vga man hinh do hoa
  mainboard motherboard mach chu main ram memory desktop pc bo nho trong kit
  nvme solid state drive o cung the ran gan
  psu power supply nguon may tinh case vo thung chassis tower tan nhiet nuoc khi cooler aio
  chinh hang new moi box tray gddr5 gddr5x gddr6 gddr6x gddr7 socket series
`);

/** Words that make another product, or another offer, wherever they are in the name. */
const VARIANT = words(`
  white black silver pink red blue green grey gray gold purple ice snow
  reverse wood oc ti super xt xtx gre pro plus max lite evo mini slim extreme elite edition limited
  ii iii iv v2 v3 v4 v5 wifi ax argb rgb lcd d4 d5
  csm oem mobile
  gundam
  cu used renew refurbished second 2nd combo laptop notebook sodimm
`);

/** Generic for a fan, but `3 fan` tells one graphic card from another. */
const FAN_WORDS = words("quat fan uni blade canh single");
/** The name and the code of these tell different things, as `Edge Platinum` and `EG1000`. */
const SPLIT_NAMES = new Set<string>([Products.PSU, Products.CASE]);
const PSU_WORDS = words("80plus full modular");
const GRADES = words("bronze silver gold platinum titanium");

/** Products sold in several capacities under the same name. */
const WITH_CAPACITY = new Set<string>([
  Products.GPU,
  Products.GRAPHIC_CARD,
  Products.RAM,
  Products.SSD,
  Products.HDD,
]);

/** Words that give the brand away when a shop leaves it out. */
const BRAND_HINTS: Record<string, string[]> = {
  amd: ["ryzen", "athlon", "threadripper", "epyc"],
  asus: ["rog"],
  gigabyte: ["aorus"],
  intel: ["core", "xeon", "pentium", "celeron"],
};

const REVISION = /\(?\brev(?:ision)?[\s.-]*(\d+)[.\s]?([\dx])\)?/i;

function clean(text: string): string {
  return (
    text
      .replace(/[™®©]|\((?:tm|r)\)/gi, " ")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/đ/g, "d")
      .replace(/\bg\.\s?skill\b/g, "gskill")
      // Also when it is glued to the word before: `NguồnLIAN LI`
      .replace(/lian[\s-]li\b/g, " lianli")
      .replace(/\bgalahad\b/g, "ga")
      .replace(/\bgaii\b/g, "ga ii")
      .replace(/\binfinity\b/g, "inf")
      .replace(/\bwi-fi/g, "wifi")
      .replace(/\bm\.2\b/g, "nvme")
      .replace(/\bmau (trang|den)\b/g, "$1")
      .replace(/\btrang\b/g, "white")
      .replace(/\bden\b/g, "black")
      .replace(/\bmat go\b/g, "wood")
      .replace(/\bwh\b/g, "white")
      .replace(/\bbk\b/g, "black")
      // A box of fans: `3 in 1`, `3 Pack` or `bộ 3`.
      .replace(
        /\b(\d)\s?in\s?1\b|\b(?:bo\s)?(\d)[\s-]?(?:pack|pcs)\b|\b(?:pack|bo)\s(\d)\b/g,
        "$1$2$3pack"
      )
      // 8GB and 8G are the same, also in 8GBx2.
      .replace(/(\d)\s?gb(?![a-wyz])/g, "$1g")
      .replace(/(\d)\s+tb\b/g, "$1tb")
  );
}

/** The size of the tower is no part of the name, and the shops have their own names for some. */
const cleanCase = (text: string) =>
  text
    .replace(/\b(?:mini|mid|full)[\s-]?tower\b/g, "tower")
    .replace(/\bo11d\b/g, "o11 dynamic")
    .replace(/\bo11 dynamic vision\b/g, "o11 vision")
    .replace(/\blan(?=\d{3})/g, "lancool ")
    .replace(/\blancool 3(?= rgb| mesh)/g, "lancool iii")
    // These two only exist with the mesh
    .replace(/\blancool (iii|216)( rgb)? mesh\b/g, "lancool $1$2");

/** What only the names of one product need. */
function cleanFor(product: string, text: string): string {
  if (product === Products.FAN) {
    // `TL-S12 X3` and `(3 Fan)` are boxes too
    return clean(
      text
        .replace(/\bx([2-9])\b|\b([2-9])\s*(?:fans?|quạt)\b/gi, "$1$2 pack")
        .replace(/\b(?:pack|bộ)\s(\d)c\b/gi, "$1 pack")
        // The boxes of three have one
        .replace(/triple(?:\s*pack)?(?:\s*with controller)?\b/gi, " 3 pack")
        .replace(/\bsingle\s*pack\b/gi, "single")
        .replace(/\breversed\b|ngược|đảo chiều/gi, "reverse")
    );
  }
  if (product === Products.AIO) {
    // The letters of the fans of the HydroShift
    return clean(text)
      .replace(/\b(360)\s?s?\s?non[\s-]rgb\b/g, "$1s")
      .replace(/\b(360)\s?rgb\b/g, "$1r")
      .replace(/\b(360)\stl\b/g, "$1tl");
  }
  if (product === Products.CASE) return cleanCase(clean(text));
  if (product !== Products.PSU) return clean(text);
  return (
    clean(text)
      // The grade comes first, so that its label tells that it only describes
      .replace(
        /\b80\s?(?:plus|\+)(?:\s?(bronze|silver|gold|platinum|titanium))?/g,
        (_, grade?: string) => ` ${grade ?? ""} 80plus `
      )
      // Not the W of the white ones, as in `TP-850-W`
      .replace(/(\d{3,4})\s?w\b/g, "$1watt")
      .replace(/\bl-shape\b/g, " ")
      // Not the third version of the part
      .replace(/\batx v(?=\d)/g, "atx ")
      // Some shops put it before the models of Thermalright
      .replace(/\btr-/g, "")
  );
}

const toWords = (text: string) => text.split(/[^a-z0-9]+/).filter(Boolean);

/** `rtx4060ti` is `rtx 4060 ti`: shops put the spaces where they like. */
const toPieces = (word: string) => word.match(/[a-z]+|\d+/g) ?? [];
const toKey = (word: string) => toPieces(word).join(" ");

function takeRevision(text: string): { text: string; revision?: string } {
  const found = REVISION.exec(text);
  if (!found) return { text };
  return { text: text.replace(REVISION, " "), revision: `${found[1]}.${found[2]}`.toLowerCase() };
}

/** `1.x` stands for every `1.` revision. */
const sameRevision = (a: string, b: string) =>
  a === b || (a.split(".")[0] === b.split(".")[0] && (a.endsWith("x") || b.endsWith("x")));

const brandKey = (brand: string) => toWords(clean(brand)).join("");

/** A code only one product has, as `F5-6000J3038F16GX2-TZ5NR`, not a name with dashes. */
const isOrderCode = (code: string) =>
  !/\s/.test(code) &&
  code
    .split("-")
    .some((part) => part.length >= 8 && /\d/.test(part) && !/^(rtx|gtx|rx)\d/i.test(part));

type Entry<P> = {
  part: P;
  brand: string;
  revision?: string;
  /** The ways to name the part. All the words of one have to be there. */
  names: string[][];
  code?: string[];
};

type Listing = {
  /** Which word each piece is in. */
  wordOf: number[];
  words: string[];
  /** The words joined by dashes have the same group. */
  groups: number[];
  /** The first word of the description, after the name. */
  tail: number;
  /** Where each run of pieces starts. */
  runs: Map<string, [start: number, length: number][]>;
  revision?: string;
};

function readListing(product: string, name: string): Listing {
  const { text, revision } = takeRevision(name);
  const cleaned = cleanFor(product, text);
  const split = cleaned.search(/[([|,/]| - /);
  const head = split > 0 ? cleaned.slice(0, split) : cleaned;

  const listing: Listing = {
    wordOf: [],
    words: [],
    groups: [],
    tail: toWords(head).length,
    runs: new Map(),
    revision,
  };
  const pieces: string[] = [];
  cleaned.split(/[^a-z0-9-]+/).forEach((group, index) => {
    for (const word of toWords(group)) {
      for (const piece of toPieces(word)) {
        pieces.push(piece);
        listing.wordOf.push(listing.words.length);
      }
      listing.words.push(word);
      listing.groups.push(index);
    }
  });

  for (let start = 0; start < pieces.length; start++) {
    let run = "";
    for (let length = 1; length <= MAX_PIECES && start + length <= pieces.length; length++) {
      run += (run && " ") + pieces[start + length - 1];
      const places = listing.runs.get(run);
      if (places) places.push([start, length]);
      else listing.runs.set(run, [[start, length]]);
    }
  }

  return listing;
}

/**
 * Finds the parts that shops sell.
 *
 * A wrong price is worse than a missing one, so a part is only matched when the shop names all
 * of it and every other word of the name is known not to matter. Else a person has to choose.
 */
export class PartMatcher<P extends CatalogPart = CatalogPart> {
  private readonly entries: Entry<P>[];
  private readonly brands: Set<string>;
  /** The entries that have a word. */
  private readonly index = new Map<string, Set<number>>();

  /** @param parts Every part of the product. */
  constructor(
    private readonly product: string,
    parts: P[]
  ) {
    this.brands = new Set(parts.flatMap(({ brand }) => (brand ? [brandKey(brand)] : [])));
    this.entries = parts.map((part) => this.toEntry(part));

    this.entries.forEach(({ names, code }, id) => {
      for (const key of [...names.flat(), ...(code ?? [])]) {
        const ids = this.index.get(key);
        if (ids) ids.add(id);
        else this.index.set(key, new Set([id]));
      }
    });
  }

  match(name: string): MatchResult<P> {
    const listing = readListing(this.product, name);
    const brands = this.findBrands(listing);

    const possible = new Set<number>();
    for (const run of listing.runs.keys()) {
      this.index.get(run)?.forEach((id) => possible.add(id));
    }

    const sure: P[] = [];
    /** The parts whose code is in the name. */
    const coded: P[] = [];
    const candidates: MatchCandidate<P>[] = [];
    for (const id of possible) {
      const entry = this.entries[id];
      if (brands.size && !brands.has(entry.brand)) continue;
      if (listing.revision && entry.revision && !sameRevision(listing.revision, entry.revision)) {
        continue;
      }

      const score = this.score(entry, listing);
      if (score < MIN_SCORE) continue;
      candidates.push({ part: entry.part, score });
      const code = entry.code ?? entry.names[1];
      if (code?.every((key) => listing.runs.has(key))) coded.push(entry.part);
      if (score === 1 && this.isSure(entry, listing, brands)) sure.push(entry.part);
    }

    candidates.sort(
      (a, b) =>
        b.score - a.score ||
        a.part.name.length - b.part.name.length ||
        a.part.name.localeCompare(b.part.name, "en", { numeric: true })
    );
    // `Reverse (12TLLCD3W)` has the name of one part and the code of another
    const isContradicted =
      this.product === Products.FAN &&
      sure.length === 1 &&
      coded.length > 0 &&
      !coded.includes(sure[0]);
    const only = sure.length === 1 && !isContradicted ? sure[0] : null;
    if (sure.length > 1) {
      // The choice is between these ones, the others are only close.
      const kept = new Set(sure);
      return { match: null, candidates: candidates.filter(({ part }) => kept.has(part)) };
    }
    return { match: only, candidates: candidates.slice(0, MAX_CANDIDATES) };
  }

  private toEntry(part: P): Entry<P> {
    const brand = part.brand ? brandKey(part.brand) : "";
    // The name ends with the part number, which shops mostly leave out: the code tells it apart
    const number = partNumber(part.code_name, part.brand, this.product);
    const ending = number ? ` ${number}` : "";
    const named =
      ending && part.name.endsWith(ending) ? part.name.slice(0, -ending.length) : part.name;
    const { text, revision } = takeRevision(named);
    const code = (part.code_name ?? "").replace(/-MODEL$/, "").replace(/-REV-\w+$/i, "");

    const toNeeded = (name: string) => [
      ...new Set(
        toWords(cleanFor(this.product, name))
          .filter((word) => !this.isIgnored(word))
          .map(toKey)
      ),
    ];
    const names = [toNeeded(text)];
    const order = isOrderCode(code);
    if (code && !order) names.push(toNeeded(code));

    return {
      part,
      brand,
      revision,
      // One short word, as the 845 of a processor, says too little.
      names: names.filter((keys) => keys.length > 1 || (keys[0]?.length ?? 0) >= 5),
      code: order ? [...new Set(toWords(cleanFor(this.product, code)).map(toKey))] : undefined,
    };
  }

  private isIgnored(word: string): boolean {
    if (this.product === Products.CPU && word === "core") return true;
    // A graphic card with a slot for an SSD is another one.
    if (this.product === Products.SSD && word === "ssd") return true;
    if (this.product === Products.FAN && FAN_WORDS.has(word)) return true;
    if (this.product === Products.AIO && word === "fan") return true;
    if (this.product === Products.PSU && word === "series") return true;
    return GENERIC.has(word) || this.brands.has(word);
  }

  private findBrands({ words: found }: Listing): Set<string> {
    const named = new Set(found.filter((word) => this.brands.has(word)));
    if (named.size) return named;

    return new Set(
      [...this.brands].filter((brand) => BRAND_HINTS[brand]?.some((hint) => found.includes(hint)))
    );
  }

  private score({ names, code }: Entry<P>, { runs }: Listing): number {
    // The longer a word, the more it tells.
    const share = (keys: string[]) => {
      const total = keys.reduce((sum, key) => sum + key.length, 0);
      const found = keys.reduce((sum, key) => sum + (runs.has(key) ? key.length : 0), 0);
      return total ? found / total : 0;
    };

    return Math.max(0, ...names.map(share), ...(code ? [share(code)] : []));
  }

  private isSure(entry: Entry<P>, listing: Listing, brands: Set<string>): boolean {
    // The first revision is often left out, a later one is another product.
    if (listing.revision && !entry.revision && !sameRevision(listing.revision, "1.0")) return false;

    const isNamed = (keys: string[]) => keys.every((key) => listing.runs.has(key));

    if (entry.code && isNamed(entry.code)) {
      const claimed = this.claim([entry.code], listing);
      // The words of the name are explained too, although they are not needed.
      const explained = this.claim([entry.code, ...entry.names], listing);
      return (
        !this.isPartOfLonger(claimed, listing) &&
        // `GP-UD1000GM PG5` is not the `GP-UD1000GM`.
        listing.words.every(
          (_, i) =>
            claimed[i - 1] !== "all" ||
            explained[i] === "all" ||
            i >= listing.tail ||
            !this.isTelling(i, listing)
        ) &&
        listing.words.every((word, i) => explained[i] === "all" || !VARIANT.has(word))
      );
    }

    if (!brands.size || this.hasOtherGrade(entry, listing)) return false;
    // The code and the name explain each other
    const own = new Set(entry.names.flat().flatMap((key) => key.split(" ")));
    const isOwn = (word: string) =>
      SPLIT_NAMES.has(this.product) && toPieces(word).every((piece) => own.has(piece));
    return entry.names.some((keys) => {
      if (!isNamed(keys)) return false;
      const claimed = this.claim([keys], listing);
      // `850W TP-850` says the power twice
      const numbers = new Set(keys.flatMap((key) => key.split(" ")));
      const isPower = (word: string) =>
        this.product === Products.PSU &&
        /^\d{3,4}watt$/.test(word) &&
        numbers.has(word.slice(0, -4));
      return listing.words.every(
        (word, i) =>
          claimed[i] === "all" ||
          isOwn(word) ||
          isPower(word) ||
          (claimed[i] === "none" && !this.isTelling(i, listing))
      );
    });
  }

  /** `EDGE1000 Platinum` is not the one of a shop with `80 Plus Gold`. */
  private hasOtherGrade({ names }: Entry<P>, { words: found }: Listing): boolean {
    if (this.product !== Products.PSU) return false;
    const own = names.flat().filter((key) => GRADES.has(key));
    const listed = found.filter((word) => GRADES.has(word));
    return own.length > 0 && listed.length > 0 && !listed.some((word) => own.includes(word));
  }

  /** How much of each word of the listing the keys explain. */
  private claim(names: string[][], { runs, wordOf, words: found }: Listing) {
    const pieces = new Set<number>();
    for (const key of names.flat()) {
      for (const [start, length] of runs.get(key) ?? []) {
        for (let i = start; i < start + length; i++) pieces.add(i);
      }
    }

    const counts = found.map(() => ({ claimed: 0, total: 0 }));
    wordOf.forEach((word, piece) => {
      counts[word].total++;
      if (pieces.has(piece)) counts[word].claimed++;
    });
    return counts.map(({ claimed, total }) =>
      claimed === 0 ? "none" : claimed === total ? "all" : "some"
    );
  }

  /** `GP-UD850GM` is not the `GP-UD850GM-A`. */
  private isPartOfLonger(claimed: string[], { groups }: Listing): boolean {
    const own = new Set(groups.filter((_, i) => claimed[i] !== "none"));
    return groups.some((group, i) => own.has(group) && claimed[i] !== "all");
  }

  /** Whether a word which is not of the part may mean that it is another one. */
  private isTelling(index: number, listing: Listing): boolean {
    const word = listing.words[index];
    if (VARIANT.has(word) || /^\d+pack$/.test(word)) return true;
    if (this.isIgnored(word)) return false;
    if (this.product === Products.PSU) {
      const isGrade = GRADES.has(word) && listing.words[index + 1] === "80plus";
      if (PSU_WORDS.has(word) || isGrade) return false;
    }
    if (index < listing.tail) return true;
    return WITH_CAPACITY.has(this.product) && /^\d+(g|tb)$/.test(word);
  }
}
