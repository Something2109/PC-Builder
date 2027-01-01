import { frontPorts } from "./case-ports";
import { MapContext } from "./types";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("core case front ports", () => {
  it("parses USB ports and combined Audio/Mic jacks", () => {
    const { context, issues } = makeContext();
    expect(frontPorts("USB3.0×2、Gen2 Type-C x1、Audio/Mic×1", context)).toEqual([
      { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
      { type: "Peripheral", name: "USB 3.1 Type-C", count: 1 },
      { type: "Audio", name: "Line-Out/Mic-In HD Audio Port", count: 1 },
    ]);
    expect(issues).toEqual([]);
  });

  it("maps standalone Audio as Line-Out when Mic is also present", () => {
    const { context, issues } = makeContext();
    expect(frontPorts("2 x USB2.0, Audio x1, Mic x1", context)).toEqual([
      { type: "Peripheral", name: "USB 2.0 Type-A", count: 2 },
      { type: "Audio", name: "Line-Out HD Audio Port", count: 1 },
      { type: "Audio", name: "Mic-In HD Audio Port", count: 1 },
    ]);
    expect(issues).toEqual([]);
  });

  it("reports standalone Audio without Mic and unknown ports", () => {
    const { context, issues } = makeContext();
    expect(frontPorts("Audio x1, Card Reader", context)).toEqual([]);
    expect(issues).toEqual([
      { field: "external_ports", reason: "not detailed port", value: "Audio x1" },
      { field: "external_ports", reason: "not detailed port", value: "Card Reader" },
    ]);
  });
});
