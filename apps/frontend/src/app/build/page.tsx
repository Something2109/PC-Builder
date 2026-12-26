import type { Metadata } from "next";

import BuildPlanner from "@/features/build/components/BuildPlanner";
import { getT } from "@/i18n/server";
import { getAvailableProducts } from "@/utils/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT("build");
  return { title: t("planner"), description: t("plannerMeta") };
}

export default async function BuildPage() {
  return <BuildPlanner available={await getAvailableProducts()} />;
}
