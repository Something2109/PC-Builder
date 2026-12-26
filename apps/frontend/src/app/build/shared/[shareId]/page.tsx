import type { Metadata } from "next";

import { SharedBuild } from "@pc-builder/shared/build/saved";
import { notFound } from "next/navigation";
import { cache } from "react";

import SharedBuildView from "@/features/build/components/SharedBuildView";
import { getT } from "@/i18n/server";
import { getBackendUrl } from "@/utils/api";

/** The build, or null. The page and its title share one request. */
const getSharedBuild = cache(async (shareId: string): Promise<SharedBuild | null> => {
  const response = await fetch(
    getBackendUrl(`/api/saved-build/shared/${encodeURIComponent(shareId)}`),
    // A build made private must disappear at once.
    { cache: "no-store" }
  );

  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Cannot load the shared build: ${response.status}`);
  return response.json();
});

type Params = Promise<{ shareId: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const [build, t] = await Promise.all([getSharedBuild((await params).shareId), getT("ui")]);
  // Whoever has the link can read it, but search engines should not list it.
  return { title: build?.name ?? t("notFoundTitle"), robots: { index: false } };
}

export default async function SharedBuildPage({ params }: { params: Params }) {
  const build = await getSharedBuild((await params).shareId);
  if (!build) return notFound();

  return <SharedBuildView build={build} />;
}
