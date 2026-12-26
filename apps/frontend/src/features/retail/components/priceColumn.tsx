import Part from "@pc-builder/shared/part";
import { ColumnDef } from "@tanstack/react-table";

import { OffersState } from "../hooks/useOffers";
import { bestOffer, formatPrice } from "../utils/price";

/** The cheapest price in stock of each part, with a link to its shop. */
export function priceColumn({ offers, pending, failed }: OffersState): ColumnDef<Part.Summary> {
  return {
    id: "price",
    header: () => "Price",
    cell: ({ row }) => {
      const offer = bestOffer(offers[row.original.id]);
      if (!offer) {
        const text = failed ? "Unknown price" : pending ? "Loading..." : "No price";
        return <span className="text-text/65">{text}</span>;
      }
      return (
        <a
          href={offer.link}
          title={`${offer.name} (${offer.retailer})`}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="font-semibold whitespace-nowrap text-accent-link hover:underline"
        >
          {formatPrice(offer.price)}
        </a>
      );
    },
    meta: { className: "p-3" },
  };
}
