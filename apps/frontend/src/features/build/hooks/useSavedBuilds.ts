import {
  BuildParts,
  CreateSavedBuildDto,
  SampleUse,
  SavedBuildDetail,
  SavedBuildSummary,
  UpdateSavedBuildDto,
} from "@pc-builder/shared/build/saved";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";

import { useAuth } from "@/features/auth/hooks/useAuth";
import axiosInstance from "@/lib/axios";

import { SavedRef } from "../utils/storage";
import { useBuildContext } from "./BuildContext";

const URL = "/saved-build";
const SAVED_BUILDS_KEY = "savedBuilds";

/** The message of the server, or what to say without one. */
export function getActionError(error: unknown, fallback: string) {
  if (!isAxiosError(error)) return fallback;
  if (!error.response) return "Cannot reach the server. Please try again.";
  const message = error.response.data?.message ?? error.response.data?.name;
  return typeof message === "string" ? message : fallback;
}

export const isNotFound = (error: unknown) => isAxiosError(error) && error.response?.status === 404;

export function useSavedBuilds() {
  const user = useAuth();

  return useQuery({
    // By user, so that the builds never stay on screen for the next one to sign in.
    queryKey: [SAVED_BUILDS_KEY, user?.id],
    queryFn: async () => (await axiosInstance.get<SavedBuildSummary[]>(URL)).data,
    enabled: Boolean(user),
  });
}

function useSavedBuildAction<T, R>(action: (value: T) => Promise<{ data: R }>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (value: T) => (await action(value)).data,
    // Also after a failure: the build may have been deleted on another device.
    onSettled: () => queryClient.invalidateQueries({ queryKey: [SAVED_BUILDS_KEY] }),
  });
}

/** Create a build, or change the one with the given id. */
export const useSaveBuild = () =>
  useSavedBuildAction(
    ({
      id,
      ...value
    }: ({ id: string } & UpdateSavedBuildDto) | ({ id?: undefined } & CreateSavedBuildDto)) =>
      id
        ? axiosInstance.put<SavedBuildSummary>(`${URL}/${id}`, value)
        : axiosInstance.post<SavedBuildSummary>(URL, value)
  );

export const useDeleteBuild = () =>
  useSavedBuildAction((id: string) => axiosInstance.delete<{ success: boolean }>(`${URL}/${id}`));

/** Give a build a public link, or take it away. */
export const useShareBuild = () =>
  useSavedBuildAction(({ id, shared }: { id: string; shared: boolean }) =>
    shared
      ? axiosInstance.post<SavedBuildSummary>(`${URL}/${id}/share`)
      : axiosInstance.delete<SavedBuildSummary>(`${URL}/${id}/share`)
  );

/** Show a build to everybody as a sample, or take it out with no use. Only for the admins. */
export const usePublishBuild = () =>
  useSavedBuildAction(({ id, use }: { id: string; use: SampleUse | null }) =>
    use
      ? axiosInstance.post<SavedBuildSummary>(`${URL}/${id}/sample`, { use })
      : axiosInstance.delete<SavedBuildSummary>(`${URL}/${id}/sample`)
  );

/** Tell how many parts are gone from the catalog. */
export const missingMessage = (missing: number) =>
  missing === 1
    ? "1 part of this build is no longer in the catalog."
    : `${missing} parts of this build are no longer in the catalog.`;

/** Put a build in the planner, after a confirmation when parts would be lost. */
export function useOpenBuild() {
  const { list, open } = useBuildContext();
  const router = useRouter();

  return ({ details, missing }: BuildParts, saved: SavedRef | null) => {
    const warnings = [
      missing > 0 && saved && missingMessage(missing),
      Object.keys(list).length > 0 && "The parts now in the planner will be replaced.",
    ].filter(Boolean);
    if (warnings.length > 0 && !confirm(`${warnings.join("\n")}\nOpen this build?`)) return;

    open(details, saved);
    router.push("/build");
  };
}

export const fetchSavedBuild = async (id: string) =>
  (await axiosInstance.get<SavedBuildDetail>(`${URL}/${id}`)).data;
