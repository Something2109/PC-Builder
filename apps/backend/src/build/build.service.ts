import { LIST_INTERFACE, DatabaseListInterface } from "src/part/interface/database.interface";
import { PARSE_INTERFACE, ParseServiceInterface } from "src/part/interface/part.interface";
import Build from "@pc-builder/shared/build";
import Part, { Infos, Products, Information, Mapping } from "@pc-builder/shared/part";
import { Inject, Injectable } from "@nestjs/common";

import { mergeFilters } from "./filter.utils";

@Injectable()
class BuildService {
  constructor(
    @Inject(PARSE_INTERFACE)
    private readonly parseService: ParseServiceInterface,
    @Inject(LIST_INTERFACE)
    private readonly partDatabase: DatabaseListInterface
  ) {}

  async getPartDetails(options: Partial<Build.List>) {
    return await this.getBuildDetail(options, Mapping.SummaryAttributeMapping, (data, product) =>
      this.parseService.summary(data, product)
    );
  }

  async getSuitablePart(
    product: Products,
    buildList: Partial<Build.List>,
    params: Record<string, string | string[]>
  ) {
    const buildDetails = await this.getBuildDetail(
      buildList,
      Build.Product.RelevantFilterAttributes[product] ?? {}
    );

    const buildOptions = this.getFilterFromBuild(product, buildDetails);

    // The build constraints contradict each other: no part can be compatible.
    if (!buildOptions) return { list: [], total: 0 };

    // Intersect with the user's own filters instead of overwriting them.
    const options = mergeFilters(this.parseService.options(params, product), buildOptions);

    if (!options) return { list: [], total: 0 };

    const { list, total } = await this.partDatabase.list(
      options,
      Mapping.SummaryAttributeMapping[product]
    );

    return {
      list: list.map((item) => this.parseService.summary(item, product)),
      total,
    };
  }

  async validate(buildList: Partial<Build.List>): Promise<Build.Result> {
    const buildDetails = await this.getBuildDetail(buildList, Build.Product.ValidateAttributes);

    const rules: Build.Result["rules"] = {};

    for (const rule of Build.Rule.Attribute) {
      const result = this.validateRule(rule, buildDetails);
      if (result) rules[rule.name] = result;
    }

    return {
      products: Build.Rule.Product.validate(buildDetails),
      rules,
    };
  }

  /**
   * Get the list of parts for a specific build.
   * This method retrieves the part details based on the provided build
   * and product information mapping.
   *
   * @param build - The build details to retrieve parts for.
   * @param productInfoMapping - The mapping of product information.
   * @param transform - Optional transformation function for part details.
   * @returns A promise that resolves to an object containing part details.
   */
  protected async getBuildDetail<T = Part.Model>(
    build: Partial<Build.List>,
    productInfoMapping: { [prod in Products]?: { [info in Infos]?: string[] } },
    transform?: (data: Part.Model, product: Products) => T
  ): Promise<Partial<Build.Details<T>>> {
    const promises = Object.values(Products).map(async (key) => {
      const product = key as Products;

      if (!build[product]) return undefined; // Check if the product is in the build

      const list = await this.fetchProductDetails(
        product,
        build[product],
        productInfoMapping[product]
      ); // Fetch the part details from the database

      if (!list) return undefined; // Check if the list is valid

      if (transform) {
        const result = Array.isArray(list)
          ? list.map((item) => transform(item, product))
          : transform(list, product); // Transform the part details if a transform function is provided

        return [product, result];
      }

      return [product, list];
    });

    const result = await Promise.all(promises);

    const buildDetails = Object.fromEntries(result.filter((val) => val !== undefined));

    return buildDetails as Partial<Build.Details<T>>;
  }

  /**
   * Fetch product details from the database.
   * This method retrieves the part details based on the provided IDs
   * and attributes, returning either a single detail or an array of details.
   *
   * @param fetchIds - The IDs of the products to fetch details for.
   * @param attributes - The attributes to retrieve for each product.
   * @returns A promise that resolves to the part details.
   */
  protected async fetchProductDetails(
    product: Products,
    fetchIds: Readonly<string | string[]>,
    attributes?: { [key in Infos]?: string[] }
  ): Promise<Part.Model | Part.Model[] | undefined> {
    const ids: string[] = Array.isArray(fetchIds) ? fetchIds : [fetchIds]; // Ensure list is an array

    if (ids.length === 0) return undefined; // Check if the list is empty

    // Query each part once, then map back to the requested ids so that
    // duplicated ids (e.g. two identical RAM kits) keep their count and order.
    const uniqueIds = [...new Set(ids)];

    const { list: raw } = await this.partDatabase.list(
      { part: { id: uniqueIds }, page: 1, limit: uniqueIds.length },
      attributes
    );

    const byId = new Map(
      raw.filter((item) => item.part === product).map((item) => [item.id, item])
    );

    const list = ids
      .map((id) => byId.get(id))
      .filter((item): item is Part.Model => item !== undefined);

    if (list.length === 0) return undefined; // Check if the list is valid

    return Array.isArray(fetchIds) ? list : list[0]; // Return the list or the first item based on fetchIds type
  }

