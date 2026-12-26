import { Infos, Products } from "@pc-builder/shared/part";
import { Type } from "@pc-builder/shared/part/info/AccessorySpec";

import { PartDraft } from "./types";

/** By the names of the brands. The first match wins: `USB 3.1 FRONT PANEL` is not a card. */
const TYPES: [RegExp, Type][] = [
  [/\bTPM/i, "TPM Module"],
  [/\b(?:SLI|NVLINK)\b.*\bBRIDGE\b/i, "GPU Bridge"],
  [/\bGraphics Card Holder\b|\bROG Herculx\b/i, "GPU Holder"],
  [/\bRiser Cable\b/i, "Riser Cable"],
  [/\bFront Panel\b|\bUSB 3\.1 BAY\b/i, "Front Panel"],
  [/\bGC-(?:WB|WIFI|CI\d)/i, "Wi-Fi Card"],
  [/\bLAN Card\b|\bGC-AQC\d/i, "LAN Card"],
  [/\bThunderbolt|\b(?:ALPINE|TITAN|MAPLE) RIDGE\b/i, "Thunderbolt Card"],
  [/\bHyper M\.2\b|\bAIC Adapt[eo]r\b|\bGC-M2-U2\b/i, "Storage Adapter"],
  [/\bG[AC]-USB\b|\bUSB4 PCIE\b/i, "USB Card"],
  [/\bUSB DAC\b|\bOP AMP\b/i, "Audio"],
  [/\bUPS\b/, "UPS"],
  [/\bOC Panel\b|\bFAN EXTENSION CARD\b/i, "Other"],
];

export const accessoryType = (name: string): Type | undefined =>
  TYPES.find(([pattern]) => pattern.test(name))?.[1];

/** `PCI Express x16, compatible with ...` is `PCIe x16`; the other buses keep their text. */
export function accessoryInterface(text = ""): string | undefined {
  const [, version, width] = text.match(/PCI(?:e|[ -]E(?:xpress)?)\s*(\d\.\d)?\s*x\s?(\d+)/i) ?? [];
  if (width) return ["PCIe", version, `x${width}`].filter(Boolean).join(" ");
  if (/\bCNVi\b/.test(text)) return "M.2 CNVi";
  if (/\bSLI\b/.test(text)) return "SLI";
  return /\bbus$/.test(text.trim()) ? text.trim() : undefined;
}

/** Without the trademarks, the version of the firmware and the word itself. */
export const accessoryController = (text = ""): string | undefined =>
  text
    .replace(/[®™]/g, "")
    .replace(/\s+FW[\d.]+$|\s*\bController\b/gi, "")
    .replace(/\s+/g, " ")
    .trim() || undefined;

/**
 * An accessory listed among the products of another kind, as the Wi-Fi cards among the mainboards.
 * @param texts The cells about its interface and its chip, when the page has them.
 * @returns null when the name is not the one of a known accessory.
 */
export function accessory(
  part: PartDraft & { name: string },
  texts: { interface?: string; controller?: string } = {}
): PartDraft | null {
  const type = accessoryType(part.name);
  if (!type) return null;
  return {
    ...part,
    part: Products.ACCESSORY,
    [Infos.ACCESSORY_SPEC]: {
      type,
      interface: accessoryInterface(texts.interface),
      controller: accessoryController(texts.controller),
    },
  };
}
