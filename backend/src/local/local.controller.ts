import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Response } from "express";
import { diskStorage } from "multer";
import { LocalService, sanitizeFilename, UPLOAD_DIR } from "./local.service";

@Controller("local")
export class LocalController {
  constructor(private readonly localService: LocalService) {}

  // List files stored on THIS server's local filesystem only
  @Get("files")
  listFiles() {
    return this.localService.listFiles();
  }

  // Upload a file to THIS server's local filesystem only
  @Post("upload")
  @HttpCode(201)
  @UseInterceptors(
    FileInterceptor("file", {
      storage: diskStorage({
        destination: UPLOAD_DIR,
        filename: (_req, file, cb) => cb(null, sanitizeFilename(file.originalname)),
      }),
    })
  )
  uploadFile(@UploadedFile() file: Express.Multer.File | undefined) {
    if (!file) {
      throw new BadRequestException({
        error: "No file uploaded",
        server: this.localService.serverName,
      });
    }

    return {
      server: this.localService.serverName,
      storage: "local",
      file: {
        name: file.filename,
        size: file.size,
        mimetype: file.mimetype,
      },
    };
  }

  // Download/view a file from THIS server's local filesystem
  @Get("files/:filename")
  getFile(@Param("filename") filename: string, @Res() res: Response) {
    const fullPath = this.localService.resolveExistingFilePath(filename);
    res.setHeader("X-Served-By", this.localService.serverName);
    res.sendFile(fullPath);
  }

  // Delete a file from THIS server's local filesystem
  @Delete("files/:filename")
  deleteFile(@Param("filename") filename: string) {
    return this.localService.deleteFile(filename);
  }
}
