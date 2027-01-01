import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TablePagination } from "./TablePagination";

describe("TablePagination", () => {
  it("renders nothing when total is 0", () => {
    const { container } = render(<TablePagination total={0} page={1} totalPages={1} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("navigates with buttons when getHref is not provided and disables edge controls", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    const { rerender } = render(
      <TablePagination
        total={40}
        page={1}
        totalPages={3}
        entryLabel="builds"
        onPageChange={onPageChange}
      />
    );

    expect(
      screen.getByText(
        (_, el) =>
          el?.tagName === "DIV" &&
          !el.querySelector("div") &&
          el.textContent === "Showing page 1 of 3 (40 total builds)"
      )
    ).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

    expect(screen.queryByRole("button", { name: "Previous page" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-current", "page");

    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);

    await user.click(screen.getByRole("button", { name: "Page 3" }));
    expect(onPageChange).toHaveBeenLastCalledWith(3);

    rerender(<TablePagination total={40} page={3} totalPages={3} onPageChange={onPageChange} />);
    expect(screen.queryByRole("button", { name: "Next page" })).not.toBeInTheDocument();
  });

  it("renders links with hrefs, shows ellipsis for many pages, and handles custom page size", async () => {
    const user = userEvent.setup();
    const onPageSizeChange = vi.fn();

    render(
      <TablePagination
        total={150}
        page={5}
        totalPages={10}
        pageSize={15}
        onPageSizeChange={onPageSizeChange}
        getHref={(p) => `/items?page=${p}`}
      />
    );

    expect(screen.getByRole("link", { name: "Previous page" })).toHaveAttribute(
      "href",
      "/items?page=4"
    );
    expect(screen.getByRole("link", { name: "Page 1" })).toHaveAttribute("href", "/items?page=1");
    expect(screen.getByRole("link", { name: "Page 5" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Page 10" })).toHaveAttribute("href", "/items?page=10");
    expect(screen.getAllByText("...")).toHaveLength(2);

    const select = screen.getByRole("combobox");
    expect(select).toHaveValue("15");
    await user.selectOptions(select, "20");
    expect(onPageSizeChange).toHaveBeenCalledExactlyOnceWith(20);
  });
});
