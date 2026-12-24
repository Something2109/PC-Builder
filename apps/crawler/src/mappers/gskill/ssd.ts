import { Infos, Products } from "@pc-builder/shared/part";

import { memoryCell, ssdFormFactor } from "../core/names";
import { MapperSource } from "../core/types";
import { driveCapacity, megabytesPerSecond } from "../core/values";
import { readUrl } from "./url";

/** The series behind the id in the URL, as named by the menu of the website. */
const SERIES: Record<string, string> = {
  "22": "Ripjaws S3",
  "194": "Phoenix III",
  "195": "Phoenix FTL",
  "196": "Phoenix Blade",
};

/** The same speed is measured with one or two tools: `550MB/s ±10MB/s`, `2,000MB/s (Iometer)`. */
const highest = (...texts: (string | undefined)[]) => {
  const speeds = texts.flatMap((text) => megabytesPerSecond(text?.replace(/±.*/, "")));
  return speeds.length > 0 ? Math.max(...speeds) : undefined;
};

const SSD: MapperSource = {
  file: "parts/gskill/ssd.json",
  product: Products.SSD,
  map(record, context) {
    const page = readUrl(record);
    if (!page) return null;

    const series = SERIES[page.seriesId];
    const capacity = record.text("Capacity");
    const formFactor = record.text("Form Factor");
    const form_factor = ssdFormFactor(formFactor ?? "");
    if (!form_factor) context.issue("ssd_spec.form_factor", "no matching value", formFactor);
    const connection = record.text("Interface");
    const isSata = /^SATA/.test(connection ?? "");
    if (!isSata) context.issue("ssd_spec.interface", "no matching value", connection);

    record.ignore(
      "Dimensions",
      /^4KB Random/,
      /^Power Consumption/,
      "Max Shock Resistance",
      "MTBF",
      "Operating Temperature",
      "Warranty"
    );

    return {
      name: [series, "SSD", capacity, page.slug].filter(Boolean).join(" "),
      code_name: page.slug,
      series,
      url: page.url,
      image_url: record.text("img"),
      [Infos.SSD_SPEC]: {
        memory_type: memoryCell(record.text("Memory Components") ?? ""),
        capacity: driveCapacity(capacity),
        form_factor,
        interface: isSata ? "SATA" : undefined,
      },
      [Infos.STORAGE_PERF]: {
        read_speed: highest(record.text("Max Read Speed"), record.text("Sequential Read")),
        write_speed: highest(record.text("Max Write Speed"), record.text("Sequential Write")),
      },
    };
  },
};

export default SSD;
