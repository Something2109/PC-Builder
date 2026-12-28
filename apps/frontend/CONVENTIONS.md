# Frontend conventions

The rules for new code. Old code follows them when it is changed for another reason: no mass refactoring only for a rule.
Prettier, ESLint and TypeScript already check the format, so it is not repeated here.

## Data

- Pages read their data on the server (`server.ts` of a feature, or the page itself). A client query is for what changes after the page is shown: options, suggestions, admin tables.
- Components do not call `axiosInstance` or `fetch`. The call is in a hook or in a plain function of the feature.
- One item from the API has what its page needs: a relation is `{ id, name, slug }`, as `Part.Detail`, so the page does not ask again for a name or an address. A list only has what it shows.
- One hook for one operation: `useCreateArticle`, `useDeleteArticle`.
- A query key is declared once, beside the function which reads the data, and used from there to refresh it. Refresh only keys which a query uses.
- Types come from `@pc-builder/shared`, or from a zod schema with `z.infer`. Do not write the same fields again: use `Pick`, `Omit` or `extend`.
- Validate what comes from outside: forms, the address, the browser storage. Do not repeat in the browser what only the database can know, as a name already taken: show the answer of the backend.

## State

- State lives in the smallest component which covers those who use it.
- What a link should bring back is in the address: filters, page, sorting. Changing a filter goes back to page 1.
- A window is opened with state, never with a `ref`.
- A feature can use another one (`build` uses `part`), but not both ways. What two features need goes to `components`, `hooks` or `utils`.

## Forms and inputs

- TanStack Form with a zod schema.
- Inputs are controlled: `value` and `onChange` have the same type, and an empty number is `null`. Text which is not finished, as `3.`, stays inside the input. A form sent as a plain link, as the filters, can be uncontrolled.
- An error is beside its field, linked with `aria-invalid` and `aria-describedby`.
- New code does not use `alert` and `confirm` of the browser: show a message in the page, and ask in a window.

## Choosing from a list

Use `OptionSelect`, `SearchSelect` or `ScrollSelect` before writing another one. A new one must have:

- the roles `combobox`, `listbox` and `option`, with `aria-expanded`, `aria-controls`, `aria-activedescendant` and `aria-selected`. `useActiveOption` does the moving part;
- arrows, Home and End to move, Enter to choose, Escape to close only the list, and Tab to close it and go on;
- a name: a visible label, or `aria-label`;
- no request before it is opened, when the chosen value can be shown without it.

## Interface

- Every page works from 320 px. Only wide things, as tables, scroll sideways, inside their own box. Touch targets are about 44 px.
- Use the parts of `components/ui` and the colours of the theme (`bg-card`, `text-muted`), not the ones of Tailwind (`bg-red-500`).
- Show the loading, empty and error states. `NavigationProgress` already covers the change of page: do not add a `loading.tsx` above a page which can be not found, it would answer 200.
- What readers see is in `i18n/messages`, in English and Vietnamese. What only editors and admins see stays in English.

## Tests

- Write the failing test first. Find elements by role and name, as a reader would.
- Before a commit: the type check, ESLint, and the tests of what changed.
