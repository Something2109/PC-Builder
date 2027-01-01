import { Infos, Products } from "@pc-builder/shared/part";

import { analogDisplayPort, powerConnector } from "../core/names";
import { MapContext, MapperSource, PartDraft, RecordMapper } from "../core/types";
import {
  dataRates,
  displayPort,
  gigabytes,
  gigahertz,
  graphicMemoryType,
  hdmi,
  number,
} from "../core/values";
import { basics, parsed, tidy, unwrapped } from "./common";

type Ports = NonNullable<PartDraft[Infos.GRAPHIC_CARD_PORT]>;
type Sizes = { length?: number; width?: number; height?: number };

const highest = (values: number[]) => (values.length > 0 ? Math.max(...values) : undefined);

/** Newer pages have a marketing name as the model, and the model in the address. */
export function codeName(model: string, url = ""): string {
  if (!/\s/.test(model)) return model;
  const [, slug] = url.match(/\/([^/]+?)(?:-model)?\/?$/) ?? [];
  return slug ? slug.toUpperCase() : model;
}

/**
 * The clocks of every mode, with the kind after them (`2505 MHz (Boost Clock)/2254 MHz (Game
 * Clock)`) or in front (`GPU Boost Clock : 1710 MHz , GPU Base Clock : 1440 MHz`). A clock without
 * a kind is a boost one, and the game clock of AMD is neither.
 */
export function clocks(text: string) {
  const found = { boost: [] as number[], base: [] as number[], game: [] as number[] };
  const pattern =
    /(?:GPU (Boost|Base) Clock ?: ?)?(\d+ ?MHz)(?: ?\(?(Boost|Base|Game)(?: ?Clock)?\)?)?/gi;
  for (const [, before, value, after] of text.matchAll(pattern)) {
    const kind = (before ?? after ?? "boost").toLowerCase() as keyof typeof found;
    found[kind].push(...gigahertz(value));
  }
  return { base_frequency: highest(found.base), boost_frequency: highest(found.boost) };
}

const MILLIMETERS: Record<string, number> = { mm: 1, cm: 10, ce: 10, in: 25.4 };

/** `12.53 " x 5.51 " x 2.27 " Inch31.85 x 14.01 x 5.78 Centimeter`: the size in each unit. */
function triples(text: string) {
  const value = String.raw`(\d+(?:\.\d+)?)`;
  // `174x 126 x 39`, `318.5 *140.1 *57.78`, and once `18.2 6.9 x 4.1`
  const pattern = new RegExp(
    `${value}(?: ?[x*] ?| )${value}(?: ?[x*] ?| )${value} ?(mm|cm|centimeter|inch|ince)`,
    "gi"
  );
  return [...text.replace(/ ?"/g, "").matchAll(pattern)].map(([, a, b, c, unit]) => {
    const ratio = MILLIMETERS[unit.slice(0, 2).toLowerCase()];
    const sizes = [a, b, c].map((size) => Number((Number(size) * ratio).toFixed(2)));
    return { metric: ratio !== 25.4, sizes: sizes.sort((x, y) => y - x) };
  });
}

/** The inches are rounded, some to one decimal. */
const agree = (a: number, b: number) => Math.abs(a - b) <= Math.max(3.5, b * 0.01);

export function cardSize(text: string, context: MapContext): Sizes {
  // The card of a liquid cooled one comes before its radiator
  const found = triples(text.split("Radiator")[0]);
  const inches = found.filter(({ metric }) => !metric);
  const metrics = found.filter(({ metric }) => metric);
  const isSame = ({ sizes }: (typeof found)[number]) =>
    inches.some((other) => sizes.every((size, index) => agree(size, other.sizes[index])));

  const best = metrics.find(isSame) ?? metrics[0];
  if (!best) {
    context.issue("graphic_card_spec", "unknown size", text);
    return {};
  }
  // A side that differs between both units is wrong in one of them
  const [length, width, height] = best.sizes.map((size, index) =>
    inches.length === 0 || isSame(best) || agree(size, inches[0].sizes[index]) ? size : undefined
  );
  if (inches.length > 0 && !isSame(best)) {
    context.issue("graphic_card_spec", "the units do not agree", text);
  }
  return { length, width, height };
}

