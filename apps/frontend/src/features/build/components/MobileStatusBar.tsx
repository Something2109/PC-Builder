"use client";

import { useBuildContext } from "@/features/build/hooks/BuildContext";
import { useValidation } from "@/features/build/hooks/Validation";
import { splitIssues } from "@/features/build/utils/status";

/** The compatibility at a glance, pinned to the bottom on the screens where its card is far below. */
export default function MobileStatusBar({ target }: { target: string }) {
  const { list } = useBuildContext();
  const { result, validated, pending, error } = useValidation();

  if (Object.keys(list).length === 0) return null;

  const { missing, errors, warnings } = splitIssues(result.issues);

  let color = "text-mint";
  let text = missing.length > 0 || warnings > 0 ? "No conflicts found" : "Fully compatible";

  if (error) {
    color = "text-red-500";
    text = "Could not check compatibility";
  } else if (!validated) {
    color = "text-text/60";
    text = "Checking...";
  } else if (errors > 0) {
    color = "text-red-500";
    text = `${errors} issue${errors > 1 ? "s" : ""} found`;
  }

  return (
    <a
      href={`#${target}`}
      className="lg:hidden fixed inset-x-0 bottom-0 z-30 m-0! flex items-center justify-between gap-3 border-t border-border bg-card px-6 py-3 text-sm shadow-lg"
    >
      <span role="status" className={`font-bold ${color} ${pending ? "opacity-60" : ""}`}>
        {text}
        {validated && !error && missing.length > 0 && (
          <span className="font-normal text-text/60"> · {missing.length} still to choose</span>
        )}
      </span>
      <span className="shrink-0 font-semibold text-accent-indigo">Details</span>
    </a>
  );
}
