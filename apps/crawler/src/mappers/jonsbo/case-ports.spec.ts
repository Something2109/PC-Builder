import { MapContext } from "../core/types";
import { frontPorts } from "./case-ports";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("Jonsbo case front ports", () => {
  it("returns an empty list when undefined", () => {
    const { context, issues } = makeContext();
    expect(frontPorts(undefined, context)).toEqual([]);
    expect(issues).toEqual([]);
  });

  it("maps USB, combined 2-in-1 audio and power button ports", () => {
    const { context, issues } = makeContext();
    expect(
      frontPorts("USB3.2 Gen 2 Type-C*1 / 2*USB3.0 / AUDIO*1+MIC*1(2 in 1) / POWER*1", context)
    ).toEqual([
      { type: "Peripheral", name: "USB 3.1 Type-C", count: 1 },
      { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
      { type: "Audio", name: "Line-Out/Mic-In HD Audio Port", count: 1 },
      { type: "Interaction", name: "Power Button", count: 1 },
    ]);
    expect(issues).toEqual([]);
  });

  it("maps separate audio and mic jacks", () => {
    const { context, issues } = makeContext();
    expect(frontPorts("USB3.0*2 / Audio*1 & Mic*1", context)).toEqual([
      { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
      { type: "Audio", name: "Line-Out HD Audio Port", count: 1 },
      { type: "Audio", name: "Mic-In HD Audio Port", count: 1 },
    ]);
    expect(issues).toEqual([]);
  });

  it("reports USB ports without speed and ambiguous audio labels", () => {
    const { context, issues } = makeContext();
    expect(frontPorts("Type-C*1 / Audio & Mic*1", context)).toEqual([]);
    expect(issues).toEqual([
      { field: "external_ports", reason: "USB port without its speed", value: "Type-C*1" },
      {
        field: "external_ports",
        reason: "audio jacks not detailed",
        value: "Type-C*1 / Audio & Mic*1",
      },
    ]);
  });
});
