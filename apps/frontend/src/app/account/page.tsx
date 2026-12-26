import type { Metadata } from "next";

import { Roles } from "@pc-builder/shared/user";

import { AuthRole, ChangePasswordForm } from "@/features/auth";
import { PageHeader } from "@/layout/Page";

export const metadata: Metadata = {
  title: "Account",
};

export default function AccountPage() {
  return (
    <AuthRole roles={Object.values(Roles)}>
      <div className="w-full space-y-6">
        <PageHeader title="Account" description="Change the password you use to log in." />
        <ChangePasswordForm />
      </div>
    </AuthRole>
  );
}
