import { MapContext } from "../core/types";
import { boardChipset, boardSocket, formFactor, memory } from "./mainboard-spec";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("Gigabyte mainboard spec helpers", () => {
  describe("boardSocket", () => {
    it("picks the compatible socket for multi-generation AMD listings", () => {
      expect(boardSocket("Support for AM3+/AM3 processors")).toBe("AM3+");
      expect(boardSocket("Socket AM3/AM2+/AM2 processors")).toBe("AM2+");
      expect(boardSocket("Socket AM3/AM2")).toBe("AM2+");
      expect(boardSocket("Socket AM2")).toBe("AM2");
      expect(boardSocket("Socket FS1b")).toBe("AM1");
      expect(boardSocket("Slot A processors")).toBe("Slot A");
    });

    it("handles modern, compact, legacy and implied sockets", () => {
      expect(boardSocket("LGA1700 socket")).toBe("LGA1700");
      expect(boardSocket("socketTR4")).toBe("sTR4");
      expect(boardSocket("Socket 478")).toBe("PGA478");
      expect(boardSocket("PGA423-pin socket")).toBe("PGA423");
      expect(boardSocket("Socket 775")).toBe("LGA775");
      expect(boardSocket("Socket 939")).toBe("Socket 939");
      expect(boardSocket("Socket A")).toBe("Socket A");
      expect(boardSocket("Supports Intel® Core™ 2 and Pentium® D processors")).toBe("LGA775");
      expect(boardSocket("Supports Intel Core i7 processors", "X79")).toBe("LGA2011");
      expect(boardSocket("Built-in Intel Celeron", "X79")).toBeUndefined();
    });
  });

  describe("boardChipset", () => {
    it("extracts Intel, NVIDIA, VIA, SiS and ATI chipsets while skipping south bridges", () => {
      expect(
        boardChipset([
          "North Bridge: Intel",
          "® P45 Express Chipset",
          "South Bridge: Intel® ICH10R",
        ])
      ).toBe("P45");
      expect(boardChipset(["Intel® Z790 Express Chipset"])).toBe("Z790");
      expect(boardChipset(["Intel® 82845GE GMCH"])).toBe("845GE");
      expect(boardChipset(["North Bridge: NVIDIA GeForce 6100 / nForce 430"])).toBe(
        "GeForce 6100 / nForce 430"
      );
      expect(boardChipset(["North Bridge: NVIDIA nForce 570 SLI"])).toBe("nForce 570 SLI");
      expect(boardChipset(["North Bridge: NVIDIA nForce2 Ultra 400"])).toBe("nForce2 Ultra 400");
      expect(boardChipset(["North Bridge: VIA VT8366 (KT266)"])).toBe("KT266");
      expect(boardChipset(["VIA P4M800Pro"])).toBe("P4M800 Pro");
      expect(boardChipset(["North Bridge: SiS 661FX"])).toBe("SiS661FX");
      expect(boardChipset(["North Bridge: ATI RS480"])).toBe("RS480");
    });

    it("returns undefined when empty or only a south bridge is listed", () => {
      expect(boardChipset([])).toBeUndefined();
      expect(boardChipset(["South Bridge: Intel ICH7"])).toBeUndefined();
    });
  });

  describe("formFactor", () => {
    it("parses valid form factors, fixes mirco typo and ignores chassis support notes", () => {
      const { context, issues } = makeContext();
      expect(formFactor([], context)).toBeUndefined();
      expect(formFactor(["ATX Form Factor; 30.5cm x 24.4cm"], context)).toBe("ATX");
      expect(formFactor(["Mirco ATX Form Factor"], context)).toBe("microATX");
      expect(formFactor(["Mini-ITX Form Factor", "Chassis support ATX"], context)).toBe("Mini-ITX");
      expect(issues).toEqual([]);
    });

    it("rejects unsupported sizes and reports an issue", () => {
      const { context, issues } = makeContext();
      expect(formFactor(["XL-ATX Form Factor"], context)).toBeUndefined();
      expect(formFactor(["Flex-ATX"], context)).toBeUndefined();
      expect(issues).toEqual([
        {
          field: "mainboard_spec.form_factor",
          reason: "no matching form factor",
          value: "XL-ATX Form Factor",
        },
        {
          field: "mainboard_spec.form_factor",
          reason: "no matching form factor",
          value: "Flex-ATX",
        },
      ]);
    });
  });

  describe("memory", () => {
    it("returns an empty object when there are no lines", () => {
      const { context, issues } = makeContext();
      expect(memory([], context)).toEqual({});
      expect(issues).toEqual([]);
    });

    it("parses DDR5, DDR II and DDR1 specs", () => {
      const { context, issues } = makeContext();
      expect(memory(["4 x DDR5 DIMM sockets supporting up to 192 GB"], context)).toEqual({
        ram_form_factor: "DIMM",
        ram_interface: "DDR5",
        ram_slot: 4,
      });
      expect(memory(["2 x DDR II DIMM sockets"], context)).toEqual({
        ram_form_factor: "DIMM",
        ram_interface: "DDR2",
        ram_slot: 2,
      });
      expect(memory(["4 x 1.8V DDR DIMM sockets", "Support for DDR 400/333/266"], context)).toEqual(
        {
          ram_form_factor: "DIMM",
          ram_interface: "DDR1",
          ram_slot: 4,
        }
      );
      expect(issues).toEqual([]);
    });

    it("takes the maximum slot count per memory type across repeated processor lines", () => {
      const { context, issues } = makeContext();
      expect(memory(["4 x DDR4 DIMM sockets", "8 x DDR4 DIMM sockets"], context)).toEqual({
        ram_form_factor: "DIMM",
        ram_interface: "DDR4",
        ram_slot: 8,
      });
      expect(issues).toEqual([]);
    });

    it("sums grouped DIMM slots from a DIMM slots label", () => {
      const { context, issues } = makeContext();
      expect(memory(["DIMM slots: 2 DIMMs for DDR2, 4 DIMMs for DDR"], context)).toEqual({
        ram_form_factor: "DIMM",
        ram_interface: "DDR2",
        ram_slot: 6,
      });
      expect(issues).toEqual([]);
    });

    it("reports issues for multiple memory types or missing type and slot count", () => {
      const multi = makeContext();
      expect(memory(["2 x DDR3 DIMM sockets", "2 x DDR2 DIMM sockets"], multi.context)).toEqual({
        ram_form_factor: "DIMM",
        ram_interface: undefined,
        ram_slot: 4,
      });
      expect(multi.issues).toEqual([
        {
          field: "mainboard_spec.ram_interface",
          reason: "several memory types on one board",
          value: "2 x DDR3 DIMM sockets / 2 x DDR2 DIMM sockets",
        },
      ]);

      const missing = makeContext();
      expect(memory(["No memory info"], missing.context)).toEqual({
        ram_form_factor: undefined,
        ram_interface: undefined,
        ram_slot: undefined,
      });
      expect(missing.issues).toEqual([
        {
          field: "mainboard_spec.ram_interface",
          reason: "no matching type",
          value: "No memory info",
        },
        {
          field: "mainboard_spec.ram_slot",
          reason: "number of slots not stated",
          value: "No memory info",
        },
      ]);
    });
  });
});
