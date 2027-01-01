import Part, { Products } from "@pc-builder/shared/part";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { loadBuild, loadSavedRef, saveBuild, storeSavedRef } from "./storage";

const part = (product: Products, id: string) =>
  ({ id, part: product, name: `${product} ${id}` }) as unknown as Part.Summary;

describe("build storage", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("saves and restores single and multiple parts", () => {
    const cpu = part(Products.CPU, "cpu-1");
    const ram = [part(Products.RAM, "ram-1"), part(Products.RAM, "ram-2")];

    saveBuild({ [Products.CPU]: cpu, [Products.RAM]: ram });

    expect(loadBuild()).toEqual({ [Products.CPU]: cpu, [Products.RAM]: ram });
  });

  it("removes the stored build when saving an empty one", () => {
    saveBuild({ [Products.CPU]: part(Products.CPU, "cpu-1") });
    saveBuild({});

    expect(localStorage.getItem("pc-builder:build")).toBeNull();
    expect(loadBuild()).toEqual({});
  });

  it("drops unreadable values, wrong product entries, and empty arrays", () => {
    localStorage.setItem("pc-builder:build", "not json");
    expect(loadBuild()).toEqual({});

    localStorage.setItem("pc-builder:build", "null");
    expect(loadBuild()).toEqual({});

    const validCpu = part(Products.CPU, "cpu-1");
    localStorage.setItem(
      "pc-builder:build",
      JSON.stringify({
        [Products.CPU]: validCpu,
        [Products.MAIN]: { id: 123, part: Products.MAIN },
        [Products.RAM]: [{ id: "wrong-kind", part: Products.CPU }, { id: "missing-part" }],
        [Products.SSD]: [{ id: "ssd-1", part: Products.SSD }, null],
        unknown: { id: "u-1", part: "unknown" },
      })
    );

    expect(loadBuild()).toEqual({
      [Products.CPU]: validCpu,
      [Products.SSD]: [{ id: "ssd-1", part: Products.SSD }],
    });
  });

  it("stores and restores the saved build reference", () => {
    storeSavedRef({ id: "saved-1", name: "Gaming" });
    expect(loadSavedRef()).toEqual({ id: "saved-1", name: "Gaming" });

    storeSavedRef(null);
    expect(localStorage.getItem("pc-builder:saved-build")).toBeNull();
    expect(loadSavedRef()).toBeNull();
  });

  it("ignores invalid saved build references", () => {
    for (const raw of ["bad", "null", '{"id":1,"name":"x"}', '{"id":"a"}']) {
      localStorage.setItem("pc-builder:saved-build", raw);
      expect(loadSavedRef()).toBeNull();
    }
  });

  it("handles storage errors without throwing", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("denied");
    });

    expect(loadBuild()).toEqual({});
    expect(loadSavedRef()).toBeNull();
    expect(() => saveBuild({ [Products.CPU]: part(Products.CPU, "cpu-1") })).not.toThrow();
    expect(() => saveBuild({})).not.toThrow();
    expect(() => storeSavedRef({ id: "s1", name: "Build" })).not.toThrow();
    expect(() => storeSavedRef(null)).not.toThrow();
  });
});
