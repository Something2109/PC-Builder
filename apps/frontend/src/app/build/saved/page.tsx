import type { Metadata } from "next";

import { Roles } from "@pc-builder/shared/user";

import { AuthRole } from "@/features/auth";
import SavedBuildList from "@/features/build/components/SavedBuildList";
import { PageHeader } from "@/layout/Page";

export const metadata: Metadata = {
  title: "My builds",
};

export default function SavedBuildsPage() {
  return (
    <AuthRole roles={Object.values(Roles)}>
      <div className="w-full space-y-6">
        <PageHeader
          back={{ href: "/build", label: "Back to Build Planner" }}
          title="My builds"
          description="Only you can see them, unless you share a link."
        />
        <SavedBuildList />
      </div>
    </AuthRole>
  );
}
