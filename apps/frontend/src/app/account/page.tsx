import type { Metadata } from "next";

import { Roles } from "@pc-builder/shared/user";

import { AuthRole, ChangePasswordForm, DisplayNameForm } from "@/features/auth";
import { getAccount } from "@/features/auth/server";
import { getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT("auth");
  return { title: t("account") };
}

export default async function AccountPage() {
  const [t, account] = await Promise.all([getT("auth"), getAccount()]);

  return (
    <AuthRole roles={Object.values(Roles)}>
      <div className="w-full space-y-6">
        <PageHeader title={t("account")} description={t("accountText")} />
        {account ? (
          <DisplayNameForm username={account.username} name={account.name} />
        ) : (
          // Not an empty form: saving it would take the name away.
          <p className="text-danger">{t("displayNameFailed")}</p>
        )}
        <ChangePasswordForm />
      </div>
    </AuthRole>
  );
}
