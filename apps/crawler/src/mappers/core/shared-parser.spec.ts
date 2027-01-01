import { ExternalPorts, InternalConnectors } from "@pc-builder/shared/interface";
import { Infos, Information } from "@pc-builder/shared/part";
import { parseConnectorString, parseSingleValue } from "@pc-builder/shared/part/mapper/parser";
import { z } from "zod";

describe("parseSingleValue", () => {
  describe("numbers", () => {
    it("returns numbers as-is and rejects non-string non-number or empty inputs", () => {
      expect(parseSingleValue(16, "total_cores", z.number())).toBe(16);
      expect(parseSingleValue(0, "total_cores", z.number())).toBe(0);
      expect(parseSingleValue(null, "total_cores", z.number())).toBeUndefined();
      expect(parseSingleValue(true, "total_cores", z.number())).toBeUndefined();
      expect(parseSingleValue("   ", "total_cores", z.number())).toBeUndefined();
    });

    it("extracts PCIe versions in range 1 to 6 instead of matching lane width", () => {
      expect(parseSingleValue("PCIe 5.0 x16", "version", z.number())).toBe(5);
      expect(parseSingleValue("PCIe 3.1 x4", "version", z.number())).toBe(3.1);
      expect(parseSingleValue("PCIe 7.0 x16", "version", z.number())).toBeUndefined();
      expect(parseSingleValue("PCIe slot x16", "version", z.number())).toBeUndefined();
      expect(parseSingleValue("USB 3.2", "version", z.number())).toBe(3.2);
    });

    it("converts memory, frequency, and length units based on the target key", () => {
      expect(parseSingleValue("2 TB", "capacity", z.number())).toBe(2048);
      expect(parseSingleValue("512 MB", "size", z.number())).toBe(0.5);
      expect(parseSingleValue("1 GB", "L3_cache", z.number())).toBe(1024);
      expect(parseSingleValue("512 KB", "L2_cache", z.number())).toBe(0.5);
      expect(parseSingleValue("2048 GB", "tbw", z.number())).toBe(2);

      expect(parseSingleValue("3600 MHz", "base_frequency", z.number())).toBe(3.6);
      expect(parseSingleValue("2400 MHz", "boost_clock", z.number())).toBe(2.4);
      expect(parseSingleValue("3.2 GHz", "speed", z.number())).toBe(3200);
      expect(parseSingleValue("4.8 GHz", "ram_clock", z.number())).toBe(4800);

      expect(parseSingleValue("30.5 cm", "length", z.number())).toBe(305);
      expect(parseSingleValue("0.12 m", "height", z.number())).toBe(120);
      expect(parseSingleValue("244 mm", "width", z.number())).toBe(244);
      expect(parseSingleValue("2.5 cm", "thickness", z.number())).toBe(25);
    });

    it("falls back to the first numeric match and stops at commas", () => {
      expect(parseSingleValue("Up to 125 W", "tdp", z.number())).toBe(125);
      expect(parseSingleValue("-10 dB", "noise", z.number())).toBe(-10);
      expect(parseSingleValue("1,200 W", "wattage", z.number())).toBe(1);
      expect(parseSingleValue("1 tb", "capacity", z.number())).toBe(1);
      expect(parseSingleValue("no numbers", "tdp", z.number())).toBeUndefined();
    });
  });

  describe("dates", () => {
    it("parses Date objects, quarters, and date strings", () => {
      const now = new Date("2025-01-02T00:00:00.000Z");
      expect(parseSingleValue(now, "launch_date", z.date())).toBe(now);
      expect(parseSingleValue("Q3'22", "launch_date", z.date())?.toISOString()).toBe(
        "2022-07-01T00:00:00.000Z"
      );
      expect(parseSingleValue("Q1 2024", "launch_date", z.date())?.toISOString()).toBe(
        "2024-01-01T00:00:00.000Z"
      );
      expect(parseSingleValue("q4_23", "launch_date", z.date())?.toISOString()).toBe(
        "2023-10-01T00:00:00.000Z"
      );
      expect(parseSingleValue("2024-05-15", "launch_date", z.date())?.toISOString()).toBe(
        "2024-05-15T00:00:00.000Z"
      );
    });

    it("maps two-digit quarter years into the 2000s and rejects invalid values", () => {
      expect(parseSingleValue("Q1'99", "launch_date", z.date())?.toISOString()).toBe(
        "2099-01-01T00:00:00.000Z"
      );
      expect(parseSingleValue("TBD", "launch_date", z.date())).toBeUndefined();
      expect(parseSingleValue("   ", "launch_date", z.date())).toBeUndefined();
      expect(parseSingleValue(123, "launch_date", z.date())).toBeUndefined();
    });
  });

  describe("arrays", () => {
    it("extracts numbers from strings and arrays", () => {
      expect(parseSingleValue("16, 32.5, 64", "vals", z.array(z.number()))).toEqual([16, 32.5, 64]);
      expect(parseSingleValue("-5, 10", "vals", z.array(z.number()))).toEqual([5, 10]);
      expect(parseSingleValue("no nums", "vals", z.array(z.number()))).toBeUndefined();
      expect(parseSingleValue([1, "2.5", "bad", 3], "vals", z.array(z.number()))).toEqual([
        1, 2.5, 3,
      ]);
      expect(parseSingleValue(42, "vals", z.array(z.number()))).toBeUndefined();
    });

    it("splits strings and filters invalid entries for non-numeric arrays", () => {
      expect(
        parseSingleValue("DDR4 | DDR5, LPDDR5;\nDDR3", "types", z.array(InternalConnectors.RAM))
      ).toEqual(["DDR4", "DDR5", "LPDDR5", "DDR3"]);
      expect(parseSingleValue(" | , ", "types", z.array(InternalConnectors.RAM))).toEqual([]);
      expect(
        parseSingleValue([" DDR4 ", "invalid", "DDR5"], "types", z.array(InternalConnectors.RAM))
      ).toEqual(["DDR4", "DDR5"]);
      expect(parseSingleValue(123, "types", z.array(InternalConnectors.RAM))).toBeUndefined();
    });
  });

  describe("enums", () => {
    it("infers DDR memory types and prefers the longest graphics memory match", () => {
      expect(parseSingleValue("DDR5-6400", "type", InternalConnectors.RAM)).toBe("DDR5");
      expect(parseSingleValue("LPDDR5X-8533", "type", InternalConnectors.RAM)).toBe("LPDDR5X");
      expect(parseSingleValue("DDR 1600", "type", InternalConnectors.RAM)).toBe("DDR3");
      expect(parseSingleValue("DDR 800", "type", InternalConnectors.RAM)).toBe("DDR2");
      expect(parseSingleValue("DDR 400", "type", InternalConnectors.RAM)).toBe("DDR1");
      expect(parseSingleValue("5200 MT/s", "type", InternalConnectors.RAM)).toBe("DDR5");
      expect(parseSingleValue("3200 MHz", "type", InternalConnectors.RAM)).toBe("DDR4");
      expect(parseSingleValue("1333", "type", InternalConnectors.RAM)).toBe("DDR3");
      expect(parseSingleValue("667", "type", InternalConnectors.RAM)).toBe("DDR2");
      expect(parseSingleValue("400", "type", InternalConnectors.RAM)).toBe("DDR1");

      expect(parseSingleValue("16GB GDDR6X", "type", InternalConnectors.SGRAM)).toBe("GDDR6X");
      expect(parseSingleValue("HBM2E", "type", InternalConnectors.SGRAM)).toBe("HBM2E");
    });

    it("matches exact case-insensitive options before longest partial match", () => {
      const formFactor = z.enum(["ATX", "microATX", "Mini-ITX", "EATX"]);
      expect(parseSingleValue("microatx", "form_factor", formFactor)).toBe("microATX");
      expect(parseSingleValue("Supports Mini-ITX and ATX", "form_factor", formFactor)).toBe(
        "Mini-ITX"
      );
      expect(parseSingleValue("BTX", "form_factor", formFactor)).toBeUndefined();
      expect(parseSingleValue(123, "form_factor", formFactor)).toBeUndefined();
    });
  });

  describe("unions, booleans, strings, and defaults", () => {
    it("normalizes short HDMI names and validates display port unions", () => {
      expect(parseSingleValue("HDMI 2.1a", "name", ExternalPorts.Display.Schema)).toBe(
        "HDMI 2.1a Type A, Standard"
      );
      expect(parseSingleValue("HDMI 2.1b Type C, Mini", "name", ExternalPorts.Display.Schema)).toBe(
        "HDMI 2.1b Type C, Mini"
      );
      expect(parseSingleValue("DisplayPort 1.4a", "name", ExternalPorts.Display.Schema)).toBe(
        "DisplayPort 1.4a"
      );
      expect(parseSingleValue("DVI-D", "name", ExternalPorts.Display.Schema)).toBe("DVI-D");
      expect(parseSingleValue("unknown-port", "name", ExternalPorts.Display.Schema)).toBe(
        "unknown-port"
      );
      expect(parseSingleValue("42", "val", z.union([z.number(), z.string()]))).toBe(42);
    });

    it("parses booleans and strings and unwraps optional or nullable schemas", () => {
      expect(parseSingleValue(true, "flag", z.boolean())).toBe(true);
      expect(parseSingleValue(false, "flag", z.boolean())).toBe(false);
      expect(parseSingleValue("YES", "flag", z.boolean())).toBe(true);
      expect(parseSingleValue(" true ", "flag", z.boolean())).toBe(true);
      expect(parseSingleValue("1", "flag", z.boolean())).toBe(true);
      expect(parseSingleValue("No", "flag", z.boolean())).toBe(false);
      expect(parseSingleValue("0", "flag", z.boolean())).toBe(false);
      expect(parseSingleValue("maybe", "flag", z.boolean())).toBeUndefined();
      expect(parseSingleValue(1, "flag", z.boolean())).toBeUndefined();

      expect(parseSingleValue("  hello  ", "name", z.string().nullable().optional())).toBe("hello");
      expect(parseSingleValue(123, "name", z.string())).toBe("123");
      expect(parseSingleValue(null, "name", z.string())).toBeUndefined();
      expect(parseSingleValue("raw", "custom", z.any())).toBe("raw");
    });
  });
});

