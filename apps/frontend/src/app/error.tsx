"use client";

import { useEffect } from "react";

import { useT } from "@/i18n/client";
import ErrorPanel from "@/ui/Feedback/ErrorPanel";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useT("ui");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return <ErrorPanel className="h-[70vh]" text={t("somethingWrong")} reset={reset} />;
}
