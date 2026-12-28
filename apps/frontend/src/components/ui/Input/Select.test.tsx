import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ModalWrapper from "../Modal/ModalWrapper";
import { OptionSelect, OptionSelectProps } from "./Select";

const FRUITS = ["Apple", "Banana", "Blueberry", "Cherry"];

function draw(props: Partial<OptionSelectProps> = {}) {
  const onChange = vi.fn();
  render(
    <>
      <OptionSelect
        label="Fruit"
        name="fruit"
        options={FRUITS}
        onChange={(e) =>
          onChange(
            props.multiple
              ? Array.from(e.target.selectedOptions).map((o) => o.value)
              : e.target.value
          )
        }
        {...props}
      />
      <button>after</button>
    </>
  );
  return { box: screen.getByRole("combobox", { name: "Fruit" }), onChange };
}

/** The text of the option the keyboard is on. */
const active = () => {
  const id = screen.getByRole("combobox").getAttribute("aria-activedescendant");
  return id ? document.getElementById(id)?.textContent : null;
};

describe("the options", () => {
  it("are a list which belongs to the box, with the chosen one marked", async () => {
    const { box } = draw({ defaultValue: "Banana", required: true });
    expect(box).toHaveAttribute("aria-expanded", "false");
    expect(box).toHaveAttribute("aria-required", "true");

    await userEvent.click(box);
    expect(box).toHaveAttribute("aria-expanded", "true");
    const list = screen.getByRole("listbox", { name: "Fruit" });
    expect(box).toHaveAttribute("aria-controls", list.id);
    expect(within(list).getAllByRole("option")).toHaveLength(4);
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent("Banana");
  });

  it("are in named groups", async () => {
    const { box } = draw({ options: { Red: ["Cherry"], Yellow: ["Banana"] } });
    await userEvent.click(box);
    const group = screen.getByRole("group", { name: "Yellow" });
    expect(within(group).getByRole("option")).toHaveTextContent("Banana");
  });

  it("are chosen with a click, which keeps the focus on the box", async () => {
    const { box, onChange } = draw();
    await userEvent.click(box);
    await userEvent.click(screen.getByRole("option", { name: "Cherry" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("Cherry");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(box).toHaveFocus();
    expect(box).toHaveTextContent("Cherry");
  });
});

describe("the keyboard", () => {
  it.each(["{Enter}", " ", "{ArrowDown}"])("opens on the chosen option with %s", async (key) => {
    draw({ defaultValue: "Banana" });
    await userEvent.tab();
    await userEvent.keyboard(key);
    expect(active()).toBe("Banana");
  });

  it("moves through the options, and stops at the ends", async () => {
    draw({ required: true });
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    expect(active()).toBe("Apple");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(active()).toBe("Blueberry");
    await userEvent.keyboard("{End}{ArrowDown}");
    expect(active()).toBe("Cherry");
    await userEvent.keyboard("{Home}{ArrowUp}");
    expect(active()).toBe("Apple");
  });

  it.each(["{Enter}", " "])("chooses with %s, once", async (key) => {
    const { box, onChange } = draw({ required: true });
    await userEvent.tab();
    await userEvent.keyboard(`{ArrowDown}{ArrowDown}${key}`);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("Banana");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(box).toHaveTextContent("Banana");
  });

  it("scrolls the list to the option, never the page", async () => {
    const scrollPage = vi.fn();
    Element.prototype.scrollIntoView = scrollPage;
    const rect = vi.spyOn(Element.prototype, "getBoundingClientRect");
    // Every option is 40 px high, in a list which shows 100 px
    rect.mockImplementation(function (this: Element) {
      const at = this.id.match(/-list-(\d+)$/);
      return at ? new DOMRect(0, Number(at[1]) * 40, 100, 40) : new DOMRect(0, 0, 100, 100);
    });

    draw({ required: true });
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    const panel = screen.getByRole("listbox").parentElement!;
    panel.style.overflowY = "auto";
    await userEvent.keyboard("{End}");
    expect(panel.scrollTop).toBe(60);
    expect(scrollPage).not.toHaveBeenCalled();

    rect.mockRestore();
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  });

  it("finds an option by its first letters", async () => {
    draw({ required: true });
    await userEvent.tab();
    await userEvent.keyboard("bl");
    expect(active()).toBe("Blueberry");
  });

  it("closes with Escape or Tab without a change", async () => {
    const { box, onChange } = draw();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(box).toHaveFocus();

    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await userEvent.tab();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("button", { name: "after" })).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("closes the list with Escape, not the window around it", async () => {
    const onClose = vi.fn();
    render(
      <ModalWrapper isOpen onClose={onClose}>
        <OptionSelect label="Fruit" options={FRUITS} />
      </ModalWrapper>
    );
    await userEvent.click(await screen.findByRole("combobox"));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("chooses many, and stays open", async () => {
    const { onChange } = draw({ multiple: true });
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(["Apple", "Banana"]);
    expect(screen.getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
    expect(screen.getAllByRole("option", { selected: true })).toHaveLength(2);
  });
});

it("takes its name and its description on the box, not on the hidden select", () => {
  render(
    <OptionSelect
      aria-label="Unit"
      aria-describedby="help"
      aria-invalid
      title="Change the unit"
      options={FRUITS}
    />
  );
  const box = screen.getByRole("combobox", { name: "Unit" });
  expect(box).toHaveAttribute("aria-describedby", "help");
  expect(box).toHaveAttribute("aria-invalid", "true");
  expect(box).toHaveAttribute("title", "Change the unit");
});

it("does nothing while it is disabled", async () => {
  const { box } = draw({ disabled: true });
  await userEvent.click(box);
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(box).toBeDisabled();
});
