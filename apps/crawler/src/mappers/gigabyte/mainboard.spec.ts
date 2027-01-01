import { mapRecord } from "../core/run";
import { MapIssue } from "../core/types";
import Mainboard from "./mainboard";

const lines = (...text: string[]) => text.join("\n");
const mapBoard = (raw: Record<string, unknown>) => mapRecord("Gigabyte", Mainboard, raw);
const describeIssue = ({ field, reason, value }: MapIssue) => `${field}: ${reason}: ${value}`;

describe("Gigabyte mainboard layouts", () => {
  it("maps a current board", () => {
    const { parts, issues } = mapBoard({
      url: "https://www.gigabyte.com/Motherboard/B650M-DS3H-rev-13",
      img: "https://static.gigabyte.com/StaticFile/Image/Global/0a6a9c6523f266bcfff065195e689e08/Product/36813/png/300",
      Model: "B650M DS3H (rev. 1.3)",
      CPU: lines(
        "AMD Socket AM5, support for:",
        "AMD Ryzen™ 7000 / Ryzen™ 8000 / Ryzen™ 9000 Series Processors"
      ),
      Chipset: "AMD B650",
      Memory: lines(
        "4 x DDR5 DIMM sockets supporting up to 256 GB (64 GB single DIMM capacity) of system memory",
        "Support for non-ECC Un-buffered DIMM 1Rx8/2Rx8/1Rx16 memory modules",
        "Support for AMD EXtended Profiles for Overclocking (AMD EXPO™) and Extreme Memory Profile (XMP) memory modules"
      ),
      "Onboard Graphics": lines(
        "Integrated Graphics Processor with AMD Radeon™ Graphics support:",
        "2 x DisplayPorts, supporting a maximum resolution of 3840x2160@144 Hz",
        "* Support for DisplayPort 1.4 version.",
        "1 x HDMI port, supporting a maximum resolution of 4096x2160@60 Hz",
        "* Support for HDMI 2.1 version and HDCP 2.3.",
        "** Support native HDMI 2.1 TMDS compatible ports."
      ),
      LAN: "Realtek® 2.5GbE LAN chip (2.5 Gbps/1 Gbps/100 Mbps)",
      "Expansion Slots": lines(
        "1 x PCI Express x16 slot (PCIEX16), integrated in the CPU:",
        "AMD Ryzen™ 7000 Series Processors support PCIe 4.0 x16 mode",
        "AMD Ryzen™ 8000 Series-Phoenix 1 Processors support PCIe 4.0 x8 mode",
        "AMD Ryzen™ 8000 Series-Phoenix 2 Processors support PCIe 4.0 x4 mode",
        "* The PCIEX16 slot can only support a graphics card or an NVMe SSD.",
        "Chipset:",
        "1 x PCI Express x1 slot, supporting PCIe 3.0 and running at x1 (PCIEX1)"
      ),
      "Storage Interface": lines(
        "1 x M.2 connector (M2A_CPU), integrated in the CPU, supporting Socket 3, M key, type 5110/22110/2580/2280 SSDs:",
        "AMD Ryzen™ 7000 Series Processors support PCIe 4.0 x4/x2 SSDs",
        "AMD Ryzen™ 8000 Series-Phoenix 1 Processors support PCIe 4.0 x4/x2 SSDs",
        "AMD Ryzen™ 8000 Series-Phoenix 2 Processors support PCIe 4.0 x4/x2 SSDs",
        "1 x M.2 connector (M2B_CPU), integrated in the CPU, supporting Socket 3, M key, type 25110/22110/2580/2280 SSDs:",
        "AMD Ryzen™ 7000 Series Processors support PCIe 4.0 x4/x2 SSDs",
        "AMD Ryzen™ 8000 Series-Phoenix 1 Processors support PCIe 4.0 x4/x2 SSDs",
        "AMD Ryzen™ 8000 Series-Phoenix 2 Processors support PCIe 4.0 x2 SSDs",
        "4 x SATA 6Gb/s connectors"
      ),
      USB: lines(
        "CPU:",
        "1 x USB Type-C® port on the back panel, with USB 3.2 Gen 2 support",
        "1 x USB 3.2 Gen 2 Type-A port (red) on the back panel",
        "CPU + USB 2.0 Hub:",
        "4 x USB 2.0/1.1 ports on the back panel",
        "Chipset:",
        "1 x USB Type-C® port with USB 3.2 Gen 2 support, available through the internal USB header",
        "4 x USB 3.2 Gen 1 ports (2 ports on the back panel, 2 ports available through the internal USB header)",
        "4 x USB 2.0/1.1 ports available through the internal USB headers"
      ),
      "Internal I/O Connectors": lines(
        "1 x 24-pin ATX main power connector",
        "1 x 8-pin ATX 12V power connector",
        "1 x CPU fan header",
        "3 x system fan headers",
        "2 x M.2 Socket 3 connectors",
        "4 x SATA 6Gb/s connectors",
        "1 x front panel header",
        "1 x front panel audio header",
        "1 x USB Type-C® header, with USB 3.2 Gen 2 support",
        "1 x USB 3.2 Gen 1 header",
        "2 x USB 2.0/1.1 headers",
        "1 x serial port header",
        "1 x reset button",
        "1 x reset jumper",
        "1 x Clear CMOS jumper"
      ),
      "Back Panel Connectors": lines(
        "4 x USB 2.0/1.1 ports",
        "1 x PS/2 keyboard/mouse port",
        "2 x DisplayPorts",
        "1 x HDMI port",
        "1 x USB 3.2 Gen 2 Type-A port (red)",
        "1 x USB Type-C® port, with USB 3.2 Gen 2 support",
        "1 x Q-Flash Plus button",
        "1 x RJ-45 port",
        "2 x USB 3.2 Gen 1 ports",
        "3 x audio jacks"
      ),
      "Form Factor": "Micro ATX Form Factor; 24.4cm x 24.4cm",
    });
    expect(parts).toEqual([
      {
        part: "mainboard",
        name: "Gigabyte B650M DS3H (rev. 1.3)",
        code_name: "B650M DS3H (rev. 1.3)",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Motherboard/B650M-DS3H-rev-13",
        image_url:
          "https://static.gigabyte.com/StaticFile/Image/Global/0a6a9c6523f266bcfff065195e689e08/Product/36813/png/300",
        mainboard_spec: {
          form_factor: "microATX",
          socket: "AM5",
          chipset: "B650",
          ram_form_factor: "DIMM",
          ram_interface: "DDR5",
          ram_slot: 4,
        },
        mainboard_power: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 1 },
        ],
        mainboard_pcie: [
          { controller: "CPU", version: 4, width: "x16", count: 1 },
          { controller: "Chipset", version: 3, width: "x1", count: 1 },
        ],
        mainboard_storage: [
          { form_factor: "M.2 PCIe", count: 2 },
          { form_factor: "SATA", count: 4 },
        ],
        mainboard_usb: [
          { generation: "3.1", connector: "Type-C", count: 1 },
          { generation: "3.0", connector: "Type-A", count: 1 },
          { generation: "2.0", connector: "Type-A", count: 2 },
        ],
        mainboard_fan: [
          { type: "CPU", connector: "Unknown", count: 1 },
          { type: "Chassis", connector: "Unknown", count: 3 },
        ],
        external_ports: [
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 4 },
          { type: "Peripheral", name: "Dual PS/2", count: 1 },
          { type: "Display", name: "DisplayPort 1.4", count: 2 },
          { type: "Display", name: "HDMI 2.1 Type A, Standard", count: 1 },
          { type: "Peripheral", name: "USB 3.1 Type-A", count: 1 },
          { type: "Peripheral", name: "USB 3.1 Type-C", count: 1 },
          { type: "Interaction", name: "Flash BIOS Button", count: 1 },
          { type: "Network", name: "2.5G RJ45 LAN Ethernet", count: 1 },
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
        ],
      },
    ]);
    expect(issues.map(describeIssue)).toEqual([
      "external_ports: audio jacks not detailed: 3 x audio jacks",
    ]);
  });

  it("maps footnotes that tell the controller of the slots", () => {
    const { parts, issues } = mapBoard({
      url: "https://www.gigabyte.com/Motherboard/GA-F2A75M-HD2-rev-30",
      img: "https://static.gigabyte.com/StaticFile/Image/Global/6b2b6cc6008506ffc4f89a1ea0291e73/Product/9103/png/300",
      Model: "GA-F2A75M-HD2 (rev. 3.0)",
      APU: "FM2+ Socket:",
      Chipset: "AMD A75",
      Memory: lines(
        "2 x 1.5V DDR3 DIMM sockets supporting up to 64 GB of system memory",
        "Support for AMD Memory Profile (AMP)/ Extreme Memory Profile (XMP) memory modules"
      ),
      "Onboard Graphics": lines(
        "APU with integrated AMD Radeon™ HD 8000/7000 series graphics:",
        "1 x HDMI port, supporting a maximum resolution of 4096x2160",
        "* The resolution of 4096x2160 can be supported when using an FM2+ APU; the maximum resolution supported is 1920x1200 when using an FM2 APU.",
        "* Support for HDMI 1.4a version."
      ),
      LAN: "Realtek® GbE LAN chip (10/100/1000 Mbit)",
      "Expansion Slots": lines(
        "1 x PCI Express x16 slot, running at x16",
        "(The PCI Express x16 slot conforms to PCI Express 3.0 standard.)",
        "* To support PCI Express 3.0, you must install an FM2+ APU.",
        "1 x PCI Express x1 slot",
        "(The PCI Express x1 slot conforms to PCI Express 2.0 standard.)",
        "1 x PCI slot"
      ),
      "Storage Interface": lines("Chipset:", "4 x SATA 6Gb/s connectors"),
      USB: lines(
        "Chipset:",
        "4 x USB 3.0/2.0 ports (2 ports on the back panel, 2 ports available through the internal USB header)",
        "6 x USB 2.0/1.1 ports (2 ports on the back panel, 4 ports available through the internal USB headers)"
      ),
      "Internal I/O Connectors": lines(
        "1 x 24-pin ATX main power connector",
        "1 x 8-pin ATX 12V power connector",
        "4 x SATA 6Gb/s connectors",
        "1 x APU fan header",
        "1 x system fan header",
        "1 x front panel header",
        "1 x front panel audio header",
        "1 x S/PDIF Out header",
        "1 x USB 3.0/2.0 header",
        "2 x USB 2.0/1.1 headers",
        "1 x serial port header",
        "1 x Clear CMOS jumper"
      ),
      "Back Panel Connectors": lines(
        "1 x PS/2 keyboard/mouse port",
        "1 x D-Sub port",
        "1 x DVI-D port",
        "1 x HDMI port",
        "2 x USB 3.0/2.0 ports",
        "2 x USB 2.0/1.1 ports",
        "1 x RJ-45 port",
        "3 x audio jacks (Line In/Line Out/Microphone)"
      ),
      "Form Factor": "Micro ATX Form Factor; 22.5cm x 17.4cm",
    });
    expect(parts).toEqual([
      {
        part: "mainboard",
        name: "Gigabyte GA-F2A75M-HD2 (rev. 3.0)",
        code_name: "GA-F2A75M-HD2 (rev. 3.0)",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Motherboard/GA-F2A75M-HD2-rev-30",
        image_url:
          "https://static.gigabyte.com/StaticFile/Image/Global/6b2b6cc6008506ffc4f89a1ea0291e73/Product/9103/png/300",
        mainboard_spec: {
          form_factor: "microATX",
          socket: "FM2+",
          chipset: "A75",
          ram_form_factor: "DIMM",
          ram_interface: "DDR3",
          ram_slot: 2,
        },
        mainboard_power: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 1 },
        ],
        mainboard_pcie: [
          { controller: "CPU", version: 3, width: "x16", count: 1 },
          { controller: "Unknown", version: 2, width: "x1", count: 1 },
        ],
        mainboard_storage: [{ form_factor: "SATA", count: 4 }],
        mainboard_usb: [
          { generation: "3.0", connector: "Type-A", count: 1 },
          { generation: "2.0", connector: "Type-A", count: 2 },
        ],
        mainboard_fan: [
          { type: "CPU", connector: "Unknown", count: 1 },
          { type: "Chassis", connector: "Unknown", count: 1 },
        ],
        external_ports: [
          { type: "Peripheral", name: "Dual PS/2", count: 1 },
          { type: "Display", name: "VGA", count: 1 },
          { type: "Display", name: "DVI-D", count: 1 },
          { type: "Display", name: "HDMI 1.4a Type A, Standard", count: 1 },
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 2 },
          { type: "Network", name: "1G RJ45 LAN Ethernet", count: 1 },
          { type: "Audio", name: "Line-In HD Audio Port", count: 1 },
          { type: "Audio", name: "Line-Out HD Audio Port", count: 1 },
          { type: "Audio", name: "Mic-In HD Audio Port", count: 1 },
        ],
      },
    ]);
    expect(issues.map(describeIssue)).toEqual([]);
  });

  it("maps the oldest pages with connectors", () => {
    const { parts, issues } = mapBoard({
      url: "https://www.gigabyte.com/Motherboard/GA-8I945PL-G-rev-1x",
      img: "https://static.gigabyte.com/StaticFile/Image/Global/2e3322849c0b51221bdf3ed5e13739ea/Product/573/png/300",
      Model: "GA-8I945PL-G (rev. 1.x)",
      CPU: lines(
        "LGA775",
        "Intel® Pentium® D Processor",
        "Intel® Pentium® 4 Processor",
        "Supports 800/533MHz FSB"
      ),
      Chipset: lines(
        "Northbridge: Intel® 945PL Express Chipset",
        "Southbridge: Intel® ICH7",
        "Broadcom 5789 Gigabit Ethernet controller",
        "Realtek ALC882 audio codec"
      ),
      Memory: lines(
        "4 DDR II DIMM memory slots (supports up to 2GB memory)",
        "Supports 1.8V DDR II DIMM",
        "* Note! Please see here for memory limitation",
        "* Due to standard PC architecture, a certain amount of memory is reserved for system usage and therefore the actual memory size is less than the stated amount."
      ),
      "Expansion Slots": lines("1 PCI Express x 16 slot", "2 PCI Express x 1 slots", "3 PCI slots"),
      "Internal I/O Connectors": lines(
        "4 x Serial ATA II 3.0Gb/s connectors",
        "1 x UDMA ATA 100/66/33 connectors",
        "2 x UDMA ATA 133/100/66 connectors (For HDDs only)",
        "1 x FDD connector",
        "2 x USB 2.0/1.1 connector (supports 4 ports)",
        "3 x Cooling fan pin headers"
      ),
      "Back Panel Connectors": lines(
        "4 x USB 2.0/1.1 ports",
        "1 x RJ45 ports",
        "6 x Audio ports (4 x Line-out/ 1 x Line-in/ 1 x MIC)",
        "1 x Coaxial S/P-DIF out",
        "1 x Optical S/P-DIF out",
        "PS/2 Keyboard/ Mouse",
        "1 x COM port connector",
        "1 x LPT port"
      ),
      "Form Factor": "ATX form factor; 30.5cm x 22.0cm",
    });
    expect(parts).toEqual([
      {
        part: "mainboard",
        name: "Gigabyte GA-8I945PL-G (rev. 1.x)",
        code_name: "GA-8I945PL-G (rev. 1.x)",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Motherboard/GA-8I945PL-G-rev-1x",
        image_url:
          "https://static.gigabyte.com/StaticFile/Image/Global/2e3322849c0b51221bdf3ed5e13739ea/Product/573/png/300",
        mainboard_spec: {
          form_factor: "ATX",
          socket: "LGA775",
          chipset: "945PL",
          ram_form_factor: "DIMM",
          ram_interface: "DDR2",
          ram_slot: 4,
        },
        mainboard_pcie: [
          { controller: "Unknown", version: 1, width: "x16", count: 1 },
          { controller: "Unknown", version: 1, width: "x1", count: 2 },
        ],
        mainboard_storage: [
          { form_factor: "SATA", count: 4 },
          { form_factor: "PATA", count: 3 },
        ],
        mainboard_usb: [{ generation: "2.0", connector: "Type-A", count: 2 }],
        external_ports: [
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 4 },
          { type: "Network", name: "1G RJ45 LAN Ethernet", count: 1 },
          { type: "Audio", name: "Line-Out HD Audio Port", count: 4 },
          { type: "Audio", name: "Line-In HD Audio Port", count: 1 },
          { type: "Audio", name: "Mic-In HD Audio Port", count: 1 },
          { type: "Audio", name: "Coaxial S/PDIF", count: 1 },
          { type: "Audio", name: "Optical S/PDIF", count: 1 },
          { type: "Peripheral", name: "Keyboard PS/2", count: 1 },
          { type: "Peripheral", name: "Mouse PS/2", count: 1 },
        ],
      },
    ]);
    expect(issues.map(describeIssue)).toEqual([
      "mainboard_storage: no matching drive connector: 1 x FDD connector",
      "mainboard_fan: no matching fan type: 3 x Cooling fan pin headers",
      "mainboard_pcie: version not stated: the one of the chipset: 1 x x16 1.0, 2 x x1 1.0",
      "external_ports: no matching port type: 1 x COM port connector",
      "external_ports: no matching port type: 1 x LPT port",
    ]);
  });

  it("maps a soldered processor and a mSATA slot missing from the connectors", () => {
    const { parts, issues } = mapBoard({
      url: "https://www.gigabyte.com/Motherboard/GA-SBCAP3455-rev-20",
      img: "https://static.gigabyte.com/StaticFile/Image/Global/9a837e857b5d0d4b8cb48d9693716845/Product/25336/png/300",
      Model: "GA-SBCAP3455 (rev. 2.0)",
      CPU: lines(
        "Built in with an Intel® Quad-Core Celeron® J3455 F1 stepping SoC (2.3 GHz)",
        "* Do not disassemble the onboard SoC and the heatsinks by yourself to avoid damage to these components.",
        "2 MB Cache"
      ),
      Memory: "1 x DDR3L SO-DIMM sockets supporting up to 8 GB of system memory",
      "Onboard Graphics": lines(
        "Integrated in the SoC:",
        "1 x HDMI port, supporting a maximum resolution of 3840x2160@30 Hz",
        "1 x LVDS, supporting a maximum resolution of 1920x1200@60 Hz"
      ),
      LAN: "2 x Realtek®GbE LAN chips (10/100/1000 Mbit)",
      "Expansion Slots": lines(
        "1 x half size Mini PCIe slot (MPCIE1)",
        "(The Mini PCIe slot conforms to PCI Express 2.0 standard.)",
        "1 x SIM Socket"
      ),
      "Storage Interface": lines(
        "Integrated in the SoC:",
        "2 x SATA 6Gb/s connectors",
        "1 x MSATA connector (MSATA_MPCIE2)",
        "* The MSATA_MPCIE2 shares bandwidth with the SATA3 1 connector. The SATA3 1 becomes unavailable when a device is installed in the MSATA_MPCIE2 connector."
      ),
      USB: lines(
        "Integrated in the SoC:",
        "2 x USB 3.1 Gen 1 ports on the back panel",
        "4 x USB 2.0/1.1 ports available through the internal USB headers"
      ),
      "Internal I/O Connectors": lines(
        "1 x DC-In power connector",
        "1 x system fan header",
        "2 x SATA 6Gb/s connectors",
        "2 x SATA power connectors",
        "1 x front panel header",
        "1 x battery cable header",
        "2 x USB 2.0/1.1 headers",
        "4 x serial port headers",
        "4 x serial port power select jumpers",
        "1 x speaker header",
        "1 x GPIO power selection jumper",
        "1 x GPIO status configuration jumper",
        "1 x LVDS header",
        "1 x LVDS drive voltage jumper",
        "1 x flat panel display header",
        "1 x flat panel display switch header",
        "1 x backlight switch header",
        "1 x volume control header",
        "1 x buzzer header",
        "1 x LPT/GPIO header",
        "1 x LPT configuration jumper",
        "1 x I2C",
        "1 x SMBUS",
        "1 x Clear CMOS jumper"
      ),
      "Back Panel Connectors": lines(
        "1 x HDMI port",
        "1 x D-Sub port",
        "2 x USB 3.1 Gen 1 ports",
        "2 x RJ-45 ports",
        "1 x audio jack (headphone and microphone combo jack)"
      ),
      "Form Factor": "SBC Form Factor; 14.6cm x 10.2cm",
    });
    expect(parts).toEqual([
      {
        part: "mainboard",
        name: "Gigabyte GA-SBCAP3455 (rev. 2.0)",
        code_name: "GA-SBCAP3455 (rev. 2.0)",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Motherboard/GA-SBCAP3455-rev-20",
        image_url:
          "https://static.gigabyte.com/StaticFile/Image/Global/9a837e857b5d0d4b8cb48d9693716845/Product/25336/png/300",
        mainboard_spec: { ram_form_factor: "SO-DIMM", ram_interface: "DDR3", ram_slot: 1 },
        mainboard_storage: [
          { form_factor: "SATA", count: 2 },
          { form_factor: "mSATA", count: 1 },
        ],
        mainboard_usb: [{ generation: "2.0", connector: "Type-A", count: 2 }],
        mainboard_fan: [{ type: "Chassis", connector: "Unknown", count: 1 }],
        external_ports: [
          { type: "Display", name: "VGA", count: 1 },
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
          { type: "Network", name: "1G RJ45 LAN Ethernet", count: 2 },
          { type: "Audio", name: "Line-Out/Mic-In HD Audio Port", count: 1 },
        ],
      },
    ]);
    expect(issues.map(describeIssue)).toEqual([
      "mainboard_power: no matching power connector: 1 x DC-In power connector",
      "mainboard_spec.socket: socket not stated: Built in with an Intel® Quad-Core Celeron® J3455 F1 stepping SoC (2.3 GHz)",
      "mainboard_spec.form_factor: no matching form factor: SBC Form Factor; 14.6cm x 10.2cm",
      "external_ports: HDMI version not stated: 1 x HDMI port",
    ]);
  });
});

