import { Infos, Products } from "@pc-builder/shared/part";

import { finalize } from "./finalize";
import { RecordReader, cleanText } from "./reader";
import { mapRecord } from "./run";
import * as Values from "./values";

describe("cleanText", () => {
  it("turns tags into lines and decodes entities", () => {
    expect(cleanText("<ol>\n<li>LGA1700&nbsp;socket <sup>®</sup></li><li>&lt;0.5W</li></ol>")).toBe(
      "LGA1700 socket ®\n<0.5W"
    );
  });

  it("has no value for placeholders", () => {
    expect(cleanText(" N/A ")).toBeUndefined();
    expect(cleanText("<br>")).toBeUndefined();
  });
});

describe("RecordReader", () => {
  it("finds keys despite footnotes, colons and case, and lists the unread ones", () => {
    const record = new RecordReader({
      "Speed{{Footnote.N70720}}": "1",
      "Size : ": "2",
      Other: "3",
    });

    expect(record.text("speed")).toBe("1");
    expect(record.unread()).toEqual(["Size : ", "Other"]);
    expect(record.text("Size")).toBe("2");
    record.ignore(/^oth/i);
    expect(record.unread()).toEqual([]);
  });
});

describe("finalize", () => {
  const basic = { part: Products.MAIN, brand: "MSI", name: "Board", code_name: "Board" };

  it("merges the rows sharing a primary key", () => {
    const slot = { controller: "Chipset", version: 3, width: "x1", count: 1 } as const;
    const { part, issues } = finalize({ ...basic, [Infos.MAIN_PCIE]: [slot, slot] });

    expect(part?.mainboard_pcie).toEqual([{ ...slot, count: 2 }]);
    expect(issues).toEqual([]);
  });

  it("drops and reports invalid attributes and rows without a key", () => {
    const { part, issues } = finalize({
      ...basic,
      [Infos.MAIN_SPEC]: { socket: "AM5", form_factor: "XL" as never },
      [Infos.MAIN_PCIE]: [{ version: 3, count: 1 }],
    });

    expect(part?.mainboard_spec).toEqual({ socket: "AM5" });
    expect(part?.mainboard_pcie).toBeUndefined();
    expect(issues.map(({ field }) => field)).toEqual([
      "mainboard_spec.form_factor",
      "mainboard_pcie",
    ]);
  });

  it("refuses a part without a code name", () => {
    expect(finalize({ ...basic, code_name: undefined }).part).toBeNull();
  });
});

describe("mapRecord", () => {
  it("fills in the product and the brand", () => {
    const { parts } = mapRecord(
      "MSI",
      {
        file: "",
        product: Products.PSU,
        map: (record) => ({ name: record.text("Model"), code_name: record.text("Model") }),
      },
      { Model: " MAG A650 " }
    );

    expect(parts).toEqual([{ part: "psu", brand: "MSI", name: "MAG A650", code_name: "MAG A650" }]);
  });
});

describe("values", () => {
  it("reads quantities with their unit", () => {
    expect(Values.number("Up to 13,600 MB/s")).toBe(13600);
    expect(Values.number("8 pin, 750 W", /W/)).toBe(750);
    expect(Values.gigahertz("4.70 GHz / 2610 MHz")).toEqual([4.7, 2.61]);
    expect(Values.dataRates("21 Gbps")).toEqual([21000]);
    expect(Values.driveCapacity("1000GB")).toBe(1024);
    expect(Values.driveCapacity("1TB")).toBe(1024);
    expect(Values.driveCapacity("500GB")).toBe(500);
    expect(Values.megabytes("384 MB")).toEqual([384]);
  });

  it("reads dimensions in mm", () => {
    expect(Values.dimensions("Dimensions : 277 x 119 x 27mm")).toEqual([277, 119, 27]);
    expect(Values.dimensions("27.7 x 12.0 x 2.7cm")).toEqual([277, 120, 27]);
    expect(Values.dimensions("300 x 120 x 50 mm\n11.81 x 4.72 x 1.97 inch")).toEqual([
      300, 120, 50,
    ]);
    expect(Values.dimensions("L=336 x W=140 x H=62 mm")).toEqual([336, 140, 62]);
    expect(Values.dimensions("no size")).toEqual([]);
  });

  it("reads dates", () => {
    expect(Values.launchDate("Q3'22")?.toISOString()).toBe("2022-07-01T00:00:00.000Z");
    expect(Values.launchDate("Q1'99")?.toISOString()).toBe("1999-01-01T00:00:00.000Z");
    expect(Values.launchDate("12/13/2022")?.toISOString()).toBe("2022-12-13T00:00:00.000Z");
  });

  it("writes sockets one way", () => {
    expect(Values.socket("FCLGA1700")).toBe("LGA1700");
    expect(Values.socket("FCLGA2011-3")).toBe("LGA2011-3");
    expect(Values.socket("AMD Socket AM5")).toBe("AM5");
    expect(Values.socket("AM3+")).toBe("AM3+");
    expect(Values.socket("Socket sTRX4")).toBe("sTRX4");
    expect(Values.socket("sTR5")).toBe("sTR5");
    expect(Values.coolerSockets("Intel: LGA 1851, 1700, 115x AMD: AM5,AM4")).toEqual([
      "LGA1851",
      "LGA1700",
      "LGA1150",
      "LGA1151",
      "LGA1155",
      "LGA1156",
      "AM5",
      "AM4",
    ]);
  });

  it("reads enumerated names", () => {
    expect(Values.mainboardFormFactors("Mini ITX / Micro-ATX / ATX / E-ATX")).toEqual([
      "Mini-ITX",
      "microATX",
      "ATX",
      "EATX",
    ]);
    expect(Values.efficiency("80 PLUS Gold (up to 92%)")).toBe("80 PLUS Gold");
    expect(Values.efficiency("80Plus")).toBe("80 Plus");
    expect(Values.graphicMemoryType("16GB GDDR6X")).toBe("GDDR6X");
    expect(Values.memoryType("DDR5 UDIMM")).toBe("DDR5");
    expect(Values.memoryType("LPDDR5")).toBeUndefined();
    expect(Values.usbGeneration("USB 3.2 Gen 2x2")).toBe("3.2");
    expect(Values.usbGeneration("USB4")).toBe("4");
    expect(Values.hdmi("2.1b")).toBe("HDMI 2.1b Type A, Standard");
    expect(Values.displayPort("1.4a")).toBe("DisplayPort 1.4a");
  });
});
