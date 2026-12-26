"use client";

import { useSearchParams } from "next/navigation";

import { useRefreshAction } from "@/features/auth";
import { useT } from "@/i18n/client";

export default function RefreshPage() {
  const t = useT("auth");
  const param = useSearchParams();
  const pending = useRefreshAction(param.get("redirect"));

  if (!pending) return <h1>{t("refreshFailed")}</h1>;

  return <h1>{t("refreshing")}</h1>;
}
