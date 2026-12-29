import Build from "@pc-builder/shared/build";
import Part, { Products } from "@pc-builder/shared/part";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BuildProvider } from "../hooks/BuildContext";
import AddToBuildButton from "./AddToBuildButton";

const push = vi.hoisted(() => vi.fn());
const post = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/axios", () => ({ default: { post } }));

const cpu = (id: string, name: string): Part.Summary<Products.CPU> => ({
  id,
  part: Products.CPU,
  name,
  slug: id,
  brand: "AMD",
  series: "Ryzen",
  image_url: "https://example.com/cpu.png",
});

const ram = (id: string, name: string): Part.Summary<Products.RAM> => ({
  id,
  part: Products.RAM,
  name,
  slug: id,
  brand: "G.Skill",
  series: "Trident",
  image_url: "https://example.com/ram.png",
});

function show(part: Pick<Part.Model, "id" | "part">, initial: Build.Details<Part.Summary> = {}) {
  if (Object.keys(initial).length > 0) {
    localStorage.setItem("pc-builder:build", JSON.stringify(initial));
  }
  return render(
    <BuildProvider>
      <AddToBuildButton part={part} />
    </BuildProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  push.mockReset();
  post.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AddToBuildButton", () => {
  it("renders nothing for a product not used in the build planner", () => {
    const { container } = show({ id: "gpu-1", part: Products.GPU });

    expect(container).toBeEmptyDOMElement();
  });

  it("adds a part, saves it in the build, and navigates to /build", async () => {
    const summary = cpu("cpu-1", "Ryzen 5 7600");
    post.mockResolvedValue({ data: { [Products.CPU]: summary } });
    show({ id: "cpu-1", part: Products.CPU });

    await userEvent.click(screen.getByRole("button", { name: "Add to Build" }));

    await waitFor(() => {
      expect(post).toHaveBeenCalledExactlyOnceWith("/build", { [Products.CPU]: "cpu-1" });
      expect(push).toHaveBeenCalledWith("/build");
    });
    expect(JSON.parse(localStorage.getItem("pc-builder:build") ?? "{}")).toEqual({
      [Products.CPU]: summary,
    });
  });

  it("is disabled and labeled In Your Build when the same single part is already chosen", async () => {
    const summary = cpu("cpu-1", "Ryzen 5 7600");
    show({ id: "cpu-1", part: Products.CPU }, { [Products.CPU]: summary });

    const button = await screen.findByRole("button", { name: "In Your Build" });
    expect(button).toBeDisabled();
  });

  it("replaces an existing single part of the same category", async () => {
    const oldCpu = cpu("cpu-1", "Ryzen 5 7600");
    const newCpu = cpu("cpu-2", "Ryzen 7 7800X3D");
    post.mockResolvedValue({ data: { [Products.CPU]: newCpu } });
    show({ id: "cpu-2", part: Products.CPU }, { [Products.CPU]: oldCpu });

    await userEvent.click(await screen.findByRole("button", { name: "Replace CPU in Build" }));

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/build");
    });
    expect(JSON.parse(localStorage.getItem("pc-builder:build") ?? "{}")).toEqual({
      [Products.CPU]: newCpu,
    });
  });

  it("adds another part for multi-slot categories without removing the existing one", async () => {
    const stick1 = ram("ram-1", "Stick 1");
    const stick2 = ram("ram-2", "Stick 2");
    post.mockResolvedValue({ data: { [Products.RAM]: [stick2] } });
    show({ id: "ram-2", part: Products.RAM }, { [Products.RAM]: [stick1] });

    await userEvent.click(await screen.findByRole("button", { name: "Add Another RAM to Build" }));

    await waitFor(() => {
      expect(post).toHaveBeenCalledExactlyOnceWith("/build", { [Products.RAM]: ["ram-2"] });
      expect(push).toHaveBeenCalledWith("/build");
    });
    expect(JSON.parse(localStorage.getItem("pc-builder:build") ?? "{}")).toEqual({
      [Products.RAM]: [stick1, stick2],
    });
  });

  it("shows Adding... and disables the button while the request is in flight", async () => {
    let resolveRequest: (value: unknown) => void = () => {};
    post.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      })
    );
    const summary = cpu("cpu-1", "Ryzen 5 7600");
    show({ id: "cpu-1", part: Products.CPU });

    await userEvent.click(screen.getByRole("button", { name: "Add to Build" }));

    const pendingButton = screen.getByRole("button", { name: "Adding..." });
    expect(pendingButton).toBeDisabled();

    resolveRequest({ data: { [Products.CPU]: summary } });
    await waitFor(() => expect(push).toHaveBeenCalledWith("/build"));
  });

  it("shows an error alert when the request fails or returns no summary", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    post.mockRejectedValueOnce(new Error("down"));
    show({ id: "cpu-1", part: Products.CPU });

    await userEvent.click(screen.getByRole("button", { name: "Add to Build" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not add this part. Please try again."
    );
    expect(screen.getByRole("button", { name: "Add to Build" })).toBeEnabled();
    expect(push).not.toHaveBeenCalled();

    post.mockResolvedValueOnce({ data: {} });
    await userEvent.click(screen.getByRole("button", { name: "Add to Build" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not add this part. Please try again."
    );
  });
});
