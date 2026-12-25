import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/sequelize";
import * as API from "@pc-builder/shared/API";
import { BulkLearnDto, CreateAliasDto, UpdateAliasDto } from "@pc-builder/shared/part";
import { normalizeKey } from "@pc-builder/shared/part/mapper/utils";
import { Op, WhereOptions } from "sequelize";
import { Model, ModelCtor } from "sequelize-typescript";

import AliasEntry from "@/models/alias/AliasEntry.entity";
import AliasLearnerLog from "@/models/alias/AliasLearnerLog.entity";

import { DbAliasLearner } from "./db-alias-learner.service";
import { DbAliasRegistry } from "./db-alias-registry.service";

type Query = Record<string, string | string[]>;

const DATE_FIELDS = ["createdAt", "updatedAt", "created_at", "updated_at"];

/** The columns an alias list can be sorted by. */
const ALIAS_SORT_FIELDS = [
  ...["id", "product", "info", "attribute", "alias", "source", "frequency", "confidence"],
  ...DATE_FIELDS,
];

/** The columns a log list can be sorted by. */
const LOG_SORT_FIELDS = [
  ...["id", "product", "info", "attribute", "raw_key", "normalized_key"],
  ...["match_type", "match_score", "status"],
  ...DATE_FIELDS,
];

/** Manages the aliases of the raw keys, and keeps the registry in memory up to date. */
@Injectable()
export class AliasService {
  constructor(
    @InjectModel(AliasEntry)
    private readonly aliasModel: typeof AliasEntry,
    @InjectModel(AliasLearnerLog)
    private readonly logModel: typeof AliasLearnerLog,
    private readonly registry: DbAliasRegistry,
    private readonly learner: DbAliasLearner
  ) {}

  async list(params: Query): Promise<API.TablePage<AliasEntry>> {
    const where: Record<string, unknown> = this.pickFilters(params, [
      "product",
      "info",
      "attribute",
    ]);
    if (typeof params.alias === "string" && params.alias) {
      where.alias = { [Op.like]: `%${normalizeKey(params.alias)}%` };
    }

    return this.paginate<AliasEntry>(this.aliasModel, where, params, ALIAS_SORT_FIELDS);
  }

  async get(id: number): Promise<AliasEntry> {
    const entry = await this.aliasModel.findByPk(id);
    if (!entry) throw new NotFoundException("Alias entry not found");

    return entry;
  }

  async create(dto: CreateAliasDto): Promise<AliasEntry> {
    const alias = this.normalizeAlias(dto.alias);
    const { product, info, attribute } = dto;

    if (await this.aliasModel.findOne({ where: { product, info, attribute, alias } })) {
      throw new BadRequestException("Alias entry already exists.");
    }

    const created = await this.aliasModel.create({ ...dto, alias });
    this.registry.remember(created);

    return created;
  }

  async update(id: number, dto: UpdateAliasDto): Promise<AliasEntry> {
    const entry = await this.get(id);
    const { product, info, attribute } = { ...entry.toJSON(), ...dto };
    const alias = dto.alias === undefined ? entry.alias : this.normalizeAlias(dto.alias);

    const duplicate = await this.aliasModel.findOne({
      where: { id: { [Op.ne]: id }, product, info, attribute, alias },
    });
    if (duplicate) {
      throw new BadRequestException("Another alias entry with these attributes already exists.");
    }

    const previous = entry.toJSON();
    await entry.update({ ...dto, alias });
    await this.registry.forget(previous);
    this.registry.remember(entry);

    return entry;
  }

  async delete(id: number): Promise<void> {
    const entry = await this.get(id);

    await entry.destroy();
    await this.registry.forget(entry);
  }

  async listLogs(params: Query): Promise<API.TablePage<AliasLearnerLog>> {
    const where = this.pickFilters(params, ["product", "status"]);

    return this.paginate<AliasLearnerLog>(this.logModel, where, params, LOG_SORT_FIELDS);
  }

  /** Confirm a guess of the learner. */
  async approveLog(id: number): Promise<AliasLearnerLog> {
    const log = await this.getLog(id);
    const { product, info, attribute } = log;
    const alias = this.normalizeAlias(log.raw_key);

    // The learner normally added it already
    await this.aliasModel.findOrCreate({
      where: { product, info, attribute, alias },
      defaults: { source: "learned", frequency: 1, confidence: 1 },
    });
    this.registry.remember({ product, info, attribute, alias });

    return log.update({ status: "approved" });
  }

  /** Refuse a guess of the learner, and remove the alias it added. */
  async rejectLog(id: number): Promise<AliasLearnerLog> {
    const log = await this.getLog(id);
    const { product, info, attribute } = log;
    const alias = normalizeKey(log.raw_key);

    await this.aliasModel.destroy({ where: { product, info, attribute, alias } });
    await this.registry.forget({ product, info, attribute, alias });

    return log.update({ status: "rejected" });
  }

  async learn({ rawRecords, product, minCount }: BulkLearnDto) {
    return this.learner.learnFromData(rawRecords, product, this.registry, minCount);
  }

  private async getLog(id: number): Promise<AliasLearnerLog> {
    const log = await this.logModel.findByPk(id);
    if (!log) throw new NotFoundException("Learner log entry not found");

    return log;
  }

  private normalizeAlias(alias: string): string {
    const normalized = normalizeKey(alias);
    if (!normalized) {
      throw new BadRequestException("Alias key cannot be empty after normalization");
    }
    return normalized;
  }

  private pickFilters(params: Query, keys: string[]): Record<string, string> {
    return Object.fromEntries(
      keys.flatMap((key) => {
        const value = params[key];
        return typeof value === "string" && value ? [[key, value]] : [];
      })
    );
  }

  private async paginate<M extends Model>(
    model: ModelCtor<M>,
    where: WhereOptions,
    params: Query,
    sortFields: string[]
  ): Promise<API.TablePage<M>> {
    const { page, limit, sort_key, sort_order } = API.toPageOptions(params);

    const { rows, count } = await model.findAndCountAll({
      where,
      limit,
      offset: (page - 1) * limit,
      order: [
        sort_key && sortFields.includes(sort_key)
          ? [sort_key, sort_order ?? "asc"]
          : ["created_at", "DESC"],
      ],
    });

    return { data: rows, total: count, page, limit, totalPages: Math.ceil(count / limit) };
  }
}