/** Map a board with only the given cells, for the cases of one table. */
function mapCells(cells: Record<string, string>) {
  const { parts, issues } = mapBoard({ Model: "X (rev. 1.0)", CPU: "LGA1700 socket", ...cells });
  return { part: parts[0], issues: issues.map(describeIssue) };
}

describe("Gigabyte mainboard names", () => {
  it.each([
    ["Z790 AORUS XTREME X ICE", "Gigabyte Z790 AORUS XTREME X ICE", "Z790 AORUS XTREME X ICE"],
    [
      "B760M GAMING PLUS WIFI DDR4",
      "Gigabyte B760M GAMING PLUS WIFI DDR4",
      "GIGABYTE B760M GAMING PLUS WIFI DDR4",
    ],
    [
      "B550 UD AC (rev. 1.0/1.1)",
      "Gigabyte B550 UD AC (rev. 1.0/1.1)",
      "B550 UD AC (rev. 1.0/1.1)",
    ],
    ["Z790 UD AX 1.0/1.1", "Gigabyte Z790 UD AX (rev. 1.0/1.1)", "Z790 UD AX (rev. 1.0/1.1)"],
  ])("keeps the revision of %s", (Model, name, code_name) => {
    expect(mapCells({ Model }).part).toMatchObject({ name, code_name });
  });

  it("maps the cards listed with the boards as accessories, and skips the servers", () => {
    expect(mapBoard({ Model: "GC-WIFI7 1.0", Interface: "PCIe x1" })).toMatchObject({
      parts: [{ part: "accessory", accessory_spec: { type: "Wi-Fi Card", interface: "PCIe x1" } }],
      unread: [],
    });
    expect(mapBoard({ Model: "GC-USB 3.1" }).parts[0].name).toBe("Gigabyte GC-USB 3.1");
    const server = { Model: "S12-P04S (rev. 1.0)", CPU: "LGA 3647", "Power Supply": "1200W" };
    expect(mapBoard(server).skipped).toBe(true);
  });
});

