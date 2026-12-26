import type { Metadata } from "next";

import { Roles } from "@pc-builder/shared/user";

import { AuthRole } from "@/features/auth";
import SavedBuildList from "@/features/build/components/SavedBuildList";
import { getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT("build");
  return { title: t("myBuilds") };
}

export default async function SavedBuildsPage() {
  const t = await getT("build");

  return (
    <AuthRole roles={Object.values(Roles)}>
      <div className="w-full space-y-6">
        <PageHeader
          back={{ href: "/build", label: t("backToPlanner") }}
          title={t("myBuilds")}
          description={t("myBuildsText")}
        />
        <SavedBuildList />
      </div>
    </AuthRole>
  );
}
