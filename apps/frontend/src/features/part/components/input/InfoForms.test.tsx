import Part, { Information } from "@pc-builder/shared/part";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CPUCoreConfig from "./CPUCoreConfig";
import { InfoForm } from "./InfoForm";

const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("@/lib/axios", () => ({ default: { post } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

beforeEach(() => {
  post.mockReset();
  vi.stubGlobal("alert", () => {});
  vi.stubGlobal("confirm", () => true);
});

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
  await userEvent.click(within(firstRow).getByRole("button", { name: "x" }));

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

describe("the delete button", () => {
  const { GPU_FEAT, CPU_BLOCK_SOCKET } = Information.Name;
  const features = { DirectX: "12", OpenGL: null, OpenCL: null, Vulkan: null, CUDA: null };
  const draw = (info: Information.Name, value: unknown) =>
    render(<InfoForm path="/part/x/y" info={info} defaultValue={{ [info]: value } as never} />);
  const remove = async () => userEvent.click(await screen.findByRole("button", { name: "Delete" }));

  it("deletes the information, which can then be added again", async () => {
    post.mockResolvedValue({ data: { [GPU_FEAT]: null } });
    draw(GPU_FEAT, features);
    await remove();

    expect(await screen.findByRole("button", { name: /^Add/ })).toBeInTheDocument();
    const body = { [GPU_FEAT]: null };
    expect(post.mock.calls).toEqual([["/part/x/y", body]]);
    expect(Part.DTO.partial().safeParse(body).error).toBeUndefined();
  });

  it("deletes every row of a list, also the ones which are not saved", async () => {
    post.mockResolvedValue({ data: { [CPU_BLOCK_SOCKET]: [] } });
    draw(CPU_BLOCK_SOCKET, [{ socket: "AM5" }]);
    await userEvent.click(await screen.findByRole("button", { name: "Add" }));
    await remove();

    await waitFor(() => expect(screen.queryAllByRole("textbox")).toEqual([]));
    const body = { [CPU_BLOCK_SOCKET]: [] };
    expect(post.mock.calls).toEqual([["/part/x/y", body]]);
    expect(Part.DTO.partial().safeParse(body).error).toBeUndefined();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("asks first, and keeps the information without a yes", async () => {
    const confirm = vi.fn(() => false);
    vi.stubGlobal("confirm", confirm);
    draw(CPU_BLOCK_SOCKET, [{ socket: "AM5" }]);
    await remove();

    await waitFor(() => expect(confirm).toHaveBeenCalledWith(expect.stringContaining("delete")));
    expect(post).not.toHaveBeenCalled();
    expect(await screen.findByDisplayValue("AM5")).toBeInTheDocument();
  });
});
