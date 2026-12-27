"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { useAuth, useLogoutAction } from "@/features/auth";
import { useT } from "@/i18n/client";
import { SidebarItem, sidebarItemClass } from "@/ui/SidebarItem";
import { isAuthForm, loginHref } from "@/utils/redirect";

/** The account, at the bottom of the sidebar. */
export function UserPanel({ onNavigate }: Readonly<{ onNavigate?: () => void }>) {
  const t = useT("layout");
  const user = useAuth();
  const [isLoggingOut, logout] = useLogoutAction();
  const pathname = usePathname();
  const search = useSearchParams();

  if (isAuthForm(pathname)) return;

  if (!user)
    return (
      <Link
        href={loginHref(pathname, search)}
        title={t("logIn")}
        className={sidebarItemClass}
        onClick={onNavigate}
      >
        <SidebarItem icon="logIn">{t("logIn")}</SidebarItem>
      </Link>
    );

  return (
    <>
      <Link
        href="/account"
        title={`${t("account")}: ${user.username}`}
        aria-current={pathname === "/account" ? "page" : undefined}
        className={sidebarItemClass}
        onClick={onNavigate}
      >
        <SidebarItem icon="account">{user.username}</SidebarItem>
      </Link>
      <button
        type="button"
        title={t("logOut")}
        className={sidebarItemClass}
        disabled={isLoggingOut}
        onClick={logout}
      >
        <SidebarItem icon="logOut">{t("logOut")}</SidebarItem>
      </button>
    </>
  );
}
