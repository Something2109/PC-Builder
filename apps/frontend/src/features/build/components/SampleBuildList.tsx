"use client";

import { SampleBuild } from "@pc-builder/shared/build/saved";

import BuildTotal from "@/features/retail/components/BuildTotal";
import { useT } from "@/i18n/client";
import { EmptyState } from "@/ui/Feedback/EmptyState";
import { SurfaceLink } from "@/ui/Surface";

import { groupSamples } from "../utils/samples";

/** The builds the admins show to everybody, by use. */
export default function SampleBuildList({ samples }: { samples: SampleBuild[] }) {
  const t = useT("build");

  if (samples.length === 0)
    return (
      <EmptyState
        icon="🖥️"
        title={t("noSamples")}
        description={t("noSamplesText")}
        showAction
        actionHref="/build"
        actionLabel={t("openPlanner")}
      />
    );

  return (
    <div className="space-y-10">
      {groupSamples(samples).map(({ use, builds }) => (
        <section key={use} className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight">{t(use)}</h2>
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
                  <p className="text-sm text-muted">{t("parts", { count: partIds.length })}</p>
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
