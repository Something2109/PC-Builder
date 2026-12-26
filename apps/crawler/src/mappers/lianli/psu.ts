import { FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { powerConnector } from "../core/names";
import { MapContext, MapperSource, PartDraft } from "../core/types";
import { efficiency, modular, number } from "../core/values";
import { size, variants } from "./common";

/** `ATX 3.1` is a version, only the size tells the standard. */
function formFactor(width?: number, length?: number): FormFactor.PSU | undefined {
  if (width === 150) return "ATX PS/2";
  if (width !== 125 || !length) return undefined;
  return length > 100 ? "SFX-L" : "SFX";
}

type Connectors = NonNullable<PartDraft[Infos.PSU_CONNECTOR]>;

/**
 * `4 x SATA connector (400mm-150mm-150mm-150mm) x2pcs`: two cables of four connectors, one for
 * each length. A type is left out when one of its cables is unclear, as the sum would be wrong.
 */
function connectors(text: string | undefined, context: MapContext): Connectors {
  const counts = new Map<Connectors[number]["type"], number>();
  const unclear = new Set<Connectors[number]["type"]>();

  for (const line of text
    ?.normalize("NFKC")
    .replace(/[–×]/g, (c) => (c === "×" ? "x" : "-"))
    .split("\n") ?? []) {
    // The cable of the USB hub has no column
    if (/^USB/i.test(line)) continue;
    const [, each = "1", name, lengths, cables] =
      line.match(/^(?:(\d+) x )?(.+?) connector\s*\(([^)]*)\)\s*x\s*(\d+)\s*pcs/i) ?? [];
    const type =
      name && !/ - \d x /.test(name)
        ? powerConnector(
            name
              .replace(/\b24\s*\/\s*20-Pin/i, "20+4 Pin")
              .replace(/\b8\s*\/\s*4-Pin/i, "4+4 Pin")
              .replace(/12V - 2x6/i, "12V-2x6")
          )
        : undefined;
    if (!type) {
      context.issue(Infos.PSU_CONNECTOR, "no matching connector", line);
      continue;
    }

    const places = lengths.match(/\d+\s*m\s*m/g)?.length ?? 0;
    // `2 x 6+2 Pin (650mm) x2pcs` may be two or four
    if (Number(each) > 1 && places < 2) {
      context.issue(Infos.PSU_CONNECTOR, "unclear count", line);
      unclear.add(type);
    }
    const count = Number(each) > 1 ? Number(each) : Math.max(places, 1);
    counts.set(type, (counts.get(type) ?? 0) + count * Number(cables));
  }
  return [...counts].flatMap(([type, count]) => (unclear.has(type) ? [] : [{ type, count }]));
}

const PSU: MapperSource = {
  file: "parts/lianli/psu.json",
  product: Products.PSU,
  map(record, context) {
    const wattage = number(record.text("MAX. DC OUTPUT"), /W/);
    // The hubs are on the same pages
    if (!wattage) {
      record.ignore(/./);
      return null;
    }
    record.ignore(/^COMBINED? |^INPUT |PFC|^PROTECTI|FAN|NOISE LEVEL|MTBF|TEMPERATURE|HUB/i);
    record.ignore("SAFETY APPROVAL", "FORM FACTOR", "ATX12V VERSION", "BEARING TYPE");

    // Some pages name the height as the width
    const text = record.text("DIMENSIONS");
    const { length, width = 0, height = 0 } = size(text);
    const sides = length ? [Math.max(width, height), Math.min(width, height)] : [];
    const form_factor = formFactor(sides[0], length);
    if (!form_factor) context.issue("psu_spec.form_factor", "no matching size", text);

    const rated = efficiency(
      record.text("CERTIFICATION", "EFFICIENCY CERTIFICATION", "EFFICIENCY")
    );
    const grade = rated?.match(/(?:Bronze|Silver|Gold|Platinum|Titanium)$/)?.[0];
    return variants(
      record,
      {
        [Infos.PSU_SPEC]: {
          wattage,
          efficiency: rated,
          form_factor,
          width: sides[0],
          length,
          height: sides[1],
          modular: modular(record.text("POWER SUPPLY DESIGN", "DC OUTPUT CABLE")),
        },
        [Infos.PSU_CONNECTOR]: connectors(record.text("CONNECTORS"), context),
      },
      {
        // The names of the models differ by a letter, the shops tell the size and the grade
        rename: (name) =>
          [
            name,
            form_factor?.startsWith("SFX") && form_factor,
            grade && !new RegExp(`\\b${grade}\\b`, "i").test(name) && grade,
          ]
            .filter(Boolean)
            .join(" "),
      }
    );
  },
};

export default PSU;
