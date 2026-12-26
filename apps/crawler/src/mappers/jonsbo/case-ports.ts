import { ExternalPorts } from "@pc-builder/shared/interface";
import { Infos } from "@pc-builder/shared/part";

import { button } from "../core/names";
import { MapContext, PartDraft } from "../core/types";
import { usbGeneration } from "../core/values";

type Ports = NonNullable<PartDraft[Infos.EXTERNAL_PORTS]>;

const { USB } = ExternalPorts.Peripheral;
const { HDAudio } = ExternalPorts.Audio;

const COUNT = String.raw`(?:\s*\*\s*(\d+))?`;
const USB_PORT = new RegExp(
  String.raw`(?:(\d+)\s*\*\s*)?(USB\s*\d(?:\.\d)?(?:\s*Gen\s*\d(?:x\d)?)?(?:\s*Type-?\s*[AC])?|Type-?\s*C)${COUNT}`,
  "gi"
);

function usbPorts(text: string, context: MapContext): Ports {
  return [...text.matchAll(USB_PORT)].flatMap(([item, before, port, after]) => {
    const generation = usbGeneration(port);
    if (!generation) {
      context.issue(Infos.EXTERNAL_PORTS, "USB port without its speed", item.trim());
      return [];
    }
    const connector = /C$/i.test(port) ? ("Type-C" as const) : ("Type-A" as const);
    const count = before ?? after;
    return [
      {
        type: "Peripheral" as const,
        name: USB.toString(generation, connector),
        count: count ? Number(count) : undefined,
      },
    ];
  });
}

function audioPorts(text: string, context: MapContext): Ports {
  const jack = (name: "Line-Out" | "Mic-In" | "Line-Out/Mic-In"): Ports[number] => ({
    type: "Audio",
    name: HDAudio.toString(name),
    count: 1,
  });
  if (/\b2\s*in\s*1\b|head(?:set|phone)\s*\+\s*mic combined/i.test(text)) {
    return [jack("Line-Out/Mic-In")];
  }
  if (/audio\s*\*\s*1\s*[,/&+]?\s*mic\s*\*\s*1/i.test(text))
    return [jack("Line-Out"), jack("Mic-In")];
  // `Audio & Mic*1` can be one jack or two
  if (/audio|mic/i.test(text)) {
    context.issue(Infos.EXTERNAL_PORTS, "audio jacks not detailed", text);
  }
  return [];
}

/** The front panel: `USB3.2 Gen2 Type-C*1 / USB3.0*1 / AUDIO*1+MIC*1(2 in 1)`. */
export function frontPorts(text: string | undefined, context: MapContext): Ports {
  if (!text) return [];
  const power = /POWER\s*\*\s*1/i.test(text) ? button("Power button") : undefined;
  return [
    ...usbPorts(text.replace(/\([^)]*\)/g, " "), context),
    ...audioPorts(text, context),
    ...(power ? [{ type: "Interaction" as const, name: power, count: 1 }] : []),
  ];
}
