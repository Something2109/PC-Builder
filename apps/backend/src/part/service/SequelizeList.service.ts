import { Injectable } from "@nestjs/common";
import * as API from "@pc-builder/shared/API";
import Part, { Infos, Products } from "@pc-builder/shared/part";
import {
  col,
  DataTypes,
  fn,
  IncludeOptions,
  literal,
  Model,
  ModelStatic,
  Op,
  Order,
  QueryTypes,
  Utils,
  WhereOptions,
  where as sequelizeWhere,
} from "sequelize";

import { ModelScopes, Tables, defaultFilter } from "@/models/interface";
import { PartInformation } from "@/models/parts";
import { isLive } from "@/models/sellers/live";

import { DatabaseListInterface, ModelAttributeList } from "../interface/database.interface";

type MapOptions = { mapWhereFieldNames: (where: WhereOptions, model: unknown) => WhereOptions };

type ListOptions = Part.Filter & API.PageOptions & API.SearchOptions & { filter_q?: string };

/**
 * Escape the LIKE wildcards of a user input so it is matched literally.
 */
function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/**
 * Create a `(SELECT id FROM <table> WHERE ...)` subquery literal of a model,
 * to filter the parts with `id IN (...)` without joining the table.
 * @param model - The model to select the ids from.
 * @param where - The conditions of the subquery (model attributes).
 */
function idSubQuery(model: ModelStatic<Model>, where: WhereOptions) {
  const generator = (model.sequelize!.getQueryInterface() as any).queryGenerator;
  const sql: string = generator.selectQuery(
    model.getTableName(),
    { attributes: ["id"], where, model },
    model
  );

  return literal(`(${sql.replace(/;$/, "")})`);
}

/**
 * What a part costs: the cheapest price in stock, as the web shows it (see RetailService.offers).
 * NULL when no shop has it.
 */
export const CHEAPEST_PRICE =
  `(SELECT MIN(\`price\`) FROM \`${Tables.RETAIL_PRODUCT}\` ` +
  `WHERE \`part_id\` = \`part_information\`.\`id\` AND ${isLive()})`;

const filterToWhereMap: Record<string, ReturnType<typeof col>> = {
  brand: col("brandRelation.name"),
  series: col("seriesRelation.name"),
};

@Injectable()
class SequelizeListService implements DatabaseListInterface {
  async list(options: ListOptions, attrs?: { [key in Infos]?: string[] }) {
    const Context = new SequelizeContext(options, attrs);

    return await Context.list();
  }

  async filter(options: ListOptions, attrs: ModelAttributeList): Promise<Part.Filter> {
    const { part, ...infos } = attrs;
    const Context = new SequelizeContext(options, infos);
    const filter: Part.Filter = {};

    const partPromises = part.map(async (attr) => {
      const value =
        attr === "brand" || attr === "series"
          ? await Context.filter(attr)
          : (options.part?.[attr] ?? (await Context.filter(attr)));
      filter.part ??= {};
      filter.part[attr] = value as any;
    });

    const infoPromises = Object.entries(infos).map(async ([key, attributes]) => {
      const info = key as Infos;
      const model = PartInformation.associations[info].target;
      const attributesDefinition = model.getAttributes();

      // Separate numeric ranges from discrete values
      const numericAttrs = attributes.filter((attr) => {
        const type = attributesDefinition[attr];
        return type && type.type instanceof DataTypes.NUMBER;
      });
      const discreteAttrs = attributes.filter((attr) => {
        const type = attributesDefinition[attr];
        return !type || !(type.type instanceof DataTypes.NUMBER);
      });

      const promises: Promise<void>[] = [];

      // A. Consolidate range queries for this table into a single SELECT query
      if (numericAttrs.length > 0) {
        promises.push(
          Context.filterNumbersForInfo(info, numericAttrs).then((ranges) => {
            filter[info] ??= {};
            Object.entries(ranges).forEach(([attr, val]) => {
              filter[info]![attr] = val as any;
            });
          })
        );
      }

      // B. Resolve discrete attributes (like socket)
      discreteAttrs.forEach((attribute) => {
        promises.push(
          Promise.resolve(options[info]?.[attribute] ?? Context.filter(attribute, info)).then(
            (value) => {
              filter[info] ??= {};
              filter[info]![attribute] = value as any;
            }
          )
        );
      });

      await Promise.all(promises);
    });

    await Promise.all([...partPromises, ...infoPromises]);

    return filter;
  }
}

