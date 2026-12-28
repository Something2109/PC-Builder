import Part, { Infos, Products } from "@pc-builder/shared/part";
import { describe, expect, it } from "vitest";

import { createLabels } from "@/i18n/labels";
import { Locale } from "@/i18n/locale";
import { ClientTexts, messagesOf } from "@/i18n/messages";
import { createTranslator } from "@/i18n/translate";

import { compareHref, parseSlugs } from "./address";
import { compareParts as compareIn, ComparisonGroup } from "./comparison";

function wordsOf(locale: Locale) {
  const { compare, labels } = messagesOf(locale);
  return {
    t: createTranslator<ClientTexts["compare"]>(compare, locale),
    label: createLabels(labels, locale),
    locale,
  };
}

const compareParts = (product: Products, parts: Part.Detail[], locale: Locale = "en") =>
  compareIn(product, parts, wordsOf(locale));

const part = (name: string, info: object) => ({ name, code_name: name, ...info }) as Part.Detail;

/** The status and the texts of a row, or undefined when it is left out. */
function read(groups: ComparisonGroup[], title: string, label: string) {
  const row = groups
    .find((group) => group.title === title)
    ?.rows.find((candidate) => candidate.label === label);
  return row && [row.status, ...row.cells.map(({ text }) => text.replace("\u00a0", " "))];
}

describe("compareParts", () => {
  it("tells the same values from the different ones, with their units", () => {
    const groups = compareParts(Products.CPU, [
      part("A", {
        [Infos.CPU_SPEC]: { socket: "AM4", total_cores: 6 },
        [Infos.CPU_PERF]: { base_frequency: 3.5 },
      }),
      part("B", {
        [Infos.CPU_SPEC]: { socket: "AM4", total_cores: 8 },
        [Infos.CPU_PERF]: { base_frequency: 3.8 },
      }),
    ]);

    expect(read(groups, "General", "Code Name")).toEqual(["different", "A", "B"]);
    expect(read(groups, "CPU Specs", "Socket")).toEqual(["same", "AM4", "AM4"]);
    expect(read(groups, "CPU Specs", "Total Cores")).toEqual(["different", "6", "8"]);
    expect(read(groups, "CPU Performance", "Base Frequency")).toEqual([
      "different",
      "3.5 GHz",
      "3.8 GHz",
    ]);
  });

  it("compares the brands and the series by their names", () => {
    const amd = { id: 1, name: "AMD", slug: "amd" };
    const groups = compareParts(Products.CPU, [
      part("A", { brand: amd, series: { id: 10, name: "Ryzen 5", slug: "ryzen-5" } }),
      part("B", { brand: amd, series: null }),
    ]);

    expect(read(groups, "General", "Brand")).toEqual(["same", "AMD", "AMD"]);
    expect(read(groups, "General", "Series")?.[1]).toBe("Ryzen 5");
  });

  it("never takes a missing value for an equal one", () => {
    const groups = compareParts(Products.CPU, [
      part("A", { [Infos.CPU_SPEC]: { socket: "AM4", total_cores: 0, total_threads: 12 } }),
      part("B", { [Infos.CPU_SPEC]: { socket: null, total_cores: 0, total_threads: 16 } }),
      part("C", { [Infos.CPU_SPEC]: null }),
    ]);

    expect(read(groups, "CPU Specs", "Socket")).toEqual(["unknown", "AM4", "No data", "No data"]);
    // Zero is a value.
    expect(read(groups, "CPU Specs", "Total Cores")).toEqual(["unknown", "0", "0", "No data"]);
    expect(read(groups, "CPU Specs", "Total Threads")).toEqual([
      "different",
      "12",
      "16",
      "No data",
    ]);
    // Nobody knows it.
    expect(read(groups, "CPU Specs", "Family")).toBeUndefined();
    expect(groups.map(({ title }) => title)).toEqual(["General", "CPU Specs"]);
  });

  it("matches the items of the lists, whatever their order", () => {
    const usb = { type: "USB", name: "USB-C", count: 1 };
    const audio = { type: "Audio", name: "Jack", count: 2 };
    const groups = compareParts(Products.MAIN, [
      part("A", { [Infos.EXTERNAL_PORTS]: [usb, audio] }),
      part("B", { [Infos.EXTERNAL_PORTS]: [audio] }),
      part("C", { [Infos.EXTERNAL_PORTS]: [] }),
    ]);

    expect(read(groups, "External Ports", "Audio · Jack · Count")).toEqual([
      "unknown",
      "2",
      "2",
      "No data",
    ]);
    // The list of B is known, and does not have it.
    expect(read(groups, "External Ports", "USB · USB-C · Count")).toEqual([
      "different",
      "1",
      "Not listed",
      "No data",
    ]);
  });

  it("keeps an item whose count is not known, and names the PCIe slots", () => {
    const slot = { controller: "CPU", version: 4, width: "x16", count: null };
    const groups = compareParts(Products.MAIN, [
      part("A", { [Infos.MAIN_PCIE]: [slot] }),
      part("B", { [Infos.MAIN_PCIE]: [{ ...slot, version: 5 }] }),
    ]);

    expect(read(groups, "Mainboard PCIe", "CPU · PCIe 4 x16")).toEqual([
      "different",
      "Listed",
      "Not listed",
    ]);
  });

  it("puts the lists of single values in one row", () => {
    const support = (side: string, ...sizes: string[]) =>
      sizes.map((form_factor) => ({ case_side: side, form_factor }));
    const groups = compareParts(Products.CASE, [
      part("A", {
        [Infos.CASE_MAIN]: [{ form_factor: "ATX" }, { form_factor: "ITX" }],
        [Infos.CASE_RADIATOR]: support("Front", "240", "360"),
      }),
      part("B", {
        [Infos.CASE_MAIN]: [{ form_factor: "ITX" }, { form_factor: "ATX" }],
        [Infos.CASE_RADIATOR]: support("Front", "240"),
      }),
    ]);

    const [row] = groups.find(({ title }) => title === "Case Mainboard Support")?.rows ?? [];
    expect(row).toMatchObject({ status: "same", cells: [{ text: "ATX, ITX" }, {}] });
    expect(read(groups, "Case Radiator Support", "Front")).toEqual([
      "different",
      "240, 360",
      "240",
    ]);
  });
});

