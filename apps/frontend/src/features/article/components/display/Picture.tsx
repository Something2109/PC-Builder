"use client";

import { Image as ImageType } from "@pc-builder/shared/article";

import { useT } from "@/i18n/client";

import { ContentProps } from "../utils";

export function Picture({ content }: ContentProps<ImageType>) {
  const t = useT("article");

  return (
    <figure className="my-8 mx-auto flex flex-col items-center max-w-3xl w-full group">
      <div className="overflow-hidden rounded-2xl border border-border shadow-md transition-all duration-500 hover:shadow-xl hover:scale-[1.005] w-full">
        {/* The size and the site of the picture are unknown: next/image needs both. */}
        <img
          src={content.src || "/images/icons/pc.png"}
          alt={content.alt || content.caption || t("image")}
          loading="lazy"
          className="max-h-[520px] w-full object-cover select-none"
        />
      </div>
      {content.caption && (
        <figcaption className="mt-3 text-sm text-muted font-sans italic text-center px-4">
          {content.caption}
        </figcaption>
      )}
    </figure>
  );
}
