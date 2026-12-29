import { Products } from "@pc-builder/shared/part";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import PartList from "./PartList";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => undefined })),
  headers: vi.fn(async () => new Headers({ "accept-language": "en" })),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/part/cpu" }));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubEnv("BACKEND_HOST", "http://backend.test");
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("PartList", () => {
  it("renders links only for available products returned by the backend", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ part: [Products.CPU, Products.MAIN] }), { status: 200 })
    );

    render(await PartList({ path: "build" }));

    expect(screen.getByRole("link", { name: "CPU" })).toHaveAttribute("href", "/build/cpu");
    expect(screen.getByRole("link", { name: "Mainboard" })).toHaveAttribute(
      "href",
      "/build/mainboard"
    );
    expect(screen.queryByRole("link", { name: "GPU" })).not.toBeInTheDocument();
  });

  it("falls back to all product categories when the backend fails", async () => {
    fetchMock.mockRejectedValue(new Error("down"));

    render(await PartList({ path: "part" }));

    expect(screen.getByRole("link", { name: "CPU" })).toHaveAttribute("href", "/part/cpu");
    expect(screen.getByRole("link", { name: "GPU" })).toHaveAttribute("href", "/part/gpu");
    expect(screen.getByRole("link", { name: "Accessory" })).toHaveAttribute(
      "href",
      "/part/accessory"
    );
  });
});
