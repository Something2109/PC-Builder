import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { promises as fs } from "fs";
import { join } from "path";
import sharp from "sharp";
import { v4 as uuidv4 } from "uuid";

/** The formats accepted as uploads. SVG is not one: it can load other files. */
const UPLOAD_FORMATS = new Set<string | undefined>(["jpeg", "png", "webp", "gif", "heif"]);
/** Longest side of a stored picture, in pixels. */
const MAX_UPLOAD_SIDE = 2000;

@Injectable()
export class CdnService {
  private readonly logger = new Logger(CdnService.name);
  private readonly cdnPath = join(process.cwd(), "cdn");

  /**
   * Save an uploaded picture, always encoded again as WebP: whatever the file claims to be,
   * only pixels are served from the site.
   * @returns The address of the picture, on the same site.
   */
  async saveUpload(data: Buffer): Promise<{ url: string }> {
    const picture = await this.encodeUpload(data);

    const folderPath = join(this.cdnPath, "uploads");
    await fs.mkdir(folderPath, { recursive: true });

    const fileName = `${uuidv4()}.webp`;
    await fs.writeFile(join(folderPath, fileName), picture);

    this.logger.log(`Saved an uploaded picture: ${fileName}`);
    return { url: `/cdn/uploads/${fileName}` };
  }

  private async encodeUpload(data: Buffer): Promise<Buffer> {
    try {
      const { format } = await sharp(data).metadata();
      if (!UPLOAD_FORMATS.has(format)) throw new Error(`unsupported format ${format}`);

      return await sharp(data, { animated: true })
        .autoOrient()
        .resize(MAX_UPLOAD_SIDE, MAX_UPLOAD_SIDE, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer();
    } catch (error) {
      this.logger.debug(`Refused an uploaded file: ${(error as Error).message}`);
      throw new BadRequestException("The file must be a JPEG, PNG, WebP, GIF or AVIF picture");
    }
  }

  async downloadAndOptimize(
    imageUrl: string,
    productCategory: string,
    partId: string
  ): Promise<string | null> {
    try {
      // Create subdirectory for product category (e.g. cpu, mainboard)
      const folderPath = join(this.cdnPath, productCategory);
      await fs.mkdir(folderPath, { recursive: true });

      const fileName = `${partId}.webp`;
      const destination = join(folderPath, fileName);

      this.logger.debug(`Downloading external image: ${imageUrl}`);

      // Fetch external image using native global fetch()
      const response = await fetch(imageUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch image. Status: ${response.status} ${response.statusText}`);
      }

      const buffer = Buffer.from(await response.arrayBuffer());

      this.logger.debug(`Optimizing and saving image to: ${destination}`);

      // Process and optimize image to WebP format
      await sharp(buffer)
        .resize(600, 600, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(destination);

      // Return the public web URL
      return `/cdn/${productCategory}/${fileName}`;
    } catch (error: any) {
      this.logger.warn(`Failed to download and optimize image ${imageUrl}: ${error.message}`);
      return null; // Return null so we fallback to original image url if download fails
    }
  }
}
