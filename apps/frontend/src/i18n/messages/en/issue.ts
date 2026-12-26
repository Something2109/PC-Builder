import type { IssueCategory, IssueCode } from "@pc-builder/shared/build/issue";

/** Empty: the English messages are those of packages/shared, which the backend sends too. */
const issue: Readonly<Partial<Record<IssueCode | IssueCategory, string>>> = {};

export default issue;
