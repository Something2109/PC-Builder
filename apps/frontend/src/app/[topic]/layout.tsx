import React from "react";

import { CatalogLayout } from "@/features/part/components/catalog/CatalogLayout";

export default async function TopicLayout({
  params,
  children,
}: {
  params: Promise<{ topic: string }>;
  children: React.ReactNode;
}) {
  const { topic } = await params;

  return <CatalogLayout path={topic}>{children}</CatalogLayout>;
}
