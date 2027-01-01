import { mapRecord } from "../core/run";
import { sockets, topSpeed } from "./aio";
import { caseSize, expansionSlots } from "./case";
import { tidy, unrepeated } from "./common";
import { cardPorts, cardSize, clocks, codeName } from "./graphic-card";
import Mapper from "./index";
import { internalHeaders } from "./mainboard-headers";
import { rearPorts } from "./mainboard-ports";
import { shuffledSlots } from "./mainboard-slots";
import { psuConnectors } from "./psu";
import { splitItems } from "./split";

function map(file: string, record: Record<string, unknown>) {
  const source = Mapper.sources.find((option) => option.file === file);
  if (!source) throw new Error(file);
  return mapRecord(Mapper.brand, source, record);
}

function issues() {
  const list: [string, string][] = [];
  return {
    list,
    context: { issue: (field: string, reason: string) => void list.push([field, reason]) },
  };
}

const items = (text: string, numbered = false) =>
  splitItems(tidy(text), numbered).items.map(({ count, text: item }) => [count, item]);

describe("splitItems", () => {
  it("tells the count from the number ending the previous item", () => {
    expect(items("2 x USB 3.2 Gen11 x USB 3.2 Gen2 Type C")).toEqual([
      [2, "USB 3.2 Gen1"],
      [1, "USB 3.2 Gen2 Type C"],
    ]);
    expect(items("1 x USB 3.2 Gen 22 x USB 2.0")).toEqual([
      [1, "USB 3.2 Gen 2"],
      [2, "USB 2.0"],
    ]);
    expect(items("1 x USB 3.2 Gen 2x21 x USB 2.012 x SATA 6Gb/s ports")).toEqual([
      [1, "USB 3.2 Gen 2x2"],
      [1, "USB 2.0"],
      [12, "SATA 6Gb/s ports"],
    ]);
    expect(items("1 x DisplayPort 1.21 x HDMI™ 2.1(4K@60Hz)1 x D-Sub")).toEqual([
      [1, "DisplayPort 1.2"],
      [1, "HDMI 2.1(4K@60Hz)"],
      [1, "D-Sub"],
    ]);
    expect(items("1 x PCIe 4.0 x112 x M.2 slots")).toEqual([
      [1, "PCIe 4.0 x1"],
      [12, "M.2 slots"],
    ]);
  });

  it("keeps the counts inside parentheses with their item", () => {
    expect(items("3 x USB 3.2 Gen 2 ports (2 x Type-A + 1 x USB Type-C®)2 x USB 2.0")).toEqual([
      [3, "USB 3.2 Gen 2 ports (2 x Type-A + 1 x USB Type-C)"],
      [2, "USB 2.0"],
    ]);
  });

  it("reads the footnote marks of the pages which number them", () => {
    expect(items("2 x M.2 slots*26 x SATA 6Gb/s ports", true)).toEqual([
      [2, "M.2 slots*2"],
      [6, "SATA 6Gb/s ports"],
    ]);
    expect(items("2 x M.2 slots*26 x SATA 6Gb/s ports")).toEqual([
      [2, "M.2 slots*"],
      [26, "SATA 6Gb/s ports"],
    ]);
  });

  it("does not choose when a count can be read in two ways", () => {
    // x16 and 2, or x1 and 62
    const { items: list, ambiguous } = splitItems("1 x PCIe 3.0 x162 x PCIe 3.0 x1");
    expect(list).toHaveLength(1);
    expect(ambiguous).toHaveLength(1);
  });

  it("keeps one copy of a list held twice", () => {
    const list =
      "1 x 4-pin CPU Fan header2 x 4-pin Chassis Fan headers1 x 24-pin Main Power connector4 x SATA 6Gb/s ports";
    expect(unrepeated(list + list)).toBe(list);
  });
});

describe("mainboard lists", () => {
  it("counts the headers, not the ports behind them", () => {
    const { list, context } = issues();
    const { items: headers } = splitItems(
      "1 x USB 3.2 Gen 2x2 connector (supports USB Type-C)2 x USB 2.0 headers support additional 4 USB 2.0 ports" +
        "1 x M.2 slot (Key E)3 x M.2 slots (Key M)1 x Thunderbolt (USB4) header"
    );
    expect(internalHeaders(headers, "", context)).toEqual({
      fans: [],
      power: [],
      storage: [{ form_factor: "M.2 PCIe", count: 3 }],
      usb: [
        { generation: "3.2", connector: "Type-C", count: 1 },
        { generation: "2.0", connector: "Type-A", count: 2 },
      ],
    });
    expect(list).toEqual([]);
  });

  it("reports the ports it cannot name", () => {
    const { list, context } = issues();
    const { items: ports } = splitItems("1 x HDMI1 x USB 3.2 Type-C3 x Audio jacks1 x DVI");
    expect(rearPorts(ports, { graphics: "", lan: "", usb: [] }, context)).toEqual([]);
    expect(list).toEqual([
      ["external_ports", "no final name"],
      ["external_ports", "unknown USB generation"],
      ["external_ports", "functions of the jacks not told"],
      ["external_ports", "no final name"],
    ]);
  });
});

describe("graphic card cells", () => {
  it("takes the highest boost and base clock, not the game one", () => {
    expect(
      clocks(
        "OC mode : up to 2565 MHz (Boost Clock)/up to 2254 MHz (Game Clock)Default mode : 2520 MHz"
      )
    ).toEqual({ boost_frequency: 2.565, base_frequency: undefined });
    expect(
      clocks(
        "OC Mode - 1740 MHz (Boost Clock)Gaming Mode (Default) - GPU Boost Clock : 1710 MHz , GPU Base Clock : 1440 MHz"
      )
    ).toEqual({ boost_frequency: 1.74, base_frequency: 1.44 });
    expect(clocks("1380 MHz (OC Mode)1360 MHz (Gaming Mode)").boost_frequency).toBe(1.38);
  });

  it("reads the size of the card in any unit", () => {
    const { list, context } = issues();
    expect(cardSize("Card: 293 x 133 x 52 mmRadiator: 272 x 121 x 54 mm", context)).toEqual({
      length: 293,
      width: 133,
      height: 52,
    });
    expect(cardSize("7.2 x 2.7 x 1.6 inch18.2 6.9 x 4.1 cm", context)).toEqual({
      length: 182,
      width: 69,
      height: 41,
    });
    // The units are swapped in the first pair
    expect(
      cardSize(
        '21.5 " x 12.1 " x 4.4 " Inch8.5 x 4.8 x1.7 Centimeter8.5" x 4.8" x1.7" Inch21.5 x 12.1 x 4.4 Centimeter',
        context
      )
    ).toEqual({ length: 215, width: 121, height: 44 });
    expect(list).toEqual([]);
    expect(cardSize("11.3 x 4.84 x 2.22 inches287 x 123.2 x 51.25 mm", context)).toEqual({
      length: 287,
      width: 123.2,
      height: undefined,
    });
    expect(list).toEqual([["graphic_card_spec", "the units do not agree"]]);
  });

  it("maps every kind of output", () => {
    const { list, context } = issues();
    expect(
      cardPorts(
        "Yes x 1 (Native Dual-link DVI-D)Yes x 1 (D-Sub)Yes x 1 (Native HDMI 1.4a)Yes x 1 (USB Type-C)HDCP Support Yes (2.3)",
        context
      )
    ).toEqual([
      { type: "DVI", name: "DVI-D", count: 1 },
      { type: "VGA", name: "VGA", count: 1 },
      { type: "HDMI", name: "HDMI 1.4a Type A, Standard", count: 1 },
    ]);
    expect(list).toHaveLength(1);
  });

  it("finds the model behind a marketing name", () => {
    const url = "https://rog.asus.com/graphics-cards/rog-strix-rtx4090-o24g-white-model/";
    expect(codeName("ROG Strix GeForce RTX 4090", url)).toBe("ROG-STRIX-RTX4090-O24G-WHITE");
    expect(codeName("GT710-SL-1GD5", url)).toBe("GT710-SL-1GD5");
  });

  it("reports mixed power connectors", () => {
    const { parts, issues: list } = map("asus-test/graphic_card.json", {
      Model: "DUAL-TEST",
      "Power Connectors": "1 x 6-pin, 1 x 8-pin",
      Dimensions: "200 x 123 x 38 mm",
    });
    expect(parts[0].graphic_card_spec).toEqual({ length: 200, width: 123, height: 38 });
    expect(list.map(({ reason }) => reason)).toEqual(["mixed connectors"]);
  });
});

