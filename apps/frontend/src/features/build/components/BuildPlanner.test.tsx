import Build from "@pc-builder/shared/build";
import Part, { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthContext } from "@/features/auth/components/provider/AuthContext";

import { BuildProvider } from "../hooks/BuildContext";
import { ValidationProvider } from "../hooks/Validation";
import BuildPlanner from "./BuildPlanner";

const get = vi.hoisted(() => vi.fn());
const post = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get, post } }));

const cpu: Part.Summary<Products.CPU> = {
  id: "cpu-1",
  part: Products.CPU,
  name: "Ryzen 5 7600",
  slug: "ryzen-5-7600",
  brand: "AMD",
  series: "Ryzen",
  image_url: "https://example.com/cpu.png",
  tdp: 65,
};

const gpu = (minPsu: number): Part.Summary<Products.GRAPHIC_CARD> => ({
  id: `gpu-${minPsu}`,
  part: Products.GRAPHIC_CARD,
  name: `GPU ${minPsu}W`,
  slug: `gpu-${minPsu}`,
  brand: "NVIDIA",
  series: "RTX",
  image_url: "https://example.com/gpu.png",
  minimum_psu: minPsu,
});

const psu = (wattage: number): Part.Summary<Products.PSU> => ({
  id: `psu-${wattage}`,
  part: Products.PSU,
  name: `PSU ${wattage}W`,
  slug: `psu-${wattage}`,
  brand: "Corsair",
  series: "RM",
  image_url: "https://example.com/psu.png",
  wattage,
});

function show(available: Products[], initial: Build.Details<Part.Summary> = {}) {
  if (Object.keys(initial).length > 0) {
    localStorage.setItem("pc-builder:build", JSON.stringify(initial));
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider
        value={{ user: null, setUser: vi.fn(), refresh: vi.fn(), loading: false }}
      >
        <BuildProvider>
          <ValidationProvider>
            <BuildPlanner available={available} />
          </ValidationProvider>
        </BuildProvider>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  get.mockReset();
  post.mockReset();
  get.mockResolvedValue({ data: {} });
  post.mockResolvedValue({ data: { issues: [] } });
});

describe("BuildPlanner", () => {
  it("shows header links, empty summary metrics, and hides reset and save when empty", () => {
    show([Products.CPU, Products.PSU]);

    expect(screen.getByRole("heading", { name: "PC Build Planner" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sample builds" })).toHaveAttribute(
      "href",
      "/build/samples"
    );
    expect(screen.getByRole("link", { name: "My builds" })).toHaveAttribute("href", "/build/saved");
    expect(screen.getByText("0 / 2")).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(2);
    expect(
      screen.queryByRole("button", { name: "Reset Builder / Clear Parts" })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Save this build" })).not.toBeInTheDocument();
  });

  it("shows CPU TDP, highest GPU minimum PSU, and underpowered warning", async () => {
    show([Products.CPU, Products.GRAPHIC_CARD, Products.PSU], {
      [Products.CPU]: cpu,
      [Products.GRAPHIC_CARD]: [gpu(650), gpu(850)],
      [Products.PSU]: psu(750),
    });

    expect(await screen.findByText("3 / 3")).toBeInTheDocument();
    const summary = within(screen.getByRole("heading", { name: "Build Summary" }).parentElement!);
    expect(summary.getByText("65 W")).toBeInTheDocument();
    expect(summary.getByText("850 W")).toBeInTheDocument();
    expect(summary.getByText("750 W")).toBeInTheDocument();
    expect(summary.getByText("Underpowered (Min 850W)")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Save this build" })).toBeInTheDocument();
  });

  it("shows Sufficient when PSU wattage meets the GPU requirement", async () => {
    show([Products.GRAPHIC_CARD, Products.PSU], {
      [Products.GRAPHIC_CARD]: [gpu(650)],
      [Products.PSU]: psu(750),
    });

    expect(await screen.findByText("Sufficient")).toBeInTheDocument();
  });

  it("shows Selected when a PSU is chosen without a GPU minimum requirement", async () => {
    show([Products.PSU], { [Products.PSU]: psu(650) });

    expect(await screen.findByText("Selected")).toBeInTheDocument();
  });

  it("includes selected categories even when not in available and clears parts on reset", async () => {
    show([Products.MAIN], { [Products.CPU]: cpu });

    expect(await screen.findByText("1 / 2")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "CPU" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Reset Builder / Clear Parts" }));

    await waitFor(() => expect(screen.getByText("0 / 1")).toBeInTheDocument());
    expect(screen.queryByRole("heading", { name: "Save this build" })).not.toBeInTheDocument();
  });
});
