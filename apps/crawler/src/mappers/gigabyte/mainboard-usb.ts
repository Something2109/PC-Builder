import { ExternalPorts } from "@pc-builder/shared/interface";

import { usbGeneration } from "../core/values";

/** Controllers of 10 Gbps ports, for the pages of 2015 that only write `USB 3.1`. */
const FAST_CONTROLLER = /USB ?3\.1 (?:controller|hub)|ASM1142|thunderbolt 3 controller/i;

/**
 * The generation of one item. `USB 3.2 Gen 1/Gen 2` counts as the fastest one, and the boards with
 * a bare `USB 3.1` name its 10 Gbps controller in the "USB" cell (their 5 Gbps ports are `3.0`).
 */
export function usbItem(
  text: string,
  usbCell: string
): ExternalPorts.Peripheral.USB.Generation | undefined {
  const found = usbGeneration(text.replace(/Gen\s?1\s*\/\s*Gen\s?2/i, "Gen 2"));
  if (found) return found;
  return /USB 3\.1(?! Gen)/i.test(text) && FAST_CONTROLLER.test(usbCell) ? "3.1" : undefined;
}
