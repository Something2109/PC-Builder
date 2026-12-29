import { Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, MapperSource } from "../core/types";
import { chipset, mainboardFormFactors, memoryType, ramFormFactor, socket } from "../core/values";
import { basics, parsed } from "./common";
import { internalHeaders } from "./mainboard-headers";
import { externalPorts } from "./mainboard-ports";
import { pcieSlots, storageSlots } from "./mainboard-slots";
import { usbPorts } from "./mainboard-usb";

/** What no table stores, and what the pages repeat about the CPU and the software. */
const NOT_STORED = [
  /^(?:audio|raid|multi-gpu|mounting|operating system|box content)$/i,
  /^(?:wireless|wi-?fi)/i,
  /^LED features?$/i,
  /^(?:I\/O controller|BIOS features|hardware monitor|jumpers|software|switches|internal buttons)$/i,
];

/**
 * Some pages show the specifications of another board: `MEG X670E GODLIKE` the ones of a Z690
 * board. Only the H boards are really sold with another chipset (`PRO H410M-B` with a H510).
 */
function isOfAnotherBoard(name: string, record: RecordReader) {
  const named = name.match(/(?<= )[A-Z]{1,3}\d{2,3}/)?.[0];
  const stated = chipset(record.text("Chipset"));
  return Boolean(named && stated && named !== stated && !named.startsWith("H"));
}

function spec(record: RecordReader, context: MapContext) {
  // `Celeron® ProcessorsLGA 1700`
  const cpu = record.text("CPU", "Processor")?.replace(/([a-z])(?=LGA|AM\d)/g, "$1 ");
  const chipsetText = record.text("Chipset");
  const memory = record.text("Memory");
  const size = record.text("PCB Info", "Dimensions", "Form Factor");
  const slots = memory?.match(/^(\d) ?x DDR/)?.[1];
  const [form_factor] = mainboardFormFactors(size?.replace(/\bMir?c?r?o-ATX/i, "Micro-ATX"));

  return {
    form_factor: parsed(form_factor, size, "mainboard_spec.form_factor", context),
    socket: parsed(socket(cpu), cpu, "mainboard_spec.socket", context, "no socket is stated"),
    chipset: parsed(chipset(chipsetText), chipsetText, "mainboard_spec.chipset", context),
    ram_form_factor: ramFormFactor(memory),
    ram_interface: parsed(memoryType(memory), memory, "mainboard_spec.ram_interface", context),
    ram_slot: parsed(slots ? Number(slots) : undefined, memory, "mainboard_spec.ram_slot", context),
  };
}

const mainboard: MapperSource = {
  file: "parts/msi/mainboard.json",
  product: Products.MAIN,
  map(record, context) {
    const part = basics(record, Products.MAIN);
    if (isOfAnotherBoard(part.name, record)) {
      context.issue("mainboard_spec", "the page has the specifications of another board");
      record.ignore(/./);
      return part;
    }
    record.ignore(...NOT_STORED);
    const usb = usbPorts(record, context);
    const headers = internalHeaders(record, usb, context);
    return {
      ...part,
      mainboard_spec: spec(record, context),
      mainboard_pcie: pcieSlots(record, context),
      mainboard_storage: storageSlots(record, context),
      mainboard_power: headers.power,
      mainboard_fan: headers.fan,
      mainboard_usb: headers.usb,
      external_ports: externalPorts(record, usb, context),
    };
  },
};

export default mainboard;
