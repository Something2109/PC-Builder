import {
  BuildIssue,
  IssueCategory,
  filterIssues,
  summarizeIssues,
} from "@pc-builder/shared/build/issue";

/**
 * Split the parts still to choose from the real conflicts.
 * The build is checked while it is being assembled, so a part not chosen yet is not an error.
 */
export function splitIssues(issues: BuildIssue[]) {
  const missing = filterIssues(issues, { category: IssueCategory.MISSING_PART });
  const others = issues.filter((issue) => !missing.includes(issue));
  const { errors, warnings } = summarizeIssues(others);

  return { missing, others, errors, warnings };
}
