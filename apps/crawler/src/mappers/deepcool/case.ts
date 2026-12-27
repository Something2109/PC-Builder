import { Infos, Products } from "@pc-builder/shared/part";

import { fans, radiators } from "../core/case-places";
import { frontPorts } from "../core/case-ports";
import { psuFormFactor } from "../core/names";
import { RecordReader } from "../core/reader";
import { MapContext, MapperSource, PartDraft } from "../core/types";
import { caseFormFactor, mainboardFormFactors, number, numbers } from "../core/values";
import { basics, read, readTags, size } from "./common";

type Drives = NonNullable<PartDraft[Infos.CASE_HARD_DRIVE]>;

/**
 * `388/413mm(No Front fans)`, `378mm (320mm with a front-mounted radiator)`: the longest one.
 * The older pages also have the height and the width: `Length: ... <line> Height: 138mm`.
 */
function graphicCardLength(text: string | undefined, context: MapContext) {
  const lines = text?.split("\n") ?? [];
  const line = (lines.find((item) => /^Length/i.test(item)) ?? lines[0])?.replace(
    /^Length:\s*/i,
    ""
  );
  const lengths = numbers(line).filter((value) => value >= 100);
  if (lengths.length > 1) {
    const field = "case_spec.max_graphic_card_length";
    context.issue(field, "several lengths, the longest is kept", line);
  }
  return lengths.length > 0 ? Math.max(...lengths) : undefined;
}

/** `2+1` is three drives; `3 (1 external, 2 internal )` has a bay for a floppy drive. */
function drives(record: RecordReader): Drives {
  return (["3.5", "2.5"] as const).flatMap((form_factor) => {
    const [bays] = record.match(
      new RegExp(`^${form_factor.replace(".", "\\.")}.*Drive Bays$`, "i")
    );
    const text = bays?.text.normalize("NFKC") ?? "";
    const count =
      text.match(/(\d+) internal/i)?.[1] ??
      numbers(text.match(/^\d+(?:\s*\+\s*\d+)*(?!\.\d)/)?.[0]).reduce((sum, bay) => sum + bay, 0);
    return Number(count) ? [{ place: "Drive Bay", form_factor, count: Number(count) }] : [];
  });
}

const Case: MapperSource = {
  file: "parts/deepcool/case.json",
  product: Products.CASE,
  map(record, context) {
    const part = basics(record);
    const psu = read(record, "Power Supply Type");
    // The panels and the stands are in the same list
    if (!psu) {
      record.ignore(/./);
      return null;
    }

    record.ignore(
      "Materials",
      "Colors",
      "Carton Dimensions",
      /^Carton Dimension /,
      "Cable Management",
      "Accessory"
    );
    record.ignore(/^Pre-Installed Fans$|^(?:External 3\.5|5\.25).*Drive Bays$/i);
    // Some cases come with their own liquid cooler
    record.ignore(/^(?:Radiator (?:Dimensions|Material)|Tube length|Pump |LED |Bearing Type)/i);
    record.ignore(/^Fan (?!Support)/);

    const type = read(record, "Case Type");
    const supplies = psu.replace(/\([^)]*\)/g, "").split("/");
    return {
      ...part,
      [Infos.CASE_SPEC]: {
        form_factor: caseFormFactor(readTags(record).find((tag) => /Tower$/.test(tag)) ?? type),
        ...size(record, ["Product Dimensions", "Dimension"], "case_spec", context),
        expansion_slot: number(read(record, "Expansion Slots")),
        max_cooler_height: number(
          read(record, "CPU Cooler Height Limit", "CPU Cooler Compatibility")
        ),
        max_graphic_card_length: graphicCardLength(
          read(
            record,
            "GPU Length Limit",
            "GPU Size Limit",
            "VGA Length Limit",
            "Graphics-card Length Limit",
            "VGA Compatibility"
          ),
          context
        ),
        max_psu_length: number(psu.match(/length:\s*(\d+)/i)?.[1]),
      },
      [Infos.CASE_MAIN]: mainboardFormFactors(
        read(record, "Motherboard Support", "Motherboards")
      ).map((form_factor) => ({ form_factor })),
      [Infos.CASE_FAN]: fans(
        read(
          record,
          "Fan Support",
          "Cooling Fans Compatibility",
          "Cooling Fans Support",
          "Cooling Fans"
        ),
        context
      ),
      [Infos.CASE_RADIATOR]: radiators(
        read(record, "Radiator Support", "Liquid Cooler Compatibility", "Liquid Cooler Support"),
        context
      ),
      [Infos.CASE_HARD_DRIVE]: drives(record),
      [Infos.CASE_PSU]: supplies.map((name) => ({ psu_support: psuFormFactor(name) })),
      [Infos.EXTERNAL_PORTS]: frontPorts(
        read(record, "Front I/O Ports", "I/O Ports", "I/O Panel"),
        context
      ),
    };
  },
};

export default Case;
