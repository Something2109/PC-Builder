import { SampleBuild } from "@pc-builder/shared/build/saved";

import BuildTotal from "@/features/retail/components/BuildTotal";
import { EmptyState } from "@/ui/Feedback/EmptyState";
import { SurfaceLink } from "@/ui/Surface";

import { SAMPLE_USES, groupSamples } from "../utils/samples";

/** The builds the admins show to everybody, by use. */
export default function SampleBuildList({ samples }: { samples: SampleBuild[] }) {
  if (samples.length === 0)
    return (
      <EmptyState
        icon="🖥️"
        title="There are no sample builds yet"
        description="You can choose the parts yourself in the planner."
        showAction
        actionHref="/build"
        actionLabel="Open the planner"
      />
    );

  return (
    <div className="space-y-10">
      {groupSamples(samples).map(({ use, builds }) => (
        <section key={use} className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight">{SAMPLE_USES[use]}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {builds.map(({ name, shareId, partIds }) => (
              <li key={shareId}>
                <SurfaceLink
                  href={`/build/shared/${shareId}`}
                  className="flex h-full flex-col gap-3"
                >
                  <h3 className="text-lg font-bold wrap-anywhere group-hover:text-accent-link">
                    {name}
                  </h3>
                  <p className="text-sm text-muted">
                    {partIds.length} {partIds.length === 1 ? "part" : "parts"}
                  </p>
                  <div className="mt-auto text-sm">
                    <BuildTotal partIds={partIds} />
                  </div>
                </SurfaceLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
