"use client";

import { PrimaryButton } from "@/ui/Button";
import { useValidation } from "@/features/build/hooks/Validation";
import { useT } from "@/i18n/client";

/** The state of the automatic check, with a button to run it again when it failed. */
export default function BuildValidateForm() {
  const { revalidate, pending, error } = useValidation();
  const t = useT("build");

  if (!pending && !error) return null;

  return (
    <div aria-live="polite">
      {pending ? (
        <div className="flex items-center gap-2 text-sm text-text/70 font-bold">
          <svg className="animate-spin h-4 w-4 text-accent-link" fill="none" viewBox="0 0 24 24">
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <span>{t("checking")}</span>
        </div>
      ) : (
        <PrimaryButton onClick={revalidate}>{t("tryAgain")}</PrimaryButton>
      )}
    </div>
  );
}
