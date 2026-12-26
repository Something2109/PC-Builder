import { Information, Infos, Product, Products } from "../../part";

import { IssueCategory, IssueCode, IssueParams } from "./code";

const productLabel = (product: Products) => Product.Label[product] ?? product;

function attributeLabel(info: Infos, attribute?: string) {
  if (!attribute) return Information.Label[info] ?? info;

  const labels = Information.Labels[info as keyof typeof Information.Labels] as
    Record<string, string> | undefined;

  return labels?.[attribute] ?? attribute;
}

/**
 * Default English label of every issue category.
 */
export const CategoryLabels: { readonly [key in IssueCategory]: string } = {
  [IssueCategory.MISSING_PART]: "Missing parts",
  [IssueCategory.CONFLICT]: "Conflicting parts",
  [IssueCategory.INCOMPATIBLE]: "Incompatible parts",
  [IssueCategory.SIZE_NOT_FIT]: "Size does not fit",
  [IssueCategory.CAPACITY_EXCEEDED]: "Not enough slots",
  [IssueCategory.INSUFFICIENT_POWER]: "Not enough power",
  [IssueCategory.MISSING_SPEC]: "Missing part information",
};

/**
 * Default English message of every issue code.
 * A client may provide its own table (e.g. for translation) using the same keys.
 */
export const IssueMessages: { readonly [C in IssueCode]: (params: IssueParams[C]) => string } = {
  PART_REQUIRED: ({ product }) => `${productLabel(product)} is required.`,
  STORAGE_REQUIRED: () => "At least one storage device (SSD or HDD) is required.",
  GRAPHIC_CARD_REQUIRED: () =>
    "A graphic card is required because the CPU has no integrated graphics.",
  COOLER_REQUIRED: () => "At least one cooling solution (AIO, Cooler, or CPU Block) is required.",
  CUSTOM_LOOP_PART_REQUIRED: ({ product }) =>
    `${productLabel(product)} is required for a custom water cooling loop.`,

  COOLER_MULTIPLE: () => "Only one cooling solution (AIO, Cooler, or CPU Block) is allowed.",

  CPU_SOCKET_MISMATCH: ({ cpuSocket, mainboardSocket }) =>
    `The CPU ${cpuSocket} socket does not match the mainboard ${mainboardSocket} socket.`,
  COOLER_SOCKET_UNSUPPORTED: ({ product, mainboardSocket }) =>
    `The ${productLabel(product)} does not support the mainboard ${mainboardSocket} socket.`,
  RAM_INTERFACE_MISMATCH: ({ ramInterface, mainboardInterface }) =>
    `The RAM interface ${ramInterface} is not compatible with the mainboard interface ${mainboardInterface}.`,
  RAM_FORM_FACTOR_MISMATCH: ({ ramFormFactor, mainboardFormFactor }) =>
    `The RAM form factor ${ramFormFactor} is not compatible with the mainboard form factor ${mainboardFormFactor}.`,
  PCIE_X16_SLOT_MISSING: () => "The mainboard has no PCIe x16 slot for the graphic card.",

  CASE_MAINBOARD_FORM_FACTOR_UNSUPPORTED: ({ formFactor }) =>
    `The case does not support the mainboard ${formFactor} form factor.`,
  CASE_PSU_FORM_FACTOR_UNSUPPORTED: ({ formFactor }) =>
    `The case does not support the PSU ${formFactor} form factor.`,
  PSU_TOO_LONG: ({ length, maxLength }) =>
    `The PSU length (${length}mm) exceeds the case's PSU length support (${maxLength}mm).`,
  COOLER_TOO_TALL: ({ height, maxHeight }) =>
    `The cooler is ${height}mm tall, but the case only has room for ${maxHeight}mm.`,
  GRAPHIC_CARD_TOO_LONG: ({ length, maxLength }) =>
    `The graphic card is ${length}mm long, but the case only has room for ${maxLength}mm.`,

  CASE_RADIATOR_UNSUPPORTED: ({ formFactor }) =>
    `The case has no place for the ${formFactor}mm radiator of the AIO.`,

  RAM_SLOT_EXCEEDED: ({ sticks, slots }) =>
    `The total RAM stick(s): ${sticks} exceed the mainboard's ${slots} RAM slot capacity.`,
  M2_SLOT_EXCEEDED: ({ drives, slots }) =>
    `The build has ${drives} M.2 PCIe SSD(s), but the mainboard has ${slots} M.2 PCIe slot(s).`,

  PSU_WATTAGE_TOO_LOW: ({ wattage, minimum }) =>
    `The graphic card needs a PSU of at least ${minimum}W, but the PSU gives ${wattage}W.`,
  PSU_POWER_EXCEEDED: ({ wattage, power }) =>
    `The CPU and the graphic card(s) draw at least ${power}W, more than the ${wattage}W of the PSU.`,

  SPEC_MISSING: ({ product, info, attribute }) =>
    `${productLabel(product)} ${attributeLabel(info, attribute)} is not specified.`,
};

/**
 * Format the default English message of an issue.
 */
export function formatIssue<C extends IssueCode>(code: C, params: IssueParams[C]): string {
  return IssueMessages[code](params);
}
