import { SampleBuild, SampleUse } from "@pc-builder/shared/build/saved";

/** The samples by use, in the usual order, without the uses which have none. */
export const groupSamples = (samples: SampleBuild[]) =>
  Object.values(SampleUse)
    .map((use) => ({ use, builds: samples.filter((sample) => sample.use === use) }))
    .filter(({ builds }) => builds.length > 0);
