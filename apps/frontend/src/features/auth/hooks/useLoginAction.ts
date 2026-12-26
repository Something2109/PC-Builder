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

/** The backend explains a refused login, but nginx answers with a page of its own. */
export function getLoginError(response?: Pick<AxiosResponse, "status" | "data">): LoginError {
  if (!response) return { message: "Cannot connect to server." };
  if (response.status === 429)
    return { message: "Too many attempts. Please wait a minute and try again." };
  if (typeof response.data !== "object" || !response.data)
    return { message: "Could not log in. Please try again." };
  return response.data as LoginError;
}

export function useLoginAction(pathname?: string) {
  const router = useRouter();
  const context = useContext(AuthContext);
  const [error, setError] = useState<LoginError>({});
  const [state, formAction, pending] = useActionState(
    async (_: Record<string, string>, form: FormData) => {
      const body = Object.fromEntries(form.entries());

      try {
        const response = await axiosInstance.post("/auth/login", body);
        context?.setUser(response.data);
        router.push(safeRedirect(pathname));
      } catch (err) {
        const error = err as AxiosError;
        console.error(err);

        setError(getLoginError(error.response));
      }

      return body as Record<string, string>;
    },
    {}
  );

  return [state, formAction, pending, error, setError] as const;
}