type InfoModelContext = {
  [key in Infos]?: {
    model: ModelStatic<Model>;
    summary: string[];
    required: boolean;
  };
};

/**
 * The context object for adding filter scopes to the model
 * from the filter options for reusing it across all the list or filter
 * function call in a request.
 */
class SequelizeContext {
  private readonly PartModel: ModelStatic<PartInformation>;
  private readonly InfoModels: InfoModelContext;
  private readonly listOptions: ListOptions;
  private readonly grouped: boolean;
  private readonly pageOptions: { limit: number; offset: number };
  private readonly orderOptions: Order;
  private readonly partWhere?: WhereOptions<PartInformation>;
  private readonly partFilter?: Part.Filter["part"];
  private readonly q?: string;
  private readonly filter_q?: string;
  private readonly infoWhere: WhereOptions<PartInformation>[];
  private readonly priceWhere: WhereOptions[];

  /**
   * Initializes a new instance of the SequelizeContext class.
   * Sets up query parameters, maps pagination/sorting, and initializes scoped sub-specification joins.
   *
   * @param options - The list, search, and filter options.
   * @param attrs - (Optional) List of specification sub-model attributes to query.
   */
  constructor(options: ListOptions, attrs?: { [key in Infos]?: string[] }) {
    this.listOptions = options;
    this.grouped =
      Boolean(options.group) && (!options.part?.part || options.part.part.includes(Products.RAM));
    this.q = options.q;
    this.filter_q = options.filter_q;
    this.partFilter = options.part;
    this.PartModel = PartInformation.scope({
      method: [ModelScopes.FILTER, options.part],
    });

    this.partWhere = this.createPartWhereOption(options.q);
    this.pageOptions = this.buildPageOptions(options);
    this.orderOptions = this.buildOrderOptions(options);
    this.InfoModels = this.initializeInfoModels(options, attrs);
    this.infoWhere = this.createInfoWhereOptions(options);
    this.priceWhere = this.createPriceWhereOptions(options);
  }

  /** A part without a price is in no range. */
  private createPriceWhereOptions({ price_min, price_max }: ListOptions): WhereOptions[] {
    return [
      ...(price_min === undefined ? [] : [{ [Op.gte]: price_min }]),
      ...(price_max === undefined ? [] : [{ [Op.lte]: price_max }]),
    ].map((limit) => sequelizeWhere(literal(CHEAPEST_PRICE), limit));
  }

  /**
   * Create one `id IN (SELECT id FROM <info> WHERE ...)` condition per filtered information.
   * Filtering with a subquery instead of a join works for every information,
   * including the ones not selected for the summary and the one-to-many ones,
   * and keeps all the rows of the information for display.
   *
   * @param options - The list and query parameters.
   */
  private createInfoWhereOptions(options: ListOptions): WhereOptions<PartInformation>[] {
    return Object.values(Infos).flatMap((info) => {
      const where = defaultFilter(options[info] ?? undefined) as Record<string, unknown>;
      if (Object.keys(where).length === 0) return [];

      const model = PartInformation.associations[info].target;
      return [{ id: { [Op.in]: idSubQuery(model, where) } }];
    });
  }

  /**
   * Translates query page and limit parameters into database offset and limit options.
   *
   * @param options - The list and query parameters.
   * @returns An object containing database offset and limit values.
   */
  private buildPageOptions(options: ListOptions) {
    return {
      offset: (options.page - 1) * options.limit,
      limit: options.limit,
    };
  }

