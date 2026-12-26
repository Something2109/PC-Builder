"use client";

import { SampleUse, SavedBuildSummary } from "@pc-builder/shared/build/saved";
import { Roles } from "@pc-builder/shared/user";
import { useState } from "react";

import { Guard } from "@/features/auth/components/provider/Guard";
import { useNotice } from "@/hooks/useNotice";
import { useLocale, useT } from "@/i18n/client";
import { Button, PrimaryButton } from "@/ui/Button";
import { EmptyState } from "@/ui/Feedback/EmptyState";
import ErrorPanel from "@/ui/Feedback/ErrorPanel";
import LoadingPanel from "@/ui/Feedback/LoadingPanel";
import { NoticeBanner } from "@/ui/Feedback/NoticeBanner";
import { Surface } from "@/ui/Surface";

import { useBuildContext } from "../hooks/BuildContext";
import {
  fetchSavedBuild,
  useActionError,
  useDeleteBuild,
  useOpenBuild,
  usePublishBuild,
  useSavedBuilds,
  useShareBuild,
} from "../hooks/useSavedBuilds";
import { ShareLink } from "./ShareLink";

/** The builds of the account. */
export default function SavedBuildList() {
  const { data: builds, isError, refetch } = useSavedBuilds();
  const t = useT("build");

  if (isError)
    return <ErrorPanel className="h-[50vh]" text={t("buildsFailed")} reset={() => refetch()} />;
  if (!builds) return <LoadingPanel className="h-[50vh]" text={t("loadingBuilds")} />;
  if (builds.length === 0)
    return (
      <EmptyState
        icon="🖥️"
        title={t("noBuilds")}
        description={t("noBuildsText")}
        showAction
        actionHref="/build"
        actionLabel={t("openPlanner")}
      />
    );

  return (
    <ul className="space-y-4">
      {builds.map((build) => (
        <li key={build.id}>
          <SavedBuildCard build={build} />
        </li>
      ))}
    </ul>
  );
}

function SavedBuildCard({ build }: { build: SavedBuildSummary }) {
  const { saved, setSaved } = useBuildContext();
  const openBuild = useOpenBuild();
  const { mutateAsync: share, isPending: sharing } = useShareBuild();
  const { mutateAsync: remove, isPending: removing } = useDeleteBuild();
  const { mutateAsync: publish, isPending: publishing } = usePublishBuild();
  const [opening, setOpening] = useState(false);
  const { notice, notify } = useNotice();
  const actionError = useActionError();
  const locale = useLocale();
  const t = useT("build");

  const run = async (action: () => Promise<unknown>, failure: string) => {
    try {
      await action();
    } catch (error) {
      notify("error", actionError(error, failure));
    }
  };

  const handleOpen = async () => {
    setOpening(true);
    await run(
      async () => openBuild(await fetchSavedBuild(build.id), { id: build.id, name: build.name }),
      t("openFailed")
    );
    setOpening(false);
  };

  const handleShare = () => {
    const shared = !build.shareId;
    const warning = build.sample ? t("confirmPrivateSample") : t("confirmPrivate");
    if (!shared && !confirm(warning)) return;
    void run(() => share({ id: build.id, shared }), t("shareFailed"));
  };

  const handleDelete = () => {
    if (!confirm(t("confirmDelete", { name: build.name }))) return;
    void run(async () => {
      await remove(build.id);
      // The parts stay in the planner, as a build not saved.
      if (saved?.id === build.id) setSaved(null);
    }, t("deleteFailed"));
  };

  return (
    <Surface className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold tracking-tight wrap-anywhere">{build.name}</h2>
          <p className="text-sm text-muted">
            {t("parts", { count: build.partCount })} ·{" "}
            {t("savedOn", { date: new Date(build.updatedAt).toLocaleDateString(locale) })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <PrimaryButton onClick={handleOpen} disabled={opening}>
            {opening ? t("opening") : t("open")}
          </PrimaryButton>
          <Button type="button" onClick={handleShare} disabled={sharing}>
            {build.shareId ? t("stopSharing") : t("share")}
          </Button>
          <Button type="button" onClick={handleDelete} disabled={removing} className="text-danger">
            {t("delete")}
          </Button>
        </div>
      </div>
      {build.shareId && <ShareLink shareId={build.shareId} />}
      <Guard roles={Roles.ADMIN}>
        <label className="flex flex-wrap items-center gap-2 text-sm text-muted">
          {t("showAsSample")}
          <select
            value={build.sample ?? ""}
            disabled={publishing}
            onChange={({ target }) => {
              const use = (target.value || null) as SampleUse | null;
              void run(() => publish({ id: build.id, use }), t("sampleFailed"));
            }}
            className="rounded-lg border border-border bg-card px-3 py-2 text-text"
          >
            <option value="">{t("notSample")}</option>
            {Object.values(SampleUse).map((use) => (
              <option key={use} value={use}>
                {t(use)}
              </option>
            ))}
          </select>
        </label>
      </Guard>
      <NoticeBanner notice={notice} />
    </Surface>
  );
}
