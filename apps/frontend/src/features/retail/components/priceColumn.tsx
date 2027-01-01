import Part from "@pc-builder/shared/part";
import { shopName } from "@pc-builder/shared/retailer/shops";
import { ColumnDef } from "@tanstack/react-table";

import { useT } from "@/i18n/client";

import { OffersState } from "../hooks/useOffers";
import { bestOffer, formatPrice } from "../utils/price";

/** The cheapest price in stock of a part, with a link to its shop. */
export function PartPrice({
  partId,
  state: { offers, pending, failed },
}: {
  partId: string;
  state: OffersState;
}) {
  const t = useT("retail");
  const offer = bestOffer(offers[partId]);
  if (!offer) {
    const text = failed ? t("unknownPrice") : pending ? t("loading") : t("noPrice");
    return <span className="whitespace-nowrap text-text/65">{text}</span>;
  }

  return (
    <a
      href={offer.link}
      title={`${offer.name} (${shopName(offer.retailer)})`}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="font-semibold whitespace-nowrap text-accent-link hover:underline"
    >
      {formatPrice(offer.price)}
    </a>
  );
}

/** Keeps the column of the price in sight when the table is wider than its card. */
export const PRICE_COLUMN_CLASS =
  "text-right p-3 lg:sticky lg:right-0 lg:[td&]:bg-card lg:[th&]:bg-well";

/** The price of each part of a table. */
export function usePriceColumn(state: OffersState): ColumnDef<Part.Summary> {
  const t = useT("retail");

  return {
    id: "price",
    header: () => t("price"),
    cell: ({ row }) => {
      const { id, variants, price } = row.original;
      // A grouped row costs what its cheapest code costs, not what its first one does.
      if (!variants || variants < 2) return <PartPrice partId={id} state={state} />;
      return (
        <span
          className={price ? "font-semibold whitespace-nowrap" : "whitespace-nowrap text-text/65"}
        >
          {price ? formatPrice(price) : t("noPrice")}
        </span>
      );
    },
    meta: { className: PRICE_COLUMN_CLASS },
  };
}
