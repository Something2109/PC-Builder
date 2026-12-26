"use client";

import { useEffect, useRef, useState } from "react";

import { useT } from "@/i18n/client";
import { Button } from "@/ui/Button";
import { Input } from "@/ui/Input";

/** The public address of a shared build, with a button to copy it. */
export function ShareLink({ shareId }: { shareId: string }) {
  const t = useT("build");
  const input = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}/build/shared/${shareId}`;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Browsers only give the clipboard to HTTPS pages: leave the link selected instead.
      input.current?.select();
    }
  };

  return (
    <div className="flex gap-2">
      <Input
        ref={input}
        readOnly
        value={url}
        aria-label={t("shareLink")}
        onFocus={(event) => event.target.select()}
        className="min-w-0 flex-1"
      />
      <Button type="button" onClick={copy}>
        <span aria-live="polite">{copied ? t("copied") : t("copy")}</span>
      </Button>
    </div>
  );
}
