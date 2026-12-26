"use client";

import { useBuildContext } from "@/features/build/hooks/BuildContext";
import { useValidation } from "@/features/build/hooks/Validation";
import { splitIssues } from "@/features/build/utils/status";
import { useT } from "@/i18n/client";

/** The compatibility at a glance, pinned to the bottom on the screens where its card is far below. */
export default function MobileStatusBar({ target }: { target: string }) {
  const { list } = useBuildContext();
  const t = useT("build");
  const { result, validated, pending, error } = useValidation();

  if (Object.keys(list).length === 0) return null;

  const { missing, errors, warnings } = splitIssues(result.issues);

  let color = "text-success";
  let text = missing.length > 0 || warnings > 0 ? t("barNoConflicts") : t("barCompatible");

  if (error) {
    color = "text-danger";
    text = t("checkFailed");
  } else if (!validated) {
    color = "text-text/70";
    text = t("checking");
  } else if (errors > 0) {
    color = "text-danger";
    text = t("barIssues", { count: errors });
  }

  return (
    <a
      href={`#${target}`}
      className="lg:hidden fixed inset-x-0 bottom-0 z-30 m-0! flex items-center justify-between gap-3 bg-card px-6 py-4 text-sm shadow-soft"
    >
      <span role="status" className={`font-bold ${color} ${pending ? "opacity-60" : ""}`}>
        {text}
        {validated && !error && missing.length > 0 && (
          <span className="font-normal text-text/70">
            {" "}
            · {t("barStillToChoose", { total: missing.length })}
          </span>
        )}
      </span>
      <span className="shrink-0 font-semibold text-accent-link">{t("details")}</span>
    </a>
  );
}
