"use client";

import { Roles } from "@pc-builder/shared/user";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Guard, useAuth, UserPanel } from "@/features/auth";
import { useT } from "@/i18n/client";
import { Icon, IconName, SidebarItem, sidebarItemClass } from "@/ui/SidebarItem";
import { isTopic } from "@/utils/topics";

import { DarkModeButton } from "./Body";
import { LanguageSwitch } from "./LanguageSwitch";
import { isSidebarCollapsed, setSidebarCollapsed, subscribeSidebar } from "./sidebarState";

type NavItem = { title: string; link: string; icon: IconName };

const ADMIN_ITEMS: NavItem[] = [
  { title: "Crawler", link: "/crawler", icon: "crawler" },
  { title: "Aliases", link: "/aliases", icon: "aliases" },
  { title: "Mapper Test", link: "/mapper", icon: "mapper" },
];

const iconButton =
  "flex size-11 shrink-0 items-center justify-center rounded-xl text-text cursor-pointer transition-colors hover:bg-well hover:text-accent-link";

/**
 * The navigation of the site. On a large screen it stays beside the page, and collapses to its
 * icons. On a small one it is a drawer, which the bar at the top opens.
 * @param topics The topics with articles. The others only show to signed in users, who can write one.
 */
export default function Sidebar({ topics }: Readonly<{ topics: string[] }>) {
  const t = useT("layout");
  const user = useAuth();
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(subscribeSidebar, isSidebarCollapsed, () => false);
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) closeButton.current?.focus();
  }, [open]);

  const close = () => setOpen(false);

  const items: NavItem[] = [
    { title: t("introduction"), link: "/introduction", icon: "introduction" as const },
    { title: t("guide"), link: "/guide", icon: "guide" as const },
    { title: t("parts"), link: "/part", icon: "parts" as const },
    { title: t("build"), link: "/build", icon: "build" as const },
  ].filter(({ link }) => !isTopic(link.slice(1)) || user || topics.includes(link.slice(1)));

  const drawLink = ({ title, link, icon }: NavItem) => (
    <Link
      key={link}
      href={link}
      title={title}
      aria-current={pathname === link || pathname.startsWith(`${link}/`) ? "page" : undefined}
      className={sidebarItemClass}
      onClick={close}
    >
      <SidebarItem icon={icon}>{title}</SidebarItem>
    </Link>
  );

  const toggleLabel = t(collapsed ? "expandSidebar" : "collapseSidebar");

  return (
    <>
      <header className="site-header sticky top-0 z-40 flex h-16 w-full items-center gap-2 px-3 sm:px-6 lg:hidden">
        <button
          ref={menuButton}
          type="button"
          title={t("menu")}
          aria-label={t("menu")}
          aria-expanded={open}
          aria-controls="sidebar"
          className={iconButton}
          onClick={() => setOpen(true)}
        >
          <Icon name="menu" />
        </button>
        <Link className="mr-auto whitespace-nowrap text-xl font-bold text-accent-link" href="/">
          PC BUILDER
        </Link>
        <LanguageSwitch />
        <DarkModeButton />
      </header>

      {open && (
        <div
          data-testid="sidebar-backdrop"
          className="fixed inset-0 z-50 touch-none bg-black/60 lg:hidden"
          onClick={close}
        />
      )}

      <aside
        id="sidebar"
        data-open={open}
        // The visibility only waits when it closes: the focus cannot go to what is not visible yet
        className={`site-header fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col duration-200 motion-reduce:transition-none lg:visible lg:w-(--sidebar-width) lg:translate-x-0 ${
          open
            ? "visible translate-x-0 transition-[translate,width]"
            : "invisible -translate-x-full transition-[translate,visibility,width]"
        }`}
        onKeyDown={(event) => {
          if (!open || event.key !== "Escape") return;
          close();
          menuButton.current?.focus();
        }}
        onBlur={({ relatedTarget, currentTarget }) => {
          if (relatedTarget && !currentTarget.contains(relatedTarget)) close();
        }}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 p-3 pl-6 rail:flex-col rail:px-0">
          <Link
            className="whitespace-nowrap text-xl font-bold text-accent-link transition-opacity hover:opacity-85"
            href="/"
            aria-label="PC BUILDER"
            onClick={close}
          >
            PC<span className="rail:hidden"> BUILDER</span>
          </Link>
          <button
            ref={closeButton}
            type="button"
            title={t("closeMenu")}
            aria-label={t("closeMenu")}
            className={`${iconButton} lg:hidden`}
            onClick={() => {
              close();
              menuButton.current?.focus();
            }}
          >
            <Icon name="close" />
          </button>
          <button
            type="button"
            title={toggleLabel}
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
            aria-controls="sidebar"
            className={`${iconButton} max-lg:hidden`}
            onClick={() => setSidebarCollapsed(!collapsed)}
          >
            <Icon name={collapsed ? "expand" : "collapse"} />
          </button>
        </div>

        <nav
          aria-label={t("menu")}
          className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain px-3 py-2 [scrollbar-width:thin]"
        >
          {items.map(drawLink)}
          <Guard roles={Roles.ADMIN}>
            <hr className="my-2 shrink-0 border-border" />
            {ADMIN_ITEMS.map(drawLink)}
          </Guard>
        </nav>

        <div className="flex shrink-0 flex-col gap-1 border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <UserPanel onNavigate={close} />
          <div className="flex justify-center gap-2 pt-1 max-lg:hidden rail:flex-col rail:items-center">
            <LanguageSwitch />
            <DarkModeButton />
          </div>
        </div>
      </aside>
    </>
  );
}
