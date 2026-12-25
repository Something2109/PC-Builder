import type { Metadata } from "next";

import { Products } from "@pc-builder/shared/part";
import { Roles } from "@pc-builder/shared/user";
import { notFound } from "next/navigation";

import { AuthRole } from "@/features/auth";
import PartEditDashboard from "@/features/part/components/dashboard/PartEditDashboard";
import { getPart } from "@/features/part/server";

export const metadata: Metadata = { title: "Edit part" };

const roles = [Roles.ADMIN];

export default async function PartDetailEditPage({
  params,
}: {
  params: Promise<{ part: Products; slug: string }>;
}) {
  const { part, slug } = await params;

  const data = await getPart(part, slug);
  if (!data) return notFound();
  const SaveLink = `/api/part/${part}/${slug}`;

  return (
    <AuthRole roles={roles}>
      <PartEditDashboard part={part} id={data.id || slug} defaultValue={data} saveLink={SaveLink} />
    </AuthRole>
  );
}
