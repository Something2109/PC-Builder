"use client";

import Build from "@pc-builder/shared/build";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { createContext, useContext } from "react";

import axiosInstance from "@/lib/axios";

import { useBuildContext } from "./BuildContext";

const DefaultResult: Build.Result = { issues: [] };

type Validation = {
  result: Build.Result;
  /** Whether there is a validation result of the build. */
  validated: boolean;
  /** The error message when the validation request failed. */
  error?: string;
  pending: boolean;
  /** Validate the current build again. */
  revalidate: () => void;
};

const ValidationContext = createContext<Validation>({
  result: DefaultResult,
  validated: false,
  pending: false,
  revalidate: function (): void {
    throw new Error("You are trying to call revalidate without a context.");
  },
});

function getErrorMessage(err: unknown) {
  if (isAxiosError(err)) {
    const message = err.response?.data?.message;
    if (typeof message === "string") return message;
    if (!err.response) return "Cannot reach the server. Please try again.";
  }
  return "Failed to validate the build. Please try again.";
}

/** Validates the build of the BuildProvider every time its parts change. */
function ValidationProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const { list } = useBuildContext();
  const isEmpty = Object.keys(list).length === 0;

  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["buildValidation", list],
    queryFn: async () => (await axiosInstance.post<Build.Result>("/build/validate", list)).data,
    enabled: !isEmpty,
    // Keep the previous result on screen until the new one arrives.
    placeholderData: keepPreviousData,
  });

  const result = isEmpty ? undefined : data;

  const validation: Validation = {
    result: result ?? DefaultResult,
    validated: result !== undefined,
    error: error && !isEmpty ? getErrorMessage(error) : undefined,
    pending: isFetching,
    revalidate: () => void refetch(),
  };

  return <ValidationContext.Provider value={validation}>{children}</ValidationContext.Provider>;
}

function useValidation() {
  return useContext(ValidationContext);
}

export { ValidationProvider, useValidation };