describe("Gigabyte mainboard specification", () => {
  it.each([
    ["Support for Socket AM3+ processors: AMD FX", "AM3+"],
    ["Support for Socket AM3/AM2+/AM2 processors", "AM2+"],
    ["Socket 478 for Intel® Pentium® 4 processor.", "PGA478"],
    ["Support for Intel® Core™ X series processors in the LGA2066 package", "LGA2066"],
  ])("reads the socket of %s", (CPU, socket) => {
    expect(mapCells({ CPU }).part.mainboard_spec).toMatchObject({ socket });
  });

  it.each([
    [
      "Supports New Intel® Core™ i7 processor Extreme Edition",
      "Intel® X79 Express Chipset",
      "LGA2011",
    ],
    ["Supports Intel® Core™2 Duo / Intel® Pentium® D processors", "Intel® P35 Chipset", "LGA775"],
    [
      "Slot A for AMD-K7 Athlon 200MHz FSB processors",
      "AMD® 751 (Irongate) North Bridge",
      "Slot A",
    ],
    ["Core™Duo(Yonah)/Core™2 Duo(Merom) Processor (478 pin)", "Intel® 945GM Chipset", undefined],
  ])("deduces the socket of %s only when it is certain", (CPU, Chipset, socket) => {
    const { mainboard_spec } = mapCells({ CPU, Chipset }).part;
    expect((mainboard_spec as { socket?: string }).socket).toBe(socket);
  });

  it.each([
    ["Intel® Z790 Express Chipset", "Z790"],
    [lines("North Bridge: AMD 990FX", "South Bridge: AMD SB950"), "990FX"],
    ["Intel® 82845GE GMCH", "845GE"],
    ["VIA VT8363A (KT133A) North bridge", "KT133A"],
    ["NVIDIA® GeForce 7025/nForce 630a chipset", "GeForce 7025 / nForce 630a"],
    ["Northbridge: VIA P4M800Pro", "P4M800 Pro"],
    ["SIS 650 system controller north bridge", "SiS650"],
  ])("names the chipset of %s", (Chipset, chipset) => {
    expect(mapCells({ Chipset }).part.mainboard_spec).toMatchObject({ chipset });
  });

  it("does not take the south bridge for the chipset", () => {
    const { part } = mapCells({
      Memory: "2 x DDR DIMM sockets",
      Chipset: lines("Southbridge : VIA 8233A(CE)", "VIA VT6202 USB 2.0 controller"),
    });
    expect(part.mainboard_spec).not.toHaveProperty("chipset");
  });

  it("counts every slot of a board with two memory types", () => {
    const { part, issues } = mapCells({
      Memory: lines(
        "DDR3:",
        "2 x 1.5V DDR3 DIMM sockets supporting up to 4 GB of system memory",
        "DDR2:",
        "4 x 1.8V DDR2 DIMM sockets supporting up to 16 GB of system memory"
      ),
    });
    expect(part.mainboard_spec).toMatchObject({ ram_form_factor: "DIMM", ram_slot: 6 });
    expect(part.mainboard_spec).not.toHaveProperty("ram_interface");
    expect(issues[0]).toContain("several memory types on one board");
  });

  it("counts once the slots repeated for each processor", () => {
    const { part } = mapCells({
      Memory: lines(
        "8 x DDR4 DIMM sockets supporting up to 256 GB of system memory.",
        "* Supported when using a 44-lane or 28-lane CPU (6-core or above).",
        "4 x DDR4 DIMM sockets supporting up to 64 GB of system memory.",
        "* Supported when using a 16-lane CPU (4 core)."
      ),
    });
    expect(part.mainboard_spec).toMatchObject({ ram_interface: "DDR4", ram_slot: 8 });
  });
});

