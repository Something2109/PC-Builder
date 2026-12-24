import { PartDraft } from "../core/types";
import { launchDate, numbers } from "../core/values";

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");

/**
 * The dates {@link launchDate} reads, and those only AMD writes: `07/2020`, `11/08/21`,
 * `June 2017`, `Q3/2017`, `3Q 2016` and `2Q18`.
 */
export function amdLaunchDate(text?: string): Date | undefined {
  if (!text) return undefined;

  const month = text.match(/^(\d{1,2})\/(\d{4})$/);
  if (month) return launchDate(`${month[1]}/1/${month[2]}`);

  const shortYear = text.match(/^(\d{1,2}\/\d{1,2})\/(\d{2})$/);
  if (shortYear) return launchDate(`${shortYear[1]}/20${shortYear[2]}`);

  const named = text.match(/^([a-z]{3})[a-z]* (\d{4})$/i);
  if (named) {
    const index = MONTHS.indexOf(named[1].toLowerCase());
    return index < 0 ? undefined : launchDate(`${index + 1}/1/${named[2]}`);
  }

  return launchDate(text.replace(/^([1-4])Q\s*/, "Q$1 ").replace(/^(Q[1-4])\//, "$1 "));
}

/** The highest number of a value given as a range or for several variants. */
export function highest(text?: string): number | undefined {
  const values = numbers(text);
  return values.length > 0 ? Math.max(...values) : undefined;
}

/** `15 (10 - 25)W` is 15; a range without a nominal value (`35-54W`, `45/65W`) is its top. */
export function wattage(text?: string): number | undefined {
  const nominal = text?.match(/^([\d.]+)\s*\(/);
  return nominal ? Number(nominal[1]) : highest(text);
}

/** `12 Ultimate` for `12.0 Ultimate (feature level 12_1)`, `12` for `12.0 (feature level 12_0)`. */
export const directX = (text?: string) =>
  text?.replace(/\s*\(feature level .*\)/, "").replace(/^(\d+)\.0\b/, "$1");

/** The API versions in the list of technologies; most of the time only their names are given. */
export function graphicFeatures(technologies?: string): NonNullable<PartDraft["gpu_feature"]> {
  const version = (name: string) =>
    technologies?.match(new RegExp(`(?:^|, )${name} (\\d+(?:\\.\\d+)?)`))?.[1];
  return {
    DirectX: version("DirectX"),
    OpenGL: version("OpenGL"),
    OpenCL: version("OpenCL"),
    Vulkan: version("Vulkan"),
  };
}
