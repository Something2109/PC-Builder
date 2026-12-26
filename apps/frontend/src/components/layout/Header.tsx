"use client";

import { Roles } from "@pc-builder/shared/user";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { UserPanel, Guard, useAuth } from "@/features/auth";
import { useT } from "@/i18n/client";
import { RowWrapper } from "@/ui/Layout/FlexWrapper";
import { isTopic } from "@/utils/topics";

import { DarkModeButton } from "./Body";
import { LanguageSwitch } from "./LanguageSwitch";

/** @param topics The topics with articles. The others only show to signed in users, who can write one. */
export default function Header({ topics }: Readonly<{ topics: string[] }>) {
  const t = useT("layout");
  const user = useAuth();
  const [navbar, setNavbar] = useState(false);
  const pathname = usePathname();

  const navItems = [
    { title: t("introduction"), link: "/introduction" },
    { title: t("guide"), link: "/guide" },
    { title: t("parts"), link: "/part" },
    { title: t("build"), link: "/build" },
  ].filter(({ link }) => !isTopic(link.slice(1)) || user || topics.includes(link.slice(1)));

  return (
    <>
      <header className="sticky top-0 z-50 w-full site-header transition-all duration-300">
        <div className="container mx-auto px-4 sm:px-6 h-16 md:h-20 flex flex-row items-center justify-between">
          <Link
            className="font-bold whitespace-nowrap text-xl md:text-2xl text-accent-link hover:opacity-85 transition-opacity"
            href={"/"}
          >
            PC BUILDER
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex flex-row items-center gap-1">
            {navItems.map((item) => (
              <NavigationButton
                key={item.link}
                link={item.link}
                title={item.title}
                active={pathname.startsWith(item.link)}
              />
            ))}
            <Guard roles={Roles.ADMIN}>
              <NavigationButton
                link="/crawler"
                title="Crawler"
                active={pathname.startsWith("/crawler")}
              />
              <NavigationButton
                link="/aliases"
                title="Aliases"
                active={pathname.startsWith("/aliases")}
              />
              <NavigationButton
                link="/mapper"
                title="Mapper Test"
                active={pathname.startsWith("/mapper")}
              />
            </Guard>
          </nav>

          <RowWrapper className="gap-2 sm:gap-3 items-center">
            <LanguageSwitch />
            <DarkModeButton />
            <div className="hidden sm:block">
              <UserPanel />
            </div>
            <button
              type="button"
              className="button md:hidden! text-sm"
              onClick={() => setNavbar(!navbar)}
            >
              {t("menu")}
            </button>
          </RowWrapper>
        </div>
      </header>

      {/* Mobile Navigation Dropdown */}
      <div
        className={`md:hidden fixed top-16 left-0 right-0 z-40 site-header transition-all duration-300 overflow-hidden ${
          navbar ? "max-h-96 opacity-100" : "max-h-0 opacity-0 pointer-events-none"
        }`}
      >
        <div className="p-4 flex flex-col gap-2">
          {navItems.map((item) => (
            <MobileNavigationButton
              key={item.link}
              link={item.link}
              title={item.title}
              active={pathname.startsWith(item.link)}
              onClick={() => setNavbar(false)}
            />
          ))}
          <Guard roles={Roles.ADMIN}>
            <MobileNavigationButton
              link="/crawler"
              title="Crawler"
              active={pathname.startsWith("/crawler")}
              onClick={() => setNavbar(false)}
            />
            <MobileNavigationButton
              link="/aliases"
              title="Aliases"
              active={pathname.startsWith("/aliases")}
              onClick={() => setNavbar(false)}
            />
            <MobileNavigationButton
              link="/mapper"
              title="Mapper Test"
              active={pathname.startsWith("/mapper")}
              onClick={() => setNavbar(false)}
            />
          </Guard>
          <div className="sm:hidden pt-2 border-t border-border mt-2">
            <UserPanel />
          </div>
        </div>
      </div>
    </>
  );
}

function NavigationButton({
  title,
  link,
  active,
}: Readonly<{ title: string; link: string; active: boolean }>) {
  return (
    <Link
      href={link}
      className={`px-2 lg:px-4 py-2 rounded-xl text-sm whitespace-nowrap font-semibold transition-all duration-200 hover:text-accent-link ${
        active ? "bg-accent/10 text-accent-link" : "text-text hover:bg-well"
      }`}
    >
      {title}
    </Link>
  );
}

function MobileNavigationButton({
  title,
  link,
  active,
  onClick,
}: Readonly<{
  title: string;
  link: string;
  active: boolean;
  onClick: () => void;
}>) {
  return (
    <Link
      href={link}
      onClick={onClick}
      className={`px-4 py-3 rounded-xl text-base font-semibold transition-all duration-200 block ${
        active ? "bg-accent/10 text-accent-link" : "text-text hover:bg-well"
      }`}
    >
      {title}
    </Link>
  );
}
