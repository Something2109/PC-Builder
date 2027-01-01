import { SampleUse, SavedBuildSummary } from "@pc-builder/shared/build/saved";
import { JwtPayload, Roles } from "@pc-builder/shared/user";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AuthContext } from "@/features/auth/components/provider/AuthContext";

import { BuildProvider } from "../hooks/BuildContext";
import SavedBuildList from "./SavedBuildList";

const axiosMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  delete: vi.fn(),
}));
const push = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: axiosMock }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const makeUser = (role: Roles = Roles.USER): JwtPayload => ({
  id: "00000000-0000-4000-8000-000000000001",
  username: "alice_builder",
  role,
});

const makeBuild = (overrides: Partial<SavedBuildSummary> = {}): SavedBuildSummary => ({
  id: "build-1",
  name: "My Gaming Rig",
  shareId: null,
  partCount: 5,
  updatedAt: "2026-12-20T12:00:00.000Z",
  sample: null,
  ...overrides,
});

function show(user: JwtPayload = makeUser()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={{ user, setUser: vi.fn(), refresh: vi.fn(), loading: false }}>
        <BuildProvider>
          <SavedBuildList />
        </BuildProvider>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  axiosMock.get.mockReset();
  axiosMock.post.mockReset();
  axiosMock.delete.mockReset();
  push.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SavedBuildList", () => {
  it("shows a loading panel while builds are loading", () => {
    axiosMock.get.mockReturnValue(new Promise(() => {}));
    show();

    expect(screen.getByText("Loading your builds")).toBeInTheDocument();
  });

  it("shows an error panel and retries when loading fails", async () => {
    axiosMock.get.mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce({ data: [] });
    show();

    expect(await screen.findByText("Cannot load your builds.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Try again/i }));

    expect(await screen.findByText("You have no saved builds yet")).toBeInTheDocument();
  });

  it("shows an empty state with a link to the planner", async () => {
    axiosMock.get.mockResolvedValue({ data: [] });
    show();

    expect(await screen.findByText("You have no saved builds yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open the planner →" })).toHaveAttribute(
      "href",
      "/build"
    );
  });

  it("lists saved builds and opens a build on click", async () => {
    const build = makeBuild({ partCount: 1 });
    axiosMock.get
      .mockResolvedValueOnce({ data: [build] })
      .mockResolvedValueOnce({ data: { ...build, details: {}, missing: 0 } });
    show();

    expect(await screen.findByRole("heading", { name: "My Gaming Rig" })).toBeInTheDocument();
    expect(screen.getByText(/1 part ·/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    await waitFor(() => {
      expect(axiosMock.get).toHaveBeenCalledWith("/saved-build/build-1");
      expect(push).toHaveBeenCalledWith("/build");
    });
  });

  it("shows an error notice when opening a build fails", async () => {
    const build = makeBuild();
    axiosMock.get.mockResolvedValueOnce({ data: [build] }).mockRejectedValueOnce(new Error("boom"));
    show();

    await userEvent.click(await screen.findByRole("button", { name: "Open" }));
    expect(await screen.findByText("Could not open the build.")).toBeInTheDocument();
  });

  it("shares a private build and asks before making a shared or sample build private", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    const sharedSample = makeBuild({ shareId: "share-xyz", sample: SampleUse.GAMING });
    axiosMock.get.mockResolvedValue({ data: [sharedSample] });
    show();

    expect(await screen.findByLabelText("Sharing link")).toHaveValue(
      `${window.location.origin}/build/shared/share-xyz`
    );

    await userEvent.click(screen.getByRole("button", { name: "Stop sharing" }));
    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining("leaves the sample builds"));
    expect(axiosMock.delete).not.toHaveBeenCalled();

    confirmSpy.mockReturnValue(true);
    axiosMock.delete.mockResolvedValue({ data: { ...sharedSample, shareId: null, sample: null } });
    await userEvent.click(screen.getByRole("button", { name: "Stop sharing" }));
    await waitFor(() =>
      expect(axiosMock.delete).toHaveBeenCalledWith("/saved-build/build-1/share")
    );
  });

  it("shares a private build without confirming", async () => {
    const confirmSpy = vi.spyOn(window, "confirm");
    const priv = makeBuild();
    axiosMock.get.mockResolvedValue({ data: [priv] });
    axiosMock.post.mockResolvedValue({ data: { ...priv, shareId: "new-share" } });
    show();

    await userEvent.click(await screen.findByRole("button", { name: "Share" }));
    await waitFor(() => expect(axiosMock.post).toHaveBeenCalledWith("/saved-build/build-1/share"));
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("deletes a build after confirmation and clears the saved ref if it matches", async () => {
    localStorage.setItem(
      "pc-builder:saved-build",
      JSON.stringify({ id: "build-1", name: "My Gaming Rig" })
    );
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    axiosMock.get.mockResolvedValue({ data: [makeBuild()] });
    axiosMock.delete.mockResolvedValue({ data: { success: true } });
    show();

    await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
    expect(confirmSpy).toHaveBeenCalledWith('Delete "My Gaming Rig"? This cannot be undone.');
    await waitFor(() => expect(axiosMock.delete).toHaveBeenCalledWith("/saved-build/build-1"));
    await waitFor(() => expect(localStorage.getItem("pc-builder:saved-build")).toBeNull());
  });

  it("shows the sample selector only for admins and publishes changes", async () => {
    axiosMock.get.mockResolvedValue({ data: [makeBuild()] });
    show(makeUser(Roles.USER));
    await screen.findByRole("heading", { name: "My Gaming Rig" });
    expect(screen.queryByLabelText("Show to everybody as a sample")).not.toBeInTheDocument();

    axiosMock.post.mockResolvedValue({ data: makeBuild({ sample: SampleUse.GAMING }) });
    show(makeUser(Roles.ADMIN));
    const select = await screen.findByLabelText("Show to everybody as a sample");
    await userEvent.selectOptions(select, SampleUse.GAMING);
    await waitFor(() =>
      expect(axiosMock.post).toHaveBeenCalledWith("/saved-build/build-1/sample", {
        use: SampleUse.GAMING,
      })
    );
  });
});
