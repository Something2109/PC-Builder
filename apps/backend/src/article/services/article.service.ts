import { Injectable, Logger } from "@nestjs/common";
import { InjectModel } from "@nestjs/sequelize";
import { Article, ArticleStatus, Summary, ArticleDto, slugify } from "@pc-builder/shared/article";
import { Products } from "@pc-builder/shared/part";
import { col, fn, Op, where } from "sequelize";

import ArticleModel from "@/models/article/Article.entity";

/** What a list gives of an article: everything but its content. */
const SUMMARY_COLUMNS = [
  ...["id", "slug", "title", "author", "standfirst", "cover", "icon", "topic", "part"],
  ...["status", "views", "publishedAt", "createdAt"],
];

/** The columns a list can be sorted by. */
const SORT_COLUMNS = [
  "title",
  "author",
  "status",
  "views",
  "publishedAt",
  "createdAt",
  "updatedAt",
];

/** The longest slug made of a title, which leaves room for a counter. */
const MAX_SLUG_LENGTH = 200;

/** Whether the list in the column has the text. */
const has = (column: "topic" | "part", text: string) =>
  where(fn("JSON_CONTAINS", col(column), JSON.stringify(text)), 1);

@Injectable()
export class ArticleService {
  private readonly logger = new Logger(ArticleService.name);

  constructor(@InjectModel(ArticleModel) private articleModel: typeof ArticleModel) {}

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
    const { page, limit, sort_key, sort_order, topic, part, status } = criteria;
    const conditions = [
      { status: status ?? ArticleStatus.Published },
      ...(topic ? [has("topic", topic)] : []),
      ...(part ? [has("part", part)] : []),
    ];

    const instances = await this.articleModel.findAll({
      attributes: SUMMARY_COLUMNS,
      where: { [Op.and]: conditions },
      order:
        sort_key && SORT_COLUMNS.includes(sort_key)
          ? [[sort_key, sort_order === "desc" ? "DESC" : "ASC"]]
          : [
              ["publishedAt", "DESC"],
              ["createdAt", "DESC"],
            ],
      offset: (page - 1) * limit,
      limit,
    });

    // The content is not selected, so these are not whole articles.
    return instances.flatMap((instance) => {
      const { data, error } = Summary.safeParse(this.toPlainObject(instance));
      if (data) return data;

      // One broken article must not hide all the others.
      const fields = error.issues.map(({ path }) => path.join(".")).join(", ");
      this.logger.warn(`Article ${instance.id} is not listed, invalid: ${fields}`);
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
    const instance = await this.articleModel.findOne({
      where: isId ? { id: idOrSlug } : { slug: idOrSlug },
    });
    if (!instance) return null;

    if (!isPreview && instance.status !== ArticleStatus.Published) {
      return null;
    }

    // Safely increment view count asynchronously if accessed as published article
    if (instance.status === ArticleStatus.Published) {
      this.articleModel
        .increment("views", { where: { id: instance.id }, silent: true })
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
      // The DTO accepts any string; the model rejects unknown parts on save.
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
    const instance = await this.articleModel.findByPk(id);
    if (!instance) return null;

    const updates: Partial<ArticleModel> = {
      ...dto,
      // The whole article is replaced: what is left out was taken away.
      cover: dto.cover ?? null,
      icon: dto.icon ?? null,
    } as any;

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
    const instance = await this.articleModel.findByPk(id);
    if (!instance) return null;

    await instance.destroy();
    return this.toArticleType(instance);
  }

  /**
   * Publish the article.
   * @param id The article's id to publish.
   * @returns The published article.
   */
  async publish(id: string): Promise<Article | null> {
    const instance = await this.articleModel.findByPk(id);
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
    const baseSlug =
      slugify(title).slice(0, MAX_SLUG_LENGTH) || Math.random().toString(36).substring(2, 9);

    let slug = baseSlug;
    for (let counter = 1; await this.articleModel.findOne({ where: { slug } }); counter++) {
      slug = `${baseSlug}-${counter}`;
    }
    return slug;
  }

  /**
   * Transform the row of the database to the desirable {@link Article} object.
   * @param instance The row to transform.
   * @returns The corresponding article type object.
   */
  private toArticleType(instance: ArticleModel): Article {
    return Article.parse(this.toPlainObject(instance));
  }

  private toPlainObject(instance: ArticleModel) {
    const { slug, cover, icon, ...article } = instance.get({ plain: true });

    return {
      ...article,
      // The oldest articles have no slug until they are saved again: their id opens them too.
      slug: slug || article.id,
      // Left out when there is none
      ...(cover !== null && { cover }),
      ...(icon !== null && { icon }),
    };
  }
}
