import type { Metadata } from "next";

import { getT } from "@/i18n/server";
import { NotFoundPanel } from "@/ui/Feedback/NotFoundPanel";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT("catalog"))("partNotFound") };
}

export default async function NotFound() {
  const t = await getT("catalog");

  return <NotFoundPanel title={t("partNotFound")} description={t("partNotFoundText")} />;
}
