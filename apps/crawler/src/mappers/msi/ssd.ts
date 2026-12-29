import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";
import { basics } from "./common";

/** The pages have no specification, so only what the model name states is known. */
const source: MapperSource = {
  file: "parts/msi/ssd.json",
  product: Products.SSD,
  map(record, context) {
    const part = basics(record, Products.SSD);

    if (/\bNVMe M\.2\b/i.test(part.name)) {
      return { ...part, [Infos.SSD_SPEC]: { interface: "M.2 PCIe" } };
    }
    if (/\bSATA 2\.5"/i.test(part.name)) {
      return { ...part, [Infos.SSD_SPEC]: { interface: "SATA", form_factor: "2.5" } };
    }
    context.issue("ssd_spec.interface", "not stated in the model name", part.name);
    return part;
  },
};

export default source;
