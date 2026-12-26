import { Infos, Products } from "../../part";

/**
 * The most general level: how serious an issue is.
 * - `error`: the build cannot work as is.
 * - `warning`: the build could not be fully checked.
 */
export enum IssueSeverity {
  ERROR = "error",
  WARNING = "warning",
}

/**
 * The middle level: the kind of problem, grouping several specific codes.
 */
export enum IssueCategory {
  /** A required part is not selected. */
  MISSING_PART = "MISSING_PART",
  /** Parts that cannot be used together in the same build. */
  CONFLICT = "CONFLICT",
  /** Parts use different standards (socket, interface, slot type...). */
  INCOMPATIBLE = "INCOMPATIBLE",
  /** A part physically does not fit into another one (form factor, length...). */
  SIZE_NOT_FIT = "SIZE_NOT_FIT",
  /** There are more parts than the available slots or connectors. */
  CAPACITY_EXCEEDED = "CAPACITY_EXCEEDED",
  /** The PSU does not give the power the parts need. */
  INSUFFICIENT_POWER = "INSUFFICIENT_POWER",
  /** A part lacks the information required to check its compatibility. */
  MISSING_SPEC = "MISSING_SPEC",
}

/**
 * The severity of each category.
 */
export const CategorySeverity: { readonly [key in IssueCategory]: IssueSeverity } = {
  [IssueCategory.MISSING_PART]: IssueSeverity.ERROR,
  [IssueCategory.CONFLICT]: IssueSeverity.ERROR,
  [IssueCategory.INCOMPATIBLE]: IssueSeverity.ERROR,
  [IssueCategory.SIZE_NOT_FIT]: IssueSeverity.ERROR,
  [IssueCategory.CAPACITY_EXCEEDED]: IssueSeverity.ERROR,
  [IssueCategory.INSUFFICIENT_POWER]: IssueSeverity.ERROR,
  [IssueCategory.MISSING_SPEC]: IssueSeverity.WARNING,
};

/**
 * The most specific level: every issue code with the parameters it carries.
 *
 * Rules for maintaining codes:
 * - A code is never renamed nor given another meaning once released, only added.
 * - Parameters only hold primitive values so messages can be translated.
 */
export type IssueParams = {
  // MISSING_PART
  PART_REQUIRED: { product: Products };
  STORAGE_REQUIRED: Record<string, never>;
  GRAPHIC_CARD_REQUIRED: Record<string, never>;
  COOLER_REQUIRED: Record<string, never>;
  CUSTOM_LOOP_PART_REQUIRED: { product: Products };

  // CONFLICT
  COOLER_MULTIPLE: Record<string, never>;

  // INCOMPATIBLE
  CPU_SOCKET_MISMATCH: { cpuSocket: string; mainboardSocket: string };
  COOLER_SOCKET_UNSUPPORTED: { product: Products; mainboardSocket: string };
  RAM_INTERFACE_MISMATCH: { ramInterface: string; mainboardInterface: string };
  RAM_FORM_FACTOR_MISMATCH: { ramFormFactor: string; mainboardFormFactor: string };
  PCIE_X16_SLOT_MISSING: Record<string, never>;

  // SIZE_NOT_FIT
  CASE_MAINBOARD_FORM_FACTOR_UNSUPPORTED: { formFactor: string };
  CASE_PSU_FORM_FACTOR_UNSUPPORTED: { formFactor: string };
  PSU_TOO_LONG: { length: number; maxLength: number };
  COOLER_TOO_TALL: { height: number; maxHeight: number };
  GRAPHIC_CARD_TOO_LONG: { length: number; maxLength: number };
  CASE_RADIATOR_UNSUPPORTED: { formFactor: string };

  // CAPACITY_EXCEEDED
  RAM_SLOT_EXCEEDED: { sticks: number; slots: number };
  M2_SLOT_EXCEEDED: { drives: number; slots: number };

  // INSUFFICIENT_POWER
  PSU_WATTAGE_TOO_LOW: { wattage: number; minimum: number };
  PSU_POWER_EXCEEDED: { wattage: number; power: number };

  // MISSING_SPEC
  SPEC_MISSING: { product: Products; info: Infos; attribute?: string };
};

