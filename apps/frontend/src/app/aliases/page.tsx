import type { Metadata } from "next";

import { Roles } from "@pc-builder/shared/user";

import { AuthRole } from "@/features/auth";
import AliasDashboard from "@/features/crawler/components/alias/AliasDashboard";

export const metadata: Metadata = {
  title: "Aliases",
};

export default function AliasesPage() {
  return (
    <AuthRole roles={[Roles.ADMIN]}>
      <AliasDashboard />
    </AuthRole>
  );
}
