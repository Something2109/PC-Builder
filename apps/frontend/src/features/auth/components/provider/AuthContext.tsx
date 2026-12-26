"use client";

import { JwtPayload as UserJwtPayload, Roles } from "@pc-builder/shared/user";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { redirect, usePathname, useRouter, useSearchParams } from "next/navigation";
import { Dispatch, SetStateAction, createContext, useContext, useEffect } from "react";

import { useT } from "@/i18n/client";
import axiosInstance from "@/lib/axios";
import { loginHref } from "@/utils/redirect";

interface AuthContextType {
  user: UserJwtPayload | null;
  setUser: Dispatch<SetStateAction<UserJwtPayload | null>>;
  refresh: () => Promise<void>;
  loading: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthWrapper({
  user: initialUser,
  children,
}: Readonly<{ user: UserJwtPayload | null; children: React.ReactNode }>) {
  const queryClient = useQueryClient();

  const { data: user = initialUser, isLoading: loading } = useQuery<UserJwtPayload | null>({
    queryKey: ["authUser"],
    queryFn: async () => {
      try {
        const response = await axiosInstance.get<{ user: UserJwtPayload | null }>("/auth/me");
        return response.data.user;
      } catch {
        return null;
      }
    },
    initialData: initialUser,
    enabled: !initialUser,
  });

  const setUser: Dispatch<SetStateAction<UserJwtPayload | null>> = (value) => {
    queryClient.setQueryData<UserJwtPayload | null>(["authUser"], (oldUser) => {
      return typeof value === "function"
        ? (value as (prev: UserJwtPayload | null) => UserJwtPayload | null)(oldUser ?? null)
        : value;
    });
  };

  const refresh = async () => {
    await queryClient.refetchQueries({ queryKey: ["authUser"] });
  };

  return (
    <AuthContext.Provider value={{ user, setUser, refresh, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Goes to the sign in page, and comes back to this one after. */
function RedirectToLogin() {
  const router = useRouter();
  const href = loginHref(usePathname(), useSearchParams());

  // The server answers with the sign in page at once.
  if (typeof window === "undefined") redirect(href);

  // In the browser, redirecting while rendering crashes the page when the user has just
  // logged out, as the log out is changing the page too.
  useEffect(() => router.replace(href), [router, href]);

  return null;
}

export function AuthRole({
  children,
  roles,
}: Readonly<{
  roles: Roles[];
  children: React.ReactNode;
}>) {
  const t = useT("auth");
  const context = useContext(AuthContext);
  const user = context?.user;

  if (context?.loading) return;

  if (!user) return <RedirectToLogin />;

  if (!roles.includes(user.role)) return <h1>{t("notAuthorized")}</h1>;

  return children;
}
