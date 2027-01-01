import { ConflictException, Injectable, Logger } from "@nestjs/common";
import { InjectModel } from "@nestjs/sequelize";
import { Payload } from "@pc-builder/shared/API";
import {
  Article,
  ArticleDto,
  ArticleStatus,
  ArticleUpdate,
  NameCount,
  slugify,
  Summary,
} from "@pc-builder/shared/article";
import { Products } from "@pc-builder/shared/part";
import { col, fn, literal, Op, Order, QueryTypes, Transaction, where } from "sequelize";

import ArticleModel from "@/models/article/Article.entity";

/** What a list gives of an article: everything but its content. */
const SUMMARY_COLUMNS = [
  ...["id", "slug", "title", "author", "standfirst", "cover", "icon", "topic", "part", "tag"],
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

/** The id gives the articles of the same moment one order, so that each is on one page only. */
const NEWEST_FIRST: Order = [
  ["publishedAt", "DESC"],
  ["createdAt", "DESC"],
  ["id", "ASC"],
];

/** The longest slug made of a title, which leaves room for a counter. */
const MAX_SLUG_LENGTH = 200;

/** The addresses under /article which are pages or endpoints of the site. */
const RESERVED_SLUGS = ["new", "tags", "topics"];

const CONFLICT_MESSAGE =
  "This article was changed after you opened it. " +
  "Your changes are not saved: copy them, then reload the page.";

/** How many of the newest articles are compared to find the related ones. */
const RELATED_CANDIDATES = 200;

/** Whether the list in the column has the text. */
const has = (column: "topic" | "part" | "tag", text: string) =>
  where(fn("JSON_CONTAINS", col(column), JSON.stringify(text)), 1);

const escapeLike = (word: string) => `%${word.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;

const isId = (text: string) => /^[0-9a-f]{24}$/i.test(text);

/** Whether the slug opens the article: not too short, not taken for an id or for a page. */
const isUsableSlug = (slug: string | null): slug is string =>
  !!slug && slug.length >= 3 && !isId(slug) && !RESERVED_SLUGS.includes(slug);

/** The database keeps no fraction of a second. */
const toSeconds = (date: Date) => Math.floor(date.getTime() / 1000);

@Injectable()
export class ArticleService {
  private readonly logger = new Logger(ArticleService.name);

  constructor(@InjectModel(ArticleModel) private articleModel: typeof ArticleModel) {}

  /**
   * List the articles that match the criteria.
   * @param criteria The criteria to filter.
   * @returns The summaries of the page, and how many articles there are on all the pages.
   */
  async list(criteria: {
    topic?: string[];
    part?: Products;
    tag?: string[];
    status?: ArticleStatus;
    q?: string;
    page: number;
    limit: number;
    sort_key?: string;
    sort_order?: "asc" | "desc";
  }): Promise<Payload<Summary>> {
    const { page, limit, sort_key, sort_order, topic, part, tag, status, q } = criteria;
    const conditions = [
      { status: status ?? ArticleStatus.Published },
      ...(topic?.length ? [{ [Op.or]: topic.map((name) => has("topic", name)) }] : []),
      ...(tag?.length ? [{ [Op.or]: tag.map((name) => has("tag", name)) }] : []),
      ...(part ? [has("part", part)] : []),
      // One form of the accents: a letter and its accent can be typed as two characters
      ...(q ?? "")
        .normalize("NFC")
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => this.mentions(word)),
    ];

    const { rows, count } = await this.articleModel.findAndCountAll({
      attributes: SUMMARY_COLUMNS,
      where: { [Op.and]: conditions },
      order:
        sort_key && SORT_COLUMNS.includes(sort_key)
          ? [
              [sort_key, sort_order === "desc" ? "DESC" : "ASC"],
              ["id", "ASC"],
            ]
          : NEWEST_FIRST,
      offset: (page - 1) * limit,
      limit,
    });

    return { total: count, list: this.toSummaries(rows) };
  }

  /**
   * The tags used across the articles, the most used first.
   * @param q Words to find inside the tag names.
   * @param includeDrafts Whether to count draft articles too.
   */
  async tags(q?: string, includeDrafts = false): Promise<NameCount[]> {
    return this.countValues("tag", includeDrafts, q);
  }

  /**
   * The topics used across the articles, the most used first.
   * @param includeDrafts Whether to count draft articles too.
   */
  async topics(includeDrafts = false): Promise<NameCount[]> {
    return this.countValues("topic", includeDrafts);
  }

  /**
   * The published articles about the same products, tags and topics, those with the most in common first.
   * @param idOrSlug The published article to compare with.
   * @param limit The most articles to give.
   */
  async related(idOrSlug: string, limit: number): Promise<Summary[]> {
    const article = await this.articleModel.findOne({
      attributes: ["id", "topic", "part", "tag"],
      where: { ...this.byIdOrSlug(idOrSlug), status: ArticleStatus.Published },
    });
    if (!article) return [];

    const { topic, part } = article;
    const tag = article.tag ?? [];
    if (topic.length + part.length + tag.length === 0) return [];

    const candidates = await this.articleModel.findAll({
      attributes: SUMMARY_COLUMNS,
      where: {
        id: { [Op.ne]: article.id },
        status: ArticleStatus.Published,
        [Op.or]: [
          ...topic.map((name) => has("topic", name)),
          ...part.map((name) => has("part", name)),
          ...tag.map((name) => has("tag", name)),
        ],
      },
      order: NEWEST_FIRST,
      limit: RELATED_CANDIDATES,
    });

    // Many articles have the same topic, so a product or a tag tells more
    const score = (other: ArticleModel) =>
      2 * other.part.filter((name) => part.includes(name)).length +
      2 * (other.tag ?? []).filter((name) => tag.includes(name)).length +
      other.topic.filter((name) => topic.includes(name)).length;
    const best = candidates.sort((a, b) => score(b) - score(a)).slice(0, limit);
    return this.toSummaries(best);
  }

  /** Whether the word is in the title, standfirst or a tag. The collation ignores case and accents. */
  private mentions(word: string) {
    const pattern = escapeLike(word);
    const escaped = this.articleModel.sequelize!.escape(pattern);
    return {
      [Op.or]: [
        { title: { [Op.like]: pattern } },
        { standfirst: { [Op.like]: pattern } },
        // JSON_TABLE unescapes each tag so quotes, backslashes, % and _ match literally.
        literal(
          "EXISTS (SELECT 1 FROM JSON_TABLE(`article`.`tag`, '$[*]' " +
            "COLUMNS (`value` VARCHAR(255) PATH '$')) AS `tag_row` " +
            `WHERE \`tag_row\`.\`value\` LIKE ${escaped})`
        ),
      ],
    };
  }

  private async countValues(
    column: "topic" | "tag",
    includeDrafts: boolean,
    q?: string
  ): Promise<NameCount[]> {
    const sequelize = this.articleModel.sequelize!;
    const statuses = includeDrafts
      ? [ArticleStatus.Published, ArticleStatus.Draft]
      : [ArticleStatus.Published];
    const conditions = [
      `\`article\`.\`status\` IN (${statuses.map((status) => sequelize.escape(status)).join(", ")})`,
      "`entry`.`name` IS NOT NULL",
      "`entry`.`name` <> ''",
    ];
    for (const word of (q ?? "").normalize("NFC").trim().split(/\s+/).filter(Boolean)) {
      conditions.push(`\`entry\`.\`name\` LIKE ${sequelize.escape(escapeLike(word))}`);
    }

    const rows = await sequelize.query<{ name: string; count: number | string }>(
      "SELECT `entry`.`name` COLLATE utf8mb4_bin AS `name`, " +
        "COUNT(DISTINCT `article`.`id`) AS `count` " +
        "FROM `article` " +
        `JOIN JSON_TABLE(\`article\`.\`${column}\`, '$[*]' ` +
        "COLUMNS (`name` VARCHAR(255) PATH '$')) AS `entry` " +
        `WHERE ${conditions.join(" AND ")} ` +
        "GROUP BY `entry`.`name` COLLATE utf8mb4_bin " +
        "ORDER BY `count` DESC, `name` ASC",
      { type: QueryTypes.SELECT }
    );

    return rows
      .map(({ name, count }) => ({ name, count: Number(count) }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }

  private byIdOrSlug(idOrSlug: string) {
    return isId(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug };
  }

  private toSummaries(instances: ArticleModel[]): Summary[] {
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
   * @param isPreview Whether an editor is reading: drafts are allowed, and no view is counted.
   * @returns The article if found or null.
   */
  async getByIdOrSlug(idOrSlug: string, isPreview = false): Promise<Article | null> {
    const instance = await this.articleModel.findOne({ where: this.byIdOrSlug(idOrSlug) });
    if (!instance) return null;

    if (!isPreview && instance.status !== ArticleStatus.Published) {
      return null;
    }

    // Safely increment view count asynchronously. An editor who previews is not a reader.
    if (!isPreview) {
      this.articleModel
        .increment("views", { where: { id: instance.id }, silent: true })
        .catch((e: Error) => this.logger.error(`Failed to increment views: ${e.message}`, e.stack));
    }

    return this.toArticleType(instance);
  }

  /**
   * Create the article with the following DTO.
   * @param dto The article creation DTO.
   * @param author The name to sign the article with.
   * @returns The new article object.
   */
  async create(dto: ArticleDto, author?: string): Promise<Article> {
    const slug = await this.createSlug(dto.title);

    const instance = await this.articleModel.create({
      ...dto,
      // Without a name, the default of the model
      author,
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
   * @throws ConflictException if the article was saved after the version of the DTO.
   */
  async update(id: string, dto: ArticleUpdate): Promise<Article | null> {
    const { updatedAt: version, ...values } = dto;

    return this.change(id, (instance) => {
      if (version && toSeconds(version) !== toSeconds(instance.updatedAt)) {
        throw new ConflictException(CONFLICT_MESSAGE);
      }

      const updates: Partial<ArticleModel> = {
        ...values,
        author: instance.author,
        // The whole article is replaced: what is left out was taken away.
        cover: dto.cover ?? null,
        icon: dto.icon ?? null,
      } as any;

      if (dto.status === ArticleStatus.Published && instance.status !== ArticleStatus.Published) {
        updates.publishedAt = new Date();
      }
      instance.set(updates);
    });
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
    return this.change(id, (instance) => {
      instance.status = ArticleStatus.Published;
      instance.publishedAt = new Date();
    });
  }

  /**
   * Change the article and save it, while no one else can change it.
   * @param id The article's id.
   * @param apply Sets the new values. What it throws leaves the article as it was.
   * @returns The changed article or null if none found.
   */
  private async change(
    id: string,
    apply: (instance: ArticleModel) => void
  ): Promise<Article | null> {
    return this.articleModel.sequelize!.transaction(async (transaction) => {
      const lock = transaction.LOCK.UPDATE;
      const instance = await this.articleModel.findByPk(id, { transaction, lock });
      if (!instance) return null;

      const previous = toSeconds(instance.updatedAt);
      apply(instance);
      if (!isUsableSlug(instance.slug)) {
        instance.slug = await this.createSlug(instance.title, transaction);
      }
      await instance.save({ transaction });

      // The time tells the versions apart, so two saves in one second must not share it.
      if (toSeconds(instance.updatedAt) <= previous) {
        const updatedAt = new Date((previous + 1) * 1000);
        // The save above always writes the current time. The status is the same: Sequelize ignores
        // an update of the time alone.
        await this.articleModel.update(
          { status: instance.status, updatedAt },
          { where: { id: instance.id }, silent: true, transaction }
        );
        instance.setDataValue("updatedAt", updatedAt);
      }
      return this.toArticleType(instance);
    });
  }

  /**
   * Create a slug which no other article has.
   * @param title The title to make the slug of.
   * @param transaction The transaction to read the other slugs in.
   */
  private async createSlug(title: string, transaction?: Transaction): Promise<string> {
    const text =
      slugify(title).slice(0, MAX_SLUG_LENGTH) || Math.random().toString(36).substring(2, 9);

    const baseSlug = isUsableSlug(text) ? text : `article-${text}`;

    let slug = baseSlug;
    for (let n = 1; await this.articleModel.findOne({ where: { slug }, transaction }); n++) {
      slug = `${baseSlug}-${n}`;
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
    const { slug, cover, icon, updatedAt, tag, ...article } = instance.get({ plain: true });

    return {
      ...article,
      // Articles saved before tags existed must read as an empty list, never null.
      tag: tag ?? [],
      // Some old articles have no usable slug until they are saved again: their id opens them too.
      slug: isUsableSlug(slug) ? slug : article.id,
      // As it is stored, to be compared on the next save. A list does not select it.
      ...(updatedAt && { updatedAt: new Date(toSeconds(updatedAt) * 1000) }),
      // Left out when there is none
      ...(cover !== null && { cover }),
      ...(icon !== null && { icon }),
    };
  }
}
