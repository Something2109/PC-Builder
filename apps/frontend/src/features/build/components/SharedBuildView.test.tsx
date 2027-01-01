import { SharedBuild } from "@pc-builder/shared/build/saved";
import Part, { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BuildProvider } from "../hooks/BuildContext";
import SharedBuildView from "./SharedBuildView";

const get = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const cpu: Part.Summary<Products.CPU> = {
  id: "cpu-1",
  part: Products.CPU,
  name: "Ryzen 7 7800X3D",
  slug: "ryzen-7-7800x3d",
  brand: "AMD",
  series: "Ryzen",
  image_url: "https://example.com/cpu.png",
};

function show(build: SharedBuild) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <BuildProvider>
        <SharedBuildView build={build} />
      </BuildProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  get.mockReset();
  push.mockReset();
  get.mockResolvedValue({ data: {} });
});

describe("SharedBuildView", () => {
  it("shows the build name, parts, and opens them in the planner", async () => {
    show({
      name: "Weekend Rig",
      updatedAt: "2026-12-20T12:00:00.000Z",
      details: { [Products.CPU]: cpu },
      missing: 0,
    });

    expect(screen.getByRole("heading", { name: "Weekend Rig" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "CPU" })).toBeInTheDocument();
    expect(screen.getByText("Ryzen 7 7800X3D")).toBeInTheDocument();
    expect(screen.queryByText(/no longer in the catalog/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Open in the planner" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/build"));
    expect(JSON.parse(localStorage.getItem("pc-builder:build") ?? "{}")).toEqual({
      [Products.CPU]: cpu,
    });
    expect(localStorage.getItem("pc-builder:saved-build")).toBeNull();
  });

  it("warns about missing parts and hides the open button when empty", () => {
    show({
      name: "Old Rig",
      updatedAt: "2026-12-20T12:00:00.000Z",
      details: {},
      missing: 2,
    });

    expect(
      screen.getByText("2 parts of this build are no longer in the catalog.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open in the planner" })).not.toBeInTheDocument();
  });
});
