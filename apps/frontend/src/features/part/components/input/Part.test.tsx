import Part, { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import axiosInstance from "@/lib/axios";

import PartForm from "./Part";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push: refresh, replace: refresh }),
}));
vi.mock("@/lib/axios", () => ({ default: { get: vi.fn(), request: vi.fn() } }));

const detail = {
  ...{ id: "a", part: Products.CPU, name: "Xeon 3.20", code_name: "Xeon 3.20", slug: "xeon" },
  ...{ launch_date: null, url: null, image_url: null },
  brand: { id: 5, name: "Intel", slug: "intel" },
  series: { id: 164, name: "Legacy Xeon", slug: "legacy-xeon" },
} as unknown as Part.Detail;

it("edits the brand and the series by their names, and shows what was saved", async () => {
  vi.stubGlobal("confirm", () => true);
  vi.stubGlobal("alert", () => {});
  vi.mocked(axiosInstance.get).mockResolvedValue({ data: [] });
  const saved = { ...detail, series: { id: 165, name: "Xeon E", slug: "xeon-e" } };
  vi.mocked(axiosInstance.request).mockResolvedValue({ data: saved });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PartForm path="/api/part/cpu/xeon" defaultValue={detail} />
    </QueryClientProvider>
  );

  expect(screen.getByRole("combobox", { name: "Brand" })).toHaveValue("Intel");
  expect(screen.getByRole("combobox", { name: "Series" })).toHaveValue("Legacy Xeon");

  await userEvent.click(screen.getByRole("button", { name: /save/i }));
  await waitFor(() => expect(axiosInstance.request).toHaveBeenCalled());
  expect(vi.mocked(axiosInstance.request).mock.calls[0][0].data).toMatchObject({
    ...{ brand: "Intel", series: "Legacy Xeon" },
  });
  expect(screen.getByRole("combobox", { name: "Brand" })).toHaveValue("Intel");
});
