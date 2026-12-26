import type { Metadata } from "next";

import { Roles } from "@pc-builder/shared/user";

import { AuthRole, ChangePasswordForm } from "@/features/auth";
import { getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT("auth");
  return { title: t("account") };
}

export default async function AccountPage() {
  const t = await getT("auth");

  return (
    <AuthRole roles={Object.values(Roles)}>
      <div className="w-full space-y-6">
        <PageHeader title={t("account")} description={t("accountText")} />
        <ChangePasswordForm />
      </div>
    </AuthRole>
  );
}
