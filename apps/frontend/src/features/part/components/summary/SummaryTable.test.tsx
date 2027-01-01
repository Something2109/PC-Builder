import Part, { Products } from "@pc-builder/shared/part";
import { ColumnDef } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { I18nProvider } from "@/i18n/client";
import { clientMessagesOf } from "@/i18n/messages";

import SummaryTable from "./SummaryTable";

const cpuRow: Part.Summary<Products.CPU> = {
  id: "cpu-1",
  part: Products.CPU,
  name: "Ryzen 7 7800X3D",
  slug: "ryzen-7-7800x3d",
  brand: "AMD",
  series: "Ryzen 7",
  image_url: "https://example.com/cpu.png",
  socket: "AM5",
  total_cores: 8,
  total_threads: 16,
  base_frequency: 4.2,
  turbo_frequency: 5.0,
  tdp: 120,
};

describe("SummaryTable", () => {
  it("renders part columns and product-specific summary columns", () => {
    render(<SummaryTable part={Products.CPU} data={[cpuRow]} />);

    expect(screen.getByRole("link", { name: /Ryzen 7 7800X3D/ })).toHaveAttribute(
      "href",
      "/part/cpu/ryzen-7-7800x3d"
    );
    expect(screen.getByRole("columnheader", { name: "Brand" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Series" })).toBeInTheDocument();
    expect(screen.getByText("AMD")).toBeInTheDocument();
    expect(screen.getByText("Ryzen 7")).toBeInTheDocument();
    expect(screen.getByText("AM5")).toBeInTheDocument();
    expect(screen.getByText("4.2 GHz")).toBeInTheDocument();
    expect(screen.getByText("120 W")).toBeInTheDocument();
  });

  it("hides brand and series columns in compact mode", () => {
    render(<SummaryTable part={Products.CPU} data={[cpuRow]} compact />);

    expect(screen.getByRole("columnheader", { name: "Name" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Brand" })).not.toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Series" })).not.toBeInTheDocument();
    expect(screen.getByText("AM5")).toBeInTheDocument();
  });

  it("supports appending extra columns and transforming columns with a function", () => {
    const extra: ColumnDef<Part.Summary<Products.CPU>> = {
      id: "note",
      header: () => "Note",
      cell: () => "In build",
    };

    const { rerender } = render(
      <SummaryTable part={Products.CPU} data={[cpuRow]} columns={[extra]} />
    );
    expect(screen.getByRole("columnheader", { name: "Note" })).toBeInTheDocument();
    expect(screen.getByText("In build")).toBeInTheDocument();

    rerender(
      <SummaryTable
        part={Products.CPU}
        data={[cpuRow]}
        columns={(cols) => [extra, ...cols.filter((c) => c.id === "name")]}
      />
    );
    expect(screen.getByRole("columnheader", { name: "Note" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Name" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Socket" })).not.toBeInTheDocument();
  });

  it("shows the empty table message when there is no data", () => {
    render(<SummaryTable part={Products.CPU} data={[]} />);
    expect(screen.getByText("No records found.")).toBeInTheDocument();
  });

  it("shows the variant count badge only when a row has more than one variant", () => {
    const groupedRam = {
      id: "ram-1",
      part: Products.RAM,
      name: "Trident Z5 32GB DDR5 6000",
      slug: "trident-z5-32gb",
      brand: "G.Skill",
      series: "Trident Z5",
      image_url: "https://example.com/ram.png",
      variants: 3,
    } as Part.Summary<Products.RAM>;
    const singleRam = {
      ...groupedRam,
      id: "ram-2",
      name: "Ripjaws S5 32GB DDR5 6000",
      slug: "ripjaws-s5-32gb",
      variants: 1,
    } as Part.Summary<Products.RAM>;

    const { rerender } = render(
      <SummaryTable part={Products.RAM} data={[groupedRam, singleRam]} />
    );
    expect(screen.getByText("3 codes")).toBeInTheDocument();
    expect(screen.queryByText(/1 code/)).not.toBeInTheDocument();

    rerender(
      <I18nProvider locale="vi" messages={clientMessagesOf("vi")}>
        <SummaryTable part={Products.RAM} data={[groupedRam, singleRam]} />
      </I18nProvider>
    );
    expect(screen.getByText("3 mã")).toBeInTheDocument();
    expect(screen.queryByText(/1 mã/)).not.toBeInTheDocument();
  });
});
