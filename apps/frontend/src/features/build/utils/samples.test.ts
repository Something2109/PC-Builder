import { SampleBuild, SampleUse } from "@pc-builder/shared/build/saved";
import { describe, expect, it } from "vitest";

import { groupSamples } from "./samples";

const sample = (shareId: string, use: SampleUse): SampleBuild => ({
  shareId,
  name: `Build ${shareId}`,
  use,
  partIds: ["part-1"],
  updatedAt: "2026-01-01T00:00:00.000Z",
});

describe("groupSamples", () => {
  it("groups samples in SampleUse order and skips uses with no builds", () => {
    const creative = sample("c1", SampleUse.CREATIVE);
    const office1 = sample("o1", SampleUse.OFFICE);
    const office2 = sample("o2", SampleUse.OFFICE);

    expect(groupSamples([creative, office1, office2])).toEqual([
      { use: SampleUse.OFFICE, builds: [office1, office2] },
      { use: SampleUse.CREATIVE, builds: [creative] },
    ]);
  });

  it("returns an empty array when there are no samples", () => {
    expect(groupSamples([])).toEqual([]);
  });
});
