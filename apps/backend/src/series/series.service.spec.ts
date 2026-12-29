import { BadRequestException, NotFoundException } from "@nestjs/common";

import BrandModel from "@/models/parts/Brand.entity";
import SeriesModel from "@/models/parts/Series.entity";

import { SeriesService } from "./series.service";

describe("SeriesService", () => {
  const seriesModel = {
    findAll: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
  };
  const brandModel = {
    findByPk: jest.fn(),
  };
  let service: SeriesService;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new SeriesService(
      seriesModel as unknown as typeof SeriesModel,
      brandModel as unknown as typeof BrandModel
    );
  });

  describe("list", () => {
    it("queries with pagination, brand filter, and a valid sort field defaulting to asc", async () => {
      seriesModel.findAll.mockResolvedValue([{ id: 1, name: "Ryzen 5000", brandId: 1 }]);

      const result = await service.list({ page: 2, limit: 10, sort_key: "name" }, 1);

      expect(result).toEqual([{ id: 1, name: "Ryzen 5000", brandId: 1 }]);
      expect(seriesModel.findAll).toHaveBeenCalledWith({
        where: { brandId: 1 },
        include: [{ model: brandModel, attributes: ["name"] }],
        offset: 10,
        limit: 10,
        order: [["name", "asc"]],
      });
    });

    it("omits brandId filter and order when brandId is absent or sort_key is not allowed", async () => {
      seriesModel.findAll.mockResolvedValue([]);

      await service.list({ page: 1, limit: 25, sort_key: "createdAt", sort_order: "desc" });

      expect(seriesModel.findAll).toHaveBeenCalledWith({
        where: {},
        include: [{ model: brandModel, attributes: ["name"] }],
        offset: 0,
        limit: 25,
        order: undefined,
      });
    });

    it("respects explicit sort_order for valid sort fields", async () => {
      seriesModel.findAll.mockResolvedValue([]);

      await service.list({ page: 1, limit: 5, sort_key: "brandId", sort_order: "desc" });

      expect(seriesModel.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ order: [["brandId", "desc"]] })
      );
    });
  });

  describe("get", () => {
    it("returns the series with its brand name when found", async () => {
      const record = { id: 10, name: "Ryzen 7000", brandId: 1 };
      seriesModel.findByPk.mockResolvedValue(record);

      await expect(service.get(10)).resolves.toBe(record);
      expect(seriesModel.findByPk).toHaveBeenCalledWith(10, {
        include: [{ model: brandModel, attributes: ["name"] }],
      });
    });

    it("throws NotFoundException when the series does not exist", async () => {
      seriesModel.findByPk.mockResolvedValue(null);

      await expect(service.get(999)).rejects.toThrow(
        new NotFoundException("Series with ID 999 not found")
      );
    });
  });

  describe("create", () => {
    it("creates a series when the brand exists", async () => {
      const dto = { name: "Ryzen 9000", brandId: 1 };
      const created = { id: 20, ...dto };
      brandModel.findByPk.mockResolvedValue({ id: 1, name: "AMD" });
      seriesModel.create.mockResolvedValue(created);

      await expect(service.create(dto)).resolves.toBe(created);
      expect(seriesModel.create).toHaveBeenCalledWith(dto);
    });

    it("throws NotFoundException when the brand does not exist", async () => {
      brandModel.findByPk.mockResolvedValue(null);

      await expect(service.create({ name: "Ryzen", brandId: 42 })).rejects.toThrow(
        new NotFoundException("Brand with ID 42 not found")
      );
      expect(seriesModel.create).not.toHaveBeenCalled();
    });

    it("wraps creation errors in BadRequestException", async () => {
      brandModel.findByPk.mockResolvedValue({ id: 1, name: "AMD" });
      seriesModel.create.mockRejectedValue(new Error("duplicate series"));

      await expect(service.create({ name: "Ryzen", brandId: 1 })).rejects.toThrow(
        new BadRequestException("duplicate series")
      );
    });
  });

  describe("update", () => {
    it("updates without re-checking the brand when brandId is omitted", async () => {
      const record = { id: 10, name: "Old", brandId: 1, update: jest.fn().mockResolvedValue(true) };
      seriesModel.findByPk.mockResolvedValue(record);

      await expect(service.update(10, { name: "New" })).resolves.toBe(record);
      expect(brandModel.findByPk).not.toHaveBeenCalled();
      expect(record.update).toHaveBeenCalledWith({ name: "New" });
    });

    it("validates the new brand when brandId is provided", async () => {
      const record = { id: 10, name: "Old", brandId: 1, update: jest.fn() };
      seriesModel.findByPk.mockResolvedValue(record);
      brandModel.findByPk.mockResolvedValue(null);

      await expect(service.update(10, { brandId: 99 })).rejects.toThrow(
        new NotFoundException("Brand with ID 99 not found")
      );
      expect(record.update).not.toHaveBeenCalled();
    });

    it("throws NotFoundException when the series does not exist", async () => {
      seriesModel.findByPk.mockResolvedValue(null);

      await expect(service.update(10, { name: "New" })).rejects.toThrow(
        new NotFoundException("Series with ID 10 not found")
      );
    });

    it("wraps update errors in BadRequestException", async () => {
      const record = {
        id: 10,
        name: "Old",
        brandId: 1,
        update: jest.fn().mockRejectedValue(new Error("constraint error")),
      };
      seriesModel.findByPk.mockResolvedValue(record);

      await expect(service.update(10, { name: "New" })).rejects.toThrow(
        new BadRequestException("constraint error")
      );
    });
  });

  describe("delete", () => {
    it("destroys the series and returns success", async () => {
      const record = { id: 10, destroy: jest.fn().mockResolvedValue(undefined) };
      seriesModel.findByPk.mockResolvedValue(record);

      await expect(service.delete(10)).resolves.toEqual({ success: true });
      expect(record.destroy).toHaveBeenCalledTimes(1);
    });

    it("throws NotFoundException when deleting a missing series", async () => {
      seriesModel.findByPk.mockResolvedValue(null);

      await expect(service.delete(10)).rejects.toThrow(
        new NotFoundException("Series with ID 10 not found")
      );
    });
  });
});
