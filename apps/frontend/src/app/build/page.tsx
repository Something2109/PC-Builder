import BuildPlanner from "@/features/build/components/BuildPlanner";
import { getAvailableProducts } from "@/utils/catalog";

export default async function BuildPage() {
  return <BuildPlanner available={await getAvailableProducts()} />;
}
