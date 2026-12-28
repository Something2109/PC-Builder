"use client";

import Image from "next/image";
import { useLayoutEffect } from "react";

import { useT } from "@/i18n/client";

import { NavigationProgress } from "./NavigationProgress";
import { applySidebar } from "./sidebarState";
import { applyTheme, THEME_STORAGE_KEY } from "./theme";

export function ThemeBody({ children }: Readonly<{ children: React.ReactNode }>) {
  useLayoutEffect(() => {
    applyTheme();
    applySidebar();
  }, []);

  return (
    <body data-overlay-root="true" className="min-h-screen flex flex-col overflow-y-scroll">
      <NavigationProgress />
      {children}
      <div id="dropdown-root" />
      <div id="modal-root" />
    </body>
  );
}

/** Switch the theme and remember the choice in this browser. */
function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
  } catch {}
}

export function DarkModeButton() {
  const t = useT("layout");

  return (
    <button
      type="button"
      title={t("darkMode")}
      aria-label={t("darkMode")}
      className="relative aspect-square size-10 button p-0! flex! items-center justify-center"
      onClick={toggleTheme}
    >
      <picture className="size-6 relative flex items-center justify-center">
        {/* Sun Icon (shown in dark mode, switches to light) */}
        <Image
          src="/images/icons/light-mode.png"
          width={24}
          height={24}
          alt=""
          className="absolute transition-all duration-500 ease-out transform dark:scale-100 dark:opacity-100 scale-0 opacity-0 rotate-90 dark:rotate-0"
        />
        {/* Moon Icon (shown in light mode, switches to dark) */}
        <Image
          src="/images/icons/night-mode.png"
          width={24}
          height={24}
          alt=""
          className="absolute transition-all duration-500 ease-out transform dark:scale-0 dark:opacity-0 scale-100 opacity-100 dark:-rotate-90 rotate-0"
        />
      </picture>
    </button>
  );
}
