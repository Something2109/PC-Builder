import { getT } from "@/i18n/server";
import LoadingPanel from "@/ui/Feedback/LoadingPanel";

export default async function Loading() {
  const t = await getT("compare");

  return <LoadingPanel className="h-[60vh]" text={t("loading")} />;
}