  /**
   * Builds the Sequelize Order configuration for sorting attributes.
   * Without a valid sorting parameter the parts are sorted by name, so the pages are stable.
   *
   * @param options - The list and query parameters.
   * @returns The Order array configuration.
   */
  private buildOrderOptions(options: ListOptions): Order {
    if (options.sort_key === "price") {
      return [
        // The parts without a price stay last in both directions.
        [literal(`${CHEAPEST_PRICE} IS NULL`), "asc"],
        [literal(CHEAPEST_PRICE), options.sort_order || "asc"],
        ["name", "asc"],
        ["id", "asc"],
      ];
    }
    if (
      options.sort_key &&
      Part.BasicAttributes.options.includes(options.sort_key as Part.BasicAttributes)
    ) {
      const orderCol = filterToWhereMap[options.sort_key] || options.sort_key;
      return [
        // MySQL sorts NULL first: keep the parts without a launch date last in both directions.
        ...(options.sort_key === "launch_date"
          ? [[literal("`part_information`.`launch_date` IS NULL"), "asc"] as [any, string]]
          : []),
        [orderCol, options.sort_order || "asc"],
        ["name", "asc"],
        ["id", "asc"],
      ];
    }
    return [
      ["name", "asc"],
      ["id", "asc"],
    ];
  }

  /**
   * Dynamically maps sub-specification models and applies active filter scope methods.
   * Automatically sets the joins as required (INNER JOIN) if they contain active filters.
   *
   * @param options - The list and query parameters.
   * @param attrs - The mapped list of specification target attributes.
   * @returns The compiled InfoModelContext.
   */
  private initializeInfoModels(
    options: ListOptions,
    attrs?: { [key in Infos]?: string[] }
  ): InfoModelContext {
    const infoModels: InfoModelContext = {};
    if (attrs) {
      Object.entries(attrs).forEach(([key, value]) => {
        const info = key as Infos;
        infoModels[info] = {
          model: PartInformation.associations[info].target.scope({
            method: [ModelScopes.FILTER, options[info]],
          }),
          summary: value,
          required: Boolean(options[info]),
        };
      });
    }
    return infoModels;
  }

  /**
   * Queries and compiles a paginated list of part records matching the current active criteria.
   * Joins required specification tables and projects only the selected summary columns.
   *
   * @returns A promise resolving to a paginated list payload (containing count and items array).
   */
  async list() {
    // Only for display: the filters are applied with subqueries (see createInfoWhereOptions).
    // One-to-many information is fetched in a separate query, so the main query stays flat:
    // the limit applies to parts (not joined rows) and the search can use the brand and series joins.
    const include: IncludeOptions[] = Object.keys(this.InfoModels).map((key) => {
      const info = key as Infos;
      const association = PartInformation.associations[info];

      return {
        association: info,
        attributes: ["id", ...this.InfoModels[info]!.summary],
        required: false,
        separate: association.isMultiAssociation,
      };
    });

    if (this.grouped) return await this.listGrouped(include);

    const where: WhereOptions<PartInformation> = {
      [Op.and]: [this.partWhere, ...this.infoWhere, ...this.priceWhere].filter(
        Boolean
      ) as WhereOptions[],
    };

    const [count, rows] = await Promise.all([
      this.PartModel.count({ where, distinct: true, col: `${this.PartModel.name}.id` }),
      this.PartModel.findAll({ where, ...this.pageOptions, order: this.orderOptions, include }),
    ]);

    return { total: count, list: rows.map((value) => value.toJSON()) };
  }

