## Build Compatibility Issues

### Scope

- How the build validation (`POST /api/build/validate`) reports problems.
- The issue codes, messages and filters live in [packages/shared/build/issue](../../packages/shared/build/issue) and are used by the backend, the frontend and the MCP server.

### Hierarchy (general → specific)

1. **Severity**: `error` (the build cannot work) or `warning` (the build could not be fully checked).
2. **Category**: the kind of problem.
3. **Code**: the specific problem, with typed `params`.

| Category            | Severity | Codes                                                                                                                                                                 |
| ------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MISSING_PART`      | error    | `PART_REQUIRED`, `STORAGE_REQUIRED`, `GRAPHIC_CARD_REQUIRED`, `COOLER_REQUIRED`, `CUSTOM_LOOP_PART_REQUIRED`                                                          |
| `CONFLICT`          | error    | `COOLER_MULTIPLE`                                                                                                                                                     |
| `INCOMPATIBLE`      | error    | `CPU_SOCKET_MISMATCH`, `COOLER_SOCKET_UNSUPPORTED`, `RAM_INTERFACE_MISMATCH`, `RAM_FORM_FACTOR_MISMATCH`, `PCIE_X16_SLOT_MISSING`                                     |
| `SIZE_NOT_FIT`      | error    | `CASE_MAINBOARD_FORM_FACTOR_UNSUPPORTED`, `CASE_PSU_FORM_FACTOR_UNSUPPORTED`, `PSU_TOO_LONG`, `COOLER_TOO_TALL`, `GRAPHIC_CARD_TOO_LONG`, `CASE_RADIATOR_UNSUPPORTED` |
| `CAPACITY_EXCEEDED` | error    | `RAM_SLOT_EXCEEDED`                                                                                                                                                   |
| `MISSING_SPEC`      | warning  | `SPEC_MISSING`                                                                                                                                                        |

### Response shape

```ts
type Result = { issues: BuildIssue[] };

type BuildIssue = {
  code: IssueCode; // e.g. "PSU_TOO_LONG"
  category: IssueCategory; // e.g. "SIZE_NOT_FIT"
  severity: "error" | "warning";
  params: IssueParams[code]; // e.g. { length: 180, maxLength: 160 }
  products: Products[]; // products the issue is about
  parts: string[]; // selected part ids (empty for a missing part)
  rule: string; // rule that produced it
  message: string; // default English message
};
```

Use `filterIssues`, `groupIssuesByCategory` and `summarizeIssues` to read it; display text with `formatIssue` / `CategoryLabels` (or a translated table with the same keys).

### Writing a rule

- `validate` returns `IssueDraft[]` (empty when compatible), created with `issue(code, params, ...targets)`.
- A target is an attribute key of the rule (`{ attribute: "rams", index: 1 }`) or a product (`{ product }`); the backend resolves it to part ids.
- Report missing data with `missingSpecs(attributes, build, keys)` instead of writing messages.

### Adding or changing a code

- Never rename a code or change its meaning once released; add a new one.
- Add it to `IssueParams`, `CodeCategory` and `IssueMessages` (TypeScript enforces all three).
- Keep `params` primitive so the message can be translated.
