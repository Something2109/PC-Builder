"use client";

import { useT } from "@/i18n/client";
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
  const t = useT("retail");
  if (partIds.length === 0) return null;

  const { total, missing } = sumOffers(partIds, offers);

  let value = total > 0 ? formatPrice(total) : "—";
  if (pending) value = t("loading");
  if (failed) value = t("totalFailed");

  return (
    <Well>
      <span className="text-sm text-text/65 block mb-0.5">{t("total")}</span>
      <span className="text-lg font-bold text-text">{value}</span>
      {!pending && !failed && (
        <span className="block text-text/65">
          {missing > 0 ? t("totalMissing", { count: missing }) : t("totalText")}
        </span>
      )}
      {withBudget && <BuildBudget total={pending || failed ? undefined : total} />}
    </Well>
  );
}
