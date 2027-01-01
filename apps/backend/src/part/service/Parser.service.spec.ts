import { Infos, Products } from "@pc-builder/shared/part";
import * as Mapping from "@pc-builder/shared/part/mapping";

import { ParseService } from "./Parser.service";

describe("ParseService", () => {
  const parser = new ParseService();

  describe("options", () => {
    it("uses the default page options", () => {
      expect(parser.options({})).toMatchObject({ page: 1, limit: 50 });
    });

    it("parses the page options and the search", () => {
      expect(
        parser.options({ page: "3", limit: "20", q: "ryzen", filter_q: ["am", "x"] })
      ).toMatchObject({
        page: 3,
        limit: 20,
        q: "ryzen",
        filter_q: "am",
      });
    });

    it("falls back to the defaults for invalid page options", () => {
      expect(parser.options({ page: "-1", limit: "abc" })).toMatchObject({ page: 1, limit: 50 });
    });

    it("parses the limits of the price, and drops the invalid ones", () => {
      expect(parser.options({ price_min: "1000000", price_max: ["2500000", "1"] })).toMatchObject({
        price_min: 1000000,
        price_max: 2500000,
      });

      for (const price_max of ["", " ", "-5", "abc", "Infinity", "1 OR 1=1"]) {
        expect(parser.options({ price_max })).not.toHaveProperty("price_max");
      }
    });

    it("parses group=true only when explicitly enabled", () => {
      expect(parser.options({ group: "true" }, Products.RAM).group).toBe(true);
      expect(parser.options({ group: [" TRUE ", "false"] }, Products.RAM).group).toBe(true);

      for (const group of ["false", "1", "0", "", "yes"]) {
        expect(parser.options({ group }, Products.RAM)).not.toHaveProperty("group");
      }
      expect(parser.options({}, Products.RAM)).not.toHaveProperty("group");
    });

    it("forces the product of the route", () => {
      expect(parser.options({ part: "gpu" }, Products.CPU).part).toEqual({ part: [Products.CPU] });
    });

    it("keeps only the numeric brand and series ids", () => {
      const { part } = parser.options({ brand: ["1", "abc", "3"], series: "7" });

      expect(part).toEqual({ brand: [1, 3], series: [7] });
    });

    it("maps the product filters to their information", () => {
      const options = parser.options(
        { socket: ["AM5", "LGA1700"], total_cores: ["8", "16"] },
        Products.CPU
      );

      expect(options[Infos.CPU_SPEC]).toEqual({
        socket: ["AM5", "LGA1700"],
        total_cores: [8, 16],
      });
    });

    it("reads a single number filter value as an upper bound", () => {
      const options = parser.options({ total_cores: "8" }, Products.CPU);

      expect(options[Infos.CPU_SPEC]).toEqual({ total_cores: [0, 8] });
    });

    it("ignores the empty filters", () => {
      const options = parser.options({ socket: [] as string[] }, Products.CPU);

      expect(options).not.toHaveProperty(Infos.CPU_SPEC);
    });

    it("drops the filter values that are not valid", () => {
      const options = parser.options({ total_cores: ["many", "8"] }, Products.CPU);

      expect(options[Infos.CPU_SPEC]).toEqual({ total_cores: [0, 8] });
    });
  });

  describe("summary", () => {
    it("keeps the basic attributes and maps the product information", () => {
      const summary = parser.summary(
        {
          id: "cpu-1",
          name: "Ryzen 7 7700X",
          part: Products.CPU,
          [Infos.CPU_SPEC]: { socket: "AM5", total_cores: 8, total_threads: 16 },
        } as never,
        Products.CPU
      );

      expect(summary).toMatchObject({
        id: "cpu-1",
        name: "Ryzen 7 7700X",
        socket: "AM5",
        total_cores: 8,
        total_threads: 16,
      });
    });

    it("maps one-to-many information to a value list", () => {
      const summary = parser.summary(
        {
          id: "case-1",
          name: "H5 Flow",
          part: Products.CASE,
          [Infos.CASE_MAIN]: [{ form_factor: "ATX" }, { form_factor: "mATX" }],
        } as never,
        Products.CASE
      ) as Record<string, unknown>;

      const [attribute] = Object.entries(Mapping.ProductToInfo[Products.CASE]).find(
        ([, [info]]) => info === Infos.CASE_MAIN
      )!;
      expect(summary[attribute]).toEqual(["ATX", "mATX"]);
    });

    it("lists a value shared by several rows once", () => {
      const summary = parser.summary(
        {
          id: "case-1",
          name: "A21",
          part: Products.CASE,
          [Infos.CASE_RADIATOR]: [
            { case_side: "Front", form_factor: "120" },
            { case_side: "Front", form_factor: "240" },
            { case_side: "Top", form_factor: "120" },
          ],
        } as never,
        Products.CASE
      );

      expect(summary).toMatchObject({ radiator_support: ["120", "240"] });
    });

    it("leaves out the missing information", () => {
      const summary = parser.summary(
        { id: "cpu-1", name: "CPU", part: Products.CPU } as never,
        Products.CPU
      );

      expect(summary).not.toHaveProperty("socket");
      expect(summary).not.toHaveProperty("variants");
      expect(summary).not.toHaveProperty("price");
    });

    it("keeps group variants count and price (including null) when present", () => {
      const withPrice = parser.summary(
        {
          id: "ram-1",
          name: "G.Skill Trident Z5 32GB DDR5-6000 CL36",
          part: Products.RAM,
          variants: 3,
          price: 2500000,
          [Infos.RAM_SPEC]: { speed: 6000, capacity: 32 },
        } as never,
        Products.RAM
      );
      expect(withPrice).toMatchObject({ variants: 3, price: 2500000, speed: 6000, capacity: 32 });

      const withoutPrice = parser.summary(
        {
          id: "ram-2",
          name: "G.Skill Ripjaws S5 32GB DDR5-5600 CL28",
          part: Products.RAM,
          variants: 1,
          price: null,
        } as never,
        Products.RAM
      );
      expect(withoutPrice).toMatchObject({ variants: 1, price: null });
    });
  });

  describe("attributes", () => {
    it("selects the basic attributes and every information of the product", () => {
      const attributes = parser.attributes([], Products.CPU);

      expect(attributes.part).toEqual(expect.arrayContaining(["brand", "series"]));
      expect(attributes[Infos.CPU_SPEC]).toContain("socket");
    });

    it("selects only the requested attributes", () => {
      const attributes = parser.attributes(["socket"], Products.CPU);

      expect(attributes.part).toEqual([]);
      expect(attributes[Infos.CPU_SPEC]).toEqual(["socket"]);
      expect(attributes[Infos.CPU_PERF]).toEqual([]);
    });

    it("ignores unknown attributes", () => {
      expect(() => parser.attributes(["unknown"], Products.CPU)).not.toThrow();
    });
  });

  describe("filter", () => {
    it("maps the information filter back to the product attributes", () => {
      const filter = parser.filter(
        {
          part: { brand: [{ id: 1, name: "AMD" }] },
          [Infos.CPU_SPEC]: { socket: ["AM5"], total_cores: [4, 16] },
        } as never,
        Products.CPU
      );

      expect(filter).toMatchObject({
        brand: [{ id: 1, name: "AMD" }],
        socket: ["AM5"],
        total_cores: [4, 16],
      });
    });

    it("keeps only the requested attribute", () => {
      const filter = parser.filter(
        { part: { brand: [] }, [Infos.CPU_SPEC]: { socket: ["AM5"] } } as never,
        Products.CPU,
        "socket"
      );

      expect(filter).toEqual({ socket: ["AM5"] });
    });
  });
});
