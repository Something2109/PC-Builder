import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import SearchSelect, { SearchSelectProps } from "./SearchSelect";

const BRANDS = ["AMD", "Asus", "Intel", "Nvidia"];

function draw(props: Partial<SearchSelectProps> = {}) {
  const onChange = vi.fn();
  const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
  const { container } = render(
    <form onSubmit={onSubmit}>
      <SearchSelect label="Brand" name="brand" options={BRANDS} onChange={onChange} {...props} />
      <button>after</button>
    </form>
  );
  const sent = () => new FormData(container.querySelector("form")!).get("brand");
  return { box: screen.getByRole("combobox", { name: "Brand" }), onChange, onSubmit, sent };
}

const options = () => screen.queryAllByRole("option").map((o) => o.textContent);
const active = () => {
  const id = screen.getByRole("combobox").getAttribute("aria-activedescendant");
  return id ? document.getElementById(id)?.textContent : null;
};

describe("the list", () => {
  it("belongs to the box, with every option and the chosen one marked", async () => {
    const { box } = draw({ defaultValue: "Intel" });
    expect(box).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(box);
    expect(box).toHaveAttribute("aria-expanded", "true");
    const list = screen.getByRole("listbox", { name: "Brand" });
    expect(box).toHaveAttribute("aria-controls", list.id);
    expect(options()).toEqual(BRANDS);
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent("Intel");
  });

  it("has only what matches the text once something is typed", async () => {
    const { box } = draw();
    await userEvent.type(box, "a");
    expect(options()).toEqual(["AMD", "Asus", "Nvidia"]);
  });

  it("is chosen from with a click, which keeps the focus in the box", async () => {
    const { box, sent } = draw();
    await userEvent.click(box);
    await userEvent.click(screen.getByRole("option", { name: "Asus" }));
    expect(sent()).toBe("Asus");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(box).toHaveFocus();
    await userEvent.click(box);
    expect(options()).toEqual(BRANDS);
  });

  it("says why it is empty", async () => {
    const { box } = draw({ options: [], emptyMessage: "Select a brand first" });
    await userEvent.click(box);
    expect(screen.getByRole("status")).toHaveTextContent("Select a brand first");
  });
});

describe("the keyboard", () => {
  it("moves through the options and chooses one, without sending the form", async () => {
    const { sent, onSubmit, onChange } = draw();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}");
    expect(active()).toBe("Asus");
    await userEvent.keyboard("{Enter}");
    expect(sent()).toBe("Asus");
    expect(onChange).toHaveBeenCalledExactlyOnceWith("Asus");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("starts from the chosen option", async () => {
    draw({ defaultValue: "Intel" });
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    expect(active()).toBe("Intel");
    await userEvent.keyboard("{ArrowDown}");
    expect(active()).toBe("Nvidia");
  });

  it("opens again with an arrow after Escape, which changes nothing", async () => {
    const { box, onChange } = draw();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(box).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{ArrowDown}");
    expect(active()).toBe("AMD");
  });

  it("adds a new value from the last option", async () => {
    const { box, sent } = draw({ allowCustom: true });
    await userEvent.type(box, "Biostar");
    expect(options()).toEqual(['+ Add: "Biostar"']);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(sent()).toBe("Biostar");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("closes the list when the focus goes to another control in any way", async () => {
    const { box } = draw();
    await userEvent.click(box);
    act(() => screen.getByRole("button", { name: "after" }).focus());
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("goes on with Tab, and closes the list", async () => {
    draw();
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("button", { name: "after" })).toHaveFocus();
  });
});
