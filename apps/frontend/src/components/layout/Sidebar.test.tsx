import { Roles } from "@pc-builder/shared/user";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Sidebar from "./Sidebar";
import { applySidebar, SIDEBAR_STORAGE_KEY, sidebarScript } from "./sidebarState";

const { state } = vi.hoisted(() => ({
  state: { user: null as null | { username: string; role: string }, pathname: "/part/cpu" },
}));
vi.mock("next/navigation", () => ({
  usePathname: () => state.pathname,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: () => state.user }));

const root = document.documentElement;
const sidebar = () => screen.getByRole("complementary", { hidden: true });
const isOpen = () => sidebar().dataset.open === "true";

beforeEach(() => {
  state.user = null;
  localStorage.clear();
  delete root.dataset.sidebar;
  window.innerWidth = 1440;
});
afterEach(() => vi.unstubAllGlobals());

describe("the links", () => {
  it("marks the open page, and leaves out the topics without articles", () => {
    render(<Sidebar topics={["guide"]} />);
    const nav = within(screen.getByRole("navigation"));

    expect(nav.getByRole("link", { name: "Parts" })).toHaveAttribute("aria-current", "page");
    expect(nav.getByRole("link", { name: "Guide" })).not.toHaveAttribute("aria-current");
    expect(nav.queryByRole("link", { name: "Introduction" })).toBeNull();
    expect(nav.queryByRole("link", { name: "Crawler" })).toBeNull();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/auth/login?redirect=%2Fpart%2Fcpu"
    );
  });

  it("shows the pages of an admin, the account and the log out", () => {
    state.user = { username: "some-admin", role: Roles.ADMIN };
    render(<Sidebar topics={[]} />);

    expect(screen.getByRole("link", { name: "Crawler" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "some-admin" })).toHaveAttribute("href", "/account");
    expect(screen.getByRole("button", { name: "Log Out" })).toBeInTheDocument();
  });
});

describe("beside the page", () => {
  it("collapses, expands, and remembers it", () => {
    render(<Sidebar topics={[]} />);

    fireEvent.click(screen.getByRole("button", { name: "Collapse the sidebar" }));
    expect(root.dataset.sidebar).toBe("collapsed");
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe("collapsed");

    fireEvent.click(screen.getByRole("button", { name: "Expand the sidebar" }));
    expect(root.dataset.sidebar).toBe("expanded");
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe("expanded");
  });

  it.each([
    ["a wide window", 1440, null, "expanded"],
    ["a narrow window", 1100, null, "collapsed"],
    ["a narrow window which was expanded", 1100, "expanded", "expanded"],
    ["a wide window which was collapsed", 1440, "collapsed", "collapsed"],
  ])("starts right in %s, before and after React", (_, width, saved, expected) => {
    window.innerWidth = width;
    if (saved) localStorage.setItem(SIDEBAR_STORAGE_KEY, saved);

    new Function(sidebarScript)();
    expect(root.dataset.sidebar).toBe(expected);

    delete root.dataset.sidebar;
    applySidebar();
    expect(root.dataset.sidebar).toBe(expected);
  });

  it("still collapses when the browser refuses to remember", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("refused");
      },
      setItem: () => {
        throw new Error("refused");
      },
    });
    render(<Sidebar topics={[]} />);

    fireEvent.click(screen.getByRole("button", { name: "Collapse the sidebar" }));
    expect(root.dataset.sidebar).toBe("collapsed");
  });
});

describe("over the page, on a small screen", () => {
  const open = () => {
    render(<Sidebar topics={[]} />);
    expect(isOpen()).toBe(false);
    const menu = screen.getByRole("button", { name: "Menu" });
    act(() => menu.focus());
    fireEvent.click(menu);
    expect(isOpen()).toBe(true);
    return menu;
  };

  it("takes the focus, and gives it back with Escape", () => {
    const menu = open();
    expect(sidebar()).toContainElement(document.activeElement as HTMLElement);

    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(isOpen()).toBe(false);
    expect(menu).toHaveFocus();
  });

  it("closes by its button, the page behind it, or a link", () => {
    const menu = open();
    fireEvent.click(screen.getByRole("button", { name: "Close the menu" }));
    expect(isOpen()).toBe(false);

    fireEvent.click(menu);
    fireEvent.click(screen.getByTestId("sidebar-backdrop"));
    expect(isOpen()).toBe(false);

    fireEvent.click(menu);
    fireEvent.click(screen.getByRole("link", { name: "Build PC" }));
    expect(isOpen()).toBe(false);
  });

  it("closes when the keyboard goes on to the page", () => {
    const menu = open();
    act(() => menu.focus());
    expect(isOpen()).toBe(false);
  });
});
