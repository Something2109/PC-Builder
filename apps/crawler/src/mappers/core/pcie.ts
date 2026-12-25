type Versions = {
  /** The slots with 8 or 16 lanes, of the processor or the north bridge. */
  graphics?: number;
  /** The slots with fewer lanes, of the south bridge or the chipset. */
  others?: number;
};

/**
 * The PCIe version of the slots by chipset, for the pages that do not state it. The boards of the
 * first generation never do, as there was a single version. The second one is checked against the
 * boards with the same chipset that state it: many of them only tell the version of the x16 slot,
 * and the others are still of the first one.
 */
const VERSIONS: [RegExp, Versions][] = [
  // Intel 900 to 965, 3 series and G41
  [/^(?:9(?:10|15|25|45|46|55|75)|[GPQ]965|[GPQ]3[135]|G41)/, { graphics: 1, others: 1 }],
  // AMD, VIA and ATI
  [/^(?:690|740G|K8T890|P4M900|PT8[89]0|RS480)/, { graphics: 1, others: 1 }],
  // NVIDIA up to the 600 series
  [/^(?:nForce ?[456]|GeForce [67]\d{3}|Quadro NVS 210S)/, { graphics: 1, others: 1 }],

  [/^(?:[GPQ]4[35]|X[345]8|[HPQ]5[57])$/, { graphics: 2, others: 1 }],
  [/^(?:GeForce [89]\d{3}|nForce 7)/, { graphics: 2, others: 1 }],
  [/^(?:7[6789]0|785|8[789]0|970|990)[A-Z]*$/, { graphics: 2, others: 2 }],
  [/^(?:A50M|H61)$/, { graphics: 2, others: 2 }],

  // Newer pages that left the version out by mistake
  [/^(?:Z77|B85)$/, { graphics: 3, others: 2 }],
  [/^[BX]3[57]0$/, { graphics: 3, others: 2 }],
  [/^Z390$/, { graphics: 3, others: 3 }],
  [/^(?:B460|H470|Z490|B550|B660)$/, { others: 3 }],
];

/** The processors with everything on a single chip have no chipset. */
const SOC = /\b(?:J1[89]00|N3\d{3})\b/;

export function chipsetPcieVersion(
  chipset: string | undefined,
  lanes: number,
  processor = ""
): number | undefined {
  if (!chipset) return SOC.test(processor) ? 2 : undefined;
  const versions = VERSIONS.find(([pattern]) => pattern.test(chipset))?.[1];
  return lanes >= 8 ? versions?.graphics : versions?.others;
}

export const FROM_CHIPSET = "version not stated: the one of the chipset";