describe("compareParts in Vietnamese", () => {
  it("names the specifications, the places and the missing values", () => {
    const groups = compareParts(
      Products.CASE,
      [
        part("A", {
          launch_date: "2020-11-04T17:00:00.000Z",
          [Infos.CASE_RADIATOR]: [{ case_side: "Front", form_factor: "240" }],
        }),
        part("B", { [Infos.CASE_RADIATOR]: [] }),
      ],
      "vi"
    );

    expect(read(groups, "Thông tin chung", "Ngày ra mắt")).toEqual([
      "unknown",
      "05/11/2020",
      "Chưa có dữ liệu",
    ]);
    expect(read(groups, "Radiator lắp được", "Mặt trước")).toEqual([
      "unknown",
      "240",
      "Chưa có dữ liệu",
    ]);
  });
});

describe("the address of a comparison", () => {
  it("has the slugs, and reads them back once each", () => {
    expect(compareHref(Products.CPU, ["a-1", "b-2"])).toBe("/compare/cpu?parts=a-1,b-2");
    expect(compareHref(Products.CPU, [])).toBe("/compare/cpu");

    expect(parseSlugs("a-1, b-2,,a-1")).toEqual(["a-1", "b-2"]);
    expect(parseSlugs(["a-1", "b-2"])).toEqual(["a-1", "b-2"]);
    expect(parseSlugs(undefined)).toEqual([]);
  });

  it("leaves out what would open another address of the backend", () => {
    expect(parseSlugs("..,.,a-1")).toEqual(["a-1"]);
  });
});
