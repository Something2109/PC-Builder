import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Contents, FoldedContents } from "./Contents";

const sections = [
  { id: "intro", title: "Introduction", depth: 0 },
  { id: "sockets", title: "Sockets", depth: 1 },
];

describe("Contents", () => {
  it("renders the Table of Contents heading and anchor links", () => {
    render(<Contents sections={sections} activeId="intro" />);

    expect(screen.getByRole("heading", { name: "Table of Contents" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Introduction" })).toHaveAttribute("href", "#intro");
    expect(screen.getByRole("link", { name: "Sockets" })).toHaveAttribute("href", "#sockets");
  });
});

describe("FoldedContents", () => {
  it("closes the details panel after following a section link", async () => {
    const user = userEvent.setup();
    const { container } = render(<FoldedContents sections={sections} activeId="sockets" />);

    const details = container.querySelector("details")!;
    const summary = container.querySelector("summary")!;

    await user.click(summary);
    expect(details.open).toBe(true);

    const link = screen.getByRole("link", { name: "Introduction" });
    link.addEventListener("click", (e) => e.preventDefault());
    await user.click(link);

    expect(details.open).toBe(false);
  });
});
