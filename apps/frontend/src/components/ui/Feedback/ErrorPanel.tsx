"use client";

import Image from "next/image";
import { DetailedHTMLProps, HTMLAttributes } from "react";

import { useT } from "@/i18n/client";
import { Button } from "@/ui/Button";
import { ColumnWrapper } from "@/ui/Layout/FlexWrapper";

import { mergeClass } from "../mergeClass";

export default function ErrorPanel({
  text,
  reset,
  className,
  ...rest
}: {
  text: string;
  reset: () => void;
} & DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>) {
  const t = useT("ui");

  return (
    <ColumnWrapper className={mergeClass("justify-center items-center gap-4", className)} {...rest}>
      <picture>
        <Image
          src={`/images/icons/error.png`}
          alt={t("errorLogo")}
          className="dark:invert transition-props"
          width="128"
          height="128"
        />
      </picture>
      <h1 className="block text-bold text-2xl">{text}</h1>
      <Button className="w-fit px-4" onClick={() => reset()}>
        {t("tryAgain")}
      </Button>
    </ColumnWrapper>
  );
}
