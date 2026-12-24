/**
 * The final names of the connectors, ports and form factors in the database, from the many names
 * the brands give them. Pass one item at a time. They return undefined when no name fits.
 */
import {
  Audio,
  Display,
  Interaction,
  Network,
  Peripheral,
} from "@pc-builder/shared/interface/ExternalPorts";
import * as FormFactor from "@pc-builder/shared/interface/FormFactor";
import * as InternalConnectors from "@pc-builder/shared/interface/InternalConnectors";
import { MemoryCell } from "@pc-builder/shared/part/info/SSDSpec";

const { USB, PS2 } = Peripheral;
const { Ethernet } = Network;

const DISPLAY_NAMES: Record<Display.Type, readonly string[]> = {
  HDMI: Display.HDMI.Version.options.flatMap((version) =>
    Display.HDMI.Connector.options.map((connector) => Display.HDMI.toString(version, connector))
  ),
  DisplayPort: Display.DisplayPort.Version.options.map(Display.DisplayPort.toString),
  DVI: Display.DVI.options,
  VGA: Display.VGA.options,
};

const EXTERNAL_NAMES: Record<string, readonly string[]> = {
  Network: Ethernet.Speed.options.flatMap((speed) =>
    Ethernet.Interface.options.map((connector) => Ethernet.toString(speed, connector))
  ),
  Peripheral: [
    ...USB.Generation.options.flatMap((generation) =>
      USB.Connector.options.map((connector) => USB.toString(generation, connector))
    ),
    ...PS2.Port.options.map(PS2.toString),
  ],
  Display: Object.values(DISPLAY_NAMES).flat(),
  Audio: [
    ...Audio.HDAudio.Port.options.map(Audio.HDAudio.toString),
    ...Audio.SPDIF.Interface.options.map(Audio.SPDIF.toString),
  ],
  Interaction: Interaction.Button.options,
};

/**
 * Whether the name of a port is exactly one of the final names of its type. The schemas of the
 * ports only search the name inside the text, so they accept `Keyboard` or `2 x USB 3.0 Type-A`.
 */
export function isPortName(
  table: "external_ports" | "graphic_card_port",
  type: string,
  name: string
) {
  const names = table === "external_ports" ? EXTERNAL_NAMES : DISPLAY_NAMES;
  return (names as Record<string, readonly string[]>)[type]?.includes(name) ?? false;
}

/** The type of a final port name in `external_ports`, e.g. `Audio` for `Optical S/PDIF`. */
export function externalPortType(name: string) {
  return Object.keys(EXTERNAL_NAMES).find((type) => EXTERNAL_NAMES[type].includes(name)) as
    "Network" | "Peripheral" | "Display" | "Audio" | "Interaction" | undefined;
}

/** `Dual-link DVI-D` is `DVI-D`; a bare `DVI` does not tell which one. `D-Sub` is `VGA`. */
export function analogDisplayPort(text: string): Display.DVI | Display.VGA | undefined {
  const dvi = text.match(/DVI[\s-]*([DIA])\b/i);
  if (dvi) return `DVI-${dvi[1].toUpperCase()}` as Display.DVI;
  return /D-?Sub|\bVGA\b/i.test(text) ? "VGA" : undefined;
}

/** A combo port, or a port for either device, is `Dual PS/2`. */
export function ps2Port(text: string) {
  if (!/PS\/?2/i.test(text)) return undefined;
  const keyboard = /keyboard|\bKB\b/i.test(text);
  const mouse = /mouse|\bMS\b/i.test(text);
  if ((keyboard && mouse) || /combo/i.test(text)) return PS2.toString("Dual");
  if (keyboard) return PS2.toString("Keyboard");
  return mouse ? PS2.toString("Mouse") : undefined;
}

/** One audio connector; a count of unnamed `audio jacks` has no name. */
export function audioPort(text: string) {
  if (/S\/?PDIF/i.test(text)) {
    if (/optical|toslink/i.test(text)) return Audio.SPDIF.toString("Optical");
    return /coax/i.test(text) ? Audio.SPDIF.toString("Coaxial") : undefined;
  }
  const lineOut = /line[\s-]*out|front speaker|headphone/i.test(text);
  const micIn = /\bmic/i.test(text);
  if (lineOut && micIn) return Audio.HDAudio.toString("Line-Out/Mic-In");
  if (/center|subwoofer/i.test(text)) return Audio.HDAudio.toString("Center/Subwoofer");
  if (/\brear speaker/i.test(text)) return Audio.HDAudio.toString("Rear");
  if (/\bside speaker/i.test(text)) return Audio.HDAudio.toString("Side");
  if (/line[\s-]*in\b/i.test(text)) return Audio.HDAudio.toString("Line-In");
  if (lineOut) return Audio.HDAudio.toString("Line-Out");
  return micIn ? Audio.HDAudio.toString("Mic-In") : undefined;
}