/** `2 x 8-pin`; the cards with `No` take the power of the slot. */
function powerConnectors(text: string | undefined, context: MapContext) {
  if (!text || text === "No") return {};
  const items = [...text.matchAll(/(\d) x (\d+-pin)/g)];
  const type = items.length === 1 ? powerConnector(items[0][2], "pcie") : undefined;
  if (type === "PCIe 6 pin" || type === "PCIe 6 + 2 pin" || type === "12VHPWR") {
    return { power_connector: type, power_connector_count: Number(items[0][1]) };
  }
  const reason = items.length > 1 ? "mixed connectors" : "no matching connector";
  context.issue("graphic_card_spec.power_connector", reason, text);
  return {};
}

/** `Yes x 1 (Native HDMI 2.1a)Yes x 3 (Native DisplayPort 1.4a)HDCP Support Yes (2.3)`. */
export function cardPorts(text: string, context: MapContext): Ports {
  return [...text.matchAll(/Yes x (\d+) \(([^)]*)\)/g)].flatMap(([item, value, port]): Ports => {
    const count = Number(value);
    const version = port.match(/\d\.\d[ab]?/)?.[0];
    if (/HDMI/.test(port)) {
      const name = hdmi(version);
      if (name) return [{ type: "HDMI", name, count }];
    } else if (/DisplayPort/.test(port)) {
      const name = displayPort(version);
      if (name) return [{ type: "DisplayPort", name, count }];
    } else {
      const name = analogDisplayPort(port);
      if (name === "VGA") return [{ type: "VGA", name, count }];
      if (name) return [{ type: "DVI", name, count }];
    }
    context.issue(Infos.GRAPHIC_CARD_PORT, "no matching port", item);
    return [];
  });
}

const map: RecordMapper = (record, context) => {
  record.ignore(
    /^(?:Graphic Engine|AI Performance|OpenGL|CUDA Core|Stream Processors|Resolution|Slot)$/,
    /^(?:Maximum Display Support|NVlink\/ Crossfire Support|Accessories|Software|Note)$/,
    /^(?:SFF Ready|AURA SYNC|Hidden-connector \(BTF\))$/
  );

  const part = basics(record, Products.GRAPHIC_CARD);
  const memory = record.text("Video Memory");
  const type = graphicMemoryType(memory);
  const speedText = record.text("Memory Speed");
  const [speed] = dataRates(speedText?.replace("Gpbs", "Gbps"));
  // The clock of a DDR3 memory, half of its data rate
  const isClock = speed !== undefined && speed < 1000;
  if (isClock) context.issue("gpu_memory.speed", "not a data rate", speedText);

  const performance = clocks(tidy(record.text("Engine Clock")));
  // The cards of AMD have a game clock, that one page calls the base clock
  if (performance.base_frequency && /Game Clock/.test(record.text("Note") ?? "")) {
    context.issue("gpu_performance.base_frequency", "game clock", record.text("Engine Clock"));
    performance.base_frequency = undefined;
  }

  return {
    ...part,
    code_name: codeName(part.name, part.url ?? ""),
    [Infos.GRAPHIC_CARD_SPEC]: {
      ...cardSize(tidy(record.text("Dimensions")), context),
      pcie: number(record.text("Bus Standard")),
      minimum_psu: number(record.text("Recommended PSU"), /W/),
      ...powerConnectors(record.text("Power Connectors"), context),
    },
    [Infos.GPU_PERF]: performance,
    [Infos.GPU_MEMORY]: {
      type: parsed(type, memory, "gpu_memory.type", context),
      capacity: gigabytes(memory)[0],
      speed: isClock ? undefined : speed,
      bus_width: number(record.text("Memory Interface"), /-?bit/),
    },
    [Infos.GRAPHIC_CARD_PORT]: cardPorts(tidy(record.text("Interface")), context),
  };
};

/** The same pages were crawled twice; the later crawl comes first. */
const sources: MapperSource[] = [
  {
    file: "asus-test/graphic_card.json",
    product: Products.GRAPHIC_CARD,
    map,
    records: unwrapped,
  },
  { file: "parts/odinapiasus/graphic_card.json", product: Products.GRAPHIC_CARD, map },
];

export default sources;
