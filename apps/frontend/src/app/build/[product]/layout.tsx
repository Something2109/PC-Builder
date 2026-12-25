import type { Metadata } from "next";

import { Product, Products } from "@pc-builder/shared/part";
import { notFound } from "next/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ product: Products }>;
}): Promise<Metadata> {
  const { product } = await params;
  const label = Product.Label[product];
  return { title: label ? `Select ${label}` : "Page not found" };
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
