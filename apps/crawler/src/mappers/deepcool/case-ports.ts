import { ExternalPorts } from "@pc-builder/shared/interface";
import { Infos } from "@pc-builder/shared/part";

import { MapContext, PartDraft } from "../core/types";
import { usbGeneration } from "../core/values";

type Ports = NonNullable<PartDraft[Infos.EXTERNAL_PORTS]>;

const { USB } = ExternalPorts.Peripheral;
const { HDAudio } = ExternalPorts.Audio;

const COUNT = /^(\d+)\s*[x×*]|[x×*]\s*(\d+)$/;

/** `USB3.0×2、Gen2 Type-C x1、Audio/Mic×1`, or `USB3.0 x2/USB2.0 x2/Audio&Mic x1`. */
export function frontPorts(text: string | undefined, context: MapContext): Ports {
  const items = (text ?? "")
    .replace(/Audio\s*[/&+]\s*Mic/gi, "Headset")
    .replace(/\([^)]*\)/g, "")
    .split(/[、,;/\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
  const hasMicrophone = items.some((item) => /^Mic|Mic$/i.test(item.replace(COUNT, "").trim()));

  return items.flatMap((item): Ports => {
    const found = item.match(COUNT);
    const count = Number(found?.[1] ?? found?.[2] ?? 1);
    const name = item.replace(COUNT, "").trim();
    const audio = (port: Parameters<typeof HDAudio.toString>[0]): Ports => [
      { type: "Audio", name: HDAudio.toString(port), count },
    ];

    if (/^Headset$/i.test(name)) return audio("Line-Out/Mic-In");
    if (/^Mic$/i.test(name)) return audio("Mic-In");
    // Alone, it may be the port of a headset
    if (/^Audio$/i.test(name) && hasMicrophone) return audio("Line-Out");

    const generation = usbGeneration(name);
    if (generation) {
      const connector = /Type-?C/i.test(name) ? "Type-C" : "Type-A";
      return [{ type: "Peripheral", name: USB.toString(generation, connector), count }];
    }
    context.issue(Infos.EXTERNAL_PORTS, "not detailed port", item);
    return [];
  });
}
