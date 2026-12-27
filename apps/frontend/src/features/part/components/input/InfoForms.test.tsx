import { Information } from "@pc-builder/shared/part";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import CPUCoreConfig from "./CPUCoreConfig";
import { InfoForm } from "./InfoForm";

const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("@/lib/axios", () => ({ default: { post } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const shown = () => screen.getAllByRole<HTMLInputElement>("textbox").map(({ value }) => value);

it("shows the rows which are left when one is deleted", async () => {
  const core = (name: string, speed: number) => ({
    ...{ name, count: speed },
    ...{ base_frequency: speed, turbo_frequency: speed + 1 },
  });
  const onSubmit = vi.fn();
  render(
    <CPUCoreConfig
      pending={false}
      defaultValue={[core("P", 1), core("E", 2), core("LP", 3)]}
      onSubmit={onSubmit}
    />
  );
  const [firstRow] = screen.getAllByRole("row").slice(1);
  await userEvent.click(firstRow.querySelector("button")!);

  // The last one is the name of a new row
  expect(shown()).toEqual(["E", "2 GHz", "3 GHz", "LP", "3 GHz", "4 GHz", ""]);
  expect(screen.getAllByRole("spinbutton").map((i) => (i as HTMLInputElement).value)).toEqual([
    "2",
    "3",
  ]);

  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalledWith([core("E", 2), core("LP", 3)]));
});

it("saves the information with empty fields, and the ones which are emptied", async () => {
  vi.stubGlobal("confirm", () => true);
  vi.stubGlobal("alert", () => {});
  const info = { DirectX: "12", OpenGL: "4.6", OpenCL: null, Vulkan: null, CUDA: null };
  post.mockImplementation(async (_url, body) => ({ data: body }));
  render(
    <InfoForm
      path="/part/gpu/x"
      info={Information.Name.GPU_FEAT}
      defaultValue={{ [Information.Name.GPU_FEAT]: info } as never}
    />
  );

  await userEvent.clear(screen.getByDisplayValue("12"));
  await userEvent.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() =>
    expect(post).toHaveBeenCalledWith("/part/gpu/x", {
      [Information.Name.GPU_FEAT]: { ...info, DirectX: null },
    })
  );
});
