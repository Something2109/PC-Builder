import { Infos, Products } from "@pc-builder/shared/part";

import { finalize } from "./finalize";
import * as Names from "./names";

describe("names", () => {
  it.each<[string, (text: string) => string | undefined, Record<string, string | undefined>]>([
    [
      "DVI and VGA",
      Names.analogDisplayPort,
      { "Dual-link DVI-D *1": "DVI-D", "DVI-I": "DVI-I", "D-Sub port": "VGA", DVI: undefined },
    ],
    [
      "PS/2",
      Names.ps2Port,
      {
        "PS/2 keyboard/mouse combo port": "Dual PS/2",
        "PS/2 Combo port": "Dual PS/2",
        "PS/2 Keyboard (purple)": "Keyboard PS/2",
        "PS/2 mouse port": "Mouse PS/2",
        "PS/2 port": undefined,
      },
    ],
    [
      "audio",
      Names.audioPort,
      {
        "Optical S/PDIF out port": "Optical S/PDIF",
        "coaxial S/PDIF Out connector": "Coaxial S/PDIF",
        "Line In": "Line-In HD Audio Port",
        "Mic-In": "Mic-In HD Audio Port",
        "Line-out": "Line-Out HD Audio Port",
        "Center/Subwoofer Speaker Out": "Center/Subwoofer HD Audio Port",
        "5 x audio jacks": undefined,
      },
    ],
    [
      "buttons",
      Names.button,
      {
        "BIOS FlashBack™ button": "Flash BIOS Button",
        "Q-Flash Plus button": "Flash BIOS Button",
        "Clear CMOS Button": "Clear CMOS Button",
        "OC button": undefined,
      },
    ],
    [
      "power",
      Names.powerConnector,
      {
        "24-pin EATX Power connector": "ATX Main 20 + 4 pin",
        "8-pin ATX 12V power connector": "ATX 12V 4 + 4 pin",
        "4-pin +12V Power connector": "ATX 12V 4 pin",
        "EPS 4+4 pin": "ATX 12V 4 + 4 pin",
        "PCIe 6+2 pin": "PCIe 6 + 2 pin",
        "12V-2x6": "12VHPWR",
        "16-pin": "12VHPWR",
        SATA: "SATA",
        "Peripheral (4 pin)": "Molex 4 pin",
        "8-pin": undefined,
      },
    ],
    [
      "fan headers",
      Names.fanHeader,
      {
        "4-pin CPU Fan header": "CPU",
        "CPU OPT Fan header": "CPU OPT",
        "AIO Pump header": "AIO Pump",
        "system fan/water cooling pump header": "AIO Pump",
        "Chassis Fan header": "Chassis",
        "system fan header": "Chassis",
        "APU fan header": "CPU",
        "temperature sensor": undefined,
      },
    ],
    [
      "pins of a fan header",
      Names.fanPins,
      {
        "4-pin CPU Fan header": "4 pin",
        "3 pin system fan": "3 pin",
        "CPU fan header": "Unknown",
        "2-pin system fan": undefined,
      },
    ],
    [
      "SSD sizes",
      Names.ssdFormFactor,
      {
        "M.2 (2280)": "M.2 2280",
        "M.2 22110": "M.2 22110",
        "2.5-inch": "2.5",
        mSATA: "mSATA",
        "M.2": undefined,
      },
    ],
    [
      "memory cells",
      Names.memoryCell,
      { "3D TLC NAND Flash": "TLC", "3D NAND": "3D", MLC: "MLC", NAND: undefined },
    ],
    [
      "PSU sizes",
      Names.psuFormFactor,
      {
        "Intel Form Factor ATX 12V v2.31": "ATX PS/2",
        "SFX-L": "SFX-L",
        SFX12V: "SFX",
        ATX12V: undefined,
      },
    ],
  ])("reads %s", (_, parse, cases) => {
    expect(Object.fromEntries(Object.keys(cases).map((text) => [text, parse(text)]))).toEqual(
      cases
    );
  });

  it("needs to know what an 8 pin connector is for", () => {
    expect(Names.powerConnector("8-pin", "pcie")).toBe("PCIe 6 + 2 pin");
    expect(Names.powerConnector("8-pin", "cpu")).toBe("ATX 12V 4 + 4 pin");
  });

  it("only lets final port names of the right type through", () => {
    const port = (type: string, name: string) => ({ type, name, count: 1 }) as never;
    const { part, issues } = finalize({
      part: Products.MAIN,
      name: "Board",
      code_name: "Board",
      [Infos.EXTERNAL_PORTS]: [
        port("Peripheral", "USB 3.0 Type-A"),
        port("Peripheral", "2 x USB 3.0 Type-A"),
        port("Peripheral", "Keyboard"),
        port("Audio", "USB 3.0 Type-A"),
      ],
    });

    expect(part?.external_ports).toEqual([port("Peripheral", "USB 3.0 Type-A")]);
    expect(issues).toHaveLength(3);
    expect(Names.externalPortType("Optical S/PDIF")).toBe("Audio");
  });
});
