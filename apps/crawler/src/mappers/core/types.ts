import Part, { Products } from "@pc-builder/shared/part";

import { RecordReader } from "./reader";

/** `{ a: T }` with every level optional: what a mapper returns before the validation. */
type Loose<T> = T extends Date
  ? T
  : T extends (infer U)[]
    ? Loose<U>[]
    : T extends object
      ? { [key in keyof T]?: Loose<T[key]> | null }
      : T;

/**
 * What a mapper returns for one part. Leave out (or set undefined) whatever the source does
 * not say: a missing value is better than a guessed one.
 * `part` and `brand` are filled in from the source when left out.
 */
export type PartDraft = Loose<Part.DTO>;

/** Something in the source that could not be mapped. */
export type MapIssue = {
  /** Where the value should have gone, e.g. `mainboard_pcie` or `ram_spec.speed`. */
  field: string;
  reason: string;
  value?: string;
};

export type MapContext = {
  /** Report a value of the source that has a column but could not be understood. */
  issue: (field: string, reason: string, value?: unknown) => void;
};

/**
 * Map one record of a website. Returns several parts when the record groups variants
 * (e.g. one page for every capacity), or null when it is not a part of this product.
 */
export type RecordMapper = (
  record: RecordReader,
  context: MapContext
) => PartDraft | PartDraft[] | null;

export type MapperSource = {
  /** Path of a JSON or CSV file relative to the data folder, e.g. `parts/msi/psu.json`. */
  file: string;
  product: Products;
  map: RecordMapper;
  /** Get the flat key-value records out of the parsed file, for files that nest them. */
  records?: (content: unknown) => Record<string, unknown>[];
};

/** The mapping of every file of one brand. */
export type BrandMapper = {
  /** The brand name saved in the database. */
  brand: string;
  sources: MapperSource[];
};
