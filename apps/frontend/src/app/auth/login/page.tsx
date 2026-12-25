import type { Metadata } from "next";

import { redirect } from "next/navigation";

import { LoginForm } from "@/features/auth";
import { verifyToken } from "@/features/auth/server";
import { safeRedirect } from "@/utils/redirect";

export const metadata: Metadata = {
  title: "Log in",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[] }>;
}) {
  const pathname = safeRedirect((await searchParams).redirect);

  const user = await verifyToken();

  if (user) redirect(pathname);

  return <LoginForm pathname={pathname} />;
}
