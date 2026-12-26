"use client";

import { SavedBuildSummary } from "@pc-builder/shared/build/saved";
import { useState } from "react";

import { useNotice } from "@/hooks/useNotice";
import { Button, PrimaryButton } from "@/ui/Button";
import { EmptyState } from "@/ui/Feedback/EmptyState";
import ErrorPanel from "@/ui/Feedback/ErrorPanel";
import LoadingPanel from "@/ui/Feedback/LoadingPanel";
import { NoticeBanner } from "@/ui/Feedback/NoticeBanner";
import { Surface } from "@/ui/Surface";

import { useBuildContext } from "../hooks/BuildContext";
import {
  fetchSavedBuild,
  getActionError,
  useDeleteBuild,
  useOpenBuild,
  useSavedBuilds,
  useShareBuild,
} from "../hooks/useSavedBuilds";
import { ShareLink } from "./ShareLink";

/** The builds of the account. */
export default function SavedBuildList() {
  const { data: builds, isError, refetch } = useSavedBuilds();

  if (isError)
    return (
      <ErrorPanel className="h-[50vh]" text="Cannot load your builds." reset={() => refetch()} />
    );
  if (!builds) return <LoadingPanel className="h-[50vh]" text="Loading your builds" />;
  if (builds.length === 0)
    return (
      <EmptyState
        icon="🖥️"
        title="You have no saved builds yet"
        description="Choose some parts in the planner, then save them here."
        showAction
        actionHref="/build"
        actionLabel="Open the planner"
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
  const [opening, setOpening] = useState(false);
  const { notice, notify } = useNotice();

  const run = async (action: () => Promise<unknown>, failure: string) => {
    try {
      await action();
    } catch (error) {
      notify("error", getActionError(error, failure));
    }
  };

  const handleOpen = async () => {
    setOpening(true);
    await run(
      async () => openBuild(await fetchSavedBuild(build.id), { id: build.id, name: build.name }),
      "Could not open the build."
    );
    setOpening(false);
  };

  const handleShare = () => {
    const shared = !build.shareId;
    if (!shared && !confirm("The link will stop working for everyone. Make this build private?"))
      return;
    void run(() => share({ id: build.id, shared }), "Could not change the sharing.");
  };

  const handleDelete = () => {
    if (!confirm(`Delete "${build.name}"? This cannot be undone.`)) return;
    void run(async () => {
      await remove(build.id);
      // The parts stay in the planner, as a build not saved.
      if (saved?.id === build.id) setSaved(null);
    }, "Could not delete the build.");
  };

  return (
    <Surface className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold tracking-tight wrap-anywhere">{build.name}</h2>
          <p className="text-sm text-muted">
            {build.partCount} {build.partCount === 1 ? "part" : "parts"} · Saved{" "}
            {new Date(build.updatedAt).toLocaleDateString("en")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <PrimaryButton onClick={handleOpen} disabled={opening}>
            {opening ? "Opening..." : "Open"}
          </PrimaryButton>
          <Button type="button" onClick={handleShare} disabled={sharing}>
            {build.shareId ? "Stop sharing" : "Share"}
          </Button>
          <Button type="button" onClick={handleDelete} disabled={removing} className="text-danger">
            Delete
          </Button>
        </div>
      </div>
      {build.shareId && <ShareLink shareId={build.shareId} />}
      <NoticeBanner notice={notice} />
    </Surface>
  );
}
