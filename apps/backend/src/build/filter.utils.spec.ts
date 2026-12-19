import { intersectFilterValues, mergeFilters } from "./filter.utils";

describe("intersectFilterValues", () => {
  it("keeps the other value when one side has no constraint", () => {
    expect(intersectFilterValues(undefined, ["AM5"])).toEqual(["AM5"]);
    expect(intersectFilterValues([], ["AM5"])).toEqual(["AM5"]);
    expect(intersectFilterValues(["AM5"], undefined)).toEqual(["AM5"]);
  });

  it("intersects value lists", () => {
    expect(intersectFilterValues(["AM4", "AM5", "LGA1700"], ["LGA1700"])).toEqual(["LGA1700"]);
  });

  it("intersects numeric ranges", () => {
    expect(intersectFilterValues([0, 10], [5, 20])).toEqual([5, 10]);
  });

  it("returns null when nothing can match", () => {
    expect(intersectFilterValues(["AM4"], ["AM5"])).toBeNull();
    expect(intersectFilterValues([0, 2], [4, 8])).toBeNull();
  });
});

describe("mergeFilters", () => {
  it("merges nested attributes without dropping existing ones", () => {
    const target = { page: 1, mainboard_spec: { form_factor: ["ATX"] } };
    const merged = mergeFilters(target, { mainboard_spec: { socket: ["AM5"] } } as any);

    expect(merged).toEqual({ page: 1, mainboard_spec: { form_factor: ["ATX"], socket: ["AM5"] } });
    expect(target.mainboard_spec).toEqual({ form_factor: ["ATX"] });
  });

  it("returns null on contradicting filters", () => {
    expect(
      mergeFilters({ mainboard_spec: { socket: ["AM4"] } }, {
        mainboard_spec: { socket: ["AM5"] },
      } as any)
    ).toBeNull();
  });
});
