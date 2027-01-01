import { ConflictException, Injectable } from "@nestjs/common";
import Part, { Infos, Products } from "@pc-builder/shared/part";
import { Includeable, Model, ModelStatic, QueryTypes, Transaction } from "sequelize";
import { Sequelize } from "sequelize-typescript";
import { CdnService } from "src/cdn/cdn.service";
import { z } from "zod";

import { ModelScopes, Tables } from "@/models/interface";
import { PartInformation } from "@/models/parts";

import { DatabaseCRUDInterface, StoredPart } from "../interface/database.interface";
import { CHEAPEST_PRICE } from "./SequelizeList.service";

function parseLatency(raw: string | number[] | null): number[] | null {
  if (raw === null || raw === undefined) return null;
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(Number) : null;
  } catch {
    return null;
  }
}

@Injectable()
class SequelizeCRUDService implements DatabaseCRUDInterface {
  private _PartModel?: ModelStatic<PartInformation>;
  private _InfoModels?: { [key in Infos]: ModelStatic<any> };

  private get PartModel(): ModelStatic<PartInformation> {
    if (!this._PartModel) {
      this._PartModel = PartInformation.scope(ModelScopes.DETAIL);
    }
    return this._PartModel;
  }

  private get InfoModels(): { [key in Infos]: ModelStatic<any> } {
    if (!this._InfoModels) {
      this._InfoModels = Object.entries(PartInformation.associations).reduce(
        (acc, [key, association]) => {
          const info = key as Infos;
          acc[info] = association.target.scope(ModelScopes.DETAIL);
          return acc;
        },
        {} as { [key in Infos]: ModelStatic<any> }
      );
    }
    return this._InfoModels;
  }

  constructor(
    private readonly sequelize: Sequelize,
    private readonly cdnService: CdnService
  ) {}

  async get(
    idOrSlug: string,
    infos?: Infos[],
    transaction?: Transaction
  ): Promise<StoredPart | null> {
    const include = this.infoToModel(infos);

    const isUUID = z.string().uuid().safeParse(idOrSlug).success;
    let instance: PartInformation | null = null;

    if (isUUID) {
      instance = await this.PartModel.findByPk(idOrSlug, {
        include,
        transaction,
      });
    } else {
      instance = await this.PartModel.findOne({
        where: { slug: idOrSlug },
        include,
        transaction,
      });
    }

    return instance?.toJSON() ?? null;
  }

