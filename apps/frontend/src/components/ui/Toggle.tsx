"use client";

import { HTMLAttributes, useState } from "react";

import { useT } from "@/i18n/client";

import { Button } from "./Button";
import { mergeClass } from "./mergeClass";

export function Toggler({
  label,
  defaultToggle,
  children,
  ...rest
}: {
  label?: string;
  defaultToggle?: boolean;
} & HTMLAttributes<HTMLDivElement>) {
  const t = useT("ui");
  const [toggle, setToggle] = useState(Boolean(defaultToggle));

  if (!toggle) {
    return (
      <button
        type="button"
        onClick={() => setToggle(true)}
        className="text-sm px-2.5 py-1.5 hover:text-accent-link rounded-xl bg-well transition-all shrink-0 whitespace-nowrap"
      >
        {label ?? t("add")}
      </button>
    );
  }

  return (
    <div className={mergeClass("well flex flex-col gap-2 p-3 w-full", rest.className)} {...rest}>
      <div className="flex-1 w-full text-left">{children}</div>
      <div className="flex justify-end pt-1 border-t border-border/40">
        <button
          type="button"
          onClick={() => setToggle(false)}
          className="text-xs font-semibold py-1 px-2 border border-danger/20 bg-danger/5 hover:bg-danger/10 text-danger rounded-md transition-colors"
        >
          {t("removeFilter")}
        </button>
      </div>
    </div>
  );
}

export function ToggleButton({
  label,
  defaultToggle,
  children,
}: {
  label?: string;
  defaultToggle?: boolean;
  children: React.ReactNode;
}) {
  const t = useT("ui");
  const [toggle, setToggle] = useState(Boolean(defaultToggle));

  return (
    <>
      <Button type="button" onClick={() => setToggle((prev) => !prev)}>
        {toggle ? t("close") : label}
      </Button>
      {toggle && children}
    </>
  );
}
