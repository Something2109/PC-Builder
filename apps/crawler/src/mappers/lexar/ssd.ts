import { Infos, Products } from "@pc-builder/shared/part";

import { readCapacities, readEndurance, readSpeeds, splitByCapacity } from "../core/capacities";
import { memoryCell, ssdFormFactor } from "../core/names";
import { MapperSource } from "../core/types";
import { driveCapacity } from "../core/values";
import { readTitle } from "./title";

/** The capacities labelling the values of `512GB: 500TBW, 1TB: 1000TBW`. */
const readLabels = (text?: string) =>
  readCapacities(text?.match(/\d+\s*[GT]B(?=\s*[:：])/g)?.join());

const SSD: MapperSource = {
  file: "parts/lexar/ssd.json",
  product: Products.SSD,
  map(record, context) {
    const title = readTitle(record.text("name"), record.text("url"));
    // A heatsink for drives is in the same list
    if (!title?.endsWith(" SSD")) {
      record.ignore(/./);
      return null;
    }

    const endurance = record.text("TBW");
    const listed = readCapacities(record.text("Capacities", "Capacity"));
    const capacities = listed.length > 0 ? listed : readLabels(endurance);
    if (capacities.length === 0) return null;

    const model = title
      .replace(/^Professional /, "")
      .replace(/ (?:M\.2|2\.5|2230|PCIe|NVMe|SATA).*$/, "");
    // Some pages tell the form factor or the interface only in their title
    const size = record.text("Form Factor", "Forma Factor") ?? title;
    const isOneSize = new Set(size.match(/\b22\d{2,3}\b/g)).size <= 1;
    if (!isOneSize) context.issue("ssd_spec.form_factor", "several sizes", size);
    const form_factor = isOneSize ? ssdFormFactor(size) : undefined;
    const connection = record.text("Interface") ?? title;
    // Some pages write `PCle`, with a small L
    const isPCIe = /PC[Il]e/.test(connection) && (form_factor ?? size).startsWith("M.2");

    const speeds = splitByCapacity(record.text("Speed", "Performance"), capacities);
    const endurances = splitByCapacity(endurance, capacities);

    record.ignore(
      /^(?:Operating|Storage) Temperature/,
      /^Dimension/,
      "Weight",
      "Warranty",
      /^(?:Shock|Vibration)/,
      "DWPD",
      "Dram Capacity",
      "MTBF"
    );

    return capacities.map(({ label, name }) => {
      const speed = readSpeeds(speeds.get(label));
      if (!speed.read_speed) context.issue("storage_performance.read_speed", "not given", label);
      if (!speed.write_speed) context.issue("storage_performance.write_speed", "not given", label);
      const tbw = readEndurance(endurances.get(label));
      if (!tbw) context.issue("ssd_spec.tbw", "not given", label);

      return {
        name: `${title} ${name}`,
        code_name: `${model} ${name}`,
        url: record.text("url"),
        image_url: record.text("img"),
        [Infos.SSD_SPEC]: {
          memory_type: memoryCell(record.text("NAND Flash") ?? ""),
          capacity: driveCapacity(label),
          tbw,
          form_factor,
          interface: /SATA/.test(connection) ? "SATA" : isPCIe ? "M.2 PCIe" : undefined,
        },
        [Infos.STORAGE_PERF]: speed,
      };
    });
  },
};

export default SSD;