  /**
   * Get the filter from the build details for a specific product.
   * This method extracts the relevant information from the build
   * based on the product's rules and returns a filter object.
   *
   * @param product - The product to filter by.
   * @param buildDetails - The build details to extract the filter from.
   * When several rules constrain the same attribute, their constraints are intersected.
   *
   * @returns The filter object for the specified product,
   * or `null` if the rules contradict each other (no part can be compatible).
   */
  protected getFilterFromBuild(
    product: Products,
    buildDetails: Partial<Build.Details>
  ): Part.Filter | null {
    let buildOptions: Part.Filter | null = {};

    for (const rule of Build.Product.Rule[product] ?? []) {
      const validateObject = this.getValidateAttributes(rule, buildDetails);
      const filter = rule.filter(validateObject);

      const ruleOptions: Record<string, Record<string, unknown>> = {};

      Object.entries(rule.attributes).forEach(([key, value]) => {
        const [filterProduct, info, attr] = value;

        if (filterProduct !== product) return;

        if (!filter[key]) return;

        ruleOptions[info] = attr
          ? { ...ruleOptions[info], [attr]: filter[key] }
          : { ...ruleOptions[info], ...(filter[key] as Record<string, unknown>) };
      });

      buildOptions = mergeFilters(buildOptions, ruleOptions as Part.Filter);

      if (!buildOptions) return null;
    }

    return buildOptions;
  }

  /**
   * Validate a specific rule against the build details.
   * The rule only runs when every product it references is in the build.
   *
   * @param rule - The rule to validate against.
   * @param build - The build details to validate.
   * @returns The rule result, or undefined if the rule cannot run on this build.
   */
  protected validateRule<T extends Build.Rule.Mapping>(
    rule: Build.Rule<T>,
    build: Partial<Build.Details>
  ): Build.RuleResult | undefined {
    const hasProducts = Object.values(rule.attributes).every(([product]) => {
      const details = build[product];
      return Array.isArray(details) ? details.length > 0 : Boolean(details);
    });

    if (!hasProducts) return;

    const outcome = rule.validate(this.getValidateAttributes(rule, build));

    if (outcome === undefined) return { status: "passed", incompatible: {}, missing: {} };

    if (typeof outcome === "string")
      return { status: "failed", error: outcome, incompatible: {}, missing: {} };

    const incompatible = this.parseValidateResult(rule, build, outcome.incompatible);
    const missing = this.parseValidateResult(rule, build, outcome.missing);

    const status: Build.RuleStatus =
      Object.keys(incompatible).length > 0
        ? "failed"
        : Object.keys(missing).length > 0
          ? "incomplete"
          : "passed";

    return { status, incompatible, missing };
  }

  /**
   * Get the validation object for a specific rule and build.
   * This method extracts the relevant information from the build
   * based on the rule's validation object.
   *
   * @param rule - The rule to validate against.
   * @param build - The build details to validate.
   * @returns The validation object for the rule.
   */
  protected getValidateAttributes<T extends Build.Rule.Mapping>(
    rule: Build.Rule<T>,
    build: Partial<Build.Details>
  ) {
    const filter = Object.entries(rule.attributes).reduce(
      (acc, [key, tuple]) => {
        const validateAttr = key as keyof T;
        const [product, info, attr] = tuple; // Extract product, info, and attribute from the tuple

        if (!build[product]) return acc; // Check if the product exists in the build

        let parsedInfo: any = undefined; // Initialize parsedInfo
        if (Array.isArray(build[product])) {
          parsedInfo = build[product].map((detail) => this.parseDetail(detail, info, attr)); // If the product is an array, map over it

          if (parsedInfo.length === 0) return acc; // Check if the parsed info is valid
        } else {
          parsedInfo = this.parseDetail(build[product], info, attr); // Parse the detail based on the info and attribute

          if (!parsedInfo) return acc; // Check if the parsed info is valid
        }
        acc[validateAttr] = parsedInfo; // Assign the parsed info to the key

        return acc;
      },
      {} as { [key in keyof T]: any }
    );

    return filter as Build.Rule.Attributes<T>;
  }

  /**
   * Parse the detail of a specific part based on the provided info and attribute.
   * This method retrieves the relevant information from the part detail
   * based on the specified info and attribute.
   *
   * @param detail - The part detail to parse.
   * @param info - The information to retrieve from the detail.
   * @param attr - Optional attribute to specify which part of the info to retrieve.
   * @returns The parsed information from the part detail.
   */
  protected parseDetail(detail: Part.Model, info: Infos, attr?: string) {
    let result = detail[info];

    if (!result) return undefined;

    if (attr) {
      const attribute = attr as keyof Information.Info[Infos];
      result = Array.isArray(result) ? result.map((val) => val[attribute]) : result[attribute];
    }

    return result;
  }

  /**
   * Map the per attribute messages of a rule to the ids of the parts they belong to.
   *
   * @param rule - The rule that produced the messages.
   * @param build - The build details the rule was validated against.
   * @param result - The per attribute messages.
   * @returns A record mapping part ids to their messages.
   */
  protected parseValidateResult<T extends Build.Rule.Mapping>(
    rule: Build.Rule<T>,
    build: Partial<Build.Details>,
    result?: Build.Rule.Result<T>
  ) {
    const parsed: Record<string, string[]> = {};

    const add = (id: string, messages: string | string[] | undefined) => {
      if (!messages || messages.length === 0) return;
      parsed[id] = [...(parsed[id] ?? []), ...(Array.isArray(messages) ? messages : [messages])];
    };

    for (const [key, value] of Object.entries(result ?? {})) {
      const [product] = rule.attributes[key as keyof T];
      const details = build[product];

      if (!details || value === undefined) continue;

      if (!Array.isArray(details)) {
        add(details.id, value as string | string[]);
        continue;
      }

      if (Array.isArray(value)) {
        // One entry per part of a multi part product (e.g. each RAM kit).
        value.forEach((messages: string | string[] | undefined, index: number) => {
          if (details[index]) add(details[index].id, messages);
        });
      } else {
        // A single message about a multi part product applies to all of its parts.
        details.forEach((detail) => add(detail.id, value as string));
      }
    }

    return parsed;
  }
}

export { BuildService };