describe("Gigabyte mainboard slots", () => {
  it("merges the slots repeated for each processor, at the highest version", () => {
    const { part } = mapCells({
      "Expansion Slots": lines(
        "Integrated in the CPU (PCIEX16/PCIEX8):",
        "AMD Ryzen™ 5000 Series*/ 3rd Gen Ryzen™ Processors:",
        "1 x PCI Express x16 slot, supporting PCIe 4.0 and running at x16 (PCIEX16)",
        "1 x PCI Express x16 slot, supporting PCIe 4.0 and running at x8 (PCIEX8)",
        "2nd Gen Ryzen™ Processors:",
        "1 x PCI Express x16 slot, supporting PCIe 3.0 and running at x16 (PCIEX16)",
        "1 x PCI Express x16 slot, supporting PCIe 3.0 and running at x8 (PCIEX8)",
        "Integrated in the Chipset (PCIEX4):",
        "1 x PCI Express x16 slot, supporting PCIe 4.0*/3.0 and running at x4",
        "1 x M.2 Socket 1 connector for the wireless communication module (M2_WIFI)",
        "1 x PCI slot"
      ),
    });
    expect(part.mainboard_pcie).toEqual([
      { controller: "CPU", version: 4, width: "x16", count: 2 },
      { controller: "Chipset", version: 4, width: "x16", count: 1 },
    ]);
  });

  it("does not guess the controller of a slot", () => {
    const { part, issues } = mapCells({
      "Expansion Slots": lines(
        "1 x PCI Express x16 slot, running at x16",
        "2 x PCI Express x1 slots",
        "(All of the PCI Express slots conform to PCI Express 3.0 standard.)"
      ),
    });
    expect(part.mainboard_pcie).toEqual([
      { controller: "Unknown", version: 3, width: "x16", count: 1 },
      { controller: "Unknown", version: 3, width: "x1", count: 2 },
    ]);
    expect(issues.filter((issue) => /pcie/.test(issue))).toEqual([]);
  });
});

