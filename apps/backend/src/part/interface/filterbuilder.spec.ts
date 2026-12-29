import { Infos } from "@pc-builder/shared/part";

import { FilterOptionBuilder } from "./filterbuilder";

describe("FilterOptionBuilder", () => {
  it("returns an empty filter when nothing is added", () => {
    expect(new FilterOptionBuilder().build()).toEqual({});
  });

  it("ignores undefined and empty arrays and stays chainable", () => {
    const builder = new FilterOptionBuilder();

    expect(builder.add(Infos.CPU_SPEC, "socket", undefined)).toBe(builder);
    expect(builder.add(Infos.CPU_SPEC, "socket", [])).toBe(builder);
    expect(builder.build()).toEqual({});
  });

  it("groups multiple keys under the same info section and across sections", () => {
    const filter = new FilterOptionBuilder()
      .add("part", "brand", [1, 2])
      .add(Infos.CPU_SPEC, "socket", ["AM5", "LGA1700"])
      .add(Infos.CPU_SPEC, "total_cores", [6, 16])
      .build();

    expect(filter).toEqual({
      part: { brand: [1, 2] },
      [Infos.CPU_SPEC]: {
        socket: ["AM5", "LGA1700"],
        total_cores: [6, 16],
      },
    });
  });

  it("overwrites an existing key when given a new non-empty value and keeps it on empty input", () => {
    const filter = new FilterOptionBuilder()
      .add(Infos.CPU_SPEC, "socket", ["AM4"])
      .add(Infos.CPU_SPEC, "socket", ["AM5"])
      .add(Infos.CPU_SPEC, "socket", [])
      .build();

    expect(filter).toEqual({
      [Infos.CPU_SPEC]: { socket: ["AM5"] },
    });
  });
});
