import Part, { Products } from "@pc-builder/shared/part";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { BuildProvider, useBuildContext } from "./BuildContext";

const summary = (part: Products, id: string) =>
  ({ id, part, name: `${part} ${id}` }) as unknown as Part.Summary;

function renderBuild() {
  return renderHook(() => useBuildContext(), { wrapper: BuildProvider });
}

describe("BuildContext", () => {
  beforeEach(() => localStorage.clear());

  it("starts empty", () => {
    const { result } = renderBuild();

    expect(result.current.list).toEqual({});
    expect(result.current.details).toEqual({});
  });

  it("keeps single products as an id and multiple products as an id list", () => {
    const { result } = renderBuild();

    act(() => {
      result.current.add(summary(Products.CPU, "cpu-1"));
      result.current.add(summary(Products.RAM, "ram-1"));
      result.current.add(summary(Products.RAM, "ram-2"));
    });

    expect(result.current.list).toEqual({
      [Products.CPU]: "cpu-1",
      [Products.RAM]: ["ram-1", "ram-2"],
    });
    expect(result.current.details[Products.CPU]).toMatchObject({ id: "cpu-1" });
  });

  it("does not add a second part of a single product", () => {
    const { result } = renderBuild();
    const cpu = summary(Products.CPU, "cpu-1");

    act(() => {
      result.current.add(cpu);
      result.current.add(summary(Products.CPU, "cpu-2"));
    });

    expect(result.current.list).toEqual({ [Products.CPU]: "cpu-1" });

    // The rejected CPU must not show up once the first one is removed.
    act(() => result.current.remove(cpu));

    expect(result.current.list).toEqual({});
  });

  it("allows the same multiple product twice (e.g. two identical RAM kits)", () => {
    const { result } = renderBuild();
    const ram = summary(Products.RAM, "ram-1");

    act(() => {
      result.current.add(ram);
      result.current.add({ ...ram });
    });

    expect(result.current.list).toEqual({ [Products.RAM]: ["ram-1", "ram-1"] });
  });

  it("removes a part and drops the empty product", () => {
    const { result } = renderBuild();
    const cpu = summary(Products.CPU, "cpu-1");
    const ram = summary(Products.RAM, "ram-1");

    act(() => {
      result.current.add(cpu);
      result.current.add(ram);
    });
    act(() => result.current.remove(cpu));

    expect(result.current.list).toEqual({ [Products.RAM]: ["ram-1"] });
    expect(result.current.details).not.toHaveProperty(Products.CPU);
  });

  it("clears the build", () => {
    const { result } = renderBuild();

    act(() => {
      result.current.add(summary(Products.CPU, "cpu-1"));
      result.current.add(summary(Products.RAM, "ram-1"));
    });
    act(() => result.current.clear());

    expect(result.current.list).toEqual({});
  });

  it("restores the saved build after a reload", () => {
    const first = renderBuild();
    act(() => {
      first.result.current.add(summary(Products.CPU, "cpu-1"));
      first.result.current.add(summary(Products.RAM, "ram-1"));
      first.result.current.add(summary(Products.RAM, "ram-1"));
    });
    first.unmount();

    const { result } = renderBuild();
    expect(result.current.list).toEqual({
      [Products.CPU]: "cpu-1",
      [Products.RAM]: ["ram-1", "ram-1"],
    });

    // A restored part can still be removed, and a cleared build stays cleared.
    act(() => result.current.remove(result.current.details[Products.CPU] as Part.Summary));
    expect(result.current.list).toEqual({ [Products.RAM]: ["ram-1", "ram-1"] });
    act(() => result.current.clear());
    expect(renderBuild().result.current.list).toEqual({});
  });

  it("ignores a saved build it cannot read", () => {
    for (const saved of ["not json", "null", '{"cpu":{"id":1},"ram":["x"],"other":{"id":"a"}}']) {
      localStorage.setItem("pc-builder:build", saved);
      expect(renderBuild().result.current.list).toEqual({});
    }
  });

  it("gives a new array when one of several parts is removed, so the table updates", () => {
    const { result } = renderBuild();
    const ram = summary(Products.RAM, "ram-1");
    act(() => {
      result.current.add(ram);
      result.current.add(summary(Products.RAM, "ram-2"));
    });
    const before = result.current.details[Products.RAM];
    act(() => result.current.remove(ram));

    expect(result.current.details[Products.RAM]).not.toBe(before);
    expect(before).toHaveLength(2);
  });

  it("opens another build in place of the current one, and remembers which it is", () => {
    const first = renderBuild();
    act(() => first.result.current.add(summary(Products.CPU, "cpu-1")));
    act(() =>
      first.result.current.open(
        { [Products.RAM]: [summary(Products.RAM, "ram-1")] },
        { id: "saved-1", name: "Gaming" }
      )
    );
    expect(first.result.current.list).toEqual({ [Products.RAM]: ["ram-1"] });
    first.unmount();

    const { result } = renderBuild();
    expect(result.current.saved).toEqual({ id: "saved-1", name: "Gaming" });

    // An emptied planner starts a new build: it must not overwrite the saved one.
    act(() => result.current.clear());
    expect(result.current.saved).toBeNull();
    expect(renderBuild().result.current.saved).toBeNull();
  });
});
