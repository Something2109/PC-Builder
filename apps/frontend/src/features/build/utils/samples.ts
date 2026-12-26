import { SampleBuild, SampleUse } from "@pc-builder/shared/build/saved";

export const SAMPLE_USES: Record<SampleUse, string> = {
  [SampleUse.OFFICE]: "Office and study",
  [SampleUse.GAMING]: "Gaming",
  [SampleUse.CREATIVE]: "Creative work",
};

/** The samples by use, in the usual order, without the uses which have none. */
export const groupSamples = (samples: SampleBuild[]) =>
  Object.values(SampleUse)
    .map((use) => ({ use, builds: samples.filter((sample) => sample.use === use) }))
    .filter(({ builds }) => builds.length > 0);
