import type { Metadata } from "next";

import { SampleBuild } from "@pc-builder/shared/build/saved";

import SampleBuildList from "@/features/build/components/SampleBuildList";
import { PageHeader } from "@/layout/Page";
import { getBackendUrl } from "@/utils/api";

export const metadata: Metadata = {
  title: "Sample builds",
  description: "Complete PC builds to start from, with what they cost.",
};

async function getSamples(): Promise<SampleBuild[]> {
  // A build taken out must disappear at once: its link may not work any more.
  const response = await fetch(getBackendUrl("/api/saved-build/samples"), { cache: "no-store" });
  if (!response.ok) throw new Error(`Cannot load the sample builds: ${response.status}`);
  return response.json();
}

export default async function SampleBuildsPage() {
  return (
    <div className="w-full space-y-6">
      <PageHeader
        back={{ href: "/build", label: "Back to Build Planner" }}
        title="Sample builds"
        description="Start from one of them, then change the parts you want in the planner."
      />
      <SampleBuildList samples={await getSamples()} />
    </div>
  );
}
