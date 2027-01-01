import { MapContext } from "../core/types";
import { internalConnectors, storageInterface } from "./mainboard-internal";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("Gigabyte mainboard internal connectors", () => {
  describe("storageInterface", () => {
    it("deduplicates repeated M.2 slot ids, counts SATA-only M.2 slots and skips irrelevant lines", () => {
      const result = storageInterface([
        "1 x M.2 connector (Socket 3, M key, type 2280, PCIe x4 SSD support) (M2A_CPU)",
        "1 x M.2 connector (Socket 3, M key, type 2280, PCIe x4 SSD support) (M2A_CPU)",
        "1 x M.2 connector (Socket 3, M key, type 2280, SATA SSD support) (M2B_SB)",
        "4 x SATA 6Gb/s connectors",
        "1 x eSATA connector on the back panel",
        "1 x SATA Express connector",
        "* Support depends on installed CPU",
      ]);

      expect(result).toEqual({
        totals: { "M.2 PCIe": 2, SATA: 4 },
        sataOnly: 1,
      });
    });
  });

  describe("internalConnectors", () => {
    it("maps power, fan, USB and storage connectors while ignoring headers without tables", () => {
      const { context, issues } = makeContext();
      const rows = internalConnectors(
        {
          internal: [
            "1 x 24-pin ATX main power connector",
            "1 x 8-pin ATX 12V power connector",
            "1 x CPU fan header",
            "1 x water cooling CPU fan header",
            "3 x system fan headers",
            "2 x USB 3.2 Gen 1 headers",
            "1 x USB Type-C header",
            "8 x USB 2.0/1.1 connectors (support 4 ports by cable)",
            "4 x SATA 6Gb/s connectors",
            "2 x M.2 Socket 3 connectors",
            "1 x front panel header",
            "1 x front panel audio header",
            "1 x Trusted Platform Module header",
            "1 x Clear CMOS jumper",
          ],
          storage: [],
          usb: [
            "1 x USB Type-C port with USB 3.2 Gen 2 support, available through the internal USB header",
          ],
          power: [],
        },
        context
      );

      expect(rows).toEqual({
        power: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 1 },
        ],
        fan: [
          { type: "CPU", connector: "Unknown", count: 1 },
          { type: "AIO Pump", connector: "Unknown", count: 1 },
          { type: "Chassis", connector: "Unknown", count: 3 },
        ],
        storage: [
          { form_factor: "SATA", count: 4 },
          { form_factor: "M.2 PCIe", count: 2 },
        ],
        usb: [
          { generation: "3.0", connector: "Type-A", count: 2 },
          { generation: "2.0", connector: "Type-A", count: 2 },
        ],
      });
      expect(issues).toEqual([
        {
          field: "mainboard_usb",
          reason: "USB speed not stated",
          value: "1 x USB Type-C header",
        },
      ]);
    });

    it("falls back to the legacy power cell and reports missing pin counts", () => {
      const ok = makeContext();
      expect(
        internalConnectors(
          {
            internal: [],
            storage: [],
            usb: [],
            power: ["20-pin ATX power connector and 4-pin ATX 12V power connector"],
          },
          ok.context
        ).power
      ).toEqual([]);
      expect(ok.issues).toEqual([]);

      const vague = makeContext();
      expect(
        internalConnectors(
          {
            internal: [],
            storage: [],
            usb: [],
            power: ["ATX power connector and ATX 12V connector"],
          },
          vague.context
        ).power
      ).toEqual([]);
      expect(vague.issues).toEqual([
        {
          field: "mainboard_power",
          reason: "number of pins not stated",
          value: "ATX power connector and ATX 12V connector",
        },
      ]);
    });

    it("completes missing storage types from Storage Interface and subtracts SATA-only M.2 slots", () => {
      const { context, issues } = makeContext();
      const rows = internalConnectors(
        {
          internal: ["4 x SATA 6Gb/s connectors"],
          storage: [
            "1 x M.2 connector (PCIe x4 SSD support) (M2A)",
            "1 x M.2 connector (SATA SSD support) (M2B)",
          ],
          usb: [],
          power: [],
        },
        context
      );

      expect(rows.storage).toEqual([
        { form_factor: "SATA", count: 4 },
        { form_factor: "M.2 PCIe", count: 1 },
      ]);
      expect(issues).toEqual([
        { field: "mainboard_storage", reason: "M.2 slot for SATA drives only", value: "1 x M.2" },
      ]);
    });

    it("reports unsupported, extension-cable, onboard-port and unknown connectors", () => {
      const { context, issues } = makeContext();
      internalConnectors(
        {
          internal: [
            "1 x USB extension cable header",
            "1 x fan extension cable header",
            "1 x 2-pin power connector",
            "1 x SATA Express connector",
            "1 x USB 3.2 Gen 1 port",
            "1 x mystery header",
          ],
          storage: [],
          usb: [],
          power: [],
        },
        context
      );

      expect(issues).toEqual([
        {
          field: "mainboard_usb",
          reason: "header of an extension cable",
          value: "1 x USB extension cable header",
        },
        {
          field: "mainboard_fan",
          reason: "header of an extension cable",
          value: "1 x fan extension cable header",
        },
        {
          field: "mainboard_power",
          reason: "no matching power connector",
          value: "1 x 2-pin power connector",
        },
        {
          field: "mainboard_storage",
          reason: "no matching drive connector",
          value: "1 x SATA Express connector",
        },
        {
          field: "mainboard_usb",
          reason: "port on the board, not a header",
          value: "1 x USB 3.2 Gen 1 port",
        },
        {
          field: "mainboard_storage",
          reason: "unknown connector",
          value: "1 x mystery header",
        },
      ]);
    });
  });
});
