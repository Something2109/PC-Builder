import { FormFactor } from "@pc-builder/shared/interface";
import { Infos } from "@pc-builder/shared/part";

import { MapContext, PartDraft } from "../core/types";
import { bearing, number } from "../core/values";
import { highest, sides } from "./helpers";

export type FanSpec = NonNullable<PartDraft[Infos.FAN_SPEC]>;

export const fanSize = (value?: number) =>
  FormFactor.Fan.options.find((option) => option === String(value));

/** The texts of a fan, wherever the page of each product has them. */
export type FanTexts = {
  /** The name of the product, which can tell the light. */
  name?: string;
  size?: string;
  speed?: string;
  airflow?: string;
  noise?: string;
  pressure?: string;
  bearing?: string;
  connector?: string;
  voltage?: string;
};

/**
 * One fan, or fans joined in one frame: `362*123*28` holds three 120 mm fans, which are a few
 * millimeters smaller than the frame.
 */
export function frame(text: string | undefined, context: MapContext): FanSpec {
  const values = sides(text).map(({ value }) => value);
  if (values.length === 0) return {};

  const [length, width, height] = [...values].sort((a, b) => b - a);
  if (length === width) return { form_factor: fanSize(length), length, width, height };

  const size = [140, 120].find((side) => width >= side && width - side <= 10);
  const count = size && Math.floor(length / size);
  if (!size || !count || count < 2 || length - count * size > 10) {
    context.issue("fan_spec", "unknown size of the fan", text);
    return {};
  }
  context.issue("fan_spec", "size of the joined fans", text);
  return { form_factor: fanSize(size), height, count };
}

/** `4 pin` in `FAN 4PIN PWM / LED 3PIN ARGB` and `FAN 1*4P LED 1*3P`. */
export function fanConnector(text: string | undefined, context: MapContext) {
  const own = text?.replace(
    /3P\(RGB\)|(?:(?<!\/)LED|ARGB)\s*(?:1\*)?3\s*P(?:IN)?\b(?:\s*ARGB)?|USB\s*9\s*PIN/gi,
    " "
  );
  // `D型口` is the 4 pin plug of the power supply
  const pins = new Set([...(own ?? "").matchAll(/([34])\s*P(?:IN)?(?![a-z])/gi)].map(([, n]) => n));
  if (pins.size > 1 || /D型/.test(own ?? "")) {
    context.issue("fan_spec.connector", "several connectors", text);
    return undefined;
  }
  if (pins.has("4")) return "4 pin";
  return pins.has("3") ? "3 pin" : undefined;
}

/** The light: `LED 5V` is the voltage of the addressable ones. */
export const lights = (...texts: (string | undefined)[]) =>
  /\bARGB|LED\s*(?:DC\s*)?5\s*V/i.test(texts.join(" ")) ? "3 pin 5V Addressable RGB" : undefined;

export function fanSpec(texts: FanTexts, context: MapContext): FanSpec {
  const type = bearing(texts.bearing);
  if (texts.bearing && !type) {
    context.issue("fan_spec.bearing", "no matching value", texts.bearing);
  }
  return {
    ...frame(texts.size, context),
    // `FAN DC12V LED 5V`, `DC 12V`
    voltage:
      number(texts.voltage?.replace(/LED\s*[\d.]+\s*V/gi, ""), /V/) ??
      number(texts.voltage?.match(/DC\s*([\d.]+\s*V)/i)?.[1]),
    speed: highest(texts.speed),
    airflow: highest(texts.airflow),
    noise: highest(texts.noise),
    static_pressure: highest(texts.pressure),
    bearing: type,
    connector: fanConnector(texts.connector, context),
    rgb: lights(texts.name, texts.connector, texts.voltage),
  };
}

/** The text of each fan in `800-1800RPM (Fan 1) <line> 600-1500RPM (Fan 2)`. */
function perFan(text?: string): string[] {
  const marked = [...(text ?? "").matchAll(/([\s\S]*?)\((?:Fan\s*\d|\d{2,3}mm Fan)[^)]*\)/gi)];
  return marked.map(([, own]) => own.trim());
}

/** The fans of an air cooler: of two different ones only what they share is kept. */
export function coolerFans(texts: FanTexts, context: MapContext): FanSpec {
  const names = Object.keys(texts) as (keyof FanTexts)[];
  const fans = [0, 1].map((i): FanTexts =>
    Object.fromEntries(names.map((name) => [name, perFan(texts[name])[i] || texts[name]]))
  );
  if (!names.some((name) => perFan(texts[name]).length > 1)) return fanSpec(texts, context);

  const [first, second] = fans.map((fan) => fanSpec(fan, context) as Record<string, unknown>);
  const shared = Object.keys(first).filter((name) => first[name] === second[name]);
  const different = Object.keys(first).filter((name) => first[name] !== second[name]);
  const rgb = lights(texts.name, texts.connector, texts.voltage);
  const lost = different.filter((name) => name !== "rgb");
  if (lost.length > 0) {
    context.issue(
      "fan_spec",
      "two different fans",
      lost.map((n) => `${n}: ${first[n]} / ${second[n]}`).join(", ")
    );
  }
  return { ...Object.fromEntries(shared.map((name) => [name, first[name]])), count: 2, rgb };
}
