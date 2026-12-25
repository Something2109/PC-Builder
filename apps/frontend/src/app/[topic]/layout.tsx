import { notFound } from "next/navigation";
import React from "react";

import { CatalogLayout } from "@/features/part/components/catalog/CatalogLayout";
import { isTopic } from "@/utils/topics";

export default async function TopicLayout({
  params,
  children,
}: {
  params: Promise<{ topic: string }>;
  children: React.ReactNode;
}) {
  const { topic } = await params;
  if (!isTopic(topic)) notFound();

  return <CatalogLayout path={topic}>{children}</CatalogLayout>;
}
