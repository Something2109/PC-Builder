import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import axiosInstance from "@/lib/axios";

import PartForm from "../components/input/Part";

const router = { refresh: vi.fn(), push: vi.fn(), replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/axios", () => ({ default: { get: vi.fn(), request: vi.fn() } }));

const part = {
  ...{ id: "a", part: Products.CPU, name: "Xeon 3.20", code_name: "Xeon 3.20", slug: "xeon" },
  ...{ brand: null, series: null, launch_date: "2004-04-01T00:00:00.000Z" },
  ...{ url: "https://x.example/a", image_url: "https://x.example/a.png" },
};
const emptied = { launch_date: null, url: null, image_url: null };

it("takes away the date, the link and the image which are emptied", async () => {
  vi.stubGlobal("confirm", () => true);
  vi.stubGlobal("alert", () => {});
  vi.mocked(axiosInstance.get).mockResolvedValue({ data: [] });
  vi.mocked(axiosInstance.request).mockResolvedValue({ data: { ...part, ...emptied } });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PartForm path="/api/part/cpu/xeon" defaultValue={part as never} />
    </QueryClientProvider>
  );

  const labels = ["Launch Date", "Brand Product URL", "Image URL"];
  for (const label of labels) await userEvent.clear(screen.getByLabelText(label));
  await userEvent.click(screen.getByRole("button", { name: /save/i }));

  await waitFor(() => expect(axiosInstance.request).toHaveBeenCalled());
  expect(vi.mocked(axiosInstance.request).mock.calls[0][0].data).toMatchObject(emptied);
  // An old value which comes back would be saved again the next time
  for (const label of labels)
    await waitFor(() => expect(screen.getByLabelText(label)).toHaveValue(""));
});