  private buildGroupOrderClause(options: ListOptions): string {
    const dir = (options.sort_order || "asc").toUpperCase() === "DESC" ? "DESC" : "ASC";
    const tieBreak = "`ranked`.`display_name` ASC, `ranked`.`id` ASC";

    if (options.sort_key === "price") {
      return (
        `\`ranked\`.\`group_price\` IS NULL ASC, ` +
        `\`ranked\`.\`group_price\` ${dir}, ${tieBreak}`
      );
    }
    if (options.sort_key === "brand") {
      return `\`brandRelation\`.\`name\` ${dir}, ${tieBreak}`;
    }
    if (options.sort_key === "series") {
      return `\`seriesRelation\`.\`name\` ${dir}, ${tieBreak}`;
    }
    if (options.sort_key === "launch_date") {
      return (
        `\`ranked\`.\`launch_date\` IS NULL ASC, ` +
        `\`ranked\`.\`launch_date\` ${dir}, ${tieBreak}`
      );
    }
    if (options.sort_key === "name") {
      return `\`ranked\`.\`display_name\` ${dir}, \`ranked\`.\`id\` ASC`;
    }
    if (
      options.sort_key &&
      Part.BasicAttributes.options.includes(options.sort_key as Part.BasicAttributes)
    ) {
      return `\`ranked\`.\`${options.sort_key}\` ${dir}, ${tieBreak}`;
    }
    return tieBreak;
  }

  private async listGrouped(include: IncludeOptions[]) {
    const sequelize = PartInformation.sequelize!;
    const generator = (sequelize.getQueryInterface() as any).queryGenerator;
    const attributeWhere: WhereOptions<PartInformation> = {
      [Op.and]: [
        defaultFilter(this.partFilter),
        this.partWhere,
        ...this.infoWhere,
        ...this.priceWhere,
      ].filter(Boolean) as WhereOptions[],
    };
    // selectQuery writes the keys as they are: brandId has to become brand_id first, as in findAll.
    const groupedWhere = (Utils as unknown as MapOptions).mapWhereFieldNames(
      attributeWhere,
      PartInformation
    ) as WhereOptions<PartInformation>;

    const filteredSql: string = generator
      .selectQuery(
        PartInformation.getTableName(),
        {
          attributes: [
            "id",
            "part",
            "name",
            "code_name",
            "slug",
            "launch_date",
            "url",
            "image_url",
            "variant_group",
            [col("part_information.brand_id"), "brand_id"],
            [col("part_information.series_id"), "series_id"],
            [literal(CHEAPEST_PRICE), "unit_price"],
          ],
          where: groupedWhere,
          model: PartInformation,
        },
        PartInformation
      )
      .replace(/;$/, "");

    const innerCountSql: string = generator
      .selectQuery(
        PartInformation.getTableName(),
        {
          attributes: [[literal("1"), "one"]],
          where: groupedWhere,
          group: [
            literal(
              "CASE WHEN `part_information`.`variant_group` IS NULL " +
                "THEN `part_information`.`id` END"
            ),
            col("part_information.brand_id"),
            col("part_information.variant_group"),
          ],
          model: PartInformation,
        },
        PartInformation
      )
      .replace(/;$/, "");
    const countSql = `SELECT COUNT(*) AS \`total\` FROM (${innerCountSql}) AS \`groups\``;

    const partition =
      "PARTITION BY CASE WHEN `variant_group` IS NULL THEN `id` END, " +
      "`brand_id`, `variant_group`";
    const limit = Math.max(0, Math.trunc(Number(this.pageOptions.limit)));
    const offset = Math.max(0, Math.trunc(Number(this.pageOptions.offset)));
    const groupSql =
      `WITH \`filtered\` AS (${filteredSql}), ` +
      "`ranked` AS (" +
      "SELECT *, " +
      "COALESCE(`variant_group`, `name`) AS `display_name`, " +
      `COUNT(*) OVER (${partition}) AS \`variants\`, ` +
      `MIN(\`unit_price\`) OVER (${partition}) AS \`group_price\`, ` +
      `ROW_NUMBER() OVER (${partition} ORDER BY \`name\` ASC, \`id\` ASC) AS \`row_num\` ` +
      "FROM `filtered`" +
      ") " +
      "SELECT `ranked`.`id`, `ranked`.`display_name` AS `name`, " +
      "`ranked`.`variants`, `ranked`.`group_price` AS `price` " +
      "FROM `ranked` " +
      "LEFT JOIN `brands` AS `brandRelation` ON `brandRelation`.`id` = `ranked`.`brand_id` " +
      "LEFT JOIN `series` AS `seriesRelation` ON `seriesRelation`.`id` = `ranked`.`series_id` " +
      "WHERE `ranked`.`row_num` = 1 " +
      `ORDER BY ${this.buildGroupOrderClause(this.listOptions)} ` +
      `LIMIT ${limit} OFFSET ${offset}`;

    const [countRows, groupRows] = await Promise.all([
      sequelize.query<{ total: number | string }>(countSql, { type: QueryTypes.SELECT }),
      sequelize.query<{
        id: string;
        name: string;
        variants: number | string;
        price: number | string | null;
      }>(groupSql, { type: QueryTypes.SELECT }),
    ]);

    const total = Number(countRows[0]?.total ?? 0);
    if (groupRows.length === 0) return { total, list: [] };

    const rows = await PartInformation.findAll({
      where: { id: groupRows.map((row) => row.id) },
      include,
    });
    const byId = new Map(rows.map((row) => [row.id, row.toJSON()]));

    const list = groupRows.flatMap((meta) => {
      const item = byId.get(meta.id);
      if (!item) return [];
      return [
        {
          ...item,
          name: meta.name,
          variants: Number(meta.variants),
          price: meta.price === null || meta.price === undefined ? null : Number(meta.price),
        },
      ];
    });

    return { total, list };
  }

