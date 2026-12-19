import { Test, TestingModule } from "@nestjs/testing";
import { BuildService } from "./build.service";
import { LIST_INTERFACE } from "src/part/interface/database.interface";
import { PARSE_INTERFACE } from "src/part/interface/part.interface";
import { Infos, Products } from "@pc-builder/shared/part";

describe("BuildService", () => {
  let service: BuildService;
  let parseService: any;
  let partDatabase: any;

  beforeEach(async () => {
    parseService = {
      summary: jest.fn((item, product) => ({ id: item.id, name: item.name, product })),
      options: jest.fn((params, product) => ({ part: { id: params.id }, page: 1, limit: 10 })),
    };

    partDatabase = {
      list: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BuildService,
        {
          provide: PARSE_INTERFACE,
          useValue: parseService,
        },
        {
          provide: LIST_INTERFACE,
          useValue: partDatabase,
        },
      ],
    }).compile();

    service = module.get<BuildService>(BuildService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("getPartDetails", () => {
    it("should fetch details for parts in the build and return them", async () => {
      const buildList = {
        [Products.CPU]: "cpu-123",
        [Products.GRAPHIC_CARD]: ["gpu-456"],
      };

      // Mock database calls
      partDatabase.list.mockImplementation((options: any) => {
        const ids = options.part.id;
        if (ids.includes("cpu-123")) {
          return Promise.resolve({
            list: [{ id: "cpu-123", part: Products.CPU, name: "Intel Core i7" }],
            total: 1,
          });
        }
        if (ids.includes("gpu-456")) {
          return Promise.resolve({
            list: [{ id: "gpu-456", part: Products.GRAPHIC_CARD, name: "Nvidia RTX 4070" }],
            total: 1,
          });
        }
        return Promise.resolve({ list: [], total: 0 });
      });

      const result = await service.getPartDetails(buildList);

      expect(partDatabase.list).toHaveBeenCalledTimes(2);
      expect(parseService.summary).toHaveBeenCalledTimes(2);
      expect(result).toEqual({
        [Products.CPU]: { id: "cpu-123", name: "Intel Core i7", product: Products.CPU },
        [Products.GRAPHIC_CARD]: [
          { id: "gpu-456", name: "Nvidia RTX 4070", product: Products.GRAPHIC_CARD },
        ],
      });
    });
  });

  describe("validate", () => {
    const parts: Record<string, any> = {
      "cpu-1": { id: "cpu-1", part: Products.CPU, [Infos.CPU_SPEC]: { socket: "LGA1700" } },
      "mobo-1": {
        id: "mobo-1",
        part: Products.MAIN,
        [Infos.MAIN_SPEC]: {
          socket: "AM4",
          ram_interface: "DDR5",
          ram_form_factor: "DIMM",
          ram_slot: 2,
        },
      },
      "ram-ok": {
        id: "ram-ok",
        part: Products.RAM,
        [Infos.RAM_SPEC]: { interface: "DDR5", form_factor: "DIMM", kit: 2 },
      },
      "ram-ddr4": {
        id: "ram-ddr4",
        part: Products.RAM,
        [Infos.RAM_SPEC]: { interface: "DDR4", form_factor: "DIMM", kit: 2 },
      },
    };

    beforeEach(() => {
      partDatabase.list.mockImplementation((options: any) =>
        Promise.resolve({
          list: (options.part.id as string[]).map((id) => parts[id]).filter(Boolean),
          total: 0,
        })
      );
    });

    it("reports a rule level incompatibility as failed", async () => {
      const result = await service.validate({
        [Products.CPU]: "cpu-1",
        [Products.MAIN]: "mobo-1",
      });

      expect(result.rules["CPU Mainboard Socket Compatibility Rule"]).toEqual(
        expect.objectContaining({ status: "failed", error: expect.stringContaining("LGA1700") })
      );
      expect(result.products).toHaveProperty(Products.RAM);
    });

    it("reports per part incompatibilities as failed with the part ids", async () => {
      const result = await service.validate({
        [Products.MAIN]: "mobo-1",
        [Products.RAM]: ["ram-ok", "ram-ddr4"],
      });

      const ram = result.rules["RAM Compatibility Rule"];
      expect(ram.status).toBe("failed");
      expect(ram.incompatible["ram-ddr4"]).toEqual([expect.stringContaining("DDR4")]);
      expect(ram.incompatible["ram-ok"]).toBeUndefined();
      // 4 sticks in 2 slots: reported on the mainboard.
      expect(ram.incompatible["mobo-1"]).toEqual([expect.stringContaining("exceed")]);
    });

    it("marks a passing rule as passed", async () => {
      const result = await service.validate({
        [Products.MAIN]: "mobo-1",
        [Products.RAM]: ["ram-ok"],
      });

      expect(result.rules["RAM Compatibility Rule"]).toEqual({
        status: "passed",
        incompatible: {},
        missing: {},
      });
    });

    it("marks a rule with missing information as incomplete", async () => {
      parts["ram-nokit"] = {
        id: "ram-nokit",
        part: Products.RAM,
        [Infos.RAM_SPEC]: { interface: "DDR5", form_factor: "DIMM" },
      };

      const result = await service.validate({
        [Products.MAIN]: "mobo-1",
        [Products.RAM]: ["ram-nokit"],
      });

      const ram = result.rules["RAM Compatibility Rule"];
      expect(ram.status).toBe("incomplete");
      expect(ram.missing["ram-nokit"]).toEqual(["RAM kit is not specified."]);
    });
  });

  describe("duplicated ids", () => {
    it("keeps duplicated parts (e.g. two identical RAM kits)", async () => {
      partDatabase.list.mockResolvedValue({
        list: [{ id: "ram-1", part: Products.RAM, name: "Kit" }],
        total: 1,
      });

      const result = await service.getPartDetails({ [Products.RAM]: ["ram-1", "ram-1"] });

      expect(partDatabase.list).toHaveBeenCalledWith(
        expect.objectContaining({ part: { id: ["ram-1"] }, limit: 1 }),
        expect.anything()
      );
      expect(result[Products.RAM]).toHaveLength(2);
    });
  });

  describe("getSuitablePart filter merging", () => {
    const cpu = { id: "cpu-1", part: Products.CPU, [Infos.CPU_SPEC]: { socket: "LGA1700" } };
    const cooler = {
      id: "cooler-1",
      part: Products.COOLER,
      [Infos.CPU_BLOCK_SOCKET]: [{ socket: "AM4" }, { socket: "LGA1700" }],
    };

    beforeEach(() => {
      partDatabase.list.mockImplementation((options: any) => {
        const ids: string[] | undefined = options.part?.id;
        if (ids) {
          return Promise.resolve({
            list: [cpu, cooler].filter((item) => ids.includes(item.id)),
            total: 1,
          });
        }
        return Promise.resolve({ list: [], total: 0 });
      });
    });

    const lastListOptions = () => partDatabase.list.mock.calls.at(-1)[0];

    it("intersects constraints from several rules instead of overwriting them", async () => {
      parseService.options.mockReturnValue({ page: 1, limit: 10 });

      await service.getSuitablePart(
        Products.MAIN,
        { [Products.CPU]: "cpu-1", [Products.COOLER]: "cooler-1" },
        {}
      );

      expect(lastListOptions()[Infos.MAIN_SPEC].socket).toEqual(["LGA1700"]);
    });

    it("keeps the user's own filters on the same info", async () => {
      parseService.options.mockReturnValue({
        page: 1,
        limit: 10,
        [Infos.MAIN_SPEC]: { form_factor: ["ATX"] },
      });

      await service.getSuitablePart(Products.MAIN, { [Products.CPU]: "cpu-1" }, {});

      expect(lastListOptions()[Infos.MAIN_SPEC]).toEqual({
        form_factor: ["ATX"],
        socket: ["LGA1700"],
      });
    });

    it("returns an empty list when the user's filter contradicts the build", async () => {
      parseService.options.mockReturnValue({
        page: 1,
        limit: 10,
        [Infos.MAIN_SPEC]: { socket: ["AM5"] },
      });

      const result = await service.getSuitablePart(Products.MAIN, { [Products.CPU]: "cpu-1" }, {});

      expect(result).toEqual({ list: [], total: 0 });
    });
  });

  describe("getSuitablePart", () => {
    it("should filter and retrieve list of suitable parts for a product category", async () => {
      const buildList = {
        [Products.CPU]: "cpu-1",
      };
      const params = { page: "1", limit: "10" };

      // Mock DB list for build details fetching
      partDatabase.list.mockImplementation((options: any) => {
        if (options.part?.id?.includes("cpu-1")) {
          return Promise.resolve({
            list: [
              {
                id: "cpu-1",
                part: Products.CPU,
                core: { socket: "LGA1700" },
              },
            ],
            total: 1,
          });
        }
        // DB list for target product search
        return Promise.resolve({
          list: [{ id: "mobo-1", part: Products.MAIN, name: "ASUS Prime" }],
          total: 1,
        });
      });

      const result = await service.getSuitablePart(Products.MAIN, buildList, params);

      expect(partDatabase.list).toHaveBeenCalledTimes(2);
      expect(result.list).toEqual([{ id: "mobo-1", name: "ASUS Prime", product: Products.MAIN }]);
      expect(result.total).toBe(1);
    });
  });
});