describe("parseConnectorString", () => {
  const portShape = Information.Schemas[Infos.GRAPHIC_CARD_PORT].DTO.shape;
  const pcieShape = Information.Schemas[Infos.MAIN_PCIE].DTO.shape;

  it("parses display port strings with and without count multipliers", () => {
    expect(parseConnectorString("3x DisplayPort 1.4a", portShape)).toEqual({
      count: 3,
      type: "DisplayPort",
      name: "DisplayPort 1.4a",
    });
    expect(parseConnectorString("2 * HDMI 2.1a", portShape)).toEqual({
      count: 2,
      type: "HDMI",
      name: "HDMI 2.1a Type A, Standard",
    });
    expect(parseConnectorString("VGA", portShape)).toEqual({
      count: 1,
      type: "VGA",
      name: "VGA",
    });
  });

  it("parses MainboardPCIe slots and applies default version, width, and controller", () => {
    expect(parseConnectorString("2x PCIe 5.0 x16", pcieShape)).toEqual({
      count: 2,
      controller: "CPU",
      version: 5,
      width: "x16",
    });
    expect(parseConnectorString("1x PCIe 4.0 x4", pcieShape)).toEqual({
      count: 1,
      controller: "Chipset",
      version: 4,
      width: "x4",
    });
    expect(parseConnectorString("Chipset PCIe 3.0 x16", pcieShape)).toEqual({
      count: 1,
      controller: "Chipset",
      version: 3,
      width: "x16",
    });
    expect(parseConnectorString("PCIe 7.0 x8", pcieShape)).toEqual({
      count: 1,
      controller: "Chipset",
      version: 4,
      width: "x8",
    });
    expect(parseConnectorString("mystery slot", pcieShape)).toEqual({
      count: 1,
      controller: "CPU",
      version: 4,
      width: "x16",
    });
  });

  it("does not add a count field when the target shape omits count", () => {
    expect(parseConnectorString("2x AM5", { socket: z.string() })).toEqual({ socket: "2x AM5" });
  });
});
