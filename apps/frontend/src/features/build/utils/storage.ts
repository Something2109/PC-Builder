import Build from "@pc-builder/shared/build";
import Part, { Products } from "@pc-builder/shared/part";

const BUILD_STORAGE_KEY = "pc-builder:build";

type Details = Build.Details<Part.Summary>;

const isPart = (value: unknown, product: Products): value is Part.Summary =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Part.Summary).id === "string" &&
  (value as Part.Summary).part === product;

/** Read the build saved in this browser. Anything unreadable is left out. */
export function loadBuild(): Details {
  try {
    const saved = JSON.parse(localStorage.getItem(BUILD_STORAGE_KEY) ?? "{}") ?? {};

    const details: Record<string, Part.Summary | Part.Summary[]> = {};

    for (const product of Object.values(Products)) {
      const value = saved[product];

      if (Array.isArray(value)) {
        const parts = value.filter((part) => isPart(part, product));
        if (parts.length > 0) details[product] = parts;
      } else if (isPart(value, product)) {
        details[product] = value;
      }
    }

    return details as Details;
  } catch {
    return {};
  }
}

/** Save the build in this browser. Without storage (private mode, quota) it only lives in memory. */
export function saveBuild(details: Details) {
  try {
    if (Object.keys(details).length === 0) localStorage.removeItem(BUILD_STORAGE_KEY);
    else localStorage.setItem(BUILD_STORAGE_KEY, JSON.stringify(details));
  } catch {}
}