describe("other cells", () => {
  it("reads the counts after the connectors of a power supply", () => {
    const { list, context } = issues();
    expect(
      psuConnectors(
        "MB 24/20-pin*1CPU 8/4-pin*2PCIE 8/6-pin*4SATA *12Peripheral 4-pin*5Floppy*1",
        context
      )
    ).toEqual([
      { type: "ATX Main 20 + 4 pin", count: 1 },
      { type: "ATX 12V 4 + 4 pin", count: 2 },
      { type: "PCIe 6 + 2 pin", count: 4 },
      { type: "SATA", count: 12 },
      { type: "Molex 4 pin", count: 5 },
      { type: "Floppy Disk 4 pin", count: 1 },
    ]);
    expect(list).toEqual([]);
  });

  it("only trusts the labelled sizes of a case", () => {
    const { list, context } = issues();
    expect(caseSize("426 x 214 x 482 mm (L x W x H)", context)).toEqual({
      width: 214,
      height: 482,
      length: 426,
    });
    expect(
      caseSize("194 (W) x 531 (H) x 386 (D) mm7.64 (W) x 20.9 (H) x 15.2 (D) inch", context)
    ).toEqual({
      width: 194,
      height: 531,
      length: 386,
    });
    expect(list).toEqual([]);
    expect(caseSize("552 x 251 x 545 mm", context)).toEqual({ width: 251 });
    expect(list).toHaveLength(1);
  });

  it("does not add the vertical slots", () => {
    expect(
      [
        "83 (additional vertical)",
        "9 3 (additional vertical)",
        "5",
        "(3 expansion slots space)",
      ].map(expansionSlots)
    ).toEqual([8, 9, 5, 3]);
  });

  it("ignores the tolerance of a speed", () => {
    expect(
      ["800 - 2,200 RPM ± 10% (0 RPM Support)", "2200 +/- 300 RPM", "0 ~ 3000 +/- 10%"].map(
        topSpeed
      )
    ).toEqual([2200, 2200, 3000]);
  });

  it("only keeps the sockets both lists agree on", () => {
    const { list, context } = issues();
    const text = "Intel: LGA 1700, 1200AMD: AM5,AM4Intel: LGA 1700, 1200, 1366";
    expect(sockets(text, context).map(({ socket }) => socket)).toEqual([
      "LGA1700",
      "LGA1200",
      "AM5",
      "AM4",
    ]);
    expect(list).toEqual([["cpu_block_socket", "in one of two lists only"]]);
  });

  it("skips what is not a part", () => {
    expect(
      map("asus-test/aio.json", { Model: "ROG RG-07 PERFORMANCE THERMAL PASTE" }).skipped
    ).toBe(true);
    expect(map("parts/odinapiasus/mainboard.json", { Model: "PRIME H570-PLUS" }).skipped).toBe(
      true
    );
  });

  it("maps the accessories listed with other products", () => {
    const holder = { Model: "ROG Herculx", "Loading Capacity": "15kg" };
    expect(map("parts/odinapiasus/case.json", holder).parts).toMatchObject([
      { part: "accessory", accessory_spec: { type: "GPU Holder" } },
    ]);
    const card = {
      Model: "THUNDERBOLTEX 3-TR",
      Chipset: "Intel® Thunderbolt™ 3 JHL7540 Controller",
      Interface: "PCIe 3.0 x4 interface",
    };
    expect(map("parts/odinapiasus/mainboard.json", card).parts).toMatchObject([
      {
        part: "accessory",
        accessory_spec: {
          type: "Thunderbolt Card",
          interface: "PCIe 3.0 x4",
          controller: "Intel Thunderbolt 3 JHL7540",
        },
      },
    ]);
  });
});

