import { Infos, Products } from "@pc-builder/shared/part";

import { powerConnector } from "../core/names";
import { MapperSource } from "../core/types";
import { dimensions, efficiency, modular, number } from "../core/values";
import { readUrl } from "./url";

/** `2`, or `1x (4+4pin), 1x (8-pin)`: both kinds are 8 pin EPS connectors, present together. */
function countConnectors(text: string): number | undefined {
  const items = [...text.matchAll(/(\d+)\s*x\s*\(/g)].map(([, count]) => Number(count));
  return items.length > 0 ? items.reduce((sum, count) => sum + count, 0) : number(text);
}

const PSU: MapperSource = {
  file: "parts/gskill/psu.json",
  product: Products.PSU,
  map(record) {
    const page = readUrl(record);
    const code = record.text("Part Number");
    if (!page || !code) return null;

    // The section of an ATX power supply is 150 x 86 mm, the depth is free
    const [first, second, height] = dimensions(record.text("Dimension, Product"));
    const isAtx = height === 86 && (first === 150 || second === 150);

    record.ignore(
      "Fan Size",
      "Fan Type",
      "Silent Cooling Mode",
      "NVIDIA SLI/AMD Crossfire Ready",
      "Input Voltage",
      "Protection",
      "MTBF",
      "Operating Temperature",
      "Dimension, Package",
      /^Weight/,
      "Warranty",
      "Additional Notes"
    );

    return {
      name: page.slug.replace(/-/g, " "),
      code_name: code,
      series: record
        .text("Series")
        ?.replace("RIPJAWS", "Ripjaws")
        .replace(/ (?:Series|PSU)$/, ""),
      url: page.url,
      image_url: record.text("img"),
      [Infos.PSU_SPEC]: {
        wattage: number(record.text("Power Rating")),
        efficiency: efficiency(record.text("80 PLUS")),
        ...(isAtx && {
          form_factor: "ATX PS/2",
          width: 150,
          height,
          length: first === 150 ? second : first,
        }),
        modular: modular(record.text("Modular")),
      },
      // One key for each type: `EPS 8pin (4+4) Connector`, `SATA Connector`...
      [Infos.PSU_CONNECTOR]: record
        .match(/Connector$/)
        .map(({ key, text }) => ({ type: powerConnector(key), count: countConnectors(text) })),
    };
  },
};

export default PSU;
