"use client";

import {
  BuildIssue,
  CategoryLabels,
  IssueCategory,
  formatIssue,
  groupIssuesByCategory,
} from "@pc-builder/shared/build/issue";
import { useBuildContext } from "@/features/build/hooks/BuildContext";
import { useValidation } from "@/features/build/hooks/Validation";
import { splitIssues } from "@/features/build/utils/status";

/** Display order of the categories, from the most blocking to the least. */
const CategoryOrder = [
  IssueCategory.CONFLICT,
  IssueCategory.INCOMPATIBLE,
  IssueCategory.SIZE_NOT_FIT,
  IssueCategory.CAPACITY_EXCEEDED,
  IssueCategory.MISSING_SPEC,
];

/**
 * The message of an issue, prefixed with the names of the parts it is about.
 */
function issueText(issue: BuildIssue, names: Map<string, string>) {
  const message = formatIssue(issue.code, issue.params as never);
  const parts = issue.parts.map((id) => names.get(id)).filter(Boolean);

  return parts.length > 0 ? `${parts.join(", ")}: ${message}` : message;
}

function CategoryGroup({
  category,
  issues,
  names,
}: {
  category: IssueCategory;
  issues: BuildIssue[];
  names: Map<string, string>;
}) {
  const isWarning = category === IssueCategory.MISSING_SPEC;

  return (
    <div
      className={`p-3 rounded-xl border text-xs space-y-1.5 ${
        isWarning ? "border-amber-500/20 bg-amber-500/10" : "border-border bg-slate-50/5"
      }`}
    >
      <span className={`font-bold block ${isWarning ? "text-amber-500" : "text-text"}`}>
        {CategoryLabels[category]} ({issues.length})
      </span>
      {issues.map((issue, index) => (
        <span key={`${issue.code}-${index}`} className="text-text/60 block leading-normal">
          {issueText(issue, names)}
        </span>
      ))}
    </div>
  );
}

export default function BuildResultList() {
  const {
    result: { issues },
    validated,
    pending,
    error: requestError,
  } = useValidation();
  const { details } = useBuildContext();

  if (requestError) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-500"
      >
        <strong className="block text-sm">Could not check compatibility</strong>
        {requestError}
      </div>
    );
  }

  if (!validated) {
    return (
      <div className="text-xs text-text/50 text-center py-4 bg-slate-50/5 rounded-xl border border-dashed border-border/80">
        {pending
          ? "Checking your parts..."
          : "Choose a part and its compatibility is checked automatically."}
      </div>
    );
  }

  const names = new Map(
    Object.values(details)
      .flatMap((value) => (Array.isArray(value) ? value : value ? [value] : []))
      .map((part) => [part.id, part.name] as const)
  );

  const { missing, others, errors, warnings } = splitIssues(issues);
  const groups = groupIssuesByCategory(others);
  const categoryGroups = CategoryOrder.filter((category) => groups[category]).map((category) => (
    <CategoryGroup key={category} category={category} issues={groups[category]!} names={names} />
  ));

  const missingParts = missing.length > 0 && (
    <div className="p-3 rounded-xl border border-border bg-slate-50/5 text-xs space-y-1.5">
      <span className="font-bold block text-text">Still to choose ({missing.length})</span>
      {missing.map((issue, index) => (
        <span key={`${issue.code}-${index}`} className="text-text/60 block leading-normal">
          {formatIssue(issue.code, issue.params as never)}
        </span>
      ))}
    </div>
  );

  if (errors === 0) {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-mint/20 bg-mint/10 p-4 text-mint flex gap-3 items-start">
          <svg
            className="size-5 shrink-0 text-mint"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div className="space-y-0.5">
            <h4 className="text-sm font-bold">
              {missing.length > 0 || warnings > 0 ? "No Conflicts Found" : "Fully Compatible!"}
            </h4>
            <p className="text-[11px] text-mint/80">
              {warnings > 0
                ? "Some checks could not run fully because part information is missing."
                : "All active compatibility checks passed successfully."}
            </p>
          </div>
        </div>
        {categoryGroups}
        {missingParts}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Alert Header */}
      <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-red-500 flex gap-3 items-start">
        <svg
          className="size-5 shrink-0 text-red-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
        <div className="space-y-0.5">
          <h4 className="text-sm font-bold">
            {errors} Issue{errors > 1 ? "s" : ""} Found
          </h4>
          <p className="text-[11px] text-red-500/80">
            Compatibility checks failed. Review issues below.
          </p>
        </div>
      </div>

      {/* Scrollable Issue Groups */}
      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">{categoryGroups}</div>
      {missingParts}
    </div>
  );
}
