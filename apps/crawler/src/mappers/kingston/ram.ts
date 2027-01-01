import { FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, MapperSource } from "../core/types";
import { dataRates, dimensions, memoryType, number, numbers, ramFormFactor } from "../core/values";

const WORDS: Record<string, string> = {
  fury: "FURY",
  rgb: "RGB",
  rdimm: "RDIMM",
  le: "Limited Edition",
};

/** `kingston-fury-beast-ddr4-rgb-memory` is `FURY Beast DDR4 RGB`. The Model texts have mistakes. */
function readTitle(url?: string) {
  return url
    ?.match(/\/gaming\/(?:kingston-)?(.+?)(?:-memory)?$/)?.[1]
    .split("-")
    .map((word) => {
      if (/^ddr\d/.test(word)) return word.toUpperCase();
      return WORDS[word] ?? word[0].toUpperCase() + word.slice(1);
    })
    .join(" ");
}

type Size = { capacity: number; kit: number };

/** `Singles: 8GB, 16GBKit of 2: 16GB, 32GB`: every size on sale, a kit counting all its modules. */
function readSizes(record: RecordReader): Size[] {
  const groups = (record.text("Capacities") ?? "").split(/(?=Kits? of|Singles)/);
  const sizes = groups.flatMap((group) => {
    const kit = number(group.match(/of (\d+):/)?.[1]) ?? 1;
    return [...group.matchAll(/(\d+)GB/g)].map(([, capacity]) => ({
      capacity: Number(capacity),
      kit,
    }));
  });

  // The DDR3 pages have a module and a kit of them instead
  const module = number(record.text("Module Capacities"));
  const kit = number(record.text("Kit Capacities"));
  if (module) sizes.push({ capacity: module, kit: 1 });
  if (module && kit) sizes.push({ capacity: kit, kit: kit / module });
  return sizes;
}

/** A value given once is the one of every size; the page does not match a list to the sizes. */
function single(field: string, values: number[], text: string | undefined, context: MapContext) {
  if (values.length > 1) {
    context.issue(`ram_spec.${field}`, "list not matched to the capacities", text);
  }
  return values.length === 1 ? values[0] : undefined;
}

/** JEDEC lengths: 133.35 mm for a DIMM, 67.6 mm (DDR3) or 69.6 mm for a SO-DIMM. */
const LENGTHS: Record<number, FormFactor.RAM> = {
  133.35: "DIMM",
  67.6: "SO-DIMM",
  69.6: "SO-DIMM",
};

const RAM: MapperSource = {
  file: "parts/kingston/ram.json",
  product: Products.RAM,
  map(record, context) {
    const url = record.text("url");
    const image_url = record.text("img");
    const title = readTitle(url);
    const sizes = readSizes(record);
    // The `client` and `server-premier` pages are categories of modules, without specifications
    if (!title || sizes.length === 0) return null;

    const model = record.text("Model");
    if (/RGB/.test(model ?? "") !== /RGB/.test(title)) {
      context.issue("name", "the model does not match the page", model);
    }
    // A registered module does not fit the boards which take a DIMM
    const registered = /RDIMM/.test(title);
    if (registered) {
      context.issue("ram_spec.form_factor", "no value for a registered module", title);
    }

    const speedText = record.text("Speeds", "Speed", "Frequencies");
    const latencyText = record.text("Latencies", "CAS Latencies");
    const voltageText = record.text("Voltage", "Voltages");
    const speed = single("speed", dataRates(speedText), speedText, context);
    const latency = single("latency", numbers(latencyText), latencyText, context);
    const [moduleLength] = dimensions(record.text("Dimensions", "Module Dimensions"));
    const spec = {
      speed,
      latency: latency ? [latency] : undefined,
      voltage: single("voltage", numbers(voltageText), voltageText, context),
      form_factor: registered
        ? undefined
        : (ramFormFactor(record.text("Form Factor")) ??
          ramFormFactor(title) ??
          LENGTHS[moduleLength]),
      interface: memoryType(title),
    };

    record.ignore(
      "Pins",
      "XMP Ready",
      "Plug N Play",
      "Kit Configuration",
      /^(?:Operating|Storage) Temperature/,
      /Color/,
      "Warranty"
    );

    return sizes.map(({ capacity, kit }) => {
      const code = `${title} ${capacity}GB (${capacity / kit}GBx${kit})`;
      return {
        name: [code, speed && `${speed}MT/s`, latency && `CL${latency}`].filter(Boolean).join(" "),
        code_name: code,
        series: title.match(/^FURY \w+/)?.[0],
        url,
        image_url,
        [Infos.RAM_SPEC]: { ...spec, capacity, kit },
      };
    });
  },
};

export default RAM;