describe("Gigabyte slots without version", () => {
  const slots = (chipset: string, ...text: string[]) =>
    mapCells({
      Chipset: lines(chipset),
      "Expansion Slots": lines(...text),
    }).part.mainboard_pcie?.map(({ width, version, count }) => `${count} ${width} ${version}`);

  it("takes the first version for the chipsets of the first generation", () => {
    expect(
      slots("Intel P35 Express Chipset", "1 x PCI Express x16 slot", "3 x PCI Express x1 slots")
    ).toEqual(["1 x16 1", "3 x1 1"]);
  });

  it("keeps the first version for the short slots of a second generation chipset", () => {
    expect(
      slots(
        "Intel P45 Express Chipset",
        "1 x PCI Express x16 slot (The PCI Express x16 slot conforms to PCI Express 2.0 standard.)",
        "3 x PCI Express x1 slots"
      )
    ).toEqual(["1 x16 2", "3 x1 1"]);
  });

  it("finds the x16 slot that the page calls x4 by its lanes", () => {
    expect(
      slots(
        "Intel H310 Express Chipset",
        "1 x PCI Express x16 slot, running at x16 (PCIEX16)",
        "(The PCI Express x16 slots conform to PCI Express 3.0 standard.)",
        "1 x PCI Express x16 slot, running at x4 (PCIEX4)",
        "(The PCI Express x4 slot conforms to PCI Express 2.0 standard.)"
      )
    ).toEqual(["1 x16 3", "1 x16 2"]);
  });
});

