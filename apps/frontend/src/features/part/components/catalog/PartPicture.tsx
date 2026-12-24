"use client";

import { ImgHTMLAttributes, useState } from "react";

import { mergeClass } from "@/ui/mergeClass";

const createDefaultUrl = (part: string) => `/images/icons/${part}.png`;

export default function PartPicture({
  part,
  src,
  className,
  onError,
}: {
  part: string;
} & ImgHTMLAttributes<HTMLImageElement>) {
  // Remembers which source failed, so a new source is tried again.
  const [failedSrc, setFailedSrc] = useState<typeof src>();

  if (!src || src === failedSrc) {
    return (
      <picture
        className={mergeClass(
          "flex aspect-square items-center justify-center rounded-lg bg-text/5",
          className
        )}
      >
        <img src={createDefaultUrl(part)} alt="" className="size-1/2 opacity-40 dark:invert" />
      </picture>
    );
  }

  return (
    <picture
      className={mergeClass(
        "block aspect-square rounded-lg content-center bg-white p-1",
        className
      )}
    >
      <img
        src={src}
        alt={part}
        className="size-full object-contain"
        onError={(e) => {
          onError?.(e);
          setFailedSrc(src);
        }}
      />
    </picture>
  );
}
