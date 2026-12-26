"use client";

import { Well } from "@/ui/Surface";

import { useOffers } from "../hooks/useOffers";
import { formatPrice, sumOffers } from "../utils/price";
import BuildBudget from "./BuildBudget";

/**
 * What a build costs.
 * @param partIds Repeated for the parts chosen several times.
 * @param withBudget Let the visitor write the most to spend.
 */
export default function BuildTotal({
  partIds,
  withBudget,
}: {
  partIds: string[];
  withBudget?: boolean;
}) {
  const { offers, pending, failed } = useOffers(partIds);
  if (partIds.length === 0) return null;

  const { total, missing } = sumOffers(partIds, offers);

  let value = total > 0 ? formatPrice(total) : "—";
  if (pending) value = "Loading...";
  if (failed) value = "Could not load the prices";

  return (
    <Well>
      <span className="text-sm text-text/65 block mb-0.5">Estimated total</span>
      <span className="text-lg font-bold text-text">{value}</span>
      {!pending && !failed && (
        <span className="block text-text/65">
          {missing > 0
            ? `Without ${missing} part${missing === 1 ? "" : "s"} no shop has in stock with a price.`
            : "The cheapest shop in stock for each part, without delivery."}
        </span>
      )}
      {withBudget && <BuildBudget total={pending || failed ? undefined : total} />}
    </Well>
  );
}
