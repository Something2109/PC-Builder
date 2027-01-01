import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ToggleButton, Toggler } from "./Toggle";

describe("Toggler", () => {
  it("opens children on click and removes them again", async () => {
    const user = userEvent.setup();

    render(
      <Toggler label="Add price filter">
        <p>Price inputs</p>
      </Toggler>
    );

    expect(screen.queryByText("Price inputs")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add price filter" }));
    expect(screen.getByText("Price inputs")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove Filter" }));
    expect(screen.queryByText("Price inputs")).not.toBeInTheDocument();
  });

  it("uses the default Add label and honors defaultToggle", () => {
    const { unmount } = render(
      <Toggler>
        <p>Filter body</p>
      </Toggler>
    );
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();

    unmount();
    render(
      <Toggler defaultToggle>
        <p>Filter body</p>
      </Toggler>
    );
    expect(screen.getByText("Filter body")).toBeInTheDocument();
  });
});

describe("ToggleButton", () => {
  it("toggles children visibility and swaps its label with Close", async () => {
    const user = userEvent.setup();

    render(
      <ToggleButton label="Show details">
        <p>Extra details</p>
      </ToggleButton>
    );

    expect(screen.queryByText("Extra details")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show details" }));
    expect(screen.getByText("Extra details")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByText("Extra details")).not.toBeInTheDocument();
  });

  it("starts open when defaultToggle is true", () => {
    render(
      <ToggleButton label="Open" defaultToggle>
        <p>Already visible</p>
      </ToggleButton>
    );

    expect(screen.getByText("Already visible")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});