describe("Asus records", () => {
  it("maps a board of www.asus.com, where the items are glued", () => {
    const { parts, issues } = map("parts/odinapiasus/mainboard.json", {
      url: "https://www.asus.com/motherboards-components/motherboards/csm/prime-a520m-a-ii-csm/",
      img: "https://dlcdnwebimgs.asus.com/gain/d8be9585-c151-49e6-8474-0d095b3620e8//w184",
      Model: "PRIME A520M-A II/CSM",
      CPU: "AMD Ryzen™ 5000 Series/ 5000 G-Series/ 4000 G-Series/ 3000 Series Desktop Processors",
      Chipset: "A520",
      Storage:
        "Supports 1 x M.2 slot and 4 x SATA 6Gb/s portsAMD Ryzen™ 5000 Series/ 5000 G-Series/ 4000 G-Series/ 3000 Series/ 3000 G-Series Desktop Processors M.2 slot (Key M), type 2242/2260/2280 (supports PCIe 3.0 x4 & SATA modes)AMD A520 Chipset4 x SATA 6Gb/s portsSupport Raid 0, 1, 10",
      Ethernet: "1 x Realtek 1Gb Ethernet",
      USB: "Rear USB:Total 6 portsFront USB:Total 6 ports4 x USB 3.2 Gen 1 ports (4 x Type-A)2 x USB 2.0 ports (2 x Type-A)1 x USB 3.2 Gen 1 header supports additional 2 USB 3.2 Gen 1 ports2 x USB 2.0 headers support additional 4 USB 2.0 ports",
      "Form Factor": "microATX24.4cm x 24.4cm",
      Memory:
        "4800(OC)/4600(OC)/4466(OC)/4400(OC)/4266(OC)/4133(OC)/4000(OC)/3866(OC)/3733(OC)/3600(OC)/3466(OC)/3333(OC)/3200/3000/2800/2666/2400/2133 MHz,",
      Graphics:
        "1 x DisplayPort 1.21 x HDMI™ 2.1(4K@60Hz)1 x D-Sub* Graphics specifications may vary between CPU types",
      "Expansion Slots":
        "AMD Ryzen™ 5000 Series/ 5000 G-Series/ 4000 G-Series/ 3000 Series/ 3000 G-Series Desktop Processors 1 x PCIe 3.0 x16 slot (supports x16 mode)AMD A520 Chipset2 x PCIe 3.0 x1 slots",
      "Back Panel I/O Ports":
        "4 x USB 3.2 Gen 1 ports (4 x Type-A)2 x USB 2.0 ports (2 x Type-A)1 x DisplayPort1 x HDMI™ port1 x D-Sub1 x Realtek 1Gb Ethernet port3 x Audio jacks1 x PS/2 Keyboard/Mouse combo port",
      "Internal I/O Connectors":
        "Fan and cooling related1 x 4-pin CPU Fan header2 x 4-pin Chassis Fan headersPower related1 x 24-pin Main Power connector1 x 8-pin +12V Power connectorStorage related1 x M.2 slot (Key M)4 x SATA 6Gb/s portsUSB1 x USB 3.2 Gen 1 header supports additional 2 USB 3.2 Gen 1 ports2 x USB 2.0 headers support additional 4 USB 2.0 portsMiscellaneous2 x AURA Addressable Gen 2 header2 x AURA RGB headers1 x Clear CMOS header1 x COM Port header1 x Front Panel Audio header (AAFP)1 x S/PDIF Out header1 x Speaker header1 x SPI TPM header (14-1pin)1 x 10-1 pin System Panel header",
    });
    expect(parts).toEqual([
      {
        part: "mainboard",
        name: "Asus PRIME A520M-A II/CSM",
        code_name: "PRIME A520M-A II/CSM",
        series: "Prime",
        brand: "Asus",
        url: "https://www.asus.com/motherboards-components/motherboards/csm/prime-a520m-a-ii-csm/",
        image_url: "https://dlcdnwebimgs.asus.com/gain/d8be9585-c151-49e6-8474-0d095b3620e8//w184",
        mainboard_spec: { form_factor: "microATX", chipset: "A520" },
        mainboard_power: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 1 },
        ],
        mainboard_pcie: [
          { controller: "CPU", version: 3, width: "x16", count: 1 },
          { controller: "Chipset", version: 3, width: "x1", count: 2 },
        ],
        mainboard_storage: [
          { form_factor: "M.2 PCIe", count: 1 },
          { form_factor: "SATA", count: 4 },
        ],
        mainboard_usb: [
          { generation: "3.0", connector: "Type-A", count: 1 },
          { generation: "2.0", connector: "Type-A", count: 2 },
        ],
        mainboard_fan: [
          { type: "CPU", connector: "4 pin", count: 1 },
          { type: "Chassis", connector: "4 pin", count: 2 },
        ],
        external_ports: [
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 4 },
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 2 },
          { type: "Display", name: "DisplayPort 1.2", count: 1 },
          { type: "Display", name: "HDMI 2.1 Type A, Standard", count: 1 },
          { type: "Display", name: "VGA", count: 1 },
          { type: "Peripheral", name: "Dual PS/2", count: 1 },
          { type: "Network", name: "1G RJ45 LAN Ethernet", count: 1 },
        ],
      },
    ]);
    expect(issues.map(({ field, reason }) => [field, reason])).toEqual([
      ["mainboard_spec.socket", "socket not told"],
      ["mainboard_spec.ram_interface", "no matching value"],
      ["external_ports", "functions of the jacks not told"],
    ]);
  });

  it("maps a board of rog.asus.com", () => {
    const { parts, issues } = map("parts/odinapiasus/mainboard.json", {
      url: "https://rog.asus.com/motherboards/rog-strix/rog-strix-b760-i-gaming-wifi-model/",
      Model: "ROG STRIX B760-I GAMING WIFI",
      img: "https://dlcdnwebimgs.asus.com/gain/CAF5FE95-1189-422C-962D-808CBD52EE1B/w250",
      CPU: "Intel® Socket LGA1700 for Intel® Core™ 14th & 13th Gen Processors, Intel® Core™ 12th Gen, Pentium® Gold and Celeron® Processors",
      Chipset: "Intel® B760 Chipset",
      Memory:
        "2 x DIMM, Max. 96GB, DDR5 7600(OC)/ 7466(OC)/ 7200(OC)/ 7000(OC)/ 6800(OC)/ 6600(OC)/ 6400(OC)/ 6200(OC)/ 6000(OC)/ 5800(OC)/ 5600/ 5400/ 5200/ 5000/ 4800",
      Graphics:
        "1 x DisplayPort**1 x HDMI®**** Graphics specifications may vary between CPU types. Please refer to www.intel.com for any updates.** Support 4K@60Hz as specified in DisplayPort 1.4*** Support 4K@60Hz as specified in HDMI 2.1.",
      "Expansion Slots":
        "Intel® 14th & 13th & 12th Gen Processors*1 x PCIe 5.0 x16 slot- To ensure compatibility of the device installed, please refer to https://www.asus.com/support/ for the list of supported peripherals.",
      Storage:
        "Total supports 2 x M.2 slots and 4 x SATA 6Gb/s ports*Intel® 14th & 13th & 12th Gen ProcessorsM.2_1 slot (Key M), type 2260/2280 (supports PCIe 4.0 x4 mode)Intel® B760 Chipset**M.2_2 slot (Key M), type 2242/2260/2280 (supports PCIe 4.0 x4 mode)4 x SATA 6Gb/s ports* Intel® Rapid Storage Technology supports SATA RAID 0/1/5/10.",
      Ethernet: "1 x Intel® 2.5Gb EthernetASUS LANGuard",
      USB: "Rear USB (Total 8 ports)1 x USB 3.2 Gen 2x2 port (1 x USB Type-C®)4 x USB 3.2 Gen 1 ports (3 x Type-A +1 x USB Type-C®)3 x USB 2.0 ports (3 x Type-A)Front USB (Total 5 ports)1 x USB 3.2 Gen 2 connector (supports USB Type-C®) 1 x USB 3.2 Gen 1 header supports additional 2 USB 3.2 Gen 1 ports1 x USB 2.0 header supports additional 2 USB 2.0 ports",
      "Back Panel I/O Ports":
        "1 x USB 3.2 Gen 2x2 port (1 x USB Type-C®)4 x USB 3.2 Gen 1 ports (3 x Type-A +1 x USB Type-C®)3 x USB 2.0 ports (3 x Type-A) 1 x HDMI® port1 x DisplayPort1 x Wi-Fi Module1 x Intel® 2.5Gb Ethernet5 x Audio jacks",
      "Internal I/O Connectors":
        "Fan and Cooling related 1 x 4-pin CPU Fan header1 x 4-pin Chasis Fan header1 x 4-pin AIO Pump headerPower related 1 x 24-pin Main Power connector1 x 8-pin +12V Power connectorStorage related 2 x M.2 slots (Key M) 4 x SATA 6Gb/s portsUSB 1 x USB 3.2 Gen 2 connector (supports USB Type-C®) 1 x USB 3.2 Gen 1 header supports additional 2 USB 3.2 Gen 1 ports1 x USB 2.0 headers support additional 2 USB 2.0 portsMiscellaneous1 x Addressable Gen 2 headers1 x Aura RGB header1 x Clear CMOS header1 x Front Panel Audio header (AAFP) 1 x S/PDIF Out header1 x Speaker header1 x 10-1 pin System Panel header1 x Thermal Sensor header",
      "Form Factor": "Mini-ITX Form Factor6.7 inch x 6.7 inch ( 17 cm x 17 cm )",
    });
    expect(parts).toEqual([
      {
        part: "mainboard",
        name: "Asus ROG STRIX B760-I GAMING WIFI",
        code_name: "ROG STRIX B760-I GAMING WIFI",
        series: "ROG Strix",
        brand: "Asus",
        url: "https://rog.asus.com/motherboards/rog-strix/rog-strix-b760-i-gaming-wifi-model/",
        image_url: "https://dlcdnwebimgs.asus.com/gain/CAF5FE95-1189-422C-962D-808CBD52EE1B/w250",
        mainboard_spec: {
          form_factor: "Mini-ITX",
          socket: "LGA1700",
          chipset: "B760",
          ram_form_factor: "DIMM",
          ram_interface: "DDR5",
          ram_slot: 2,
        },
        mainboard_power: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 1 },
        ],
        mainboard_pcie: [{ controller: "CPU", version: 5, width: "x16", count: 1 }],
        mainboard_storage: [
          { form_factor: "M.2 PCIe", count: 2 },
          { form_factor: "SATA", count: 4 },
        ],
        mainboard_usb: [
          { generation: "3.1", connector: "Type-C", count: 1 },
          { generation: "3.0", connector: "Type-A", count: 1 },
          { generation: "2.0", connector: "Type-A", count: 1 },
        ],
        mainboard_fan: [
          { type: "CPU", connector: "4 pin", count: 1 },
          { type: "Chassis", connector: "4 pin", count: 1 },
          { type: "AIO Pump", connector: "4 pin", count: 1 },
        ],
        external_ports: [
          { type: "Peripheral", name: "USB 3.2 Type-C", count: 1 },
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 3 },
          { type: "Peripheral", name: "USB 3.0 Type-C", count: 1 },
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 3 },
          { type: "Display", name: "HDMI 2.1 Type A, Standard", count: 1 },
          { type: "Display", name: "DisplayPort 1.4", count: 1 },
          { type: "Network", name: "2.5G RJ45 LAN Ethernet", count: 1 },
        ],
      },
    ]);
    expect(issues.map(({ field, reason }) => [field, reason])).toEqual([
      ["external_ports", "functions of the jacks not told"],
    ]);
  });

  it("maps an older board of www.asus.com", () => {
    const { parts, issues } = map("parts/odinapiasus/mainboard.json", {
      url: "https://www.asus.com/motherboards-components/motherboards/prime/prime-h410m-k/",
      img: "https://www.asus.com/media/global/gallery/hqixsn6ibdqbuesp_setting_xxx_0_90_end_184.png",
      Model: "PRIME H410M-K",
      CPU: "Intel® Socket 1200 for 10th Gen Intel® Core™, Pentium® Gold and Celeron® Processors *",
      Chipset: "Intel® H410",
      Memory: "2 x DIMM, Max. 64GB, DDR4 2933/2800/2666/2400/2133 MHz",
      Graphic:
        "Integrated Graphics Processor 1 x DVI-D 1 x D-Sub *Graphics specifications may vary between CPU types.",
      "Expansion Slots":
        "Intel® 10th Gen Processors 1 x PCIe 3.0 x16 (x16 mode) Intel® H410 Chipset2 x PCIe 3.0 x1",
      Storage: "Total supports 4x SATA 6Gb/s portsIntel® H410 Chipset : 4 x SATA 6Gb/s port(s)",
      LAN: "Realtek® RTL8111H",
      "USB Ports":
        "Rear USB Port ( Total 6 ) 2 x USB 3.2 Gen 1 port(s)(2 x Type-A)4 x USB 2.0 port(s)(2 x Type-A)Front USB Port ( Total 4 ) 2 x USB 3.2 Gen 1 port(s)2 x USB 2.0 port(s)",
      "Back I/O Ports":
        "1 x PS/2 keyboard (purple)1 x PS/2 mouse (green)1 x DVI-D1 x D-Sub1 x LAN (RJ45) port(s)2 x USB 3.2 Gen 1 Type-A 4 x USB 2.0 3 x Audio jack(s)",
      "Internal I/O Ports":
        "1 x CPU Fan connector(s) 1 x Chassis Fan connector(s) 1 x USB 3.2 Gen 1(up to 5Gbps) connector(s) support(s) additional 2 USB 3.2 Gen 1 port(s) 1 x USB 2.0 connector(s) support(s) additional 2 USB 2.0 port(s)4 x SATA 6Gb/s connector(s)1 x S/PDIF out header(s)1 x 24-pin EATX Power connector(s)1 x 8-pin EATX 12V Power connectors1 x Front panel audio connector(s) (AAFP)1 x Clear CMOS jumper(s)1 x System panel connector1 x COM port header1 x Speaker connector",
      "Form Factor": "mATX Form Factor 8.9 inch x 8.0 inch ( 22.6 cm x 20.3 cm )",
    });
    expect(parts).toEqual([
      {
        part: "mainboard",
        name: "Asus PRIME H410M-K",
        code_name: "PRIME H410M-K",
        series: "Prime",
        brand: "Asus",
        url: "https://www.asus.com/motherboards-components/motherboards/prime/prime-h410m-k/",
        image_url:
          "https://www.asus.com/media/global/gallery/hqixsn6ibdqbuesp_setting_xxx_0_90_end_184.png",
        mainboard_spec: {
          form_factor: "microATX",
          socket: "LGA1200",
          chipset: "H410",
          ram_form_factor: "DIMM",
          ram_interface: "DDR4",
          ram_slot: 2,
        },
        mainboard_power: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 1 },
        ],
        mainboard_pcie: [
          { controller: "CPU", version: 3, width: "x16", count: 1 },
          { controller: "Chipset", version: 3, width: "x1", count: 2 },
        ],
        mainboard_storage: [{ form_factor: "SATA", count: 4 }],
        mainboard_usb: [
          { generation: "3.0", connector: "Type-A", count: 1 },
          { generation: "2.0", connector: "Type-A", count: 1 },
        ],
        mainboard_fan: [
          { type: "CPU", connector: "Unknown", count: 1 },
          { type: "Chassis", connector: "Unknown", count: 1 },
        ],
        external_ports: [
          { type: "Peripheral", name: "Keyboard PS/2", count: 1 },
          { type: "Peripheral", name: "Mouse PS/2", count: 1 },
          { type: "Display", name: "DVI-D", count: 1 },
          { type: "Display", name: "VGA", count: 1 },
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 4 },
          { type: "Network", name: "1G RJ45 LAN Ethernet", count: 1 },
        ],
      },
    ]);
    expect(issues.map(({ field, reason }) => [field, reason])).toEqual([
      ["external_ports", "functions of the jacks not told"],
    ]);
  });

  it("maps an older board of rog.asus.com, with its lists in any order", () => {
    const { parts, issues } = map("parts/odinapiasus/mainboard.json", {
      url: "https://rog.asus.com/motherboards/rog-strix/rog-strix-h470-i-gaming-model/",
      Model: "ROG STRIX H470-I GAMING",
      img: "https://dlcdnwebimgs.asus.com/gain/069CFAB0-8786-432B-AEE1-BB03919BEBEC/w250",
      CPU: "* Refer to https://www.asus.com for CPU support list. Intel® Socket 1200for 10th Gen Intel® Core™, Pentium® Gold and Celeron® Processors Supports Intel® Turbo Boost Technology 2.0 and Intel® Turbo Boost Max Technology 3.0** **Intel® Turbo Boost Max Technology 3.0 support depends on the CPU types. Supports Intel® 14nm CPU",
      Chipset: "Intel® H470",
      Memory: "2 x DIMM, Max. 64GB, DDR4 2933/2800/2666/2400/2133 MHz",
      Graphic:
        "**Support DisplayPort 1.4 with max. resolution of 4096 x 2304 @60Hz. Please refer to https://www.intel.com for any update. 1 x HDMI™ port 1 x DisplayPort 1.4 ** *Graphics specifications may vary between CPU types. Integrated Graphics Processor",
      "Expansion Slots": "Intel® 10th Gen Processors 1 x PCIe 3.0 x16",
      Storage:
        "1 x M.2_1 socket 3, with M Key, Type 2242/2260/2280 (PCIE 3.0 x4 and SATA modes) storage devices support*2 Total supports 2 x M.2 slots and 4 x SATA 6Gb/s ports 1 x M.2_2 socket 3, with M key, type 2242/2260/2280 storage devices support (PCIE 3.0 x 4 mode) 4 x SATA 6Gb/s port(s) Support Raid 0, 1, 5, 10 Intel® Optane™ Memory Ready",
      LAN: "Realtek RTL8111H 1Gb Ethernet Intel® I219-V 1Gb Ethernet ASUS LANGuard",
      "USB Ports":
        "1 x USB 2.0 port(s)(1 x USB Type-C®) Front USB Port ( Total 4 ) Rear USB Port ( Total 7 ) 4 x USB 3.2 Gen 1 port(s)(4 x Type-A) 2 x USB 3.2 Gen 2 port(s) 2 x USB 3.2 Gen 1 port(s) 2 x USB 2.0 port(s)",
      "Back I/O Ports":
        "1 x Realtek RTL8111H 1Gb Ethernet 2 x USB 3.2 Gen 2 (red)Type-A + USB Type-CTM 1 x USB 2.0 *3 1 x Intel® I219-V 1Gb Ethernet 4 x USB 3.2 Gen 1 1 x DisplayPort 1 x HDMI 5 x Audio jack(s)",
      "Internal I/O Ports":
        "1 x AAFP connector 1 x USB 3.2 Gen 1(up to 5Gbps) connector(s) support(s) additional 2 USB 3.2 Gen 1 port(s) 1 x Aura RGB Strip Headers 2 x M.2 Socket 3 1 x CPU Fan connector(s) 1 x Chassis Fan connector(s) 1 x AIO_PUMP connector 1 x USB 2.0 connector(s) support(s) additional 2 USB 2.0 port(s) 1 x M.2 with E key for Wi-Fi module 4 x SATA 6Gb/s connector(s) 1 x S/PDIF out header(s) 1 x 24-pin EATX Power connector(s) 1 x 8-pin ATX 12V Power connector(s) 1 x Clear CMOS jumper(s) 1 x System panel connector 1 x Addressable RGB header",
      "Form Factor": "Mini ITX Form Factor 6.7 inch x 6.7 inch ( 17 cm x 17 cm )",
    });
    expect(parts).toEqual([
      {
        part: "mainboard",
        name: "Asus ROG STRIX H470-I GAMING",
        code_name: "ROG STRIX H470-I GAMING",
        series: "ROG Strix",
        brand: "Asus",
        url: "https://rog.asus.com/motherboards/rog-strix/rog-strix-h470-i-gaming-model/",
        image_url: "https://dlcdnwebimgs.asus.com/gain/069CFAB0-8786-432B-AEE1-BB03919BEBEC/w250",
        mainboard_spec: {
          form_factor: "Mini-ITX",
          socket: "LGA1200",
          chipset: "H470",
          ram_form_factor: "DIMM",
          ram_interface: "DDR4",
          ram_slot: 2,
        },
        mainboard_power: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 1 },
        ],
        mainboard_pcie: [{ controller: "CPU", version: 3, width: "x16", count: 1 }],
        mainboard_storage: [
          { form_factor: "M.2 PCIe", count: 2 },
          { form_factor: "SATA", count: 4 },
        ],
        mainboard_usb: [
          { generation: "3.0", connector: "Type-A", count: 1 },
          { generation: "2.0", connector: "Type-A", count: 1 },
        ],
        mainboard_fan: [
          { type: "CPU", connector: "Unknown", count: 1 },
          { type: "Chassis", connector: "Unknown", count: 1 },
          { type: "AIO Pump", connector: "Unknown", count: 1 },
        ],
        external_ports: [
          { type: "Peripheral", name: "USB 3.1 Type-A", count: 1 },
          { type: "Peripheral", name: "USB 3.1 Type-C", count: 1 },
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 1 },
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 4 },
          { type: "Display", name: "DisplayPort 1.4", count: 1 },
          { type: "Network", name: "1G RJ45 LAN Ethernet", count: 2 },
        ],
      },
    ]);
    expect(issues.map(({ field, reason }) => [field, reason])).toEqual([
      ["external_ports", "no final name"],
      ["external_ports", "functions of the jacks not told"],
    ]);
  });

  it("maps a graphic card with the size in millimeters and the clocks of two modes", () => {
    const { parts, issues } = map("asus-test/graphic_card.json", {
      url: "https://rog.asus.com/graphics-cards/graphics-cards/rog-strix/rog-strix-rtx4080s-o16g-gaming/",
      Model: "ROG Strix GeForce RTX™ 4080 SUPER 16GB GDDR6X OC Edition",
      img: "https://dlcdnwebimgs.asus.com/gain/CD41F925-4CD0-4D43-8722-0BBA1953E46D/w250",
      "Graphic Engine": "NVIDIA® GeForce RTX™ 4080 SUPER",
      "Bus Standard": "PCI Express 4.0",
      "Video Memory": "16GB GDDR6X",
      "Engine Clock": "OC mode : 2670 MHzDefault mode : 2640 MHz (boost)",
      "Memory Speed": "23 Gbps",
      "Memory Interface": "256-bit",
      Interface:
        "Yes x 2 (Native HDMI 2.1a) Yes x 3 (Native DisplayPort 1.4a) HDCP Support Yes (2.3)",
      Dimensions: "357.6 x 149.3 x 70.1mm",
      "Recommended PSU": "850W",
      "Power Connectors": "1 x 16-pin",
      Slot: "3.5 Slot",
      Note: "* Our wattage recommendation is based on a fully overclocked GPU and CPU system configuration. For a more tailored suggestion, please use the “Choose By Wattage” feature on our PSU product page: https://rog.asus.com/event/PSU/ASUS-Power-Supply-Units/index.html * All specifications are subject to change without notice. Please check with your supplier for exact offers. Products may not be available in all markets. If you do not use the latest and current specifications of ASUS products, you shall be liable for all loss and damage claimed by third party to ASUS based on false advertising or any other issues caused from using false specifications of ASUS products.",
    });
    expect(parts).toEqual([
      {
        part: "graphic_card",
        name: "Asus ROG Strix GeForce RTX 4080 SUPER 16GB GDDR6X OC Edition ROG-STRIX-RTX4080S-O16G-GAMING",
        code_name: "ROG-STRIX-RTX4080S-O16G-GAMING",
        series: "ROG Strix",
        brand: "Asus",
        url: "https://rog.asus.com/graphics-cards/graphics-cards/rog-strix/rog-strix-rtx4080s-o16g-gaming/",
        image_url: "https://dlcdnwebimgs.asus.com/gain/CD41F925-4CD0-4D43-8722-0BBA1953E46D/w250",
        gpu_performance: { boost_frequency: 2.67 },
        gpu_memory: { type: "GDDR6X", speed: 23000, capacity: 16, bus_width: 256 },
        graphic_card_spec: {
          width: 149.3,
          length: 357.6,
          height: 70.1,
          pcie: 4,
          minimum_psu: 850,
          power_connector: "12VHPWR",
          power_connector_count: 1,
        },
        graphic_card_external_port: [
          { type: "HDMI", name: "HDMI 2.1a Type A, Standard", count: 2 },
          { type: "DisplayPort", name: "DisplayPort 1.4a", count: 3 },
        ],
      },
    ]);
    expect(issues.map(({ field, reason }) => [field, reason])).toEqual([]);
  });

  it("maps an older graphic card with the size in inches first", () => {
    const { parts, issues } = map("asus-test/graphic_card.json", {
      url: "https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx2070-8g-evo/",
      img: "https://www.asus.com/media/global/gallery/Am2WN5dGuv9WXOnz_setting_xxx_0_90_end_184.png",
      Model: "DUAL-RTX2070-8G-EVO",
      "Graphic Engine": "NVIDIA® GeForce RTX™ 2070",
      "Bus Standard": "PCI Express 3.0",
      "Video Memory": "8GB GDDR6",
      "Engine Clock":
        "OC Mode - GPU Boost Clock : 1650 MHz , GPU Base Clock : 1410 MHzGaming Mode (Default) - GPU Boost Clock : 1620 MHz , GPU Base Clock : 1410 MHz",
      "Memory Speed": "14000 MHz",
      "Memory Interface": "256-bit",
      Interface:
        "Yes x 1 (Native DVI-D)Yes x 2 (Native HDMI 2.0b)Yes x 2 (Native DisplayPort 1.4)HDCP Support Yes (2.2)",
      Dimensions: '10.51 " x 4.65 " x 2.28 " Inch26.7 x 11.8 x5.8 Centimeter',
      "Recommended PSU": "550W",
      "Power Connectors": "1 x 8-pin",
      Slot: "2.7 Slot",
    });
    expect(parts).toEqual([
      {
        part: "graphic_card",
        name: "Asus DUAL-RTX2070-8G-EVO",
        code_name: "DUAL-RTX2070-8G-EVO",
        series: "Dual",
        brand: "Asus",
        url: "https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx2070-8g-evo/",
        image_url:
          "https://www.asus.com/media/global/gallery/Am2WN5dGuv9WXOnz_setting_xxx_0_90_end_184.png",
        gpu_performance: { base_frequency: 1.41, boost_frequency: 1.65 },
        gpu_memory: { type: "GDDR6", speed: 14000, capacity: 8, bus_width: 256 },
        graphic_card_spec: {
          width: 118,
          length: 267,
          height: 58,
          pcie: 3,
          minimum_psu: 550,
          power_connector: "PCIe 6 + 2 pin",
          power_connector_count: 1,
        },
        graphic_card_external_port: [
          { type: "DVI", name: "DVI-D", count: 1 },
          { type: "HDMI", name: "HDMI 2.0b Type A, Standard", count: 2 },
          { type: "DisplayPort", name: "DisplayPort 1.4", count: 2 },
        ],
      },
    ]);
    expect(issues.map(({ field, reason }) => [field, reason])).toEqual([]);
  });

  it("maps an all in one cooler", () => {
    const { parts, issues } = map("asus-test/aio.json", {
      url: "https://www.asus.com/motherboards-components/cooling/prime/prime-lc-360-argb-lcd/",
      img: "https://dlcdnwebimgs.asus.com/gain/b2b470ef-2e70-4d1d-994d-654d350a6ba8//w184",
      Model: "Prime LC 360 ARGB LCD",
      "Water Block": "Water block dimention:91.4 x 91.4 x 62.3 mmBlock Material (CPU Plate):Copper",
      Pump: "Pump Solution:Asetek pumpMotor Speed:800 - 3600 RPM± 300 RPMPower:12V DC, 4.3W, 1.1A",
      Radiator:
        "Radiator Dimension: 394 x 120 x 27 mmRadiator Material: AluminumTube: Sleeved Rubber tubeTube Length: 400 mm",
      Fan: "Fan:PRIME LC 36025 Integrated Fan- Size: 3 x Fan Slots (120mm)- Dimension:120 x 120 x 25 mm- Speed: 800 - 2500 RPM +/- 10%- Static Pressure:5.48 mmH2O- Air Flow: 77.22 CFM- Noise: 36.5 dB(A)- Control Mode: PWM/ DC",
      Compatibility: "AMD: AM5,AM4Intel: LGA 1851, 1700, 1200, 115x",
      Note: "PRIME LC SERIES",
    });
    expect(parts).toEqual([
      {
        part: "aio",
        name: "Asus Prime LC 360 ARGB LCD",
        code_name: "Prime LC 360 ARGB LCD",
        series: "Prime",
        brand: "Asus",
        url: "https://www.asus.com/motherboards-components/cooling/prime/prime-lc-360-argb-lcd/",
        image_url: "https://dlcdnwebimgs.asus.com/gain/b2b470ef-2e70-4d1d-994d-654d350a6ba8//w184",
        fan_spec: {
          form_factor: "120",
          width: 120,
          length: 120,
          height: 25,
          count: 3,
          speed: 2500,
          airflow: 77.22,
          noise: 36.5,
          static_pressure: 5.48,
          rgb: "3 pin 5V Addressable RGB",
        },
        cpu_block_spec: { plate: "Copper" },
        cpu_block_socket: [
          { socket: "AM5" },
          { socket: "AM4" },
          { socket: "LGA1851" },
          { socket: "LGA1700" },
          { socket: "LGA1200" },
          { socket: "LGA1150" },
          { socket: "LGA1151" },
          { socket: "LGA1155" },
          { socket: "LGA1156" },
        ],
        pump_spec: { voltage: 12, wattage: 4.3 },
        radiator_spec: {
          form_factor: "360",
          width: 120,
          length: 394,
          height: 27,
          material: "Alluminium",
        },
      },
    ]);
    expect(issues.map(({ field, reason }) => [field, reason])).toEqual([]);
  });

  it("maps the cooler whose page also has the sizes of the larger one", () => {
    const { parts, issues } = map("asus-test/aio.json", {
      url: "https://www.asus.com/motherboards-components/cooling/tuf-gaming/tuf-gaming-lc-120-argb/",
      img: "https://dlcdnwebimgs.asus.com/gain/ecddec1f-6622-4d25-8c2c-ec31a484dd6a//w184",
      Model: "TUF GAMING LC 120 ARGB",
      "Water Block": "Water block dimention:80 x 80 x 45 mmBlock Material (CPU Plate):Copper",
      Radiator:
        "Radiator Dimension: 121 x 272 x 27 mmRadiator Material: AluminumTube: Sleeved Rubber tubeTube Length: 380 mmRadiator Dimension: 122 x 150 x 27 mm",
      Fan: "Fan:TUF GAMING FAN MODEL 12 ARGB- Size: 2 x Fan Slots (120mm)- Dimension:120 x 120 x 25 mm- Speed: 800 - 2000 RPM +/- 10%- Static Pressure:3.0 mmH2O- Air Flow: 67 CFM / 113.8 m3h- Noise: 29 dB(A)- Control Mode: PWM/ DC- Size: 1 x Fan Slot (120mm)",
      Compatibility: "Intel: LGA 1700, 1200, 115xAMD: AM5,AM4Intel: LGA 1700, 1200,115x, 1366",
      Note: "TUF GAMING LC Series*Before purchasing TUF GAMING LC ARGB SERIES AIO cooler products, please ensure your motherboard has 3-pin ARGB header(s) to connect ARGB cable on AIO Cooler and bundled ARGB FAN(s).",
    });
    expect(parts).toEqual([
      {
        part: "aio",
        name: "Asus TUF GAMING LC 120 ARGB",
        code_name: "TUF GAMING LC 120 ARGB",
        series: "TUF Gaming",
        brand: "Asus",
        url: "https://www.asus.com/motherboards-components/cooling/tuf-gaming/tuf-gaming-lc-120-argb/",
        image_url: "https://dlcdnwebimgs.asus.com/gain/ecddec1f-6622-4d25-8c2c-ec31a484dd6a//w184",
        fan_spec: {
          form_factor: "120",
          width: 120,
          length: 120,
          height: 25,
          count: 1,
          speed: 2000,
          airflow: 67,
          noise: 29,
          static_pressure: 3,
          rgb: "3 pin 5V Addressable RGB",
        },
        cpu_block_spec: { plate: "Copper", rgb: "3 pin 5V Addressable RGB" },
        cpu_block_socket: [
          { socket: "LGA1700" },
          { socket: "LGA1200" },
          { socket: "LGA1150" },
          { socket: "LGA1151" },
          { socket: "LGA1155" },
          { socket: "LGA1156" },
          { socket: "AM5" },
          { socket: "AM4" },
        ],
        radiator_spec: {
          form_factor: "120",
          width: 122,
          length: 150,
          height: 27,
          material: "Alluminium",
        },
      },
    ]);
    expect(issues.map(({ field, reason }) => [field, reason])).toEqual([
      ["cpu_block_socket", "in one of two lists only"],
    ]);
  });

  it("maps a fan of the file of the coolers", () => {
    const { parts, issues } = map("asus-test/aio.json", {
      url: "https://www.asus.com/motherboards-components/cooling/tuf-gaming/tuf-gaming-tf120-argb-fan-triple-fan-kit-with-argb-controller/",
      img: "https://dlcdnwebimgs.asus.com/gain/e1ffea15-1cc7-469c-915b-293acf686cb2//w184",
      Model: "TUF Gaming TF120 ARGB Fan - Triple Fan Kit with ARGB Controller",
      "Fan Size": "120 x 120 x 25 mm",
      "Fan Bearing": "Advanced FDB",
      "Fan Speed": "1900 rpm (+/-10%)",
      "Fan Airflow": "76 CFM",
      "Fan Pressure": "2.5 mm H2O",
      "Fan Noise Level": "29 dB(A)",
      "Fan Input Power": "2,88W",
      "Fan Operating Voltage": "5V-13.2V",
      "Fan Starting Voltage": "5V",
      "Fan Input Current": "0.24A",
    });
    expect(parts).toEqual([
      {
        part: "fan",
        name: "Asus TUF Gaming TF120 ARGB Fan - Triple Fan Kit with ARGB Controller",
        code_name: "TUF Gaming TF120 ARGB Fan - Triple Fan Kit with ARGB Controller",
        series: "TUF Gaming",
        brand: "Asus",
        url: "https://www.asus.com/motherboards-components/cooling/tuf-gaming/tuf-gaming-tf120-argb-fan-triple-fan-kit-with-argb-controller/",
        image_url: "https://dlcdnwebimgs.asus.com/gain/e1ffea15-1cc7-469c-915b-293acf686cb2//w184",
        fan_spec: {
          form_factor: "120",
          width: 120,
          length: 120,
          height: 25,
          count: 3,
          speed: 1900,
          airflow: 76,
          noise: 29,
          static_pressure: 2.5,
          bearing: "Fluid dynamic",
          rgb: "3 pin 5V Addressable RGB",
        },
      },
    ]);
    expect(issues.map(({ field, reason }) => [field, reason])).toEqual([
      ["fan_spec.voltage", "range of voltages"],
    ]);
  });

  it("maps a power supply", () => {
    const { parts, issues } = map("parts/odinapiasus/psu.json", {
      url: "https://rog.asus.com/power-supply-units/rog-thor/rog-thor-1200p2-gaming-model/",
      Model: "ROG-THOR-1200P2-GAMING",
      img: "https://dlcdnwebimgs.asus.com/gain/9EF5DAC6-BCC2-4874-A205-C624C3EFC50A/w250",
      "Intel Specification": "ATX12V",
      Dimensions: "190 x 150 x 86 mm",
      Efficiency: "80Plus Platinum",
      "Total Output": "1200W",
      "Cable Connectors":
        "MB 24/20-pin x 1 CPU 4+4-pin x 2 PCI-E 16-pin x 1 (component side)PCI-E 6+2-pin x 8SATA x 12PERIPHERAL x 6",
    });
    expect(parts).toEqual([
      {
        part: "psu",
        name: "Asus ROG-THOR-1200P2-GAMING",
        code_name: "ROG-THOR-1200P2-GAMING",
        series: "ROG Thor",
        brand: "Asus",
        url: "https://rog.asus.com/power-supply-units/rog-thor/rog-thor-1200p2-gaming-model/",
        image_url: "https://dlcdnwebimgs.asus.com/gain/9EF5DAC6-BCC2-4874-A205-C624C3EFC50A/w250",
        psu_spec: {
          wattage: 1200,
          efficiency: "80 PLUS Platinum",
          form_factor: "ATX PS/2",
          width: 150,
          length: 190,
          height: 86,
        },
        psu_connector: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 2 },
          { type: "12VHPWR", count: 1 },
          { type: "PCIe 6 + 2 pin", count: 8 },
          { type: "SATA", count: 12 },
          { type: "Molex 4 pin", count: 6 },
        ],
      },
    ]);
    expect(issues.map(({ field, reason }) => [field, reason])).toEqual([]);
  });

  it("maps an older power supply with a size in centimeters", () => {
    const { parts, issues } = map("parts/odinapiasus/psu.json", {
      url: "https://rog.asus.com/power-supply-units/rog-thor/rog-thor-850p-model/",
      Model: "ROG-THOR-850P",
      img: "https://dlcdnwebimgs.asus.com/gain/1630FF2A-79C8-44BE-9083-FB857ABD9AE7/w250",
      "Intel Specification": "ATX12V",
      Dimensions: "16 x 15 x 8.6 Centimeter",
      Efficiency:
        "80Plus Platinum (At 20%/50%/100% load AC 115V 60Hz and AC 230V 50Hz, the power efficiency is 90%/92%/89%.)",
      "RGB Connector": "Aura Sync",
      "Total Output": "850W",
      "Cable Connectors":
        "MB 24/20-pin*1CPU 8/4-pin*2PCIE 8/6-pin*4SATA *12Peripheral 4-pin*5Floppy*1",
    });
    expect(parts).toEqual([
      {
        part: "psu",
        name: "Asus ROG-THOR-850P",
        code_name: "ROG-THOR-850P",
        series: "ROG Thor",
        brand: "Asus",
        url: "https://rog.asus.com/power-supply-units/rog-thor/rog-thor-850p-model/",
        image_url: "https://dlcdnwebimgs.asus.com/gain/1630FF2A-79C8-44BE-9083-FB857ABD9AE7/w250",
        psu_spec: {
          wattage: 850,
          efficiency: "80 PLUS Platinum",
          form_factor: "ATX PS/2",
          width: 150,
          length: 160,
          height: 86,
        },
        psu_connector: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 2 },
          { type: "PCIe 6 + 2 pin", count: 4 },
          { type: "SATA", count: 12 },
          { type: "Molex 4 pin", count: 5 },
          { type: "Floppy Disk 4 pin", count: 1 },
        ],
      },
    ]);
    expect(issues.map(({ field, reason }) => [field, reason])).toEqual([]);
  });

  it("maps a case", () => {
    const { parts, issues } = map("parts/odinapiasus/case.json", {
      url: "https://www.asus.com/motherboards-components/cases/tuf-gaming/tuf-gaming-gt302-argb/",
      img: "https://dlcdnwebimgs.asus.com/gain/565d96c7-8720-4d65-aedd-c10d53f3276f//w184",
      Model: "TUF Gaming GT302 ARGB",
      "Case Size": "Mid Tower",
      "Motherboard Support": 'EATX (12"x10.9")ATXMicro-ATXMini-ITX',
      "Drive Bays": '2 x 2.5" Bay2 x 2.5"/3.5" Combo Bay',
      "Expansion Slots": "83 (additional vertical)",
      "Front I/O Port": "1 x headphone / Microphone2 x USB 3.2 Gen11 x USB 3.2 Gen 2x2 Type C",
      "Radiator Support (Front)": "140 mm280 mm",
      "Radiator Support (Top)": "120 mm140 mm240 mm280 mm360 mm",
      "Radiator Support (Rear)": "120 mm140 mm",
      "Cooling Support (Front)": "3 x 140 mm",
      "Cooling Support (Top)": "3 x 120 mm3 x 140 mm",
      "Cooling Support (Rear)": "1 x 120 mm1 x 140 mm",
      "Maximum CPU Cooler Height": "165 mm",
      "Maximum GPU Length": "407 mm",
      "Maximum PSU Length": "220 mm",
      Dimensions: "235*520*485 mm (W*H*D)",
    });
    expect(parts).toEqual([
      {
        part: "case",
        name: "Asus TUF Gaming GT302 ARGB",
        code_name: "TUF Gaming GT302 ARGB",
        series: "TUF Gaming",
        brand: "Asus",
        url: "https://www.asus.com/motherboards-components/cases/tuf-gaming/tuf-gaming-gt302-argb/",
        image_url: "https://dlcdnwebimgs.asus.com/gain/565d96c7-8720-4d65-aedd-c10d53f3276f//w184",
        case_spec: {
          form_factor: "Mid-Tower",
          width: 235,
          length: 485,
          height: 520,
          expansion_slot: 8,
          max_cooler_height: 165,
          max_psu_length: 220,
          max_graphic_card_length: 407,
        },
        case_mainboard_support: [
          { form_factor: "EATX" },
          { form_factor: "ATX" },
          { form_factor: "microATX" },
          { form_factor: "Mini-ITX" },
        ],
        case_fan_support: [
          { case_side: "Top", form_factor: "120", count: 3 },
          { case_side: "Top", form_factor: "140", count: 3 },
          { case_side: "Front", form_factor: "140", count: 3 },
          { case_side: "Rear", form_factor: "120", count: 1 },
          { case_side: "Rear", form_factor: "140", count: 1 },
        ],
        case_hard_drive_support: [
          { place: "Drive Bay", form_factor: "2.5", count: 4 },
          { place: "Drive Bay", form_factor: "3.5", count: 2 },
        ],
        case_radiator_support: [
          { case_side: "Top", form_factor: "120" },
          { case_side: "Top", form_factor: "140" },
          { case_side: "Top", form_factor: "240" },
          { case_side: "Top", form_factor: "280" },
          { case_side: "Top", form_factor: "360" },
          { case_side: "Front", form_factor: "140" },
          { case_side: "Front", form_factor: "280" },
          { case_side: "Rear", form_factor: "120" },
          { case_side: "Rear", form_factor: "140" },
        ],
        external_ports: [
          { type: "Audio", name: "Line-Out/Mic-In HD Audio Port", count: 1 },
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
          { type: "Peripheral", name: "USB 3.2 Type-C", count: 1 },
        ],
      },
    ]);
    expect(issues.map(({ field, reason }) => [field, reason])).toEqual([]);
  });
});

describe("Asus shuffled slots", () => {
  const read = (text: string) => {
    const issue = jest.fn();
    return { rows: shuffledSlots(splitItems(text), { issue }), issues: issue.mock.calls.length };
  };

  it("saves the slots without their controller", () => {
    expect(
      read(
        "1 x PCIe 3.0/2.0 x16 (max at x4 mode) 2 x PCIe 3.0/2.0 x16 (x16 or dual x8) 1 x PCIe 3.0/2.0 x1"
      )
    ).toEqual({
      rows: [
        { controller: "Unknown", version: 3, width: "x16", count: 1 },
        { controller: "Unknown", version: 3, width: "x16", count: 2 },
        { controller: "Unknown", version: 3, width: "x1", count: 1 },
      ],
      issues: 0,
    });
  });

  it("does not count the slots that are repeated for each processor", () => {
    expect(
      read(
        "3 x PCIe 3.0 x16 (x16, x16/x16, x16/x16/x4) 3 x PCIe 3.0 x16 (x16, x16/x16, x16/x16/x8) 1 x PCIe 3.0 x4"
      )
    ).toEqual({ rows: [], issues: 1 });
  });
});
