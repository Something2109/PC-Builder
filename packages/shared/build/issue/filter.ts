import { Products } from "../../part";

import { BuildIssue, IssueCategory, IssueCode, IssueSeverity } from "./code";

type OneOrMany<T> = T | readonly T[];

/**
 * Filter from the most general level to the most specific one.
 * Every given criterion must match; an array means any of its values.
 */
export type IssueFilter = {
  severity?: OneOrMany<IssueSeverity>;
  category?: OneOrMany<IssueCategory>;
  code?: OneOrMany<IssueCode>;
  /** Issues about this product. */
  product?: Products;
  /** Issues about this part id. */
  part?: string;
};

const matches = <T>(value: T, criterion?: OneOrMany<T>) =>
  criterion === undefined ||
  (Array.isArray(criterion) ? criterion.includes(value) : criterion === value);

/**
 * Filter the issues matching every given criterion.
 */
export function filterIssues(issues: readonly BuildIssue[], filter: IssueFilter = {}) {
  return issues.filter(
    (issue) =>
      matches(issue.severity, filter.severity) &&
      matches(issue.category, filter.category) &&
      matches(issue.code, filter.code) &&
      (filter.product === undefined || issue.products.includes(filter.product)) &&
      (filter.part === undefined || issue.parts.includes(filter.part))
  );
}

/**
 * Group the issues by category, keeping only non empty categories.
 */
export function groupIssuesByCategory(issues: readonly BuildIssue[]) {
  const groups: { [key in IssueCategory]?: BuildIssue[] } = {};

  for (const issue of issues) {
    (groups[issue.category] ??= []).push(issue);
  }

  return groups;
}

/**
 * - `compatible`: no issue.
 * - `incomplete`: only warnings (some checks could not run fully).
 * - `incompatible`: at least one error.
 */
export type BuildStatus = "compatible" | "incomplete" | "incompatible";

/**
 * Summarize the issues of a build.
 */
export function summarizeIssues(issues: readonly BuildIssue[]) {
  const errors = filterIssues(issues, { severity: IssueSeverity.ERROR }).length;
  const warnings = issues.length - errors;

  const status: BuildStatus =
    errors > 0 ? "incompatible" : warnings > 0 ? "incomplete" : "compatible";

  return { status, errors, warnings };
}
