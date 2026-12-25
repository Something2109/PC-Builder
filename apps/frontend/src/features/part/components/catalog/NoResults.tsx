import { Surface } from "@/ui/Surface";

import PartList from "./PartList";

/** What to try when a search finds nothing. */
export function NoResults({ search }: Readonly<{ search: string }>) {
  return (
    <Surface className="space-y-5 md:p-8">
      <div>
        <h2 className="text-xl font-bold">
          No part matches {search ? `“${search}”` : "this search"}
        </h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-muted">
          <li>Check the spelling, or use fewer words.</li>
          <li>Search for the model alone, as “5600X” or “B550”.</li>
          <li>Or browse a category and filter it by brand, socket and more.</li>
        </ul>
      </div>
      <PartList path="part" />
    </Surface>
  );
}
