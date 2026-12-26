import Part, { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosResponse } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuth } from "@/features/auth/hooks/useAuth";
import axiosInstance from "@/lib/axios";

import { BuildProvider, useBuildContext } from "../hooks/BuildContext";
import SaveBuildPanel from "./SaveBuildPanel";

vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/axios", () => ({ default: { post: vi.fn(), put: vi.fn() } }));

const cpu = { id: "cpu-1", part: Products.CPU, name: "CPU" } as unknown as Part.Summary;

/** The planner shows the panel once it has parts. */
function Planner() {
  const { details } = useBuildContext();
  return Object.keys(details).length > 0 && <SaveBuildPanel />;
}

function renderPanel(saved: { id: string; name: string } | null = null) {
  localStorage.setItem("pc-builder:build", JSON.stringify({ [Products.CPU]: cpu }));
  if (saved) localStorage.setItem("pc-builder:saved-build", JSON.stringify(saved));

  render(
    <QueryClientProvider client={new QueryClient()}>
      <BuildProvider>
        <Planner />
      </BuildProvider>
    </QueryClientProvider>
  );
}

describe("SaveBuildPanel", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({ id: "u" } as ReturnType<typeof useAuth>);
  });

  const saved = () => localStorage.getItem("pc-builder:saved-build");
  const parts = { [Products.CPU]: "cpu-1" };

  it("asks a visitor to sign in, and comes back to the planner", () => {
    vi.mocked(useAuth).mockReturnValue(null);
    renderPanel();

    expect(screen.getByRole("link", { name: "Sign in to save" })).toHaveAttribute(
      "href",
      "/auth/login?redirect=%2Fbuild"
    );
  });

  it("creates a build, then updates that one", async () => {
    vi.mocked(axiosInstance.post).mockResolvedValue({ data: { id: "b1", name: "Gaming" } });
    vi.mocked(axiosInstance.put).mockResolvedValue({ data: { id: "b1", name: "Gaming" } });
    renderPanel();

    await userEvent.type(screen.getByLabelText("Name"), "Gaming");
    await userEvent.click(screen.getByRole("button", { name: "Save build" }));
    expect(axiosInstance.post).toHaveBeenCalledWith("/saved-build", { name: "Gaming", parts });

    expect(await screen.findByText("Build saved.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(axiosInstance.put).toHaveBeenCalledWith("/saved-build/b1", { name: "Gaming", parts });
    expect(axiosInstance.post).toHaveBeenCalledTimes(1);
  });

  it("offers to save again a build that is gone from the account", async () => {
    vi.mocked(axiosInstance.put).mockRejectedValue(
      new AxiosError("", "", undefined, undefined, { status: 404 } as AxiosResponse)
    );
    renderPanel({ id: "gone", name: "Old" });

    await userEvent.click(await screen.findByRole("button", { name: "Save changes" }));

    expect(await screen.findByText(/not in your account any more/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save build" })).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Old");
    await waitFor(() => expect(saved()).toBeNull());
  });
});
