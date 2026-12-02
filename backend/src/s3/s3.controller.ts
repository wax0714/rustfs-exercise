import {
  All,
  Controller,
  NotImplementedException,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import { S3Service } from "./s3.service";

@Controller("s3")
export class S3Controller {
  constructor(private readonly s3Service: S3Service) {}

  // TODO [STEP 2]: Add `@Post("presign-upload")` (`@HttpCode(200)`) endpoint.

  // TODO [STEP 3]: Add `@Get("files")` endpoint.

  // TODO [STEP 4]: Add `@Get("presign-download")` endpoint.

  // Fallback while code-along endpoints are not yet implemented
  @All("{*path}")
  notImplementedYet(@Req() req: Request) {
    throw new NotImplementedException({
      server: this.s3Service.serverName,
      error: `Endpoint "${req.method} ${req.path}" is not implemented yet. Follow the code-along steps in backend/src/s3/.`,
    });
  }
}
