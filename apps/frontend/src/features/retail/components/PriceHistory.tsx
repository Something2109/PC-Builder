"use client";

import type { Locale } from "@/i18n/locale";
import type { PriceHistory as History } from "@pc-builder/shared/retailer/history";

import { useQuery } from "@tanstack/react-query";
import { KeyboardEvent, PointerEvent, useState } from "react";

import { useLocale, useT } from "@/i18n/client";
import axiosInstance from "@/lib/axios";
import { formatDate } from "@/utils/date";

import { describeHistory, plotHistory } from "../utils/history";
import { formatPrice } from "../utils/price";

const percent = (value: number) => `${value * 100}%`;

const formatPercent = (value: number, locale: Locale) =>
  value.toLocaleString(locale, { style: "percent", maximumFractionDigits: 1 });

function usePriceText() {
  const t = useT("retail");
  return (price: number | null) => (price === null ? t("outOfStock") : formatPrice(price));
}

/** How the cheapest price of a part changed. Shows nothing before a second price. */
export default function PriceHistory({ partId }: { partId: string }) {
  const t = useT("retail");
  const locale = useLocale();
  const priceText = usePriceText();
  const { data } = useQuery({
    queryKey: ["price-history", partId],
    queryFn: async () => {
      const response = await axiosInstance.get<History>("/retail/history", {
        params: { part: partId },
      });
      return response.data;
    },
  });

  const summary = data && describeHistory(data);
  if (!summary) return null;
  const { lowest, previous, change } = summary;

  return (
    <section className="mt-4 pt-4 border-t border-border">
      <h3 className="font-bold text-text/90">{t("history")}</h3>
      <p className="text-sm text-text/70">{t("historyText")}</p>
      <p className="mt-2 text-sm text-text">
        {change !== undefined && (
          <>
            {t.rich("change", {
              change: (
                <span className={`font-semibold ${change < 0 ? "text-success" : ""}`}>
                  {change < 0 ? `▼ ${t("down")}` : `▲ ${t("up")}`}{" "}
                  {formatPercent(Math.abs(change), locale)}
                </span>
              ),
              price: formatPrice(previous.price),
            })}{" "}
          </>
        )}
        {t("lowest", { price: formatPrice(lowest.price), date: formatDate(lowest.date, locale) })}
      </p>
      <Chart history={data} />
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-accent-link">{t("showTable")}</summary>
        <table className="mt-2 w-full max-w-sm">
          <thead>
            <tr className="text-left text-text/65">
              <th className="py-1 font-semibold">{t("from")}</th>
              <th className="py-1 font-semibold text-right">{t("price")}</th>
            </tr>
          </thead>
          <tbody>
            {data.points.map(({ date, price }) => (
              <tr key={date} className="border-t border-border">
                <td className="py-1">{formatDate(date, locale)}</td>
                <td className="py-1 text-right tabular-nums">{priceText(price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

function Chart({ history }: { history: History }) {
  const t = useT("retail");
  const locale = useLocale();
  const priceText = usePriceText();
  const { low, high, marks, path } = plotHistory(history);
  const [active, setActive] = useState<number>();
  const shown = active === undefined ? undefined : marks[active];

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - left) / width;
    // The price of a day is the one of the last change before it.
    setActive(
      Math.max(
        0,
        marks.findLastIndex((mark) => mark.x <= x)
      )
    );
  };

  const step = (event: KeyboardEvent) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!move) return;
    event.preventDefault();
    setActive((index = 0) => Math.min(marks.length - 1, Math.max(0, index + move)));
  };

  return (
    <div className="mt-4 text-xs text-text/65">
      <div className="flex gap-3">
        <div className="flex flex-col justify-between h-32 text-right tabular-nums *:leading-none">
          <span>{formatPrice(high)}</span>
          <span>{formatPrice(low)}</span>
        </div>
        <div
          role="slider"
          tabIndex={0}
          aria-label={t("history")}
          aria-valuemin={0}
          aria-valuemax={marks.length - 1}
          aria-valuenow={active ?? marks.length - 1}
          aria-valuetext={`${formatDate((shown ?? marks.at(-1)!).date, locale)}: ${priceText((shown ?? marks.at(-1)!).price)}`}
          onPointerMove={follow}
          onPointerDown={follow}
          onPointerLeave={() => setActive(undefined)}
          onFocus={() => setActive((index) => index ?? marks.length - 1)}
          onBlur={() => setActive(undefined)}
          onKeyDown={step}
          className="relative flex-1 min-w-0 h-32 rounded-sm outline-offset-8 cursor-crosshair touch-pan-y"
        >
          <span className="absolute inset-x-0 top-0 border-t border-border" />
          <span className="absolute inset-x-0 bottom-0 border-t border-border" />
          <svg
            viewBox="0 0 1 1"
            preserveAspectRatio="none"
            aria-hidden
            className="absolute inset-0 w-full h-full overflow-visible"
          >
            <path
              d={path}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {shown && (
            <span
              className="absolute inset-y-0 border-l border-text/40"
              style={{ left: percent(shown.x) }}
            />
          )}
          {marks.map(({ date, x, y }) =>
            y === undefined ? null : (
              <span
                key={date}
                className="absolute w-3 h-3 -translate-1/2 rounded-full bg-accent border-2 border-card"
                style={{ left: percent(x), top: percent(y) }}
              />
            )
          )}
          {shown && (
            <div
              className="absolute bottom-full mb-3 z-10 px-3 py-2 rounded-lg bg-card border border-border shadow-md whitespace-nowrap pointer-events-none"
              // Kept over the chart at both ends.
              style={{ left: percent(shown.x), transform: `translateX(-${percent(shown.x)})` }}
            >
              <p className="text-sm font-bold text-text">{priceText(shown.price)}</p>
              <p>{t("fromDate", { date: formatDate(shown.date, locale) })}</p>
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 flex justify-between">
        <span>{formatDate(marks[0].date, locale)}</span>
        <span>{history.until && formatDate(history.until, locale)}</span>
      </div>
    </div>
  );
}
