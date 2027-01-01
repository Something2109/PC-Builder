import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import BuildBudget from "./BuildBudget";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("BuildBudget", () => {
  it("reads an existing budget from localStorage on mount", () => {
    localStorage.setItem("pc-builder:budget", "15000000");

    render(<BuildBudget total={12000000} />);

    expect(screen.getByLabelText("Budget (₫)")).toHaveValue(15000000);
    expect(screen.getByText("3.000.000 ₫ left")).toBeInTheDocument();
  });

  it("hides the comparison when the budget is empty, zero, or total is unknown", () => {
    const { rerender } = render(<BuildBudget total={1000000} />);
    expect(screen.queryByText(/left|over the budget/)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Budget (₫)"), { target: { value: "0" } });
    expect(screen.queryByText(/left|over the budget/)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Budget (₫)"), { target: { value: "5000000" } });
    rerender(<BuildBudget total={undefined} />);
    expect(screen.queryByText(/left|over the budget/)).not.toBeInTheDocument();
  });

  it("updates when another tab changes the stored budget", () => {
    render(<BuildBudget total={2000000} />);

    act(() => {
      localStorage.setItem("pc-builder:budget", "3500000");
      window.dispatchEvent(new StorageEvent("storage", { key: "pc-builder:budget" }));
    });

    expect(screen.getByLabelText("Budget (₫)")).toHaveValue(3500000);
    expect(screen.getByText("1.500.000 ₫ left")).toBeInTheDocument();
  });

  it("keeps the budget in memory when localStorage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    render(<BuildBudget total={1000000} />);
    const input = screen.getByLabelText("Budget (₫)");

    fireEvent.change(input, { target: { value: "4000000" } });
    expect(input).toHaveValue(4000000);
    expect(screen.getByText("3.000.000 ₫ left")).toBeInTheDocument();

    // Clear in-memory fallback so later tests start empty.
    fireEvent.change(input, { target: { value: "" } });
  });
});
