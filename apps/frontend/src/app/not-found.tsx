import type { Metadata } from "next";

import { getT } from "@/i18n/server";
import { NotFoundPanel } from "@/ui/Feedback/NotFoundPanel";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT("ui");
  return { title: t("notFoundTitle") };
}

export default function NotFound() {
  return <NotFoundPanel />;
}