  /**
   * Retrieves unique filter options available for a specific attribute from the database.
   * Isolates the target attribute to prevent self-filtering (excluding its own constraint from active parameters).
   *
   * @param attribute - The name of the target column/attribute.
   * @param info - (Optional) The specification sub-model namespace if the attribute lives in a spec table.
   * @returns A promise resolving to the list of available filter options (strings, numbers, or relations).
   */
  async filter(attribute: string, info?: Infos) {
    const cleanPartModel = PartInformation.unscoped();

    const MainModel = info ? this.InfoModels[info]?.model : cleanPartModel;
    if (!MainModel) return [];

    const infoIncludeOptions: IncludeOptions[] = Object.entries(this.InfoModels)
      .filter(([key]) => key !== info)
      .map(([_, { model, required }]) => ({ model, attributes: [], required }));

    const brandInclude = {
      model: PartInformation.associations.brandRelation.target,
      attributes: [],
      required: false,
    };
    const seriesInclude = {
      model: PartInformation.associations.seriesRelation.target,
      attributes: [],
      required: false,
    };

    let where: WhereOptions<PartInformation> | undefined = undefined;
    let options: IncludeOptions[] = [];

    if (info) {
      where = this.createPartWhereOption(this.q, "part.");
      options = [
        {
          model: cleanPartModel,
          attributes: [],
          required: true,
          where: defaultFilter(this.partFilter),
          include: [
            brandInclude,
            seriesInclude,
            ...infoIncludeOptions.map((inc) => ({ ...inc, attributes: [] })),
          ],
        },
      ];
    } else {
      where = {
        [Op.and]: [this.createPartWhereOption(this.q, ""), defaultFilter(this.partFilter)].filter(
          Boolean
        ) as WhereOptions<PartInformation>[],
      };
      options = [
        brandInclude,
        seriesInclude,
        ...infoIncludeOptions.map((inc) => ({ ...inc, attributes: [] })),
      ];
    }

    if (attribute === "brand" || attribute === "series") {
      return await this.filterRelationAttribute(MainModel, attribute, where, options);
    }

    const AttrType = MainModel.getAttributes()[attribute];

    if (!AttrType) throw new Error(`No attribute named ${attribute} in ${MainModel.name}`);

    if (AttrType.type instanceof DataTypes.NUMBER) {
      const numberRes = await this.filterNumbers(MainModel, [attribute], where, ...options);
      return numberRes[attribute] ?? [0, 0];
    }

    const result = await this.filterStringAttribute(MainModel, attribute, where, ...options);

    return result;
  }

