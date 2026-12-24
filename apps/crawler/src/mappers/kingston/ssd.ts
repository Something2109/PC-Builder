import { Infos, Products } from "@pc-builder/shared/part";

import { readCapacities, readEndurance, readSpeeds, splitByCapacity } from "../core/capacities";
import { memoryCell, ssdFormFactor } from "../core/names";
import { MapperSource } from "../core/types";
import { driveCapacity } from "../core/values";

const SSD: MapperSource = {
  file: "parts/kingston/ssd.json",
  product: Products.SSD,
  map(record, context) {
    // `NV2 PCIe 4.0 NVMe SSD Upgraded performance for...`: a slogan follows the name
    const title = record
      .text("Model")
      ?.match(/^.*?\bSSD\b\)?/)?.[0]
      .replace(/^Kingston /, "")
      .replace("”", '"');
    const capacities = readCapacities(record.text("Capacities"));
    if (!title || capacities.length === 0) return null;
    const model = title.replace(/ (?:PCIe|M\.2|2\.5|SATA|External).*$/, "");

    const form_factor = ssdFormFactor(record.text("Form Factor") ?? "");
    if (/mSATA/.test(title)) {
      context.issue("ssd_spec.form_factor", "mSATA version without its capacities", title);
    }

    // `SATA Rev. 3.0`, `PCIe 4.0 x4 NVMe`, or `USB 3.2 Gen 2` for an external drive
    const connection = record.text("Interface") ?? "";
    const isPCIe = /^PCIe/.test(connection) && form_factor?.startsWith("M.2");
    const drive_interface = /^SATA/.test(connection) ? "SATA" : isPCIe ? "M.2 PCIe" : undefined;
    if (!drive_interface) context.issue("ssd_spec.interface", "no matching value", connection);

    const speeds = splitByCapacity(
      record.text("Sequential Read/Write", "Baseline Performance", "Speed"),
      capacities
    );
    const endurances = splitByCapacity(
      record.text(
        "Total Bytes Written (TBW)",
        "Endurance (Total Bytes Written)",
        "Hardware-based Power Loss Protection Endurance",
        "Endurance"
      ),
      capacities
    );

    // `Heat spreader:80mm x ...Heatsink:80mm x ...`: every capacity exists in two versions
    const versions = /Heatsink:/.test(record.text("Dimensions") ?? "")
      ? ["", " with Heatsink"]
      : [""];

    record.ignore(
      "Controller",
      "DRAM Cache",
      "Encrypted",
      "Self-Encrypting Drive (SED)",
      /4k (?:Random )?Read\/Write/i,
      /Latency/,
      /^Power (?:Consumption|Loss)/,
      /^(?:Storage|Operating) temperature/i,
      /^Vibration/i,
      "Weight",
      "Casing Material",
      "Connector",
      "Hot-Plug Capable",
      /SMART/,
      "MTBF",
      "UBER",
      "Life expectancy",
      /Includes$/,
      /^Compatib/,
      /^Warranty/i
    );

    return capacities.flatMap(({ label, name }) => {
      const speed = readSpeeds(speeds.get(label));
      if (!speed.read_speed || !speed.write_speed) {
        context.issue("storage_performance", "no speed for this capacity", label);
      }
      const tbw = readEndurance(endurances.get(label));
      if (endurances.size > 0 && !tbw) {
        context.issue("ssd_spec.tbw", "no endurance for this capacity", label);
      }

      return versions.map((version) => ({
        name: `${title}${version} ${name}`,
        code_name: `${model}${version} ${name}`,
        url: record.text("url"),
        image_url: record.text("img"),
        [Infos.SSD_SPEC]: {
          memory_type: memoryCell(record.text("NAND") ?? ""),
          capacity: driveCapacity(label),
          tbw,
          form_factor,
          interface: drive_interface,
        },
        [Infos.STORAGE_PERF]: speed,
      }));
    });
  },
};

export default SSD;
