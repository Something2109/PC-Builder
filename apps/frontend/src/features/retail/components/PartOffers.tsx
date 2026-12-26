"use client";

import { findShop, shopName } from "@pc-builder/shared/retailer/shops";
import Link from "next/link";

import { shopHref } from "@/features/shop/utils";
import { useLocale, useT } from "@/i18n/client";
import { Surface } from "@/ui/Surface";
import { formatDate } from "@/utils/date";

import { useOffers } from "../hooks/useOffers";
import { formatPrice } from "../utils/price";
import PriceHistory from "./PriceHistory";

/** The shops which sell a part. */
export default function PartOffers({ partId }: { partId: string }) {
  const t = useT("retail");
  const locale = useLocale();
  const { offers, pending, failed } = useOffers([partId]);
  const list = offers[partId] ?? [];

  let message: string | undefined;
  if (failed) message = t("pricesFailed");
  else if (pending) message = t("pricesLoading");
  else if (list.length === 0) message = t("noShop");

  return (
    <Surface>
      <h2 className="text-lg font-bold text-text/90 tracking-wide mb-3">{t("prices")}</h2>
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
                  {shopName(retailer)}
                </a>
                <p className="text-sm text-text/65">
                  {t("priceOf", { date: formatDate(updatedAt, locale) })}
                  {findShop(retailer) && (
                    <>
                      {" · "}
                      <Link
                        href={shopHref(retailer)}
                        className="hover:text-accent-link hover:underline"
                      >
                        {t("moreAtShop", { shop: shopName(retailer) })}
                      </Link>
                    </>
                  )}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-text">{formatPrice(price)}</p>
                <p className={`text-sm ${availability ? "text-success" : "text-text/65"}`}>
                  {availability ? t("inStock") : t("outOfStock")}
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
