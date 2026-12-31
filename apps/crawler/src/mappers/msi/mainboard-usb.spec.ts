import { RecordReader } from "../core/reader";
import { MapContext } from "../core/types";
import { usbName, usbPorts } from "./mainboard-usb";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("MSI mainboard USB helpers", () => {
  it("reads the generation from the leading USB name only", () => {
    expect(usbName("USB 3.2 Gen2x2 (SuperSpeed USB 20Gbps) Type-C port")).toBe("3.2");
    expect(usbName("USB 3.2 Gen1 5Gbps Type-A")).toBe("3.0");
    expect(usbName("USB 2.0")).toBe("2.0");
    expect(usbName("USB 5Gbps")).toBe("3.0");
    expect(usbName("USB 10Gbps")).toBe("3.1");
    expect(usbName("USB 20Gbps Type-C port")).toBe("3.2");
    expect(usbName("USB 10 Gbps Type-C")).toBe("3.1");
    expect(usbName("USB 40Gbps Type-C")).toBe("4");
    expect(usbName("USB 480Mbps")).toBe("2.0");
    expect(usbName("USB 12Mbps")).toBe("1.0");
    expect(usbName("USB 3.1")).toBeUndefined();
    expect(usbName("USB 3.2")).toBeUndefined();
    expect(usbName("USB 10")).toBeUndefined();
    expect(usbName("USB 9.9")).toBeUndefined();
  });

  it("parses placed (Rear)/(Front) listings and deduplicates repeated entries", () => {
    const { context, issues } = makeContext();
    const record = new RecordReader({
      USB: "4x USB 2.0 (Rear)4x USB 2.0 ports (Rear)2x USB 5Gbps Type A (Front)",
    });

    expect(usbPorts(record, context)).toEqual([
      {
        generation: "2.0",
        connector: "Type-A",
        count: 4,
        place: "rear",
        text: "4x USB 2.0 (Rear)",
      },
      {
        generation: "3.0",
        connector: "Type-A",
        count: 2,
        place: "front",
        text: "2x USB 5Gbps Type A (Front)",
      },
    ]);
    expect(issues).toEqual([]);
  });

  it("splits described USB listings across back panel and internal headers", () => {
    const { context, issues } = makeContext();
    const record = new RecordReader({
      USB:
        "6x USB 3.2 Gen 1 5Gbps ports (4 Type-A ports on the back panel, 2 ports through the internal connector) " +
        "2x USB 10Gbps Type-A & Type-C (back panel)",
    });

    expect(usbPorts(record, context)).toEqual([
      {
        generation: "3.0",
        connector: "Type-A",
        count: 4,
        place: "rear",
        text: "6x USB 3.2 Gen 1 5Gbps ports (4 Type-A ports on the back panel, 2 ports through the internal connector)",
      },
      {
        generation: "3.0",
        connector: undefined,
        count: 2,
        place: "front",
        text: "6x USB 3.2 Gen 1 5Gbps ports (4 Type-A ports on the back panel, 2 ports through the internal connector)",
      },
      {
        generation: "3.1",
        connector: "Type-A",
        count: 1,
        place: "rear",
        text: "2x USB 10Gbps Type-A & Type-C (back panel)",
      },
      {
        generation: "3.1",
        connector: "Type-C",
        count: 1,
        place: "rear",
        text: "2x USB 10Gbps Type-A & Type-C (back panel)",
      },
    ]);
    expect(issues).toEqual([]);
  });

  it("falls back to USB text stored as a key name", () => {
    const { context, issues } = makeContext();
    const record = new RecordReader({
      "2x USB 2.0\n(2 ports on the back panel)": "",
    });

    expect(usbPorts(record, context)).toEqual([
      {
        generation: "2.0",
        connector: "Type-A",
        count: 2,
        place: "rear",
        text: "2x USB 2.0 (2 ports on the back panel)",
      },
    ]);
    expect(issues).toEqual([]);
  });

  it("reports mismatched totals, missing places and unknown generations", () => {
    const { context, issues } = makeContext();
    const record = new RecordReader({
      USB:
        "5x USB 3.2 Gen 1 (2 Type-A on the back panel, 2 ports through internal) " +
        "2x USB 5Gbps Type-A 1x USB 9.9 (back panel)",
    });

    expect(usbPorts(record, context)).toEqual([]);
    expect(issues).toEqual([
      {
        field: "external_ports",
        reason: "the USB ports do not add up",
        value: "5x USB 3.2 Gen 1 (2 Type-A on the back panel, 2 ports through internal) ",
      },
      {
        field: "external_ports",
        reason: "the place of the ports is not stated",
        value: "2x USB 5Gbps Type-A",
      },
      {
        field: "external_ports",
        reason: "unknown USB generation",
        value: "1x USB 9.9 (back panel)",
      },
    ]);
  });
});
