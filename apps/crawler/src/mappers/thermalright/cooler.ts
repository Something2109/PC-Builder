import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";
import { basics, size, sockets } from "./common";
import { coolerFans, fanSpec } from "./fan-spec";

const Cooler: MapperSource = {
  file: "parts/thermalright/cooler.json",
  product: Products.COOLER,
  map(record, context) {
    const part = basics(record, Products.COOLER);
    const socket = sockets(record);
    // The coolers of memory, drives and chipsets are in the same list
    if (/\b(?:ssd|ram)-/.test(record.text("Category") ?? "")) {
      record.ignore(/./);
      return null;
    }
    if (socket.length === 0) {
      context.issue(Infos.CPU_BLOCK_SOCKET, "no sockets on the page", part.code_name);
    }

    record.ignore(
      /^(?:Heat[ -]?pipes?|Fin(?: Pcs)?|Fan Pcs|Copper Base|(?:Heat sink |Cooler )?Base(?: Material)?)$/i,
      /^(?:Motherboard to Fin|(?:Fan - )?Thermal design power.*|Recommended Fan.*|Upgrade Option)$/i
    );
    const text = record.text("Size", "Cooler Dimension", "Dimension", "Dimensions");
    const whole = size(text);
    if (text && !whole.height) context.issue(Infos.RADIATOR_SPEC, "unknown size", text);

    // The size of some coolers is the one of the heatsink alone, the text has the one with the fan
    const intro = [record.text("Intro"), record.text("Fan - Intro")].join("\n");
    const total = Number(
      intro.match(
        /total height (?:is )?(?:only |of )?(\d+(?:\.\d+)?)\s?mm(?:\s*\([^)]*\))?,? including/i
      )?.[1]
    );
    if (whole.height && total > whole.height) whole.height = total;

    return {
      ...part,
      [Infos.RADIATOR_SPEC]: whole,
      [Infos.FAN_SPEC]: record.text("Fan")
        ? coolerFans(record, context)
        : fanSpec(record, "", context),
      [Infos.CPU_BLOCK_SOCKET]: socket,
    };
  },
};

export default Cooler;
