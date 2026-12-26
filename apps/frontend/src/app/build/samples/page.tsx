import type { Metadata } from "next";

import { SampleBuild } from "@pc-builder/shared/build/saved";

import SampleBuildList from "@/features/build/components/SampleBuildList";
import { getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";
import { getBackendUrl } from "@/utils/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT("build");
  return { title: t("samples"), description: t("samplesMeta") };
}

async function getSamples(): Promise<SampleBuild[]> {
  // A build taken out must disappear at once: its link may not work any more.
  const response = await fetch(getBackendUrl("/api/saved-build/samples"), { cache: "no-store" });
  if (!response.ok) throw new Error(`Cannot load the sample builds: ${response.status}`);
  return response.json();
}

export default async function SampleBuildsPage() {
  const t = await getT("build");

  return (
    <div className="w-full space-y-6">
      <PageHeader
        back={{ href: "/build", label: t("backToPlanner") }}
        title={t("samples")}
        description={t("samplesText")}
      />
      <SampleBuildList samples={await getSamples()} />
    </div>
  );
}