  /**
   * Create a new relation filter array of the {@link attribute} in {@link model}.
   * The {@link include} list contains the models included in the query.
   * @param model The model to get the values from.
   * @param attribute The attribute (brand/series) to filter relation for.
   * @param where The where query conditions.
   * @param include The models to include in the query.
   * @returns The created array of objects containing id and name.
   */
  protected async filterRelationAttribute(
    model: ModelStatic<Model>,
    attribute: string,
    where: WhereOptions | undefined,
    include: IncludeOptions[]
  ): Promise<{ id: number; name: string }[]> {
    const associationKey = `${attribute}Relation`;
    const association = PartInformation.associations[associationKey];
    if (!association) {
      throw new Error(`Relation association for ${attribute} not found on PartInformation`);
    }
    const relationName = associationKey;
    const relationModel = association.target;

    const queryInclude = include.map((inc) => {
      if (inc.model === relationModel) {
        return {
          ...inc,
          attributes: ["id", "name"],
          required: true,
        };
      }
      return inc;
    });

    const idExpr = col(`${relationName}.id`);
    const nameExpr = col(`${relationName}.name`);

    let queryWhere = where;
    if (this.filter_q) {
      queryWhere = {
        [Op.and]: [
          where,
          sequelizeWhere(nameExpr, { [Op.like]: `%${escapeLike(this.filter_q)}%` }),
        ].filter(Boolean) as WhereOptions[],
      };
    }

    const query = (await model.findAll({
      where: queryWhere,
      ...this.pageOptions,
      attributes: [
        [idExpr, "id"],
        [nameExpr, "name"],
      ],
      group: [idExpr, nameExpr],
      order: [nameExpr],
      include: queryInclude,
      raw: true,
      subQuery: false,
    })) as unknown as Record<string, any>[];

    return query
      .map((value) => ({
        id: Number(value[`${relationName}.id`] ?? value.id),
        name: String(value[`${relationName}.name`] ?? value.name),
      }))
      .filter((item) => item.id && item.name);
  }

  /**
   * Create a new string filter array of the {@link attribute} in {@link model}.
   * The {@link include} list contains the models included in the query.
   * @param model The model to get the values from.
   * @param attribute The attribute to get the values from the model.
   * @param include The models to include in the query.
   * @returns The created string array of the {@link attribute}.
   */
  protected async filterStringAttribute(
    model: ModelStatic<Model>,
    attribute: string,
    where: WhereOptions | undefined,
    ...include: IncludeOptions[]
  ): Promise<string[]> {
    const attrExpr = filterToWhereMap[attribute] || col(`${model.name}.${attribute}`);

    let queryWhere = where;
    if (this.filter_q) {
      queryWhere = {
        [Op.and]: [
          where,
          sequelizeWhere(attrExpr, { [Op.like]: `%${escapeLike(this.filter_q)}%` }),
        ].filter(Boolean) as WhereOptions[],
      };
    }

    const query = (await model.findAll({
      where: queryWhere,
      ...this.pageOptions,
      attributes: [[attrExpr, attribute]],
      group: [attrExpr],
      order: [attrExpr],
      include,
      raw: true,
      subQuery: false,
    })) as unknown as Record<string, any>[];

    return query.map((value) => value[attribute]).filter(Boolean);
  }

