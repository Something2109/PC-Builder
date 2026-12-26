import type { ReactNode } from "react";

import { notFound } from "next/navigation";

import { isProduct } from "@/features/part/server";

export default async function CompareLayout({
  params,
  children,
}: Readonly<{ params: Promise<{ part: string }>; children: ReactNode }>) {
  const { part } = await params;
  if (!isProduct(part)) notFound();

  return children;
}