export type IssueCode = keyof IssueParams;

/**
 * The category of each code.
 */
export const CodeCategory: { readonly [code in IssueCode]: IssueCategory } = {
  PART_REQUIRED: IssueCategory.MISSING_PART,
  STORAGE_REQUIRED: IssueCategory.MISSING_PART,
  GRAPHIC_CARD_REQUIRED: IssueCategory.MISSING_PART,
  COOLER_REQUIRED: IssueCategory.MISSING_PART,
  CUSTOM_LOOP_PART_REQUIRED: IssueCategory.MISSING_PART,

  COOLER_MULTIPLE: IssueCategory.CONFLICT,

  CPU_SOCKET_MISMATCH: IssueCategory.INCOMPATIBLE,
  COOLER_SOCKET_UNSUPPORTED: IssueCategory.INCOMPATIBLE,
  RAM_INTERFACE_MISMATCH: IssueCategory.INCOMPATIBLE,
  RAM_FORM_FACTOR_MISMATCH: IssueCategory.INCOMPATIBLE,
  PCIE_X16_SLOT_MISSING: IssueCategory.INCOMPATIBLE,

  CASE_MAINBOARD_FORM_FACTOR_UNSUPPORTED: IssueCategory.SIZE_NOT_FIT,
  CASE_PSU_FORM_FACTOR_UNSUPPORTED: IssueCategory.SIZE_NOT_FIT,
  PSU_TOO_LONG: IssueCategory.SIZE_NOT_FIT,
  COOLER_TOO_TALL: IssueCategory.SIZE_NOT_FIT,
  GRAPHIC_CARD_TOO_LONG: IssueCategory.SIZE_NOT_FIT,
  CASE_RADIATOR_UNSUPPORTED: IssueCategory.SIZE_NOT_FIT,

  RAM_SLOT_EXCEEDED: IssueCategory.CAPACITY_EXCEEDED,
  M2_SLOT_EXCEEDED: IssueCategory.CAPACITY_EXCEEDED,

  PSU_WATTAGE_TOO_LOW: IssueCategory.INSUFFICIENT_POWER,
  PSU_POWER_EXCEEDED: IssueCategory.INSUFFICIENT_POWER,

  SPEC_MISSING: IssueCategory.MISSING_SPEC,
};

export const IssueCodes = Object.keys(CodeCategory) as IssueCode[];

/**
 * A part (or every part of a product) an issue is about, as written by a rule:
 * - `attribute`: a key of the rule's attribute mapping, resolved to its product.
 * - `product`: a product directly.
 * - `index`: for a product with several parts (e.g. RAM), the part index.
 *   Without it, the issue is about every part of the product.
 */
export type IssueTarget<K extends string = string> =
  { attribute: K; index?: number } | { product: Products; index?: number };

/**
 * An issue as produced by a rule, before its targets are resolved to part ids.
 */
export type IssueDraft<K extends string = string> = {
  [C in IssueCode]: { code: C; params: IssueParams[C]; targets: IssueTarget<K>[] };
}[IssueCode];

/**
 * A resolved build issue as returned by the API.
 */
export type BuildIssue = {
  [C in IssueCode]: {
    code: C;
    category: IssueCategory;
    severity: IssueSeverity;
    params: IssueParams[C];
    /** The products the issue is about. */
    products: Products[];
    /** The ids of the selected parts the issue is about (may be empty, e.g. a missing part). */
    parts: string[];
    /** The name of the rule that produced the issue. */
    rule: string;
    /** Default English message, see {@link formatIssue}. */
    message: string;
  };
}[IssueCode];

/**
 * Create an issue draft.
 * @param code - The issue code.
 * @param params - The parameters of the code.
 * @param targets - The parts the issue is about.
 */
export function issue<C extends IssueCode, K extends string = string>(
  code: C,
  params: IssueParams[C],
  ...targets: IssueTarget<K>[]
): IssueDraft<K> {
  return { code, params, targets } as IssueDraft<K>;
}
