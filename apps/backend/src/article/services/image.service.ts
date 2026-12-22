import { Injectable, Logger } from "@nestjs/common";
import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

@Injectable()
export class ImageService {
  private readonly logger = new Logger(ImageService.name);
  path: string;

  constructor() {
    this.path = "";
    const pathArr = ["public", "images", "articles"];

    for (let i = 0; i < pathArr.length; i++) {
      this.path = path.join(this.path, pathArr[i]);
      if (!fs.existsSync(this.path)) {
        fs.mkdirSync(this.path);
      }
    }
  }

  set(image: string, ...save: string[]): string | undefined {
    try {
      let savePath = this.path;

      for (const folder of save) {
        savePath = path.join(savePath, folder);
        if (!fs.existsSync(savePath)) fs.mkdirSync(savePath);
      }

      let [filename, data] = image.split(";base64,");
      filename = `${uuidv4()}.${filename.slice(filename.lastIndexOf("/") + 1)}`;
      savePath = path.join(savePath, filename);

      fs.writeFileSync(savePath, data, { encoding: "base64" });

      return `/images/${save.join("/")}/${filename}`;
    } catch (err) {
      this.logger.error(
        `Failed to save article image: ${(err as Error).message}`,
        (err as Error).stack
      );
    }
    return undefined;
  }

  remove(imagePath: string) {
    try {
      fs.rmSync(imagePath);

      return imagePath;
    } catch (err) {
      this.logger.error(
        `Failed to remove image ${imagePath}: ${(err as Error).message}`,
        (err as Error).stack
      );
    }

    return null;
  }
}
