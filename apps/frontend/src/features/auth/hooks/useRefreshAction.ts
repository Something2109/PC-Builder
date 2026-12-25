"use client";
import { useRouter } from "next/navigation";
import { useContext, useEffect, useTransition } from "react";

import axiosInstance from "@/lib/axios";
import { loginHref, safeRedirect } from "@/utils/redirect";

import { AuthContext } from "../components/provider/AuthContext";

export function useRefreshAction(pathname?: string | null) {
  const [pending, startTransition] = useTransition();
  const context = useContext(AuthContext);
  const router = useRouter();
  const redirectPath = safeRedirect(pathname);

  useEffect(() => {
    startTransition(async () => {
      try {
        const response = await axiosInstance.post("/auth/refresh");
        context?.setUser(response.data);
        router.replace(redirectPath);
      } catch (err) {
        console.error(err);
        router.replace(loginHref(redirectPath));
      }
    });
  }, [context, redirectPath, router]);

  return pending;
}
