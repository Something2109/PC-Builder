import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TagInput } from "./TagInput";

const get = vi.hoisted(() => vi.fn());
vi.mock("@/lib/axios", () => ({ default: { get } }));

function draw(initial: string[] = [], onSubmit?: (e: React.FormEvent) => void) {
  const onChange = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  function Wrapper() {
    const [tags, setTags] = useState(initial);
    return (
      <form onSubmit={onSubmit ?? ((e) => e.preventDefault())}>
        <TagInput
          value={tags}
          onChange={(next) => {
            setTags(next);
            onChange(next);
          }}
        />
      </form>
    );
  }

  render(
    <QueryClientProvider client={client}>
      <Wrapper />
    </QueryClientProvider>
  );

  return { onChange };
}

beforeEach(() => {
  get.mockReset();
  get.mockResolvedValue({ data: [{ name: "airflow", count: 4 }] });
});

describe("TagInput", () => {
  it("loads suggestions only when opened and selects an existing tag", async () => {
    const user = userEvent.setup();
    const { onChange } = draw();

    expect(get).not.toHaveBeenCalled();

    await user.click(screen.getByRole("combobox", { name: "Tag" }));

    await waitFor(() => expect(get).toHaveBeenCalledWith("/article/tags", { params: undefined }));
    await user.click(await screen.findByRole("option", { name: /airflow/ }));
    expect(onChange).toHaveBeenLastCalledWith(["airflow"]);
  });

  it("normalizes typed tags and adds them on Enter without submitting", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    const { onChange } = draw([], onSubmit);

    const box = screen.getByRole("combobox", { name: "Tag" });
    await user.type(box, "  DDR5   RAM  {Enter}");

    expect(onChange).toHaveBeenLastCalledWith(["ddr5 ram"]);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows an error message when suggestions cannot be loaded", async () => {
    get.mockRejectedValueOnce(new Error("down"));
    const user = userEvent.setup();
    draw();

    await user.click(screen.getByRole("combobox", { name: "Tag" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Could not load tags");
  });
});
