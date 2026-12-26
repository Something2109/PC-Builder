"use client";

import { useEffect } from "react";

import ErrorPanel from "@/ui/Feedback/ErrorPanel";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorPanel className="h-[60vh]" text="Cannot compare the parts right now..." reset={reset} />
  );
}
