"use client";

import Part, { Products } from "@pc-builder/shared/part";
import * as RAMSpec from "@pc-builder/shared/part/info/RAMSpec";
import Link from "next/link";

import { useT } from "@/i18n/client";
import { Label } from "@/i18n/Label";
import { Surface } from "@/ui/Surface";

/** A sibling variant returned by the part detail API. */
export interface PartVariant {
  id: string;
  slug: string;
  code_name: string;
  latency: number[] | null;
  voltage: number | null;
  price: number | null;
}

const priceFormat = new Intl.NumberFormat("vi-VN");
const formatPrice = (price: number) => `${priceFormat.format(price)} ₫`;

function formatLatency(latency: number[] | null): string | null {
  return latency && latency.length > 0 ? latency.join("-") : null;
}

function formatVoltage(voltage: number | null): string | null {
  if (voltage === null || voltage === undefined) return null;
  const num = Number(voltage);
  return Number.isFinite(num) ? `${num}\u00a0V` : null;
}

/** Sibling codes that share the same name group as the current part. */
export function PartVariants({
  part,
  currentId,
  variants,
}: {
  part: Products;
  currentId: string;
  variants?: PartVariant[] | null;
}) {
  const t = useT("part");
  const tRetail = useT("retail");

  if (!variants || variants.length < 2) return null;

  const rows = variants.map((variant) => ({
    ...variant,
    timing: formatLatency(variant.latency),
    voltageText: formatVoltage(variant.voltage),
  }));

  const showTiming = new Set(rows.map((row) => row.timing)).size > 1;
  const showVoltage = new Set(rows.map((row) => row.voltageText)).size > 1;

  return (
    <Surface>
      <h2 className="text-lg font-bold text-text/90 tracking-wide mb-3">{t("variants")}</h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border text-left text-text/65">
              <th scope="col" className="py-2.5 pr-3 font-semibold">
                <Label of={Part.Label.code_name} />
              </th>
              {showTiming && (
                <th scope="col" className="py-2.5 px-3 font-semibold whitespace-nowrap">
                  <Label of={RAMSpec.Label.latency} />
                </th>
              )}
              {showVoltage && (
                <th scope="col" className="py-2.5 px-3 font-semibold whitespace-nowrap">
                  <Label of={RAMSpec.Label.voltage} />
                </th>
              )}
              <th scope="col" className="py-2.5 pl-3 font-semibold text-right whitespace-nowrap">
                {tRetail("price")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map(({ id, slug, code_name, timing, voltageText, price }) => {
              const current = id === currentId;
              return (
                <tr
                  key={id}
                  aria-current={current ? "page" : undefined}
                  className={current ? "bg-accent/5" : "hover:bg-accent/5 transition-colors"}
                >
                  <td className="py-2.5 pr-3">
                    {current ? (
                      <span className="font-semibold text-text">
                        {code_name}{" "}
                        <span className="text-xs font-normal text-muted">
                          ({t("currentVariant")})
                        </span>
                      </span>
                    ) : (
                      <Link
                        href={`/part/${part}/${encodeURIComponent(slug)}`}
                        className="inline-block py-1 font-semibold text-accent-link hover:underline"
                      >
                        {code_name}
                      </Link>
                    )}
                  </td>
                  {showTiming && (
                    <td className="py-2.5 px-3 tabular-nums whitespace-nowrap text-text/85">
                      {timing ?? "—"}
                    </td>
                  )}
                  {showVoltage && (
                    <td className="py-2.5 px-3 tabular-nums whitespace-nowrap text-text/85">
                      {voltageText ?? "—"}
                    </td>
                  )}
                  <td className="py-2.5 pl-3 text-right tabular-nums whitespace-nowrap">
                    {price !== null && price !== undefined ? (
                      <span className="font-semibold text-text">{formatPrice(price)}</span>
                    ) : (
                      <span className="text-text/65">{tRetail("noPrice")}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Surface>
  );
}
