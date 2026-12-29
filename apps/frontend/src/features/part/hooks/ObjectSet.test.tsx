import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useObjectSet } from "./ObjectSet";

interface Item {
  key: string;
  label: string;
}

const renderItemSet = (initial?: Item[] | null) =>
  renderHook(() =>
    useObjectSet(
      (key: string, label: string): Item => ({ key, label }),
      (item) => item.key,
      initial
    )
  );

describe("useObjectSet", () => {
  it("initializes from default values keyed by generateKey", () => {
    const { result } = renderItemSet([
      { key: "a", label: "Alpha" },
      { key: "b", label: "Beta" },
    ]);

    const [entries, , , existT] = result.current;
    expect(entries).toEqual([
      ["a", { key: "a", label: "Alpha" }],
      ["b", { key: "b", label: "Beta" }],
    ]);
    expect(existT("a")).toBe(true);
    expect(existT("c")).toBe(false);
  });

  it("adds unique non-empty keys and ignores duplicates or empty keys", () => {
    const { result } = renderItemSet();

    act(() => {
      result.current[1]("a", "Alpha");
    });
    // addT checks renderInfos from the current render closure instead of prev,
    // so duplicates are only ignored after the first addition commits.
    act(() => {
      result.current[1]("a", "Duplicate");
      result.current[1]("", "Empty");
    });

    expect(result.current[0]).toEqual([["a", { key: "a", label: "Alpha" }]]);
  });

  it("deletes an item by its key", () => {
    const { result } = renderItemSet([
      { key: "a", label: "Alpha" },
      { key: "b", label: "Beta" },
    ]);

    act(() => result.current[2]({ key: "a", label: "Alpha" }));

    expect(result.current[0]).toEqual([["b", { key: "b", label: "Beta" }]]);
    expect(result.current[3]("a")).toBe(false);
  });

  it("currently leaves entries unchanged in changeT because newKey is generated from old info", () => {
    const item = { key: "a", label: "Alpha" };
    const { result } = renderItemSet([item]);

    let returned: Item | undefined;
    act(() => {
      returned = result.current[4](item, { key: "b", label: "Beta" });
    });

    expect(returned).toBe(item);
    expect(result.current[0]).toEqual([["a", item]]);
  });
});
