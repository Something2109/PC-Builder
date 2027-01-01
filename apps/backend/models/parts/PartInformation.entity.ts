import Part, { Products, Infos, generateUniqueSlug, variantGroup } from "@pc-builder/shared/part";
import { Includeable, Op, SaveOptions } from "sequelize";
import {
  AllowNull,
  Column,
  DataType,
  Default,
  DefaultScope,
  HasMany,
  HasOne,
  Model,
  PrimaryKey,
  Scopes,
  Table,
  ForeignKey,
  BelongsTo,
  BeforeSave,
  BeforeValidate,
} from "sequelize-typescript";

import { ModelScopes, Tables, defaultFilter } from "@/models/interface";

import BrandModel from "./Brand.entity";
import AccessorySpecModel from "./info/AccessorySpec.entity";
import CaseFanSupportModel from "./info/CaseFanSupport.entity";
import CaseHardDriveSupportModel from "./info/CaseHardDriveSupport.entity";
import CaseMainboardSupportModel from "./info/CaseMainboardSupport.entity";
import CasePSUSupportModel from "./info/CasePSUSupport.entity";
import CaseRadiatorSupportModel from "./info/CaseRadiatorSupport.entity";
import CaseSpecModel from "./info/CaseSpec.entity";
import CPUBlockSocketModel from "./info/CPUBlockSocketSupport.entity";
import CPUBlockSpecModel from "./info/CPUBlockSpec.entity";
import CPUCoreConfigModel from "./info/CPUCoreConfig.entity";
import CPUMemoryModel from "./info/CPUMemory.entity";
import CPUPerformanceModel from "./info/CPUPerformance.entity";
import CPUSpecModel from "./info/CPUSpec.entity";
import FanSpecModel from "./info/FanSpec.entity";
import GPUFeatureModel from "./info/GPUFeature.entity";
import GPUMemoryModel from "./info/GPUMemory.entity";
import GPUPerformanceModel from "./info/GPUPerformance.entity";
import GPUSpecModel from "./info/GPUSpec.entity";
import GraphicCardPortModel from "./info/GraphicCardPort.entity";
import GraphicCardSpecModel from "./info/GraphicCardSpec.entity";
import HDDSpecModel from "./info/HDDSpec.entity";
import MainboardFanConnectorModel from "./info/MainboardFanConnector.entity";
import MainboardPCIeModel from "./info/MainboardPCIe.entity";
import MainboardPowerConnectorModel from "./info/MainboardPowerConnector.entity";
import MainboardSpecModel from "./info/MainboardSpec.entity";
import MainboardStorageConnectorModel from "./info/MainboardStorageConnector.entity";
import MainboardUSBConnectorModel from "./info/MainboardUSBConnector.entity";
import PartExternalPortModel from "./info/PartExternalPorts.entity";
import ProcessorCacheModel from "./info/ProcessorCache.entity";
import PSUConnectorModel from "./info/PSUConnector.entity";
import PSUSpecModel from "./info/PSUSpec.entity";
import PumpSpecModel from "./info/PumpSpec.entity";
import RadiatorSpecModel from "./info/RadiatorSpec.entity";
import RAMSpecModel from "./info/RAMSpec.entity";
import SSDSpecModel from "./info/SSDSpec.entity";
import StorageCacheModel from "./info/StorageCache.entity";
import StoragePerformanceModel from "./info/StoragePerformance.entity";
import SeriesModel from "./Series.entity";

