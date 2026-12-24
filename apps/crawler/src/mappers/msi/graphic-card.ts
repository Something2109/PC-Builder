import { Infos, Products } from "@pc-builder/shared/part";

import { analogDisplayPort, powerConnector } from "../core/names";
import { RecordReader } from "../core/reader";
import { MapContext, MapperSource } from "../core/types";
import {
  dataRates,
  dimensions,
  displayPort,
  gigabytes,
  gigahertz,
  graphicMemoryType,
  hdmi,
  number,
  numbers,
} from "../core/values";
import { basics, parsed } from "./common";

const highest = (values: number[]) => (values.length > 0 ? Math.max(...values) : undefined);

/**
 * The clocks of every mode are in one cell, some without a separator:
 * `Boost: Up to 2410 MHzGame: Up to 1900 MHzBase: 1700 MHz`.
 */
function clocks(text?: string) {
  const items = text?.split(/(?=\b(?:Boost|Extreme|Gaming)\b)|(?=Game:|Base:)/i) ?? [];
  // The game clock is a typical one, neither the base nor the boost
  const boost = items.filter((item) => !/^(?:Game|Base):/i.test(item));
  const base = items.filter((item) => /^Base:/i.test(item));
  // `Boost: 1080` and `902` have no unit
  const values = (list: string[]) =>
    list.flatMap((item) => gigahertz(/hz/i.test(item) ? item : item.replace(/\d+/, "$& MHz")));
  return { base_frequency: highest(values(base)), boost_frequency: highest(values(boost)) };
}

/** The highest mode of `Silent mode: 450W | Gaming mode: 480W` or `115 W or 120 W`. */
function power(text?: string) {
  const list = text?.replace(/\([^)]*\)/g, "");
  const watts = [...(list ?? "").matchAll(/(\d+)\s*W/g)].map(([, value]) => Number(value));
  return highest(watts) ?? (/^\d+$/.test(list ?? "") ? Number(list) : undefined);
}

/** `850 W (Min.750 W)` states both a recommended power and the minimum. */
function minimumPsu(text?: string) {
  return number(text?.match(/Min\.\s*(\d+)/i)?.[1] ?? text);
}

function memory(record: RecordReader, context: MapContext) {
  const type = record.text("Memory Type");
  const size = record.text("Memory", "Memory Size") ?? type;
  const speed = record.text("Memory Speed")?.replace(/Gpbs/i, "Gbps");
  const kind = [size, type].join(" ");
  return {
    type: parsed(graphicMemoryType(kind), kind.trim(), "gpu_memory.type", context),
    // The oldest pages give a bare number of MB, e.g. `2048` for the N730K-2GD3
    capacity: gigabytes(/^\d+$/.test(size ?? "") ? `${size} MB` : size)[0],
    // `1600` is the data rate of a DDR3 card
    speed: dataRates(/^\d+$/.test(speed ?? "") ? `${speed} MHz` : speed)[0],
    bus_width: number(record.text("Memory Bus")),
  };
}

/** The card itself, not its liquid cooler, with the bracket of a normal case. */
function size(record: RecordReader) {
  const lines = record.lines("Card Dimension (mm)");
  const line =
    lines.find((text) => /^Card:|normal bracket/i.test(text)) ??
    lines.find((text) => dimensions(text).length === 3);
  const [length, width, height] = dimensions(line).sort((a, b) => b - a);
  return { length, width, height };
}

/** `8-pin x 2`, `6-pin x 1 / 8-pin x 1`; the cards without the key take the power of the slot. */
function powerConnectors(text: string | undefined, context: MapContext) {
  const items = [...(text ?? "").matchAll(/(\d+[\s-]*pin)\s*x\s*(\d+)/gi)];
  if (items.length !== 1) {
    if (text) context.issue("graphic_card_spec.power_connector", "mixed connectors", text);
    return {};
  }
  const [, pins, count] = items[0];
  const type = powerConnector(pins, "pcie");
  return {
    power_connector:
      type === "PCIe 6 pin" || type === "PCIe 6 + 2 pin" || type === "12VHPWR" ? type : undefined,
    power_connector_count: Number(count),
  };
}

