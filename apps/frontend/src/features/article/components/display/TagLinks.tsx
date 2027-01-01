"use client";

import Link from "next/link";

import { useT } from "@/i18n/client";
import { mergeClass } from "@/ui/mergeClass";

export const tagHref = (tag: string) => `/article?${new URLSearchParams({ tag })}`;

export function TagLinks({
  tags,
  className,
  linkClassName,
}: Readonly<{
  tags: string[];
  className?: string;
  linkClassName?: string;
}>) {
  const t = useT("article");
  if (tags.length === 0) return null;

  return (
    <div
      role="group"
      aria-label={t("tags")}
      className={mergeClass("flex flex-wrap gap-1.5", className)}
    >
      {tags.map((tag) => (
        <Link
          key={tag}
          href={tagHref(tag)}
          className={mergeClass(
            "inline-flex items-center rounded-full bg-well text-muted border border-border font-semibold hover:text-accent-link hover:bg-accent/10 transition-colors pointer-coarse:min-h-11",
            linkClassName
          )}
        >
          <span aria-hidden="true">#</span>
          {tag}
        </Link>
      ))}
    </div>
  );
}
