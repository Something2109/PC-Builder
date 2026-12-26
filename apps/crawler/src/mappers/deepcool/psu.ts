import { Infos, Products } from "@pc-builder/shared/part";

import { powerConnector, psuFormFactor } from "../core/names";
import { RecordReader } from "../core/reader";
import { MapContext, MapperSource, PartDraft } from "../core/types";
import { efficiency, number } from "../core/values";
import { basics, read, readTags, size } from "./common";

type Connectors = NonNullable<PartDraft[Infos.PSU_CONNECTOR]>;

/** `SATA x 4 + 4Pin Peripheral x 1 | X2`: the connectors of a cable, and the number of cables. */
function connectors(record: RecordReader, context: MapContext): Connectors {
  const cables = read(record, "Cables")?.split("\n") ?? [];
  return cables.flatMap((cable): Connectors => {
    const [text, number] = cable.split(" | X");
    // `PCI-E8Pin x 2 to 12VHPWR(16Pin) x 1` is an adapter
    const items = / to /.test(text)
      ? [text]
      : text.replace(/([x×]\s*\d+)\s*\+/g, "$1\n").split("\n");
    return items.flatMap((item): Connectors => {
      const [, name, count] = item.trim().match(/^(.*?)\s*[x×]\s*(\d+)$/) ?? [];
      const type =
        name && !/ to /.test(name)
          ? powerConnector(name.replace(/([A-Z])(\d+)\s*Pin/, "$1 $2 Pin"))
          : undefined;
      if (type) return [{ type, count: Number(count) * Number(number) }];
      context.issue(Infos.PSU_CONNECTOR, "no matching connector", item.trim());
      return [];
    });
  });
}

/**
 * The newer pages only have the power in the name: it is kept when it is in the range of the
 * list, `Wattage700` for 700 to 799 W, `Wattage499` for less and `Wattage100` for 1000 and more.
 */
function wattage(record: RecordReader, model: string, context: MapContext) {
  const stated = number(read(record, "Output Capacity", "Total Output"), /W/);
  if (stated) return stated;

  const named = number(model.match(/\d{3,4}/)?.[0]);
  const range = readTags(record).find((tag) => /^Wattage\d/.test(tag));
  if (!named || !range) return undefined;
  const expected = named < 500 ? 499 : named < 1000 ? Math.floor(named / 100) * 100 : 100;
  if (range === `Wattage${expected}`) return named;
  context.issue("psu_spec.wattage", "not the one of the list", `${model}: ${range}`);
  return undefined;
}

/** `ModularityFull` or `ModularityNone`. */
function modular(tags: string[]) {
  if (tags.includes("ModularityFull")) return "Full-Modular";
  return tags.includes("ModularityNone") ? "Non-Modular" : undefined;
}

const PSU: MapperSource = {
  file: "parts/deepcool/psu.json",
  product: Products.PSU,
  map(record, context) {
    const part = basics(record);
    const type = read(record, "Type");
    // The adapter cables are in the same list
    if (!type) {
      record.ignore(/./);
      return null;
    }

    record.ignore(
      /^(?:Fan |Input |Hold Up|Efficiency$|Power Good|Operation Temp|Erp |Environment)/
    );
    record.ignore(
      "Topology",
      "PFC",
      "Capacitors",
      "Protection",
      "Regulatory",
      "MTBF",
      "Warranty",
      "Standby Efficiency"
    );

    return {
      ...part,
      [Infos.PSU_SPEC]: {
        wattage: wattage(record, part.name, context),
        efficiency: efficiency(
          certification(
            read(record, "Efficiency certification", "80PLUS Certifications", "Certifications")
          )
        ),
        form_factor: psuFormFactor(type.replace(/ATX\s?12V/i, "ATX")),
        ...size(record, ["Product Dimensions", "Dimension"], "psu_spec", context),
        modular: modular(readTags(record)),
      },
      [Infos.PSU_CONNECTOR]: connectors(record, context),
    };
  },
};

/** The 80 PLUS one of `80Plus Gold/Cybenetics Silver`; `230V EU White` is under a 80PLUS key. */
function certification(text?: string) {
  const plus = text?.split("/").find((name) => /80\s*plus/i.test(name)) ?? text;
  return plus && /white|standard/i.test(plus) ? "80 PLUS" : plus;
}

export default PSU;