  /**
   * Consolidates numeric range queries for a given sub-specification model, applying anti-self-filtering.
   *
   * @param info - The sub-specification model name.
   * @param attributes - List of numeric attribute names in the spec model.
   * @returns A promise resolving to a record mapping each attribute to its calculated [min, max] range.
   */
  async filterNumbersForInfo(info: Infos, attributes: string[]): Promise<Record<string, number[]>> {
    const cleanPartModel = PartInformation.unscoped();
    const MainModel = this.InfoModels[info]?.model;
    if (!MainModel || attributes.length === 0) return {};

    const infoIncludeOptions: IncludeOptions[] = Object.entries(this.InfoModels)
      .filter(([key]) => key !== info)
      .map(([_, { model, required }]) => ({ model, attributes: [], required }));

    const brandInclude = {
      model: PartInformation.associations.brandRelation.target,
      attributes: [],
      required: false,
    };
    const seriesInclude = {
      model: PartInformation.associations.seriesRelation.target,
      attributes: [],
      required: false,
    };

    const where = this.createPartWhereOption(this.q, "part.");
    const options = [
      {
        model: cleanPartModel,
        attributes: [],
        required: true,
        where: defaultFilter(this.partFilter),
        include: [
          brandInclude,
          seriesInclude,
          ...infoIncludeOptions.map((inc) => ({ ...inc, attributes: [] })),
        ],
      },
    ];

    return await this.filterNumbers(MainModel, attributes, where, ...options);
  }

  /**
   * Calculates the minimum and maximum ranges for a list of numeric attributes in a single database query.
   *
   * @param model - The model containing the numeric attributes.
   * @param attributes - An array of numeric attribute names.
   * @param where - Query constraints.
   * @param include - Related models to include.
   * @returns A promise resolving to a record mapping each attribute to its [min, max] range.
   */
  protected async filterNumbers(
    model: ModelStatic<Model>,
    attributes: string[],
    where: WhereOptions | undefined,
    ...include: IncludeOptions[]
  ): Promise<Record<string, number[]>> {
    if (attributes.length === 0) return {};

    const selectAttributes: any[] = [];
    attributes.forEach((attr) => {
      const attrExpr = filterToWhereMap[attr] || col(`${model.name}.${attr}`);
      selectAttributes.push([fn("min", attrExpr), `${attr}_min`]);
      selectAttributes.push([fn("max", attrExpr), `${attr}_max`]);
    });

    const query = (await model.findAll({
      where,
      attributes: selectAttributes,
      include,
      raw: true,
      subQuery: false,
    })) as unknown as Record<string, any>[];

    const rawRanges = query[0] || null;

    const result: Record<string, number[]> = {};
    attributes.forEach((attr) => {
      result[attr] =
        rawRanges && rawRanges[`${attr}_min`] !== null && rawRanges[`${attr}_max`] !== null
          ? [Number(rawRanges[`${attr}_min`]), Number(rawRanges[`${attr}_max`])]
          : [0, 0];
    });

    return result;
  }

  /**
   * Create the search options for the where parameters.
   * @param query The query string to search.
   * @returns The option for the query.
   */
  protected createPartWhereOption(
    query?: string,
    prefix: string = ""
  ): WhereOptions<PartInformation> | undefined {
    if (!query) return undefined;

    const pattern = escapeLike(query);
    const contains = { [Op.like]: `%${pattern}%` };

    // The brand and series are matched with subqueries instead of the joined relations,
    // since the joins are not always in the same (sub)query as this condition.
    const brandIds = idSubQuery(PartInformation.associations.brandRelation.target, {
      name: contains,
    });
    const seriesIds = idSubQuery(PartInformation.associations.seriesRelation.target, {
      name: contains,
    });

    const key = (attribute: string) => (prefix ? `$${prefix}${attribute}$` : attribute);

    return {
      [Op.or]: [
        { [key("name")]: contains },
        { [key("code_name")]: { [Op.like]: `${pattern}%` } },
        { [key(prefix ? "brand_id" : "brandId")]: { [Op.in]: brandIds } },
        { [key(prefix ? "series_id" : "seriesId")]: { [Op.in]: seriesIds } },
      ],
    };
  }
}

export { SequelizeListService };
