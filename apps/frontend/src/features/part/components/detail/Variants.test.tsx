import { Products } from "@pc-builder/shared/part";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { I18nProvider } from "@/i18n/client";
import { clientMessagesOf } from "@/i18n/messages";

import { PartVariant, PartVariants } from "./Variants";

const makeVariant = (overrides: Partial<PartVariant> = {}): PartVariant => ({
  id: "v1",
  slug: "gskill-a",
  code_name: "F5-6000J3038F16GX2-TZ5RK",
  latency: [30, 38, 38, 96],
  voltage: 1.35,
  price: 3490000,
  ...overrides,
});

describe("PartVariants", () => {
  it("renders nothing when variants are missing, empty, or have only one item", () => {
    const { container: none } = render(<PartVariants part={Products.RAM} currentId="v1" />);
    expect(none).toBeEmptyDOMElement();

    const { container: empty } = render(
      <PartVariants part={Products.RAM} currentId="v1" variants={[]} />
    );
    expect(empty).toBeEmptyDOMElement();

    const { container: single } = render(
      <PartVariants part={Products.RAM} currentId="v1" variants={[makeVariant()]} />
    );
    expect(single).toBeEmptyDOMElement();
  });

  it("shows code, timing, voltage, and price, marking the current row and linking others", () => {
    const variants: PartVariant[] = [
      makeVariant({
        id: "v1",
        slug: "gskill-a",
        code_name: "F5-6000J3038F16GX2-TZ5RK",
        latency: [30, 38, 38, 96],
        voltage: 1.35,
        price: 3490000,
      }),
      makeVariant({
        id: "v2",
        slug: "gskill-b",
        code_name: "F5-6000J3636F16GX2-TZ5RK",
        latency: [36, 36, 36, 96],
        voltage: 1.4,
        price: null,
      }),
    ];

    render(<PartVariants part={Products.RAM} currentId="v1" variants={variants} />);

    expect(screen.getByRole("heading", { name: "Variants" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Code Name" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Latency" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Voltage" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Price" })).toBeInTheDocument();

    const currentRow = screen.getByRole("row", { current: "page" });
    expect(currentRow).toHaveAttribute("aria-current", "page");
    expect(within(currentRow).getByText(/F5-6000J3038F16GX2-TZ5RK/)).toBeInTheDocument();
    expect(within(currentRow).queryByRole("link")).not.toBeInTheDocument();
    expect(within(currentRow).getByText("30-38-38-96")).toBeInTheDocument();
    expect(within(currentRow).getByText("1.35 V")).toBeInTheDocument();
    expect(within(currentRow).getByText("3.490.000 ₫")).toBeInTheDocument();

    const otherLink = screen.getByRole("link", { name: "F5-6000J3636F16GX2-TZ5RK" });
    expect(otherLink).toHaveAttribute("href", "/part/ram/gskill-b");
    expect(screen.getByText("36-36-36-96")).toBeInTheDocument();
    expect(screen.getByText("1.4 V")).toBeInTheDocument();
    expect(screen.getByText("No price")).toBeInTheDocument();
  });

  it("hides the latency column when every variant shares the same timing", () => {
    const variants: PartVariant[] = [
      makeVariant({ id: "v1", voltage: 1.35 }),
      makeVariant({ id: "v2", slug: "gskill-b", code_name: "CODE-B", voltage: 1.4 }),
    ];

    render(<PartVariants part={Products.RAM} currentId="v1" variants={variants} />);

    expect(screen.queryByRole("columnheader", { name: "Latency" })).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Voltage" })).toBeInTheDocument();
  });

  it("hides the voltage column when every variant shares the same voltage", () => {
    const variants: PartVariant[] = [
      makeVariant({ id: "v1", latency: [30, 38, 38, 96] }),
      makeVariant({
        id: "v2",
        slug: "gskill-b",
        code_name: "CODE-B",
        latency: [36, 36, 36, 96],
      }),
    ];

    render(<PartVariants part={Products.RAM} currentId="v1" variants={variants} />);

    expect(screen.getByRole("columnheader", { name: "Latency" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Voltage" })).not.toBeInTheDocument();
  });

  it("hides both latency and voltage when both are missing or identical", () => {
    const variants: PartVariant[] = [
      makeVariant({ id: "v1", latency: null, voltage: null }),
      makeVariant({
        id: "v2",
        slug: "gskill-b",
        code_name: "CODE-B",
        latency: null,
        voltage: null,
      }),
    ];

    render(<PartVariants part={Products.RAM} currentId="v1" variants={variants} />);

    expect(screen.queryByRole("columnheader", { name: "Latency" })).not.toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Voltage" })).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Code Name" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Price" })).toBeInTheDocument();
  });

  it("shows a dash when only some variants lack latency or voltage", () => {
    const variants: PartVariant[] = [
      makeVariant({ id: "v1", latency: [30, 38, 38, 96], voltage: 1.35 }),
      makeVariant({
        id: "v2",
        slug: "gskill-b",
        code_name: "CODE-B",
        latency: null,
        voltage: null,
      }),
    ];

    render(<PartVariants part={Products.RAM} currentId="v1" variants={variants} />);

    expect(screen.getByRole("columnheader", { name: "Latency" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Voltage" })).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(2);
  });

  it("renders Vietnamese headings and labels", () => {
    const variants: PartVariant[] = [
      makeVariant({ id: "v1", latency: [30, 38, 38, 96], voltage: 1.35 }),
      makeVariant({
        id: "v2",
        slug: "gskill-b",
        code_name: "CODE-B",
        latency: [36, 36, 36, 96],
        voltage: 1.4,
        price: null,
      }),
    ];

    render(
      <I18nProvider locale="vi" messages={clientMessagesOf("vi")}>
        <PartVariants part={Products.RAM} currentId="v1" variants={variants} />
      </I18nProvider>
    );

    expect(screen.getByRole("heading", { name: "Các mã sản phẩm" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Mã sản phẩm" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Độ trễ" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Điện áp" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Giá" })).toBeInTheDocument();
    expect(screen.getByText(/Đang xem/)).toBeInTheDocument();
    expect(screen.getByText("Chưa có giá")).toBeInTheDocument();
  });
});
