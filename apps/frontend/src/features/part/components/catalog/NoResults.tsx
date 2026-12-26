import { getT } from "@/i18n/server";
import { Surface } from "@/ui/Surface";

import PartList from "./PartList";

/** What to try when a search finds nothing. */
export async function NoResults({ search }: Readonly<{ search: string }>) {
  const t = await getT("catalog");

  return (
    <Surface className="space-y-5 md:p-8">
      <div>
        <h2 className="text-xl font-bold">
          {search ? t("noMatch", { search }) : t("noMatchEmpty")}
        </h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-muted">
          <li>{t("tipSpelling")}</li>
          <li>{t("tipModel")}</li>
          <li>{t("tipCategory")}</li>
        </ul>
      </div>
      <PartList path="part" />
    </Surface>
  );
}