describe("Gigabyte mainboard connectors", () => {
  it("does not add the two cells about the drives", () => {
    const { part } = mapCells({
      "Internal I/O Connectors": lines("8 x SATA 3Gb/s connectors", "1 x IDE connector"),
      "Storage Interface": lines(
        "6 x SATA 3Gb/s connectors (SATA2_0, SATA2_1, SATA2_2, SATA2_3, SATA2_4, SATA2_5)",
        "2 x SATA 3Gb/s connectors (GSATA2_0, GSATA2_1)",
        "1 x IDE connector supporting ATA-133/100/66/33 and up to 2 IDE devices"
      ),
    });
    expect(part.mainboard_storage).toEqual([
      { form_factor: "SATA", count: 8 },
      { form_factor: "PATA", count: 1 },
    ]);
  });

  it("takes from Storage Interface the slots that the connectors leave out", () => {
    const { part } = mapCells({
      "Internal I/O Connectors": "4 x SATA 6Gb/s connectors",
      "Storage Interface": lines(
        "1 x M.2 connector (Socket 3, M key, type 2242/2260/2280 SATA and PCIe x4/x2 SSD support)",
        "4 x SATA 6Gb/s connectors",
        "M.2 connectors support up to ASPM L1.2 PCIe power management protocols."
      ),
    });
    expect(part.mainboard_storage).toEqual([
      { form_factor: "SATA", count: 4 },
      { form_factor: "M.2 PCIe", count: 1 },
    ]);
  });

  it("reports the connectors without a name in the database", () => {
    const { part, issues } = mapCells({
      "Internal I/O Connectors": lines(
        "1 x M.2 Socket 3 connector",
        "3 x SATA Express connectors",
        "1 x PCIe power connector"
      ),
      "Storage Interface":
        "1 x M.2 connector (Socket 3, M key, type 2242/2260/2280 SATA SSD support)",
    });
    expect(part).not.toHaveProperty("mainboard_storage");
    expect(issues).toEqual(
      expect.arrayContaining([
        "mainboard_storage: no matching drive connector: 3 x SATA Express connectors",
        "mainboard_storage: M.2 slot for SATA drives only: 1 x M.2",
        "mainboard_power: no matching power connector: 1 x PCIe power connector",
      ])
    );
  });

  it("counts headers, not ports nor the connectors soldered on the board", () => {
    const { part, issues } = mapCells({
      USB: "1 x USB Type-C® port with USB 3.2 Gen 1 support, available through the internal USB header",
      "Internal I/O Connectors": lines(
        "1 x USB Type-C® port, with USB 3.2 Gen 1 support",
        "1 x USB 3.2 Gen 2 Type-A port (red)",
        "8 x USB 2.0/1.1 connectors (support 4 ports by cable)"
      ),
    });
    expect(part.mainboard_usb).toEqual([
      { generation: "3.0", connector: "Type-C", count: 1 },
      { generation: "2.0", connector: "Type-A", count: 2 },
    ]);
    expect(issues).toContain(
      "mainboard_usb: port on the board, not a header: 1 x USB 3.2 Gen 2 Type-A port (red)"
    );
  });
});

