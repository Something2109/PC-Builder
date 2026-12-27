import { ReactNode } from "react";

/** The outlines of the icons, in a square of 24. */
const ICONS = {
  introduction:
    "M12 6.04A8.97 8.97 0 0 0 6 3.75c-1.05 0-2.06.18-3 .51v14.25A9 9 0 0 1 6 18c2.3 0 4.4.87 6 2.29m0-14.25a8.97 8.97 0 0 1 6-2.29c1.05 0 2.06.18 3 .51v14.25A9 9 0 0 0 18 18a8.97 8.97 0 0 0-6 2.29m0-14.25v14.25",
  guide:
    "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1H9V5Zm0 8 2 2 4-4",
  parts:
    "M8.25 3v2.25M12 3v2.25M15.75 3v2.25M8.25 18.75V21M12 18.75V21m3.75-2.25V21M3 8.25h2.25M3 12h2.25M3 15.75h2.25M18.75 8.25H21M18.75 12H21m-2.25 3.75H21M7.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 5.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25ZM9 9h6v6H9V9Z",
  build: "M4 5h16v11H4V5Zm8 11v4m-4 0h8M12 8v5m-2.5-2.5h5",
  crawler:
    "M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M3.75 15.75v3a1.5 1.5 0 0 0 1.5 1.5h13.5a1.5 1.5 0 0 0 1.5-1.5v-3",
  aliases: "M3.75 5.25v6L12.5 20l7.5-7.5-8.75-8.75h-6a1.5 1.5 0 0 0-1.5 1.5ZM7.9 7.9h.01",
  mapper: "M7.5 20.25 3 15.75m0 0 4.5-4.5M3 15.75h13.5m0-12L21 8.25m0 0-4.5 4.5M21 8.25H7.5",
  account:
    "M15.75 7.5a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.25a7.5 7.5 0 0 1 15 0h-15Z",
  logIn:
    "M13.5 4.5h4.75a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H13.5M3.75 12h11m0 0-4-4m4 4-4 4",
  logOut:
    "M10.5 4.5H5.75a1.5 1.5 0 0 0-1.5 1.5v12a1.5 1.5 0 0 0 1.5 1.5h4.75M9.5 12h11m0 0-4-4m4 4-4 4",
  menu: "M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5",
  close: "m6 6 12 12M18 6 6 18",
  collapse: "M4 4.5h16v15H4v-15Zm5.5 0v15M16 9.5 13.5 12l2.5 2.5",
  expand: "M4 4.5h16v15H4v-15Zm5.5 0v15m4-10L16 12l-2.5 2.5",
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name }: Readonly<{ name: IconName }>) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6 shrink-0"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

/** The look of a link or a button of the sidebar. */
export const sidebarItemClass =
  "flex w-full min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-left font-semibold text-text cursor-pointer transition-colors hover:bg-well hover:text-accent-link focus-visible:-outline-offset-2! disabled:opacity-55 aria-[current=page]:bg-accent/10 aria-[current=page]:text-accent-link rail:justify-center rail:px-0";

/** The icon and the name. The collapsed sidebar only draws the icon, and screen readers keep the name. */
export function SidebarItem({ icon, children }: Readonly<{ icon: IconName; children: ReactNode }>) {
  return (
    <>
      <Icon name={icon} />
      <span className="truncate rail:sr-only">{children}</span>
    </>
  );
}
