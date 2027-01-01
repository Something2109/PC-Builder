import { Inject, Injectable } from "@nestjs/common";
import Part, { Products, Mapping } from "@pc-builder/shared/part";

import { BrandService } from "../brand/brand.service";
import {
  CRUD_INTERFACE,
  LIST_INTERFACE,
  DatabaseCRUDInterface,
  DatabaseListInterface,
  StoredPart,
} from "./interface/database.interface";
import {
  PARSE_INTERFACE,
  ParseServiceInterface,
  PartServiceInterface,
} from "./interface/part.interface";

@Injectable()
class PartService implements PartServiceInterface {
  constructor(
    @Inject(PARSE_INTERFACE)
    private readonly parseService: ParseServiceInterface,
    @Inject(LIST_INTERFACE)
    private readonly ListService: DatabaseListInterface,
    @Inject(CRUD_INTERFACE)
    private readonly CRUDService: DatabaseCRUDInterface,
    private readonly brandService: BrandService
  ) {}

  async list(params: Record<string, string | string[]>, product?: Products) {
    const options = this.parseService.options(params, product);

    const infoMapping = product ? Mapping.SummaryAttributeMapping[product] : undefined;

    const { list, total } = await this.ListService.list(options, infoMapping);

    return {
      list: list.map((part) => this.parseService.summary(part, product)),
      total,
    };
  }

  async filter(
    params: Record<string, string | string[]>,
    product?: Products,
    ...attributes: string[]
  ) {
    const options = this.parseService.options(params, product);
    const infoMapping = this.parseService.attributes(attributes, product);

    if (product) options.part = { ...options.part, part: [product] };

    const result = await this.ListService.filter(options, infoMapping);

    return this.parseService.filter(result, product, ...attributes);
  }

  async create(product: Products, data: Part.DTO) {
    return await this.toDetail(
      await this.CRUDService.create({ ...data, part: product }, Mapping.Info[product])
    );
  }

  async get(id: string, product?: Products) {
    const data = await this.CRUDService.get(id, product ? Mapping.Info[product] : undefined);

    if (!data) return null;

    if (product && data.part !== product) return null;

    const variants =
      data.part === Products.RAM && data.variant_group && this.CRUDService.variants
        ? await this.CRUDService.variants(data.brandId ?? null, data.variant_group)
        : undefined;

    return await this.toDetail(data, variants);
  }

  async set(id: string, product: Products, data: Part.DTO) {
    const instance = await this.CRUDService.get(id);

    if (instance && instance.part !== product) return null;

    const saved = await this.CRUDService.set(id, data, Mapping.Info[product]);
    return saved && (await this.toDetail(saved));
  }

  async delete(id: string, product: Products) {
    const instance = await this.CRUDService.get(id);

    if (instance && instance.part !== product) return null;

    const data = await this.CRUDService.delete(id);

    return data && (await this.toDetail(data));
  }

  /** What a page needs of a part, so it does not ask for the brand and the series again. */
  private async toDetail(stored: StoredPart, variants?: Part.PartVariant[]): Promise<Part.Detail> {
    const references = await this.brandService.refer(stored);
    // The stored part repeats them, as names, as ids and as relations
    const { brandId, seriesId, brandRelation, seriesRelation, variant_group, ...part } =
      stored as StoredPart & Record<"brandRelation" | "seriesRelation", unknown>;
    const detail: Part.Detail = { ...part, ...references };
    if (variant_group && variants && variants.length >= 2) {
      detail.variant_group = variant_group;
      detail.variants = variants;
    }
    return detail;
  }
}

export { PartService };