/** `BIOS FlashBack™`, `Q-Flash Plus` and `Flash BIOS` are the same button of each brand. */
export function button(text: string): Interaction.Button | undefined {
  if (!/button/i.test(text)) return undefined;
  if (/clear\s*CMOS|CMOS clear/i.test(text)) return "Clear CMOS Button";
  if (/flashback|q-?flash|flash\s*BIOS|BIOS\s*flash/i.test(text)) return "Flash BIOS Button";
  if (/reset/i.test(text)) return "Reset Button";
  return /power/i.test(text) ? "Power Button" : undefined;
}

type PowerConnector = (typeof InternalConnectors.Power.Options)[number];

/**
 * One power connector. An 8 pin connector is for the CPU or for PCIe: `use` tells which when
 * the text does not (`EPS`, `CPU`, `12V`, `PCIe`...).
 */
export function powerConnector(text: string, use?: "cpu" | "pcie"): PowerConnector | undefined {
  if (/12V-?2x6|12VHPWR|\b16[\s-]*pin|12\s*\+\s*4[\s-]*pin/i.test(text)) return "12VHPWR";
  if (/20\s*\+\s*4|\b24[\s-]*pin/i.test(text)) return "ATX Main 20 + 4 pin";
  if (/\b20[\s-]*pin/i.test(text)) return "ATX Main 20 pin";
  if (/floppy|\bFDD\b|berg/i.test(text)) return "Floppy Disk 4 pin";
  if (/molex|peripheral/i.test(text)) return "Molex 4 pin";
  if (/6\s*\+\s*2/.test(text)) return "PCIe 6 + 2 pin";
  if (/4\s*\+\s*4/.test(text)) return "ATX 12V 4 + 4 pin";

  const pins = text.match(/\b(\d+)[\s-]*pin/i)?.[1];
  const target = /PCI-?E|PEG|VGA/i.test(text) ? "pcie" : /EPS|CPU|12V/i.test(text) ? "cpu" : use;
  if (target === "pcie" && pins === "8") return "PCIe 6 + 2 pin";
  if (target === "pcie" && pins === "6") return "PCIe 6 pin";
  if (target === "cpu" && pins === "8") return "ATX 12V 4 + 4 pin";
  if (target === "cpu" && pins === "4") return "ATX 12V 4 pin";
  return !pins && /SATA/i.test(text) ? "SATA" : undefined;
}

/** The pins of a fan header, `Unknown` when the text has none; other counts have no value. */
export function fanPins(text: string): InternalConnectors.Fan.Header | undefined {
  const pins = text.match(/\b(\d)\s*-?\s*pin/i)?.[1];
  return pins
    ? InternalConnectors.Fan.Connector.options.find((option) => option === `${pins} pin`)
    : "Unknown";
}

/** The type of a fan header. A header the source gives to a pump is `AIO Pump`, shared or not. */
export function fanHeader(text: string): InternalConnectors.Fan.Type | undefined {
  if (/pump|water|\bAIO\b/i.test(text)) return "AIO Pump";
  if (/CPU[\s_-]*OPT/i.test(text)) return "CPU OPT";
  if (/H[\s_-]*AMP|high[\s-]*amp/i.test(text)) return "H AMP";
  if (/radiator|\bRAD\b/i.test(text)) return "Radiator";
  if (/[AC]PU/i.test(text)) return "CPU";
  return /chassis|cha[\s_-]*fan|system|\bSYS|case/i.test(text) ? "Chassis" : undefined;
}

/** `M.2 2280` for `M.2 (2280)`, `M.2 Type 2280`...; `2.5` for `2.5-inch`. */
export function ssdFormFactor(text: string): FormFactor.SSD | undefined {
  const m2 = text.match(/\b(2230|2242|2280|22110)(?=\D|$)/)?.[1];
  if (m2) return `M.2 ${m2}` as FormFactor.SSD;
  if (/mSATA/i.test(text)) return "mSATA";
  if (/U\.2/i.test(text)) return "U.2";
  return /\b2\.5(?!\s*G)/i.test(text) ? "2.5" : undefined;
}

/** The cell type, more precise than `3D`: `3D TLC NAND` is `TLC`, `3D NAND` is `3D`. */
export function memoryCell(text: string): MemoryCell | undefined {
  const cell = text.match(/\b([SMTQ]LC)\b/i)?.[1].toUpperCase();
  return MemoryCell.options.find((option) => option === (cell ?? (/3D/i.test(text) ? "3D" : "")));
}

/** A plain `ATX` power supply has the size `PS/2`; `ATX12V v2.4` or `ATX 3.0` are not sizes. */
export function psuFormFactor(text: string): FormFactor.PSU | undefined {
  if (/SFX[\s-]*L/i.test(text)) return "SFX-L";
  if (/SFX/i.test(text)) return "SFX";
  if (/TFX/i.test(text)) return "TFX";
  if (/flex/i.test(text)) return "Flex ATX";
  if (/PS\/?3/i.test(text)) return "ATX PS/3";
  return /PS\/?2|\bATX\b/i.test(text) ? "ATX PS/2" : undefined;
}
