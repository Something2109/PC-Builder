import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import ModalWrapper from "../Modal/ModalWrapper";
import { MultiSelect, MultiSelectOption, MultiSelectProps } from "./MultiSelect";

const OPTIONS: MultiSelectOption[] = [
  { value: "airflow", label: "airflow", count: 5 },
  { value: "amd", label: "amd", count: 3 },
  { value: "bios", label: "bios", count: 1 },
];

function draw(props: Partial<MultiSelectProps> = {}) {
  const onChange = vi.fn();
  const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
  render(
    <form onSubmit={onSubmit}>
      <MultiSelect label="Tag" options={OPTIONS} value={[]} onChange={onChange} {...props} />
      <button type="submit">after</button>
    </form>
  );
  return { box: screen.getByRole("combobox", { name: "Tag" }), onChange, onSubmit };
}

function Stateful(props: Partial<MultiSelectProps>) {
  const [value, setValue] = useState<string[]>(props.value ?? []);
  return (
    <MultiSelect
      label="Tag"
      options={OPTIONS}
      {...props}
      value={value}
      onChange={(next) => {
        setValue(next);
        props.onChange?.(next);
      }}
    />
  );
}

const active = () => {
  const id = screen.getByRole("combobox").getAttribute("aria-activedescendant");
  return id ? document.getElementById(id)?.textContent : null;
};

describe("MultiSelect", () => {
  it("opens a labelled multi-selectable listbox and keeps selected items marked", async () => {
    const onOpen = vi.fn();
    const { box } = draw({ value: ["amd"], onOpen });

    expect(box).toHaveAttribute("aria-expanded", "false");
    expect(onOpen).not.toHaveBeenCalled();

    await userEvent.click(box);

    expect(onOpen).toHaveBeenCalledOnce();
    expect(box).toHaveAttribute("aria-expanded", "true");
    const list = screen.getByRole("listbox", { name: "Tag" });
    expect(list).toHaveAttribute("aria-multiselectable", "true");
    expect(box).toHaveAttribute("aria-controls", list.id);
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent("amd3");
  });

  it("toggles options with click while keeping focus in the box, and removes chips", async () => {
    const onChange = vi.fn();
    render(<Stateful value={["amd"]} onChange={onChange} />);
    const box = screen.getByRole("combobox", { name: "Tag" });

    await userEvent.click(box);
    await userEvent.click(screen.getByRole("option", { name: /airflow/ }));
    expect(onChange).toHaveBeenLastCalledWith(["amd", "airflow"]);
    expect(box).toHaveFocus();

    await userEvent.click(screen.getByRole("option", { name: /airflow/ }));
    expect(onChange).toHaveBeenLastCalledWith(["amd"]);

    await userEvent.click(screen.getByRole("button", { name: "Remove amd" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("moves with arrows, Home and End, and toggles with Enter without submitting", async () => {
    const { onChange, onSubmit } = draw();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    expect(active()).toContain("airflow");
    await userEvent.keyboard("{End}");
    expect(active()).toContain("bios");
    await userEvent.keyboard("{ArrowUp}");
    expect(active()).toContain("amd");
    await userEvent.keyboard("{Home}");
    expect(active()).toContain("airflow");
    await userEvent.keyboard("{Enter}");

    expect(onChange).toHaveBeenCalledExactlyOnceWith(["airflow"]);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("adds a normalized new value on Enter without submitting the form", async () => {
    const normalize = (text: string) =>
      text.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
    const onChange = vi.fn();
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    const onSearch = vi.fn();

    render(
      <form onSubmit={onSubmit}>
        <Stateful allowNew normalize={normalize} onChange={onChange} onSearch={onSearch} />
      </form>
    );

    const box = screen.getByRole("combobox", { name: "Tag" });
    await userEvent.type(box, "  PC   Build  {Enter}");

    expect(onChange).toHaveBeenLastCalledWith(["pc build"]);
    expect(box).toHaveValue("");
    expect(onSearch).toHaveBeenLastCalledWith("");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("does not duplicate an existing normalized value or exceed max / maxLength", async () => {
    const normalize = (text: string) => text.trim().toLowerCase();
    const onChange = vi.fn();
    const { rerender } = render(
      <MultiSelect
        label="Tag"
        options={OPTIONS}
        value={["airflow"]}
        onChange={onChange}
        allowNew
        normalize={normalize}
        max={2}
        maxLength={5}
        tooLongMessage="Too long"
        maxReachedMessage="Limit reached"
      />
    );
    const box = screen.getByRole("combobox", { name: "Tag" });

    await userEvent.type(box, "AIRFLOW{Enter}");
    expect(onChange).not.toHaveBeenCalled();

    await userEvent.type(box, "abcdef{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("Too long");
    expect(onChange).not.toHaveBeenCalled();

    await userEvent.clear(box);
    rerender(
      <MultiSelect
        label="Tag"
        options={OPTIONS}
        value={["airflow", "amd"]}
        onChange={onChange}
        allowNew
        normalize={normalize}
        max={2}
        maxLength={5}
        tooLongMessage="Too long"
        maxReachedMessage="Limit reached"
      />
    );
    await userEvent.click(box);
    expect(screen.getByRole("status")).toHaveTextContent("Limit reached");
    await userEvent.click(screen.getByRole("option", { name: /bios/ }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("closes only the list on Escape, and moves on with Tab", async () => {
    const onModalClose = vi.fn();
    render(
      <ModalWrapper isOpen onClose={onModalClose}>
        <MultiSelect label="Tag" options={OPTIONS} value={[]} onChange={vi.fn()} />
        <button type="button">after</button>
      </ModalWrapper>
    );

    const box = await screen.findByRole("combobox", { name: "Tag" });
    await userEvent.click(box);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onModalClose).not.toHaveBeenCalled();
    expect(box).toHaveFocus();

    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await userEvent.tab();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("button", { name: "after" })).toHaveFocus();
  });

  it("closes when focus moves elsewhere", async () => {
    const { box } = draw();
    await userEvent.click(box);
    act(() => screen.getByRole("button", { name: "after" }).focus());
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("calls onSearch only after typing, and removes the last chip on empty Backspace", async () => {
    const onSearch = vi.fn();
    const { box, onChange } = draw({ value: ["airflow", "amd"], onSearch });

    await userEvent.type(box, "b");
    expect(onSearch).toHaveBeenCalledWith("b");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("option", { name: /bios/ })).toBeInTheDocument();

    await userEvent.keyboard("{Backspace}{Backspace}");
    expect(onChange).toHaveBeenCalledWith(["airflow"]);
  });

  it("shows emptyMessage when no options match", async () => {
    const { box } = draw({ options: [], emptyMessage: "No tags yet" });
    await userEvent.click(box);
    expect(screen.getByRole("status")).toHaveTextContent("No tags yet");
  });
});
