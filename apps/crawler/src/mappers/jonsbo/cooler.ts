import { Infos, Products } from "@pc-builder/shared/part";

import { MapContext, MapperSource, PartDraft } from "../core/types";
import { coolerFans } from "./fan-spec";
import { ignoreCommon, links, modelName, names, read, sides, sockets } from "./helpers";

type RadiatorSpec = NonNullable<PartDraft[Infos.RADIATOR_SPEC]>;

/** The whole cooler, as `120mm(L)*75mm(W)*153mm(H)`. */
function coolerSize(text: string | undefined, fan: number, context: MapContext): RadiatorSpec {
  const side = (name: string) => sides(text).find(({ letter }) => letter === name)?.value;
  const [length, width, height] = ["L", "W", "H"].map(side);
  if (!length || !width || !height) {
    if (text) context.issue("radiator_spec", "sides in an unknown order", text);
    return {};
  }
  // A fan that stands makes a tower, which is never longer than high
  if (height >= fan && length > height) {
    context.issue("radiator_spec", "height and length look swapped", text);
    return { width };
  }
  return { length, width, height };
}

/** The heatsinks of memory (NF), drives (M.2) and graphic cards (VF) are in the same list. */
const OTHER_COOLER = /^(?:M\.?2|NF-|VF-)/;

const Cooler: MapperSource = {
  file: "parts/jonsbo/cooler.json",
  product: Products.COOLER,
  map: (record, context) => {
    const model = modelName(record.text("Model"));
    const platform = read(record, /^(?:Scope of Application|Platform Support|Socket Compat)/i);
    if (!platform) {
      if (!OTHER_COOLER.test(model) && !read(record, /^Application$/)) {
        context.issue("cpu_block_socket", "no processor socket on the page", model);
      }
      record.ignore(/./);
      return null;
    }

    ignoreCommon(record);
    record.ignore(
      /^(?:Heat ?pipe size|Number of Hea[tr] Pipe|(?:D-)?TDP|Fan MTTF|Material)$/i,
      /^(?:Rated Current|Power Consumption|Input Power)$/i,
      /^(?:Heatsink set size|Note)$/i,
      // With the low noise adapter
      /\(L\.N\.A\)$/,
      // Each of the fans of two sizes
      /\((?:L\.N\.A )?\d+cm\)$/
    );

    const otherFan = read(record, /^Fan size \(2\)$/i);
    if (otherFan) context.issue("fan_spec", "two different fans", otherFan);
    const fanSize = read(record, /^(?:Fan Dimensions|Size of Fan|Fan size)$/i);
    const fans = coolerFans(
      {
        name: model,
        size: otherFan ? undefined : fanSize,
        speed: read(record, /^Fan Speed$/i),
        airflow: read(record, /^(?:Fan )?Air ?flow$/i),
        noise: read(record, /^(?:Fan )?Noise Level$/i),
        pressure: read(record, /^(?:Fan )?Air Pressure$/i),
        bearing: read(record, /^(?:Fan )?Bearing/i),
        connector: read(record, /^Connector/i),
        voltage: read(record, /^(?:Rated )?Voltage$/i),
      },
      context
    );
    const size = read(record, /^(?:Overall )?Dimensions?$/i);

    return {
      ...names(model),
      ...links(record),
      [Infos.RADIATOR_SPEC]: coolerSize(size, Number(fans.form_factor ?? 120), context),
      [Infos.FAN_SPEC]: fans,
      [Infos.CPU_BLOCK_SOCKET]: sockets(platform, context),
    };
  },
};

export default Cooler;
