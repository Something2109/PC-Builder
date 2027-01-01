import { MapContext } from "../core/types";
import { backPanel } from "./mainboard-back";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("Gigabyte mainboard back panel ports", () => {
  it("maps display, USB, network, audio, S/PDIF, PS/2 and button ports using companion cells", () => {
    const { context, issues } = makeContext();
    const rows = backPanel(
      {
        back: [
          "1 x Q-Flash Plus button",
          "1 x DVI-D port",
          "1 x D-Sub port",
          "1 x HDMI port",
          "1 x DisplayPort",
          "1 x Thunderbolt 4 port",
          "1 x USB Type-C port (DisplayPort)",
          "4 x USB 3.2 Gen 1 ports",
          "8 x USB 2.0/1.1 ports (rear x 4, front x 4 via cable)",
          "1 x PS/2 keyboard/mouse port",
          "1 x RJ-45 port",
          "1 x optical S/PDIF Out connector",
          "3 x audio jacks (Line In, Line Out, Mic In)",
          "front audio connector",
        ],
        graphics: [
          "1 x HDMI port, supporting a maximum resolution of 4096x2160@60 Hz",
          "* Support for HDMI 2.1 version",
          "1 x DisplayPort, supporting a maximum resolution of 5120x2880@60 Hz",
          "* Support for DisplayPort 1.4 version",
          "1 x USB Type-C port, supporting USB 3.2 Gen 2 and DisplayPort video outputs",
          "* Support for HDMI 2.0 version",
        ],
        usb: [],
        lan: ["Realtek 2.5GbE LAN chip (2.5 Gbps/1 Gbps/100 Mbps)"],
        chipset: [],
      },
      context
    );

    expect(rows).toEqual([
      { type: "Interaction", name: "Flash BIOS Button", count: 1 },
      { type: "Display", name: "DVI-D", count: 1 },
      { type: "Display", name: "VGA", count: 1 },
      { type: "Display", name: "HDMI 2.1 Type A, Standard", count: 1 },
      { type: "Display", name: "DisplayPort 1.4", count: 1 },
      { type: "Peripheral", name: "USB 4 Type-C", count: 1 },
      { type: "Peripheral", name: "USB 3.1 Type-C", count: 1 },
      { type: "Peripheral", name: "USB 3.0 Type-A", count: 4 },
      { type: "Peripheral", name: "USB 2.0 Type-A", count: 4 },
      { type: "Peripheral", name: "Dual PS/2", count: 1 },
      { type: "Network", name: "2.5G RJ45 LAN Ethernet", count: 1 },
      { type: "Audio", name: "Optical S/PDIF", count: 1 },
      { type: "Audio", name: "Line-In HD Audio Port", count: 1 },
      { type: "Audio", name: "Line-Out HD Audio Port", count: 1 },
      { type: "Audio", name: "Mic-In HD Audio Port", count: 1 },
    ]);
    expect(issues).toEqual([]);
  });

  it("handles two PS/2 ports, controller+transceiver LAN chips and the 100 Gbps typo", () => {
    const { context, issues } = makeContext();
    const rows = backPanel(
      {
        back: [
          "1 x PS/2 keyboard/mouse port",
          "2 x PS/2 ports (Keyboard/Mouse)",
          "1 x RJ-45 port",
          "1 x LAN (100 Gbps)",
          "1 x coaxial S/PDIF Out connector",
        ],
        graphics: [],
        usb: [],
        lan: ["Realtek RTL8111H GbE LAN chip", "Realtek PHY 10/100/1000 Mbit"],
        chipset: [],
      },
      context
    );

    expect(rows).toEqual([
      { type: "Peripheral", name: "Dual PS/2", count: 1 },
      { type: "Peripheral", name: "Keyboard PS/2", count: 1 },
      { type: "Peripheral", name: "Mouse PS/2", count: 1 },
      { type: "Network", name: "1G RJ45 LAN Ethernet", count: 1 },
      { type: "Network", name: "10/100 RJ45 LAN Ethernet", count: 1 },
      { type: "Audio", name: "Coaxial S/PDIF", count: 1 },
    ]);
    expect(issues).toEqual([]);
  });

  it("skips cable-only USB entries and reports unmapped ports and missing details", () => {
    const { context, issues } = makeContext();
    const rows = backPanel(
      {
        back: [
          "1 x power/reset button",
          "1 x Thunderbolt 3 port",
          "1 x eSATA connector",
          "2 x USB 2.0/1.1 ports (by cable)",
          "1 x USB Type-C port",
          "1 x PS/2 port",
          "1 x RJ-45 port",
          "1 x HDMI port",
          "1 x S/PDIF Out connector",
          "3 x audio jacks",
        ],
        graphics: [],
        usb: [],
        lan: ["Realtek 8100C LAN chip"],
        chipset: [],
      },
      context
    );

    expect(rows).toEqual([]);
    expect(issues).toEqual([
      { field: "external_ports", reason: "no matching port type", value: "1 x power/reset button" },
      { field: "external_ports", reason: "Thunderbolt port", value: "1 x Thunderbolt 3 port" },
      { field: "external_ports", reason: "no matching port type", value: "1 x eSATA connector" },
      { field: "external_ports", reason: "USB speed not stated", value: "1 x USB Type-C port" },
      { field: "external_ports", reason: "no matching port type", value: "1 x PS/2 port" },
      { field: "external_ports", reason: "network speed not stated", value: "1 x RJ-45 port" },
      { field: "external_ports", reason: "HDMI version not stated", value: "1 x HDMI port" },
      {
        field: "external_ports",
        reason: "S/PDIF type not stated",
        value: "1 x S/PDIF Out connector",
      },
      { field: "external_ports", reason: "audio jacks not detailed", value: "3 x audio jacks" },
    ]);
  });

  it("reports shared Line-In/Mic-In audio jacks and mismatched counts", () => {
    const { context, issues } = makeContext();
    const rows = backPanel(
      {
        back: ["2 x audio jacks (Line In/Mic In, Line Out)", "3 x audio jacks (Line In, Line Out)"],
        graphics: [],
        usb: [],
        lan: [],
        chipset: [],
      },
      context
    );

    expect(rows).toEqual([{ type: "Audio", name: "Line-Out HD Audio Port", count: 1 }]);
    expect(issues).toEqual([
      {
        field: "external_ports",
        reason: "audio jack without a matching type",
        value: "2 x audio jacks (Line In/Mic In, Line Out)",
      },
      {
        field: "external_ports",
        reason: "audio jacks do not add up",
        value: "3 x audio jacks (Line In, Line Out)",
      },
    ]);
  });
});
