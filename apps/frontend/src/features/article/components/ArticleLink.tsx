"use client";

import { Summary } from "@pc-builder/shared/article";
import { EditorRoles } from "@pc-builder/shared/user";
import Link from "next/link";
import React from "react";

import { Guard } from "@/features/auth";
import { useLocale, useT } from "@/i18n/client";
import { ColumnWrapper, RowWrapper } from "@/ui/Layout/FlexWrapper";
import { mergeClass } from "@/ui/mergeClass";
import { formatWrittenDate } from "@/utils/date";
import { isTopic } from "@/utils/topics";

import { Cover } from "./display/Cover";
import { ProductName } from "./display/ProductName";
import { TagLinks } from "./display/TagLinks";

const max_char = 180;

function ArticleLink({
  className,
  summary,
  ...rest
}: React.HTMLAttributes<HTMLElement> & { summary: Summary }) {
  const t = useT("article");
  const locale = useLocale();
  const href = `/article/${summary.slug || summary.id}`;

  const formattedDate = formatWrittenDate(
    summary.publishedAt ?? summary.createdAt,
    locale,
    "short"
  );

  return (
    <article
      className={mergeClass(
        "surface surface-link group relative flex flex-col md:flex-row gap-5 p-6",
        className
      )}
      {...rest}
    >
      {/* Thumbnail Container */}
      <div className="relative w-full md:w-48 lg:w-36 xl:w-56 shrink-0 aspect-video md:aspect-[4/3] rounded-xl overflow-hidden bg-well border border-border">
        {summary.cover ? (
          <Cover
            cover={summary.cover}
            alt={summary.title}
            className="transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-accent flex items-center justify-center">
            <span className="text-xs text-on-accent font-mono select-none">PC BUILDER</span>
          </div>
        )}
        <div className="absolute inset-0 bg-black/5" />

        {/* Small Emoji Overlay */}
        {summary.icon && (
          <div className="absolute bottom-2 left-2 flex items-center justify-center text-2xl bg-card rounded-lg w-9 h-9 shadow-md border border-border select-none group-hover:scale-110 transition-transform">
            {summary.icon}
          </div>
        )}

        {/* Floating status badge for Admins */}
        {summary.status !== "published" && (
          <Guard roles={EditorRoles}>
            <span
              className={mergeClass(
                "absolute top-2 right-2 px-2 py-0.5 rounded-md text-xs font-bold border",
                summary.status === "draft"
                  ? "bg-warning-solid text-on-accent border-warning"
                  : "bg-danger-solid text-on-accent border-danger"
              )}
            >
              {summary.status}
            </span>
          </Guard>
        )}
      </div>

      {/* Meta Content */}
      <ColumnWrapper className="justify-between grow min-w-0 py-1 gap-2">
        <ColumnWrapper className="gap-2">
          {/* Tag Badges */}
          <div className="flex flex-wrap gap-2 text-xs font-bold text-muted">
            {summary.topic &&
              summary.topic.map((topic) => (
                <span key={topic} className="text-muted">
                  {isTopic(topic) ? t(topic) : topic}
                </span>
              ))}
            {summary.topic &&
              summary.topic.length > 0 &&
              summary.part &&
              summary.part.length > 0 && <span>•</span>}
            {summary.part &&
              summary.part.map((p) => (
                <span key={p} className="text-accent-link">
                  <ProductName code={p} />
                </span>
              ))}
          </div>

          <h2 className="font-sans text-xl font-bold text-text group-hover:text-accent-link transition-colors leading-tight">
            <Link href={href} className="after:absolute after:inset-0">
              {summary.title}
            </Link>
          </h2>

          <p className="font-serif text-sm text-muted line-clamp-3 leading-relaxed">
            {summary.standfirst.length > max_char
              ? `${summary.standfirst.slice(0, max_char).trim()}...`
              : summary.standfirst}
          </p>

          {summary.tag && summary.tag.length > 0 && (
            <TagLinks
              tags={summary.tag}
              className="relative z-10"
              linkClassName="px-2.5 py-0.5 text-xs"
            />
          )}
        </ColumnWrapper>

        {/* Footer Meta Row */}
        <RowWrapper className="flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm text-muted border-t border-border pt-2 mt-1">
          <div className="flex min-w-0 items-center gap-1.5 font-medium">
            <div className="w-5 h-5 shrink-0 rounded-full bg-well text-muted flex items-center justify-center text-xs font-bold select-none border border-border">
              {summary.author.slice(0, 2).toUpperCase()}
            </div>
            <span className="truncate">{summary.author}</span>
          </div>

          <div className="flex items-center gap-3 whitespace-nowrap">
            <span>{formattedDate}</span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="w-3.5 h-3.5 opacity-60"
              >
                <path d="M10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />
                <path
                  fillRule="evenodd"
                  d="M.664 9.576a12.124 12.124 0 0118.672 0 1.218 1.218 0 010 1.348 12.124 12.124 0 01-18.672 0 1.218 1.218 0 010-1.348zM8 10a2 2 0 114 0 2 2 0 01-4 0z"
                  clipRule="evenodd"
                />
              </svg>
              {summary.views || 0}
            </span>
          </div>
        </RowWrapper>
      </ColumnWrapper>
    </article>
  );
}

export { ArticleLink };
