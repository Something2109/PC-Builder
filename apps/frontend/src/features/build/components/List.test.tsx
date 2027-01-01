import Build from "@pc-builder/shared/build";
import { BuildIssue, IssueCategory, IssueSeverity } from "@pc-builder/shared/build/issue";
import Part, { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BuildProvider } from "../hooks/BuildContext";
import { ValidationProvider } from "../hooks/Validation";
import BuildProductList from "./List";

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
};

const ram: Part.Summary<Products.RAM> = {
  id: "ram-1",
  part: Products.RAM,
  name: "Trident Z5 32GB",
  slug: "trident-z5-32gb",
  brand: "G.Skill",
  series: "Trident",
  image_url: "https://example.com/ram.png",
};

function show(products: Products[], initial: Build.Details<Part.Summary> = {}) {
  if (Object.keys(initial).length > 0) {
    localStorage.setItem("pc-builder:build", JSON.stringify(initial));
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <BuildProvider>
        <ValidationProvider>
          <BuildProductList products={products} />
        </ValidationProvider>
      </BuildProvider>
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

describe("BuildProductList", () => {
  it("shows a choose link for empty product categories", () => {
    show([Products.CPU]);

    expect(screen.getByRole("link", { name: /\+ Choose CPU/ })).toHaveAttribute(
      "href",
      "/build/cpu"
    );
  });

  it("shows a selected single part with price and Remove button, without Add another", async () => {
    get.mockResolvedValue({
      data: {
        "cpu-1": [
          {
            price: 5000000,
            retailer: "hacom",
            availability: true,
            name: "Ryzen 5 7600",
            link: "https://hacom.example/cpu",
            updatedAt: "2026-12-25T10:00:00.000Z",
          },
        ],
      },
    });
    show([Products.CPU], { [Products.CPU]: cpu });

    expect(await screen.findByText("Ryzen 5 7600")).toBeInTheDocument();
    expect(await screen.findByText("5.000.000 ₫")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Add another/i })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() =>
      expect(screen.getByRole("link", { name: /\+ Choose CPU/ })).toBeInTheDocument()
    );
  });

  it("shows an Add another link for multi-part categories", async () => {
    show([Products.RAM], { [Products.RAM]: [ram] });

    expect(await screen.findByText("Trident Z5 32GB")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "+ Add another RAM" })).toHaveAttribute(
      "href",
      "/build/ram"
    );
  });

  it("shows deduplicated compatibility errors for a product", async () => {
    const mismatch: BuildIssue = {
      code: "CPU_SOCKET_MISMATCH",
      category: IssueCategory.INCOMPATIBLE,
      severity: IssueSeverity.ERROR,
      params: { cpuSocket: "AM5", mainboardSocket: "LGA1700" },
      products: [Products.CPU],
      parts: ["cpu-1"],
      rule: "socket",
      message: "Socket mismatch",
    };
    const missing: BuildIssue = {
      code: "PART_REQUIRED",
      category: IssueCategory.MISSING_PART,
      severity: IssueSeverity.ERROR,
      params: { product: Products.CPU },
      products: [Products.CPU],
      parts: [],
      rule: "required",
      message: "CPU required",
    };
    post.mockResolvedValue({ data: { issues: [mismatch, mismatch, missing] } });
    show([Products.CPU], { [Products.CPU]: cpu });

    await waitFor(() => {
      expect(screen.getAllByText(/AM5/)).toHaveLength(1);
    });
    expect(screen.queryByText(/CPU required/)).not.toBeInTheDocument();
  });
});
