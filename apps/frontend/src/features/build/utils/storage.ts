import Build from "@pc-builder/shared/build";
import { SavedBuildSummary } from "@pc-builder/shared/build/saved";
import Part, { Products } from "@pc-builder/shared/part";

const BUILD_STORAGE_KEY = "pc-builder:build";
const SAVED_REF_STORAGE_KEY = "pc-builder:saved-build";

/** The build of the account that the planner is editing. */
export type SavedRef = Pick<SavedBuildSummary, "id" | "name">;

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

/** Read which build of the account the planner was editing. */
export function loadSavedRef(): SavedRef | null {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED_REF_STORAGE_KEY) ?? "null");
    return typeof saved?.id === "string" && typeof saved.name === "string"
      ? { id: saved.id, name: saved.name }
      : null;
  } catch {
    return null;
  }
}

export function storeSavedRef(saved: SavedRef | null) {
  try {
    if (saved) localStorage.setItem(SAVED_REF_STORAGE_KEY, JSON.stringify(saved));
    else localStorage.removeItem(SAVED_REF_STORAGE_KEY);
  } catch {}
}
