import { Products } from "@pc-builder/shared/part";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ComparedPart, useCompare } from "./useCompare";

const part = (id: string, extra?: object): ComparedPart =>
  ({ id, name: `Name ${id}`, slug: `slug-${id}`, ...extra }) as ComparedPart;

describe("useCompare", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("starts empty and toggles parts on and off for one product only", () => {
    const cpu = renderHook(() => useCompare(Products.CPU));
    const ram = renderHook(() => useCompare(Products.RAM));

    expect(cpu.result.current.parts).toEqual([]);
    expect(cpu.result.current.full).toBe(false);

    act(() => cpu.result.current.toggle(part("c1")));
    expect(cpu.result.current.parts).toEqual([part("c1")]);
    expect(cpu.result.current.has("c1")).toBe(true);
    expect(ram.result.current.parts).toEqual([]);

    act(() => cpu.result.current.toggle(part("c1")));
    expect(cpu.result.current.parts).toEqual([]);
    expect(cpu.result.current.has("c1")).toBe(false);
  });

  it("caps chosen parts at MAX_COMPARED (4) and strips extra fields", () => {
    const { result } = renderHook(() => useCompare(Products.CPU));

    act(() => {
      result.current.choose([
        part("1", { extra: "ignored" }),
        part("2"),
        part("3"),
        part("4"),
        part("5"),
      ]);
    });

    expect(result.current.parts).toEqual([part("1"), part("2"), part("3"), part("4")]);
    expect(result.current.full).toBe(true);

    act(() => result.current.remove("2"));
    expect(result.current.parts.map((p) => p.id)).toEqual(["1", "3", "4"]);
    expect(result.current.full).toBe(false);
  });

  it("ignores unreadable JSON and invalid entries in storage", () => {
    localStorage.setItem("pc-builder:compare", "not json");
    expect(renderHook(() => useCompare(Products.CPU)).result.current.parts).toEqual([]);

    localStorage.setItem(
      "pc-builder:compare",
      JSON.stringify({
        [Products.CPU]: [
          part("ok"),
          { id: 1, name: "bad", slug: "bad" },
          null,
          part("ok-2"),
          part("ok-3"),
          part("ok-4"),
          part("over-limit"),
        ],
        [Products.RAM]: "not-an-array",
      })
    );

    expect(
      renderHook(() => useCompare(Products.CPU)).result.current.parts.map((p) => p.id)
    ).toEqual(["ok", "ok-2", "ok-3", "ok-4"]);
    expect(renderHook(() => useCompare(Products.RAM)).result.current.parts).toEqual([]);
  });

  it("syncs across instances and reacts to storage events", () => {
    const first = renderHook(() => useCompare(Products.CPU));
    const second = renderHook(() => useCompare(Products.CPU));

    act(() => first.result.current.toggle(part("c1")));
    expect(second.result.current.parts).toEqual([part("c1")]);

    localStorage.setItem("pc-builder:compare", JSON.stringify({ [Products.CPU]: [part("c2")] }));
    act(() => {
      window.dispatchEvent(new Event("storage"));
    });
    expect(first.result.current.parts).toEqual([part("c2")]);
  });

  it("keeps the selection in memory when localStorage rejects writes", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });

    const { result } = renderHook(() => useCompare(Products.CPU));
    act(() => result.current.toggle(part("mem-1")));
    expect(result.current.parts).toEqual([part("mem-1")]);

    // Clear the in-memory fallback by allowing storage again and writing an empty list.
    setItem.mockRestore();
    act(() => result.current.choose([]));
    expect(result.current.parts).toEqual([]);
  });
});
