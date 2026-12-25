import type { Metadata } from "next";

import BuildPlanner from "@/features/build/components/BuildPlanner";
import { getAvailableProducts } from "@/utils/catalog";

export const metadata: Metadata = {
  title: "PC Build Planner",
  description: "Choose the parts of your PC and see at once whether they fit together.",
};

export default async function BuildPage() {
  return <BuildPlanner available={await getAvailableProducts()} />;
}
