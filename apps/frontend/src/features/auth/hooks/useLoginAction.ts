"use client";
import { AxiosError, AxiosResponse } from "axios";
import { useRouter } from "next/navigation";
import { useActionState, useContext, useState } from "react";

import axiosInstance from "@/lib/axios";
import { safeRedirect } from "@/utils/redirect";

import { AuthContext } from "../components/provider/AuthContext";

type LoginError = {
  message?: string;
  username?: string;
  password?: string;
};

export type AuthMode = "login" | "signup";

const Fallback: Record<AuthMode, string> = {
  login: "Could not log in. Please try again.",
  signup: "Could not create the account. Please try again.",
};

/** The backend explains a refused login, but nginx answers with a page of its own. */
export function getLoginError(
  response?: Pick<AxiosResponse, "status" | "data">,
  mode: AuthMode = "login"
): LoginError {
  if (!response) return { message: "Cannot connect to server." };
  if (response.status === 429)
    return { message: "Too many attempts. Please wait a minute and try again." };
  if (mode === "signup" && response.status === 409)
    return { username: "This username is already taken." };
  if (typeof response.data !== "object" || !response.data) return { message: Fallback[mode] };
  return response.data as LoginError;
}

/** Sign in, or create an account, which signs in too. */
export function useLoginAction(pathname?: string, mode: AuthMode = "login") {
  const router = useRouter();
  const context = useContext(AuthContext);
  const [error, setError] = useState<LoginError>({});
  const [state, formAction, pending] = useActionState(
    async (_: Record<string, string>, form: FormData) => {
      const body = Object.fromEntries(form.entries());

      try {
        const response = await axiosInstance.post(`/auth/${mode}`, body);
        context?.setUser(response.data);
        router.push(safeRedirect(pathname));
      } catch (err) {
        // Not logged: the error holds the request, with the password.
        setError(getLoginError((err as AxiosError).response, mode));
      }

      return body as Record<string, string>;
    },
    {}
  );

  return [state, formAction, pending, error, setError] as const;
}
