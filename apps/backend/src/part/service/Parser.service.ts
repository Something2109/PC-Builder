import { Injectable } from "@nestjs/common";
import * as API from "@pc-builder/shared/API";
import { Primitive } from "@pc-builder/shared/interface";
import Part, { Product, Mapping, Products } from "@pc-builder/shared/part";

import { ModelAttributeList } from "../interface/database.interface";
import { FilterOptionBuilder } from "../interface/filterbuilder";
import { ParseServiceInterface } from "../interface/part.interface";

@Injectable()
class ParseService implements ParseServiceInterface {
  summary(data: Part.Model, part?: Products): Part.Summary<Products> {
    const summary: Record<string, any> = {};

    Part.BasicSummaryAttributes.forEach((key) => (summary[key] = data[key]));

    const grouped = data as Part.Model & { variants?: number; price?: number | null };
    if (grouped.variants !== undefined) summary.variants = grouped.variants;
    if (grouped.price !== undefined) summary.price = grouped.price;

    if (part) {
      Product.Summary[part].keyof().options.forEach((key) => {
        const [info, attr] = Mapping.ProductToInfo[part][key];

        if (data[info]) {
          // Several rows can share a value, e.g. a radiator size fitting two sides of a case.
          summary[key] = Array.isArray(data[info])
            ? [...new Set(data[info].map((item) => item[attr]))]
            : (data[info] as any)[attr];
        }
      });
    }

    return summary as Part.Summary<Products>;
  }

  filter(options: Part.Filter, part?: Products, ...attributes: string[]) {
    const filter: Record<string, string[] | number[]> = {};

    const basicOptions = options.part;
    if (basicOptions) {
      Part.BasicFilterAttributes.forEach((key) => {
        if (attributes.length === 0 || attributes.includes(key)) filter[key] = basicOptions[key]!;
      });
    }

    if (part) {
      if (attributes.length === 0) attributes = Object.keys(Mapping.ProductToInfo[part]);

      attributes.forEach((attr) => {
        if (!Mapping.ProductToInfo[part][attr]) return;

        const [info, val] = Mapping.ProductToInfo[part][attr];

        if (options[info]) filter[attr] = options[info][val];
      });
    }

    return filter;
  }

  options(
    params: Record<string, string | string[]>,
    part?: Products
  ): Part.Filter & API.PageOptions & API.SearchOptions & { filter_q?: string } {
    const pageOptions: API.PageOptions & API.SearchOptions = API.toPageOptions(params);

    if (params.q) {
      pageOptions.q = Array.isArray(params.q) ? params.q.join("|") : params.q;
    }

    for (const key of ["price_min", "price_max"] as const) {
      const text = Array.isArray(params[key]) ? params[key][0] : params[key];
      const price = Number(text);
      if (text?.trim() && Number.isFinite(price) && price >= 0) pageOptions[key] = price;
    }

    const groupParam = Array.isArray(params.group) ? params.group[0] : params.group;
    if (typeof groupParam === "string" && groupParam.trim().toLowerCase() === "true") {
      pageOptions.group = true;
    }

    const filter = this.buildFilterOptions(params, part);

    const result: any = { ...filter.build(), ...pageOptions };
    if (params.filter_q) {
      result.filter_q = Array.isArray(params.filter_q) ? params.filter_q[0] : params.filter_q;
    }

    return result;
  }

  attributes(attributes: string[], product?: Products) {
    const infoMapping: ModelAttributeList = {
      part:
        attributes.length === 0
          ? Part.BasicFilterAttributes
          : Part.BasicFilterAttributes.filter((attr) => attributes.includes(attr)),
    };

    if (product) {
      const entries =
        attributes.length === 0
          ? Object.values(Mapping.ProductToInfo[product])
          : attributes.map((attr) => Mapping.ProductToInfo[product][attr]);

      entries.forEach((entry) => {
        if (!entry) return;
        const [info, attr] = entry;

        infoMapping[info] ??= [];
        infoMapping[info].push(attr);
      });

      Mapping.Info[product].forEach((info) => {
        infoMapping[info] ??= [];
      });
    }

    return infoMapping;
  }

  /**
   * Create the filter option builder and add the attributes
   * according to the filter mapping
   * @param params The object of string key and string/string array value.
   * @returns The filter option builder extracted from the {@link params}.
   */
  protected buildFilterOptions(
    params: Record<string, string | string[]>,
    part?: Products
  ): FilterOptionBuilder {
    const builder = new FilterOptionBuilder();

    for (const key of Part.BasicAttributes.options) {
      let option = params[key];

      if (key === "part" && part) {
        builder.add("part", key, [part]);
        continue;
      }

      if (!option) continue;

      if (!Array.isArray(option)) option = [option];

      const parser = key === "brand" || key === "series" ? Primitive.Number : Primitive.String;

      const parsedOption = option
        .map((val) => parser.safeParse(val))
        .filter((val) => val.success)
        .map((val) => val.data);

      builder.add("part", key, parsedOption as any);
    }

    if (part) {
      const parsedParams = Product.FilterOptions[part].parse(params);

      for (const name in Mapping.ProductToInfo[part]) {
        const [info, key] = Mapping.ProductToInfo[part][name];
        builder.add(info, key, parsedParams[name] as string[] | number[] | undefined);
      }
    }

    return builder;
  }
}

export { ParseService };