describe("Gigabyte mainboard ports", () => {
  const ports = (cells: Record<string, string>) =>
    mapCells(cells).part.external_ports?.map(({ name, count }) => `${count} x ${name}`);

  it("uses the controller to tell the speed of a bare USB 3.1", () => {
    const back = lines(
      "1 x USB Type-C™ port, with USB 3.1 support",
      "1 x USB 3.1 Type-A port (red)"
    );
    expect(
      ports({ "Back Panel Connectors": back, USB: "Chipset+Intel® USB 3.1 Controller:" })
    ).toEqual(["1 x USB 3.1 Type-C", "1 x USB 3.1 Type-A"]);
    expect(ports({ "Back Panel Connectors": back })).toBeUndefined();
  });

  it("maps the Thunderbolt ports to a USB generation", () => {
    expect(
      ports({
        "Back Panel Connectors": lines(
          "2 x Thunderbolt™ 4 connectors (USB Type-C® ports, with USB 3.2 Gen 2 support)",
          "1 x Thunderbolt™ 3 connector (USB Type-C™ port, with USB 3.1 Gen 2 support)"
        ),
      })
    ).toEqual(["2 x USB 4 Type-C", "1 x USB 3.1 Type-C"]);
  });

  it("gives each network port its own speed", () => {
    expect(
      ports({
        "Back Panel Connectors": "2 x RJ-45 ports",
        LAN: lines(
          "1 x Aquantia 10GbE LAN chip (10 Gbit/5 Gbit/2.5 Gbit/1 Gbit/100 Mbit) (LAN1)",
          "1 x Intel® GbE LAN chip (10/100/1000 Mbit) (LAN2)"
        ),
      })
    ).toEqual(["1 x 10G RJ45 LAN Ethernet", "1 x 1G RJ45 LAN Ethernet"]);
  });

  it("gives each HDMI port the version of its own note", () => {
    expect(
      ports({
        "Back Panel Connectors": "2 x HDMI ports",
        "Onboard Graphics": lines(
          "1 x HDMI port, supporting a maximum resolution of 4096x2160@60 Hz",
          "* Support for HDMI 2.0 version.",
          "1 x HDMI port, supporting a maximum resolution of 4096x2160@30 Hz",
          "* Support for HDMI 1.4 version."
        ),
      })
    ).toEqual(["1 x HDMI 2.0 Type A, Standard", "1 x HDMI 1.4 Type A, Standard"]);
  });

  it("splits the audio jacks, also those listed as one input", () => {
    expect(
      ports({
        "Back Panel Connectors":
          "6 x audio jacks (Center/Subwoofer Speaker Out, Rear Speaker Out, Side Speaker Out, Line In/Mic In, Line Out)",
      })
    ).toEqual([
      "1 x Center/Subwoofer HD Audio Port",
      "1 x Rear HD Audio Port",
      "1 x Side HD Audio Port",
      "1 x Line-In HD Audio Port",
      "1 x Mic-In HD Audio Port",
      "1 x Line-Out HD Audio Port",
    ]);
  });

  it.each([
    ["1 x PS/2 keyboard or mouse port", ["1 x Dual PS/2"]],
    ["1 x PS/2 keyboard/mouse port", ["1 x Dual PS/2"]],
    ["PS/2 Keyboard/Mouse", ["1 x Keyboard PS/2", "1 x Mouse PS/2"]],
    ["2 x PS/2 ports (Keyboard/Mouse)", ["1 x Keyboard PS/2", "1 x Mouse PS/2"]],
    ["1 x SPDIF Out connection (coaxial+optical)", ["1 x Optical S/PDIF", "1 x Coaxial S/PDIF"]],
    ["1 x clearing CMOS switch", ["1 x Clear CMOS Button"]],
    ["1 x power/reset button", undefined],
    ["1 x DVI port", undefined],
    ["1 x eSATA/USB Combo connector", undefined],
  ])("maps %s", (back, expected) => {
    expect(ports({ "Back Panel Connectors": back })).toEqual(expected);
  });
});
