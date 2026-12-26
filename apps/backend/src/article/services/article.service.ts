import { Injectable, Logger } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Article, ArticleStatus, Summary, ArticleDto, slugify } from "@pc-builder/shared/article";
import { Products } from "@pc-builder/shared/part";
import { Document, Model } from "mongoose";

import { ArticleClass } from "../entities/Article.entity";

@Injectable()
export class ArticleService {
  private readonly logger = new Logger(ArticleService.name);

  constructor(@InjectModel("article") private articleModel: Model<ArticleClass>) {}

  /**
   * List the articles that match the criteria.
   * @param criteria The criteria to filter.
   * @returns The list of article summaries.
   */
  async list(criteria: {
    topic?: string;
    part?: Products;
    status?: ArticleStatus;
    page: number;
    limit: number;
    sort_key?: string;
    sort_order?: "asc" | "desc";
  }): Promise<Summary[]> {
    const { page, limit, sort_key, sort_order, ...filter } = criteria;
    const query: Record<string, unknown> = { ...filter };
    if (!query.status) {
      query.status = ArticleStatus.Published;
    } else if (query.status === ArticleStatus.Draft) {
      // The oldest articles have no status: null also matches a missing field.
      query.status = { $in: [ArticleStatus.Draft, null] };
    }

    const sortConfig: Record<string, 1 | -1> = {};
    if (sort_key) {
      sortConfig[sort_key] = sort_order === "desc" ? -1 : 1;
    } else {
      sortConfig.publishedAt = -1;
      sortConfig.createdAt = -1;
    }

    const instances = await this.articleModel
      .find(query)
      .select({
        _id: 1,
        slug: 1,
        title: 1,
        author: 1,
        standfirst: 1,
        createdAt: 1,
        cover: 1,
        icon: 1,
        status: 1,
        topic: 1,
        part: 1,
        views: 1,
        publishedAt: 1,
      })
      .sort(sortConfig)
      .skip((page - 1) * limit)
      .limit(limit);

    // The content is not selected, so these are not whole articles.
    return instances.flatMap((instance) => {
      const { data, error } = Summary.safeParse(this.toPlainObject(instance));
      if (data) return data;

      // One broken article must not hide all the others.
      const fields = error.issues.map(({ path }) => path.join(".")).join(", ");
      this.logger.warn(`Article ${instance._id} is not listed, invalid: ${fields}`);
      return [];
    });
  }

  /**
   * Get the article from the id or slug.
   * @param idOrSlug The id or slug of the article to get.
   * @param isPreview Whether previewing a draft is allowed.
   * @returns The article if found or null.
   */
  async getByIdOrSlug(idOrSlug: string, isPreview = false): Promise<Article | null> {
    const isId = idOrSlug.match(/^[0-9a-fA-F]{24}$/);
    const query = isId ? { _id: idOrSlug } : { slug: idOrSlug };

    const instance = await this.articleModel.findOne(query);
    if (!instance) return null;

    if (!isPreview && instance.status !== ArticleStatus.Published) {
      return null;
    }

    // Safely increment view count asynchronously if accessed as published article
    if (instance.status === ArticleStatus.Published) {
      this.articleModel
        .updateOne(query, { $inc: { views: 1 } })
        .exec()
        .catch((e: Error) => this.logger.error(`Failed to increment views: ${e.message}`, e.stack));
    }

    return this.toArticleType(instance);
  }

  /**
   * Create the article with the following DTO.
   * @param dto The article creation DTO.
   * @returns The new article object.
   */
  async create(dto: ArticleDto): Promise<Article> {
    const slug = await this.createSlug(dto.title);

    const instance = await this.articleModel.create({
      ...dto,
      // The DTO accepts any string; the schema's enum rejects unknown parts on save.
      part: dto.part as Products[],
      slug,
      views: 0,
      status: dto.status || ArticleStatus.Draft,
      publishedAt: dto.status === ArticleStatus.Published ? new Date() : null,
    });

    return this.toArticleType(instance);
  }

  /**
   * Update the article of {@link id} with the DTO attributes.
   * @param id the id of the article to update.
   * @param dto The article update DTO.
   * @returns The updated article or null if none found.
   */
  async update(id: string, dto: ArticleDto): Promise<Article | null> {
    const instance = await this.articleModel.findById(id);
    if (!instance) return null;

    const updates: Partial<ArticleClass> = { ...dto } as any;

    if (dto.status === ArticleStatus.Published && instance.status !== ArticleStatus.Published) {
      updates.publishedAt = new Date();
    }
    if (!instance.slug) updates.slug = await this.createSlug(dto.title);

    await instance.set(updates).save();
    return this.toArticleType(instance);
  }

  /**
   * Delete the article with the {@link id} and return it.
   * @param id The article's id to delete.
   * @returns The deleted article if success else null.
   */
  async delete(id: string): Promise<Article | null> {
    const instance = await this.articleModel.findById(id);
    if (!instance) return null;

    await instance.deleteOne();
    return this.toArticleType(instance);
  }

  /**
   * Publish the article.
   * @param id The article's id to publish.
   * @returns The published article.
   */
  async publish(id: string): Promise<Article | null> {
    const instance = await this.articleModel.findById(id);
    if (!instance) return null;

    instance.status = ArticleStatus.Published;
    instance.publishedAt = new Date();
    if (!instance.slug) instance.slug = await this.createSlug(instance.title);
    await instance.save();

    return this.toArticleType(instance);
  }

  /**
   * Create a slug which no other article has.
   * @param title The title to make the slug of.
   */
  private async createSlug(title: string): Promise<string> {
    const baseSlug = slugify(title) || Math.random().toString(36).substring(2, 9);

    let slug = baseSlug;
    for (let counter = 1; await this.articleModel.findOne({ slug }); counter++) {
      slug = `${baseSlug}-${counter}`;
    }
    return slug;
  }

  /**
   * Transform the mongodb {@link ArticleClass} schema object
   * to the desirable {@link Article} object.
   * @param instance The mongodb article class to transform.
   * @returns The corresponding article type object.
   */
  private toArticleType(instance: Document<unknown, {}, ArticleClass>): Article {
    return Article.parse(this.toPlainObject(instance));
  }

  private toPlainObject(instance: Document<unknown, {}, ArticleClass>) {
    const json = instance.toJSON();
    const { _id, __v, ...obj } = json;
    const id = _id.toString();

    // The oldest articles have no status, and no slug until they are saved again: their id opens them too.
    return { id, ...obj, slug: obj.slug || id, status: obj.status ?? ArticleStatus.Draft };
  }
}
