import type { Metadata } from "next";

import { redirect } from "next/navigation";

import { CredentialsForm } from "@/features/auth";
import { verifyToken } from "@/features/auth/server";
import { safeRedirect } from "@/utils/redirect";

export const metadata: Metadata = {
  title: "Create an account",
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[] }>;
}) {
  const pathname = safeRedirect((await searchParams).redirect);

  const user = await verifyToken();

  if (user) redirect(pathname);

  return <CredentialsForm mode="signup" pathname={pathname} />;
}