  async variants(brandId: number | null, variantGroup: string): Promise<Part.PartVariant[]> {
    const brandClause =
      brandId === null
        ? `\`${Tables.PART}\`.\`brand_id\` IS NULL`
        : `\`${Tables.PART}\`.\`brand_id\` = :brandId`;

    const rows = await this.sequelize.query<{
      id: string;
      slug: string;
      code_name: string;
      latency: string | number[] | null;
      voltage: number | string | null;
      price: number | string | null;
    }>(
      `SELECT \`${Tables.PART}\`.\`id\`, \`${Tables.PART}\`.\`slug\`, ` +
        `\`${Tables.PART}\`.\`code_name\`, \`${Infos.RAM_SPEC}\`.\`latency\`, ` +
        `\`${Infos.RAM_SPEC}\`.\`voltage\`, ${CHEAPEST_PRICE} AS \`price\` ` +
        `FROM \`${Tables.PART}\` ` +
        `LEFT JOIN \`${Infos.RAM_SPEC}\` ` +
        `ON \`${Infos.RAM_SPEC}\`.\`id\` = \`${Tables.PART}\`.\`id\` ` +
        `WHERE \`${Tables.PART}\`.\`part\` = :part ` +
        `AND ${brandClause} ` +
        `AND \`${Tables.PART}\`.\`variant_group\` = :variantGroup ` +
        `ORDER BY \`${Tables.PART}\`.\`code_name\` ASC, \`${Tables.PART}\`.\`id\` ASC`,
      {
        type: QueryTypes.SELECT,
        replacements: { part: Products.RAM, brandId, variantGroup },
      }
    );

    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      code_name: row.code_name,
      latency: parseLatency(row.latency),
      voltage: row.voltage === null || row.voltage === undefined ? null : Number(row.voltage),
      price: row.price === null || row.price === undefined ? null : Number(row.price),
    }));
  }

  async set(
    idOrSlug: string,
    { part, ...data }: Part.DTO,
    infos?: Infos[]
  ): Promise<StoredPart | null> {
    return await this.sequelize.transaction(async (transaction) => {
      const isUUID = z.uuid().safeParse(idOrSlug).success;

      let instance: PartInformation | null = null;
      if (isUUID) {
        instance = await this.PartModel.findByPk(idOrSlug, { transaction });
      } else {
        instance = await this.PartModel.findOne({ where: { slug: idOrSlug }, transaction });
      }

      if (!instance) return null;

      await this.validateCodename(
        data.code_name ?? instance.code_name,
        data.brand ?? instance.brand,
        instance.id,
        transaction
      );

      instance.set(data);
      if (!instance.part) instance.part = part as Products;

      await this.processImage(instance, { part, ...data } as Part.DTO);

      await instance.save({ transaction });

      const realId = instance.id;
      if (infos) {
        await Promise.all(infos.map((info) => this.setInfo(realId, info, data[info], transaction)));
      }

      return await this.get(realId, infos, transaction);
    });
  }

  async create(data: Part.DTO, infos?: Infos[]): Promise<StoredPart> {
    return (await this.sequelize.transaction(async (transaction) => {
      await this.validateCodename(data.code_name, data.brand, undefined, transaction);

      let instance = PartInformation.build(data);

      await this.processImage(instance, data);

      instance = await instance.save({ transaction });

      if (infos) {
        await Promise.all(
          infos.map((info) => this.setInfo(instance.id, info, data[info], transaction))
        );
      }

      return (await this.get(instance.id, infos, transaction))!;
    }))!;
  }

  private async processImage(instance: PartInformation, data: Part.DTO) {
    if (data.image_url && data.image_url.startsWith("http")) {
      const localUrl = await this.cdnService.downloadAndOptimize(
        data.image_url,
        instance.part || data.part,
        instance.id
      );
      if (localUrl) {
        instance.image_url = localUrl;
      }
    }
  }

  async delete(idOrSlug: string, infos?: Infos[]): Promise<StoredPart | null> {
    const include = this.infoToModel(infos);

    return await this.sequelize.transaction(async (transaction) => {
      const isUUID = z.string().uuid().safeParse(idOrSlug).success;

      let instance: PartInformation | null = null;
      if (isUUID) {
        instance = await this.PartModel.findByPk(idOrSlug, {
          include,
          transaction,
        });
      } else {
        instance = await this.PartModel.findOne({
          where: { slug: idOrSlug },
          include,
          transaction,
        });
      }
      if (!instance) return null;

      await instance.destroy({ transaction });

      return instance.toJSON();
    });
  }

  /**
   * Map the info enum to the includes of the part query.
   * One-to-many information (PCIe slots, ports...) is fetched in a separate query:
   * joining several of them at once returns the product of their row counts.
   * @param infos The info list.
   * @returns The include list mapped from the info list.
   */
  protected infoToModel(infos?: Infos[]): Includeable[] {
    if (!infos) return [];

    return infos.map((info) => ({
      model: this.InfoModels[info],
      as: info,
      separate: PartInformation.associations[info].isMultiAssociation,
    }));
  }

  /**
   * Validate that no part of the brand uses the code name yet. Two brands can use the same one.
   * @param code_name
   * @param brand The brand name of the part.
   * @param id The optional id of the part being updated (excluded from the check).
   * @throws ConflictException if another part of the brand already uses the code name.
   */
  protected async validateCodename(
    code_name: string,
    brand?: string | null,
    id?: string,
    transaction?: Transaction
  ) {
    if (!code_name) return;

    const same = await this.PartModel.findAll({ where: { code_name }, transaction });
    const key = (name?: string | null) => (name ?? "").toLowerCase();
    if (same.some((other) => other.id !== id && key(other.brand) === key(brand)))
      throw new ConflictException(`Part already exists with the code name: ${code_name}`);
  }

  /**
   * Update the info related to the {@link id} and {@link info} parameter
   * from the {@link data} parameter.
   * The function will first map the old value from the primary keys of the instance
   * to distinguish the already created data and the new one.
   * Based on the mapping, the function will choose to update the current instance or
   * create the new instance for the {@link data}.
   * Then it deletes the old deprecated instances and save the new instances.
   * @param id The id of the product to update info.
   * @param info The info to update data.
   * @param data The data to update.
   */
  protected async setInfo(
    id: string,
    info: Infos,
    data: Part.DTO[typeof info],
    transaction?: Transaction
  ): Promise<void> {
    // If data is undefined (no operation specified)
    if (data === undefined) return;

    const instances = await this.InfoModels[info].findAll({
      where: { id },
      transaction,
    });

    // If data is null (delete the info)
    if (data === null) {
      await Promise.all(instances.map((value) => value.destroy({ transaction })));
      return;
    }

    const dataArr = Array.isArray(data) ? data : [data];
    const primaryKeys = this.InfoModels[info].primaryKeyAttributes;

    // Map the old value based on the primary keys of it
    const oldInstances = instances.reduce<{
      [key in string]: Model<any, any>;
    }>((acc, value) => {
      const key = this.hashByAttributes(value, primaryKeys);
      acc[key] = value;
      return acc;
    }, {});

    // resolve the data based on the old value
    const newInstances = dataArr.map((value) => {
      const key = this.hashByAttributes({ id, ...value }, primaryKeys);

      // if no old data existed
      if (!oldInstances[key]) return this.InfoModels[info].build({ id, ...value });

      // if old data existed
      const infoInstance = oldInstances[key];

      delete oldInstances[key];

      infoInstance.set(value);

      return infoInstance;
    });

    // destroy the unused old data and save the new data
    await Promise.all([
      ...Object.values(oldInstances).map((value) => value.destroy({ transaction })),
      ...newInstances.map((value) => value.save({ transaction })),
    ]);
  }

  /**
   * Create a string that is a combination of the given key of an object.
   * @param instance The object containing the key to hash.
   * @param attrs The attributes used in the hash.
   * @returns The hashed string.
   */
  protected hashByAttributes<T extends string>(instance: { [key in T]: any }, attrs: readonly T[]) {
    return attrs.map((value) => instance[value]).join("-");
  }
}

export { SequelizeCRUDService };
