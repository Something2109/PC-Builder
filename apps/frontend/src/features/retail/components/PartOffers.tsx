"use client";

import { Surface } from "@/ui/Surface";
import { formatDate } from "@/utils/date";

import { useOffers } from "../hooks/useOffers";
import { formatPrice } from "../utils/price";
import PriceHistory from "./PriceHistory";

/** The shops which sell a part. */
export default function PartOffers({ partId }: { partId: string }) {
  const { offers, pending, failed } = useOffers([partId]);
  const list = offers[partId] ?? [];

  let message: string | undefined;
  if (failed) message = "Could not load the prices.";
  else if (pending) message = "Loading the prices...";
  else if (list.length === 0) message = "No shop has a price for this part yet.";

  return (
    <Surface>
      <h2 className="text-lg font-bold text-text/90 tracking-wide mb-3">Prices</h2>
      {message ? (
        <p className="text-sm text-text/70">{message}</p>
      ) : (
        <ul className="divide-y divide-border">
          {list.map(({ link, name, retailer, price, availability, updatedAt }) => (
            <li key={link} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 flex-1 basis-48">
                <a
                  href={link}
                  title={name}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="font-semibold text-accent-link hover:underline"
                >
                  {retailer}
                </a>
                <p className="text-sm text-text/65">Price of {formatDate(updatedAt)}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-text">{formatPrice(price)}</p>
                <p className={`text-sm ${availability ? "text-success" : "text-text/65"}`}>
                  {availability ? "In stock" : "Out of stock"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {!message && <PriceHistory partId={partId} />}
    </Surface>
  );
}
