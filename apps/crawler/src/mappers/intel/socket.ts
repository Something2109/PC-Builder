import { MapContext } from "../core/types";
import { socket } from "../core/values";

/** The mounts of the sockets the source also lists with a wrong one (`PLGA478 | PPGA478`). */
const MOUNTS: Record<string, string> = { "478": "PGA", "775": "LGA", "1449": "BGA", "1567": "LGA" };

/**
 * The socket behind the name of a package: the source writes `FCPGA988`, `PPGA988` and `PGA988`
 * for the same rPGA988, or `FCBGA1356`, `FC-BGA1356` and `FPBGA1356` in one cell.
 */
function socketName(text: string): string {
  const [, mount, pins] = text.match(/^[A-Z\d-]*?([BPL]GA)(\d+)$/) ?? [];
  if (!mount) return socket(text) ?? text;
  return `${MOUNTS[pins] ?? mount}${pins}`;
}

/**
 * The source writes `FCLGA2011` for both sockets, which are not compatible: the Haswell and
 * Broadwell versions of the Core X-series and Xeon E5 use the LGA2011-3 the mainboards name.
 * The Xeon E7 v3 and v4 do not.
 */
export function revisedSocket(name?: string, codename?: string, collection?: string) {
  const isRevised =
    /Haswell|Broadwell/i.test(codename ?? "") &&
    /X-series|Xeon (?:Processor )?E5/i.test(collection ?? "");
  return name === "LGA2011" && isRevised ? "LGA2011-3" : name;
}

/** Every socket of a cell such as `BGA1288, PGA988` (or with `|`), each one once. */
export function sockets(text: string | undefined, context: MapContext): string | undefined {
  if (!text) return undefined;
  const names = [...new Set(text.split(/[|,]/).map((name) => socketName(name.trim())))].sort();
  const result = names.join(", ");
  if (names.length > 1) {
    context.issue("cpu_spec.socket", "several sockets in one column", result);
  }
  return result;
}
