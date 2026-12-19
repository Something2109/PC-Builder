"use client";

import Build from "@pc-builder/shared/build";
import { isAxiosError } from "axios";
import { createContext, useActionState, useContext } from "react";
import axiosInstance from "@/lib/axios";

const DefaultResult: Build.Result = { rules: {}, products: {} };

type ValidationState = {
  result: Build.Result;
  /** Whether the build has been validated at least once. */
  validated: boolean;
  /** The error message when the validation request failed. */
  error?: string;
};

type Validation = ValidationState & {
  pending: boolean;
  validate: (list: Build.List) => void;
};

const ValidationContext = createContext<Validation>({
  result: DefaultResult,
  validated: false,
  pending: false,
  validate: function (): void {
    throw new Error("You are trying to call validate without a context.");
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

function useValidateAction() {
  const [state, setState, pending] = useActionState<ValidationState, Build.List>(
    async (previous, list) => {
      try {
        const response = await axiosInstance.post<Build.Result>(`/build/validate`, list);

        return { result: response.data, validated: true };
      } catch (err) {
        console.error(err);
        // Keep the previous result visible and surface the error instead of
        // silently resetting to the "not validated yet" state.
        return { ...previous, error: getErrorMessage(err) };
      }
    },
    { result: DefaultResult, validated: false }
  );

  return { ...state, validate: setState, pending } as const;
}

function ValidationProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const validation = useValidateAction();

  return <ValidationContext.Provider value={validation}>{children}</ValidationContext.Provider>;
}

function useValidation() {
  return useContext(ValidationContext);
}

/**
 * Collect the messages of every rule about one part.
 * @param result - The validation result.
 * @param id - The part id.
 */
function getPartMessages(result: Build.Result, id: string) {
  const incompatible: string[] = [];
  const missing: string[] = [];

  for (const rule of Object.values(result.rules)) {
    incompatible.push(...(rule.incompatible[id] ?? []));
    missing.push(...(rule.missing[id] ?? []));
  }

  return { incompatible, missing };
}

export { ValidationProvider, useValidation, getPartMessages };
