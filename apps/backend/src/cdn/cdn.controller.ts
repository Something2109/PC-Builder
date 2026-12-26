import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { EditorRoles } from "@pc-builder/shared/user";
import { Role } from "src/utils/role/role.decorator";

import { CdnService } from "./cdn.service";

/** Largest uploaded picture. Nginx allows a bit more (client_max_body_size). */
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

@Controller("media")
export class CdnController {
  constructor(private readonly cdnService: CdnService) {}

  @Role(...EditorRoles)
  @Post("upload")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 } }))
  async uploadFile(@UploadedFile() file?: { buffer: Buffer }) {
    if (!file) {
      throw new BadRequestException("No file uploaded");
    }
    return this.cdnService.saveUpload(file.buffer);
  }
}
