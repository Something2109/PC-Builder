import type { Metadata } from "next";

import { Product, Products } from "@pc-builder/shared/part";
import { notFound } from "next/navigation";

import { getLabels, getT } from "@/i18n/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ product: Products }>;
}): Promise<Metadata> {
  const { product } = await params;
  const name = Product.Label[product];
  if (!name) return { title: (await getT("ui"))("notFoundTitle") };

  const [t, label] = await Promise.all([getT("build"), getLabels()]);
  return { title: t("selectTitle", { product: label.inline(name) }) };
}

export default async function BuildSummaryLayout({
  params,
  children,
}: {
  params: Promise<{ product: string }>;
  children: React.ReactNode;
}) {
  const { product } = await params;

  if (!Object.values(Products).includes(product as Products)) return notFound();

  return children;
}
