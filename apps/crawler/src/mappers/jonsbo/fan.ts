import { Infos, Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, MapperSource } from "../core/types";
import { frame, FanSpec, fanSpec } from "./fan-spec";
import { ignoreCommon, links, modelName, names, read } from "./helpers";

/** One of the models of the page: the second one has the same names followed by `(2)`. */
function modelFan(record: RecordReader, second: boolean, context: MapContext): FanSpec {
  const value = (name: string) => {
    const own = read(record, new RegExp(`^${name} \\(2\\)$`, "i"));
    const first = read(record, new RegExp(`^${name}$`, "i"));
    return (second ? own : undefined) ?? first;
  };
  const texts = {
    name: record.text("Model"),
    size: value("Dimension"),
    speed: value("Speed"),
    airflow: value("Air Flow"),
    noise: value("Noise Level"),
    pressure: value("Static pressure"),
    bearing: value("Bearing"),
    connector: value("Connector"),
    voltage: value("Voltage"),
  };

  // `360: 362mm(L)*123mm(W)*28mm(H) <line> 240: ...`: a set with several frames
  if (!/^\d{3}\w*:/.test(texts.size ?? "")) return fanSpec(texts, context);
  context.issue("fan_spec", "a set of different fans", texts.size);
  const quiet = { issue: () => undefined };
  const frames = texts.size!.split("\n").map((line) => frame(line.replace(/^\w+:/, ""), quiet));
  const shared = (name: "form_factor" | "height") => {
    const values = new Set(frames.map((one) => one[name]));
    return values.size === 1 ? { [name]: frames[0][name] } : {};
  };
  const { voltage, connector, rgb } = fanSpec({ ...texts, size: undefined }, context);
  return { ...shared("form_factor"), ...shared("height"), voltage, connector, rgb };
}

/** `ZF-120(3 in 1)` is a box of three; joined fans tell their count by their frame. */
const packCount = (name: string) => Number(name.match(/\((\d) in 1\)/)?.[1] ?? 1);

const Fan: MapperSource = {
  file: "parts/jonsbo/fan.json",
  product: Products.FAN,
  map: (record, context) => {
    const title = modelName(record.text("Model"));
    // `ZC-360B/BR V2` has a model in each column
    const pair = ["Specification Model", "Specification Model (2)"].map((key) => record.text(key));
    const colors = title.match(/^(.*) Black\(White\)$/)?.[1];
    ignoreCommon(record);
    record.ignore(
      /^(?:Current|Input Power|MTTF)(?: \(\d\))?$/i,
      /^(?:Screen size|DPI|Refresh rate|Luminance|System support)$/i,
      // The hub of a set
      /^(?:Model No\.|Dimensions|Input Interface|Work Voltage|Number of interfaces)$/i
    );

    if (pair[1]) {
      return pair.map((model, i) => ({
        ...names(modelName(model)),
        ...links(record),
        [Infos.FAN_SPEC]: { count: 1, ...modelFan(record, i === 1, context) },
      }));
    }
    const spec = modelFan(record, false, context);
    // `FAN DC12V LED 5V` under another label
    const starting = read(record, /^Starting voltage$/i);
    if (starting) context.issue("fan_spec.voltage", "only a starting voltage", starting);

    if (colors) {
      return ["Black", "White"].map((color) => ({
        ...names(`${colors} ${color}`),
        ...links(record),
        [Infos.FAN_SPEC]: spec,
      }));
    }
    return {
      ...names(title),
      ...links(record),
      [Infos.FAN_SPEC]: { count: packCount(title), ...spec },
    };
  },
};

export default Fan;
