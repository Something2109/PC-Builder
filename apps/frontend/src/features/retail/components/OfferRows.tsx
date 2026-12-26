import Link from "next/link";
import { ReactNode } from "react";

import { formatPrice } from "../utils/price";

export type OfferRow = {
  id: string;
  /** The page of the part. */
  href: string;
  name: string;
  price: number;
  /** The product at the shop. */
  link: string;
  /** What the shop calls it. */
  title: string;
  /** Below the name. */
  details: ReactNode;
  /** Below the price. */
  note?: ReactNode;
};

/** Parts with their price: the name opens the part, and the price opens the shop. */
export default function OfferRows({ rows }: Readonly<{ rows: OfferRow[] }>) {
  return (
    <ul className="surface divide-y divide-border px-6 py-2">
      {rows.map(({ id, href, name, price, link, title, details, note }) => (
        <li key={id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
          <div className="min-w-0 flex-1 basis-56">
            <Link href={href} className="font-semibold text-text hover:text-accent-link">
              {name}
            </Link>
            <p className="text-sm text-text/65">{details}</p>
          </div>
          <div className="sm:text-right">
            <a
              href={link}
              title={title}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="font-bold whitespace-nowrap text-accent-link hover:underline"
            >
              {formatPrice(price)}
            </a>
            {note && <p className="text-sm text-text/65">{note}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