@DefaultScope(() => ({
  include: [
    { model: BrandModel, attributes: ["name"] },
    { model: SeriesModel, attributes: ["name"] },
  ],
  attributes: {
    exclude: ["createdAt", "updatedAt"],
  },
}))
@Scopes(() => ({
  [ModelScopes.SUMMARY]: (attributes?: string[]) => ({
    attributes: attributes?.length
      ? ["id", ...attributes.filter((attr) => attr !== "brand" && attr !== "series")]
      : [],
    include: [
      { model: BrandModel, attributes: ["name"] },
      { model: SeriesModel, attributes: ["name"] },
    ],
  }),
  [ModelScopes.FILTER]: (options: Part.Filter["part"], ...include: Includeable[]) => ({
    where: defaultFilter(options),
    include: [
      { model: BrandModel, attributes: ["name"] },
      { model: SeriesModel, attributes: ["name"] },
      ...include,
    ],
  }),
  [ModelScopes.DETAIL]: {
    attributes: { exclude: ["createdAt", "updatedAt"] },
    include: [
      { model: BrandModel, attributes: ["name"] },
      { model: SeriesModel, attributes: ["name"] },
    ],
  },
}))
@Table({
  modelName: Tables.PART,
  indexes: [
    {
      name: "brand_idx",
      fields: ["brand_id"],
    },
    {
      name: "series_idx",
      fields: ["series_id"],
    },
    {
      name: "part_series_idx",
      fields: ["part", "series_id"],
    },
    {
      name: "slug_idx",
      unique: true,
      fields: ["slug"],
    },
    {
      name: "code_name_idx",
      fields: ["code_name"],
    },
    {
      name: "brand_code_name_idx",
      unique: true,
      fields: ["brand_id", "code_name"],
    },
    {
      name: "part_variant_group_idx",
      fields: ["part", "brand_id", "variant_group"],
    },
  ],
})
export default class PartInformation extends Model implements Part.Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @Column({
    type: DataType.STRING,
    validate: { isIn: [Object.values(Products)] },
  })
  declare part: Products;

  @AllowNull(false)
  @Column(DataType.STRING)
  declare name: string;

  @Column(DataType.STRING)
  declare code_name: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  declare slug: string;

  @Column(DataType.STRING)
  declare variant_group: string | null;

  @ForeignKey(() => BrandModel)
  @AllowNull(true)
  @Column({
    type: DataType.INTEGER,
    field: "brand_id",
  })
  declare brandId: number | null;

  @BelongsTo(() => BrandModel, "brandId")
  declare brandRelation: BrandModel | null;

  @ForeignKey(() => SeriesModel)
  @AllowNull(true)
  @Column({
    type: DataType.INTEGER,
    field: "series_id",
  })
  declare seriesId: number | null;

  @BelongsTo(() => SeriesModel, "seriesId")
  declare seriesRelation: SeriesModel | null;

  // Without an initial value: it would be set after the constructor and erase the given one
  declare private _tempBrand?: string | null;
  declare private _tempSeries?: string | null;

  @Column(DataType.VIRTUAL)
  get brand(): string | null {
    return this.brandRelation ? this.brandRelation.name : (this._tempBrand ?? null);
  }
  set brand(val: string | null) {
    this._tempBrand = val;
  }

  @Column(DataType.VIRTUAL)
  get series(): string | null {
    return this.seriesRelation ? this.seriesRelation.name : (this._tempSeries ?? null);
  }
  set series(val: string | null) {
    this._tempSeries = val;
  }

  @BeforeSave
  static async normalizeBrandAndSeries(instance: PartInformation, options: any) {
    const transaction = options?.transaction;

    // A name which is not given changes nothing, and an empty one takes the brand or series away
    const { _tempBrand: brand, _tempSeries: series } = instance;
    instance._tempBrand = undefined;
    instance._tempSeries = undefined;

    if (brand !== undefined) {
      const oldId = instance.brandId;
      if (brand) {
        const [record] = await BrandModel.findOrCreate({
          where: { name: brand },
          defaults: { name: brand },
          transaction,
        });
        instance.brandId = record.id;
      } else {
        instance.brandId = null;
      }
      // A series is of one brand
      if (instance.brandId !== oldId) instance.seriesId = null;
    }

    if (series !== undefined) {
      if (series && instance.brandId) {
        const [record] = await SeriesModel.findOrCreate({
          where: { name: series, brandId: instance.brandId },
          defaults: { name: series, brandId: instance.brandId },
          transaction,
        });
        instance.seriesId = record.id;
      } else {
        instance.seriesId = null;
      }
    }
  }

  // Before the validation, which refuses a part without a slug
  @BeforeValidate
  static async generateSlugHook(instance: PartInformation, options?: SaveOptions) {
    // The slug is the address of the part: it only changes with the name
    const isKept =
      !instance.isNewRecord &&
      instance.slug &&
      !instance.changed("name") &&
      !instance.changed("slug");
    if (!instance.name || isKept) return;

    instance.slug = await generateUniqueSlug(instance, async (slug) => {
      const other = await PartInformation.unscoped().findOne({
        attributes: ["id"],
        where: { slug, id: { [Op.ne]: instance.id } },
        transaction: options?.transaction,
      });
      return other !== null;
    });
    // Sequelize has already chosen the columns to write when it validates
    const fields = options?.fields as string[] | undefined;
    if (fields && !fields.includes("slug")) fields.push("slug");
  }

  @BeforeValidate
  static async updateVariantGroupHook(instance: PartInformation, options?: SaveOptions) {
    const brandChanged = instance._tempBrand !== undefined || instance.changed("brandId");
    const isUnchanged =
      !instance.isNewRecord &&
      !instance.changed("name") &&
      !instance.changed("code_name") &&
      !instance.changed("part") &&
      !brandChanged;
    if (isUnchanged) return;

    let brandName: string | null;
    if (instance._tempBrand !== undefined) {
      brandName = instance._tempBrand || null;
    } else if (!instance.changed("brandId") && instance.brandRelation) {
      brandName = instance.brandRelation.name;
    } else if (instance.brandId && instance.part === Products.RAM) {
      const brand = await BrandModel.findByPk(instance.brandId, {
        attributes: ["name"],
        transaction: options?.transaction,
      });
      brandName = brand?.name ?? null;
    } else {
      brandName = null;
    }

    instance.variant_group = variantGroup(
      instance.part,
      brandName,
      instance.name,
      instance.code_name
    );
    // Sequelize has already chosen the columns to write when it validates
    const fields = options?.fields as string[] | undefined;
    if (fields && !fields.includes("variant_group")) fields.push("variant_group");
  }

  @Column(DataType.DATE)
  declare launch_date: Date | null;

  @Column({ type: DataType.STRING, validate: { isUrl: true } })
  declare url: string | null;

  @Column(DataType.STRING)
  declare image_url: string | null;

  @HasOne(() => CPUSpecModel)
  declare [Infos.CPU_SPEC]: CPUSpecModel | null;

  @HasOne(() => CPUPerformanceModel)
  declare [Infos.CPU_PERF]: CPUPerformanceModel | null;

  @HasMany(() => CPUCoreConfigModel)
  declare [Infos.CPU_CORES]: CPUCoreConfigModel[];

  @HasMany(() => CPUMemoryModel)
  declare [Infos.CPU_MEMORY]: CPUMemoryModel[];

  @HasOne(() => GPUSpecModel)
  declare [Infos.GPU_SPEC]: GPUSpecModel | null;

  @HasOne(() => GPUPerformanceModel)
  declare [Infos.GPU_PERF]: GPUPerformanceModel | null;

  @HasOne(() => GPUMemoryModel)
  declare [Infos.GPU_MEMORY]: GPUMemoryModel | null;

  @HasOne(() => GPUFeatureModel)
  declare [Infos.GPU_FEAT]: GPUFeatureModel | null;

  @HasOne(() => ProcessorCacheModel)
  declare [Infos.PROCESSOR_CACHE]: ProcessorCacheModel | null;

  @HasOne(() => GraphicCardSpecModel)
  declare [Infos.GRAPHIC_CARD_SPEC]: GraphicCardSpecModel | null;

  @HasMany(() => GraphicCardPortModel)
  declare [Infos.GRAPHIC_CARD_PORT]: GraphicCardPortModel[];

  @HasOne(() => MainboardSpecModel)
  declare [Infos.MAIN_SPEC]: MainboardSpecModel | null;

  @HasMany(() => MainboardPowerConnectorModel)
  declare [Infos.MAIN_POWER]: MainboardPowerConnectorModel[];

  @HasMany(() => MainboardPCIeModel)
  declare [Infos.MAIN_PCIE]: MainboardPCIeModel[];

  @HasMany(() => MainboardStorageConnectorModel)
  declare [Infos.MAIN_STORAGE]: MainboardStorageConnectorModel[];

  @HasMany(() => MainboardUSBConnectorModel)
  declare [Infos.MAIN_USB]: MainboardUSBConnectorModel[];

  @HasMany(() => MainboardFanConnectorModel)
  declare [Infos.MAIN_FAN]: MainboardFanConnectorModel[];

  @HasOne(() => RAMSpecModel)
  declare [Infos.RAM_SPEC]: RAMSpecModel | null;

  @HasOne(() => SSDSpecModel)
  declare [Infos.SSD_SPEC]: SSDSpecModel | null;

  @HasOne(() => HDDSpecModel)
  declare [Infos.HDD_SPEC]: HDDSpecModel | null;

  @HasOne(() => StoragePerformanceModel)
  declare [Infos.STORAGE_PERF]: StoragePerformanceModel | null;

  @HasOne(() => StorageCacheModel)
  declare [Infos.STORAGE_CACHE]: StorageCacheModel | null;

  @HasOne(() => PSUSpecModel)
  declare [Infos.PSU_SPEC]: PSUSpecModel | null;

  @HasMany(() => PSUConnectorModel)
  declare [Infos.PSU_CONNECTOR]: PSUConnectorModel[];

  @HasOne(() => CaseSpecModel)
  declare [Infos.CASE_SPEC]: CaseSpecModel | null;

  @HasMany(() => CaseFanSupportModel)
  declare [Infos.CASE_FAN]: CaseFanSupportModel[];

  @HasMany(() => CaseMainboardSupportModel)
  declare [Infos.CASE_MAIN]: CaseMainboardSupportModel[];

  @HasMany(() => CaseHardDriveSupportModel)
  declare [Infos.CASE_HARD_DRIVE]: CaseHardDriveSupportModel[];

  @HasMany(() => CaseRadiatorSupportModel)
  declare [Infos.CASE_RADIATOR]: CaseRadiatorSupportModel[];

  @HasMany(() => CasePSUSupportModel)
  declare [Infos.CASE_PSU]: CasePSUSupportModel[];

  @HasOne(() => FanSpecModel)
  declare [Infos.FAN_SPEC]: FanSpecModel | null;

  @HasOne(() => CPUBlockSpecModel)
  declare [Infos.CPU_BLOCK_SPEC]: CPUBlockSpecModel;

  @HasMany(() => CPUBlockSocketModel)
  declare [Infos.CPU_BLOCK_SOCKET]: CPUBlockSocketModel[];

  @HasOne(() => PumpSpecModel)
  declare [Infos.PUMP_SPEC]: PumpSpecModel;

  @HasOne(() => RadiatorSpecModel)
  declare [Infos.RADIATOR_SPEC]: RadiatorSpecModel;

  @HasMany(() => PartExternalPortModel)
  declare [Infos.EXTERNAL_PORTS]: PartExternalPortModel[];

  @HasOne(() => AccessorySpecModel)
  declare [Infos.ACCESSORY_SPEC]: AccessorySpecModel;
}
