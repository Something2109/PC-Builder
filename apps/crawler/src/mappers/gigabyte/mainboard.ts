import { Infos, Products } from "@pc-builder/shared/part";

import { accessory } from "../core/accessory";
import { MapperSource } from "../core/types";
import { gigabyteSeries } from "./helpers";
import { backPanel } from "./mainboard-back";
import { internalConnectors } from "./mainboard-internal";
import { pcieSlots } from "./mainboard-slots";
import { boardChipset, boardSocket, formFactor, memory } from "./mainboard-spec";

/** Cells about things the database has no column for. */
const IGNORED = [
  "BIOS",
  "H/W Monitoring",
  "Bundled Software",
  "I/O Controller",
  "Audio",
  "Unique Features",
  "Remark",
  "Operating System",
  "Support OS",
  "Multi-Graphics Technology",
  "Other Features",
  "Front Side Bus",
  "Note",
  "Wireless Communication module",
  "Wifi Card",
  "Hyper Transport Bus",
  "HyperTransport™ 3.0",
  "QPI",
  /^IEEE 1394/,
  "Driver",
  "CPU/AGP/DIMM setting",
  "Box Contents",
  "TPM",
  "Integrated Memory",
  "Overclocking",
  "Thunderbolt",
  // The mini PCs sold around a board: size, case, power supply and environment
  /^(?:Operating|Dimension|Front |Power (?:Input|Supply|Adapter)|Mounting|Shock|Anti-Vibration)/,
  /^(?:Gross|Net) Weight|^Safety|^VESA|Resolution \(Max\.\)|^Environment|^Storage$|^Drive bay/,
  /^CPU Cooler Fan|^Part Numbers|^Motherboard Size/,
];

/** MSI has a board with the very same name, and the code names are unique in the database. */
const SHARED_NAMES = new Set(["B760M GAMING PLUS WIFI DDR4"]);

/** `GA-X (rev. 1.0)`, or `Z790 X 1.0` on some of the newest pages, whose name has no revision. */
function names(model: string) {
  const [, name, revision] =
    model.match(/^(.*\S)\s*\(rev\.?\s*([^)]*)\)/i) ??
    model.match(/^(.*\S)\s+(\d\.\d(?:\/\d\.\d)*)$/) ??
    [];
  return name
    ? { name: `${name} (rev. ${revision.trim()})`, code_name: `${name} (rev. ${revision.trim()})` }
    : { name: model, code_name: SHARED_NAMES.has(model) ? `GIGABYTE ${model}` : model };
}

const Mainboard: MapperSource = {
  file: "parts/gigabyte/mainboard.json",
  product: Products.MAIN,
  map: (record, context) => {
    const model = record.text("Model");
    const cpu = [record.text("CPU"), record.text("APU")].filter(Boolean).join("\n");
    // Without a processor: Wi-Fi, TPM, Thunderbolt and LAN cards, one mini PC, two empty pages
    // or with its power supply: servers in a 1U or 4U case
    if (!model || !cpu || record.text("Power Supply")) {
      record.ignore(/./);
      if (!model || cpu) return null;
      return accessory(
        // `GC-USB 3.1` has no revision
        {
          name: model,
          code_name: model,
          series: gigabyteSeries(model),
          url: record.text("url"),
          image_url: record.text("img"),
        },
        {
          interface: record.text("Interface", "Wireless Communication module"),
          controller:
            record.text("Controller") ?? record.text("LAN")?.match(/Controller\s*:\s*(.+)/)?.[1],
        }
      );
    }
    record.ignore(...IGNORED);

    const chipset = record.lines("Chipset");
    const usb = record.lines("USB");
    const internal = internalConnectors(
      {
        internal: record.lines("Internal I/O Connectors"),
        storage: record.lines("Storage Interface"),
        usb,
        power: record.lines("Power"),
      },
      context
    );
    const chipsetName = boardChipset(chipset);
    const socket = boardSocket(cpu, chipsetName);
    if (!socket) context.issue("mainboard_spec.socket", "socket not stated", cpu.split("\n")[0]);

    return {
      ...names(model),
      series: gigabyteSeries(model),
      url: record.text("url"),
      image_url: record.text("img"),
      [Infos.MAIN_SPEC]: {
        socket,
        chipset: chipsetName,
        form_factor: formFactor(record.lines("Form Factor"), context),
        ...memory(record.lines("Memory"), context),
      },
      [Infos.MAIN_POWER]: internal.power,
      [Infos.MAIN_FAN]: internal.fan,
      [Infos.MAIN_PCIE]: pcieSlots(
        record.lines("Expansion Slots"),
        { chipset: chipsetName, processor: cpu },
        context
      ),
      [Infos.MAIN_STORAGE]: internal.storage,
      [Infos.MAIN_USB]: internal.usb,
      [Infos.EXTERNAL_PORTS]: backPanel(
        {
          back: record.lines("Back Panel Connectors"),
          graphics: record.lines("Onboard Graphics", "Graphics"),
          usb,
          lan: record.lines("LAN"),
          chipset,
        },
        context
      ),
    };
  },
};

export default Mainboard;
