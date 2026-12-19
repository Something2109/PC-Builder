import Part from "@pc-builder/shared/part";

type FilterValue = string[] | number[];
type InfoFilter = Record<string, FilterValue | undefined>;
type FilterMap = Record<string, InfoFilter | undefined>;

const isRange = (value: FilterValue): value is number[] => typeof value[0] === "number";

/**
 * Intersect two filter values with the same semantic as the database filter:
 * - number arrays are `[min, max]` ranges,
 * - other arrays are lists of allowed values.
 *
 * An empty or missing value means "no constraint".
 *
 * @returns The intersected value, or `null` when nothing can satisfy both.
 */
export function intersectFilterValues(
  a: FilterValue | undefined,
  b: FilterValue | undefined
): FilterValue | undefined | null {
  if (!a || a.length === 0) return b;
  if (!b || b.length === 0) return a;

  if (isRange(a) && isRange(b)) {
    const min = Math.max(a[0], b[0]);
    const max = Math.min(a[1] ?? a[0], b[1] ?? b[0]);
    return min <= max ? [min, max] : null;
  }

  const allowed = new Set(b.map(String));
  const result = (a as (string | number)[]).filter((value) => allowed.has(String(value)));
  return result.length > 0 ? (result as FilterValue) : null;
}

/**
 * Merge the filter {@link source} into {@link target} by intersecting every
 * attribute present in both, without mutating either of them.
 *
 * @returns The merged filter, or `null` when the filters contradict each other
 * (no part can match both).
 */
export function mergeFilters<T extends object>(target: T, source: Part.Filter): T | null {
  const result = { ...target } as unknown as FilterMap;

  for (const [info, attributes] of Object.entries(source as FilterMap)) {
    if (!attributes) continue;

    const merged: InfoFilter = { ...result[info] };

    for (const [attr, value] of Object.entries(attributes)) {
      const intersected = intersectFilterValues(merged[attr], value);
      if (intersected === null) return null;
      merged[attr] = intersected;
    }

    result[info] = merged;
  }

  return result as unknown as T;
}
