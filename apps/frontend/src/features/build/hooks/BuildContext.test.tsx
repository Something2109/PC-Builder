import Part, { Products } from "@pc-builder/shared/part";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BuildProvider, useBuildContext } from "./BuildContext";

const summary = (part: Products, id: string) =>
  ({ id, part, name: `${part} ${id}` }) as unknown as Part.Summary;

function renderBuild() {
  return renderHook(() => useBuildContext(), { wrapper: BuildProvider });
}

describe("BuildContext", () => {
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
});
