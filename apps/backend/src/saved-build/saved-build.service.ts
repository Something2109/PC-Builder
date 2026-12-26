import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/sequelize";
import Build from "@pc-builder/shared/build";
import {
  BuildParts,
  CreateSavedBuildDto,
  MAX_SAVED_BUILDS,
  SampleBuild,
  SampleUse,
  SavedBuildDetail,
  SavedBuildSummary,
  SharedBuild,
  UpdateSavedBuildDto,
  partIds,
} from "@pc-builder/shared/build/saved";
import { randomBytes } from "node:crypto";
import { Op } from "sequelize";
import { BuildService } from "src/build/build.service";

import SavedBuildModel from "@/models/user/SavedBuild.entity";

/** 128 random bits: a link cannot be guessed. */
const newShareId = () => randomBytes(16).toString("base64url");

/**
 * The builds kept in the accounts. Every method but {@link getShared} and
 * {@link listSamples} takes the owner,
 * and the build of somebody else is not found, the same as one that does not exist.
 */
@Injectable()
export class SavedBuildService {
  constructor(
    @InjectModel(SavedBuildModel)
    private readonly model: typeof SavedBuildModel,
    private readonly buildService: BuildService
  ) {}

  async list(userId: string): Promise<SavedBuildSummary[]> {
    const builds = await this.model.findAll({ where: { userId }, order: [["updatedAt", "DESC"]] });
    return builds.map((build) => this.summary(build));
  }

  async get(userId: string, id: string): Promise<SavedBuildDetail> {
    const build = await this.find(userId, id);
    return { ...this.summary(build), ...(await this.parts(build.parts)) };
  }

  async getShared(shareId: string): Promise<SharedBuild> {
    const build = await this.model.findOne({ where: { shareId } });
    if (!build) throw new NotFoundException("The build is not found.");

    const { name, updatedAt } = this.summary(build);
    return { name, updatedAt, ...(await this.parts(build.parts)) };
  }

  async create(userId: string, values: CreateSavedBuildDto): Promise<SavedBuildSummary> {
    if ((await this.model.count({ where: { userId } })) >= MAX_SAVED_BUILDS)
      throw new ConflictException(
        `You can keep ${MAX_SAVED_BUILDS} builds. Delete one to save another.`
      );

    return this.summary(await this.model.create({ ...values, userId }));
  }

  async update(
    userId: string,
    id: string,
    values: UpdateSavedBuildDto
  ): Promise<SavedBuildSummary> {
    const build = await this.find(userId, id);
    return this.summary(await build.update(values));
  }

  async delete(userId: string, id: string) {
    if ((await this.model.destroy({ where: { id, userId } })) === 0)
      throw new NotFoundException("The build is not found.");
  }

  /** Give the build a link. A build already shared keeps the one it has. */
  async share(userId: string, id: string): Promise<SavedBuildSummary> {
    // Only when there is none, so that two requests together end with the same link.
    await this.model.update(
      { shareId: newShareId() },
      { where: { id, userId, shareId: null }, silent: true }
    );
    return this.summary(await this.find(userId, id));
  }

  /** The builds shown to everybody. */
  async listSamples(): Promise<SampleBuild[]> {
    const builds = await this.model.findAll({
      where: { sample: { [Op.ne]: null }, shareId: { [Op.ne]: null } },
      order: [["updatedAt", "DESC"]],
    });
    return builds.map(({ name, shareId, sample, parts, updatedAt }) => ({
      ...{ name, shareId: shareId!, use: sample!, partIds: partIds(parts) },
      updatedAt: (updatedAt as Date).toISOString(),
    }));
  }

  /** Show a build to everybody, which gives it a link. */
  async publish(userId: string, id: string, use: SampleUse): Promise<SavedBuildSummary> {
    await this.share(userId, id);
    await this.model.update({ sample: use }, { where: { id, userId }, silent: true });
    return this.summary(await this.find(userId, id));
  }

  /** Take a build out of the samples. Its link still works. */
  async unpublish(userId: string, id: string): Promise<SavedBuildSummary> {
    await this.model.update({ sample: null }, { where: { id, userId }, silent: true });
    return this.summary(await this.find(userId, id));
  }

  /** Make the build private. Its link never works again: sharing it later gives a new one. */
  async unshare(userId: string, id: string): Promise<SavedBuildSummary> {
    await this.model.update(
      { shareId: null, sample: null },
      { where: { id, userId }, silent: true }
    );
    return this.summary(await this.find(userId, id));
  }

  private async find(userId: string, id: string) {
    const build = await this.model.findOne({ where: { id, userId } });
    if (!build) throw new NotFoundException("The build is not found.");
    return build;
  }

  private summary(build: SavedBuildModel): SavedBuildSummary {
    return {
      id: build.id,
      name: build.name,
      shareId: build.shareId ?? null,
      partCount: partIds(build.parts).length,
      updatedAt: (build.updatedAt as Date).toISOString(),
      sample: build.sample ?? null,
    };
  }

  private async parts(list: Build.List): Promise<BuildParts> {
    const details = (await this.buildService.getPartDetails(list)) as BuildParts["details"];
    const found = Object.values(details).flat().length;
    return { details, missing: partIds(list).length - found };
  }
}