function outputVersion(text: string) {
  return (
    text.match(/\bin HDMI™?\s*(\d\.\d[ab]?)/i)?.[1] ??
    text.match(/\(\s*(?:up to\s*)?(?:v\.?|version)\s*(\d\.\d[ab]?)/i)?.[1] ??
    text.match(/^HDMI™?\s*(\d\.\d[ab]?)/i)?.[1]
  );
}

function output(text: string) {
  const version = outputVersion(text);
  if (/^HDMI/i.test(text)) return { type: "HDMI" as const, name: hdmi(version) };
  if (/^DisplayPort/i.test(text))
    return { type: "DisplayPort" as const, name: displayPort(version) };
  const name = analogDisplayPort(text);
  return { type: name === "VGA" ? ("VGA" as const) : ("DVI" as const), name };
}

/** Cut the list before each port, but not before the standard in `as specified in HDMI™ 2.1`. */
function outputItems(record: RecordReader): string[] {
  const text = record
    .text("Output")
    ?.replace(/\n/g, " ")
    // One card repeats the start of its only DisplayPort
    .replace(/(DisplayPort x \d)(?=\1)/, "");
  const items = text?.split(
    /(?<!\bin )(?<![DS]L-)(?=DisplayPort|HDMI|(?:[DS]L-)?DVI|D-SUB|USB Type-C)/i
  );
  if (items) return items;

  // The oldest pages have a key for each type of port
  return [
    ["DVI", record.text("DVI Connectors")],
    ["D-SUB", record.text("D-SUB Connectors")],
    ["HDMI", record.text("HDMI Connectors")],
  ].flatMap(([port, cell]) => {
    if (!cell) return [];
    const list = cell.replace(/,?\s*Max Resolution.*/is, "");
    return list.includes("DVI") ? [list] : [`${port} x ${list}`];
  });
}

function outputs(record: RecordReader, context: MapContext) {
  return outputItems(record).flatMap((item) => {
    const { type, name } = output(item);
    if (!name) {
      context.issue("graphic_card_port", "no matching port, or no version", item.trim());
      return [];
    }
    const count = Number(item.replace(/\(.*?\)/g, "").match(/\sx\s?(\d)/i)?.[1] ?? 1);
    return [{ type, name, count }];
  });
}

const source: MapperSource = {
  file: "parts/msi/graphic_card.json",
  product: Products.GRAPHIC_CARD,
  map(record, context) {
    const slot = record.text("Interface");
    const version = slot?.match(/\bGen (\d(?:\.\d)?)|\b(\d\.\d)\b/);

    record.ignore(
      /^(?:weight|opengl|directx|hdcp|maximum displays|digital maximum|g-sync|freesync)/i,
      /^(?:cuda|stream|vr ready|adaptive|afterburner|multi-gpu|nvlink|ethereum|ramdac|accessories)/i,
      "Model Name",
      "Graphics Processing Unit"
    );

    return {
      ...basics(record),
      [Infos.GRAPHIC_CARD_SPEC]: {
        ...size(record),
        pcie: parsed(
          version ? numbers(version[1] ?? version[2])[0] : undefined,
          slot,
          "graphic_card_spec.pcie",
          context,
          "no version"
        ),
        minimum_psu: minimumPsu(record.text("Recommended PSU")),
        ...powerConnectors(record.text("Power connectors"), context),
      },
      [Infos.GPU_PERF]: {
        ...clocks(record.text("Core Clocks")),
        tdp: power(record.text("Power consumption")),
      },
      [Infos.GPU_MEMORY]: memory(record, context),
      [Infos.GRAPHIC_CARD_PORT]: outputs(record, context),
    };
  },
};

export default source;
