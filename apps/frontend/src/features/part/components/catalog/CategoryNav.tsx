"use client";

import { Products } from "@pc-builder/shared/part";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { useT } from "@/i18n/client";
import { RedirectButton } from "@/ui/Button";

/** The row of the part categories. The open one is marked, and brought into view on phones. */
export function CategoryNav({
  path,
  categories,
}: Readonly<{ path: string; categories: { part: Products; title: string }[] }>) {
  const t = useT("part");
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const current = categories.find(({ part }) => {
    const link = `/${path}/${part}`;
    return pathname === link || pathname.startsWith(`${link}/`);
  })?.part;

  useEffect(() => {
    const active = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (!nav.current || !active) return;
    nav.current.scrollLeft = active.offsetLeft - (nav.current.clientWidth - active.offsetWidth) / 2;
  }, [current]);

  return (
    <nav
      ref={nav}
      aria-label={t("categories")}
      className="relative flex flex-row gap-2 overflow-x-auto p-1 pb-2 md:flex-wrap md:overflow-visible"
    >
      {categories.map(({ part, title }) => (
        <RedirectButton
          key={part}
          href={`/${path}/${part}`}
          aria-current={part === current ? "true" : undefined}
          className="flex flex-row shrink-0 whitespace-nowrap aria-[current]:text-accent-link aria-[current]:ring-2 aria-[current]:ring-accent"
        >
          <Image
            src={`/images/icons/${part}.png`}
            alt=""
            className="size-6 md:size-8 dark:invert"
            width="128"
            height="128"
          />
          <span className="pl-2 md:my-auto md:text-xl">{title}</span>
        </RedirectButton>
      ))}
    </nav>
  );
}
